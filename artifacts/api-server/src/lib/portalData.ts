import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import type { Company, Invoice, PortalUser } from "@workspace/api-zod";
import { packages } from "./mockData";

// Prototype only: user-created records and sessions disappear on restart.
// A dedicated public demo account is seeded again on every process startup.
// Passwords are stored internally for this mock; never serialize these records.
export type PortalUserRecord = PortalUser & { password: string };
export const companies = new Map<string, Company>();
export const portalUsers = new Map<string, PortalUserRecord>();
export const invoices = new Map<string, Invoice>();
const sessions = new Map<string, string>();

// Prototype-only substitute for an invitation email; not a production credential.
export const INVITED_USER_DEV_PASSWORD = "Welcome@123";
export const BILLING_MONTHS = { monthly: 1, quarterly: 3, annual: 12 } as const;

declare global {
  namespace Express {
    interface Request {
      portalUser?: PortalUserRecord;
      portalCompany?: Company;
    }
  }
}

export function publicUser(user: PortalUserRecord): PortalUser {
  const { password: _password, ...safe } = user;
  return safe;
}

export function addBillingMonths(value: string, cycle: Company["billingCycle"]): string {
  const date = new Date(value);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + BILLING_MONTHS[cycle]);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString();
}

export function currentSubscription(company: Company): Company {
  const daysLeft = Math.ceil((new Date(company.endDate).getTime() - Date.now()) / 86_400_000);
  return {
    ...company,
    status: daysLeft < 0 ? "Expired" : daysLeft <= 30 ? "Expiring Soon" : "Active",
  };
}

export function createMockSession(user: PortalUserRecord): string {
  // Opaque in-memory mock token. No expiry, production auth provider, or email flow.
  const token = randomUUID();
  sessions.set(token, user.userId);
  return token;
}

export function portalAccount(req: Request) {
  const authorization = req.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  const userId = sessions.get(authorization.slice(7));
  const user = userId ? portalUsers.get(userId) : undefined;
  const company = user ? companies.get(user.companyId) : undefined;
  return user && company ? { user, company } : null;
}

export function requirePortalAccount(req: Request, res: Response, next: NextFunction): void {
  const account = portalAccount(req);
  if (!account) {
    res.status(401).json({ error: "Your portal session is missing or invalid. Please log in." });
    return;
  }
  req.portalUser = account.user;
  req.portalCompany = account.company;
  next();
}

export function requireCompanyAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.portalUser?.role !== "company_admin") {
    res.status(403).json({ error: "This action is only available to a Company Admin." });
    return;
  }
  next();
}

/** Public prototype fixture, not a production credential or a login bypass. */
export function seedDemoPortalAccount(): void {
  const userId = "usr-public-demo";
  const companyId = "co-public-demo";
  if (portalUsers.has(userId) && companies.has(companyId)) return;
  const pkg = packages.find(item => item.id === "pkg-starter");
  if (!pkg) throw new Error("The prototype demo requires the Starter package.");
  const startDate = new Date().toISOString();
  const company: Company = {
    companyId, name: "Portal Demo Company", industry: "Technology",
    country: "India", state: "West Bengal", city: "Kolkata", employeeCount: 10,
    packageId: pkg.id, packageName: pkg.name, billingCycle: "quarterly",
    startDate, endDate: addBillingMonths(startDate, "quarterly"), status: "Active",
    hrmsSetupStatus: "Under Review", hrmsPortalUrl: null,
  };
  companies.set(companyId, company);
  portalUsers.set(userId, {
    userId, companyId, name: "Demo Admin",
    email: "portal.demo.1791925716@example.com", password: "PortalDemo@123",
    role: "company_admin", status: "Active",
  });
  const gross = pkg.prices.quarterly * company.employeeCount * BILLING_MONTHS.quarterly;
  const gst = Math.round(gross * 0.18);
  invoices.set("inv-public-demo", {
    invoiceId: "inv-public-demo", orderId: "order-public-demo", companyId,
    gross, discount: 0, gst, total: gross + gst, status: "Paid", issuedAt: startDate,
  });
}

seedDemoPortalAccount();