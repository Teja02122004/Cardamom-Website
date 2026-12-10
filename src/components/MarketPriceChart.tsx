import { useMemo, useState } from 'react';
import { formatINR } from '../utils/formatting';
import type { DailyMarketSummary } from '../utils/marketMath';

interface MarketPriceChartProps {
  data: DailyMarketSummary[];
}

export function MarketPriceChart({ data }: MarketPriceChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chart = useMemo(() => {
    if (data.length === 0) return null;

    const width = 760;
    const height = 270;
    const pad = { top: 20, right: 24, bottom: 38, left: 68 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;

    const allPrices = data.flatMap((d) => [d.minPrice, d.avgPrice, d.maxPrice]).filter((n) => n > 0);
    const rawMin = Math.min(...allPrices);
    const rawMax = Math.max(...allPrices);
    const span = Math.max(rawMax - rawMin, 200);
    const yMin = Math.floor((rawMin - span * 0.12) / 50) * 50;
    const yMax = Math.ceil((rawMax + span * 0.12) / 50) * 50;

    const xAt = (idx: number) =>
      data.length === 1 ? pad.left + innerW / 2 : pad.left + (idx / (data.length - 1)) * innerW;

    const yAt = (val: number) =>
      pad.top + innerH - ((val - yMin) / Math.max(yMax - yMin, 1)) * innerH;

    const avgPath = data
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(d.avgPrice).toFixed(1)}`)
      .join(' ');

    const maxPath = data
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(d.maxPrice).toFixed(1)}`)
      .join(' ');

    const minPath = data
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(d.minPrice).toFixed(1)}`)
      .join(' ');

    const areaPath =
      data.length > 1
        ? `${avgPath} L ${xAt(data.length - 1).toFixed(1)} ${(pad.top + innerH).toFixed(1)} L ${xAt(0).toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const val = Math.round(yMin + t * (yMax - yMin));
      return { val, y: yAt(val) };
    });

    return { width, height, pad, innerW, innerH, xAt, yAt, avgPath, maxPath, minPath, areaPath, yTicks };
  }, [data]);

  if (!chart || data.length === 0) {
    return (
      <div className="h-[250px] flex items-center justify-center text-sm text-[#4C5F54] border border-dashed border-[#D8D1C4] rounded-lg">
        No auction price history available for this period yet.
      </div>
    );
  }

  const activePoint = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : data[data.length - 1];
  const activeIndex = hoverIdx !== null && data[hoverIdx] ? hoverIdx : data.length - 1;

  return (
    <div className="space-y-3">
      {/* Legend & Active Inspect Readout */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#4C5F54]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#113826]">
            <span className="w-3 h-0.5 bg-[#113826] inline-block" aria-hidden="true" />
            Average Price
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#C88A1E] inline-block" aria-hidden="true" />
            Maximum Price
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#6E8577] inline-block" aria-hidden="true" />
            Minimum Price
          </span>
        </div>

        <div className="font-mono tabular-nums text-[#14241C] flex flex-wrap items-center gap-3">
          <span className="text-[#4C5F54]">{activePoint.auctionDateDisplay}</span>
          <span>Avg {formatINR(activePoint.avgPrice)}</span>
          <span aria-hidden="true">·</span>
          <span>Max {formatINR(activePoint.maxPrice)}</span>
          <span aria-hidden="true">·</span>
          <span>Min {formatINR(activePoint.minPrice)}</span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          className="w-full h-auto min-w-[480px] select-none"
          role="img"
          aria-label="Small Cardamom auction price movement chart"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal gridlines */}
          {chart.yTicks.map((tick) => (
            <g key={tick.val}>
              <line
                x1={chart.pad.left}
                y1={tick.y}
                x2={chart.width - chart.pad.right}
                y2={tick.y}
                stroke="#E5E0D5"
                strokeWidth="1"
              />
              <text
                x={chart.pad.left - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-[#4C5F54] text-[11px] font-mono tabular-nums"
              >
                {formatINR(tick.val)}
              </text>
            </g>
          ))}

          {/* Subtle area under avg curve */}
          {chart.areaPath && (
            <path d={chart.areaPath} fill="#113826" fillOpacity="0.06" />
          )}

          {/* Min & Max reference lines */}
          <path
            d={chart.maxPath}
            fill="none"
            stroke="#C88A1E"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <path
            d={chart.minPath}
            fill="none"
            stroke="#6E8577"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          {/* Primary Average Price Line */}
          <path
            d={chart.avgPath}
            fill="none"
            stroke="#113826"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Active vertical guide */}
          <line
            x1={chart.xAt(activeIndex)}
            y1={chart.pad.top}
            x2={chart.xAt(activeIndex)}
            y2={chart.height - chart.pad.bottom}
            stroke="#C88A1E"
            strokeWidth="1"
            strokeDasharray="2 2"
          />

          {/* Interactive nodes + X-axis date labels */}
          {data.map((pt, idx) => {
            const cx = chart.xAt(idx);
            const cy = chart.yAt(pt.avgPrice);
            const showLabel =
              idx === 0 ||
              idx === data.length - 1 ||
              (data.length > 6 && idx % Math.ceil(data.length / 5) === 0);

            return (
              <g key={pt.auctionDateIso}>
                {showLabel && (
                  <text
                    x={cx}
                    y={chart.height - 12}
                    textAnchor="middle"
                    className="fill-[#4C5F54] text-[10px] font-mono tabular-nums"
                  >
                    {pt.auctionDateDisplay.slice(0, 5)}
                  </text>
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={idx === activeIndex ? 5 : 3}
                  fill={idx === activeIndex ? '#C88A1E' : '#113826'}
                  stroke="#FAF8F3"
                  strokeWidth="1.5"
                />
                <rect
                  x={cx - Math.max(chart.innerW / Math.max(data.length * 2, 2), 10)}
                  y={chart.pad.top}
                  width={Math.max(chart.innerW / Math.max(data.length, 1), 20)}
                  height={chart.innerH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(idx)}
                  onClick={() => setHoverIdx(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
