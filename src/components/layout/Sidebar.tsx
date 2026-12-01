import React from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Boxes,
  Truck,
  Receipt,
  Users,
  BarChart3,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Lock,
  X,
  PlusCircle,
} from 'lucide-react';
import { useERP } from '../../context/ERPContext';
import { NavPage } from '../../types/erp';
import { EinortLogo } from '../ui/EinortLogo';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavGroup {
  label: string;
  items: {
    id: NavPage;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'pos', label: 'Point of Sale', icon: ShoppingCart },
    ],
  },
  {
    label: 'Catalog & Supply',
    items: [
      { id: 'products', label: 'Products', icon: Package },
      { id: 'inventory', label: 'Inventory', icon: Boxes },
      { id: 'purchases', label: 'Purchases & Receiving', icon: Truck },
    ],
  },
  {
    label: 'Finance & Team',
    items: [
      { id: 'expenses', label: 'Expenses', icon: Receipt },
      { id: 'staff', label: 'Staff & Users', icon: Users },
      { id: 'reports', label: 'Reports', icon: BarChart3 },
    ],
  },
  {
    label: 'System',
    items: [{ id: 'settings', label: 'Settings', icon: Settings }],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { state, navigate, hasPermission, setViewMode } = useERP();

  const handleNavClick = (page: NavPage) => {
    navigate(page);
    onCloseMobile();
  };

  const renderNavGroups = (isCollapsed: boolean) => (
    <nav
      className="flex-1 px-2.5 py-4 space-y-5 overflow-y-auto"
      aria-label="Primary Navigation"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!isCollapsed && (
            <div className="px-3 mb-1.5 text-[11px] font-medium text-slate-400/75 tracking-wide">
              {group.label}
            </div>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = state.activePage === item.id;
              const allowed = hasPermission(item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  className={`group relative w-full flex items-center gap-3 px-3 h-9 rounded-md text-[13px] font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[#1D4ED8] text-white shadow-xs'
                      : allowed
                        ? 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                        : 'text-slate-500 hover:bg-white/[0.03] cursor-not-allowed'
                  } ${isCollapsed ? 'justify-center px-0' : ''}`}
                >
                  <Icon
                    className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                      active
                        ? 'text-white'
                        : allowed
                          ? 'text-slate-400 group-hover:text-white'
                          : 'text-slate-600'
                    }`}
                  />
                  {!isCollapsed && (
                    <>
                      <span className="truncate flex-1 text-left whitespace-nowrap">
                        {item.label}
                      </span>
                      {!allowed && (
                        <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col bg-[#081322] text-white border-r border-[#162742] shrink-0 transition-[width] duration-200 ease-out no-print ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div
          className={`h-[60px] flex items-center border-b border-white/[0.08] px-3.5 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <EinortLogo
            variant="light"
            compact={collapsed}
            showProductLabel={!collapsed}
          />
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {renderNavGroups(collapsed)}

        <div className="p-2.5 border-t border-white/[0.08] space-y-1">
          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="w-full h-9 flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setViewMode('onboarding')}
              className="w-full h-9 flex items-center gap-2.5 px-3 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.07] transition-colors"
            >
              <PlusCircle className="w-4 h-4 shrink-0 text-blue-400" />
              <span className="truncate">Onboard New Business</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#081322] text-white flex flex-col h-full shadow-2xl">
            <div className="h-[60px] flex items-center justify-between px-4 border-b border-white/[0.08]">
              <EinortLogo variant="light" showProductLabel />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-2 rounded-md text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavGroups(false)}
            <div className="p-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  setViewMode('onboarding');
                }}
                className="w-full h-10 flex items-center gap-2.5 px-3 rounded-md text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.07] transition-colors"
              >
                <PlusCircle className="w-4 h-4 text-blue-400" />
                <span>Onboard New Business</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
