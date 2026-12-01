import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createInitialERPState,
  YAOUNDE_EXPENSES,
  YAOUNDE_MOVEMENTS,
  YAOUNDE_PRODUCTS,
  YAOUNDE_PURCHASES,
  YAOUNDE_SALES,
} from '../data/mockData';
import {
  ActivityEvent,
  AppViewMode,
  BusinessLocation,
  CartItem,
  ERPState,
  ExpenseRecord,
  HeldSale,
  InventorySettings,
  NavPage,
  PaymentMethod,
  PermissionModule,
  Product,
  PurchaseOrder,
  SaleTransaction,
  SalesSettings,
  StaffMember,
  StockMovement,
  SystemPreferences,
  ToastMessage,
  UserRole,
} from '../types/erp';
import { generateId, getNextSequentialRef } from '../utils/formatters';

const STORAGE_KEY = 'einort_erp_prototype_v1';

interface ConfirmDialogConfig {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

interface ERPContextValue {
  state: ERPState;
  currentUser: StaffMember;
  activeBusiness: BusinessLocation;
  scopedProducts: Product[];
  scopedSales: SaleTransaction[];
  scopedHeldSales: HeldSale[];
  scopedStockMovements: StockMovement[];
  scopedPurchases: PurchaseOrder[];
  scopedExpenses: ExpenseRecord[];
  scopedActivities: ActivityEvent[];
  toasts: ToastMessage[];
  confirmConfig: ConfirmDialogConfig | null;
  dismissConfirm: () => void;
  requestConfirm: (config: ConfirmDialogConfig) => void;
  notify: (
    type: ToastMessage['type'],
    title: string,
    description?: string
  ) => void;
  dismissToast: (id: string) => void;

  // Navigation & Auth
  setViewMode: (mode: AppViewMode) => void;
  navigate: (page: NavPage) => void;
  hasPermission: (module: PermissionModule) => boolean;
  loginAsUser: (userId: string) => void;
  logout: () => void;
  setActiveBusiness: (businessId: string) => void;
  completeOnboarding: (payload: {
    business: Omit<BusinessLocation, 'id'>;
    currency: SystemPreferences['currency'];
    taxRate: number;
    taxLabel: string;
    taxInclusive: boolean;
    openingCashFloat: number;
    receiptFooter: string;
    adminName: string;
    adminEmail: string;
    adminPhone: string;
  }) => void;

  // Products
  addProduct: (
    product: Omit<Product, 'id' | 'updatedAt'>
  ) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  archiveProducts: (ids: string[]) => void;
  importProductsBatch: (
    items: Omit<Product, 'id' | 'updatedAt'>[]
  ) => void;

  // POS & Sales
  completeSale: (payload: {
    items: CartItem[];
    subtotal: number;
    discountAmount: number;
    taxAmount: number;
    total: number;
    paymentMethod: PaymentMethod;
    amountReceived: number;
    changeDue: number;
    customerName?: string;
    note?: string;
  }) => SaleTransaction;
  holdSale: (
    payload: Omit<HeldSale, 'id' | 'heldAt' | 'reference'> & {
      reference?: string;
    }
  ) => void;
  removeHeldSale: (id: string) => void;
  processSaleReturn: (
    saleId: string,
    returnedItems: { productId: string; quantity: number }[],
    reason: string
  ) => void;

  // Inventory
  adjustStock: (
    productId: string,
    newQuantity: number,
    reason: string
  ) => void;

  // Purchases
  createPurchase: (
    purchase: Omit<PurchaseOrder, 'id' | 'referenceNo'>
  ) => void;
  receivePurchaseStock: (
    purchaseId: string,
    receivedQuantities: Record<string, number>,
    paymentStatus?: PurchaseOrder['paymentStatus']
  ) => void;

  // Expenses
  addExpense: (expense: Omit<ExpenseRecord, 'id' | 'recordedBy'>) => void;
  updateExpense: (id: string, updates: Partial<ExpenseRecord>) => void;
  deleteExpense: (id: string) => void;

