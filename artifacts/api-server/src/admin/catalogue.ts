import type { AdminPackage, AdminAvailability, AdminModule } from "@workspace/api-zod";

export const cycleNames = { 0: "monthly", 1: "quarterly", 3: "annual" } as const;
export function ist(date = new Date()): string {
  return new Date(date.getTime() + 19_800_000).toISOString().replace("Z", "+05:30");
}
const bands = [[1, 50, 4999, 14247, 50990], [51, 100, 8999, 25647, 91790],
  [101, 250, 17999, 51297, 183590], [251, 500, 32999, 94047, 336590]];
// The reference gives exact prices for package 25 only. Package 26 is an explicitly
// synthetic mock fixture using those same example tiers, not a claim about live prices.
// Exactly one mock package has isFreeTrial: true with trialDays: 14 so both card CTA states are testable.
export const mockPackages: AdminPackage[] = [25, 26].map((id, index) => ({
  id, name: index === 0 ? "Essential HR" : "Mock HR Plus",
  tagline: index === 0 ? "Core HR, attendance and statutory payroll for growing teams" : "Mock package for contract testing",
  isPopular: index === 1, isFreeTrial: index === 0, trialDays: index === 0 ? 14 : 0, isCustom: false, maxUsers: 500,
  themeColor: "#2563eb", supportLevel: null,
  prices: { monthly: 4999, quarterly: 14247, annual: 50990 },
  pricingTiers: bands.map(([minUsers, maxUsers, monthly, quarterly, annual], n) => ({
    tierId: 20 + index * 4 + n, minUsers, maxUsers, prices: { monthly, quarterly, annual },
  })),
  features: [{ id: 29, name: "Home", moduleId: 2 }],
}));
mockPackages.push({
  id: 27, name: "Custom Enterprise", tagline: null, isPopular: false, isFreeTrial: false,
  trialDays: 0, isCustom: true, maxUsers: null, themeColor: null, supportLevel: null,
  prices: { monthly: null, quarterly: null, annual: null }, pricingTiers: [], features: [],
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
