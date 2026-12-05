import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileScan,
  Fingerprint,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BeneficiaryRecord } from '../../shared/types.ts';
import { useApp } from '../context/AppContext.tsx';

interface ExtractedCardData {
  holderName: string;
  maskedCardRef: string;
  stateName: string;
  districtName: string;
  cardCategoryCode: string;
  familyMembersCount: number;
  cardValidityStatus: string;
}

export const VerifyIdentityPage: React.FC = () => {
  const { user, beneficiary, updateBeneficiary, navigate, apiFetch, t } = useApp();

  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [uploadedFileMeta, setUploadedFileMeta] = useState<{ name: string; sizeKb: number } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanReferenceId, setScanReferenceId] = useState('');
  const [scannedAt, setScannedAt] = useState('');
  const [extracted, setExtracted] = useState<ExtractedCardData | null>(null);

  const [reviewedConfirmed, setReviewedConfirmed] = useState(false);
  const [mobileMasked, setMobileMasked] = useState('');
  const [demoOtpBanner, setDemoOtpBanner] = useState('');
  const [otp, setOtp] = useState('');
  const [resendingOtp, setResendingOtp] = useState(false);

  const [biometricState, setBiometricState] = useState<'idle' | 'checking' | 'passed' | 'failed'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [retrySuggested, setRetrySuggested] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!scanning) return;
    setScanProgress(18);
    const t1 = window.setTimeout(() => setScanProgress(64), 180);
    const t2 = window.setTimeout(() => setScanProgress(92), 380);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [scanning]);

  if (!user || !beneficiary) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-navy-950">Identity & Ration Card Verification</h1>
        <p className="text-sm text-slate-600">
          Sign in or register as a beneficiary to run the fictional demonstration card scan, Demo OTP, and simulated verification workflow.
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
            Register
          </button>
        </div>
      </div>
    );
  }

  const step1Done = Boolean(extracted) || beneficiary.verificationStatus === 'verified';
  const step2Done = (Boolean(extracted) && reviewedConfirmed) || beneficiary.verificationStatus === 'verified';
  const step3Done = (Boolean(extracted) && /^\d{6}$/.test(otp.trim())) || beneficiary.verificationStatus === 'verified';
  const step4Done = beneficiary.verificationStatus === 'verified';

  const completedStepsCount =
    (step1Done ? 1 : 0) + (step2Done ? 1 : 0) + (step3Done ? 1 : 0) + (step4Done ? 1 : 0);
  const progressPercent = step4Done ? 100 : Math.min(90, completedStepsCount * 25 + (biometricState === 'passed' ? 15 : 0));

  const runCardScan = async (payload: { useSampleCard?: boolean; imageDataUrl?: string; fileName?: string }) => {
    setError('');
    setInfo('');
    setRetrySuggested(false);
    setScanning(true);
    try {
      const res = await apiFetch<{
        scanReferenceId: string;
        scannedAt: string;
        mobileMasked: string;
        extractedData: ExtractedCardData;
        demoOtpPreview: string;
        notice: string;
      }>('/api/beneficiary/verify-card-scan', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setScanProgress(100);
      setScanReferenceId(res.scanReferenceId);
      setScannedAt(res.scannedAt);
      setMobileMasked(res.mobileMasked);
      setExtracted(res.extractedData);
      setDemoOtpBanner(res.demoOtpPreview);
      setReviewedConfirmed(false);
      setOtp('');
      setBiometricState('idle');
      setInfo(res.notice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demonstration card scan failed. Please retry.');
      setRetrySuggested(true);
    } finally {
      setScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setInfo('');
    setRetrySuggested(false);

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Unsupported file format. Please upload a PNG, JPEG, or WebP image.');
      setRetrySuggested(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image exceeds the 2 MB demonstration size limit. Choose a smaller image or use the sample card scan.');
      setRetrySuggested(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setPreviewUrl(result);
      setUploadedFileMeta({ name: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)) });
      void runCardScan({ imageDataUrl: result, fileName: file.name });
    };
    reader.onerror = () => {
      setError('Could not read the selected image file. Please try another image or use the sample card scan.');
      setRetrySuggested(true);
    };
    reader.onloadend = () => {
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  const handleClearUpload = () => {
    setPreviewUrl('');
    setUploadedFileMeta(null);
    setExtracted(null);
    setScanReferenceId('');
    setScannedAt('');
    setDemoOtpBanner('');
    setOtp('');
    setReviewedConfirmed(false);
    setBiometricState('idle');
    setError('');
    setInfo('');
    setRetrySuggested(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleResendOtp = async () => {
    setError('');
    setInfo('');
    setResendingOtp(true);
    try {
      const res = await apiFetch<{ mobileMasked: string; demoOtpPreview: string; message: string }>(
        '/api/beneficiary/verify-request-otp',
        { method: 'POST' },
      );
      setMobileMasked(res.mobileMasked);
      setDemoOtpBanner(res.demoOtpPreview);
      setOtp('');
      setRetrySuggested(false);
      setInfo(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate a fresh Demo OTP.');
    } finally {
      setResendingOtp(false);
    }
  };

  const handleRunSimulatedBiometric = () => {
    setError('');
    setInfo('');
    setRetrySuggested(false);
    setBiometricState('checking');
    window.setTimeout(() => {
      setBiometricState('passed');
      setInfo('Simulated terminal check passed (placeholder only — no biometric data collected).');
    }, 550);
  };

  const handleSimulateFailure = async () => {
    setError('');
    setInfo('');
    setSubmitting(true);
    setBiometricState('failed');
    try {
      await apiFetch('/api/beneficiary/complete-verification', {
        method: 'POST',
        body: JSON.stringify({
          reviewedConfirmed: true,
          otp: /^\d{6}$/.test(otp.trim()) ? otp.trim() : '000000',
          simulatedBiometricConfirmed: false,
          simulateFailure: true,
        }),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Simulated verification check failed. Please retry the simulated biometric check.',
      );
      setRetrySuggested(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetryReset = () => {
    setError('');
    setInfo('');
    setRetrySuggested(false);
    setBiometricState('idle');
  };

  const handleCompleteVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setRetrySuggested(false);

    if (!extracted) {
      setError('Scan a fictional demonstration card or upload an image first.');
      setRetrySuggested(true);
      return;
    }
    if (!reviewedConfirmed) {
      setError('Please confirm that you have reviewed the extracted demonstration card information.');
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit Demo OTP displayed in the OTP verification panel.');
      setRetrySuggested(true);
      return;
    }
    if (biometricState !== 'passed') {
      setError('Run the simulated biometric readiness check before completing verification.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{
        beneficiary: BeneficiaryRecord;
        verifiedAt: string;
        message: string;
      }>('/api/beneficiary/complete-verification', {
        method: 'POST',
        body: JSON.stringify({
          reviewedConfirmed: true,
          otp: otp.trim(),
          simulatedBiometricConfirmed: true,
        }),
      });
      updateBeneficiary(data.beneficiary);
      setInfo(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification could not be completed. Please retry.');
      setRetrySuggested(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950">
            Identity &amp; Ration Card Verification
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Beneficiary: <strong className="text-navy-950">{beneficiary.fullName}</strong> · Masked Card Reference:{' '}
            <strong className="font-mono text-navy-950">{beneficiary.maskedCardRef}</strong>
          </p>
        </div>
        <div className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 self-start">
          Current Status:{' '}
          <span
            className={
              beneficiary.verificationStatus === 'verified'
                ? 'text-civic-green-700 uppercase'
                : 'text-saffron-600 uppercase'
            }
          >
            {beneficiary.verificationStatus}
          </span>
        </div>
      </div>

      {/* Explicit Non-Aadhaar Disclaimer */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-saffron-600" />
        <div className="space-y-1">
          <p>
            <strong>Simulated Demonstration Notice:</strong> Uses fictional ration cards and simulated authentication only. This prototype does <strong>not</strong> collect real Aadhaar numbers, Aadhaar OTPs, fingerprints, or biometric data, and does not represent official Aadhaar authentication.
          </p>
          <p className="text-amber-800">{t.disclaimer}</p>
        </div>
      </div>

      {/* Verification Progress Bar & Step Tracker */}
      <section aria-label="Verification Progress" className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between text-xs font-semibold text-navy-950">
          <span>Verification Progress</span>
          <span className="font-mono tabular-nums">{progressPercent}% Complete</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100}>
          <div
            className={`h-full transition-all duration-300 ${
              step4Done ? 'bg-civic-green-700' : 'bg-navy-900'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {[
            { num: '01', label: 'Card Upload & Scan', done: step1Done },
            { num: '02', label: 'Review Extracted Info', done: step2Done },
            { num: '03', label: 'Demo Mobile OTP', done: step3Done },
            { num: '04', label: 'Simulated Biometric', done: step4Done },
          ].map((s) => (
            <div
              key={s.num}
              className={`px-3 py-2 rounded-lg border flex items-center gap-2 font-medium ${
                s.done
                  ? 'border-civic-green-700/30 bg-civic-green-50 text-civic-green-700'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              <span className="font-mono font-bold">{s.num}</span>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Green Verification Success Indicator */}
      {beneficiary.verificationStatus === 'verified' && (
        <div
          role="status"
          aria-live="polite"
          className="bg-civic-green-50 border border-civic-green-700/30 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-civic-green-700 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-civic-green-700">
                Verification Complete — Green Verified Status Active
              </h2>
              <p className="text-sm text-slate-700">
                Beneficiary <strong className="text-navy-950">{beneficiary.fullName}</strong> (Masked Card{' '}
                <span className="font-mono font-semibold text-navy-950">{beneficiary.maskedCardRef}</span>) is verified for demonstration ration entitlement access.
              </p>
              <p className="text-xs text-civic-green-700 font-medium inline-flex items-center gap-1.5 pt-0.5">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Saved Verification Timestamp:{' '}
                  <span className="font-mono">
                    {new Date(beneficiary.verifiedAt || beneficiary.updatedAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'medium',
                    })}
                  </span>
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('catalogue')}
              className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer whitespace-nowrap"
            >
              Browse Ration Catalogue
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-navy-900 text-sm font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              Open Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Verification Failure & Retry Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 space-y-3" role="alert">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-red-900">Verification Failed — Retry Required</p>
              <p>{error}</p>
              {beneficiary.lastVerificationAttemptAt && (
                <p className="text-xs text-red-700 font-mono">
                  Last attempt recorded: {new Date(beneficiary.lastVerificationAttemptAt).toLocaleString('en-IN')}
                </p>
              )}
            </div>
          </div>
          {retrySuggested && (
            <div className="flex flex-wrap items-center gap-2 pl-8">
              <button
                type="button"
                onClick={handleRetryReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-300 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry Simulated Check</span>
              </button>
              {extracted && (
                <button
                  type="button"
                  disabled={resendingOtp}
                  onClick={() => void handleResendOtp()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-300 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Generate Fresh Demo OTP</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {info && !error && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800" role="status">
          {info}
        </div>
      )}

      {/* Step 1: Upload Ration Card Image & Demonstration Card Scanning Interface */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-navy-950">
              01. Ration Card Upload &amp; Demonstration Scanner
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload a fictional/sample ration card image (PNG, JPEG, or WebP, max 2 MB) or scan the built-in demonstration card template.
            </p>
          </div>
          <button
            type="button"
            disabled={scanning}
            onClick={() => {
              setPreviewUrl('');
              setUploadedFileMeta(null);
              void runCardScan({ useSampleCard: true });
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-60 whitespace-nowrap self-start"
          >
            <FileScan className="w-4 h-4" />
            <span>{scanning ? 'Scanning Card...' : 'Scan Sample Demonstration Card'}</span>
          </button>
        </div>

        {scanning && (
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-navy-900">
              <span>Running simulated demonstration card OCR...</span>
              <span className="font-mono tabular-nums">{scanProgress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full bg-navy-900 transition-all duration-200" style={{ width: `${scanProgress}%` }} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          <label className="border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center text-center hover:border-navy-900 transition-colors cursor-pointer bg-slate-50 min-h-[190px]">
            <Upload className="w-7 h-7 text-navy-800 mb-2" />
            <span className="text-sm font-semibold text-navy-900">Upload Fictional Ration Card Image</span>
            <span className="text-xs text-slate-500 mt-1">
              PNG, JPEG, or WebP · Max 2 MB · Processed for demonstration only
            </span>
            {uploadedFileMeta && (
              <span className="mt-3 px-2.5 py-1 rounded bg-white border border-slate-200 text-[11px] font-mono text-navy-900">
                {uploadedFileMeta.name} ({uploadedFileMeta.sizeKb} KB)
              </span>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {/* Uploaded Card Preview or Fictional Smart Card Preview */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 min-h-[190px] flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <span className="text-xs font-semibold text-navy-950">
                {previewUrl ? 'Uploaded Ration Card Preview' : 'Fictional Demonstration Card Preview'}
              </span>
              {(previewUrl || extracted) && (
                <button
                  type="button"
                  onClick={handleClearUpload}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {previewUrl ? (
              <div className="py-3 flex flex-col items-center gap-2">
                <img
                  src={previewUrl}
                  alt="Uploaded sample ration card preview"
                  className="max-h-36 mx-auto rounded border border-slate-300 bg-white object-contain"
                />
                <p className="text-[11px] text-slate-600">
                  Linked Beneficiary: <strong className="text-navy-950">{beneficiary.fullName}</strong> ·{' '}
                  <span className="font-mono">{beneficiary.maskedCardRef}</span>
                </p>
              </div>
            ) : (
              <div className="my-2 rounded-lg border border-navy-900/20 bg-white p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-civic-green-700 border-b border-slate-100 pb-1.5">
                  <span>e-RATION INDIA · SAMPLE PDS CARD</span>
                  <span className="font-mono">{beneficiary.stateCode}-{beneficiary.cardCategoryCode}</span>
                </div>
                <p className="text-sm font-bold text-navy-950">{beneficiary.fullName}</p>
                <p className="text-xs font-mono text-slate-700">Card Ref: {beneficiary.maskedCardRef}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Household Members: {beneficiary.familySize}</span>
                  <span>District: {beneficiary.districtCode}</span>
                </div>
              </div>
            )}

            {scanReferenceId && (
              <p className="text-[11px] font-mono text-slate-500 pt-1">
                Scan Ref: {scanReferenceId} · {new Date(scannedAt).toLocaleTimeString('en-IN')}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Steps 2, 3, 4: Review Extracted Information + Demo OTP + Simulated Biometric Verification Screen */}
      {extracted && (
        <form onSubmit={handleCompleteVerification} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          {/* 02. Review Extracted Info */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-navy-950">
                  02. Review Extracted Card Information
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review the fictional card details extracted during scanning before proceeding to Demo OTP and simulated check.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void runCardScan({ useSampleCard: !previewUrl, imageDataUrl: previewUrl || undefined })}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:underline cursor-pointer self-start"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Re-scan Card</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm">
              <div>
                <p className="text-xs text-slate-500">Beneficiary Name</p>
                <p className="font-semibold text-navy-950">{extracted.holderName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Masked Card Reference</p>
                <p className="font-mono font-semibold text-navy-950">{extracted.maskedCardRef}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">State &amp; District</p>
                <p className="font-semibold text-navy-950">
                  {extracted.stateName} · {extracted.districtName}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Ration Card Category</p>
                <p className="font-mono font-semibold text-navy-950">{extracted.cardCategoryCode}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Household Members</p>
                <p className="font-mono font-semibold text-navy-950 tabular-nums">{extracted.familyMembersCount}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Sample Card Validity</p>
                <p className="font-semibold text-civic-green-700">{extracted.cardValidityStatus}</p>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={reviewedConfirmed}
                onChange={(e) => setReviewedConfirmed(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-navy-900"
              />
              <span>
                I have reviewed the extracted beneficiary name, masked card reference, and category details above and confirm they match my demonstration profile.
              </span>
            </label>
          </div>

          {/* 03 & 04: Demo Mobile OTP + Simulated Biometric Verification Screen */}
          <div className="pt-5 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 03. Demo Mobile OTP */}
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-navy-950">
                  03. Demo Mobile OTP Verification
                </h3>
                <button
                  type="button"
                  disabled={resendingOtp}
                  onClick={() => void handleResendOtp()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:underline cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{resendingOtp ? 'Refreshing...' : 'Resend Demo OTP'}</span>
                </button>
              </div>

              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <p>
                  Simulated mobile verification for <span className="font-mono font-semibold">{mobileMasked || 'Registered Demo Mobile'}</span> (not an Aadhaar OTP service).
                </p>
                <p>
                  6-Digit Demo OTP:{' '}
                  <span className="font-mono font-bold text-sm text-navy-950">{demoOtpBanner}</span>
                </p>
              </div>

              <div>
                <label htmlFor="verify-otp" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Enter 6-Digit Demo OTP
                </label>
                <input
                  id="verify-otp"
                  type="text"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-mono tracking-widest focus:border-navy-900"
                />
              </div>
            </div>

            {/* 04. Simulated Biometric Verification Screen */}
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-navy-950">
                  04. Simulated Biometric Terminal Screen
                </h3>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                    biometricState === 'passed'
                      ? 'bg-civic-green-50 text-civic-green-700 border border-civic-green-700/30'
                      : biometricState === 'failed'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {biometricState === 'passed'
                    ? 'SIMULATED PASS'
                    : biometricState === 'failed'
                      ? 'RETRY NEEDED'
                      : biometricState === 'checking'
                        ? 'CHECKING...'
                        : 'READY'}
                </span>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-slate-200 flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
                    biometricState === 'passed'
                      ? 'bg-civic-green-50 text-civic-green-700'
                      : biometricState === 'failed'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-slate-100 text-navy-900'
                  }`}
                >
                  {biometricState === 'passed' ? (
                    <ShieldCheck className="w-6 h-6" />
                  ) : (
                    <Fingerprint className="w-6 h-6" />
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  Simulates Fair Price Shop terminal confirmation for demonstration purposes only.{' '}
                  <strong className="text-slate-800">No fingerprints or real biometric data are collected.</strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={biometricState === 'checking' || submitting}
                  onClick={handleRunSimulatedBiometric}
                  className={`flex-1 py-2.5 px-4 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    biometricState === 'passed'
                      ? 'bg-civic-green-50 border-civic-green-700/40 text-civic-green-700'
                      : 'bg-navy-900 border-navy-900 text-white hover:bg-navy-800'
                  }`}
                >
                  <Fingerprint className="w-4 h-4" />
                  <span>
                    {biometricState === 'checking'
                      ? 'Simulating Terminal Check...'
                      : biometricState === 'passed'
                        ? 'Simulated Check Passed'
                        : 'Run Simulated Biometric Check'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={submitting || biometricState === 'checking'}
                  onClick={() => void handleSimulateFailure()}
                  className="py-2.5 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-60"
                >
                  Test Retry Message
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              Saves demonstration verification status and timestamp to your beneficiary record.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-lg bg-civic-green-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving Verification...' : 'Complete Demonstration Verification'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