  // Staff & Permissions
  addStaff: (member: Omit<StaffMember, 'id' | 'lastLogin' | 'joinedDate'>) => void;
  updateStaff: (id: string, updates: Partial<StaffMember>) => void;
  toggleStaffStatus: (id: string) => void;
  updateRolePermission: (
    role: UserRole,
    module: PermissionModule,
    allowed: boolean
  ) => void;

  // Settings
  updateActiveBusiness: (updates: Partial<BusinessLocation>) => void;
  updateSalesSettings: (updates: Partial<SalesSettings>) => void;
  updateInventorySettings: (updates: Partial<InventorySettings>) => void;
  updateSystemPreferences: (updates: Partial<SystemPreferences>) => void;
  resetDemoData: () => void;
}

const ERPContext = createContext<ERPContextValue | null>(null);

function loadInitialState(): ERPState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ERPState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.businesses)) {
        const hasAnyScoped = parsed.products.some((p) => Boolean(p.businessId));
        if (!hasAnyScoped) {
          return {
            ...parsed,
            products: [
              ...parsed.products.map((p) => ({ ...p, businessId: 'biz-douala' })),
              ...YAOUNDE_PRODUCTS,
            ],
            sales: [
              ...parsed.sales.map((s) => ({ ...s, businessId: 'biz-douala' })),
              ...YAOUNDE_SALES,
            ],
            heldSales: parsed.heldSales.map((h) => ({ ...h, businessId: 'biz-douala' })),
            stockMovements: [
              ...parsed.stockMovements.map((m) => ({ ...m, businessId: 'biz-douala' })),
              ...YAOUNDE_MOVEMENTS,
            ],
            purchases: [
              ...parsed.purchases.map((po) => ({ ...po, businessId: 'biz-douala' })),
              ...YAOUNDE_PURCHASES,
            ],
            expenses: [
              ...parsed.expenses.map((e) => ({ ...e, businessId: 'biz-douala' })),
              ...YAOUNDE_EXPENSES,
            ],
            activities: parsed.activities.map((a) => ({ ...a, businessId: 'biz-douala' })),
          };
        }
        return parsed;
      }
    }
  } catch {
    // Ignore parse errors and return clean state
  }
  return createInitialERPState();
}

