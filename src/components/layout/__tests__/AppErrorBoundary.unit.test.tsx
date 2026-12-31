// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ErrorInfo } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppVersionCheckResult } from '../../../services/appVersionService';

const reportAppErrorMock = vi.fn<(payload: unknown) => void>();
const clearCachesAndRestartMock = vi.fn<() => Promise<void>>();
const checkForAppUpdateMock = vi.fn<() => Promise<AppVersionCheckResult>>();
const isStaleBundleErrorMock = vi.fn<(error: unknown) => boolean>();

vi.mock('../../../services/errorReporter', () => ({
  reportAppError: (payload: unknown) => reportAppErrorMock(payload),
}));

vi.mock('../../../services/appVersionService', () => ({
  checkForAppUpdate: () => checkForAppUpdateMock(),
  clearCachesAndRestart: () => clearCachesAndRestartMock(),
  isStaleBundleError: (error: unknown) => isStaleBundleErrorMock(error),
}));

import { AppErrorBoundary } from '../AppErrorBoundary';

function ExplodingChild(): null {
  throw new Error('Synthetic render crash');
}

function StaleChunkChild(): null {
  throw new Error(
    "'text/html' is not a valid JavaScript MIME type for module script 'https://example.com/assets/app.js'.",
  );
}

describe('AppErrorBoundary', () => {
  beforeEach(() => {
    clearCachesAndRestartMock.mockResolvedValue(undefined);
    isStaleBundleErrorMock.mockImplementation((err) =>
      err instanceof Error && err.message.includes('MIME type'),
    );
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: false,
      currentVersion: 'test-v1',
      deployedVersion: 'test-v1',
    });
  });

  afterEach(() => {
    cleanup();
    reportAppErrorMock.mockReset();
    clearCachesAndRestartMock.mockReset();
    checkForAppUpdateMock.mockReset();
    isStaleBundleErrorMock.mockReset();
    vi.restoreAllMocks();
  });

  it('renders children normally when no error occurs', () => {
    render(
      <AppErrorBoundary>
        <div>Healthy child</div>
      </AppErrorBoundary>,
    );
    expect(screen.getByText('Healthy child')).toBeInTheDocument();
  });

  it('catches render errors, renders recovery UI, reports critical error, and reloads on click', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AppErrorBoundary>
        <ExplodingChild />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Μυθικό Χωριό • Mythiko Chorio')).toBeInTheDocument();
    expect(screen.getByText('Something unexpected happened')).toBeInTheDocument();
    expect(reportAppErrorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'react_error_boundary',
        severity: 'critical',
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: /Reload Mythiko Chorio/i }));
    expect(clearCachesAndRestartMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Clearing Cache & Restarting/i })).toBeDisabled();
  });

  it('shows Update Required dialog and clears cache on restart for stale chunk errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: true,
      currentVersion: 'test-v1',
      deployedVersion: 'test-v2',
    });

    render(
      <AppErrorBoundary>
        <StaleChunkChild />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Απαιτείται Ενημέρωση • Update Required')).toBeInTheDocument();
    expect(screen.getByText('You must load the latest version')).toBeInTheDocument();
    expect(reportAppErrorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'stale_bundle_error',
        severity: 'warning',
      }),
    );

    fireEvent.click(screen.getByRole('button', { name: /Restart & Load Latest Version/i }));
    expect(clearCachesAndRestartMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Clearing Cache & Restarting/i })).toBeDisabled();
  });

  it('upgrades a general render error to Update Required when a newer version is deployed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: true,
      currentVersion: 'test-v1',
      deployedVersion: 'test-v2',
    });

    render(
      <AppErrorBoundary>
        <ExplodingChild />
      </AppErrorBoundary>,
    );

    await waitFor(() => {
      expect(screen.getByText('You must load the latest version')).toBeInTheDocument();
    });
  });

  it('downgrades a stale chunk error to generic crash when server confirms app is already up to date', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: false,
      currentVersion: 'test-v1',
      deployedVersion: 'test-v1',
    });

    render(
      <AppErrorBoundary>
        <StaleChunkChild />
      </AppErrorBoundary>,
    );

    expect(screen.getByText('You must load the latest version')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Something unexpected happened')).toBeInTheDocument();
    });
  });

  it('keeps Update Required UI for stale chunk error when deployedVersion is null (offline)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    checkForAppUpdateMock.mockResolvedValue({
      updateAvailable: false,
      currentVersion: 'test-v1',
      deployedVersion: null,
    });

    render(
      <AppErrorBoundary>
        <StaleChunkChild />
      </AppErrorBoundary>,
    );

    await waitFor(() => {
      expect(checkForAppUpdateMock).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByText('You must load the latest version')).toBeInTheDocument();
  });

  it('handles missing componentStack by sending null and truncates long stacks to 600 chars', () => {
    const instance = new AppErrorBoundary({ children: null });
    instance.state = { hasError: false, isUpdateRequired: false, isRestarting: false };
    const longStack = 'x'.repeat(800);

    instance.componentDidCatch(new Error('No stack'), {} as ErrorInfo);
    expect(reportAppErrorMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        context: { componentStack: null },
      }),
    );

    instance.componentDidCatch(new Error('Long stack'), { componentStack: longStack } as ErrorInfo);
    expect(reportAppErrorMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        context: { componentStack: longStack.slice(0, 600) },
      }),
    );
  });

  it('derives error state directly via getDerivedStateFromError', () => {
    isStaleBundleErrorMock.mockReturnValueOnce(false).mockReturnValueOnce(true);

    expect(AppErrorBoundary.getDerivedStateFromError(new Error('boom'))).toEqual({
      hasError: true,
      isUpdateRequired: false,
    });
    expect(AppErrorBoundary.getDerivedStateFromError('ChunkLoadError')).toEqual({
      hasError: true,
      isUpdateRequired: true,
    });
  });
});
