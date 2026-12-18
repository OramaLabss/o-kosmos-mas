import { useEffect, type ReactNode } from 'react';

export function MythModal({
  open,
  onClose,
  ariaLabelledBy,
  maxWidthClass = 'max-w-md',
  panelClassName = '',
  children,
}: {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  maxWidthClass?: string;
  panelClassName?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="myth-modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-aegean-navy/55 p-4 backdrop-blur-md sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`myth-modal-panel myth-panel-static max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] p-6 shadow-2xl sm:rounded-[28px] ${maxWidthClass} ${panelClassName}`}
      >
        {children}
      </div>
    </div>
  );
}
