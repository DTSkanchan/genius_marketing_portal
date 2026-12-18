import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import cookieParser from "cookie-parser";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { MockAdminAdapter } from "./mock.js";
import { mockPackages } from "./catalogue.js";
import { AdminFault } from "./protocol.js";
import { createGateway } from "../routes/gateway.js";

async function startGateway(adapter = new MockAdminAdapter()) {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api", createGateway(adapter));
  app.use(((err, _req, res, _next) => {
    if (err instanceof AdminFault) {
      if (err.retryAfter) res.set("Retry-After", err.retryAfter);
      res.status(err.status).json({ error: err.message, code: err.code, fields: err.fields });
      return;
    }
    res.status(500).json({ error: "Internal error", code: "SERVER_ERROR", fields: {} });
  }) as express.ErrorRequestHandler);
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    adapter,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

test("Half-Yearly (A1/A4/A9): mock catalogue has exact halfYearly first bands and creates cycle 2 orders", async () => {
  const { baseUrl, close } = await startGateway();
  try {
    const pkgRes = await fetch(`${baseUrl}/api/public/packages`);
    assert.equal(pkgRes.status, 200);
    const pkgs = await pkgRes.json() as Array<{ id: number; name: string; prices: { halfYearly?: number | null }; pricingTiers: Array<{ prices: { halfYearly?: number | null } }> }>;
    const essential = pkgs.find((p) => p.id === 25);
    const professional = pkgs.find((p) => p.id === 26);
    const custom = pkgs.find((p) => p.id === 27);
    assert.equal(essential?.prices.halfYearly, 26995);
    assert.equal(essential?.pricingTiers[0]?.prices.halfYearly, 26995);
    assert.equal(professional?.prices.halfYearly, 53995);
    assert.equal(professional?.pricingTiers[0]?.prices.halfYearly, 53995);
    assert.equal(custom?.prices.halfYearly, null);

    // A4 coupon validation with billingCycle: 2
    const couponRes = await fetch(`${baseUrl}/api/public/coupons/validate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: "WELCOME10", packageId: 25, billingCycle: 2 }),
    });
    assert.equal(couponRes.status, 200);
    const couponBody = await couponRes.json() as { valid: boolean; discountPercent: number };
    assert.equal(couponBody.valid, true);
    assert.equal(couponBody.discountPercent, 10);

    // Invalid billingCycle (outside 0..3) returns 400 VALIDATION on billingCycle
    const badCycleCoupon = await fetch(`${baseUrl}/api/public/coupons/validate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: "WELCOME10", packageId: 25, billingCycle: 9 }),
    });
    assert.equal(badCycleCoupon.status, 400);
    const badCycleBody = await badCycleCoupon.json() as { code: string; fields: Record<string, string> };
    assert.equal(badCycleBody.code, "VALIDATION");
    assert.ok(badCycleBody.fields.billingCycle);

    // A9 order creation with billingCycle: 2 uses 26995 gross
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: { "content-type": "application/json", "Idempotency-Key": "hy-order-1" },
      body: JSON.stringify({
        packageId: 25,
        billingCycle: 2,
        employeeCount: 10,
        companyName: "Half Year Co",
        contactName: "Priya",
        email: "priya-hy@example.com",
        password: "Password1!",
        phone: "9876543210",
        phoneCountryId: 1,
        industryId: 2,
        countryId: 1,
        stateId: 13,
        cityId: 341,
      }),
    });
    assert.equal(orderRes.status, 200);
    const order = await orderRes.json() as { gross: number; gst: number; total: number };
    assert.equal(order.gross, 26995);
    assert.equal(order.gst, Math.round(26995 * 0.18));
    assert.equal(order.total, 26995 + order.gst);
  } finally {
    await close();
  }
});

