import type { AdminPackage, Package } from '@workspace/api-client-react';

export type WebsitePackage = Omit<Package, 'prices'> & { prices: AdminPackage['prices']; pendingDetails?: true };

/** Keep unsupplied package details honest; these slots are never purchasable. */
export function getWebsitePackages(packages: AdminPackage[]): WebsitePackage[] {
  const visible: WebsitePackage[] = packages.map(p => ({
    id: String(p.id), name: p.name, tier: p.isCustom ? 'custom' : p.isPopular ? 'growth' : 'starter',
    prices: p.prices,
    modules: p.features.map(f => f.name), employeeLimits: p.maxUsers ? `Up to ${p.maxUsers} employees` : 'Custom',
    trialDays: p.trialDays, supportLevel: p.supportLevel ?? '', isPubliclyListed: true,
    publicDescription: p.tagline ?? '', comparisonHighlights: p.features.map(f => f.name),
    marketingBadges: p.isPopular ? ['Most popular'] : [],
  }));
  if (!visible.length) return visible;
  while (visible.length < 6) {
    const number = visible.length + 1;
    visible.push({
      id: `pending-package-${number}`,
      name: `Package ${number}`,
      tier: 'custom',
      prices: { monthly: null, quarterly: null, annual: null },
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
