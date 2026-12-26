// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reportAppErrorMock = vi.fn<(payload: unknown) => void>();
const clearCachesAndRestartMock = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

vi.mock('../../../services/errorReporter', () => ({
  reportAppError: (payload: unknown) => reportAppErrorMock(payload),
}));

vi.mock('../../../services/appVersionService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../services/appVersionService')>();
  return {
    ...actual,
    checkForAppUpdate: vi.fn<typeof actual.checkForAppUpdate>().mockResolvedValue({
      updateAvailable: false,
      currentVersion: 'test-v1',
      deployedVersion: 'test-v1',
    }),
    clearCachesAndRestart: () => clearCachesAndRestartMock(),
  };
});

import { AppErrorBoundary } from '../AppErrorBoundary';

function ExplodingChild(): null {
  throw new Error('Synthetic render crash');
}

function StaleChunkChild(): null {
  throw new Error(
    "'text/html' is not a valid JavaScript MIME type for module script 'https://mythiko-chorio.oramalabs.dev/assets/calendar-BPp79YQD.js'.",
  );
}

describe('AppErrorBoundary', () => {
  afterEach(() => {
    cleanup();
    reportAppErrorMock.mockReset();
    clearCachesAndRestartMock.mockClear();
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

  it('catches render errors, renders recovery UI, and reports to errorReporter', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AppErrorBoundary>
        <ExplodingChild />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something unexpected happened')).toBeInTheDocument();
    expect(reportAppErrorMock).toHaveBeenCalledTimes(1);
  });

  it('shows a clear Update Required dialog and clears cache on restart for stale chunk errors', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AppErrorBoundary>
        <StaleChunkChild />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('You must load the latest version')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Restart & Load Latest Version/i }));
    expect(clearCachesAndRestartMock).toHaveBeenCalledTimes(1);
  });
});
