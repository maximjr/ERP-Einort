import React from 'react';
import { SaleTransaction, SystemPreferences } from '../../types/erp';
import { getRemainingReturnableQty } from '../../utils/calculations';
import { formatCurrency } from '../../utils/formatters';
import { TextInput } from '../ui/FormControls';
import { Button } from '../ui/Button';
import { StatusIndicator } from '../ui/StatusIndicator';
import { EmptyState } from '../ui/EmptyState';

interface POSReturnsPanelProps {
  sales: SaleTransaction[];
  currency: SystemPreferences['currency'];
  selectedSale: SaleTransaction | null;
  onSelectSale: (sale: SaleTransaction) => void;
  returnQtys: Record<string, number>;
  onChangeReturnQty: (productId: string, qty: number, maxReturnable: number) => void;
  returnReason: string;
  onChangeReason: (reason: string) => void;
  onSubmitReturn: (e: React.FormEvent) => void;
  onBackToTerminal: () => void;
}

export const POSReturnsPanel: React.FC<POSReturnsPanelProps> = ({
  sales,
  currency,
  selectedSale,
  onSelectSale,
  returnQtys,
  onChangeReturnQty,
  returnReason,
  onChangeReason,
  onSubmitReturn,
  onBackToTerminal,
}) => {
  const eligibleSales = sales.filter(
    (s) =>
      s.status !== 'Refunded' &&
      s.items.some((item) => getRemainingReturnableQty(item) > 0)
  );

  if (eligibleSales.length === 0) {
    return (
      <div className="no-print">
        <EmptyState
          title="No returnable receipts available"
          description="Completed or partially returned sales for this workspace will appear here for refund and restocking."
          actionLabel="Return to Terminal"
          onAction={onBackToTerminal}
        />
      </div>
    );
  }

  const totalSelectedQty = selectedSale
    ? selectedSale.items.reduce((sum, item) => {
        const remaining = getRemainingReturnableQty(item);
        const qty = Math.min(remaining, Math.max(0, returnQtys[item.productId] || 0));
        return sum + qty;
      }, 0)
    : 0;

  const estimatedRefund = selectedSale
    ? (() => {
        const ratio =
          selectedSale.subtotal > 0
            ? selectedSale.total / selectedSale.subtotal
            : 1;
        const gross = selectedSale.items.reduce((sum, item) => {
          const remaining = getRemainingReturnableQty(item);
          const qty = Math.min(remaining, Math.max(0, returnQtys[item.productId] || 0));
          return sum + qty * item.unitPrice;
        }, 0);
        return Math.min(
          Math.max(0, selectedSale.total - (selectedSale.returnedAmount || 0)),
          Math.round(gross * ratio)
        );
      })()
    : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs">
        <h2 className="font-display text-sm font-semibold text-slate-900 mb-3">
          1. Select Receipt for Return
        </h2>
        <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto space-y-1">
          {eligibleSales.map((sale) => {
            const remainingUnits = sale.items.reduce(
              (s, i) => s + getRemainingReturnableQty(i),
              0
            );
            return (
              <button
                key={sale.id}
                type="button"
                onClick={() => onSelectSale(sale)}
                className={`w-full text-left py-3 px-3 rounded-md transition-colors flex items-center justify-between gap-3 ${
                  selectedSale?.id === sale.id
                    ? 'bg-blue-50 border border-blue-200'
                    : 'hover:bg-slate-50 border border-transparent'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {sale.receiptNo}
                    </span>
                    {sale.status === 'Partially Returned' && (
                      <StatusIndicator label="Partial Return" tone="warning" />
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {sale.customerName} · {remainingUnits} returnable unit(s)
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                  {formatCurrency(sale.total - (sale.returnedAmount || 0), currency)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs">
        <h2 className="font-display text-sm font-semibold text-slate-900 mb-3">
          2. Specify Return Quantities &amp; Restock
        </h2>
        {!selectedSale ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            Select a receipt on the left to choose items for refund and restocking.
          </p>
        ) : (
          <form onSubmit={onSubmitReturn} className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 font-mono pb-2 border-b border-slate-100">
              <span>Receipt: {selectedSale.receiptNo}</span>
              <span>
                Net Balance:{' '}
                {formatCurrency(
                  selectedSale.total - (selectedSale.returnedAmount || 0),
                  currency
                )}
              </span>
            </div>

            <div className="space-y-2.5">
              {selectedSale.items.map((item) => {
                const alreadyReturned = item.returnedQty || 0;
                const remaining = getRemainingReturnableQty(item);
                const val = Math.min(remaining, returnQtys[item.productId] || 0);

                return (
                  <div
                    key={item.productId}
                    className={`flex items-center justify-between gap-3 p-3 border rounded-md ${
                      remaining === 0
                        ? 'border-slate-100 bg-slate-50/70 opacity-65'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5 tabular-nums">
                        Sold: {item.quantity} · Returned: {alreadyReturned} ·{' '}
                        <span className="font-semibold text-slate-700">
                          Returnable: {remaining}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="text-[11px] text-slate-500">Return:</label>
                      <input
                        type="number"
                        min={0}
                        max={remaining}
                        disabled={remaining === 0}
                        value={val}
                        onChange={(e) =>
                          onChangeReturnQty(
                            item.productId,
                            Number(e.target.value) || 0,
                            remaining
                          )
                        }
                        className="w-16 h-8 px-2 text-xs font-mono border border-slate-300 rounded text-center tabular-nums disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Return Reason
              </label>
              <TextInput
                value={returnReason}
                onChange={(e) => onChangeReason(e.target.value)}
                required
              />
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Estimated Refund ({totalSelectedQty} unit(s))
              </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {formatCurrency(estimatedRefund, currency)}
              </span>
            </div>

            <Button
              type="submit"
              variant="navy"
              size="md"
              disabled={totalSelectedQty === 0}
              className="w-full"
            >
              Confirm Refund &amp; Restock Inventory
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};
