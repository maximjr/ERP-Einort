import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';

interface StatusIndicatorProps {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info';
}

const TONE_CLASSES: Record<StatusIndicatorProps['tone'], string> = {
  success: 'text-emerald-700 bg-emerald-50/80 border-emerald-200/80',
  warning: 'text-amber-700 bg-amber-50/80 border-amber-200/80',
  danger: 'text-red-700 bg-red-50/80 border-red-200/80',
  info: 'text-blue-700 bg-blue-50/80 border-blue-200/80',
  neutral: 'text-slate-600 bg-slate-100 border-slate-200',
};

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  label,
  tone,
}) => {
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'danger'
          ? XCircle
          : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded border whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{label}</span>
    </span>
  );
};
