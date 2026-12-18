import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import {
  CreateLeadBody,
  CreateLeadResponse,
  CreateDemoRequestBody,
  CreateDemoRequestResponse,
  CreateTrialRequestBody,
  CreateTrialRequestResponse,
  VerifyTrialOtpBody,
  VerifyTrialOtpResponse,
  TrackEventBody,
  TrackEventResponse,
  type OrderInput,
  type OnlineOrder,
  type PortalSession,
} from "@workspace/api-zod";
import { packages, coupons } from "../lib/mockData";
import { verifyTurnstileToken } from "../lib/turnstile";
import {
  companies, portalUsers, invoices, addBillingMonths, BILLING_MONTHS, portalAccount,
  createMockSession, publicUser,
} from "../lib/portalData";

const router: IRouter = Router();

// Prototype-phase in-memory stores (PRD §5.3). Payload shapes match the Admin
// contract exactly so the real API can be swapped in later.
type TrialRecord = {
  trialRequestId: string;
  email: string;
  otpVerified: boolean;
  sandboxUrl: string | null;
  provisioningStatus: string;
  trialDays: number;
  createdAt: string;
};
type OrderDetails = Omit<OrderInput, "password"> & { password?: string };
export type OrderRecord = Omit<OnlineOrder, keyof OrderDetails> & Omit<OrderDetails, "leadId" | "couponCode"> & {
  leadId: string | null;
  couponCode: string | null;
  packageName: string;
  companyId: string | null;
  isRenewal: boolean;
};

const leads = new Map<string, unknown>();
const trials = new Map<string, TrialRecord>();
export const orders = new Map<string, OrderRecord>();

const MOCK_OTP = "123456";
const GST_RATE = 0.18;

export function createPendingOrder(data: OrderDetails, companyId: string | null = null): OrderRecord {
  const pkg = packages.find((p) => p.id === data.packageId);
  if (!pkg || pkg.tier === "custom") throw new Error("This package is not available for online checkout.");
  if (!Number.isInteger(data.employeeCount) || data.employeeCount < 1) {
    throw new Error("Employee Count must be a whole number of at least 1.");
  }
  const limit = Number(pkg.employeeLimits.match(/\d+/)?.[0]);
  if (limit && data.employeeCount > limit) {
    throw new Error(`${pkg.name} supports ${pkg.employeeLimits.toLowerCase()}. Choose a suitable package.`);
  }
  const gross = pkg.prices[data.billingCycle] * data.employeeCount * BILLING_MONTHS[data.billingCycle];
  const code = data.couponCode?.trim().toUpperCase();
  const discountPercent = code ? coupons[code] ?? 0 : 0;
  const discount = Math.round(gross * discountPercent / 100);
  const gst = Math.round((gross - discount) * GST_RATE);
  const order: OrderRecord = {
    ...data,
    email: data.email.trim().toLowerCase(),
    orderId: `ord-${randomUUID()}`,
    leadId: data.leadId ?? null,
    companyId,
    portalSession: null,
    isRenewal: companyId !== null,
    packageName: pkg.name,
    couponCode: code && discountPercent > 0 ? code : null,
    gross, discount, gst, total: gross - discount + gst,
    gateway: "razorpay",
    gatewayTxnId: null,
    status: "Pending Payment",
    invoiceUrl: null,
    createdAt: new Date().toISOString(),
  };
  orders.set(order.orderId, order);
  return order;
}

function renewalAccess(req: Parameters<typeof portalAccount>[0], order: OrderRecord): number | null {
  if (!order.isRenewal) return null;
  const account = portalAccount(req);
  if (!account) return 401;
  if (account.company.companyId !== order.companyId || account.user.role !== "company_admin") return 403;
  return null;
}

router.post("/leads", async (req, res): Promise<void> => {
  const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
  if (body.entryPoint === "contact-us") {
    const captcha = await verifyTurnstileToken(req.get("X-Turnstile-Token"), req.ip);
    if (captcha === "unavailable") {
      res.status(503).json({ error: "Security verification is temporarily unavailable. Please try again later." });
      return;
    }
    if (captcha !== "valid") {
      res.status(400).json({ error: "Please complete the security verification." });
      return;
    }
  }
  const parsed = CreateLeadBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const leadId = `lead-${randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();
  leads.set(leadId, { ...parsed.data, leadSource: "Website", leadId, createdAt });
  req.log.info({ leadId, entryPoint: parsed.data.entryPoint }, "Lead captured (mock push to Admin)");
  res.status(201).json(CreateLeadResponse.parse({ leadId, status: "New", createdAt }));
});

router.post("/demo-requests", async (req, res): Promise<void> => {
  const parsed = CreateDemoRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { preferredSlots } = parsed.data;
  if (preferredSlots.length < 2 || preferredSlots.length > 3) {
    res.status(400).json({ error: "Please select 2 to 3 preferred slots." });
    return;
  }
  const demoRequestId = `demo-${randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();
  req.log.info({ demoRequestId, leadId: parsed.data.leadId }, "Demo request created as Pending Confirmation");
  res.status(201).json(
    CreateDemoRequestResponse.parse({
      demoRequestId,
      leadId: parsed.data.leadId,
      status: "Pending Confirmation",
      preferredSlots,
      createdAt,
    }),
  );
});

router.post("/trial-requests", async (req, res): Promise<void> => {
  const parsed = CreateTrialRequestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const trialRequestId = `trial-${randomUUID().slice(0, 8)}`;
  const record: TrialRecord = {
    trialRequestId,
    email: parsed.data.email,
    otpVerified: false,
    sandboxUrl: null,
    provisioningStatus: "Awaiting OTP Verification",
    trialDays: parsed.data.trialDays ?? 14,
    createdAt: new Date().toISOString(),
  };
  trials.set(trialRequestId, record);
  req.log.info({ trialRequestId }, "Trial request created (mock OTP sent)");
  res.status(201).json(CreateTrialRequestResponse.parse(record));
});

router.post("/trial-requests/verify-otp", async (req, res): Promise<void> => {
  const parsed = VerifyTrialOtpBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const trial = trials.get(parsed.data.trialRequestId);
  if (!trial) {
    res.status(404).json({ error: "Trial request not found" });
    return;
  }
  if (parsed.data.otp !== MOCK_OTP) {
    res.json(
      VerifyTrialOtpResponse.parse({
        verified: false,
        provisioningStatus: trial.provisioningStatus,
        sandboxUrl: null,
      }),
    );
    return;
  }
  trial.otpVerified = true;
  trial.provisioningStatus = "Provisioned";
  trial.sandboxUrl = `https://sandbox.geniuspayhr.example/${trial.trialRequestId}`;
  res.json(
    VerifyTrialOtpResponse.parse({
      verified: true,
      provisioningStatus: trial.provisioningStatus,
      sandboxUrl: trial.sandboxUrl,
    }),
  );
});

router.post("/track/events", async (req, res): Promise<void> => {
  const parsed = TrackEventBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  req.log.info({ analyticsEvent: parsed.data }, "Visitor event");
  res.status(202).json(TrackEventResponse.parse({ accepted: true }));
});

export default router;
