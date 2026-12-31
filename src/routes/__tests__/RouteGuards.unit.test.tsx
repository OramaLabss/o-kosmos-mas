// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const store = {
    parentGateUnlocked: false,
    unlockParentGate: vi.fn<() => void>(),
    authUser: null as { id: string } | null,
    accountRole: 'parent' as 'parent' | 'teacher',
    isPlatformAdmin: false,
    children: [] as Array<{ id: string }>,
    activeChildId: null as string | null,
    classroom: null as { id: string } | null,
    setPendingInviteCode: vi.fn<(code: string) => void>(),
  };
  return {
    store,
    showToast: vi.fn<(opts: { message: string; subMessage?: string; tone?: string }) => void>(),
    getChildHomePath: vi.fn<(child: unknown, classroom: unknown) => string>(() => '/kid/home'),
  };
});

vi.mock('../../components/ui/MythPrimitives', () => ({
  ParentGateModal: ({
    open,
    title,
    onSuccess,
    onClose,
  }: {
    open: boolean;
    title: string;
    onSuccess: () => void;
    onClose: () => void;
  }) =>
    open ? (
      <div data-testid="parent-gate-modal">
        <span>{title}</span>
        <button type="button" onClick={onSuccess}>
          unlock
        </button>
        <button type="button" onClick={onClose}>
          close
        </button>
      </div>
    ) : null,
}));

vi.mock('../../components/ui/MythToast', () => ({
  showToast: mocks.showToast,
}));

vi.mock('../../core/types', () => ({
  getChildHomePath: mocks.getChildHomePath,
}));

vi.mock('../../store/usePlatformStore', () => ({
  usePlatformStore: (selector: (s: typeof mocks.store) => unknown) => selector(mocks.store),
}));

vi.mock('../lazyScreens', () => ({
  ParentHomeScreen: () => <div data-testid="parent-home">Parent Home</div>,
  WelcomeAuthScreen: () => <div data-testid="welcome-screen">Welcome Screen</div>,
}));

import {
  DefaultRoleRedirect,
  InviteRouteGuard,
  KidDefaultRedirect,
  ProtectedParentRoute,
  RequireAdmin,
  RequireAuth,
  RequireChild,
  RequireGuest,
  RequireParent,
  RequireRole,
  RequireTeacher,
} from '../RouteGuards';

