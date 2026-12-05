import crypto from 'node:crypto';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import type {
  BeneficiaryRecord,
  CardCategoryConfig,
  ComputedEntitlementItem,
  DistrictRecord,
  EligibilitySummary,
  LanguageCode,
  OrderLineItem,
  PaymentMethod,
  RationCardRecord,
  StateConfigRecord,
  StateNotificationRecord,
  StateProductCatalogRecord,
} from '../../shared/types.ts';
import { db } from '../db/store.ts';
import {
  type AuthenticatedRequest,
  consumeDemoOtp,
  hashPassword,
  issueDemoOtp,
  maskMobileNumber,
  maskRationCardRef,
  requireAuth,
  requireRole,
  revokeSessionToken,
  setUserActiveChecker,
  signSandboxGatewayToken,
  signSessionToken,
  verifyPassword,
  verifySandboxGatewayToken,
} from '../security/auth.ts';

export const apiRouter = express.Router();

setUserActiveChecker((userId, role) => {
  if (role === 'admin' && userId === 'env_admin') {
    return Boolean(process.env.ADMIN_PASSCODE?.trim());
  }
  return Boolean(db.snapshot.users.find((u) => u.id === userId && u.role === role && u.active));
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait a few minutes.' },
});

const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 180,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
});

apiRouter.use(generalLimiter);

function getCurrentBillingMonth(): string {
  const cfg = db.snapshot.centralConfig;
  if (
    cfg?.billingCycleMode === 'monthly_custom' &&
    cfg.activeBillingMonthOverride &&
    /^\d{4}-\d{2}$/.test(cfg.activeBillingMonthOverride)
  ) {
    return cfg.activeBillingMonthOverride;
  }
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getMatchingNotificationsForBeneficiary(beneficiary: BeneficiaryRecord): StateNotificationRecord[] {
  return db.snapshot.stateNotifications.filter((n) => {
    if (!n.active) return false;
    const stateMatch = n.stateCode === 'ALL' || n.stateCode === beneficiary.stateCode;
    const districtMatch = !n.districtCode || n.districtCode === 'ALL' || n.districtCode === beneficiary.districtCode;
    const catMatch =
      !n.cardCategoryCode || n.cardCategoryCode === 'ALL' || n.cardCategoryCode === beneficiary.cardCategoryCode;
    return stateMatch && districtMatch && catMatch;
  });
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || '127.0.0.1';
}

function sanitizeUser(user: { id: string; username: string; mobile: string; fullName: string; role: string }) {
  const mobileMasked = maskMobileNumber(user.mobile);
  return {
    id: user.id,
    username: user.username === user.mobile ? mobileMasked : user.username,
    mobileMasked,
    fullName: user.fullName,
    role: user.role,
  };
}

function sanitizeBeneficiary(beneficiary: BeneficiaryRecord) {
  return {
    ...beneficiary,
    rationCardRef: beneficiary.maskedCardRef,
    mobile: maskMobileNumber(beneficiary.mobile),
  };
}

function sanitizeRationCard(card: RationCardRecord) {
  return {
    ...card,
    cardRef: card.maskedCardRef,
  };
}

function computeEntitlementsForBeneficiary(beneficiary: BeneficiaryRecord, billingMonth: string): ComputedEntitlementItem[] {
  const rules = db.snapshot.entitlementRules.filter(
    (r) =>
      r.active &&
      r.stateCode === beneficiary.stateCode &&
      r.cardCategoryCode === beneficiary.cardCategoryCode,
  );
  const stateCatalogRows = db.snapshot.stateCatalogs.filter((c) => c.stateCode === beneficiary.stateCode);
  const catalogByProduct = new Map(stateCatalogRows.map((c) => [c.productId, c]));
  const allowPartialGlobal = db.snapshot.centralConfig?.allowPartialQuantityGlobal !== false;

  // Sum already confirmed orders for this beneficiary in the current billing month
  const claimedByProduct = new Map<string, number>();
  for (const order of db.snapshot.orders) {
    if (
      order.beneficiaryId === beneficiary.id &&
      order.billingMonth === billingMonth &&
      order.status === 'confirmed'
    ) {
      for (const item of order.items) {
        claimedByProduct.set(item.productId, (claimedByProduct.get(item.productId) ?? 0) + item.quantity);
      }
    }
  }

  const results: Array<{ order: number; item: ComputedEntitlementItem }> = [];
  for (const rule of rules) {
    const product = db.snapshot.products.find((p) => p.id === rule.productId && p.active);
    if (!product) continue;

    // Respect state-specific product catalogue availability if configured
    const stateCatalog = catalogByProduct.get(product.id);
    if (stateCatalog && !stateCatalog.availableInState) continue;

    const inv = db.snapshot.inventory.find(
      (i) =>
        i.stateCode === beneficiary.stateCode &&
        i.districtCode === beneficiary.districtCode &&
        i.productId === product.id,
    );

    const monthlyEligibleQuantity = Number(
      (rule.monthlyQuotaPerCard + rule.perMemberBonus * Math.max(1, beneficiary.familySize)).toFixed(2),
    );
    const claimedThisMonth = Number((claimedByProduct.get(product.id) ?? 0).toFixed(2));
    const remainingQuantity = Math.max(0, Number((monthlyEligibleQuantity - claimedThisMonth).toFixed(2)));
    const districtStock = inv ? inv.stockQuantity : 0;

    let itemEligibilityStatus: ComputedEntitlementItem['itemEligibilityStatus'] = 'available';
    let availabilityReason = `Available under ${beneficiary.stateCode} (${beneficiary.cardCategoryCode}) monthly entitlement.`;
    if (remainingQuantity <= 0) {
      itemEligibilityStatus = 'fully_claimed';
      availabilityReason = `Full monthly quota (${monthlyEligibleQuantity} ${product.unit}) claimed for ${billingMonth}.`;
    } else if (districtStock <= 0) {
      itemEligibilityStatus = 'out_of_stock';
      availabilityReason = `Temporarily out of stock in ${beneficiary.districtCode} Fair Price Shop inventory.`;
    } else if (claimedThisMonth > 0) {
      itemEligibilityStatus = 'partial_remaining';
      availabilityReason = `${claimedThisMonth} ${product.unit} claimed; ${remainingQuantity} ${product.unit} remaining eligible.`;
    }

    results.push({
      order: stateCatalog?.displayOrder ?? 99,
      item: {
        ruleId: rule.id,
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        localProductName: stateCatalog?.localProductName,
        description: stateCatalog?.localDescription?.trim() ? stateCatalog.localDescription : product.description,
        unit: product.unit,
        category: product.category,
        imageUrl: product.imageUrl,
        monthlyQuotaPerCard: rule.monthlyQuotaPerCard,
        perMemberBonus: rule.perMemberBonus,
        monthlyEligibleQuantity,
        claimedThisMonth,
        remainingQuantity,
        baseMarketPrice: rule.baseMarketPrice,
        subsidyAmount: rule.subsidyAmount,
        beneficiaryPrice: rule.beneficiaryPrice,
        allowPartialQuantity: allowPartialGlobal && rule.allowPartialQuantity,
        districtStock,
        inStock: districtStock > 0,
        itemEligibilityStatus,
        availabilityReason,
      },
    });
  }

  return results.sort((a, b) => a.order - b.order).map((entry) => entry.item);
}

function computeUnavailableProductsForBeneficiary(
  beneficiary: BeneficiaryRecord,
  eligibleItems: ComputedEntitlementItem[],
): ComputedEntitlementItem[] {
  const eligibleIds = new Set(eligibleItems.map((e) => e.productId));
  const stateCatalogRows = db.snapshot.stateCatalogs.filter((c) => c.stateCode === beneficiary.stateCode);
  const hasStateCatalog = stateCatalogRows.length > 0;
  const catalogByProduct = new Map(stateCatalogRows.map((c) => [c.productId, c]));
  const unavailable: ComputedEntitlementItem[] = [];

  for (const product of db.snapshot.products) {
    if (eligibleIds.has(product.id)) continue;

    const stateCatalog = catalogByProduct.get(product.id);
    // If the state has an explicit catalogue and this product is excluded from that state, skip showing irrelevant other-state items
    if (hasStateCatalog && stateCatalog && !stateCatalog.availableInState) continue;

    const inv = db.snapshot.inventory.find(
      (i) =>
        i.stateCode === beneficiary.stateCode &&
        i.districtCode === beneficiary.districtCode &&
        i.productId === product.id,
    );
    const districtStock = inv ? inv.stockQuantity : 0;

    const referenceRule =
      db.snapshot.entitlementRules.find((r) => r.productId === product.id && r.stateCode === beneficiary.stateCode && r.active) ||
      db.snapshot.entitlementRules.find((r) => r.productId === product.id && r.active);

    const status: ComputedEntitlementItem['itemEligibilityStatus'] = !product.active
      ? 'inactive'
      : districtStock <= 0
        ? 'out_of_stock'
        : 'not_eligible';

    const availabilityReason = !product.active
      ? 'Commodity is temporarily inactive in the demonstration catalogue.'
      : districtStock <= 0
        ? `Not allocated to ${beneficiary.cardCategoryCode} and out of stock in ${beneficiary.districtCode}.`
        : `Not allocated under ${beneficiary.stateCode} (${beneficiary.cardCategoryCode}) demonstration card rules.`;

    unavailable.push({
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      localProductName: stateCatalog?.localProductName,
      description: stateCatalog?.localDescription?.trim() ? stateCatalog.localDescription : product.description,
      unit: product.unit,
      category: product.category,
      imageUrl: product.imageUrl,
      monthlyQuotaPerCard: 0,
      perMemberBonus: 0,
      monthlyEligibleQuantity: 0,
      claimedThisMonth: 0,
      remainingQuantity: 0,
      baseMarketPrice: stateCatalog?.defaultMarketPrice ?? referenceRule?.baseMarketPrice ?? 0,
      subsidyAmount: stateCatalog?.defaultSubsidyAmount ?? referenceRule?.subsidyAmount ?? 0,
      beneficiaryPrice:
        referenceRule?.beneficiaryPrice ??
        Math.max(0, (stateCatalog?.defaultMarketPrice ?? 0) - (stateCatalog?.defaultSubsidyAmount ?? 0)),
      allowPartialQuantity: referenceRule?.allowPartialQuantity ?? true,
      districtStock,
      inStock: districtStock > 0,
      itemEligibilityStatus: status,
      availabilityReason,
    });
  }

  return unavailable;
}

function resolveBeneficiaryEligibility(
  beneficiary: BeneficiaryRecord,
  billingMonth: string,
): {
  rationCard: RationCardRecord | null;
  state: StateConfigRecord | null;
  district: DistrictRecord | null;
  cardCategory: CardCategoryConfig | null;
  entitlements: ComputedEntitlementItem[];
  eligibility: EligibilitySummary;
} {
  const rationCard =
    db.snapshot.rationCards.find((c) => c.cardRef === beneficiary.rationCardRef) ||
    db.snapshot.rationCards.find((c) => c.maskedCardRef === beneficiary.maskedCardRef) ||
    null;

  const state = db.snapshot.states.find((s) => s.code === beneficiary.stateCode) || null;
  const district =
    db.snapshot.districts.find(
      (d) => d.code === beneficiary.districtCode && d.stateCode === beneficiary.stateCode,
    ) || null;
  const cardCategory = state?.cardCategories.find((c) => c.code === beneficiary.cardCategoryCode && c.active !== false) || null;

  const entitlements =
    state?.active && district?.active && cardCategory
      ? computeEntitlementsForBeneficiary(beneficiary, billingMonth)
      : [];

  const totalAllocatedUnits = Number(
    entitlements.reduce((sum, e) => sum + e.monthlyEligibleQuantity, 0).toFixed(2),
  );
  const totalClaimedUnits = Number(
    entitlements.reduce((sum, e) => sum + e.claimedThisMonth, 0).toFixed(2),
  );
  const totalRemainingUnits = Number(
    entitlements.reduce((sum, e) => sum + e.remainingQuantity, 0).toFixed(2),
  );
  const eligibleProductsCount = entitlements.length;
  const claimedProductsCount = entitlements.filter((e) => e.remainingQuantity <= 0).length;

  const cardStatus: 'active' | 'suspended' = rationCard?.status ?? 'active';
  const stateActive = Boolean(state?.active);
  const districtActive = Boolean(district?.active);
  const categoryValid = Boolean(cardCategory);

  let status: EligibilitySummary['status'] = 'eligible';
  let badgeLabel = 'Eligible — Monthly Quota Available';
  let reason = `Demonstration ration card ${beneficiary.maskedCardRef} is active under ${state?.name || beneficiary.stateCode} (${beneficiary.cardCategoryCode}) rules for ${billingMonth}.`;

  const requireVerification = db.snapshot.centralConfig?.requireIdentityVerificationBeforeOrder !== false;

  if (cardStatus !== 'active') {
    status = 'ineligible';
    badgeLabel = 'Ineligible — Ration Card Suspended';
    reason = `Demonstration ration card ${beneficiary.maskedCardRef} is currently suspended and cannot claim entitlements.`;
  } else if (!stateActive || !districtActive || !categoryValid) {
    status = 'ineligible';
    badgeLabel = 'Ineligible — Region or Category Inactive';
    reason = 'Configured state, district, or card category is inactive for demonstration distribution.';
  } else if (requireVerification && beneficiary.verificationStatus !== 'verified') {
    status = 'verification_required';
    badgeLabel = 'Verification Required Before Claim';
    reason = 'Complete demonstration ration card scan, Demo OTP, and simulated verification to unlock monthly claims.';
  } else if (eligibleProductsCount === 0) {
    status = 'ineligible';
    badgeLabel = 'No Active Entitlement Rules';
    reason = `No demonstration entitlement rules are currently configured for ${state?.name || beneficiary.stateCode} / ${beneficiary.cardCategoryCode}.`;
  } else if (totalRemainingUnits <= 0) {
    status = 'fully_claimed';
    badgeLabel = 'Monthly Quota Fully Claimed';
    reason = `All ${totalAllocatedUnits} eligible units for billing cycle ${billingMonth} have been claimed. Duplicate monthly claims are blocked.`;
  } else if (totalClaimedUnits > 0) {
    status = 'partially_claimed';
    badgeLabel = 'Eligible — Partial Quota Remaining';
    reason = `${totalClaimedUnits} of ${totalAllocatedUnits} units claimed in ${billingMonth}; ${totalRemainingUnits} units remain eligible.`;
  }

  return {
    rationCard,
    state,
    district,
    cardCategory,
    entitlements,
    eligibility: {
      status,
      badgeLabel,
      reason,
      demonstrationNotice: 'Sample demonstration entitlement rules only — not official government allocations.',
      billingMonth,
      cardStatus,
      stateActive,
      districtActive,
      categoryValid,
      totalAllocatedUnits,
      totalClaimedUnits,
      totalRemainingUnits,
      eligibleProductsCount,
      claimedProductsCount,
    },
  };
}

function validateRequestedEntitlementItems(
  beneficiary: BeneficiaryRecord,
  requestedItems: Array<{ productId: string; quantity: number }>,
  billingMonth: string,
):
  | {
      ok: true;
      lineItems: OrderLineItem[];
      totalBasePrice: number;
      totalSubsidy: number;
      totalPayable: number;
      state: StateConfigRecord | null;
      district: DistrictRecord | null;
      eligibility: EligibilitySummary;
    }
  | { ok: false; status: number; error: string; code: string } {
  const ctx = resolveBeneficiaryEligibility(beneficiary, billingMonth);

  if (ctx.eligibility.cardStatus !== 'active') {
    return {
      ok: false,
      status: 403,
      code: 'CARD_SUSPENDED',
      error: `Demonstration ration card ${beneficiary.maskedCardRef} is suspended and ineligible for monthly claims.`,
    };
  }
  if (!ctx.eligibility.stateActive || !ctx.eligibility.districtActive || !ctx.eligibility.categoryValid) {
    return {
      ok: false,
      status: 403,
      code: 'CONFIG_INACTIVE',
      error: 'Configured state, district, or ration card category is not active for distribution.',
    };
  }
  if (
    db.snapshot.centralConfig?.requireIdentityVerificationBeforeOrder !== false &&
    beneficiary.verificationStatus !== 'verified'
  ) {
    return {
      ok: false,
      status: 403,
      code: 'VERIFICATION_REQUIRED',
      error: 'Complete demonstration identity verification before claiming monthly entitlements.',
    };
  }
  if (ctx.eligibility.status === 'fully_claimed') {
    return {
      ok: false,
      status: 409,
      code: 'DUPLICATE_MONTHLY_CLAIM',
      error: `All monthly entitlements for ${billingMonth} have already been claimed. Duplicate monthly claims are blocked.`,
    };
  }

  const lineItems: OrderLineItem[] = [];
  let totalBasePrice = 0;
  let totalSubsidy = 0;
  let totalPayable = 0;

  const requestedMap = new Map<string, number>();
  for (const reqItem of requestedItems) {
    requestedMap.set(reqItem.productId, Number(((requestedMap.get(reqItem.productId) ?? 0) + reqItem.quantity).toFixed(2)));
  }

  for (const [productId, quantity] of requestedMap.entries()) {
    const ent = ctx.entitlements.find((e) => e.productId === productId);
    if (!ent) {
      return {
        ok: false,
        status: 400,
        code: 'PRODUCT_NOT_ELIGIBLE',
        error: `Product ${productId} is not configured under ${beneficiary.stateCode}/${beneficiary.cardCategoryCode} demonstration rules.`,
      };
    }
    if (ent.remainingQuantity <= 0) {
      return {
        ok: false,
        status: 409,
        code: 'DUPLICATE_MONTHLY_CLAIM',
        error: `Duplicate claim blocked: monthly entitlement for ${ent.productName} has already been fully claimed for ${billingMonth}.`,
      };
    }
    if (!Number.isFinite(quantity) || quantity <= 0 || Math.abs(quantity * 2 - Math.round(quantity * 2)) > 1e-6) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_QUANTITY_STEP',
        error: `Quantity for ${ent.productName} must be a positive multiple of 0.5 ${ent.unit}.`,
      };
    }
    if (quantity > ent.remainingQuantity) {
      return {
        ok: false,
        status: 400,
        code: 'EXCEEDS_ENTITLEMENT',
        error: `Requested quantity (${quantity} ${ent.unit}) for ${ent.productName} exceeds remaining eligible quantity (${ent.remainingQuantity} ${ent.unit}).`,
      };
    }
    if (!ent.allowPartialQuantity && quantity !== ent.remainingQuantity) {
      return {
        ok: false,
        status: 400,
        code: 'PARTIAL_NOT_ALLOWED',
        error: `${ent.productName} must be claimed in full unit entitlement (${ent.remainingQuantity} ${ent.unit}).`,
      };
    }
    if (quantity > ent.districtStock) {
      return {
        ok: false,
        status: 409,
        code: 'INSUFFICIENT_STOCK',
        error: `Insufficient district demonstration inventory for ${ent.productName}. Available: ${ent.districtStock} ${ent.unit}.`,
      };
    }

    const lineBase = Number((ent.baseMarketPrice * quantity).toFixed(2));
    const lineSubsidy = Number((ent.subsidyAmount * quantity).toFixed(2));
    const lineTotal = Number((ent.beneficiaryPrice * quantity).toFixed(2));

    totalBasePrice = Number((totalBasePrice + lineBase).toFixed(2));
    totalSubsidy = Number((totalSubsidy + lineSubsidy).toFixed(2));
    totalPayable = Number((totalPayable + lineTotal).toFixed(2));

    lineItems.push({
      productId: ent.productId,
      productName: ent.productName,
      unit: ent.unit,
      quantity,
      baseUnitPrice: ent.baseMarketPrice,
      subsidyPerUnit: ent.subsidyAmount,
      beneficiaryUnitPrice: ent.beneficiaryPrice,
      lineTotal,
      lineSubsidyTotal: lineSubsidy,
    });
  }

  return {
    ok: true,
    lineItems,
    totalBasePrice,
    totalSubsidy,
    totalPayable,
    state: ctx.state,
    district: ctx.district,
    eligibility: ctx.eligibility,
  };
}

