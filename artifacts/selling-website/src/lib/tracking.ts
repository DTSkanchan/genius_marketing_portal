import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { dispatchAnalyticsEvent, type AnalyticsData } from './analytics';
export { analyticsTheme } from './analytics';

const SESSION_KEY = 'geniuspay_session_id';
let memorySession = '';
export function getSessionId() {
  if (!memorySession) memorySession = Math.random().toString(36).slice(2) + Date.now().toString(36);
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) { id = memorySession; localStorage.setItem(SESSION_KEY, id); }
    return id;
  } catch { return memorySession; }
}
export function trackAnalyticsEvent(name: string, data?: AnalyticsData): void {
  if (typeof window === 'undefined') return;
  try { dispatchAnalyticsEvent(name, data, { page: window.location.pathname, sessionId: getSessionId() }); }
  catch { /* Tracking failures never affect pages, navigation, forms or payment. */ }
}
export function useTracking() {
  const [location] = useLocation();
  const previous = useRef<string | null>(null);
  useEffect(() => {
    if (previous.current === location) return;
    previous.current = location;
    trackAnalyticsEvent('page_view');
    if (location === '/checkout') {
      const params = new URLSearchParams(window.location.search);
      trackAnalyticsEvent('checkout_started', { package_id: params.get('packageId') ?? '', billing_cycle: params.get('cycle') ?? '' });
    }
  }, [location]);
  return { track: trackAnalyticsEvent };
}
