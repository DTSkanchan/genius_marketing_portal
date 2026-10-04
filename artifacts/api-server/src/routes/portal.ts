import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import {
  LoginPortalBody, LoginPortalResponse, GetPortalMeResponse, GetPortalInvoicesResponse,
  GetPortalSubscriptionResponse, RenewPortalSubscriptionResponse, GetPortalUsersResponse,
  InvitePortalUserBody, InvitePortalUserResponse,
  AdvancePortalHrmsStatusResponse,
} from "@workspace/api-zod";
import {
  companies, portalUsers, invoices, publicUser, currentSubscription, createMockSession,
  requirePortalAccount, requireCompanyAdmin, INVITED_USER_DEV_PASSWORD,
} from "../lib/portalData";
import { createPendingOrder } from "./conversions";

const router: IRouter = Router();

router.post("/portal/login", async (req, res): Promise<void> => {
  const parsed = LoginPortalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a valid email address and password." });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  const user = [...portalUsers.values()].find((u) => u.email === email && u.password === parsed.data.password);
  const company = user ? companies.get(user.companyId) : undefined;
  if (!user || !company) {
    res.status(401).json({ error: "Incorrect email or password." });
    return;
  }
  // Accepting the prototype invitation activates the user. No real email is sent.
  user.status = "Active";
  res.json(LoginPortalResponse.parse({
    token: createMockSession(user), user: publicUser(user), company: currentSubscription(company),
  }));
});

// Everything below login is scoped to the authenticated user's own company.
router.use("/portal", requirePortalAccount);

router.get("/portal/me", async (req, res): Promise<void> => {
  res.json(GetPortalMeResponse.parse({
    user: publicUser(req.portalUser!), company: currentSubscription(req.portalCompany!),
  }));
});

router.get("/portal/invoices", async (req, res): Promise<void> => {
  const companyInvoices = [...invoices.values()]
    .filter((invoice) => invoice.companyId === req.portalUser!.companyId)
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  res.json(GetPortalInvoicesResponse.parse(companyInvoices));
});

router.get("/portal/subscription", async (req, res): Promise<void> => {
  res.json(GetPortalSubscriptionResponse.parse(currentSubscription(req.portalCompany!)));
});

router.post("/portal/subscription/renew", requireCompanyAdmin, async (req, res): Promise<void> => {
  const company = req.portalCompany!;
  const user = req.portalUser!;
  try {
    const order = createPendingOrder({
      packageId: company.packageId, billingCycle: company.billingCycle,
      company: company.name, contactName: user.name, email: user.email, gateway: "razorpay",
      industry: company.industry, country: company.country, state: company.state,
      city: company.city, employeeCount: company.employeeCount,
    }, company.companyId);
    res.status(201).json(RenewPortalSubscriptionResponse.parse({ orderId: order.orderId }));
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : "Cannot create renewal order." });
  }
});

// Prototype-only substitute for the BD action in the separate Genius Admin project.
router.post("/portal/dev/hrms-status", requireCompanyAdmin, async (req, res): Promise<void> => {
  const company = req.portalCompany!;
  if (company.hrmsSetupStatus === "Under Review") {
    company.hrmsSetupStatus = "In Progress";
  } else if (company.hrmsSetupStatus === "In Progress") {
    company.hrmsSetupStatus = "Ready";
    company.hrmsPortalUrl = `https://sandbox.geniuspayhr.example/hrms/${encodeURIComponent(company.companyId)}`;
  }
  res.json(AdvancePortalHrmsStatusResponse.parse(currentSubscription(company)));
});

router.get("/portal/users", requireCompanyAdmin, async (req, res): Promise<void> => {
  const users = [...portalUsers.values()]
    .filter((user) => user.companyId === req.portalUser!.companyId)
    .map(publicUser);
  res.json(GetPortalUsersResponse.parse(users));
});

router.post("/portal/users/invite", requireCompanyAdmin, async (req, res): Promise<void> => {
  const parsed = InvitePortalUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a name, valid email address, and supported role." });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  // Login has only email/password (no company selector), so email identifies one account.
  if ([...portalUsers.values()].some((user) => user.email === email)) {
    res.status(409).json({ error: "A portal user with this email already exists." });
    return;
  }
  const userId = `usr-${randomUUID()}`;
  const user = {
    userId, companyId: req.portalUser!.companyId, name: parsed.data.name.trim(), email,
    role: parsed.data.role, status: "Invited" as const, password: INVITED_USER_DEV_PASSWORD,
  };
  portalUsers.set(userId, user);
  res.status(201).json(InvitePortalUserResponse.parse(publicUser(user)));
});

export default router;