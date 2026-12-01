import React, { useMemo, useState } from 'react';
import { Plus, PackageCheck } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { PurchaseLineItem, PurchaseOrder } from '../types/erp';
import { formatCurrency, formatDate } from '../utils/formatters';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { PageHeader } from '../components/ui/PageHeader';
import { MetricStrip } from '../components/ui/MetricStrip';
import { Button } from '../components/ui/Button';
import { DataTableShell } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { SearchInput, SelectInput } from '../components/ui/FormControls';
import { NewPurchaseModal } from '../components/purchases/NewPurchaseModal';
import { ReceiveStockModal } from '../components/purchases/ReceiveStockModal';

export const PurchasesPage: React.FC = () => {
  const {
    state,
    activeBusiness,
    scopedProducts,
    scopedPurchases,
    createPurchase,
    receivePurchaseStock,
    notify,
  } = useERP();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [newPoOpen, setNewPoOpen] = useState(false);
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [paymentStatus, setPaymentStatus] =
    useState<PurchaseOrder['paymentStatus']>('Unpaid');
  const [poNotes, setPoNotes] = useState('');
  const [lines, setLines] = useState<PurchaseLineItem[]>([]);

  const [receivePo, setReceivePo] = useState<PurchaseOrder | null>(null);
  const [receiveQtys, setReceiveQtys] = useState<Record<string, number>>({});
  const [receivePaymentStatus, setReceivePaymentStatus] =
    useState<PurchaseOrder['paymentStatus']>('Paid');

  const currency = state.systemPreferences.currency;
  const activeProducts = useMemo(
    () => scopedProducts.filter((p) => !p.archived),
    [scopedProducts]
  );

  const filteredPurchases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedPurchases.filter((po) => {
      const matchQuery =
        !q ||
        po.referenceNo.toLowerCase().includes(q) ||
        po.supplierName.toLowerCase().includes(q);
      const matchStatus =
        statusFilter === 'All' || po.status === statusFilter;
      return matchQuery && matchStatus;
    });
  }, [scopedPurchases, search, statusFilter]);

  const openNewPoModal = () => {
    const defaultProd = activeProducts[0];
    setSupplierName('');
    setSupplierPhone('+237 6 ');
    setPaymentStatus('Unpaid');
    setPoNotes('');
    setLines(
      defaultProd
        ? [
            {
              productId: defaultProd.id,
              productName: defaultProd.name,
              sku: defaultProd.sku,
              orderedQty: 20,
              receivedQty: 0,
              unitCost: defaultProd.costPrice,
            },
          ]
        : []
    );
    setNewPoOpen(true);
  };

  const addPoLine = () => {
    const prod = activeProducts[0];
    if (!prod) return;
    setLines((prev) => [
      ...prev,
      {
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        orderedQty: 10,
        receivedQty: 0,
        unitCost: prod.costPrice,
      },
    ]);
  };

  const updatePoLineProduct = (idx: number, productId: string) => {
    const prod = activeProducts.find((p) => p.id === productId);
    if (!prod) return;
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? {
              ...l,
              productId: prod.id,
              productName: prod.name,
              sku: prod.sku,
              unitCost: prod.costPrice,
            }
          : l
      )
    );
  };

  const newPoTotal = lines.reduce(
    (sum, l) => sum + Math.max(1, l.orderedQty) * Math.max(0, l.unitCost),
    0
  );

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim() || lines.length === 0) {
      notify(
        'error',
        'Missing details',
        'Provide supplier name and at least 1 product line.'
      );
      return;
    }
    createPurchase({
      supplierName: supplierName.trim(),
      supplierPhone: supplierPhone.trim(),
      orderDate: new Date().toISOString(),
      items: lines.map((l) => ({
        ...l,
        orderedQty: Math.max(1, Math.floor(l.orderedQty)),
        unitCost: Math.max(0, l.unitCost),
      })),
      totalCost: newPoTotal,
      paymentStatus,
      status: 'Ordered',
      notes: poNotes.trim() || undefined,
    });
    setNewPoOpen(false);
  };

  const openReceiveModal = (po: PurchaseOrder) => {
    const defaults: Record<string, number> = {};
    po.items.forEach((item) => {
      defaults[item.productId] = Math.max(0, item.orderedQty - item.receivedQty);
    });
    setReceiveQtys(defaults);
    setReceivePaymentStatus(po.paymentStatus);
    setReceivePo(po);
  };

  const handleConfirmReceive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivePo) return;
    receivePurchaseStock(receivePo.id, receiveQtys, receivePaymentStatus);
    setReceivePo(null);
  };

  const totalPendingOrders = scopedPurchases.filter(
    (p) => p.status !== 'Received'
  ).length;
  const totalPurchaseSpend = scopedPurchases.reduce(
    (sum, p) => sum + p.totalCost,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchases & Stock Receiving"
        subtitle={`Issue supplier purchase orders and verify incoming stock deliveries for ${activeBusiness.branchLabel}.`}
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={openNewPoModal}
            iconLeft={<Plus className="w-4 h-4" />}
          >
            New Stock Purchase
          </Button>
        }
      />

      <MetricStrip
        columns={3}
        items={[
          {
            label: 'Total Purchase Orders',
            value: scopedPurchases.length,
            detail: 'Active & historical POs',
          },
          {
            label: 'Awaiting Receiving',
            value: totalPendingOrders,
            detail: 'Open supplier deliveries',
            tone: totalPendingOrders > 0 ? 'warning' : 'default',
          },
          {
            label: 'Cumulative Purchase Spend',
            value: formatCurrency(totalPurchaseSpend, currency),
            detail: 'Total inventory procurement',
          },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          placeholder="Search PO reference or supplier..."
          containerClassName="flex-1 min-w-[220px] max-w-sm"
        />

        <SelectInput
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-auto text-xs"
        >
          <option value="All">Status: All</option>
          <option value="Ordered">Ordered</option>
          <option value="Partially Received">Partially Received</option>
          <option value="Received">Received</option>
        </SelectInput>
      </div>

      {filteredPurchases.length === 0 ? (
        <EmptyState
          title={
            scopedPurchases.length === 0
              ? 'No purchase orders in this workspace'
              : 'No purchase orders match your filter'
          }
          description={
            scopedPurchases.length === 0
              ? 'Issue a supplier purchase order to track incoming stock deliveries and cost valuation.'
              : 'Clear search or status filters to view all purchase orders.'
          }
          actionLabel={
            scopedPurchases.length === 0
              ? 'Create Purchase Order'
              : 'Reset Filters'
          }
          onAction={
            scopedPurchases.length === 0
              ? openNewPoModal
              : () => {
                  setSearch('');
                  setStatusFilter('All');
                }
          }
        />
      ) : (
        <DataTableShell>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Order Date</th>
                <th className="py-3 px-4">Units Received</th>
                <th className="py-3 px-4 text-right">Total Cost</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Receiving Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredPurchases.map((po) => {
                const totalOrdered = po.items.reduce(
                  (s, i) => s + i.orderedQty,
                  0
                );
                const totalRec = po.items.reduce(
                  (s, i) => s + i.receivedQty,
                  0
                );
                const pct =
                  totalOrdered > 0
                    ? Math.round((totalRec / totalOrdered) * 100)
                    : 0;

                return (
                  <tr key={po.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                      {po.referenceNo}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {po.supplierName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {po.supplierPhone}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {formatDate(po.orderDate, state.systemPreferences.dateFormat)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-slate-700 tabular-nums">
                        {totalRec}/{totalOrdered} units
                      </div>
                      <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-[#1D4ED8] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(po.totalCost, currency)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusIndicator
                        label={po.paymentStatus}
                        tone={
                          po.paymentStatus === 'Paid'
                            ? 'success'
                            : po.paymentStatus === 'Partial'
                              ? 'warning'
                              : 'danger'
                        }
                      />
                    </td>
                    <td className="py-3 px-4">
                      <StatusIndicator
                        label={po.status}
                        tone={
                          po.status === 'Received'
                            ? 'success'
                            : po.status === 'Partially Received'
                              ? 'warning'
                              : 'info'
                        }
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {po.status !== 'Received' ? (
                        <Button
                          type="button"
                          variant="navy"
                          size="sm"
                          onClick={() => openReceiveModal(po)}
                          iconLeft={<PackageCheck className="w-3.5 h-3.5" />}
                        >
                          Receive Stock
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-400">Completed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTableShell>
      )}

      <NewPurchaseModal
        open={newPoOpen}
        onClose={() => setNewPoOpen(false)}
        supplierName={supplierName}
        onSupplierNameChange={setSupplierName}
        supplierPhone={supplierPhone}
        onSupplierPhoneChange={setSupplierPhone}
        paymentStatus={paymentStatus}
        onPaymentStatusChange={setPaymentStatus}
        poNotes={poNotes}
        onPoNotesChange={setPoNotes}
        lines={lines}
        onAddLine={addPoLine}
        onUpdateLineProduct={updatePoLineProduct}
        onUpdateLineQty={(idx, qty) =>
          setLines((prev) =>
            prev.map((l, i) => (i === idx ? { ...l, orderedQty: qty } : l))
          )
        }
        onUpdateLineCost={(idx, cost) =>
          setLines((prev) =>
            prev.map((l, i) => (i === idx ? { ...l, unitCost: cost } : l))
          )
        }
        onRemoveLine={(idx) =>
          setLines((prev) => prev.filter((_, i) => i !== idx))
        }
        activeProducts={activeProducts}
        currency={currency}
        onSubmit={handleCreatePo}
      />

      <ReceiveStockModal
        purchase={receivePo}
        onClose={() => setReceivePo(null)}
        receiveQtys={receiveQtys}
        onChangeReceiveQty={(productId, qty, maxOutstanding) =>
          setReceiveQtys((prev) => ({
            ...prev,
            [productId]: Math.min(maxOutstanding, Math.max(0, Math.floor(qty))),
          }))
        }
        paymentStatus={receivePaymentStatus}
        onChangePaymentStatus={setReceivePaymentStatus}
        onConfirm={handleConfirmReceive}
      />
    </div>
  );
};
