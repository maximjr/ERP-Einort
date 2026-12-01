export type NavPage =
  | 'overview'
  | 'pos'
  | 'products'
  | 'inventory'
  | 'purchases'
  | 'expenses'
  | 'staff'
  | 'reports'
  | 'settings';

export type AppViewMode = 'login' | 'onboarding' | 'erp';

export type UserRole =
  | 'Business Owner'
  | 'Manager'
  | 'Cashier'
  | 'Accountant'
  | 'Stock Manager';

export type PermissionModule =
  | 'overview'
  | 'pos'
  | 'products'
  | 'inventory'
  | 'purchases'
  | 'expenses'
  | 'staff'
  | 'reports'
  | 'settings';

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export type PaymentMethod =
  | 'Cash'
  | 'MTN MoMo'
  | 'Orange Money'
  | 'Card'
  | 'Bank Transfer';

export interface Product {
  id: string;
  businessId?: string;
  name: string;
  description: string;
  sku: string;
  barcode: string;
  category: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minThreshold: number;
  imageUrl?: string;
  visualTheme?: 'coffee' | 'oil' | 'flour' | 'cocoa' | 'water' | 'rice' | 'beans' | 'pepper' | 'soap' | 'chocolate' | 'juice' | 'milk';
  archived?: boolean;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  unitPrice: number;
  costPrice: number;
  quantity: number;
  returnedQty?: number;
  unit: string;
}

export interface SaleTransaction {
  id: string;
  businessId?: string;
  receiptNo: string;
  date: string; // ISO string
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountReceived: number;
  changeDue: number;
  cashierId: string;
  cashierName: string;
  customerName?: string;
  status: 'Completed' | 'Refunded' | 'Partially Returned';
  returnedAmount?: number;
  note?: string;
}

export interface HeldSale {
  id: string;
  businessId?: string;
  reference: string;
  customerLabel: string;
  heldAt: string;
  items: CartItem[];
  discountType: 'percent' | 'fixed';
  discountValue: number;
  note?: string;
}

export interface StockMovement {
  id: string;
  businessId?: string;
  productId: string;
  productName: string;
  sku: string;
  type: 'Sale' | 'Stock Receiving' | 'Adjustment' | 'Return' | 'Initial Stock';
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  reference: string;
  performedBy: string;
  date: string;
  note?: string;
}

export interface PurchaseLineItem {
  productId: string;
  productName: string;
  sku: string;
  orderedQty: number;
  receivedQty: number;
  unitCost: number;
}

export interface PurchaseOrder {
  id: string;
  businessId?: string;
  referenceNo: string;
  supplierName: string;
  supplierPhone: string;
  supplierEmail?: string;
  orderDate: string;
  expectedDate?: string;
  receivedDate?: string;
  items: PurchaseLineItem[];
  totalCost: number;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
  status: 'Draft' | 'Ordered' | 'Partially Received' | 'Received';
  notes?: string;
}

export type ExpenseCategory =
  | 'Rent & Utilities'
  | 'Logistics & Transport'
  | 'Payroll & Allowances'
  | 'Marketing & Promo'
  | 'Equipment & Maintenance'
  | 'Taxes & Regulatory'
  | 'Office Supplies';

export interface ExpenseRecord {
  id: string;
  businessId?: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  description: string;
  vendor?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  recordedBy: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: 'Active' | 'Inactive';
  lastLogin: string;
  joinedDate: string;
  branch: string;
  avatarUrl?: string;
  customPermissions?: Partial<Record<PermissionModule, boolean>>;
}

export interface ActivityEvent {
  id: string;
  businessId?: string;
  action: string;
  detail: string;
  actor: string;
  module: PermissionModule;
  timestamp: string;
}

export interface BusinessLocation {
  id: string;
  name: string;
  branchLabel: string;
  businessType: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  taxId: string;
  logoText: string;
  logoUrl?: string;
}

export interface SalesSettings {
  taxRate: number;
  taxLabel: string;
  taxInclusive: boolean;
  allowDiscounts: boolean;
  maxCashierDiscountPercent: number;
  receiptHeader: string;
  receiptFooter: string;
  enabledPaymentMethods: PaymentMethod[];
}

export interface InventorySettings {
  enableLowStockAlerts: boolean;
  defaultMinThreshold: number;
  valuationMethod: 'Weighted Average' | 'FIFO';
  units: string[];
}

export interface SystemPreferences {
  currency: 'XAF' | 'EUR' | 'USD' | 'NGN' | 'GBP';
  language: 'English' | 'French';
  dateFormat: 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'MM/DD/YYYY';
  timezone: string;
  notifyLowStock: boolean;
  notifyLargeSale: boolean;
  notifyPurchaseReceived: boolean;
  openingCashFloat: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export interface ERPState {
  viewMode: AppViewMode;
  activePage: NavPage;
  isAuthenticated: boolean;
  currentUserId: string;
  businesses: BusinessLocation[];
  activeBusinessId: string;
  products: Product[];
  sales: SaleTransaction[];
  heldSales: HeldSale[];
  stockMovements: StockMovement[];
  purchases: PurchaseOrder[];
  expenses: ExpenseRecord[];
  staff: StaffMember[];
  rolePermissions: Record<UserRole, Record<PermissionModule, boolean>>;
  activities: ActivityEvent[];
  salesSettings: SalesSettings;
  inventorySettings: InventorySettings;
  systemPreferences: SystemPreferences;
}
