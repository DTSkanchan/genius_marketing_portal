import type { Package } from '@workspace/api-client-react';

export type WebsitePackage = Package & { pendingDetails?: true };

/** Keep unsupplied package details honest; these slots are never purchasable. */
export function getWebsitePackages(packages: Package[]): WebsitePackage[] {
  const visible: WebsitePackage[] = packages.filter(pkg => pkg.isPubliclyListed);
  if (!visible.length) return visible;
  while (visible.length < 6) {
    const number = visible.length + 1;
    visible.push({
      id: `pending-package-${number}`,
      name: `Package ${number}`,
      tier: 'custom',
      prices: { monthly: 0, quarterly: 0, annual: 0 },
      modules: [],
      employeeLimits: 'Pending',
      trialDays: 0,
      supportLevel: 'Pending',
      isPubliclyListed: true,
      publicDescription: 'Package name, pricing and features are pending client confirmation.',
      comparisonHighlights: [],
      marketingBadges: [],
      pendingDetails: true,
    });
  }
  return visible;
}
