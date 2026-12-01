import React from 'react';
import { Printer } from 'lucide-react';
import {
  BusinessLocation,
  SaleTransaction,
  SalesSettings,
  SystemPreferences,
} from '../../types/erp';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface POSReceiptModalProps {
  sale: SaleTransaction | null;
  onClose: () => void;
  activeBusiness: BusinessLocation;
  salesSettings: SalesSettings;
  currency: SystemPreferences['currency'];
  dateFormat: SystemPreferences['dateFormat'];
}

export const POSReceiptModal: React.FC<POSReceiptModalProps> = ({
  sale,
  onClose,
  activeBusiness,
  salesSettings,
  currency,
  dateFormat,
}) => {
  const headerTitle =
    activeBusiness.id !== 'biz-douala' &&
    salesSettings.receiptHeader === 'EINORT RETAIL FLAGSHIP'
      ? activeBusiness.name.toUpperCase()
      : salesSettings.receiptHeader;

  return (
    <Modal
      open={Boolean(sale)}
      onClose={onClose}
      title="Sale Completed & Receipt"
      subtitle="Preview or print 80mm customer receipt."
      size="sm"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button
            type="button"
            variant="navy"
            onClick={() => window.print()}
            iconLeft={<Printer className="w-4 h-4" />}
          >
            Print Receipt
          </Button>
        </>
      }
    >
      {sale && (
        <div className="bg-slate-50 border border-slate-200 rounded-md p-5 font-mono text-xs text-slate-800 space-y-3">
          <div className="text-center border-b border-dashed border-slate-300 pb-3">
            <div className="font-bold text-sm text-slate-900">{headerTitle}</div>
            <div className="text-[11px] font-medium text-slate-600">
              {activeBusiness.branchLabel}
            </div>
            <div>{activeBusiness.address}</div>
            <div>
              {activeBusiness.city}, {activeBusiness.country} ·{' '}
              {activeBusiness.phone}
            </div>
            {activeBusiness.taxId && (
              <div className="text-[11px] text-slate-500 mt-1">
                NIU: {activeBusiness.taxId}
              </div>
            )}
          </div>

          <div className="space-y-1 border-b border-dashed border-slate-300 pb-3">
            <div className="flex justify-between">
              <span>Receipt:</span>
              <span className="font-bold">{sale.receiptNo}</span>
            </div>
            <div className="flex justify-between">
              <span>Date:</span>
              <span>{formatDateTime(sale.date, dateFormat)}</span>
            </div>
            <div className="flex justify-between">
              <span>Cashier:</span>
              <span>{sale.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span>Customer:</span>
              <span>{sale.customerName}</span>
            </div>
          </div>

          <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-3">
            {sale.items.map((item) => (
              <div key={item.productId} className="flex justify-between gap-2">
                <span className="truncate">
                  {item.quantity}× {item.name}
                  {item.returnedQty ? ` (-${item.returnedQty} ret.)` : ''}
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatCurrency(item.unitPrice * item.quantity, currency)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="tabular-nums">
                {formatCurrency(sale.subtotal, currency)}
              </span>
            </div>
            {sale.discountAmount > 0 && (
              <div className="flex justify-between">
                <span>Discount:</span>
                <span className="tabular-nums">
                  -{formatCurrency(sale.discountAmount, currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span>{salesSettings.taxLabel}:</span>
              <span className="tabular-nums">
                {formatCurrency(sale.taxAmount, currency)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-300">
              <span>TOTAL:</span>
              <span className="tabular-nums">
                {formatCurrency(sale.total, currency)}
              </span>
            </div>
            {(sale.returnedAmount || 0) > 0 && (
              <div className="flex justify-between text-red-700">
                <span>Refunded:</span>
                <span className="tabular-nums">
                  -{formatCurrency(sale.returnedAmount || 0, currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between pt-1">
              <span>Paid ({sale.paymentMethod}):</span>
              <span className="tabular-nums">
                {formatCurrency(sale.amountReceived, currency)}
              </span>
            </div>
            {sale.changeDue > 0 && (
              <div className="flex justify-between">
                <span>Change:</span>
                <span className="tabular-nums">
                  {formatCurrency(sale.changeDue, currency)}
                </span>
              </div>
            )}
          </div>

          <div className="text-center text-[11px] text-slate-500 pt-3 border-t border-dashed border-slate-300">
            {salesSettings.receiptFooter}
          </div>
        </div>
      )}
    </Modal>
  );
};
