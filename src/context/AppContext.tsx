import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  BeneficiaryRecord,
  CentralConfigRecord,
  DistrictRecord,
  EntitlementRuleRecord,
  LanguageCode,
  LanguageConfigRecord,
  ProductRecord,
  StateConfigRecord,
  StateNotificationRecord,
  StateProductCatalogRecord,
  TransactionRecord,
  UserRole,
} from '../../shared/types.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';

export type AppPage =
  | 'home'
  | 'register'
  | 'login'
  | 'verify-identity'
  | 'dashboard'
  | 'catalogue'
  | 'cart'
  | 'payment'
  | 'confirmation'
  | 'verify-receipt'
  | 'history'
  | 'support'
  | 'proposal-docs'
  | 'admin';

export interface AuthUserSummary {
  id: string;
  username: string;
  mobileMasked: string;
  fullName: string;
  role: UserRole;
}

export interface CartSelectionItem {
  productId: string;
  quantity: number;
}

interface AppContextValue {
  route: AppPage;
  routeParams: Record<string, string>;
  navigate: (page: AppPage, params?: Record<string, string>, sectionId?: string) => void;
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: (typeof TRANSLATIONS)['en'];
  largeText: boolean;
  setLargeText: (v: boolean) => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;

  // Auth state (token kept strictly in React memory)
  token: string | null;
  user: AuthUserSummary | null;
  beneficiary: BeneficiaryRecord | null;
  setSession: (token: string, user: AuthUserSummary, beneficiary: BeneficiaryRecord | null) => void;
  updateBeneficiary: (beneficiary: BeneficiaryRecord) => void;
  logout: () => void;

  // Public multi-state configuration
  billingMonth: string;
  centralConfig: CentralConfigRecord | null;
  languageConfigs: LanguageConfigRecord[];
  states: StateConfigRecord[];
  districts: DistrictRecord[];
  products: ProductRecord[];
  stateCatalogs: StateProductCatalogRecord[];
  entitlementRules: EntitlementRuleRecord[];
  stateNotifications: StateNotificationRecord[];
  refreshConfig: () => Promise<void>;

  // Cart & active transaction
  cart: CartSelectionItem[];
  setItemQuantity: (productId: string, quantity: number) => void;
  removeCartItem: (productId: string) => void;
  clearCart: () => void;
  lastTransaction: TransactionRecord | null;
  setLastTransaction: (tx: TransactionRecord | null) => void;

  // Authenticated fetch wrapper
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
}

const AppContext = createContext<AppContextValue | null>(null);

