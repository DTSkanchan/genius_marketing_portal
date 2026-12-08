import type { AdminModule, AdminPackage } from '@workspace/api-client-react';

export const MAX_VISIBLE_MODULES = 5;

/**
 * Returns A2 modules belonging to `packageId` in Admin's exact A2 sort order.
 * Never invents, renames, or filters modules.
 */
export function modulesForPackage(
  modules: AdminModule[] | undefined,
  packageId: number,
): AdminModule[] {
  if (!modules?.length) return [];
  return modules.filter(m => Array.isArray(m.packageIds) && m.packageIds.includes(packageId));
}

export function partitionPackageModules(
  modules: AdminModule[],
  expanded: boolean,
  limit = MAX_VISIBLE_MODULES,
): { visible: AdminModule[]; hiddenCount: number; hasMore: boolean } {
  const hiddenCount = Math.max(0, modules.length - limit);
  const visible = expanded ? modules : modules.slice(0, limit);
  return { visible, hiddenCount, hasMore: hiddenCount > 0 };
}

/** A package offers a trial only when A1 sets isFreeTrial === true AND trialDays > 0. */
export function hasPackageTrial(pkg: Pick<AdminPackage, 'isFreeTrial' | 'trialDays'>): boolean {
  return pkg.isFreeTrial === true && typeof pkg.trialDays === 'number' && pkg.trialDays > 0;
}

export type PackagePrimaryCta =
  | { kind: 'custom'; label: 'Contact sales'; href: string }
  | { kind: 'trial'; label: 'Start trial'; href: '/trial' }
  | { kind: 'buy'; label: 'Buy now'; href: string };

export function packagePrimaryCta(
  pkg: Pick<AdminPackage, 'id' | 'isCustom' | 'isFreeTrial' | 'trialDays'>,
  checkoutUrl: string,
): PackagePrimaryCta {
  if (pkg.isCustom) {
    return { kind: 'custom', label: 'Contact sales', href: `/contact?packageId=${pkg.id}` };
  }
  if (hasPackageTrial(pkg)) {
    return { kind: 'trial', label: 'Start trial', href: '/trial' };
  }
  return { kind: 'buy', label: 'Buy now', href: checkoutUrl };
}
