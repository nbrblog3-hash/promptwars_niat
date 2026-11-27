// Lightweight browser history router for Multi-Page Application navigation
// Supports /, /studio, /findings, and /proof with real URL paths & popstate listeners.

import { useEffect, useState } from 'react';

export type AppRoute = '/' | '/studio' | '/findings' | '/proof';

export function normalizePath(path: string): AppRoute {
  const clean = path.replace(/\/+$/, '') || '/';
  if (clean === '/studio') return '/studio';
  if (clean === '/findings') return '/findings';
  if (clean === '/proof') return '/proof';
  return '/';
}

export function getCurrentRoute(): AppRoute {
  return normalizePath(window.location.pathname);
}

export function navigate(to: AppRoute): void {
  if (window.location.pathname !== to) {
    window.history.pushState(null, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

export function useRouter(): [AppRoute, (to: AppRoute) => void] {
  const [route, setRoute] = useState<AppRoute>(getCurrentRoute);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(getCurrentRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  return [route, navigate];
}
