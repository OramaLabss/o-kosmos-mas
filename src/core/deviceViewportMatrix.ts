export type DevicePlatformGroup = 'apple_foldable' | 'android_uk_eu';

export type DeviceFormFactor =
  | 'compact_phone'
  | 'standard_phone'
  | 'large_phone'
  | 'foldable_cover'
  | 'foldable_unfolded';

export interface DeviceViewportProfile {
  id: string;
  name: string;
  group: DevicePlatformGroup;
  formFactor: DeviceFormFactor;
  /** Physical CSS viewport width in px */
  hardwareWidth: number;
  /** Physical CSS viewport height in px */
  hardwareHeight: number;
  /** Realistic mobile browser usable width in CSS px */
  usableWidth: number;
  /** Realistic mobile browser usable height in CSS px (after Safari/Chrome URL & tab bars) */
  usableHeight: number;
  /** Browser chrome overhead in CSS px (hardwareHeight - usableHeight) */
  browserChromePx: number;
  notes: string;
}

/**
 * Maximum share of usable viewport height that navigation/header/HUD chrome
 * may occupy on gameplay screens (22%), guaranteeing >= 78% for content & game actions.
 */
export const MAX_CHROME_HEIGHT_RATIO = 0.22;

/**
 * Minimum share of usable viewport height reserved for gameplay content & actions (78%).
 */
export const MIN_CONTENT_HEIGHT_RATIO = 1 - MAX_CHROME_HEIGHT_RATIO;

/**
 * 10-Device Mobile & Foldable UX Audit Matrix for Mythiko Chorio:
 * 5 Apple / Foldable devices + 5 Popular UK & EU Android phones.
 */
export const DEVICE_VIEWPORT_MATRIX: readonly DeviceViewportProfile[] = [
  // === Apple & Foldables (5) ===
  {
    id: 'iphone-duo-external',
    name: 'iPhone Duo (External / Cover)',
    group: 'apple_foldable',
    formFactor: 'foldable_cover',
    hardwareWidth: 360,
    hardwareHeight: 780,
    usableWidth: 360,
    usableHeight: 640,
    browserChromePx: 140,
    notes: 'Compact narrow cover display; tightest portrait height budget in Safari.',
  },
  {
    id: 'iphone-duo-internal',
    name: 'iPhone Duo (Internal / Unfolded)',
    group: 'apple_foldable',
    formFactor: 'foldable_unfolded',
    hardwareWidth: 768,
    hardwareHeight: 840,
    usableWidth: 768,
    usableHeight: 720,
    browserChromePx: 120,
    notes: 'Wide square-ish unfolded foldable; ideal for 2-column book spread & split HUD.',
  },
  {
    id: 'iphone-13',
    name: 'iPhone 13',
    group: 'apple_foldable',
    formFactor: 'standard_phone',
    hardwareWidth: 390,
    hardwareHeight: 844,
    usableWidth: 390,
    usableHeight: 664,
    browserChromePx: 180,
    notes: 'Most common iOS baseline; Safari top & bottom bars remove ~180px.',
  },
  {
    id: 'iphone-17-pro',
    name: 'iPhone 17 Pro',
    group: 'apple_foldable',
    formFactor: 'standard_phone',
    hardwareWidth: 402,
    hardwareHeight: 874,
    usableWidth: 402,
    usableHeight: 694,
    browserChromePx: 180,
    notes: 'Modern Pro iOS viewport with Dynamic Island & Safari chrome.',
  },
  {
    id: 'iphone-17-pro-max',
    name: 'iPhone 17 Pro Max',
    group: 'apple_foldable',
    formFactor: 'large_phone',
    hardwareWidth: 440,
    hardwareHeight: 956,
    usableWidth: 440,
    usableHeight: 776,
    browserChromePx: 180,
    notes: 'Large flagship iOS viewport.',
  },

  // === Popular UK & EU Android Phones of Varying Sizes (5) ===
  {
    id: 'galaxy-s25',
    name: 'Samsung Galaxy S24 / S25',
    group: 'android_uk_eu',
    formFactor: 'compact_phone',
    hardwareWidth: 360,
    hardwareHeight: 780,
    usableWidth: 360,
    usableHeight: 640,
    browserChromePx: 140,
    notes: 'Compact Android flagship; matches tightest 360x640 usable viewport.',
  },
  {
    id: 'galaxy-a55',
    name: 'Samsung Galaxy A55',
    group: 'android_uk_eu',
    formFactor: 'standard_phone',
    hardwareWidth: 384,
    hardwareHeight: 832,
    usableWidth: 384,
    usableHeight: 682,
    browserChromePx: 150,
    notes: 'UK/EU #1 mid-range Android handset.',
  },
  {
    id: 'redmi-note-14',
    name: 'Xiaomi Redmi Note 13 / 14',
    group: 'android_uk_eu',
    formFactor: 'standard_phone',
    hardwareWidth: 393,
    hardwareHeight: 873,
    usableWidth: 393,
    usableHeight: 713,
    browserChromePx: 160,
    notes: 'Popular EU mid-range Android phone.',
  },
  {
    id: 'pixel-9',
    name: 'Google Pixel 9',
    group: 'android_uk_eu',
    formFactor: 'standard_phone',
    hardwareWidth: 412,
    hardwareHeight: 915,
    usableWidth: 412,
    usableHeight: 755,
    browserChromePx: 160,
    notes: 'UK/EU mid-flagship Android reference device.',
  },
  {
    id: 'galaxy-s25-ultra',
    name: 'Samsung Galaxy S24 / S25 Ultra',
    group: 'android_uk_eu',
    formFactor: 'large_phone',
    hardwareWidth: 448,
    hardwareHeight: 998,
    usableWidth: 448,
    usableHeight: 838,
    browserChromePx: 160,
    notes: 'Large Android flagship viewport.',
  },
] as const;

export const APPLE_FOLDABLE_DEVICES = DEVICE_VIEWPORT_MATRIX.filter(
  (d) => d.group === 'apple_foldable',
);

export const ANDROID_UK_EU_DEVICES = DEVICE_VIEWPORT_MATRIX.filter(
  (d) => d.group === 'android_uk_eu',
);

export function getDeviceViewportById(id: string): DeviceViewportProfile | undefined {
  return DEVICE_VIEWPORT_MATRIX.find((device) => device.id === id);
}

/**
 * Returns true when the viewport is a compact mobile phone (width < 640px)
 * or a short-height screen (height < 700px) where chrome must be aggressively minimized.
 */
export function isCompactViewport(w: number, h: number): boolean {
  return w < 640 || h < 700;
}

/**
 * Returns true for wide, near-square unfolded foldable viewports (such as iPhone Duo Internal 768x720)
 * where 2-column side-by-side layouts fit cleanly without scrolling.
 */
export function isFoldableUnfoldedViewport(w: number, h: number): boolean {
  if (w < 680 || w > 1024 || h < 640 || h > 960) {
    return false;
  }
  const aspectRatio = Math.max(w, h) / Math.min(w, h);
  return aspectRatio <= 1.35;
}

/**
 * Computes the maximum combined vertical pixel budget for navigation/headers/HUD chrome
 * on gameplay screens (22% of usable viewport height), ensuring >= 78% remains for content & actions.
 */
export function estimateChromeBudgetPx(usableHeight: number): number {
  if (!Number.isFinite(usableHeight) || usableHeight <= 0) {
    return 0;
  }
  return Math.floor(usableHeight * MAX_CHROME_HEIGHT_RATIO);
}
