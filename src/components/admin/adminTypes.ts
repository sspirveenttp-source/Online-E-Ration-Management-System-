import type { PaymentMethod, PaymentRecord, PaymentStatus } from '../../../shared/types.ts';

export type AdminModuleId =
  | 'overview'
  | 'central'
  | 'beneficiaries'
  | 'cards'
  | 'states'
  | 'districts'
  | 'products'
  | 'state-catalogs'
  | 'entitlements'
  | 'stock'
  | 'notifications'
  | 'transactions'
  | 'payments'
  | 'complaints'
  | 'audit'
  | 'reports';

export interface AdminOverviewStats {
  totalBeneficiaries: number;
  verifiedBeneficiaries: number;
  totalRationCards: number;
  activeStates: number;
  totalStates: number;
  activeDistricts: number;
  totalDistricts: number;
  totalTransactions: number;
  successfulTransactions: number;
  failedPayments: number;
  cancelledPayments: number;
  pendingPayments: number;
  availableProducts: number;
  totalProducts: number;
  totalInventoryUnits: number;
  lowStockCount: number;
  totalComplaints: number;
  openComplaintsCount: number;
  totalPayableAmount: number;
  totalSubsidyDisbursed: number;
}

export interface AdminPaymentMonitorRecord extends PaymentRecord {
  maskedCardRef: string | null;
  stateCode: string | null;
  districtCode: string | null;
  receiptNumber: string | null;
}

export interface AdminStateReportRow {
  stateCode: string;
  stateName: string;
  active: boolean;
  districtsCount: number;
  beneficiariesCount: number;
  verifiedCount: number;
  transactionsCount: number;
  successCount: number;
  failedCount: number;
  totalSubsidy: number;
  totalRevenue: number;
  totalUnitsDistributed: number;
  totalStockRemaining: number;
}

export interface AdminCommodityReportRow {
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  category: string;
  active: boolean;
  unitsDistributed: number;
  ordersCount: number;
  totalSubsidy: number;
  totalRevenue: number;
  totalStockRemaining: number;
  lowStockDistricts: number;
}

export interface AdminPaymentMethodReportRow {
  method: PaymentMethod;
  attemptsCount: number;
  successCount: number;
  failedCount: number;
  cancelledCount: number;
  pendingCount: number;
  settledAmount: number;
}

export interface AdminStateDistrictReportRow {
  districtCode: string;
  districtName: string;
  fairPriceShopsCount: number;
  active: boolean;
  beneficiariesCount: number;
  successCount: number;
  unitsDistributed: number;
  totalSubsidy: number;
  totalRevenue: number;
  totalStockRemaining: number;
}

export interface AdminStateCategoryReportRow {
  categoryCode: string;
  categoryName: string;
  active: boolean;
  beneficiariesCount: number;
  successCount: number;
  unitsDistributed: number;
  totalSubsidy: number;
  totalRevenue: number;
}

export interface AdminStateReportDetail {
  stateCode: string;
  stateName: string;
  localName: string;
  departmentName: string;
  distributionCycleLabel: string;
  byDistrict: AdminStateDistrictReportRow[];
  byCardCategory: AdminStateCategoryReportRow[];
  byCommodity: AdminCommodityReportRow[];
  byPaymentMethod: AdminPaymentMethodReportRow[];
}

export interface AdminReportsPayload {
  generatedAt: string;
  demonstrationNotice: string;
  selectedStateCode?: string;
  byState: AdminStateReportRow[];
  byCommodity: AdminCommodityReportRow[];
  byPaymentMethod: AdminPaymentMethodReportRow[];
  selectedStateDetail?: AdminStateReportDetail | null;
}

export function formatPaymentStatusText(status: PaymentStatus): { label: string; className: string } {
  switch (status) {
    case 'success':
      return { label: 'Success', className: 'text-civic-green-700' };
    case 'failed':
      return { label: 'Failed', className: 'text-red-700' };
    case 'cancelled':
      return { label: 'Cancelled', className: 'text-slate-600' };
    default:
      return { label: 'Pending', className: 'text-amber-700' };
  }
}

export function formatPaymentMethodText(method: PaymentMethod): string {
  switch (method) {
    case 'upi':
      return 'UPI Sandbox';
    case 'card':
      return 'Card Sandbox';
    case 'netbanking':
      return 'Net Banking';
    case 'zero_payment':
      return 'Zero-Payment';
    default:
      return String(method);
  }
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  let str = String(value ?? '');
  // Neutralize spreadsheet formula triggers on export
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): void {
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
