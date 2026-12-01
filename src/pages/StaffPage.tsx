import React, { useMemo, useState } from 'react';
import {
  Plus,
  Shield,
  UserCheck,
  UserX,
  Edit2,
  Eye,
} from 'lucide-react';
import { useERP } from '../context/ERPContext';
import { PermissionModule, StaffMember, UserRole } from '../types/erp';
import { formatDateTime } from '../utils/formatters';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { Modal } from '../components/ui/Modal';
import { SlideDrawer } from '../components/ui/SlideDrawer';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedTabs } from '../components/ui/SegmentedTabs';
import { Button } from '../components/ui/Button';
import { DataTableShell } from '../components/ui/DataTable';
import { EmptyState } from '../components/ui/EmptyState';
import {
  FormField,
  SearchInput,
  SelectInput,
  TextInput,
} from '../components/ui/FormControls';

const ROLES: UserRole[] = [
  'Business Owner',
  'Manager',
  'Cashier',
  'Accountant',
  'Stock Manager',
];

const MODULES: { id: PermissionModule; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'pos', label: 'Point of Sale' },
  { id: 'products', label: 'Products' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'purchases', label: 'Purchases' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'staff', label: 'Staff & Users' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
];

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  'Business Owner':
    'Full business access, settings, financial visibility, and staff management.',
  Manager:
    'Operational management, sales and inventory monitoring, limited admin access.',
  Cashier:
    'POS access, sales processing, receipt management; restricted financial visibility.',
  Accountant:
    'Expense management, financial reports, sales records, and ledger data.',
  'Stock Manager':
    'Product catalog, inventory monitoring, stock receiving, and adjustments.',
};

