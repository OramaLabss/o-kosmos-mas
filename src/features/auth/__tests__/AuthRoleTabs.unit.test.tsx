// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  CheckCircle2: () => <span data-testid="icon-check" />,
  GraduationCap: () => <span data-testid="icon-grad" />,
  Users: () => <span data-testid="icon-users" />,
}));

import { AuthRoleTabs } from '../AuthRoleTabs';

describe('AuthRoleTabs', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('marks parent tab selected and shows separate-account privacy guidance', () => {
    render(<AuthRoleTabs role="parent" onRoleChange={vi.fn<(role: 'parent' | 'teacher') => void>()} />);

    const parentTab = screen.getByRole('tab', { name: /Parent \/ Family/i });
    const teacherTab = screen.getByRole('tab', { name: /School \/ Teacher/i });

    expect(parentTab).toHaveAttribute('aria-selected', 'true');
    expect(teacherTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getAllByTestId('icon-check')).toHaveLength(1);
    expect(screen.getByText(/Are you both a teacher and a parent\?/i)).toBeInTheDocument();
  });

  it('marks teacher tab selected and invokes onRoleChange on clicks', () => {
    const onRoleChange = vi.fn<(role: 'parent' | 'teacher') => void>();
    render(<AuthRoleTabs role="teacher" onRoleChange={onRoleChange} />);

    const parentTab = screen.getByRole('tab', { name: /Parent \/ Family/i });
    const teacherTab = screen.getByRole('tab', { name: /School \/ Teacher/i });

    expect(teacherTab).toHaveAttribute('aria-selected', 'true');
    expect(parentTab).toHaveAttribute('aria-selected', 'false');

    fireEvent.click(parentTab);
    expect(onRoleChange).toHaveBeenCalledWith('parent');

    fireEvent.click(teacherTab);
    expect(onRoleChange).toHaveBeenCalledWith('teacher');
  });
});
