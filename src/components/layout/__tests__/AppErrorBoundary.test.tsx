// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reportAppErrorMock = vi.fn<(payload: unknown) => void>();

vi.mock('../../../services/errorReporter', () => ({
  reportAppError: (payload: unknown) => reportAppErrorMock(payload),
}));

import { AppErrorBoundary } from '../AppErrorBoundary';

function ExplodingChild(): null {
  throw new Error('Synthetic render crash');
}

describe('AppErrorBoundary', () => {
  afterEach(() => {
    cleanup();
    reportAppErrorMock.mockReset();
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
});
