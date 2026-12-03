import type {
  AdminAccount, AdminInvoice, AdminLookups, AdminModule, AdminNamedId,
  AdminPackage, AdminPortalUser, Company, OrderInput, PortalUser,
} from "@workspace/api-zod";
import { invalid, type AdminAdapter } from "./protocol";

// COMPAT: remove in S4 (leads, demo, trial, tracking). Supply the old module
// presentation fields without fabricating Admin functionality.
export function browserModule(m: AdminModule) {
  return { ...m, id: String(m.id), description: m.description ?? "", tagline: m.description ?? "",
    features: [], personas: ["hr", "cfo", "compliance-officer"], isUsp: false };
}
// COMPAT: remove in S4 (leads, demo, trial, tracking). Reuse name lookup for lead/trial inputs.
export async function lookupIds(adapter: AdminAdapter, input: {
  industry?: string; country?: string; state?: string; city?: string;
}, strict = true) {
  const data = (await adapter.request<AdminLookups>("GET", "/public/lookups")).data;
  const find = (list: AdminNamedId[], name: string | undefined, field: string) => {
    if (!name) return undefined;
    // COMPAT: remove in S4 (leads, demo, trial, tracking). The trial form uses
    // "IT"; resolve that known label to the actual lookup, never invent an id.
    const label = field === "industry" && name.toUpperCase() === "IT" ? "IT Services" : name;
    const found = list.find(i => i.name.toLowerCase() === label.trim().toLowerCase());
    if (!found && strict) invalid(field, "Choose a value from the available lookups.");
    return found?.id;
  };
  const industryId = find(data.industries, input.industry, "industry");
  const countryId = find(data.countries, input.country, "country");
  const states = countryId ? (await adapter.request<AdminNamedId[]>("GET", `/public/lookups/states?countryId=${countryId}`)).data : [];
  const stateId = find(states, input.state, "state");
  const cities = stateId ? (await adapter.request<AdminNamedId[]>("GET", `/public/lookups/cities?stateId=${stateId}`)).data : [];
  const cityId = find(cities, input.city, "city");
  return { industryId, countryId, stateId, cityId };
}
// COMPAT: remove in S3 (portal). Old pages expect userId/companyId and a flat
// company, whereas Admin returns user.id, company.id and nested location.
export function browserUser(user: AdminPortalUser, companyId: string): PortalUser {
  return { ...user, userId: user.id, companyId, status: user.status === "Invited" ? "Invited" : "Active" };
}
// COMPAT: remove in S3 (portal). Keep the flat Company envelope and old field names.
export function browserCompany(account: AdminAccount, packages: AdminPackage[], hrmsPortalUrl: string | null = null): Company {
  const c = account.company, p = packages.find(p => p.name === c.package);
  return {
    ...c, companyId: c.id, name: c.name, industry: c.industry ?? "",
    country: c.location.country ?? "", state: c.location.state ?? "", city: c.location.city ?? "",
    packageId: p ? String(p.id) : "", packageName: c.package ?? "", billingCycle: c.billingCycle ?? "monthly",
    startDate: c.startDate ?? "", endDate: c.endDate ?? "",
    status: c.status === "Expired" ? "Expired" : c.status === "Expiring Soon" ? "Expiring Soon" : "Active",
    hrmsPortalUrl: c.hrmsSetupStatus === "Ready" ? hrmsPortalUrl : null,
    totalPayable: c.totalPayable ?? undefined,
  };
}
// COMPAT: remove in S3 (portal). Preserve companyId on invoices and rewrite
// receipt URLs to the authenticated gateway, never expose upstream URLs.
export function browserInvoice(invoice: AdminInvoice, companyId: string) {
  return { ...invoice, companyId, pdfUrl: `/api/portal/invoices/${encodeURIComponent(invoice.invoiceId)}/pdf` };
}
export type OrderMetadata = Omit<OrderInput, "password"> & { createdAt: string; companyId?: string; packageName?: string };
