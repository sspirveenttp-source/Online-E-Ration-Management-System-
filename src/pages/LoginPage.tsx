import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import type { BeneficiaryRecord } from '../../shared/types.ts';
import { type AuthUserSummary, useApp } from '../context/AppContext.tsx';

export const LoginPage: React.FC = () => {
  const { apiFetch, setSession, navigate, t } = useApp();

  const [mode, setMode] = useState<'login' | 'otp' | 'forgot' | 'redirecting'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [demoOtpBanner, setDemoOtpBanner] = useState('');

  // Forgot password fields
  const [resetMobile, setResetMobile] = useState('');
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetDemoOtp, setResetDemoOtp] = useState('');

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mode !== 'redirecting') return;
    const timer = window.setTimeout(() => {
      navigate('dashboard');
    }, 850);
    return () => window.clearTimeout(timer);
  }, [mode, navigate]);

  const handlePasswordStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const trimmedId = identifier.trim();
    if (trimmedId.length < 3) {
      setError('Enter your registered 10-digit mobile number or username.');
      return;
    }
    if (!password) {
      setError('Enter your account password.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiFetch<{
        otpRequired: boolean;
        identifier: string;
        demoOtpPreview: string;
        message: string;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: trimmedId, password }),
      });
      setIdentifier(data.identifier);
      setDemoOtpBanner(data.demoOtpPreview);
      setOtp('');
      setInfo(data.message);
      setMode('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter a valid 6-digit Demo OTP.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiFetch<{
        token: string;
        user: AuthUserSummary;
        beneficiary: BeneficiaryRecord | null;
      }>('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), otp: otp.trim() }),
      });
      setSession(data.token, data.user, data.beneficiary);
      setInfo('Sign-in and Demo OTP verified! Redirecting to your Beneficiary Dashboard...');
      setMode('redirecting');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const data = await apiFetch<{
        token: string;
        user: AuthUserSummary;
        beneficiary: BeneficiaryRecord;
      }>('/api/auth/demo-beneficiary', { method: 'POST' });
      setSession(data.token, data.user, data.beneficiary);
      setInfo('Tamil Nadu sample beneficiary session active! Redirecting to your dashboard...');
      setMode('redirecting');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start demo session.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!/^[6-9]\d{9}$/.test(resetMobile.trim())) {
      setError('Enter a valid 10-digit registered mobile number starting with 6–9.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiFetch<{ demoOtpPreview: string; message: string }>('/api/auth/forgot-password/request', {
        method: 'POST',
        body: JSON.stringify({ mobile: resetMobile.trim() }),
      });
      setResetDemoOtp(data.demoOtpPreview);
      setResetOtpSent(true);
      setInfo(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!/^\d{6}$/.test(resetOtp.trim())) {
      setError('Enter the 6-digit Demo OTP.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiFetch<{ success: boolean; message: string }>('/api/auth/forgot-password/reset', {
        method: 'POST',
        body: JSON.stringify({
          mobile: resetMobile.trim(),
          otp: resetOtp.trim(),
          newPassword,
          confirmNewPassword,
        }),
      });
      setMode('login');
      setResetOtpSent(false);
      setResetOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
      setIdentifier(resetMobile.trim());
      setPassword('');
      setInfo(data.message || 'Password updated successfully. You may now sign in.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950">Beneficiary Sign In</h1>
        <p className="mt-1 text-xs text-slate-500">{t.disclaimer}</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
            {error}
          </div>
        )}
        {info && mode !== 'redirecting' && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800" role="status">
            {info}
          </div>
        )}

        {mode === 'redirecting' && (
          <div className="py-6 text-center space-y-4">
            <div className="w-11 h-11 rounded-full bg-civic-green-50 text-civic-green-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-emerald-800">{info}</p>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer"
            >
              Open Beneficiary Dashboard Now
            </button>
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handlePasswordStep} className="space-y-4">
            <div>
              <label htmlFor="login-id" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Registered Mobile Number or Username
              </label>
              <input
                id="login-id"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:border-navy-900"
              />
            </div>

            <div>
              <label htmlFor="login-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <input
                id="login-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-navy-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Verifying...' : 'Continue to Demo OTP'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                  setInfo('');
                }}
                className="text-slate-600 hover:text-navy-900 cursor-pointer"
              >
                Forgot password?
              </button>
              <button
                type="button"
                onClick={() => navigate('register')}
                className="font-semibold text-navy-900 hover:underline cursor-pointer"
              >
                New beneficiary? Register
              </button>
            </div>
          </form>
        )}

        {mode === 'otp' && (
          <form onSubmit={handleOtpVerify} className="space-y-4">
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-semibold">Demonstration OTP Sandbox</p>
              <p>
                Your 6-digit Demo OTP code is:{' '}
                <span className="font-mono font-bold text-sm text-navy-950">{demoOtpBanner}</span>
              </p>
            </div>

            <div>
              <label htmlFor="login-otp" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Enter 6-Digit Demo OTP
              </label>
              <input
                id="login-otp"
                type="text"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-base font-mono tracking-widest focus:border-navy-900"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 px-4 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Signing In...' : 'Verify OTP & Open Dashboard'}
              </button>
            </div>
          </form>
        )}

        {mode === 'forgot' && (
          <div className="space-y-4">
            {!resetOtpSent ? (
              <form onSubmit={handleRequestResetOtp} className="space-y-4">
                <div>
                  <label htmlFor="reset-mobile" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Registered Mobile Number
                  </label>
                  <input
                    id="reset-mobile"
                    type="tel"
                    required
                    maxLength={10}
                    value={resetMobile}
                    onChange={(e) => setResetMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Sending...' : 'Generate Reset Demo OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCompleteReset} className="space-y-4">
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Reset Demo OTP: <span className="font-mono font-bold">{resetDemoOtp}</span>
                </div>
                <div>
                  <label htmlFor="reset-otp" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    6-Digit Demo OTP
                  </label>
                  <input
                    id="reset-otp"
                    type="text"
                    maxLength={6}
                    required
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="reset-new-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    New Password (min 8 chars)
                  </label>
                  <input
                    id="reset-new-pass"
                    type="password"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="reset-confirm-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    id="reset-confirm-pass"
                    type="password"
                    minLength={8}
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Updating...' : 'Update Password'}
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setResetOtpSent(false);
                setError('');
                setInfo('');
              }}
              className="text-xs font-semibold text-navy-900 hover:underline cursor-pointer"
            >
              Return to Sign In
            </button>
          </div>
        )}

        {mode !== 'redirecting' && (
          <div className="pt-5 border-t border-slate-200 space-y-3">
            <p className="text-xs font-semibold text-slate-700">Instant Demonstration Access</p>
            <button
              type="button"
              onClick={handleQuickDemo}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-civic-green-700/30 bg-civic-green-50 text-civic-green-700 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Launch Tamil Nadu Sample Beneficiary Session (PHH Card)</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-medium text-slate-600 hover:text-navy-900 hover:bg-slate-50 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Demonstration Administrator Sign In</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
