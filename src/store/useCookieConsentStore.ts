import { create } from 'zustand';

export type CookieConsentChoice = 'unset' | 'essential' | 'all';

const CONSENT_STORAGE_KEY = 'mythiko-cookie-consent-v1';
const POLICY_VERSION = 'v1.0';

interface StoredCookieConsent {
  choice: Exclude<CookieConsentChoice, 'unset'>;
  updatedAt: string;
  policyVersion: string;
}

function loadStoredConsent(): { choice: CookieConsentChoice; updatedAt: string | null } {
  if (typeof window === 'undefined') return { choice: 'unset', updatedAt: null };
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return { choice: 'unset', updatedAt: null };
    const parsed = JSON.parse(raw) as Partial<StoredCookieConsent> | null;
    if (parsed && typeof parsed === 'object' && (parsed.choice === 'essential' || parsed.choice === 'all')) {
      const updatedAt =
        typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim().length > 0
          ? parsed.updatedAt
          : null;
      return { choice: parsed.choice, updatedAt };
    }
    return { choice: 'unset', updatedAt: null };
  } catch {
    return { choice: 'unset', updatedAt: null };
  }
}

function persistConsent(choice: Exclude<CookieConsentChoice, 'unset'>): string {
  const updatedAt = new Date().toISOString();
  if (typeof window !== 'undefined') {
    try {
      const payload: StoredCookieConsent = { choice, updatedAt, policyVersion: POLICY_VERSION };
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage limits in private mode
    }
  }
  return updatedAt;
}

export interface CookieConsentState {
  choice: CookieConsentChoice;
  updatedAt: string | null;
  policyVersion: string;
  acceptAll: () => void;
  acceptEssentialOnly: () => void;
  setConsentChoice: (choice: Exclude<CookieConsentChoice, 'unset'>) => void;
  resetConsentForTests: () => void;
}

const initial = loadStoredConsent();

export const useCookieConsentStore = create<CookieConsentState>((set) => ({
  choice: initial.choice,
  updatedAt: initial.updatedAt,
  policyVersion: POLICY_VERSION,

  acceptAll: () => {
    const updatedAt = persistConsent('all');
    set({ choice: 'all', updatedAt });
  },

  acceptEssentialOnly: () => {
    const updatedAt = persistConsent('essential');
    set({ choice: 'essential', updatedAt });
  },

  setConsentChoice: (choice) => {
    if (choice !== 'essential' && choice !== 'all') return;
    const updatedAt = persistConsent(choice);
    set({ choice, updatedAt });
  },

  resetConsentForTests: () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(CONSENT_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
    set({ choice: 'unset', updatedAt: null });
  },
}));