export const StaffPage: React.FC = () => {
  const {
    state,
    currentUser,
    activeBusiness,
    addStaff,
    updateStaff,
    toggleStaffStatus,
    updateRolePermission,
    requestConfirm,
    notify,
  } = useERP();

  const [tab, setTab] = useState<'directory' | 'roles'>('directory');
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [profileMember, setProfileMember] = useState<StaffMember | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('Cashier');
  const [branch, setBranch] = useState(activeBusiness.branchLabel);
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  const branchOptions = useMemo(
    () => Array.from(new Set(state.businesses.map((b) => b.branchLabel))),
    [state.businesses]
  );

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.staff.filter((m) => {
      const matchBranch = branchFilter === 'All' || m.branch === branchFilter;
      const matchQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q);
      return matchBranch && matchQuery;
    });
  }, [state.staff, branchFilter, search]);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setEmail('');
    setPhone('+237 6 ');
    setRole('Cashier');
    setBranch(activeBusiness.branchLabel);
    setStatus('Active');
    setFormOpen(true);
  };

  const openEdit = (m: StaffMember) => {
    setEditingId(m.id);
    setName(m.name);
    setEmail(m.email);
    setPhone(m.phone);
    setRole(m.role);
    setBranch(m.branch);
    setStatus(m.status);
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      notify('error', 'Validation error', 'Name and email are required.');
      return;
    }
    if (editingId) {
      updateStaff(editingId, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        branch,
        status,
      });
    } else {
      addStaff({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        branch,
        status,
      });
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff & Access Control"
        subtitle="Manage employee accounts, branch assignments, and granular module permissions."
        actions={
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={openAdd}
            iconLeft={<Plus className="w-4 h-4" />}
          >
            Add Staff Member
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedTabs
          value={tab}
          onChange={setTab}
          options={[
            {
              id: 'directory',
              label: 'Staff Directory',
              count: state.staff.length,
            },
            { id: 'roles', label: 'Roles & Permissions Matrix' },
          ]}
        />

        {tab === 'directory' && (
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              placeholder="Search staff or role..."
              containerClassName="w-full sm:w-52"
            />
            <SelectInput
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="w-auto text-xs"
            >
              <option value="All">Branch: All</option>
              {branchOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </SelectInput>
          </div>
        )}
      </div>

      {tab === 'directory' &&
        (filteredStaff.length === 0 ? (
          <EmptyState
            title="No staff members match your filters"
            description="Adjust the branch or search filter, or invite a new team member."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setBranchFilter('All');
            }}
          />
        ) : (
          <DataTableShell>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Last Login</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStaff.map((member) => {
                  const isSelf = member.id === currentUser.id;
                  return (
                    <tr key={member.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {member.avatarUrl ? (
                            <img
                              src={member.avatarUrl}
                              alt={member.name}
                              className="w-8 h-8 rounded-md object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-md bg-[#081322] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                              {member.name
                                .split(' ')
                                .map((n) => n[0])
                                .slice(0, 2)
                                .join('')}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <span>{member.name}</span>
                              {isSelf && (
                                <span className="text-[10px] font-mono text-[#1D4ED8]">
                                  (You)
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {member.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {member.role}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{member.branch}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {formatDateTime(
                          member.lastLogin,
                          state.systemPreferences.dateFormat
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <StatusIndicator
                          label={member.status}
                          tone={member.status === 'Active' ? 'success' : 'neutral'}
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setProfileMember(member)}
                            aria-label={`View ${member.name}`}
                            className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(member)}
                            aria-label={`Edit ${member.name}`}
                            className="p-1.5 rounded text-slate-500 hover:text-[#1D4ED8] hover:bg-blue-50"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            title={
                              isSelf
                                ? 'Cannot deactivate the currently active session'
                                : undefined
                            }
                            onClick={() => {
                              if (isSelf) return;
                              requestConfirm({
                                title:
                                  member.status === 'Active'
                                    ? 'Deactivate Staff Account'
                                    : 'Activate Staff Account',
                                message: `Change ${member.name}'s account status to ${
                                  member.status === 'Active' ? 'Inactive' : 'Active'
                                }?`,
                                confirmLabel:
                                  member.status === 'Active'
                                    ? 'Deactivate'
                                    : 'Activate',
                                destructive: member.status === 'Active',
                                onConfirm: () => toggleStaffStatus(member.id),
                              });
                            }}
                            aria-label="Toggle status"
                            className="p-1.5 rounded text-slate-500 hover:text-amber-700 hover:bg-amber-50 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            {member.status === 'Active' ? (
                              <UserX className="w-3.5 h-3.5" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </DataTableShell>
        ))}

      {tab === 'roles' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {ROLES.map((r) => (
              <div
                key={r}
                className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs"
              >
                <div className="flex items-center gap-1.5 font-display text-xs font-semibold text-slate-900">
                  <Shield className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>{r}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  {ROLE_DESCRIPTIONS[r]}
                </p>
              </div>
            ))}
          </div>

          <DataTableShell>
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Interactive Module Access Matrix
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Toggle permissions per role. Business Owner always retains full administrative control.
              </p>
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">ERP Module</th>
                  {ROLES.map((r) => (
                    <th key={r} className="py-3 px-4 text-center">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {MODULES.map((mod) => (
                  <tr key={mod.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {mod.label}
                    </td>
                    {ROLES.map((r) => {
                      const checked =
                        state.rolePermissions[r]?.[mod.id] ?? false;
                      const lockedOwner = r === 'Business Owner';
                      return (
                        <td key={r} className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={lockedOwner}
                            onChange={(e) =>
                              updateRolePermission(r, mod.id, e.target.checked)
                            }
                            aria-label={`${r} access to ${mod.label}`}
                            className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] disabled:opacity-60 cursor-pointer"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Staff Account' : 'Add Staff Member'}
        subtitle="Assign role and branch access."
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Full Name" required className="sm:col-span-2">
              <TextInput
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>

            <FormField label="Work Email" required>
              <TextInput
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>

            <FormField label="Phone Number">
              <TextInput
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="font-mono"
              />
            </FormField>

            <FormField label="Assigned Role">
              <SelectInput
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </SelectInput>
            </FormField>

            <FormField label="Branch Location">
              <SelectInput
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
              >
                {state.businesses.map((b) => (
                  <option key={b.id} value={b.branchLabel}>
                    {b.name} ({b.branchLabel})
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingId ? 'Save Profile' : 'Create Staff Account'}
            </Button>
          </div>
        </form>
      </Modal>

      <SlideDrawer
        open={Boolean(profileMember)}
        onClose={() => setProfileMember(null)}
        title={profileMember?.name || 'Employee Profile'}
        subtitle={profileMember?.role}
      >
        {profileMember && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 gap-3.5 p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div>
                <span className="text-slate-400 block mb-0.5">Email</span>
                <span className="font-medium text-slate-900">
                  {profileMember.email}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Phone</span>
                <span className="font-mono font-medium text-slate-900">
                  {profileMember.phone}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Branch</span>
                <span className="font-medium text-slate-900">
                  {profileMember.branch}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Joined</span>
                <span className="font-mono font-medium text-slate-900">
                  {profileMember.joinedDate}
                </span>
              </div>
            </div>

            <div>
              <div className="font-display text-sm font-semibold text-slate-900 mb-2.5">
                Effective Module Access ({profileMember.role})
              </div>
              <div className="grid grid-cols-2 gap-2">
                {MODULES.map((m) => {
                  const allowed =
                    state.rolePermissions[profileMember.role]?.[m.id] ?? false;
                  return (
                    <div
                      key={m.id}
                      className={`px-3 py-2 rounded-md border text-xs flex items-center justify-between ${
                        allowed
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 font-medium'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      <span>{m.label}</span>
                      <span>{allowed ? 'Allowed' : 'Restricted'}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
};
