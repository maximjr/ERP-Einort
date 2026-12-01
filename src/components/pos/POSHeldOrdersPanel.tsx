import React from 'react';
import { PlayCircle } from 'lucide-react';
import { HeldSale, SystemPreferences } from '../../types/erp';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

interface POSHeldOrdersPanelProps {
  heldSales: HeldSale[];
  currency: SystemPreferences['currency'];
  dateFormat: SystemPreferences['dateFormat'];
  onResume: (holdId: string) => void;
  onDiscard: (holdId: string) => void;
  onBackToTerminal: () => void;
}

export const POSHeldOrdersPanel: React.FC<POSHeldOrdersPanelProps> = ({
  heldSales,
  currency,
  dateFormat,
  onResume,
  onDiscard,
  onBackToTerminal,
}) => {
  if (heldSales.length === 0) {
    return (
      <div className="no-print">
        <EmptyState
          title="No suspended sales on hold"
          description="Use the Hold button inside the POS terminal cart to pause a customer order and resume it later."
          actionLabel="Return to Terminal"
          onAction={onBackToTerminal}
        />
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs no-print">
      <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
        Held / Suspended Orders
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {heldSales.map((hold) => {
          const holdTotal = hold.items.reduce(
            (s, i) => s + i.unitPrice * i.quantity,
            0
          );
          return (
            <div
              key={hold.id}
              className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3 bg-slate-50/40"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#1D4ED8]">
                    {hold.reference}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {formatDateTime(hold.heldAt, dateFormat)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1">
                  {hold.customerLabel}
                </p>
                {hold.note && (
                  <p className="text-xs text-slate-500 mt-0.5">{hold.note}</p>
                )}
                <ul className="mt-2.5 text-xs text-slate-600 space-y-1">
                  {hold.items.map((item) => (
                    <li key={item.productId} className="flex justify-between gap-2">
                      <span className="truncate">
                        {item.quantity}× {item.name}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {formatCurrency(item.unitPrice * item.quantity, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {formatCurrency(holdTotal, currency)}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onDiscard(hold.id)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    Discard
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => onResume(hold.id)}
                    iconLeft={<PlayCircle className="w-3.5 h-3.5" />}
                  >
                    Resume Cart
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
