import { randomUUID } from "node:crypto";
import { Router, type Request, type Response, type IRouter } from "express";
import {
  CreateLeadBody, CreateDemoRequestBody, CreateTrialRequestBody, VerifyTrialOtpBody,
  CreateOrderBody, LoginPortalBody, InvitePortalUserBody, TrackEventBody, ValidateCouponBody,
  type AdminAccount, type AdminAvailability, type AdminCreatedOrder, type AdminDemoResult,
  type AdminHrms, type AdminInvoice, type AdminLeadResult, type AdminLookups, type AdminModule,
  type AdminNamedId, type AdminOrderInput, type AdminOrderStatus, type AdminOtpResult,
  type AdminPackage, type AdminPaymentResult, type AdminPortalUser, type AdminSession,
  type AdminSubscription, type AdminTrialResult,
  type CheckoutContext, type CheckoutPayment,
} from "@workspace/api-zod";
import { AdminFault, invalid, type AdminAdapter, type AdminReply } from "../admin/protocol";
import { PortalSessions } from "../admin/session";
import { browserCompany, browserInvoice, browserModule, browserUser, lookupIds, type OrderMetadata } from "../admin/compat";
import { ist } from "../admin/catalogue";
import { MockAdminAdapter } from "../admin/mock";

// COMPAT: remove in S3 (portal). The old JS guard requires a truthy token field.
// This constant is NOT an authentication credential. Only the HttpOnly cookie
// authenticates browser requests; Admin tokens are never serialised.
const COOKIE_MARKER = "cookie-session";
const segment = (value: string | string[]) => encodeURIComponent(Array.isArray(value) ? value[0] : value);
const emptyBody = (b: unknown) => b && typeof b === "object" ? b as Record<string, unknown> : {};

