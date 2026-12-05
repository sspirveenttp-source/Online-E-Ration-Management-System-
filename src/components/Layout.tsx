import React, { useEffect, useState } from 'react';
import { Menu, ShieldCheck, ShoppingCart, X } from 'lucide-react';
import type { LanguageCode } from '../../shared/types.ts';
import { type AppPage, useApp } from '../context/AppContext.tsx';
import { ERationLogo } from './ERationLogo.tsx';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    navigate,
    lang,
    setLang,
    t,
    largeText,
    setLargeText,
    highContrast,
    setHighContrast,
    user,
    logout,
    cart,
    centralConfig,
    languageConfigs,
    states,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<'privacy' | 'disclaimer' | null>(null);

  useEffect(() => {
    if (!infoModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInfoModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [infoModal]);

  const totalCartItems = cart.length;
  const totalCartUnits = Number(cart.reduce((acc, item) => acc + item.quantity, 0).toFixed(2));
  const activeLanguages: { code: LanguageCode; label: string }[] =
    languageConfigs.length > 0
      ? languageConfigs
          .filter((l) => l.enabledGlobally)
          .map((l) => ({ code: l.code, label: l.nativeName }))
      : [
          { code: 'en', label: 'English' },
          { code: 'ta', label: 'தமிழ்' },
          { code: 'hi', label: 'हिन्दी' },
        ];
  const defaultStateName =
    states.find((s) => s.code === (centralConfig?.defaultStateCode || 'TN'))?.name || 'Tamil Nadu';

  const handleNav = (page: AppPage, sectionId?: string) => {
    setMobileMenuOpen(false);
    navigate(page, undefined, sectionId);
  };

  if (route === 'admin') {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-navy-900 focus:text-white focus:text-xs focus:font-semibold"
        >
          Skip to main content
        </a>
        <main id="main-content" className="flex-1 flex flex-col">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-navy-900 focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>
      {/* Top Civic Disclaimer, Accessibility & Language Selector Strip */}
      <div className="bg-navy-950 text-slate-200 border-b border-navy-800 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
          <p className="text-slate-300 leading-snug">
            {lang === 'en' && centralConfig?.demonstrationDisclaimer ? centralConfig.demonstrationDisclaimer : t.disclaimer}
          </p>
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-1 border-r border-navy-800 pr-2" role="group" aria-label="Accessibility controls">
              <button
                type="button"
                aria-pressed={largeText}
                onClick={() => setLargeText(!largeText)}
                title="Toggle larger text size"
                className={`px-2 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  largeText ? 'bg-white text-navy-950' : 'text-slate-300 hover:text-white hover:bg-navy-800'
                }`}
              >
                A+
              </button>
              <button
                type="button"
                aria-pressed={highContrast}
                onClick={() => setHighContrast(!highContrast)}
                title="Toggle high contrast mode"
                className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  highContrast ? 'bg-white text-navy-950' : 'text-slate-300 hover:text-white hover:bg-navy-800'
                }`}
              >
                Contrast
              </button>
            </div>
            <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Language selector">
              {activeLanguages.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  aria-pressed={lang === opt.code}
                  onClick={() => setLang(opt.code)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === opt.code
                      ? 'bg-white text-navy-950'
                      : 'text-slate-300 hover:text-white hover:bg-navy-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Portal Masthead & Responsive Navigation */}
      <header className="bg-white border-b border-slate-200 print:hidden">
        {/* White Masthead Banner */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="flex items-center gap-3.5 sm:gap-5 text-left cursor-pointer group min-w-0"
            >
              <div className="w-14 h-14 sm:w-[72px] sm:h-[72px] shrink-0 overflow-hidden bg-white flex items-center justify-center">
                <img
                  src="/assets/aistudio/Glossy_Green_Ration_Card_Emblem_61c0a419.png"
                  alt="e-Ration India Emblem"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0 space-y-0.5 sm:space-y-1">
                <p className="font-display text-[11px] sm:text-sm md:text-[15px] font-bold uppercase tracking-wide text-black leading-snug">
                  {(centralConfig?.platformName || 'e-RATION INDIA').toUpperCase()} – DIGITAL PUBLIC DISTRIBUTION SERVICES
                </p>
                <p className="font-display text-lg sm:text-2xl md:text-[28px] font-bold uppercase tracking-tight text-[#14532D] leading-tight">
                  PUBLIC DISTRIBUTION SYSTEM
                </p>
                <p className="text-xs sm:text-sm font-medium text-slate-600 leading-snug">
                  {centralConfig?.platformSubtitle || 'National Digital Ration Management Platform'}
                </p>
              </div>
            </button>

            {/* Desktop Right-Aligned Proposal Identity & Mobile Menu Trigger */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="hidden lg:flex items-center gap-3.5 border-l border-slate-200 pl-5">
                <div className="text-right">
                  <p className="text-xs font-semibold text-navy-900">Independent Technology Proposal</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Demonstration Portal · Multi-State Ready</p>
                </div>
                <ERationLogo className="w-10 h-10 shrink-0" />
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-100 cursor-pointer shrink-0"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Civic Navigation Bar */}
        <div className="hidden lg:block bg-[#14532D] text-white border-t border-[#166534]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-6">
            <nav className="flex items-center gap-1 text-sm font-medium" aria-label="Primary">
              <button
                type="button"
                onClick={() => handleNav('home')}
                className={`px-3.5 py-2 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'home' ? 'bg-white text-[#14532D]' : 'text-white/95 hover:bg-white/15'
                }`}
              >
                {t.nav.home}
              </button>
              <button
                type="button"
                onClick={() => handleNav('home', 'about-section')}
                className="px-3.5 py-2 rounded text-xs font-semibold text-white/95 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.about}
              </button>
              <button
                type="button"
                onClick={() => handleNav('home', 'services-section')}
                className="px-3.5 py-2 rounded text-xs font-semibold text-white/95 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.services}
              </button>
              <button
                type="button"
                onClick={() => handleNav('home', 'how-it-works-section')}
                className="px-3.5 py-2 rounded text-xs font-semibold text-white/95 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.nav.howItWorks}
              </button>
              <button
                type="button"
                onClick={() => handleNav('catalogue')}
                className={`px-3.5 py-2 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'catalogue' ? 'bg-white text-[#14532D]' : 'text-white/95 hover:bg-white/15'
                }`}
              >
                {totalCartUnits > 0 ? `${t.nav.catalogue} (${totalCartUnits})` : t.nav.catalogue}
              </button>
              <button
                type="button"
                onClick={() => handleNav('verify-receipt')}
                className={`px-3.5 py-2 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'verify-receipt' ? 'bg-white text-[#14532D]' : 'text-white/95 hover:bg-white/15'
                }`}
              >
                {t.nav.verifyReceipt}
              </button>
              <button
                type="button"
                onClick={() => handleNav('support')}
                className={`px-3.5 py-2 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'support' ? 'bg-white text-[#14532D]' : 'text-white/95 hover:bg-white/15'
                }`}
              >
                {t.nav.help}
              </button>
              <button
                type="button"
                onClick={() => handleNav('proposal-docs')}
                className={`px-3.5 py-2 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'proposal-docs' ? 'bg-white text-[#14532D]' : 'text-white/95 hover:bg-white/15'
                }`}
              >
                Proposal &amp; Docs
              </button>
            </nav>

            <div className="flex items-center gap-2.5 shrink-0">
              {(!user || user.role === 'beneficiary') && (
                <button
                  type="button"
                  onClick={() => handleNav('cart')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    route === 'cart'
                      ? 'bg-white text-[#14532D]'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>{totalCartItems > 0 ? `Cart (${totalCartItems})` : 'Cart'}</span>
                </button>
              )}
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav(user.role === 'admin' ? 'admin' : 'dashboard')}
                    className="px-3.5 py-1.5 rounded text-xs font-semibold bg-white/15 text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {user.role === 'admin' ? 'Admin Console' : t.nav.dashboard}
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="px-4 py-1.5 rounded text-xs font-semibold bg-white text-[#14532D] hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.nav.signOut}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('login')}
                    className={`px-3.5 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      route === 'login' ? 'bg-white text-[#14532D]' : 'text-white hover:bg-white/15'
                    }`}
                  >
                    {t.nav.login}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('register')}
                    className="px-4 py-1.5 rounded text-xs font-semibold bg-white text-[#14532D] hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.nav.register}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Adaptive Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-1">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
            >
              {t.nav.home}
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'about-section')}
              className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
            >
              {t.nav.about}
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'services-section')}
              className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
            >
              {t.nav.services}
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', 'how-it-works-section')}
              className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
            >
              {t.nav.howItWorks}
            </button>
            <button
              type="button"
              onClick={() => handleNav('catalogue')}
              className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
            >
              {totalCartUnits > 0 ? `${t.nav.catalogue} (${totalCartUnits})` : t.nav.catalogue}
            </button>
            {(!user || user.role === 'beneficiary') && (
              <button
                type="button"
                onClick={() => handleNav('cart')}
                className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
              >
                {totalCartItems > 0 ? `Ration Cart (${totalCartItems} items)` : 'Ration Cart'}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNav('verify-receipt')}
              className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
            >
              {t.nav.verifyReceipt}
            </button>
            <button
              type="button"
              onClick={() => handleNav('support')}
              className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
            >
              {t.nav.help}
            </button>
            <button
              type="button"
              onClick={() => handleNav('proposal-docs')}
              className="w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] cursor-pointer"
            >
              Proposal &amp; Technical Docs
            </button>

            <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav(user.role === 'admin' ? 'admin' : 'dashboard')}
                    className="w-full py-3 px-4 rounded-lg border border-slate-300 text-navy-900 text-sm font-semibold min-h-[44px] cursor-pointer"
                  >
                    {user.role === 'admin' ? 'Admin Console' : t.nav.dashboard}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logout();
                    }}
                    className="w-full py-3 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold min-h-[44px] cursor-pointer"
                  >
                    {t.nav.signOut}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('login')}
                    className="w-full py-3 px-4 rounded-lg border border-slate-300 text-navy-900 text-sm font-semibold min-h-[44px] cursor-pointer"
                  >
                    {t.nav.login}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('register')}
                    className="w-full py-3 px-4 rounded-lg bg-[#14532D] text-white text-sm font-semibold min-h-[44px] cursor-pointer"
                  >
                    {t.nav.register}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1">{children}</main>

      {/* Quiet Structured Civic Footer */}
      <footer className="bg-white border-t border-slate-200 mt-16 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-2.5">
                <ERationLogo className="w-7 h-7" />
                <div>
                  <p className="font-display font-bold text-navy-900">{t.brandName}</p>
                  <p className="text-xs text-slate-500">{t.tagline}</p>
                </div>
              </div>
              <p className="text-sm text-slate-600 max-w-md leading-relaxed">
                {t.disclaimer} Built as a modular civic-tech demonstration supporting configurable multi-state ration rules, beginning with Tamil Nadu.
              </p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-900 tracking-wide">Portal Modules</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <button type="button" onClick={() => handleNav('register')} className="hover:text-navy-900 cursor-pointer">
                    Beneficiary Registration
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('verify-identity')} className="hover:text-navy-900 cursor-pointer">
                    Identity Verification Demo
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('catalogue')} className="hover:text-navy-900 cursor-pointer">
                    Ration Product Catalogue
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('verify-receipt')} className="hover:text-navy-900 cursor-pointer">
                    Verify QR Receipt
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('admin')} className="hover:text-navy-900 cursor-pointer">
                    Demonstration Admin Console
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-900 tracking-wide">Governance & Legal</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <button type="button" onClick={() => handleNav('support')} className="hover:text-navy-900 cursor-pointer">
                    {t.footer.contact}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('support')} className="hover:text-navy-900 cursor-pointer">
                    {t.footer.help}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('proposal-docs')} className="hover:text-navy-900 cursor-pointer">
                    Government Proposal &amp; Tech Docs
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setInfoModal('privacy')} className="hover:text-navy-900 cursor-pointer">
                    {t.footer.privacy}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setInfoModal('disclaimer')} className="hover:text-navy-900 cursor-pointer">
                    {t.footer.disclaimerLink}
                  </button>
                </li>
                <li className="text-xs text-slate-500 pt-1 font-mono">
                  {centralConfig?.supportHelpline || '1800-000-0000 (Demo Helpline)'}
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-slate-500">
            <p>{centralConfig?.platformName || 'e-Ration India'} Prototype · Fictional demonstration data only · No real Aadhaar or banking credentials collected.</p>
            <p className="tabular-nums">Configured Pilot: {defaultStateName} · Multi-State Ready ({states.filter((s) => s.active).length || 3} active states)</p>
          </div>
        </div>
      </footer>

      {/* Privacy & Disclaimer Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-modal-title"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-navy-900" />
                <h2 id="footer-modal-title" className="font-display text-lg font-bold text-navy-950">
                  {infoModal === 'privacy' ? 'Privacy & Data Minimization Notice' : 'Platform Disclaimer'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {infoModal === 'privacy' ? (
              <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
                <p>
                  e-Ration India follows strict data minimization for demonstration testing. Passwords are hashed using cryptographic scrypt salts, ration card references and mobile numbers are masked in dashboards and receipts, and no real Aadhaar numbers, fingerprints, or live banking credentials are collected or stored.
                </p>
                <p>
                  Uploaded demonstration card images are inspected in server memory for MIME type and file size limits without storing sensitive personal files.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
                <p className="font-semibold text-navy-950">{t.disclaimer}</p>
                <p>
                  This software prototype is an independent civic technology proposal created for demonstration and evaluation. All commodity prices, subsidies, ration card numbers, OTP codes, payment sandbox flows, and PDF acknowledgements are fictional demonstration artifacts and carry no official government authority.
                </p>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer"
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
