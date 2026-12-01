import {
  CartItem,
  ExpenseRecord,
  Product,
  SaleTransaction,
  StockStatus,
} from '../types/erp';

export function getStockStatus(quantity: number, minThreshold: number): StockStatus {
  if (quantity <= 0) return 'Out of Stock';
  if (quantity <= minThreshold) return 'Low Stock';
  return 'In Stock';
}

export interface CartCalculationResult {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
  estimatedCost: number;
}

export function computeCartTotals(
  items: CartItem[],
  discountType: 'percent' | 'fixed',
  discountValue: number,
  taxRatePercent: number,
  taxInclusive: boolean
): CartCalculationResult {
  const rawSubtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const estimatedCost = items.reduce(
    (sum, item) => sum + item.costPrice * item.quantity,
    0
  );

  const safeDiscountValue = Math.max(0, discountValue || 0);
  let discountAmount =
    discountType === 'percent'
      ? Math.round((rawSubtotal * Math.min(100, safeDiscountValue)) / 100)
      : Math.min(rawSubtotal, Math.round(safeDiscountValue));

  const discountedTotal = Math.max(0, rawSubtotal - discountAmount);
  const rate = Math.max(0, taxRatePercent) / 100;

  let taxableAmount = discountedTotal;
  let taxAmount = 0;
  let grandTotal = discountedTotal;

  if (taxInclusive) {
    taxableAmount = Math.round(discountedTotal / (1 + rate));
    taxAmount = Math.max(0, discountedTotal - taxableAmount);
    grandTotal = discountedTotal;
  } else {
    taxAmount = Math.round(discountedTotal * rate);
    grandTotal = discountedTotal + taxAmount;
  }

  return {
    subtotal: rawSubtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    grandTotal,
    estimatedCost,
  };
}

export function computeChangeDue(grandTotal: number, amountReceived: number): number {
  return Math.max(0, amountReceived - grandTotal);
}

export interface InventoryValuationSummary {
  totalUnits: number;
  totalCostValue: number;
  totalRetailValue: number;
  potentialMargin: number;
  inStockCount: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export function computeInventoryValuation(
  products: Product[]
): InventoryValuationSummary {
  const active = products.filter((p) => !p.archived);
  let totalUnits = 0;
  let totalCostValue = 0;
  let totalRetailValue = 0;
  let inStockCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const p of active) {
    const qty = Math.max(0, p.stock);
    totalUnits += qty;
    totalCostValue += qty * p.costPrice;
    totalRetailValue += qty * p.sellingPrice;
    const st = getStockStatus(p.stock, p.minThreshold);
    if (st === 'In Stock') inStockCount += 1;
    else if (st === 'Low Stock') lowStockCount += 1;
    else outOfStockCount += 1;
  }

  return {
    totalUnits,
    totalCostValue,
    totalRetailValue,
    potentialMargin: totalRetailValue - totalCostValue,
    inStockCount,
    lowStockCount,
    outOfStockCount,
  };
}

export function isDateInRange(
  isoDate: string,
  range: 'today' | 'week' | 'month' | 'custom',
  customStart?: string,
  customEnd?: string
): boolean {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === 'today') {
    return d >= startOfToday;
  }
  if (range === 'week') {
    const weekAgo = new Date(startOfToday);
    weekAgo.setDate(weekAgo.getDate() - 6);
    return d >= weekAgo;
  }
  if (range === 'month') {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return d >= startOfMonth;
  }
  if (range === 'custom') {
    if (customStart) {
      const s = new Date(customStart);
      if (d < s) return false;
    }
    if (customEnd) {
      const e = new Date(customEnd);
      e.setHours(23, 59, 59, 999);
      if (d > e) return false;
    }
    return true;
  }
  return true;
}

export function getRemainingReturnableQty(item: CartItem): number {
  return Math.max(0, item.quantity - (item.returnedQty || 0));
}

export function computePnLSummary(
  sales: SaleTransaction[],
  expenses: ExpenseRecord[]
) {
  const validSales = sales.filter((s) => s.status !== 'Refunded');
  const grossRevenue = validSales.reduce(
    (sum, s) => sum + Math.max(0, s.total - (s.returnedAmount || 0)),
    0
  );
  const taxCollected = validSales.reduce((sum, s) => {
    if (s.total <= 0) return sum;
    const netRatio = Math.max(0, (s.total - (s.returnedAmount || 0)) / s.total);
    return sum + Math.round(s.taxAmount * netRatio);
  }, 0);
  const netSales = grossRevenue - taxCollected;
  const cogs = validSales.reduce(
    (sum, s) =>
      sum +
      s.items.reduce(
        (iSum, item) => iSum + item.costPrice * getRemainingReturnableQty(item),
        0
      ),
    0
  );
  const grossProfit = netSales - cogs;
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = grossProfit - totalExpenses;

  return {
    grossRevenue,
    taxCollected,
    netSales,
    cogs,
    grossProfit,
    totalExpenses,
    netProfit,
  };
}