export function createGateway(adapter: AdminAdapter): IRouter {
  const router: IRouter = Router();
  const sessions = new PortalSessions(adapter);
  const metadata = new Map<string, OrderMetadata>();
  const renewalCheckouts = new Map<string, CheckoutContext>();
  const trials = new Map<string, { email: string; trialDays: number; createdAt: string }>();
  const catalogue = async () => (await adapter.request<AdminPackage[]>("GET", "/public/packages")).data;
  function reply<T>(res: Response, result: AdminReply<T>) {
    res.set("X-Request-Id", result.requestId);
    return result.data;
  }
  async function account(req: Request, res: Response) {
    const result = await sessions.call<AdminAccount>(req, res, "GET", "/portal/me");
    reply(res, result);
    const hrms = reply(res, await sessions.call<AdminHrms>(req, res, "GET", "/portal/hrms-status"));
    return { user: browserUser(result.data.user, result.data.company.id),
      company: browserCompany(result.data, await catalogue(), hrms.hrmsPortalUrl) };
  }
  // Renewal order access remains tenant-scoped regardless of its checkout UI.
  async function renewalAccess(req: Request, res: Response, orderId: string) {
    const meta = metadata.get(orderId);
    if (!meta?.companyId) return;
    const a = await account(req, res);
    if (a.company.companyId !== meta.companyId || a.user.role !== "company_admin") {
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
    res.json({ mode: adapter.mode, adminReachable });
  });
  router.get("/public/packages", async (_req, res): Promise<void> => {
    const result = await adapter.request<AdminPackage[]>("GET", "/public/packages");
    res.json(reply(res, result));
  });
  router.get("/public/modules", async (_req, res): Promise<void> => {
    const result = await adapter.request<AdminModule[]>("GET", "/public/modules");
    res.json(reply(res, result).map(browserModule));
  });
  router.get("/public/demo-availability", async (req, res): Promise<void> => {
    const days = req.query.days === undefined ? "" : `?days=${Math.max(1, Math.min(31, Number(req.query.days) || 14))}`;
    const data = reply(res, await adapter.request<AdminAvailability[]>("GET", `/public/demo-availability${days}`));
    // COMPAT: remove in S4 (leads, demo, trial, tracking). Retain the old owner
    // and slot names alongside the exact offset-bearing Admin slot strings.
    res.json(data.map(d => ({ ...d, bdOwnerId: d.bdUserId, availableSlots: d.slots })));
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
    if (!parsed.success) invalid("code", "Enter a coupon and select a package and billing cycle.");
    res.json(reply(res, await adapter.request("POST", "/public/coupons/validate", {
      body: parsed.data,
    })));
  });
  router.post("/leads", async (req, res): Promise<void> => {
    const parsed = CreateLeadBody.safeParse(req.body);
    if (!parsed.success) invalid("body", "Enter company, contact, email and phone.");
    const b = parsed.data;
    // COMPAT: remove in S4 (leads, demo, trial, tracking). Newsletter remains
    // explicitly mock-only: there is no email-only Admin newsletter endpoint.
    if (/newsletter/i.test(b.entryPoint)) {
      res.status(201).json({ leadId: `newsletter-mock-${randomUUID()}`, status: "New", createdAt: ist(), isExisting: false });
      return;
    }
    // COMPAT: remove in S4 (leads, demo, trial, tracking). Rename interestModule,
    // resolve legacy location names, and retain the browser's 201 success status.
    const result = await adapter.request<AdminLeadResult>("POST", "/leads", {
      body: { ...b, ...await lookupIds(adapter, b, false), interest: b.interestModule },
    });
    res.status(201).json(reply(res, result));
  });
  router.post("/demo-requests", async (req, res): Promise<void> => {
    const parsed = CreateDemoRequestBody.safeParse(req.body);
    if (!parsed.success) invalid("preferredSlots", "Choose two or three available slots.");
    const b = parsed.data;
    const result = await adapter.request<AdminDemoResult>("POST", "/demo-requests", { body: b });
    // COMPAT: remove in S4 (leads, demo, trial, tracking). Restore leadId,
    // preferredSlots, createdAt and 201; do not change returned Admin times.
    const data = reply(res, result);
    res.status(201).json({ ...data, leadId: b.leadId, preferredSlots: data.slots, createdAt: ist() });
  });
  router.post("/trial-requests", async (req, res): Promise<void> => {
    const parsed = CreateTrialRequestBody.safeParse(req.body);
    if (!parsed.success) invalid("body", "Enter the required trial details.");
    const b = parsed.data;
    // COMPAT: remove in S4 (leads, demo, trial, tracking). Legacy forms send
    // size text and module arrays; Admin requires a numeric size and module text.
    const size = Number(b.companySize.match(/\d+/)?.[0]);
    const ids = await lookupIds(adapter, { industry: b.industry }, false);
    // COMPAT: remove in S4 (leads, demo, trial, tracking). The old trial form
    // never creates a lead or asks a contact name. Use the submitted company
    // name for that legacy contact label, and create/deduplicate the lead first.
    const leadId = b.leadId ?? reply(res, await adapter.request<AdminLeadResult>("POST", "/leads", {
      body: { company: b.companyName ?? "", contactName: b.companyName ?? "",
        email: b.email, phone: b.mobile, entryPoint: "Free trial", industryId: ids.industryId },
    })).leadId;
    const result = await adapter.request<AdminTrialResult>("POST", "/trial-requests", {
      body: { ...b, leadId, companyName: b.companyName ?? "", companySize: size || null,
        industryId: ids.industryId, modulesRequested: b.modulesRequested.join(", "), trialDays: b.trialDays ?? 14 },
    });
    const data = reply(res, result), meta = { email: b.email, trialDays: b.trialDays ?? 14, createdAt: ist() };
    trials.set(data.trialRequestId, meta);
    // COMPAT: remove in S4 (leads, demo, trial, tracking). Keep old trial fields
    // and 201; a trial stays pending BD review, never fabricate a sandbox URL.
    res.status(201).json({ ...data, ...meta, sandboxUrl: null });
  });
  router.post("/trial-requests/verify-otp", async (req, res): Promise<void> => {
    const parsed = VerifyTrialOtpBody.safeParse(req.body);
    if (!parsed.success) invalid("otp", "Enter the OTP.");
    const data = reply(res, await adapter.request<AdminOtpResult>("POST", "/trial-requests/verify-otp", { body: parsed.data }));
    // COMPAT: remove in S4 (leads, demo, trial, tracking). Preserve sandboxUrl
    // as null; Admin errors retain OTP_INVALID / OTP_EXPIRED rather than faking success.
    res.json({ ...data, sandboxUrl: null });
  });
  router.post("/trial-requests/:trialRequestId/resend-otp", async (req, res): Promise<void> => {
    res.json(reply(res, await adapter.request("POST", `/trial-requests/${segment(req.params.trialRequestId)}/resend-otp`)));
  });
  router.post("/orders", async (req, res): Promise<void> => {
    const parsed = CreateOrderBody.safeParse(req.body);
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
      invoiceNumber: data.invoiceNumber, invoiceUrl: receiptUrl(data.invoiceUrl), alreadyProcessed: data.alreadyProcessed, session: null };
    if (data.session) {
      const sessionId = sessions.establish(req, res, data.session);
      // Fetch portal data without copying any Admin credential into the response.
      const previousCookies = req.cookies;
      req.cookies = { ...previousCookies, "__Host-genius_portal": sessionId };
      try {
        const a = await account(req, res);
        // COMPAT: remove in S3 (portal). First-payment session keeps the old
        // user/company/token fields, but token is only a non-secret UI marker.
        order.session = { token: COOKIE_MARKER, ...a };
      } finally { req.cookies = previousCookies; }
    }
    res.json(order);
  }
  function receiptUrl(url: string | null) {
    return url ? `/api/portal/invoices/${encodeURIComponent(url.split("/").at(-2)!)}/pdf` : null;
  }
  router.post("/orders/:orderId/mock-payment", (req, res) => verify(req, res, true));
  router.post("/orders/:orderId/payment/verify", (req, res) => verify(req, res));
  router.get("/orders/:orderId", async (req, res): Promise<void> => {
    const id = segment(req.params.orderId);
    await renewalAccess(req, res, decodeURIComponent(id));
    const result = await adapter.request<AdminOrderStatus>("GET", `/orders/${id}`);
    const data = reply(res, result);
    res.json({ ...data, invoiceUrl: receiptUrl(data.invoiceUrl) });
  });
  router.get("/portal/checkout-orders/:orderId", async (req, res): Promise<void> => {
    const id = decodeURIComponent(segment(req.params.orderId));
    const a = await account(req, res);
    if (a.user.role !== "company_admin" || metadata.get(id)?.companyId !== a.company.companyId) {
      throw new AdminFault(403, "FORBIDDEN", "Only this company's admin can pay its renewal.");
    }
    const context = renewalCheckouts.get(id);
    if (!context) throw new AdminFault(404, "NOT_FOUND", "This checkout context is unavailable. Please return to Subscription.");
    res.json(context);
  });
  router.post("/portal/login", async (req, res): Promise<void> => {
    const parsed = LoginPortalBody.safeParse(req.body);
    if (!parsed.success) invalid("email", "Enter your email and password.");
    const result = await adapter.request<AdminSession>("POST", "/portal/login", { body: parsed.data });
    reply(res, result);
    const id = sessions.establish(req, res, result.data);
    const previous = req.cookies;
    req.cookies = { ...previous, "__Host-genius_portal": id };
    try {
      // COMPAT: remove in S3 (portal). Preserve the old login response envelope.
      res.json({ token: COOKIE_MARKER, ...await account(req, res) });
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
    const a = await account(req, res);
    const data = reply(res, await sessions.call<AdminInvoice[]>(req, res, "GET", "/portal/invoices"));
    res.json(data.map(i => browserInvoice(i, a.company.companyId)));
  });
  router.get("/portal/invoices/:invoiceId/pdf", async (req, res): Promise<void> => {
    const html = reply(res, await sessions.call<string>(req, res, "GET", `/portal/invoices/${segment(req.params.invoiceId)}/pdf`));
    res.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
    res.set("X-Content-Type-Options", "nosniff");
    res.type("html").send(html);
  });
  router.get("/portal/subscription", async (req, res): Promise<void> => {
    const a = await account(req, res);
    const sub = reply(res, await sessions.call<AdminSubscription>(req, res, "GET", "/portal/subscription"));
    // COMPAT: remove in S3 (portal). Old subscription reads return a Company.
    res.json({ ...sub, ...a.company });
  });
  router.get("/portal/hrms-status", async (req, res): Promise<void> => {
    res.json(reply(res, await sessions.call(req, res, "GET", "/portal/hrms-status")));
  });
  router.post("/portal/subscription/renew", async (req, res): Promise<void> => {
    const a = await account(req, res);
    const data = reply(res, await sessions.call<AdminCreatedOrder>(req, res, "POST", "/portal/subscription/renew"));
    // COMPAT: remove in S3 (portal). Preserve the 201/orderId renewal response
    // and checkout metadata required by the existing renewal link.
    metadata.set(data.orderId, { packageId: a.company.packageId, billingCycle: a.company.billingCycle,
      company: a.company.name, contactName: a.user.name, email: a.user.email, gateway: "razorpay",
      industry: a.company.industry, country: a.company.country, state: a.company.state,
      city: a.company.city, employeeCount: a.company.employeeCount, createdAt: ist(),
      companyId: a.company.companyId, packageName: a.company.packageName });
    renewalCheckouts.set(data.orderId, { order: data, packageId: Number(a.company.packageId),
      billingCycle: ({ monthly: 0, quarterly: 1, annual: 3 } as const)[a.company.billingCycle],
      employeeCount: a.company.employeeCount, prefill: { name: a.user.name, email: a.user.email, contact: "" } });
    res.status(201).json({ ...data });
  });
  router.get("/portal/users", async (req, res): Promise<void> => {
    const a = await account(req, res);
    const users = reply(res, await sessions.call<AdminPortalUser[]>(req, res, "GET", "/portal/users"));
    res.json(users.map(u => browserUser(u, a.company.companyId)));
  });
  router.post("/portal/users/invite", async (req, res): Promise<void> => {
    const parsed = InvitePortalUserBody.safeParse(req.body);
    if (!parsed.success) invalid("body", "Enter a name, email and supported role.");
    const a = await account(req, res);
    const user = reply(res, await sessions.call<AdminPortalUser>(req, res, "POST", "/portal/users/invite", { body: parsed.data }));
    // COMPAT: remove in S3 (portal). Preserve the invitation's 201 response.
    res.status(201).json(browserUser(user, a.company.companyId));
  });
  router.post("/track/events", async (req, res): Promise<void> => {
    const parsed = TrackEventBody.safeParse(req.body);
    if (!parsed.success) invalid("body", "Invalid tracking event.");
    const b = parsed.data;
    // COMPAT: remove in S4 (leads, demo, trial, tracking). Strip browser-only
    // analytics fields and translate packageId to the Admin integer.
    const id = b.packageId && /^\d+$/.test(b.packageId) ? Number(b.packageId) : undefined;
    res.status(202).json(reply(res, await adapter.request("POST", "/track/events", { body: { ...b, packageId: id } })));
  });
  return router;
}
