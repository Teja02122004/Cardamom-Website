import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { parseSpicesBoardHtml } from './src/utils/spicesBoardParser.ts';
import {
  aggregateDailyMarketPrices,
  computePriceTrend,
  type AuctionRecord,
} from './src/utils/marketMath.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const CACHE_FILE = path.join(__dirname, '.market-cache.json');
const SPICES_BOARD_PRIMARY_URL =
  'https://www.indianspices.com/marketing/price/domestic/daily-price?v=archive';
const SPICES_BOARD_ARCHIVE_BASE =
  'https://www.indianspices.com/marketing/price/domestic/daily-price-small.html';

interface MarketCacheState {
  records: AuctionRecord[];
  lastFetchedAt: string | null;
  lastAttemptAt: string | null;
  isStale: boolean;
  staleReason: string | null;
}

let marketCache: MarketCacheState = {
  records: [],
  lastFetchedAt: null,
  lastAttemptAt: null,
  isStale: false,
  staleReason: null,
};

let activeFetchPromise: Promise<MarketCacheState> | null = null;

function loadCacheFromDisk(): void {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const raw = fs.readFileSync(CACHE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as MarketCacheState;
      if (Array.isArray(parsed.records) && parsed.records.length > 0) {
        marketCache = parsed;
      }
    }
  } catch (err) {
    console.warn('Could not read market cache file:', err);
  }
}

function saveCacheToDisk(state: MarketCacheState): void {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not write market cache file:', err);
  }
}

