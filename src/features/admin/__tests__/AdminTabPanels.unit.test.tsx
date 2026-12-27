// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdminDashboardData } from '../../../core/types';
import type { AdminSection } from '../adminUtils';

vi.mock('../ActivityRetentionTab', () => ({
  ActivityRetentionTab: (props: { loading: boolean; error: string | null }) => (
    <div data-testid="activity-tab" data-loading={String(props.loading)}>
      {props.error ?? 'ok'}
    </div>
  ),
}));

vi.mock('../ContentAuditPanel', () => ({
  ContentAuditPanel: (props: {
    cloudVocabularyWords: readonly unknown[];
    cloudFables: readonly unknown[];
  }) => (
    <div data-testid="content-audit-tab">
      {props.cloudVocabularyWords.length}/{props.cloudFables.length}
    </div>
  ),
}));

vi.mock('../ErrorMonitorTab', () => ({
  ErrorMonitorTab: (props: { openErrorCount: number }) => (
    <div data-testid="errors-tab">{props.openErrorCount}</div>
  ),
}));

vi.mock('../ParentsAdminTab', () => ({
  ParentsAdminTab: (props: { loading: boolean }) => (
    <div data-testid="parents-tab">{String(props.loading)}</div>
  ),
}));

vi.mock('../SchoolsSection', () => ({
  SchoolsSection: (props: { showCreateModal: boolean }) => (
    <div data-testid="schools-tab">{String(props.showCreateModal)}</div>
  ),
}));

import { AdminTabPanels, type AdminTabPanelsProps } from '../AdminTabPanels';

function makeProps(overrides: Partial<AdminTabPanelsProps> = {}): AdminTabPanelsProps {
  return {
    section: 'schools',
    dashboard: null as AdminDashboardData | null,
    loading: false,
    showCreateModal: true,
    onCloseCreateModal: vi.fn<() => void>(),
    onRefresh: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    activityData: null,
    activityError: 'No data',
    appErrors: [],
    openErrorCount: 3,
    cloudVocabularyWords: [],
    cloudFables: [],
    ...overrides,
  };
}

describe('AdminTabPanels', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders SchoolsSection for schools section', () => {
    render(<AdminTabPanels {...makeProps({ section: 'schools', showCreateModal: true })} />);
    expect(screen.getByTestId('schools-tab').textContent).toBe('true');
  });

  it('renders ParentsAdminTab for parents section', () => {
    render(<AdminTabPanels {...makeProps({ section: 'parents', loading: true })} />);
    expect(screen.getByTestId('parents-tab').textContent).toBe('true');
  });

  it('renders ActivityRetentionTab for activity section', () => {
    render(
      <AdminTabPanels
        {...makeProps({ section: 'activity', activityError: 'Analytics down' })}
      />,
    );
    expect(screen.getByTestId('activity-tab').textContent).toBe('Analytics down');
  });

  it('renders ErrorMonitorTab for errors section', () => {
    render(<AdminTabPanels {...makeProps({ section: 'errors', openErrorCount: 5 })} />);
    expect(screen.getByTestId('errors-tab').textContent).toBe('5');
  });

  it('renders ContentAuditPanel for content_audit section', () => {
    render(<AdminTabPanels {...makeProps({ section: 'content_audit' })} />);
    expect(screen.getByTestId('content-audit-tab').textContent).toBe('0/0');
  });

  it('returns null for an unknown section value', () => {
    const { container } = render(
      <AdminTabPanels {...makeProps({ section: 'unknown' as AdminSection })} />,
    );
    expect(container.firstChild).toBeNull();
  });
});
