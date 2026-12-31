// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigateMock = vi.fn<(path: string) => void>();
const useLocationMock = vi.fn<() => { pathname: string }>();
const playGreekAudioMock = vi.fn<(id: string) => void>();
const getPrefetchPropsMock = vi.fn<(path: string) => { onPointerEnter: () => void }>();

vi.mock('lucide-react', () => ({
  Compass: (props: { className?: string }) => <svg data-testid="icon-compass" className={props.className} />,
  Home: (props: { className?: string }) => <svg data-testid="icon-home" className={props.className} />,
  Landmark: (props: { className?: string }) => <svg data-testid="icon-landmark" className={props.className} />,
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
  useLocation: () => useLocationMock(),
}));

vi.mock('../../../core/routePrefetch', () => ({
  getPrefetchProps: (path: string) => getPrefetchPropsMock(path),
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: string) => playGreekAudioMock(id),
}));

import { KidBottomNav } from '../KidBottomNav';

describe('KidBottomNav', () => {
  const pointerEnterSpy = vi.fn<() => void>();

  beforeEach(() => {
    useLocationMock.mockReturnValue({ pathname: '/kid/home' });
    getPrefetchPropsMock.mockReturnValue({ onPointerEnter: pointerEnterSpy });
  });

  afterEach(() => {
    cleanup();
    navigateMock.mockReset();
    useLocationMock.mockReset();
    playGreekAudioMock.mockReset();
    getPrefetchPropsMock.mockReset();
    pointerEnterSpy.mockReset();
  });

  it('renders Home, Map, and Village tabs with child navigation landmark', () => {
    render(<KidBottomNav />);

    expect(screen.getByRole('navigation', { name: 'Child navigation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Αρχική (Home)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Χάρτης (Map)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Χωριό (Village)' })).toBeInTheDocument();
  });

  it('marks exact and nested matching routes as aria-current="page"', () => {
    useLocationMock.mockReturnValue({ pathname: '/kid/home' });
    const { rerender } = render(<KidBottomNav />);

    expect(screen.getByRole('button', { name: 'Αρχική (Home)' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Χάρτης (Map)' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'Χωριό (Village)' })).not.toHaveAttribute('aria-current');

    useLocationMock.mockReturnValue({ pathname: '/kid/map/island-1' });
    rerender(<KidBottomNav />);
    expect(screen.getByRole('button', { name: 'Χάρτης (Map)' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Αρχική (Home)' })).not.toHaveAttribute('aria-current');

    useLocationMock.mockReturnValue({ pathname: '/kid/village' });
    rerender(<KidBottomNav />);
    expect(screen.getByRole('button', { name: 'Χωριό (Village)' })).toHaveAttribute('aria-current', 'page');
  });

  it('plays Greek audio and navigates when each tab is clicked', () => {
    render(<KidBottomNav />);

    fireEvent.click(screen.getByRole('button', { name: 'Αρχική (Home)' }));
    expect(playGreekAudioMock).toHaveBeenLastCalledWith('ui_kalos_irthes');
    expect(navigateMock).toHaveBeenLastCalledWith('/kid/home');

    fireEvent.click(screen.getByRole('button', { name: 'Χάρτης (Map)' }));
    expect(playGreekAudioMock).toHaveBeenLastCalledWith('ui_chartis_odysseias');
    expect(navigateMock).toHaveBeenLastCalledWith('/kid/map');

    fireEvent.click(screen.getByRole('button', { name: 'Χωριό (Village)' }));
    expect(playGreekAudioMock).toHaveBeenLastCalledWith('ui_anoichtos_kosmos');
    expect(navigateMock).toHaveBeenLastCalledWith('/kid/village');
  });

  it('spreads route prefetch handlers onto every tab button', () => {
    render(<KidBottomNav />);

    expect(getPrefetchPropsMock).toHaveBeenCalledWith('/kid/home');
    expect(getPrefetchPropsMock).toHaveBeenCalledWith('/kid/map');
    expect(getPrefetchPropsMock).toHaveBeenCalledWith('/kid/village');

    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Χάρτης (Map)' }));
    expect(pointerEnterSpy).toHaveBeenCalledTimes(1);
  });

  it('marks no tab active on unrelated routes', () => {
    useLocationMock.mockReturnValue({ pathname: '/kid/games' });
    render(<KidBottomNav />);

    const buttons = screen.getAllByRole('button');
    for (const btn of buttons) {
      expect(btn).not.toHaveAttribute('aria-current');
    }
  });
});
