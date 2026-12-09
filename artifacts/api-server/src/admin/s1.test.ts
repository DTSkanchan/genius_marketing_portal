import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import cookieParser from "cookie-parser";
import type { AddressInfo } from "node:net";
import type { AdminCreatedOrder, AdminOrderInput, AdminPaymentResult, AdminSession } from "@workspace/api-zod";
import { MockAdminAdapter } from "./mock";
import { RealAdminAdapter } from "./real";
import { AdminFault, type AdminAdapter, type AdminReply, type CallOptions, type Method } from "./protocol";
import { PortalSessions } from "./session";
import { createGateway } from "../routes/gateway";
import { mockPackages } from "./catalogue";

const orderInput = (email = `${crypto.randomUUID()}@example.test`): AdminOrderInput => ({
  packageId: 25, billingCycle: 1, employeeCount: 10, companyName: "Test Company",
  contactName: "Test User", email, password: "StrongTest123", industryId: 2,
  countryId: 1, stateId: 13, cityId: 341, phone: "9000000001", phoneCountryId: 1,
});
const create = async (a: MockAdminAdapter, b = orderInput(), key?: string) =>
  (await a.request<AdminCreatedOrder>("POST", "/orders", { body: b, idempotencyKey: key })).data;
const payment = (o: AdminCreatedOrder) => ({
  razorpayOrderId: o.gatewayOrderId, razorpayPaymentId: `pay_mock_${o.orderId}`, razorpaySignature: "mock-signature",
});
const pay = async (a: MockAdminAdapter, o: AdminCreatedOrder) =>
  (await a.request<AdminPaymentResult>("POST", `/orders/${o.orderId}/payment/verify`, { body: payment(o) })).data;
const fault = (status: number, code: string) => (e: unknown) => e instanceof AdminFault && e.status === status && e.code === code;

