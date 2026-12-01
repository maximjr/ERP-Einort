import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Edit2,
  Archive,
  Download,
  Upload,
  ArrowUpDown,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { Product } from '../types/erp';
import { getStockStatus } from '../utils/calculations';
import { exportToCsv, formatCurrency } from '../utils/formatters';
import { ProductVisual } from '../components/ui/ProductVisual';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { DataTableShell } from '../components/ui/DataTable';
import { SearchInput, SelectInput } from '../components/ui/FormControls';
import {
  ProductFormData,
  ProductFormModal,
} from '../components/products/ProductFormModal';
import { ProductImportModal } from '../components/products/ProductImportModal';

type SortField = 'name' | 'costPrice' | 'sellingPrice' | 'stock';

const EMPTY_FORM: ProductFormData = {
  name: '',
  description: '',
  sku: '',
  barcode: '',
  category: 'Beverages',
  unit: 'pcs',
  costPrice: 0,
  sellingPrice: 0,
  stock: 0,
  minThreshold: 10,
  imageUrl: '',
};

export const ProductsPage: React.FC = () => {
  const {
    state,
    activeBusiness,
    scopedProducts,
    addProduct,
    updateProduct,
    archiveProducts,
    importProductsBatch,
    requestConfirm,
    notify,
  } = useERP();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormData>(EMPTY_FORM);

  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState(
    'Name,SKU,Barcode,Category,Unit,CostPrice,SellingPrice,Stock,MinThreshold\nMambo Milk Chocolate 100g,COC-2001,617000200101,Coffee & Cocoa,pcs,650,1000,40,10'
  );

  useEffect(() => {
    setPage(1);
    setSelectedIds([]);
    setCategoryFilter('All');
    setStatusFilter('All');
    setSearch('');
  }, [activeBusiness.id]);

  const currency = state.systemPreferences.currency;

  const activeProducts = useMemo(
    () => scopedProducts.filter((p) => !p.archived),
    [scopedProducts]
  );

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(activeProducts.map((p) => p.category)))],
    [activeProducts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeProducts
      .filter((p) => {
        const st = getStockStatus(p.stock, p.minThreshold);
        const matchSearch =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.includes(q);
        const matchCat =
          categoryFilter === 'All' || p.category === categoryFilter;
        const matchStatus = statusFilter === 'All' || st === statusFilter;
        return matchSearch && matchCat && matchStatus;
      })
      .sort((a, b) => {
        const valA = a[sortBy];
        const valB = b[sortBy];
        if (typeof valA === 'string' && typeof valB === 'string') {
          return sortDir === 'asc'
            ? valA.localeCompare(valB)
            : valB.localeCompare(valA);
        }
        return sortDir === 'asc'
          ? Number(valA) - Number(valB)
          : Number(valB) - Number(valA);
      });
  }, [activeProducts, search, categoryFilter, statusFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const duplicateSkuExists = useMemo(() => {
    const normalized = form.sku.trim().toLowerCase();
    if (!normalized) return false;
    return activeProducts.some(
      (p) => p.id !== editingId && p.sku.trim().toLowerCase() === normalized
    );
  }, [activeProducts, form.sku, editingId]);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      sku: `PRD-${Math.floor(1000 + Math.random() * 9000)}`,
      barcode: `617000${Math.floor(100000 + Math.random() * 899999)}`,
      minThreshold: state.inventorySettings.defaultMinThreshold,
    });
    setFormOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      sku: product.sku,
      barcode: product.barcode,
      category: product.category,
      unit: product.unit,
      costPrice: product.costPrice,
      sellingPrice: product.sellingPrice,
      stock: product.stock,
      minThreshold: product.minThreshold,
      imageUrl: product.imageUrl || '',
    });
    setFormOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) {
      notify('error', 'Validation error', 'Product name and SKU are required.');
      return;
    }
    if (duplicateSkuExists) {
      notify(
        'error',
        'Duplicate SKU',
        `SKU "${form.sku.trim()}" already exists in this workspace.`
      );
      return;
    }
    if (form.sellingPrice < 0 || form.costPrice < 0) {
      notify('error', 'Invalid pricing', 'Prices cannot be negative.');
      return;
    }

    if (editingId) {
      updateProduct(editingId, {
        ...form,
        sku: form.sku.trim(),
        name: form.name.trim(),
        imageUrl: form.imageUrl || undefined,
      });
    } else {
      addProduct({
        ...form,
        sku: form.sku.trim(),
        name: form.name.trim(),
        imageUrl: form.imageUrl || undefined,
      });
    }
    setFormOpen(false);
  };

  const handleExportCsv = (rowsToExport: Product[]) => {
    exportToCsv(
      'einort-products.csv',
      [
        'Name',
        'SKU',
        'Barcode',
        'Category',
        'Unit',
        'Cost Price',
        'Selling Price',
        'Stock',
        'Min Threshold',
      ],
      rowsToExport.map((p) => [
        p.name,
        p.sku,
        p.barcode,
        p.category,
        p.unit,
        p.costPrice,
        p.sellingPrice,
        p.stock,
        p.minThreshold,
      ])
    );
    notify('success', 'CSV exported', `${rowsToExport.length} products downloaded.`);
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      notify(
        'error',
        'Invalid CSV',
        'Provide header row and at least one product row.'
      );
      return;
    }
    const imported = lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim());
      return {
        name: cols[0] || 'Imported Product',
        description: 'Imported via CSV catalog tool',
        sku: cols[1] || `IMP-${Math.floor(100 + Math.random() * 899)}`,
        barcode: cols[2] || `617000${Math.floor(100000 + Math.random() * 899999)}`,
        category: cols[3] || 'General',
        unit: cols[4] || 'pcs',
        costPrice: Math.max(0, Number(cols[5]) || 0),
        sellingPrice: Math.max(0, Number(cols[6]) || 0),
        stock: Math.max(0, Math.floor(Number(cols[7]) || 0)),
        minThreshold: Math.max(
          0,
          Math.floor(Number(cols[8]) || state.inventorySettings.defaultMinThreshold)
        ),
      };
    });
    importProductsBatch(imported);
    setImportOpen(false);
  };

  const toggleSelectAll = () => {
    const pageIds = paginated.map((p) => p.id);
    const allSelected = pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Product Catalog"
        subtitle={`Manage SKUs, unit pricing, margins, barcodes, and reorder thresholds (${activeProducts.length} active items · ${activeBusiness.branchLabel}).`}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setImportOpen(true)}
              iconLeft={<Upload className="w-3.5 h-3.5" />}
            >
              Import CSV
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => handleExportCsv(filtered)}
              iconLeft={<Download className="w-3.5 h-3.5" />}
            >
              Export CSV
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={openAddModal}
              iconLeft={<Plus className="w-4 h-4" />}
            >
              Add Product
            </Button>
          </>
        }
      />

      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <SearchInput
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            onClear={() => {
              setSearch('');
              setPage(1);
            }}
            placeholder="Search name, SKU, or barcode..."
            containerClassName="flex-1 min-w-[200px] max-w-sm"
          />

          <SelectInput
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-auto text-xs"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-auto text-xs"
          >
            <option value="All">Status: All</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </SelectInput>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2.5 bg-slate-100 px-3 py-1.5 rounded-md border border-slate-200">
            <span className="text-xs font-medium text-slate-700 tabular-nums">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() =>
                handleExportCsv(
                  activeProducts.filter((p) => selectedIds.includes(p.id))
                )
              }
              className="text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              Export
            </button>
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Archive Selected Products',
                  message: `Archive ${selectedIds.length} selected product(s)? They will be hidden from the POS terminal while preserving historical receipts.`,
                  confirmLabel: 'Archive',
                  destructive: true,
                  onConfirm: () => {
                    archiveProducts(selectedIds);
                    setSelectedIds([]);
                  },
                })
              }
              className="text-xs font-medium text-red-600 hover:underline"
            >
              Archive
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={
            activeProducts.length === 0
              ? 'No products in this workspace yet'
              : 'No products match your filters'
          }
          description={
            activeProducts.length === 0
              ? 'Create your first SKU or import a CSV spreadsheet to populate this branch catalog.'
              : 'Clear search criteria or add a new retail product to the catalog.'
          }
          actionLabel={
            activeProducts.length === 0 ? 'Add First Product' : 'Reset Filters'
          }
          onAction={
            activeProducts.length === 0
              ? openAddModal
              : () => {
                  setSearch('');
                  setCategoryFilter('All');
                  setStatusFilter('All');
                }
          }
        />
      ) : (
        <DataTableShell
          footer={
            <>
              <span className="tabular-nums">
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filtered.length)} of{' '}
                {filtered.length} products
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="font-mono px-2 text-xs tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </>
          }
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={
                      paginated.length > 0 &&
                      paginated.every((p) => selectedIds.includes(p.id))
                    }
                    onChange={toggleSelectAll}
                    aria-label="Select all on page"
                    className="rounded border-slate-300"
                  />
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Product</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">SKU / Barcode</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('costPrice')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Cost</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('sellingPrice')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Selling Price</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">Margin</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('stock')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Stock</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginated.map((product) => {
                const status = getStockStatus(product.stock, product.minThreshold);
                const marginPct =
                  product.sellingPrice > 0
                    ? Math.round(
                        ((product.sellingPrice - product.costPrice) /
                          product.sellingPrice) *
                          100
                      )
                    : 0;

                return (
                  <tr key={product.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(product.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(product.id)
                              ? prev.filter((id) => id !== product.id)
                              : [...prev, product.id]
                          )
                        }
                        aria-label={`Select ${product.name}`}
                        className="rounded border-slate-300"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <ProductVisual product={product} size="sm" />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate max-w-[220px]">
                            {product.name}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Unit: {product.unit}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <div className="font-medium text-slate-800">{product.sku}</div>
                      <div className="text-[11px] text-slate-400">
                        {product.barcode}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{product.category}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                      {formatCurrency(product.costPrice, currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(product.sellingPrice, currency)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        marginPct < 0 ? 'text-red-600 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      {marginPct}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {product.stock} {product.unit}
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
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          aria-label={`Edit ${product.name}`}
                          className="p-1.5 rounded text-slate-500 hover:text-[#1D4ED8] hover:bg-blue-50"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: 'Archive Product',
                              message: `Archive "${product.name}"? It will no longer appear in the POS catalog.`,
                              confirmLabel: 'Archive',
                              destructive: true,
                              onConfirm: () => archiveProducts([product.id]),
                            })
                          }
                          aria-label={`Archive ${product.name}`}
                          className="p-1.5 rounded text-slate-500 hover:text-red-600 hover:bg-red-50"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTableShell>
      )}

      <ProductFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingId={editingId}
        form={form}
        setForm={setForm}
        onSubmit={handleFormSubmit}
        units={state.inventorySettings.units}
        currency={currency}
        duplicateSkuExists={duplicateSkuExists}
      />

      <ProductImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        csvText={csvText}
        onChangeCsvText={setCsvText}
        onSubmit={handleImportSubmit}
      />
    </div>
  );
};
