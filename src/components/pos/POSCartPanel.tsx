import React from 'react';
import { Plus, Minus, Trash2, PauseCircle, CheckCircle2 } from 'lucide-react';
import {
  CartItem,
  PaymentMethod,
  SalesSettings,
  SystemPreferences,
  UserRole,
} from '../../types/erp';
import { CartCalculationResult } from '../../utils/calculations';
import { formatCurrency } from '../../utils/formatters';
import { TextInput } from '../ui/FormControls';
import { Button } from '../ui/Button';

interface POSCartPanelProps {
  cart: CartItem[];
  cartItemCount: number;
  branchLabel: string;
  currency: SystemPreferences['currency'];
  salesSettings: SalesSettings;
  currentUserRole: UserRole;
  customerName: string;
  onCustomerNameChange: (val: string) => void;
  discountType: 'percent' | 'fixed';
  onToggleDiscountType: () => void;
  discountValue: number;
  onDiscountValueChange: (val: number) => void;
  totals: CartCalculationResult;
  paymentMethod: PaymentMethod;
  onSelectPaymentMethod: (method: PaymentMethod) => void;
  amountReceived: string;
  onAmountReceivedChange: (val: string) => void;
  changeDue: number;
  onUpdateQty: (productId: string, delta: number) => void;
  onClearCart: () => void;
  onOpenHoldModal: () => void;
  onCompleteSale: () => void;
  hiddenOnMobile: boolean;
}

