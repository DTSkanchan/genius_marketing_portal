import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { useTrackEvent } from '@workspace/api-client-react';

const SESSION_KEY = 'geniuspay_session_id';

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

export function useTracking() {
  const [location] = useLocation();
  const trackEvent = useTrackEvent();
  const locationRef = useRef(location);

  useEffect(() => {
    // Avoid double firing in React strict mode or rapid re-renders
    if (locationRef.current === location && location !== '/') {
      return; 
    }
    locationRef.current = location;
    
    // Fire and forget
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
  }, [location, trackEvent.mutate]);

  return {
    track: (eventType: string, extra?: Record<string, any>) => {
      trackEvent.mutate({
        data: {
          sessionId: getSessionId(),
          eventType,
          page: location,
          ...extra
        }
      });
    }
  };
}
