import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createGateway } from '../routes/gateway';
import { MockAdminAdapter } from './mock';
import { AdminFault, type AdminReply, type CallOptions, type Method } from './protocol';
import { PortalSessions } from './session';

async function fixture() {
  const mock = new MockAdminAdapter(), app = express();
  app.use(express.json(), cookieParser());
  app.use('/api', createGateway(mock));
  app.use(((e, _req, res, _next) => {
    if (e.retryAfter) res.set('Retry-After', e.retryAfter);
    res.status(e.status ?? 500).json({ code: e.code, error: e.message, fields: e.fields });
  }) as express.ErrorRequestHandler);
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  async function call(path: string, body?: unknown, cookie = '') {
    const r = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID(), Cookie: cookie },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await r.text();
    assert.equal(/accessToken|refreshToken|"token":/.test(text), false, 'Gateway response must not contain credentials or token markers');
    return { r, text, data: r.headers.get('content-type')?.includes('json') ? JSON.parse(text) : null,
      cookie: r.headers.get('set-cookie')?.split(';')[0] ?? cookie };
  }
  async function customer() {
    const input = { companyName: `S3 Company ${randomUUID()}`, contactName: 'S3 Test', email: `${randomUUID()}@example.test`,
      phone: '9000000000', phoneCountryId: 1, password: 'StrongTest123', industryId: 1, countryId: 1, stateId: 12, cityId: 340,
      packageId: 25, billingCycle: 1, employeeCount: 10, couponCode: 'WELCOME10' };
    const order = await call('/orders', input);
    assert.equal(order.r.status, 200);
    const paid = await call(`/orders/${order.data.orderId}/mock-payment`, {});
    assert.equal(paid.r.status, 200);
    return { input, paid, cookie: paid.cookie, account: paid.data.session };
  }
  return { mock, call, customer, close: () => new Promise<void>((resolve, reject) => server.close(e => e ? reject(e) : resolve())) };
}

test('S3 account amount, raw subscription/invoices, own receipt, HRMS and renewal keep the session', async () => {
  const f = await fixture();
  try {
    const one = await f.customer(), two = await f.customer();
    const me = await f.call('/portal/me', undefined, one.cookie);
    assert.equal(me.data.company.totalPayable, 12822);
    assert.equal(me.data.company.employeeCount, 10);
    assert.equal(me.data.company.billingCycle, 'quarterly');
    assert.equal(me.data.company.location.city, 'Bengaluru');
    assert.ok(Array.isArray(me.data.company.modulesTaken));
    assert.equal(me.data.company.companyId, undefined);
    assert.equal(me.data.user.userId, undefined);
    const sub = await f.call('/portal/subscription', undefined, one.cookie);
    assert.deepEqual(Object.keys(sub.data).sort(), ['subscriptionId', 'package', 'billingCycle', 'startDate', 'endDate', 'status', 'hrmsSetupStatus', 'hrmsPortalUrl'].sort());
    const invoices = await f.call('/portal/invoices', undefined, one.cookie);
    assert.equal(invoices.data[0].total, 15130);
    assert.equal(invoices.data[0].discount, 1425);
    assert.ok(invoices.data[0].invoiceNumber);
    assert.equal(invoices.data[0].companyId, undefined);
    const path = `/portal/invoices/${invoices.data[0].invoiceId}/pdf`;
    const receipt = await f.call(path, undefined, one.cookie);
    assert.equal(receipt.r.status, 200);
    assert.ok(receipt.text.includes('Payment receipt'));
    assert.ok(receipt.text.includes(one.input.companyName));
    assert.equal(receipt.text.includes(two.input.companyName), false);
    assert.ok(receipt.r.headers.get('content-security-policy')?.includes("default-src 'none'"));
    assert.equal((await f.call(path, undefined, two.cookie)).r.status, 403);
    for (const status of ['Under Review', 'In Progress', 'Ready']) {
      const hrms = await f.call('/portal/hrms-status', undefined, one.cookie);
      assert.equal(hrms.data.hrmsSetupStatus, status);
      assert.equal(Boolean(hrms.data.hrmsPortalUrl), status === 'Ready');
      if (status !== 'Ready') f.mock.advanceHrms(one.account.company.id);
    }
    const renewal = await f.call('/portal/subscription/renew', {}, one.cookie);
    assert.equal(renewal.r.status, 200);
    assert.ok(renewal.data.gatewayOrderId); assert.equal(renewal.data.amountPaise, renewal.data.total * 100);
    const oldEnd = me.data.company.endDate;
    const paid = await f.call(`/orders/${renewal.data.orderId}/mock-payment`, {}, one.cookie);
    assert.equal(paid.data.status, 'Paid'); assert.equal(paid.data.session, null);
    assert.equal(paid.r.headers.has('set-cookie'), false);
    const after = await f.call('/portal/me', undefined, one.cookie);
    assert.equal(after.data.user.id, one.account.user.id);
    assert.equal(after.data.company.id, one.account.company.id);
    assert.equal(after.data.company.totalPayable, renewal.data.gross - renewal.data.discount);
    assert.ok(after.data.company.endDate > oldEnd);
    const repeated = await f.call(`/orders/${renewal.data.orderId}/mock-payment`, {}, one.cookie);
    assert.equal(repeated.data.alreadyProcessed, true); assert.equal(repeated.data.session, null);
    assert.equal((await f.call('/portal/invoices', undefined, one.cookie)).data.length, 2);
  } finally { await f.close(); }
});

