import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  CreditCard,
  Landmark,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import type {
  BeneficiaryRecord,
  CardCategoryConfig,
  ComputedEntitlementItem,
  DistrictRecord,
  PaymentMethod,
  ReceiptRecord,
  StateConfigRecord,
  TransactionRecord,
} from '../../shared/types.ts';
import { useApp } from '../context/AppContext.tsx';

interface EntitlementsDetailsResponse {
  billingMonth: string;
  beneficiary: BeneficiaryRecord;
  state: StateConfigRecord;
  district: DistrictRecord;
  cardCategory: CardCategoryConfig | null;
  entitlements: ComputedEntitlementItem[];
}

interface InitiatedPaymentSession {
  paymentId: string;
  gatewayRef: string;
  transactionId: string;
  orderNumber: string;
  gatewayToken: string;
  amount: number;
  totalBasePrice: number;
  totalSubsidy: number;
  totalQuantity: number;
  method: 'upi' | 'card' | 'netbanking';
  maskedHandle: string;
  status: 'pending';
  expiresAt: string;
  transaction: TransactionRecord;
}

type GatewayFlowStage = 'select' | 'initiated' | 'failed' | 'cancelled';

const PRESET_UPI_HANDLES = [
  { label: 'beneficiary@demo-upi (Default Sandbox VPA)', value: 'beneficiary@demo-upi' },
  { label: 'citizen.tn@demo-upi (Alternate Sandbox VPA)', value: 'citizen.tn@demo-upi' },
];

const SANDBOX_CARD_TOKENS = [
  { label: 'DEMO-RUPAY-4012 (Pre-Configured Test Token)', value: 'DEMO-RUPAY-4012' },
  { label: 'DEMO-VISA-0001 (Pre-Configured Test Token)', value: 'DEMO-VISA-0001' },
  { label: 'DEMO-MASTERCARD-8890 (Pre-Configured Test Token)', value: 'DEMO-MASTERCARD-8890' },
];

const DEMO_BANKS = [
  { label: 'State Demo Bank (Sandbox)', value: 'State Demo Bank' },
  { label: 'Indian Civic Demo Bank (Sandbox)', value: 'Indian Civic Demo Bank' },
  { label: 'National Prototype Bank (Sandbox)', value: 'National Prototype Bank' },
];

