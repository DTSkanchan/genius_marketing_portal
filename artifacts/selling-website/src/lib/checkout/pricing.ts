import type { AdminCycle, AdminPackage, AdminPricingTier } from '@workspace/api-client-react';

export const cycles = [
  { id: 0, name: 'Monthly', key: 'monthly', months: 1, periodLabel: '1 month', suffix: '/mo' },
  { id: 1, name: 'Quarterly', key: 'quarterly', months: 3, periodLabel: '3 months', suffix: '/qtr' },
  { id: 2, name: 'Half-yearly', key: 'halfYearly', months: 6, periodLabel: '6 months', suffix: '/6 mo' },
  { id: 3, name: 'Annual', key: 'annual', months: 12, periodLabel: '12 months', suffix: '/yr' },
] as const;

export type CycleOption = (typeof cycles)[number];

export const UNAVAILABLE_CYCLE_MESSAGE = 'Not available for this billing period';
export const RESET_CYCLE_MESSAGE = 'That billing period is not available for this plan.';

export const cycleMeta = (cycle: AdminCycle): CycleOption =>
  cycles.find(c => c.id === cycle) ?? cycles[0];

export const cycleKey = (cycle: AdminCycle) => cycleMeta(cycle).key;

export const cycleSummaryLabel = (cycle: AdminCycle): string => {
  const meta = cycleMeta(cycle);
  return meta.id === 2 ? `${meta.name} (${meta.periodLabel})` : meta.name;
};

export const parseCycle = (value: string | null): AdminCycle =>
  value === '1' || value === 'quarterly'
    ? 1
    : value === '2' || value === 'halfYearly' || value === 'halfyearly' || value === 'half-yearly'
      ? 2
      : value === '3' || value === 'annual'
        ? 3
        : 0;

export function packagePriceForCycle(
  pkg: Pick<AdminPackage, 'isCustom' | 'prices' | 'pricingTiers'>,
  cycle: AdminCycle,
  employees?: number,
): number | null {
  if (pkg.isCustom) return null;
  const key = cycleKey(cycle);
  if (employees !== undefined) {
    const band = pkg.pricingTiers.find(t => employees >= t.minUsers && employees <= t.maxUsers);
    const val = band?.prices[key];
    return typeof val === 'number' && val > 0 ? val : null;
  }
  const top = pkg.prices[key];
  if (typeof top === 'number' && top > 0) return top;
  const firstBand = pkg.pricingTiers[0]?.prices[key];
  return typeof firstBand === 'number' && firstBand > 0 ? firstBand : null;
}

/** Cycles that have a non-null positive price on at least one visible non-custom package. */
export function offeredCycles(
  packages: ReadonlyArray<Pick<AdminPackage, 'isCustom' | 'prices' | 'pricingTiers'>>,
): CycleOption[] {
  const paid = packages.filter(p => !p.isCustom);
  if (paid.length === 0) return [...cycles];
  const offered = cycles.filter(c =>
    paid.some(p => {
      const top = p.prices[c.key];
      if (typeof top === 'number' && top > 0) return true;
      return p.pricingTiers.some(t => {
        const tierVal = t.prices[c.key];
        return typeof tierVal === 'number' && tierVal > 0;
      });
    }),
  );
  return offered.length > 0 ? offered : [cycles[0]];
}

export function firstOfferedCycle(
  packages: ReadonlyArray<Pick<AdminPackage, 'isCustom' | 'prices' | 'pricingTiers'>>,
  preferred?: AdminCycle,
): AdminCycle {
  const list = offeredCycles(packages);
  if (preferred !== undefined && list.some(c => c.id === preferred)) return preferred;
  return list[0].id;
}

export function isBillingCycleValidationError(error: unknown): boolean {
  const data = (error as { data?: { code?: string; fields?: Record<string, string> } } | null)?.data;
  return data?.code === 'VALIDATION' && Boolean(data.fields?.billingCycle);
}

export const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const numFmt = new Intl.NumberFormat('en-IN');

export function sortedTiers(tiers: ReadonlyArray<AdminPricingTier>): AdminPricingTier[] {
  return [...tiers].sort((a, b) => a.minUsers - b.minUsers || a.maxUsers - b.maxUsers);
}

export function formatSlabRange(tier: Pick<AdminPricingTier, 'minUsers' | 'maxUsers'>): string {
  const min = numFmt.format(tier.minUsers);
  const max = numFmt.format(tier.maxUsers);
  return tier.minUsers === tier.maxUsers ? min : `${min}–${max}`;
}

export function formatSlabLabel(tier: Pick<AdminPricingTier, 'minUsers' | 'maxUsers'>): string {
  const unit = tier.minUsers === 1 && tier.maxUsers === 1 ? 'employee' : 'employees';
  return `${formatSlabRange(tier)} ${unit}`;
}

