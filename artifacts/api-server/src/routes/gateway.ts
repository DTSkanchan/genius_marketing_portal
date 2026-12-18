import { randomUUID } from "node:crypto";
import { Router, type Request, type Response, type IRouter } from "express";
import {
  CreateLeadBody, CreateDemoRequestBody, CreateTrialRequestBody, VerifyTrialOtpBody,
  CreateOrderBody, LoginPortalBody, InvitePortalUserBody, TrackEventBody, ValidateCouponBody,
  SubscribeMockNewsletterBody, SubscribeNewsletterBody, UnsubscribeNewsletterBody,
  type AdminAccount, type AdminAvailability, type AdminCreatedOrder, type AdminDemoResult,
  type AdminHrms, type AdminInvoice, type AdminLeadResult, type AdminLookups, type AdminModule,
  type AdminNamedId, type AdminNewsletterSubscribeResult, type AdminNewsletterUnsubscribeResult,
  type AdminOrderInput, type AdminOrderStatus, type AdminOtpResult,
  type AdminPackage, type AdminPaymentResult, type AdminPortalUser, type AdminSession,
  type AdminSubscription, type AdminTrialResult,
  type CheckoutContext, type CheckoutPayment,
} from "@workspace/api-zod";
import { AdminFault, invalid, type AdminAdapter, type AdminReply } from "../admin/protocol";
import { PortalSessions } from "../admin/session";
import { MockAdminAdapter } from "../admin/mock";
import { verifyTurnstileToken } from "../lib/turnstile";

const segment = (value: string | string[]) => encodeURIComponent(Array.isArray(value) ? value[0] : value);
const emptyBody = (b: unknown) => b && typeof b === "object" ? b as Record<string, unknown> : {};
const trimEmail = (b: unknown) => {
  if (!b || typeof b !== "object" || Array.isArray(b)) return b;
  const record = b as Record<string, unknown>;
  return typeof record.email === "string" ? { ...record, email: record.email.trim() } : record;
};

