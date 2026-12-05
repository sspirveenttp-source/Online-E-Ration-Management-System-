import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Boxes,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  Globe,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquareWarning,
  Package,
  Receipt,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import type {
  AuditLogRecord,
  BeneficiaryRecord,
  CentralConfigRecord,
  ComplaintRecord,
  DistrictRecord,
  EntitlementRuleRecord,
  InventoryRecord,
  LanguageConfigRecord,
  ProductRecord,
  RationCardRecord,
  StateConfigRecord,
  StateNotificationRecord,
  StateProductCatalogRecord,
  TransactionRecord,
} from '../../shared/types.ts';
import {
  AdminCentralAndLanguagePanel,
  AdminDistrictsPanel,
  AdminEntitlementsPanel,
  AdminNotificationsPanel,
  AdminProductsPanel,
  AdminStateCatalogPanel,
  AdminStatesPanel,
  AdminStockPanel,
} from '../components/admin/AdminConfigPanels.tsx';
import {
  AdminAuditLogsPanel,
  AdminBeneficiariesPanel,
  AdminComplaintsPanel,
  AdminOverviewPanel,
  AdminPaymentsPanel,
  AdminRationCardsPanel,
  AdminReportsPanel,
  AdminTransactionsPanel,
} from '../components/admin/AdminOperationsPanels.tsx';
import type {
  AdminModuleId,
  AdminOverviewStats,
  AdminPaymentMonitorRecord,
  AdminReportsPayload,
} from '../components/admin/adminTypes.ts';
import { ERationLogo } from '../components/ERationLogo.tsx';
import { type AuthUserSummary, useApp } from '../context/AppContext.tsx';

interface SidebarItem {
  id: AdminModuleId;
  label: string;
  group: string;
  icon: React.FC<{ className?: string }>;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { id: 'overview', label: 'Overview', group: 'Workspace', icon: LayoutDashboard },
  { id: 'central', label: 'Central & Languages', group: 'Workspace', icon: Globe },
  { id: 'beneficiaries', label: 'Beneficiaries', group: 'Citizen & Cards', icon: Users },
  { id: 'cards', label: 'Ration Cards', group: 'Citizen & Cards', icon: CreditCard },
  { id: 'states', label: 'States & Categories', group: 'Geography & Rules', icon: MapIcon },
  { id: 'districts', label: 'Districts', group: 'Geography & Rules', icon: MapPin },
  { id: 'products', label: 'Products', group: 'Geography & Rules', icon: Package },
  { id: 'state-catalogs', label: 'State Catalogues', group: 'Geography & Rules', icon: Package },
  { id: 'entitlements', label: 'Entitlement Rules', group: 'Geography & Rules', icon: SlidersHorizontal },
  { id: 'stock', label: 'Stock Management', group: 'Supply & Orders', icon: Boxes },
  { id: 'transactions', label: 'Transactions', group: 'Supply & Orders', icon: Receipt },
  { id: 'payments', label: 'Payment Monitor', group: 'Supply & Orders', icon: FileSpreadsheet },
  { id: 'notifications', label: 'State Notices', group: 'Governance', icon: Bell },
  { id: 'complaints', label: 'Complaints', group: 'Governance', icon: MessageSquareWarning },
  { id: 'audit', label: 'Audit Logs', group: 'Governance', icon: ClipboardList },
  { id: 'reports', label: 'Reports & CSV', group: 'Governance', icon: BarChart3 },
];

