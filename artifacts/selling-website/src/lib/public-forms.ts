import type { AdminLeadInput } from '@workspace/api-client-react';

/** Capture attribution when submitting, not at module load or a previous page. */
export function leadAttribution(interest?: string): Pick<AdminLeadInput,
  'utmSource' | 'utmMedium' | 'utmCampaign' | 'utmTerm' | 'utmContent' | 'referrer' | 'packageInterest'> {
  const query = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const read = (key: string, max = 200) => query.get(key)?.trim().slice(0, max) || null;
  return {
    utmSource: read('utm_source'), utmMedium: read('utm_medium'), utmCampaign: read('utm_campaign'),
    utmTerm: read('utm_term'), utmContent: read('utm_content'),
    referrer: typeof document === 'undefined' ? null : document.referrer.slice(0, 500) || null,
    packageInterest: read('packageInterest', 100) ?? read('packageId', 100) ?? read('plan', 100) ?? interest?.slice(0, 100) ?? null,
  };
}

export function publicFormError(error: unknown): string {
  const data = (error as { data?: { error?: string; code?: string; fields?: Record<string, string> } })?.data;
  if (data?.code === 'SLOT_TAKEN') return 'That slot was just taken, pick another';
  const fields = Object.values(data?.fields ?? {}).filter(Boolean).join(' ');
  return fields || data?.error || 'The request could not be completed. Please try again.';
}
