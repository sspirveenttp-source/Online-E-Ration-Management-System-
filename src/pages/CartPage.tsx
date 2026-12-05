import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type {
  BeneficiaryRecord,
  CardCategoryConfig,
  ComputedEntitlementItem,
  DistrictRecord,
  EligibilitySummary,
  OrderLineItem,
  StateConfigRecord,
  TransactionRecord,
} from '../../shared/types.ts';
import { ResilientImage } from '../components/ResilientImage.tsx';
import { useApp } from '../context/AppContext.tsx';

interface EntitlementsResponse {
  billingMonth: string;
  beneficiary: BeneficiaryRecord;
  state: StateConfigRecord;
  district: DistrictRecord;
  cardCategory: CardCategoryConfig | null;
  eligibility: EligibilitySummary;
  entitlements: ComputedEntitlementItem[];
}

interface ValidationResponse {
  valid: boolean;
  billingMonth: string;
  totalBasePrice: number;
  totalSubsidy: number;
  totalPayable: number;
  validatedItems: OrderLineItem[];
  freeItems: OrderLineItem[];
  subsidizedItems: OrderLineItem[];
}

export const CartPage: React.FC = () => {
  const {
    user,
    beneficiary,
    navigate,
    apiFetch,
    cart,
    setItemQuantity,
    removeCartItem,
    clearCart,
    setLastTransaction,
    centralConfig,
  } = useApp();

  const requiresVerification = centralConfig?.requireIdentityVerificationBeforeOrder !== false;

  const [entitlementData, setEntitlementData] = useState<EntitlementsResponse | null>(null);
  const [serverQuote, setServerQuote] = useState<ValidationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [confirmingFree, setConfirmingFree] = useState(false);
  const [error, setError] = useState('');
  const [limitNoticeByProduct, setLimitNoticeByProduct] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user || user.role !== 'beneficiary') {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    apiFetch<EntitlementsResponse>('/api/beneficiary/entitlements')
      .then((res) => {
        if (active) setEntitlementData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load cart entitlements.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, apiFetch]);

  const activeCartRows = useMemo(() => {
    if (!entitlementData) return [];
    return cart
      .map((c) => {
        const ent = entitlementData.entitlements.find((e) => e.productId === c.productId);
        if (!ent || ent.remainingQuantity <= 0 || !ent.inStock) return null;
        const maxAllowed = Number(Math.min(ent.remainingQuantity, ent.districtStock).toFixed(2));
        const qty = Number(Math.min(c.quantity, maxAllowed).toFixed(2));
        if (qty <= 0) return null;
        const lineBase = Number((ent.baseMarketPrice * qty).toFixed(2));
        const lineSubsidy = Number((ent.subsidyAmount * qty).toFixed(2));
        const lineTotal = Number((ent.beneficiaryPrice * qty).toFixed(2));
        return { ent, qty, maxAllowed, lineBase, lineSubsidy, lineTotal };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [cart, entitlementData]);

  // Continuously verify cart items, unit prices, subsidies, and totals on backend for verified beneficiaries
  useEffect(() => {
    if (!user || user.role !== 'beneficiary' || !beneficiary || beneficiary.verificationStatus !== 'verified') {
      setServerQuote(null);
      return;
    }
    if (activeCartRows.length === 0) {
      setServerQuote(null);
      return;
    }
    let active = true;
    setValidating(true);
    setError('');
    apiFetch<ValidationResponse>('/api/beneficiary/entitlements/validate', {
      method: 'POST',
      body: JSON.stringify({
        items: activeCartRows.map((row) => ({
          productId: row.ent.productId,
          quantity: row.qty,
        })),
      }),
    })
      .then((res) => {
        if (active) setServerQuote(res);
      })
      .catch((err) => {
        if (active) {
          setServerQuote(null);
          setError(err instanceof Error ? err.message : 'Server validation failed for cart selection.');
        }
      })
      .finally(() => {
        if (active) setValidating(false);
      });
    return () => {
      active = false;
    };
  }, [user, beneficiary, activeCartRows, apiFetch]);

  const computedSummary = useMemo(() => {
    const freeRows = activeCartRows.filter((r) => r.ent.beneficiaryPrice === 0);
    const subsidizedRows = activeCartRows.filter((r) => r.ent.beneficiaryPrice > 0);
    const totalBase = serverQuote
      ? serverQuote.totalBasePrice
      : Number(activeCartRows.reduce((s, r) => s + r.lineBase, 0).toFixed(2));
    const totalSubsidy = serverQuote
      ? serverQuote.totalSubsidy
      : Number(activeCartRows.reduce((s, r) => s + r.lineSubsidy, 0).toFixed(2));
    const totalPayable = serverQuote
      ? serverQuote.totalPayable
      : Number(activeCartRows.reduce((s, r) => s + r.lineTotal, 0).toFixed(2));
    const totalUnits = Number(activeCartRows.reduce((s, r) => s + r.qty, 0).toFixed(2));

    return { freeRows, subsidizedRows, totalBase, totalSubsidy, totalPayable, totalUnits };
  }, [activeCartRows, serverQuote]);

  const updateCartQty = (ent: ComputedEntitlementItem, rawNext: number) => {
    setError('');
    const maxAllowed = Number(Math.min(ent.remainingQuantity, ent.districtStock).toFixed(2));
    let next = Number.isFinite(rawNext) ? rawNext : 0;
    if (next < 0) next = 0;

    if (!ent.allowPartialQuantity) {
      next = next > 0 ? maxAllowed : 0;
      setLimitNoticeByProduct((prev) => ({ ...prev, [ent.productId]: '' }));
    } else if (next > maxAllowed) {
      next = maxAllowed;
      setLimitNoticeByProduct((prev) => ({
        ...prev,
        [ent.productId]: `Maximum remaining monthly entitlement is ${maxAllowed} ${ent.unit}.`,
      }));
    } else {
      setLimitNoticeByProduct((prev) => ({ ...prev, [ent.productId]: '' }));
    }
    setItemQuantity(ent.productId, Number(next.toFixed(2)));
  };

  const handleConfirmOrder = async () => {
    if (activeCartRows.length === 0) return;
    setError('');

    if (computedSummary.totalPayable > 0) {
      setValidating(true);
      try {
        await apiFetch('/api/beneficiary/entitlements/validate', {
          method: 'POST',
          body: JSON.stringify({
            items: activeCartRows.map((r) => ({ productId: r.ent.productId, quantity: r.qty })),
          }),
        });
        navigate('payment');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to validate cart on server.');
      } finally {
        setValidating(false);
      }
      return;
    }

    // Zero-payment free entitlement confirmation directly via dedicated zero-payment endpoint
    setConfirmingFree(true);
    try {
      const data = await apiFetch<{ transaction: TransactionRecord }>('/api/orders/confirm-zero-payment', {
        method: 'POST',
        body: JSON.stringify({
          items: activeCartRows.map((r) => ({ productId: r.ent.productId, quantity: r.qty })),
        }),
      });
      clearCart();
      setLastTransaction(data.transaction);
      navigate('confirmation');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm free entitlement order.');
    } finally {
      setConfirmingFree(false);
    }
  };

  if (!user || user.role !== 'beneficiary') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShoppingCart className="w-8 h-8 text-navy-900 mx-auto" />
        <h1 className="font-display text-2xl font-bold text-navy-950">Ration Selection Cart</h1>
        <p className="text-sm text-slate-600">
          Sign in as a beneficiary to select eligible monthly ration quantities and review your cart summary.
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
            onClick={() => navigate('catalogue')}
            className="px-5 py-2.5 rounded-lg border border-slate-300 text-navy-900 text-sm font-semibold cursor-pointer"
          >
            Browse Catalogue
          </button>
        </div>
      </div>
    );
  }

  const renderCartSection = (
    title: string,
    subtitle: string,
    rows: typeof activeCartRows,
    isFreeSection: boolean,
  ) => {
    if (rows.length === 0) return null;
    const sectionPayable = Number(rows.reduce((s, r) => s + r.lineTotal, 0).toFixed(2));
    const sectionSubsidy = Number(rows.reduce((s, r) => s + r.lineSubsidy, 0).toFixed(2));

    return (
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-navy-950">{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
          <div className="text-xs font-mono tabular-nums text-right">
            <span className="text-civic-green-700 font-semibold">Subsidy: -₹{sectionSubsidy.toFixed(2)}</span>
            <span className="mx-2 text-slate-300">·</span>
            <span className="font-bold text-navy-950">
              Section Total: {isFreeSection ? '₹0.00 (Free)' : `₹${sectionPayable.toFixed(2)}`}
            </span>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {rows.map(({ ent, qty, maxAllowed, lineBase, lineSubsidy, lineTotal }) => {
            const limitWarn = limitNoticeByProduct[ent.productId];
            return (
              <div key={ent.productId} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-20 h-16 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0">
                    <ResilientImage
                      src={ent.imageUrl}
                      alt={ent.productName}
                      className="w-full h-full object-cover"
                      fallbackLabel={ent.productName}
                    />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] font-mono text-slate-500">
                      {ent.sku} · Eligible {ent.monthlyEligibleQuantity} {ent.unit} · Remaining {ent.remainingQuantity}{' '}
                      {ent.unit}
                    </p>
                    <h3 className="font-display text-base font-bold text-navy-950">{ent.productName}</h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                      <span className="text-slate-600">
                        Unit Price:{' '}
                        <strong className="font-mono text-navy-950">
                          {ent.beneficiaryPrice === 0 ? 'FREE (₹0.00)' : `₹${ent.beneficiaryPrice.toFixed(2)}/${ent.unit}`}
                        </strong>
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-civic-green-700 font-medium font-mono">
                        Demo Subsidy: ₹{ent.subsidyAmount.toFixed(2)}/{ent.unit} (Total -₹{lineSubsidy.toFixed(2)})
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500 font-mono">Ref. Mkt: ₹{lineBase.toFixed(2)}</span>
                    </div>
                    {limitWarn && <p className="text-[11px] font-medium text-amber-800">{limitWarn}</p>}
                  </div>
                </div>

                {/* Quantity Edit & Remove Controls */}
                <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQty(ent, ent.allowPartialQuantity ? Number((qty - 1).toFixed(2)) : 0)
                      }
                      aria-label={`Decrease ${ent.productName} quantity`}
                      className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-navy-900 hover:bg-slate-100 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>

                    {ent.allowPartialQuantity ? (
                      <div className="flex items-center border border-slate-300 rounded-lg bg-white px-2 h-10">
                        <input
                          type="number"
                          min={0}
                          max={maxAllowed}
                          step="0.5"
                          aria-label={`Edit ${ent.productName} quantity`}
                          value={qty}
                          onChange={(e) => {
                            if (e.target.value === '') return;
                            updateCartQty(ent, Number(e.target.value));
                          }}
                          className="w-14 text-center font-mono text-sm font-bold text-navy-950 focus:outline-none tabular-nums"
                        />
                        <span className="text-xs text-slate-500 font-mono pl-1">{ent.unit}</span>
                      </div>
                    ) : (
                      <span className="w-20 text-center font-mono text-sm font-bold text-navy-950 tabular-nums">
                        {qty} {ent.unit}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        updateCartQty(
                          ent,
                          ent.allowPartialQuantity ? Number((qty + 1).toFixed(2)) : maxAllowed,
                        )
                      }
                      disabled={qty >= maxAllowed}
                      aria-label={`Increase ${ent.productName} quantity`}
                      className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-navy-900 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>

                    {ent.allowPartialQuantity && qty < maxAllowed && (
                      <button
                        type="button"
                        onClick={() => updateCartQty(ent, maxAllowed)}
                        className="px-2.5 py-2 rounded-lg border border-slate-300 text-[11px] font-semibold text-navy-900 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                      >
                        Max ({maxAllowed})
                      </button>
                    )}
                  </div>

                  <div className="text-right min-w-[92px] tabular-nums">
                    <p className="text-[11px] text-slate-500">Product Total</p>
                    <p className="font-mono text-sm font-bold text-navy-950">
                      {lineTotal === 0 ? '₹0.00 (Free)' : `₹${lineTotal.toFixed(2)}`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeCartItem(ent.productId)}
                    aria-label={`Remove ${ent.productName} from cart`}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:text-red-700 hover:border-red-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950">
            Ration Selection &amp; Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {entitlementData
              ? `${entitlementData.beneficiary.fullName} · Card ${entitlementData.beneficiary.maskedCardRef} (${entitlementData.beneficiary.cardCategoryCode}) · ${entitlementData.state.name}`
              : 'Review and edit your monthly ration entitlement selection before order confirmation.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('catalogue')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Selecting Commodities</span>
          </button>
          {activeCartRows.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-red-700 cursor-pointer"
            >
              Clear Cart
            </button>
          )}
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-saffron-600" />
        <p>
          <strong>Authoritative Server Pricing &amp; Quota Check:</strong> Unit prices, demonstration subsidies, remaining monthly quotas, and final payable totals are calculated strictly on the backend from configured state rules. Client-side price or limit tampering is blocked.
        </p>
      </div>

      {requiresVerification && beneficiary && beneficiary.verificationStatus !== 'verified' && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-saffron-600 shrink-0" />
            <span>Complete demonstration identity verification before confirming your order.</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('verify-identity')}
            className="px-4 py-2 rounded-lg bg-navy-900 text-white font-semibold cursor-pointer whitespace-nowrap self-start"
          >
            Complete Verification
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : activeCartRows.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
          <ShoppingCart className="w-8 h-8 text-slate-400 mx-auto" />
          <h2 className="font-display text-lg font-bold text-navy-950">Your Ration Cart is Empty</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Add eligible free or subsidized commodities from the Ration Product Catalogue to calculate subsidies and confirm your monthly entitlement order.
          </p>
          <button
            type="button"
            onClick={() => navigate('catalogue')}
            className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer"
          >
            Open Ration Product Catalogue
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            {renderCartSection(
              'Free Entitlement Products (₹0.00 Demo Price)',
              '100% subsidized commodities requiring zero payment under your active card rules.',
              computedSummary.freeRows,
              true,
            )}
            {renderCartSection(
              'Subsidized Demonstration Products',
              'Commodities priced at demonstration subsidized rates below reference market value.',
              computedSummary.subsidizedRows,
              false,
            )}
          </div>

          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="font-display text-lg font-bold text-navy-950">Complete Order Summary</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeCartRows.length} commodity line(s) · {computedSummary.totalUnits} total units
              </p>
            </div>

            <div className="space-y-2.5 text-xs tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>Free Products ({computedSummary.freeRows.length})</span>
                <span className="font-mono font-semibold text-civic-green-700">₹0.00</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Subsidized Products ({computedSummary.subsidizedRows.length})</span>
                <span className="font-mono font-semibold text-navy-950">
                  ₹{computedSummary.totalPayable.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600 pt-2 border-t border-slate-100">
                <span>Demo Market Value</span>
                <span className="font-mono">₹{computedSummary.totalBase.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-civic-green-700 font-semibold">
                <span>Total Demonstration Subsidy</span>
                <span className="font-mono">-₹{computedSummary.totalSubsidy.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-navy-950 pt-3 border-t border-slate-200">
                <span>Final Payable Amount</span>
                <span className="font-mono">
                  {computedSummary.totalPayable === 0
                    ? '₹0.00 (Free)'
                    : `₹${computedSummary.totalPayable.toFixed(2)}`}
                </span>
              </div>
            </div>

            {serverQuote?.valid && (
              <div className="p-3 rounded-lg bg-civic-green-50 border border-civic-green-700/20 flex items-center gap-2 text-xs text-civic-green-700 font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Quantities, subsidies, and payable total verified on backend.</span>
              </div>
            )}

            <button
              type="button"
              disabled={(requiresVerification && beneficiary?.verificationStatus !== 'verified') || validating || confirmingFree}
              onClick={() => void handleConfirmOrder()}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              {computedSummary.totalPayable === 0 ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{confirmingFree ? 'Confirming Order...' : 'Confirm Free Entitlement Order'}</span>
                </>
              ) : (
                <>
                  <span>{validating ? 'Validating on Server...' : 'Confirm Order & Proceed to Payment'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};
