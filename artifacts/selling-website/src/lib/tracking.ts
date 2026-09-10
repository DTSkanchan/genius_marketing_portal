import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { useTrackEvent } from '@workspace/api-client-react';
import type { ThemeVariant } from '@/components/ThemeProvider';
import {
  analyticsTheme,
  dispatchAnalyticsEvent,
  type AnalyticsData,
} from './analytics';

export { analyticsTheme } from './analytics';

const SESSION_KEY = 'geniuspay_session_id';

export function trackAnalyticsEvent(name: string, data?: AnalyticsData): void {
  if (typeof window === 'undefined') return;

  try {
    dispatchAnalyticsEvent(name, data, {
      page: window.location.pathname,
      sessionId: getSessionId(),
    });
  } catch {
    // Analytics must never interrupt navigation or form completion.
  }
}

function generateSessionId() {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

export function getSessionId() {
  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = generateSessionId();
    localStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

export function useTracking(theme?: ThemeVariant) {
  const [location] = useLocation();
  const trackEvent = useTrackEvent();
  const locationRef = useRef<string | null>(null);

  useEffect(() => {
    // Avoid double firing in React strict mode or rapid re-renders
    if (locationRef.current === location && location !== '/') {
      return; 
    }
    locationRef.current = location;

    const conversionPages: Record<string, string> = {
      '/demo': 'demo',
      '/trial': 'trial',
      '/pricing': 'pricing',
      '/contact': 'contact',
      '/checkout': 'checkout',
    };
    const outcome = conversionPages[location];
    if (outcome) {
      trackAnalyticsEvent('conversion_page_viewed', {
        outcome,
        theme: analyticsTheme(theme ?? null),
        location,
      });
    }
    
    // Fire and forget
    try {
      trackEvent.mutate({
        data: {
          sessionId: getSessionId(),
          eventType: 'page_view',
          page: location,
          utmSource: new URLSearchParams(window.location.search).get('utm_source') || undefined,
          utmMedium: new URLSearchParams(window.location.search).get('utm_medium') || undefined,
          utmCampaign: new URLSearchParams(window.location.search).get('utm_campaign') || undefined,
        }
      }, {
        onError: (err) => console.debug('Tracking error (ignored)', err)
      });
    } catch {
      // Tracking is non-critical.
    }
  }, [location, theme, trackEvent.mutate]);

  return {
    track: (eventType: string, extra?: Record<string, any>) => {
      try {
        trackEvent.mutate({
          data: {
            sessionId: getSessionId(),
            eventType,
            page: location,
            ...extra
          }
        });
      } catch {
        // Tracking is non-critical.
      }
    }
  };
}
