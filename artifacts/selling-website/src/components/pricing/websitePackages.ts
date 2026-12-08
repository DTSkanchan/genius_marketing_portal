import type { AdminModule, AdminPackage, Package } from '@workspace/api-client-react';
import { modulesForPackage } from '../../lib/package-modules';

export type WebsitePackage = Omit<Package, 'prices'> & {
  prices: AdminPackage['prices'];
  isFreeTrial: boolean;
  isCustom: boolean;
};

/** Return only real packages supplied by the public packages API. */
export function getWebsitePackages(
  packages: AdminPackage[],
  allModules?: AdminModule[],
): WebsitePackage[] {
  return packages.map(p => {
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
}