test("Half-Yearly (A9): unavailable cycle returns VALIDATION on billingCycle while custom plan stays NOT_PURCHASABLE", async () => {
  const { baseUrl, close } = await startGateway();
  const originalTierPrice = mockPackages[0].pricingTiers[0].prices.halfYearly;
  try {
    mockPackages[0].pricingTiers[0].prices.halfYearly = null;
    const unavailRes = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: { "content-type": "application/json", "Idempotency-Key": "hy-unavail-1" },
      body: JSON.stringify({
        packageId: 25,
        billingCycle: 2,
        employeeCount: 10,
        companyName: "Null Cycle Co",
        contactName: "Asha",
        email: "asha-null@example.com",
        password: "Password1!",
      }),
    });
    assert.equal(unavailRes.status, 400);
    const unavailBody = await unavailRes.json() as { code: string; fields: Record<string, string> };
    assert.equal(unavailBody.code, "VALIDATION");
    assert.ok(unavailBody.fields.billingCycle);

    // Custom package still returns NOT_PURCHASABLE
    const customRes = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: { "content-type": "application/json", "Idempotency-Key": "hy-custom-1" },
      body: JSON.stringify({
        packageId: 27,
        billingCycle: 2,
        employeeCount: 10,
        companyName: "Custom Co",
        contactName: "Vikram",
        email: "vikram-custom@example.com",
        password: "Password1!",
      }),
    });
    assert.equal(customRes.status, 400);
    const customBody = await customRes.json() as { code: string };
    assert.equal(customBody.code, "NOT_PURCHASABLE");
  } finally {
    mockPackages[0].pricingTiers[0].prices.halfYearly = originalTierPrice;
    await close();
  }
});

test("Newsletter Subscribe (A24): generic success, email validation, and gateway per-IP rate limit (5/min)", async () => {
  const { baseUrl, close } = await startGateway();
  try {
    // Invalid email returns 400 VALIDATION on email (from its own IP)
    const badEmail = await fetch(`${baseUrl}/api/public/newsletter-subscribe`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.10" },
      body: JSON.stringify({ email: "not-an-email", entryPoint: "footer-newsletter" }),
    });
    assert.equal(badEmail.status, 400);
    const badBody = await badEmail.json() as { code: string; fields: Record<string, string> };
    assert.equal(badBody.code, "VALIDATION");
    assert.ok(badBody.fields.email);

    // 5 valid requests from the same IP succeed with generic { subscribed: true }
    for (let i = 1; i <= 5; i++) {
      const res = await fetch(`${baseUrl}/api/public/newsletter-subscribe`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.20" },
        body: JSON.stringify({ email: "repeat@example.com", entryPoint: "footer-newsletter" }),
      });
      assert.equal(res.status, 200, `Request ${i} should succeed`);
      const body = await res.json() as { subscribed: boolean };
      assert.deepEqual(body, { subscribed: true });
    }

    // 6th request from the same IP is rate limited with 429 RATE_LIMIT + Retry-After
    const limited = await fetch(`${baseUrl}/api/public/newsletter-subscribe`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.20" },
      body: JSON.stringify({ email: "repeat@example.com", entryPoint: "resources-newsletter" }),
    });
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get("retry-after"));
    const limitedBody = await limited.json() as { code: string };
    assert.equal(limitedBody.code, "RATE_LIMIT");

    // A different IP is not blocked
    const otherIp = await fetch(`${baseUrl}/api/public/newsletter-subscribe`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.21" },
      body: JSON.stringify({ email: "other@example.com", entryPoint: "resources-newsletter" }),
    });
    assert.equal(otherIp.status, 200);
  } finally {
    await close();
  }
});

test("Newsletter Unsubscribe (A25): valid token succeeds, invalid/missing token returns 400 VALIDATION on token", async () => {
  const { baseUrl, close } = await startGateway();
  try {
    const okRes = await fetch(`${baseUrl}/api/public/newsletter-unsubscribe`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: "signed-token-abc123" }),
    });
    assert.equal(okRes.status, 200);
    assert.deepEqual(await okRes.json(), { unsubscribed: true });

    const invalidRes = await fetch(`${baseUrl}/api/public/newsletter-unsubscribe`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: "invalid" }),
    });
    assert.equal(invalidRes.status, 400);
    const invalidBody = await invalidRes.json() as { code: string; fields: Record<string, string> };
    assert.equal(invalidBody.code, "VALIDATION");
    assert.ok(invalidBody.fields.token);

    const emptyRes = await fetch(`${baseUrl}/api/public/newsletter-unsubscribe`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: "" }),
    });
    assert.equal(emptyRes.status, 400);
    const emptyBody = await emptyRes.json() as { code: string; fields: Record<string, string> };
    assert.equal(emptyBody.code, "VALIDATION");
    assert.ok(emptyBody.fields.token);
  } finally {
    await close();
  }
});