// ---------------------------------------------------------------------------
// PUBLIC CONFIGURATION & HEALTH
// ---------------------------------------------------------------------------

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', billingMonth: getCurrentBillingMonth(), timestamp: new Date().toISOString() });
});

apiRouter.get('/config/states', (_req, res) => {
  const states = db.snapshot.states
    .filter((s) => s.active)
    .map((s) => ({
      ...s,
      cardCategories: s.cardCategories.filter((c) => c.active !== false),
    }));
  const districts = db.snapshot.districts.filter((d) => d.active);
  const products = db.snapshot.products.filter((p) => p.active);
  const stateCatalogs = db.snapshot.stateCatalogs.filter((c) => c.availableInState);
  const entitlementRules = db.snapshot.entitlementRules.filter((r) => r.active);
  const languageConfigs = db.snapshot.languageConfigs.filter((l) => l.enabledGlobally);
  const stateNotifications = db.snapshot.stateNotifications.filter((n) => n.active);

  res.json({
    billingMonth: getCurrentBillingMonth(),
    centralConfig: db.snapshot.centralConfig,
    languageConfigs,
    states,
    districts,
    products,
    stateCatalogs,
    entitlementRules,
    stateNotifications,
  });
});

apiRouter.get('/receipts/verify/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  if (!code || code.length < 6) {
    res.status(400).json({ error: 'Invalid verification code format.' });
    return;
  }
  const receipt = db.snapshot.receipts.find(
    (r) => r.verificationCode.toUpperCase() === code || r.receiptNumber.toUpperCase() === code,
  );
  if (!receipt) {
    res.status(404).json({ error: 'No demonstration receipt found matching that verification code.' });
    return;
  }
  const tx = db.snapshot.transactions.find((t) => t.transactionId === receipt.transactionId);
  res.json({
    valid: true,
    demonstrationNotice: 'Independent proposed digital ration management platform. Demonstration receipt only.',
    receipt: {
      receiptNumber: receipt.receiptNumber,
      transactionId: receipt.transactionId,
      verificationCode: receipt.verificationCode,
      issuedAt: receipt.issuedAt,
      payloadSummary: receipt.payloadSummary,
    },
    transaction: tx
      ? {
          transactionId: tx.transactionId,
          beneficiaryName: tx.beneficiaryName,
          maskedCardRef: tx.maskedCardRef,
          stateCode: tx.stateCode,
          stateName: tx.stateName,
          districtCode: tx.districtCode,
          districtName: tx.districtName,
          cardCategoryCode: tx.cardCategoryCode,
          billingMonth: tx.billingMonth,
          paymentMethod: tx.paymentMethod,
          paymentStatus: tx.paymentStatus,
          gatewayRef: tx.gatewayRef,
          verificationStatus: tx.verificationStatus,
          receiptNumber: tx.receiptNumber,
          verificationCode: tx.verificationCode,
          items: tx.items,
          totalQuantity: tx.totalQuantity,
          totalBasePrice: tx.totalBasePrice,
          totalAmount: tx.totalAmount,
          totalSubsidy: tx.totalSubsidy,
          createdAt: tx.createdAt,
        }
      : null,
  });
});

// ---------------------------------------------------------------------------
// AUTHENTICATION (BENEFICIARY & ADMIN)
// ---------------------------------------------------------------------------

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number starting with 6-9.'),
  stateCode: z.string().trim().min(2).max(6),
  districtCode: z.string().trim().min(2).max(16),
  rationCardRef: z.string().trim().min(6, 'Ration card reference must be at least 6 characters.').max(30),
  cardCategoryCode: z.string().trim().min(2).max(16),
  familySize: z.coerce.number().int().min(1).max(25),
  addressLine1: z.string().trim().min(4, 'Enter a valid street or door address.').max(160),
  locality: z.string().trim().min(2, 'Enter a valid locality or taluk.').max(80),
  pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit pincode.'),
  password: z.string().min(8, 'Password must be at least 8 characters long.').max(100),
  confirmPassword: z.string().min(8).max(100).optional(),
  consentAccepted: z.literal(true, {
    message: 'Consent and privacy notice acceptance is required.',
  }),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit Demo OTP.').optional(),
  verifyOtp: z.boolean().optional(),
});

type RegisterInput = z.infer<typeof registerSchema>;

function validateRegistrationConstraints(input: RegisterInput):
  | {
      ok: true;
      stateName: string;
      stateCode: string;
      districtName: string;
      districtCode: string;
      normalizedCardRef: string;
    }
  | { ok: false; status: number; error: string } {
  if (input.confirmPassword !== undefined && input.password !== input.confirmPassword) {
    return { ok: false, status: 400, error: 'Password and confirm password do not match.' };
  }

  const state = db.snapshot.states.find((s) => s.code === input.stateCode && s.active);
  if (!state) {
    return { ok: false, status: 400, error: 'Selected state configuration is unavailable.' };
  }

  const district = db.snapshot.districts.find(
    (d) => d.code === input.districtCode && d.stateCode === state.code && d.active,
  );
  if (!district) {
    return { ok: false, status: 400, error: 'Selected district does not belong to the chosen state.' };
  }

  const categoryAllowed = state.cardCategories.some(
    (c) => c.code === input.cardCategoryCode && c.active !== false,
  );
  if (!categoryAllowed) {
    return { ok: false, status: 400, error: 'Invalid ration card category for the selected state.' };
  }

  const maxFamily = db.snapshot.centralConfig?.maxFamilySizeLimit || 15;
  if (input.familySize > maxFamily) {
    return { ok: false, status: 400, error: `Family size cannot exceed the centrally configured limit of ${maxFamily}.` };
  }

  const existingMobile = db.snapshot.users.find((u) => u.mobile === input.mobile);
  if (existingMobile) {
    return { ok: false, status: 409, error: 'An account with this mobile number is already registered.' };
  }

  const normalizedCardRef = input.rationCardRef.trim().toUpperCase();
  const existingCard = db.snapshot.beneficiaries.find((b) => b.rationCardRef === normalizedCardRef);
  if (existingCard) {
    return {
      ok: false,
      status: 409,
      error: 'This ration card reference is already linked to an existing beneficiary account.',
    };
  }

  return {
    ok: true,
    stateName: state.name,
    stateCode: state.code,
    districtName: district.name,
    districtCode: district.code,
    normalizedCardRef,
  };
}

apiRouter.post('/auth/register/request-otp', authLimiter, (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration fields.' });
    return;
  }

  const check = validateRegistrationConstraints(parsed.data);
  if (!check.ok) {
    res.status(check.status).json({ error: check.error });
    return;
  }

  const demoOtp = issueDemoOtp(parsed.data.mobile, 'pending_reg', 'register');
  res.json({
    otpRequired: true,
    mobileMasked: maskMobileNumber(parsed.data.mobile),
    demoOtpPreview: demoOtp,
    message: 'Enter the 6-digit Demo OTP shown in the sandbox notice to complete registration.',
  });
});

apiRouter.post('/auth/register', authLimiter, (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration fields.' });
    return;
  }
  const input = parsed.data;

  const check = validateRegistrationConstraints(input);
  if (!check.ok) {
    res.status(check.status).json({ error: check.error });
    return;
  }

  if (!input.otp) {
    res.status(400).json({ error: '6-digit Demo OTP is required to complete registration.' });
    return;
  }
  const otpResult = consumeDemoOtp(input.mobile, 'register', input.otp);
  if (!otpResult.valid) {
    res.status(401).json({ error: 'Incorrect or expired Demo OTP. Please request a fresh verification code.' });
    return;
  }
  const otpVerified = true;

  const now = new Date().toISOString();
  const userId = db.generateId('usr');
  const beneficiaryId = db.generateId('ben');
  const normalizedCardRef = check.normalizedCardRef;
  const maskedCardRef = maskRationCardRef(normalizedCardRef);

  db.snapshot.users.push({
    id: userId,
    username: input.mobile,
    mobile: input.mobile,
    fullName: input.fullName,
    passwordHash: hashPassword(input.password),
    role: 'beneficiary',
    active: true,
    createdAt: now,
    updatedAt: now,
  });

  const beneficiary: BeneficiaryRecord = {
    id: beneficiaryId,
    userId,
    fullName: input.fullName,
    mobile: input.mobile,
    stateCode: check.stateCode,
    districtCode: check.districtCode,
    rationCardRef: normalizedCardRef,
    maskedCardRef,
    cardCategoryCode: input.cardCategoryCode,
    familySize: input.familySize,
    address: {
      line1: input.addressLine1,
      locality: input.locality,
      pincode: input.pincode,
    },
    verificationStatus: 'unverified',
    biometricSimulatedStatus: 'not_started',
    otpVerified,
    cardScanReviewed: false,
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.beneficiaries.push(beneficiary);

  // Ensure card reference exists in sample ration cards if newly created
  if (!db.snapshot.rationCards.some((c) => c.cardRef === normalizedCardRef)) {
    db.snapshot.rationCards.push({
      id: db.generateId('rc'),
      cardRef: normalizedCardRef,
      maskedCardRef,
      stateCode: check.stateCode,
      districtCode: check.districtCode,
      categoryCode: input.cardCategoryCode,
      headOfFamily: input.fullName,
      familySize: input.familySize,
      issuedYear: 2026,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
  }

  db.appendAuditLog({
    actorUserId: userId,
    actorRole: 'beneficiary',
    action: 'BENEFICIARY_REGISTERED',
    targetCollection: 'beneficiaries',
    targetId: beneficiaryId,
    summary: `Registered beneficiary in ${check.stateName} (${check.districtName}) with card ${maskedCardRef}.`,
    ipAddress: getClientIp(req),
  });

  const token = signSessionToken({ userId, role: 'beneficiary', fullName: input.fullName });
  res.status(201).json({
    token,
    user: sanitizeUser({ id: userId, username: input.mobile, mobile: input.mobile, fullName: input.fullName, role: 'beneficiary' }),
    beneficiary: sanitizeBeneficiary(beneficiary),
    message: 'Beneficiary account registered successfully.',
  });
});

const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(80),
  password: z.string().min(1).max(100),
});

apiRouter.post('/auth/login', authLimiter, (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide your mobile/username and password.' });
    return;
  }
  const { identifier, password } = parsed.data;
  const user = db.snapshot.users.find(
    (u) => (u.mobile === identifier || u.username === identifier) && u.role === 'beneficiary' && u.active,
  );
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid mobile number or password.' });
    return;
  }

  const demoOtp = issueDemoOtp(user.mobile, user.id, 'login');
  res.json({
    otpRequired: true,
    mobileMasked: maskMobileNumber(user.mobile),
    identifier: user.mobile,
    demoOtpPreview: demoOtp,
    message: 'Enter the 6-digit Demo OTP shown in the sandbox notice to complete login.',
  });
});

const verifyOtpSchema = z.object({
  identifier: z.string().trim().min(3).max(80),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit Demo OTP.'),
});

apiRouter.post('/auth/verify-otp', authLimiter, (req, res) => {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid OTP.' });
    return;
  }
  const { identifier, otp } = parsed.data;
  const result = consumeDemoOtp(identifier, 'login', otp);
  if (!result.valid || !result.userId) {
    res.status(401).json({ error: 'Incorrect or expired Demo OTP. Please try again.' });
    return;
  }
  const user = db.snapshot.users.find((u) => u.id === result.userId && u.active);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }
  const beneficiary = db.snapshot.beneficiaries.find((b) => b.userId === user.id) || null;
  const token = signSessionToken({ userId: user.id, role: user.role, fullName: user.fullName });

  db.appendAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'BENEFICIARY_LOGIN_OTP',
    targetCollection: 'users',
    targetId: user.id,
    summary: 'Beneficiary completed password + Demo OTP login.',
    ipAddress: getClientIp(req),
  });

  res.json({
    token,
    user: sanitizeUser(user),
    beneficiary: beneficiary ? sanitizeBeneficiary(beneficiary) : null,
  });
});

apiRouter.post('/auth/forgot-password/request', authLimiter, (req, res) => {
  const mobile = String(req.body?.mobile || '').trim();
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    res.status(400).json({ error: 'Enter a valid 10-digit registered mobile number starting with 6-9.' });
    return;
  }
  const user = db.snapshot.users.find((u) => u.mobile === mobile && u.role === 'beneficiary');
  if (!user) {
    res.status(404).json({ error: 'No beneficiary account found for that mobile number.' });
    return;
  }
  const demoOtp = issueDemoOtp(user.mobile, user.id, 'reset');
  res.json({
    mobileMasked: maskMobileNumber(user.mobile),
    demoOtpPreview: demoOtp,
    message: 'Demo password reset OTP generated.',
  });
});

const resetPasswordSchema = z.object({
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit registered mobile number.'),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit Demo OTP.'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters long.').max(100),
  confirmNewPassword: z.string().min(8).max(100).optional(),
});

apiRouter.post('/auth/forgot-password/reset', authLimiter, (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Provide mobile number, 6-digit Demo OTP, and new password (min 8 chars).' });
    return;
  }
  const { mobile, otp, newPassword, confirmNewPassword } = parsed.data;
  if (confirmNewPassword !== undefined && newPassword !== confirmNewPassword) {
    res.status(400).json({ error: 'New password and confirmation do not match.' });
    return;
  }
  const result = consumeDemoOtp(mobile, 'reset', otp);
  if (!result.valid || !result.userId) {
    res.status(401).json({ error: 'Invalid or expired Demo OTP.' });
    return;
  }
  const user = db.snapshot.users.find((u) => u.id === result.userId);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  user.passwordHash = hashPassword(newPassword);
  user.updatedAt = new Date().toISOString();
  db.appendAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    action: 'PASSWORD_RESET_COMPLETED',
    targetCollection: 'users',
    targetId: user.id,
    summary: 'Beneficiary completed Demo OTP password reset.',
    ipAddress: getClientIp(req),
  });
  res.json({ success: true, message: 'Password updated successfully. You may now sign in.' });
});

