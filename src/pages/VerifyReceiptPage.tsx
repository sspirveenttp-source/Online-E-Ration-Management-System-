import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Search, ShieldAlert } from 'lucide-react';
import type { ReceiptRecord, TransactionRecord } from '../../shared/types.ts';
import { useApp } from '../context/AppContext.tsx';
import { generateDemonstrationReceiptPdf } from '../utils/pdfReceipt.ts';

interface VerifyResult {
  valid: boolean;
  demonstrationNotice: string;
  receipt: ReceiptRecord;
  transaction: TransactionRecord | null;
}

export const VerifyReceiptPage: React.FC = () => {
  const { routeParams, apiFetch, t } = useApp();
  const [code, setCode] = useState(routeParams.code || '');
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLookup = async (lookupCode: string) => {
    const trimmed = lookupCode.trim();
    if (!trimmed) return;
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const data = await apiFetch<VerifyResult>(`/api/receipts/verify/${encodeURIComponent(trimmed)}`);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Receipt verification failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (routeParams.code) {
      setCode(routeParams.code);
      void performLookup(routeParams.code);
    }
  }, [routeParams.code]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(code);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950">
          Demonstration Receipt Verification
        </h1>
        <p className="mt-1 text-sm text-slate-600">{t.disclaimer}</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <label htmlFor="verify-code" className="sr-only">
            Verification Code or Receipt Number
          </label>
          <input
            id="verify-code"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter Verification Code (e.g. VER-...) or Receipt Number (RCP-...)"
            className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm font-mono uppercase focus:border-navy-900"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? 'Checking...' : 'Verify Receipt'}</span>
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      {result && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-start gap-3 p-4 rounded-lg bg-civic-green-50 border border-civic-green-700/30">
            <CheckCircle2 className="w-5 h-5 text-civic-green-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-civic-green-700">
                Valid Demonstration Receipt Record Found
              </p>
              <p className="text-xs text-slate-700 mt-0.5">{result.demonstrationNotice}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Receipt Number</p>
              <p className="font-mono font-semibold text-navy-950">{result.receipt.receiptNumber}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Transaction ID</p>
              <p className="font-mono font-semibold text-navy-950">{result.receipt.transactionId}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Beneficiary Name</p>
              <p className="font-semibold text-navy-950">{result.receipt.payloadSummary.beneficiaryName}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Masked Card Reference</p>
              <p className="font-mono font-semibold text-navy-950">{result.receipt.payloadSummary.maskedCardRef}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">State / District</p>
              <p className="font-semibold text-navy-950">
                {result.receipt.payloadSummary.stateName} · {result.receipt.payloadSummary.districtName}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Issued Timestamp</p>
              <p className="font-mono text-xs text-slate-700">
                {new Date(result.receipt.issuedAt).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {result.transaction?.items && (
            <div className="pt-4 border-t border-slate-200">
              <p className="text-xs font-semibold text-slate-700 mb-2">Issued Demonstration Commodities</p>
              <ul className="divide-y divide-slate-100 text-sm tabular-nums">
                {result.transaction.items.map((item) => (
                  <li key={item.productId} className="py-2 flex justify-between">
                    <span>
                      {item.productName} ({item.quantity} {item.unit})
                    </span>
                    <span className="font-mono font-semibold">₹{item.lineTotal.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-600 flex-1">
              <ShieldAlert className="w-4 h-4 shrink-0 text-saffron-600" />
              <span>Demo Digital Acknowledgement only. Not an official government verification certificate.</span>
            </div>

            {result.transaction && result.transaction.paymentStatus === 'success' && (
              <button
                type="button"
                onClick={() => void generateDemonstrationReceiptPdf(result.transaction!)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download A4 PDF</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