export const AdminPage: React.FC = () => {
  const { user, setSession, logout, navigate, apiFetch, refreshConfig } = useApp();

  // Admin auth status
  const [statusLoading, setStatusLoading] = useState(true);
  const [adminStatus, setAdminStatus] = useState<{ configuredViaEnv: boolean; claimed: boolean }>({
    configuredViaEnv: false,
    claimed: false,
  });
  const [claimName, setClaimName] = useState('Demo State Coordinator');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Admin workspace state
  const [activeModule, setActiveModule] = useState<AdminModuleId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [beneficiaries, setBeneficiaries] = useState<BeneficiaryRecord[]>([]);
  const [rationCards, setRationCards] = useState<RationCardRecord[]>([]);
  const [states, setStates] = useState<StateConfigRecord[]>([]);
  const [districts, setDistricts] = useState<DistrictRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [rules, setRules] = useState<EntitlementRuleRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [payments, setPayments] = useState<AdminPaymentMonitorRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [reports, setReports] = useState<AdminReportsPayload | null>(null);
  const [centralConfig, setCentralConfig] = useState<CentralConfigRecord | null>(null);
  const [languageConfigs, setLanguageConfigs] = useState<LanguageConfigRecord[]>([]);
  const [stateCatalogs, setStateCatalogs] = useState<StateProductCatalogRecord[]>([]);
  const [stateNotifications, setStateNotifications] = useState<StateNotificationRecord[]>([]);
  const [selectedReportState, setSelectedReportState] = useState('TN');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetch('/api/auth/admin/status')
      .then((r) => r.json())
      .then((d) => setAdminStatus(d))
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, []);

  const loadAdminData = useCallback(
    async (reportStateOverride?: string) => {
      if (!user || user.role !== 'admin') return;
      const reportScope = reportStateOverride ?? selectedReportState;
      setRefreshing(true);
      try {
        const [ov, ben, rc, st, pr, rl, inv, tx, pay, cmp, aud, rep, cen, cat, notif] = await Promise.all([
          apiFetch<{ stats: AdminOverviewStats }>('/api/admin/overview'),
          apiFetch<{ beneficiaries: BeneficiaryRecord[] }>('/api/admin/beneficiaries'),
          apiFetch<{ rationCards: RationCardRecord[] }>('/api/admin/ration-cards'),
          apiFetch<{ states: StateConfigRecord[]; districts: DistrictRecord[] }>('/api/admin/states'),
          apiFetch<{ products: ProductRecord[] }>('/api/admin/products'),
          apiFetch<{ entitlementRules: EntitlementRuleRecord[] }>('/api/admin/entitlement-rules'),
          apiFetch<{ inventory: InventoryRecord[] }>('/api/admin/inventory'),
          apiFetch<{ transactions: TransactionRecord[] }>('/api/admin/transactions'),
          apiFetch<{ payments: AdminPaymentMonitorRecord[] }>('/api/admin/payments'),
          apiFetch<{ complaints: ComplaintRecord[] }>('/api/admin/complaints'),
          apiFetch<{ auditLogs: AuditLogRecord[] }>('/api/admin/audit-logs'),
          apiFetch<AdminReportsPayload>(`/api/admin/reports?stateCode=${encodeURIComponent(reportScope)}`),
          apiFetch<{ centralConfig: CentralConfigRecord; languageConfigs: LanguageConfigRecord[] }>(
            '/api/admin/central-config',
          ),
          apiFetch<{ stateCatalogs: StateProductCatalogRecord[] }>('/api/admin/state-catalogs'),
          apiFetch<{ stateNotifications: StateNotificationRecord[] }>('/api/admin/notifications'),
        ]);
        setOverview(ov.stats);
        setBeneficiaries(ben.beneficiaries);
        setRationCards(rc.rationCards);
        setStates(st.states);
        setDistricts(st.districts);
        setProducts(pr.products);
        setRules(rl.entitlementRules);
        setInventory(inv.inventory);
        setTransactions(tx.transactions);
        setPayments(pay.payments);
        setComplaints(cmp.complaints);
        setAuditLogs(aud.auditLogs);
        setReports(rep);
        setCentralConfig(cen.centralConfig);
        setLanguageConfigs(cen.languageConfigs);
        setStateCatalogs(cat.stateCatalogs);
        setStateNotifications(notif.stateNotifications);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Unable to load administration datasets.');
      } finally {
        setRefreshing(false);
      }
    },
    [user, apiFetch, selectedReportState],
  );

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadAdminData();
    }
  }, [user, loadAdminData]);

  const handleRefreshAll = async () => {
    await Promise.all([loadAdminData(), refreshConfig()]);
  };

  const handleSelectReportState = async (code: string) => {
    setSelectedReportState(code);
    try {
      const rep = await apiFetch<AdminReportsPayload>(`/api/admin/reports?stateCode=${encodeURIComponent(code)}`);
      setReports(rep);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to load state-scoped report.');
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const data = await apiFetch<{ token: string; user: AuthUserSummary }>('/api/auth/admin/claim', {
        method: 'POST',
        body: JSON.stringify({ fullName: claimName.trim(), password: adminPassword }),
      });
      setSession(data.token, data.user, null);
      setAdminStatus({ configuredViaEnv: false, claimed: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin setup failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const data = await apiFetch<{ token: string; user: AuthUserSummary }>('/api/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password: adminPassword }),
      });
      setSession(data.token, data.user, null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin sign in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* ROLE-BASED ACCESS GUARD: BLOCK SIGNED-IN BENEFICIARIES                   */
  /* ------------------------------------------------------------------------ */

  if (user && user.role !== 'admin') {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ERationLogo className="w-8 h-8" />
            <div>
              <p className="font-display text-sm font-bold text-navy-950">e-Ration India · Demonstration Admin</p>
              <p className="text-[11px] text-slate-500">Independent prototype administration portal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Public Portal</span>
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-8 text-center space-y-4">
            <Lock className="w-9 h-9 text-navy-900 mx-auto" />
            <h1 className="font-display text-2xl font-bold text-navy-950">Administrator Access Required</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Beneficiary accounts cannot access the demonstration administration dashboard or admin APIs. Sign out of your beneficiary session before signing in as an administrator.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
              >
                Go to Beneficiary Dashboard
              </button>
              <button
                type="button"
                onClick={logout}
                className="px-4 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer"
              >
                Sign Out Beneficiary
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* UNAUTHENTICATED ADMIN SIGN-IN / FIRST-RUN SETUP SCREEN                   */
  /* ------------------------------------------------------------------------ */

  if (!user) {
    const needsFirstRunClaim = !statusLoading && !adminStatus.configuredViaEnv && !adminStatus.claimed;
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ERationLogo className="w-9 h-9" />
            <div>
              <p className="font-display text-sm font-bold text-navy-950">e-Ration India Administration Portal</p>
              <p className="text-[11px] text-slate-500">
                Demonstration administration system — not an authorized government control panel
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Public Portal</span>
          </button>
        </div>

        <div className="max-w-lg mx-auto w-full px-4 sm:px-6 py-12">
          <div className="mb-6">
            <p className="text-xs font-semibold text-saffron-600">ROLE-RESTRICTED DEMONSTRATION GOVERNANCE</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950 mt-1">
              {needsFirstRunClaim ? 'Initialize Demonstration Admin Access' : 'Administrator Sign In'}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Dedicated administrative authentication separated from citizen beneficiary login and real public distribution systems.
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3 text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-saffron-600" />
            <p>
              Independent prototype administration system only. It does not connect to any official government civil-supplies server or authorize real ration allocations.
            </p>
          </div>

          {statusLoading ? (
            <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ) : needsFirstRunClaim ? (
            <form onSubmit={handleClaimAdmin} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              {authError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{authError}</div>
              )}
              <p className="text-xs text-slate-600">
                First-run setup: Set a demonstration administrator passcode (hashed server-side) to claim access to the control panel.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Coordinator Display Name</label>
                <input
                  type="text"
                  required
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">New Admin Passcode (min 8 characters)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{authSubmitting ? 'Initializing...' : 'Claim & Open Admin Dashboard'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              {authError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{authError}</div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Administrator Passcode</label>
                <input
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>{authSubmitting ? 'Authenticating...' : 'Sign In to Admin Dashboard'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* AUTHENTICATED DEDICATED ADMIN SIDEBAR WORKSPACE                          */
  /* ------------------------------------------------------------------------ */

  const groups = Array.from(new Set(SIDEBAR_ITEMS.map((item) => item.group)));
  const currentMeta = SIDEBAR_ITEMS.find((i) => i.id === activeModule) || SIDEBAR_ITEMS[0];

  const handleSelectModule = (id: AdminModuleId) => {
    setActiveModule(id);
    setSidebarOpen(false);
    setActionMessage('');
    setActionError('');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-navy-950 text-slate-200">
      <div className="px-5 py-4 border-b border-navy-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <ERationLogo className="w-8 h-8 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white truncate">e-Ration India</p>
            <p className="text-[11px] text-slate-400 truncate">Admin Demonstration</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded text-slate-400 hover:text-white cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Administration sections">
        {groups.map((group) => (
          <div key={group} className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {group}
            </p>
            {SIDEBAR_ITEMS.filter((item) => item.group === group).map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectModule(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-navy-950 font-semibold'
                      : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-navy-800 space-y-2">
        <p className="text-[11px] text-slate-400 leading-snug">
          Signed in as <strong className="text-white">{user.fullName}</strong>
        </p>
        <p className="text-[10px] text-slate-400 leading-snug">
          Prototype governance console · Fictional sample records only.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Explicit Non-Official Demonstration Admin Notice */}
        <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">
            Demonstration Administration System — Not an Authorized Government Control Panel. Changes affect demonstration prototype rules only.
          </span>
          <span className="font-mono text-[11px] text-amber-900">RBAC: Admin Session</span>
        </div>

        {/* Contextual Top Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              aria-label="Open admin menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500">
                Administration Console / {currentMeta.group}
              </p>
              <h1 className="font-display text-lg sm:text-xl font-bold text-navy-950 truncate">
                {currentMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Public Portal</span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {actionMessage && (
            <div className="p-3.5 rounded-lg bg-civic-green-50 border border-civic-green-700/30 text-xs font-medium text-civic-green-700">
              {actionMessage}
            </div>
          )}
          {actionError && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {actionError}
            </div>
          )}

          {activeModule === 'overview' && overview && (
            <AdminOverviewPanel
              stats={overview}
              transactions={transactions}
              payments={payments}
              inventory={inventory}
              products={products}
              complaints={complaints}
              onNavigateModule={handleSelectModule}
            />
          )}

          {activeModule === 'central' && (
            <AdminCentralAndLanguagePanel
              centralConfig={centralConfig}
              languageConfigs={languageConfigs}
              states={states}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'beneficiaries' && (
            <AdminBeneficiariesPanel
              beneficiaries={beneficiaries}
              states={states}
              districts={districts}
              maxFamilySize={centralConfig?.maxFamilySizeLimit ?? 15}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'cards' && (
            <AdminRationCardsPanel
              rationCards={rationCards}
              states={states}
              districts={districts}
              maxFamilySize={centralConfig?.maxFamilySizeLimit ?? 15}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'states' && (
            <AdminStatesPanel
              states={states}
              districts={districts}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'districts' && (
            <AdminDistrictsPanel
              states={states}
              districts={districts}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'products' && (
            <AdminProductsPanel
              products={products}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'state-catalogs' && (
            <AdminStateCatalogPanel
              states={states}
              products={products}
              stateCatalogs={stateCatalogs}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'entitlements' && (
            <AdminEntitlementsPanel
              states={states}
              products={products}
              rules={rules}
              stateCatalogs={stateCatalogs}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'stock' && (
            <AdminStockPanel
              inventory={inventory}
              states={states}
              districts={districts}
              products={products}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'transactions' && (
            <AdminTransactionsPanel transactions={transactions} states={states} />
          )}

          {activeModule === 'payments' && <AdminPaymentsPanel payments={payments} />}

          {activeModule === 'notifications' && (
            <AdminNotificationsPanel
              states={states}
              districts={districts}
              notifications={stateNotifications}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'complaints' && (
            <AdminComplaintsPanel
              complaints={complaints}
              apiFetch={apiFetch}
              onSuccess={(m) => {
                setActionError('');
                setActionMessage(m);
              }}
              onError={(m) => {
                setActionMessage('');
                setActionError(m);
              }}
              onRefresh={handleRefreshAll}
            />
          )}

          {activeModule === 'audit' && <AdminAuditLogsPanel auditLogs={auditLogs} />}

          {activeModule === 'reports' && (
            <AdminReportsPanel
              reports={reports}
              states={states}
              selectedStateCode={selectedReportState}
              onSelectStateCode={(code) => void handleSelectReportState(code)}
              transactions={transactions}
              payments={payments}
              inventory={inventory}
              products={products}
            />
          )}
        </div>
      </div>
    </div>
  );
};