export interface SlabContext {
  active: AdminPricingTier | null;
  next: AdminPricingTier | null;
  tiers: AdminPricingTier[];
}

export function resolveSlabContext(
  pkg: Pick<AdminPackage, 'isCustom' | 'pricingTiers'> | undefined,
  employees: number,
): SlabContext {
  if (!pkg || pkg.isCustom) return { active: null, next: null, tiers: [] };
  const tiers = sortedTiers(pkg.pricingTiers);
  if (!Number.isInteger(employees) || employees < 1) {
    return { active: null, next: tiers[0] ?? null, tiers };
  }
  const active = tiers.find(t => employees >= t.minUsers && employees <= t.maxUsers) ?? null;
  const threshold = active ? active.maxUsers : employees;
  const next = tiers.find(t => t.minUsers > threshold) ?? null;
  return { active, next, tiers };
}

export function collectControlSlabs(
  packages: ReadonlyArray<Pick<AdminPackage, 'isCustom' | 'pricingTiers'>>,
): Array<{ minUsers: number; maxUsers: number }> {
  const seen = new Map<string, { minUsers: number; maxUsers: number }>();
  for (const pkg of packages) {
    if (pkg.isCustom) continue;
    for (const tier of pkg.pricingTiers) {
      const key = `${tier.minUsers}-${tier.maxUsers}`;
      if (!seen.has(key)) {
        seen.set(key, { minUsers: tier.minUsers, maxUsers: tier.maxUsers });
      }
    }
  }
  return [...seen.values()].sort((a, b) => a.minUsers - b.minUsers || a.maxUsers - b.maxUsers);
}

export interface SlabTransition {
  from: AdminPricingTier;
  to: AdminPricingTier;
  direction: 'up' | 'down';
  grossDelta: number;
  totalDelta: number;
}

export function describeSlabTransition(
  pkg: AdminPackage | undefined,
  prevEmployees: number,
  nextEmployees: number,
  cycle: AdminCycle,
  discountPercent = 0,
): SlabTransition | null {
  if (!pkg || pkg.isCustom || prevEmployees === nextEmployees) return null;
  const prev = estimate(pkg, prevEmployees, cycle, discountPercent);
  const next = estimate(pkg, nextEmployees, cycle, discountPercent);
  if (!('band' in prev) || !('band' in next)) return null;
  if (prev.band.minUsers === next.band.minUsers && prev.band.maxUsers === next.band.maxUsers) {
    return null;
  }
  return {
    from: prev.band,
    to: next.band,
    direction: next.band.minUsers >= prev.band.minUsers ? 'up' : 'down',
    grossDelta: next.gross - prev.gross,
    totalDelta: next.total - prev.total,
  };
}

export type BandEstimate =
  | { error: string; unavailableCycle?: boolean; outsideSlabs?: boolean; maxSlabUsers?: number }
  | {
      gross: number;
      discount: number;
      net: number;
      gst: number;
      total: number;
      band: AdminPricingTier;
    };

export function estimate(
  pkg: AdminPackage | undefined,
  employees: number,
  cycle: AdminCycle,
  discountPercent = 0,
): BandEstimate {
  if (!pkg) return { error: 'Select a package.' } as const;
  if (pkg.isCustom) return { error: 'Contact Sales for this plan.' } as const;
  if (!Number.isInteger(employees) || employees < 1 || employees > 1_000_000) {
    return { error: 'Enter a whole employee count between 1 and 1,000,000.' } as const;
  }
  const band = pkg.pricingTiers.find(t => employees >= t.minUsers && employees <= t.maxUsers);
  if (!band) {
    const sorted = sortedTiers(pkg.pricingTiers);
    const maxSlabUsers = sorted.length > 0 ? sorted[sorted.length - 1].maxUsers : undefined;
    return {
      error: maxSlabUsers
        ? `Standard slabs cover up to ${numFmt.format(maxSlabUsers)} employees. Talk to Sales for custom pricing.`
        : 'Employee count is outside standard slabs. Talk to Sales for custom pricing.',
      outsideSlabs: true,
      maxSlabUsers,
    } as const;
  }
  const gross = band.prices[cycleKey(cycle)];
  if (gross === null || gross === undefined || gross <= 0) {
    return { error: UNAVAILABLE_CYCLE_MESSAGE, unavailableCycle: true } as const;
  }
  // All operands are non-negative: Math.round implements half-up, whole rupees.
  const discount = Math.round((gross * discountPercent) / 100);
  const net = gross - discount;
  const gst = Math.round((net * 18) / 100);
  return { gross, discount, net, gst, total: net + gst, band };
}