test('S3 login, company-admin invites, duplicate/invited users, billing permissions and logout revocation', async () => {
  const f = await fixture();
  try {
    const one = await f.customer();
    const login = await f.call('/portal/login', { email: one.input.email, password: one.input.password });
    assert.equal(login.r.status, 200); assert.ok(login.data.company.id); assert.ok(login.data.user.id);
    const cookie = login.cookie;
    const inv = await f.call('/portal/users/invite', { name: 'New billing user', email: 'invite.s3@example.test', role: 'billing_only' }, cookie);
    assert.equal(inv.r.status, 200); assert.equal(inv.data.status, 'Invited');
    assert.equal((await f.call('/portal/users', undefined, cookie)).data.some((u: { id: string }) => u.id === inv.data.id), true);
    const dup = await f.call('/portal/users/invite', { name: 'Duplicate', email: inv.data.email, role: 'company_admin' }, cookie);
    assert.equal(dup.r.status, 409); assert.equal(dup.data.code, 'EMAIL_EXISTS');
    assert.equal((await f.call('/portal/login', { email: inv.data.email, password: 'AnyPassword123' })).data.code, 'AUTH_FAILED');
    const billing = await f.call('/portal/login', { email: 'billing.demo@example.test', password: 'PortalDemo@123' });
    for (const path of ['/portal/me', '/portal/subscription', '/portal/invoices']) assert.equal((await f.call(path, undefined, billing.cookie)).r.status, 200);
    for (const [path, body] of [['/portal/users', undefined], ['/portal/subscription/renew', {}], ['/portal/users/invite', { name: 'X', email: 'x@example.test', role: 'billing_only' }]] as const) {
      assert.equal((await f.call(path, body, billing.cookie)).r.status, 403);
    }
    const logout = await f.call('/portal/logout', {}, cookie);
    assert.equal(logout.r.status, 200);
    assert.equal((await f.call('/portal/me', undefined, cookie)).r.status, 401, 'Old cookie must not be reusable');
    assert.equal((await f.call('/portal/invoices', undefined, cookie)).r.status, 401);
    assert.equal((await f.call('/portal/me', undefined, billing.cookie)).r.status, 200, 'Another session is not logged out');
    for (let i = 0; i < 5; i++) assert.equal((await f.call('/portal/login', { email: one.input.email, password: 'Wrong123' })).r.status, 401);
    const locked = await f.call('/portal/login', { email: one.input.email, password: one.input.password });
    assert.equal(locked.data.code, 'AUTH_FAILED'); assert.match(locked.data.error, /lock/i);
  } finally { await f.close(); }
});

test('S3 gateway refreshes once, failed refresh expires cookie, and Retry-After is preserved', async () => {
  const f = await fixture();
  try {
    const one = await f.customer(), original = f.mock.request.bind(f.mock);
    let failMe = true, failRefresh = false, refreshes = 0, rateLimit = false;
    f.mock.request = async function<T>(method: Method, path: string, options?: CallOptions): Promise<AdminReply<T>> {
      if (rateLimit && path === '/portal/login') throw new AdminFault(429, 'RATE_LIMIT', 'Too many attempts.', {}, undefined, '7');
      if (path === '/portal/me' && failMe) { failMe = false; throw new AdminFault(401, 'UNAUTHORIZED', 'Expired access'); }
      if (path === '/portal/refresh-token') { refreshes++; if (failRefresh) throw new AdminFault(401, 'AUTH_FAILED', 'Expired refresh'); }
      return original<T>(method, path, options);
    };
    assert.equal((await f.call('/portal/me', undefined, one.cookie)).r.status, 200);
    assert.equal(refreshes, 1);
    failMe = true; failRefresh = true;
    const expired = await f.call('/portal/me', undefined, one.cookie);
    assert.equal(expired.r.status, 401); assert.equal(refreshes, 2);
    assert.ok(expired.r.headers.get('set-cookie')?.includes('Expires=Thu, 01 Jan 1970'));
    assert.equal((await f.call('/portal/me', undefined, one.cookie)).r.status, 401);
    rateLimit = true;
    const limited = await f.call('/portal/login', { email: one.input.email, password: one.input.password });
    assert.equal(limited.r.status, 429); assert.equal(limited.r.headers.get('Retry-After'), '7');
  } finally { await f.close(); }
});

test('S3 a proactively refreshed request never rotates a second time after another 401', async () => {
  let refreshes = 0;
  const initial = { accessToken: 'fixture-access', refreshToken: 'fixture-refresh', accessTokenExpiresAt: new Date(0).toISOString(), expiresIn: 3600, user: { id: randomUUID(), companyId: randomUUID(), companyName: 'Fixture', name: 'Test', email: 'fixture@example.test', role: 'company_admin' as const } };
  const sessions = new PortalSessions({ mode: 'mock', async request<T>(_method: Method, path: string): Promise<AdminReply<T>> {
    if (path === '/portal/refresh-token') { refreshes++; return { status: 200, requestId: 'fixture', data: { ...initial, accessTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString() } as T }; }
    throw new AdminFault(401, 'UNAUTHORIZED', 'Expired');
  } });
  let cookie = '', cleared = false;
  const req = { cookies: {} } as express.Request;
  const res = { cookie(_key: string, value: string) { cookie = value; }, clearCookie() { cleared = true; } } as unknown as express.Response;
  sessions.establish(req, res, initial);
  req.cookies = { '__Host-genius_portal': cookie };
  await assert.rejects(sessions.call(req, res, 'GET', '/portal/me'), (e: unknown) => e instanceof AdminFault && e.status === 401);
  assert.equal(refreshes, 1); assert.equal(cleared, true);
});
