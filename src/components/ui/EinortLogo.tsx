import React from 'react';

interface EinortLogoProps {
  variant?: 'dark' | 'light';
  compact?: boolean;
  showProductLabel?: boolean;
}

export const EinortLogo: React.FC<EinortLogoProps> = ({
  variant = 'dark',
  compact = false,
  showProductLabel = false,
}) => {
  const textColor = variant === 'light' ? 'text-white' : 'text-[#081322]';
  const subColor = variant === 'light' ? 'text-slate-300' : 'text-slate-500';
  const markSurface =
    variant === 'light'
      ? 'bg-white border border-white/80 shadow-xs p-1'
      : 'bg-transparent p-0.5';

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <div
        className={`w-9 h-9 rounded-md ${markSurface} flex items-center justify-center shrink-0 overflow-hidden`}
      >
        <img
          src="/assets/aistudio/8NJf3uS_-_Imgur_0dcaade9.png"
          alt="EINORT Business ERP Logo"
          className="w-full h-full object-contain"
          draggable={false}
        />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={`font-display font-bold tracking-tight text-base whitespace-nowrap ${textColor}`}
          >
            EINORT
          </span>
          {showProductLabel && (
            <span className={`text-[11px] font-medium mt-0.5 whitespace-nowrap ${subColor}`}>
              Business ERP
            </span>
          )}
        </div>
      )}
    </div>
  );
};
