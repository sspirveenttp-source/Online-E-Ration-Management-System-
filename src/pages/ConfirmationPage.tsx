import React, { useEffect, useState } from 'react';
import { AlertCircle, Ban, CheckCircle2, Download, History, Printer, QrCode, XCircle } from 'lucide-react';
import QRCode from 'qrcode';
import { useApp } from '../context/AppContext.tsx';
import { generateDemonstrationReceiptPdf } from '../utils/pdfReceipt.ts';

function formatPaymentMethodLabel(method: string): string {
  switch (method) {
    case 'upi':
      return 'UPI Sandbox';
    case 'card':
      return 'Debit / Credit Card Sandbox';
    case 'netbanking':
      return 'Net Banking Sandbox';
    case 'zero_payment':
      return 'Zero-Payment Subsidy Confirmation';
    default:
      return method;
  }
}

export const ConfirmationPage: React.FC = () => {
  const { lastTransaction, navigate } = useApp();
  const [qrPreview, setQrPreview] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!lastTransaction || lastTransaction.paymentStatus !== 'success') {
      setQrPreview('');
      return;
    }
    const url = `${window.location.origin}/#/verify-receipt?code=${encodeURIComponent(lastTransaction.verificationCode)}`;
    QRCode.toDataURL(url, { width: 180, margin: 1, color: { dark: '#0F2747', light: '#FFFFFF' } })
      .then(setQrPreview)
      .catch(() => setQrPreview(''));
  }, [lastTransaction]);

  if (!lastTransaction) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-950">Transaction Receipt</h1>
        <p className="text-sm text-slate-600">
          No recent transaction is currently selected. Open your Transaction History to view, print, or download any previous receipt.
        </p>
        <button
          type="button"
          onClick={() => navigate('history')}
          className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold cursor-pointer"
        >
          Open Transaction History
        </button>
      </div>
    );
  }

  const isSuccess = lastTransaction.paymentStatus === 'success';
  const isFailed = lastTransaction.paymentStatus === 'failed';
  const isCancelled = lastTransaction.paymentStatus === 'cancelled';

  const createdAtDate = new Date(lastTransaction.createdAt);
  const formattedDate = createdAtDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = createdAtDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const subtotal =
    lastTransaction.totalBasePrice ??
    Number(lastTransaction.items.reduce((sum, i) => sum + i.baseUnitPrice * i.quantity, 0).toFixed(2));
  const paymentReference = lastTransaction.gatewayRef || lastTransaction.receiptNumber;

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await generateDemonstrationReceiptPdf(lastTransaction);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 print:p-0 print:max-w-none print:space-y-0">
      {/* Screen Status Banner & Action Controls (Hidden in Print) */}
      <div
        className={`border rounded-xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden ${
          isSuccess
            ? 'bg-civic-green-50 border-civic-green-700/30'
            : isFailed
              ? 'bg-red-50 border-red-200'
              : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="flex items-start gap-3">
          {isSuccess ? (
            <CheckCircle2 className="w-6 h-6 text-civic-green-700 shrink-0 mt-0.5" />
          ) : isFailed ? (
            <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
          ) : isCancelled ? (
            <Ban className="w-6 h-6 text-slate-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          )}
          <div>
            <p
              className={`text-xs font-semibold ${
                isSuccess ? 'text-civic-green-700' : isFailed ? 'text-red-700' : 'text-slate-600'
              }`}
            >
              {isSuccess
                ? 'DEMONSTRATION TRANSACTION CONFIRMED · RECEIPT SAVED TO DATABASE'
                : isFailed
                  ? 'DEMONSTRATION PAYMENT FAILED (NO QUOTA DEDUCTED)'
                  : isCancelled
                    ? 'DEMONSTRATION PAYMENT CANCELLED (NO QUOTA DEDUCTED)'
                    : 'DEMONSTRATION PAYMENT PENDING AUTHORIZATION'}
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-navy-950 mt-0.5">
              Transaction {lastTransaction.transactionId}
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Receipt {lastTransaction.receiptNumber} · Issued {formattedDate} at {formattedTime}
            </p>
          </div>
        </div>

        {isSuccess && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-navy-900 bg-white text-navy-900 text-xs sm:text-sm font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Print Receipt</span>
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs sm:text-sm font-semibold hover:bg-navy-800 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'Generating A4 PDF...' : 'Download A4 PDF'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Printable Official-Document-Inspired A4 Receipt Sheet */}
      <article
        aria-label="Demonstration Transaction Receipt Document"
        className="relative bg-white border border-slate-300 rounded-xl overflow-hidden print:border-slate-400 print:rounded-none"
      >
        {/* Subtle Diagonal Watermark Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden z-0"
        >
          <p className="font-display text-3xl sm:text-5xl font-bold tracking-widest text-slate-200/60 -rotate-25 whitespace-nowrap">
            DEMONSTRATION RECEIPT
          </p>
          <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-200/70 -rotate-25 mt-2 whitespace-nowrap">
            INDEPENDENT PROTOTYPE · NO OFFICIAL GOVERNMENT SEAL
          </p>
        </div>

        <div className="relative z-10">
          {/* Document Header */}
          <div className="bg-slate-50/95 border-b border-slate-200 px-6 sm:px-8 py-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 overflow-hidden bg-white flex items-center justify-center">
                  <img
                    src="/assets/aistudio/Glossy_Green_Ration_Card_Emblem_61c0a419.png"
                    alt="e-Ration India Emblem"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <p className="font-display text-base sm:text-lg font-bold tracking-tight text-navy-950">
                    e-RATION INDIA
                  </p>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#14532D]">
                    Digital Public Distribution Management System
                  </p>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-800 mt-0.5">
                    Transaction Receipt
                  </p>
                </div>
              </div>

            </div>
          </div>

          <div className="h-1 bg-saffron-500" />
          <div className="h-1 bg-civic-green-700" />

          <div className="p-6 sm:p-8 space-y-6">
            {/* Beneficiary Details & Transaction Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white/90">
                <div className="bg-slate-100 border-b border-slate-200 px-4 py-2">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-navy-950">Beneficiary Details</h2>
                </div>
                <dl className="p-4 space-y-2 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Beneficiary Name:</dt>
                    <dd className="font-semibold text-navy-950 text-right">{lastTransaction.beneficiaryName}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Masked Card Reference:</dt>
                    <dd className="font-mono font-semibold text-navy-950 text-right">{lastTransaction.maskedCardRef}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">State:</dt>
                    <dd className="font-semibold text-navy-950 text-right">{lastTransaction.stateName}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">District:</dt>
                    <dd className="font-semibold text-navy-950 text-right">{lastTransaction.districtName}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Card Category:</dt>
                    <dd className="font-mono font-semibold text-navy-950 text-right">{lastTransaction.cardCategoryCode}</dd>
                  </div>
                </dl>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white/90">
                <div className="bg-slate-100 border-b border-slate-200 px-4 py-2">
                  <h2 className="text-xs font-bold uppercase tracking-wide text-navy-950">Transaction Details</h2>
                </div>
                <dl className="p-4 space-y-2 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Unique Transaction ID:</dt>
                    <dd className="font-mono font-bold text-navy-950 text-right">{lastTransaction.transactionId}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Transaction Date:</dt>
                    <dd className="font-mono font-semibold text-navy-950 text-right">{formattedDate}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Transaction Time:</dt>
                    <dd className="font-mono font-semibold text-navy-950 text-right">{formattedTime}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Verification Status:</dt>
                    <dd className="font-semibold text-navy-950 text-right uppercase">
                      {lastTransaction.verificationStatus === 'verified' ? 'Verified (Simulated)' : lastTransaction.verificationStatus}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Payment Status:</dt>
                    <dd
                      className={`font-bold uppercase text-right ${
                        isSuccess ? 'text-civic-green-700' : isFailed ? 'text-red-700' : 'text-slate-700'
                      }`}
                    >
                      {lastTransaction.paymentStatus}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Product Table */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <h2 className="font-bold uppercase tracking-wide text-navy-950">
                  Commodity Entitlement Schedule (Cycle {lastTransaction.billingMonth})
                </h2>
                <span className="font-mono text-slate-500">Receipt No: {lastTransaction.receiptNumber}</span>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg bg-white/95">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-navy-900 text-white text-xs">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">S.No</th>
                      <th className="py-2.5 px-3 font-semibold">Product Name</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Quantity</th>
                      <th className="py-2.5 px-3 font-semibold">Unit</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Subsidy</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {lastTransaction.items.map((item, idx) => (
                      <tr key={item.productId}>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-medium text-navy-950">{item.productName}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs">{item.quantity}</td>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-600">{item.unit}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs">₹{item.baseUnitPrice.toFixed(2)}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-civic-green-700">
                          -₹{item.lineSubsidyTotal.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs font-bold text-navy-950">
                          {item.lineTotal === 0 ? '₹0.00 (Free)' : `₹${item.lineTotal.toFixed(2)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/90 space-y-2 text-xs">
                <h2 className="font-bold uppercase tracking-wide text-navy-950 border-b border-slate-200 pb-1.5">
                  Payment Method &amp; Reference
                </h2>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Payment Method:</span>
                  <span className="font-semibold text-navy-950">
                    {formatPaymentMethodLabel(lastTransaction.paymentMethod)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Payment Reference:</span>
                  <span className="font-mono font-semibold text-navy-950">{paymentReference}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Receipt Reference:</span>
                  <span className="font-mono font-semibold text-navy-950">{lastTransaction.receiptNumber}</span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50/90 space-y-2 text-xs tabular-nums">
                <h2 className="font-bold uppercase tracking-wide text-navy-950 border-b border-slate-200 pb-1.5">
                  Payment Summary
                </h2>
                <div className="flex justify-between gap-2 text-slate-600">
                  <span>Subtotal (Demo Market Value):</span>
                  <span className="font-mono">₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between gap-2 text-civic-green-700 font-semibold">
                  <span>Demonstration Subsidy:</span>
                  <span className="font-mono">-₹{lastTransaction.totalSubsidy.toFixed(2)}</span>
                </div>
                <div className="flex justify-between gap-2 text-base font-bold text-navy-950 pt-1.5 border-t border-slate-200">
                  <span>Total Payable:</span>
                  <span className="font-mono">
                    {lastTransaction.totalAmount === 0
                      ? '₹0.00 (Free)'
                      : `₹${lastTransaction.totalAmount.toFixed(2)}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer: QR Code, Digital Acknowledgement, Support Info & Disclaimer */}
            <div className="border border-slate-200 rounded-lg p-4 sm:p-5 bg-white/95 flex flex-col sm:flex-row sm:items-center gap-5">
              {isSuccess && qrPreview ? (
                <div className="shrink-0 text-center space-y-1">
                  <img
                    src={qrPreview}
                    alt="Demonstration receipt verification QR code"
                    className="w-24 h-24 border border-slate-200 rounded-lg p-1 bg-white mx-auto"
                  />
                  <p className="font-mono text-[11px] font-bold text-navy-950">{lastTransaction.verificationCode}</p>
                </div>
              ) : null}

              <div className="space-y-2 text-xs text-slate-600 flex-1">
                <div>
                  <p className="font-bold text-navy-950">Digital Acknowledgement (Demonstration Prototype Only)</p>
                  <p className="leading-relaxed">
                    Electronically generated demonstration acknowledgement by e-Ration India. Contains no official government seal, signature, or departmental approval.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                  <p>
                    <strong className="text-navy-950">Support Information:</strong>{' '}
                    <span className="font-mono">helpdesk@eration-demo.org</span> · Demo Helpline:{' '}
                    <span className="font-mono">1800-000-1967</span>
                  </p>

                  {isSuccess && (
                    <button
                      type="button"
                      onClick={() => navigate('verify-receipt', { code: lastTransaction.verificationCode })}
                      className="inline-flex items-center gap-1 font-semibold text-navy-900 hover:underline cursor-pointer print:hidden"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Verify QR Online</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-amber-900 bg-amber-50/80 border border-amber-200 rounded px-2.5 py-1.5">
                  <strong>Project Disclaimer:</strong> Independent proposed digital ration management platform. All commodities, pricing, ration references, and receipts are fictional demonstration artifacts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Bottom Navigation Actions (Hidden in Print) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
        >
          Return to Dashboard
        </button>
        <button
          type="button"
          onClick={() => navigate('history')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer"
        >
          <History className="w-3.5 h-3.5" />
          <span>View &amp; Download Previous Receipts</span>
        </button>
      </div>
    </div>
  );
};
