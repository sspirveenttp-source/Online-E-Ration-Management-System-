import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, Search, X } from 'lucide-react';
import type {
  AuditLogRecord,
  BeneficiaryRecord,
  ComplaintRecord,
  ComplaintStatus,
  DistrictRecord,
  InventoryRecord,
  PaymentMethod,
  PaymentStatus,
  ProductRecord,
  RationCardRecord,
  StateConfigRecord,
  TransactionRecord,
  VerificationStatus,
} from '../../../shared/types.ts';
import {
  type AdminModuleId,
  type AdminOverviewStats,
  type AdminPaymentMonitorRecord,
  type AdminReportsPayload,
  downloadCsvFile,
  formatPaymentMethodText,
  formatPaymentStatusText,
} from './adminTypes.ts';

interface CommonProps {
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  onRefresh: () => Promise<void>;
}

/* -------------------------------------------------------------------------- */
/* OVERVIEW PANEL (8 REQUIRED KPI STATISTICS + OPERATIONAL SNAPSHOT)          */
/* -------------------------------------------------------------------------- */

export const AdminOverviewPanel: React.FC<{
  stats: AdminOverviewStats;
  transactions: TransactionRecord[];
  payments: AdminPaymentMonitorRecord[];
  inventory: InventoryRecord[];
  products: ProductRecord[];
  complaints: ComplaintRecord[];
  onNavigateModule: (mod: AdminModuleId) => void;
}> = ({ stats, transactions, payments, inventory, products, complaints, onNavigateModule }) => {
  const kpiCards = [
    {
      label: 'Total Demonstration Beneficiaries',
      value: stats.totalBeneficiaries,
      sub: `${stats.totalRationCards} sample ration cards`,
      target: 'beneficiaries' as AdminModuleId,
    },
    {
      label: 'Verified Beneficiaries',
      value: stats.verifiedBeneficiaries,
      sub: `${stats.totalBeneficiaries > 0 ? Math.round((stats.verifiedBeneficiaries / stats.totalBeneficiaries) * 100) : 0}% verification completion`,
      target: 'beneficiaries' as AdminModuleId,
    },
    {
      label: 'Total Transactions',
      value: stats.totalTransactions,
      sub: `₹${stats.totalSubsidyDisbursed.toFixed(2)} demo subsidy applied`,
      target: 'transactions' as AdminModuleId,
    },
    {
      label: 'Successful Transactions',
      value: stats.successfulTransactions,
      sub: `₹${stats.totalPayableAmount.toFixed(2)} settled in sandbox`,
      target: 'transactions' as AdminModuleId,
    },
    {
      label: 'Failed Payments',
      value: stats.failedPayments,
      sub: `${stats.cancelledPayments} cancelled · ${stats.pendingPayments} pending`,
      target: 'payments' as AdminModuleId,
    },
    {
      label: 'Available Products',
      value: stats.availableProducts,
      sub: `${stats.totalProducts} configured commodities`,
      target: 'products' as AdminModuleId,
    },
    {
      label: 'Demonstration Inventory',
      value: `${stats.totalInventoryUnits.toLocaleString('en-IN')} units`,
      sub: `${stats.lowStockCount} district stock alert(s)`,
      target: 'stock' as AdminModuleId,
    },
    {
      label: 'Registered Complaints',
      value: stats.totalComplaints,
      sub: `${stats.openComplaintsCount} open or in review`,
      target: 'complaints' as AdminModuleId,
    },
  ];

  const lowStockItems = inventory.filter((i) => i.stockQuantity <= i.reorderLevel).slice(0, 5);
  const recentPayments = payments.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 tabular-nums">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigateModule(card.target)}
            className="bg-white border border-slate-200 rounded-xl p-5 text-left hover:border-navy-900 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className="mt-2 font-mono text-2xl font-bold text-navy-950">{card.value}</p>
            <p className="mt-1 text-[11px] text-slate-500 font-mono">{card.sub}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Payments Monitor Snapshot */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-navy-950">Latest Payment Attempts</h3>
            <button
              type="button"
              onClick={() => onNavigateModule('payments')}
              className="text-xs font-semibold text-navy-900 hover:underline cursor-pointer whitespace-nowrap"
            >
              Open Payment Monitor
            </button>
          </div>
          {recentPayments.length === 0 ? (
            <div className="p-6 text-xs text-slate-500 text-center">No sandbox payment attempts recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Gateway Ref</th>
                    <th className="py-2.5 px-3 font-medium">Method</th>
                    <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                    <th className="py-2.5 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentPayments.map((p) => {
                    const st = formatPaymentStatusText(p.status);
                    return (
                      <tr key={p.id}>
                        <td className="py-2.5 px-4 font-mono font-semibold text-navy-900">{p.gatewayRef}</td>
                        <td className="py-2.5 px-3 text-slate-700">{formatPaymentMethodText(p.method)}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold">₹{p.amount.toFixed(2)}</td>
                        <td className={`py-2.5 px-4 font-semibold ${st.className}`}>{st.label}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock & Open Complaints Snapshot */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-navy-950">
              Depot Alerts & Active Grievances
            </h3>
            <button
              type="button"
              onClick={() => onNavigateModule(lowStockItems.length > 0 ? 'stock' : 'complaints')}
              className="text-xs font-semibold text-navy-900 hover:underline cursor-pointer whitespace-nowrap"
            >
              Manage Alerts
            </button>
          </div>
          <div className="p-5 space-y-4 text-xs">
            <div>
              <p className="font-semibold text-slate-700 mb-2">
                Low-Stock District Depots ({lowStockItems.length})
              </p>
              {lowStockItems.length === 0 ? (
                <p className="text-slate-500">All district demonstration inventories are above reorder thresholds.</p>
              ) : (
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {lowStockItems.map((inv) => {
                    const prod = products.find((p) => p.id === inv.productId);
                    return (
                      <li key={inv.id} className="px-3 py-2 flex items-center justify-between font-mono">
                        <span className="text-navy-950">
                          {inv.districtCode} · {prod?.name || inv.productId}
                        </span>
                        <span className="text-red-700 font-semibold">
                          {inv.stockQuantity} / {inv.reorderLevel} {inv.unit}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-slate-600">
                Active Configured States: <strong className="font-mono text-navy-950">{stats.activeStates}/{stats.totalStates}</strong> · Active Districts:{' '}
                <strong className="font-mono text-navy-950">{stats.activeDistricts}/{stats.totalDistricts}</strong>
              </span>
              <span className="font-mono text-slate-600">
                {complaints.filter((c) => c.status !== 'resolved').length} open ticket(s) · {transactions.length} orders
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 1. BENEFICIARY MANAGEMENT                                                  */
/* -------------------------------------------------------------------------- */

export const AdminBeneficiariesPanel: React.FC<
  CommonProps & {
    beneficiaries: BeneficiaryRecord[];
    states: StateConfigRecord[];
    districts: DistrictRecord[];
    maxFamilySize?: number;
  }
> = ({ beneficiaries, states, districts, maxFamilySize = 15, apiFetch, onSuccess, onError, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('all');
  const [editing, setEditing] = useState<BeneficiaryRecord | null>(null);
  const [editDistrict, setEditDistrict] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editFamilySize, setEditFamilySize] = useState('1');
  const [editStatus, setEditStatus] = useState<VerificationStatus>('pending');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return beneficiaries.filter((b) => {
      if (stateFilter !== 'all' && b.stateCode !== stateFilter) return false;
      if (statusFilter !== 'all' && b.verificationStatus !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        b.fullName.toLowerCase().includes(q) ||
        b.maskedCardRef.toLowerCase().includes(q) ||
        b.districtCode.toLowerCase().includes(q) ||
        b.mobile.toLowerCase().includes(q)
      );
    });
  }, [beneficiaries, search, stateFilter, statusFilter]);

  const startEdit = (b: BeneficiaryRecord) => {
    setEditing(b);
    setEditDistrict(b.districtCode);
    setEditCategory(b.cardCategoryCode);
    setEditFamilySize(String(b.familySize));
    setEditStatus(b.verificationStatus);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await apiFetch(`/api/admin/beneficiaries/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          districtCode: editDistrict,
          cardCategoryCode: editCategory,
          familySize: Number(editFamilySize),
          verificationStatus: editStatus,
        }),
      });
      onSuccess(`Updated beneficiary ${editing.maskedCardRef} and recorded audit entry.`);
      setEditing(null);
      await onRefresh();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to update beneficiary.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search beneficiaries"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, card ref, mobile..."
              className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs w-full sm:w-64"
            />
          </div>
          <select
            aria-label="Filter beneficiaries by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="all">All States</option>
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'verified', 'pending', 'unverified'] as const).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                statusFilter === st ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSaveEdit} className="bg-white border border-navy-900/30 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-navy-950">
              Edit Beneficiary · {editing.fullName} ({editing.maskedCardRef})
            </h3>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-500 hover:text-navy-950 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">District ({editing.stateCode})</label>
              <select
                value={editDistrict}
                onChange={(e) => setEditDistrict(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {districts
                  .filter((d) => d.stateCode === editing.stateCode)
                  .map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.name} ({d.code})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Card Category</label>
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
              >
                {(states.find((s) => s.code === editing.stateCode)?.cardCategories || []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Family Size</label>
              <input
                type="number"
                min={1}
                max={maxFamilySize}
                required
                value={editFamilySize}
                onChange={(e) => setEditFamilySize(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Verification Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as VerificationStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="verified">Verified</option>
                <option value="pending">Pending</option>
                <option value="unverified">Unverified</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-navy-950">Beneficiaries (Masked Citizen PII)</h2>
          <span className="font-mono text-xs text-slate-500">{filtered.length} account(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Beneficiary Name</th>
                <th className="py-3 px-4 font-medium">Masked Mobile</th>
                <th className="py-3 px-4 font-medium">Masked Card Ref</th>
                <th className="py-3 px-4 font-medium">State / District</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Members</th>
                <th className="py-3 px-4 font-medium">Verification</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-navy-950">{b.fullName}</td>
                  <td className="py-3 px-4 font-mono text-slate-600">{b.mobile}</td>
                  <td className="py-3 px-4 font-mono font-semibold">{b.maskedCardRef}</td>
                  <td className="py-3 px-4">
                    {b.stateCode} / {b.districtCode}
                  </td>
                  <td className="py-3 px-4 font-mono">{b.cardCategoryCode}</td>
                  <td className="py-3 px-4 text-right font-mono">{b.familySize}</td>
                  <td className="py-3 px-4 capitalize font-semibold">
                    <span
                      className={
                        b.verificationStatus === 'verified'
                          ? 'text-civic-green-700'
                          : b.verificationStatus === 'pending'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }
                    >
                      {b.verificationStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => startEdit(b)}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const next = b.verificationStatus === 'verified' ? 'pending' : 'verified';
                        try {
                          await apiFetch(`/api/admin/beneficiaries/${b.id}/verify`, {
                            method: 'PATCH',
                            body: JSON.stringify({ verificationStatus: next }),
                          });
                          onSuccess(`Updated ${b.maskedCardRef} verification status to ${next}.`);
                          await onRefresh();
                        } catch (err) {
                          onError(err instanceof Error ? err.message : 'Unable to update verification.');
                        }
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      {b.verificationStatus === 'verified' ? 'Set Pending' : 'Mark Verified'}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No matching beneficiaries found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. RATION CARD MANAGEMENT                                                  */
/* -------------------------------------------------------------------------- */

export const AdminRationCardsPanel: React.FC<
  CommonProps & {
    rationCards: RationCardRecord[];
    states: StateConfigRecord[];
    districts: DistrictRecord[];
    maxFamilySize?: number;
  }
> = ({ rationCards, states, districts, maxFamilySize = 15, apiFetch, onSuccess, onError, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [newCardRef, setNewCardRef] = useState('');
  const [newCardHead, setNewCardHead] = useState('');
  const [newCardState, setNewCardState] = useState(states[0]?.code || 'TN');
  const [newCardDist, setNewCardDist] = useState(districts.find((d) => d.stateCode === (states[0]?.code || 'TN'))?.code || 'TN-CHN');
  const [newCardCat, setNewCardCat] = useState(states[0]?.cardCategories[0]?.code || 'PHH');
  const [newCardSize, setNewCardSize] = useState('4');

  const [editing, setEditing] = useState<RationCardRecord | null>(null);
  const [editHead, setEditHead] = useState('');
  const [editDist, setEditDist] = useState('');
  const [editCat, setEditCat] = useState('');
  const [editSize, setEditSize] = useState('4');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');

  const filteredCards = useMemo(() => {
    if (!search.trim()) return rationCards;
    const q = search.trim().toLowerCase();
    return rationCards.filter(
      (c) =>
        c.maskedCardRef.toLowerCase().includes(q) ||
        c.headOfFamily.toLowerCase().includes(q) ||
        c.stateCode.toLowerCase().includes(q) ||
        c.districtCode.toLowerCase().includes(q),
    );
  }, [rationCards, search]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-navy-950">Create Sample Demonstration Ration Card</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/admin/ration-cards', {
                method: 'POST',
                body: JSON.stringify({
                  cardRef: newCardRef,
                  headOfFamily: newCardHead,
                  stateCode: newCardState,
                  districtCode: newCardDist,
                  categoryCode: newCardCat,
                  familySize: Number(newCardSize),
                }),
              });
              setNewCardRef('');
              setNewCardHead('');
              onSuccess('Created sample demonstration ration card.');
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Failed to create ration card.');
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Card Reference</label>
            <input
              type="text"
              required
              placeholder="TN-PDS-2026-9910"
              value={newCardRef}
              onChange={(e) => setNewCardRef(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Head of Family</label>
            <input
              type="text"
              required
              placeholder="Fictional name"
              value={newCardHead}
              onChange={(e) => setNewCardHead(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">State</label>
            <select
              value={newCardState}
              onChange={(e) => {
                const st = e.target.value;
                setNewCardState(st);
                const firstDist = districts.find((d) => d.stateCode === st);
                if (firstDist) setNewCardDist(firstDist.code);
                const firstCat = states.find((s) => s.code === st)?.cardCategories[0];
                if (firstCat) setNewCardCat(firstCat.code);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">District</label>
            <select
              value={newCardDist}
              onChange={(e) => setNewCardDist(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
            >
              {districts
                .filter((d) => d.stateCode === newCardState)
                .map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category & Size</label>
            <div className="flex gap-1.5">
              <select
                value={newCardCat}
                onChange={(e) => setNewCardCat(e.target.value)}
                className="w-full px-2 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
              >
                {(states.find((s) => s.code === newCardState)?.cardCategories || []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
              <input
                type="number"
                aria-label="New card family size"
                min={1}
                max={maxFamilySize}
                value={newCardSize}
                onChange={(e) => setNewCardSize(e.target.value)}
                className="w-14 px-2 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Add Card
          </button>
        </form>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch(`/api/admin/ration-cards/${editing.id}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  headOfFamily: editHead,
                  districtCode: editDist,
                  categoryCode: editCat,
                  familySize: Number(editSize),
                  status: editStatus,
                }),
              });
              onSuccess(`Updated ration card ${editing.maskedCardRef}.`);
              setEditing(null);
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to update ration card.');
            }
          }}
          className="bg-white border border-navy-900/30 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-navy-950">
              Edit Ration Card · {editing.maskedCardRef} ({editing.stateCode})
            </h3>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-500 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Head of Family</label>
              <input
                type="text"
                required
                value={editHead}
                onChange={(e) => setEditHead(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">District</label>
              <select
                value={editDist}
                onChange={(e) => setEditDist(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {districts
                  .filter((d) => d.stateCode === editing.stateCode)
                  .map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.name} ({d.code})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
              <select
                value={editCat}
                onChange={(e) => setEditCat(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
              >
                {(states.find((s) => s.code === editing.stateCode)?.cardCategories || []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Family Size</label>
              <input
                type="number"
                min={1}
                max={maxFamilySize}
                value={editSize}
                onChange={(e) => setEditSize(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Card Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as 'active' | 'suspended')}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded bg-navy-900 text-white text-xs font-semibold cursor-pointer">
              Save Card
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-navy-950">Sample Ration Cards Ledger</h2>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter cards..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Masked Card</th>
                <th className="py-3 px-4 font-medium">Head of Family</th>
                <th className="py-3 px-4 font-medium">State / District</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Family Size</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCards.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-semibold text-navy-950">{c.maskedCardRef}</td>
                  <td className="py-3 px-4">{c.headOfFamily}</td>
                  <td className="py-3 px-4">
                    {c.stateCode} / {c.districtCode}
                  </td>
                  <td className="py-3 px-4 font-mono">{c.categoryCode}</td>
                  <td className="py-3 px-4 text-right font-mono">{c.familySize}</td>
                  <td className="py-3 px-4 capitalize font-semibold">
                    <span className={c.status === 'active' ? 'text-civic-green-700' : 'text-red-700'}>
                      {c.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(c);
                        setEditHead(c.headOfFamily);
                        setEditDist(c.districtCode);
                        setEditCat(c.categoryCode);
                        setEditSize(String(c.familySize));
                        setEditStatus(c.status);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const nextStatus = c.status === 'active' ? 'suspended' : 'active';
                        try {
                          await apiFetch(`/api/admin/ration-cards/${c.id}/status`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: nextStatus }),
                          });
                          onSuccess(`Updated card ${c.maskedCardRef} status to ${nextStatus}.`);
                          await onRefresh();
                        } catch (err) {
                          onError(err instanceof Error ? err.message : 'Unable to update card status.');
                        }
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      {c.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 8 & 9. TRANSACTION MONITORING & PAYMENT MONITORING                         */
/* -------------------------------------------------------------------------- */

export const AdminTransactionsPanel: React.FC<{
  transactions: TransactionRecord[];
  states: StateConfigRecord[];
}> = ({ transactions, states }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (statusFilter !== 'all' && tx.paymentStatus !== statusFilter) return false;
      if (stateFilter !== 'all' && tx.stateCode !== stateFilter) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        tx.transactionId.toLowerCase().includes(q) ||
        tx.maskedCardRef.toLowerCase().includes(q) ||
        tx.beneficiaryName.toLowerCase().includes(q) ||
        (tx.gatewayRef || '').toLowerCase().includes(q)
      );
    });
  }, [transactions, search, statusFilter, stateFilter]);

  useEffect(() => {
    if (!selectedTx) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedTx(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedTx]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search transactions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search TXN ID, card ref, name..."
              className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs w-full sm:w-64"
            />
          </div>
          <select
            aria-label="Filter transactions by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="all">All States</option>
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'success', 'failed', 'cancelled', 'pending'] as const).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                statusFilter === st ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-navy-950">Transaction Monitoring Ledger</h2>
          <span className="font-mono text-xs text-slate-500">{filtered.length} record(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">TXN ID</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Beneficiary & Card</th>
                <th className="py-3 px-4 font-medium">State / District</th>
                <th className="py-3 px-4 font-medium">Products</th>
                <th className="py-3 px-4 font-medium text-right">Subsidy</th>
                <th className="py-3 px-4 font-medium text-right">Total Paid</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => {
                const st = formatPaymentStatusText(t.paymentStatus);
                return (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-semibold text-navy-900">{t.transactionId}</td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {new Date(t.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-navy-950">{t.beneficiaryName}</p>
                      <p className="font-mono text-[11px] text-slate-500">{t.maskedCardRef}</p>
                    </td>
                    <td className="py-3 px-4">
                      {t.stateCode} / {t.districtCode}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {t.items.map((i) => `${i.productName} (${i.quantity} ${i.unit})`).join(', ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-civic-green-700">
                      ₹{t.totalSubsidy.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-navy-950">
                      ₹{t.totalAmount.toFixed(2)}
                    </td>
                    <td className={`py-3 px-4 font-semibold ${st.className}`}>{st.label}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedTx(t)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-500">
                    No matching transactions recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTx && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-tx-modal-title"
          onClick={() => setSelectedTx(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] text-slate-500 uppercase tracking-wider">Transaction Inspection</p>
                <h3 id="admin-tx-modal-title" className="font-mono text-base font-bold text-navy-950">{selectedTx.transactionId}</h3>
              </div>
              <button
                type="button"
                aria-label="Close transaction inspection modal"
                onClick={() => setSelectedTx(null)}
                className="text-slate-500 hover:text-navy-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p>
                Beneficiary: <strong>{selectedTx.beneficiaryName}</strong> ({selectedTx.maskedCardRef})
              </p>
              <p>
                Region: <strong>{selectedTx.stateName} / {selectedTx.districtName}</strong>
              </p>
              <p>
                Payment: <strong>{formatPaymentMethodText(selectedTx.paymentMethod)}</strong> ({selectedTx.paymentStatus})
              </p>
              <p>
                Receipt No: <strong className="font-mono">{selectedTx.receiptNumber}</strong>
              </p>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 px-3">Product</th>
                    <th className="py-2 px-3 text-right">Qty</th>
                    <th className="py-2 px-3 text-right">Subsidy</th>
                    <th className="py-2 px-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums font-mono">
                  {selectedTx.items.map((item) => (
                    <tr key={item.productId}>
                      <td className="py-2 px-3 font-sans">{item.productName}</td>
                      <td className="py-2 px-3 text-right">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-2 px-3 text-right text-civic-green-700">₹{item.lineSubsidyTotal.toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-semibold">₹{item.lineTotal.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminPaymentsPanel: React.FC<{
  payments: AdminPaymentMonitorRecord[];
}> = ({ payments }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (methodFilter !== 'all' && p.method !== methodFilter) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        p.gatewayRef.toLowerCase().includes(q) ||
        p.transactionId.toLowerCase().includes(q) ||
        p.maskedHandle.toLowerCase().includes(q) ||
        (p.maskedCardRef || '').toLowerCase().includes(q)
      );
    });
  }, [payments, search, statusFilter, methodFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-auto">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search payment attempts"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search gateway ref, TXN ID, handle..."
              className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs w-full sm:w-64"
            />
          </div>
          <select
            aria-label="Filter payments by method"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="all">All Methods</option>
            <option value="upi">UPI Sandbox</option>
            <option value="card">Card Sandbox</option>
            <option value="netbanking">Net Banking</option>
            <option value="zero_payment">Zero-Payment</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'success', 'failed', 'cancelled', 'pending'] as const).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                statusFilter === st ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-navy-950">Sandbox Payment Gateway Monitoring</h2>
          <span className="font-mono text-xs text-slate-500">{filtered.length} attempt(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Gateway Ref</th>
                <th className="py-3 px-4 font-medium">TXN ID</th>
                <th className="py-3 px-4 font-medium">Method & Handle</th>
                <th className="py-3 px-4 font-medium">State / Card</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Diagnostics / Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const st = formatPaymentStatusText(p.status);
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-semibold text-navy-900">{p.gatewayRef}</td>
                    <td className="py-3 px-4 font-mono text-slate-700">{p.transactionId}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-navy-950">{formatPaymentMethodText(p.method)}</p>
                      <p className="font-mono text-[11px] text-slate-500">{p.maskedHandle}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {p.stateCode || '—'} · {p.maskedCardRef || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold">₹{p.amount.toFixed(2)}</td>
                    <td className={`py-3 px-4 font-semibold ${st.className}`}>{st.label}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {p.failureReason || p.cancellationReason ? (
                        <p className="text-red-700 font-medium">{p.failureReason || p.cancellationReason}</p>
                      ) : (
                        <p className="font-mono text-[11px]">
                          {new Date(p.verifiedAt || p.createdAt).toLocaleString('en-IN')}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No sandbox payment records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 10. COMPLAINT MANAGEMENT                                                   */
/* -------------------------------------------------------------------------- */

export const AdminComplaintsPanel: React.FC<
  CommonProps & { complaints: ComplaintRecord[] }
> = ({ complaints, apiFetch, onSuccess, onError, onRefresh }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all');
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return complaints;
    return complaints.filter((c) => c.status === statusFilter);
  }, [complaints, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-base font-bold text-navy-950">Beneficiary Complaint Management</h2>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'open', 'in_review', 'resolved'] as const).map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                statusFilter === st ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No complaints match this filter.</div>
        ) : (
          filtered.map((c) => {
            const noteValue = notesById[c.id] ?? c.resolutionNotes ?? '';
            return (
              <div key={c.id} className="p-5 space-y-3">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="space-y-1">
                    <p className="font-mono text-xs font-bold text-navy-900">
                      {c.ticketNumber} · {c.category} · {c.stateCode}/{c.districtCode} ·{' '}
                      {new Date(c.createdAt).toLocaleDateString('en-IN')}
                    </p>
                    <p className="text-sm font-semibold text-navy-950">{c.subject}</p>
                    <p className="text-xs text-slate-600">{c.description}</p>
                    <p className="text-[11px] text-slate-500">Submitted by: {c.beneficiaryName}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {(['open', 'in_review', 'resolved'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={async () => {
                          try {
                            await apiFetch(`/api/admin/complaints/${c.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                status: st,
                                resolutionNotes:
                                  noteValue.trim() ||
                                  (st === 'resolved' ? 'Resolved in demonstration admin console.' : 'Under review.'),
                              }),
                            });
                            onSuccess(`Ticket ${c.ticketNumber} updated to ${st.replace('_', ' ')}.`);
                            await onRefresh();
                          } catch (err) {
                            onError(err instanceof Error ? err.message : 'Unable to update complaint.');
                          }
                        }}
                        className={`px-3 py-1.5 rounded text-xs font-semibold capitalize cursor-pointer border whitespace-nowrap ${
                          c.status === st
                            ? 'bg-navy-900 text-white border-navy-900'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Add coordinator resolution notes..."
                    value={noteValue}
                    onChange={(e) => setNotesById((prev) => ({ ...prev, [c.id]: e.target.value }))}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiFetch(`/api/admin/complaints/${c.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: c.status, resolutionNotes: noteValue }),
                        });
                        onSuccess(`Saved resolution notes for ${c.ticketNumber}.`);
                        await onRefresh();
                      } catch (err) {
                        onError(err instanceof Error ? err.message : 'Failed to save note.');
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 11. AUDIT LOGS                                                             */
/* -------------------------------------------------------------------------- */

export const AdminAuditLogsPanel: React.FC<{ auditLogs: AuditLogRecord[] }> = ({ auditLogs }) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'beneficiary' | 'system'>('all');

  const filtered = useMemo(() => {
    return auditLogs.filter((log) => {
      if (roleFilter !== 'all' && log.actorRole !== roleFilter) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        log.action.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        log.targetCollection.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, search, roleFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label="Search audit logs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action code or summary..."
            className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs w-full sm:w-72"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'admin', 'beneficiary', 'system'] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={roleFilter === r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                roleFilter === r ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-navy-950">Administrative & System Audit Trail</h2>
          <span className="font-mono text-xs text-slate-500">{filtered.length} event(s)</span>
        </div>
        <div className="overflow-x-auto max-h-[540px]">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
              <tr>
                <th className="py-3 px-4 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">Actor Role</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Collection</th>
                <th className="py-3 px-4 font-medium">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-4 font-mono uppercase font-semibold text-slate-700">{log.actorRole}</td>
                  <td className="py-2.5 px-4 font-mono font-semibold text-navy-900">{log.action}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-500">{log.targetCollection}</td>
                  <td className="py-2.5 px-4 text-slate-700">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 12. REPORTS (STATE, COMMODITY & PAYMENT BREAKDOWNS + CSV EXPORTS)          */
/* -------------------------------------------------------------------------- */

export const AdminReportsPanel: React.FC<{
  reports: AdminReportsPayload | null;
  states: StateConfigRecord[];
  selectedStateCode: string;
  onSelectStateCode: (code: string) => void;
  transactions: TransactionRecord[];
  payments: AdminPaymentMonitorRecord[];
  inventory: InventoryRecord[];
  products: ProductRecord[];
}> = ({ reports, states, selectedStateCode, onSelectStateCode, transactions, payments, inventory, products }) => {
  if (!reports) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
        Aggregating demonstration state, commodity, and payment reports...
      </div>
    );
  }

  const stateDetail = reports.selectedStateDetail;
  const scopedLabel = stateDetail ? `${stateDetail.stateName} (${stateDetail.stateCode})` : 'All Configured States';

  return (
    <div className="space-y-6">
      {/* State Scope & CSV Downloads Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-navy-950">
              Multi-State Demonstration Analytics &amp; Reports ({scopedLabel})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {reports.demonstrationNotice} Generated {new Date(reports.generatedAt).toLocaleString('en-IN')}.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="admin-report-state" className="text-xs font-semibold text-slate-700 whitespace-nowrap">
              Report Scope:
            </label>
            <select
              id="admin-report-state"
              value={selectedStateCode}
              onChange={(e) => onSelectStateCode(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
            >
              <option value="ALL">All States (National Rollup)</option>
              {states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() =>
              downloadCsvFile(
                'eration-state-breakdown.csv',
                [
                  'StateCode',
                  'StateName',
                  'Active',
                  'Districts',
                  'Beneficiaries',
                  'Verified',
                  'Transactions',
                  'Successful',
                  'Failed',
                  'UnitsDistributed',
                  'SubsidyINR',
                  'RevenueINR',
                  'RemainingStock',
                ],
                reports.byState.map((r) => [
                  r.stateCode,
                  r.stateName,
                  r.active,
                  r.districtsCount,
                  r.beneficiariesCount,
                  r.verifiedCount,
                  r.transactionsCount,
                  r.successCount,
                  r.failedCount,
                  r.totalUnitsDistributed,
                  r.totalSubsidy.toFixed(2),
                  r.totalRevenue.toFixed(2),
                  r.totalStockRemaining,
                ]),
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>All States CSV</span>
          </button>

          {stateDetail && (
            <button
              type="button"
              onClick={() =>
                downloadCsvFile(
                  `eration-state-detail-${stateDetail.stateCode.toLowerCase()}.csv`,
                  [
                    'Section',
                    'Code',
                    'Name',
                    'BeneficiariesOrOrders',
                    'SuccessCount',
                    'UnitsDistributed',
                    'SubsidyINR',
                    'RevenueINR',
                    'StockRemaining',
                  ],
                  [
                    ...stateDetail.byDistrict.map((d) => [
                      'District',
                      d.districtCode,
                      d.districtName,
                      d.beneficiariesCount,
                      d.successCount,
                      d.unitsDistributed,
                      d.totalSubsidy.toFixed(2),
                      d.totalRevenue.toFixed(2),
                      d.totalStockRemaining,
                    ]),
                    ...stateDetail.byCardCategory.map((c) => [
                      'CardCategory',
                      c.categoryCode,
                      c.categoryName,
                      c.beneficiariesCount,
                      c.successCount,
                      c.unitsDistributed,
                      c.totalSubsidy.toFixed(2),
                      c.totalRevenue.toFixed(2),
                      '',
                    ]),
                  ],
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-civic-green-700 text-white text-xs font-semibold hover:bg-civic-green-600 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{stateDetail.stateCode} District &amp; Category CSV</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              downloadCsvFile(
                `eration-commodity-${selectedStateCode.toLowerCase()}.csv`,
                [
                  'SKU',
                  'ProductName',
                  'Unit',
                  'Category',
                  'Active',
                  'UnitsDistributed',
                  'OrdersCount',
                  'SubsidyINR',
                  'RevenueINR',
                  'RemainingStock',
                  'LowStockDistricts',
                ],
                reports.byCommodity.map((r) => [
                  r.sku,
                  r.productName,
                  r.unit,
                  r.category,
                  r.active,
                  r.unitsDistributed,
                  r.ordersCount,
                  r.totalSubsidy.toFixed(2),
                  r.totalRevenue.toFixed(2),
                  r.totalStockRemaining,
                  r.lowStockDistricts,
                ]),
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Commodity CSV ({selectedStateCode})</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCsvFile(
                'eration-payment-ledger.csv',
                ['GatewayRef', 'TransactionID', 'Method', 'MaskedHandle', 'AmountINR', 'Status', 'CreatedAt'],
                payments.map((p) => [
                  p.gatewayRef,
                  p.transactionId,
                  p.method,
                  p.maskedHandle,
                  p.amount.toFixed(2),
                  p.status,
                  p.createdAt,
                ]),
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Payments CSV</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCsvFile(
                `eration-transactions-${selectedStateCode.toLowerCase()}.csv`,
                ['TransactionID', 'Date', 'State', 'District', 'CardCategory', 'Method', 'Status', 'SubsidyINR', 'PaidINR'],
                transactions
                  .filter((t) => selectedStateCode === 'ALL' || t.stateCode === selectedStateCode)
                  .map((t) => [
                    t.transactionId,
                    t.createdAt,
                    t.stateCode,
                    t.districtCode,
                    t.cardCategoryCode,
                    t.paymentMethod,
                    t.paymentStatus,
                    t.totalSubsidy.toFixed(2),
                    t.totalAmount.toFixed(2),
                  ]),
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Transactions CSV ({selectedStateCode})</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCsvFile(
                `eration-inventory-${selectedStateCode.toLowerCase()}.csv`,
                ['StateCode', 'DistrictCode', 'ProductName', 'Unit', 'StockQuantity', 'ReorderLevel', 'UpdatedAt'],
                inventory
                  .filter((inv) => selectedStateCode === 'ALL' || inv.stateCode === selectedStateCode)
                  .map((inv) => [
                    inv.stateCode,
                    inv.districtCode,
                    products.find((p) => p.id === inv.productId)?.name || inv.productId,
                    inv.unit,
                    inv.stockQuantity,
                    inv.reorderLevel,
                    inv.updatedAt,
                  ]),
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Inventory CSV ({selectedStateCode})</span>
          </button>
        </div>
      </div>

      {/* Selected State Deep Dive: District & Card Category Breakdowns */}
      {stateDetail && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="font-display text-sm font-bold text-navy-950">
                {stateDetail.stateName} ({stateDetail.stateCode}) — District Breakdown
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {stateDetail.departmentName} · {stateDetail.distributionCycleLabel}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">District</th>
                    <th className="py-2.5 px-3 font-medium text-right">FPS</th>
                    <th className="py-2.5 px-3 font-medium text-right">Beneficiaries</th>
                    <th className="py-2.5 px-3 font-medium text-right">Units Issued</th>
                    <th className="py-2.5 px-4 font-medium text-right">Stock Left</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stateDetail.byDistrict.map((d) => (
                    <tr key={d.districtCode}>
                      <td className="py-2.5 px-4 font-semibold text-navy-950">
                        {d.districtName} <span className="font-mono text-slate-500">({d.districtCode})</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{d.fairPriceShopsCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{d.beneficiariesCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{d.unitsDistributed}</td>
                      <td className="py-2.5 px-4 text-right font-mono">{d.totalStockRemaining}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="font-display text-sm font-bold text-navy-950">
                {stateDetail.stateName} ({stateDetail.stateCode}) — Card Category Breakdown
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                State-specific entitlement card categories and subsidy utilization
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Category</th>
                    <th className="py-2.5 px-3 font-medium text-right">Beneficiaries</th>
                    <th className="py-2.5 px-3 font-medium text-right">Success Orders</th>
                    <th className="py-2.5 px-3 font-medium text-right">Units Issued</th>
                    <th className="py-2.5 px-4 font-medium text-right">Subsidy ₹</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stateDetail.byCardCategory.map((c) => (
                    <tr key={c.categoryCode}>
                      <td className="py-2.5 px-4">
                        <span className="font-mono font-bold text-navy-950">{c.categoryCode}</span>{' '}
                        <span className="text-slate-600">· {c.categoryName}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{c.beneficiariesCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{c.successCount}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{c.unitsDistributed}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-civic-green-700">₹{c.totalSubsidy.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* State-wise Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-sm font-bold text-navy-950">State-Wise Distribution &amp; Beneficiary Report</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">State</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Beneficiaries (Verified)</th>
                <th className="py-3 px-4 font-medium text-right">Transactions (Success)</th>
                <th className="py-3 px-4 font-medium text-right">Units Issued</th>
                <th className="py-3 px-4 font-medium text-right">Demo Subsidy</th>
                <th className="py-3 px-4 font-medium text-right">Collected ₹</th>
                <th className="py-3 px-4 font-medium text-right">Remaining Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.byState.map((r) => (
                <tr key={r.stateCode} className={r.stateCode === selectedStateCode ? 'bg-slate-50/90' : ''}>
                  <td className="py-3 px-4 font-semibold text-navy-950">
                    <button
                      type="button"
                      onClick={() => onSelectStateCode(r.stateCode)}
                      className="hover:underline cursor-pointer text-left"
                    >
                      {r.stateName} <span className="font-mono text-slate-500">({r.stateCode})</span>
                    </button>
                  </td>
                  <td className="py-3 px-4 font-semibold">
                    <span className={r.active ? 'text-civic-green-700' : 'text-slate-500'}>
                      {r.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    {r.beneficiariesCount} ({r.verifiedCount})
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    {r.transactionsCount} ({r.successCount})
                  </td>
                  <td className="py-3 px-4 text-right font-mono">{r.totalUnitsDistributed}</td>
                  <td className="py-3 px-4 text-right font-mono text-civic-green-700">₹{r.totalSubsidy.toFixed(2)}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold">₹{r.totalRevenue.toFixed(2)}</td>
                  <td className="py-3 px-4 text-right font-mono">{r.totalStockRemaining}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Commodity-wise Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-sm font-bold text-navy-950">
            Commodity-Wise Allocation &amp; Stock Report ({scopedLabel})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">SKU / Commodity</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Orders</th>
                <th className="py-3 px-4 font-medium text-right">Units Issued</th>
                <th className="py-3 px-4 font-medium text-right">Demo Subsidy</th>
                <th className="py-3 px-4 font-medium text-right">Collected ₹</th>
                <th className="py-3 px-4 font-medium text-right">Depot Stock</th>
                <th className="py-3 px-4 font-medium text-right">Low-Stock Depots</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.byCommodity.map((r) => (
                <tr key={r.productId}>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-navy-950">{r.productName}</span>{' '}
                    <span className="font-mono text-slate-500">({r.sku})</span>
                  </td>
                  <td className="py-3 px-4 font-semibold">
                    <span className={r.active ? 'text-civic-green-700' : 'text-slate-500'}>
                      {r.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono">{r.ordersCount}</td>
                  <td className="py-3 px-4 text-right font-mono">
                    {r.unitsDistributed} {r.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-civic-green-700">₹{r.totalSubsidy.toFixed(2)}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold">₹{r.totalRevenue.toFixed(2)}</td>
                  <td className="py-3 px-4 text-right font-mono">
                    {r.totalStockRemaining} {r.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    <span className={r.lowStockDistricts > 0 ? 'text-red-700 font-semibold' : 'text-slate-600'}>
                      {r.lowStockDistricts}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Method Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-sm font-bold text-navy-950">
            Payment Sandbox Method &amp; Outcome Breakdown ({scopedLabel})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Payment Method</th>
                <th className="py-3 px-4 font-medium text-right">Total Attempts</th>
                <th className="py-3 px-4 font-medium text-right">Success</th>
                <th className="py-3 px-4 font-medium text-right">Failed</th>
                <th className="py-3 px-4 font-medium text-right">Cancelled</th>
                <th className="py-3 px-4 font-medium text-right">Pending</th>
                <th className="py-3 px-4 font-medium text-right">Settled Amount ₹</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.byPaymentMethod.map((r) => (
                <tr key={r.method}>
                  <td className="py-3 px-4 font-semibold text-navy-950">{formatPaymentMethodText(r.method)}</td>
                  <td className="py-3 px-4 text-right font-mono">{r.attemptsCount}</td>
                  <td className="py-3 px-4 text-right font-mono text-civic-green-700 font-semibold">{r.successCount}</td>
                  <td className="py-3 px-4 text-right font-mono text-red-700">{r.failedCount}</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-600">{r.cancelledCount}</td>
                  <td className="py-3 px-4 text-right font-mono text-amber-700">{r.pendingCount}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-navy-950">
                    ₹{r.settledAmount.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
