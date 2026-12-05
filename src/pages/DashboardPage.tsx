import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Download,
  FileText,
  HelpCircle,
  History,
  Plus,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import type {
  BeneficiaryRecord,
  CardCategoryConfig,
  ComputedEntitlementItem,
  DistrictRecord,
  EligibilitySummary,
  PaymentStatus,
  RationCardRecord,
  StateConfigRecord,
  TransactionRecord,
} from '../../shared/types.ts';
import { useApp } from '../context/AppContext.tsx';
import { generateDemonstrationReceiptPdf } from '../utils/pdfReceipt.ts';

interface DashboardPayload {
  billingMonth: string;
  beneficiary: BeneficiaryRecord;
  rationCard?: RationCardRecord | null;
  state: StateConfigRecord;
  district: DistrictRecord;
  cardCategory?: CardCategoryConfig | null;
  entitlements: ComputedEntitlementItem[];
  availableProducts?: ComputedEntitlementItem[];
  eligibility?: EligibilitySummary;
  recentTransactions: TransactionRecord[];
  totalTransactionsCount?: number;
  receiptsCount?: number;
  notifications: { id: string; severity: string; title: string; message: string }[];
}

function getPaymentStatusDisplay(status: PaymentStatus): { label: string; className: string } {
  switch (status) {
    case 'success':
      return { label: 'Paid (Success)', className: 'text-civic-green-700' };
    case 'failed':
      return { label: 'Failed', className: 'text-red-700' };
    case 'cancelled':
      return { label: 'Cancelled', className: 'text-slate-600' };
    default:
      return { label: 'Pending', className: 'text-amber-700' };
  }
}

