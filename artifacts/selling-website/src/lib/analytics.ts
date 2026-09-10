export type AnalyticsData = Record<string, string | number | boolean>;

export interface AnalyticsContext {
  page: string;
  sessionId: string;
}

declare global {
  interface Window {
    umami?: {
      track(name: string, data?: AnalyticsData): void;
    };
  }
}

function backendPayload(
  name: string,
  data: AnalyticsData | undefined,
  context: AnalyticsContext,
) {
  return {
    sessionId: context.sessionId,
    eventType: name,
    page: context.page,
    theme: data?.theme,
    variant: data?.variant,
    previousVariant: data?.previous_variant,
    location: data?.location,
    outcome: data?.outcome,
    mode: data?.mode,
    companySize: data?.company_size,
    industry: data?.industry,
    packageId: data?.package_id,
    billingCycle: data?.billing_cycle,
  };
}

export function dispatchAnalyticsEvent(
  name: string,
  data: AnalyticsData | undefined,
  context: AnalyticsContext,
): void {
  try {
    window.umami?.track(name, data);
  } catch {
    // The published analytics tracker is optional and must never break the app.
  }

  try {
    void fetch('/api/track/events', {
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

export function analyticsTheme(theme: string | null): string {
  return theme ?? 'chooser';
}