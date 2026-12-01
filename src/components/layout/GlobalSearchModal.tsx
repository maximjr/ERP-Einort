import React, { useEffect, useRef, useState } from 'react';
import { Package, Receipt, Truck, Users, ArrowRight } from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { formatCurrency } from '../../utils/formatters';
import { Modal } from '../ui/Modal';
import { SearchInput } from '../ui/FormControls';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
}) => {
  const {
    state,
    activeBusiness,
    scopedProducts,
    scopedSales,
    scopedPurchases,
    navigate,
  } = useERP();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const q = query.trim().toLowerCase();

  const matchingProducts = scopedProducts
    .filter(
      (p) =>
        !p.archived &&
        (p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.includes(q))
    )
    .slice(0, 5);

  const matchingSales = scopedSales
    .filter(
      (s) =>
        s.receiptNo.toLowerCase().includes(q) ||
        (s.customerName || '').toLowerCase().includes(q)
    )
    .slice(0, 4);

  const matchingPurchases = scopedPurchases
    .filter(
      (po) =>
        po.referenceNo.toLowerCase().includes(q) ||
        po.supplierName.toLowerCase().includes(q)
    )
    .slice(0, 3);

  const matchingStaff = state.staff
    .filter(
      (st) =>
        st.name.toLowerCase().includes(q) || st.role.toLowerCase().includes(q)
    )
    .slice(0, 3);

  const currency = state.systemPreferences.currency;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Global Search"
      subtitle={`Searching ${activeBusiness.name} (${activeBusiness.branchLabel})`}
      size="md"
    >
      <div className="space-y-4">
        <SearchInput
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery('')}
          placeholder="Search by name, SKU, barcode, receipt number, supplier..."
        />

        <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
          {matchingProducts.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-1.5 px-1">
                Products ({matchingProducts.length})
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                {matchingProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      navigate('products');
                      onClose();
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Package className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {p.name}
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                          {p.sku} · {p.stock} {p.unit}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-slate-900 shrink-0">
                      {formatCurrency(p.sellingPrice, currency)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingSales.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-1.5 px-1">
                Recent Sales ({matchingSales.length})
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                {matchingSales.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      navigate('pos');
                      onClose();
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Receipt className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 font-mono">
                          {s.receiptNo}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {s.customerName} · {s.paymentMethod}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-slate-900 shrink-0">
                      {formatCurrency(s.total, currency)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingPurchases.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-1.5 px-1">
                Purchases ({matchingPurchases.length})
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                {matchingPurchases.map((po) => (
                  <button
                    key={po.id}
                    type="button"
                    onClick={() => {
                      navigate('purchases');
                      onClose();
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Truck className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {po.referenceNo} · {po.supplierName}
                        </div>
                        <div className="text-xs text-slate-500">{po.status}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingStaff.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-1.5 px-1">
                Staff Members ({matchingStaff.length})
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                {matchingStaff.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      navigate('staff');
                      onClose();
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Users className="w-4 h-4 text-slate-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">
                          {st.name}
                        </div>
                        <div className="text-xs text-slate-500">{st.role}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingProducts.length === 0 &&
            matchingSales.length === 0 &&
            matchingPurchases.length === 0 &&
            matchingStaff.length === 0 && (
              <p className="text-sm text-slate-500 text-center py-6">
                No matching records found for "{query}".
              </p>
            )}
        </div>
      </div>
    </Modal>
  );
};
