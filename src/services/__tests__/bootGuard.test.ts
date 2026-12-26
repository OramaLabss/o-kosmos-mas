// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const BOOT_GUARD_PATH = resolve(process.cwd(), 'public/boot-guard.js');
const HEADERS_PATH = resolve(process.cwd(), 'public/_headers');

function runBootGuardScript(): void {
  const source = readFileSync(BOOT_GUARD_PATH, 'utf8');
  // Execute the IIFE in the current jsdom window
  const fn = new Function(source);
  fn();
}

describe('iOS PWA boot-guard and HTML no-store headers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="root"></div>';
    window.sessionStorage.clear();
    delete (window as Window & { __MYTHIKO_BOOTED__?: boolean }).__MYTHIKO_BOOTED__;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('sets Cache-Control: no-store on HTML entry points, service worker, and boot-guard in public/_headers', () => {
    const headers = readFileSync(HEADERS_PATH, 'utf8');
    expect(headers).toContain('/\n  Cache-Control: no-store, no-cache, must-revalidate');
    expect(headers).toContain('/index.html\n  Cache-Control: no-store, no-cache, must-revalidate');
    expect(headers).toContain('/sw.js\n  Cache-Control: no-store, no-cache, must-revalidate');
    expect(headers).toContain('/boot-guard.js\n  Cache-Control: no-store, no-cache, must-revalidate');
    expect(headers).toContain('/assets/*\n  Cache-Control: public, max-age=31536000, immutable');
  });

  it('does nothing when React marks __MYTHIKO_BOOTED__ = true before timeout', () => {
    (window as Window & { __MYTHIKO_BOOTED__?: boolean }).__MYTHIKO_BOOTED__ = true;
    runBootGuardScript();
    vi.advanceTimersByTime(5000);

    expect(window.sessionStorage.getItem('mythiko_boot_recovery_ts')).toBeNull();
    expect(document.getElementById('root')?.children.length).toBe(0);
  });

  it('auto-clears caches and records recovery attempt on first boot failure (stale cached index.html)', async () => {
    const deleteSpy = vi.fn<(k: string) => Promise<boolean>>(async () => true);
    Object.defineProperty(window, 'caches', {
      configurable: true,
      value: {
        keys: vi.fn<() => Promise<string[]>>(async () => ['workbox-precache-v2']),
        delete: deleteSpy,
      },
    });

    runBootGuardScript();
    vi.advanceTimersByTime(4100);
    await Promise.resolve();
    await Promise.resolve();

    expect(window.sessionStorage.getItem('mythiko_boot_recovery_ts')).not.toBeNull();
    expect(deleteSpy).toHaveBeenCalledWith('workbox-precache-v2');
  });

  it('renders friendly recovery card instead of looping when recovery already ran within 60s', () => {
    window.sessionStorage.setItem('mythiko_boot_recovery_ts', String(Date.now()));
    runBootGuardScript();
    vi.advanceTimersByTime(4100);

    const rootText = document.getElementById('root')?.textContent ?? '';
    expect(rootText).toContain('Load the latest version');
    expect(rootText).toContain('Refresh & Load Latest Version');
  });
});