export const ERPProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<ERPState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmConfig, setConfirmConfig] = useState<ConfirmDialogConfig | null>(
    null
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota exceeded on large attachments
    }
  }, [state]);

  const currentUser =
    state.staff.find((s) => s.id === state.currentUserId) || state.staff[0];

  const activeBusiness =
    state.businesses.find((b) => b.id === state.activeBusinessId) ||
    state.businesses[0];

  const belongsToActiveBusiness = (businessId?: string) =>
    (businessId || 'biz-douala') === activeBusiness.id;

  const scopedProducts = state.products.filter((p) =>
    belongsToActiveBusiness(p.businessId)
  );
  const scopedSales = state.sales.filter((s) =>
    belongsToActiveBusiness(s.businessId)
  );
  const scopedHeldSales = state.heldSales.filter((h) =>
    belongsToActiveBusiness(h.businessId)
  );
  const scopedStockMovements = state.stockMovements.filter((m) =>
    belongsToActiveBusiness(m.businessId)
  );
  const scopedPurchases = state.purchases.filter((po) =>
    belongsToActiveBusiness(po.businessId)
  );
  const scopedExpenses = state.expenses.filter((e) =>
    belongsToActiveBusiness(e.businessId)
  );
  const scopedActivities = state.activities.filter((a) =>
    belongsToActiveBusiness(a.businessId)
  );

  const notify = (
    type: ToastMessage['type'],
    title: string,
    description?: string
  ) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const requestConfirm = (config: ConfirmDialogConfig) => {
    setConfirmConfig(config);
  };

  const dismissConfirm = () => {
    setConfirmConfig(null);
  };

  const appendActivity = (
    prev: ERPState,
    action: string,
    detail: string,
    module: PermissionModule,
    businessIdOverride?: string
  ): ActivityEvent[] => {
    const actor =
      prev.staff.find((s) => s.id === prev.currentUserId)?.name || 'System';
    const next: ActivityEvent = {
      id: generateId('act'),
      businessId: businessIdOverride || prev.activeBusinessId,
      action,
      detail,
      actor,
      module,
      timestamp: new Date().toISOString(),
    };
    return [next, ...prev.activities].slice(0, 60);
  };

  const hasPermission = (module: PermissionModule): boolean => {
    const roleMap = state.rolePermissions[currentUser.role];
    const override = currentUser.customPermissions?.[module];
    if (typeof override === 'boolean') return override;
    return roleMap ? Boolean(roleMap[module]) : true;
  };

  const setViewMode = (mode: AppViewMode) => {
    setState((prev) => ({ ...prev, viewMode: mode }));
  };

  const navigate = (page: NavPage) => {
    if (!hasPermission(page)) {
      notify(
        'warning',
        'Restricted Access',
        `Your current role (${currentUser.role}) does not have permission for ${page}.`
      );
      return;
    }
    setState((prev) => ({ ...prev, activePage: page, viewMode: 'erp' }));
  };

  const loginAsUser = (userId: string) => {
    setState((prev) => {
      const target = prev.staff.find((s) => s.id === userId) || prev.staff[0];
      const perms = prev.rolePermissions[target.role];
      const nextPage: NavPage = perms.overview
        ? 'overview'
        : perms.pos
          ? 'pos'
          : 'overview';
      return {
        ...prev,
        isAuthenticated: true,
        currentUserId: target.id,
        viewMode: 'erp',
        activePage: nextPage,
        staff: prev.staff.map((s) =>
          s.id === target.id ? { ...s, lastLogin: new Date().toISOString() } : s
        ),
      };
    });
  };

  const logout = () => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
      viewMode: 'login',
    }));
    notify('info', 'Signed out', 'Returned to EINORT Business ERP login.');
  };

  const setActiveBusiness = (businessId: string) => {
    setState((prev) => ({ ...prev, activeBusinessId: businessId }));
    const biz = state.businesses.find((b) => b.id === businessId);
    if (biz) {
      notify('info', `Switched to ${biz.name}`, biz.branchLabel);
    }
  };

  const completeOnboarding: ERPContextValue['completeOnboarding'] = (
    payload
  ) => {
    const newBizId = generateId('biz');
    const newBiz: BusinessLocation = {
      ...payload.business,
      id: newBizId,
    };
    const adminId = generateId('staff');
    const newAdmin: StaffMember = {
      id: adminId,
      name: payload.adminName,
      email: payload.adminEmail,
      phone: payload.adminPhone,
      role: 'Business Owner',
      status: 'Active',
      lastLogin: new Date().toISOString(),
      joinedDate: new Date().toISOString().slice(0, 10),
      branch: payload.business.branchLabel || payload.business.city,
    };

    setState((prev) => ({
      ...prev,
      businesses: [newBiz, ...prev.businesses],
      activeBusinessId: newBizId,
      staff: [newAdmin, ...prev.staff],
      currentUserId: adminId,
      isAuthenticated: true,
      viewMode: 'erp',
      activePage: 'overview',
      salesSettings: {
        ...prev.salesSettings,
        taxRate: payload.taxRate,
        taxLabel: payload.taxLabel,
        taxInclusive: payload.taxInclusive,
        receiptHeader: payload.business.name.toUpperCase(),
        receiptFooter: payload.receiptFooter,
      },
      systemPreferences: {
        ...prev.systemPreferences,
        currency: payload.currency,
        openingCashFloat: payload.openingCashFloat,
      },
      activities: appendActivity(
        prev,
        'Business Onboarded',
        `${payload.business.name} (${payload.business.country}) initialized`,
        'settings',
        newBizId
      ),
    }));
    notify(
      'success',
      'Business workspace ready',
      `${payload.business.name} is now active.`
    );
  };

  const addProduct: ERPContextValue['addProduct'] = (product) => {
    const id = generateId('prod');
    const now = new Date().toISOString();
    setState((prev) => {
      const bizId = product.businessId || prev.activeBusinessId;
      const newProduct: Product = { ...product, businessId: bizId, id, updatedAt: now };
      const actorName =
        prev.staff.find((s) => s.id === prev.currentUserId)?.name || 'System';
      const initialMov: StockMovement = {
        id: generateId('mov'),
        businessId: bizId,
        productId: id,
        productName: product.name,
        sku: product.sku,
        type: 'Initial Stock',
        quantityDelta: product.stock,
        previousStock: 0,
        newStock: product.stock,
        reference: 'INIT-CAT',
        performedBy: actorName,
        date: now,
      };
      return {
        ...prev,
        products: [newProduct, ...prev.products],
        stockMovements: [initialMov, ...prev.stockMovements],
        activities: appendActivity(
          prev,
          'Product Added',
          `${product.name} (${product.sku}) created with ${product.stock} ${product.unit}`,
          'products'
        ),
      };
    });
    notify('success', 'Product created', `${product.name} added to catalog.`);
  };

  const updateProduct: ERPContextValue['updateProduct'] = (id, updates) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      ),
      activities: appendActivity(
        prev,
        'Product Updated',
        `Updated details for ${updates.name || id}`,
        'products'
      ),
    }));
    notify('success', 'Product updated', 'Catalog changes saved.');
  };

  const archiveProducts = (ids: string[]) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        ids.includes(p.id) ? { ...p, archived: true } : p
      ),
      activities: appendActivity(
        prev,
        'Products Archived',
        `${ids.length} catalog item(s) archived`,
        'products'
      ),
    }));
    notify(
      'info',
      'Products archived',
      `${ids.length} item(s) removed from active sale grid.`
    );
  };

  const importProductsBatch: ERPContextValue['importProductsBatch'] = (items) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const created: Product[] = items.map((item) => ({
        ...item,
        businessId: item.businessId || prev.activeBusinessId,
        id: generateId('prod'),
        updatedAt: now,
      }));
      return {
        ...prev,
        products: [...created, ...prev.products],
        activities: appendActivity(
          prev,
          'Catalog Import',
          `Imported ${created.length} product(s) via CSV`,
          'products'
        ),
      };
    });
    notify(
      'success',
      'Import complete',
      `${items.length} products added to catalog.`
    );
  };

  const completeSale: ERPContextValue['completeSale'] = (payload) => {
    const now = new Date().toISOString();
    const year = new Date().getFullYear();
    const receiptNum = getNextSequentialRef(
      scopedSales.map((s) => s.receiptNo),
      `REC-${year}-`,
      4,
      1
    );

    const sale: SaleTransaction = {
      id: generateId('sale'),
      businessId: activeBusiness.id,
      receiptNo: receiptNum,
      date: now,
      items: payload.items.map((item) => ({ ...item, returnedQty: 0 })),
      subtotal: payload.subtotal,
      discountAmount: payload.discountAmount,
      taxAmount: payload.taxAmount,
      total: payload.total,
      paymentMethod: payload.paymentMethod,
      amountReceived: payload.amountReceived,
      changeDue: payload.changeDue,
      cashierId: currentUser.id,
      cashierName: currentUser.name,
      customerName: payload.customerName || 'Walk-in Customer',
      status: 'Completed',
      returnedAmount: 0,
      note: payload.note,
    };

    setState((prev) => {
      const newMovements: StockMovement[] = [];
      const updatedProducts = prev.products.map((prod) => {
        const soldItem = payload.items.find((ci) => ci.productId === prod.id);
        if (!soldItem) return prod;
        const nextStock = Math.max(0, prod.stock - soldItem.quantity);
        newMovements.push({
          id: generateId('mov'),
          businessId: prev.activeBusinessId,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          type: 'Sale',
          quantityDelta: -soldItem.quantity,
          previousStock: prod.stock,
          newStock: nextStock,
          reference: receiptNum,
          performedBy: currentUser.name,
          date: now,
        });
        return { ...prod, stock: nextStock, updatedAt: now };
      });

      return {
        ...prev,
        products: updatedProducts,
        sales: [sale, ...prev.sales],
        stockMovements: [...newMovements, ...prev.stockMovements],
        activities: appendActivity(
          prev,
          'POS Sale Completed',
          `${receiptNum} settled via ${payload.paymentMethod}`,
          'pos'
        ),
      };
    });

    notify(
      'success',
      `Sale ${receiptNum} completed`,
      `Settled via ${payload.paymentMethod}`
    );
    return sale;
  };

  const holdSale: ERPContextValue['holdSale'] = (payload) => {
    const nextRef =
      payload.reference?.trim() ||
      getNextSequentialRef(
        scopedHeldSales.map((h) => h.reference),
        'HOLD-',
        2,
        1
      );
    const held: HeldSale = {
      ...payload,
      reference: nextRef,
      businessId: activeBusiness.id,
      id: generateId('hold'),
      heldAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      heldSales: [held, ...prev.heldSales],
    }));
    notify('info', 'Sale suspended', `Saved as ${nextRef}`);
  };

  const removeHeldSale = (id: string) => {
    setState((prev) => ({
      ...prev,
      heldSales: prev.heldSales.filter((h) => h.id !== id),
    }));
  };

  const processSaleReturn: ERPContextValue['processSaleReturn'] = (
    saleId,
    returnedItems,
    reason
  ) => {
    const target = state.sales.find((s) => s.id === saleId);
    if (!target || target.status === 'Refunded') {
      notify('warning', 'Cannot process return', 'This receipt has already been fully refunded.');
      return;
    }

    const clampedQtyByProduct: Record<string, number> = {};
    let totalUnitsToReturn = 0;

    for (const req of returnedItems) {
      const saleLine = target.items.find((i) => i.productId === req.productId);
      if (!saleLine) continue;
      const remaining = Math.max(0, saleLine.quantity - (saleLine.returnedQty || 0));
      const qty = Math.min(remaining, Math.max(0, Math.floor(req.quantity)));
      if (qty > 0) {
        clampedQtyByProduct[req.productId] = qty;
        totalUnitsToReturn += qty;
      }
    }

    if (totalUnitsToReturn === 0) {
      notify(
        'warning',
        'No returnable quantity',
        'Requested quantities exceed remaining returnable units on this receipt.'
      );
      return;
    }

    const now = new Date().toISOString();
    setState((prev) => {
      const targetSale = prev.sales.find((s) => s.id === saleId);
      if (!targetSale) return prev;

      let refundGross = 0;
      const movements: StockMovement[] = [];
      const bizId = targetSale.businessId || prev.activeBusinessId;

      const updatedSaleItems = targetSale.items.map((line) => {
        const retQty = clampedQtyByProduct[line.productId] || 0;
        if (retQty <= 0) return line;
        refundGross += line.unitPrice * retQty;
        return {
          ...line,
          returnedQty: Math.min(line.quantity, (line.returnedQty || 0) + retQty),
        };
      });

      const updatedProducts = prev.products.map((prod) => {
        const retQty = clampedQtyByProduct[prod.id] || 0;
        if (retQty <= 0) return prod;
        const nextStock = prod.stock + retQty;
        movements.push({
          id: generateId('mov'),
          businessId: bizId,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          type: 'Return',
          quantityDelta: retQty,
          previousStock: prod.stock,
          newStock: nextStock,
          reference: targetSale.receiptNo,
          performedBy: currentUser.name,
          date: now,
          note: reason || 'Customer return',
        });
        return { ...prod, stock: nextStock, updatedAt: now };
      });

      // Prorate discount/tax ratio against subtotal if sale had a discount
      const effectiveRatio =
        targetSale.subtotal > 0 ? targetSale.total / targetSale.subtotal : 1;
      const refundTotal = Math.round(refundGross * effectiveRatio);
      const totalReturnedSoFar = Math.min(
        targetSale.total,
        (targetSale.returnedAmount || 0) + refundTotal
      );
      const allLinesReturned = updatedSaleItems.every(
        (line) => (line.returnedQty || 0) >= line.quantity
      );
      const isFull = allLinesReturned || totalReturnedSoFar >= targetSale.total;

      return {
        ...prev,
        products: updatedProducts,
        stockMovements: [...movements, ...prev.stockMovements],
        sales: prev.sales.map((s) =>
          s.id === saleId
            ? {
                ...s,
                items: updatedSaleItems,
                status: isFull ? 'Refunded' : 'Partially Returned',
                returnedAmount: isFull ? s.total : totalReturnedSoFar,
              }
            : s
        ),
        activities: appendActivity(
          prev,
          'Return Processed',
          `Returned ${totalUnitsToReturn} unit(s) on ${targetSale.receiptNo} (${reason})`,
          'pos',
          bizId
        ),
      };
    });
    notify('success', 'Return processed', 'Inventory restocked and receipt updated.');
  };

  const adjustStock = (
    productId: string,
    newQuantity: number,
    reason: string
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const prod = prev.products.find((p) => p.id === productId);
      if (!prod) return prev;
      const safeQty = Math.max(0, Math.floor(newQuantity));
      const delta = safeQty - prod.stock;
      const bizId = prod.businessId || prev.activeBusinessId;
      const existingAdjs = prev.stockMovements
        .filter((m) => m.type === 'Adjustment')
        .map((m) => m.reference);
      const adjRef = getNextSequentialRef(
        existingAdjs,
        `ADJ-${new Date().getFullYear()}-`,
        3,
        1
      );
      const mov: StockMovement = {
        id: generateId('mov'),
        businessId: bizId,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        type: 'Adjustment',
        quantityDelta: delta,
        previousStock: prod.stock,
        newStock: safeQty,
        reference: adjRef,
        performedBy: currentUser.name,
        date: now,
        note: reason,
      };
      return {
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, stock: safeQty, updatedAt: now } : p
        ),
        stockMovements: [mov, ...prev.stockMovements],
        activities: appendActivity(
          prev,
          'Stock Adjusted',
          `${prod.name} adjusted from ${prod.stock} to ${safeQty} (${reason})`,
          'inventory',
          bizId
        ),
      };
    });
    notify('success', 'Stock updated', 'Inventory count and audit log updated.');
  };

  const createPurchase: ERPContextValue['createPurchase'] = (purchase) => {
    const year = new Date().getFullYear();
    const refNo = getNextSequentialRef(
      scopedPurchases.map((p) => p.referenceNo),
      `PO-${year}-`,
      3,
      1
    );
    const newPo: PurchaseOrder = {
      ...purchase,
      businessId: purchase.businessId || activeBusiness.id,
      id: generateId('po'),
      referenceNo: refNo,
    };
    setState((prev) => ({
      ...prev,
      purchases: [newPo, ...prev.purchases],
      activities: appendActivity(
        prev,
        'Purchase Order Created',
        `${refNo} issued to ${purchase.supplierName}`,
        'purchases'
      ),
    }));
    notify('success', `Purchase ${refNo} created`, purchase.supplierName);
  };

  const receivePurchaseStock: ERPContextValue['receivePurchaseStock'] = (
    purchaseId,
    receivedQuantities,
    paymentStatus
  ) => {
    const targetPo = state.purchases.find((p) => p.id === purchaseId);
    if (!targetPo || targetPo.status === 'Received') {
      notify('warning', 'Already received', 'This purchase order has no outstanding units.');
      return;
    }

    const clampedAddByProduct: Record<string, number> = {};
    let totalAdded = 0;

    for (const item of targetPo.items) {
      const remaining = Math.max(0, item.orderedQty - item.receivedQty);
      const requested = Math.max(0, Math.floor(receivedQuantities[item.productId] || 0));
      const clamped = Math.min(remaining, requested);
      clampedAddByProduct[item.productId] = clamped;
      totalAdded += clamped;
    }

    const paymentChanged = Boolean(paymentStatus && paymentStatus !== targetPo.paymentStatus);
    if (totalAdded === 0 && !paymentChanged) {
      notify(
        'warning',
        'No quantities specified',
        'Enter at least 1 outstanding unit to receive or update payment status.'
      );
      return;
    }

    const now = new Date().toISOString();
    setState((prev) => {
      const po = prev.purchases.find((p) => p.id === purchaseId);
      if (!po) return prev;

      const movements: StockMovement[] = [];
      let updatedProducts = [...prev.products];
      const bizId = po.businessId || prev.activeBusinessId;

      const updatedItems = po.items.map((item) => {
        const remaining = Math.max(0, item.orderedQty - item.receivedQty);
        const addQty = Math.min(remaining, clampedAddByProduct[item.productId] || 0);
        if (addQty > 0) {
          updatedProducts = updatedProducts.map((prod) => {
            if (prod.id !== item.productId) return prod;
            const nextStock = prod.stock + addQty;
            movements.push({
              id: generateId('mov'),
              businessId: bizId,
              productId: prod.id,
              productName: prod.name,
              sku: prod.sku,
              type: 'Stock Receiving',
              quantityDelta: addQty,
              previousStock: prod.stock,
              newStock: nextStock,
              reference: po.referenceNo,
              performedBy: currentUser.name,
              date: now,
              note: `Received from ${po.supplierName}`,
            });
            return {
              ...prod,
              stock: nextStock,
              costPrice: item.unitCost || prod.costPrice,
              updatedAt: now,
            };
          });
        }
        return {
          ...item,
          receivedQty: Math.min(item.orderedQty, item.receivedQty + addQty),
        };
      });

      const allReceived = updatedItems.every(
        (i) => i.receivedQty >= i.orderedQty
      );
      const anyReceived = updatedItems.some((i) => i.receivedQty > 0);
      const nextStatus: PurchaseOrder['status'] = allReceived
        ? 'Received'
        : anyReceived
          ? 'Partially Received'
          : po.status;

      return {
        ...prev,
        products: updatedProducts,
        stockMovements: [...movements, ...prev.stockMovements],
        purchases: prev.purchases.map((p) =>
          p.id === purchaseId
            ? {
                ...p,
                items: updatedItems,
                status: nextStatus,
                receivedDate: allReceived ? now : p.receivedDate,
                paymentStatus: paymentStatus || p.paymentStatus,
              }
            : p
        ),
        activities: appendActivity(
          prev,
          'Stock Received',
          `${po.referenceNo} received ${totalAdded} unit(s) into inventory`,
          'purchases',
          bizId
        ),
      };
    });
    notify(
      'success',
      totalAdded > 0 ? 'Stock received' : 'Purchase updated',
      totalAdded > 0
        ? `${totalAdded} unit(s) verified and added to inventory.`
        : 'Purchase payment status updated.'
    );
  };

  const addExpense: ERPContextValue['addExpense'] = (expense) => {
    const newExp: ExpenseRecord = {
      ...expense,
      businessId: expense.businessId || activeBusiness.id,
      id: generateId('exp'),
      recordedBy: currentUser.name,
    };
    setState((prev) => ({
      ...prev,
      expenses: [newExp, ...prev.expenses],
      activities: appendActivity(
        prev,
        'Expense Recorded',
        `${expense.title} (${expense.category})`,
        'expenses'
      ),
    }));
    notify('success', 'Expense recorded', expense.title);
  };

  const updateExpense: ERPContextValue['updateExpense'] = (id, updates) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...updates } : e)),
    }));
    notify('success', 'Expense updated', 'Record saved.');
  };

  const deleteExpense = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
      activities: appendActivity(
        prev,
        'Expense Removed',
        `Deleted expense record ${id}`,
        'expenses'
      ),
    }));
    notify('info', 'Expense deleted', 'Record removed from ledger.');
  };

  const addStaff: ERPContextValue['addStaff'] = (member) => {
    const newStaff: StaffMember = {
      ...member,
      id: generateId('staff'),
      lastLogin: new Date().toISOString(),
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      staff: [...prev.staff, newStaff],
      activities: appendActivity(
        prev,
        'Staff Member Added',
        `${member.name} assigned role ${member.role}`,
        'staff'
      ),
    }));
    notify('success', 'Staff member added', `${member.name} (${member.role})`);
  };

  const updateStaff: ERPContextValue['updateStaff'] = (id, updates) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    notify('success', 'Staff profile updated', 'Changes saved.');
  };

  const toggleStaffStatus = (id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) =>
        s.id === id
          ? { ...s, status: s.status === 'Active' ? 'Inactive' : 'Active' }
          : s
      ),
    }));
    notify('info', 'Account status updated', 'Staff access updated.');
  };

  const updateRolePermission = (
    role: UserRole,
    module: PermissionModule,
    allowed: boolean
  ) => {
    setState((prev) => ({
      ...prev,
      rolePermissions: {
        ...prev.rolePermissions,
        [role]: {
          ...prev.rolePermissions[role],
          [module]: allowed,
        },
      },
    }));
    notify('success', 'Permission updated', `${role} · ${module}`);
  };

  const updateActiveBusiness: ERPContextValue['updateActiveBusiness'] = (
    updates
  ) => {
    setState((prev) => ({
      ...prev,
      businesses: prev.businesses.map((b) =>
        b.id === prev.activeBusinessId ? { ...b, ...updates } : b
      ),
    }));
    notify('success', 'Business profile saved', 'Settings updated.');
  };

  const updateSalesSettings: ERPContextValue['updateSalesSettings'] = (
    updates
  ) => {
    setState((prev) => ({
      ...prev,
      salesSettings: { ...prev.salesSettings, ...updates },
    }));
    notify('success', 'Sales settings saved', 'POS configuration updated.');
  };

  const updateInventorySettings: ERPContextValue['updateInventorySettings'] = (
    updates
  ) => {
    setState((prev) => ({
      ...prev,
      inventorySettings: { ...prev.inventorySettings, ...updates },
    }));
    notify('success', 'Inventory preferences saved', 'Rules updated.');
  };

  const updateSystemPreferences: ERPContextValue['updateSystemPreferences'] = (
    updates
  ) => {
    setState((prev) => ({
      ...prev,
      systemPreferences: { ...prev.systemPreferences, ...updates },
    }));
    notify('success', 'System preferences saved', 'Preferences updated.');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    const fresh = createInitialERPState();
    setState({ ...fresh, isAuthenticated: true, viewMode: 'erp', activePage: 'overview' });
    notify('info', 'Demo data restored', 'Reset all prototype records to default.');
  };

  return (
    <ERPContext.Provider
      value={{
        state,
        currentUser,
        activeBusiness,
        scopedProducts,
        scopedSales,
        scopedHeldSales,
        scopedStockMovements,
        scopedPurchases,
        scopedExpenses,
        scopedActivities,
        toasts,
        confirmConfig,
        dismissConfirm,
        requestConfirm,
        notify,
        dismissToast,
        setViewMode,
        navigate,
        hasPermission,
        loginAsUser,
        logout,
        setActiveBusiness,
        completeOnboarding,
        addProduct,
        updateProduct,
        archiveProducts,
        importProductsBatch,
        completeSale,
        holdSale,
        removeHeldSale,
        processSaleReturn,
        adjustStock,
        createPurchase,
        receivePurchaseStock,
        addExpense,
        updateExpense,
        deleteExpense,
        addStaff,
        updateStaff,
        toggleStaffStatus,
        updateRolePermission,
        updateActiveBusiness,
        updateSalesSettings,
        updateInventorySettings,
        updateSystemPreferences,
        resetDemoData,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
};

export function useERP(): ERPContextValue {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error('useERP must be used within ERPProvider');
  return ctx;
}
