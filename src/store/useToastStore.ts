import { create } from 'zustand';

export type MythToastTone = 'olive' | 'cobalt' | 'gold' | 'danger';

export interface MythToastItem {
  id: string;
  message: string;
  subMessage?: string;
  tone: MythToastTone;
}

interface ToastStoreState {
  toasts: MythToastItem[];
  showToast: (input: {
    message: string;
    subMessage?: string;
    tone?: MythToastTone;
    durationMs?: number;
  }) => void;
  dismissToast: (id: string) => void;
}

export const useToastStore = create<ToastStoreState>((set) => ({
  toasts: [],
  showToast: (input) => {
    if (!input || typeof input.message !== 'string' || !input.message.trim()) return;
    const { message, subMessage, tone = 'olive', durationMs = 3200 } = input;
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({
      toasts: [...s.toasts.slice(-2), { id, message, subMessage, tone }],
    }));
    if (Number.isFinite(durationMs) && durationMs > 0) {
      globalThis.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, durationMs);
    }
  },
  dismissToast: (id) =>
    set((s) => ({
      toasts: s.toasts.filter((t) => t.id !== id),
    })),
}));

export function showToast(input: {
  message: string;
  subMessage?: string;
  tone?: MythToastTone;
  durationMs?: number;
}): void {
  useToastStore.getState().showToast(input);
}
