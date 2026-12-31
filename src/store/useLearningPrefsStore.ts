import { create } from 'zustand';

const PHONETIC_HINTS_STORAGE_KEY = 'mythiko-show-phonetic-hints-v1';

function loadShowPhoneticHints(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PHONETIC_HINTS_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function persistShowPhoneticHints(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PHONETIC_HINTS_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage limits in private mode
  }
}

export interface LearningPrefsState {
  showPhoneticHints: boolean;
  setShowPhoneticHints: (enabled: boolean) => void;
  toggleShowPhoneticHints: () => void;
  resetLearningPrefsForTests: () => void;
}

export const useLearningPrefsStore = create<LearningPrefsState>((set, get) => ({
  showPhoneticHints: loadShowPhoneticHints(),

  setShowPhoneticHints: (enabled) => {
    persistShowPhoneticHints(enabled);
    set({ showPhoneticHints: enabled });
  },

  toggleShowPhoneticHints: () => {
    const next = !get().showPhoneticHints;
    persistShowPhoneticHints(next);
    set({ showPhoneticHints: next });
  },

  resetLearningPrefsForTests: () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(PHONETIC_HINTS_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
    set({ showPhoneticHints: false });
  },
}));
