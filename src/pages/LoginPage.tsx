import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  ShieldCheck,
  Layers,
  BarChart2,
  ShoppingBag,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { EinortLogo } from '../components/ui/EinortLogo';
import { Modal } from '../components/ui/Modal';
import { Button } from '../components/ui/Button';
import { FormField, TextInput } from '../components/ui/FormControls';

export const LoginPage: React.FC = () => {
  const { state, loginAsUser, setViewMode, notify } = useERP();
  const [email, setEmail] = useState('jb.nguema@einortretail.cm');
  const [password, setPassword] = useState('EinortDemo2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>(
    'idle'
  );
  const [errorMsg, setErrorMsg] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !email.includes('@')) {
      setStatus('error');
      setErrorMsg('Please enter a valid work email address.');
      return;
    }
    if (password.trim().length < 6) {
      setStatus('error');
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setStatus('loading');
    setTimeout(() => {
      const matched = state.staff.find(
        (s) => s.email.toLowerCase() === email.trim().toLowerCase()
      );
      if (matched && matched.status === 'Inactive') {
        setStatus('error');
        setErrorMsg(
          'This staff account is deactivated. Contact a Business Owner.'
        );
        return;
      }
      setStatus('success');
      setTimeout(() => {
        loginAsUser(matched ? matched.id : state.staff[0].id);
      }, 320);
    }, 500);
  };

  const handleDemoLogin = (staffId: string) => {
    setStatus('loading');
    setTimeout(() => {
      loginAsUser(staffId);
    }, 280);
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetSent(true);
    notify(
      'info',
      'Reset instructions simulated',
      `In production, a recovery link would be sent to ${resetEmail}.`
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F8FB]">
      {/* Left Architectural Brand Panel */}
      <div className="lg:w-[46%] bg-[#081322] text-white p-6 sm:p-10 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.05] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div className="relative z-10 flex items-center justify-between gap-4">
          <EinortLogo variant="light" showProductLabel />
          <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0">
            EINORT SOLUTIONS
          </span>
        </div>

        <div className="relative z-10 mt-6 mb-4 lg:my-0 max-w-lg">
          <p className="text-xs font-medium text-blue-300 tracking-wide mb-2 lg:mb-3">
            Enterprise Retail Management
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-[1.15] text-white [text-wrap:balance]">
            Precision operations for modern retail businesses.
          </h1>
          <p className="mt-3 lg:mt-4 text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-md hidden sm:block">
            Unify checkout, inventory valuation, supplier receiving, expenses, and staff accountability inside one structured platform.
          </p>

          <div className="mt-8 pt-7 border-t border-white/10 space-y-4 hidden lg:block">
            <div className="flex items-start gap-3">
              <ShoppingBag className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">
                  High-Speed Point of Sale
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Barcode lookup, Cash & Mobile Money settlement, and instant 80mm thermal receipts.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Layers className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">
                  Real-Time Stock & Purchasing
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Automated stock deductions, low-stock alerts, and supplier receiving audits.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BarChart2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">
                  Financial & Role Governance
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Expense ledgers, P&L statements, and 5-tier role access control.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 hidden sm:flex items-center justify-between text-xs text-slate-400 pt-4 border-t border-white/10">
          <span>Design. Build. Innovate. Transform.</span>
          <span>Douala · Yaoundé · Cameroon</span>
        </div>
      </div>

      {/* Right Authentication Workspace */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-white">
        <div className="w-full max-w-[420px] space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Sign in to your workspace
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your staff credentials or launch a demo role profile.
            </p>
          </div>

          {status === 'error' && (
            <div className="flex items-start gap-2.5 p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {status === 'success' && (
            <div className="flex items-start gap-2.5 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Session initialized. Opening EINORT Business ERP...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Work Email" htmlFor="login-email" required>
              <TextInput
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.cm"
                required
              />
            </FormField>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetSent(false);
                    setForgotOpen(true);
                  }}
                  className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <TextInput
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-[#1D4ED8]"
                />
                <span>Keep this terminal signed in</span>
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={status === 'loading' || status === 'success'}
              className="w-full"
              iconRight={
                status === 'loading' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )
              }
            >
              {status === 'loading' ? 'Signing in...' : 'Sign In to Workspace'}
            </Button>
          </form>

          {/* Demo Role Profiles */}
          <div className="pt-5 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Demo Role Quick Access
              </span>
              <span className="text-[11px] text-slate-400">
                Local Browser State
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {state.staff
                .filter((s) => s.status === 'Active')
                .slice(0, 4)
                .map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => handleDemoLogin(member.id)}
                    className="text-left px-3 py-2 border border-slate-200 rounded-md hover:border-[#1D4ED8] hover:bg-blue-50/40 transition-colors"
                  >
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {member.role}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {member.name}
                    </div>
                  </button>
                ))}
            </div>

            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setViewMode('onboarding')}
              className="w-full"
              iconLeft={<Building2 className="w-4 h-4 text-slate-500" />}
            >
              Launch New Business Setup Wizard
            </Button>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Account Password"
        subtitle="Simulated recovery workflow for prototype demonstration."
        size="sm"
      >
        {resetSent ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 leading-relaxed">
              Recovery workflow simulated for <strong>{resetEmail}</strong>. Select any demo role on the login screen to continue exploring the ERP.
            </div>
            <Button
              type="button"
              variant="primary"
              onClick={() => setForgotOpen(false)}
              className="w-full"
            >
              Return to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <FormField label="Registered Work Email" required>
              <TextInput
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                required
              />
            </FormField>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setForgotOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Send Recovery Link
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
