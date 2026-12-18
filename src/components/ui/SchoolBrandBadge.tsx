import { useState, type ReactNode } from 'react';
import { GraduationCap } from 'lucide-react';

export function getSchoolInitials(schoolName: string): string {
  const words = schoolName
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length === 0) return 'SC';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export interface SchoolLogoAvatarProps {
  schoolName: string;
  logoUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const LOGO_SIZE_CLASSES: Record<NonNullable<SchoolLogoAvatarProps['size']>, string> = {
  xs: 'h-7 w-7 rounded-lg text-[11px]',
  sm: 'h-9 w-9 rounded-xl text-[12px]',
  md: 'h-12 w-12 rounded-2xl text-[14px]',
  lg: 'h-14 w-14 sm:h-16 sm:w-16 rounded-2xl text-[16px]',
};

/**
 * Framed school crest/logo container.
 * Uses `object-contain` on a Cycladic white surface so square shields, wide crests,
 * and transparent PNGs all render cleanly without cropping.
 */
export function SchoolLogoAvatar({
  schoolName,
  logoUrl,
  size = 'md',
  className = '',
}: SchoolLogoAvatarProps) {
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);

  const imgFailed = Boolean(logoUrl && failedLogoUrl === logoUrl);
  const showImage = Boolean(logoUrl && logoUrl.trim() && !imgFailed);
  const sizeCls = LOGO_SIZE_CLASSES[size];

  if (showImage) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden border-2 border-aegean-border bg-cycladic-white p-1 ${sizeCls} ${className}`}
        title={schoolName}
      >
        <img
          src={logoUrl!}
          alt={`${schoolName} logo`}
          className="h-full w-full object-contain"
          onError={() => setFailedLogoUrl(logoUrl ?? null)}
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 flex-col items-center justify-center border-2 border-olympus-gold-border bg-olympus-cream font-black text-aegean-navy ${sizeCls} ${className}`}
      title={schoolName}
      aria-label={`${schoolName} emblem`}
    >
      {size === 'xs' ? (
        <span>{getSchoolInitials(schoolName)}</span>
      ) : (
        <>
          <GraduationCap className={size === 'lg' ? 'h-5 w-5 text-aegean-cobalt' : 'h-4 w-4 text-aegean-cobalt'} />
          <span className="mt-0.5 leading-none tracking-tight">{getSchoolInitials(schoolName)}</span>
        </>
      )}
    </div>
  );
}

export interface SchoolCoBrandBannerProps {
  schoolName: string;
  logoUrl?: string | null;
  eyebrow?: string;
  subtitle?: string;
  rightSlot?: ReactNode;
  variant?: 'default' | 'gold';
  className?: string;
}

/**
 * Prominent co-brand strip for Parent & Teacher Portals and School Invite pages.
 * Keeps Mythiko Chorio as the primary app brand while prominently showcasing the connected school.
 */
export function SchoolCoBrandBanner({
  schoolName,
  logoUrl,
  eyebrow = 'Partner School • Σχολείο',
  subtitle,
  rightSlot,
  variant = 'default',
  className = '',
}: SchoolCoBrandBannerProps) {
  const surfaceCls =
    variant === 'gold'
      ? 'border-olympus-gold-border bg-olympus-cream'
      : 'border-aegean-border bg-cycladic-white';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 px-4 py-3 sm:px-5 sm:py-3.5 ${surfaceCls} ${className}`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <SchoolLogoAvatar schoolName={schoolName} logoUrl={logoUrl} size="md" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-aegean-cobalt">
            <GraduationCap className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{eyebrow}</span>
          </div>
          <div className="truncate text-[17px] font-black leading-tight text-aegean-navy sm:text-[19px]">
            {schoolName}
          </div>
          {subtitle ? (
            <div className="mt-0.5 truncate text-[13px] font-bold text-aegean-navy-muted">
              {subtitle}
            </div>
          ) : null}
        </div>
      </div>

      {rightSlot ? <div className="flex shrink-0 flex-wrap items-center gap-2">{rightSlot}</div> : null}
    </div>
  );
}

export interface SchoolBrandPillProps {
  schoolName: string;
  logoUrl?: string | null;
  subtitle?: string;
  className?: string;
}

/**
 * Compact co-branded pill for Child Home, Profile Switch, and Odyssey Map headers.
 * Present and recognizable alongside Mythiko Chorio without distracting young explorers.
 */
export function SchoolBrandPill({
  schoolName,
  logoUrl,
  subtitle,
  className = '',
}: SchoolBrandPillProps) {
  return (
    <div
      className={`inline-flex max-w-full items-center gap-2 rounded-full border-2 border-aegean-border bg-cycladic-white/95 py-1 pl-1.5 pr-3 ${className}`}
      title={subtitle ? `${schoolName} • ${subtitle}` : schoolName}
    >
      <SchoolLogoAvatar schoolName={schoolName} logoUrl={logoUrl} size="xs" />
      <div className="min-w-0 leading-tight">
        <div className="truncate text-[12.5px] font-black text-aegean-navy">{schoolName}</div>
        {subtitle ? (
          <div className="truncate text-[10.5px] font-bold text-aegean-navy-muted">{subtitle}</div>
        ) : null}
      </div>
    </div>
  );
}