function parseHashRoute(): { page: AppPage; params: Record<string, string> } {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const validPages: AppPage[] = [
    'home',
    'register',
    'login',
    'verify-identity',
    'dashboard',
    'catalogue',
    'cart',
    'payment',
    'confirmation',
    'verify-receipt',
    'history',
    'support',
    'proposal-docs',
    'admin',
  ];
  const page = validPages.includes(pathPart as AppPage) ? (pathPart as AppPage) : 'home';
  const params: Record<string, string> = {};
  if (queryPart) {
    const search = new URLSearchParams(queryPart);
    search.forEach((value, key) => {
      params[key] = value;
    });
  }
  return { page, params };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = parseHashRoute();
  const [route, setRoute] = useState<AppPage>(initial.page);
  const [routeParams, setRouteParams] = useState<Record<string, string>>(initial.params);
  const [lang, setLang] = useState<LanguageCode>('en');
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [beneficiary, setBeneficiary] = useState<BeneficiaryRecord | null>(null);

  const [billingMonth, setBillingMonth] = useState('2026-12');
  const [centralConfig, setCentralConfig] = useState<CentralConfigRecord | null>(null);
  const [languageConfigs, setLanguageConfigs] = useState<LanguageConfigRecord[]>([]);
  const [states, setStates] = useState<StateConfigRecord[]>([]);
  const [districts, setDistricts] = useState<DistrictRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [stateCatalogs, setStateCatalogs] = useState<StateProductCatalogRecord[]>([]);
  const [entitlementRules, setEntitlementRules] = useState<EntitlementRuleRecord[]>([]);
  const [stateNotifications, setStateNotifications] = useState<StateNotificationRecord[]>([]);

  const [cart, setCart] = useState<CartSelectionItem[]>([]);
  const [lastTransaction, setLastTransaction] = useState<TransactionRecord | null>(null);

  const navigate = useCallback((page: AppPage, params?: Record<string, string>, sectionId?: string) => {
    const query = params && Object.keys(params).length > 0 ? `?${new URLSearchParams(params).toString()}` : '';
    window.location.hash = `#/${page}${query}`;
    setRoute(page);
    setRouteParams(params || {});
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.page);
      setRouteParams(parsed.params);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const apiFetch = useCallback(
    async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers);
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token],
  );

  const refreshConfig = useCallback(async () => {
    try {
      const data = await fetch('/api/config/states').then((r) => r.json());
      if (data.billingMonth) setBillingMonth(data.billingMonth);
      if (data.centralConfig) setCentralConfig(data.centralConfig);
      if (Array.isArray(data.languageConfigs)) setLanguageConfigs(data.languageConfigs);
      if (Array.isArray(data.states)) setStates(data.states);
      if (Array.isArray(data.districts)) setDistricts(data.districts);
      if (Array.isArray(data.products)) setProducts(data.products);
      if (Array.isArray(data.stateCatalogs)) setStateCatalogs(data.stateCatalogs);
      if (Array.isArray(data.entitlementRules)) setEntitlementRules(data.entitlementRules);
      if (Array.isArray(data.stateNotifications)) setStateNotifications(data.stateNotifications);
    } catch {
      // Initial config load retry handled on mount
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
  }, [refreshConfig]);

  useEffect(() => {
    if (languageConfigs.length === 0) return;
    const current = languageConfigs.find((l) => l.code === lang);
    if (current && !current.enabledGlobally) {
      setLang('en');
    }
  }, [languageConfigs, lang]);

  useEffect(() => {
    document.documentElement.style.fontSize = largeText ? '18px' : '';
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [largeText, lang]);

  const setSession = useCallback(
    (newToken: string, newUser: AuthUserSummary, newBeneficiary: BeneficiaryRecord | null) => {
      setToken(newToken);
      setUser(newUser);
      setBeneficiary(newBeneficiary);
    },
    [],
  );

  const updateBeneficiary = useCallback((updated: BeneficiaryRecord) => {
    setBeneficiary(updated);
  }, []);

  const logout = useCallback(() => {
    if (token) {
      void fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
    setToken(null);
    setUser(null);
    setBeneficiary(null);
    setCart([]);
    setLastTransaction(null);
    navigate('home');
  }, [token, navigate]);

  const setItemQuantity = useCallback((productId: string, quantity: number) => {
    setCart((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.productId !== productId);
      }
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) => (i.productId === productId ? { ...i, quantity } : i));
      }
      return [...prev, { productId, quantity }];
    });
  }, []);

  const removeCartItem = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  return (
    <AppContext.Provider
      value={{
        route,
        routeParams,
        navigate,
        lang,
        setLang,
        t: TRANSLATIONS[lang] || TRANSLATIONS.en,
        largeText,
        setLargeText,
        highContrast,
        setHighContrast,
        token,
        user,
        beneficiary,
        setSession,
        updateBeneficiary,
        logout,
        billingMonth,
        centralConfig,
        languageConfigs,
        states,
        districts,
        products,
        stateCatalogs,
        entitlementRules,
        stateNotifications,
        refreshConfig,
        cart,
        setItemQuantity,
        removeCartItem,
        clearCart,
        lastTransaction,
        setLastTransaction,
        apiFetch,
      }}
    >
      <div className={`${largeText ? 'text-[17px]' : ''} ${highContrast ? 'contrast-125' : ''}`}>
        {children}
      </div>
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
