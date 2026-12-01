import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ShoppingCart,
  Receipt,
  Activity,
  Plus,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import {
  computePnLSummary,
  getRemainingReturnableQty,
  getStockStatus,
  isDateInRange,
} from '../utils/calculations';
import {
  formatCurrency,
  formatDateTime,
  formatShortDate,
} from '../utils/formatters';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { PageHeader } from '../components/ui/PageHeader';
import { MetricStrip } from '../components/ui/MetricStrip';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { Button } from '../components/ui/Button';
import {
  DailySeriesPoint,
  SalesAnalyticsCharts,
} from '../components/dashboard/SalesAnalyticsCharts';

export const DashboardPage: React.FC = () => {
  const {
    state,
    activeBusiness,
    scopedProducts,
    scopedSales,
    scopedExpenses,
    scopedActivities,
    navigate,
  } = useERP();
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'custom'>(
    'month'
  );
  const [customStart, setCustomStart] = useState(
    new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10)
  );
  const [customEnd, setCustomEnd] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const currency = state.systemPreferences.currency;

  const activeProducts = useMemo(
    () => scopedProducts.filter((p) => !p.archived),
    [scopedProducts]
  );

  const lowOrOutProducts = useMemo(
    () =>
      activeProducts.filter(
        (p) => getStockStatus(p.stock, p.minThreshold) !== 'In Stock'
      ),
    [activeProducts]
  );

  const filteredSales = useMemo(
    () =>
      scopedSales.filter((s) =>
        isDateInRange(s.date, dateRange, customStart, customEnd)
      ),
    [scopedSales, dateRange, customStart, customEnd]
  );

  const filteredExpenses = useMemo(
    () =>
      scopedExpenses.filter((e) =>
        isDateInRange(e.date, dateRange, customStart, customEnd)
      ),
    [scopedExpenses, dateRange, customStart, customEnd]
  );

  const pnl = useMemo(
    () => computePnLSummary(filteredSales, filteredExpenses),
    [filteredSales, filteredExpenses]
  );

  const todaySalesTotal = useMemo(
    () =>
      scopedSales
        .filter((s) => s.status !== 'Refunded' && isDateInRange(s.date, 'today'))
        .reduce((sum, s) => sum + Math.max(0, s.total - (s.returnedAmount || 0)), 0),
    [scopedSales]
  );

  const monthSalesTotal = useMemo(
    () =>
      scopedSales
        .filter((s) => s.status !== 'Refunded' && isDateInRange(s.date, 'month'))
        .reduce((sum, s) => sum + Math.max(0, s.total - (s.returnedAmount || 0)), 0),
    [scopedSales]
  );

  const dailySeries: DailySeriesPoint[] = useMemo(() => {
    const days: DailySeriesPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });

      const daySales = scopedSales.filter(
        (s) => s.status !== 'Refunded' && s.date.slice(0, 10) === dateKey
      );
      const dayExp = scopedExpenses.filter(
        (e) => e.date.slice(0, 10) === dateKey
      );

      days.push({
        label,
        dateKey,
        sales: daySales.reduce(
          (sum, s) => sum + Math.max(0, s.total - (s.returnedAmount || 0)),
          0
        ),
        expenses: dayExp.reduce((sum, e) => sum + e.amount, 0),
        txCount: daySales.length,
      });
    }
    return days;
  }, [scopedSales, scopedExpenses]);

  const topProducts = useMemo(() => {
    const map = new Map<
      string,
      { name: string; sku: string; qty: number; revenue: number }
    >();
    for (const s of filteredSales) {
      if (s.status === 'Refunded') continue;
      for (const item of s.items) {
        const netQty = getRemainingReturnableQty(item);
        if (netQty <= 0) continue;
        const prev = map.get(item.productId) || {
          name: item.name,
          sku: item.sku,
          qty: 0,
          revenue: 0,
        };
        prev.qty += netQty;
        prev.revenue += item.unitPrice * netQty;
        map.set(item.productId, prev);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [filteredSales]);

  const maxTopRevenue = Math.max(1, ...topProducts.map((p) => p.revenue));

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${activeBusiness.name} · ${activeBusiness.branchLabel} · ${activeBusiness.city}`}
        title="Business Command Center"
        actions={
          <>
            <SegmentedTabs
              value={dateRange}
              onChange={setDateRange}
              options={[
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'custom', label: 'Custom' },
              ]}
            />

            {dateRange === 'custom' && (
              <div className="min-h-9 flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-md px-3 py-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="text-xs font-mono text-slate-700 border-none focus:outline-none bg-transparent"
                />
                <span className="text-slate-300">-</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="text-xs font-mono text-slate-700 border-none focus:outline-none bg-transparent"
                />
              </div>
            )}

            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('pos')}
              iconLeft={<ShoppingCart className="w-3.5 h-3.5" />}
            >
              New POS Sale
            </Button>
          </>
        }
      />

      <MetricStrip
        columns={6}
        items={[
          {
            label: 'Sales Today',
            value: formatCurrency(todaySalesTotal, currency),
            detail: 'Live terminal intake',
          },
          {
            label: 'Sales This Month',
            value: formatCurrency(monthSalesTotal, currency),
            detail: `${filteredSales.length} tx in period`,
            tone: 'positive',
          },
          {
            label: 'Operating Expenses',
            value: formatCurrency(pnl.totalExpenses, currency),
            detail: `${filteredExpenses.length} expense records`,
          },
          {
            label: 'Gross Profit Est.',
            value: formatCurrency(pnl.grossProfit, currency),
            detail: `COGS ${formatCurrency(pnl.cogs, currency)}`,
            tone: 'accent',
          },
          {
            label: 'Catalog SKUs',
            value: activeProducts.length,
            detail: `${lowOrOutProducts.length} need restock`,
            tone: lowOrOutProducts.length > 0 ? 'warning' : 'default',
          },
          {
            label: 'Avg. Ticket',
            value: formatCurrency(
              filteredSales.length > 0
                ? pnl.grossRevenue / filteredSales.length
                : 0,
              currency
            ),
            detail: `${filteredSales.length} completed orders`,
          },
        ]}
      />

      <SalesAnalyticsCharts
        dailySeries={dailySeries}
        currency={currency}
        onOpenReports={() => navigate('reports')}
      />

      {/* Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Top-Selling Products
            </h3>
            <button
              type="button"
              onClick={() => navigate('products')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              Catalog
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {topProducts.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                No sales recorded in the selected period.
              </p>
            ) : (
              topProducts.map((tp, idx) => {
                const widthPct = Math.round((tp.revenue / maxTopRevenue) * 100);
                return (
                  <div key={tp.sku} className="px-5 py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {idx + 1}. {tp.name}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {tp.sku} · {tp.qty} units
                        </div>
                      </div>
                      <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                        {formatCurrency(tp.revenue, currency)}
                      </div>
                    </div>
                    <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Recent Sales
            </h3>
            <button
              type="button"
              onClick={() => navigate('pos')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              Open POS
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {scopedSales.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                No POS sales recorded yet for {activeBusiness.branchLabel}.
              </p>
            ) : (
              scopedSales.slice(0, 5).map((sale) => (
                <div
                  key={sale.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 font-mono">
                      {sale.receiptNo}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {sale.paymentMethod} · {formatShortDate(sale.date)} ·{' '}
                      {sale.cashierName}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(sale.total, currency)}
                    </div>
                    <div
                      className={`text-[11px] font-medium ${
                        sale.status === 'Refunded'
                          ? 'text-red-600'
                          : sale.status === 'Partially Returned'
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {sale.status}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Inventory Alerts</span>
            </h3>
            <button
              type="button"
              onClick={() => navigate('inventory')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              Manage Stock
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {lowOrOutProducts.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                All products are adequately stocked.
              </p>
            ) : (
              lowOrOutProducts.slice(0, 5).map((prod) => (
                <div
                  key={prod.id}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {prod.name}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                      {prod.sku} · Min {prod.minThreshold} {prod.unit}
                    </div>
                  </div>
                  <StatusIndicator
                    label={
                      prod.stock === 0
                        ? 'Out of Stock'
                        : `${prod.stock} ${prod.unit}`
                    }
                    tone={prod.stock === 0 ? 'danger' : 'warning'}
                  />
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Bottom Row: Expenses & Audit Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-slate-400" />
              <span>Recent Expenses</span>
            </h3>
            <button
              type="button"
              onClick={() => navigate('expenses')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Expense</span>
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {scopedExpenses.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                No operating expenses logged for {activeBusiness.branchLabel}.
              </p>
            ) : (
              scopedExpenses.slice(0, 4).map((exp) => (
                <div
                  key={exp.id}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {exp.title}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {exp.category} · {exp.paymentMethod}
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                    {formatCurrency(exp.amount, currency)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-slate-400" />
              <span>Operational Audit Feed</span>
            </h3>
            <span className="text-[11px] text-slate-400">Latest events</span>
          </div>
          <div className="divide-y divide-slate-100">
            {scopedActivities.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                No operational activity recorded yet for this workspace.
              </p>
            ) : (
              scopedActivities.slice(0, 4).map((act) => (
                <div
                  key={act.id}
                  className="px-5 py-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900">
                      {act.action}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {act.detail}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-medium text-slate-700">
                      {act.actor}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      {formatDateTime(
                        act.timestamp,
                        state.systemPreferences.dateFormat
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
