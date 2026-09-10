import assert from 'node:assert/strict';
import test from 'node:test';
import { analyticsTheme, dispatchAnalyticsEvent } from './analytics.ts';

test('maps every theme variant to a stable analytics dimension', () => {
  assert.deepEqual(
    ['prism', 'kaleido', 'human', null].map(analyticsTheme),
    ['prism', 'kaleido', 'human', 'chooser'],
  );
});

test('sends every successful conversion funnel to both analytics sinks', async () => {
  const umamiEvents: Array<{ name: string; data?: Record<string, unknown> }> = [];
  const apiEvents: Array<Record<string, unknown>> = [];

  Object.assign(globalThis, {
    window: {
      umami: {
        track: (name: string, data?: Record<string, unknown>) => {
          umamiEvents.push({ name, data });
        },
      },
    },
    fetch: async (_url: string, init: RequestInit) => {
      apiEvents.push(JSON.parse(String(init.body)));
      return new Response(null, { status: 202 });
    },
  });

  const funnels = [
    'contact_submitted',
    'demo_booked',
    'trial_activated',
    'order_created',
    'payment_completed',
  ];
  const themes = ['prism', 'kaleido', 'human'];

  for (const theme of themes) {
    for (const name of funnels) {
      dispatchAnalyticsEvent(
        name,
        { theme, location: 'test_success' },
        { page: '/test', sessionId: 'test-session' },
      );
    }
  }

  await Promise.resolve();
  assert.equal(umamiEvents.length, funnels.length * themes.length);
  assert.equal(apiEvents.length, funnels.length * themes.length);
  assert.deepEqual(
    apiEvents.map(({ eventType, theme }) => ({ eventType, theme })),
    themes.flatMap((theme) => funnels.map((eventType) => ({ eventType, theme }))),
  );
});

test('analytics provider failures never escape to the user flow', () => {
  Object.assign(globalThis, {
    window: { umami: { track: () => { throw new Error('tracker unavailable'); } } },
    fetch: () => { throw new Error('event API unavailable'); },
  });

  assert.doesNotThrow(() => {
    dispatchAnalyticsEvent(
      'theme_selected',
      { variant: 'prism', location: 'theme_chooser' },
      { page: '/', sessionId: 'test-session' },
    );
  });
});