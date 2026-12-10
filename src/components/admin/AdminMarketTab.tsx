import { useState, type FormEvent } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import type { MarketPriceDoc } from '../../types/domain';
import { formatINR, parseSpicesBoardDate } from '../../utils/formatting';
import type { DailyMarketSummary } from '../../utils/marketMath';
import { saveMarketPriceEntry } from '../../lib/firestoreService';
import { MarketPriceChart } from '../MarketPriceChart';

interface AdminMarketTabProps {
  mode: 'market' | 'history';
  liveHistory: DailyMarketSummary[];
  storedMarketPrices: MarketPriceDoc[];
  onRefreshLive: () => Promise<void>;
  onRefreshDb: () => Promise<void>;
}

export function AdminMarketTab({
  mode,
  liveHistory,
  storedMarketPrices,
  onRefreshLive,
  onRefreshDb,
}: AdminMarketTabProps) {
  const [syncing, setSyncing] = useState(false);
  const [savingDb, setSavingDb] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Manual Fallback Form
  const [auctionDate, setAuctionDate] = useState('');
  const [auctioneer, setAuctioneer] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [avgPrice, setAvgPrice] = useState('');
  const [notes, setNotes] = useState('');

  const latest = liveHistory.length > 0 ? liveHistory[liveHistory.length - 1] : null;

  const handleSyncAndPersist = async () => {
    setError(null);
    setFeedback(null);
    setSyncing(true);
    try {
      await onRefreshLive();
      // Persist latest 10 auction sessions into Firestore marketPrices collection
      const recentDays = liveHistory.slice(-10);
      let count = 0;
      for (const day of recentDays) {
        for (const rec of day.records) {
          await saveMarketPriceEntry(rec);
          count++;
        }
      }
      await onRefreshDb();
      setFeedback(`Synced live Spices Board rates and archived ${count} auction records in Firestore.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync market prices.');
    } finally {
      setSyncing(false);
    }
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const parsedDate = parseSpicesBoardDate(auctionDate);
    if (!parsedDate) {
      setError('Enter auction date as DD/MM/YYYY or YYYY-MM-DD.');
      return;
    }

    const min = Number.parseFloat(minPrice);
    const max = Number.parseFloat(maxPrice);
    const avg = Number.parseFloat(avgPrice);
    if (
      !auctioneer.trim() ||
      !Number.isFinite(min) ||
      !Number.isFinite(max) ||
      !Number.isFinite(avg) ||
      min <= 0 ||
      max < min ||
      avg <= 0
    ) {
      setError('Provide auctioneer name and valid Min ≤ Max and Avg prices in ₹/KG.');
      return;
    }

    setSavingDb(true);
    try {
      await saveMarketPriceEntry({
        auctionDateIso: parsedDate.iso,
        auctionDateDisplay: parsedDate.display,
        auctioneer: auctioneer.trim(),
        minPrice: min,
        maxPrice: max,
        avgPrice: avg,
        lots: 0,
        qtyArrivedKg: 0,
        qtySoldKg: 0,
        sourceType: 'manual_fallback',
        notes: notes.trim(),
      });
      setFeedback(`Saved manual fallback price for ${parsedDate.display}.`);
      setAuctioneer('');
      setMinPrice('');
      setMaxPrice('');
      setAvgPrice('');
      setNotes('');
      await onRefreshDb();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save fallback price.');
    } finally {
      setSavingDb(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#113826]">
            {mode === 'market' ? 'Live Market Price & Fallback Entry' : 'Historical Auction Price Database'}
          </h2>
          <p className="text-sm text-[#4C5F54]">
            Official Spices Board of India Small Cardamom auction data, stored history, and manual fallback controls.
          </p>
        </div>

        <button
          type="button"
          disabled={syncing}
          onClick={handleSyncAndPersist}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-semibold hover:bg-[#1C4D36] disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing & Archiving…' : 'Sync Spices Board & Save to DB'}
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-sm text-[#065F46]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      {mode === 'market' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Current Official Price Summary */}
          <div className="lg:col-span-5 bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4">
            <h3 className="font-serif text-lg font-semibold text-[#113826]">
              Latest Official Auction Benchmark
            </h3>
            {latest ? (
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b border-[#EFECE4]">
                  <dt className="text-[#4C5F54]">Auction Date</dt>
                  <dd className="font-mono font-semibold text-[#14241C]">{latest.auctionDateDisplay}</dd>
                </div>
                <div className="flex justify-between py-2 border-b border-[#EFECE4]">
                  <dt className="text-[#4C5F54]">Average Price</dt>
                  <dd className="font-mono tabular-nums font-semibold text-[#113826]">
                    {formatINR(latest.avgPrice, 2)} / KG
                  </dd>
                </div>
                <div className="flex justify-between py-2 border-b border-[#EFECE4]">
                  <dt className="text-[#4C5F54]">Minimum Price</dt>
                  <dd className="font-mono tabular-nums text-[#14241C]">
                    {formatINR(latest.minPrice)} / KG
                  </dd>
                </div>
                <div className="flex justify-between py-2 border-b border-[#EFECE4]">
                  <dt className="text-[#4C5F54]">Maximum Price</dt>
                  <dd className="font-mono tabular-nums text-[#C88A1E] font-semibold">
                    {formatINR(latest.maxPrice)} / KG
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#4C5F54] mb-1">Auctioneer(s)</dt>
                  <dd className="text-xs text-[#14241C]">{latest.auctioneers.join(' · ')}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-[#4C5F54]">
                No live Spices Board data cached yet. Click Sync or enter a manual fallback rate.
              </p>
            )}
          </div>

          {/* Manual Fallback Price Entry */}
          <form
            onSubmit={handleManualSubmit}
            className="lg:col-span-7 bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4"
          >
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#113826]">
                Manual Market Price Fallback
              </h3>
              <p className="text-xs text-[#4C5F54]">
                Use only when the Spices Board of India website is temporarily unavailable or delayed.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="mp-date" className="block text-xs font-medium text-[#354A3E]">
                  Auction Date (DD/MM/YYYY) *
                </label>
                <input
                  id="mp-date"
                  type="text"
                  value={auctionDate}
                  onChange={(e) => setAuctionDate(e.target.value)}
                  placeholder="10/12/2026"
                  className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="mp-auct" className="block text-xs font-medium text-[#354A3E]">
                  Auctioneer Name *
                </label>
                <input
                  id="mp-auct"
                  type="text"
                  value={auctioneer}
                  onChange={(e) => setAuctioneer(e.target.value)}
                  placeholder="e.g., Vandanmettu Auction Centre"
                  className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="mp-min" className="block text-xs font-medium text-[#354A3E]">
                  Min Price (₹/KG) *
                </label>
                <input
                  id="mp-min"
                  type="number"
                  step="any"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="mp-max" className="block text-xs font-medium text-[#354A3E]">
                  Max Price (₹/KG) *
                </label>
                <input
                  id="mp-max"
                  type="number"
                  step="any"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="mp-avg" className="block text-xs font-medium text-[#354A3E]">
                  Average Price (₹/KG) *
                </label>
                <input
                  id="mp-avg"
                  type="number"
                  step="any"
                  value={avgPrice}
                  onChange={(e) => setAvgPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="mp-notes" className="block text-xs font-medium text-[#354A3E]">
                  Source Note
                </label>
                <input
                  id="mp-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional reference note"
                  className="w-full h-10 px-3 rounded-lg border border-[#D8D1C4] bg-[#FAF8F3] text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingDb}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-semibold hover:bg-[#1C4D36] disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {savingDb ? 'Saving…' : 'Save Fallback Entry to Database'}
            </button>
          </form>
        </div>
      )}

      {/* Historical Chart */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#113826]">
          Historical Trend ({liveHistory.length} Recorded Sessions)
        </h3>
        <MarketPriceChart data={liveHistory.slice(-90)} />
      </div>

      {/* Stored Firestore MarketPrices Table */}
      <div className="bg-white border border-[#E2DDD2] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFECE4] flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold text-[#113826]">
            Archived Auction Records ({storedMarketPrices.length} in Firestore)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD2] bg-[#FAF8F3] text-[#4C5F54]">
                <th className="py-2.5 px-4 font-medium">Auction Date</th>
                <th className="py-2.5 px-4 font-medium">Auctioneer</th>
                <th className="py-2.5 px-4 font-medium text-right">Min</th>
                <th className="py-2.5 px-4 font-medium text-right">Max</th>
                <th className="py-2.5 px-4 font-medium text-right">Avg (₹/KG)</th>
                <th className="py-2.5 px-4 font-medium">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4]">
              {(storedMarketPrices.length > 0
                ? storedMarketPrices
                : [...liveHistory]
                    .reverse()
                    .flatMap((d) =>
                      d.records.map((r, i) => ({ ...r, id: `${d.auctionDateIso}-${i}` }))
                    )
              )
                .slice(0, 40)
                .map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-3 px-4 font-mono tabular-nums">{row.auctionDateDisplay}</td>
                    <td className="py-3 px-4 text-[#14241C]">{row.auctioneer}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatINR(row.minPrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatINR(row.maxPrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#113826]">
                      {formatINR(row.avgPrice, 2)}
                    </td>
                    <td className="py-3 px-4 text-[#4C5F54]">
                      {row.sourceType === 'spices_board' ? 'Spices Board' : 'Manual Fallback'}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
