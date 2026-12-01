import React, { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  ShoppingBag,
  Receipt as ReceiptIcon,
  Clock,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { CartItem, PaymentMethod, Product, SaleTransaction } from '../types/erp';
import {
  computeCartTotals,
  computeChangeDue,
  getRemainingReturnableQty,
} from '../utils/calculations';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { Modal } from '../components/ui/Modal';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { TextInput } from '../components/ui/FormControls';
import { Button } from '../components/ui/Button';
import { DataTableShell } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { POSTerminalGrid } from '../components/pos/POSTerminalGrid';
import { POSCartPanel } from '../components/pos/POSCartPanel';
import { POSReceiptModal } from '../components/pos/POSReceiptModal';
import { POSHeldOrdersPanel } from '../components/pos/POSHeldOrdersPanel';
import { POSReturnsPanel } from '../components/pos/POSReturnsPanel';

type POSTab = 'terminal' | 'recent' | 'held' | 'returns';

export const POSPage: React.FC = () => {
  const {
    state,
    currentUser,
    activeBusiness,
    scopedProducts,
    scopedSales,
    scopedHeldSales,
    completeSale,
    holdSale,
    removeHeldSale,
    processSaleReturn,
    navigate,
    notify,
  } = useERP();

  const [tab, setTab] = useState<POSTab>('terminal');
  const [mobilePane, setMobilePane] = useState<'catalog' | 'cart'>('catalog');
  const [search, setSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('fixed');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    state.salesSettings.enabledPaymentMethods[0] || 'Cash'
  );
  const [amountReceived, setAmountReceived] = useState<string>('');

  const [receiptSale, setReceiptSale] = useState<SaleTransaction | null>(null);
  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [holdNote, setHoldNote] = useState('');

  const [returnTargetSale, setReturnTargetSale] =
    useState<SaleTransaction | null>(null);
  const [returnQtys, setReturnQtys] = useState<Record<string, number>>({});
  const [returnReason, setReturnReason] = useState(
    'Customer changed mind / undamaged'
  );

  // Reset branch-specific transient state when switching businesses
  useEffect(() => {
    setCart([]);
    setDiscountValue(0);
    setCustomerName('');
    setAmountReceived('');
    setSearch('');
    setSelectedCategory('All');
    setReturnTargetSale(null);
    setReturnQtys({});
    setReceiptSale(null);
  }, [activeBusiness.id]);

  useEffect(() => {
    if (!state.salesSettings.enabledPaymentMethods.includes(paymentMethod)) {
      setPaymentMethod(state.salesSettings.enabledPaymentMethods[0] || 'Cash');
    }
  }, [state.salesSettings.enabledPaymentMethods, paymentMethod]);

  const currency = state.systemPreferences.currency;
  const activeProducts = useMemo(
    () => scopedProducts.filter((p) => !p.archived),
    [scopedProducts]
  );

  const categories = useMemo(() => {
    const cats = Array.from(new Set(activeProducts.map((p) => p.category)));
    return ['All', ...cats];
  }, [activeProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const matchCat =
        selectedCategory === 'All' || p.category === selectedCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q);
      return matchCat && matchQuery;
    });
  }, [activeProducts, selectedCategory, search]);

  const totals = useMemo(
    () =>
      computeCartTotals(
        cart,
        discountType,
        discountValue,
        state.salesSettings.taxRate,
        state.salesSettings.taxInclusive
      ),
    [cart, discountType, discountValue, state.salesSettings]
  );

  const parsedReceived =
    paymentMethod === 'Cash'
      ? Number(amountReceived) || 0
      : totals.grandTotal;
  const changeDue =
    paymentMethod === 'Cash'
      ? computeChangeDue(totals.grandTotal, parsedReceived)
      : 0;

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      notify('warning', 'Out of stock', `${product.name} has 0 units available.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          notify(
            'warning',
            'Maximum stock reached',
            `Only ${product.stock} ${product.unit} available.`
          );
          return prev;
        }
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          unitPrice: product.sellingPrice,
          costPrice: product.costPrice,
          quantity: 1,
          unit: product.unit,
        },
      ];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    const product = activeProducts.find((p) => p.id === productId);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          if (product && next > product.stock) {
            notify('warning', 'Insufficient stock', `Only ${product.stock} available.`);
            return item;
          }
          return { ...item, quantity: next };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim().toLowerCase();
    if (!code) return;
    const match = activeProducts.find(
      (p) => p.barcode.toLowerCase() === code || p.sku.toLowerCase() === code
    );
    if (match) {
      addToCart(match);
      setBarcodeInput('');
      notify('success', 'Item scanned', match.name);
    } else {
      notify(
        'error',
        'Barcode not found',
        `No active product matches "${barcodeInput}".`
      );
    }
  };

  const handleCompleteSale = () => {
    if (cart.length === 0) {
      notify('warning', 'Cart is empty', 'Add at least one item before checkout.');
      return;
    }
    if (
      currentUser.role === 'Cashier' &&
      totals.subtotal > 0 &&
      (totals.discountAmount / totals.subtotal) * 100 >
        state.salesSettings.maxCashierDiscountPercent + 0.01
    ) {
      notify(
        'warning',
        'Discount limit exceeded',
        `Cashiers may apply up to ${state.salesSettings.maxCashierDiscountPercent}% discount.`
      );
      return;
    }
    if (paymentMethod === 'Cash' && parsedReceived < totals.grandTotal) {
      notify(
        'error',
        'Insufficient cash tendered',
        `Amount received must be at least ${formatCurrency(totals.grandTotal, currency)}.`
      );
      return;
    }

    const completed = completeSale({
      items: cart,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      taxAmount: totals.taxAmount,
      total: totals.grandTotal,
      paymentMethod,
      amountReceived: parsedReceived,
      changeDue,
      customerName: customerName.trim() || 'Walk-in Customer',
    });

    setCart([]);
    setDiscountValue(0);
    setCustomerName('');
    setAmountReceived('');
    setReceiptSale(completed);
  };

  const handleHoldSaleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    holdSale({
      customerLabel: customerName.trim() || 'Walk-in Customer',
      items: cart,
      discountType,
      discountValue,
      note: holdNote.trim(),
    });
    setCart([]);
    setDiscountValue(0);
    setCustomerName('');
    setHoldNote('');
    setHoldModalOpen(false);
  };

  const resumeHeldSale = (holdId: string) => {
    const held = scopedHeldSales.find((h) => h.id === holdId);
    if (!held) return;
    setCart(held.items);
    setDiscountType(held.discountType);
    setDiscountValue(held.discountValue);
    setCustomerName(held.customerLabel);
    removeHeldSale(holdId);
    setTab('terminal');
    setMobilePane('cart');
    notify('info', 'Held sale resumed', held.reference);
  };

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTargetSale) return;
    const itemsToReturn = returnTargetSale.items
      .map((item) => {
        const remaining = getRemainingReturnableQty(item);
        const qty = Math.min(remaining, Math.max(0, returnQtys[item.productId] || 0));
        return { productId: item.productId, quantity: qty };
      })
      .filter((entry) => entry.quantity > 0);

    if (itemsToReturn.length === 0) {
      notify(
        'warning',
        'Select return quantity',
        'Specify at least 1 returnable unit.'
      );
      return;
    }

    processSaleReturn(returnTargetSale.id, itemsToReturn, returnReason);
    setReturnTargetSale(null);
    setReturnQtys({});
  };

  const cartItemCount = cart.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          options={[
            {
              id: 'terminal',
              label: 'Terminal',
              icon: <ShoppingBag className="w-3.5 h-3.5" />,
            },
            {
              id: 'recent',
              label: 'Recent Sales',
              count: scopedSales.length,
              icon: <ReceiptIcon className="w-3.5 h-3.5" />,
            },
            {
              id: 'held',
              label: 'Held Orders',
              count: scopedHeldSales.length,
              icon: <Clock className="w-3.5 h-3.5" />,
            },
            {
              id: 'returns',
              label: 'Returns',
              icon: <RotateCcw className="w-3.5 h-3.5" />,
            },
          ]}
        />

        {tab === 'terminal' && (
          <div className="flex lg:hidden items-center p-1 bg-[#081322] rounded-md text-xs font-medium">
            <button
              type="button"
              onClick={() => setMobilePane('catalog')}
              className={`px-3 py-1.5 rounded ${
                mobilePane === 'catalog'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300'
              }`}
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('cart')}
              className={`px-3 py-1.5 rounded ${
                mobilePane === 'cart'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300'
              }`}
            >
              Cart ({cartItemCount})
            </button>
          </div>
        )}
      </div>

      {tab === 'terminal' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start no-print">
          <POSTerminalGrid
            activeProducts={activeProducts}
            filteredProducts={filteredProducts}
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            search={search}
            onSearchChange={setSearch}
            barcodeInput={barcodeInput}
            onBarcodeChange={setBarcodeInput}
            onBarcodeSubmit={handleBarcodeSubmit}
            cart={cart}
            onAddToCart={addToCart}
            currency={currency}
            onNavigateProducts={() => navigate('products')}
            hiddenOnMobile={mobilePane === 'cart'}
          />

          <POSCartPanel
            cart={cart}
            cartItemCount={cartItemCount}
            branchLabel={activeBusiness.branchLabel}
            currency={currency}
            salesSettings={state.salesSettings}
            currentUserRole={currentUser.role}
            customerName={customerName}
            onCustomerNameChange={setCustomerName}
            discountType={discountType}
            onToggleDiscountType={() =>
              setDiscountType((t) => (t === 'fixed' ? 'percent' : 'fixed'))
            }
            discountValue={discountValue}
            onDiscountValueChange={setDiscountValue}
            totals={totals}
            paymentMethod={paymentMethod}
            onSelectPaymentMethod={setPaymentMethod}
            amountReceived={amountReceived}
            onAmountReceivedChange={setAmountReceived}
            changeDue={changeDue}
            onUpdateQty={updateCartQty}
            onClearCart={() => setCart([])}
            onOpenHoldModal={() => setHoldModalOpen(true)}
            onCompleteSale={handleCompleteSale}
            hiddenOnMobile={mobilePane === 'catalog'}
          />
        </div>
      )}

      {tab === 'recent' && (
        <div className="no-print">
          {scopedSales.length === 0 ? (
            <EmptyState
              title="No receipts recorded for this workspace"
              description="Complete a checkout in the POS terminal to generate a receipt and sales record."
              actionLabel="Open Terminal"
              onAction={() => setTab('terminal')}
            />
          ) : (
            <DataTableShell>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Receipt</th>
                    <th className="py-3 px-4">Date &amp; Time</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Cashier</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {scopedSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {sale.receiptNo}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {formatDateTime(sale.date, state.systemPreferences.dateFormat)}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {sale.customerName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {sale.cashierName}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {sale.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(sale.total, currency)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusIndicator
                          label={sale.status}
                          tone={
                            sale.status === 'Completed'
                              ? 'success'
                              : sale.status === 'Refunded'
                                ? 'danger'
                                : 'warning'
                          }
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptSale(sale)}
                          className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                        >
                          View Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
          )}
        </div>
      )}

      {tab === 'held' && (
        <POSHeldOrdersPanel
          heldSales={scopedHeldSales}
          currency={currency}
          dateFormat={state.systemPreferences.dateFormat}
          onResume={resumeHeldSale}
          onDiscard={removeHeldSale}
          onBackToTerminal={() => setTab('terminal')}
        />
      )}

      {tab === 'returns' && (
        <POSReturnsPanel
          sales={scopedSales}
          currency={currency}
          selectedSale={returnTargetSale}
          onSelectSale={(sale) => {
            setReturnTargetSale(sale);
            setReturnQtys({});
          }}
          returnQtys={returnQtys}
          onChangeReturnQty={(productId, qty, maxReturnable) =>
            setReturnQtys((prev) => ({
              ...prev,
              [productId]: Math.min(maxReturnable, Math.max(0, Math.floor(qty))),
            }))
          }
          returnReason={returnReason}
          onChangeReason={setReturnReason}
          onSubmitReturn={handleReturnSubmit}
          onBackToTerminal={() => setTab('terminal')}
        />
      )}

      <Modal
        open={holdModalOpen}
        onClose={() => setHoldModalOpen(false)}
        title="Hold Current Order"
        subtitle="Suspend this cart to serve the next customer."
        size="sm"
      >
        <form onSubmit={handleHoldSaleConfirm} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Customer / Reference Label
            </label>
            <TextInput
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. M. Tamo - Counter 2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Note (Optional)
            </label>
            <TextInput
              value={holdNote}
              onChange={(e) => setHoldNote(e.target.value)}
              placeholder="Reason for hold..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setHoldModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Suspend Sale
            </Button>
          </div>
        </form>
      </Modal>

      <POSReceiptModal
        sale={receiptSale}
        onClose={() => setReceiptSale(null)}
        activeBusiness={activeBusiness}
        salesSettings={state.salesSettings}
        currency={currency}
        dateFormat={state.systemPreferences.dateFormat}
      />
    </div>
  );
};
