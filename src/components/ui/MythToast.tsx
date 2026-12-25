import { AlertCircle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { showToast, useToastStore, type MythToastTone } from '../../store/useToastStore';

export { showToast };

const TONE_STYLES: Record<
  MythToastTone,
  { box: string; icon: typeof CheckCircle2; subColor: string }
> = {
  olive: {
    box: 'bg-olive-green text-cycladic-white border-olive-dark shadow-[0_5px_0_#0D4221,0_14px_28px_rgba(11,37,69,0.28)]',
    icon: CheckCircle2,
    subColor: 'text-olive-tint',
  },
  cobalt: {
    box: 'bg-aegean-cobalt text-cycladic-white border-aegean-cobalt-dark shadow-[0_5px_0_#072F63,0_14px_28px_rgba(11,37,69,0.28)]',
    icon: Info,
    subColor: 'text-[#DBEAFE]',
  },
  gold: {
    box: 'bg-olympus-gold text-aegean-navy border-olympus-gold-border shadow-[0_5px_0_#B45309,0_14px_28px_rgba(11,37,69,0.25)]',
    icon: Sparkles,
    subColor: 'text-aegean-navy',
  },
  danger: {
    box: 'bg-danger text-cycladic-white border-danger-dark shadow-[0_5px_0_#7F1D1D,0_14px_28px_rgba(11,37,69,0.28)]',
    icon: AlertCircle,
    subColor: 'text-red-100',
  },
};

/**
 * Global floating top notification overlay.
 * Mounted once at the app root — NEVER shifts layout or pushes content down.
 */
export function MythToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismissToast = useToastStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-[70] flex flex-col items-center gap-2.5 px-4"
    >
      {toasts.map((toast) => {
        const style = TONE_STYLES[toast.tone];
        const Icon = style.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={`myth-toast-enter pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-[18px] border-2 px-4 py-3 ${style.box}`}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1 leading-snug">
              <div className="text-[15px] font-black">{toast.message}</div>
              {toast.subMessage ? (
                <div className={`text-[13px] font-bold opacity-95 ${style.subColor}`}>
                  {toast.subMessage}
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black/15 transition-colors hover:bg-black/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