export const POSCartPanel: React.FC<POSCartPanelProps> = ({
  cart,
  cartItemCount,
  branchLabel,
  currency,
  salesSettings,
  currentUserRole,
  customerName,
  onCustomerNameChange,
  discountType,
  onToggleDiscountType,
  discountValue,
  onDiscountValueChange,
  totals,
  paymentMethod,
  onSelectPaymentMethod,
  amountReceived,
  onAmountReceivedChange,
  changeDue,
  onUpdateQty,
  onClearCart,
  onOpenHoldModal,
  onCompleteSale,
  hiddenOnMobile,
}) => {
  const isCashier = currentUserRole === 'Cashier';
  const maxPct = salesSettings.maxCashierDiscountPercent;
  const effectivePct =
    totals.subtotal > 0 ? (totals.discountAmount / totals.subtotal) * 100 : 0;
  const exceedsCashierCap = isCashier && effectivePct > maxPct + 0.01;

  return (
    <div
      className={`lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[80px] bg-white border border-slate-200 rounded-lg flex flex-col shadow-xs overflow-hidden ${
        hiddenOnMobile ? 'hidden lg:flex' : 'flex'
      }`}
    >
      <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Checkout Cart
          </h2>
          <p className="text-[11px] text-slate-500">
            {cartItemCount} item(s) · {branchLabel}
          </p>
        </div>
        {cart.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onOpenHoldModal}
              iconLeft={<PauseCircle className="w-3.5 h-3.5" />}
            >
              Hold
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearCart}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              Clear
            </Button>
          </div>
        )}
      </div>

      <div className="divide-y divide-slate-100 max-h-[260px] overflow-y-auto px-4">
        {cart.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Tap a product card or scan a barcode to begin checkout.
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.productId}
              className="py-3 flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  {item.name}
                </div>
                <div className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                  {formatCurrency(item.unitPrice, currency)} / {item.unit}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.productId, -1)}
                  aria-label={`Decrease ${item.name} quantity`}
                  className="w-8 h-8 flex items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.productId, 1)}
                  aria-label={`Increase ${item.name} quantity`}
                  className="w-8 h-8 flex items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="text-right min-w-[76px] shrink-0">
                <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(item.unitPrice * item.quantity, currency)}
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.productId, -item.quantity)}
                  aria-label={`Remove ${item.name}`}
                  className="text-[11px] text-slate-400 hover:text-red-600 inline-flex items-center mt-0.5 p-0.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-slate-200 bg-slate-50/60 space-y-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Customer
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              placeholder="Walk-in Customer"
              className="w-full h-8 px-2.5 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Discount ({discountType === 'percent' ? '%' : currency})
            </label>
            <div className="flex">
              <input
                type="number"
                min="0"
                max={discountType === 'percent' ? 100 : undefined}
                value={discountValue || ''}
                onChange={(e) =>
                  onDiscountValueChange(Math.max(0, Number(e.target.value) || 0))
                }
                placeholder="0"
                disabled={!salesSettings.allowDiscounts}
                className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-slate-200 rounded-l focus:outline-none focus:border-[#1D4ED8] disabled:bg-slate-100"
              />
              <button
                type="button"
                disabled={!salesSettings.allowDiscounts}
                onClick={onToggleDiscountType}
                className="h-8 px-2 text-[11px] font-mono bg-slate-200 text-slate-700 rounded-r border border-l-0 border-slate-200 hover:bg-slate-300 disabled:opacity-50 whitespace-nowrap"
              >
                {discountType === 'fixed' ? currency : '%'}
              </button>
            </div>
          </div>
        </div>

        {exceedsCashierCap && (
          <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
            Discount ({effectivePct.toFixed(1)}%) exceeds Cashier limit ({maxPct}%).
          </div>
        )}

        <div className="space-y-1.5 text-xs border-t border-slate-200 pt-3">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(totals.subtotal, currency)}
            </span>
          </div>
          {totals.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span className="font-mono tabular-nums">
                -{formatCurrency(totals.discountAmount, currency)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-slate-500">
            <span>
              {salesSettings.taxLabel} ({salesSettings.taxRate}%
              {salesSettings.taxInclusive ? ' incl.' : ''})
            </span>
            <span className="font-mono tabular-nums">
              {formatCurrency(totals.taxAmount, currency)}
            </span>
          </div>
          <div className="flex justify-between text-base font-display font-bold text-slate-900 pt-2 border-t border-slate-200">
            <span>Total Due</span>
            <span className="font-mono tabular-nums text-[#081322]">
              {formatCurrency(totals.grandTotal, currency)}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1.5">
            Payment Channel
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {salesSettings.enabledPaymentMethods.map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => onSelectPaymentMethod(method)}
                className={`h-8 px-2 text-[11px] font-medium rounded border transition-colors truncate ${
                  paymentMethod === method
                    ? 'bg-[#081322] text-white border-[#081322]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        {paymentMethod === 'Cash' && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-medium text-slate-600">
                Cash Tendered ({currency})
              </label>
              <button
                type="button"
                onClick={() => onAmountReceivedChange(String(totals.grandTotal))}
                className="text-[11px] font-medium text-[#1D4ED8] hover:underline"
              >
                Exact Amount
              </button>
            </div>
            <TextInput
              type="number"
              min="0"
              value={amountReceived}
              onChange={(e) => onAmountReceivedChange(e.target.value)}
              placeholder={String(totals.grandTotal)}
              className="font-mono"
            />
            <div className="flex flex-wrap gap-1.5">
              {[5000, 10000, 20000, 50000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => onAmountReceivedChange(String(amt))}
                  className="h-7 px-2.5 text-[11px] font-mono bg-white border border-slate-200 rounded hover:border-[#1D4ED8] tabular-nums"
                >
                  {amt.toLocaleString()}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-slate-600">Change Due</span>
              <span className="font-mono font-bold text-emerald-700 tabular-nums">
                {formatCurrency(changeDue, currency)}
              </span>
            </div>
          </div>
        )}

        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={onCompleteSale}
          disabled={cart.length === 0 || exceedsCashierCap}
          className="w-full"
          iconLeft={<CheckCircle2 className="w-4 h-4" />}
        >
          Complete Sale · {formatCurrency(totals.grandTotal, currency)}
        </Button>
      </div>
    </div>
  );
};
