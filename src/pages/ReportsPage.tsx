import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useERP } from '../context/ERPContext';
import {
  computeInventoryValuation,
  computePnLSummary,
  getRemainingReturnableQty,
  isDateInRange,
} from '../utils/calculations';
import { exportToCsv, formatCurrency, formatDate } from '../utils/formatters';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { MetricStrip } from '../components/ui/MetricStrip';
import { DataTableShell } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import { SelectInput } from '../components/ui/FormControls';

type ReportTab =
  | 'sales'
  | 'pnl'
  | 'expenses'
  | 'inventory'
  | 'products'
  | 'payments'
  | 'staff';

export const ReportsPage: React.FC = () => {
  const {
    state,
    activeBusiness,
    scopedProducts,
    scopedSales,
    scopedExpenses,
    notify,
  } = useERP();
  const [reportTab, setReportTab] = useState<ReportTab>('sales');
  const [dateRange, setDateRange] = useState<
    'today' | 'week' | 'month' | 'custom'
  >('month');
  const [customStart, setCustomStart] = useState(
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  );
  const [customEnd, setCustomEnd] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const currency = state.systemPreferences.currency;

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

  const activeProducts = useMemo(
    () => scopedProducts.filter((p) => !p.archived),
    [scopedProducts]
  );

  const valuation = useMemo(
    () => computeInventoryValuation(activeProducts),
    [activeProducts]
  );

  const productPerformance = useMemo(() => {
    const map = new Map<
      string,
      { name: string; sku: string; units: number; revenue: number; cost: number }
    >();
    for (const s of filteredSales) {
      if (s.status === 'Refunded') continue;
      for (const item of s.items) {
        const netUnits = getRemainingReturnableQty(item);
        if (netUnits <= 0) continue;
        const cur = map.get(item.productId) || {
          name: item.name,
          sku: item.sku,
          units: 0,
          revenue: 0,
          cost: 0,
        };
        cur.units += netUnits;
        cur.revenue += item.unitPrice * netUnits;
        cur.cost += item.costPrice * netUnits;
        map.set(item.productId, cur);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [filteredSales]);

  const paymentBreakdown = useMemo(() => {
    const map = new Map<
      string,
      { method: string; count: number; total: number }
    >();
    for (const s of filteredSales) {
      if (s.status === 'Refunded') continue;
      const cur = map.get(s.paymentMethod) || {
        method: s.paymentMethod,
        count: 0,
        total: 0,
      };
      cur.count += 1;
      cur.total += Math.max(0, s.total - (s.returnedAmount || 0));
      map.set(s.paymentMethod, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filteredSales]);

  const staffPerformance = useMemo(() => {
    const map = new Map<
      string,
      { name: string; count: number; total: number }
    >();
    for (const s of filteredSales) {
      if (s.status === 'Refunded') continue;
      const cur = map.get(s.cashierId) || {
        name: s.cashierName,
        count: 0,
        total: 0,
      };
      cur.count += 1;
      cur.total += Math.max(0, s.total - (s.returnedAmount || 0));
      map.set(s.cashierId, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filteredSales]);

  const handleExportActiveCsv = () => {
    if (reportTab === 'sales') {
      exportToCsv(
        'einort-sales-report.csv',
        [
          'Receipt',
          'Date',
          'Customer',
          'Cashier',
          'Payment Method',
          'Net Total',
          'Status',
        ],
        filteredSales.map((s) => [
          s.receiptNo,
          formatDate(s.date, state.systemPreferences.dateFormat),
          s.customerName || 'Walk-in',
          s.cashierName,
          s.paymentMethod,
          Math.max(0, s.total - (s.returnedAmount || 0)),
          s.status,
        ])
      );
    } else if (reportTab === 'expenses') {
      exportToCsv(
        'einort-expense-report.csv',
        ['Date', 'Title', 'Category', 'Payment Method', 'Amount'],
        filteredExpenses.map((e) => [
          formatDate(e.date, state.systemPreferences.dateFormat),
          e.title,
          e.category,
          e.paymentMethod,
          e.amount,
        ])
      );
    } else if (reportTab === 'products') {
      exportToCsv(
        'einort-product-performance.csv',
        ['SKU', 'Product', 'Net Units Sold', 'Revenue', 'Cost', 'Gross Profit'],
        productPerformance.map((p) => [
          p.sku,
          p.name,
          p.units,
          p.revenue,
          p.cost,
          p.revenue - p.cost,
        ])
      );
    } else if (reportTab === 'pnl') {
      exportToCsv(
        'einort-profit-loss.csv',
        ['Line Item', 'Amount'],
        [
          ['Gross Revenue', pnl.grossRevenue],
          ['Tax Collected', pnl.taxCollected],
          ['Net Sales', pnl.netSales],
          ['Cost of Goods Sold', pnl.cogs],
          ['Gross Profit', pnl.grossProfit],
          ['Operating Expenses', pnl.totalExpenses],
          ['Net Profit', pnl.netProfit],
        ]
      );
    } else if (reportTab === 'payments') {
      exportToCsv(
        'einort-payment-breakdown.csv',
        ['Payment Method', 'Transactions', 'Net Total'],
        paymentBreakdown.map((pm) => [pm.method, pm.count, pm.total])
      );
    } else if (reportTab === 'staff') {
      exportToCsv(
        'einort-staff-sales-report.csv',
        ['Staff Member', 'Completed Sales', 'Total Sales Volume'],
        staffPerformance.map((st) => [st.name, st.count, st.total])
      );
    } else {
      exportToCsv(
        'einort-inventory-report.csv',
        ['SKU', 'Product', 'Stock', 'Unit Cost', 'Cost Valuation'],
        activeProducts.map((p) => [
          p.sku,
          p.name,
          p.stock,
          p.costPrice,
          p.stock * p.costPrice,
        ])
      );
    }
    notify('success', 'Report exported', 'CSV file downloaded.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Business Intelligence"
        subtitle={`Financial statements, stock movement audits, payment breakdowns, and staff metrics (${activeBusiness.branchLabel}).`}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={handleExportActiveCsv}
              iconLeft={<Download className="w-3.5 h-3.5" />}
            >
              Export CSV
            </Button>
            <Button
              type="button"
              variant="navy"
              size="md"
              onClick={() => window.print()}
              iconLeft={<Printer className="w-3.5 h-3.5" />}
            >
              Export PDF / Print
            </Button>
          </>
        }
      />

      <div className="hidden print-only mb-4 border-b border-slate-300 pb-3">
        <div className="font-display font-bold text-lg">
          EINORT Business ERP — {activeBusiness.name} ({activeBusiness.branchLabel})
        </div>
        <div className="text-xs text-slate-600">
          Report: {reportTab.toUpperCase()} · Currency: {currency}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        <SegmentedTabs
          value={reportTab}
          onChange={setReportTab}
          options={[
            { id: 'sales', label: 'Sales' },
            { id: 'pnl', label: 'Profit & Loss' },
            { id: 'expenses', label: 'Expenses' },
            { id: 'inventory', label: 'Inventory' },
            { id: 'products', label: 'Product Performance' },
            { id: 'payments', label: 'Payments' },
            { id: 'staff', label: 'Staff Sales' },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <SelectInput
            value={dateRange}
            onChange={(e) =>
              setDateRange(
                e.target.value as 'today' | 'week' | 'month' | 'custom'
              )
            }
            className="w-auto text-xs"
          >
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">This Month</option>
            <option value="custom">Custom Range</option>
          </SelectInput>

          {dateRange === 'custom' && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-9 px-2.5 border border-slate-200 rounded-md bg-white font-mono text-slate-700"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-9 px-2.5 border border-slate-200 rounded-md bg-white font-mono text-slate-700"
              />
            </div>
          )}
        </div>
      </div>

      <MetricStrip
        columns={4}
        items={[
          {
            label: 'Gross Revenue',
            value: formatCurrency(pnl.grossRevenue, currency),
          },
          {
            label: 'Gross Profit',
            value: formatCurrency(pnl.grossProfit, currency),
          },
          {
            label: 'Operating Expenses',
            value: formatCurrency(pnl.totalExpenses, currency),
            tone: 'warning',
          },
          {
            label: 'Net Profit',
            value: formatCurrency(pnl.netProfit, currency),
            tone: pnl.netProfit >= 0 ? 'positive' : 'danger',
          },
        ]}
      />

      {reportTab === 'sales' &&
        (filteredSales.length === 0 ? (
          <EmptyState
            title="No sales recorded in this period"
            description="Adjust the reporting date range or process POS orders to populate sales analytics."
          />
        ) : (
          <DataTableShell>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Receipt</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Cashier</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Tax</th>
                  <th className="py-3 px-4 text-right">Net Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredSales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                      {s.receiptNo}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {formatDate(s.date, state.systemPreferences.dateFormat)}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{s.cashierName}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {s.paymentMethod}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatCurrency(s.taxAmount, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(
                        Math.max(0, s.total - (s.returnedAmount || 0)),
                        currency
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        ))}

      {reportTab === 'pnl' && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 max-w-2xl shadow-2xs">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-4">
            Profit &amp; Loss Statement Summary
          </h3>
          <div className="divide-y divide-slate-100 text-xs sm:text-sm">
            {[
              { label: 'Gross Retail Sales', val: pnl.grossRevenue },
              {
                label: `Less: ${state.salesSettings.taxLabel} Collected`,
                val: -pnl.taxCollected,
              },
              { label: 'Net Sales Revenue', val: pnl.netSales, bold: true },
              { label: 'Less: Cost of Goods Sold (COGS)', val: -pnl.cogs },
              { label: 'Gross Profit', val: pnl.grossProfit, bold: true },
              {
                label: 'Less: Operating Expenses',
                val: -pnl.totalExpenses,
              },
              {
                label: 'Net Operating Profit',
                val: pnl.netProfit,
                bold: true,
                highlight: true,
              },
            ].map((row) => (
              <div
                key={row.label}
                className={`py-3 flex justify-between items-center ${
                  row.bold ? 'font-semibold text-slate-900' : 'text-slate-600'
                }`}
              >
                <span>{row.label}</span>
                <span
                  className={`font-mono tabular-nums ${
                    row.highlight
                      ? row.val >= 0
                        ? 'text-emerald-700 text-base'
                        : 'text-red-600 text-base'
                      : ''
                  }`}
                >
                  {formatCurrency(row.val, currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {reportTab === 'expenses' &&
        (filteredExpenses.length === 0 ? (
          <EmptyState
            title="No expenses recorded in this period"
            description="Adjust the reporting date range or log expenses in the Expense Ledger."
          />
        ) : (
          <DataTableShell>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredExpenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {formatDate(e.date, state.systemPreferences.dateFormat)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {e.title}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{e.category}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {e.paymentMethod}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatCurrency(e.amount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        ))}

      {reportTab === 'inventory' && (
        <div className="space-y-4">
          <MetricStrip
            columns={3}
            items={[
              {
                label: 'Total Units On Hand',
                value: valuation.totalUnits.toLocaleString(),
              },
              {
                label: 'Cost Valuation',
                value: formatCurrency(valuation.totalCostValue, currency),
              },
              {
                label: 'Potential Margin',
                value: formatCurrency(valuation.potentialMargin, currency),
                tone: 'positive',
              },
            ]}
          />

          {activeProducts.length === 0 ? (
            <EmptyState
              title="No inventory SKUs in this workspace"
              description="Add products to inspect stock cost valuations."
            />
          ) : (
            <DataTableShell>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4 text-right">Stock</th>
                    <th className="py-3 px-4 text-right">Cost Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {activeProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono">{p.sku}</td>
                      <td className="py-3 px-4 font-semibold">{p.name}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {p.stock} {p.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                        {formatCurrency(p.stock * p.costPrice, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTableShell>
          )}
        </div>
      )}

      {reportTab === 'products' &&
        (productPerformance.length === 0 ? (
          <EmptyState
            title="No net product sales in this period"
            description="Completed sales (net of returned units) will rank product revenue and margin here."
          />
        ) : (
          <DataTableShell>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4 text-right">Net Units Sold</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-4 text-right">Gross Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {productPerformance.map((p) => (
                  <tr key={p.sku} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono">{p.sku}</td>
                    <td className="py-3 px-4 font-semibold">{p.name}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {p.units}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatCurrency(p.revenue, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-700 tabular-nums">
                      {formatCurrency(p.revenue - p.cost, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        ))}

      {reportTab === 'payments' &&
        (paymentBreakdown.length === 0 ? (
          <EmptyState
            title="No payment settlements in this period"
            description="Complete POS transactions to inspect Cash, Mobile Money, Card, and Bank breakdown."
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 max-w-2xl shadow-2xs">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Payment Method Breakdown
            </h3>
            <div className="space-y-3.5">
              {paymentBreakdown.map((pm) => {
                const pct =
                  pnl.grossRevenue > 0
                    ? Math.round((pm.total / pnl.grossRevenue) * 100)
                    : 0;
                return (
                  <div key={pm.method} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        {pm.method} ({pm.count} transactions)
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(pm.total, currency)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

      {reportTab === 'staff' &&
        (staffPerformance.length === 0 ? (
          <EmptyState
            title="No staff sales recorded in this period"
            description="Staff transaction counts and totals will appear once sales are processed."
          />
        ) : (
          <DataTableShell>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4 text-right">Completed Sales</th>
                  <th className="py-3 px-4 text-right">Total Sales Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {staffPerformance.map((st) => (
                  <tr key={st.name} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {st.name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {st.count}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatCurrency(st.total, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        ))}
    </div>
  );
};
