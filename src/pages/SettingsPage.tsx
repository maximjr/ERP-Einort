import React, { useEffect, useState } from 'react';
import {
  Building2,
  Receipt,
  Boxes,
  ShieldCheck,
  Sliders,
  RotateCcw,
  Upload,
  Plus,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { PaymentMethod, SystemPreferences } from '../types/erp';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import {
  FormField,
  SelectInput,
  TextArea,
  TextInput,
} from '../components/ui/FormControls';

type SettingsSection =
  | 'business'
  | 'sales'
  | 'inventory'
  | 'security'
  | 'system';

const ALL_PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'MTN MoMo',
  'Orange Money',
  'Card',
  'Bank Transfer',
];

export const SettingsPage: React.FC = () => {
  const {
    state,
    activeBusiness,
    updateActiveBusiness,
    updateSalesSettings,
    updateInventorySettings,
    updateSystemPreferences,
    setViewMode,
    navigate,
    requestConfirm,
    resetDemoData,
    notify,
  } = useERP();

  const [section, setSection] = useState<SettingsSection>('business');

  const [bizForm, setBizForm] = useState({ ...activeBusiness });
  const [salesForm, setSalesForm] = useState({ ...state.salesSettings });
  const [invForm, setInvForm] = useState({ ...state.inventorySettings });
  const [unitsText, setUnitsText] = useState(
    state.inventorySettings.units.join(', ')
  );
  const [sysForm, setSysForm] = useState({ ...state.systemPreferences });
  const [pwdForm, setPwdForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });

  useEffect(() => {
    setBizForm({ ...activeBusiness });
  }, [activeBusiness]);

  useEffect(() => {
    setSalesForm({ ...state.salesSettings });
  }, [state.salesSettings]);

  useEffect(() => {
    setInvForm({ ...state.inventorySettings });
    setUnitsText(state.inventorySettings.units.join(', '));
  }, [state.inventorySettings]);

  useEffect(() => {
    setSysForm({ ...state.systemPreferences });
  }, [state.systemPreferences]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBizForm((prev) => ({ ...prev, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBusiness = (e: React.FormEvent) => {
    e.preventDefault();
    updateActiveBusiness(bizForm);
  };

  const handleSaveSales = (e: React.FormEvent) => {
    e.preventDefault();
    if (salesForm.enabledPaymentMethods.length === 0) {
      notify(
        'error',
        'Payment method required',
        'Keep at least one payment method enabled.'
      );
      return;
    }
    updateSalesSettings(salesForm);
  };

  const handleSaveInventory = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedUnits = unitsText
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
    updateInventorySettings({
      ...invForm,
      units: parsedUnits.length > 0 ? parsedUnits : ['pcs'],
    });
  };

  const handleSaveSystem = (e: React.FormEvent) => {
    e.preventDefault();
    updateSystemPreferences(sysForm);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdForm.next.length < 6 || pwdForm.next !== pwdForm.confirm) {
      notify(
        'error',
        'Password validation failed',
        'New password must be at least 6 characters and match confirmation.'
      );
      return;
    }
    setPwdForm({ current: '', next: '', confirm: '' });
    notify(
      'success',
      'Password update simulated',
      'In production, credentials would be rotated securely on the server.'
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System & Business Settings"
        subtitle={`Editing configuration for ${activeBusiness.name} (${activeBusiness.branchLabel}).`}
        actions={
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => setViewMode('onboarding')}
            iconLeft={<Plus className="w-3.5 h-3.5" />}
          >
            Add New Business / Branch
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-2 space-y-1 shadow-2xs">
          {(
            [
              { id: 'business', label: 'Business Profile', icon: Building2 },
              { id: 'sales', label: 'Sales Settings', icon: Receipt },
              { id: 'inventory', label: 'Inventory Settings', icon: Boxes },
              { id: 'security', label: 'User & Security', icon: ShieldCheck },
              { id: 'system', label: 'System Preferences', icon: Sliders },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3.5 h-9 rounded-md text-xs font-medium transition-colors ${
                  section === item.id
                    ? 'bg-[#081322] text-white'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9 bg-white border border-slate-200 rounded-lg p-6 shadow-2xs">
          {section === 'business' && (
            <form onSubmit={handleSaveBusiness} className="space-y-5">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between gap-3">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Business Profile
                </h3>
                <span className="text-xs font-mono text-slate-500">
                  {activeBusiness.branchLabel}
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-md bg-[#081322] text-white flex items-center justify-center font-display font-bold overflow-hidden shrink-0">
                  {bizForm.logoUrl ? (
                    <img
                      src={bizForm.logoUrl}
                      alt="Logo"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    bizForm.logoText
                  )}
                </div>
                <label className="inline-flex items-center gap-2 h-8 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-md cursor-pointer hover:bg-slate-100">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Change Business Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Business Name">
                  <TextInput
                    value={bizForm.name}
                    onChange={(e) =>
                      setBizForm((b) => ({ ...b, name: e.target.value }))
                    }
                  />
                </FormField>
                <FormField label="Branch Label">
                  <TextInput
                    value={bizForm.branchLabel}
                    onChange={(e) =>
                      setBizForm((b) => ({ ...b, branchLabel: e.target.value }))
                    }
                  />
                </FormField>
                <FormField label="Email">
                  <TextInput
                    type="email"
                    value={bizForm.email}
                    onChange={(e) =>
                      setBizForm((b) => ({ ...b, email: e.target.value }))
                    }
                  />
                </FormField>
                <FormField label="Telephone">
                  <TextInput
                    type="tel"
                    value={bizForm.phone}
                    onChange={(e) =>
                      setBizForm((b) => ({ ...b, phone: e.target.value }))
                    }
                    className="font-mono"
                  />
                </FormField>
                <FormField label="Street Address" className="sm:col-span-2">
                  <TextInput
                    value={bizForm.address}
                    onChange={(e) =>
                      setBizForm((b) => ({ ...b, address: e.target.value }))
                    }
                  />
                </FormField>
                <FormField label="City">
                  <TextInput
                    value={bizForm.city}
                    onChange={(e) =>
                      setBizForm((b) => ({ ...b, city: e.target.value }))
                    }
                  />
                </FormField>
                <FormField label="Tax Registration / NIU">
                  <TextInput
                    value={bizForm.taxId}
                    onChange={(e) =>
                      setBizForm((b) => ({ ...b, taxId: e.target.value }))
                    }
                    className="font-mono"
                  />
                </FormField>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setBizForm({ ...activeBusiness })}
                >
                  Reset
                </Button>
                <Button type="submit" variant="primary">
                  Save Business Profile
                </Button>
              </div>
            </form>
          )}

          {section === 'sales' && (
            <form onSubmit={handleSaveSales} className="space-y-5">
              <h3 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
                Sales & POS Settings
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Tax Label">
                  <TextInput
                    value={salesForm.taxLabel}
                    onChange={(e) =>
                      setSalesForm((s) => ({ ...s, taxLabel: e.target.value }))
                    }
                  />
                </FormField>
                <FormField label="Default Tax Rate (%)">
                  <TextInput
                    type="number"
                    step="0.05"
                    value={salesForm.taxRate}
                    onChange={(e) =>
                      setSalesForm((s) => ({
                        ...s,
                        taxRate: Number(e.target.value),
                      }))
                    }
                    className="font-mono"
                  />
                </FormField>

                <FormField label="Max Cashier Discount (%)">
                  <TextInput
                    type="number"
                    min="0"
                    max="100"
                    value={salesForm.maxCashierDiscountPercent}
                    onChange={(e) =>
                      setSalesForm((s) => ({
                        ...s,
                        maxCashierDiscountPercent: Number(e.target.value),
                      }))
                    }
                    className="font-mono"
                  />
                </FormField>

                <div className="flex flex-col justify-center gap-2 pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={salesForm.taxInclusive}
                      onChange={(e) =>
                        setSalesForm((s) => ({
                          ...s,
                          taxInclusive: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-[#1D4ED8]"
                    />
                    <span>Prices include tax</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={salesForm.allowDiscounts}
                      onChange={(e) =>
                        setSalesForm((s) => ({
                          ...s,
                          allowDiscounts: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-[#1D4ED8]"
                    />
                    <span>Enable POS discounts</span>
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Enabled Payment Methods
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_PAYMENT_METHODS.map((pm) => {
                      const active = salesForm.enabledPaymentMethods.includes(pm);
                      return (
                        <label
                          key={pm}
                          className={`inline-flex items-center gap-2 h-8 px-3 rounded-md border text-xs font-medium cursor-pointer transition-colors ${
                            active
                              ? 'bg-blue-50 border-[#1D4ED8] text-[#1D4ED8]'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={active}
                            onChange={(e) => {
                              setSalesForm((s) => ({
                                ...s,
                                enabledPaymentMethods: e.target.checked
                                  ? [...s.enabledPaymentMethods, pm]
                                  : s.enabledPaymentMethods.filter(
                                      (m) => m !== pm
                                    ),
                              }));
                            }}
                            className="sr-only"
                          />
                          <span>{pm}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <FormField label="Receipt Header Title" className="sm:col-span-2">
                  <TextInput
                    value={salesForm.receiptHeader}
                    onChange={(e) =>
                      setSalesForm((s) => ({
                        ...s,
                        receiptHeader: e.target.value,
                      }))
                    }
                    className="font-mono"
                  />
                </FormField>

                <FormField label="Receipt Footer Message" className="sm:col-span-2">
                  <TextArea
                    rows={2}
                    value={salesForm.receiptFooter}
                    onChange={(e) =>
                      setSalesForm((s) => ({
                        ...s,
                        receiptFooter: e.target.value,
                      }))
                    }
                  />
                </FormField>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSalesForm({ ...state.salesSettings })}
                >
                  Reset
                </Button>
                <Button type="submit" variant="primary">
                  Save Sales Settings
                </Button>
              </div>
            </form>
          )}

          {section === 'inventory' && (
            <form onSubmit={handleSaveInventory} className="space-y-5">
              <h3 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
                Inventory Settings
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Valuation Method">
                  <SelectInput
                    value={invForm.valuationMethod}
                    onChange={(e) =>
                      setInvForm((i) => ({
                        ...i,
                        valuationMethod: e.target.value as
                          | 'Weighted Average'
                          | 'FIFO',
                      }))
                    }
                  >
                    <option value="Weighted Average">
                      Weighted Average Cost
                    </option>
                    <option value="FIFO">First-In, First-Out (FIFO)</option>
                  </SelectInput>
                </FormField>

                <FormField label="Default Low-Stock Threshold">
                  <TextInput
                    type="number"
                    min="0"
                    value={invForm.defaultMinThreshold}
                    onChange={(e) =>
                      setInvForm((i) => ({
                        ...i,
                        defaultMinThreshold: Number(e.target.value),
                      }))
                    }
                    className="font-mono"
                  />
                </FormField>

                <FormField
                  label="Supported Units of Measurement (comma-separated)"
                  className="sm:col-span-2"
                >
                  <TextInput
                    value={unitsText}
                    onChange={(e) => setUnitsText(e.target.value)}
                    className="font-mono"
                  />
                </FormField>

                <div className="sm:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={invForm.enableLowStockAlerts}
                      onChange={(e) =>
                        setInvForm((i) => ({
                          ...i,
                          enableLowStockAlerts: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-[#1D4ED8]"
                    />
                    <span>
                      Trigger top-bar alerts when stock falls below threshold
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setInvForm({ ...state.inventorySettings });
                    setUnitsText(state.inventorySettings.units.join(', '));
                  }}
                >
                  Reset
                </Button>
                <Button type="submit" variant="primary">
                  Save Inventory Settings
                </Button>
              </div>
            </form>
          )}

          {section === 'security' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  User & Security
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('staff')}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline"
                >
                  Open Staff & Roles Matrix
                </button>
              </div>

              <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-md">
                <h4 className="text-xs font-semibold text-slate-900">
                  Change Account Password (Simulated)
                </h4>
                <FormField label="Current Password">
                  <TextInput
                    type="password"
                    value={pwdForm.current}
                    onChange={(e) =>
                      setPwdForm((p) => ({ ...p, current: e.target.value }))
                    }
                  />
                </FormField>
                <FormField label="New Password">
                  <TextInput
                    type="password"
                    value={pwdForm.next}
                    onChange={(e) =>
                      setPwdForm((p) => ({ ...p, next: e.target.value }))
                    }
                  />
                </FormField>
                <FormField label="Confirm New Password">
                  <TextInput
                    type="password"
                    value={pwdForm.confirm}
                    onChange={(e) =>
                      setPwdForm((p) => ({ ...p, confirm: e.target.value }))
                    }
                  />
                </FormField>
                <Button type="submit" variant="navy">
                  Update Password
                </Button>
              </form>

              <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">
                    Prototype Local Storage Reset
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Restore all demo products, sales, purchases, and staff records to initial state.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    requestConfirm({
                      title: 'Reset Prototype Demo Data',
                      message:
                        'Restore all local browser records to the original Cameroonian retail demo dataset?',
                      confirmLabel: 'Reset Demo Data',
                      destructive: true,
                      onConfirm: resetDemoData,
                    })
                  }
                  iconLeft={<RotateCcw className="w-3.5 h-3.5" />}
                >
                  Reset Demo Data
                </Button>
              </div>
            </div>
          )}

          {section === 'system' && (
            <form onSubmit={handleSaveSystem} className="space-y-5">
              <h3 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
                System Preferences
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Display Currency">
                  <SelectInput
                    value={sysForm.currency}
                    onChange={(e) =>
                      setSysForm((s) => ({
                        ...s,
                        currency: e.target.value as SystemPreferences['currency'],
                      }))
                    }
                    className="font-mono"
                  >
                    <option value="XAF">XAF (Central African CFA)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="NGN">NGN (₦)</option>
                    <option value="GBP">GBP (£)</option>
                  </SelectInput>
                </FormField>

                <FormField label="Interface Language">
                  <SelectInput
                    value={sysForm.language}
                    onChange={(e) =>
                      setSysForm((s) => ({
                        ...s,
                        language: e.target.value as SystemPreferences['language'],
                      }))
                    }
                  >
                    <option value="English">English</option>
                    <option value="French">Français</option>
                  </SelectInput>
                </FormField>

                <FormField label="Date Format">
                  <SelectInput
                    value={sysForm.dateFormat}
                    onChange={(e) =>
                      setSysForm((s) => ({
                        ...s,
                        dateFormat: e.target
                          .value as SystemPreferences['dateFormat'],
                      }))
                    }
                    className="font-mono"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  </SelectInput>
                </FormField>

                <FormField label="Time Zone">
                  <SelectInput
                    value={sysForm.timezone}
                    onChange={(e) =>
                      setSysForm((s) => ({ ...s, timezone: e.target.value }))
                    }
                  >
                    <option value="Africa/Douala (WAT)">
                      Africa/Douala (WAT)
                    </option>
                    <option value="Africa/Lagos (WAT)">
                      Africa/Lagos (WAT)
                    </option>
                    <option value="Europe/Paris (CET)">Europe/Paris (CET)</option>
                    <option value="UTC">UTC</option>
                  </SelectInput>
                </FormField>

                <div className="sm:col-span-2 space-y-2 pt-2">
                  <div className="text-xs font-semibold text-slate-700">
                    Notification Preferences
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={sysForm.notifyLowStock}
                      onChange={(e) =>
                        setSysForm((s) => ({
                          ...s,
                          notifyLowStock: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-[#1D4ED8]"
                    />
                    <span>Notify when products drop below minimum threshold</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={sysForm.notifyPurchaseReceived}
                      onChange={(e) =>
                        setSysForm((s) => ({
                          ...s,
                          notifyPurchaseReceived: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-[#1D4ED8]"
                    />
                    <span>
                      Notify on purchase order delivery confirmation
                    </span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSysForm({ ...state.systemPreferences })}
                >
                  Reset
                </Button>
                <Button type="submit" variant="primary">
                  Save System Preferences
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
