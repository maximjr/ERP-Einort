import React from 'react';
import { Barcode } from 'lucide-react';
import { CartItem, Product, SystemPreferences } from '../../types/erp';
import { getStockStatus } from '../../utils/calculations';
import { formatCurrency } from '../../utils/formatters';
import { ProductVisual } from '../ui/ProductVisual';
import { SearchInput, TextInput } from '../ui/FormControls';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';

interface POSTerminalGridProps {
  activeProducts: Product[];
  filteredProducts: Product[];
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  search: string;
  onSearchChange: (val: string) => void;
  barcodeInput: string;
  onBarcodeChange: (val: string) => void;
  onBarcodeSubmit: (e: React.FormEvent) => void;
  cart: CartItem[];
  onAddToCart: (product: Product) => void;
  currency: SystemPreferences['currency'];
  onNavigateProducts: () => void;
  hiddenOnMobile: boolean;
}

export const POSTerminalGrid: React.FC<POSTerminalGridProps> = ({
  activeProducts,
  filteredProducts,
  categories,
  selectedCategory,
  onSelectCategory,
  search,
  onSearchChange,
  barcodeInput,
  onBarcodeChange,
  onBarcodeSubmit,
  cart,
  onAddToCart,
  currency,
  onNavigateProducts,
  hiddenOnMobile,
}) => {
  return (
    <div
      className={`lg:col-span-7 xl:col-span-8 space-y-4 ${
        hiddenOnMobile ? 'hidden lg:block' : 'block'
      }`}
    >
      <div className="bg-white border border-slate-200 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 gap-3 shadow-2xs">
        <SearchInput
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          onClear={() => onSearchChange('')}
          placeholder="Search product name or SKU..."
        />
        <form onSubmit={onBarcodeSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <TextInput
              value={barcodeInput}
              onChange={(e) => onBarcodeChange(e.target.value)}
              placeholder="Scan barcode or SKU..."
              className="pl-9 font-mono bg-slate-50/70 focus:bg-white"
            />
          </div>
          <Button type="submit" variant="navy" size="md">
            Scan
          </Button>
        </form>
      </div>

      {categories.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`h-8 px-3.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                  active
                    ? 'bg-[#081322] text-white border-[#081322]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {activeProducts.length === 0 ? (
        <EmptyState
          title="No products in this business workspace"
          description="Add catalog SKUs or import a CSV product list to start processing point-of-sale orders."
          actionLabel="Open Product Catalog"
          onAction={onNavigateProducts}
        />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          title="No matching products"
          description="No active products matched your current search or category filter."
          actionLabel="Reset Filters"
          onAction={() => {
            onSearchChange('');
            onSelectCategory('All');
          }}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredProducts.map((product) => {
            const status = getStockStatus(product.stock, product.minThreshold);
            const out = status === 'Out of Stock';
            const inCartQty =
              cart.find((c) => c.productId === product.id)?.quantity || 0;

            return (
              <button
                key={product.id}
                type="button"
                disabled={out}
                onClick={() => onAddToCart(product)}
                className={`group text-left bg-white border rounded-lg p-3 flex flex-col justify-between transition-all shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                  out
                    ? 'border-slate-200 opacity-50 cursor-not-allowed'
                    : inCartQty > 0
                      ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]/25'
                      : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div>
                  <div className="relative mb-2.5">
                    <ProductVisual product={product} size="lg" />
                    {inCartQty > 0 && (
                      <span className="absolute top-2 right-2 h-6 min-w-[24px] px-1.5 rounded bg-[#1D4ED8] text-white text-xs font-mono font-semibold flex items-center justify-center shadow-sm tabular-nums">
                        {inCartQty}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug">
                    {product.name}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">
                    {product.sku}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 tabular-nums">
                    {formatCurrency(product.sellingPrice, currency)}
                  </span>
                  <span
                    className={`text-[11px] font-medium whitespace-nowrap tabular-nums ${
                      status === 'Out of Stock'
                        ? 'text-red-600'
                        : status === 'Low Stock'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {out ? 'Out' : `${product.stock} ${product.unit}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
