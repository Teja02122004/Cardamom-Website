export interface AuctionRecord {
  auctionDateIso: string;
  auctionDateDisplay: string;
  auctioneer: string;
  lots: number;
  qtyArrivedKg: number;
  qtySoldKg: number;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  sourceType: 'spices_board' | 'manual_fallback';
  notes?: string;
}

export interface DailyMarketSummary {
  auctionDateIso: string;
  auctionDateDisplay: string;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  totalQtyArrivedKg: number;
  totalQtySoldKg: number;
  totalLots: number;
  auctioneers: string[];
  records: AuctionRecord[];
  sourceType: 'spices_board' | 'manual_fallback';
}

export interface PriceTrendResult {
  deltaAmount: number;
  deltaPercent: number;
  direction: 'up' | 'down' | 'flat';
  previousAvgPrice: number | null;
  previousDateDisplay: string | null;
}

export function aggregateDailyMarketPrices(records: AuctionRecord[]): DailyMarketSummary[] {
  const grouped = new Map<string, AuctionRecord[]>();

  for (const r of records) {
    if (!r.auctionDateIso) continue;
    const list = grouped.get(r.auctionDateIso) ?? [];
    list.push(r);
    grouped.set(r.auctionDateIso, list);
  }

  const summaries: DailyMarketSummary[] = [];

  for (const [dateIso, dayRecords] of grouped.entries()) {
    let minPrice = Infinity;
    let maxPrice = -Infinity;
    let totalQtyArrivedKg = 0;
    let totalQtySoldKg = 0;
    let totalLots = 0;
    let weightedSum = 0;
    let weightTotal = 0;
    const auctioneers: string[] = [];

    for (const rec of dayRecords) {
      if (rec.minPrice > 0 && rec.minPrice < minPrice) minPrice = rec.minPrice;
      if (rec.maxPrice > maxPrice) maxPrice = rec.maxPrice;
      totalQtyArrivedKg += rec.qtyArrivedKg || 0;
      totalQtySoldKg += rec.qtySoldKg || 0;
      totalLots += rec.lots || 0;

      const weight = rec.qtySoldKg > 0 ? rec.qtySoldKg : 1;
      weightedSum += rec.avgPrice * weight;
      weightTotal += weight;

      if (rec.auctioneer && !auctioneers.includes(rec.auctioneer)) {
        auctioneers.push(rec.auctioneer);
      }
    }

    const avgPrice = weightTotal > 0 ? Math.round((weightedSum / weightTotal) * 100) / 100 : 0;

    summaries.push({
      auctionDateIso: dateIso,
      auctionDateDisplay: dayRecords[0].auctionDateDisplay,
      minPrice: minPrice === Infinity ? dayRecords[0].minPrice : minPrice,
      maxPrice: maxPrice === -Infinity ? dayRecords[0].maxPrice : maxPrice,
      avgPrice,
      totalQtyArrivedKg: Math.round(totalQtyArrivedKg * 10) / 10,
      totalQtySoldKg: Math.round(totalQtySoldKg * 10) / 10,
      totalLots,
      auctioneers,
      records: dayRecords,
      sourceType: dayRecords.some((d) => d.sourceType === 'spices_board')
        ? 'spices_board'
        : 'manual_fallback',
    });
  }

  // Sort chronological ascending by ISO date
  return summaries.sort((a, b) => a.auctionDateIso.localeCompare(b.auctionDateIso));
}

export function computePriceTrend(sortedSummaries: DailyMarketSummary[]): PriceTrendResult {
  if (sortedSummaries.length < 2) {
    return {
      deltaAmount: 0,
      deltaPercent: 0,
      direction: 'flat',
      previousAvgPrice: null,
      previousDateDisplay: null,
    };
  }

  const latest = sortedSummaries[sortedSummaries.length - 1];
  const previous = sortedSummaries[sortedSummaries.length - 2];

  const deltaAmount = Math.round((latest.avgPrice - previous.avgPrice) * 100) / 100;
  const deltaPercent =
    previous.avgPrice > 0
      ? Math.round(((latest.avgPrice - previous.avgPrice) / previous.avgPrice) * 10000) / 100
      : 0;

  let direction: 'up' | 'down' | 'flat' = 'flat';
  if (deltaAmount > 0.01) direction = 'up';
  else if (deltaAmount < -0.01) direction = 'down';

  return {
    deltaAmount,
    deltaPercent,
    direction,
    previousAvgPrice: previous.avgPrice,
    previousDateDisplay: previous.auctionDateDisplay,
  };
}

export function filterHistoryByRange(
  sortedSummaries: DailyMarketSummary[],
  days: 7 | 30 | 90,
  referenceIso?: string
): DailyMarketSummary[] {
  if (sortedSummaries.length === 0) return [];
  const latestIso = referenceIso || sortedSummaries[sortedSummaries.length - 1].auctionDateIso;
  const latestDate = new Date(`${latestIso}T00:00:00Z`);
  if (Number.isNaN(latestDate.getTime())) return sortedSummaries;

  const cutoff = new Date(latestDate.getTime() - (days - 1) * 86400000);
  const cutoffIso = cutoff.toISOString().slice(0, 10);

  return sortedSummaries.filter((item) => item.auctionDateIso >= cutoffIso);
}
