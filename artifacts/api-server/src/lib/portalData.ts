import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import type { Company, Invoice, PortalUser } from "@workspace/api-zod";

// Prototype only: all records and sessions disappear when the API restarts.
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