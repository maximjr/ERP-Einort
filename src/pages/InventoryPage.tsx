import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  History,
  AlertTriangle,
  Truck,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { Product } from '../types/erp';
import {
  computeInventoryValuation,
  getStockStatus,
} from '../utils/calculations';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { Modal } from '../components/ui/Modal';
import { SlideDrawer } from '../components/ui/SlideDrawer';
import { PageHeader } from '../components/ui/PageHeader';
import { MetricStrip } from '../components/ui/MetricStrip';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { Button } from '../components/ui/Button';
import { DataTableShell } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { FormField, SearchInput, TextInput } from '../components/ui/FormControls';

type InventoryTab = 'levels' | 'movements' | 'valuation' | 'alerts';

export const InventoryPage: React.FC = () => {
  const {
    state,
    activeBusiness,
    scopedProducts,
    scopedStockMovements,
    adjustStock,
    navigate,
  } = useERP();
  const [tab, setTab] = useState<InventoryTab>('levels');
  const [search, setSearch] = useState('');

  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [newQty, setNewQty] = useState(0);
  const [adjustReason, setAdjustReason] = useState(
    'Physical stock count reconciliation'
  );

  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);

  const currency = state.systemPreferences.currency;
  const activeProducts = useMemo(
    () => scopedProducts.filter((p) => !p.archived),
    [scopedProducts]
  );

  const valuation = useMemo(
    () => computeInventoryValuation(activeProducts),
    [activeProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeProducts.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }, [activeProducts, search]);

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedStockMovements.filter(
      (m) =>
        !q ||
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.reference.toLowerCase().includes(q)
    );
  }, [scopedStockMovements, search]);

  const alertProducts = useMemo(
    () =>
      activeProducts.filter(
        (p) => getStockStatus(p.stock, p.minThreshold) !== 'In Stock'
      ),
    [activeProducts]
  );

  const productMovements = useMemo(() => {
    if (!historyProduct) return [];
    return scopedStockMovements.filter((m) => m.productId === historyProduct.id);
  }, [historyProduct, scopedStockMovements]);

  const openAdjustModal = (p: Product) => {
    setAdjustTarget(p);
    setNewQty(p.stock);
    setAdjustReason('Physical stock count reconciliation');
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    adjustStock(
      adjustTarget.id,
      Math.max(0, Math.floor(newQty)),
      adjustReason.trim() || 'Manual adjustment'
    );
    setAdjustTarget(null);
  };

  const adjustDelta = adjustTarget
    ? Math.max(0, Math.floor(newQty)) - adjustTarget.stock
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Control Center"
        subtitle={`Real-time stock levels, audit movements, and valuation for ${activeBusiness.branchLabel} (${state.inventorySettings.valuationMethod}).`}
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => navigate('purchases')}
            iconLeft={<Truck className="w-4 h-4" />}
          >
            Receive New Stock
          </Button>
        }
      />

      <MetricStrip
        columns={4}
        items={[
          {
            label: 'Total Stock Units',
            value: valuation.totalUnits.toLocaleString(),
            detail: `Across ${activeProducts.length} active SKUs`,
          },
          {
            label: 'Inventory Cost Value',
            value: formatCurrency(valuation.totalCostValue, currency),
            detail: `Retail ${formatCurrency(valuation.totalRetailValue, currency)}`,
          },
          {
            label: 'Low-Stock Items',
            value: valuation.lowStockCount,
            detail: 'At or below reorder threshold',
            tone: valuation.lowStockCount > 0 ? 'warning' : 'default',
          },
          {
            label: 'Out-of-Stock Items',
            value: valuation.outOfStockCount,
            detail: 'Immediate replenishment needed',
            tone: valuation.outOfStockCount > 0 ? 'danger' : 'default',
          },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          options={[
            { id: 'levels', label: 'Stock Levels' },
            {
              id: 'movements',
              label: 'Movement History',
              count: scopedStockMovements.length,
            },
            { id: 'valuation', label: 'Valuation' },
            {
              id: 'alerts',
              label: 'Stock Alerts',
              count: alertProducts.length,
            },
          ]}
        />

        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          placeholder="Filter SKU, product, or ref..."
          containerClassName="w-full sm:w-64"
        />
      </div>

      {tab === 'levels' &&
        (filteredProducts.length === 0 ? (
          <EmptyState
            title={
              activeProducts.length === 0
                ? 'No inventory items in this workspace'
                : 'No stock items match your filter'
            }
            description={
              activeProducts.length === 0
                ? 'Add products in the catalog to start tracking stock balances and movements.'
                : 'Clear your search filter to inspect all inventory SKUs.'
            }
            actionLabel={
              activeProducts.length === 0 ? 'Go to Products' : 'Clear Search'
            }
            onAction={
              activeProducts.length === 0
                ? () => navigate('products')
                : () => setSearch('')
            }
          />
        ) : (
          <DataTableShell>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4 text-right">Available</th>
                  <th className="py-3 px-4 text-right">Min Threshold</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredProducts.map((p) => {
                  const status = getStockStatus(p.stock, p.minThreshold);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {p.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {p.sku}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                        {p.stock} {p.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-500 tabular-nums">
                        {p.minThreshold} {p.unit}
                      </td>
                      <td className="py-3 px-4">
                        <StatusIndicator
                          label={status}
                          tone={
                            status === 'In Stock'
                              ? 'success'
                              : status === 'Low Stock'
                                ? 'warning'
                                : 'danger'
                          }
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => openAdjustModal(p)}
                            iconLeft={<SlidersHorizontal className="w-3 h-3" />}
                          >
                            Adjust
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setHistoryProduct(p)}
                            iconLeft={<History className="w-3 h-3" />}
                            className="text-[#1D4ED8] hover:bg-blue-50"
                          >
                            History
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </DataTableShell>
        ))}

      {tab === 'movements' &&
        (filteredMovements.length === 0 ? (
          <EmptyState
            title="No stock movements recorded"
            description="Sales, purchase receiving, returns, and manual adjustments will be audited here."
            actionLabel={search ? 'Clear Search' : undefined}
            onAction={search ? () => setSearch('') : undefined}
          />
        ) : (
          <DataTableShell>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Delta</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Performed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredMovements.map((mov) => (
                  <tr key={mov.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {formatDateTime(mov.date, state.systemPreferences.dateFormat)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {mov.productName}
                    </td>
                    <td className="py-3 px-4">
                      <StatusIndicator
                        label={mov.type}
                        tone={
                          mov.type === 'Stock Receiving' || mov.type === 'Return'
                            ? 'success'
                            : mov.type === 'Adjustment'
                              ? 'warning'
                              : 'info'
                        }
                      />
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                        mov.quantityDelta >= 0 ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {mov.quantityDelta >= 0
                        ? `+${mov.quantityDelta}`
                        : mov.quantityDelta}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {mov.newStock}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {mov.reference}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {mov.performedBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        ))}

      {tab === 'valuation' &&
        (filteredProducts.length === 0 ? (
          <EmptyState
            title="No valuation rows available"
            description="Add products or clear your filter to inspect inventory cost and retail valuation."
            actionLabel={search ? 'Clear Search' : 'Go to Products'}
            onAction={search ? () => setSearch('') : () => navigate('products')}
          />
        ) : (
          <DataTableShell>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4 text-right">Qty On Hand</th>
                  <th className="py-3 px-4 text-right">Unit Cost</th>
                  <th className="py-3 px-4 text-right">Total Cost Value</th>
                  <th className="py-3 px-4 text-right">Total Retail Value</th>
                  <th className="py-3 px-4 text-right">Potential Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredProducts.map((p) => {
                  const costVal = p.stock * p.costPrice;
                  const retailVal = p.stock * p.sellingPrice;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {p.name}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {p.stock} {p.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatCurrency(p.costPrice, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                        {formatCurrency(costVal, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatCurrency(retailVal, currency)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                        {formatCurrency(retailVal - costVal, currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </DataTableShell>
        ))}

      {tab === 'alerts' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100 shadow-2xs">
          {alertProducts.length === 0 ? (
            <p className="p-8 text-xs text-slate-500 text-center">
              Zero low-stock or out-of-stock alerts.
            </p>
          ) : (
            alertProducts.map((p) => (
              <div
                key={p.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      p.stock === 0 ? 'text-red-600' : 'text-amber-600'
                    }`}
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5 tabular-nums">
                      {p.sku} · On hand: {p.stock} {p.unit} · Threshold:{' '}
                      {p.minThreshold} {p.unit}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => openAdjustModal(p)}
                  >
                    Quick Adjust
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => navigate('purchases')}
                  >
                    Order Stock
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title="Adjust Stock Level"
        subtitle={adjustTarget?.name}
        size="sm"
      >
        {adjustTarget && (
          <form onSubmit={handleAdjustSubmit} className="space-y-4">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between text-xs">
              <div>
                <div className="text-slate-500">Current Balance</div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {adjustTarget.stock} {adjustTarget.unit}
                </div>
              </div>
              <div className="text-right">
                <div className="text-slate-500">Net Adjustment</div>
                <div
                  className={`font-mono font-bold tabular-nums mt-0.5 ${
                    adjustDelta > 0
                      ? 'text-emerald-700'
                      : adjustDelta < 0
                        ? 'text-red-600'
                        : 'text-slate-500'
                  }`}
                >
                  {adjustDelta > 0 ? `+${adjustDelta}` : adjustDelta}{' '}
                  {adjustTarget.unit}
                </div>
              </div>
            </div>

            <FormField
              label={`New Stock Quantity (${adjustTarget.unit})`}
              required
            >
              <TextInput
                type="number"
                min="0"
                required
                value={newQty}
                onChange={(e) => setNewQty(Math.max(0, Number(e.target.value) || 0))}
                className="font-mono"
              />
            </FormField>
            <FormField label="Adjustment Reason" required>
              <TextInput
                required
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
              />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setAdjustTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Adjustment
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <SlideDrawer
        open={Boolean(historyProduct)}
        onClose={() => setHistoryProduct(null)}
        title={historyProduct?.name || 'Stock History'}
        subtitle={`SKU ${historyProduct?.sku || ''} · Balance: ${historyProduct?.stock ?? 0} ${historyProduct?.unit || ''}`}
      >
        {productMovements.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            No stock movement records recorded for this product yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
            {productMovements.map((m) => (
              <div
                key={m.id}
                className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {m.type} · <span className="font-mono">{m.reference}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {formatDateTime(m.date, state.systemPreferences.dateFormat)} ·{' '}
                    {m.performedBy}
                    {m.note ? ` — ${m.note}` : ''}
                  </div>
                </div>
                <div className="text-right font-mono shrink-0 tabular-nums">
                  <div
                    className={`font-bold ${
                      m.quantityDelta >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {m.quantityDelta >= 0
                      ? `+${m.quantityDelta}`
                      : m.quantityDelta}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Bal: {m.newStock}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </SlideDrawer>
    </div>
  );
};
