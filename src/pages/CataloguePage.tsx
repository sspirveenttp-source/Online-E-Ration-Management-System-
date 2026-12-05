import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  History,
  Info,
  Minus,
  Plus,
  Search,
  ShieldAlert,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BeneficiaryRecord,
  CardCategoryConfig,
  ComputedEntitlementItem,
  DistrictRecord,
  EligibilitySummary,
  ProductRecord,
  RationCardRecord,
  StateConfigRecord,
  StateNotificationRecord,
  TransactionRecord,
} from '../../shared/types.ts';
import { ResilientImage } from '../components/ResilientImage.tsx';
import { useApp } from '../context/AppContext.tsx';

interface EntitlementsResponse {
  billingMonth: string;
  beneficiary: BeneficiaryRecord;
  rationCard: RationCardRecord | null;
  state: StateConfigRecord;
  district: DistrictRecord;
  cardCategory: CardCategoryConfig | null;
  eligibility: EligibilitySummary;
  entitlements: ComputedEntitlementItem[];
  unavailableProducts?: ComputedEntitlementItem[];
  recentEntitlementHistory: TransactionRecord[];
  stateNotifications?: StateNotificationRecord[];
}

type CategoryFilter = 'all' | ProductRecord['category'];
type TierFilter = 'all' | 'free' | 'subsidized' | 'available' | 'unavailable';

const CATEGORY_LABELS: Record<CategoryFilter, string> = {
  all: 'All Categories',
  grain: 'Rice, Wheat & Grains',
  sweetener: 'Sugar & Sweeteners',
  oil: 'Cooking Oil',
  pulses: 'Pulses & Dal',
};

