import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { AppErrorBoundary } from './components/layout/AppErrorBoundary';
import { AppUpdateBanner } from './components/ui/AppUpdateBanner';
import { configureAnalyticsContext } from './services/analyticsTracker';
import { installGlobalErrorHandlers } from './services/errorReporter';
import { useCookieConsentStore } from './store/useCookieConsentStore';
import { usePlatformStore } from './store/usePlatformStore';

installGlobalErrorHandlers();
configureAnalyticsContext({
  getConsentChoice: () => useCookieConsentStore.getState().choice,
  getAuthContext: () => {
    const { authUser, accountRole } = usePlatformStore.getState();
    return { userId: authUser?.userId ?? null, accountRole };
  },
});

(window as Window & { __MYTHIKO_BOOTED__?: boolean }).__MYTHIKO_BOOTED__ = true;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <AppUpdateBanner />
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
