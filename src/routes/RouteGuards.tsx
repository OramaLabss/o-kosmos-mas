import { useEffect, useRef, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ParentGateModal } from '../components/ui/MythPrimitives';
import { showToast } from '../components/ui/MythToast';
import { getChildHomePath, type AccountRole } from '../core/types';
import { usePlatformStore } from '../store/usePlatformStore';
import { ParentHomeScreen, WelcomeAuthScreen } from './lazyScreens';

export function ProtectedParentRoute() {
  const navigate = useNavigate();
  const parentGateUnlocked = usePlatformStore((s) => s.parentGateUnlocked);
  const unlockParentGate = usePlatformStore((s) => s.unlockParentGate);

  if (parentGateUnlocked) {
    return <ParentHomeScreen />;
  }

  return (
    <div className="h-dvh w-full bg-aegean-mist">
      <ParentGateModal
        open
        title="Parent Corner Gate"
        onSuccess={() => unlockParentGate()}
        onClose={() => navigate('/profiles', { replace: true })}
      />
    </div>
  );
}

export function RequireGuest({ children }: { children: ReactNode }) {
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);

  if (authUser) {
    return <Navigate to={accountRole === 'teacher' ? '/teacher' : '/profiles'} replace />;
  }

  return <>{children}</>;
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const authUser = usePlatformStore((s) => s.authUser);

  if (!authUser) {
    return <Navigate to="/welcome" replace />;
  }

  return <>{children}</>;
}

export function InviteRouteGuard() {
  const { code } = useParams<{ code?: string }>();
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);
  const setPendingInviteCode = usePlatformStore((s) => s.setPendingInviteCode);
  const teacherToastShownRef = useRef<boolean>(false);

  useEffect(() => {
    if (!authUser) return;
    if (accountRole === 'teacher') {
      if (!teacherToastShownRef.current) {
        teacherToastShownRef.current = true;
        showToast({
          message: 'Parent invites require a Parent account',
          subMessage:
            'Sign out of your Teacher account or open this link with your personal Parent email.',
          tone: 'gold',
        });
      }
      return;
    }
    if (code) {
      setPendingInviteCode(code);
    }
  }, [accountRole, authUser, code, setPendingInviteCode]);

  if (!authUser) {
    return <WelcomeAuthScreen />;
  }

  if (accountRole === 'teacher') {
    return <Navigate to="/teacher" replace />;
  }

  return <Navigate to="/profiles" replace />;
}

export function RequireRole({
  role,
  requireChild = false,
  children,
}: {
  role: AccountRole;
  requireChild?: boolean;
  children: ReactNode;
}) {
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);
  const childCount = usePlatformStore((s) => s.children.length);

  if (!authUser) {
    return <Navigate to="/welcome" replace />;
  }

  if (role === 'teacher') {
    if (accountRole !== 'teacher') {
      return <Navigate to="/profiles" replace />;
    }
    return <>{children}</>;
  }

  if (accountRole === 'teacher') {
    return <Navigate to="/teacher" replace />;
  }

  if (requireChild && childCount === 0) {
    return <Navigate to="/profiles" replace />;
  }

  return <>{children}</>;
}

export function RequireParent({ children }: { children: ReactNode }) {
  return <RequireRole role="parent">{children}</RequireRole>;
}

export function RequireChild({ children }: { children: ReactNode }) {
  return (
    <RequireRole role="parent" requireChild>
      {children}
    </RequireRole>
  );
}

export function RequireTeacher({ children }: { children: ReactNode }) {
  return <RequireRole role="teacher">{children}</RequireRole>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);
  const isPlatformAdmin = usePlatformStore((s) => s.isPlatformAdmin);

  if (!authUser) {
    return <Navigate to="/welcome" replace />;
  }

  if (!isPlatformAdmin) {
    return <Navigate to={accountRole === 'teacher' ? '/teacher' : '/profiles'} replace />;
  }

  return <>{children}</>;
}

export function KidDefaultRedirect() {
  const children = usePlatformStore((s) => s.children);
  const activeChildId = usePlatformStore((s) => s.activeChildId);
  const classroom = usePlatformStore((s) => s.classroom);
  const activeChild = children.find((c) => c.id === activeChildId) ?? children[0] ?? null;

  return <Navigate to={getChildHomePath(activeChild, classroom)} replace />;
}

export function DefaultRoleRedirect() {
  const authUser = usePlatformStore((s) => s.authUser);
  const accountRole = usePlatformStore((s) => s.accountRole);

  if (!authUser) {
    return <Navigate to="/welcome" replace />;
  }

  return <Navigate to={accountRole === 'teacher' ? '/teacher' : '/profiles'} replace />;
}