function renderAt(path: string, element: ReactNode, routePattern = path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={routePattern} element={element} />
        <Route path="/welcome" element={<div data-testid="dest-welcome">/welcome</div>} />
        <Route path="/profiles" element={<div data-testid="dest-profiles">/profiles</div>} />
        <Route path="/teacher" element={<div data-testid="dest-teacher">/teacher</div>} />
        <Route path="/kid/alphabet" element={<div data-testid="dest-alphabet">/kid/alphabet</div>} />
        <Route path="/kid/home" element={<div data-testid="dest-kid-home">/kid/home</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('src/routes/RouteGuards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.store.parentGateUnlocked = false;
    mocks.store.authUser = null;
    mocks.store.accountRole = 'parent';
    mocks.store.isPlatformAdmin = false;
    mocks.store.children = [];
    mocks.store.activeChildId = null;
    mocks.store.classroom = null;
    mocks.getChildHomePath.mockReturnValue('/kid/home');
  });

  afterEach(() => {
    cleanup();
  });

  describe('ProtectedParentRoute', () => {
    it('renders ParentHomeScreen when gate is unlocked', () => {
      mocks.store.parentGateUnlocked = true;
      renderAt('/parent', <ProtectedParentRoute />);
      expect(screen.getByTestId('parent-home')).toBeTruthy();
    });

    it('renders ParentGateModal when locked and wires unlock and close actions', () => {
      renderAt('/parent', <ProtectedParentRoute />);
      expect(screen.getByTestId('parent-gate-modal').textContent).toContain('Parent Corner Gate');

      fireEvent.click(screen.getByText('unlock'));
      expect(mocks.store.unlockParentGate).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByText('close'));
      expect(screen.getByTestId('dest-profiles')).toBeTruthy();
    });
  });

  describe('RequireGuest & RequireAuth', () => {
    it('RequireGuest renders children for guests and redirects signed-in users by role', () => {
      renderAt('/guest', <RequireGuest><div>Guest Content</div></RequireGuest>);
      expect(screen.getByText('Guest Content')).toBeTruthy();
      cleanup();

      mocks.store.authUser = { id: 'u-1' };
      mocks.store.accountRole = 'parent';
      renderAt('/guest', <RequireGuest><div>Guest Content</div></RequireGuest>);
      expect(screen.getByTestId('dest-profiles')).toBeTruthy();
      cleanup();

      mocks.store.accountRole = 'teacher';
      renderAt('/guest', <RequireGuest><div>Guest Content</div></RequireGuest>);
      expect(screen.getByTestId('dest-teacher')).toBeTruthy();
    });

    it('RequireAuth redirects guests to /welcome and renders children for signed-in users', () => {
      renderAt('/auth', <RequireAuth><div>Auth Content</div></RequireAuth>);
      expect(screen.getByTestId('dest-welcome')).toBeTruthy();
      cleanup();

      mocks.store.authUser = { id: 'u-1' };
      renderAt('/auth', <RequireAuth><div>Auth Content</div></RequireAuth>);
      expect(screen.getByText('Auth Content')).toBeTruthy();
    });
  });

  describe('InviteRouteGuard', () => {
    it('renders WelcomeAuthScreen when unauthenticated', () => {
      renderAt('/invite/ABC123', <InviteRouteGuard />, '/invite/:code');
      expect(screen.getByTestId('welcome-screen')).toBeTruthy();
      expect(mocks.store.setPendingInviteCode).not.toHaveBeenCalled();
      expect(mocks.showToast).not.toHaveBeenCalled();
    });

    it('shows teacher warning toast once and redirects teachers to /teacher', () => {
      mocks.store.authUser = { id: 't-1' };
      mocks.store.accountRole = 'teacher';
      renderAt('/invite/ABC123', <InviteRouteGuard />, '/invite/:code');

      expect(screen.getByTestId('dest-teacher')).toBeTruthy();
      expect(mocks.showToast).toHaveBeenCalledTimes(1);
      expect(mocks.showToast).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Parent invites require a Parent account',
          tone: 'gold',
        }),
      );
      expect(mocks.store.setPendingInviteCode).not.toHaveBeenCalled();
    });

    it('stores pending invite code for signed-in parent and redirects to /profiles', () => {
      mocks.store.authUser = { id: 'p-1' };
      mocks.store.accountRole = 'parent';
      renderAt('/invite/JOIN42', <InviteRouteGuard />, '/invite/:code');

      expect(mocks.store.setPendingInviteCode).toHaveBeenCalledWith('JOIN42');
      expect(screen.getByTestId('dest-profiles')).toBeTruthy();
    });

    it('does not set invite code when :code param is absent', () => {
      mocks.store.authUser = { id: 'p-1' };
      mocks.store.accountRole = 'parent';
      renderAt('/invite', <InviteRouteGuard />);

      expect(mocks.store.setPendingInviteCode).not.toHaveBeenCalled();
      expect(screen.getByTestId('dest-profiles')).toBeTruthy();
    });
  });

  describe('RequireRole, RequireParent, RequireChild, RequireTeacher', () => {
    it('redirects unauthenticated callers to /welcome', () => {
      renderAt('/p', <RequireRole role="parent"><div>ok</div></RequireRole>);
      expect(screen.getByTestId('dest-welcome')).toBeTruthy();
    });

    it('enforces teacher role strictly', () => {
      mocks.store.authUser = { id: 'u-1' };
      mocks.store.accountRole = 'parent';
      renderAt('/t', <RequireTeacher><div>Teacher Area</div></RequireTeacher>);
      expect(screen.getByTestId('dest-profiles')).toBeTruthy();
      cleanup();

      mocks.store.accountRole = 'teacher';
      renderAt('/t', <RequireTeacher><div>Teacher Area</div></RequireTeacher>);
      expect(screen.getByText('Teacher Area')).toBeTruthy();
    });

    it('enforces parent role and redirects teachers to /teacher', () => {
      mocks.store.authUser = { id: 'u-1' };
      mocks.store.accountRole = 'teacher';
      renderAt('/p', <RequireParent><div>Parent Area</div></RequireParent>);
      expect(screen.getByTestId('dest-teacher')).toBeTruthy();
      cleanup();

      mocks.store.accountRole = 'parent';
      renderAt('/p', <RequireParent><div>Parent Area</div></RequireParent>);
      expect(screen.getByText('Parent Area')).toBeTruthy();
    });

    it('enforces child presence for RequireChild', () => {
      mocks.store.authUser = { id: 'u-1' };
      mocks.store.accountRole = 'parent';
      mocks.store.children = [];
      renderAt('/c', <RequireChild><div>Kid Area</div></RequireChild>);
      expect(screen.getByTestId('dest-profiles')).toBeTruthy();
      cleanup();

      mocks.store.children = [{ id: 'kid-1' }];
      renderAt('/c', <RequireChild><div>Kid Area</div></RequireChild>);
      expect(screen.getByText('Kid Area')).toBeTruthy();
    });
  });

  describe('RequireAdmin', () => {
    it('redirects guests to /welcome, non-admins by role, and allows admins', () => {
      renderAt('/admin', <RequireAdmin><div>Admin</div></RequireAdmin>);
      expect(screen.getByTestId('dest-welcome')).toBeTruthy();
      cleanup();

      mocks.store.authUser = { id: 'u-1' };
      mocks.store.accountRole = 'parent';
      renderAt('/admin', <RequireAdmin><div>Admin</div></RequireAdmin>);
      expect(screen.getByTestId('dest-profiles')).toBeTruthy();
      cleanup();

      mocks.store.accountRole = 'teacher';
      renderAt('/admin', <RequireAdmin><div>Admin</div></RequireAdmin>);
      expect(screen.getByTestId('dest-teacher')).toBeTruthy();
      cleanup();

      mocks.store.isPlatformAdmin = true;
      renderAt('/admin', <RequireAdmin><div>Admin</div></RequireAdmin>);
      expect(screen.getByText('Admin')).toBeTruthy();
    });
  });

  describe('KidDefaultRedirect & DefaultRoleRedirect', () => {
    it('resolves active child (exact match, first child fallback, null fallback) for KidDefaultRedirect', () => {
      const classroom = { id: 'cls-1' };
      mocks.store.classroom = classroom;
      mocks.store.children = [{ id: 'c-1' }, { id: 'c-2' }];
      mocks.store.activeChildId = 'c-2';
      mocks.getChildHomePath.mockReturnValue('/kid/alphabet');

      renderAt('/kid', <KidDefaultRedirect />);
      expect(mocks.getChildHomePath).toHaveBeenCalledWith({ id: 'c-2' }, classroom);
      expect(screen.getByTestId('dest-alphabet')).toBeTruthy();
      cleanup();

      mocks.store.activeChildId = 'missing';
      mocks.getChildHomePath.mockReturnValue('/kid/home');
      renderAt('/kid', <KidDefaultRedirect />);
      expect(mocks.getChildHomePath).toHaveBeenCalledWith({ id: 'c-1' }, classroom);
      expect(screen.getByTestId('dest-kid-home')).toBeTruthy();
      cleanup();

      mocks.store.children = [];
      renderAt('/kid', <KidDefaultRedirect />);
      expect(mocks.getChildHomePath).toHaveBeenCalledWith(null, classroom);
    });

    it('redirects guests to /welcome and signed-in users by role in DefaultRoleRedirect', () => {
      renderAt('/', <DefaultRoleRedirect />);
      expect(screen.getByTestId('dest-welcome')).toBeTruthy();
      cleanup();

      mocks.store.authUser = { id: 'u-1' };
      mocks.store.accountRole = 'parent';
      renderAt('/', <DefaultRoleRedirect />);
      expect(screen.getByTestId('dest-profiles')).toBeTruthy();
      cleanup();

      mocks.store.accountRole = 'teacher';
      renderAt('/', <DefaultRoleRedirect />);
      expect(screen.getByTestId('dest-teacher')).toBeTruthy();
    });
  });
});
