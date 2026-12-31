// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockPlayGreekAudio = vi.fn<(id: string) => void>();
const mockPlayTactileSfx = vi.fn<(sfx: string) => void>();

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (...args: [string]) => mockPlayGreekAudio(...args),
  playTactileSfx: (...args: [string]) => mockPlayTactileSfx(...args),
}));

import { DigraphsExplorerPanel } from '../DigraphsExplorerPanel';

describe('DigraphsExplorerPanel', () => {
  beforeEach(() => {
    mockPlayGreekAudio.mockReset();
    mockPlayTactileSfx.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Friends of /i/ banner, switches between vowel and consonant teams, and plays audio or SFX on word tap', () => {
    render(<DigraphsExplorerPanel />);

    expect(screen.getByText(/The 5 Friends of \/i\//)).toBeTruthy();

    // Default digraph is ου; tapping Fox plays word_alepou
    fireEvent.click(screen.getByRole('button', { name: /Fox/ }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_alepou');

    // Switch to consonant team μπ
    fireEvent.click(screen.getByRole('button', { name: 'μπ' }));
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
    fireEvent.click(screen.getByRole('button', { name: /Blue/ }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_mple');

    // Switch to vowel team αι (no audioId -> plays sparkle SFX) and Friend of /i/ (ει)
    fireEvent.click(screen.getByRole('button', { name: 'αι' }));
    mockPlayTactileSfx.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Child/ }));
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('sparkle');

    fireEvent.click(screen.getByRole('button', { name: 'ει' }));
    expect(screen.getByText(/Παρέα του ι/)).toBeTruthy();
  });
});
