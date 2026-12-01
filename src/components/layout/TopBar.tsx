import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Search,
  Bell,
  Building2,
  ChevronDown,
  LogOut,
  Plus,
  UserCheck,
  AlertTriangle,
  Truck,
  ShoppingCart,
  Check,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { NavPage } from '../../types/erp';
import { getStockStatus } from '../../utils/calculations';

interface TopBarProps {
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
}

const PAGE_TITLES: Record<NavPage, string> = {
  overview: 'Overview',
  pos: 'Point of Sale',
  products: 'Products',
  inventory: 'Inventory',
  purchases: 'Purchases & Stock Receiving',
  expenses: 'Expenses',
  staff: 'Staff & Users',
  reports: 'Reports & Analytics',
  settings: 'Settings',
};

export const TopBar: React.FC<TopBarProps> = ({
  onOpenMobileMenu,
  onOpenSearch,
}) => {
  const {
    state,
    currentUser,
    activeBusiness,
    scopedProducts,
    scopedPurchases,
    setActiveBusiness,
    setViewMode,
    navigate,
    loginAsUser,
    logout,
  } = useERP();

  const [bizOpen, setBizOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  const bizRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeAll = (e: MouseEvent) => {
      if (bizRef.current && !bizRef.current.contains(e.target as Node))
        setBizOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node))
        setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node))
        setUserOpen(false);
    };
    document.addEventListener('mousedown', closeAll);
    return () => document.removeEventListener('mousedown', closeAll);
  }, []);

  const lowStockProducts = scopedProducts.filter(
    (p) => !p.archived && getStockStatus(p.stock, p.minThreshold) !== 'In Stock'
  );
  const pendingPurchases = scopedPurchases.filter(
    (p) => p.status === 'Ordered' || p.status === 'Partially Received'
  );
  const alertCount = lowStockProducts.length + pendingPurchases.length;

  return (
    <header className="h-[60px] bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30 no-print">
      {/* Left: Mobile Menu + Refined Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-sm min-w-0"
        >
          <span className="hidden md:inline text-slate-400 font-medium truncate max-w-[160px]">
            {activeBusiness.name}
          </span>
          <span className="hidden md:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <span className="font-display font-semibold text-slate-900 truncate">
            {PAGE_TITLES[state.activePage]}
          </span>
        </nav>
      </div>

      {/* Right: Search, Business Switcher, Notifications, Quick POS, Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className="h-9 flex items-center gap-2.5 px-3 text-xs text-slate-500 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap"
        >
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="hidden md:inline">Search catalog, receipts...</span>
          <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white border border-slate-200 rounded">
            ⌘K
          </kbd>
        </button>

        {/* Business / Branch Switcher */}
        <div className="relative hidden sm:block" ref={bizRef}>
          <button
            type="button"
            onClick={() => setBizOpen((o) => !o)}
            className="h-9 flex items-center gap-2 px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors whitespace-nowrap"
          >
            <Building2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
            <span className="max-w-[130px] truncate">{activeBusiness.branchLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>

          {bizOpen && (
            <div className="absolute right-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-lg shadow-xl py-1.5 z-40">
              <div className="px-3.5 py-2 text-[11px] font-medium text-slate-400 border-b border-slate-100">
                Active Business Workspace
              </div>
              {state.businesses.map((biz) => {
                const isSelected = biz.id === activeBusiness.id;
                const skuCount = state.products.filter(
                  (p) => !p.archived && (p.businessId || 'biz-douala') === biz.id
                ).length;
                const saleCount = state.sales.filter(
                  (s) => (s.businessId || 'biz-douala') === biz.id
                ).length;
                return (
                  <button
                    key={biz.id}
                    type="button"
                    onClick={() => {
                      setActiveBusiness(biz.id);
                      setBizOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2.5 text-xs flex items-center justify-between hover:bg-slate-50 ${
                      isSelected ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`font-medium truncate ${
                          isSelected ? 'text-[#1D4ED8]' : 'text-slate-900'
                        }`}
                      >
                        {biz.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {biz.branchLabel} · {skuCount} SKUs · {saleCount} sales
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    )}
                  </button>
                );
              })}
              <div className="border-t border-slate-100 mt-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setBizOpen(false);
                    setViewMode('onboarding');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#1D4ED8] hover:bg-slate-50 flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add or Onboard Business</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label={`Notifications (${alertCount})`}
            className="relative w-9 h-9 flex items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent hover:border-slate-200 transition-colors"
          >
            <Bell className="w-4 h-4" />
            {alertCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-mono font-semibold flex items-center justify-center border border-white">
                {alertCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-80 max-w-[90vw] bg-white border border-slate-200 rounded-lg shadow-xl z-40 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
                <span className="font-display text-xs font-semibold text-slate-900">
                  Operational Alerts
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  {alertCount} active
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {lowStockProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('inventory');
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-start gap-2.5"
                  >
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        p.stock === 0 ? 'text-red-600' : 'text-amber-600'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {p.stock === 0
                          ? 'Out of stock'
                          : `Low stock: ${p.stock} ${p.unit} remaining`}
                      </p>
                    </div>
                  </button>
                ))}
                {pendingPurchases.map((po) => (
                  <button
                    key={po.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('purchases');
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-start gap-2.5"
                  >
                    <Truck className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {po.referenceNo} · {po.supplierName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Status: {po.status} — awaiting stock receiving
                      </p>
                    </div>
                  </button>
                ))}
                {alertCount === 0 && (
                  <div className="px-4 py-6 text-center text-xs text-slate-500">
                    All inventory levels and deliveries are nominal.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quick POS CTA */}
        {state.activePage !== 'pos' && (
          <button
            type="button"
            onClick={() => navigate('pos')}
            className="hidden md:inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Open POS</span>
          </button>
        )}

        {/* User Profile & Role Switcher */}
        <div className="relative pl-1 border-l border-slate-200" ref={userRef}>
          <button
            type="button"
            onClick={() => setUserOpen((o) => !o)}
            className="flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-md hover:bg-slate-100 transition-colors"
          >
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-md object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-md bg-[#081322] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                {currentUser.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')}
              </div>
            )}
            <div className="hidden xl:block text-left leading-tight">
              <div className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                {currentUser.name}
              </div>
              <div className="text-[11px] text-slate-500 whitespace-nowrap">
                {currentUser.role}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {userOpen && (
            <div className="absolute right-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-lg shadow-xl py-1.5 z-40">
              <div className="px-3.5 py-2.5 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {currentUser.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {currentUser.role} · {currentUser.branch}
                </p>
              </div>
              <div className="px-3.5 py-1.5 text-[11px] font-medium text-slate-400">
                Switch Demo Role
              </div>
              <div className="max-h-44 overflow-y-auto">
                {state.staff
                  .filter((s) => s.status === 'Active')
                  .map((member) => {
                    const active = member.id === currentUser.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          loginAsUser(member.id);
                          setUserOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-1.5 text-xs flex items-center justify-between hover:bg-slate-50 ${
                          active
                            ? 'text-[#1D4ED8] font-medium bg-blue-50/40'
                            : 'text-slate-700'
                        }`}
                      >
                        <span className="truncate">{member.name}</span>
                        <span className="text-[11px] text-slate-400 ml-2 shrink-0">
                          {member.role}
                        </span>
                      </button>
                    );
                  })}
              </div>
              <div className="border-t border-slate-100 mt-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setUserOpen(false);
                    navigate('settings');
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                  <span>Account & Preferences</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUserOpen(false);
                    logout();
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