export const DashboardPage: React.FC = () => {
  const { user, navigate, apiFetch, setLastTransaction, cart, setItemQuantity, centralConfig } = useApp();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'beneficiary') {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    apiFetch<DashboardPayload>('/api/beneficiary/dashboard')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, apiFetch]);

  const handleDownloadPdf = async (tx: TransactionRecord) => {
    setDownloadingId(tx.transactionId);
    try {
      await generateDemonstrationReceiptPdf(tx);
    } finally {
      setDownloadingId(null);
    }
  };

  if (!user || user.role !== 'beneficiary') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-950">Beneficiary Dashboard</h1>
        <p className="text-sm text-slate-600">
          Sign in with your beneficiary account or launch the Tamil Nadu sandbox session to view entitlements and orders.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('login')}
            className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold cursor-pointer"
          >
            Beneficiary Sign In
          </button>
          <button
            type="button"
            onClick={() => navigate('register')}
            className="px-5 py-2.5 rounded-lg border border-slate-300 text-navy-900 text-sm font-semibold cursor-pointer"
          >
            Register Account
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error || 'Dashboard data unavailable.'}
        </div>
      </div>
    );
  }

  const {
    beneficiary,
    state,
    district,
    cardCategory,
    entitlements,
    availableProducts: payloadAvailableProducts,
    eligibility,
    recentTransactions,
    totalTransactionsCount,
    receiptsCount,
    notifications,
    billingMonth,
  } = data;

  const totalRemaining = Number(entitlements.reduce((sum, e) => sum + e.remainingQuantity, 0).toFixed(2));
  const totalClaimed = Number(entitlements.reduce((sum, e) => sum + e.claimedThisMonth, 0).toFixed(2));
  const totalQuota = Number(entitlements.reduce((sum, e) => sum + e.monthlyEligibleQuantity, 0).toFixed(2));
  const availableProducts =
    payloadAvailableProducts ?? entitlements.filter((item) => item.inStock && item.remainingQuantity > 0);
  const totalCartItems = Number(cart.reduce((sum, item) => sum + item.quantity, 0).toFixed(2));
  const requiresVerification = centralConfig?.requireIdentityVerificationBeforeOrder !== false;

  const eligibilityToneClass =
    eligibility?.status === 'eligible'
      ? 'text-civic-green-700'
      : eligibility?.status === 'partially_claimed'
        ? 'text-sky-800'
        : eligibility?.status === 'fully_claimed'
          ? 'text-slate-700'
          : eligibility?.status === 'verification_required'
            ? 'text-amber-800'
            : 'text-red-700';

  const verificationLabel =
    beneficiary.verificationStatus === 'verified'
      ? 'Verified (Demonstration)'
      : beneficiary.verificationStatus === 'pending'
        ? 'Verification Pending'
        : 'Not Verified';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* 1. Welcome Banner & Profile Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500">
            Beneficiary Workspace · Billing Cycle <span className="font-mono">{billingMonth}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950">
            Welcome back, {beneficiary.fullName}
          </h1>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
            <span>
              Ration Card Ref: <strong className="font-mono text-navy-950">{beneficiary.maskedCardRef}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              State & District:{' '}
              <strong className="text-navy-950">
                {state?.name || beneficiary.stateCode}, {district?.name || beneficiary.districtCode}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Category: <strong className="font-mono text-navy-950">{beneficiary.cardCategoryCode}</strong>
              {cardCategory ? ` (${cardCategory.name})` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Family Size: {beneficiary.familySize}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {beneficiary.verificationStatus === 'verified' ? (
            <button
              type="button"
              onClick={() => navigate('verify-identity')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-civic-green-50 border border-civic-green-700/30 text-xs font-semibold text-civic-green-700 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {verificationLabel}
                {beneficiary.verifiedAt
                  ? ` · ${new Date(beneficiary.verifiedAt).toLocaleDateString('en-IN')}`
                  : ''}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('verify-identity')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
            >
              <AlertCircle className="w-4 h-4 text-saffron-600" />
              <span>Complete Verification ({beneficiary.verificationStatus})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate(totalCartItems > 0 ? 'cart' : 'catalogue')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{totalCartItems > 0 ? `Review Ration Cart (${cart.length})` : 'Order Monthly Ration'}</span>
          </button>
        </div>
      </div>

      {/* 2. Key Metrics Strip (Card Ref, State/District, Verification, Monthly Eligibility & Remaining Quota) */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5 space-y-1">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Ration Card & Region</p>
          <p className="font-mono text-base font-bold text-navy-950">{beneficiary.maskedCardRef}</p>
          <p className="text-xs text-slate-600">
            {state?.name || beneficiary.stateCode} · {district?.name || beneficiary.districtCode}
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Verification Status</p>
          <p
            className={`text-base font-bold flex items-center gap-1.5 ${
              beneficiary.verificationStatus === 'verified' ? 'text-civic-green-700' : 'text-amber-700'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{verificationLabel}</span>
          </p>
          <p className="text-xs text-slate-600">
            {beneficiary.verifiedAt
              ? `Updated ${new Date(beneficiary.verifiedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`
              : 'Simulated card & OTP check pending'}
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Monthly Eligibility</p>
          <p className={`text-base font-bold ${eligibilityToneClass}`}>
            {eligibility?.badgeLabel || 'Entitlement Configured'}
          </p>
          <p className="text-xs text-slate-600">
            {eligibility
              ? `${eligibility.eligibleProductsCount} eligible products · Cycle ${billingMonth}`
              : `${entitlements.length} configured rules`}
          </p>
        </div>

        <div className="p-5 space-y-1">
          <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Remaining Entitlement</p>
          <p className="font-mono text-xl font-bold text-navy-950 tabular-nums">
            {totalRemaining.toFixed(1)} <span className="text-xs font-normal text-slate-500">units left</span>
          </p>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            {totalClaimed.toFixed(1)} claimed / {totalQuota.toFixed(1)} allocated · {receiptsCount ?? 0} receipts
          </p>
        </div>
      </div>

      {/* 3. Account Notices & Quick Services */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-navy-900" />
            <h2 className="font-display text-base font-bold text-navy-950">Account Notices</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div key={n.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-navy-950">{n.title}</p>
                <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-navy-950">Quick Beneficiary Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate('catalogue')}
              className="p-3.5 rounded-lg border border-slate-200 hover:border-navy-900 text-left transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-navy-900 mb-1.5" />
              <p className="text-xs font-semibold text-navy-950">Ration Catalogue</p>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">{availableProducts.length} available</p>
            </button>
            <button
              type="button"
              onClick={() => navigate('verify-identity')}
              className="p-3.5 rounded-lg border border-slate-200 hover:border-navy-900 text-left transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-navy-900 mb-1.5" />
              <p className="text-xs font-semibold text-navy-950">Identity Check</p>
              <p className="text-[11px] text-slate-500 mt-0.5 capitalize">{beneficiary.verificationStatus}</p>
            </button>
            <button
              type="button"
              onClick={() => navigate('history')}
              className="p-3.5 rounded-lg border border-slate-200 hover:border-navy-900 text-left transition-colors cursor-pointer"
            >
              <History className="w-4 h-4 text-navy-900 mb-1.5" />
              <p className="text-xs font-semibold text-navy-950">Transaction History</p>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {totalTransactionsCount ?? recentTransactions.length} total record(s)
              </p>
            </button>
            <button
              type="button"
              onClick={() => navigate('support')}
              className="p-3.5 rounded-lg border border-slate-200 hover:border-navy-900 text-left transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-navy-900 mb-1.5" />
              <p className="text-xs font-semibold text-navy-950">Help & Support</p>
              <p className="text-[11px] text-slate-500 mt-0.5">File grievance</p>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Monthly Eligibility & Remaining Product Quantities Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-base font-bold text-navy-950">
                Monthly Entitlement & Remaining Product Quantities ({billingMonth})
              </h2>
              {eligibility && (
                <span className={`px-2.5 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-[11px] font-semibold ${eligibilityToneClass}`}>
                  {eligibility.badgeLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {cardCategory ? `${cardCategory.name} (${cardCategory.code}) · ` : ''}
              Allocated: <span className="font-mono tabular-nums">{totalQuota}</span> · Claimed:{' '}
              <span className="font-mono font-semibold text-slate-700 tabular-nums">{totalClaimed}</span> · Remaining:{' '}
              <span className="font-mono font-semibold text-navy-950 tabular-nums">{totalRemaining}</span> units
            </p>
            {eligibility && <p className="text-[11px] text-slate-500">{eligibility.reason}</p>}
          </div>
          <button
            type="button"
            onClick={() => navigate('catalogue')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:underline cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Open Ration Catalogue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-6 font-medium">Commodity</th>
                <th className="py-3 px-4 font-medium text-right">Monthly Quota</th>
                <th className="py-3 px-4 font-medium text-right">Claimed</th>
                <th className="py-3 px-4 font-medium text-right">Remaining Qty</th>
                <th className="py-3 px-4 font-medium text-right">District Stock</th>
                <th className="py-3 px-4 font-medium text-right">Demo Subsidy</th>
                <th className="py-3 px-6 font-medium text-right">Demo Net Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {entitlements.map((item) => (
                <tr key={item.productId} className="hover:bg-slate-50">
                  <td className="py-3 px-6 font-medium text-navy-950">{item.productName}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-700">
                    {item.monthlyEligibleQuantity} {item.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-600">
                    {item.claimedThisMonth} {item.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-navy-950">
                    {item.remainingQuantity} {item.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs">
                    <span className={item.inStock ? 'text-slate-700' : 'text-red-700 font-semibold'}>
                      {item.inStock ? `${item.districtStock} ${item.unit}` : 'Out of Stock'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-civic-green-700">
                    ₹{item.subsidyAmount.toFixed(2)}/{item.unit}
                  </td>
                  <td className="py-3 px-6 text-right font-mono text-xs font-semibold text-navy-950">
                    {item.beneficiaryPrice === 0 ? 'FREE (₹0.00)' : `₹${item.beneficiaryPrice.toFixed(2)}/${item.unit}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Available Ration Products Grid */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-navy-950">
              Available Ration Products in {district?.name || beneficiary.districtCode}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Active demonstration commodities currently in stock with remaining monthly eligibility for your card.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('catalogue')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:underline cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Browse Full Catalogue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {availableProducts.length === 0 ? (
          <div className="p-6 rounded-lg bg-slate-50 border border-slate-200 text-center text-sm text-slate-600">
            All eligible products for {billingMonth} are either fully claimed or currently out of district stock.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableProducts.map((item) => {
              const inCart = cart.find((c) => c.productId === item.productId);
              const maxCanOrder = Math.min(item.remainingQuantity, item.districtStock);
              const defaultQty = item.allowPartialQuantity ? Math.min(1, maxCanOrder) : maxCanOrder;

              return (
                <div
                  key={item.productId}
                  className="border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-50"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                        {item.sku} · {item.category}
                      </p>
                      <h3 className="text-sm font-bold text-navy-950 leading-snug">{item.productName}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-end justify-between gap-2 tabular-nums">
                    <div className="space-y-0.5 text-xs">
                      <p className="text-slate-600">
                        Remaining:{' '}
                        <strong className="font-mono text-navy-950">
                          {item.remainingQuantity} {item.unit}
                        </strong>
                      </p>
                      <p className="font-mono font-bold text-navy-950">
                        {item.beneficiaryPrice === 0 ? (
                          <span className="text-civic-green-700">FREE (₹0.00)</span>
                        ) : (
                          <span>
                            ₹{item.beneficiaryPrice.toFixed(2)}/{item.unit}
                          </span>
                        )}
                      </p>
                    </div>

                    {inCart ? (
                      <button
                        type="button"
                        onClick={() => navigate('cart')}
                        className="px-3 py-1.5 rounded-lg bg-civic-green-50 border border-civic-green-700/30 text-xs font-semibold text-civic-green-700 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                      >
                        In Cart ({inCart.quantity} {item.unit})
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={(requiresVerification && beneficiary.verificationStatus !== 'verified') || maxCanOrder <= 0}
                        onClick={() => {
                          setItemQuantity(item.productId, defaultQty);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add {defaultQty} {item.unit}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. Recent Transactions, Payment Status & Receipt Download */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-navy-950">Recent Demonstration Transactions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing your latest account-scoped orders, payment outcomes, and issued A4 PDF receipts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('history')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>View Full History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">No transactions recorded yet for your account.</p>
            <button
              type="button"
              onClick={() => navigate('catalogue')}
              className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer"
            >
              Claim First Monthly Allocation
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-6 font-medium">Transaction ID</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Products & Purchased Quantities</th>
                  <th className="py-3 px-4 font-medium text-right">Total Amount</th>
                  <th className="py-3 px-4 font-medium">Payment Status</th>
                  <th className="py-3 px-6 font-medium text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {recentTransactions.map((tx) => {
                  const statusUi = getPaymentStatusDisplay(tx.paymentStatus);
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50">
                      <td className="py-3 px-6 font-mono text-xs font-semibold text-navy-900">
                        <button
                          type="button"
                          onClick={() => {
                            setLastTransaction(tx);
                            navigate('confirmation');
                          }}
                          className="hover:underline cursor-pointer"
                        >
                          {tx.transactionId}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {tx.items.map((i) => `${i.productName} (${i.quantity} ${i.unit})`).join(', ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-navy-950">
                        ₹{tx.totalAmount.toFixed(2)}
                      </td>
                      <td className={`py-3 px-4 text-xs font-semibold ${statusUi.className}`}>
                        {statusUi.label}
                      </td>
                      <td className="py-3 px-6 text-right">
                        {tx.paymentStatus === 'success' ? (
                          <div className="inline-flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setLastTransaction(tx);
                                navigate('confirmation');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:underline cursor-pointer whitespace-nowrap"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              disabled={downloadingId === tx.transactionId}
                              onClick={() => void handleDownloadPdf(tx)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:underline cursor-pointer whitespace-nowrap disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{downloadingId === tx.transactionId ? 'Preparing...' : 'PDF'}</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Not Issued</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