// Sandbox instant beneficiary session (strictly non-privileged beneficiary role)
apiRouter.post('/auth/demo-beneficiary', authLimiter, (req, res) => {
  const demoMobile = '9840012345';
  const existingUser = db.snapshot.users.find((u) => u.mobile === demoMobile && u.role === 'beneficiary');
  let beneficiary = existingUser ? db.snapshot.beneficiaries.find((b) => b.userId === existingUser.id) : undefined;
  const now = new Date().toISOString();

  let user = existingUser;
  if (!user) {
    const userId = db.generateId('usr');
    user = {
      id: userId,
      username: demoMobile,
      mobile: demoMobile,
      fullName: 'Meenakshi Sundaram',
      passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
      role: 'beneficiary',
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    db.snapshot.users.push(user);
  }

  const ownerUserId = user.id;
  if (!beneficiary) {
    beneficiary = {
      id: db.generateId('ben'),
      userId: ownerUserId,
      fullName: 'Meenakshi Sundaram',
      mobile: demoMobile,
      stateCode: 'TN',
      districtCode: 'TN-CHN',
      rationCardRef: 'TN-PDS-2026-4821',
      maskedCardRef: 'XXXX-XXXX-4821',
      cardCategoryCode: 'PHH',
      familySize: 4,
      address: {
        line1: '18 Bharathi Salai, Triplicane',
        locality: 'Chennai Central',
        pincode: '600005',
      },
      verificationStatus: 'verified',
      biometricSimulatedStatus: 'simulated_passed',
      otpVerified: true,
      cardScanReviewed: true,
      createdAt: now,
      updatedAt: now,
    };
    db.snapshot.beneficiaries.push(beneficiary);
    db.commit();
  }

  const token = signSessionToken({ userId: user.id, role: 'beneficiary', fullName: user.fullName });
  res.json({
    token,
    user: sanitizeUser(user),
    beneficiary: sanitizeBeneficiary(beneficiary),
  });
});

// Admin Auth Status, First-Run Claim & Login
apiRouter.get('/auth/admin/status', (_req, res) => {
  const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const existingAdmin = db.snapshot.users.find((u) => u.role === 'admin' && u.active);
  res.json({
    configuredViaEnv: envPasscodeSet,
    claimed: Boolean(existingAdmin),
  });
});

const adminClaimSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  password: z.string().min(8).max(100),
});

apiRouter.post('/auth/admin/claim', authLimiter, (req, res) => {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    res.status(403).json({ error: 'Administrator passcode is managed via environment configuration.' });
    return;
  }
  const existingAdmin = db.snapshot.users.find((u) => u.role === 'admin' && u.active);
  if (existingAdmin) {
    res.status(409).json({ error: 'Demonstration administrator access has already been claimed.' });
    return;
  }
  const parsed = adminClaimSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Provide name and password (min 8 chars).' });
    return;
  }

  const now = new Date().toISOString();
  const adminId = db.generateId('adm');
  db.snapshot.users.push({
    id: adminId,
    username: 'demo-admin',
    mobile: '0000000000',
    fullName: parsed.data.fullName,
    passwordHash: hashPassword(parsed.data.password),
    role: 'admin',
    active: true,
    createdAt: now,
    updatedAt: now,
  });

  db.appendAuditLog({
    actorUserId: adminId,
    actorRole: 'admin',
    action: 'ADMIN_ACCESS_CLAIMED',
    targetCollection: 'users',
    targetId: adminId,
    summary: `Demonstration administrator account claimed by ${parsed.data.fullName}.`,
    ipAddress: getClientIp(req),
  });

  const token = signSessionToken({ userId: adminId, role: 'admin', fullName: parsed.data.fullName });
  res.status(201).json({
    token,
    user: sanitizeUser({
      id: adminId,
      username: 'demo-admin',
      mobile: '0000000000',
      fullName: parsed.data.fullName,
      role: 'admin',
    }),
  });
});

apiRouter.post('/auth/admin/login', authLimiter, (req, res) => {
  const password = String(req.body?.password || '');
  if (!password) {
    res.status(400).json({ error: 'Administrator passcode is required.' });
    return;
  }

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    const a = Buffer.from(password, 'utf-8');
    const b = Buffer.from(envPasscode, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }
    db.appendAuditLog({
      actorUserId: 'env_admin',
      actorRole: 'admin',
      action: 'ADMIN_LOGIN',
      targetCollection: 'users',
      targetId: 'env_admin',
      summary: 'Demonstration administrator signed in via configured passcode.',
      ipAddress: getClientIp(req),
    });
    const token = signSessionToken({ userId: 'env_admin', role: 'admin', fullName: 'Demonstration Administrator' });
    res.json({
      token,
      user: {
        id: 'env_admin',
        username: 'demo-admin',
        mobileMasked: 'XXXXXX0000',
        fullName: 'Demonstration Administrator',
        role: 'admin',
      },
    });
    return;
  }

  const adminUser = db.snapshot.users.find((u) => u.role === 'admin' && u.active);
  if (!adminUser) {
    res.status(404).json({ error: 'Admin access has not been initialized yet. Use first-run setup.' });
    return;
  }
  if (!verifyPassword(password, adminUser.passwordHash)) {
    res.status(401).json({ error: 'Incorrect administrator passcode.' });
    return;
  }

  db.appendAuditLog({
    actorUserId: adminUser.id,
    actorRole: 'admin',
    action: 'ADMIN_LOGIN',
    targetCollection: 'users',
    targetId: adminUser.id,
    summary: 'Demonstration administrator signed in.',
    ipAddress: getClientIp(req),
  });

  const token = signSessionToken({ userId: adminUser.id, role: 'admin', fullName: adminUser.fullName });
  res.json({
    token,
    user: sanitizeUser(adminUser),
  });
});

apiRouter.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const auth = req.auth!;
  if (auth.role === 'admin') {
    res.json({
      user: {
        id: auth.userId,
        username: 'demo-admin',
        mobileMasked: 'XXXXXX0000',
        fullName: auth.fullName,
        role: 'admin',
      },
      beneficiary: null,
    });
    return;
  }
  const user = db.snapshot.users.find((u) => u.id === auth.userId && u.active);
  if (!user) {
    res.status(401).json({ error: 'Account not found or inactive.' });
    return;
  }
  const beneficiary = await db.getOwnedBeneficiary(user.id);
  res.json({
    user: sanitizeUser(user),
    beneficiary: beneficiary ? sanitizeBeneficiary(beneficiary) : null,
  });
});

apiRouter.post('/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  const auth = req.auth!;
  revokeSessionToken(req.rawToken);
  db.appendAuditLog({
    actorUserId: auth.userId,
    actorRole: auth.role,
    action: auth.role === 'admin' ? 'ADMIN_LOGOUT' : 'BENEFICIARY_LOGOUT',
    targetCollection: 'users',
    targetId: auth.userId,
    summary: `${auth.role === 'admin' ? 'Administrator' : 'Beneficiary'} signed out cleanly.`,
    ipAddress: getClientIp(req),
  });
  res.json({ success: true, message: 'Signed out successfully.' });
});

// ---------------------------------------------------------------------------
// BENEFICIARY DASHBOARD, IDENTITY VERIFICATION, ENTITLEMENTS, CHECKOUT
// ---------------------------------------------------------------------------

apiRouter.get('/beneficiary/dashboard', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }

  const billingMonth = getCurrentBillingMonth();
  const ctx = resolveBeneficiaryEligibility(beneficiary, billingMonth);
  const ownedTransactions = await db.getOwnedTransactions(req.auth!.userId, beneficiary.id);
  const recentTransactions = ownedTransactions.slice(0, 5);
  const ownedReceipts = await db.getOwnedReceipts(req.auth!.userId, beneficiary.id);
  const openComplaintsCount = db.snapshot.complaints.filter(
    (c) => c.beneficiaryId === beneficiary.id && c.userId === req.auth!.userId && c.status !== 'resolved',
  ).length;

  const availableProducts = ctx.entitlements.filter(
    (item) => item.inStock && item.remainingQuantity > 0,
  );

  const stateNotices = getMatchingNotificationsForBeneficiary(beneficiary).map((n) => ({
    id: n.id,
    severity: n.severity,
    title: n.title,
    message: n.message,
    stateCode: n.stateCode,
    districtCode: n.districtCode,
    cardCategoryCode: n.cardCategoryCode,
  }));

  const notifications = [
    ...(beneficiary.verificationStatus !== 'verified'
      ? [
          {
            id: 'notif_verify',
            severity: 'warning',
            title: 'Identity verification pending',
            message: 'Complete demonstration card scan and simulated verification before placing monthly ration orders.',
          },
        ]
      : []),
    {
      id: 'notif_cycle',
      severity: 'info',
      title: `Monthly allocation status (${billingMonth}): ${ctx.eligibility.badgeLabel}`,
      message: `${ctx.state?.name || beneficiary.stateCode} demonstration rules applied for ${beneficiary.cardCategoryCode} card category.`,
    },
    ...(openComplaintsCount > 0
      ? [
          {
            id: 'notif_complaints',
            severity: 'info',
            title: `${openComplaintsCount} open support ticket(s)`,
            message: 'Track ticket progress in the Help & Support center.',
          },
        ]
      : []),
    ...stateNotices,
  ];

  res.json({
    billingMonth,
    centralConfig: db.snapshot.centralConfig,
    beneficiary: sanitizeBeneficiary(beneficiary),
    rationCard: ctx.rationCard ? sanitizeRationCard(ctx.rationCard) : null,
    state: ctx.state,
    district: ctx.district,
    cardCategory: ctx.cardCategory,
    eligibility: ctx.eligibility,
    entitlements: ctx.entitlements,
    availableProducts,
    recentTransactions,
    totalTransactionsCount: ownedTransactions.length,
    receiptsCount: ownedReceipts.length,
    notifications,
  });
});

const cardScanSchema = z.object({
  useSampleCard: z.boolean().optional(),
  imageDataUrl: z.string().max(3_200_000).optional(),
  fileName: z.string().max(120).optional(),
});