test("Contact Us (A5): forwards notes and entryPoint 'contact-us' and appends notes on repeat email", async () => {
  const priorSecret = process.env.TURNSTILE_SECRET_KEY;
  const priorFetch = globalThis.fetch;
  process.env.TURNSTILE_SECRET_KEY = "test-turnstile-secret";
  globalThis.fetch = async (input, init) => {
    if (String(input) !== "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
      return priorFetch(input, init);
    }
    const params = new URLSearchParams(String(init?.body ?? ""));
    assert.equal(params.get("secret"), "test-turnstile-secret");
    assert.ok(params.get("response"));
    return new Response(JSON.stringify({ success: params.get("response") !== "invalid-token" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
  const { baseUrl, adapter, close } = await startGateway();
  try {
    const missingCaptcha = await fetch(`${baseUrl}/api/leads`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contactName: "Rohan Mehta",
        email: "rohan@acme.in",
        phone: "9876543210",
        phoneCountryId: 1,
        company: "Acme India",
        notes: "First enquiry about payroll",
        entryPoint: "contact-us",
      }),
    });
    assert.equal(missingCaptcha.status, 400);
    const rejectedCaptcha = await fetch(`${baseUrl}/api/leads`, {
      method: "POST",
      headers: { "content-type": "application/json", "X-Turnstile-Token": "invalid-token" },
      body: JSON.stringify({
        contactName: "Rohan Mehta",
        email: "rohan@acme.in",
        phone: "9876543210",
        phoneCountryId: 1,
        company: "Acme India",
        notes: "First enquiry about payroll",
        entryPoint: "contact-us",
      }),
    });
    assert.equal(rejectedCaptcha.status, 400);
    const first = await fetch(`${baseUrl}/api/leads`, {
      method: "POST",
      headers: { "content-type": "application/json", "X-Turnstile-Token": "first-valid-token" },
      body: JSON.stringify({
        contactName: "Rohan Mehta",
        email: "rohan@acme.in",
        phone: "9876543210",
        phoneCountryId: 1,
        company: "Acme India",
        notes: "First enquiry about payroll",
        entryPoint: "contact-us",
      }),
    });
    assert.equal(first.status, 200);
    const firstResult = await first.json() as { leadId: string; isExisting: boolean };
    assert.equal(firstResult.isExisting, false);

    const second = await fetch(`${baseUrl}/api/leads`, {
      method: "POST",
      headers: { "content-type": "application/json", "X-Turnstile-Token": "second-valid-token" },
      body: JSON.stringify({
        contactName: "Rohan Mehta",
        email: "rohan@acme.in",
        phone: "9876543210",
        phoneCountryId: 1,
        company: "Acme India",
        notes: "Second follow-up about half-yearly billing",
        entryPoint: "contact-us",
      }),
    });
    assert.equal(second.status, 200);
    const secondResult = await second.json() as { leadId: string; isExisting: boolean };
    assert.equal(secondResult.leadId, firstResult.leadId);
    assert.equal(secondResult.isExisting, true);

    const stored = adapter.leads.get(firstResult.leadId);
    assert.equal(stored?.input.entryPoint, "contact-us");
    assert.match(stored?.input.notes ?? "", /First enquiry about payroll/);
    assert.match(stored?.input.notes ?? "", /Second follow-up about half-yearly billing/);
  } finally {
    await close();
    globalThis.fetch = priorFetch;
    if (priorSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = priorSecret;
  }
});

test("Contact Us (A5): fails closed when Turnstile is not configured", async () => {
  const priorSecret = process.env.TURNSTILE_SECRET_KEY;
  delete process.env.TURNSTILE_SECRET_KEY;
  const { baseUrl, close } = await startGateway();
  try {
    const response = await fetch(`${baseUrl}/api/leads`, {
      method: "POST",
      headers: { "content-type": "application/json", "X-Turnstile-Token": "valid-looking-token" },
      body: JSON.stringify({
        contactName: "Rohan Mehta",
        email: "rohan@acme.in",
        phone: "9876543210",
        phoneCountryId: 1,
        company: "Acme India",
        notes: "First enquiry about payroll",
        entryPoint: "contact-us",
      }),
    });
    assert.equal(response.status, 503);
  } finally {
    await close();
    if (priorSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = priorSecret;
  }
});

test("Gateway trims email whitespace before validation on all email-bearing routes", async () => {
  const { baseUrl, adapter, close } = await startGateway();
  try {
    // 1. POST /api/public/newsletter-subscribe
    const newsOk = await fetch(`${baseUrl}/api/public/newsletter-subscribe`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.88" },
      body: JSON.stringify({ email: "  WCPSMOKE-MANUAL-NEWS@Example.COM  ", entryPoint: "footer-newsletter" }),
    });
    assert.equal(newsOk.status, 200);
    assert.deepEqual(await newsOk.json(), { subscribed: true });

    const newsBad = await fetch(`${baseUrl}/api/public/newsletter-subscribe`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.89" },
      body: JSON.stringify({ email: "abc", entryPoint: "footer-newsletter" }),
    });
    assert.equal(newsBad.status, 400);
    const newsBadBody = await newsBad.json() as { code: string; fields: Record<string, string> };
    assert.equal(newsBadBody.code, "VALIDATION");
    assert.ok(newsBadBody.fields.email);

    // 2. POST /api/mock/newsletter
    const mockNews = await fetch(`${baseUrl}/api/mock/newsletter`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "  MockUser@Example.COM  " }),
    });
    assert.equal(mockNews.status, 200);
    assert.deepEqual(await mockNews.json(), { accepted: true, mock: true });

    // 3. POST /api/leads
    const leadRes = await fetch(`${baseUrl}/api/leads`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        company: "Trim Co",
        contactName: "Trim User",
        email: "  LeadUser@Example.COM  ",
        phone: "9876543211",
        phoneCountryId: 1,
      }),
    });
    assert.equal(leadRes.status, 200);
    const lead = await leadRes.json() as { leadId: string };
    assert.equal(adapter.leads.get(lead.leadId)?.input.email, "LeadUser@Example.COM");

    // 4. POST /api/trial-requests
    const trialRes = await fetch(`${baseUrl}/api/trial-requests`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        leadId: lead.leadId,
        email: "  TrialUser@Example.COM  ",
        mobile: "9876543211",
        phoneCountryId: 1,
        companyName: "Trim Co",
        trialDays: 14,
      }),
    });
    assert.equal(trialRes.status, 200);

    // 5. POST /api/orders
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: "POST",
      headers: { "content-type": "application/json", "Idempotency-Key": "trim-order-1" },
      body: JSON.stringify({
        packageId: 25,
        billingCycle: 2,
        employeeCount: 10,
        companyName: "Trim Order Co",
        contactName: "Trim Owner",
        email: "  OrderUser@Example.COM  ",
        password: "Password1!",
        phone: "9876543212",
        phoneCountryId: 1,
      }),
    });
    assert.equal(orderRes.status, 200);
    const order = await orderRes.json() as { orderId: string };

    // Complete mock payment to establish portal user for login + invite checks
    const payRes = await fetch(`${baseUrl}/api/orders/${order.orderId}/mock-payment`, {
      method: "POST",
      headers: { "content-type": "application/json", "Idempotency-Key": "trim-pay-1" },
      body: JSON.stringify({}),
    });
    assert.equal(payRes.status, 200);

    // 6. POST /api/portal/login
    const loginRes = await fetch(`${baseUrl}/api/portal/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "  OrderUser@Example.COM  ", password: "Password1!" }),
    });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get("set-cookie")?.split(";")[0] ?? "";
    assert.ok(cookie.startsWith("__Host-genius_portal="));

    // 7. POST /api/portal/users/invite
    const inviteRes = await fetch(`${baseUrl}/api/portal/users/invite`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ name: "Invited Teammate", email: "  InvitedUser@Example.COM  ", role: "billing_only" }),
    });
    assert.equal(inviteRes.status, 200);
    const invited = await inviteRes.json() as { email: string };
    assert.equal(invited.email, "inviteduser@example.com");
  } finally {
    await close();
  }
});