async function fetchHtmlWithTimeout(url: string, timeoutMs = 12000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function mergeAuctionRecords(existing: AuctionRecord[], incoming: AuctionRecord[]): AuctionRecord[] {
  const map = new Map<string, AuctionRecord>();
  for (const rec of existing) {
    map.set(`${rec.auctionDateIso}::${rec.auctioneer.toLowerCase()}`, rec);
  }
  for (const rec of incoming) {
    map.set(`${rec.auctionDateIso}::${rec.auctioneer.toLowerCase()}`, rec);
  }
  return Array.from(map.values()).sort((a, b) =>
    b.auctionDateIso.localeCompare(a.auctionDateIso)
  );
}

async function warmArchivePagesInBackground(maxPages = 12): Promise<void> {
  const collected: AuctionRecord[] = [];
  const pages = Array.from({ length: maxPages - 1 }, (_, i) => i + 2);
  // Fetch in batches of 4 concurrently
  for (let i = 0; i < pages.length; i += 4) {
    const batch = pages.slice(i, i + 4);
    const settled = await Promise.allSettled(
      batch.map(async (page) => {
        const html = await fetchHtmlWithTimeout(`${SPICES_BOARD_ARCHIVE_BASE}?page=${page}`, 10000);
        return parseSpicesBoardHtml(html);
      })
    );
    for (const res of settled) {
      if (res.status === 'fulfilled') {
        collected.push(...res.value);
      }
    }
  }
  if (collected.length > 0) {
    marketCache = {
      ...marketCache,
      records: mergeAuctionRecords(marketCache.records, collected),
    };
    saveCacheToDisk(marketCache);
  }
}

async function refreshSpicesBoardData(deepArchive = false): Promise<MarketCacheState> {
  if (activeFetchPromise) {
    return activeFetchPromise;
  }

  activeFetchPromise = (async () => {
    const attemptIso = new Date().toISOString();
    try {
      const collected: AuctionRecord[] = [];

      // Fetch primary daily page + archive page 1 in parallel for fast response
      const [primaryRes, page1Res] = await Promise.allSettled([
        fetchHtmlWithTimeout(SPICES_BOARD_PRIMARY_URL, 10000),
        fetchHtmlWithTimeout(SPICES_BOARD_ARCHIVE_BASE, 10000),
      ]);

      if (primaryRes.status === 'fulfilled') {
        collected.push(...parseSpicesBoardHtml(primaryRes.value));
      }
      if (page1Res.status === 'fulfilled') {
        collected.push(...parseSpicesBoardHtml(page1Res.value));
      }

      if (collected.length === 0) {
        throw new Error(
          'Spices Board page returned no parseable Small Cardamom auction rows (possible layout change or holiday).'
        );
      }

      const merged = mergeAuctionRecords(marketCache.records, collected);
      marketCache = {
        records: merged,
        lastFetchedAt: attemptIso,
        lastAttemptAt: attemptIso,
        isStale: false,
        staleReason: null,
      };
      saveCacheToDisk(marketCache);

      // Warm deeper historical archive (pages 2..12) in background so UI never stalls
      if (deepArchive || merged.length < 30) {
        void warmArchivePagesInBackground(12);
      }

      return marketCache;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Spices Board fetch failed:', message);
      marketCache = {
        ...marketCache,
        lastAttemptAt: attemptIso,
        isStale: true,
        staleReason: `Unable to reach Spices Board live feed (${message}). Displaying last successfully retrieved official auction data.`,
      };
      if (marketCache.records.length > 0) {
        saveCacheToDisk(marketCache);
      }
      return marketCache;
    } finally {
      activeFetchPromise = null;
    }
  })();

  return activeFetchPromise;
}

function buildMarketApiResponse(state: MarketCacheState) {
  const summaries = aggregateDailyMarketPrices(state.records);
  const latestSummary = summaries.length > 0 ? summaries[summaries.length - 1] : null;
  const previousSummary = summaries.length > 1 ? summaries[summaries.length - 2] : null;
  const trend = computePriceTrend(summaries);

  // Check if latest official auction is older than 3 days (e.g., holiday or stale source)
  let freshnessWarning: string | null = state.staleReason;
  if (!freshnessWarning && latestSummary) {
    const latestMs = new Date(`${latestSummary.auctionDateIso}T00:00:00Z`).getTime();
    const ageDays = Math.floor((Date.now() - latestMs) / 86400000);
    if (ageDays > 3) {
      freshnessWarning = `Latest published Spices Board auction is from ${latestSummary.auctionDateDisplay} (${ageDays} days ago). Showing the most recent verified auction rates.`;
    }
  }

  return {
    latestSummary,
    previousSummary,
    trend,
    history: summaries,
    latestAuctioneerRows: latestSummary ? latestSummary.records : [],
    meta: {
      sourceName: 'Spices Board of India',
      sourceUrl: SPICES_BOARD_PRIMARY_URL,
      lastFetchedAt: state.lastFetchedAt,
      lastAttemptAt: state.lastAttemptAt,
      isStale: state.isStale,
      freshnessWarning,
      totalCachedDays: summaries.length,
    },
  };
}

async function startServer() {
  loadCacheFromDisk();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, cachedRecords: marketCache.records.length });
  });

  // Live & Historical Spices Board Market Price endpoint
  app.get('/api/market-price', async (_req, res) => {
    const isCacheEmpty = marketCache.records.length === 0;
    const isCacheOlderThan6Hours =
      !marketCache.lastFetchedAt ||
      Date.now() - new Date(marketCache.lastFetchedAt).getTime() > 6 * 60 * 60 * 1000;

    if (isCacheEmpty) {
      await refreshSpicesBoardData(true);
    } else if (isCacheOlderThan6Hours) {
      // Trigger non-blocking refresh if stale, or wait up to quick fetch
      void refreshSpicesBoardData(false);
    }

    res.json(buildMarketApiResponse(marketCache));
  });

  // Force immediate refresh from Spices Board of India
  app.post('/api/market-price/refresh', async (req, res) => {
    const deep = Boolean(req.body?.deep);
    const updated = await refreshSpicesBoardData(deep);
    res.json({
      refreshed: !updated.isStale,
      ...buildMarketApiResponse(updated),
    });
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });

  // Warm cache on boot & schedule refresh every 12 hours (at least once per day)
  void refreshSpicesBoardData(marketCache.records.length < 30);
  setInterval(() => {
    void refreshSpicesBoardData(false);
  }, 12 * 60 * 60 * 1000);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
