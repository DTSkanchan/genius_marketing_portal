import type { AdminModule, AdminPackage, Package } from '@workspace/api-client-react';
import { modulesForPackage } from '@/lib/package-modules';

export type WebsitePackage = Omit<Package, 'prices'> & {
  prices: AdminPackage['prices'];
  isFreeTrial: boolean;
  isCustom: boolean;
  pendingDetails?: true;
};

/** Keep unsupplied package details honest; these slots are never purchasable. */
export function getWebsitePackages(
  packages: AdminPackage[],
  allModules?: AdminModule[],
): WebsitePackage[] {
  const visible: WebsitePackage[] = packages.map(p => {
    const moduleNames = modulesForPackage(allModules, p.id).map(m => m.name);
    return {
      id: String(p.id),
      name: p.name,
      tier: p.isCustom ? 'custom' : p.isPopular ? 'growth' : 'starter',
      prices: p.prices,
      modules: moduleNames,
      employeeLimits: p.maxUsers ? `Up to ${p.maxUsers} employees` : 'Custom',
      trialDays: p.trialDays,
      isFreeTrial: p.isFreeTrial,
      isCustom: p.isCustom,
      supportLevel: p.supportLevel ?? '',
      isPubliclyListed: true,
      publicDescription: p.tagline ?? '',
      comparisonHighlights: moduleNames,
      marketingBadges: p.isPopular ? ['Most popular'] : [],
    };
  });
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
      isFreeTrial: false,
      isCustom: true,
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
