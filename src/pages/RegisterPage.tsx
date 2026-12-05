import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RefreshCw, ShieldAlert } from 'lucide-react';
import type { BeneficiaryRecord } from '../../shared/types.ts';
import { type AuthUserSummary, useApp } from '../context/AppContext.tsx';

export const RegisterPage: React.FC = () => {
  const { states, districts, centralConfig, setSession, navigate, apiFetch, t } = useApp();
  const maxFamilySize = centralConfig?.maxFamilySizeLimit ?? 15;

  const [step, setStep] = useState<'form' | 'otp' | 'success'>('form');

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [stateCode, setStateCode] = useState('TN');
  const [districtCode, setDistrictCode] = useState('TN-CHN');
  const [rationCardRef, setRationCardRef] = useState('');
  const [cardCategoryCode, setCardCategoryCode] = useState('PHH');
  const [familySize, setFamilySize] = useState('4');
  const [addressLine1, setAddressLine1] = useState('');
  const [locality, setLocality] = useState('');
  const [pincode, setPincode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [otp, setOtp] = useState('');
  const [demoOtpPreview, setDemoOtpPreview] = useState('');
  const [mobileMasked, setMobileMasked] = useState('');

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedState = useMemo(
    () => states.find((s) => s.code === stateCode) || states[0],
    [states, stateCode],
  );

  const filteredDistricts = useMemo(
    () => districts.filter((d) => d.stateCode === stateCode),
    [districts, stateCode],
  );

  useEffect(() => {
    if (step !== 'success') return;
    const timer = window.setTimeout(() => {
      navigate('dashboard');
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [step, navigate]);

  const handleStateChange = (newState: string) => {
    setStateCode(newState);
    const firstDist = districts.find((d) => d.stateCode === newState);
    if (firstDist) setDistrictCode(firstDist.code);
    const st = states.find((s) => s.code === newState);
    if (st && st.cardCategories.length > 0) {
      setCardCategoryCode(st.cardCategories[0].code);
    }
  };

  const fillSampleData = () => {
    const suffix = String(Math.floor(1000 + Math.random() * 8999));
    setFullName('Aravindhan Krishnamurthy');
    setMobile(`98401${suffix.slice(0, 4)}0`.slice(0, 10));
    setStateCode('TN');
    setDistrictCode('TN-CHN');
    setRationCardRef(`TN-PDS-2026-${suffix}`);
    setCardCategoryCode('PHH');
    setFamilySize('4');
    setAddressLine1('42 Anna Salai, Teynampet');
    setLocality('Chennai');
    setPincode('600018');
    setPassword('DemoRation#2026');
    setConfirmPassword('DemoRation#2026');
    setConsentAccepted(true);
    setError('');
    setInfo('');
  };

  const buildPayload = () => ({
    fullName: fullName.trim(),
    mobile: mobile.trim(),
    stateCode,
    districtCode,
    rationCardRef: rationCardRef.trim().toUpperCase(),
    cardCategoryCode,
    familySize: Number(familySize),
    addressLine1: addressLine1.trim(),
    locality: locality.trim(),
    pincode: pincode.trim(),
    password,
    confirmPassword,
    consentAccepted: true as const,
  });

  const validateClientForm = (): string | null => {
    if (fullName.trim().length < 2) {
      return 'Full name must be at least 2 characters.';
    }
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
      return 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
    if (rationCardRef.trim().length < 6) {
      return 'Ration card reference must be at least 6 characters.';
    }
    const members = Number(familySize);
    if (!Number.isInteger(members) || members < 1 || members > maxFamilySize) {
      return `Household family members must be between 1 and ${maxFamilySize} (Central config limit).`;
    }
    if (addressLine1.trim().length < 4) {
      return 'Address line 1 must be at least 4 characters.';
    }
    if (locality.trim().length < 2) {
      return 'Locality or taluk must be at least 2 characters.';
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      return 'Enter a valid 6-digit pincode.';
    }
    if (password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    if (password !== confirmPassword) {
      return 'Password and confirmation password do not match.';
    }
    if (!consentAccepted) {
      return 'Please accept the terms and privacy notice to continue.';
    }
    return null;
  };

  const requestRegistrationOtp = async () => {
    setError('');
    setInfo('');
    const clientError = validateClientForm();
    if (clientError) {
      setError(clientError);
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{
        otpRequired: boolean;
        mobileMasked: string;
        demoOtpPreview: string;
        message: string;
      }>('/api/auth/register/request-otp', {
        method: 'POST',
        body: JSON.stringify(buildPayload()),
      });
      setDemoOtpPreview(data.demoOtpPreview);
      setMobileMasked(data.mobileMasked);
      setOtp('');
      setInfo(data.message);
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send Demo OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await requestRegistrationOtp();
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit Demo OTP shown in the verification box.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{
        token: string;
        user: AuthUserSummary;
        beneficiary: BeneficiaryRecord;
        message?: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          ...buildPayload(),
          otp: otp.trim(),
          verifyOtp: true,
        }),
      });
      setSession(data.token, data.user, data.beneficiary);
      setInfo(data.message || 'Beneficiary account registered successfully.');
      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950">
            Beneficiary Registration
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t.disclaimer}</p>
        </div>
        {step === 'form' && (
          <button
            type="button"
            onClick={fillSampleData}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer self-start whitespace-nowrap"
          >
            Fill Sample TN Details
          </button>
        )}
      </div>

      {/* Step progress */}
      <div className="mb-6 grid grid-cols-3 gap-2 text-xs">
        <div
          className={`px-3 py-2 rounded-lg border font-semibold ${
            step === 'form'
              ? 'border-navy-900 bg-navy-900 text-white'
              : 'border-civic-green-700/30 bg-civic-green-50 text-civic-green-700'
          }`}
        >
          1. Beneficiary Details
        </div>
        <div
          className={`px-3 py-2 rounded-lg border font-semibold ${
            step === 'otp'
              ? 'border-navy-900 bg-navy-900 text-white'
              : step === 'success'
                ? 'border-civic-green-700/30 bg-civic-green-50 text-civic-green-700'
                : 'border-slate-200 bg-white text-slate-500'
          }`}
        >
          2. Demo OTP Verification
        </div>
        <div
          className={`px-3 py-2 rounded-lg border font-semibold ${
            step === 'success'
              ? 'border-civic-green-700 bg-civic-green-700 text-white'
              : 'border-slate-200 bg-white text-slate-500'
          }`}
        >
          3. Dashboard Access
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-saffron-600" />
        <p>
          Use fictional demonstration information only. Never enter real Aadhaar numbers, personal banking credentials, or biometric identifiers.
        </p>
      </div>

      {step === 'form' && (
        <form onSubmit={handleRequestOtpSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Meenakshi Sundaram"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-navy-900"
              />
            </div>

            <div>
              <label htmlFor="reg-mobile" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mobile Number (10 digits)
              </label>
              <input
                id="reg-mobile"
                type="tel"
                required
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 9840012345"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:border-navy-900"
              />
            </div>

            <div>
              <label htmlFor="reg-state" className="block text-xs font-semibold text-slate-700 mb-1.5">
                State
              </label>
              <select
                id="reg-state"
                value={stateCode}
                onChange={(e) => handleStateChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-navy-900"
              >
                {states.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-district" className="block text-xs font-semibold text-slate-700 mb-1.5">
                District
              </label>
              <select
                id="reg-district"
                value={districtCode}
                onChange={(e) => setDistrictCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-navy-900"
              >
                {filteredDistricts.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-card" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ration Card Reference (Demo)
              </label>
              <input
                id="reg-card"
                type="text"
                required
                value={rationCardRef}
                onChange={(e) => setRationCardRef(e.target.value)}
                placeholder="e.g. TN-PDS-2026-4821"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono uppercase focus:border-navy-900"
              />
            </div>

            <div>
              <label htmlFor="reg-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ration Card Category
              </label>
              <select
                id="reg-category"
                value={cardCategoryCode}
                onChange={(e) => setCardCategoryCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-navy-900"
              >
                {(selectedState?.cardCategories || []).filter((c) => c.active !== false).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-family" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Household Family Members (max {maxFamilySize})
              </label>
              <input
                id="reg-family"
                type="number"
                min={1}
                max={maxFamilySize}
                required
                value={familySize}
                onChange={(e) => setFamilySize(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:border-navy-900"
              />
            </div>

            <div>
              <label htmlFor="reg-pincode" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Pincode (6 digits)
              </label>
              <input
                id="reg-pincode"
                type="text"
                required
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="600005"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:border-navy-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="reg-addr" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Address
              </label>
              <input
                id="reg-addr"
                type="text"
                required
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="Street / Door No. (Fictional)"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-navy-900"
              />
            </div>
            <div>
              <label htmlFor="reg-locality" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Locality / Taluk
              </label>
              <input
                id="reg-locality"
                type="text"
                required
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Triplicane"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-navy-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="reg-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password (minimum 8 characters)
              </label>
              <input
                id="reg-pass"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-navy-900"
              />
            </div>
            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-navy-900"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-navy-900"
            />
            <span>
              I accept the terms and privacy notice, acknowledge that e-Ration India is an independent proposed demonstration platform (not an official government service), and consent to storing these fictional demonstration details.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="text-xs font-semibold text-navy-900 hover:underline cursor-pointer"
            >
              Already registered? Sign In
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'Generating Demo OTP...' : 'Continue to Demo OTP Verification'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleCompleteRegistration} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}
          {info && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              {info}
            </div>
          )}

          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
            <p className="font-semibold">Demonstration Mobile OTP Verification ({mobileMasked})</p>
            <p>
              Your 6-digit Demo OTP code is:{' '}
              <span className="font-mono font-bold text-base text-navy-950">{demoOtpPreview}</span>
            </p>
          </div>

          <div>
            <label htmlFor="reg-otp" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Enter 6-Digit Demo OTP
            </label>
            <input
              id="reg-otp"
              type="text"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-base font-mono tracking-widest focus:border-navy-900"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setError('');
                  setInfo('');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Edit Details</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void requestRegistrationOtp()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-navy-900 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Resend Demo OTP</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-civic-green-700 text-white text-sm font-semibold hover:bg-civic-green-600 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'Creating Account...' : 'Verify OTP & Register'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {step === 'success' && (
        <div className="bg-white border border-civic-green-700/30 rounded-xl p-6 sm:p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-full bg-civic-green-50 text-civic-green-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-navy-950">Registration & Demo OTP Verified</h2>
            <p className="text-sm text-emerald-800">
              {info || 'Your beneficiary account has been created securely.'} Redirecting to your Beneficiary Dashboard...
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer"
            >
              Open Beneficiary Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('verify-identity')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-navy-900 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Verify Ration Card Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
