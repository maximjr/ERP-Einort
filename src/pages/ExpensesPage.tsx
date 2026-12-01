import React, { useMemo, useState } from 'react';
import {
  Plus,
  FileText,
  Trash2,
  Edit2,
  Upload,
  Eye,
  X,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import {
  ExpenseCategory,
  ExpenseRecord,
  PaymentMethod,
} from '../types/erp';
import { isDateInRange } from '../utils/calculations';
import { formatCurrency, formatDate } from '../utils/formatters';
import { Modal } from '../components/ui/Modal';
import { SlideDrawer } from '../components/ui/SlideDrawer';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { DataTableShell } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import {
  FormField,
  SearchInput,
  SelectInput,
  TextArea,
  TextInput,
} from '../components/ui/FormControls';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Rent & Utilities',
  'Logistics & Transport',
  'Payroll & Allowances',
  'Marketing & Promo',
  'Equipment & Maintenance',
  'Taxes & Regulatory',
  'Office Supplies',
];

const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'MTN MoMo',
  'Orange Money',
  'Bank Transfer',
  'Card',
];

export const ExpensesPage: React.FC = () => {
  const {
    state,
    activeBusiness,
    scopedExpenses,
    addExpense,
    updateExpense,
    deleteExpense,
    requestConfirm,
    notify,
  } = useERP();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailExpense, setDetailExpense] = useState<ExpenseRecord | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Rent & Utilities');
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [vendor, setVendor] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');

  const currency = state.systemPreferences.currency;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedExpenses.filter((e) => {
      const matchQuery =
        !q ||
        e.title.toLowerCase().includes(q) ||
        (e.vendor || '').toLowerCase().includes(q);
      const matchCat = catFilter === 'All' || e.category === catFilter;
      const matchMethod =
        methodFilter === 'All' || e.paymentMethod === methodFilter;
      return matchQuery && matchCat && matchMethod;
    });
  }, [scopedExpenses, search, catFilter, methodFilter]);

  const totalExpenses = useMemo(
    () => scopedExpenses.reduce((s, e) => s + e.amount, 0),
    [scopedExpenses]
  );

  const monthExpenses = useMemo(
    () =>
      scopedExpenses
        .filter((e) => isDateInRange(e.date, 'month'))
        .reduce((s, e) => s + e.amount, 0),
    [scopedExpenses]
  );

  const categoryBreakdown = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const e of scopedExpenses) {
      map.set(e.category, (map.get(e.category) || 0) + e.amount);
    }
    return Array.from(map.entries())
      .map(([cat, val]) => ({ cat, val }))
      .sort((a, b) => b.val - a.val);
  }, [scopedExpenses]);

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Rent & Utilities');
    setAmount(0);
    setDate(new Date().toISOString().slice(0, 10));
    setPaymentMethod('Cash');
    setVendor('');
    setDescription('');
    setAttachmentName('');
    setAttachmentUrl('');
    setFormOpen(true);
  };

  const openEditModal = (exp: ExpenseRecord) => {
    setEditingId(exp.id);
    setTitle(exp.title);
    setCategory(exp.category);
    setAmount(exp.amount);
    setDate(exp.date.slice(0, 10));
    setPaymentMethod(exp.paymentMethod);
    setVendor(exp.vendor || '');
    setDescription(exp.description);
    setAttachmentName(exp.attachmentName || '');
    setAttachmentUrl(exp.attachmentUrl || '');
    setFormOpen(true);
  };

  const handleAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttachmentName(file.name);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setAttachmentUrl(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      setAttachmentUrl('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amount <= 0) {
      notify(
        'error',
        'Validation error',
        'Provide expense title and a valid amount.'
      );
      return;
    }
    const payload = {
      title: title.trim(),
      category,
      amount: Number(amount),
      date: new Date(date).toISOString(),
      paymentMethod,
      vendor: vendor.trim() || undefined,
      description: description.trim(),
      attachmentName: attachmentName || undefined,
      attachmentUrl: attachmentUrl || undefined,
    };

    if (editingId) {
      updateExpense(editingId, payload);
    } else {
      addExpense(payload);
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expense Ledger"
        subtitle={`Track shop operating costs, utility bills, logistics, and vendor receipts for ${activeBusiness.branchLabel}.`}
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={openAddModal}
            iconLeft={<Plus className="w-4 h-4" />}
          >
            Add Expense
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x lg:divide-x-0 lg:divide-y divide-slate-200 shadow-2xs">
          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">
              Expenses This Month
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(monthExpenses, currency)}
            </div>
            <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
              All-time recorded: {formatCurrency(totalExpenses, currency)}
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">
              Highest Cost Category
            </div>
            <div className="mt-1.5 font-display text-lg font-semibold text-slate-900">
              {categoryBreakdown[0]?.cat || 'No expenses yet'}
            </div>
            <div className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
              {categoryBreakdown[0]
                ? formatCurrency(categoryBreakdown[0].val, currency)
                : formatCurrency(0, currency)}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 shadow-2xs">
          <h3 className="font-display text-sm font-semibold text-slate-900 mb-3.5">
            Expense Distribution by Category
          </h3>
          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Category distribution bars will appear once operational expenses are logged.
            </p>
          ) : (
            <div className="space-y-3">
              {categoryBreakdown.map((row) => {
                const pct =
                  totalExpenses > 0
                    ? Math.round((row.val / totalExpenses) * 100)
                    : 0;
                return (
                  <div key={row.cat} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {row.cat}
                      </span>
                      <span className="font-mono text-slate-900 tabular-nums">
                        {formatCurrency(row.val, currency)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#081322] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch('')}
          placeholder="Search expense title or vendor..."
          containerClassName="flex-1 min-w-[210px] max-w-sm"
        />

        <SelectInput
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="w-auto text-xs"
        >
          <option value="All">Category: All</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectInput>

        <SelectInput
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="w-auto text-xs"
        >
          <option value="All">Payment: All</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </SelectInput>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={
            scopedExpenses.length === 0
              ? 'No expenses logged for this workspace'
              : 'No expenses match your filters'
          }
          description={
            scopedExpenses.length === 0
              ? 'Record utilities, transport, payroll allowances, and vendor receipts to track net profit.'
              : 'Clear search or category filters to inspect all expense entries.'
          }
          actionLabel={
            scopedExpenses.length === 0 ? 'Add First Expense' : 'Reset Filters'
          }
          onAction={
            scopedExpenses.length === 0
              ? openAddModal
              : () => {
                  setSearch('');
                  setCatFilter('All');
                  setMethodFilter('All');
                }
          }
        />
      ) : (
        <DataTableShell>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Expense Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Receipt</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                    {formatDate(exp.date, state.systemPreferences.dateFormat)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{exp.title}</div>
                    {exp.vendor && (
                      <div className="text-[11px] text-slate-400">
                        {exp.vendor}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{exp.category}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {exp.paymentMethod}
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {exp.attachmentName ? (
                      <span className="inline-flex items-center gap-1 text-[#1D4ED8]">
                        <FileText className="w-3.5 h-3.5" />
                        <span className="truncate max-w-[110px]">
                          {exp.attachmentName}
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCurrency(exp.amount, currency)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailExpense(exp)}
                        aria-label="Inspect expense"
                        className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(exp)}
                        aria-label="Edit expense"
                        className="p-1.5 rounded text-slate-500 hover:text-[#1D4ED8] hover:bg-blue-50"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: 'Delete Expense Record',
                            message: `Remove "${exp.title}" (${formatCurrency(exp.amount, currency)}) from expense records?`,
                            confirmLabel: 'Delete',
                            destructive: true,
                            onConfirm: () => deleteExpense(exp.id),
                          })
                        }
                        aria-label="Delete expense"
                        className="p-1.5 rounded text-slate-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTableShell>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Expense' : 'Record New Expense'}
        subtitle="Log operational expenditure and attach receipt documentation."
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Expense Title" required>
            <TextInput
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Storefront Electricity Bill"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Category">
              <SelectInput
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectInput>
            </FormField>

            <FormField label={`Amount (${currency})`} required>
              <TextInput
                type="number"
                min="1"
                required
                value={amount || ''}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="font-mono"
              />
            </FormField>

            <FormField label="Date" required>
              <TextInput
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="font-mono"
              />
            </FormField>

            <FormField label="Payment Method">
              <SelectInput
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>

          <FormField label="Vendor / Payee">
            <TextInput
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder="e.g. ENEO Cameroon"
            />
          </FormField>

          <FormField label="Description">
            <TextArea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <FormField label="Attachment / Receipt Upload">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 h-9 px-3 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span className="truncate max-w-[220px]">
                  {attachmentName || 'Choose PDF or image receipt'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleAttachment}
                  className="sr-only"
                />
              </label>
              {attachmentName && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentName('');
                    setAttachmentUrl('');
                  }}
                  className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </FormField>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingId ? 'Save Changes' : 'Record Expense'}
            </Button>
          </div>
        </form>
      </Modal>

      <SlideDrawer
        open={Boolean(detailExpense)}
        onClose={() => setDetailExpense(null)}
        title={detailExpense?.title || 'Expense Details'}
        subtitle={detailExpense?.category}
      >
        {detailExpense && (
          <div className="space-y-5 text-sm">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between">
              <span className="text-slate-500 text-xs font-medium">
                Recorded Amount
              </span>
              <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                {formatCurrency(detailExpense.amount, currency)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs border-b border-slate-100 pb-4">
              <div>
                <span className="text-slate-400 block mb-0.5">Date</span>
                <span className="font-mono font-medium text-slate-900">
                  {formatDate(
                    detailExpense.date,
                    state.systemPreferences.dateFormat
                  )}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">
                  Payment Channel
                </span>
                <span className="font-medium text-slate-900">
                  {detailExpense.paymentMethod}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Vendor</span>
                <span className="font-medium text-slate-900">
                  {detailExpense.vendor || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Recorded By</span>
                <span className="font-medium text-slate-900">
                  {detailExpense.recordedBy}
                </span>
              </div>
            </div>

            {detailExpense.description && (
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1">
                  Notes
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {detailExpense.description}
                </p>
              </div>
            )}

            {detailExpense.attachmentName && (
              <div>
                <div className="text-xs font-medium text-slate-500 mb-1.5">
                  Attachment: {detailExpense.attachmentName}
                </div>
                {detailExpense.attachmentUrl && (
                  <img
                    src={detailExpense.attachmentUrl}
                    alt="Expense receipt"
                    className="w-full max-h-64 object-contain border border-slate-200 rounded-md"
                  />
                )}
              </div>
            )}
          </div>
        )}
      </SlideDrawer>
    </div>
  );
};
