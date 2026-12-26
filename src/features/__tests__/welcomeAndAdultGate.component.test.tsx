// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { usePlatformStore } from '../../store/usePlatformStore';
import { WelcomeAuthScreen } from '../auth/WelcomeAuthScreen';

describe('WelcomeAuthScreen & Adult Gate Integration', () => {
  beforeEach(() => {
    usePlatformStore.getState().resetAccountState();
    usePlatformStore.getState().setPendingInviteCode(null);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Mythiko Chorio title, Parent/Teacher role tabs, and Free Bedtime Fable Preview CTA', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<WelcomeAuthScreen />} />
          <Route path="/preview/story" element={<div data-testid="story-preview-route">Story Preview</div>} />
        </Routes>
      </MemoryRouter>,
    );

    // Brand title & hero heading
    expect(screen.getByText('Mythiko Chorio')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Greek Adventures & Bedtime Aesop's Fables/i }),
    ).toBeInTheDocument();

    // Parent & Teacher role tabs
    const parentTab = screen.getByRole('tab', { name: /Parent \/ Family/i });
    const teacherTab = screen.getByRole('tab', { name: /School \/ Teacher/i });
    expect(parentTab).toHaveAttribute('aria-selected', 'true');
    expect(teacherTab).toHaveAttribute('aria-selected', 'false');

    // Free Bedtime Fable Preview CTA navigates to /preview/story
    const previewCta = screen.getByRole('button', { name: /Listen Free Now/i });
    expect(previewCta).toBeInTheDocument();
    fireEvent.click(previewCta);
    expect(screen.getByTestId('story-preview-route')).toBeInTheDocument();
  });

  it('shows Adult Verification (18+) fields on Sign Up and blocks underage birth years', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <WelcomeAuthScreen />
      </MemoryRouter>,
    );

    // Switch to Sign In, then back to Sign Up to confirm mode toggle reveals Adult Gate
    fireEvent.click(screen.getByRole('button', { name: /^Sign In$/i }));
    expect(screen.queryByText(/Adult Verification \(18\+\)/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create Account \(Sign Up\)/i }));
    expect(screen.getByText(/Adult Verification \(18\+\)/i)).toBeInTheDocument();

    const birthYearInput = screen.getByLabelText(/Year of Birth/i);
    const adultCheckInput = screen.getByLabelText(/Quick Adult Check:/i);
    expect(birthYearInput).toBeInTheDocument();
    expect(adultCheckInput).toBeInTheDocument();

    // Fill out form with an underage birth year (2018)
    fireEvent.change(screen.getByLabelText(/Parent \/ Guardian Name/i), {
      target: { value: 'Young Explorer' },
    });
    fireEvent.change(screen.getByLabelText(/Personal Email/i), {
      target: { value: 'kid@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.change(birthYearInput, {
      target: { value: '2018' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Parent Account/i }));

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/Only adults \(18\+\) can create a Mythiko Chorio account/i);
  });

  it('contains zero competitor trademark text (ClassDojo) on the welcome screen', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <WelcomeAuthScreen />
      </MemoryRouter>,
    );

    expect(document.body.textContent).not.toMatch(/classdojo/i);
  });
});
