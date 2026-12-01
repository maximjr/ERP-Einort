import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { Product } from '../../types/erp';

interface ProductVisualProps {
  product: Pick<Product, 'name' | 'category' | 'imageUrl' | 'visualTheme'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const THEME_PALETTES: Record<
  NonNullable<Product['visualTheme']>,
  { bg: string; fg: string; accent: string; label: string }
> = {
  coffee: { bg: '#F1F5F9', fg: '#0B192C', accent: '#78350F', label: 'ARABICA' },
  oil: { bg: '#FEF9C3', fg: '#713F12', accent: '#CA8A04', label: 'COOKING OIL' },
  flour: { bg: '#F5F5F4', fg: '#44403C', accent: '#A8A29E', label: 'PLANTAIN' },
  cocoa: { bg: '#F3F4F6', fg: '#1F2937', accent: '#7C2D12', label: 'COCOA' },
  water: { bg: '#EFF6FF', fg: '#1E3A8A', accent: '#2563EB', label: 'SPRING WATER' },
  rice: { bg: '#F8FAFC', fg: '#0F172A', accent: '#475569', label: 'NDOP RICE' },
  beans: { bg: '#FEF2F2', fg: '#7F1D1D', accent: '#B91C1C', label: 'RED BEANS' },
  pepper: { bg: '#F8FAFC', fg: '#1E293B', accent: '#64748B', label: 'PENJA IGP' },
  soap: { bg: '#ECFEFF', fg: '#164E63', accent: '#0891B2', label: 'AZUR SOAP' },
  chocolate: { bg: '#F5F3FF', fg: '#1E1B4B', accent: '#6D28D9', label: 'DARK 70%' },
  juice: { bg: '#FFFBEB', fg: '#78350F', accent: '#D97706', label: 'PINEAPPLE' },
  milk: { bg: '#EFF6FF', fg: '#0B192C', accent: '#1D4ED8', label: 'FORTIFIED' },
};

export const ProductVisual: React.FC<ProductVisualProps> = ({
  product,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-10 h-10 rounded'
      : size === 'lg'
        ? 'w-full aspect-[4/3] rounded-md'
        : 'w-14 h-14 rounded-md';

  if (product.imageUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden bg-slate-100 border border-slate-200 shrink-0 ${dims} ${className}`}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const palette = product.visualTheme
    ? THEME_PALETTES[product.visualTheme]
    : { bg: '#F1F5F9', fg: '#0B192C', accent: '#1D4ED8', label: product.category.slice(0, 10).toUpperCase() };

  if (size === 'sm') {
    return (
      <div
        className={`flex items-center justify-center border border-slate-200 shrink-0 ${dims} ${className}`}
        style={{ backgroundColor: palette.bg, color: palette.fg }}
        aria-hidden="true"
      >
        <Package className="w-4 h-4" strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center border border-slate-200 overflow-hidden shrink-0 select-none ${dims} ${className}`}
      style={{ backgroundColor: palette.bg }}
    >
      <svg
        viewBox="0 0 120 90"
        className="w-full h-full"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="120" height="90" fill={palette.bg} />
        <rect
          x="36"
          y="16"
          width="48"
          height="58"
          rx="4"
          fill="#FFFFFF"
          stroke={palette.fg}
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />
        <rect x="36" y="16" width="48" height="10" rx="2" fill={palette.fg} fillOpacity="0.9" />
        <rect x="44" y="34" width="32" height="4" rx="2" fill={palette.accent} />
        <rect x="44" y="43" width="24" height="3" rx="1.5" fill={palette.fg} fillOpacity="0.25" />
        <rect x="44" y="50" width="28" height="3" rx="1.5" fill={palette.fg} fillOpacity="0.18" />
        <text
          x="60"
          y="66"
          textAnchor="middle"
          fill={palette.fg}
          fontSize="6.5"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
          letterSpacing="0.6"
        >
          {palette.label}
        </text>
      </svg>
    </div>
  );
};
