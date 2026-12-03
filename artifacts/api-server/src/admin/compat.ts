import type {
  AdminAccount, AdminCreatedOrder, AdminInvoice, AdminLookups, AdminModule, AdminNamedId,
  AdminOrderStatus, AdminPackage, AdminPaymentResult, AdminPortalUser, Company,
  OnlineOrder, OrderInput, Package, PortalUser,
} from "@workspace/api-zod";
import { cycleNames, ist } from "./catalogue";
import { AdminFault, invalid, type AdminAdapter } from "./protocol";

// COMPAT: remove in S2 (pricing, checkout). Legacy package ids and cycle names
// remain accepted; every outgoing Admin request uses integer ids/cycles.
export function packageId(id: string | number): number {
  const aliases: Record<string, number> = { "pkg-starter": 25, "pkg-growth": 26, "pkg-custom": 27 };
  const parsed = aliases[String(id)] ?? Number(id);
  if (!Number.isInteger(parsed)) invalid("packageId", "Choose a valid package.");
  return parsed;
}
export function cycle(value: string | number): 0 | 1 | 3 {
  const parsed = ({ monthly: 0, quarterly: 1, annual: 3 } as Record<string, number>)[value] ?? value;
  if (parsed !== 0 && parsed !== 1 && parsed !== 3) invalid("billingCycle", "Choose monthly, quarterly or annual.");
  return parsed;
}
// COMPAT: remove in S2 (pricing, checkout). Retain every legacy marketing field;
// source all monetary values from Admin, never convert band totals to unit rates.
export function browserPackage(p: AdminPackage): Package {
  // COMPAT: remove in S2 (pricing, checkout). The legacy TypeScript contract
  // requires numeric prices. Return only enabled purchasable catalogue entries
  // in S1 rather than inventing a zero price for a custom/unavailable plan.
  if (p.isCustom || Object.values(p.prices).some(v => v === null)) {
    throw new AdminFault(400, "NOT_PURCHASABLE", "This plan requires the new pricing contract.");
  }
  return {
    ...p, prices: p.prices as { monthly: number; quarterly: number; annual: number },
    id: String(p.id), adminId: p.id, tier: p.isPopular ? "growth" : "starter",
    modules: p.features.map(f => f.name), employeeLimits: p.maxUsers ? `Up to ${p.maxUsers} employees` : "Custom employee count",
    supportLevel: p.supportLevel ?? "", isPubliclyListed: true, publicDescription: p.tagline ?? "",
    comparisonHighlights: p.features.map(f => f.name), marketingBadges: p.isPopular ? ["Most popular"] : [],
  };
}
// COMPAT: remove in S4 (leads, demo, trial, tracking). Supply the old module
// presentation fields without fabricating Admin functionality.
export function browserModule(m: AdminModule) {
  return { ...m, id: String(m.id), description: m.description ?? "", tagline: m.description ?? "",
    features: [], personas: ["hr", "cfo", "compliance-officer"], isUsp: false };
}
// COMPAT: remove in S2 (pricing, checkout). Legacy location names are resolved
// against real lookups; unknown names are rejected, not mapped to invented ids.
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
// COMPAT: remove in S2 (pricing, checkout). Preserve old order names/status and
// nullable portalSession; add Razorpay metadata without leaking credentials.
export function browserOrder(
  order: AdminCreatedOrder | AdminOrderStatus | AdminPaymentResult,
  metadata?: OrderMetadata, amounts?: AdminOrderStatus | AdminCreatedOrder,
): OnlineOrder {
  const totals = "gross" in order ? order : amounts;
  if (!totals) throw new AdminFault(502, "SERVER_ERROR", "The order amounts could not be loaded.");
  const invoiceUrl = "invoiceUrl" in order ? order.invoiceUrl : null;
  const publicReceiptUrl = invoiceUrl ? `/api/portal/invoices/${encodeURIComponent(invoiceUrl.split("/").at(-2)!)}/pdf` : null;
  return {
    orderId: order.orderId, gross: totals.gross, discount: totals.discount, gst: totals.gst, total: totals.total,
    ...("gatewayOrderId" in order ? {
      gatewayOrderId: order.gatewayOrderId, gatewayKeyId: order.gatewayKeyId,
      amountPaise: order.amountPaise, currency: order.currency, expiresAt: order.expiresAt,
    } : {}),
    ...("alreadyProcessed" in order ? { alreadyProcessed: order.alreadyProcessed } : {}),
    ...("invoiceNumber" in order ? { invoiceNumber: order.invoiceNumber } : {}),
    companyId: "companyId" in order ? order.companyId : metadata?.companyId ?? null,
    packageId: metadata?.packageId ?? "", packageName: metadata?.packageName ?? "",
    billingCycle: metadata?.billingCycle ?? "monthly", company: metadata?.company ?? "",
    email: metadata?.email ?? "", employeeCount: metadata?.employeeCount,
    leadId: metadata?.leadId ?? null, couponCode: metadata?.couponCode ?? null, createdAt: metadata?.createdAt ?? ist(),
    gateway: "razorpay", gatewayTxnId: null, status: order.status === "Created" ? "Pending Payment" : order.status,
    invoiceUrl: publicReceiptUrl, portalSession: null,
  };
}
