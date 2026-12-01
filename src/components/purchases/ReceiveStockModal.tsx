import React from 'react';
import { PurchaseOrder } from '../../types/erp';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { FormField, SelectInput } from '../ui/FormControls';

interface ReceiveStockModalProps {
  purchase: PurchaseOrder | null;
  onClose: () => void;
  receiveQtys: Record<string, number>;
  onChangeReceiveQty: (productId: string, qty: number, maxOutstanding: number) => void;
  paymentStatus: PurchaseOrder['paymentStatus'];
  onChangePaymentStatus: (status: PurchaseOrder['paymentStatus']) => void;
  onConfirm: (e: React.FormEvent) => void;
}

export const ReceiveStockModal: React.FC<ReceiveStockModalProps> = ({
  purchase,
  onClose,
  receiveQtys,
  onChangeReceiveQty,
  paymentStatus,
  onChangePaymentStatus,
  onConfirm,
}) => {
  const totalReceivingNow = purchase
    ? purchase.items.reduce((sum, item) => {
        const remaining = Math.max(0, item.orderedQty - item.receivedQty);
        const qty = Math.min(remaining, Math.max(0, receiveQtys[item.productId] || 0));
        return sum + qty;
      }, 0)
    : 0;

  const paymentChanged = Boolean(
    purchase && paymentStatus !== purchase.paymentStatus
  );

  return (
    <Modal
      open={Boolean(purchase)}
      onClose={onClose}
      title={`Confirm Stock Receiving · ${purchase?.referenceNo || ''}`}
      subtitle={`Supplier: ${purchase?.supplierName || ''}`}
      size="md"
    >
      {purchase && (
        <form onSubmit={onConfirm} className="space-y-4">
          <div className="space-y-2.5">
            {purchase.items.map((item) => {
              const remaining = Math.max(0, item.orderedQty - item.receivedQty);
              const val = Math.min(remaining, receiveQtys[item.productId] ?? 0);

              return (
                <div
                  key={item.productId}
                  className={`p-3 border rounded-md flex items-center justify-between gap-3 ${
                    remaining === 0
                      ? 'border-slate-100 bg-slate-50/70 opacity-65'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {item.productName}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                      Ordered: {item.orderedQty} · Received: {item.receivedQty} ·{' '}
                      <span className="font-semibold text-slate-800">
                        Outstanding: {remaining}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="text-[11px] text-slate-500">
                      Receive Now:
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={remaining}
                      disabled={remaining === 0}
                      value={val}
                      onChange={(e) =>
                        onChangeReceiveQty(
                          item.productId,
                          Number(e.target.value) || 0,
                          remaining
                        )
                      }
                      className="w-20 h-8 px-2 text-xs font-mono border border-slate-300 rounded text-center tabular-nums disabled:bg-slate-100"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <FormField label="Update Payment Status">
            <SelectInput
              value={paymentStatus}
              onChange={(e) =>
                onChangePaymentStatus(
                  e.target.value as PurchaseOrder['paymentStatus']
                )
              }
            >
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Unpaid">Unpaid</option>
            </SelectInput>
          </FormField>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between text-xs">
            <span className="text-slate-600">Total Units Being Received</span>
            <span className="font-mono font-bold text-slate-900 tabular-nums">
              {totalReceivingNow} unit(s)
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={totalReceivingNow === 0 && !paymentChanged}
            >
              Confirm &amp; Add to Inventory
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
