import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileText,
  Layers,
  MapPin,
  ShieldCheck,
  ShoppingBasket,
  UserPlus,
} from 'lucide-react';
import type { BeneficiaryRecord } from '../../shared/types.ts';
import { ResilientImage } from '../components/ResilientImage.tsx';
import { type AppPage, type AuthUserSummary, useApp } from '../context/AppContext.tsx';

export const HomePage: React.FC = () => {
  const {
    t,
    navigate,
    centralConfig,
    languageConfigs,
    states,
    districts,
    products,
    stateCatalogs,
    entitlementRules,
    stateNotifications,
    setSession,
    apiFetch,
    user,
  } = useApp();
  const [selectedStateCode, setSelectedStateCode] = useState<string>('TN');
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState('');

  const activeState = useMemo(
    () => states.find((s) => s.code === selectedStateCode) || states[0],
    [states, selectedStateCode],
  );

  const stateDistricts = useMemo(
    () => districts.filter((d) => d.stateCode === (activeState?.code || 'TN')),
    [districts, activeState],
  );

  const stateRules = useMemo(
    () => entitlementRules.filter((r) => r.stateCode === (activeState?.code || 'TN') && r.active),
    [entitlementRules, activeState],
  );

  const activeStateCatalogCount = useMemo(
    () =>
      stateCatalogs.filter((c) => c.stateCode === (activeState?.code || 'TN') && c.availableInState).length,
    [stateCatalogs, activeState],
  );

  const matchingStateNotices = useMemo(
    () =>
      stateNotifications.filter(
        (n) => n.active && (n.stateCode === 'ALL' || n.stateCode === (activeState?.code || 'TN')),
      ),
    [stateNotifications, activeState],
  );

  const handleDemoSession = async () => {
    setDemoLoading(true);
    setDemoError('');
    try {
      const data = await apiFetch<{ token: string; user: AuthUserSummary; beneficiary: BeneficiaryRecord }>(
        '/api/auth/demo-beneficiary',
        { method: 'POST' },
      );
      setSession(data.token, data.user, data.beneficiary);
      navigate('dashboard');
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setDemoLoading(false);
    }
  };

  const sevenServices: {
    num: string;
    title: string;
    desc: string;
    cta: string;
    page: AppPage;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      num: '01',
      title: 'Beneficiary Registration & Card Linking',
      desc: 'Guided household enrollment capturing state, district, card category, family size, and masked ration card references.',
      cta: 'Open Registration',
      page: 'register',
      icon: UserPlus,
    },
    {
      num: '02',
      title: 'Card Scan & Identity Verification',
      desc: 'Demonstration ration card image check, extracted field review, Demo OTP confirmation, and simulated terminal readiness.',
      cta: 'Verify Identity',
      page: 'verify-identity',
      icon: FileCheck2,
    },
    {
      num: '03',
      title: 'Monthly Eligibility & Quota Check',
      desc: 'Real-time computation of monthly household allocations minus claimed units, blocking duplicate or excess orders.',
      cta: 'Check Dashboard',
      page: 'dashboard',
      icon: ShieldCheck,
    },
    {
      num: '04',
      title: 'Subsidized Product Catalogue',
      desc: 'Browse state-authorized staple commodities (rice, wheat, sugar, cooking oil, toor dal) with live district stock status.',
      cta: 'Browse Catalogue',
      page: 'catalogue',
      icon: ShoppingBasket,
    },
    {
      num: '05',
      title: 'Price & Subsidy Calculator',
      desc: 'Automatic unit-level breakdown comparing base market value, state demonstration subsidy, and net beneficiary payable.',
      cta: 'Calculate Cart',
      page: 'catalogue',
      icon: Calculator,
    },
    {
      num: '06',
      title: 'Sandbox Payment & Zero-Pay Confirm',
      desc: 'Confirm 100% free subsidized entitlements instantly or test simulated UPI, Card token, and Net Banking flows.',
      cta: 'Open Checkout',
      page: 'payment',
      icon: CreditCard,
    },
    {
      num: '07',
      title: 'QR-Verifiable PDF Receipts & History',
      desc: 'Download A4 demonstration PDF receipts with embedded QR codes verifiable publicly on the portal.',
      cta: 'Verify Receipt',
      page: 'verify-receipt',
      icon: FileText,
    },
  ];

  const citizenBenefits = [
    {
      title: 'Zero Manual Ledger Ambiguity',
      detail: 'Households see exact monthly eligible quantities, claimed units, and remaining balances before visiting a Fair Price Shop.',
    },
    {
      title: 'Duplicate Claim Protection',
      detail: 'Server-side billing-month checks enforce single-cycle limits and prevent accidental or duplicate quota deductions.',
    },
    {
      title: 'Transparent Subsidy Breakdown',
      detail: 'Every item displays demonstration market price, state subsidy deduction, and net payable—highlighting ₹0.00 free commodities.',
    },
    {
      title: 'Bilingual Access & Accessibility',
      detail: 'Instant switching between English, Tamil (தமிழ்), and Hindi (हिन्दी) alongside adjustable large-text and high-contrast modes.',
    },
    {
      title: 'Verifiable Digital Receipts',
      detail: 'Every completed demonstration transaction issues an A4 PDF acknowledgement with a scannable QR verification code.',
    },
  ];

  return (
    <div>
      {/* Hero Split Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold text-saffron-600 tracking-wide">
                {t.hero.kicker}
              </p>
              <h1
                className="font-display font-bold text-navy-950 tracking-tight leading-[1.12] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)' }}
              >
                {t.hero.title}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>

              {demoError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700" role="alert">
                  {demoError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {user ? (
                  <button
                    type="button"
                    onClick={() => navigate(user.role === 'admin' ? 'admin' : 'dashboard')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Open {user.role === 'admin' ? 'Admin Console' : 'Beneficiary Dashboard'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate('login')}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{t.hero.loginCta}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('register')}
                      className="inline-flex items-center px-5 py-3 rounded-lg border border-slate-300 bg-white text-navy-900 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {t.hero.registerCta}
                    </button>
                    <button
                      type="button"
                      onClick={handleDemoSession}
                      disabled={demoLoading}
                      className="inline-flex items-center px-4 py-3 rounded-lg text-sm font-semibold text-civic-green-700 hover:bg-civic-green-50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {demoLoading ? 'Starting Sandbox...' : t.hero.demoAccessCta}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <ResilientImage
                  src="/src/assets/images/hero_eration_distribution_1796190630868.jpg"
                  alt="Modern public grain distribution center counter with digital scale and organized grain sacks"
                  className="w-full h-full object-cover"
                  fallbackLabel="e-Ration India Digital Distribution Center"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Quantitative Proof Strip Below Hero Split */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-500">Configured Pilot State</p>
              <p className="mt-1 font-display text-2xl font-bold text-navy-950 tabular-nums">
                {states.find((s) => s.code === (centralConfig?.defaultStateCode || 'TN'))?.name || 'Tamil Nadu'}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                {districts.filter((d) => d.stateCode === (centralConfig?.defaultStateCode || 'TN')).length || 5} districts ·{' '}
                {states.find((s) => s.code === (centralConfig?.defaultStateCode || 'TN'))?.cardCategories.length || 3} card categories
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Multi-State Rule Engine</p>
              <p className="mt-1 font-display text-2xl font-bold text-navy-950 tabular-nums">
                {states.filter((s) => s.active).length || 3} States
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                {states.map((s) => s.code).join(', ') || 'TN, MH, KA'} · {languageConfigs.filter((l) => l.enabledGlobally).length || 6} languages
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Subsidized Commodities</p>
              <p className="mt-1 font-display text-2xl font-bold text-navy-950 tabular-nums">{products.length || 6} Items</p>
              <p className="text-xs text-slate-600 mt-0.5">State-specific catalogues &amp; pricing</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Data Privacy Model</p>
              <p className="mt-1 font-display text-2xl font-bold text-civic-green-700 tabular-nums">Zero Real PII</p>
              <p className="text-xs text-slate-600 mt-0.5">Masked cards · Simulated OTP</p>
            </div>
          </div>
        </div>
      </section>

      {/* About & Citizen Benefits Section */}
      <section id="about-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 scroll-mt-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold text-saffron-600 tracking-wide">About the Initiative</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-950 tracking-tight text-balance">
              {t.sections.aboutTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {t.sections.aboutSubtitle}
            </p>
            <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 leading-relaxed space-y-1.5">
              <p className="font-semibold text-navy-950">Independent Proposed Architecture</p>
              <p>
                {t.disclaimer} Built to demonstrate how state civil supplies departments can modernize beneficiary verification, entitlement checks, and digital acknowledgements without vendor lock-in.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <h3 className="font-display text-lg font-bold text-navy-950">{t.sections.benefitsTitle}</h3>
            <div className="divide-y divide-slate-100">
              {citizenBenefits.map((item) => (
                <div key={item.title} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-civic-green-700 shrink-0 mt-1" />
                  <div>
                    <p className="text-sm font-semibold text-navy-950">{item.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Seven Major Services Section */}
      <section id="services-section" className="bg-white border-y border-slate-200 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-saffron-600 tracking-wide">Core Platform Modules</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-navy-950 tracking-tight text-balance">
              {t.sections.servicesTitle}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              {t.sections.servicesSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sevenServices.map((svc, idx) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.num}
                  className={`border border-slate-200 rounded-xl p-6 bg-slate-50/50 flex flex-col justify-between ${
                    idx === 6 ? 'md:col-span-2 lg:col-span-3' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <span className="font-mono text-xs font-semibold text-saffron-600">{svc.num}.</span>
                      <Icon className="w-5 h-5 text-navy-900" />
                    </div>
                    <h3 className="font-display text-base font-bold text-navy-950">{svc.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{svc.desc}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => navigate(svc.page)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:text-navy-700 cursor-pointer"
                    >
                      <span>{svc.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 scroll-mt-20">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold text-saffron-600 tracking-wide">Beneficiary Journey</p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-navy-950 tracking-tight text-balance">
            {t.sections.howItWorksTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            {t.sections.howItWorksSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              num: '01. Register & Link Card',
              desc: 'Enter household details, state, district, and demonstration card reference. Card numbers are masked automatically.',
              actionLabel: 'Start Registration',
              page: 'register' as const,
            },
            {
              num: '02. Verify Card & OTP',
              desc: 'Upload a sample card image or run simulated OCR review, confirm with Demo OTP, and complete placeholder biometric status.',
              actionLabel: 'Open Verification',
              page: 'verify-identity' as const,
            },
            {
              num: '03. Select Entitled Items',
              desc: 'View state-specific monthly quotas and remaining balances. Add rice, wheat, sugar, oil, or dal to your order cart.',
              actionLabel: 'View Catalogue',
              page: 'catalogue' as const,
            },
            {
              num: '04. Pay & Download PDF',
              desc: 'Authorize sandbox payment (or zero-payment confirmation) and download an A4 demonstration PDF receipt with QR code.',
              actionLabel: 'Verify Receipt',
              page: 'verify-receipt' as const,
            },
          ].map((step) => (
            <div
              key={step.num}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <h3 className="font-display text-base font-semibold text-navy-900">{step.num}</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => navigate(step.page)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:text-navy-700 cursor-pointer"
                >
                  <span>{step.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Central & State Government Configurations Section */}
      <section id="governance-config" className="bg-white border-y border-slate-200 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-saffron-600 tracking-wide">Two-Tier Architecture</p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-navy-950 tracking-tight text-balance">
                {t.sections.govConfigTitle}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                {t.sections.govConfigSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start max-w-full" role="tablist" aria-label="Select demonstration state">
              {states.map((st) => (
                <button
                  key={st.code}
                  type="button"
                  role="tab"
                  aria-selected={activeState?.code === st.code}
                  onClick={() => setSelectedStateCode(st.code)}
                  className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeState?.code === st.code
                      ? 'bg-white text-navy-900 shadow-sm'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  {st.name} ({st.code})
                </button>
              ))}
            </div>
          </div>

          {/* Central vs State Architecture Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-3">
              <div className="flex items-center gap-2 text-navy-900">
                <Building2 className="w-5 h-5" />
                <h3 className="font-display text-base font-bold">Central Baseline Configuration</h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Defines unified security controls, masked card schemas, cross-state receipt QR standards, role-based access rules, and audit logging across all participating regions.
              </p>
              {centralConfig && (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 border-t border-slate-200 text-xs tabular-nums">
                  <dt className="text-slate-500">Interoperability:</dt>
                  <dd className="font-mono font-semibold text-navy-950 text-right">
                    {centralConfig.interoperabilityEnabled ? 'Enabled (ONORC Demo)' : 'Single-State'}
                  </dd>
                  <dt className="text-slate-500">Verification Gate:</dt>
                  <dd className="font-mono font-semibold text-navy-950 text-right">
                    {centralConfig.requireIdentityVerificationBeforeOrder ? 'Mandatory' : 'Optional'}
                  </dd>
                  <dt className="text-slate-500">Max Family Cap:</dt>
                  <dd className="font-mono font-semibold text-navy-950 text-right">
                    {centralConfig.maxFamilySizeLimit} members
                  </dd>
                  <dt className="text-slate-500">Active Languages:</dt>
                  <dd className="font-mono font-semibold text-navy-950 text-right">
                    {centralConfig.enabledLanguages.map((l) => l.toUpperCase()).join(', ')}
                  </dd>
                </dl>
              )}
            </div>
            <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-3">
              <div className="flex items-center gap-2 text-navy-900">
                <Layers className="w-5 h-5" />
                <h3 className="font-display text-base font-bold">State & District Rule Configuration</h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Empowers each state (starting with Tamil Nadu) to configure local languages, card categories, state-specific catalogues, monthly quotas, subsidies, notices, and district shop inventories without code changes.
              </p>
              {activeState && (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 border-t border-slate-200 text-xs tabular-nums">
                  <dt className="text-slate-500">Selected State:</dt>
                  <dd className="font-semibold text-navy-950 text-right">{activeState.name} ({activeState.code})</dd>
                  <dt className="text-slate-500">Catalogue Scope:</dt>
                  <dd className="font-mono font-semibold text-navy-950 text-right">{activeStateCatalogCount} state commodities</dd>
                  <dt className="text-slate-500">Languages:</dt>
                  <dd className="font-mono font-semibold text-navy-950 text-right">
                    {activeState.supportedLanguages.map((l) => l.toUpperCase()).join(', ')} (def: {activeState.defaultLanguage.toUpperCase()})
                  </dd>
                  <dt className="text-slate-500">Portability Rule:</dt>
                  <dd className="font-mono font-semibold text-navy-950 text-right">
                    {activeState.portabilityAllowed !== false ? 'Allowed' : 'Home District Only'}
                  </dd>
                </dl>
              )}
            </div>
          </div>

          {activeState && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 space-y-4">
                <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-navy-950 text-lg">
                      {activeState.name}
                    </h3>
                    <span className="text-xs font-mono text-slate-500">{activeState.localName}</span>
                  </div>
                  {activeState.departmentName && (
                    <p className="text-xs font-medium text-navy-900">{activeState.departmentName}</p>
                  )}
                  {activeState.distributionCycleLabel && (
                    <p className="text-xs text-slate-600">
                      Cycle Window: <span className="font-medium text-slate-800">{activeState.distributionCycleLabel}</span>
                    </p>
                  )}
                  <p className="text-xs text-slate-600">
                    Active Districts: <span className="font-semibold text-slate-900">{stateDistricts.map((d) => d.name).join(', ')}</span>
                  </p>
                  {activeState.portalNoticeBanner && (
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                      {activeState.portalNoticeBanner}
                    </p>
                  )}
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">Configured Card Categories</p>
                    {activeState.cardCategories.map((cat) => (
                      <div key={cat.code} className="text-xs">
                        <span className="font-mono font-semibold text-navy-900">{cat.code}</span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="font-medium text-slate-800">{cat.name}</span>
                      </div>
                    ))}
                  </div>
                  {matchingStateNotices.length > 0 && (
                    <div className="pt-3 border-t border-slate-200 space-y-2">
                      <p className="text-xs font-semibold text-slate-700">Active Regional Notices ({matchingStateNotices.length})</p>
                      {matchingStateNotices.slice(0, 2).map((n) => (
                        <div key={n.id} className="text-xs bg-white border border-slate-200 rounded-lg p-2.5">
                          <p className="font-semibold text-navy-950">{n.title}</p>
                          <p className="text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-8">
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-navy-900">
                      Sample Demonstration Rules — {activeState.name}
                    </span>
                    <span className="text-xs text-slate-500">Configurable Demo Values</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-white border-b border-slate-200 text-xs text-slate-500">
                        <tr>
                          <th className="py-3 px-4 font-medium">Card Category</th>
                          <th className="py-3 px-4 font-medium">Commodity</th>
                          <th className="py-3 px-4 font-medium text-right">Base + Member Quota</th>
                          <th className="py-3 px-4 font-medium text-right">Demo Subsidy</th>
                          <th className="py-3 px-4 font-medium text-right">Demo Net Price</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 tabular-nums">
                        {stateRules.map((rule) => {
                          const prod = products.find((p) => p.id === rule.productId);
                          return (
                            <tr key={rule.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-4 font-mono text-xs font-semibold text-navy-900">
                                {rule.cardCategoryCode}
                              </td>
                              <td className="py-2.5 px-4 text-slate-800 font-medium">
                                {prod?.name || rule.productId}
                              </td>
                              <td className="py-2.5 px-4 text-right text-slate-700 font-mono text-xs">
                                {rule.monthlyQuotaPerCard} {prod?.unit}
                                {rule.perMemberBonus > 0 ? ` + ${rule.perMemberBonus}/member` : ''}
                              </td>
                              <td className="py-2.5 px-4 text-right text-civic-green-700 font-mono text-xs">
                                ₹{rule.subsidyAmount.toFixed(2)}/{prod?.unit}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-navy-950">
                                {rule.beneficiaryPrice === 0
                                  ? 'FREE (₹0.00)'
                                  : `₹${rule.beneficiaryPrice.toFixed(2)}/${prod?.unit}`}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bottom CTA Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-civic-green-700">
              <CheckCircle2 className="w-4 h-4" />
              <span>Full-Stack Prototype Ready for Demonstration</span>
              <span aria-hidden="true">·</span>
              <MapPin className="w-3.5 h-3.5" />
              <span>Tamil Nadu Default Ruleset</span>
            </div>
            <h3 className="font-display text-xl font-bold text-navy-950">
              Explore the Beneficiary Journey or Administration Console
            </h3>
            <p className="text-sm text-slate-600">{t.disclaimer}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('register')}
              className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.hero.registerCta}
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-navy-900 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Admin Console
            </button>
            <button
              type="button"
              onClick={() => navigate('proposal-docs')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-navy-900 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              Proposal &amp; Tech Docs
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
