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
} from "@workspace/api-zod";
import { packages, coupons } from "../lib/mockData";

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
type OrderRecord = Record<string, unknown> & { orderId: string; status: string };

const leads = new Map<string, unknown>();
const trials = new Map<string, TrialRecord>();
const orders = new Map<string, OrderRecord>();

const MOCK_OTP = "123456";
const GST_RATE = 0.18;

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
  const cycle = parsed.data.billingCycle;
  const perEmployee = pkg.prices[cycle];
  const months = cycle === "monthly" ? 1 : cycle === "quarterly" ? 3 : 12;
  // Prototype pricing: flat 100-employee assumption for gross computation.
  const gross = perEmployee * 100 * months;
  let discountPercent = 0;
  const code = parsed.data.couponCode?.trim().toUpperCase();
  if (code) {
    discountPercent = coupons[code] ?? 0;
  }
  const discount = Math.round(gross * (discountPercent / 100));
  const taxable = gross - discount;
  const gst = Math.round(taxable * GST_RATE);
  const total = taxable + gst;
  const orderId = `ord-${randomUUID().slice(0, 8)}`;
  const order: OrderRecord = {
    orderId,
    leadId: parsed.data.leadId ?? null,
    packageId: pkg.id,
    packageName: pkg.name,
    billingCycle: cycle,
    couponCode: code && discountPercent > 0 ? code : null,
    gross,
    gst,
    discount,
    total,
    gateway: parsed.data.gateway,
    gatewayTxnId: null,
    status: "Pending Payment",
    invoiceUrl: null,
    company: parsed.data.company,
    email: parsed.data.email,
    createdAt: new Date().toISOString(),
  };
  orders.set(orderId, order);
  res.status(201).json(CreateOrderResponse.parse(order));
});

router.post("/orders/:orderId/pay", async (req, res): Promise<void> => {
  const raw = req.params["orderId"];
  const orderId = Array.isArray(raw) ? raw[0] : raw;
  const order = orderId ? orders.get(orderId) : undefined;
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  if (order.status !== "Paid") {
    order.status = "Paid";
    order["gatewayTxnId"] = `txn_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
    order["invoiceUrl"] = `/api/orders/${order.orderId}`;
    req.log.info({ orderId: order.orderId }, "Payment confirmed (mock webhook to Admin POST /orders/webhook)");
  }
  res.json(PayOrderResponse.parse(order));
});

router.get("/orders/:orderId", async (req, res): Promise<void> => {
  const raw = req.params["orderId"];
  const orderId = Array.isArray(raw) ? raw[0] : raw;
  const order = orderId ? orders.get(orderId) : undefined;
  if (!order) {
    res.status(404).json({ error: "Order not found" });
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
  req.log.debug({ sessionId: parsed.data.sessionId, eventType: parsed.data.eventType, page: parsed.data.page }, "Visitor event");
  res.status(202).json(TrackEventResponse.parse({ accepted: true }));
});

export default router;
