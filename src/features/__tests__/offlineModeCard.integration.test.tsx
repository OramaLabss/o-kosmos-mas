// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OfflineModeCard } from '../parent-portal/OfflineModeCard';
import { clearOfflineProgressQueue, enqueueOfflineProgress } from '../../services/offlineProgressQueue';

vi.mock('../../services/supabase/familyAndProgressService', () => ({
  syncQueuedOfflineProgress: vi.fn<() => Promise<{ flushed: number; remaining: number }>>(
    async () => ({ flushed: 0, remaining: 0 }),
  ),
}));

function installMockCaches() {
  const stores = new Map<string, Map<string, Response>>();
  Object.defineProperty(window, 'caches', {
    configurable: true,
    value: {
      open: vi.fn<(name: string) => Promise<Cache>>(async (name) => {
        if (!stores.has(name)) stores.set(name, new Map());
        const bucket = stores.get(name)!;
        return {
          put: vi.fn<(req: RequestInfo | URL, res: Response) => Promise<void>>(async (req, res) => {
            bucket.set(String(req), res);
          }),
          match: vi.fn<(req: RequestInfo | URL) => Promise<Response | undefined>>(async (req) => {
            return bucket.get(String(req));
          }),
        } as unknown as Cache;
      }),
      keys: vi.fn<() => Promise<string[]>>(async () => Array.from(stores.keys())),
      delete: vi.fn<(name: string) => Promise<boolean>>(async (name) => stores.delete(name)),
    },
  });
  return stores;
}

describe('OfflineModeCard Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearOfflineProgressQueue();
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    installMockCaches();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.startsWith('/offline-manifest.json')) {
        return new Response(
          JSON.stringify({
            version: 'v10-offline',
            builtAt: '2026-12-26T21:00:00.000Z',
            totalBytes: 21_000_000,
            assets: ['/', '/assets/index.js', '/audio/el/words/gata.mp3'],
          }),
          { status: 200 },
        );
      }
      return new Response('ok', { status: 200 });
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('defaults to Off, downloads offline pack when toggled ON, and clears pack when disabled', async () => {
    render(<OfflineModeCard />);

    expect(screen.getByText('Off (Default)')).toBeTruthy();

    const toggle = screen.getByRole('switch', { name: 'Enable Offline Play Mode' });
    fireEvent.click(toggle);

    await waitFor(() => {
      expect(screen.getByText(/Ready Offline • 20\.0 MB/)).toBeTruthy();
    });
    expect(screen.getByText(/3 files cached/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clear Offline Pack/i }));

    await waitFor(() => {
      expect(screen.getByText('Off (Default)')).toBeTruthy();
    });
  });

  it('displays pending offline scores and syncs & checks updates on button click', async () => {
    enqueueOfflineProgress({
      kind: 'level_completion',
      payload: {
        childId: '11111111-1111-4111-8111-111111111111',
        levelId: 'level-1',
        islandId: 'harbor',
        starsEarned: 3,
        newStarBalance: 12,
      },
    });

    render(<OfflineModeCard />);
    fireEvent.click(screen.getByRole('switch', { name: 'Enable Offline Play Mode' }));

    await waitFor(() => {
      expect(screen.getByText(/1 offline score waiting to sync/)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Sync & Check Updates/i }));

    await waitFor(() => {
      expect(screen.queryByText(/1 offline score waiting to sync/)).toBeNull();
    });
  });
});
