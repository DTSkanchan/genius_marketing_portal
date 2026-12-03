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
} from "@workspace/api-zod";
import { AdminFault, invalid, type AdminAdapter, type AdminReply } from "../admin/protocol";
import { PortalSessions } from "../admin/session";
import { browserCompany, browserInvoice, browserModule, browserOrder, browserPackage, browserUser, cycle, lookupIds, packageId, type OrderMetadata } from "../admin/compat";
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
  // COMPAT: remove in S2 (pricing, checkout). Preserve the old renewal-order
  // ownership/admin guard while checkout still uses the legacy order routes.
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
    res.json(reply(res, result).filter(p => !p.isCustom && Object.values(p.prices).every(v => v !== null)).map(browserPackage));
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
    // COMPAT: remove in S2 (pricing, checkout). Old coupon requests use string ids/cycles.
    res.json(reply(res, await adapter.request("POST", "/public/coupons/validate", {
      body: { code: parsed.data.code, packageId: packageId(parsed.data.packageId), billingCycle: cycle(parsed.data.billingCycle) },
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
    if (!parsed.success) invalid("body", "Check the registration details.");
    const b = parsed.data;
    // COMPAT: remove in S2 (pricing, checkout). Translate company and legacy
    // lookup names; keep passwords only for this one outbound registration call.
    const body: AdminOrderInput = { ...b, ...await lookupIds(adapter, b),
      packageId: packageId(b.packageId), billingCycle: cycle(b.billingCycle), companyName: b.company };
    const key = req.get("Idempotency-Key") ?? randomUUID();
    if (key.length > 100) invalid("Idempotency-Key", "Use a key no longer than 100 characters.");
    const result = await adapter.request<AdminCreatedOrder>("POST", "/orders", { body, idempotencyKey: key });
    const { password: _password, ...safe } = b;
    const meta = { ...safe, createdAt: ist(), packageName: (await catalogue()).find(p => p.id === body.packageId)?.name ?? "" };
    metadata.set(result.data.orderId, meta);
    res.status(201).json(browserOrder(reply(res, result), meta));
  });
  async function verify(req: Request, res: Response, legacy = false): Promise<void> {
    const id = segment(req.params.orderId);
    await renewalAccess(req, res, decodeURIComponent(id));
    let body = emptyBody(req.body);
    if (legacy && adapter.mode === "mock") {
      const order = (adapter as MockAdminAdapter).orders.get(decodeURIComponent(id));
      if (!order) throw new AdminFault(404, "NOT_FOUND", "Order not found.");
      // COMPAT: remove in S2 (pricing, checkout). Keep the old mock pay button.
      // This branch cannot run against the real Admin adapter.
      body = { razorpayOrderId: order.public.gatewayOrderId, razorpayPaymentId: `pay_mock_${id}`, razorpaySignature: "mock-signature" };
    }
    if (legacy && adapter.mode === "real" && !body.razorpaySignature) {
      throw new AdminFault(400, "PAYMENT_INVALID", "Complete Razorpay Checkout before verifying this payment.");
    }
    const result = await adapter.request<AdminPaymentResult>("POST", `/orders/${id}/payment/verify`, {
      body, idempotencyKey: req.get("Idempotency-Key") ?? randomUUID(),
    });
    const data = reply(res, result);
    const amounts = reply(res, await adapter.request<AdminOrderStatus>("GET", `/orders/${id}`));
    const order = browserOrder(data, metadata.get(decodeURIComponent(id)), amounts);
    if (data.session) {
      const sessionId = sessions.establish(req, res, data.session);
      // Fetch portal data without copying any Admin credential into the response.
      const previousCookies = req.cookies;
      req.cookies = { ...previousCookies, "__Host-genius_portal": sessionId };
      try {
        const a = await account(req, res);
        // COMPAT: remove in S3 (portal). First-payment session keeps the old
        // user/company/token fields, but token is only a non-secret UI marker.
        order.portalSession = { token: COOKIE_MARKER, ...a };
      } finally { req.cookies = previousCookies; }
    }
    res.json(order);
  }
  router.post("/orders/:orderId/pay", (req, res) => verify(req, res, true));
  router.post("/orders/:orderId/payment/verify", (req, res) => verify(req, res));
  router.get("/orders/:orderId", async (req, res): Promise<void> => {
    const id = segment(req.params.orderId);
    await renewalAccess(req, res, decodeURIComponent(id));
    const result = await adapter.request<AdminOrderStatus>("GET", `/orders/${id}`);
    res.json(browserOrder(reply(res, result), metadata.get(decodeURIComponent(id))));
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
    res.status(201).json({ ...data });
  });
  router.post("/portal/dev/hrms-status", async (req, res): Promise<void> => {
    const a = await account(req, res);
    if (a.user.role !== "company_admin") throw new AdminFault(403, "FORBIDDEN", "This action requires a Company Admin.");
    // COMPAT: remove in S2 (pricing, checkout). Retain the existing dev route
    // only for the mock; never forward it to the Admin internal-key endpoint.
    if (!(adapter instanceof MockAdminAdapter)) throw new AdminFault(403, "FORBIDDEN", "This action is unavailable.");
    adapter.advanceHrms(a.company.companyId);
    res.json((await account(req, res)).company);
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
