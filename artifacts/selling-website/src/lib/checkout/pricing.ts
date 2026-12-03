import type { AdminCycle, AdminPackage, AdminPricingTier } from '@workspace/api-client-react';

export const cycles = [
  { id: 0, name: 'Monthly', key: 'monthly' },
  { id: 1, name: 'Quarterly', key: 'quarterly' },
  { id: 3, name: 'Annual', key: 'annual' },
] as const;
export const cycleKey = (cycle: AdminCycle) => cycles.find(c => c.id === cycle)!.key;
export const parseCycle = (value: string | null): AdminCycle =>
  value === '1' || value === 'quarterly' ? 1 : value === '3' || value === 'annual' ? 3 : 0;
export const inr = (n: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
export type BandEstimate = { error: string } | {
  gross: number; discount: number; net: number; gst: number; total: number; band: AdminPricingTier;
};
export function estimate(pkg: AdminPackage | undefined, employees: number, cycle: AdminCycle, discountPercent = 0): BandEstimate {
  if (!pkg) return { error: 'Select a package.' } as const;
  if (pkg.isCustom) return { error: 'Contact Sales for this plan.' } as const;
  if (!Number.isInteger(employees) || employees < 1 || employees > 1_000_000) return { error: 'Enter a whole employee count between 1 and 1,000,000.' } as const;
  const band = pkg.pricingTiers.find(t => employees >= t.minUsers && employees <= t.maxUsers);
  if (!band) return { error: 'Employee count is outside all available bands. Contact Sales.' } as const;
  const gross = band.prices[cycleKey(cycle)];
  if (gross === null || gross <= 0) return { error: 'This billing cycle is unavailable. Choose another cycle.' } as const;
  // All operands are non-negative: Math.round implements half-up, whole rupees.
  const discount = Math.round(gross * discountPercent / 100);
  const net = gross - discount;
  const gst = Math.round(net * 18 / 100);
  return { gross, discount, net, gst, total: net + gst, band };
}