apiRouter.post('/beneficiary/verify-card-scan', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const parsed = cardScanSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid upload payload.' });
    return;
  }

  if (!parsed.data.useSampleCard) {
    const dataUrl = parsed.data.imageDataUrl || '';
    const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Upload a valid PNG, JPEG, or WebP image (max 2 MB).' });
      return;
    }
    const byteLength = Buffer.byteLength(match[2], 'base64');
    if (byteLength > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Uploaded file exceeds the 2 MB demonstration limit.' });
      return;
    }
  }

  const state = db.snapshot.states.find((s) => s.code === beneficiary.stateCode);
  const district = db.snapshot.districts.find((d) => d.code === beneficiary.districtCode);
  const now = new Date().toISOString();

  beneficiary.cardScanReviewed = true;
  if (beneficiary.verificationStatus === 'unverified') {
    beneficiary.verificationStatus = 'pending';
  }
  beneficiary.lastVerificationAttemptAt = now;
  beneficiary.updatedAt = now;
  db.commit();

  const demoOtp = issueDemoOtp(beneficiary.mobile, req.auth!.userId, 'verify');
  const scanReferenceId = `SCAN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  res.json({
    scanReferenceId,
    scannedAt: now,
    mobileMasked: maskMobileNumber(beneficiary.mobile),
    extractedData: {
      holderName: beneficiary.fullName,
      maskedCardRef: beneficiary.maskedCardRef,
      stateName: state?.name || beneficiary.stateCode,
      districtName: district?.name || beneficiary.districtCode,
      cardCategoryCode: beneficiary.cardCategoryCode,
      familyMembersCount: beneficiary.familySize,
      cardValidityStatus: 'Active (Fictional Demonstration Sample)',
    },
    demoOtpPreview: demoOtp,
    notice: 'Simulated card scanning complete using fictional demonstration data. This is not an official Aadhaar or government verification.',
  });
});

apiRouter.post('/beneficiary/verify-request-otp', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const demoOtp = issueDemoOtp(beneficiary.mobile, req.auth!.userId, 'verify');
  res.json({
    mobileMasked: maskMobileNumber(beneficiary.mobile),
    demoOtpPreview: demoOtp,
    message: 'Fresh 6-digit Demo OTP generated for verification.',
  });
});

const completeVerificationSchema = z.object({
  reviewedConfirmed: z.literal(true, {
    message: 'Confirm that you have reviewed the extracted demonstration card information.',
  }),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit Demo OTP.'),
  simulatedBiometricConfirmed: z.boolean(),
  simulateFailure: z.boolean().optional(),
});

apiRouter.post('/beneficiary/complete-verification', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const parsed = completeVerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please review extracted card info, enter the Demo OTP, and complete simulated verification.',
      retryable: true,
    });
    return;
  }

  const now = new Date().toISOString();

  if (parsed.data.simulateFailure || !parsed.data.simulatedBiometricConfirmed) {
    const failureMsg = 'Simulated terminal check did not pass. No real biometric data was captured. Please retry the simulated verification check.';
    beneficiary.biometricSimulatedStatus = 'simulated_failed';
    beneficiary.lastVerificationAttemptAt = now;
    beneficiary.lastVerificationError = failureMsg;
    beneficiary.updatedAt = now;

    db.appendAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: 'beneficiary',
      action: 'IDENTITY_VERIFICATION_FAILED',
      targetCollection: 'beneficiaries',
      targetId: beneficiary.id,
      summary: `Simulated verification retry triggered for ${beneficiary.maskedCardRef}.`,
      ipAddress: getClientIp(req),
    });

    res.status(400).json({
      error: failureMsg,
      retryable: true,
      beneficiary: sanitizeBeneficiary(beneficiary),
    });
    return;
  }

  const otpCheck = consumeDemoOtp(beneficiary.mobile, 'verify', parsed.data.otp);
  if (!otpCheck.valid) {
    const otpError = 'Incorrect or expired Demo OTP. Request a fresh Demo OTP and retry verification.';
    beneficiary.lastVerificationAttemptAt = now;
    beneficiary.lastVerificationError = otpError;
    beneficiary.updatedAt = now;

    db.appendAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: 'beneficiary',
      action: 'IDENTITY_VERIFICATION_FAILED',
      targetCollection: 'beneficiaries',
      targetId: beneficiary.id,
      summary: `Demo OTP mismatch during verification for ${beneficiary.maskedCardRef}.`,
      ipAddress: getClientIp(req),
    });

    res.status(401).json({
      error: otpError,
      retryable: true,
      beneficiary: sanitizeBeneficiary(beneficiary),
    });
    return;
  }

  beneficiary.cardScanReviewed = true;
  beneficiary.otpVerified = true;
  beneficiary.biometricSimulatedStatus = 'simulated_passed';
  beneficiary.verificationStatus = 'verified';
  beneficiary.verifiedAt = now;
  beneficiary.lastVerificationAttemptAt = now;
  beneficiary.lastVerificationError = undefined;
  beneficiary.updatedAt = now;

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'beneficiary',
    action: 'IDENTITY_VERIFICATION_COMPLETED',
    targetCollection: 'beneficiaries',
    targetId: beneficiary.id,
    summary: `Beneficiary ${beneficiary.maskedCardRef} completed simulated demonstration identity verification at ${now}.`,
    ipAddress: getClientIp(req),
  });

  res.json({
    beneficiary: sanitizeBeneficiary(beneficiary),
    verifiedAt: now,
    message: 'Demonstration identity and ration card verification completed successfully.',
  });
});

apiRouter.get('/beneficiary/entitlements', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const billingMonth = getCurrentBillingMonth();
  const ctx = resolveBeneficiaryEligibility(beneficiary, billingMonth);
  const unavailableProducts = computeUnavailableProductsForBeneficiary(beneficiary, ctx.entitlements);
  const ownedTransactions = await db.getOwnedTransactions(req.auth!.userId, beneficiary.id);
  const recentEntitlementHistory = ownedTransactions.slice(0, 10);

  const stateNotifications = getMatchingNotificationsForBeneficiary(beneficiary);

  res.json({
    billingMonth,
    centralConfig: db.snapshot.centralConfig,
    beneficiary: sanitizeBeneficiary(beneficiary),
    rationCard: ctx.rationCard ? sanitizeRationCard(ctx.rationCard) : null,
    state: ctx.state,
    district: ctx.district,
    cardCategory: ctx.cardCategory,
    eligibility: ctx.eligibility,
    entitlements: ctx.entitlements,
    unavailableProducts,
    recentEntitlementHistory,
    stateNotifications,
  });
});

const validateEntitlementSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            productId: z.string().min(1),
            quantity: z.number().finite().positive().max(100),
          })
          .strict(),
      )
      .min(1, 'Select at least one eligible commodity to validate.'),
  })
  .strict();

apiRouter.post('/beneficiary/entitlements/validate', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const parsed = validateEntitlementSchema.safeParse(req.body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const message =
      issue?.code === 'unrecognized_keys'
        ? 'Unexpected fields in request payload are rejected; unit prices, subsidies, and order totals are calculated server-side.'
        : issue?.message || 'Invalid entitlement selection.';
    res.status(400).json({ valid: false, error: message });
    return;
  }

  const billingMonth = getCurrentBillingMonth();
  const validation = validateRequestedEntitlementItems(beneficiary, parsed.data.items, billingMonth);
  if (!validation.ok) {
    res.status(validation.status).json({
      valid: false,
      code: validation.code,
      error: validation.error,
    });
    return;
  }

  const freeItems = validation.lineItems.filter((item) => item.beneficiaryUnitPrice === 0);
  const subsidizedItems = validation.lineItems.filter((item) => item.beneficiaryUnitPrice > 0);

  res.json({
    valid: true,
    billingMonth,
    eligibility: validation.eligibility,
    totalBasePrice: validation.totalBasePrice,
    totalSubsidy: validation.totalSubsidy,
    totalPayable: validation.totalPayable,
    validatedItems: validation.lineItems,
    freeItems,
    subsidizedItems,
  });
});

function containsRawCardDigits(value?: string): boolean {
  if (!value) return false;
  const digitsOnly = value.replace(/\D/g, '');
  return digitsOnly.length >= 12;
}

const ALLOWED_SANDBOX_CARD_TOKENS = new Set([
  'DEMO-RUPAY-4012',
  'DEMO-VISA-0001',
  'DEMO-MASTERCARD-8890',
]);

const initiatePaymentSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            productId: z.string().min(1),
            quantity: z.number().finite().positive().max(100),
          })
          .strict(),
      )
      .min(1, 'Select at least one commodity before initiating payment.'),
    paymentMethod: z.enum(['upi', 'card', 'netbanking']),
    maskedHandle: z.string().trim().min(2).max(60).optional(),
  })
  .strict();

apiRouter.post('/payments/initiate', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }

  const parsed = initiatePaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const message =
      issue?.code === 'unrecognized_keys'
        ? 'Unexpected fields in payment initiation request are rejected; amounts are calculated server-side.'
        : issue?.message || 'Invalid payment initiation request.';
    res.status(400).json({ error: message });
    return;
  }

  if (containsRawCardDigits(parsed.data.maskedHandle)) {
    res.status(400).json({
      error: 'Never enter real card or account numbers. Select one of the pre-configured sandbox tokens or demo handles.',
    });
    return;
  }

  if (parsed.data.paymentMethod === 'card') {
    const chosenToken = parsed.data.maskedHandle || 'DEMO-RUPAY-4012';
    if (!ALLOWED_SANDBOX_CARD_TOKENS.has(chosenToken)) {
      res.status(400).json({ error: 'Select an approved pre-configured sandbox card token.' });
      return;
    }
  }

  const billingMonth = getCurrentBillingMonth();
  const validation = validateRequestedEntitlementItems(beneficiary, parsed.data.items, billingMonth);
  if (!validation.ok) {
    res.status(validation.status).json({ error: validation.error, code: validation.code });
    return;
  }

  const { lineItems, totalBasePrice, totalSubsidy, totalPayable, state, district } = validation;
  if (totalPayable <= 0) {
    res.status(400).json({
      error: 'Payable amount is ₹0.00. Use the dedicated zero-payment confirmation process instead of the payment gateway.',
    });
    return;
  }

  const totalQuantity = Number(lineItems.reduce((sum, item) => sum + item.quantity, 0).toFixed(2));
  const nowDate = new Date();
  const now = nowDate.toISOString();
  const expiresAt = new Date(nowDate.getTime() + 15 * 60 * 1000).toISOString();
  const paymentId = db.generateId('pay');
  const orderId = db.generateId('ord');
  const txCode = `TXN-${billingMonth.replace('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const orderNumber = `ORD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const gatewayRef = `SBX-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const receiptNumber = `RCP-${billingMonth.replace('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const verificationCode = `VER-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const maskedHandle =
    parsed.data.maskedHandle ||
    (parsed.data.paymentMethod === 'upi'
      ? 'beneficiary@demo-upi'
      : parsed.data.paymentMethod === 'card'
        ? 'DEMO-RUPAY-4012'
        : 'State Demo Bank');

  // Supersede any open pending sandbox payment sessions for this beneficiary to prevent duplicate pending records
  for (const prevPay of db.snapshot.paymentRecords) {
    if (prevPay.beneficiaryId === beneficiary.id && prevPay.status === 'pending') {
      prevPay.status = 'cancelled';
      prevPay.cancelledAt = now;
      prevPay.cancellationReason = 'Superseded by a new sandbox payment session.';
    }
  }
  for (const prevOrd of db.snapshot.orders) {
    if (prevOrd.beneficiaryId === beneficiary.id && prevOrd.status === 'pending') {
      prevOrd.status = 'cancelled';
      prevOrd.updatedAt = now;
    }
  }
  for (const prevTx of db.snapshot.transactions) {
    if (prevTx.beneficiaryId === beneficiary.id && prevTx.paymentStatus === 'pending') {
      prevTx.paymentStatus = 'cancelled';
      prevTx.updatedAt = now;
    }
  }

  // Create pending order, transaction, and payment records (quota/inventory are NOT deducted until verified success)
  db.snapshot.orders.push({
    id: orderId,
    orderNumber,
    beneficiaryId: beneficiary.id,
    userId: req.auth!.userId,
    stateCode: beneficiary.stateCode,
    districtCode: beneficiary.districtCode,
    billingMonth,
    items: lineItems,
    totalBasePrice,
    totalSubsidy,
    totalPayable,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  });

  const txRecord = {
    id: db.generateId('tx'),
    transactionId: txCode,
    orderId,
    beneficiaryId: beneficiary.id,
    userId: req.auth!.userId,
    beneficiaryName: beneficiary.fullName,
    maskedCardRef: beneficiary.maskedCardRef,
    stateCode: beneficiary.stateCode,
    stateName: state?.name || beneficiary.stateCode,
    districtCode: beneficiary.districtCode,
    districtName: district?.name || beneficiary.districtCode,
    cardCategoryCode: beneficiary.cardCategoryCode,
    billingMonth,
    items: lineItems,
    totalQuantity,
    totalBasePrice,
    totalAmount: totalPayable,
    totalSubsidy,
    paymentMethod: parsed.data.paymentMethod,
    paymentStatus: 'pending' as const,
    gatewayRef,
    verificationStatus: beneficiary.verificationStatus,
    receiptNumber,
    verificationCode,
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.transactions.push(txRecord);

  db.snapshot.paymentRecords.push({
    id: paymentId,
    transactionId: txCode,
    orderId,
    beneficiaryId: beneficiary.id,
    userId: req.auth!.userId,
    gatewayRef,
    method: parsed.data.paymentMethod,
    maskedHandle,
    amount: totalPayable,
    status: 'pending',
    expiresAt,
    createdAt: now,
  });

  const gatewayToken = signSandboxGatewayToken({
    paymentId,
    gatewayRef,
    userId: req.auth!.userId,
    amount: totalPayable,
  });

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'beneficiary',
    action: 'PAYMENT_INITIATED',
    targetCollection: 'paymentRecords',
    targetId: paymentId,
    summary: `Initiated ${parsed.data.paymentMethod.toUpperCase()} sandbox payment ${gatewayRef} (${txCode}) for ₹${totalPayable.toFixed(2)}.`,
    ipAddress: getClientIp(req),
  });

  res.status(201).json({
    paymentId,
    gatewayRef,
    transactionId: txCode,
    orderNumber,
    gatewayToken,
    amount: totalPayable,
    totalBasePrice,
    totalSubsidy,
    totalQuantity,
    method: parsed.data.paymentMethod,
    maskedHandle,
    status: 'pending',
    expiresAt,
    items: lineItems,
    transaction: txRecord,
  });
});

const verifyPaymentSchema = z
  .object({
    paymentId: z.string().min(1),
    gatewayRef: z.string().min(1),
    gatewayToken: z.string().min(1),
    outcome: z.enum(['success', 'failure', 'cancelled']),
    failureReason: z.string().trim().max(200).optional(),
  })
  .strict();

apiRouter.post('/payments/verify', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }

  const parsed = verifyPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    res.status(400).json({ error: issue?.message || 'Invalid payment verification payload.' });
    return;
  }

  const tokenPayload = verifySandboxGatewayToken(parsed.data.gatewayToken);
  if (
    !tokenPayload ||
    tokenPayload.userId !== req.auth!.userId ||
    tokenPayload.paymentId !== parsed.data.paymentId ||
    tokenPayload.gatewayRef !== parsed.data.gatewayRef
  ) {
    res.status(403).json({ error: 'Invalid or expired sandbox gateway verification token.' });
    return;
  }

  const paymentRecord = db.snapshot.paymentRecords.find(
    (p) =>
      p.id === parsed.data.paymentId &&
      p.gatewayRef === parsed.data.gatewayRef &&
      p.userId === req.auth!.userId,
  );
  if (!paymentRecord) {
    res.status(404).json({ error: 'Initiated payment session not found.' });
    return;
  }

  if (paymentRecord.status !== 'pending') {
    res.status(409).json({
      error: `Payment session ${paymentRecord.gatewayRef} has already been finalized with status '${paymentRecord.status}'.`,
    });
    return;
  }

  const order = db.snapshot.orders.find(
    (o) => o.id === paymentRecord.orderId && o.beneficiaryId === beneficiary.id,
  );
  const txRecord = db.snapshot.transactions.find(
    (t) => t.transactionId === paymentRecord.transactionId && t.beneficiaryId === beneficiary.id,
  );

  if (!order || !txRecord || order.status !== 'pending') {
    res.status(404).json({ error: 'Associated pending ration order not found.' });
    return;
  }

  if (paymentRecord.expiresAt && Date.parse(paymentRecord.expiresAt) < Date.now()) {
    const expiredAt = new Date().toISOString();
    paymentRecord.status = 'failed';
    paymentRecord.failureReason = 'Sandbox payment session expired before verification.';
    order.status = 'failed';
    order.updatedAt = expiredAt;
    txRecord.paymentStatus = 'failed';
    txRecord.updatedAt = expiredAt;
    db.commit();
    res.status(410).json({ error: 'Sandbox payment session expired. Please initiate a fresh payment.' });
    return;
  }

  const now = new Date().toISOString();

  if (parsed.data.outcome === 'cancelled') {
    const reason = parsed.data.failureReason || 'Cancelled by beneficiary during sandbox payment confirmation.';
    paymentRecord.status = 'cancelled';
    paymentRecord.cancelledAt = now;
    paymentRecord.cancellationReason = reason;
    order.status = 'cancelled';
    order.updatedAt = now;
    txRecord.paymentStatus = 'cancelled';
    txRecord.updatedAt = now;

    db.appendAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: 'beneficiary',
      action: 'PAYMENT_SANDBOX_CANCELLED',
      targetCollection: 'paymentRecords',
      targetId: paymentRecord.id,
      summary: `Cancelled sandbox payment ${paymentRecord.gatewayRef} (${txRecord.transactionId}) without deducting quota or stock.`,
      ipAddress: getClientIp(req),
    });

    res.json({
      status: 'cancelled',
      message: 'Payment was cancelled in sandbox mode. Monthly entitlement and stock were not deducted.',
      transaction: txRecord,
      paymentRecord,
      gatewayRef: paymentRecord.gatewayRef,
    });
    return;
  }

  if (parsed.data.outcome === 'failure') {
    const reason = parsed.data.failureReason || 'Simulated gateway decline requested in sandbox mode.';
    paymentRecord.status = 'failed';
    paymentRecord.failureReason = reason;
    order.status = 'failed';
    order.updatedAt = now;
    txRecord.paymentStatus = 'failed';
    txRecord.updatedAt = now;

    db.appendAuditLog({
      actorUserId: req.auth!.userId,
      actorRole: 'beneficiary',
      action: 'PAYMENT_SANDBOX_FAILED',
      targetCollection: 'paymentRecords',
      targetId: paymentRecord.id,
      summary: `Simulated failure for ${paymentRecord.gatewayRef} (${txRecord.transactionId}, ₹${paymentRecord.amount.toFixed(2)}).`,
      ipAddress: getClientIp(req),
    });

    res.status(402).json({
      status: 'failed',
      error: 'Simulated payment failed in gateway sandbox. Your monthly entitlement and stock were not deducted. You may retry.',
      transaction: txRecord,
      paymentRecord,
      gatewayRef: paymentRecord.gatewayRef,
    });
    return;
  }

  // outcome === 'success': Re-validate quota & stock atomically right before marking order paid/confirmed
  const revalidation = validateRequestedEntitlementItems(
    beneficiary,
    order.items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
    order.billingMonth,
  );
  if (!revalidation.ok) {
    paymentRecord.status = 'failed';
    paymentRecord.failureReason = revalidation.error;
    order.status = 'failed';
    order.updatedAt = now;
    txRecord.paymentStatus = 'failed';
    txRecord.updatedAt = now;
    db.commit();

    res.status(revalidation.status).json({
      status: 'failed',
      error: revalidation.error,
      code: revalidation.code,
      transaction: txRecord,
    });
    return;
  }

  if (revalidation.totalPayable !== paymentRecord.amount) {
    paymentRecord.status = 'failed';
    paymentRecord.failureReason = 'Configured rule pricing changed before settlement.';
    order.status = 'failed';
    order.updatedAt = now;
    txRecord.paymentStatus = 'failed';
    txRecord.updatedAt = now;
    db.commit();

    res.status(409).json({
      status: 'failed',
      error: 'Pricing rules changed since payment initiation. Please re-initiate payment.',
      transaction: txRecord,
    });
    return;
  }

  // Deduct district inventory atomically
  for (const item of order.items) {
    const inv = db.snapshot.inventory.find(
      (i) =>
        i.stateCode === beneficiary.stateCode &&
        i.districtCode === beneficiary.districtCode &&
        i.productId === item.productId,
    );
    if (inv) {
      inv.stockQuantity = Math.max(0, Number((inv.stockQuantity - item.quantity).toFixed(2)));
      inv.updatedAt = now;
    }
  }

  paymentRecord.status = 'success';
  paymentRecord.verifiedAt = now;
  order.status = 'confirmed';
  order.updatedAt = now;
  txRecord.paymentStatus = 'success';
  txRecord.updatedAt = now;

  const receiptRecord = {
    id: db.generateId('rcp'),
    receiptNumber: txRecord.receiptNumber,
    transactionId: txRecord.transactionId,
    beneficiaryId: beneficiary.id,
    verificationCode: txRecord.verificationCode,
    issuedAt: now,
    payloadSummary: {
      beneficiaryName: beneficiary.fullName,
      maskedCardRef: beneficiary.maskedCardRef,
      stateName: txRecord.stateName,
      districtName: txRecord.districtName,
      cardCategoryCode: beneficiary.cardCategoryCode,
      paymentMethod: txRecord.paymentMethod,
      gatewayRef: paymentRecord.gatewayRef,
      subtotal: txRecord.totalBasePrice ?? Number((txRecord.totalAmount + txRecord.totalSubsidy).toFixed(2)),
      totalAmount: txRecord.totalAmount,
      totalSubsidy: txRecord.totalSubsidy,
      paymentStatus: 'success' as const,
      verificationStatus: beneficiary.verificationStatus,
      itemsCount: order.items.length,
    },
  };
  db.snapshot.receipts.push(receiptRecord);

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'beneficiary',
    action: 'PAYMENT_VERIFIED_SUCCESS',
    targetCollection: 'transactions',
    targetId: txRecord.id,
    summary: `Verified sandbox payment ${paymentRecord.gatewayRef} and confirmed ${order.orderNumber} (${txRecord.transactionId}) for ₹${txRecord.totalAmount.toFixed(2)}.`,
    ipAddress: getClientIp(req),
  });

  res.json({
    status: 'success',
    transaction: txRecord,
    receipt: receiptRecord,
    paymentRecord,
    gatewayRef: paymentRecord.gatewayRef,
  });
});

const zeroPaymentConfirmSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            productId: z.string().min(1),
            quantity: z.number().finite().positive().max(100),
          })
          .strict(),
      )
      .min(1, 'Select at least one free eligible commodity to confirm.'),
  })
  .strict();

apiRouter.post('/orders/confirm-zero-payment', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  if (db.snapshot.centralConfig?.zeroPaymentConfirmationEnabled === false) {
    res.status(403).json({
      error: 'Zero-payment confirmation is currently disabled by Central platform configuration.',
    });
    return;
  }
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }

  const parsed = zeroPaymentConfirmSchema.safeParse(req.body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const message =
      issue?.code === 'unrecognized_keys'
        ? 'Unexpected fields in zero-payment confirmation request are rejected; amounts are calculated server-side.'
        : issue?.message || 'Invalid zero-payment order confirmation request.';
    res.status(400).json({ error: message });
    return;
  }

  const billingMonth = getCurrentBillingMonth();
  const recentCutoffMs = Date.now() - 4000;
  const recentConfirmed = db.snapshot.orders.find(
    (o) =>
      o.beneficiaryId === beneficiary.id &&
      o.billingMonth === billingMonth &&
      o.status === 'confirmed' &&
      Date.parse(o.createdAt) >= recentCutoffMs &&
      JSON.stringify(o.items.map((i) => ({ productId: i.productId, quantity: i.quantity }))) ===
        JSON.stringify(parsed.data.items.map((i) => ({ productId: i.productId, quantity: i.quantity }))),
  );
  if (recentConfirmed) {
    res.status(409).json({
      error: 'Duplicate monthly entitlement submission detected. Your order has already been confirmed for this cycle.',
    });
    return;
  }

  const validation = validateRequestedEntitlementItems(beneficiary, parsed.data.items, billingMonth);
  if (!validation.ok) {
    res.status(validation.status).json({ error: validation.error, code: validation.code });
    return;
  }

  const { lineItems, totalBasePrice, totalSubsidy, totalPayable, state, district } = validation;
  if (totalPayable > 0) {
    res.status(400).json({
      error: `Selected items have a payable balance of ₹${totalPayable.toFixed(2)}. Use UPI, Card, or Net Banking sandbox payment instead of zero-payment confirmation.`,
    });
    return;
  }

  const totalQuantity = Number(lineItems.reduce((sum, item) => sum + item.quantity, 0).toFixed(2));
  const now = new Date().toISOString();
  const txCode = `TXN-${billingMonth.replace('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const orderNumber = `ORD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const orderId = db.generateId('ord');
  const gatewayRef = `ZRO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const receiptNumber = `RCP-${billingMonth.replace('-', '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const verificationCode = `VER-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  for (const item of lineItems) {
    const inv = db.snapshot.inventory.find(
      (i) =>
        i.stateCode === beneficiary.stateCode &&
        i.districtCode === beneficiary.districtCode &&
        i.productId === item.productId,
    );
    if (inv) {
      inv.stockQuantity = Math.max(0, Number((inv.stockQuantity - item.quantity).toFixed(2)));
      inv.updatedAt = now;
    }
  }

  db.snapshot.orders.push({
    id: orderId,
    orderNumber,
    beneficiaryId: beneficiary.id,
    userId: req.auth!.userId,
    stateCode: beneficiary.stateCode,
    districtCode: beneficiary.districtCode,
    billingMonth,
    items: lineItems,
    totalBasePrice,
    totalSubsidy,
    totalPayable: 0,
    status: 'confirmed',
    createdAt: now,
    updatedAt: now,
  });

  const txRecord = {
    id: db.generateId('tx'),
    transactionId: txCode,
    orderId,
    beneficiaryId: beneficiary.id,
    userId: req.auth!.userId,
    beneficiaryName: beneficiary.fullName,
    maskedCardRef: beneficiary.maskedCardRef,
    stateCode: beneficiary.stateCode,
    stateName: state?.name || beneficiary.stateCode,
    districtCode: beneficiary.districtCode,
    districtName: district?.name || beneficiary.districtCode,
    cardCategoryCode: beneficiary.cardCategoryCode,
    billingMonth,
    items: lineItems,
    totalQuantity,
    totalBasePrice,
    totalAmount: 0,
    totalSubsidy,
    paymentMethod: 'zero_payment' as const,
    paymentStatus: 'success' as const,
    gatewayRef,
    verificationStatus: beneficiary.verificationStatus,
    receiptNumber,
    verificationCode,
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.transactions.push(txRecord);

  db.snapshot.paymentRecords.push({
    id: db.generateId('pay'),
    transactionId: txCode,
    orderId,
    beneficiaryId: beneficiary.id,
    userId: req.auth!.userId,
    gatewayRef,
    method: 'zero_payment',
    maskedHandle: 'ZERO-SUBSIDY-CONFIRM',
    amount: 0,
    status: 'success',
    verifiedAt: now,
    createdAt: now,
  });

  const receiptRecord = {
    id: db.generateId('rcp'),
    receiptNumber,
    transactionId: txCode,
    beneficiaryId: beneficiary.id,
    verificationCode,
    issuedAt: now,
    payloadSummary: {
      beneficiaryName: beneficiary.fullName,
      maskedCardRef: beneficiary.maskedCardRef,
      stateName: state?.name || beneficiary.stateCode,
      districtName: district?.name || beneficiary.districtCode,
      cardCategoryCode: beneficiary.cardCategoryCode,
      paymentMethod: 'zero_payment' as const,
      gatewayRef,
      subtotal: totalBasePrice,
      totalAmount: 0,
      totalSubsidy,
      paymentStatus: 'success' as const,
      verificationStatus: beneficiary.verificationStatus,
      itemsCount: lineItems.length,
    },
  };
  db.snapshot.receipts.push(receiptRecord);

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'beneficiary',
    action: 'ZERO_PAYMENT_ENTITLEMENT_CONFIRMED',
    targetCollection: 'transactions',
    targetId: txRecord.id,
    summary: `Confirmed zero-payment entitlement order ${orderNumber} (${txCode}) across ${lineItems.length} item(s) with ₹${totalSubsidy.toFixed(2)} demonstration subsidy.`,
    ipAddress: getClientIp(req),
  });

  res.status(201).json({
    transaction: txRecord,
    receipt: receiptRecord,
    gatewayRef,
  });
});

apiRouter.post('/orders/checkout', requireAuth, requireRole('beneficiary'), (_req: AuthenticatedRequest, res) => {
  res.status(410).json({
    error: 'Direct checkout is retired. Use /api/orders/confirm-zero-payment for ₹0.00 entitlements or /api/payments/initiate followed by /api/payments/verify.',
  });
});

apiRouter.get('/beneficiary/transactions', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const ownedTransactions = await db.getOwnedTransactions(req.auth!.userId, beneficiary.id);
  const statusQuery = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';
  const monthQuery = typeof req.query.billingMonth === 'string' ? req.query.billingMonth.trim() : '';
  const methodQuery = typeof req.query.paymentMethod === 'string' ? req.query.paymentMethod.trim().toLowerCase() : '';
  const searchQuery = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

  const transactions = ownedTransactions.filter((tx) => {
    if (statusQuery && statusQuery !== 'all' && tx.paymentStatus !== statusQuery) return false;
    if (monthQuery && monthQuery !== 'all' && tx.billingMonth !== monthQuery) return false;
    if (methodQuery && methodQuery !== 'all' && tx.paymentMethod !== methodQuery) return false;
    if (searchQuery) {
      const hit =
        tx.transactionId.toLowerCase().includes(searchQuery) ||
        tx.receiptNumber.toLowerCase().includes(searchQuery) ||
        (tx.gatewayRef || '').toLowerCase().includes(searchQuery) ||
        tx.billingMonth.toLowerCase().includes(searchQuery) ||
        tx.items.some((i) => i.productName.toLowerCase().includes(searchQuery));
      if (!hit) return false;
    }
    return true;
  });

  res.json({ transactions });
});

apiRouter.get('/beneficiary/transactions/:transactionId', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const detail = await db.getOwnedTransactionDetail(
    req.auth!.userId,
    beneficiary.id,
    String(req.params.transactionId),
  );
  if (!detail) {
    res.status(404).json({ error: 'Transaction not found.' });
    return;
  }
  res.json({
    transaction: detail.transaction,
    receipt: detail.receipt,
    paymentRecord: detail.paymentRecord,
    orderSummary: detail.order
      ? {
          orderNumber: detail.order.orderNumber,
          status: detail.order.status,
          createdAt: detail.order.createdAt,
        }
      : null,
  });
});

