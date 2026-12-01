import React from 'react';

export interface MetricItem {
  label: string;
  value: string | number;
  detail?: string;
  tone?: 'default' | 'positive' | 'warning' | 'danger' | 'accent';
}

interface MetricStripProps {
  items: MetricItem[];
  columns?: 3 | 4 | 6;
}

const VALUE_TONE: Record<NonNullable<MetricItem['tone']>, string> = {
  default: 'text-slate-900',
  positive: 'text-emerald-700',
  warning: 'text-amber-700',
  danger: 'text-red-600',
  accent: 'text-[#081322]',
};

export const MetricStrip: React.FC<MetricStripProps> = ({
  items,
  columns = 4,
}) => {
  const gridCols =
    columns === 6
      ? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-6'
      : columns === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : 'grid-cols-2 lg:grid-cols-4';

  return (
    <div
      className={`grid ${gridCols} bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs`}
    >
      {items.map((item, idx) => (
        <div
          key={item.label}
          className={`px-4 py-4 sm:px-5 sm:py-4.5 border-slate-200 ${
            idx > 0 ? 'border-t sm:border-t-0 sm:border-l' : ''
          } ${
            columns === 6 && idx >= 2
              ? 'border-t xl:border-t-0'
              : columns === 4 && idx >= 2
                ? 'border-t lg:border-t-0'
                : ''
          }`}
        >
          <div className="text-[12px] font-medium text-slate-500 truncate">
            {item.label}
          </div>
          <div
            className={`mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums tracking-tight truncate ${
              VALUE_TONE[item.tone || 'default']
            }`}
          >
            {item.value}
          </div>
          {item.detail && (
            <div className="mt-1 text-[11px] text-slate-400 truncate">
              {item.detail}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