test("mock: employee bands, cycles, integer totals, custom plan and 501 boundary", async () => {
  const a = new MockAdminAdapter();
  for (const count of [1, 10, 50, 51, 100, 101, 250, 251, 500]) {
    for (const billingCycle of [0, 1, 3] as const) {
      const order = await create(a, { ...orderInput(), employeeCount: count, billingCycle });
      const band = mockPackages[0].pricingTiers.find(t => count >= t.minUsers && count <= t.maxUsers)!;
      const gross = band.prices[({ 0: "monthly", 1: "quarterly", 3: "annual" } as const)[billingCycle]]!;
      assert.equal(order.gross, gross); assert.equal(order.gst, Math.round(gross * .18));
      assert.equal(order.total, gross + order.gst); assert.equal(order.amountPaise, order.total * 100);
    }
  }
  const quarterly = await create(a);
  assert.equal(quarterly.gross, 14247); assert.equal(quarterly.gst, 2564); assert.equal(quarterly.total, 16811);
  await assert.rejects(create(a, { ...orderInput(), employeeCount: 501 }), fault(400, "VALIDATION"));
  await assert.rejects(create(a, { ...orderInput(), employeeCount: 10.5 }), fault(400, "VALIDATION"));
  await assert.rejects(create(a, { ...orderInput(), packageId: 27 }), fault(400, "NOT_PURCHASABLE"));
  await assert.rejects(a.request("POST", "/orders", { body: { ...orderInput(), billingCycle: 4 } }), fault(400, "VALIDATION"));
  await assert.rejects(a.request("POST", "/orders", { body: { ...orderInput(), billingCycle: "quarterly" } }), fault(400, "VALIDATION"));
  assert.deepEqual(mockPackages.find(p => p.isCustom)!.prices, { monthly: null, quarterly: null, halfYearly: null, annual: null });
});
test("mock: coupon rounding, lookup validation and password rules", async () => {
  const a = new MockAdminAdapter();
  const o = await create(a, { ...orderInput(), couponCode: "WELCOME10" });
  assert.equal(o.discount, 1425); assert.equal(o.gst, 2308); assert.equal(o.total, 15130);
  for (const body of [
    { ...orderInput(), stateId: 13, countryId: 2 }, { ...orderInput(), stateId: 12, cityId: 341 },
    { ...orderInput(), gstin: "INVALID" }, { ...orderInput(), password: "onlyletters" },
    { ...orderInput(), couponCode: "INVALID" },
  ]) await assert.rejects(create(a, body), fault(400, "VALIDATION"));
  const coupon = await a.request<{ valid: boolean }>("POST", "/public/coupons/validate", {
    body: { code: "INVALID", packageId: 25, billingCycle: 1 },
  });
  assert.equal(coupon.status, 200); assert.equal(coupon.data.valid, false);
});
test("mock: idempotent creation/payment and first-registration-only session", async () => {
  const a = new MockAdminAdapter(), body = orderInput();
  const first = await create(a, body, "attempt-1");
  const repeated = await create(a, { ...body, password: "Different123" }, "attempt-1");
  assert.equal(first.orderId, repeated.orderId);
  await assert.rejects(create(a, { ...body, employeeCount: 51 }, "attempt-1"), fault(400, "VALIDATION"));
  const done = await pay(a, first), again = await pay(a, first);
  assert.ok(done.session); assert.equal(again.session, null); assert.equal(again.alreadyProcessed, true);
  assert.equal(done.invoiceNumber, again.invoiceNumber);
  const read = await a.request<Record<string, unknown>>("GET", `/orders/${first.orderId}`);
  assert.equal("session" in read.data, false); assert.equal("password" in read.data, false);
  await assert.rejects(a.request("POST", `/orders/${first.orderId}/payment/verify`, {
    body: { ...payment(first), razorpaySignature: "bad" },
  }), fault(400, "PAYMENT_INVALID"));
});
test("mock: registration collision becomes UnderReview, never another company", async () => {
  const a = new MockAdminAdapter(), input = orderInput();
  const one = await create(a, input), two = await create(a, input);
  await pay(a, one);
  const result = await pay(a, two);
  assert.equal(result.status, "UnderReview"); assert.equal(result.session, null);
  assert.equal((await pay(a, two)).status, "UnderReview");
  assert.equal(a.companies.size, 2); // Demo plus the one completed registration.
});
test("mock: auth failure, account lockout, invited users cannot sign in", async () => {
  const a = new MockAdminAdapter();
  const bad = { email: "portal.demo.1791925716@example.com", password: "Wrong123" };
  for (let i = 0; i < 5; i++) await assert.rejects(a.request("POST", "/portal/login", { body: bad }), fault(401, "AUTH_FAILED"));
  await assert.rejects(a.request("POST", "/portal/login", { body: { ...bad, password: "PortalDemo@123" } }),
    (e: unknown) => fault(401, "AUTH_FAILED")(e) && /locked/i.test((e as Error).message));
  const b = new MockAdminAdapter();
  const session = (await b.request<AdminSession>("POST", "/portal/login", {
    body: { email: bad.email, password: "PortalDemo@123" },
  })).data;
  await b.request("POST", "/portal/users/invite", { accessToken: session.accessToken,
    body: { name: "Invite", email: "invited@example.test", role: "billing_only" } });
  await assert.rejects(b.request("POST", "/portal/login", {
    body: { email: "invited@example.test", password: "Welcome@123" },
  }), fault(401, "AUTH_FAILED"));
});
test("mock: tenant isolation, billing role, renewal session null", async () => {
  const a = new MockAdminAdapter();
  const one = await pay(a, await create(a)), two = await pay(a, await create(a));
  const token = one.session!.accessToken;
  const invoices = (await a.request<{ invoiceId: string }[]>("GET", "/portal/invoices", { accessToken: two.session!.accessToken })).data;
  await assert.rejects(a.request("GET", `/portal/invoices/${invoices[0].invoiceId}/pdf`, { accessToken: token }), fault(404, "NOT_FOUND"));
  const renewal = (await a.request<AdminCreatedOrder>("POST", "/portal/subscription/renew", { accessToken: token })).data;
  assert.equal((await pay(a, renewal)).session, null);
  const user = a.users.get(one.session!.user.id)!; user.role = "billing_only";
  await a.request("GET", "/portal/me", { accessToken: token });
  for (const [method, path] of [["GET", "/portal/users"], ["POST", "/portal/subscription/renew"]] as const) {
    await assert.rejects(a.request(method, path, { accessToken: token }), fault(403, "FORBIDDEN"));
  }
});
test("mock: lead deduplication, valid demo slots and OTP lifecycle", async () => {
  const a = new MockAdminAdapter();
  const input = { company: "Test", contactName: "Test", email: "lead@example.test", phone: "9000000000", phoneCountryId: 1 };
  const lead = (await a.request<{ leadId: string }>("POST", "/leads", { body: input })).data;
  const repeatedEmail = await a.request<{ leadId: string; isExisting: boolean }>("POST", "/leads", { body: { ...input, email: "LEAD@example.test", phone: "9000000001" } });
  assert.equal(repeatedEmail.data.isExisting, true); assert.equal(repeatedEmail.data.leadId, lead.leadId);
  const phoneOnly = await a.request<{ leadId: string; isExisting: boolean }>("POST", "/leads", { body: { ...input, email: "other@example.test" } });
  assert.equal(phoneOnly.data.isExisting, false); assert.notEqual(phoneOnly.data.leadId, lead.leadId);
  const avail = (await a.request<{ slots: { start: string; end: string }[] }[]>("GET", "/public/demo-availability")).data[0];
  for (const count of [1, 4]) await assert.rejects(a.request("POST", "/demo-requests", {
    body: { leadId: lead.leadId, mode: "online", preferredSlots: avail.slots.slice(0, count) },
  }), fault(400, "VALIDATION"));
  for (const count of [2, 3]) await a.request("POST", "/demo-requests", {
    body: { leadId: lead.leadId, mode: "online", preferredSlots: avail.slots.slice(0, count) },
  });
  const trial = (await a.request<{ trialRequestId: string }>("POST", "/trial-requests", {
    body: { leadId: lead.leadId, email: input.email, mobile: input.phone, phoneCountryId: 1, companyName: "Test", trialDays: 14 },
  })).data;
  const otp = (value: string) => a.request("POST", "/trial-requests/verify-otp", { body: { ...trial, otp: value } });
  await assert.rejects(otp("999999"), fault(400, "OTP_INVALID"));
  a.trials.get(trial.trialRequestId)!.until = 0;
  a.trials.get(trial.trialRequestId)!.sent[0] = Date.now() - 300_001;
  await assert.rejects(otp("123456"), fault(400, "OTP_EXPIRED"));
  await a.request("POST", `/trial-requests/${trial.trialRequestId}/resend-otp`);
  const newOtp = a.trials.get(trial.trialRequestId)!.otp;
  await otp(newOtp); await otp(newOtp);
  await assert.rejects(a.request("POST", `/trial-requests/${trial.trialRequestId}/resend-otp`), fault(400, "VALIDATION"));
});
test("real adapter: tracing/auth headers, idempotent retries only, timeout and error redaction", async () => {
  const mock = new MockAdminAdapter(), created = await create(mock);
  const seen: RequestInit[] = [];
  const a = new RealAdminAdapter({ baseUrl: "https://admin.example.test/api/WebsiteCustomerPortal", apiKey: "canary-not-a-real-key",
    fetch: async (_url, init) => {
      seen.push(init!);
      return seen.length === 1 ? new Response('{"internal":"never forward"}', { status: 500 }) :
        Response.json(created, { headers: { "X-Request-Id": "echoed-request" } });
    } });
  const result = await a.request("POST", "/orders", { body: orderInput(), idempotencyKey: "stable-key" });
  assert.equal(result.requestId, "echoed-request"); assert.equal(seen.length, 2);
  assert.equal(new Headers(seen[0].headers).get("Idempotency-Key"), new Headers(seen[1].headers).get("Idempotency-Key"));
  assert.notEqual(new Headers(seen[0].headers).get("X-Request-Id"), new Headers(seen[1].headers).get("X-Request-Id"));
  assert.equal(new Headers(seen[0].headers).get("X-API-Key"), "canary-not-a-real-key");
  let attempts = 0;
  const noRetry = new RealAdminAdapter({ baseUrl: "https://admin.example.test/api/WebsiteCustomerPortal", apiKey: "canary",
    fetch: async () => { attempts++; throw new Error("internal-details"); } });
  await assert.rejects(noRetry.request("POST", "/leads", { body: { company: "X", contactName: "Y", email: "a@b.test", phone: "9000000001", phoneCountryId: 1 } }), fault(502, "SERVER_ERROR"));
  assert.equal(attempts, 1);
  const portal = new RealAdminAdapter({ baseUrl: "https://admin.example.test/api/WebsiteCustomerPortal", apiKey: "canary",
    fetch: async (_u, init) => {
      const h = new Headers(init!.headers);
      assert.equal(h.has("X-API-Key"), false); assert.equal(h.get("Authorization"), "Bearer fake-access");
      return Response.json({ hrmsSetupStatus: "Under Review", hrmsPortalUrl: null });
    } });
  await portal.request("GET", "/portal/hrms-status", { accessToken: "fake-access" });
  const timeout = new RealAdminAdapter({ baseUrl: "https://admin.example.test/api/WebsiteCustomerPortal", apiKey: "canary", timeoutMs: 5,
    fetch: async (_u, init) => new Promise((_resolve, reject) => init!.signal!.addEventListener("abort", () => reject(new Error("abort")))) });
  await assert.rejects(timeout.request("GET", "/healthz"), fault(504, "SERVER_ERROR"));
  const limited = new RealAdminAdapter({ baseUrl: "https://admin.example.test/api/WebsiteCustomerPortal", apiKey: "canary",
    fetch: async () => Response.json({ error: "Please wait", code: "RATE_LIMIT", fields: {} }, { status: 429, headers: { "Retry-After": "60" } }) });
  await assert.rejects(limited.request("GET", "/healthz"), (e: unknown) => fault(429, "RATE_LIMIT")(e) && (e as AdminFault).retryAfter === "60");
  const redaction = new RealAdminAdapter({ baseUrl: "https://admin.example.test/api/WebsiteCustomerPortal", apiKey: "canary-secret",
    fetch: async () => Response.json({ error: "Bad canary-secret", code: "VALIDATION",
      fields: { password: "Bad canary-password" } }, { status: 400 }) });
  await assert.rejects(redaction.request("POST", "/portal/login", { body: { email: "a@b.test", password: "canary-password" } }),
    (e: unknown) => e instanceof AdminFault && !JSON.stringify({ error: e.message, fields: e.fields }).includes("canary-"));
});
test("session store: parallel 401 responses refresh once; failed refresh clears cookie", async () => {
  const mock = new MockAdminAdapter();
  const credentials = (await mock.request<AdminSession>("POST", "/portal/login", {
    body: { email: "portal.demo.1791925716@example.com", password: "PortalDemo@123" },
  })).data;
  let refreshes = 0;
  const adapter: AdminAdapter = { mode: "mock", async request<T>(method: Method, path: string, options?: CallOptions): Promise<AdminReply<T>> {
    if (path === "/portal/refresh-token") { refreshes++; await new Promise(r => setTimeout(r, 10)); }
    if (path === "/portal/me" && options?.accessToken === credentials.accessToken) {
      await new Promise(r => setTimeout(r, 5)); throw new AdminFault(401, "UNAUTHORIZED", "Expired");
    }
    return mock.request<T>(method, path, options);
  } };
  const sessions = new PortalSessions(adapter);
  let cookie = "", cleared = false;
  const req = { cookies: {} } as unknown as express.Request;
  const res = { cookie(_name: string, value: string, opts: Record<string, unknown>) {
    cookie = value; assert.equal(opts.httpOnly, true); assert.equal(opts.secure, true); assert.equal(opts.sameSite, "lax");
  }, clearCookie() { cleared = true; } } as unknown as express.Response;
  sessions.establish(req, res, credentials);
  req.cookies = { "__Host-genius_portal": cookie };
  await Promise.all(Array.from({ length: 8 }, () => sessions.call(req, res, "GET", "/portal/me")));
  assert.equal(refreshes, 1); assert.equal(cleared, false);
  const failing: AdminAdapter = { mode: "mock", async request() { throw new AdminFault(401, "AUTH_FAILED", "Expired"); } };
  const failed = new PortalSessions(failing);
  failed.establish(req, res, { ...credentials, accessTokenExpiresAt: new Date(0).toISOString() });
  req.cookies = { "__Host-genius_portal": cookie };
  await assert.rejects(failed.call(req, res, "GET", "/portal/me"), fault(401, "AUTH_FAILED"));
  assert.equal(cleared, true);
});
test("gateway HTTP: migrated S2/S3/S4 contracts, secure cookies, receipts and logout", async () => {
  const app = express(), mock = new MockAdminAdapter();
  app.use(express.json(), cookieParser());
  app.use("/api", createGateway(mock));
  app.use("/real-api", createGateway({ mode: "real", async request() { throw new Error("Mock payment must never call a real upstream"); } }));
  app.use(((e, _req, res, _next) => {
    if (e.retryAfter) res.set("Retry-After", e.retryAfter);
    res.status(e.status ?? 500).json({ error: e.message, code: e.code ?? "SERVER_ERROR", fields: e.fields ?? {} });
  }) as express.ErrorRequestHandler);
  // Ephemeral server is an isolated test fixture, not a development app service.
  const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  let cookie = "";
  const call = async (path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const r = await fetch(base + path, { method: body === undefined ? "GET" : "POST",
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), "Idempotency-Key": `test-${path}`, Cookie: cookie, ...headers },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const set = r.headers.get("set-cookie"); if (set) cookie = set.split(";")[0];
    const text = await r.text();
    assert.equal(/accessToken|refreshToken|StrongTest123|canary-not-a-real-key/.test(text), false);
    return { r, text, data: r.headers.get("content-type")?.includes("json") ? JSON.parse(text) : undefined };
  };
  try {
    assert.deepEqual((await call("/health")).data, { env: "legacy", mode: "mock", adminReachable: null });
    const catalogue = (await call("/public/packages")).data;
    assert.equal(catalogue[0].id, 25); assert.equal(catalogue[0].prices.quarterly, 14247);
    for (const p of catalogue) for (const f of ["id", "isCustom", "features", "pricingTiers"]) assert.ok(f in p);
    assert.ok(catalogue.some((p: { isCustom: boolean; prices: { monthly: number | null } }) => p.isCustom && p.prices.monthly === null));
    const input = orderInput();
    const body = { ...input };
    const created = await call("/orders", body);
    assert.equal(created.r.status, 200); assert.equal(created.data.total, 16811); assert.equal(created.data.status, "Created");
    assert.equal((await call("/orders", body)).data.orderId, created.data.orderId);
    assert.equal((await call("/orders", body, { "Idempotency-Key": "" })).r.status, 400);
    const weak = await call("/orders", { ...body, password: "no-digits" }, { "Idempotency-Key": "weak" });
    assert.equal(weak.r.status, 400); assert.ok(weak.data.fields.password);
    const second = await call("/orders", body, { "Idempotency-Key": "second-order-before-email-collision" });
    const paid = await call(`/orders/${created.data.orderId}/mock-payment`, {});
    assert.equal(paid.r.status, 200); assert.equal(paid.data.status, "Paid");
    assert.equal(paid.data.session.token, undefined);
    assert.ok(paid.data.session.company.id);
    const flags = paid.r.headers.get("set-cookie")!;
    for (const flag of ["HttpOnly", "Secure", "SameSite=Lax", "Path=/"]) assert.ok(flags.includes(flag));
    assert.equal((await call("/portal/me")).r.status, 200);
    const invoices = await call("/portal/invoices");
    const receipt = await call(`/portal/invoices/${invoices.data[0].invoiceId}/pdf`);
    assert.equal(receipt.r.status, 200); assert.ok(receipt.text.includes("Payment receipt"));
    assert.ok(receipt.r.headers.get("content-security-policy")?.includes("default-src 'none'"));
    const renewal = await call("/portal/subscription/renew", {});
    assert.equal(renewal.r.status, 200);
    const context = await call(`/portal/checkout-orders/${renewal.data.orderId}`);
    assert.equal(context.data.packageId, 25); assert.equal(context.data.billingCycle, 1);
    assert.ok(context.data.order.gatewayOrderId);
    const savedCookie = cookie; cookie = "";
    assert.equal((await call(`/orders/${renewal.data.orderId}`)).r.status, 401);
    assert.equal((await call(`/orders/${renewal.data.orderId}/mock-payment`, {})).r.status, 401);
    cookie = savedCookie;
    const again = await call(`/orders/${created.data.orderId}/mock-payment`, {});
    assert.equal(again.data.session, null); assert.equal(again.data.alreadyProcessed, true);
    const underReview = await call(`/orders/${second.data.orderId}/mock-payment`, {});
    assert.equal(underReview.data.status, "UnderReview"); assert.equal(underReview.data.session, null);
    const duplicate = await call("/orders", body, { "Idempotency-Key": "duplicate-email" });
    assert.equal(duplicate.data.code, "EMAIL_EXISTS");
    for (const path of ["/portal/dev/hrms-status", `/orders/${created.data.orderId}/pay`]) {
      assert.equal((await fetch(base + path, { method: "POST" })).status, 404);
    }
    const forbiddenMock = await fetch(base.replace(/\/api$/, "/real-api") + `/orders/${created.data.orderId}/mock-payment`, {
      method: "POST", headers: { "Idempotency-Key": "real-mode-must-reject" },
    });
    assert.equal(forbiddenMock.status, 403);
    const blocked = await call("/portal/users/invite", { name: "X", email: "x@b.test", role: "billing_only" }, { Origin: "https://attacker.example" });
    assert.equal(blocked.r.status, 403);
    const trialLead = await call("/leads", { company: "Trial Company", contactName: "Trial Contact", email: "trial@example.test", phone: "9000000002", phoneCountryId: 1, entryPoint: "Free trial" });
    const trial = await call("/trial-requests", { leadId: trialLead.data.leadId, companyName: "Trial Company", companySize: 10,
      email: "trial@example.test", mobile: "9000000002", phoneCountryId: 1, industryId: 1, modulesRequested: "Core HR, Payroll", trialDays: 14 });
    assert.equal(trial.r.status, 200);
    const verified = await call("/trial-requests/verify-otp", { trialRequestId: trial.data.trialRequestId, otp: "123456" });
    assert.equal(verified.r.status, 200); assert.equal(verified.data.provisioningStatus, "Pending BD Review");
    assert.equal(verified.data.sandboxUrl, undefined);
    await call("/portal/logout", {});
    assert.equal((await call("/portal/me")).r.status, 401);
    assert.equal((await call("/portal/me", undefined, { Authorization: "Bearer legacy-browser-hint" })).r.status, 401);
  } finally { await new Promise<void>((resolve, reject) => server.close(e => e ? reject(e) : resolve())); }
});
