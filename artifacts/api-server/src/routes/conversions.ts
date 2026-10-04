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
  CreateOrderBody,
  CreateOrderResponse,
  PayOrderResponse,
  GetOrderResponse,
  TrackEventBody,
  TrackEventResponse,
  type OrderInput,
  type OnlineOrder,
  type PortalSession,
} from "@workspace/api-zod";
import { packages, coupons } from "../lib/mockData";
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

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const pkg = packages.find((p) => p.id === parsed.data.packageId);
  if (!pkg) {
    res.status(404).json({ error: "Package not found" });
    return;
  }
  if (pkg.tier === "custom") {
    res.status(400).json({ error: "Custom enterprise plans are handled via Contact Sales." });
    return;
  }
  const email = parsed.data.email.trim().toLowerCase();
  if ([...portalUsers.values()].some((user) => user.email === email)) {
    res.status(409).json({ error: "This email already has a portal account. Please log in to renew." });
    return;
  }
  try {
    const order = createPendingOrder({ ...parsed.data, email });
    // Parsing the response removes password and all other internal-only fields.
    res.status(201).json(CreateOrderResponse.parse(order));
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : "Invalid order." });
  }
});

router.post("/orders/:orderId/pay", async (req, res): Promise<void> => {
  const raw = req.params["orderId"];
  const orderId = Array.isArray(raw) ? raw[0] : raw;
  const order = orderId ? orders.get(orderId) : undefined;
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  const access = renewalAccess(req, order);
  if (access) {
    res.status(access).json({ error: "Log in as this company's admin to pay its renewal order." });
    return;
  }
  // Session credentials exist only in this first payment response, never in the
  // stored order or subsequent order reads / idempotent payment responses.
  let portalSession: PortalSession | null = null;
  if (order.status !== "Paid") {
    const now = new Date().toISOString();
    if (!order.companyId) {
      if ([...portalUsers.values()].some((user) => user.email === order.email)) {
        res.status(409).json({ error: "This email already has a portal account. Log in to renew instead." });
        return;
      }
      if (!order.password) {
        res.status(400).json({ error: "The registration password is missing. Please create a new order." });
        return;
      }
      const companyId = `co-${randomUUID()}`;
      const company = {
        companyId, name: order.company, industry: order.industry, country: order.country,
        state: order.state, city: order.city, employeeCount: order.employeeCount,
        packageId: order.packageId, packageName: order.packageName,
        billingCycle: order.billingCycle, startDate: now,
        endDate: addBillingMonths(now, order.billingCycle), status: "Active" as const,
        hrmsSetupStatus: "Under Review" as const, hrmsPortalUrl: null,
      };
      companies.set(companyId, company);
      const userId = `usr-${randomUUID()}`;
      const user = {
        userId, companyId, name: order.contactName, email: order.email,
        role: "company_admin" as const, password: order.password, status: "Active" as const,
      };
      portalUsers.set(userId, user);
      portalSession = { token: createMockSession(user), user: publicUser(user), company };
      order.companyId = companyId;
      delete order.password;
    } else {
      const company = companies.get(order.companyId);
      if (!company) {
        res.status(404).json({ error: "The renewal company no longer exists." });
        return;
      }
      company.endDate = addBillingMonths(company.endDate, order.billingCycle);
      company.status = "Active";
    }
    const invoiceId = `inv-${randomUUID()}`;
    invoices.set(invoiceId, {
      invoiceId, orderId: order.orderId, companyId: order.companyId,
      gross: order.gross, discount: order.discount, gst: order.gst, total: order.total,
      status: "Paid", issuedAt: now,
    });
    order.status = "Paid";
    order["gatewayTxnId"] = `txn_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
    order["invoiceUrl"] = `/api/orders/${order.orderId}`;
    req.log.info({ orderId: order.orderId }, "Payment confirmed (mock webhook to Admin POST /orders/webhook)");
  }
  res.json(PayOrderResponse.parse({ ...order, portalSession }));
});

router.get("/orders/:orderId", async (req, res): Promise<void> => {
  const raw = req.params["orderId"];
  const orderId = Array.isArray(raw) ? raw[0] : raw;
  const order = orderId ? orders.get(orderId) : undefined;
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  const access = renewalAccess(req, order);
  if (access) {
    res.status(access).json({ error: "Log in as this company's admin to view its renewal order." });
    return;
  }
  res.json(GetOrderResponse.parse(order));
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
