import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type {
  CardCategoryConfig,
  CentralConfigRecord,
  DistrictRecord,
  EntitlementRuleRecord,
  InventoryRecord,
  LanguageCode,
  LanguageConfigRecord,
  ProductRecord,
  StateConfigRecord,
  StateNotificationRecord,
  StateProductCatalogRecord,
} from '../../../shared/types.ts';

interface ConfigPanelProps {
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  onRefresh: () => Promise<void>;
}

const ALL_LANGUAGE_CODES: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'English (en)' },
  { code: 'ta', label: 'Tamil (ta)' },
  { code: 'hi', label: 'Hindi (hi)' },
  { code: 'kn', label: 'Kannada (kn)' },
  { code: 'mr', label: 'Marathi (mr)' },
  { code: 'ml', label: 'Malayalam (ml)' },
];

/* -------------------------------------------------------------------------- */
/* 0. CENTRAL & LANGUAGE CONFIGURATION PANEL                                  */
/* -------------------------------------------------------------------------- */

export const AdminCentralAndLanguagePanel: React.FC<
  ConfigPanelProps & {
    centralConfig: CentralConfigRecord | null;
    languageConfigs: LanguageConfigRecord[];
    states: StateConfigRecord[];
  }
> = ({ centralConfig, languageConfigs, states, apiFetch, onSuccess, onError, onRefresh }) => {
  const [platformName, setPlatformName] = useState(centralConfig?.platformName || 'e-Ration India');
  const [platformSubtitle, setPlatformSubtitle] = useState(
    centralConfig?.platformSubtitle || 'National Digital Ration Management Platform',
  );
  const [disclaimer, setDisclaimer] = useState(centralConfig?.demonstrationDisclaimer || '');
  const [defaultStateCode, setDefaultStateCode] = useState(centralConfig?.defaultStateCode || 'TN');
  const [defaultLanguage, setDefaultLanguage] = useState<LanguageCode>(centralConfig?.defaultLanguage || 'en');
  const [maxFamilySizeLimit, setMaxFamilySizeLimit] = useState(String(centralConfig?.maxFamilySizeLimit ?? 15));
  const [billingCycleMode, setBillingCycleMode] = useState<'monthly' | 'monthly_custom'>(
    centralConfig?.billingCycleMode || 'monthly',
  );
  const [activeBillingMonthOverride, setActiveBillingMonthOverride] = useState(
    centralConfig?.activeBillingMonthOverride || '',
  );
  const [supportHelpline, setSupportHelpline] = useState(
    centralConfig?.supportHelpline || '1800-000-0000 (Demo Helpline)',
  );
  const [interoperabilityEnabled, setInteroperabilityEnabled] = useState(
    centralConfig?.interoperabilityEnabled ?? true,
  );
  const [requireVerification, setRequireVerification] = useState(
    centralConfig?.requireIdentityVerificationBeforeOrder ?? true,
  );
  const [allowPartialGlobal, setAllowPartialGlobal] = useState(
    centralConfig?.allowPartialQuantityGlobal ?? true,
  );
  const [zeroPayEnabled, setZeroPayEnabled] = useState(
    centralConfig?.zeroPaymentConfirmationEnabled ?? true,
  );
  const [savingCentral, setSavingCentral] = useState(false);

  useEffect(() => {
    if (!centralConfig) return;
    setPlatformName(centralConfig.platformName);
    setPlatformSubtitle(centralConfig.platformSubtitle);
    setDisclaimer(centralConfig.demonstrationDisclaimer);
    setDefaultStateCode(centralConfig.defaultStateCode);
    setDefaultLanguage(centralConfig.defaultLanguage);
    setMaxFamilySizeLimit(String(centralConfig.maxFamilySizeLimit));
    setBillingCycleMode(centralConfig.billingCycleMode);
    setActiveBillingMonthOverride(centralConfig.activeBillingMonthOverride || '');
    setSupportHelpline(centralConfig.supportHelpline);
    setInteroperabilityEnabled(centralConfig.interoperabilityEnabled);
    setRequireVerification(centralConfig.requireIdentityVerificationBeforeOrder);
    setAllowPartialGlobal(centralConfig.allowPartialQuantityGlobal);
    setZeroPayEnabled(centralConfig.zeroPaymentConfirmationEnabled);
  }, [centralConfig]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-bold text-navy-950">
            Central Platform Baseline Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            National demonstration parameters shared across all states: interoperability, verification gates, billing cycle override, and family size limits.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingCentral(true);
            try {
              await apiFetch('/api/admin/central-config', {
                method: 'PATCH',
                body: JSON.stringify({
                  platformName: platformName.trim(),
                  platformSubtitle: platformSubtitle.trim(),
                  demonstrationDisclaimer: disclaimer.trim(),
                  defaultStateCode,
                  defaultLanguage,
                  maxFamilySizeLimit: Number(maxFamilySizeLimit),
                  billingCycleMode,
                  activeBillingMonthOverride:
                    billingCycleMode === 'monthly_custom' ? activeBillingMonthOverride.trim() : '',
                  supportHelpline: supportHelpline.trim(),
                  interoperabilityEnabled,
                  requireIdentityVerificationBeforeOrder: requireVerification,
                  allowPartialQuantityGlobal: allowPartialGlobal,
                  zeroPaymentConfirmationEnabled: zeroPayEnabled,
                }),
              });
              onSuccess('Central platform configuration updated and audit logged.');
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to save central configuration.');
            } finally {
              setSavingCentral(false);
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Platform Name</label>
              <input
                type="text"
                required
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Portal Subtitle</label>
              <input
                type="text"
                required
                value={platformSubtitle}
                onChange={(e) => setPlatformSubtitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Demonstration Disclaimer Notice</label>
            <input
              type="text"
              required
              value={disclaimer}
              onChange={(e) => setDisclaimer(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Pilot State</label>
              <select
                value={defaultStateCode}
                onChange={(e) => setDefaultStateCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {states.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Portal Language</label>
              <select
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value as LanguageCode)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {languageConfigs
                  .filter((l) => l.enabledGlobally)
                  .map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name} ({l.code})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Max Family Size Limit</label>
              <input
                type="number"
                min={1}
                max={25}
                required
                value={maxFamilySizeLimit}
                onChange={(e) => setMaxFamilySizeLimit(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Billing Cycle Mode</label>
              <select
                value={billingCycleMode}
                onChange={(e) => setBillingCycleMode(e.target.value as 'monthly' | 'monthly_custom')}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="monthly">Calendar Month (UTC)</option>
                <option value="monthly_custom">Custom Month Override</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {billingCycleMode === 'monthly_custom' ? 'Override YYYY-MM' : 'Support Helpline'}
              </label>
              {billingCycleMode === 'monthly_custom' ? (
                <input
                  type="text"
                  required
                  placeholder="2026-12"
                  pattern="\d{4}-\d{2}"
                  value={activeBillingMonthOverride}
                  onChange={(e) => setActiveBillingMonthOverride(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
              ) : (
                <input
                  type="text"
                  required
                  value={supportHelpline}
                  onChange={(e) => setSupportHelpline(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
                />
              )}
            </div>
          </div>

          {billingCycleMode === 'monthly_custom' && (
            <div className="sm:w-1/3">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Support Helpline</label>
              <input
                type="text"
                required
                value={supportHelpline}
                onChange={(e) => setSupportHelpline(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={interoperabilityEnabled}
                onChange={(e) => setInteroperabilityEnabled(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Multi-state interoperability (ONORC Demo)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={requireVerification}
                onChange={(e) => setRequireVerification(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Require identity verification before order</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allowPartialGlobal}
                onChange={(e) => setAllowPartialGlobal(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Allow partial entitlement globally</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={zeroPayEnabled}
                onChange={(e) => setZeroPayEnabled(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Enable ₹0.00 confirmation route</span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingCentral}
              className="px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-50"
            >
              {savingCentral ? 'Saving Central Config...' : 'Save Central Baseline Configuration'}
            </button>
          </div>
        </form>
      </div>

      {/* Language Configuration Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-bold text-navy-950">Portal Language Configuration</h3>
            <p className="text-xs text-slate-500">
              Enable or disable regional portal languages globally. English (en) remains active as fallback.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500">
            {languageConfigs.filter((l) => l.enabledGlobally).length} / {languageConfigs.length} enabled
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Code</th>
                <th className="py-3 px-4 font-medium">Language</th>
                <th className="py-3 px-4 font-medium">Native Label</th>
                <th className="py-3 px-4 font-medium">Assigned States</th>
                <th className="py-3 px-4 font-medium">Global Status</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {languageConfigs.map((l) => {
                const assignedStates = states.filter((s) => s.supportedLanguages.includes(l.code)).map((s) => s.code);
                return (
                  <tr key={l.code} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-navy-950 uppercase">{l.code}</td>
                    <td className="py-3 px-4 font-medium">{l.name}</td>
                    <td className="py-3 px-4 font-medium text-slate-700">{l.nativeName}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {assignedStates.length > 0 ? assignedStates.join(', ') : '—'}
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      <span className={l.enabledGlobally ? 'text-civic-green-700' : 'text-slate-500'}>
                        {l.enabledGlobally ? 'Enabled Globally' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={l.code === 'en'}
                        onClick={async () => {
                          try {
                            await apiFetch(`/api/admin/languages/${l.code}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ enabledGlobally: !l.enabledGlobally }),
                            });
                            onSuccess(
                              `Language ${l.name} (${l.code}) is now ${!l.enabledGlobally ? 'enabled' : 'disabled'} globally.`,
                            );
                            await onRefresh();
                          } catch (err) {
                            onError(err instanceof Error ? err.message : 'Unable to toggle language.');
                          }
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {l.code === 'en' ? 'Required Fallback' : l.enabledGlobally ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. STATE & CARD CATEGORY MANAGEMENT (CREATE, EDIT, TOGGLE)                 */
/* -------------------------------------------------------------------------- */

export const AdminStatesPanel: React.FC<
  ConfigPanelProps & { states: StateConfigRecord[]; districts: DistrictRecord[] }
> = ({ states, districts, apiFetch, onSuccess, onError, onRefresh }) => {
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newLocalName, setNewLocalName] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newCycleLabel, setNewCycleLabel] = useState('1st to 25th Monthly Demo Cycle');
  const [newDefaultLang, setNewDefaultLang] = useState<LanguageCode>('en');
  const [newSupportedLangs, setNewSupportedLangs] = useState<LanguageCode[]>(['en']);
  const [newPortability, setNewPortability] = useState(true);

  const [editingState, setEditingState] = useState<StateConfigRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editLocalName, setEditLocalName] = useState('');
  const [editDeptName, setEditDeptName] = useState('');
  const [editCycleLabel, setEditCycleLabel] = useState('');
  const [editNoticeBanner, setEditNoticeBanner] = useState('');
  const [editDefaultLang, setEditDefaultLang] = useState<LanguageCode>('en');
  const [editSupportedLangs, setEditSupportedLangs] = useState<LanguageCode[]>(['en']);
  const [editPortability, setEditPortability] = useState(true);

  const [catTargetState, setCatTargetState] = useState<string>(states[0]?.code || 'TN');
  const [newCatCode, setNewCatCode] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCat, setEditingCat] = useState<{ stateCode: string; cat: CardCategoryConfig } | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');

  const selectedState = states.find((s) => s.code === catTargetState) || states[0];

  const toggleLanguageInList = (list: LanguageCode[], code: LanguageCode): LanguageCode[] => {
    if (list.includes(code)) {
      return list.length > 1 ? list.filter((c) => c !== code) : list;
    }
    return [...list, code];
  };

  return (
    <div className="space-y-6">
      {/* Create State */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-navy-950">Add Demonstration State Configuration</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Creates a configurable state unit with regional language defaults, civil supplies branding, card categories, and default state catalogue rows without modifying application code.
          </p>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const langs = Array.from(new Set([newDefaultLang, ...newSupportedLangs]));
              await apiFetch('/api/admin/states', {
                method: 'POST',
                body: JSON.stringify({
                  code: newCode.trim().toUpperCase(),
                  name: newName.trim(),
                  localName: newLocalName.trim(),
                  departmentName: newDeptName.trim() || undefined,
                  distributionCycleLabel: newCycleLabel.trim() || undefined,
                  portabilityAllowed: newPortability,
                  defaultLanguage: newDefaultLang,
                  supportedLanguages: langs,
                }),
              });
              setNewCode('');
              setNewName('');
              setNewLocalName('');
              setNewDeptName('');
              onSuccess('Created demonstration state configuration and seeded state catalogue.');
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to create state.');
            }
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">State Code</label>
              <input
                type="text"
                required
                maxLength={4}
                placeholder="KL"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">State Name</label>
              <input
                type="text"
                required
                placeholder="Kerala (Demo)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Local Name</label>
              <input
                type="text"
                required
                placeholder="കേരളം"
                value={newLocalName}
                onChange={(e) => setNewLocalName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Department Label</label>
              <input
                type="text"
                placeholder="Civil Supplies Demo Unit"
                value={newDeptName}
                onChange={(e) => setNewDeptName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Language</label>
              <select
                value={newDefaultLang}
                onChange={(e) => {
                  const nextLang = e.target.value as LanguageCode;
                  setNewDefaultLang(nextLang);
                  if (!newSupportedLangs.includes(nextLang)) {
                    setNewSupportedLangs((prev) => [...prev, nextLang]);
                  }
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {ALL_LANGUAGE_CODES.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add State</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Supported Languages:</span>
            {ALL_LANGUAGE_CODES.map((opt) => (
              <label key={opt.code} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newSupportedLangs.includes(opt.code) || newDefaultLang === opt.code}
                  onChange={() => setNewSupportedLangs((prev) => toggleLanguageInList(prev, opt.code))}
                  className="rounded border-slate-300"
                />
                <span>{opt.label}</span>
              </label>
            ))}
            <label className="inline-flex items-center gap-1.5 cursor-pointer ml-auto">
              <input
                type="checkbox"
                checked={newPortability}
                onChange={(e) => setNewPortability(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Portability allowed</span>
            </label>
          </div>
        </form>
      </div>

      {/* Edit State Form */}
      {editingState && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const langs = Array.from(new Set([editDefaultLang, ...editSupportedLangs]));
              await apiFetch(`/api/admin/states/${editingState.code}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  name: editName.trim(),
                  localName: editLocalName.trim(),
                  departmentName: editDeptName.trim(),
                  distributionCycleLabel: editCycleLabel.trim(),
                  portalNoticeBanner: editNoticeBanner.trim(),
                  portabilityAllowed: editPortability,
                  defaultLanguage: editDefaultLang,
                  supportedLanguages: langs,
                }),
              });
              onSuccess(`Updated state ${editingState.code}.`);
              setEditingState(null);
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to update state.');
            }
          }}
          className="bg-white border border-navy-900/30 rounded-xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-navy-950">Edit State · {editingState.code}</h3>
            <button type="button" onClick={() => setEditingState(null)} className="text-slate-500 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="State Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Local Name"
              value={editLocalName}
              onChange={(e) => setEditLocalName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select
              value={editDefaultLang}
              onChange={(e) => setEditDefaultLang(e.target.value as LanguageCode)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {ALL_LANGUAGE_CODES.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Department Name"
              value={editDeptName}
              onChange={(e) => setEditDeptName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="text"
              placeholder="Distribution Cycle Label"
              value={editCycleLabel}
              onChange={(e) => setEditCycleLabel(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="text"
              placeholder="Portal Notice Banner (optional)"
              value={editNoticeBanner}
              onChange={(e) => setEditNoticeBanner(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Languages:</span>
            {ALL_LANGUAGE_CODES.map((opt) => (
              <label key={opt.code} className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editSupportedLangs.includes(opt.code) || editDefaultLang === opt.code}
                  onChange={() => setEditSupportedLangs((prev) => toggleLanguageInList(prev, opt.code))}
                  className="rounded border-slate-300"
                />
                <span>{opt.label}</span>
              </label>
            ))}
            <label className="inline-flex items-center gap-1.5 cursor-pointer ml-auto">
              <input
                type="checkbox"
                checked={editPortability}
                onChange={(e) => setEditPortability(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Portability allowed</span>
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingState(null)} className="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded bg-navy-900 text-white text-xs font-semibold cursor-pointer">
              Save State
            </button>
          </div>
        </form>
      )}

      {/* States Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-navy-950">Configured Demonstration States</h3>
          <span className="font-mono text-xs text-slate-500">{states.length} state(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Code</th>
                <th className="py-3 px-4 font-medium">Name &amp; Department</th>
                <th className="py-3 px-4 font-medium">Languages</th>
                <th className="py-3 px-4 font-medium text-right">Districts</th>
                <th className="py-3 px-4 font-medium text-right">Categories</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {states.map((st) => (
                <tr key={st.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-bold text-navy-950">{st.code}</td>
                  <td className="py-3 px-4">
                    <div>
                      <span className="font-semibold text-navy-950">{st.name}</span>{' '}
                      <span className="text-slate-500">· {st.localName}</span>
                    </div>
                    {st.departmentName && <p className="text-[11px] text-slate-500">{st.departmentName}</p>}
                  </td>
                  <td className="py-3 px-4 font-mono uppercase">
                    {st.defaultLanguage} ({st.supportedLanguages.join(', ')})
                  </td>
                  <td className="py-3 px-4 text-right font-mono">
                    {districts.filter((d) => d.stateCode === st.code).length}
                  </td>
                  <td className="py-3 px-4 text-right font-mono">{st.cardCategories.length}</td>
                  <td className="py-3 px-4 font-semibold">
                    <span className={st.active ? 'text-civic-green-700' : 'text-red-700'}>
                      {st.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingState(st);
                        setEditName(st.name);
                        setEditLocalName(st.localName);
                        setEditDeptName(st.departmentName || '');
                        setEditCycleLabel(st.distributionCycleLabel || '');
                        setEditNoticeBanner(st.portalNoticeBanner || '');
                        setEditDefaultLang(st.defaultLanguage);
                        setEditSupportedLangs(st.supportedLanguages);
                        setEditPortability(st.portabilityAllowed ?? true);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiFetch(`/api/admin/states/${st.code}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ active: !st.active }),
                          });
                          onSuccess(`${st.name} is now ${!st.active ? 'active' : 'inactive'}.`);
                          await onRefresh();
                        } catch (err) {
                          onError(err instanceof Error ? err.message : 'Unable to toggle state.');
                        }
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      {st.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* State Card Categories Manager */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-navy-950">State Card Category Configuration</h3>
            <p className="text-xs text-slate-500">Create, edit, or toggle ration card categories per state.</p>
          </div>
          <select
            aria-label="Select state for card categories"
            value={selectedState?.code || ''}
            onChange={(e) => setCatTargetState(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
          >
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!selectedState) return;
            try {
              await apiFetch(`/api/admin/states/${selectedState.code}/categories`, {
                method: 'POST',
                body: JSON.stringify({
                  code: newCatCode.trim().toUpperCase(),
                  name: newCatName.trim(),
                  description: newCatDesc.trim(),
                }),
              });
              setNewCatCode('');
              setNewCatName('');
              setNewCatDesc('');
              onSuccess(`Added card category to ${selectedState.code}.`);
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to add category.');
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <input
            type="text"
            required
            placeholder="Code (e.g. NPHH-S)"
            value={newCatCode}
            onChange={(e) => setNewCatCode(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono uppercase"
          />
          <input
            type="text"
            required
            placeholder="Category Name"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Short description"
            value={newCatDesc}
            onChange={(e) => setNewCatDesc(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Add Category to {selectedState?.code}
          </button>
        </form>

        {editingCat && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await apiFetch(
                  `/api/admin/states/${editingCat.stateCode}/categories/${encodeURIComponent(editingCat.cat.code)}`,
                  {
                    method: 'PATCH',
                    body: JSON.stringify({ name: editCatName.trim(), description: editCatDesc.trim() }),
                  },
                );
                onSuccess(`Updated category ${editingCat.cat.code}.`);
                setEditingCat(null);
                await onRefresh();
              } catch (err) {
                onError(err instanceof Error ? err.message : 'Unable to update category.');
              }
            }}
            className="p-4 rounded-lg border border-navy-900/30 bg-slate-50 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center"
          >
            <input
              type="text"
              required
              value={editCatName}
              onChange={(e) => setEditCatName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            />
            <input
              type="text"
              required
              value={editCatDesc}
              onChange={(e) => setEditCatDesc(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingCat(null)} className="px-3 py-1.5 rounded border border-slate-300 bg-white text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-3 py-1.5 rounded bg-navy-900 text-white text-xs font-semibold cursor-pointer">
                Save
              </button>
            </div>
          </form>
        )}

        {selectedState && (
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-4 font-medium">Category Code</th>
                  <th className="py-2.5 px-4 font-medium">Name</th>
                  <th className="py-2.5 px-4 font-medium">Description</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedState.cardCategories.map((cat) => {
                  const isActive = cat.active !== false;
                  return (
                    <tr key={cat.code}>
                      <td className="py-2.5 px-4 font-mono font-semibold text-navy-950">{cat.code}</td>
                      <td className="py-2.5 px-4 font-medium">{cat.name}</td>
                      <td className="py-2.5 px-4 text-slate-600">{cat.description}</td>
                      <td className="py-2.5 px-4 font-semibold">
                        <span className={isActive ? 'text-civic-green-700' : 'text-red-700'}>
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat({ stateCode: selectedState.code, cat });
                            setEditCatName(cat.name);
                            setEditCatDesc(cat.description);
                          }}
                          className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiFetch(
                                `/api/admin/states/${selectedState.code}/categories/${encodeURIComponent(cat.code)}`,
                                {
                                  method: 'PATCH',
                                  body: JSON.stringify({ active: !isActive }),
                                },
                              );
                              onSuccess(`Category ${cat.code} in ${selectedState.code} is now ${!isActive ? 'active' : 'inactive'}.`);
                              await onRefresh();
                            } catch (err) {
                              onError(err instanceof Error ? err.message : 'Unable to toggle category.');
                            }
                          }}
                          className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                        >
                          {isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. DISTRICT MANAGEMENT (CREATE, EDIT, TOGGLE)                              */
/* -------------------------------------------------------------------------- */

export const AdminDistrictsPanel: React.FC<
  ConfigPanelProps & { states: StateConfigRecord[]; districts: DistrictRecord[] }
> = ({ states, districts, apiFetch, onSuccess, onError, onRefresh }) => {
  const [stateFilter, setStateFilter] = useState('all');
  const [newDistState, setNewDistState] = useState(states[0]?.code || 'TN');
  const [newDistCode, setNewDistCode] = useState('');
  const [newDistName, setNewDistName] = useState('');
  const [newDistShops, setNewDistShops] = useState('650');

  const [editing, setEditing] = useState<DistrictRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editShops, setEditShops] = useState('');

  const filtered = useMemo(() => {
    if (stateFilter === 'all') return districts;
    return districts.filter((d) => d.stateCode === stateFilter);
  }, [districts, stateFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-navy-950">Add Configurable District</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/admin/districts', {
                method: 'POST',
                body: JSON.stringify({
                  stateCode: newDistState,
                  code: newDistCode.trim().toUpperCase(),
                  name: newDistName.trim(),
                  fairPriceShopsCount: Number(newDistShops),
                }),
              });
              setNewDistCode('');
              setNewDistName('');
              onSuccess('District created and demonstration inventory seeded.');
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Failed to create district.');
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">State</label>
            <select
              value={newDistState}
              onChange={(e) => setNewDistState(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">District Code</label>
            <input
              type="text"
              required
              placeholder="TN-VLR"
              value={newDistCode}
              onChange={(e) => setNewDistCode(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">District Name</label>
            <input
              type="text"
              required
              placeholder="Vellore"
              value={newDistName}
              onChange={(e) => setNewDistName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fair Price Shops</label>
            <input
              type="number"
              required
              min={1}
              value={newDistShops}
              onChange={(e) => setNewDistShops(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Add District
          </button>
        </form>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch(`/api/admin/districts/${editing.id}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  name: editName.trim(),
                  fairPriceShopsCount: Number(editShops),
                }),
              });
              onSuccess(`Updated district ${editing.code}.`);
              setEditing(null);
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to update district.');
            }
          }}
          className="bg-white border border-navy-900/30 rounded-xl p-5 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[180px]">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Edit {editing.code} Name
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div className="w-40">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fair Price Shops</label>
            <input
              type="number"
              min={1}
              required
              value={editShops}
              onChange={(e) => setEditShops(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
            />
          </div>
          <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">
            Cancel
          </button>
          <button type="submit" className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer">
            Save District
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <h3 className="font-display text-sm font-bold text-navy-950">District Registry</h3>
          <select
            aria-label="Filter districts by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="all">All States</option>
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Code</th>
                <th className="py-3 px-4 font-medium">State</th>
                <th className="py-3 px-4 font-medium">District Name</th>
                <th className="py-3 px-4 font-medium text-right">Demo Shops</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-semibold text-navy-950">{d.code}</td>
                  <td className="py-3 px-4 font-mono">{d.stateCode}</td>
                  <td className="py-3 px-4 font-medium">{d.name}</td>
                  <td className="py-3 px-4 text-right font-mono">{d.fairPriceShopsCount}</td>
                  <td className="py-3 px-4 font-semibold">
                    <span className={d.active ? 'text-civic-green-700' : 'text-red-700'}>
                      {d.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(d);
                        setEditName(d.name);
                        setEditShops(String(d.fairPriceShopsCount));
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiFetch(`/api/admin/districts/${d.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ active: !d.active }),
                          });
                          onSuccess(`District ${d.name} is now ${!d.active ? 'active' : 'inactive'}.`);
                          await onRefresh();
                        } catch (err) {
                          onError(err instanceof Error ? err.message : 'Unable to toggle district.');
                        }
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      {d.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. PRODUCT MANAGEMENT (CREATE, EDIT, TOGGLE)                               */
/* -------------------------------------------------------------------------- */

export const AdminProductsPanel: React.FC<
  ConfigPanelProps & { products: ProductRecord[] }
> = ({ products, apiFetch, onSuccess, onError, onRefresh }) => {
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('kg');
  const [newCat, setNewCat] = useState<ProductRecord['category']>('grain');
  const [newDesc, setNewDesc] = useState('');

  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editUnit, setEditUnit] = useState('kg');
  const [editCat, setEditCat] = useState<ProductRecord['category']>('grain');
  const [editDesc, setEditDesc] = useState('');

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-navy-950">Add Demonstration Commodity</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/admin/products', {
                method: 'POST',
                body: JSON.stringify({
                  sku: newSku.trim().toUpperCase(),
                  name: newName.trim(),
                  unit: newUnit.trim(),
                  category: newCat,
                  description: newDesc.trim(),
                }),
              });
              setNewSku('');
              setNewName('');
              setNewDesc('');
              onSuccess('Product created and seeded across district inventories.');
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Failed to create product.');
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-6 gap-3"
        >
          <input
            type="text"
            required
            placeholder="SKU (PDS-RAGI-06)"
            value={newSku}
            onChange={(e) => setNewSku(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono uppercase"
          />
          <input
            type="text"
            required
            placeholder="Product Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <input
            type="text"
            required
            placeholder="Unit (kg / L)"
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <select
            value={newCat}
            onChange={(e) => setNewCat(e.target.value as ProductRecord['category'])}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="grain">Grain</option>
            <option value="pulses">Pulses</option>
            <option value="sweetener">Sweetener</option>
            <option value="oil">Oil</option>
          </select>
          <input
            type="text"
            required
            placeholder="Short description"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Add Product
          </button>
        </form>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch(`/api/admin/products/${editing.id}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  name: editName.trim(),
                  unit: editUnit.trim(),
                  category: editCat,
                  description: editDesc.trim(),
                }),
              });
              onSuccess(`Updated product ${editName}.`);
              setEditing(null);
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to update product.');
            }
          }}
          className="bg-white border border-navy-900/30 rounded-xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-navy-950">Edit Product · {editing.sku}</h3>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-500 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="text"
              required
              value={editUnit}
              onChange={(e) => setEditUnit(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select
              value={editCat}
              onChange={(e) => setEditCat(e.target.value as ProductRecord['category'])}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="grain">Grain</option>
              <option value="pulses">Pulses</option>
              <option value="sweetener">Sweetener</option>
              <option value="oil">Oil</option>
            </select>
            <input
              type="text"
              required
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded bg-navy-900 text-white text-xs font-semibold cursor-pointer">
              Save Product
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-navy-950">Configured Demonstration Commodities</h3>
          <span className="font-mono text-xs text-slate-500">{products.length} item(s)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">SKU</th>
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Unit</th>
                <th className="py-3 px-4 font-medium">Description</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono font-semibold text-navy-950">{p.sku}</td>
                  <td className="py-3 px-4 font-semibold">{p.name}</td>
                  <td className="py-3 px-4 capitalize text-slate-600">{p.category}</td>
                  <td className="py-3 px-4 font-mono">{p.unit}</td>
                  <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{p.description}</td>
                  <td className="py-3 px-4 font-semibold">
                    <span className={p.active ? 'text-civic-green-700' : 'text-red-700'}>
                      {p.active ? 'Available' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(p);
                        setEditName(p.name);
                        setEditUnit(p.unit);
                        setEditCat(p.category);
                        setEditDesc(p.description);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiFetch(`/api/admin/products/${p.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ active: !p.active }),
                          });
                          onSuccess(`${p.name} marked ${!p.active ? 'available' : 'inactive'}.`);
                          await onRefresh();
                        } catch (err) {
                          onError(err instanceof Error ? err.message : 'Unable to toggle product.');
                        }
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      {p.active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. MONTHLY ENTITLEMENT CONFIGURATION (STATE-SPECIFIC RULES CRUD + TOGGLE)  */
/* -------------------------------------------------------------------------- */

export const AdminEntitlementsPanel: React.FC<
  ConfigPanelProps & {
    states: StateConfigRecord[];
    products: ProductRecord[];
    rules: EntitlementRuleRecord[];
    stateCatalogs?: StateProductCatalogRecord[];
  }
> = ({ states, products, rules, stateCatalogs = [], apiFetch, onSuccess, onError, onRefresh }) => {
  const [stateFilter, setStateFilter] = useState('all');
  const [newRuleState, setNewRuleState] = useState(states[0]?.code || 'TN');
  const [newRuleCategory, setNewRuleCategory] = useState(states[0]?.cardCategories[0]?.code || 'PHH');
  const [newRuleProductId, setNewRuleProductId] = useState(products[0]?.id || 'prod_rice');
  const [newRuleQuota, setNewRuleQuota] = useState('5');
  const [newRuleBonus, setNewRuleBonus] = useState('0');
  const [newRuleSubsidy, setNewRuleSubsidy] = useState('45');
  const [newRulePrice, setNewRulePrice] = useState('0');
  const [newRulePartial, setNewRulePartial] = useState(true);

  const [editing, setEditing] = useState<EntitlementRuleRecord | null>(null);
  const [editQuota, setEditQuota] = useState('0');
  const [editBonus, setEditBonus] = useState('0');
  const [editMarketPrice, setEditMarketPrice] = useState('0');
  const [editSubsidy, setEditSubsidy] = useState('0');
  const [editPrice, setEditPrice] = useState('0');
  const [editPartial, setEditPartial] = useState(true);

  const applyCatalogDefaults = (stateCode: string, productId: string) => {
    const entry = stateCatalogs.find((c) => c.stateCode === stateCode && c.productId === productId);
    if (entry) {
      setNewRuleSubsidy(String(entry.defaultSubsidyAmount));
      setNewRulePrice(String(Math.max(0, Number((entry.defaultMarketPrice - entry.defaultSubsidyAmount).toFixed(2)))));
    }
  };

  const filteredRules = useMemo(() => {
    if (stateFilter === 'all') return rules;
    return rules.filter((r) => r.stateCode === stateFilter);
  }, [rules, stateFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-navy-950">
            Configure State-Specific Monthly Entitlement Rule (Demonstration)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sample allocations and demonstration prices apply immediately to beneficiaries in the selected state and card category.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch('/api/admin/entitlement-rules', {
                method: 'POST',
                body: JSON.stringify({
                  stateCode: newRuleState,
                  cardCategoryCode: newRuleCategory,
                  productId: newRuleProductId,
                  monthlyQuotaPerCard: Number(newRuleQuota),
                  perMemberBonus: Number(newRuleBonus),
                  baseMarketPrice: Number(newRuleSubsidy) + Number(newRulePrice),
                  subsidyAmount: Number(newRuleSubsidy),
                  beneficiaryPrice: Number(newRulePrice),
                  allowPartialQuantity: newRulePartial,
                }),
              });
              onSuccess(`Created entitlement rule for ${newRuleState}/${newRuleCategory}.`);
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to create rule.');
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-3 items-end"
        >
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">State</label>
            <select
              value={newRuleState}
              onChange={(e) => {
                const next = e.target.value;
                setNewRuleState(next);
                const firstCat = states.find((s) => s.code === next)?.cardCategories[0]?.code;
                if (firstCat) setNewRuleCategory(firstCat);
                applyCatalogDefaults(next, newRuleProductId);
              }}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {states.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
            <select
              value={newRuleCategory}
              onChange={(e) => setNewRuleCategory(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white font-mono"
            >
              {(states.find((s) => s.code === newRuleState)?.cardCategories || []).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Commodity</label>
            <select
              value={newRuleProductId}
              onChange={(e) => {
                setNewRuleProductId(e.target.value);
                applyCatalogDefaults(newRuleState, e.target.value);
              }}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.unit})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Base Quota</label>
            <input
              type="number"
              min={0}
              step="0.5"
              required
              value={newRuleQuota}
              onChange={(e) => setNewRuleQuota(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Per Member</label>
            <input
              type="number"
              min={0}
              step="0.5"
              required
              value={newRuleBonus}
              onChange={(e) => setNewRuleBonus(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subsidy ₹</label>
            <input
              type="number"
              min={0}
              step="0.5"
              required
              value={newRuleSubsidy}
              onChange={(e) => setNewRuleSubsidy(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Net Price ₹</label>
            <input
              type="number"
              min={0}
              step="0.5"
              required
              value={newRulePrice}
              onChange={(e) => setNewRulePrice(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={newRulePartial}
                onChange={(e) => setNewRulePartial(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Partial qty</span>
            </label>
            <button
              type="submit"
              className="w-full px-3 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Add Rule
            </button>
          </div>
        </form>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await apiFetch(`/api/admin/entitlement-rules/${editing.id}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  monthlyQuotaPerCard: Number(editQuota),
                  perMemberBonus: Number(editBonus),
                  baseMarketPrice: Number(editMarketPrice),
                  subsidyAmount: Number(editSubsidy),
                  beneficiaryPrice: Number(editPrice),
                  allowPartialQuantity: editPartial,
                  active: editing.active,
                }),
              });
              onSuccess(`Updated entitlement rule ${editing.stateCode}/${editing.cardCategoryCode}.`);
              setEditing(null);
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to save rule.');
            }
          }}
          className="bg-white border border-navy-900/30 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-navy-950">
              Edit Rule · {editing.stateCode}/{editing.cardCategoryCode} ·{' '}
              {products.find((p) => p.id === editing.productId)?.name || editing.productId}
            </h3>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-500 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Base Quota</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={editQuota}
                onChange={(e) => setEditQuota(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Per Member</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={editBonus}
                onChange={(e) => setEditBonus(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Base Market ₹</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={editMarketPrice}
                onChange={(e) => setEditMarketPrice(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subsidy ₹</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={editSubsidy}
                onChange={(e) => setEditSubsidy(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Beneficiary ₹</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editPartial}
                onChange={(e) => setEditPartial(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Partial Qty</span>
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded bg-navy-900 text-white text-xs font-semibold cursor-pointer">
              Save Rule
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <h3 className="font-display text-sm font-bold text-navy-950">Configured Entitlement Rules Matrix</h3>
          <select
            aria-label="Filter entitlement rules by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="all">All States ({rules.length})</option>
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">State / Category</th>
                <th className="py-3 px-4 font-medium">Commodity</th>
                <th className="py-3 px-4 font-medium text-right">Base Quota</th>
                <th className="py-3 px-4 font-medium text-right">Per Member</th>
                <th className="py-3 px-4 font-medium text-right">Subsidy</th>
                <th className="py-3 px-4 font-medium text-right">Demo Price</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRules.map((r) => {
                const prod = products.find((p) => p.id === r.productId);
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-semibold text-navy-950">
                      {r.stateCode} · {r.cardCategoryCode}
                    </td>
                    <td className="py-2.5 px-4">{prod?.name || r.productId}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{r.monthlyQuotaPerCard}</td>
                    <td className="py-2.5 px-4 text-right font-mono">{r.perMemberBonus}</td>
                    <td className="py-2.5 px-4 text-right font-mono text-civic-green-700">₹{r.subsidyAmount.toFixed(2)}</td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold">₹{r.beneficiaryPrice.toFixed(2)}</td>
                    <td className="py-2.5 px-4 font-semibold">
                      <span className={r.active ? 'text-civic-green-700' : 'text-red-700'}>
                        {r.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(r);
                          setEditQuota(String(r.monthlyQuotaPerCard));
                          setEditBonus(String(r.perMemberBonus));
                          setEditMarketPrice(String(r.baseMarketPrice));
                          setEditSubsidy(String(r.subsidyAmount));
                          setEditPrice(String(r.beneficiaryPrice));
                          setEditPartial(r.allowPartialQuantity);
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await apiFetch(`/api/admin/entitlement-rules/${r.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                monthlyQuotaPerCard: r.monthlyQuotaPerCard,
                                perMemberBonus: r.perMemberBonus,
                                baseMarketPrice: r.baseMarketPrice,
                                subsidyAmount: r.subsidyAmount,
                                beneficiaryPrice: r.beneficiaryPrice,
                                allowPartialQuantity: r.allowPartialQuantity,
                                active: !r.active,
                              }),
                            });
                            onSuccess(`Rule ${r.stateCode}/${r.cardCategoryCode} is now ${!r.active ? 'active' : 'inactive'}.`);
                            await onRefresh();
                          } catch (err) {
                            onError(err instanceof Error ? err.message : 'Unable to toggle rule.');
                          }
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                      >
                        {r.active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. DEMONSTRATION STOCK MANAGEMENT                                          */
/* -------------------------------------------------------------------------- */

export const AdminStockPanel: React.FC<
  ConfigPanelProps & {
    inventory: InventoryRecord[];
    states: StateConfigRecord[];
    districts: DistrictRecord[];
    products: ProductRecord[];
  }
> = ({ inventory, states, districts, products, apiFetch, onSuccess, onError, onRefresh }) => {
  const [stateFilter, setStateFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [draftStock, setDraftStock] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    return inventory.filter((inv) => {
      if (stateFilter !== 'all' && inv.stateCode !== stateFilter) return false;
      if (lowStockOnly && inv.stockQuantity > inv.reorderLevel) return false;
      return true;
    });
  }, [inventory, stateFilter, lowStockOnly]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-navy-950">District Demonstration Stock Management</h2>
          <p className="text-xs text-slate-500">Adjust Fair Price Shop stock balances or replenish low depots.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter inventory by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="all">All States</option>
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setLowStockOnly((prev) => !prev)}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
              lowStockOnly
                ? 'bg-red-50 border-red-300 text-red-700'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {lowStockOnly ? 'Showing Low Stock Only' : 'Filter Low Stock'}
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[560px]">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0">
              <tr>
                <th className="py-3 px-4 font-medium">State / District</th>
                <th className="py-3 px-4 font-medium">Commodity</th>
                <th className="py-3 px-4 font-medium text-right">Current Stock</th>
                <th className="py-3 px-4 font-medium text-right">Reorder Level</th>
                <th className="py-3 px-4 font-medium text-right">Set Exact Qty</th>
                <th className="py-3 px-4 font-medium text-right">Quick Replenish</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((inv) => {
                const prod = products.find((p) => p.id === inv.productId);
                const dist = districts.find((d) => d.code === inv.districtCode);
                const isLow = inv.stockQuantity <= inv.reorderLevel;
                const val = draftStock[inv.id] ?? String(inv.stockQuantity);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4">
                      <span className="font-semibold text-navy-950">{dist?.name || inv.districtCode}</span>{' '}
                      <span className="font-mono text-slate-500">({inv.stateCode})</span>
                    </td>
                    <td className="py-2.5 px-4">{prod?.name || inv.productId}</td>
                    <td className={`py-2.5 px-4 text-right font-mono font-semibold ${isLow ? 'text-red-700' : 'text-navy-950'}`}>
                      {inv.stockQuantity} {inv.unit}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-500">
                      {inv.reorderLevel} {inv.unit}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          aria-label={`Stock quantity for ${inv.districtCode} ${prod?.name || inv.productId}`}
                          min={0}
                          step="1"
                          value={val}
                          onChange={(e) => setDraftStock((prev) => ({ ...prev, [inv.id]: e.target.value }))}
                          className="w-20 px-2 py-1 rounded border border-slate-300 text-xs font-mono text-right"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiFetch(`/api/admin/inventory/${inv.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ stockQuantity: Number(val) }),
                              });
                              onSuccess(`Updated stock for ${inv.districtCode}/${prod?.name || inv.productId}.`);
                              await onRefresh();
                            } catch (err) {
                              onError(err instanceof Error ? err.message : 'Invalid stock update.');
                            }
                          }}
                          className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await apiFetch(`/api/admin/inventory/${inv.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ stockQuantity: inv.stockQuantity + 500 }),
                            });
                            onSuccess(`Added 500 ${inv.unit} to ${inv.districtCode}.`);
                            await onRefresh();
                          } catch (err) {
                            onError(err instanceof Error ? err.message : 'Unable to replenish stock.');
                          }
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer whitespace-nowrap"
                      >
                        +500 {inv.unit}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No inventory items match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. STATE-SPECIFIC PRODUCT CATALOGUE MANAGEMENT                             */
/* -------------------------------------------------------------------------- */

export const AdminStateCatalogPanel: React.FC<
  ConfigPanelProps & {
    states: StateConfigRecord[];
    products: ProductRecord[];
    stateCatalogs: StateProductCatalogRecord[];
  }
> = ({ states, products, stateCatalogs, apiFetch, onSuccess, onError, onRefresh }) => {
  const [selectedState, setSelectedState] = useState(states[0]?.code || 'TN');
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        availableInState: boolean;
        localProductName: string;
        localDescription: string;
        defaultMarketPrice: string;
        defaultSubsidyAmount: string;
        displayOrder: string;
      }
    >
  >({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);

  useEffect(() => {
    if (!states.some((s) => s.code === selectedState) && states[0]) {
      setSelectedState(states[0].code);
    }
  }, [states, selectedState]);

  const getDraft = (product: ProductRecord, index: number) => {
    const key = `${selectedState}::${product.id}`;
    if (drafts[key]) return drafts[key];
    const existing = stateCatalogs.find(
      (c) => c.stateCode === selectedState && c.productId === product.id,
    );
    return {
      availableInState: existing ? existing.availableInState : true,
      localProductName: existing?.localProductName || product.name,
      localDescription: existing?.localDescription || '',
      defaultMarketPrice: String(existing?.defaultMarketPrice ?? 0),
      defaultSubsidyAmount: String(existing?.defaultSubsidyAmount ?? 0),
      displayOrder: String(existing?.displayOrder ?? index + 1),
    };
  };

  const updateDraft = (
    product: ProductRecord,
    index: number,
    patch: Partial<{
      availableInState: boolean;
      localProductName: string;
      localDescription: string;
      defaultMarketPrice: string;
      defaultSubsidyAmount: string;
      displayOrder: string;
    }>,
  ) => {
    const key = `${selectedState}::${product.id}`;
    const base = getDraft(product, index);
    setDrafts((prev) => ({
      ...prev,
      [key]: { ...base, ...patch },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-navy-950">
            State-Specific Product Catalogue &amp; Price Defaults
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Include or exclude commodities per state, customize regional product names, and set default market prices and subsidies used when configuring entitlement rules.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="catalog-state-select" className="text-xs font-semibold text-slate-700 whitespace-nowrap">
            Configure State:
          </label>
          <select
            id="catalog-state-select"
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
          >
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Base Commodity</th>
                <th className="py-3 px-3 font-medium">Available</th>
                <th className="py-3 px-3 font-medium">State / Regional Label</th>
                <th className="py-3 px-3 font-medium">State Note / Description</th>
                <th className="py-3 px-3 font-medium text-right">Market ₹</th>
                <th className="py-3 px-3 font-medium text-right">Subsidy ₹</th>
                <th className="py-3 px-3 font-medium text-right">Order</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((product, index) => {
                const draft = getDraft(product, index);
                const key = `${selectedState}::${product.id}`;
                return (
                  <tr key={key} className="hover:bg-slate-50 align-top">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-navy-950">{product.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {product.sku} · {product.unit}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={draft.availableInState}
                          onChange={(e) =>
                            updateDraft(product, index, { availableInState: e.target.checked })
                          }
                          className="rounded border-slate-300"
                        />
                        <span className={draft.availableInState ? 'font-semibold text-civic-green-700' : 'text-slate-500'}>
                          {draft.availableInState ? 'Included' : 'Excluded'}
                        </span>
                      </label>
                    </td>
                    <td className="py-3 px-3 min-w-[180px]">
                      <input
                        type="text"
                        value={draft.localProductName}
                        onChange={(e) =>
                          updateDraft(product, index, { localProductName: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                    </td>
                    <td className="py-3 px-3 min-w-[200px]">
                      <input
                        type="text"
                        placeholder="Optional state specification"
                        value={draft.localDescription}
                        onChange={(e) =>
                          updateDraft(product, index, { localDescription: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={draft.defaultMarketPrice}
                        onChange={(e) =>
                          updateDraft(product, index, { defaultMarketPrice: e.target.value })
                        }
                        className="w-20 px-2 py-1.5 rounded border border-slate-300 text-xs font-mono text-right"
                      />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={draft.defaultSubsidyAmount}
                        onChange={(e) =>
                          updateDraft(product, index, { defaultSubsidyAmount: e.target.value })
                        }
                        className="w-20 px-2 py-1.5 rounded border border-slate-300 text-xs font-mono text-right"
                      />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min={1}
                        step="1"
                        value={draft.displayOrder}
                        onChange={(e) =>
                          updateDraft(product, index, { displayOrder: e.target.value })
                        }
                        className="w-16 px-2 py-1.5 rounded border border-slate-300 text-xs font-mono text-right"
                      />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={savingProductId === product.id}
                        onClick={async () => {
                          setSavingProductId(product.id);
                          try {
                            await apiFetch('/api/admin/state-catalogs', {
                              method: 'PUT',
                              body: JSON.stringify({
                                stateCode: selectedState,
                                productId: product.id,
                                availableInState: draft.availableInState,
                                localProductName: draft.localProductName.trim() || product.name,
                                localDescription: draft.localDescription.trim(),
                                defaultMarketPrice: Number(draft.defaultMarketPrice),
                                defaultSubsidyAmount: Number(draft.defaultSubsidyAmount),
                                displayOrder: Number(draft.displayOrder) || index + 1,
                              }),
                            });
                            onSuccess(`Saved ${selectedState} catalogue settings for ${product.name}.`);
                            await onRefresh();
                          } catch (err) {
                            onError(err instanceof Error ? err.message : 'Unable to save state catalogue item.');
                          } finally {
                            setSavingProductId(null);
                          }
                        }}
                        className="px-3 py-1.5 rounded bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-50"
                      >
                        {savingProductId === product.id ? 'Saving...' : 'Save'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No master products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 9. STATE-SPECIFIC NOTIFICATIONS & PORTAL ADVISORIES                        */
/* -------------------------------------------------------------------------- */

export const AdminNotificationsPanel: React.FC<
  ConfigPanelProps & {
    states: StateConfigRecord[];
    districts: DistrictRecord[];
    notifications: StateNotificationRecord[];
  }
> = ({ states, districts, notifications, apiFetch, onSuccess, onError, onRefresh }) => {
  const [stateFilter, setStateFilter] = useState('ALL_VIEW');
  const [targetState, setTargetState] = useState('ALL');
  const [targetDistrict, setTargetDistrict] = useState('');
  const [targetCategory, setTargetCategory] = useState('');
  const [severity, setSeverity] = useState<'info' | 'warning' | 'success'>('info');
  const [languageCode, setLanguageCode] = useState<LanguageCode>('en');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [creating, setCreating] = useState(false);

  const targetStateObj = states.find((s) => s.code === targetState);
  const availableDistricts = useMemo(
    () => (targetState === 'ALL' ? [] : districts.filter((d) => d.stateCode === targetState)),
    [districts, targetState],
  );

  const filtered = useMemo(() => {
    if (stateFilter === 'ALL_VIEW') return notifications;
    return notifications.filter((n) => n.stateCode === stateFilter || n.stateCode === 'ALL');
  }, [notifications, stateFilter]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-navy-950">
            Publish State-Specific Notification / Portal Advisory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Deliver targeted demonstration notices to beneficiaries in a specific state, district, or card category, or broadcast across all states.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setCreating(true);
            try {
              await apiFetch('/api/admin/notifications', {
                method: 'POST',
                body: JSON.stringify({
                  stateCode: targetState,
                  districtCode: targetDistrict || undefined,
                  cardCategoryCode: targetCategory || undefined,
                  severity,
                  languageCode,
                  title: title.trim(),
                  message: message.trim(),
                  active: true,
                }),
              });
              setTitle('');
              setMessage('');
              setTargetDistrict('');
              setTargetCategory('');
              onSuccess(`Published notice for ${targetState}.`);
              await onRefresh();
            } catch (err) {
              onError(err instanceof Error ? err.message : 'Unable to create notification.');
            } finally {
              setCreating(false);
            }
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Target State</label>
              <select
                value={targetState}
                onChange={(e) => {
                  setTargetState(e.target.value);
                  setTargetDistrict('');
                  setTargetCategory('');
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="ALL">All States (Central Broadcast)</option>
                {states.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Optional District</label>
              <select
                value={targetDistrict}
                disabled={targetState === 'ALL'}
                onChange={(e) => setTargetDistrict(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white disabled:bg-slate-100"
              >
                <option value="">All Districts</option>
                {availableDistricts.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Optional Category</label>
              <select
                value={targetCategory}
                disabled={targetState === 'ALL'}
                onChange={(e) => setTargetCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white disabled:bg-slate-100"
              >
                <option value="">All Card Categories</option>
                {(targetStateObj?.cardCategories || []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as 'info' | 'warning' | 'success')}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="info">Info Advisory</option>
                <option value="success">Distribution Active / Success</option>
                <option value="warning">Warning / Schedule Alert</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Language Tag</label>
              <select
                value={languageCode}
                onChange={(e) => setLanguageCode(e.target.value as LanguageCode)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {ALL_LANGUAGE_CODES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Notice Title</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                placeholder="e.g., TN Pongal Special Distribution Window"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <div className="md:col-span-2 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Message Body</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={400}
                  placeholder="Enter clear demonstration instructions for beneficiaries..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{creating ? 'Publishing...' : 'Publish Notice'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-navy-950">Configured State &amp; Central Notices</h2>
          <select
            aria-label="Filter notices by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
          >
            <option value="ALL_VIEW">All Configured Notices ({notifications.length})</option>
            <option value="ALL">Central Broadcast Only</option>
            {states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Scope</th>
                <th className="py-3 px-4 font-medium">Severity</th>
                <th className="py-3 px-4 font-medium">Title &amp; Message</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((n) => (
                <tr key={n.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono whitespace-nowrap">
                    <span className="font-bold text-navy-950">{n.stateCode}</span>
                    {n.districtCode ? ` / ${n.districtCode}` : ''}
                    {n.cardCategoryCode ? ` · ${n.cardCategoryCode}` : ''}
                  </td>
                  <td className="py-3 px-4 uppercase font-mono font-semibold">
                    <span
                      className={
                        n.severity === 'warning'
                          ? 'text-amber-700'
                          : n.severity === 'success'
                            ? 'text-civic-green-700'
                            : 'text-navy-900'
                      }
                    >
                      {n.severity}
                    </span>
                  </td>
                  <td className="py-3 px-4 max-w-xl">
                    <p className="font-semibold text-navy-950">{n.title}</p>
                    <p className="text-slate-600 mt-0.5">{n.message}</p>
                  </td>
                  <td className="py-3 px-4 font-semibold whitespace-nowrap">
                    <span className={n.active ? 'text-civic-green-700' : 'text-slate-500'}>
                      {n.active ? 'Active' : 'Paused'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiFetch(`/api/admin/notifications/${n.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ active: !n.active }),
                          });
                          onSuccess(`Notice "${n.title}" is now ${!n.active ? 'active' : 'paused'}.`);
                          await onRefresh();
                        } catch (err) {
                          onError(err instanceof Error ? err.message : 'Unable to toggle notice.');
                        }
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                    >
                      {n.active ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await apiFetch(`/api/admin/notifications/${n.id}`, { method: 'DELETE' });
                          onSuccess(`Deleted notice "${n.title}".`);
                          await onRefresh();
                        } catch (err) {
                          onError(err instanceof Error ? err.message : 'Unable to delete notice.');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No notifications match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

