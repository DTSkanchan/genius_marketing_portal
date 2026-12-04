export type AnalyticsData = Record<string, string | number | boolean>;
import type { AdminTrackInput } from '@workspace/api-client-react';

export interface AnalyticsContext {
  page: string;
  sessionId: string;
}

declare global {
  interface Window {
    umami?: {
      track(name: string, data?: AnalyticsData): void | Promise<unknown>;
    };
  }
}

function backendPayload(
  name: string,
  data: AnalyticsData | undefined,
  context: AnalyticsContext,
): AdminTrackInput {
  const params = new URLSearchParams(window.location?.search ?? '');
  const rawId = data?.package_id ?? data?.packageId;
  const id = rawId === undefined ? NaN : Number(rawId);
  return {
    sessionId: context.sessionId,
    eventType: name,
    page: context.page,
    utmSource: params.get('utm_source')?.slice(0, 200) ?? null,
    utmMedium: params.get('utm_medium')?.slice(0, 200) ?? null,
    utmCampaign: params.get('utm_campaign')?.slice(0, 200) ?? null,
    packageId: Number.isSafeInteger(id) && id > 0 ? id : null,
    billingCycle: data?.billing_cycle === undefined ? null : String(data.billing_cycle).slice(0, 20),
  };
}

export function dispatchAnalyticsEvent(
  name: string,
  data: AnalyticsData | undefined,
  context: AnalyticsContext,
): void {
  try {
    const sent = window.umami?.track(name, data);
    if (sent) void Promise.resolve(sent).catch(() => { /* Optional provider failures are ignored. */ });
  } catch {
    // The published analytics tracker is optional and must never break the app.
  }

  try {
    const prefix = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '');
    void fetch(`${prefix}/api/track/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(backendPayload(name, data, context)),
      keepalive: true,
    }).catch(() => {
      // The first-party event sink is also non-critical.
    });
  } catch {
    // Analytics must never interrupt navigation or form completion.
  }
}

export function analyticsTheme(_theme: string | null): 'human' {
  return 'human';
}