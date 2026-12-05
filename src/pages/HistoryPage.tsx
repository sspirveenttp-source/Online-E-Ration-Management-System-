import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CreditCard, Download, Eye, FileText, Printer, Search, X } from 'lucide-react';
import type {
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  ReceiptRecord,
  TransactionRecord,
} from '../../shared/types.ts';
import { useApp } from '../context/AppContext.tsx';
import { generateDemonstrationReceiptPdf } from '../utils/pdfReceipt.ts';

interface TransactionDetailPayload {
  transaction: TransactionRecord;
  receipt: ReceiptRecord | null;
  paymentRecord: PaymentRecord | null;
  orderSummary: {
    orderNumber: string;
    status: string;
    createdAt: string;
  } | null;
}

function formatMethodLabel(method: PaymentMethod): string {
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

function formatStatusLabel(status: PaymentStatus): { label: string; className: string } {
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

export const HistoryPage: React.FC = () => {
  const { user, beneficiary, states, districts, navigate, apiFetch, setLastTransaction } = useApp();
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [billingMonthFilter, setBillingMonthFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');

  const [selectedDetail, setSelectedDetail] = useState<TransactionDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'beneficiary') {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    apiFetch<{ transactions: TransactionRecord[] }>('/api/beneficiary/transactions')
      .then((res) => {
        if (active) setTransactions(res.transactions);
      })
      .catch(() => {
        if (active) setTransactions([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, apiFetch]);

  useEffect(() => {
    if (!selectedDetail) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDetail(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedDetail]);

  const billingMonths = useMemo(() => {
    const unique = Array.from(new Set(transactions.map((t) => t.billingMonth).filter(Boolean)));
    return unique.sort().reverse();
  }, [transactions]);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (statusFilter !== 'all' && tx.paymentStatus !== statusFilter) return false;
      if (billingMonthFilter !== 'all' && tx.billingMonth !== billingMonthFilter) return false;
      if (methodFilter !== 'all' && tx.paymentMethod !== methodFilter) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        tx.transactionId.toLowerCase().includes(q) ||
        tx.receiptNumber.toLowerCase().includes(q) ||
        (tx.gatewayRef || '').toLowerCase().includes(q) ||
        tx.billingMonth.toLowerCase().includes(q) ||
        tx.items.some((i) => i.productName.toLowerCase().includes(q))
      );
    });
  }, [transactions, search, statusFilter, billingMonthFilter, methodFilter]);

  const summaryStats = useMemo(() => {
    const confirmed = transactions.filter((t) => t.paymentStatus === 'success');
    const totalSubsidy = confirmed.reduce((sum, t) => sum + t.totalSubsidy, 0);
    const totalPaid = confirmed.reduce((sum, t) => sum + t.totalAmount, 0);
    return { confirmedCount: confirmed.length, totalSubsidy, totalPaid };
  }, [transactions]);

  const openTransactionDetails = async (tx: TransactionRecord) => {
    setDetailError('');
    setDetailLoading(true);
    setSelectedDetail({
      transaction: tx,
      receipt: null,
      paymentRecord: null,
      orderSummary: null,
    });
    try {
      const res = await apiFetch<TransactionDetailPayload>(
        `/api/beneficiary/transactions/${encodeURIComponent(tx.transactionId)}`,
      );
      setSelectedDetail(res);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Unable to fetch full transaction details.');
    } finally {
      setDetailLoading(false);
    }
  };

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
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-950">Entitlement & Transaction History</h1>
        <p className="text-sm text-slate-600">
          Sign in as a beneficiary to review monthly entitlement claims, subsidies received, and download receipts.
        </p>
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

  const stateObj = states.find((s) => s.code === beneficiary?.stateCode);
  const districtObj = districts.find((d) => d.code === beneficiary?.districtCode);
  const hasActiveFilters =
    search.trim().length > 0 || statusFilter !== 'all' || billingMonthFilter !== 'all' || methodFilter !== 'all';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-saffron-600">DEMONSTRATION ENTITLEMENT LEDGER</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950 mt-0.5">
              Transaction History
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review all account-scoped ration claims, inspect payment details, and download issued A4 PDF receipts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="self-start md:self-auto px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            Back to Dashboard
          </button>
        </div>

        {/* Search & Multi-Facet Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search transaction history"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search TXN ID, receipt, or product..."
                className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>

            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <select
                aria-label="Filter by billing cycle"
                value={billingMonthFilter}
                onChange={(e) => setBillingMonthFilter(e.target.value)}
                className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm bg-white font-mono"
              >
                <option value="all">All Cycles</option>
                {billingMonths.map((bm) => (
                  <option key={bm} value={bm}>
                    {bm}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex items-center">
              <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <select
                aria-label="Filter by payment method"
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
                className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="all">All Methods</option>
                <option value="upi">UPI Sandbox</option>
                <option value="card">Card Sandbox</option>
                <option value="netbanking">Net Banking</option>
                <option value="zero_payment">Zero-Payment</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setBillingMonthFilter('all');
                  setMethodFilter('all');
                }}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Beneficiary Card & Cycle Summary */}
      {beneficiary && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Beneficiary Card & Category</p>
            <p className="text-sm font-bold text-navy-950 font-mono mt-0.5">
              {beneficiary.maskedCardRef} · {beneficiary.cardCategoryCode}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {stateObj?.name || beneficiary.stateCode} / {districtObj?.name || beneficiary.districtCode}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Confirmed Entitlement Claims</p>
            <p className="text-xl font-bold text-navy-950 font-mono mt-0.5">{summaryStats.confirmedCount}</p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Total Demo Subsidy Applied</p>
            <p className="text-xl font-bold text-civic-green-700 font-mono mt-0.5">
              ₹{summaryStats.totalSubsidy.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Total Beneficiary Paid (Demo)</p>
            <p className="text-xl font-bold text-navy-950 font-mono mt-0.5">
              ₹{summaryStats.totalPaid.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {/* Transactions Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading transaction history...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">No matching demonstration entitlement transactions found.</p>
            <div className="flex justify-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                    setBillingMonthFilter('all');
                    setMethodFilter('all');
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-navy-900 cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('catalogue')}
                className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer"
              >
                View Eligible Ration Products
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-6 font-medium">Transaction ID</th>
                  <th className="py-3 px-4 font-medium">Transaction Date</th>
                  <th className="py-3 px-4 font-medium">Product Names</th>
                  <th className="py-3 px-4 font-medium">Purchased Quantities</th>
                  <th className="py-3 px-4 font-medium text-right">Total Amount</th>
                  <th className="py-3 px-4 font-medium">Payment Status</th>
                  <th className="py-3 px-6 font-medium text-right">Details & Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filtered.map((tx) => {
                  const statusUi = formatStatusLabel(tx.paymentStatus);
                  const totalUnits = Number(tx.items.reduce((sum, item) => sum + item.quantity, 0).toFixed(2));
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50 align-top">
                      <td className="py-3.5 px-6 font-mono text-xs">
                        <button
                          type="button"
                          onClick={() => void openTransactionDetails(tx)}
                          className="font-semibold text-navy-900 hover:underline cursor-pointer text-left"
                        >
                          {tx.transactionId}
                        </button>
                        <p className="text-[11px] text-slate-500 mt-0.5">Cycle {tx.billingMonth}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <p className="font-medium text-navy-950">
                          {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {new Date(tx.createdAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-navy-950 font-medium">
                        <ul className="space-y-0.5">
                          {tx.items.map((item) => (
                            <li key={item.productId}>{item.productName}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-700">
                        <ul className="space-y-0.5">
                          {tx.items.map((item) => (
                            <li key={item.productId}>
                              {item.quantity} {item.unit}
                            </li>
                          ))}
                        </ul>
                        {tx.items.length > 1 && (
                          <p className="text-[11px] text-slate-500 mt-1 border-t border-slate-100 pt-0.5">
                            Total: {totalUnits} units
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs">
                        <p className="font-bold text-navy-950">₹{tx.totalAmount.toFixed(2)}</p>
                        <p className="text-[11px] text-civic-green-700">
                          Subsidy: ₹{tx.totalSubsidy.toFixed(2)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <p className={`font-semibold ${statusUi.className}`}>{statusUi.label}</p>
                        <p className="text-[11px] text-slate-500">{formatMethodLabel(tx.paymentMethod)}</p>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void openTransactionDetails(tx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>

                          {tx.paymentStatus === 'success' ? (
                            <button
                              type="button"
                              disabled={downloadingId === tx.transactionId}
                              onClick={() => void handleDownloadPdf(tx)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-navy-900 text-xs font-semibold text-navy-900 hover:bg-slate-100 cursor-pointer whitespace-nowrap disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{downloadingId === tx.transactionId ? 'Preparing...' : 'PDF'}</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 px-1.5">Not Issued</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Details Modal */}
      {selectedDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tx-detail-title"
          onClick={() => setSelectedDetail(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-3xl w-full overflow-hidden my-8"
          >
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-saffron-600">
                  Demonstration Transaction Record
                </p>
                <h2 id="tx-detail-title" className="font-mono text-lg font-bold text-navy-950">
                  {selectedDetail.transaction.transactionId}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close transaction details"
                onClick={() => setSelectedDetail(null)}
                className="p-2 rounded-lg text-slate-500 hover:text-navy-950 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {detailLoading && (
                <p className="text-xs text-slate-500">Refreshing live account record...</p>
              )}
              {detailError && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  {detailError}
                </div>
              )}

              {/* Beneficiary & Payment Reference Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border border-slate-200 rounded-lg p-4 bg-slate-50/60">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Beneficiary Details
                  </p>
                  <p>
                    Name: <strong className="text-navy-950">{selectedDetail.transaction.beneficiaryName}</strong>
                  </p>
                  <p>
                    Card Ref:{' '}
                    <strong className="font-mono text-navy-950">{selectedDetail.transaction.maskedCardRef}</strong> (
                    {selectedDetail.transaction.cardCategoryCode})
                  </p>
                  <p>
                    Location:{' '}
                    <strong className="text-navy-950">
                      {selectedDetail.transaction.stateName}, {selectedDetail.transaction.districtName}
                    </strong>
                  </p>
                  <p>
                    Verification Status:{' '}
                    <strong className="capitalize text-navy-950">
                      {selectedDetail.transaction.verificationStatus}
                    </strong>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Payment & Gateway Info
                  </p>
                  <p>
                    Payment Status:{' '}
                    <strong className={formatStatusLabel(selectedDetail.transaction.paymentStatus).className}>
                      {formatStatusLabel(selectedDetail.transaction.paymentStatus).label}
                    </strong>
                  </p>
                  <p>
                    Method:{' '}
                    <strong className="text-navy-950">
                      {formatMethodLabel(selectedDetail.transaction.paymentMethod)}
                    </strong>
                    {selectedDetail.paymentRecord?.maskedHandle
                      ? ` (${selectedDetail.paymentRecord.maskedHandle})`
                      : ''}
                  </p>
                  <p>
                    Gateway Ref:{' '}
                    <strong className="font-mono text-navy-950">
                      {selectedDetail.transaction.gatewayRef ||
                        selectedDetail.paymentRecord?.gatewayRef ||
                        'N/A'}
                    </strong>
                  </p>
                  <p>
                    Date & Time:{' '}
                    <strong className="font-mono text-navy-950">
                      {new Date(selectedDetail.transaction.createdAt).toLocaleString('en-IN')}
                    </strong>
                  </p>
                  {selectedDetail.orderSummary && (
                    <p>
                      Order Ref:{' '}
                      <strong className="font-mono text-navy-950">
                        {selectedDetail.orderSummary.orderNumber}
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              {(selectedDetail.paymentRecord?.failureReason ||
                selectedDetail.paymentRecord?.cancellationReason) && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  <strong>Note: </strong>
                  {selectedDetail.paymentRecord.failureReason ||
                    selectedDetail.paymentRecord.cancellationReason}
                </div>
              )}

              {/* Itemized Product Schedule */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">S.No.</th>
                      <th className="py-2.5 px-3 font-medium">Product Name</th>
                      <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right">Unit Price</th>
                      <th className="py-2.5 px-3 font-medium text-right">Demo Subsidy</th>
                      <th className="py-2.5 px-3 font-medium text-right">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {selectedDetail.transaction.items.map((item, idx) => (
                      <tr key={item.productId}>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-medium text-navy-950">{item.productName}</td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          ₹{item.beneficiaryUnitPrice.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-civic-green-700">
                          -₹{item.lineSubsidyTotal.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-navy-950">
                          ₹{item.lineTotal.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial & Receipt Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-200 pt-4 text-xs">
                <div className="space-y-1">
                  {selectedDetail.transaction.paymentStatus === 'success' ? (
                    <>
                      <p className="text-slate-600">
                        Receipt No:{' '}
                        <strong className="font-mono text-navy-950">
                          {selectedDetail.receipt?.receiptNumber || selectedDetail.transaction.receiptNumber}
                        </strong>
                      </p>
                      <p className="text-slate-600">
                        Verification Code:{' '}
                        <strong className="font-mono text-navy-950">
                          {selectedDetail.receipt?.verificationCode || selectedDetail.transaction.verificationCode}
                        </strong>
                      </p>
                    </>
                  ) : (
                    <p className="text-slate-500">
                      No official receipt is issued for {selectedDetail.transaction.paymentStatus} payment attempts.
                    </p>
                  )}
                </div>

                <div className="text-right space-y-1 font-mono tabular-nums">
                  <p className="text-slate-600">
                    Demo Subtotal: ₹
                    {(
                      selectedDetail.transaction.totalBasePrice ??
                      selectedDetail.transaction.totalAmount + selectedDetail.transaction.totalSubsidy
                    ).toFixed(2)}
                  </p>
                  <p className="text-civic-green-700">
                    Demo Subsidy Applied: -₹{selectedDetail.transaction.totalSubsidy.toFixed(2)}
                  </p>
                  <p className="text-sm font-bold text-navy-950">
                    Total Payable: ₹{selectedDetail.transaction.totalAmount.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
              {selectedDetail.transaction.paymentStatus === 'success' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const tx = selectedDetail.transaction;
                      setSelectedDetail(null);
                      setLastTransaction(tx);
                      navigate('confirmation');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Open Printable Receipt</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingId === selectedDetail.transaction.transactionId}
                    onClick={() => void handleDownloadPdf(selectedDetail.transaction)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>
                      {downloadingId === selectedDetail.transaction.transactionId
                        ? 'Preparing PDF...'
                        : 'Download A4 PDF'}
                    </span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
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
