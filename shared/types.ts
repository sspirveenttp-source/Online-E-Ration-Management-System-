export type UserRole = 'beneficiary' | 'admin';

export type VerificationStatus = 'unverified' | 'pending' | 'verified';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'zero_payment';

export type PaymentStatus = 'success' | 'failed' | 'pending' | 'cancelled';

export type ComplaintStatus = 'open' | 'in_review' | 'resolved';

export type LanguageCode = 'en' | 'ta' | 'hi' | 'kn' | 'mr' | 'ml';

export interface CentralConfigRecord {
  id: string;
  platformName: string;
  platformSubtitle: string;
  demonstrationDisclaimer: string;
  defaultStateCode: string;
  defaultLanguage: LanguageCode;
  enabledLanguages: LanguageCode[];
  interoperabilityEnabled: boolean;
  requireIdentityVerificationBeforeOrder: boolean;
  allowPartialQuantityGlobal: boolean;
  zeroPaymentConfirmationEnabled: boolean;
  maxFamilySizeLimit: number;
  billingCycleMode: 'monthly' | 'monthly_custom';
  activeBillingMonthOverride?: string;
  supportHelpline: string;
  updatedAt: string;
}

export interface LanguageConfigRecord {
  code: LanguageCode;
  name: string;
  nativeName: string;
  enabledGlobally: boolean;
  notes: string;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  username: string;
  mobile: string;
  fullName: string;
  passwordHash: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BeneficiaryRecord {
  id: string;
  userId: string;
  fullName: string;
  mobile: string;
  stateCode: string;
  districtCode: string;
  rationCardRef: string;
  maskedCardRef: string;
  cardCategoryCode: string;
  familySize: number;
  address: {
    line1: string;
    locality: string;
    pincode: string;
  };
  verificationStatus: VerificationStatus;
  biometricSimulatedStatus: 'not_started' | 'simulated_passed' | 'simulated_failed';
  otpVerified: boolean;
  cardScanReviewed: boolean;
  verifiedAt?: string;
  lastVerificationAttemptAt?: string;
  lastVerificationError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RationCardRecord {
  id: string;
  cardRef: string;
  maskedCardRef: string;
  stateCode: string;
  districtCode: string;
  categoryCode: string;
  headOfFamily: string;
  familySize: number;
  issuedYear: number;
  status: 'active' | 'suspended';
  createdAt: string;
  updatedAt: string;
}

export interface CardCategoryConfig {
  code: string;
  name: string;
  description: string;
  active?: boolean;
}

export interface StateConfigRecord {
  id: string;
  code: string;
  name: string;
  localName: string;
  departmentName?: string;
  distributionCycleLabel?: string;
  portalNoticeBanner?: string;
  portabilityAllowed?: boolean;
  defaultLanguage: LanguageCode;
  supportedLanguages: LanguageCode[];
  cardCategories: CardCategoryConfig[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DistrictRecord {
  id: string;
  stateCode: string;
  code: string;
  name: string;
  fairPriceShopsCount: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  unit: string;
  category: 'grain' | 'sweetener' | 'oil' | 'pulses';
  imageUrl: string;
  description: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StateProductCatalogRecord {
  id: string;
  stateCode: string;
  productId: string;
  localProductName?: string;
  localDescription?: string;
  defaultMarketPrice: number;
  defaultSubsidyAmount: number;
  availableInState: boolean;
  displayOrder: number;
  updatedAt: string;
}

export interface StateNotificationRecord {
  id: string;
  stateCode: string;
  districtCode?: string;
  cardCategoryCode?: string;
  severity: 'info' | 'warning' | 'success' | 'alert';
  languageCode?: LanguageCode;
  title: string;
  message: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EntitlementRuleRecord {
  id: string;
  stateCode: string;
  cardCategoryCode: string;
  productId: string;
  monthlyQuotaPerCard: number;
  perMemberBonus: number;
  baseMarketPrice: number;
  subsidyAmount: number;
  beneficiaryPrice: number;
  allowPartialQuantity: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryRecord {
  id: string;
  stateCode: string;
  districtCode: string;
  productId: string;
  stockQuantity: number;
  reorderLevel: number;
  unit: string;
  updatedAt: string;
}

export interface OrderLineItem {
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  baseUnitPrice: number;
  subsidyPerUnit: number;
  beneficiaryUnitPrice: number;
  lineTotal: number;
  lineSubsidyTotal: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  beneficiaryId: string;
  userId: string;
  stateCode: string;
  districtCode: string;
  billingMonth: string;
  items: OrderLineItem[];
  totalBasePrice: number;
  totalSubsidy: number;
  totalPayable: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'failed';
  createdAt: string;
  updatedAt: string;
}

export interface TransactionRecord {
  id: string;
  transactionId: string;
  orderId: string;
  beneficiaryId: string;
  userId: string;
  beneficiaryName: string;
  maskedCardRef: string;
  stateCode: string;
  stateName: string;
  districtCode: string;
  districtName: string;
  cardCategoryCode: string;
  billingMonth: string;
  items: OrderLineItem[];
  totalQuantity?: number;
  totalBasePrice?: number;
  totalAmount: number;
  totalSubsidy: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  gatewayRef?: string;
  verificationStatus: VerificationStatus;
  receiptNumber: string;
  verificationCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  transactionId: string;
  orderId?: string;
  beneficiaryId?: string;
  userId?: string;
  gatewayRef: string;
  method: PaymentMethod;
  maskedHandle: string;
  amount: number;
  status: PaymentStatus;
  failureReason?: string;
  cancellationReason?: string;
  expiresAt?: string;
  verifiedAt?: string;
  cancelledAt?: string;
  createdAt: string;
}

export interface ReceiptRecord {
  id: string;
  receiptNumber: string;
  transactionId: string;
  beneficiaryId: string;
  verificationCode: string;
  issuedAt: string;
  payloadSummary: {
    beneficiaryName: string;
    maskedCardRef: string;
    stateName: string;
    districtName: string;
    cardCategoryCode?: string;
    paymentMethod?: PaymentMethod;
    gatewayRef?: string;
    subtotal?: number;
    totalAmount: number;
    totalSubsidy: number;
    paymentStatus: PaymentStatus;
    verificationStatus: VerificationStatus;
    itemsCount: number;
  };
}

export interface ComplaintRecord {
  id: string;
  ticketNumber: string;
  userId: string;
  beneficiaryId: string;
  beneficiaryName: string;
  category: 'entitlement' | 'quality' | 'payment' | 'verification' | 'portal';
  subject: string;
  description: string;
  stateCode: string;
  districtCode: string;
  status: ComplaintStatus;
  resolutionNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUserId: string;
  actorRole: UserRole | 'system';
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  ipAddress: string;
  timestamp: string;
}

export type EligibilityStatusCode =
  | 'eligible'
  | 'partially_claimed'
  | 'fully_claimed'
  | 'verification_required'
  | 'ineligible';

export interface EligibilitySummary {
  status: EligibilityStatusCode;
  badgeLabel: string;
  reason: string;
  demonstrationNotice: string;
  billingMonth: string;
  cardStatus: 'active' | 'suspended';
  stateActive: boolean;
  districtActive: boolean;
  categoryValid: boolean;
  totalAllocatedUnits: number;
  totalClaimedUnits: number;
  totalRemainingUnits: number;
  eligibleProductsCount: number;
  claimedProductsCount: number;
}

export interface ComputedEntitlementItem {
  ruleId?: string;
  productId: string;
  sku: string;
  productName: string;
  localProductName?: string;
  description: string;
  unit: string;
  category: ProductRecord['category'];
  imageUrl: string;
  monthlyQuotaPerCard?: number;
  perMemberBonus?: number;
  monthlyEligibleQuantity: number;
  claimedThisMonth: number;
  remainingQuantity: number;
  baseMarketPrice: number;
  subsidyAmount: number;
  beneficiaryPrice: number;
  allowPartialQuantity: boolean;
  districtStock: number;
  inStock: boolean;
  itemEligibilityStatus?:
    | 'available'
    | 'partial_remaining'
    | 'fully_claimed'
    | 'out_of_stock'
    | 'not_eligible'
    | 'inactive';
  availabilityReason?: string;
}

export interface DatabaseSchema {
  centralConfig: CentralConfigRecord;
  languageConfigs: LanguageConfigRecord[];
  users: UserRecord[];
  beneficiaries: BeneficiaryRecord[];
  rationCards: RationCardRecord[];
  states: StateConfigRecord[];
  districts: DistrictRecord[];
  products: ProductRecord[];
  stateCatalogs: StateProductCatalogRecord[];
  stateNotifications: StateNotificationRecord[];
  entitlementRules: EntitlementRuleRecord[];
  inventory: InventoryRecord[];
  orders: OrderRecord[];
  transactions: TransactionRecord[];
  paymentRecords: PaymentRecord[];
  receipts: ReceiptRecord[];
  complaints: ComplaintRecord[];
  auditLogs: AuditLogRecord[];
}
