import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { loadModuleWithRetry } from '../../core/routePrefetch';
import { isStaleBundleError } from '../appVersionService';

const ROOT_DIR = path.resolve(process.cwd());

describe('PWA caching & resilient lazy-import contract', () => {
  it('never precaches JS/CSS bundles or caches HTML navigations in Workbox', () => {
    const viteConfig = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');

    // Workbox must only precache static visual/font assets — never hashed .js/.css bundles
    expect(viteConfig).toContain("globPatterns: ['**/*.{svg,png,webp,woff2}']");
    expect(viteConfig).not.toContain('mythiko-kid-pages-v1');
    expect(viteConfig).not.toContain('mythiko-info-pages-v1');

    // Native ES module imports without Vite runtime preload polyfill trap on iOS Safari PWA
    expect(viteConfig).toContain('polyfill: false');

    // /version.json must always be fetched live (never cached)
    expect(viteConfig).toContain("url.pathname === '/version.json'");
    expect(viteConfig).toContain("handler: 'NetworkOnly'");

    const headersFile = fs.readFileSync(path.join(ROOT_DIR, 'public/_headers'), 'utf8');
    expect(headersFile).toContain('/version.json');
    expect(headersFile).toContain('no-store');
  });

  it('recovers via loadModuleWithRetry on transient first-attempt import failure', async () => {
    const FakeComponent = () => null;
    const loader = vi
      .fn<() => Promise<{ default: typeof FakeComponent }>>()
      .mockRejectedValueOnce(new Error('Transient iOS PWA wake-up error'))
      .mockResolvedValueOnce({ default: FakeComponent });

    const mod = await loadModuleWithRetry(loader, 0);
    expect(loader).toHaveBeenCalledTimes(2);
    expect(mod.default).toBe(FakeComponent);
  });

  it('throws a recognizable stale-module error if a loader resolves to undefined/empty', async () => {
    const badLoader = vi
      .fn<() => Promise<{ default: () => null }>>()
      .mockResolvedValue(undefined as unknown as { default: () => null });

    await expect(loadModuleWithRetry(badLoader, 0)).rejects.toThrow(
      /Failed to fetch dynamically imported module/i,
    );
    expect(badLoader).toHaveBeenCalledTimes(2);

    let caughtError: unknown = null;
    try {
      await loadModuleWithRetry(badLoader, 0);
    } catch (err) {
      caughtError = err;
    }
    expect(isStaleBundleError(caughtError)).toBe(true);
  });
});
