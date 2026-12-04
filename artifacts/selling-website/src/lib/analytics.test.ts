import assert from 'node:assert/strict';
import test from 'node:test';
import { analyticsTheme, dispatchAnalyticsEvent } from './analytics.ts';

test('uses the final presentation for analytics with no visitor selection', () => {
  assert.equal(analyticsTheme(null), 'human');
  assert.equal(analyticsTheme('human'), 'human');
  assert.equal(analyticsTheme('prism'), 'human');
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
  const themes = ['human'];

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
    apiEvents.map(({ eventType }) => ({ eventType })),
    themes.flatMap(() => funnels.map((eventType) => ({ eventType }))),
  );
  assert.ok(apiEvents.every(event => !('theme' in event)), 'Admin payload excludes browser-only analytics fields');
});

test('analytics provider failures never escape to the user flow', () => {
  Object.assign(globalThis, {
    window: { umami: { track: () => { throw new Error('tracker unavailable'); } } },
    fetch: () => { throw new Error('event API unavailable'); },
  });

  assert.doesNotThrow(() => {
    dispatchAnalyticsEvent(
      'payment_completed',
      { theme: 'human', location: 'checkout' },
      { page: '/', sessionId: 'test-session' },
    );
  });
});

test('S4 required events use only Admin fields with numeric package IDs and URL attribution', async () => {
  const events: Record<string, unknown>[] = [];
  Object.assign(globalThis, {
    window: { location: { search: '?utm_source=search&utm_medium=cpc&utm_campaign=s4' } },
    fetch: async (_url: string, init: RequestInit) => { events.push(JSON.parse(String(init.body))); return new Response(null, { status: 503 }); },
  });
  for (const event of ['page_view', 'plan_selected', 'cycle_changed', 'checkout_started', 'payment_success']) {
    assert.doesNotThrow(() => dispatchAnalyticsEvent(event, { package_id: '25', billing_cycle: '1', theme: 'human' }, { page: '/pricing', sessionId: 's4' }));
  }
  await Promise.resolve();
  assert.equal(events.length, 5);
  for (const event of events) {
    assert.equal(event.packageId, 25); assert.equal(event.billingCycle, '1'); assert.equal(event.utmSource, 'search');
    assert.deepEqual(Object.keys(event).sort(), ['sessionId', 'eventType', 'page', 'utmSource', 'utmMedium', 'utmCampaign', 'packageId', 'billingCycle'].sort());
  }
});

test('S4 asynchronous tracking-provider rejections are also ignored', async () => {
  Object.assign(globalThis, {
    window: { umami: { track: () => Promise.reject(new Error('provider offline')) } },
    fetch: () => Promise.reject(new Error('tracking offline')),
  });
  dispatchAnalyticsEvent('page_view', undefined, { page: '/trial', sessionId: 's4' });
  await new Promise(resolve => setTimeout(resolve, 0));
});