export const PaymentPage: React.FC = () => {
  const { user, token, beneficiary, cart, clearCart, setLastTransaction, navigate, apiFetch, states, districts, centralConfig } = useApp();

  const [details, setDetails] = useState<EntitlementsDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [method, setMethod] = useState<Exclude<PaymentMethod, 'zero_payment'>>('upi');
  const [upiHandle, setUpiHandle] = useState('beneficiary@demo-upi');
  const [sandboxCardToken, setSandboxCardToken] = useState('DEMO-RUPAY-4012');
  const [demoBank, setDemoBank] = useState('State Demo Bank');

  const [stage, setStage] = useState<GatewayFlowStage>('select');
  const [initiatedSession, setInitiatedSession] = useState<InitiatedPaymentSession | null>(null);
  const [settledOutcomeTx, setSettledOutcomeTx] = useState<TransactionRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'beneficiary') {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    apiFetch<EntitlementsDetailsResponse>('/api/beneficiary/entitlements')
      .then((res) => {
        if (active) setDetails(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load payment details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, apiFetch]);

  const entitlements = details?.entitlements || [];

  const summary = useMemo(() => {
    let totalBase = 0;
    let totalPayable = 0;
    let totalSubsidy = 0;
    let totalUnits = 0;
    const lines = cart
      .map((c) => {
        const ent = entitlements.find((e) => e.productId === c.productId);
        if (!ent || c.quantity <= 0) return null;
        const base = Number((c.quantity * ent.baseMarketPrice).toFixed(2));
        const pay = Number((c.quantity * ent.beneficiaryPrice).toFixed(2));
        const sub = Number((c.quantity * ent.subsidyAmount).toFixed(2));
        totalBase += base;
        totalPayable += pay;
        totalSubsidy += sub;
        totalUnits += c.quantity;
        return { ent, qty: c.quantity, base, pay, sub };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const freeLines = lines.filter((l) => l.ent.beneficiaryPrice === 0);
    const subsidizedLines = lines.filter((l) => l.ent.beneficiaryPrice > 0);

    return {
      lines,
      freeLines,
      subsidizedLines,
      totalUnits: Number(totalUnits.toFixed(2)),
      totalBase: Number(totalBase.toFixed(2)),
      totalPayable: Number(totalPayable.toFixed(2)),
      totalSubsidy: Number(totalSubsidy.toFixed(2)),
    };
  }, [cart, entitlements]);

  if (!user || !beneficiary) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-950">Payment &amp; Settlement Sandbox</h1>
        <p className="text-sm text-slate-600">Sign in as a verified beneficiary to proceed with ration order payment.</p>
        <button
          type="button"
          onClick={() => navigate('login')}
          className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold cursor-pointer"
        >
          Beneficiary Sign In
        </button>
      </div>
    );
  }

  if (!loading && summary.lines.length === 0 && stage === 'select') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-950">Your Ration Cart is Empty</h1>
        <p className="text-sm text-slate-600">Select eligible commodities from the catalogue before opening payment.</p>
        <button
          type="button"
          onClick={() => navigate('catalogue')}
          className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold cursor-pointer"
        >
          Browse Ration Catalogue
        </button>
      </div>
    );
  }

  const activeBeneficiary = details?.beneficiary || beneficiary;
  const stateName =
    details?.state?.name || states.find((s) => s.code === activeBeneficiary.stateCode)?.name || activeBeneficiary.stateCode;
  const districtName =
    details?.district?.name ||
    districts.find((d) => d.code === activeBeneficiary.districtCode)?.name ||
    activeBeneficiary.districtCode;
  const cardCategoryLabel = details?.cardCategory?.name
    ? `${activeBeneficiary.cardCategoryCode} (${details.cardCategory.name})`
    : activeBeneficiary.cardCategoryCode;

  const isZeroPayment = summary.totalPayable === 0;
  const requiresVerification = centralConfig?.requireIdentityVerificationBeforeOrder !== false;

  const selectedMaskedHandle =
    method === 'upi' ? upiHandle.trim() || 'beneficiary@demo-upi' : method === 'card' ? sandboxCardToken : demoBank;

  const handleConfirmZeroPayment = async () => {
    setError('');
    setSubmitting(true);
    try {
      const data = await apiFetch<{ transaction: TransactionRecord; receipt: ReceiptRecord }>('/api/orders/confirm-zero-payment', {
        method: 'POST',
        body: JSON.stringify({
          items: summary.lines.map((l) => ({ productId: l.ent.productId, quantity: l.qty })),
        }),
      });
      clearCart();
      setLastTransaction(data.transaction);
      navigate('confirmation');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Zero-payment confirmation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitiatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const digitsOnly = selectedMaskedHandle.replace(/\D/g, '');
    if (digitsOnly.length >= 12) {
      setError('Never enter real card or bank account numbers. Choose one of the provided sandbox identifiers.');
      return;
    }
    if (method === 'upi' && !/^[^\s@]+@[^\s@]+$/.test(selectedMaskedHandle)) {
      setError('Enter a valid demonstration UPI VPA containing @ (e.g., beneficiary@demo-upi).');
      return;
    }

    setSubmitting(true);
    try {
      const session = await apiFetch<InitiatedPaymentSession>('/api/payments/initiate', {
        method: 'POST',
        body: JSON.stringify({
          items: summary.lines.map((l) => ({ productId: l.ent.productId, quantity: l.qty })),
          paymentMethod: method,
          maskedHandle: selectedMaskedHandle,
        }),
      });
      setInitiatedSession(session);
      setSettledOutcomeTx(null);
      setStage('initiated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initiate payment sandbox session.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGatewayOutcome = async (outcome: 'success' | 'failure' | 'cancelled') => {
    if (!initiatedSession) return;
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(sessionTokenHeader()),
        },
        body: JSON.stringify({
          paymentId: initiatedSession.paymentId,
          gatewayRef: initiatedSession.gatewayRef,
          gatewayToken: initiatedSession.gatewayToken,
          outcome,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        status?: 'success' | 'failed' | 'cancelled';
        transaction?: TransactionRecord;
        error?: string;
      };

      if (outcome === 'success') {
        if (!res.ok || data.status !== 'success' || !data.transaction) {
          throw new Error(data.error || 'Payment verification did not return a confirmed success response.');
        }
        clearCart();
        setLastTransaction(data.transaction);
        navigate('confirmation');
        return;
      }

      if (outcome === 'cancelled') {
        setSettledOutcomeTx(data.transaction || null);
        setStage('cancelled');
        return;
      }

      // outcome === 'failure' (server returns 402 with transaction record)
      setSettledOutcomeTx(data.transaction || null);
      setError(data.error || 'Simulated payment failed in gateway sandbox.');
      setStage('failed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gateway verification request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  function sessionTokenHeader(): Record<string, string> {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-saffron-600">DEMONSTRATION TRANSACTION MODULE</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950 mt-0.5">
            {isZeroPayment ? 'Zero-Payment Entitlement Confirmation' : 'Payment Gateway Sandbox'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review beneficiary details, commodities, subsidies, and complete your demonstration order settlement.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('cart')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer self-start"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Edit Cart</span>
        </button>
      </div>

      {/* Explicit Sandbox & Credential Safety Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-saffron-600" />
        <p>
          <strong>Demonstration Payment Sandbox:</strong> All payment transactions and receipts on e-Ration India are simulated for prototype evaluation. This interface never collects real card numbers, CVVs, UPI PINs, or banking passwords, and orders are marked paid only after a server-verified success response.
        </p>
      </div>

      {/* 1. Beneficiary Information Panel */}
      <section aria-label="Beneficiary Information" className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
          <h2 className="font-display text-base font-bold text-navy-950">Beneficiary &amp; Ration Card Details</h2>
          <span className="text-xs font-medium text-civic-green-700 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {activeBeneficiary.verificationStatus === 'verified'
                ? 'Identity Verified (Simulated)'
                : 'Verification Pending'}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 pt-4 text-xs">
          <div>
            <p className="text-slate-500">Beneficiary Name</p>
            <p className="font-semibold text-navy-950 mt-0.5">{activeBeneficiary.fullName}</p>
          </div>
          <div>
            <p className="text-slate-500">Masked Card Reference</p>
            <p className="font-mono font-semibold text-navy-950 mt-0.5">{activeBeneficiary.maskedCardRef}</p>
          </div>
          <div>
            <p className="text-slate-500">Card Category</p>
            <p className="font-semibold text-navy-950 mt-0.5">{cardCategoryLabel}</p>
          </div>
          <div>
            <p className="text-slate-500">State / District</p>
            <p className="font-semibold text-navy-950 mt-0.5">
              {stateName} · {districtName}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Billing Cycle</p>
            <p className="font-mono font-semibold text-navy-950 mt-0.5">{details?.billingMonth || 'Current Cycle'}</p>
          </div>
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-700" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Zero-Payment Process OR 2-Step Sandbox Gateway */}
        <div className="lg:col-span-7 space-y-6">
          {isZeroPayment ? (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-civic-green-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-950">
                    Dedicated Zero-Payment Confirmation Process
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Your selected commodities qualify for 100% demonstration subsidy coverage (₹0.00 payable). No UPI, card, or bank gateway transaction is required.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs tabular-nums">
                <div>
                  <p className="text-slate-500">Selected Quantity</p>
                  <p className="font-mono font-bold text-navy-950 mt-0.5">{summary.totalUnits} units</p>
                </div>
                <div>
                  <p className="text-slate-500">Demo Subsidy Covered</p>
                  <p className="font-mono font-bold text-civic-green-700 mt-0.5">₹{summary.totalSubsidy.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Final Payable</p>
                  <p className="font-mono font-bold text-navy-950 mt-0.5">₹0.00 (Free)</p>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate('cart')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Back to Cart
                </button>
                <button
                  type="button"
                  disabled={submitting || loading || (requiresVerification && activeBeneficiary.verificationStatus !== 'verified')}
                  onClick={() => void handleConfirmZeroPayment()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-civic-green-700 text-white text-sm font-semibold hover:bg-civic-green-600 cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{submitting ? 'Confirming Zero-Payment Order...' : 'Confirm Zero-Payment Entitlement'}</span>
                </button>
              </div>
            </section>
          ) : stage === 'select' ? (
            <form onSubmit={handleInitiatePayment} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div>
                <h2 className="font-display text-lg font-bold text-navy-950">Step 1: Select Payment Method &amp; Initiate</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Choose a simulated payment channel to initiate a sandbox payment session before authorization.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'upi' as const, label: 'UPI Sandbox', sub: 'Demo VPA · No PIN', icon: Smartphone },
                  { id: 'card' as const, label: 'Debit / Credit Card', sub: 'Test Tokens · No CVV', icon: CreditCard },
                  { id: 'netbanking' as const, label: 'Net Banking', sub: 'Demo Bank · No Password', icon: Landmark },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMethod(opt.id)}
                      className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                        method === opt.id
                          ? 'border-navy-900 bg-slate-50 text-navy-950'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-2" />
                      <p className="text-xs font-bold">{opt.label}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</p>
                    </button>
                  );
                })}
              </div>

              {method === 'upi' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Pre-Configured Demo UPI Handle
                    </label>
                    <select
                      value={PRESET_UPI_HANDLES.some((p) => p.value === upiHandle) ? upiHandle : 'custom'}
                      onChange={(e) => {
                        if (e.target.value !== 'custom') setUpiHandle(e.target.value);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono bg-white"
                    >
                      {PRESET_UPI_HANDLES.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                      <option value="custom">Custom Simulated @demo-upi VPA</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="demo-upi-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Sandbox Virtual Payment Address (No UPI PIN required)
                    </label>
                    <input
                      id="demo-upi-input"
                      type="text"
                      value={upiHandle}
                      onChange={(e) => setUpiHandle(e.target.value)}
                      placeholder="beneficiary@demo-upi"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                    />
                  </div>
                </div>
              )}

              {method === 'card' && (
                <div className="space-y-2">
                  <label htmlFor="sandbox-card-token" className="block text-xs font-semibold text-slate-700">
                    Select Pre-Configured Test Card Token
                  </label>
                  <select
                    id="sandbox-card-token"
                    value={sandboxCardToken}
                    onChange={(e) => setSandboxCardToken(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono bg-white"
                  >
                    {SANDBOX_CARD_TOKENS.map((tok) => (
                      <option key={tok.value} value={tok.value}>
                        {tok.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-500">
                    For your security, real 16-digit card numbers, expiry dates, and CVV inputs are disabled in this prototype sandbox.
                  </p>
                </div>
              )}

              {method === 'netbanking' && (
                <div className="space-y-2">
                  <label htmlFor="demo-bank-select" className="block text-xs font-semibold text-slate-700">
                    Select Simulated Bank Portal
                  </label>
                  <select
                    id="demo-bank-select"
                    value={demoBank}
                    onChange={(e) => setDemoBank(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {DEMO_BANKS.map((bank) => (
                      <option key={bank.value} value={bank.value}>
                        {bank.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-500">
                    Simulated net banking opens an internal sandbox verification session without asking for customer IDs or banking passwords.
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate('cart')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Edit Cart
                </button>
                <button
                  type="submit"
                  disabled={submitting || loading || (requiresVerification && activeBeneficiary.verificationStatus !== 'verified')}
                  className="px-6 py-3 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Initiating Sandbox Session...'
                    : `Initiate Payment (₹${summary.totalPayable.toFixed(2)})`}
                </button>
              </div>
            </form>
          ) : stage === 'initiated' && initiatedSession ? (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-amber-800">SANDBOX PAYMENT INITIATED · PENDING AUTHORIZATION</p>
                  <h2 className="font-display text-lg font-bold text-navy-950 mt-0.5">
                    Step 2: Simulated Gateway Authorization
                  </h2>
                </div>
                <span className="font-mono text-xs font-bold text-navy-950 tabular-nums">
                  ₹{initiatedSession.amount.toFixed(2)} (Demo)
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs tabular-nums">
                <div>
                  <p className="text-slate-500">Unique Transaction Reference</p>
                  <p className="font-mono font-bold text-navy-950 mt-0.5">{initiatedSession.transactionId}</p>
                </div>
                <div>
                  <p className="text-slate-500">Gateway Sandbox Reference</p>
                  <p className="font-mono font-bold text-navy-950 mt-0.5">{initiatedSession.gatewayRef}</p>
                </div>
                <div>
                  <p className="text-slate-500">Order Reference &amp; Status</p>
                  <p className="font-mono font-semibold text-amber-800 mt-0.5">
                    {initiatedSession.orderNumber} · PENDING
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Payment Channel &amp; Handle</p>
                  <p className="font-mono font-semibold text-navy-950 mt-0.5 uppercase">
                    {initiatedSession.method} · {initiatedSession.maskedHandle}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                This demonstration order stays in <strong>Pending</strong> status and does not deduct monthly ration quotas or Fair Price Shop stock until the server receives and verifies a payment success response. Choose an outcome below to test the gateway lifecycle:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleGatewayOutcome('success')}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-civic-green-700 text-white text-xs font-semibold hover:bg-civic-green-600 cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{submitting ? 'Verifying...' : 'Authorize Payment Success'}</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleGatewayOutcome('failure')}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-red-300 bg-red-50 text-red-800 text-xs font-semibold hover:bg-red-100 cursor-pointer disabled:opacity-60"
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>Simulate Payment Failure</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleGatewayOutcome('cancelled')}
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-60"
                >
                  <Ban className="w-4 h-4 shrink-0" />
                  <span>Cancel Payment</span>
                </button>
              </div>
            </section>
          ) : stage === 'failed' ? (
            <section className="bg-white border border-red-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-red-700">PAYMENT FAILED · QUOTA PROTECTED</p>
                  <h2 className="font-display text-lg font-bold text-navy-950 mt-0.5">
                    Simulated Payment Was Declined
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Transaction <span className="font-mono font-semibold">{settledOutcomeTx?.transactionId || initiatedSession?.transactionId}</span> (Gateway Ref{' '}
                    <span className="font-mono font-semibold">{initiatedSession?.gatewayRef}</span>) was recorded with status <strong>Failed</strong>. Your monthly ration quota and Fair Price Shop inventory were not deducted.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInitiatedSession(null);
                    setStage('select');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry or Change Payment Method</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('history')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
                >
                  View Transaction History
                </button>
              </div>
            </section>
          ) : (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <Ban className="w-6 h-6 text-slate-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-600">PAYMENT CANCELLED · QUOTA PROTECTED</p>
                  <h2 className="font-display text-lg font-bold text-navy-950 mt-0.5">
                    Sandbox Payment Was Cancelled
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Transaction <span className="font-mono font-semibold">{settledOutcomeTx?.transactionId || initiatedSession?.transactionId}</span> (Gateway Ref{' '}
                    <span className="font-mono font-semibold">{initiatedSession?.gatewayRef}</span>) has been stored as <strong>Cancelled</strong>. Your selected commodities remain in your cart and no monthly entitlement was deducted.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInitiatedSession(null);
                    setStage('select');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Resume &amp; Re-Initiate Payment</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('cart')}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
                >
                  Return to Cart
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Right Column: Order, Subsidy & Payable Summary */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 lg:sticky lg:top-24">
          <div className="border-b border-slate-200 pb-3 flex items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-bold text-navy-950">Order &amp; Subsidy Summary</h2>
            <span className="text-xs font-mono text-slate-600 tabular-nums">
              {summary.totalUnits} total units
            </span>
          </div>

          <div className="space-y-4">
            {[
              { title: 'Free Entitlement Items (₹0.00)', rows: summary.freeLines, isFree: true },
              { title: 'Subsidized Items', rows: summary.subsidizedLines, isFree: false },
            ]
              .filter((group) => group.rows.length > 0)
              .map((group) => (
                <div key={group.title} className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {group.title} ({group.rows.length})
                  </p>
                  <ul className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
                    {group.rows.map(({ ent, qty, base, pay, sub }) => (
                      <li key={ent.productId} className="py-2.5 flex items-start justify-between gap-2 tabular-nums">
                        <div>
                          <p className="font-medium text-navy-950">
                            {ent.productName} ({qty} {ent.unit})
                          </p>
                          <p className="text-[11px] font-mono text-slate-500">
                            Demo Unit:{' '}
                            {ent.beneficiaryPrice === 0
                              ? 'FREE (₹0.00)'
                              : `₹${ent.beneficiaryPrice.toFixed(2)}/${ent.unit}`}{' '}
                            · Mkt ₹{base.toFixed(2)} · Subsidy -₹{sub.toFixed(2)}
                          </p>
                        </div>
                        <span className="font-mono font-semibold text-navy-950 shrink-0">
                          {group.isFree ? '₹0.00' : `₹${pay.toFixed(2)}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between text-slate-600">
              <span>Total Quantity</span>
              <span className="font-mono font-semibold text-navy-950">{summary.totalUnits} units</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Demo Market Reference</span>
              <span className="font-mono">₹{summary.totalBase.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-civic-green-700 font-medium">
              <span>Total Demonstration Subsidy</span>
              <span className="font-mono">-₹{summary.totalSubsidy.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-navy-950 pt-2 border-t border-slate-100">
              <span>Final Payable Amount</span>
              <span className="font-mono">
                {summary.totalPayable === 0 ? '₹0.00 (Free)' : `₹${summary.totalPayable.toFixed(2)}`}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
