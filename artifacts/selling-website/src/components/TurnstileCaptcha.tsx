import { useEffect, useRef, useState } from 'react';

type TurnstileOptions = {
  sitekey: string;
  callback: (token: string) => void;
  'error-callback': (errorCode?: string) => void;
  'expired-callback': () => void;
  'timeout-callback': () => void;
  theme: 'light';
};

type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | undefined;

function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile-api]');
    const script = existing ?? document.createElement('script');
    script.async = true;
    script.defer = true;
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.dataset.turnstileApi = 'true';
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(new Error('Turnstile could not be loaded.')), { once: true });
    if (!existing) document.head.appendChild(script);
  }).catch((error: unknown) => {
    scriptPromise = undefined;
    throw error;
  });

  return scriptPromise;
}

export function mountTurnstileWidget(
  container: HTMLElement,
  onToken: (token: string) => void,
  onError: (message: string) => void,
) {
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() ?? '';
  let widgetId: string | undefined;
  let removed = false;

  if (!siteKey) {
    onError('CAPTCHA is not configured yet. Please try again later.');
  } else {
    void loadTurnstileScript()
      .then(() => {
        if (removed || !window.turnstile) return;
        widgetId = window.turnstile.render(container, {
          sitekey: siteKey,
          theme: 'light',
          callback: (token) => { onError(''); onToken(token); },
          'error-callback': (errorCode) => {
            onToken('');
            onError(errorCode === '110200'
              ? `This hostname (${window.location.hostname}) is not authorized for Turnstile. Add it in Cloudflare Turnstile → Hostname Management, then reload.`
              : 'CAPTCHA could not be verified. Please try again.');
          },
          'expired-callback': () => { onToken(''); onError('CAPTCHA expired. Please verify again.'); },
          'timeout-callback': () => { onToken(''); onError('CAPTCHA timed out. Please verify again.'); },
        });
      })
      .catch(() => {
        if (!removed) onError('CAPTCHA could not be loaded. Check your connection and try again.');
      });
  }

  return {
    remove() {
      removed = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    },
  };
}

export default function TurnstileCaptcha({
  onTokenChange,
  resetKey,
}: {
  onTokenChange: (token: string) => void;
  resetKey: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const [message, setMessage] = useState('Complete the security check to send your message.');

  useEffect(() => { onTokenChangeRef.current = onTokenChange; }, [onTokenChange]);
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    onTokenChangeRef.current('');
    setMessage('Complete the security check to send your message.');
    const widget = mountTurnstileWidget(
      container,
      (token) => { onTokenChangeRef.current(token); if (token) setMessage(''); },
      setMessage,
    );
    return () => widget.remove();
  }, [resetKey]);

  return (
    <div className="space-y-2" data-testid="captcha-turnstile">
      <div ref={containerRef} />
      <p className="text-sm text-muted-foreground" role="status" aria-live="polite">{message}</p>
    </div>
  );
}
