import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  Product,
  PurchaseLineItem,
  PurchaseOrder,
  SystemPreferences,
} from '../../types/erp';
import { formatCurrency } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { FormField, SelectInput, TextInput } from '../ui/FormControls';

interface NewPurchaseModalProps {
  open: boolean;
  onClose: () => void;
  supplierName: string;
  onSupplierNameChange: (val: string) => void;
  supplierPhone: string;
  onSupplierPhoneChange: (val: string) => void;
  paymentStatus: PurchaseOrder['paymentStatus'];
  onPaymentStatusChange: (val: PurchaseOrder['paymentStatus']) => void;
  poNotes: string;
  onPoNotesChange: (val: string) => void;
  lines: PurchaseLineItem[];
  onAddLine: () => void;
  onUpdateLineProduct: (idx: number, productId: string) => void;
  onUpdateLineQty: (idx: number, qty: number) => void;
  onUpdateLineCost: (idx: number, cost: number) => void;
  onRemoveLine: (idx: number) => void;
  activeProducts: Product[];
  currency: SystemPreferences['currency'];
  onSubmit: (e: React.FormEvent) => void;
}

export const NewPurchaseModal: React.FC<NewPurchaseModalProps> = ({
  open,
  onClose,
  supplierName,
  onSupplierNameChange,
  supplierPhone,
  onSupplierPhoneChange,
  paymentStatus,
  onPaymentStatusChange,
  poNotes,
  onPoNotesChange,
  lines,
  onAddLine,
  onUpdateLineProduct,
  onUpdateLineQty,
  onUpdateLineCost,
  onRemoveLine,
  activeProducts,
  currency,
  onSubmit,
}) => {
  const totalCost = lines.reduce(
    (sum, l) => sum + Math.max(1, l.orderedQty) * Math.max(0, l.unitCost),
    0
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Stock Purchase Order"
      subtitle="Record supplier replenishment order."
      size="lg"
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Supplier Name" required>
            <TextInput
              required
              value={supplierName}
              onChange={(e) => onSupplierNameChange(e.target.value)}
              placeholder="e.g. SOCAPALM Distribution"
            />
          </FormField>
          <FormField label="Supplier Phone">
            <TextInput
              type="tel"
              value={supplierPhone}
              onChange={(e) => onSupplierPhoneChange(e.target.value)}
              className="font-mono"
            />
          </FormField>
          <FormField label="Payment Status">
            <SelectInput
              value={paymentStatus}
              onChange={(e) =>
                onPaymentStatusChange(
                  e.target.value as PurchaseOrder['paymentStatus']
                )
              }
            >
              <option value="Unpaid">Unpaid</option>
              <option value="Partial">Partial Deposit</option>
              <option value="Paid">Paid in Full</option>
            </SelectInput>
          </FormField>
          <FormField label="Delivery Notes">
            <TextInput
              value={poNotes}
              onChange={(e) => onPoNotesChange(e.target.value)}
              placeholder="Expected arrival or bay notes"
            />
          </FormField>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-900">
              Purchased Products
            </h3>
            <button
              type="button"
              disabled={activeProducts.length === 0}
              onClick={onAddLine}
              className="text-xs font-medium text-[#1D4ED8] hover:underline inline-flex items-center gap-1 disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Line</span>
            </button>
          </div>

          {activeProducts.length === 0 ? (
            <div className="p-4 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-md text-center">
              No active products exist in this workspace. Add catalog items before creating a purchase order.
            </div>
          ) : (
            <div className="space-y-2">
              {lines.map((line, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-md border border-slate-200"
                >
                  <div className="col-span-12 sm:col-span-5">
                    <SelectInput
                      value={line.productId}
                      onChange={(e) => onUpdateLineProduct(idx, e.target.value)}
                      className="h-8 text-xs"
                    >
                      {activeProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                  <div className="col-span-4 sm:col-span-3">
                    <TextInput
                      type="number"
                      min="1"
                      required
                      value={line.orderedQty}
                      onChange={(e) =>
                        onUpdateLineQty(
                          idx,
                          Math.max(1, Math.floor(Number(e.target.value) || 1))
                        )
                      }
                      placeholder="Qty"
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="col-span-6 sm:col-span-3">
                    <TextInput
                      type="number"
                      min="0"
                      required
                      value={line.unitCost}
                      onChange={(e) =>
                        onUpdateLineCost(
                          idx,
                          Math.max(0, Number(e.target.value) || 0)
                        )
                      }
                      placeholder="Unit cost"
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 text-right">
                    <button
                      type="button"
                      disabled={lines.length === 1}
                      onClick={() => onRemoveLine(idx)}
                      aria-label="Remove line"
                      className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500">Order Total: </span>
            <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {formatCurrency(totalCost, currency)}
            </span>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={lines.length === 0 || activeProducts.length === 0}
            >
              Issue Purchase Order
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
