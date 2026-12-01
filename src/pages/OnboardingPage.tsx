import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Building2,
  Globe2,
  Store,
  UserCog,
  Upload,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { EinortLogo } from '../components/ui/EinortLogo';
import { SystemPreferences } from '../types/erp';
import { Button } from '../components/ui/Button';
import {
  FormField,
  SelectInput,
  TextArea,
  TextInput,
} from '../components/ui/FormControls';
import { formatCurrency } from '../utils/formatters';

const STEPS = [
  { id: 1, title: 'Business Profile', icon: Building2 },
  { id: 2, title: 'Regional & Tax', icon: Globe2 },
  { id: 3, title: 'Opening Details', icon: Store },
  { id: 4, title: 'Administrator', icon: UserCog },
];

export const OnboardingPage: React.FC = () => {
  const { state, completeOnboarding, setViewMode, notify } = useERP();
  const [step, setStep] = useState(1);

  // Step 1
  const [businessName, setBusinessName] = useState('Bonanjo Provisions SARL');
  const [businessType, setBusinessType] = useState('General Retail & Grocery');
  const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined);
  const [address, setAddress] = useState('Avenue Charles de Gaulle, Bonanjo');
  const [city, setCity] = useState('Douala');
  const [phone, setPhone] = useState('+237 6 70 11 22 33');
  const [email, setEmail] = useState('contact@bonanjoprovisions.cm');

  // Step 2
  const [country, setCountry] = useState('Cameroon');
  const [currency, setCurrency] = useState<SystemPreferences['currency']>('XAF');
  const [taxLabel, setTaxLabel] = useState('TVA / VAT');
  const [taxRate, setTaxRate] = useState(19.25);
  const [taxInclusive, setTaxInclusive] = useState(true);
  const [taxId, setTaxId] = useState('M042619008112A');

  // Step 3
  const [branchLabel, setBranchLabel] = useState('Main Storefront');
  const [openingCashFloat, setOpeningCashFloat] = useState(50000);
  const [receiptFooter, setReceiptFooter] = useState(
    'Thank you for choosing us. Goods sold can be exchanged within 48h with receipt.'
  );

  // Step 4
  const [adminName, setAdminName] = useState('Armand Fokou');
  const [adminEmail, setAdminEmail] = useState('a.fokou@bonanjoprovisions.cm');
  const [adminPhone, setAdminPhone] = useState('+237 6 70 11 22 33');
  const [adminPin, setAdminPin] = useState('2026');

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const validateCurrentStep = (): boolean => {
    if (step === 1) {
      if (
        !businessName.trim() ||
        !address.trim() ||
        !phone.trim() ||
        !email.trim() ||
        !email.includes('@')
      ) {
        notify(
          'error',
          'Check business details',
          'Provide business name, street address, telephone, and a valid email.'
        );
        return false;
      }
    }
    if (step === 2) {
      if (!taxLabel.trim()) {
        notify('error', 'Missing tax label', 'Enter a tax label such as TVA or VAT.');
        return false;
      }
      if (Number.isNaN(taxRate) || taxRate < 0 || taxRate > 50) {
        notify(
          'error',
          'Invalid tax rate',
          'Default tax rate must be between 0% and 50%.'
        );
        return false;
      }
    }
    if (step === 3) {
      if (!branchLabel.trim()) {
        notify(
          'error',
          'Branch label required',
          'Provide a storefront or branch name.'
        );
        return false;
      }
      if (Number.isNaN(openingCashFloat) || openingCashFloat < 0) {
        notify(
          'error',
          'Invalid cash float',
          'Opening cash float cannot be negative.'
        );
        return false;
      }
    }
    if (step === 4) {
      if (!adminName.trim() || !adminEmail.trim() || !adminEmail.includes('@')) {
        notify(
          'error',
          'Invalid administrator details',
          'Provide administrator full name and a valid email address.'
        );
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const handleComplete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCurrentStep()) return;
    const initials = businessName
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    completeOnboarding({
      business: {
        name: businessName.trim(),
        branchLabel: branchLabel.trim() || city.trim(),
        businessType,
        address: address.trim(),
        city: city.trim(),
        country: country.trim(),
        phone: phone.trim(),
        email: email.trim(),
        taxId: taxId.trim(),
        logoText: initials || 'EB',
        logoUrl,
      },
      currency,
      taxRate: Number(taxRate) || 0,
      taxLabel: taxLabel.trim() || 'VAT',
      taxInclusive,
      openingCashFloat: Number(openingCashFloat) || 0,
      receiptFooter: receiptFooter.trim(),
      adminName: adminName.trim(),
      adminEmail: adminEmail.trim(),
      adminPhone: adminPhone.trim() || phone.trim(),
    });
  };

  const initialsPreview =
    businessName
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'EB';

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col">
      {/* Header */}
      <header className="h-[60px] bg-white border-b border-slate-200 px-6 flex items-center justify-between">
        <EinortLogo showProductLabel />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setViewMode(state.isAuthenticated ? 'erp' : 'login')}
          iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
        >
          {state.isAuthenticated ? 'Return to ERP' : 'Back to Sign In'}
        </Button>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="mb-7">
          <p className="text-xs font-medium text-[#1D4ED8] mb-1">
            Business Setup Wizard · Step {step} of 4
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Configure your retail workspace
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Establish business details, regional tax settings, storefront float, and administrator access.
          </p>
        </div>

        {/* Stepper Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-7">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const completed = step > s.id;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => s.id < step && setStep(s.id)}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-lg border text-left transition-colors ${
                  active
                    ? 'bg-white border-[#1D4ED8] shadow-2xs'
                    : completed
                      ? 'bg-white border-emerald-200 hover:border-emerald-300'
                      : 'bg-slate-100/70 border-slate-200 text-slate-400 cursor-default'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-xs font-semibold ${
                    active
                      ? 'bg-[#1D4ED8] text-white'
                      : completed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {completed ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-slate-400">
                    0{s.id}
                  </div>
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {s.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Card */}
          <form
            onSubmit={handleComplete}
            className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 sm:p-7 shadow-2xs"
          >
            {step === 1 && (
              <div className="space-y-5">
                <h2 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
                  1. Business Identity & Contact
                </h2>

                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-md bg-[#081322] text-white flex items-center justify-center font-display font-bold text-base overflow-hidden border border-slate-200 shrink-0">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Business Logo"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      initialsPreview
                    )}
                  </div>
                  <div>
                    <label className="inline-flex items-center gap-2 h-8 px-3 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Business Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="sr-only"
                      />
                    </label>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Appears on customer receipts and exported PDF reports.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Business Name" required>
                    <TextInput
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      required
                    />
                  </FormField>

                  <FormField label="Business Type">
                    <SelectInput
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                    >
                      <option>General Retail & Grocery</option>
                      <option>Supermarket & Minimart</option>
                      <option>Pharmacy & Healthcare</option>
                      <option>Electronics & Hardware</option>
                      <option>Wholesale Distribution</option>
                      <option>Fashion & Apparel</option>
                    </SelectInput>
                  </FormField>

                  <FormField
                    label="Street Address"
                    required
                    className="sm:col-span-2"
                  >
                    <TextInput
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                    />
                  </FormField>

                  <FormField label="City">
                    <TextInput
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </FormField>

                  <FormField label="Telephone" required>
                    <TextInput
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="font-mono"
                      required
                    />
                  </FormField>

                  <FormField
                    label="Business Email"
                    required
                    className="sm:col-span-2"
                  >
                    <TextInput
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </FormField>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <h2 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
                  2. Country, Currency & Tax Rules
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Country">
                    <SelectInput
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                    >
                      <option value="Cameroon">Cameroon</option>
                      <option value="Gabon">Gabon</option>
                      <option value="Côte d'Ivoire">Côte d&apos;Ivoire</option>
                      <option value="Senegal">Senegal</option>
                      <option value="Nigeria">Nigeria</option>
                      <option value="France">France</option>
                      <option value="United States">United States</option>
                    </SelectInput>
                  </FormField>

                  <FormField label="Primary Currency">
                    <SelectInput
                      value={currency}
                      onChange={(e) =>
                        setCurrency(
                          e.target.value as SystemPreferences['currency']
                        )
                      }
                      className="font-mono"
                    >
                      <option value="XAF">XAF — Central African CFA</option>
                      <option value="EUR">EUR — Euro (€)</option>
                      <option value="USD">USD — US Dollar ($)</option>
                      <option value="NGN">NGN — Nigerian Naira (₦)</option>
                      <option value="GBP">GBP — British Pound (£)</option>
                    </SelectInput>
                  </FormField>

                  <FormField label="Tax Label">
                    <TextInput
                      value={taxLabel}
                      onChange={(e) => setTaxLabel(e.target.value)}
                    />
                  </FormField>

                  <FormField label="Default Tax Rate (%)">
                    <TextInput
                      type="number"
                      step="0.05"
                      min="0"
                      max="50"
                      value={taxRate}
                      onChange={(e) => setTaxRate(Number(e.target.value))}
                      className="font-mono"
                    />
                  </FormField>

                  <FormField label="Tax Registration / NIU">
                    <TextInput
                      value={taxId}
                      onChange={(e) => setTaxId(e.target.value)}
                      className="font-mono"
                    />
                  </FormField>

                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={taxInclusive}
                        onChange={(e) => setTaxInclusive(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8]"
                      />
                      <span>Selling prices include {taxLabel}</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
                  3. Storefront Opening Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Branch / Storefront Label">
                    <TextInput
                      value={branchLabel}
                      onChange={(e) => setBranchLabel(e.target.value)}
                    />
                  </FormField>

                  <FormField label={`Opening Cash Float (${currency})`}>
                    <TextInput
                      type="number"
                      min="0"
                      value={openingCashFloat}
                      onChange={(e) =>
                        setOpeningCashFloat(Number(e.target.value))
                      }
                      className="font-mono"
                    />
                  </FormField>

                  <FormField
                    label="POS Receipt Footer Message"
                    className="sm:col-span-2"
                  >
                    <TextArea
                      rows={3}
                      value={receiptFooter}
                      onChange={(e) => setReceiptFooter(e.target.value)}
                    />
                  </FormField>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <h2 className="font-display text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
                  4. Initial Administrator Account
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Administrator Full Name" required>
                    <TextInput
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      required
                    />
                  </FormField>

                  <FormField label="Assigned Role">
                    <TextInput
                      value="Business Owner (Full Access)"
                      disabled
                    />
                  </FormField>

                  <FormField label="Administrator Email" required>
                    <TextInput
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      required
                    />
                  </FormField>

                  <FormField label="Mobile Phone">
                    <TextInput
                      type="tel"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                      className="font-mono"
                    />
                  </FormField>

                  <FormField label="POS Manager Override PIN">
                    <TextInput
                      type="password"
                      value={adminPin}
                      onChange={(e) => setAdminPin(e.target.value)}
                      className="font-mono"
                    />
                  </FormField>
                </div>
              </div>
            )}

            {/* Footer Controls */}
            <div className="mt-8 pt-5 border-t border-slate-200 flex items-center justify-between">
              <Button
                type="button"
                variant="secondary"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
              >
                Previous
              </Button>

              {step < 4 ? (
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleNext}
                  iconRight={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  Continue
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="navy"
                  iconLeft={<Check className="w-4 h-4" />}
                >
                  Launch Business Workspace
                </Button>
              )}
            </div>
          </form>

          {/* Live Configuration Preview */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4 shadow-2xs">
            <div className="text-xs font-semibold text-slate-500 border-b border-slate-100 pb-2.5">
              Workspace Configuration Preview
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-[#081322] text-white font-display font-bold text-xs flex items-center justify-center overflow-hidden shrink-0">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initialsPreview
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {businessName || 'Unnamed Business'}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {branchLabel} · {city}, {country}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Industry</span>
                <span className="font-medium text-slate-800 truncate max-w-[160px]">
                  {businessType}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Currency</span>
                <span className="font-mono font-semibold text-slate-900">
                  {currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tax Rule</span>
                <span className="font-mono text-slate-800">
                  {taxLabel} {taxRate}% ({taxInclusive ? 'Incl.' : 'Excl.'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Opening Float</span>
                <span className="font-mono text-slate-800">
                  {formatCurrency(openingCashFloat, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Primary Owner</span>
                <span className="font-medium text-slate-800 truncate max-w-[150px]">
                  {adminName || '—'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