apiRouter.get('/beneficiary/receipts', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const receipts = await db.getOwnedReceipts(req.auth!.userId, beneficiary.id);
  res.json({ receipts });
});

apiRouter.get('/beneficiary/receipts/:receiptNumber', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const receipts = await db.getOwnedReceipts(req.auth!.userId, beneficiary.id);
  const match = receipts.find(
    ({ receipt }) =>
      receipt.receiptNumber === req.params.receiptNumber || receipt.transactionId === req.params.receiptNumber,
  );
  if (!match) {
    res.status(404).json({ error: 'Receipt reference not found for your beneficiary account.' });
    return;
  }
  res.json(match);
});

// Beneficiary Complaints
apiRouter.get('/beneficiary/complaints', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const complaints = db.snapshot.complaints
    .filter((c) => c.beneficiaryId === beneficiary.id && c.userId === req.auth!.userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ complaints });
});

const complaintSchema = z.object({
  category: z.enum(['entitlement', 'quality', 'payment', 'verification', 'portal']),
  subject: z.string().trim().min(4).max(120),
  description: z.string().trim().min(10).max(1200),
});

apiRouter.post('/beneficiary/complaints', requireAuth, requireRole('beneficiary'), async (req: AuthenticatedRequest, res) => {
  const beneficiary = await db.getOwnedBeneficiary(req.auth!.userId);
  if (!beneficiary) {
    res.status(404).json({ error: 'Beneficiary profile not found.' });
    return;
  }
  const parsed = complaintSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid complaint fields.' });
    return;
  }

  const now = new Date().toISOString();
  const ticketNumber = `GRV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const complaint = {
    id: db.generateId('cmp'),
    ticketNumber,
    userId: req.auth!.userId,
    beneficiaryId: beneficiary.id,
    beneficiaryName: beneficiary.fullName,
    category: parsed.data.category,
    subject: parsed.data.subject,
    description: parsed.data.description,
    stateCode: beneficiary.stateCode,
    districtCode: beneficiary.districtCode,
    status: 'open' as const,
    resolutionNotes: '',
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.complaints.unshift(complaint);

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'beneficiary',
    action: 'COMPLAINT_FILED',
    targetCollection: 'complaints',
    targetId: complaint.id,
    summary: `Ticket ${ticketNumber} filed (${parsed.data.category}): ${parsed.data.subject}.`,
    ipAddress: getClientIp(req),
  });

  res.status(201).json({ complaint });
});

// ---------------------------------------------------------------------------
// ADMINISTRATION MODULE (ROLE-BASED ACCESS CONTROL: ADMIN ONLY)
// ---------------------------------------------------------------------------

apiRouter.use('/admin', requireAuth, requireRole('admin'));

apiRouter.get('/admin/overview', (_req, res) => {
  const totalBeneficiaries = db.snapshot.beneficiaries.length;
  const verifiedBeneficiaries = db.snapshot.beneficiaries.filter((b) => b.verificationStatus === 'verified').length;
  const totalTransactions = db.snapshot.transactions.length;
  const successfulTransactionsList = db.snapshot.transactions.filter((t) => t.paymentStatus === 'success');
  const successfulTransactions = successfulTransactionsList.length;
  const failedPayments = db.snapshot.paymentRecords.filter((p) => p.status === 'failed').length;
  const cancelledPayments = db.snapshot.paymentRecords.filter((p) => p.status === 'cancelled').length;
  const pendingPayments = db.snapshot.paymentRecords.filter((p) => p.status === 'pending').length;
  const availableProducts = db.snapshot.products.filter((p) => p.active).length;
  const totalProducts = db.snapshot.products.length;
  const totalInventoryUnits = Number(
    db.snapshot.inventory.reduce((sum, i) => sum + i.stockQuantity, 0).toFixed(2),
  );
  const lowStockCount = db.snapshot.inventory.filter((i) => i.stockQuantity <= i.reorderLevel).length;
  const totalComplaints = db.snapshot.complaints.length;
  const openComplaintsCount = db.snapshot.complaints.filter((c) => c.status !== 'resolved').length;
  const totalPayableAmount = successfulTransactionsList.reduce((sum, t) => sum + t.totalAmount, 0);
  const totalSubsidyDisbursed = successfulTransactionsList.reduce((sum, t) => sum + t.totalSubsidy, 0);

  res.json({
    stats: {
      totalBeneficiaries,
      verifiedBeneficiaries,
      totalRationCards: db.snapshot.rationCards.length,
      activeStates: db.snapshot.states.filter((s) => s.active).length,
      totalStates: db.snapshot.states.length,
      activeDistricts: db.snapshot.districts.filter((d) => d.active).length,
      totalDistricts: db.snapshot.districts.length,
      totalTransactions,
      successfulTransactions,
      failedPayments,
      cancelledPayments,
      pendingPayments,
      availableProducts,
      totalProducts,
      totalInventoryUnits,
      lowStockCount,
      totalComplaints,
      openComplaintsCount,
      totalPayableAmount: Number(totalPayableAmount.toFixed(2)),
      totalSubsidyDisbursed: Number(totalSubsidyDisbursed.toFixed(2)),
    },
  });
});

apiRouter.get('/admin/beneficiaries', (_req, res) => {
  const list = db.snapshot.beneficiaries.map(sanitizeBeneficiary);
  res.json({ beneficiaries: list });
});

apiRouter.patch('/admin/beneficiaries/:id/verify', (req: AuthenticatedRequest, res) => {
  const target = db.snapshot.beneficiaries.find((b) => b.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Beneficiary not found.' });
    return;
  }
  const status = req.body?.verificationStatus;
  if (status !== 'verified' && status !== 'pending' && status !== 'unverified') {
    res.status(400).json({ error: 'Invalid verification status.' });
    return;
  }
  const now = new Date().toISOString();
  target.verificationStatus = status;
  if (status === 'verified' && !target.verifiedAt) {
    target.verifiedAt = now;
  }
  target.updatedAt = now;
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_VERIFICATION',
    targetCollection: 'beneficiaries',
    targetId: target.id,
    summary: `Admin set verification status of ${target.maskedCardRef} to ${status}.`,
    ipAddress: getClientIp(req),
  });
  res.json({ beneficiary: sanitizeBeneficiary(target) });
});

const beneficiaryAdminPatchSchema = z.object({
  cardCategoryCode: z.string().trim().min(2).max(16).optional(),
  districtCode: z.string().trim().min(2).max(16).optional(),
  familySize: z.coerce.number().int().min(1).max(25).optional(),
  verificationStatus: z.enum(['verified', 'pending', 'unverified']).optional(),
});

apiRouter.patch('/admin/beneficiaries/:id', (req: AuthenticatedRequest, res) => {
  const target = db.snapshot.beneficiaries.find((b) => b.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Beneficiary not found.' });
    return;
  }
  const parsed = beneficiaryAdminPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid beneficiary update payload.' });
    return;
  }
  const state = db.snapshot.states.find((s) => s.code === target.stateCode);
  if (parsed.data.districtCode) {
    const dist = db.snapshot.districts.find(
      (d) => d.code === parsed.data.districtCode && d.stateCode === target.stateCode,
    );
    if (!dist) {
      res.status(400).json({ error: `District ${parsed.data.districtCode} does not belong to ${target.stateCode}.` });
      return;
    }
    target.districtCode = dist.code;
  }
  if (parsed.data.cardCategoryCode) {
    if (!state || !state.cardCategories.some((c) => c.code === parsed.data.cardCategoryCode)) {
      res.status(400).json({ error: `Category ${parsed.data.cardCategoryCode} is invalid for ${target.stateCode}.` });
      return;
    }
    target.cardCategoryCode = parsed.data.cardCategoryCode;
  }
  if (parsed.data.familySize !== undefined) {
    const maxFamilySize = db.snapshot.centralConfig?.maxFamilySizeLimit ?? 15;
    if (parsed.data.familySize > maxFamilySize) {
      res.status(400).json({ error: `Family size exceeds Central platform cap of ${maxFamilySize} members.` });
      return;
    }
    target.familySize = parsed.data.familySize;
  }
  const now = new Date().toISOString();
  if (parsed.data.verificationStatus) {
    target.verificationStatus = parsed.data.verificationStatus;
    if (parsed.data.verificationStatus === 'verified' && !target.verifiedAt) {
      target.verifiedAt = now;
    }
  }
  target.updatedAt = now;

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_BENEFICIARY',
    targetCollection: 'beneficiaries',
    targetId: target.id,
    summary: `Updated beneficiary ${target.maskedCardRef} (cat=${target.cardCategoryCode}, dist=${target.districtCode}, size=${target.familySize}, status=${target.verificationStatus}).`,
    ipAddress: getClientIp(req),
  });
  res.json({ beneficiary: sanitizeBeneficiary(target) });
});

apiRouter.get('/admin/ration-cards', (_req, res) => {
  res.json({ rationCards: db.snapshot.rationCards.map(sanitizeRationCard) });
});

const rationCardCreateSchema = z.object({
  cardRef: z.string().trim().min(6).max(30),
  stateCode: z.string().trim().min(2).max(6),
  districtCode: z.string().trim().min(2).max(16),
  categoryCode: z.string().trim().min(2).max(16),
  headOfFamily: z.string().trim().min(2).max(80),
  familySize: z.coerce.number().int().min(1).max(25),
});

apiRouter.post('/admin/ration-cards', (req: AuthenticatedRequest, res) => {
  const parsed = rationCardCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid ration card payload.' });
    return;
  }
  const normalizedRef = parsed.data.cardRef.toUpperCase();
  if (db.snapshot.rationCards.some((c) => c.cardRef === normalizedRef)) {
    res.status(409).json({ error: 'Ration card reference already exists.' });
    return;
  }
  const state = db.snapshot.states.find((s) => s.code === parsed.data.stateCode);
  if (!state) {
    res.status(400).json({ error: 'Selected state does not exist.' });
    return;
  }
  const district = db.snapshot.districts.find(
    (d) => d.code === parsed.data.districtCode && d.stateCode === state.code,
  );
  if (!district) {
    res.status(400).json({ error: 'Selected district does not belong to the chosen state.' });
    return;
  }
  if (!state.cardCategories.some((c) => c.code === parsed.data.categoryCode)) {
    res.status(400).json({ error: `Card category ${parsed.data.categoryCode} is not configured in ${state.code}.` });
    return;
  }
  const maxFamilySize = db.snapshot.centralConfig?.maxFamilySizeLimit ?? 15;
  if (parsed.data.familySize > maxFamilySize) {
    res.status(400).json({ error: `Family size exceeds Central platform cap of ${maxFamilySize} members.` });
    return;
  }
  const now = new Date().toISOString();
  const card = {
    id: db.generateId('rc'),
    cardRef: normalizedRef,
    maskedCardRef: maskRationCardRef(normalizedRef),
    stateCode: state.code,
    districtCode: district.code,
    categoryCode: parsed.data.categoryCode,
    headOfFamily: parsed.data.headOfFamily,
    familySize: parsed.data.familySize,
    issuedYear: 2026,
    status: 'active' as const,
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.rationCards.unshift(card);
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_CREATE_RATION_CARD',
    targetCollection: 'rationCards',
    targetId: card.id,
    summary: `Created sample ration card ${card.maskedCardRef} in ${card.stateCode}/${card.districtCode}.`,
    ipAddress: getClientIp(req),
  });
  res.status(201).json({ rationCard: sanitizeRationCard(card) });
});

apiRouter.patch('/admin/ration-cards/:id/status', (req: AuthenticatedRequest, res) => {
  const card = db.snapshot.rationCards.find((c) => c.id === req.params.id);
  if (!card) {
    res.status(404).json({ error: 'Ration card not found.' });
    return;
  }
  const status = req.body?.status;
  if (status !== 'active' && status !== 'suspended') {
    res.status(400).json({ error: 'Card status must be active or suspended.' });
    return;
  }
  card.status = status;
  card.updatedAt = new Date().toISOString();
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_RATION_CARD_STATUS',
    targetCollection: 'rationCards',
    targetId: card.id,
    summary: `Updated demonstration ration card ${card.maskedCardRef} status to ${status}.`,
    ipAddress: getClientIp(req),
  });
  res.json({ rationCard: sanitizeRationCard(card) });
});

const rationCardPatchSchema = z.object({
  headOfFamily: z.string().trim().min(2).max(80).optional(),
  categoryCode: z.string().trim().min(2).max(16).optional(),
  districtCode: z.string().trim().min(2).max(16).optional(),
  familySize: z.coerce.number().int().min(1).max(25).optional(),
  status: z.enum(['active', 'suspended']).optional(),
});

apiRouter.patch('/admin/ration-cards/:id', (req: AuthenticatedRequest, res) => {
  const card = db.snapshot.rationCards.find((c) => c.id === req.params.id);
  if (!card) {
    res.status(404).json({ error: 'Ration card not found.' });
    return;
  }
  const parsed = rationCardPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid ration card update fields.' });
    return;
  }
  const state = db.snapshot.states.find((s) => s.code === card.stateCode);
  if (parsed.data.districtCode) {
    const dist = db.snapshot.districts.find(
      (d) => d.code === parsed.data.districtCode && d.stateCode === card.stateCode,
    );
    if (!dist) {
      res.status(400).json({ error: `District ${parsed.data.districtCode} does not belong to ${card.stateCode}.` });
      return;
    }
    card.districtCode = dist.code;
  }
  if (parsed.data.categoryCode) {
    if (!state || !state.cardCategories.some((c) => c.code === parsed.data.categoryCode)) {
      res.status(400).json({ error: `Category ${parsed.data.categoryCode} is invalid for ${card.stateCode}.` });
      return;
    }
    card.categoryCode = parsed.data.categoryCode;
  }
  if (parsed.data.headOfFamily !== undefined) card.headOfFamily = parsed.data.headOfFamily;
  if (parsed.data.familySize !== undefined) {
    const maxFamilySize = db.snapshot.centralConfig?.maxFamilySizeLimit ?? 15;
    if (parsed.data.familySize > maxFamilySize) {
      res.status(400).json({ error: `Family size exceeds Central platform cap of ${maxFamilySize} members.` });
      return;
    }
    card.familySize = parsed.data.familySize;
  }
  if (parsed.data.status !== undefined) card.status = parsed.data.status;
  card.updatedAt = new Date().toISOString();

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_RATION_CARD',
    targetCollection: 'rationCards',
    targetId: card.id,
    summary: `Updated demonstration ration card ${card.maskedCardRef} (${card.categoryCode}, ${card.status}).`,
    ipAddress: getClientIp(req),
  });
  res.json({ rationCard: sanitizeRationCard(card) });
});

apiRouter.get('/admin/states', (_req, res) => {
  res.json({ states: db.snapshot.states, districts: db.snapshot.districts });
});

const supportedLanguageEnum = z.enum(['en', 'ta', 'hi', 'kn', 'mr', 'ml']);

const stateCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(4)
    .regex(/^[A-Za-z]{2,4}$/, 'State code must be 2-4 letters (e.g. KL, AP).'),
  name: z.string().trim().min(2).max(60),
  localName: z.string().trim().min(1).max(60),
  departmentName: z.string().trim().min(2).max(140).optional(),
  distributionCycleLabel: z.string().trim().min(2).max(120).optional(),
  portalNoticeBanner: z.string().trim().max(260).optional(),
  portabilityAllowed: z.boolean().optional(),
  defaultLanguage: supportedLanguageEnum.default('en'),
  supportedLanguages: z.array(supportedLanguageEnum).min(1).optional(),
  cardCategories: z
    .array(
      z.object({
        code: z.string().trim().min(2).max(16),
        name: z.string().trim().min(2).max(80),
        description: z.string().trim().min(2).max(200),
        active: z.boolean().optional(),
      }),
    )
    .min(1)
    .optional(),
});

apiRouter.post('/admin/states', (req: AuthenticatedRequest, res) => {
  const parsed = stateCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid state configuration fields.' });
    return;
  }
  const code = parsed.data.code.toUpperCase();
  if (db.snapshot.states.some((s) => s.code === code)) {
    res.status(409).json({ error: `State code ${code} already exists.` });
    return;
  }
  const now = new Date().toISOString();
  const state: StateConfigRecord = {
    id: db.generateId('st'),
    code,
    name: parsed.data.name,
    localName: parsed.data.localName,
    departmentName:
      parsed.data.departmentName?.trim() || `${parsed.data.name} Civil Supplies Demo Unit`,
    distributionCycleLabel:
      parsed.data.distributionCycleLabel?.trim() || '1st to 25th Monthly Demo Cycle',
    portalNoticeBanner: parsed.data.portalNoticeBanner?.trim() || undefined,
    portabilityAllowed: parsed.data.portabilityAllowed ?? true,
    defaultLanguage: parsed.data.defaultLanguage,
    supportedLanguages: parsed.data.supportedLanguages ?? [parsed.data.defaultLanguage],
    cardCategories: parsed.data.cardCategories ?? [
      { code: 'PHH', name: 'Priority Household (Demo)', description: 'Standard priority sample category', active: true },
      { code: 'AAY', name: 'Antyodaya Anna Yojana (Demo)', description: 'Maximum subsidy sample category', active: true },
    ],
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.states.push(state);

  // Seed state-specific catalogue entries for all existing products so the new state can immediately configure its menu
  db.snapshot.products.forEach((product, idx) => {
    const existing = db.snapshot.stateCatalogs.find(
      (c) => c.stateCode === state.code && c.productId === product.id,
    );
    if (!existing) {
      db.snapshot.stateCatalogs.push({
        id: `cat_${state.code}_${product.id}`,
        stateCode: state.code,
        productId: product.id,
        availableInState: true,
        localProductName: product.name,
        defaultMarketPrice: 40,
        defaultSubsidyAmount: 30,
        displayOrder: idx + 1,
        updatedAt: now,
      });
    }
  });
  db.commit();

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_CREATE_STATE',
    targetCollection: 'states',
    targetId: state.id,
    summary: `Added demonstration state ${state.name} (${state.code}) with ${state.cardCategories.length} card categories and seeded ${db.snapshot.products.length} catalogue items.`,
    ipAddress: getClientIp(req),
  });
  res.status(201).json({ state });
});

const statePatchSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  localName: z.string().trim().min(1).max(60).optional(),
  departmentName: z.string().trim().min(2).max(140).optional(),
  distributionCycleLabel: z.string().trim().min(2).max(120).optional(),
  portalNoticeBanner: z.string().trim().max(260).optional(),
  portabilityAllowed: z.boolean().optional(),
  defaultLanguage: supportedLanguageEnum.optional(),
  supportedLanguages: z.array(supportedLanguageEnum).min(1).optional(),
  active: z.boolean().optional(),
});

apiRouter.patch('/admin/states/:code', (req: AuthenticatedRequest, res) => {
  const stateCode = String(req.params.code || '').toUpperCase();
  const state = db.snapshot.states.find((s) => s.code === stateCode);
  if (!state) {
    res.status(404).json({ error: 'State configuration not found.' });
    return;
  }
  const parsed = statePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid state update payload.' });
    return;
  }
  const nextData = { ...parsed.data };
  if (nextData.portalNoticeBanner !== undefined) {
    nextData.portalNoticeBanner = nextData.portalNoticeBanner.trim() || undefined;
  }
  Object.assign(state, nextData, { updatedAt: new Date().toISOString() });
  if (!state.supportedLanguages.includes(state.defaultLanguage)) {
    state.supportedLanguages = Array.from(new Set([state.defaultLanguage, ...state.supportedLanguages]));
  }
  db.commit();
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_STATE',
    targetCollection: 'states',
    targetId: state.id,
    summary: `Updated state ${state.name} (${state.code}) · active=${state.active}, lang=${state.defaultLanguage}.`,
    ipAddress: getClientIp(req),
  });
  res.json({ state });
});

const categoryCreateSchema = z.object({
  code: z.string().trim().min(2).max(16),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(200),
});

apiRouter.post('/admin/states/:code/categories', (req: AuthenticatedRequest, res) => {
  const stateCode = String(req.params.code || '').toUpperCase();
  const state = db.snapshot.states.find((s) => s.code === stateCode);
  if (!state) {
    res.status(404).json({ error: 'State configuration not found.' });
    return;
  }
  const parsed = categoryCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid card category fields.' });
    return;
  }
  const catCode = parsed.data.code.toUpperCase();
  if (state.cardCategories.some((c) => c.code === catCode)) {
    res.status(409).json({ error: `Category ${catCode} already exists in ${state.code}.` });
    return;
  }
  const category: CardCategoryConfig = {
    code: catCode,
    name: parsed.data.name,
    description: parsed.data.description,
    active: true,
  };
  state.cardCategories.push(category);
  state.updatedAt = new Date().toISOString();
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_ADD_CARD_CATEGORY',
    targetCollection: 'states',
    targetId: state.id,
    summary: `Added card category ${catCode} (${category.name}) to state ${state.code}.`,
    ipAddress: getClientIp(req),
  });
  res.status(201).json({ state, category });
});

const categoryPatchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().min(2).max(200).optional(),
  active: z.boolean().optional(),
});

apiRouter.patch('/admin/states/:code/categories/:catCode', (req: AuthenticatedRequest, res) => {
  const stateCode = String(req.params.code || '').toUpperCase();
  const catCode = String(req.params.catCode || '').toUpperCase();
  const state = db.snapshot.states.find((s) => s.code === stateCode);
  if (!state) {
    res.status(404).json({ error: 'State configuration not found.' });
    return;
  }
  const category = state.cardCategories.find((c) => c.code === catCode);
  if (!category) {
    res.status(404).json({ error: `Card category ${catCode} not found in ${state.code}.` });
    return;
  }
  const parsed = categoryPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category update fields.' });
    return;
  }
  Object.assign(category, parsed.data);
  state.updatedAt = new Date().toISOString();
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_CARD_CATEGORY',
    targetCollection: 'states',
    targetId: state.id,
    summary: `Updated card category ${catCode} in ${state.code} (active=${category.active !== false}).`,
    ipAddress: getClientIp(req),
  });
  res.json({ state, category });
});

const districtCreateSchema = z.object({
  stateCode: z.string().trim().min(2).max(6),
  code: z.string().trim().min(3).max(16),
  name: z.string().trim().min(2).max(60),
  fairPriceShopsCount: z.coerce.number().int().min(1).max(50000),
});

apiRouter.post('/admin/districts', (req: AuthenticatedRequest, res) => {
  const parsed = districtCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid district payload.' });
    return;
  }
  const stateCode = parsed.data.stateCode.toUpperCase();
  if (!db.snapshot.states.some((s) => s.code === stateCode)) {
    res.status(400).json({ error: `State ${stateCode} does not exist.` });
    return;
  }
  const code = parsed.data.code.toUpperCase();
  if (db.snapshot.districts.some((d) => d.code === code)) {
    res.status(409).json({ error: 'District code already exists.' });
    return;
  }
  const now = new Date().toISOString();
  const district = {
    id: db.generateId('dist'),
    stateCode,
    code,
    name: parsed.data.name,
    fairPriceShopsCount: parsed.data.fairPriceShopsCount,
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.districts.push(district);
  // Seed district inventory for all products (deduplicated)
  for (const prod of db.snapshot.products) {
    const existsInv = db.snapshot.inventory.some(
      (i) => i.districtCode === district.code && i.productId === prod.id,
    );
    if (!existsInv) {
      db.snapshot.inventory.push({
        id: `inv_${district.code}_${prod.id}`,
        stateCode: district.stateCode,
        districtCode: district.code,
        productId: prod.id,
        stockQuantity: 1000,
        reorderLevel: 200,
        unit: prod.unit,
        updatedAt: now,
      });
    }
  }
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_CREATE_DISTRICT',
    targetCollection: 'districts',
    targetId: district.id,
    summary: `Added district ${district.name} (${district.code}) under ${district.stateCode}.`,
    ipAddress: getClientIp(req),
  });
  res.status(201).json({ district });
});

const districtPatchSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  fairPriceShopsCount: z.coerce.number().int().min(1).max(50000).optional(),
  active: z.boolean().optional(),
});

apiRouter.patch('/admin/districts/:id', (req: AuthenticatedRequest, res) => {
  const district = db.snapshot.districts.find((d) => d.id === req.params.id);
  if (!district) {
    res.status(404).json({ error: 'District not found.' });
    return;
  }
  const parsed = districtPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid district update fields.' });
    return;
  }
  Object.assign(district, parsed.data, { updatedAt: new Date().toISOString() });
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_DISTRICT',
    targetCollection: 'districts',
    targetId: district.id,
    summary: `Updated district ${district.name} (${district.code}) · active=${district.active}, FPS=${district.fairPriceShopsCount}.`,
    ipAddress: getClientIp(req),
  });
  res.json({ district });
});

apiRouter.get('/admin/products', (_req, res) => {
  res.json({ products: db.snapshot.products });
});

const productCreateSchema = z.object({
  sku: z.string().trim().min(3).max(30),
  name: z.string().trim().min(2).max(80),
  unit: z.string().trim().min(1).max(12),
  category: z.enum(['grain', 'sweetener', 'oil', 'pulses']),
  description: z.string().trim().min(5).max(300),
});

apiRouter.post('/admin/products', (req: AuthenticatedRequest, res) => {
  const parsed = productCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product payload.' });
    return;
  }
  const sku = parsed.data.sku.toUpperCase();
  if (db.snapshot.products.some((p) => p.sku.toUpperCase() === sku)) {
    res.status(409).json({ error: `SKU ${sku} already exists.` });
    return;
  }
  const now = new Date().toISOString();
  const product = {
    id: db.generateId('prod'),
    sku,
    name: parsed.data.name,
    unit: parsed.data.unit,
    category: parsed.data.category,
    imageUrl: '/src/assets/images/product_rice_1796190630603.jpg',
    description: parsed.data.description,
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.products.push(product);
  for (const dist of db.snapshot.districts) {
    const existsInv = db.snapshot.inventory.some(
      (i) => i.districtCode === dist.code && i.productId === product.id,
    );
    if (!existsInv) {
      db.snapshot.inventory.push({
        id: `inv_${dist.code}_${product.id}`,
        stateCode: dist.stateCode,
        districtCode: dist.code,
        productId: product.id,
        stockQuantity: 800,
        reorderLevel: 150,
        unit: product.unit,
        updatedAt: now,
      });
    }
  }
  for (const st of db.snapshot.states) {
    const existsCat = db.snapshot.stateCatalogs.some(
      (c) => c.stateCode === st.code && c.productId === product.id,
    );
    if (!existsCat) {
      db.snapshot.stateCatalogs.push({
        id: `cat_${st.code}_${product.id}`,
        stateCode: st.code,
        productId: product.id,
        availableInState: true,
        localProductName: product.name,
        defaultMarketPrice: 40,
        defaultSubsidyAmount: 30,
        displayOrder: db.snapshot.products.length,
        updatedAt: now,
      });
    }
  }
  db.commit();
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_CREATE_PRODUCT',
    targetCollection: 'products',
    targetId: product.id,
    summary: `Added demonstration ration product ${product.name} (${product.sku}).`,
    ipAddress: getClientIp(req),
  });
  res.status(201).json({ product });
});

const productPatchSchema = z.object({
  sku: z.string().trim().min(3).max(30).optional(),
  name: z.string().trim().min(2).max(80).optional(),
  unit: z.string().trim().min(1).max(12).optional(),
  category: z.enum(['grain', 'sweetener', 'oil', 'pulses']).optional(),
  description: z.string().trim().min(5).max(300).optional(),
  active: z.boolean().optional(),
});

apiRouter.patch('/admin/products/:id', (req: AuthenticatedRequest, res) => {
  const prod = db.snapshot.products.find((p) => p.id === req.params.id);
  if (!prod) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const parsed = productPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product update payload.' });
    return;
  }
  if (parsed.data.sku) prod.sku = parsed.data.sku.toUpperCase();
  if (parsed.data.name !== undefined) prod.name = parsed.data.name;
  if (parsed.data.unit !== undefined) prod.unit = parsed.data.unit;
  if (parsed.data.category !== undefined) prod.category = parsed.data.category;
  if (parsed.data.description !== undefined) prod.description = parsed.data.description;
  if (parsed.data.active !== undefined) prod.active = parsed.data.active;
  prod.updatedAt = new Date().toISOString();

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_PRODUCT',
    targetCollection: 'products',
    targetId: prod.id,
    summary: `Updated product ${prod.name} (${prod.sku}, active=${prod.active}).`,
    ipAddress: getClientIp(req),
  });
  res.json({ product: prod });
});

apiRouter.get('/admin/entitlement-rules', (_req, res) => {
  res.json({ entitlementRules: db.snapshot.entitlementRules });
});

const ruleCreateSchema = z.object({
  stateCode: z.string().trim().min(2).max(6),
  cardCategoryCode: z.string().trim().min(2).max(16),
  productId: z.string().trim().min(2).max(60),
  monthlyQuotaPerCard: z.coerce.number().min(0).max(100),
  perMemberBonus: z.coerce.number().min(0).max(50),
  baseMarketPrice: z.coerce.number().min(0).max(1000),
  subsidyAmount: z.coerce.number().min(0).max(1000),
  beneficiaryPrice: z.coerce.number().min(0).max(1000),
  allowPartialQuantity: z.boolean(),
});

apiRouter.post('/admin/entitlement-rules', (req: AuthenticatedRequest, res) => {
  const parsed = ruleCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid entitlement rule fields.' });
    return;
  }
  const input = parsed.data;
  const state = db.snapshot.states.find((s) => s.code === input.stateCode);
  if (!state) {
    res.status(400).json({ error: 'Selected state configuration not found.' });
    return;
  }
  if (!state.cardCategories.some((c) => c.code === input.cardCategoryCode)) {
    res.status(400).json({ error: `Card category ${input.cardCategoryCode} is not configured for ${state.name}.` });
    return;
  }
  const prod = db.snapshot.products.find((p) => p.id === input.productId);
  if (!prod) {
    res.status(400).json({ error: 'Selected demonstration product not found.' });
    return;
  }
  if (input.subsidyAmount > input.baseMarketPrice || input.beneficiaryPrice > input.baseMarketPrice) {
    res.status(400).json({ error: 'Subsidy amount and beneficiary price cannot exceed the base market price.' });
    return;
  }
  const duplicate = db.snapshot.entitlementRules.find(
    (r) =>
      r.stateCode === input.stateCode &&
      r.cardCategoryCode === input.cardCategoryCode &&
      r.productId === input.productId,
  );
  if (duplicate) {
    res.status(409).json({
      error: `A rule for ${input.stateCode}/${input.cardCategoryCode} (${prod.name}) already exists. Edit the existing rule instead.`,
    });
    return;
  }
  const now = new Date().toISOString();
  const rule = {
    id: db.generateId('rule'),
    ...input,
    active: true,
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.entitlementRules.push(rule);
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_CREATE_ENTITLEMENT_RULE',
    targetCollection: 'entitlementRules',
    targetId: rule.id,
    summary: `Created demonstration entitlement rule for ${rule.stateCode}/${rule.cardCategoryCode} (${prod.name}).`,
    ipAddress: getClientIp(req),
  });
  res.status(201).json({ rule });
});

const rulePatchSchema = z.object({
  monthlyQuotaPerCard: z.coerce.number().min(0).max(100),
  perMemberBonus: z.coerce.number().min(0).max(50),
  baseMarketPrice: z.coerce.number().min(0).max(1000),
  subsidyAmount: z.coerce.number().min(0).max(1000),
  beneficiaryPrice: z.coerce.number().min(0).max(1000),
  allowPartialQuantity: z.boolean(),
  active: z.boolean(),
});

apiRouter.patch('/admin/entitlement-rules/:id', (req: AuthenticatedRequest, res) => {
  const rule = db.snapshot.entitlementRules.find((r) => r.id === req.params.id);
  if (!rule) {
    res.status(404).json({ error: 'Entitlement rule not found.' });
    return;
  }
  const parsed = rulePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid rule values.' });
    return;
  }
  if (parsed.data.subsidyAmount > parsed.data.baseMarketPrice || parsed.data.beneficiaryPrice > parsed.data.baseMarketPrice) {
    res.status(400).json({ error: 'Subsidy amount and beneficiary price cannot exceed the base market price.' });
    return;
  }
  Object.assign(rule, parsed.data, { updatedAt: new Date().toISOString() });
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_ENTITLEMENT_RULE',
    targetCollection: 'entitlementRules',
    targetId: rule.id,
    summary: `Updated rule ${rule.stateCode}/${rule.cardCategoryCode} for ${rule.productId} (₹${rule.beneficiaryPrice}, active=${rule.active}).`,
    ipAddress: getClientIp(req),
  });
  res.json({ rule });
});

apiRouter.get('/admin/inventory', (_req, res) => {
  res.json({ inventory: db.snapshot.inventory });
});

apiRouter.patch('/admin/inventory/:id', (req: AuthenticatedRequest, res) => {
  const inv = db.snapshot.inventory.find((i) => i.id === req.params.id);
  if (!inv) {
    res.status(404).json({ error: 'Inventory record not found.' });
    return;
  }
  const stockQuantity = Number(req.body?.stockQuantity);
  if (!Number.isFinite(stockQuantity) || stockQuantity < 0 || stockQuantity > 1_000_000) {
    res.status(400).json({ error: 'Invalid stock quantity.' });
    return;
  }
  if (req.body?.reorderLevel !== undefined) {
    const reorder = Number(req.body.reorderLevel);
    if (!Number.isFinite(reorder) || reorder < 0 || reorder > 500_000) {
      res.status(400).json({ error: 'Invalid reorder level.' });
      return;
    }
    inv.reorderLevel = Number(reorder.toFixed(2));
  }
  inv.stockQuantity = Number(stockQuantity.toFixed(2));
  inv.updatedAt = new Date().toISOString();
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_INVENTORY',
    targetCollection: 'inventory',
    targetId: inv.id,
    summary: `Adjusted inventory ${inv.districtCode}/${inv.productId} to ${inv.stockQuantity} ${inv.unit} (reorder=${inv.reorderLevel}).`,
    ipAddress: getClientIp(req),
  });
  res.json({ inventory: inv });
});

apiRouter.get('/admin/transactions', (_req, res) => {
  const transactions = [...db.snapshot.transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const paymentRecords = [...db.snapshot.paymentRecords].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ transactions, paymentRecords });
});

apiRouter.get('/admin/payments', (_req, res) => {
  const txById = new Map(db.snapshot.transactions.map((t) => [t.transactionId, t]));
  const payments = [...db.snapshot.paymentRecords]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => {
      const tx = txById.get(p.transactionId);
      return {
        ...p,
        maskedCardRef: tx?.maskedCardRef ?? null,
        stateCode: tx?.stateCode ?? null,
        districtCode: tx?.districtCode ?? null,
        receiptNumber: tx?.receiptNumber ?? null,
      };
    });
  res.json({ payments });
});

apiRouter.get('/admin/complaints', (_req, res) => {
  const complaints = [...db.snapshot.complaints].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ complaints });
});

apiRouter.patch('/admin/complaints/:id', (req: AuthenticatedRequest, res) => {
  const cmp = db.snapshot.complaints.find((c) => c.id === req.params.id);
  if (!cmp) {
    res.status(404).json({ error: 'Complaint ticket not found.' });
    return;
  }
  const status = req.body?.status;
  if (status !== 'open' && status !== 'in_review' && status !== 'resolved') {
    res.status(400).json({ error: 'Invalid complaint status.' });
    return;
  }
  cmp.status = status;
  if (typeof req.body?.resolutionNotes === 'string') {
    cmp.resolutionNotes = req.body.resolutionNotes.trim().slice(0, 500);
  }
  cmp.updatedAt = new Date().toISOString();
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_COMPLAINT',
    targetCollection: 'complaints',
    targetId: cmp.id,
    summary: `Updated complaint ${cmp.ticketNumber} status to ${status}.`,
    ipAddress: getClientIp(req),
  });
  res.json({ complaint: cmp });
});

apiRouter.get('/admin/audit-logs', (_req, res) => {
  res.json({ auditLogs: db.snapshot.auditLogs });
});

apiRouter.get('/admin/central-config', (_req, res) => {
  res.json({
    centralConfig: db.snapshot.centralConfig,
    languageConfigs: db.snapshot.languageConfigs,
  });
});

const centralConfigPatchSchema = z.object({
  platformName: z.string().trim().min(2).max(80).optional(),
  platformSubtitle: z.string().trim().min(2).max(160).optional(),
  demonstrationDisclaimer: z.string().trim().min(5).max(300).optional(),
  defaultStateCode: z.string().trim().min(2).max(6).optional(),
  defaultLanguage: supportedLanguageEnum.optional(),
  enabledLanguages: z.array(supportedLanguageEnum).min(1).optional(),
  interoperabilityEnabled: z.boolean().optional(),
  requireIdentityVerificationBeforeOrder: z.boolean().optional(),
  allowPartialQuantityGlobal: z.boolean().optional(),
  zeroPaymentConfirmationEnabled: z.boolean().optional(),
  maxFamilySizeLimit: z.coerce.number().int().min(1).max(25).optional(),
  billingCycleMode: z.enum(['monthly', 'monthly_custom']).optional(),
  activeBillingMonthOverride: z.string().trim().regex(/^\d{4}-\d{2}$/).optional().or(z.literal('')),
  supportHelpline: z.string().trim().min(3).max(60).optional(),
});

apiRouter.patch('/admin/central-config', (req: AuthenticatedRequest, res) => {
  const parsed = centralConfigPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid central configuration payload.' });
    return;
  }

  const next = parsed.data;
  if (next.defaultStateCode && !db.snapshot.states.some((s) => s.code === next.defaultStateCode)) {
    res.status(400).json({ error: `Default state ${next.defaultStateCode} does not exist.` });
    return;
  }
  if (next.defaultLanguage && !db.snapshot.languageConfigs.some((l) => l.code === next.defaultLanguage && l.enabledGlobally)) {
    res.status(400).json({ error: `Default language ${next.defaultLanguage} must be globally enabled.` });
    return;
  }

  const now = new Date().toISOString();
  Object.assign(db.snapshot.centralConfig, {
    ...next,
    activeBillingMonthOverride: next.activeBillingMonthOverride === '' ? undefined : (next.activeBillingMonthOverride ?? db.snapshot.centralConfig.activeBillingMonthOverride),
    updatedAt: now,
  });

  if (next.enabledLanguages) {
    for (const lang of db.snapshot.languageConfigs) {
      lang.enabledGlobally = lang.code === 'en' ? true : next.enabledLanguages.includes(lang.code);
      lang.updatedAt = now;
    }
    if (!db.snapshot.centralConfig.enabledLanguages.includes('en')) {
      db.snapshot.centralConfig.enabledLanguages.unshift('en');
    }
  }

  db.commit();
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_CENTRAL_CONFIG',
    targetCollection: 'centralConfig',
    targetId: db.snapshot.centralConfig.id,
    summary: `Updated central configuration (defaultState=${db.snapshot.centralConfig.defaultStateCode}, verifyRequired=${db.snapshot.centralConfig.requireIdentityVerificationBeforeOrder}, maxFamily=${db.snapshot.centralConfig.maxFamilySizeLimit}, cycle=${db.snapshot.centralConfig.billingCycleMode}).`,
    ipAddress: getClientIp(req),
  });
  res.json({ centralConfig: db.snapshot.centralConfig, languageConfigs: db.snapshot.languageConfigs });
});

apiRouter.get('/admin/languages', (_req, res) => {
  res.json({ languageConfigs: db.snapshot.languageConfigs });
});

const languagePatchSchema = z.object({
  enabledGlobally: z.boolean().optional(),
  name: z.string().trim().min(2).max(60).optional(),
  nativeName: z.string().trim().min(1).max(60).optional(),
  rtl: z.boolean().optional(),
});

apiRouter.patch('/admin/languages/:code', (req: AuthenticatedRequest, res) => {
  const code = String(req.params.code || '').toLowerCase() as LanguageCode;
  const lang = db.snapshot.languageConfigs.find((l) => l.code === code);
  if (!lang) {
    res.status(404).json({ error: 'Language configuration not found.' });
    return;
  }
  const parsed = languagePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid language update payload.' });
    return;
  }
  if (lang.code === 'en' && parsed.data.enabledGlobally === false) {
    res.status(400).json({ error: 'English (en) is the mandatory fallback language and cannot be disabled globally.' });
    return;
  }
  const now = new Date().toISOString();
  Object.assign(lang, parsed.data, { updatedAt: now });
  db.snapshot.centralConfig.enabledLanguages = db.snapshot.languageConfigs
    .filter((l) => l.enabledGlobally)
    .map((l) => l.code);
  db.snapshot.centralConfig.updatedAt = now;
  db.commit();

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_LANGUAGE_CONFIG',
    targetCollection: 'languageConfigs',
    targetId: lang.code,
    summary: `Updated language ${lang.name} (${lang.code}) · enabledGlobally=${lang.enabledGlobally}.`,
    ipAddress: getClientIp(req),
  });
  res.json({ language: lang, centralConfig: db.snapshot.centralConfig });
});

apiRouter.get('/admin/state-catalogs', (req, res) => {
  const stateCode = typeof req.query.stateCode === 'string' ? req.query.stateCode.toUpperCase() : '';
  const stateCatalogs = stateCode
    ? db.snapshot.stateCatalogs.filter((c) => c.stateCode === stateCode)
    : db.snapshot.stateCatalogs;
  res.json({ stateCatalogs });
});

const stateCatalogUpsertSchema = z.object({
  stateCode: z.string().trim().min(2).max(6),
  productId: z.string().trim().min(1),
  availableInState: z.boolean(),
  localProductName: z.string().trim().min(1).max(100).optional(),
  localDescription: z.string().trim().max(260).optional(),
  defaultMarketPrice: z.coerce.number().min(0).max(5000),
  defaultSubsidyAmount: z.coerce.number().min(0).max(5000),
  displayOrder: z.coerce.number().int().min(1).max(200),
});

apiRouter.put('/admin/state-catalogs', (req: AuthenticatedRequest, res) => {
  const parsed = stateCatalogUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid state catalogue payload.' });
    return;
  }
  const stateCode = parsed.data.stateCode.toUpperCase();
  const state = db.snapshot.states.find((s) => s.code === stateCode);
  if (!state) {
    res.status(404).json({ error: `State ${stateCode} not found.` });
    return;
  }
  const product = db.snapshot.products.find((p) => p.id === parsed.data.productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (parsed.data.defaultSubsidyAmount > parsed.data.defaultMarketPrice) {
    res.status(400).json({ error: 'Default subsidy cannot exceed default market price.' });
    return;
  }

  const now = new Date().toISOString();
  let entry = db.snapshot.stateCatalogs.find(
    (c) => c.stateCode === stateCode && c.productId === product.id,
  );
  if (!entry) {
    entry = {
      id: `cat_${stateCode}_${product.id}`,
      stateCode,
      productId: product.id,
      availableInState: parsed.data.availableInState,
      localProductName: parsed.data.localProductName || product.name,
      localDescription: parsed.data.localDescription || undefined,
      defaultMarketPrice: parsed.data.defaultMarketPrice,
      defaultSubsidyAmount: parsed.data.defaultSubsidyAmount,
      displayOrder: parsed.data.displayOrder,
      updatedAt: now,
    };
    db.snapshot.stateCatalogs.push(entry);
  } else {
    entry.availableInState = parsed.data.availableInState;
    entry.localProductName = parsed.data.localProductName || product.name;
    entry.localDescription = parsed.data.localDescription || undefined;
    entry.defaultMarketPrice = parsed.data.defaultMarketPrice;
    entry.defaultSubsidyAmount = parsed.data.defaultSubsidyAmount;
    entry.displayOrder = parsed.data.displayOrder;
    entry.updatedAt = now;
  }
  db.commit();

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPSERT_STATE_CATALOG',
    targetCollection: 'stateCatalogs',
    targetId: entry.id,
    summary: `Configured ${stateCode} catalogue for ${product.name}: available=${entry.availableInState}, market=₹${entry.defaultMarketPrice}, subsidy=₹${entry.defaultSubsidyAmount}.`,
    ipAddress: getClientIp(req),
  });
  res.json({ catalogItem: entry });
});

apiRouter.get('/admin/notifications', (req, res) => {
  const stateCode = typeof req.query.stateCode === 'string' ? req.query.stateCode.toUpperCase() : '';
  const notifications = stateCode
    ? db.snapshot.stateNotifications.filter((n) => n.stateCode === stateCode || n.stateCode === 'ALL')
    : db.snapshot.stateNotifications;
  res.json({ stateNotifications: notifications });
});

const notificationCreateSchema = z.object({
  stateCode: z.string().trim().min(2).max(6),
  districtCode: z.string().trim().max(16).optional(),
  cardCategoryCode: z.string().trim().max(16).optional(),
  title: z.string().trim().min(3).max(120),
  message: z.string().trim().min(5).max(400),
  severity: z.enum(['info', 'warning', 'success']).default('info'),
  languageCode: supportedLanguageEnum.optional(),
  active: z.boolean().optional(),
});

apiRouter.post('/admin/notifications', (req: AuthenticatedRequest, res) => {
  const parsed = notificationCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid notification payload.' });
    return;
  }
  const stateCode = parsed.data.stateCode.toUpperCase();
  const stateObj = stateCode === 'ALL' ? null : db.snapshot.states.find((s) => s.code === stateCode);
  if (stateCode !== 'ALL' && !stateObj) {
    res.status(400).json({ error: `State ${stateCode} does not exist.` });
    return;
  }
  const districtCode = parsed.data.districtCode?.trim() ? parsed.data.districtCode.trim().toUpperCase() : undefined;
  const cardCategoryCode = parsed.data.cardCategoryCode?.trim() ? parsed.data.cardCategoryCode.trim().toUpperCase() : undefined;
  if (stateCode === 'ALL' && ((districtCode && districtCode !== 'ALL') || (cardCategoryCode && cardCategoryCode !== 'ALL'))) {
    res.status(400).json({ error: 'Select a specific state before scoping a notification to a district or card category.' });
    return;
  }
  if (stateObj && districtCode && districtCode !== 'ALL') {
    if (!db.snapshot.districts.some((d) => d.stateCode === stateCode && d.code === districtCode)) {
      res.status(400).json({ error: `District ${districtCode} does not belong to ${stateCode}.` });
      return;
    }
  }
  if (stateObj && cardCategoryCode && cardCategoryCode !== 'ALL') {
    if (!stateObj.cardCategories.some((c) => c.code === cardCategoryCode)) {
      res.status(400).json({ error: `Card category ${cardCategoryCode} is not configured in ${stateCode}.` });
      return;
    }
  }
  const now = new Date().toISOString();
  const item: StateNotificationRecord = {
    id: db.generateId('notif'),
    stateCode,
    districtCode,
    cardCategoryCode,
    title: parsed.data.title,
    message: parsed.data.message,
    severity: parsed.data.severity,
    languageCode: parsed.data.languageCode,
    active: parsed.data.active ?? true,
    createdAt: now,
    updatedAt: now,
  };
  db.snapshot.stateNotifications.unshift(item);
  db.commit();

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_CREATE_NOTIFICATION',
    targetCollection: 'stateNotifications',
    targetId: item.id,
    summary: `Published ${item.severity} notice for ${item.stateCode}${item.districtCode ? `/${item.districtCode}` : ''}: "${item.title}".`,
    ipAddress: getClientIp(req),
  });
  res.status(201).json({ notification: item });
});

const notificationPatchSchema = z.object({
  stateCode: z.string().trim().min(2).max(6).optional(),
  districtCode: z.string().trim().max(16).optional().or(z.literal('')),
  cardCategoryCode: z.string().trim().max(16).optional().or(z.literal('')),
  title: z.string().trim().min(3).max(120).optional(),
  message: z.string().trim().min(5).max(400).optional(),
  severity: z.enum(['info', 'warning', 'success']).optional(),
  active: z.boolean().optional(),
});

apiRouter.patch('/admin/notifications/:id', (req: AuthenticatedRequest, res) => {
  const item = db.snapshot.stateNotifications.find((n) => n.id === req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  const parsed = notificationPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid notification update payload.' });
    return;
  }
  const next = parsed.data;
  const targetStateCode = next.stateCode ? next.stateCode.toUpperCase() : item.stateCode;
  const targetStateObj = targetStateCode === 'ALL' ? null : db.snapshot.states.find((s) => s.code === targetStateCode);
  if (targetStateCode !== 'ALL' && !targetStateObj) {
    res.status(400).json({ error: `State ${targetStateCode} does not exist.` });
    return;
  }
  const nextDistrict =
    next.districtCode !== undefined ? (next.districtCode ? next.districtCode.toUpperCase() : undefined) : item.districtCode;
  const nextCategory =
    next.cardCategoryCode !== undefined
      ? (next.cardCategoryCode ? next.cardCategoryCode.toUpperCase() : undefined)
      : item.cardCategoryCode;
  if (targetStateCode === 'ALL' && ((nextDistrict && nextDistrict !== 'ALL') || (nextCategory && nextCategory !== 'ALL'))) {
    res.status(400).json({ error: 'Select a specific state before scoping a notification to a district or card category.' });
    return;
  }
  if (targetStateObj && nextDistrict && nextDistrict !== 'ALL') {
    if (!db.snapshot.districts.some((d) => d.stateCode === targetStateCode && d.code === nextDistrict)) {
      res.status(400).json({ error: `District ${nextDistrict} does not belong to ${targetStateCode}.` });
      return;
    }
  }
  if (targetStateObj && nextCategory && nextCategory !== 'ALL') {
    if (!targetStateObj.cardCategories.some((c) => c.code === nextCategory)) {
      res.status(400).json({ error: `Card category ${nextCategory} is not configured in ${targetStateCode}.` });
      return;
    }
  }
  item.stateCode = targetStateCode;
  item.districtCode = nextDistrict;
  item.cardCategoryCode = nextCategory;
  if (next.title !== undefined) item.title = next.title;
  if (next.message !== undefined) item.message = next.message;
  if (next.severity !== undefined) item.severity = next.severity;
  if (next.active !== undefined) item.active = next.active;
  item.updatedAt = new Date().toISOString();
  db.commit();

  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_UPDATE_NOTIFICATION',
    targetCollection: 'stateNotifications',
    targetId: item.id,
    summary: `Updated notice ${item.title} (${item.stateCode}) · active=${item.active}.`,
    ipAddress: getClientIp(req),
  });
  res.json({ notification: item });
});

apiRouter.delete('/admin/notifications/:id', (req: AuthenticatedRequest, res) => {
  const idx = db.snapshot.stateNotifications.findIndex((n) => n.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  const [removed] = db.snapshot.stateNotifications.splice(idx, 1);
  db.commit();
  db.appendAuditLog({
    actorUserId: req.auth!.userId,
    actorRole: 'admin',
    action: 'ADMIN_DELETE_NOTIFICATION',
    targetCollection: 'stateNotifications',
    targetId: removed.id,
    summary: `Deleted notice "${removed.title}" (${removed.stateCode}).`,
    ipAddress: getClientIp(req),
  });
  res.json({ deleted: true, id: removed.id });
});

apiRouter.get('/admin/reports', (req, res) => {
  const requestedStateCode =
    typeof req.query.stateCode === 'string' && req.query.stateCode.trim()
      ? req.query.stateCode.trim().toUpperCase()
      : 'ALL';

  const byState = db.snapshot.states.map((st) => {
    const stateBeneficiaries = db.snapshot.beneficiaries.filter((b) => b.stateCode === st.code);
    const verifiedCount = stateBeneficiaries.filter((b) => b.verificationStatus === 'verified').length;
    const stateTxs = db.snapshot.transactions.filter((t) => t.stateCode === st.code);
    const successTxs = stateTxs.filter((t) => t.paymentStatus === 'success');
    const failedTxs = stateTxs.filter((t) => t.paymentStatus === 'failed');
    const stateInventory = db.snapshot.inventory.filter((i) => i.stateCode === st.code);
    const totalUnitsDistributed = Number(
      successTxs
        .reduce((sum, t) => sum + t.items.reduce((isum, i) => isum + i.quantity, 0), 0)
        .toFixed(2),
    );
    return {
      stateCode: st.code,
      stateName: st.name,
      active: st.active,
      districtsCount: db.snapshot.districts.filter((d) => d.stateCode === st.code).length,
      beneficiariesCount: stateBeneficiaries.length,
      verifiedCount,
      transactionsCount: stateTxs.length,
      successCount: successTxs.length,
      failedCount: failedTxs.length,
      totalSubsidy: Number(successTxs.reduce((sum, t) => sum + t.totalSubsidy, 0).toFixed(2)),
      totalRevenue: Number(successTxs.reduce((sum, t) => sum + t.totalAmount, 0).toFixed(2)),
      totalUnitsDistributed,
      totalStockRemaining: Number(stateInventory.reduce((sum, i) => sum + i.stockQuantity, 0).toFixed(2)),
    };
  });

  const scopedState =
    requestedStateCode !== 'ALL'
      ? db.snapshot.states.find((s) => s.code === requestedStateCode) || null
      : null;

  const scopedTxs = scopedState
    ? db.snapshot.transactions.filter((t) => t.stateCode === scopedState.code)
    : db.snapshot.transactions;

  const byCommodity = db.snapshot.products.map((prod) => {
    let unitsDistributed = 0;
    let ordersCount = 0;
    let totalSubsidy = 0;
    let totalRevenue = 0;
    for (const tx of scopedTxs) {
      if (tx.paymentStatus !== 'success') continue;
      let matched = false;
      for (const item of tx.items) {
        if (item.productId === prod.id) {
          matched = true;
          unitsDistributed += item.quantity;
          totalSubsidy += item.lineSubsidyTotal;
          totalRevenue += item.lineTotal;
        }
      }
      if (matched) ordersCount += 1;
    }
    const prodInv = scopedState
      ? db.snapshot.inventory.filter((i) => i.productId === prod.id && i.stateCode === scopedState.code)
      : db.snapshot.inventory.filter((i) => i.productId === prod.id);
    return {
      productId: prod.id,
      sku: prod.sku,
      productName: prod.name,
      unit: prod.unit,
      category: prod.category,
      active: prod.active,
      unitsDistributed: Number(unitsDistributed.toFixed(2)),
      ordersCount,
      totalSubsidy: Number(totalSubsidy.toFixed(2)),
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalStockRemaining: Number(prodInv.reduce((sum, i) => sum + i.stockQuantity, 0).toFixed(2)),
      lowStockDistricts: prodInv.filter((i) => i.stockQuantity <= i.reorderLevel).length,
    };
  });

  const methods: PaymentMethod[] = ['upi', 'card', 'netbanking', 'zero_payment'];
  const scopedPaymentRecords = scopedState
    ? db.snapshot.paymentRecords.filter((p) => {
        const ben = db.snapshot.beneficiaries.find((b) => b.id === p.beneficiaryId);
        return ben?.stateCode === scopedState.code;
      })
    : db.snapshot.paymentRecords;

  const byPaymentMethod = methods.map((method) => {
    const records = scopedPaymentRecords.filter((p) => p.method === method);
    const settled = records.filter((p) => p.status === 'success');
    return {
      method,
      attemptsCount: records.length,
      successCount: settled.length,
      failedCount: records.filter((p) => p.status === 'failed').length,
      cancelledCount: records.filter((p) => p.status === 'cancelled').length,
      pendingCount: records.filter((p) => p.status === 'pending').length,
      settledAmount: Number(settled.reduce((sum, p) => sum + p.amount, 0).toFixed(2)),
    };
  });

  const selectedStateDetail = scopedState
    ? {
        stateCode: scopedState.code,
        stateName: scopedState.name,
        localName: scopedState.localName,
        departmentName: scopedState.departmentName || `${scopedState.name} Civil Supplies Demo Unit`,
        distributionCycleLabel: scopedState.distributionCycleLabel || 'Monthly Demo Cycle',
        byDistrict: db.snapshot.districts
          .filter((d) => d.stateCode === scopedState.code)
          .map((d) => {
            const dBeneficiaries = db.snapshot.beneficiaries.filter(
              (b) => b.stateCode === scopedState.code && b.districtCode === d.code,
            );
            const dSuccessTxs = scopedTxs.filter(
              (t) => t.districtCode === d.code && t.paymentStatus === 'success',
            );
            const dInv = db.snapshot.inventory.filter(
              (i) => i.stateCode === scopedState.code && i.districtCode === d.code,
            );
            return {
              districtCode: d.code,
              districtName: d.name,
              fairPriceShopsCount: d.fairPriceShopsCount,
              active: d.active,
              beneficiariesCount: dBeneficiaries.length,
              successCount: dSuccessTxs.length,
              unitsDistributed: Number(
                dSuccessTxs
                  .reduce((sum, t) => sum + t.items.reduce((isum, i) => isum + i.quantity, 0), 0)
                  .toFixed(2),
              ),
              totalSubsidy: Number(dSuccessTxs.reduce((sum, t) => sum + t.totalSubsidy, 0).toFixed(2)),
              totalRevenue: Number(dSuccessTxs.reduce((sum, t) => sum + t.totalAmount, 0).toFixed(2)),
              totalStockRemaining: Number(dInv.reduce((sum, i) => sum + i.stockQuantity, 0).toFixed(2)),
            };
          }),
        byCardCategory: scopedState.cardCategories.map((cat) => {
          const catBeneficiaries = db.snapshot.beneficiaries.filter(
            (b) => b.stateCode === scopedState.code && b.cardCategoryCode === cat.code,
          );
          const catSuccessTxs = scopedTxs.filter(
            (t) => t.cardCategoryCode === cat.code && t.paymentStatus === 'success',
          );
          return {
            categoryCode: cat.code,
            categoryName: cat.name,
            active: cat.active !== false,
            beneficiariesCount: catBeneficiaries.length,
            successCount: catSuccessTxs.length,
            unitsDistributed: Number(
              catSuccessTxs
                .reduce((sum, t) => sum + t.items.reduce((isum, i) => isum + i.quantity, 0), 0)
                .toFixed(2),
            ),
            totalSubsidy: Number(catSuccessTxs.reduce((sum, t) => sum + t.totalSubsidy, 0).toFixed(2)),
            totalRevenue: Number(catSuccessTxs.reduce((sum, t) => sum + t.totalAmount, 0).toFixed(2)),
          };
        }),
        byCommodity,
        byPaymentMethod,
      }
    : null;

  res.json({
    generatedAt: new Date().toISOString(),
    demonstrationNotice: 'Independent proposed demonstration report — sample operational figures only.',
    selectedStateCode: scopedState ? scopedState.code : 'ALL',
    byState,
    byCommodity,
    byPaymentMethod,
    selectedStateDetail,
  });
});