export const CataloguePage: React.FC = () => {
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
    products,
    stateCatalogs,
    entitlementRules,
    stateNotifications,
    states,
    centralConfig,
  } = useApp();

  const [entitlementData, setEntitlementData] = useState<EntitlementsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [validatingCheckout, setValidatingCheckout] = useState(false);
  const [error, setError] = useState('');
  const [limitNoticeByProduct, setLimitNoticeByProduct] = useState<Record<string, string>>({});

  // Public preview selectors when signed out
  const [previewStateCode, setPreviewStateCode] = useState('TN');
  const [previewCategoryCode, setPreviewCategoryCode] = useState('PHH');

  // Search, filters, and details modal
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [selectedDetailItem, setSelectedDetailItem] = useState<ComputedEntitlementItem | null>(null);

  useEffect(() => {
    const selectedState = states.find((s) => s.code === previewStateCode);
    if (selectedState && selectedState.cardCategories.length > 0) {
      if (!selectedState.cardCategories.some((c) => c.code === previewCategoryCode)) {
        setPreviewCategoryCode(selectedState.cardCategories[0].code);
      }
    }
  }, [previewStateCode, previewCategoryCode, states]);

  useEffect(() => {
    if (!user || user.role !== 'beneficiary') return;
    let active = true;
    setLoading(true);
    setError('');
    apiFetch<EntitlementsResponse>('/api/beneficiary/entitlements')
      .then((res) => {
        if (active) setEntitlementData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to fetch entitlements.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, apiFetch]);

  useEffect(() => {
    if (!selectedDetailItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDetailItem(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedDetailItem]);

  // Public preview items (eligible + unavailable commodities for chosen state/category, respecting stateCatalogs)
  const publicPreviewData = useMemo(() => {
    const stateCatalogRows = stateCatalogs.filter((c) => c.stateCode === previewStateCode);
    const hasCatalog = stateCatalogRows.length > 0;
    const catalogByProduct = new Map(stateCatalogRows.map((c) => [c.productId, c]));

    const rules = entitlementRules.filter(
      (r) => r.stateCode === previewStateCode && r.cardCategoryCode === previewCategoryCode && r.active,
    );
    const eligibleEntries: Array<{ order: number; item: ComputedEntitlementItem }> = [];
    const eligibleIds = new Set<string>();

    for (const rule of rules) {
      const prod = products.find((p) => p.id === rule.productId && p.active);
      if (!prod) continue;
      const stateCat = catalogByProduct.get(prod.id);
      if (stateCat && !stateCat.availableInState) continue;

      eligibleIds.add(prod.id);
      const quota = Number((rule.monthlyQuotaPerCard + rule.perMemberBonus * 4).toFixed(2));
      eligibleEntries.push({
        order: stateCat?.displayOrder ?? 99,
        item: {
          ruleId: rule.id,
          productId: prod.id,
          sku: prod.sku,
          productName: prod.name,
          localProductName: stateCat?.localProductName,
          description: stateCat?.localDescription?.trim() ? stateCat.localDescription : prod.description,
          unit: prod.unit,
          category: prod.category,
          imageUrl: prod.imageUrl,
          monthlyQuotaPerCard: rule.monthlyQuotaPerCard,
          perMemberBonus: rule.perMemberBonus,
          monthlyEligibleQuantity: quota,
          claimedThisMonth: 0,
          remainingQuantity: quota,
          baseMarketPrice: rule.baseMarketPrice,
          subsidyAmount: rule.subsidyAmount,
          beneficiaryPrice: rule.beneficiaryPrice,
          allowPartialQuantity: rule.allowPartialQuantity,
          districtStock: prod.id === 'prod_rice' ? 4500 : prod.id === 'prod_wheat' ? 2800 : 1200,
          inStock: true,
          itemEligibilityStatus: 'available',
          availabilityReason: `Available in ${previewStateCode} (${previewCategoryCode}) demonstration preview.`,
        },
      });
    }

    const eligible = eligibleEntries.sort((a, b) => a.order - b.order).map((e) => e.item);

    const unavailable: ComputedEntitlementItem[] = [];
    for (const prod of products) {
      if (eligibleIds.has(prod.id)) continue;
      const stateCat = catalogByProduct.get(prod.id);
      if (hasCatalog && stateCat && !stateCat.availableInState) continue;
      const refRule =
        entitlementRules.find((r) => r.productId === prod.id && r.stateCode === previewStateCode && r.active) ||
        entitlementRules.find((r) => r.productId === prod.id && r.active);
      unavailable.push({
        productId: prod.id,
        sku: prod.sku,
        productName: prod.name,
        localProductName: stateCat?.localProductName,
        description: stateCat?.localDescription?.trim() ? stateCat.localDescription : prod.description,
        unit: prod.unit,
        category: prod.category,
        imageUrl: prod.imageUrl,
        monthlyQuotaPerCard: 0,
        perMemberBonus: 0,
        monthlyEligibleQuantity: 0,
        claimedThisMonth: 0,
        remainingQuantity: 0,
        baseMarketPrice: stateCat?.defaultMarketPrice ?? refRule?.baseMarketPrice ?? 0,
        subsidyAmount: stateCat?.defaultSubsidyAmount ?? refRule?.subsidyAmount ?? 0,
        beneficiaryPrice:
          refRule?.beneficiaryPrice ??
          Math.max(0, (stateCat?.defaultMarketPrice ?? 0) - (stateCat?.defaultSubsidyAmount ?? 0)),
        allowPartialQuantity: refRule?.allowPartialQuantity ?? true,
        districtStock: prod.active ? 900 : 0,
        inStock: prod.active,
        itemEligibilityStatus: prod.active ? 'not_eligible' : 'inactive',
        availabilityReason: prod.active
          ? `Not allocated under ${previewStateCode} (${previewCategoryCode}) card category.`
          : 'Temporarily inactive in demonstration catalogue.',
      });
    }

    return { eligible, unavailable };
  }, [entitlementRules, products, stateCatalogs, previewStateCode, previewCategoryCode]);

  const isBeneficiarySession = user?.role === 'beneficiary' && Boolean(entitlementData);
  const eligibility = isBeneficiarySession && entitlementData ? entitlementData.eligibility : null;
  const cardLocked = eligibility ? eligibility.cardStatus !== 'active' : false;
  const requiresVerification = centralConfig?.requireIdentityVerificationBeforeOrder !== false;

  const allCatalogItems = useMemo(() => {
    if (isBeneficiarySession && entitlementData) {
      return [...entitlementData.entitlements, ...(entitlementData.unavailableProducts || [])];
    }
    return [...publicPreviewData.eligible, ...publicPreviewData.unavailable];
  }, [isBeneficiarySession, entitlementData, publicPreviewData]);

  const isItemOrderable = (item: ComputedEntitlementItem) =>
    !cardLocked &&
    item.remainingQuantity > 0 &&
    item.inStock &&
    item.itemEligibilityStatus !== 'not_eligible' &&
    item.itemEligibilityStatus !== 'inactive';

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCatalogItems.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;

      const orderable = isItemOrderable(item);
      if (tierFilter === 'free' && (!orderable || item.beneficiaryPrice > 0)) return false;
      if (tierFilter === 'subsidized' && (!orderable || item.beneficiaryPrice <= 0)) return false;
      if (tierFilter === 'available' && !orderable) return false;
      if (tierFilter === 'unavailable' && orderable) return false;

      if (!q) return true;
      return (
        item.productName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [allCatalogItems, searchQuery, categoryFilter, tierFilter, cardLocked]);

  const groupedItems = useMemo(() => {
    const freeProducts = filteredItems.filter((item) => isItemOrderable(item) && item.beneficiaryPrice === 0);
    const subsidizedProducts = filteredItems.filter((item) => isItemOrderable(item) && item.beneficiaryPrice > 0);
    const unavailableProducts = filteredItems.filter((item) => !isItemOrderable(item));
    return { freeProducts, subsidizedProducts, unavailableProducts };
  }, [filteredItems, cardLocked]);

  const cartSummary = useMemo(() => {
    let totalBase = 0;
    let totalSubsidy = 0;
    let totalPayable = 0;
    let totalUnits = 0;

    const detailed = cart
      .map((c) => {
        const ent = allCatalogItems.find((i) => i.productId === c.productId);
        if (!ent || !isItemOrderable(ent)) return null;
        const maxAllowed = Math.min(ent.remainingQuantity, ent.districtStock);
        const qty = Math.min(c.quantity, maxAllowed);
        if (qty <= 0) return null;
        const base = Number((ent.baseMarketPrice * qty).toFixed(2));
        const sub = Number((ent.subsidyAmount * qty).toFixed(2));
        const pay = Number((ent.beneficiaryPrice * qty).toFixed(2));
        totalBase += base;
        totalSubsidy += sub;
        totalPayable += pay;
        totalUnits += qty;
        return { ent, qty, base, sub, pay };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const freeDetailed = detailed.filter((d) => d.ent.beneficiaryPrice === 0);
    const subsidizedDetailed = detailed.filter((d) => d.ent.beneficiaryPrice > 0);

    return {
      detailed,
      freeDetailed,
      subsidizedDetailed,
      totalUnits: Number(totalUnits.toFixed(2)),
      totalBase: Number(totalBase.toFixed(2)),
      totalSubsidy: Number(totalSubsidy.toFixed(2)),
      totalPayable: Number(totalPayable.toFixed(2)),
    };
  }, [cart, allCatalogItems, cardLocked]);

  const getSelectedQty = (productId: string) => cart.find((c) => c.productId === productId)?.quantity || 0;

  const updateItemWithBounds = (ent: ComputedEntitlementItem, rawNext: number) => {
    setError('');
    if (!isItemOrderable(ent)) return;
    const maxAllowed = Number(Math.min(ent.remainingQuantity, ent.districtStock).toFixed(2));
    let next = rawNext;

    if (!Number.isFinite(next) || next < 0) {
      next = 0;
    }

    if (!ent.allowPartialQuantity) {
      next = next > 0 ? maxAllowed : 0;
      setLimitNoticeByProduct((prev) => ({ ...prev, [ent.productId]: '' }));
    } else if (next > maxAllowed) {
      next = maxAllowed;
      setLimitNoticeByProduct((prev) => ({
        ...prev,
        [ent.productId]: `Maximum eligible & in-stock quantity is ${maxAllowed} ${ent.unit}.`,
      }));
    } else {
      setLimitNoticeByProduct((prev) => ({ ...prev, [ent.productId]: '' }));
    }

    setItemQuantity(ent.productId, Number(next.toFixed(2)));
  };

  const adjustQuantity = (ent: ComputedEntitlementItem, delta: number) => {
    const current = getSelectedQty(ent.productId);
    const step = ent.allowPartialQuantity ? delta : delta > 0 ? ent.remainingQuantity : -current;
    updateItemWithBounds(ent, Number((current + step).toFixed(2)));
  };

  const handleProceedToCheckout = async () => {
    if (cartSummary.detailed.length === 0) return;
    setError('');
    setValidatingCheckout(true);
    try {
      await apiFetch('/api/beneficiary/entitlements/validate', {
        method: 'POST',
        body: JSON.stringify({
          items: cartSummary.detailed.map((d) => ({
            productId: d.ent.productId,
            quantity: d.qty,
          })),
        }),
      });
      navigate('payment');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Entitlement validation failed on server.');
    } finally {
      setValidatingCheckout(false);
    }
  };

  const eligibilityBadgeStyles = (status: EligibilitySummary['status']) => {
    switch (status) {
      case 'eligible':
      case 'partially_claimed':
        return 'bg-civic-green-50 border-civic-green-700/30 text-civic-green-700';
      case 'verification_required':
        return 'bg-amber-50 border-amber-300 text-amber-900';
      case 'fully_claimed':
        return 'bg-slate-100 border-slate-300 text-navy-900';
      case 'ineligible':
        return 'bg-red-50 border-red-200 text-red-700';
    }
  };

  const getAvailabilityMeta = (item: ComputedEntitlementItem) => {
    if (cardLocked) {
      return {
        label: 'Unavailable (Card Suspended)',
        textClass: 'text-red-700',
      };
    }
    switch (item.itemEligibilityStatus) {
      case 'fully_claimed':
        return {
          label: 'Unavailable — Monthly Quota Claimed',
          textClass: 'text-slate-600',
        };
      case 'out_of_stock':
        return {
          label: 'Unavailable — Out of Stock',
          textClass: 'text-red-700',
        };
      case 'not_eligible':
        return {
          label: 'Unavailable — Not in Card Category',
          textClass: 'text-slate-600',
        };
      case 'inactive':
        return {
          label: 'Unavailable — Commodity Inactive',
          textClass: 'text-slate-500',
        };
      case 'partial_remaining':
        return {
          label: 'Available (Partial Quota Remaining)',
          textClass: 'text-amber-800',
        };
      default:
        return {
          label: 'Available for Monthly Claim',
          textClass: 'text-civic-green-700',
        };
    }
  };

  const renderProductCard = (item: ComputedEntitlementItem) => {
    const orderable = isItemOrderable(item);
    const selectedQty = getSelectedQty(item.productId);
    const maxAllowed = Number(Math.min(item.remainingQuantity, item.districtStock).toFixed(2));
    const linePay = Number((selectedQty * item.beneficiaryPrice).toFixed(2));
    const avail = getAvailabilityMeta(item);
    const limitWarning = limitNoticeByProduct[item.productId];

    return (
      <article
        key={item.productId}
        className={`bg-white border rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-150 ${
          orderable
            ? 'border-slate-200 hover:-translate-y-0.5 hover:border-slate-300'
            : 'border-slate-200/80 bg-slate-50/40'
        }`}
      >
        <div>
          <button
            type="button"
            onClick={() => setSelectedDetailItem(item)}
            className="w-full block aspect-[4/3] bg-slate-100 border-b border-slate-200 overflow-hidden relative text-left cursor-pointer group"
            aria-label={`View details for ${item.productName}`}
          >
            <ResilientImage
              src={item.imageUrl}
              alt={item.productName}
              className={`w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02] ${
                orderable ? '' : 'grayscale opacity-75'
              }`}
              fallbackLabel={item.productName}
            />
          </button>

          <div className="p-5 space-y-3">
            {/* Metadata & Title */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                <span>{item.sku}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>Unit: {item.unit}</span>
              </div>

              <div className="flex items-start justify-between gap-3 pt-0.5">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedDetailItem(item)}
                    className="text-left font-display text-base font-bold text-navy-950 hover:text-navy-700 hover:underline cursor-pointer"
                  >
                    {item.productName}
                  </button>
                  {item.localProductName && item.localProductName !== item.productName && (
                    <p className="text-[11px] font-medium text-slate-600 mt-0.5">{item.localProductName}</p>
                  )}
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <p className="font-mono text-sm font-bold text-navy-950">
                    {item.beneficiaryPrice === 0
                      ? 'FREE (₹0.00)'
                      : `₹${item.beneficiaryPrice.toFixed(2)}/${item.unit}`}
                  </p>
                  <p className="text-[10px] text-slate-500">Demo Price</p>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{item.description}</p>

            {/* Availability Status Line */}
            <div className={`text-xs font-semibold flex items-center gap-1.5 ${avail.textClass}`}>
              {orderable ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{avail.label}</span>
            </div>

            {/* Required Entitlement, Subsidy & Stock Specification Table */}
            <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-y-1.5 text-xs tabular-nums">
              <span className="text-slate-500">Eligible Quantity:</span>
              <span className="text-right font-mono font-semibold text-slate-800">
                {item.monthlyEligibleQuantity} {item.unit}
              </span>

              <span className="text-slate-500">Remaining Quantity:</span>
              <span
                className={`text-right font-mono font-bold ${
                  item.remainingQuantity <= 0 ? 'text-slate-400' : 'text-navy-950'
                }`}
              >
                {item.remainingQuantity} {item.unit}
              </span>

              <span className="text-slate-500">Subsidy Information:</span>
              <span className="text-right font-mono text-civic-green-700">
                {item.subsidyAmount > 0
                  ? `₹${item.subsidyAmount.toFixed(2)}/${item.unit} off (Mkt ₹${item.baseMarketPrice.toFixed(0)})`
                  : 'Reference Demo Rule'}
              </span>

              <span className="text-slate-500">Available Stock:</span>
              <span className={`text-right font-mono ${item.inStock ? 'text-civic-green-700' : 'text-red-600'}`}>
                {item.inStock ? `${item.districtStock} ${item.unit}` : `0 ${item.unit} (Out of stock)`}
              </span>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setSelectedDetailItem(item)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:underline cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View Product Details</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Action Controls */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 space-y-2">
          {!orderable ? (
            <div className="text-xs text-slate-600 py-1">
              <p className="font-medium">{item.availabilityReason || avail.label}</p>
            </div>
          ) : !user || user.role !== 'beneficiary' ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">
                Preview quota: {item.remainingQuantity} {item.unit}
              </span>
              <button
                type="button"
                onClick={() => navigate('login')}
                className="py-2 px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
              >
                Sign In to Select
              </button>
            </div>
          ) : (
            <>
              {selectedQty === 0 ? (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateItemWithBounds(
                        item,
                        item.allowPartialQuantity ? Math.min(1, maxAllowed) : maxAllowed,
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Add to Cart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateItemWithBounds(item, maxAllowed)}
                    className="px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    Max ({maxAllowed})
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustQuantity(item, -1)}
                      disabled={selectedQty <= 0}
                      aria-label={`Decrease ${item.productName} quantity`}
                      className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-navy-900 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>

                    {item.allowPartialQuantity ? (
                      <div className="flex items-center border border-slate-300 rounded-lg bg-white px-2 h-10">
                        <input
                          type="number"
                          min={0}
                          max={maxAllowed}
                          step="0.5"
                          aria-label={`${item.productName} quantity in ${item.unit}`}
                          value={selectedQty}
                          onChange={(e) => {
                            if (e.target.value === '') return;
                            updateItemWithBounds(item, Number(e.target.value));
                          }}
                          className="w-12 text-center font-mono text-sm font-bold text-navy-950 focus:outline-none tabular-nums"
                        />
                        <span className="text-xs text-slate-500 font-mono pl-1">{item.unit}</span>
                      </div>
                    ) : (
                      <span className="w-20 text-center font-mono text-sm font-bold text-navy-950 tabular-nums">
                        {selectedQty} {item.unit}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => adjustQuantity(item, 1)}
                      disabled={selectedQty >= maxAllowed}
                      aria-label={`Increase ${item.productName} quantity`}
                      className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-navy-900 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateItemWithBounds(item, selectedQty === maxAllowed ? 0 : maxAllowed)}
                      className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-navy-900 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                    >
                      {selectedQty === maxAllowed ? 'Reset' : `Max (${maxAllowed})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeCartItem(item.productId)}
                      aria-label={`Remove ${item.productName} from cart`}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:border-red-200 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] tabular-nums">
                <span className="text-slate-500">
                  {item.allowPartialQuantity ? 'Partial qty allowed' : 'Full unit allocation'}
                </span>
                <span className="font-mono font-bold text-navy-950">
                  {selectedQty === 0
                    ? 'Not in cart'
                    : linePay === 0
                      ? 'In cart · ₹0.00 (Free Demo)'
                      : `In cart · ₹${linePay.toFixed(2)} (Demo)`}
                </span>
              </div>

              {limitWarning && (
                <p className="text-[11px] font-medium text-amber-800">{limitWarning}</p>
              )}
            </>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Page Title & Preview Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950">
            Ration Product Catalogue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isBeneficiarySession && entitlementData
              ? `Configured for ${entitlementData.state.name} (${entitlementData.district.name}) · ${entitlementData.cardCategory?.name || entitlementData.beneficiary.cardCategoryCode} · Cycle ${entitlementData.billingMonth}`
              : `Viewing configurable demonstration commodities for ${
                  states.find((s) => s.code === previewStateCode)?.name || previewStateCode
                } (${previewCategoryCode}). Sign in to select and claim your monthly entitlement.`}
          </p>
        </div>

        {!user && (
          <div className="flex flex-wrap items-center gap-3 self-start">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {states.map((st) => (
                <button
                  key={st.code}
                  type="button"
                  onClick={() => setPreviewStateCode(st.code)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    previewStateCode === st.code ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {st.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(states.find((s) => s.code === previewStateCode)?.cardCategories || [])
                .filter((cat) => cat.active !== false)
                .map((cat) => (
                  <button
                    key={cat.code}
                    type="button"
                    onClick={() => setPreviewCategoryCode(cat.code)}
                    className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      previewCategoryCode === cat.code
                        ? 'bg-white text-navy-900 shadow-sm'
                        : 'text-slate-600 hover:text-navy-900'
                    }`}
                  >
                    {cat.code}
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Explicit Demonstration Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-saffron-600" />
        <p>
          <strong>Demonstration Catalogue &amp; Pricing Notice:</strong> Commodities, subsidized demonstration prices, and quotas shown here use configurable sample rules for prototype demonstration — not official government prices or entitlements. Eligibility and duplicate-claim protections are enforced server-side.
        </p>
      </div>

      {/* Active State Portal Banner & Regional Notifications */}
      {(() => {
        const activeStateObj = isBeneficiarySession
          ? entitlementData?.state
          : states.find((s) => s.code === previewStateCode);
        const activeNotices = isBeneficiarySession
          ? entitlementData?.stateNotifications || []
          : stateNotifications.filter(
              (n) => n.active && (n.stateCode === 'ALL' || n.stateCode === previewStateCode),
            );
        if (!activeStateObj?.portalNoticeBanner && activeNotices.length === 0) return null;
        return (
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            {activeStateObj?.portalNoticeBanner && (
              <p className="font-semibold text-navy-950">
                {activeStateObj.name} ({activeStateObj.code}):{' '}
                <span className="font-normal text-slate-700">{activeStateObj.portalNoticeBanner}</span>
              </p>
            )}
            {activeNotices.slice(0, 2).map((n) => (
              <div key={n.id} className="pt-2 first:pt-0 border-t first:border-t-0 border-slate-100">
                <span className="font-semibold text-navy-900">{n.title}:</span>{' '}
                <span className="text-slate-600">{n.message}</span>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Beneficiary Eligibility Summary */}
      {isBeneficiarySession && entitlementData && eligibility && (
        <section
          aria-label="Beneficiary Monthly Eligibility Summary"
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>
                  Card: <strong className="font-mono text-navy-950">{entitlementData.beneficiary.maskedCardRef}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Card Status:{' '}
                  <strong className={eligibility.cardStatus === 'active' ? 'text-civic-green-700 uppercase' : 'text-red-700 uppercase'}>
                    {eligibility.cardStatus}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  State/District: <strong className="text-navy-950">{entitlementData.state?.name} / {entitlementData.district?.name}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Category: <strong className="font-mono text-navy-950">{entitlementData.beneficiary.cardCategoryCode}</strong>
                </span>
              </div>
              <p className="text-sm text-slate-700 pt-1">{eligibility.reason}</p>
            </div>

            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-bold shrink-0 self-start ${eligibilityBadgeStyles(
                eligibility.status,
              )}`}
            >
              {eligibility.status === 'eligible' || eligibility.status === 'partially_claimed' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : eligibility.status === 'fully_claimed' ? (
                <Info className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{eligibility.badgeLabel}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 tabular-nums">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-[11px] text-slate-500 font-medium">Eligible Products</p>
              <p className="font-mono text-lg font-bold text-navy-950 mt-0.5">{eligibility.eligibleProductsCount}</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-[11px] text-slate-500 font-medium">Monthly Allocated</p>
              <p className="font-mono text-lg font-bold text-navy-950 mt-0.5">{eligibility.totalAllocatedUnits} units</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-[11px] text-slate-500 font-medium">Already Claimed</p>
              <p className="font-mono text-lg font-bold text-slate-700 mt-0.5">{eligibility.totalClaimedUnits} units</p>
            </div>
            <div className="p-3 rounded-lg bg-civic-green-50 border border-civic-green-700/20">
              <p className="text-[11px] text-civic-green-700 font-medium">Remaining Eligible</p>
              <p className="font-mono text-lg font-bold text-civic-green-700 mt-0.5">{eligibility.totalRemainingUnits} units</p>
            </div>
          </div>
        </section>
      )}

      {requiresVerification && user?.role === 'beneficiary' && beneficiary && beneficiary.verificationStatus !== 'verified' && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-saffron-600 shrink-0" />
            <span>Complete demonstration identity verification before checking out your selected commodities.</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('verify-identity')}
            className="px-4 py-2 rounded-lg bg-navy-900 text-white font-semibold cursor-pointer whitespace-nowrap self-start"
          >
            Verify Identity Now
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <section aria-label="Search and filter commodities" className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search commodities by name (Rice, Sugar, Wheat, Oil, Dal, Millet) or SKU..."
              aria-label="Search ration commodities"
              className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All Tiers' },
                { id: 'free', label: 'Free (₹0)' },
                { id: 'subsidized', label: 'Subsidized' },
                { id: 'available', label: 'Available' },
                { id: 'unavailable', label: 'Unavailable' },
              ] as { id: TierFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTierFilter(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  tierFilter === opt.id ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['all', 'grain', 'sweetener', 'oil', 'pulses'] as CategoryFilter[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  categoryFilter === cat
                    ? 'bg-navy-900 text-white border-navy-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-500 tabular-nums">
            Showing <strong className="font-mono text-navy-950">{filteredItems.length}</strong> of{' '}
            <span className="font-mono">{allCatalogItems.length}</span> commodities ·{' '}
            <span className="font-mono">{groupedItems.freeProducts.length}</span> free,{' '}
            <span className="font-mono">{groupedItems.subsidizedProducts.length}</span> subsidized,{' '}
            <span className="font-mono">{groupedItems.unavailableProducts.length}</span> unavailable
          </p>
        </div>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Separated Catalogue Sections */}
          <div className="lg:col-span-8 space-y-10">
            {filteredItems.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                <p className="text-sm font-medium text-navy-950">No commodities match your current search or filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                    setTierFilter('all');
                  }}
                  className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Reset Search &amp; Filters
                </button>
              </div>
            ) : (
              <>
                {/* 1. Free Products Section */}
                {groupedItems.freeProducts.length > 0 && (
                  <section aria-label="Free Demonstration Commodities" className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 border-b border-slate-200 pb-2.5">
                      <div>
                        <h2 className="font-display text-lg font-bold text-navy-950">
                          Free Entitlement Commodities (₹0.00 Demo Price)
                        </h2>
                        <p className="text-xs text-slate-600">
                          100% demonstration-subsidized staple items with zero beneficiary payment required.
                        </p>
                      </div>
                      <span className="text-xs font-mono text-civic-green-700 font-semibold tabular-nums">
                        {groupedItems.freeProducts.length} item(s)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {groupedItems.freeProducts.map(renderProductCard)}
                    </div>
                  </section>
                )}

                {/* 2. Subsidized Products Section */}
                {groupedItems.subsidizedProducts.length > 0 && (
                  <section aria-label="Subsidized Demonstration Commodities" className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 border-b border-slate-200 pb-2.5">
                      <div>
                        <h2 className="font-display text-lg font-bold text-navy-950">
                          Subsidized Demonstration Commodities
                        </h2>
                        <p className="text-xs text-slate-600">
                          Essential commodities offered at reduced demonstration rates below reference market pricing.
                        </p>
                      </div>
                      <span className="text-xs font-mono text-navy-900 font-semibold tabular-nums">
                        {groupedItems.subsidizedProducts.length} item(s)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {groupedItems.subsidizedProducts.map(renderProductCard)}
                    </div>
                  </section>
                )}

                {/* 3. Unavailable Products Section */}
                {groupedItems.unavailableProducts.length > 0 && (
                  <section aria-label="Unavailable Commodities" className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 border-b border-slate-200 pb-2.5">
                      <div>
                        <h2 className="font-display text-lg font-bold text-navy-950">
                          Unavailable &amp; Exhausted Commodities
                        </h2>
                        <p className="text-xs text-slate-600">
                          Items that are already claimed for this billing cycle, out of district stock, inactive, or not allocated to this card category.
                        </p>
                      </div>
                      <span className="text-xs font-mono text-slate-500 font-semibold tabular-nums">
                        {groupedItems.unavailableProducts.length} item(s)
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {groupedItems.unavailableProducts.map(renderProductCard)}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>

          {/* Sticky Shopping Cart & Order Summary Sidebar */}
          <aside
            id="catalogue-cart-summary"
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5 lg:sticky lg:top-24"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-navy-900" />
                <h2 className="font-display text-base font-bold text-navy-950">
                  Entitlement Cart ({cartSummary.detailed.length})
                </h2>
              </div>
              {cartSummary.detailed.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-slate-500 hover:text-red-600 cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {cartSummary.detailed.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                Select quantities from available free or subsidized commodities to update your monthly ration claim cart.
              </p>
            ) : (
              <>
                <div className="space-y-4">
                  {[
                    {
                      title: 'Free Items (₹0.00)',
                      rows: cartSummary.freeDetailed,
                      isFree: true,
                    },
                    {
                      title: 'Subsidized Items',
                      rows: cartSummary.subsidizedDetailed,
                      isFree: false,
                    },
                  ]
                    .filter((group) => group.rows.length > 0)
                    .map((group) => (
                      <div key={group.title} className="space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {group.title} ({group.rows.length})
                        </p>
                        <ul className="divide-y divide-slate-100 border-t border-slate-100">
                          {group.rows.map(({ ent, qty, sub, pay }) => {
                            const maxItemQty = Math.min(ent.remainingQuantity, ent.districtStock);
                            return (
                              <li key={ent.productId} className="py-3 space-y-2 text-sm">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="font-medium text-navy-950 truncate">{ent.productName}</p>
                                    <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                                      {qty} {ent.unit} ×{' '}
                                      {ent.beneficiaryPrice === 0 ? 'FREE (₹0.00)' : `₹${ent.beneficiaryPrice.toFixed(2)}`}
                                    </p>
                                    <p className="text-[11px] text-civic-green-700 font-mono tabular-nums">
                                      Demo subsidy: -₹{sub.toFixed(2)}
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0 tabular-nums">
                                    <span className="font-mono text-xs font-bold text-navy-950">
                                      {group.isFree ? '₹0.00' : `₹${pay.toFixed(2)}`}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => adjustQuantity(ent, -1)}
                                      aria-label={`Decrease ${ent.productName} quantity in cart`}
                                      className="w-7 h-7 rounded border border-slate-300 bg-white flex items-center justify-center text-navy-900 hover:bg-slate-100 cursor-pointer"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <span className="px-2 font-mono text-xs font-semibold text-navy-950 tabular-nums">
                                      {qty} {ent.unit}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => adjustQuantity(ent, 1)}
                                      disabled={qty >= maxItemQty}
                                      aria-label={`Increase ${ent.productName} quantity in cart`}
                                      className="w-7 h-7 rounded border border-slate-300 bg-white flex items-center justify-center text-navy-900 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => removeCartItem(ent.productId)}
                                    aria-label={`Remove ${ent.productName}`}
                                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-red-600 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Remove</span>
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                </div>

                <div className="pt-4 border-t border-slate-200 space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span>Selected Units</span>
                    <span className="font-mono">{cartSummary.totalUnits} units</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Demo Market Reference</span>
                    <span className="font-mono">₹{cartSummary.totalBase.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-civic-green-700 font-medium">
                    <span>Demonstration Subsidy Savings</span>
                    <span className="font-mono">-₹{cartSummary.totalSubsidy.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-navy-950 pt-2 border-t border-slate-100">
                    <span>Total Payable (Demo)</span>
                    <span className="font-mono">
                      {cartSummary.totalPayable === 0 ? '₹0.00 (Free)' : `₹${cartSummary.totalPayable.toFixed(2)}`}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => navigate('cart')}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-navy-900 bg-white text-navy-900 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Review Cart &amp; Order Summary</span>
                  </button>

                  <button
                    type="button"
                    disabled={(requiresVerification && beneficiary?.verificationStatus !== 'verified') || validatingCheckout}
                    onClick={() => void handleProceedToCheckout()}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {validatingCheckout
                        ? 'Validating Eligibility...'
                        : cartSummary.totalPayable === 0
                          ? 'Proceed to Zero-Payment'
                          : 'Proceed to Checkout'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {/* Entitlement Transaction History Preview */}
      {isBeneficiarySession && entitlementData && entitlementData.recentEntitlementHistory.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-navy-900" />
              <h2 className="font-display text-base font-bold text-navy-950">
                Entitlement Transaction History
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('history')}
              className="text-xs font-semibold text-navy-900 hover:underline cursor-pointer"
            >
              Open Full History
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-6 font-medium">Transaction ID</th>
                  <th className="py-2.5 px-4 font-medium">Cycle</th>
                  <th className="py-2.5 px-4 font-medium">Claimed Items</th>
                  <th className="py-2.5 px-4 font-medium text-right">Subsidy</th>
                  <th className="py-2.5 px-6 font-medium text-right">Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {entitlementData.recentEntitlementHistory.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-6 font-mono font-semibold text-navy-900">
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
                    <td className="py-2.5 px-4 font-mono">{tx.billingMonth}</td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {tx.items.map((i) => `${i.productName} (${i.quantity} ${i.unit})`).join(', ')}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-civic-green-700">
                      ₹{tx.totalSubsidy.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-6 text-right font-mono font-semibold text-navy-950">
                      ₹{tx.totalAmount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Product Details Modal */}
      {selectedDetailItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-detail-title"
          onClick={() => setSelectedDetailItem(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 bg-white z-10">
              <div>
                <p className="text-[11px] font-mono text-slate-500">
                  {selectedDetailItem.sku} · {selectedDetailItem.category} · Unit: {selectedDetailItem.unit}
                </p>
                <h2 id="product-detail-title" className="font-display text-lg font-bold text-navy-950">
                  {selectedDetailItem.productName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailItem(null)}
                aria-label="Close product details"
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
                <div className="aspect-[4/3] bg-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  <ResilientImage
                    src={selectedDetailItem.imageUrl}
                    alt={selectedDetailItem.productName}
                    className={`w-full h-full object-cover ${isItemOrderable(selectedDetailItem) ? '' : 'grayscale opacity-75'}`}
                    fallbackLabel={selectedDetailItem.productName}
                  />
                </div>

                <div className="space-y-3">
                  <div className={`text-xs font-semibold flex items-center gap-1.5 ${getAvailabilityMeta(selectedDetailItem).textClass}`}>
                    {isItemOrderable(selectedDetailItem) ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{getAvailabilityMeta(selectedDetailItem).label}</span>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">{selectedDetailItem.description}</p>

                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Applicable Demo Price:</span>
                      <span className="font-mono font-bold text-navy-950">
                        {selectedDetailItem.beneficiaryPrice === 0
                          ? 'FREE (₹0.00)'
                          : `₹${selectedDetailItem.beneficiaryPrice.toFixed(2)}/${selectedDetailItem.unit}`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Demo Market Reference:</span>
                      <span className="font-mono text-slate-700">
                        ₹{selectedDetailItem.baseMarketPrice.toFixed(2)}/{selectedDetailItem.unit}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Demonstration Subsidy:</span>
                      <span className="font-mono font-semibold text-civic-green-700">
                        ₹{selectedDetailItem.subsidyAmount.toFixed(2)}/{selectedDetailItem.unit}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs tabular-nums">
                <div>
                  <p className="text-slate-500">Eligible Quota</p>
                  <p className="font-mono font-bold text-navy-950 mt-0.5">
                    {selectedDetailItem.monthlyEligibleQuantity} {selectedDetailItem.unit}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Claimed This Month</p>
                  <p className="font-mono font-semibold text-slate-700 mt-0.5">
                    {selectedDetailItem.claimedThisMonth} {selectedDetailItem.unit}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Remaining Eligible</p>
                  <p className="font-mono font-bold text-civic-green-700 mt-0.5">
                    {selectedDetailItem.remainingQuantity} {selectedDetailItem.unit}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Available Stock</p>
                  <p className="font-mono font-semibold text-navy-950 mt-0.5">
                    {selectedDetailItem.inStock
                      ? `${selectedDetailItem.districtStock} ${selectedDetailItem.unit}`
                      : `0 ${selectedDetailItem.unit} (Out)`}
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600">
                <strong>Entitlement Policy:</strong>{' '}
                {selectedDetailItem.availabilityReason ||
                  'Configured under demonstration state rules. Partial claims may be enabled depending on commodity packaging.'}{' '}
                {selectedDetailItem.monthlyQuotaPerCard !== undefined &&
                selectedDetailItem.monthlyEligibleQuantity > 0
                  ? `(Formula: ${selectedDetailItem.monthlyQuotaPerCard} base + ${selectedDetailItem.perMemberBonus ?? 0} per family member)`
                  : ''}
              </p>

              {/* Immediate Cart Controls Inside Details Modal */}
              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                {!isItemOrderable(selectedDetailItem) ? (
                  <p className="text-xs font-medium text-slate-600">
                    Quantity selection is disabled because this commodity is currently unavailable for claiming.
                  </p>
                ) : !user || user.role !== 'beneficiary' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDetailItem(null);
                      navigate('login');
                    }}
                    className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    Sign In as Beneficiary to Add to Cart
                  </button>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => adjustQuantity(selectedDetailItem, -1)}
                        disabled={getSelectedQty(selectedDetailItem.productId) <= 0}
                        aria-label={`Decrease ${selectedDetailItem.productName} quantity`}
                        className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-navy-900 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-20 text-center font-mono text-sm font-bold text-navy-950 tabular-nums">
                        {getSelectedQty(selectedDetailItem.productId)} {selectedDetailItem.unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustQuantity(selectedDetailItem, 1)}
                        disabled={
                          getSelectedQty(selectedDetailItem.productId) >=
                          Math.min(selectedDetailItem.remainingQuantity, selectedDetailItem.districtStock)
                        }
                        aria-label={`Increase ${selectedDetailItem.productName} quantity`}
                        className="w-10 h-10 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-navy-900 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateItemWithBounds(
                            selectedDetailItem,
                            Math.min(selectedDetailItem.remainingQuantity, selectedDetailItem.districtStock),
                          )
                        }
                        className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-100 cursor-pointer"
                      >
                        Select Max Eligible
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedDetailItem(null)}
                      className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer"
                    >
                      Done &amp; Return to Catalogue
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

