import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, RefreshCw, AlertTriangle, ExternalLink } from 'lucide-react';
import { formatINR } from '../utils/formatting';
import {
  computePriceTrend,
  filterHistoryByRange,
  type AuctionRecord,
  type DailyMarketSummary,
} from '../utils/marketMath';
import { MarketPriceChart } from './MarketPriceChart';

interface MarketPriceSectionProps {
  history: DailyMarketSummary[];
  loading: boolean;
  error: string | null;
  freshnessWarning: string | null;
  sourceUrl: string;
  lastFetchedAt: string | null;
  onRefresh: () => Promise<void>;
}

export function MarketPriceSection({
  history,
  loading,
  error,
  freshnessWarning,
  sourceUrl,
  lastFetchedAt,
  onRefresh,
}: MarketPriceSectionProps) {
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [refreshing, setRefreshing] = useState(false);

  const latest = history.length > 0 ? history[history.length - 1] : null;
  const trend = useMemo(() => computePriceTrend(history), [history]);
  const chartData = useMemo(() => filterHistoryByRange(history, range), [history, range]);
  const latestAuctionRows: AuctionRecord[] = latest ? latest.records : [];

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <section
      id="market-price"
      className="py-16 sm:py-20 bg-[#F3EFE6] border-y border-[#E2DDD2]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium tracking-wide uppercase text-[#2E6647]">
              Official Auction Benchmark · Small Cardamom (India)
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#113826]">
              Today&apos;s Cardamom Market Price
            </h2>
            <p className="text-sm text-[#4C5F54]">
              Official Spices Board of India daily auction rates. Note: Official auction benchmarks are shown for market transparency and are separate from our direct plantation selling prices below.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#CFC7B8] bg-white text-sm font-medium text-[#113826] hover:bg-[#FAF8F3] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Syncing…' : 'Sync Live Rates'}
            </button>

            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium text-[#2E6647] hover:text-[#113826] hover:underline whitespace-nowrap shrink-0"
            >
              Spices Board
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Data Freshness / Fallback Warning */}
        {(freshnessWarning || error) && (
          <div
            role="status"
            className="flex items-start gap-3 p-4 rounded-lg bg-[#FEF3C7] border border-[#E7C273] text-[#78350F] text-sm"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#B45309]" />
            <div className="space-y-1">
              <p className="font-medium">
                {error || freshnessWarning}
              </p>
              {latest && (
                <p className="text-xs text-[#92400E]">
                  Original Auction Date Displayed: <span className="font-mono font-semibold">{latest.auctionDateDisplay}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && !latest ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-32 rounded-xl bg-white border border-[#E2DDD2] animate-pulse p-6"
              />
            ))}
          </div>
        ) : latest ? (
          <>
            {/* Latest Auction KPI Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Average Price */}
              <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-2">
                <p className="text-xs font-medium text-[#4C5F54]">
                  Latest Available Auction Average
                </p>
                <p className="font-mono tabular-nums text-3xl font-semibold text-[#113826]">
                  {formatINR(latest.avgPrice, 2)}
                  <span className="text-sm font-normal text-[#4C5F54]"> / KG</span>
                </p>
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  {trend.direction === 'up' && (
                    <span className="inline-flex items-center gap-1 text-[#166534]">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Increased {formatINR(Math.abs(trend.deltaAmount), 2)} ({trend.deltaPercent > 0 ? '+' : ''}{trend.deltaPercent}%) vs {trend.previousDateDisplay}
                    </span>
                  )}
                  {trend.direction === 'down' && (
                    <span className="inline-flex items-center gap-1 text-[#991B1B]">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      Decreased {formatINR(Math.abs(trend.deltaAmount), 2)} ({trend.deltaPercent}%) vs {trend.previousDateDisplay}
                    </span>
                  )}
                  {trend.direction === 'flat' && (
                    <span className="inline-flex items-center gap-1 text-[#4C5F54]">
                      <Minus className="w-3.5 h-3.5" />
                      Unchanged vs previous session
                    </span>
                  )}
                </div>
              </div>

              {/* Minimum Price */}
              <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-2">
                <p className="text-xs font-medium text-[#4C5F54]">Minimum Price</p>
                <p className="font-mono tabular-nums text-3xl font-semibold text-[#14241C]">
                  {formatINR(latest.minPrice)}
                  <span className="text-sm font-normal text-[#4C5F54]"> / KG</span>
                </p>
                <p className="text-xs text-[#4C5F54]">
                  Lowest accepted lot rate on {latest.auctionDateDisplay}
                </p>
              </div>

              {/* Maximum Price */}
              <div className="bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-2">
                <p className="text-xs font-medium text-[#4C5F54]">Maximum Price</p>
                <p className="font-mono tabular-nums text-3xl font-semibold text-[#C88A1E]">
                  {formatINR(latest.maxPrice)}
                  <span className="text-sm font-normal text-[#4C5F54]"> / KG</span>
                </p>
                <p className="text-xs text-[#4C5F54]">
                  Peak bold-grade auction bid on {latest.auctionDateDisplay}
                </p>
              </div>

              {/* Auction Metadata */}
              <div className="bg-[#113826] text-[#FAF8F3] rounded-xl p-6 space-y-2">
                <p className="text-xs font-medium text-[#C6D6CC]">Latest Auction Session</p>
                <p className="font-mono tabular-nums text-2xl font-semibold">
                  {latest.auctionDateDisplay}
                </p>
                <p className="text-xs text-[#D5E1DA] leading-relaxed">
                  Source: {latest.sourceType === 'spices_board' ? 'Spices Board of India' : 'Admin Fallback Entry'}
                </p>
                <p className="text-xs text-[#B6CBC0]">
                  {latest.totalQtySoldKg > 0
                    ? `Qty Sold: ${latest.totalQtySoldKg.toLocaleString('en-IN')} KG · ${latest.totalLots} lots`
                    : latest.auctioneers[0] || 'Official Auction Record'}
                </p>
              </div>
            </div>

            {/* Historical Price Chart + Auctioneer Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Line Chart (7D / 30D / 90D) */}
              <div className="lg:col-span-7 bg-white border border-[#E2DDD2] rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#113826]">
                      Auction Price Movement
                    </h3>
                    <p className="text-xs text-[#4C5F54]">
                      Showing {chartData.length} recorded auction sessions · Last synced{' '}
                      {lastFetchedAt
                        ? new Date(lastFetchedAt).toLocaleDateString('en-IN')
                        : latest.auctionDateDisplay}
                    </p>
                  </div>

                  {/* Interactive Segmented Range Tabs */}
                  <div
                    role="group"
                    aria-label="Chart date range"
                    className="inline-flex items-center gap-1 p-1 bg-[#F3EFE6] rounded-lg border border-[#E2DDD2]"
                  >
                    {([7, 30, 90] as const).map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setRange(days)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          range === days
                            ? 'bg-[#113826] text-[#FAF8F3]'
                            : 'text-[#4C5F54] hover:text-[#113826]'
                        }`}
                      >
                        {days} Days
                      </button>
                    ))}
                  </div>
                </div>

                <MarketPriceChart data={chartData} />
              </div>

              {/* Latest Auctioneer Breakdown Table */}
              <div className="lg:col-span-5 bg-white border border-[#E2DDD2] rounded-xl p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-1">
                  <h3 className="font-serif text-lg font-semibold text-[#113826]">
                    Auctioneer Session Details
                  </h3>
                  <p className="text-xs text-[#4C5F54]">
                    Auction date: <span className="font-mono">{latest.auctionDateDisplay}</span>
                  </p>
                </div>

                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2DDD2] text-[#4C5F54]">
                        <th className="py-2 pr-3 font-medium">Auctioneer</th>
                        <th className="py-2 px-2 font-medium text-right">Min</th>
                        <th className="py-2 px-2 font-medium text-right">Max</th>
                        <th className="py-2 pl-2 font-medium text-right">Avg (₹/KG)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4]">
                      {latestAuctionRows.map((row, idx) => (
                        <tr key={`${row.auctioneer}-${idx}`} className="hover:bg-[#FAF8F3]">
                          <td className="py-3 pr-3 font-medium text-[#14241C]">
                            <div>{row.auctioneer}</div>
                            {row.qtySoldKg > 0 && (
                              <div className="text-[11px] text-[#4C5F54] font-mono tabular-nums">
                                {row.lots} lots · {row.qtySoldKg.toLocaleString('en-IN')} KG sold
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums text-[#4C5F54]">
                            {formatINR(row.minPrice)}
                          </td>
                          <td className="py-3 px-2 text-right font-mono tabular-nums text-[#4C5F54]">
                            {formatINR(row.maxPrice)}
                          </td>
                          <td className="py-3 pl-2 text-right font-mono tabular-nums font-semibold text-[#113826]">
                            {formatINR(row.avgPrice, 2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-[11px] text-[#4C5F54] border-t border-[#EFECE4] pt-3">
                  Data Source: Spices Board of India · Prices are official e-auction rates and differ from direct estate retail/wholesale selling rates.
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white border border-[#E2DDD2] rounded-xl p-8 text-center space-y-3">
            <p className="text-sm text-[#4C5F54]">
              Market auction data could not be loaded automatically. An administrator can enter a manual fallback rate in the Admin Dashboard or retry syncing.
            </p>
            <button
              type="button"
              onClick={handleManualRefresh}
              className="px-4 py-2 rounded-lg bg-[#113826] text-[#FAF8F3] text-sm font-medium"
            >
              Retry Live Sync
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
