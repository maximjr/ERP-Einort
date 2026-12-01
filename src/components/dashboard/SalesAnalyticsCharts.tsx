import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { SystemPreferences } from '../../types/erp';

export interface DailySeriesPoint {
  label: string;
  dateKey: string;
  sales: number;
  expenses: number;
  txCount: number;
}

interface SalesAnalyticsChartsProps {
  dailySeries: DailySeriesPoint[];
  currency: SystemPreferences['currency'];
  onOpenReports: () => void;
}

export const SalesAnalyticsCharts: React.FC<SalesAnalyticsChartsProps> = ({
  dailySeries,
  currency,
  onOpenReports,
}) => {
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

  const maxSalesBar = Math.max(10000, ...dailySeries.map((d) => d.sales));
  const maxTrendVal = Math.max(
    10000,
    ...dailySeries.map((d) => Math.max(d.sales, d.expenses))
  );

  const activeTrendPoint =
    hoveredTrendIdx !== null ? dailySeries[hoveredTrendIdx] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 7-Day Sales Bar Chart */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 shadow-2xs">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
              7-Day Sales Performance
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Daily retail checkout totals across all payment channels
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenReports}
            className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Full Report</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="relative h-52 flex items-end justify-between gap-2 sm:gap-4 pt-7 pb-1 border-b border-slate-200">
          <div className="absolute inset-x-0 top-7 bottom-1 flex flex-col justify-between pointer-events-none">
            {[0, 1, 2, 3].map((line) => (
              <div
                key={line}
                className="border-t border-dashed border-slate-100 w-full"
              />
            ))}
          </div>

          {dailySeries.map((day, idx) => {
            const heightPct = Math.max(
              4,
              Math.round((day.sales / maxSalesBar) * 100)
            );
            const isHovered = hoveredBarIdx === idx;
            return (
              <div
                key={day.dateKey}
                className="relative z-10 flex-1 flex flex-col items-center h-full justify-end"
                onMouseEnter={() => setHoveredBarIdx(idx)}
                onMouseLeave={() => setHoveredBarIdx(null)}
              >
                {isHovered && (
                  <div className="absolute -top-1 z-20 px-2.5 py-1 rounded bg-[#081322] text-white text-[11px] font-mono whitespace-nowrap shadow-lg pointer-events-none">
                    {formatCurrency(day.sales, currency)} · {day.txCount} tx
                  </div>
                )}
                <div className="w-full max-w-[40px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-sm transition-colors duration-150 ${
                      day.sales > 0
                        ? isHovered
                          ? 'bg-[#1D4ED8]'
                          : 'bg-[#081322]'
                        : 'bg-slate-100'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-2 sm:gap-4 pt-2.5">
          {dailySeries.map((day) => (
            <div
              key={day.dateKey}
              className="flex-1 text-center text-[11px] text-slate-500 font-medium"
            >
              {day.label}
            </div>
          ))}
        </div>
      </section>

      {/* Revenue vs Expenses SVG Trend */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 shadow-2xs">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
              Revenue vs. Operating Expenses
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeTrendPoint
                ? `${activeTrendPoint.label}: Rev ${formatCurrency(activeTrendPoint.sales, currency)} · Exp ${formatCurrency(activeTrendPoint.expenses, currency)}`
                : 'Daily cash inflow compared against recorded expenditure'}
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#1D4ED8]" />
              Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
              Expenses
            </span>
          </div>
        </div>

        <div className="h-56 w-full">
          <svg
            viewBox="0 0 560 190"
            className="w-full h-full overflow-visible"
            aria-label="Revenue and Expenses Trend Chart"
          >
            {[0.25, 0.5, 0.75, 1].map((ratio) => (
              <line
                key={ratio}
                x1="0"
                x2="560"
                y1={165 - ratio * 140}
                y2={165 - ratio * 140}
                stroke="#F1F5F9"
                strokeDasharray="3 3"
              />
            ))}
            <line x1="0" x2="560" y1="165" y2="165" stroke="#E2E8F0" />

            <polygon
              fill="#1D4ED8"
              fillOpacity="0.06"
              points={`35,165 ${dailySeries
                .map((d, i) => {
                  const x = 35 + i * 82;
                  const y = 165 - (d.sales / maxTrendVal) * 140;
                  return `${x},${y}`;
                })
                .join(' ')} ${35 + 6 * 82},165`}
            />

            <polyline
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2.25"
              strokeLinejoin="round"
              points={dailySeries
                .map((d, i) => {
                  const x = 35 + i * 82;
                  const y = 165 - (d.sales / maxTrendVal) * 140;
                  return `${x},${y}`;
                })
                .join(' ')}
            />

            <polyline
              fill="none"
              stroke="#D97706"
              strokeWidth="2"
              strokeDasharray="4 3"
              strokeLinejoin="round"
              points={dailySeries
                .map((d, i) => {
                  const x = 35 + i * 82;
                  const y = 165 - (d.expenses / maxTrendVal) * 140;
                  return `${x},${y}`;
                })
                .join(' ')}
            />

            {dailySeries.map((d, i) => {
              const x = 35 + i * 82;
              const yRev = 165 - (d.sales / maxTrendVal) * 140;
              const yExp = 165 - (d.expenses / maxTrendVal) * 140;
              const isActive = hoveredTrendIdx === i;
              return (
                <g
                  key={d.dateKey}
                  onMouseEnter={() => setHoveredTrendIdx(i)}
                  onMouseLeave={() => setHoveredTrendIdx(null)}
                  className="cursor-pointer"
                >
                  {isActive && (
                    <line
                      x1={x}
                      x2={x}
                      y1="20"
                      y2="165"
                      stroke="#CBD5E1"
                      strokeDasharray="3 3"
                    />
                  )}
                  <rect x={x - 28} y="15" width="56" height="155" fill="transparent" />
                  <circle
                    cx={x}
                    cy={yRev}
                    r={isActive ? '5' : '3.5'}
                    fill="#1D4ED8"
                    stroke="#fff"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={x}
                    cy={yExp}
                    r={isActive ? '4.5' : '3'}
                    fill="#D97706"
                    stroke="#fff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y="184"
                    textAnchor="middle"
                    fill={isActive ? '#081322' : '#64748B'}
                    fontWeight={isActive ? '600' : '400'}
                    fontSize="11"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>
    </div>
  );
};
