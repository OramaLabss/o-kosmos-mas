import { useState } from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import { MythBadge, MythButton, MythCard } from '../../components/ui/MythPrimitives';
import { adminUpdateErrorStatus, type AdminAppErrorLog } from '../../services/platformAdmin';
import { showToast } from '../../store/useToastStore';

interface ErrorMonitorTabProps {
  appErrors: readonly AdminAppErrorLog[];
  openErrorCount: number;
  onRefresh: () => Promise<void>;
}

export function ErrorMonitorTab({
  appErrors,
  openErrorCount,
  onRefresh,
}: ErrorMonitorTabProps) {
  const [errorStatusFilter, setErrorStatusFilter] = useState<'all' | 'open' | 'resolved'>('open');
  const [updatingErrorId, setUpdatingErrorId] = useState<string | null>(null);

  const visibleErrors = appErrors.filter(
    (e) => errorStatusFilter === 'all' || e.status === errorStatusFilter,
  );

  const handleUpdateStatus = async (errorId: string, nextStatus: 'open' | 'resolved') => {
    setUpdatingErrorId(errorId);
    try {
      const res = await adminUpdateErrorStatus(errorId, nextStatus);
      if (!res.ok) {
        showToast({
          message: nextStatus === 'resolved' ? 'Could not resolve error' : 'Could not reopen error',
          subMessage: res.error,
          tone: 'danger',
        });
        return;
      }
      await onRefresh();
    } catch (err) {
      showToast({
        message: nextStatus === 'resolved' ? 'Could not resolve error' : 'Could not reopen error',
        subMessage: err instanceof Error ? err.message : undefined,
        tone: 'danger',
      });
    } finally {
      setUpdatingErrorId(null);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-aegean-navy">
            Captured Production Errors ({openErrorCount} open)
          </h2>
          <p className="text-xs font-bold text-aegean-navy-muted">
            Automatically recorded from client &amp; database failures with user context, route, and exact error code.
          </p>
        </div>
        <div className="inline-flex rounded-xl border-2 border-aegean-border bg-cycladic-white p-1">
          {(['open', 'resolved', 'all'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setErrorStatusFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-black capitalize ${
                errorStatusFilter === f
                  ? 'bg-aegean-cobalt text-cycladic-white'
                  : 'text-aegean-navy-muted'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {visibleErrors.length === 0 ? (
        <MythCard interactive={false} className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-olive-green" />
          <p className="mt-2 text-base font-black text-aegean-navy">
            No {errorStatusFilter === 'all' ? '' : `${errorStatusFilter} `}errors logged
          </p>
          <p className="mt-1 text-sm font-bold text-aegean-navy-muted">
            Any future app or database failures will show up here automatically.
          </p>
        </MythCard>
      ) : (
        visibleErrors.map((errItem) => (
          <MythCard key={errItem.id} interactive={false} className="flex flex-col gap-3 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <MythBadge tone={errItem.status === 'resolved' ? 'olive' : 'gold'}>
                    {errItem.status.toUpperCase()}
                  </MythBadge>
                  <span className="font-mono text-sm font-black text-aegean-navy">
                    {errItem.action}
                  </span>
                  {errItem.errorCode ? (
                    <span className="rounded-md bg-[#FEF2F2] px-2 py-0.5 font-mono text-xs font-black text-danger">
                      {errItem.errorCode}
                    </span>
                  ) : null}
                  {errItem.route ? (
                    <span className="text-xs font-extrabold text-aegean-cobalt">
                      {errItem.route}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 break-words rounded-xl border border-danger/30 bg-[#FEF2F2] px-3 py-2 font-mono text-xs font-bold text-danger">
                  {errItem.errorMessage}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-aegean-navy-muted">
                  <span>
                    User:{' '}
                    <strong className="text-aegean-navy">
                      {errItem.userEmail || 'Anonymous'}
                    </strong>
                    {errItem.userRole ? ` (${errItem.userRole})` : ''}
                  </span>
                  {(() => {
                    const ver =
                      errItem.appVersion ||
                      (typeof errItem.context?.appVersion === 'string'
                        ? errItem.context.appVersion
                        : null);
                    return ver ? (
                      <span className="rounded-md bg-aegean-mist px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-aegean-navy">
                        Build: {ver}
                      </span>
                    ) : null;
                  })()}
                  {typeof errItem.context?.displayMode === 'string' ? (
                    <span className="rounded-md bg-olympus-cream px-1.5 py-0.5 text-[11px] font-extrabold text-aegean-navy">
                      {errItem.context.displayMode === 'standalone' ? 'PWA Standalone' : 'Browser'}
                    </span>
                  ) : null}
                  <span>{new Date(errItem.createdAt).toLocaleString('en-GB')}</span>
                </div>
                {errItem.context && Object.keys(errItem.context).length > 0 ? (
                  <p className="mt-1.5 break-all rounded-lg bg-aegean-mist/70 px-2.5 py-1.5 font-mono text-[11px] font-bold text-aegean-navy-muted">
                    Context: {JSON.stringify(errItem.context)}
                  </p>
                ) : null}
              </div>

              <div className="flex shrink-0 gap-2">
                {errItem.status !== 'resolved' ? (
                  <MythButton
                    variant="olive"
                    size="sm"
                    disabled={updatingErrorId === errItem.id}
                    icon={<Check className="h-3.5 w-3.5" />}
                    onClick={() => void handleUpdateStatus(errItem.id, 'resolved')}
                  >
                    Resolve
                  </MythButton>
                ) : (
                  <MythButton
                    variant="white"
                    size="sm"
                    disabled={updatingErrorId === errItem.id}
                    onClick={() => void handleUpdateStatus(errItem.id, 'open')}
                  >
                    Reopen
                  </MythButton>
                )}
              </div>
            </div>
          </MythCard>
        ))
      )}
    </section>
  );
}
