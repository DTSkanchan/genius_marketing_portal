import type { AdminPackage, AdminAvailability, AdminModule } from "@workspace/api-zod";

export const priceCycleKeys = { 0: "monthly", 1: "quarterly", 2: "halfYearly", 3: "annual" } as const;
export const portalCycleNames = { 0: "monthly", 1: "quarterly", 2: "halfyearly", 3: "annual" } as const;
export function ist(date = new Date()): string {
  return new Date(date.getTime() + 19_800_000).toISOString().replace("Z", "+05:30");
}
const essentialBands = [
  [1, 50, 4999, 14247, 26995, 50990],
  [51, 100, 8999, 25647, 48595, 91790],
  [101, 250, 17999, 51297, 97195, 183590],
  [251, 500, 32999, 94047, 178195, 336590],
] as const;
const professionalBands = [
  [1, 50, 9999, 28497, 53995, 101990],
  [51, 100, 17999, 51297, 97195, 183590],
  [101, 250, 34999, 99747, 188995, 356990],
  [251, 500, 64999, 185247, 350995, 662990],
] as const;
// Exactly one mock package has isFreeTrial: true with trialDays: 14 so both card CTA states are testable.
export const mockPackages: AdminPackage[] = [
  {
    id: 25,
    name: "Essential HR",
    tagline: "Core HR, attendance and statutory payroll for growing teams",
    isPopular: false,
    isFreeTrial: true,
    trialDays: 14,
    isCustom: false,
    maxUsers: 500,
    themeColor: "#2563eb",
    supportLevel: null,
    prices: { monthly: 4999, quarterly: 14247, halfYearly: 26995, annual: 50990 },
    pricingTiers: essentialBands.map(([minUsers, maxUsers, monthly, quarterly, halfYearly, annual], n) => ({
      tierId: 20 + n, minUsers, maxUsers, prices: { monthly, quarterly, halfYearly, annual },
    })),
    features: [{ id: 29, name: "Home", moduleId: 2 }],
  },
  {
    id: 26,
    name: "Professional HR",
    tagline: "Complete HR suite - hiring to exit, performance and custom reporting",
    isPopular: true,
    isFreeTrial: false,
    trialDays: 0,
    isCustom: false,
    maxUsers: 500,
    themeColor: "#7c3aed",
    supportLevel: null,
    prices: { monthly: 9999, quarterly: 28497, halfYearly: 53995, annual: 101990 },
    pricingTiers: professionalBands.map(([minUsers, maxUsers, monthly, quarterly, halfYearly, annual], n) => ({
      tierId: 24 + n, minUsers, maxUsers, prices: { monthly, quarterly, halfYearly, annual },
    })),
    features: [{ id: 29, name: "Home", moduleId: 2 }],
  },
];
mockPackages.push({
  id: 27, name: "Custom Enterprise", tagline: null, isPopular: false, isFreeTrial: false,
  trialDays: 0, isCustom: true, maxUsers: null, themeColor: null, supportLevel: null,
  prices: { monthly: null, quarterly: null, halfYearly: null, annual: null }, pricingTiers: [], features: [],
});
export const mockModules: AdminModule[] = [
  { id: 2, name: "Settings", icon: "settings-icon", description: null, packageIds: [25, 26] },
  { id: 3, name: "Recruitment", icon: null, description: null, packageIds: [26] },
  { id: 4, name: "Leave & Attendance", icon: null, description: null, packageIds: [25, 26] },
  { id: 5, name: "Employee", icon: null, description: null, packageIds: [25, 26] },
  { id: 6, name: "Performance & Appraisal", icon: null, description: null, packageIds: [26] },
  { id: 7, name: "Self Service", icon: null, description: null, packageIds: [25, 26] },
  { id: 44, name: "Payroll", icon: null, description: null, packageIds: [25, 26] },
  { id: 60, name: "Income Tax", icon: null, description: null, packageIds: [25, 26] },
  { id: 91, name: "Report", icon: null, description: null, packageIds: [25, 26] },
];
export const mockLookups = {
  industries: [{ id: 1, name: "IT Services" }, { id: 2, name: "Technology" }, { id: 3, name: "Manufacturing" }],
  countries: [
    { id: 1, name: "India", code: "IN", phoneCode: "+91" },
    { id: 2, name: "United Arab Emirates", code: "AE", phoneCode: "+971" },
    { id: 3, name: "United States", code: "US", phoneCode: "+1" },
    { id: 4, name: "United Kingdom", code: "GB", phoneCode: "+44" },
    { id: 5, name: "Singapore", code: "SG", phoneCode: "+65" },
    { id: 6, name: "Australia", code: "AU", phoneCode: "+61" },
  ],
};
export const mockStates = [{ id: 12, name: "Karnataka" }, { id: 13, name: "West Bengal" }, { id: 14, name: "Maharashtra" }];
export const mockCities: Record<number, { id: number; name: string }[]> = {
  12: [{ id: 340, name: "Bengaluru" }], 13: [{ id: 341, name: "Kolkata" }], 14: [{ id: 342, name: "Mumbai" }],
};
export function mockAvailability(days = 14): AdminAvailability[] {
  const slots = [];
  const today = new Date(Date.now() + 19_800_000);
  for (let i = 1; i <= Math.min(31, Math.max(1, days)); i++) {
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i));
    if ([0, 6].includes(date.getUTCDay())) continue;
    for (let h = 10; h < 18; h++) {
      const day = date.toISOString().slice(0, 10);
      slots.push({ start: `${day}T${h}:00:00+05:30`, end: `${day}T${h + 1}:00:00+05:30` });
    }
  }
  return [{ bdUserId: "be7cd110-1c9b-4486-b5c7-08dee34e6f47", bdName: "Mock BD owner", slots }];
}
