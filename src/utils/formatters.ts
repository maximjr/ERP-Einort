import { SystemPreferences } from '../types/erp';

const CURRENCY_DECIMALS: Record<string, number> = {
  XAF: 0,
  NGN: 0,
  EUR: 2,
  USD: 2,
  GBP: 2,
};

export function formatCurrency(
  amount: number,
  currency: SystemPreferences['currency'] = 'XAF'
): string {
  const decimals = CURRENCY_DECIMALS[currency] ?? 0;
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const formattedNumber = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.round(safeAmount * Math.pow(10, decimals)) / Math.pow(10, decimals));

  if (currency === 'XAF') return `${formattedNumber} XAF`;
  if (currency === 'EUR') return `€${formattedNumber}`;
  if (currency === 'USD') return `$${formattedNumber}`;
  if (currency === 'GBP') return `£${formattedNumber}`;
  if (currency === 'NGN') return `₦${formattedNumber}`;
  return `${formattedNumber} ${currency}`;
}

export function formatDate(
  isoString: string,
  format: SystemPreferences['dateFormat'] = 'DD/MM/YYYY'
): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  if (format === 'YYYY-MM-DD') return `${year}-${month}-${day}`;
  if (format === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  return `${day}/${month}/${year}`;
}

export function formatDateTime(
  isoString: string,
  format: SystemPreferences['dateFormat'] = 'DD/MM/YYYY'
): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const time = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${formatDate(isoString, format)} · ${time}`;
}

export function formatShortDate(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function generateId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 7)}-${Date.now().toString(36).slice(-4)}`;
}

export function getNextSequentialRef(
  existingRefs: string[],
  prefix: string,
  padLength = 4,
  minStart = 1
): string {
  let maxNum = minStart - 1;
  for (const ref of existingRefs) {
    if (!ref.startsWith(prefix)) continue;
    const suffix = ref.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(padLength, '0')}`;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