export function createGateway(adapter: AdminAdapter): IRouter {
  const router: IRouter = Router();
  const sessions = new PortalSessions(adapter);
  const renewalOwners = new Map<string, string>();
  const renewalOrders = new Map<string, AdminCreatedOrder>();
  const newsletterRateLimits = new Map<string, { count: number; until: number }>();
  const NEWSLETTER_MAX_PER_MIN = 5;
  const NEWSLETTER_WINDOW_MS = 60_000;
  function enforceNewsletterRateLimit(req: Request) {
    const forwarded = req.get("x-forwarded-for")?.split(",")[0]?.trim();
    const ip = forwarded || req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    let entry = newsletterRateLimits.get(ip);
    if (!entry || entry.until <= now) {
      entry = { count: 0, until: now + NEWSLETTER_WINDOW_MS };
      newsletterRateLimits.set(ip, entry);
    }
    if (++entry.count > NEWSLETTER_MAX_PER_MIN) {
      const retryAfter = String(Math.max(1, Math.ceil((entry.until - now) / 1000)));
      throw new AdminFault(429, "RATE_LIMIT", "Please try again in a minute", {}, undefined, retryAfter);
    }
  }
  const catalogue = async () => (await adapter.request<AdminPackage[]>("GET", "/public/packages")).data;
  function reply<T>(res: Response, result: AdminReply<T>) {
    res.set("X-Request-Id", result.requestId);
    return result.data;
  }
  async function account(req: Request, res: Response) {
    const result = await sessions.call<AdminAccount>(req, res, "GET", "/portal/me");
    reply(res, result);
    return result.data;
  }
  // Renewal order access remains tenant-scoped regardless of its checkout UI.
  async function renewalAccess(req: Request, res: Response, orderId: string) {
    const owner = renewalOwners.get(orderId);
    if (!owner) return;
    const a = await account(req, res);
    if (a.company.id !== owner || a.user.role !== "company_admin") {
      throw new AdminFault(403, "FORBIDDEN", "Only this company's admin can access its renewal order.");
    }
  }
  router.use((req, res, next) => {
    res.set("X-Request-Id", randomUUID());
    res.set("Cache-Control", "private, no-store");
    // Cookie sessions must not turn cross-site POSTs into authenticated writes.
    const origin = req.get("origin");
    const hosts = [req.get("host"), req.get("x-forwarded-host")].filter(Boolean);
    let wrongOrigin = false;
    if (origin) {
      try { wrongOrigin = !hosts.includes(new URL(origin).host); } catch { wrongOrigin = true; }
    }
    if (req.method !== "GET" && (req.get("sec-fetch-site") === "cross-site" || wrongOrigin)) {
      next(new AdminFault(403, "FORBIDDEN", "Cross-site requests are not allowed.")); return;
    }
    next();
  });
  router.get("/healthz", (_req, res) => { res.json({ status: "ok" }); });
  router.get("/health", async (_req, res): Promise<void> => {
    let adminReachable: boolean | null = null;
    if (adapter.mode === "real") {
      try {
        const health = await adapter.request<{ status: string }>("GET", "/healthz");
        reply(res, health); adminReachable = health.data.status === "ok";
      } catch (e) {
        adminReachable = false;
        if (e instanceof AdminFault && e.requestId) res.set("X-Request-Id", e.requestId);
      }
    }
    const env = "env" in adapter && typeof adapter.env === "string" ? adapter.env : "legacy";
    res.json({ env, mode: adapter.mode, adminReachable });
  });
  router.get("/public/packages", async (_req, res): Promise<void> => {
    const result = await adapter.request<AdminPackage[]>("GET", "/public/packages");
    res.json(reply(res, result));
  });
  router.get("/public/modules", async (_req, res): Promise<void> => {
    const result = await adapter.request<AdminModule[]>("GET", "/public/modules");
    res.json(reply(res, result));
  });
  router.get("/public/demo-availability", async (req, res): Promise<void> => {
    const days = req.query.days === undefined ? "" : `?days=${Math.max(1, Math.min(31, Number(req.query.days) || 14))}`;
    const data = reply(res, await adapter.request<AdminAvailability[]>("GET", `/public/demo-availability${days}`));
    res.json(data);
  });
  router.get("/public/lookups", async (_req, res): Promise<void> => {
    res.json(reply(res, await adapter.request<AdminLookups>("GET", "/public/lookups")));
  });
  for (const [part, parent] of [["states", "countryId"], ["cities", "stateId"]] as const) {
    router.get(`/public/lookups/${part}`, async (req, res): Promise<void> => {
      const id = Number(req.query[parent]);
      if (!Number.isInteger(id)) invalid(parent, "Select a valid parent.");
      res.json(reply(res, await adapter.request<AdminNamedId[]>("GET", `/public/lookups/${part}?${parent}=${id}`)));
    });
  }
  router.post("/public/coupons/validate", async (req, res): Promise<void> => {
    const parsed = ValidateCouponBody.safeParse(req.body);
    if (!parsed.success) {
      const hasCycleIssue = parsed.error.issues.some(i => i.path[0] === "billingCycle");
      if (hasCycleIssue) invalid("billingCycle", "That billing period is not available for this plan.");
      invalid("code", "Enter a coupon and select a package and billing cycle.");
    }
    res.json(reply(res, await adapter.request("POST", "/public/coupons/validate", {
      body: parsed.data,
    })));
  });
  router.post("/public/newsletter-subscribe", async (req, res): Promise<void> => {
    enforceNewsletterRateLimit(req);
    const parsed = SubscribeNewsletterBody.safeParse(trimEmail(req.body));
    if (!parsed.success) {
      const firstField = String(parsed.error.issues[0]?.path[0] ?? "email");
      invalid(firstField === "entryPoint" ? "entryPoint" : "email", "Enter a valid email address.");
    }
    const result = await adapter.request<AdminNewsletterSubscribeResult>("POST", "/public/newsletter-subscribe", {
      body: parsed.data,
    });
    res.json(reply(res, result));
  });
  router.post("/public/newsletter-unsubscribe", async (req, res): Promise<void> => {
    enforceNewsletterRateLimit(req);
    const parsed = UnsubscribeNewsletterBody.safeParse(req.body);
    if (!parsed.success) invalid("token", "The unsubscribe link is not valid");
    const result = await adapter.request<AdminNewsletterUnsubscribeResult>("POST", "/public/newsletter-unsubscribe", {
      body: parsed.data,
    });
    res.json(reply(res, result));
  });
  router.post("/leads", async (req, res): Promise<void> => {
    const parsed = CreateLeadBody.safeParse(trimEmail(req.body));
    if (!parsed.success) {
      throw new AdminFault(400, "VALIDATION", "Enter company, contact, email and phone.",
        Object.fromEntries(parsed.error.issues.map(i => [String(i.path[0] ?? "body"), i.path[0] === "phoneCountryId" ? "Select a country code for the phone number." : i.message])));
    }
    const b = parsed.data;
    if (b.entryPoint === "contact-us") {
      const captcha = await verifyTurnstileToken(req.get("X-Turnstile-Token"), req.ip);
      if (captcha === "unavailable") {
        throw new AdminFault(503, "SERVER_ERROR", "Security verification is temporarily unavailable. Please try again later.");
      }
      if (captcha !== "valid") {
        throw new AdminFault(400, "VALIDATION", "Please complete the security verification.");
      }
    }
    for (const field of ["company", "contactName", "email", "phone"] as const) {
      if (!b[field].trim()) invalid(field, "This field is required.");
    }
    const result = await adapter.request<AdminLeadResult>("POST", "/leads", {
      body: b,
    });
    res.json(reply(res, result));
  });
  // MOCK ONLY: the email-only newsletter has no real Admin endpoint or email delivery.
  router.post("/mock/newsletter", (req, res): void => {
    if (!SubscribeMockNewsletterBody.safeParse(trimEmail(req.body)).success) invalid("email", "Enter a valid email.");
    res.json({ accepted: true, mock: true });
  });
  router.post("/demo-requests", async (req, res): Promise<void> => {
    const parsed = CreateDemoRequestBody.safeParse(req.body);
    if (!parsed.success) invalid("preferredSlots", "Choose two or three available slots.");
    const b = parsed.data;
    const result = await adapter.request<AdminDemoResult>("POST", "/demo-requests", { body: b });
    res.json(reply(res, result));
  });
  router.post("/trial-requests", async (req, res): Promise<void> => {
    const parsed = CreateTrialRequestBody.safeParse(trimEmail(req.body));
    if (!parsed.success) {
      throw new AdminFault(400, "VALIDATION", "Enter the required trial details.",
        Object.fromEntries(parsed.error.issues.map(i => [String(i.path[0] ?? "body"), i.path[0] === "phoneCountryId" ? "Select a country code for the phone number." : i.message])));
    }
    const b = parsed.data;
    const result = await adapter.request<AdminTrialResult>("POST", "/trial-requests", {
      body: b,
    });
    res.json(reply(res, result));
  });
  router.post("/trial-requests/verify-otp", async (req, res): Promise<void> => {
    const parsed = VerifyTrialOtpBody.safeParse(req.body);
    if (!parsed.success) invalid("otp", "Enter the OTP.");
    const data = reply(res, await adapter.request<AdminOtpResult>("POST", "/trial-requests/verify-otp", { body: parsed.data }));
    res.json(data);
  });
  router.post("/trial-requests/:trialRequestId/resend-otp", async (req, res): Promise<void> => {
    res.json(reply(res, await adapter.request("POST", `/trial-requests/${segment(req.params.trialRequestId)}/resend-otp`)));
  });
  router.post("/orders", async (req, res): Promise<void> => {
    const parsed = CreateOrderBody.safeParse(trimEmail(req.body));
    if (!parsed.success) {
      throw new AdminFault(400, "VALIDATION", "Check the registration details.",
        Object.fromEntries(parsed.error.issues.map(i => [String(i.path[0] ?? "body"), i.message])));
    }
    const key = req.get("Idempotency-Key");
    if (!key || key.length > 100) invalid("Idempotency-Key", "Use a unique checkout attempt key (1–100 characters).");
    const result = await adapter.request<AdminCreatedOrder>("POST", "/orders", { body: parsed.data, idempotencyKey: key });
    res.json(reply(res, result));
  });
  async function verify(req: Request, res: Response, mock = false): Promise<void> {
    const id = segment(req.params.orderId);
    await renewalAccess(req, res, decodeURIComponent(id));
    let body = emptyBody(req.body);
    if (mock) {
      if (!(adapter instanceof MockAdminAdapter)) throw new AdminFault(403, "FORBIDDEN", "Mock payments are unavailable in real mode.");
      const order = (adapter as MockAdminAdapter).orders.get(decodeURIComponent(id));
      if (!order) throw new AdminFault(404, "NOT_FOUND", "Order not found.");
      body = { razorpayOrderId: order.public.gatewayOrderId, razorpayPaymentId: `pay_mock_${id}`, razorpaySignature: "mock-signature" };
    }
    const key = req.get("Idempotency-Key");
    if (!key || key.length > 100) invalid("Idempotency-Key", "Use a payment attempt key (1–100 characters).");
    const result = await adapter.request<AdminPaymentResult>("POST", `/orders/${id}/payment/verify`, {
      body, idempotencyKey: key, retry: false,
    });
    const data = reply(res, result);
    const order: CheckoutPayment = { orderId: data.orderId, status: data.status, companyId: data.companyId,
      invoiceNumber: data.invoiceNumber, invoiceUrl: data.invoiceUrl, alreadyProcessed: data.alreadyProcessed, session: null };
    if (data.session && !renewalOwners.has(decodeURIComponent(id))) {
      const sessionId = sessions.establish(req, res, data.session);
      // Fetch portal data without copying any Admin credential into the response.
      const previousCookies = req.cookies;
      req.cookies = { ...previousCookies, "__Host-genius_portal": sessionId };
      try {
        const a = await account(req, res);
        order.session = a;
      } finally { req.cookies = previousCookies; }
    }
    res.json(order);
  }
  router.post("/orders/:orderId/mock-payment", (req, res) => verify(req, res, true));
  router.post("/orders/:orderId/payment/verify", (req, res) => verify(req, res));
  router.get("/orders/:orderId", async (req, res): Promise<void> => {
    const id = segment(req.params.orderId);
    await renewalAccess(req, res, decodeURIComponent(id));
    const result = await adapter.request<AdminOrderStatus>("GET", `/orders/${id}`);
    const data = reply(res, result);
    res.json(data);
  });
  router.get("/portal/checkout-orders/:orderId", async (req, res): Promise<void> => {
    const id = decodeURIComponent(segment(req.params.orderId));
    const a = await account(req, res);
    if (a.user.role !== "company_admin" || renewalOwners.get(id) !== a.company.id) {
      throw new AdminFault(403, "FORBIDDEN", "Only this company's admin can pay its renewal.");
    }
    const order = renewalOrders.get(id);
    if (!order) throw new AdminFault(404, "NOT_FOUND", "This checkout context is unavailable. Please return to Subscription.");
    const pkg = (await catalogue()).find(p => p.name === a.company.package);
    if (!pkg || !a.company.billingCycle) throw new AdminFault(404, "NOT_FOUND", "This plan is unavailable. Please return to Subscription.");
    const context: CheckoutContext = { order, packageId: pkg.id,
      billingCycle: ({ monthly: 0, quarterly: 1, halfyearly: 2, annual: 3 } as const)[a.company.billingCycle],
      employeeCount: a.company.employeeCount, prefill: { name: a.user.name, email: a.user.email, contact: "" } };
    res.json(context);
  });
  router.post("/portal/login", async (req, res): Promise<void> => {
    const parsed = LoginPortalBody.safeParse(trimEmail(req.body));
    if (!parsed.success) invalid("email", "Enter your email and password.");
    const result = await adapter.request<AdminSession>("POST", "/portal/login", { body: parsed.data });
    reply(res, result);
    const id = sessions.establish(req, res, result.data);
    const previous = req.cookies;
    req.cookies = { ...previous, "__Host-genius_portal": id };
    try {
      res.json(await account(req, res));
    } finally { req.cookies = previous; }
  });
  router.post("/portal/refresh-token", async (req, res): Promise<void> => {
    await sessions.refresh(req, res); res.json({ ok: true });
  });
  router.post("/portal/logout", async (req, res): Promise<void> => {
    await sessions.logout(req, res); res.json({ ok: true });
  });
  router.get("/portal/me", async (req, res): Promise<void> => { res.json(await account(req, res)); });
  router.get("/portal/invoices", async (req, res): Promise<void> => {
    await account(req, res);
    const data = reply(res, await sessions.call<AdminInvoice[]>(req, res, "GET", "/portal/invoices"));
    res.json(data);
  });
  router.get("/portal/invoices/:invoiceId/pdf", async (req, res): Promise<void> => {
    await account(req, res);
    const invoices = reply(res, await sessions.call<AdminInvoice[]>(req, res, "GET", "/portal/invoices"));
    const invoiceId = Array.isArray(req.params.invoiceId) ? req.params.invoiceId[0] : req.params.invoiceId;
    if (!invoices.some(i => i.invoiceId === invoiceId)) throw new AdminFault(403, "FORBIDDEN", "This payment receipt is not available for your company.");
    const html = reply(res, await sessions.call<string>(req, res, "GET", `/portal/invoices/${segment(req.params.invoiceId)}/pdf`));
    res.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
    res.set("X-Content-Type-Options", "nosniff");
    res.type("html").send(html);
  });
  router.get("/portal/subscription", async (req, res): Promise<void> => {
    await account(req, res);
    const sub = reply(res, await sessions.call<AdminSubscription>(req, res, "GET", "/portal/subscription"));
    res.json(sub);
  });
  router.get("/portal/hrms-status", async (req, res): Promise<void> => {
    res.json(reply(res, await sessions.call(req, res, "GET", "/portal/hrms-status")));
  });
  router.post("/portal/subscription/renew", async (req, res): Promise<void> => {
    const a = await account(req, res);
    if (a.user.role !== "company_admin") throw new AdminFault(403, "FORBIDDEN", "Only a Company Admin can renew.");
    const data = reply(res, await sessions.call<AdminCreatedOrder>(req, res, "POST", "/portal/subscription/renew",
      { idempotencyKey: req.get("Idempotency-Key"), retry: false }));
    renewalOwners.set(data.orderId, a.company.id);
    // Raw orders also back S2's protected recovery endpoint; no legacy envelope.
    renewalOrders.set(data.orderId, data);
    res.json(data);
  });
  router.get("/portal/users", async (req, res): Promise<void> => {
    const a = await account(req, res);
    if (a.user.role !== "company_admin") throw new AdminFault(403, "FORBIDDEN", "Only a Company Admin can view users.");
    const users = reply(res, await sessions.call<AdminPortalUser[]>(req, res, "GET", "/portal/users"));
    res.json(users);
  });
  router.post("/portal/users/invite", async (req, res): Promise<void> => {
    const parsed = InvitePortalUserBody.safeParse(trimEmail(req.body));
    if (!parsed.success) invalid("body", "Enter a name, email and supported role.");
    const a = await account(req, res);
    if (a.user.role !== "company_admin") throw new AdminFault(403, "FORBIDDEN", "Only a Company Admin can invite users.");
    const user = reply(res, await sessions.call<AdminPortalUser>(req, res, "POST", "/portal/users/invite", { body: parsed.data }));
    res.json(user);
  });
  router.post("/track/events", async (req, res): Promise<void> => {
    const parsed = TrackEventBody.safeParse(req.body);
    if (!parsed.success) invalid("body", "Invalid tracking event.");
    const b = parsed.data;
    res.status(202).json(reply(res, await adapter.request("POST", "/track/events", { body: b })));
  });
  return router;
}
