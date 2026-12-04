import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createGateway } from '../routes/gateway';
import { MockAdminAdapter } from './mock';
import { AdminFault } from './protocol';

const contact = { company: 'S4 Test', contactName: 'Test Contact', email: 's4@example.test', phone: '9000080001', entryPoint: 'Contact Form' };
async function fixture(run: (call: (path: string, body?: unknown) => Promise<{status: number; body: any; retryAfter: string | null}>, mock: MockAdminAdapter) => Promise<void>) {
  const mock = new MockAdminAdapter(), app = express();
  app.use(express.json(), createGateway(mock));
  app.use(((e: AdminFault, _req, res, _next) => {
    if (e.retryAfter) res.set('Retry-After', e.retryAfter);
    res.status(e.status ?? 500).json({ error: e.message, code: e.code, fields: e.fields });
  }) as express.ErrorRequestHandler);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as {port: number}).port}`;
  const call = async (path: string, body?: unknown) => {
    const response = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: await response.json(), retryAfter: response.headers.get('Retry-After') };
  };
  try { await run(call, mock); } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
}
test('S4 raw gateway contracts, required fields, duplicate lead email/phone and isolated mock newsletter', async () => fixture(async call => {
  const lead = await call('/leads', { ...contact, utmSource: 'test', utmMedium: 'email', utmCampaign: 's4',
    utmTerm: 'payroll', utmContent: 'cta', referrer: 'https://example.test/', packageInterest: '25' });
  assert.equal(lead.status, 200); assert.equal(lead.body.isExisting, false);
  for (const changed of [{ phone: '9000080002' }, { email: 'different@example.test' }]) {
    const duplicate = await call('/leads', { ...contact, ...changed });
    assert.equal(duplicate.status, 200); assert.equal(duplicate.body.isExisting, true); assert.equal(duplicate.body.leadId, lead.body.leadId);
  }
  for (const field of ['company', 'contactName', 'email', 'phone']) {
    assert.equal((await call('/leads', { ...contact, [field]: '' })).status, 400);
    assert.equal((await call('/leads', { ...contact, [field]: '   ' })).status, 400);
  }
  const modules = await call('/public/modules');
  assert.equal(typeof modules.body[0].id, 'number'); assert.equal('personas' in modules.body[0], false);
  assert.deepEqual((await call('/mock/newsletter', { email: 'newsletter@example.test' })).body, { accepted: true, mock: true });
  assert.equal((await call('/mock/newsletter', { email: 'bad' })).status, 400);
}));
test('S4 demo uses exact offset-bearing A3 slots; cardinality, working hours, mode and SLOT_TAKEN', async () => fixture(async (call, mock) => {
  const lead = (await call('/leads', contact)).body;
  const owner = (await call('/public/demo-availability')).body[0];
  assert.equal('availableSlots' in owner, false); assert.equal('bdOwnerId' in owner, false);
  assert.ok(owner.slots.every((s: {start: string; end: string}) => s.start.endsWith('+05:30') && s.end.endsWith('+05:30')));
  const slots = owner.slots.map((s: object) => ({ ...s, bdUserId: owner.bdUserId }));
  for (const count of [1, 4]) assert.equal((await call('/demo-requests', { leadId: lead.leadId, mode: 'online', preferredSlots: slots.slice(0, count) })).status, 400);
  for (const count of [2, 3]) {
    const booked = await call('/demo-requests', { leadId: lead.leadId, mode: count === 2 ? 'online' : 'onsite', preferredSlots: slots.slice(0, count) });
    assert.equal(booked.status, 200); assert.equal(booked.body.status, 'Pending Confirmation');
    assert.deepEqual(booked.body.slots.map((s: {start: string}) => s.start), slots.slice(0, count).map((s: {start: string}) => s.start));
  }
  assert.equal((await call('/demo-requests', { leadId: lead.leadId, mode: 'phone', preferredSlots: slots.slice(0, 2) })).status, 400);
  assert.equal((await call('/demo-requests', { leadId: lead.leadId, mode: 'online', preferredSlots: [{ ...slots[0], start: slots[0].start.replace(/T\d\d:\d\d/, 'T02:00') }, slots[1]] })).status, 400);
  mock.scheduledSlots.add(`${owner.bdUserId}:${Date.parse(slots[0].start)}`);
  const conflict = await call('/demo-requests', { leadId: lead.leadId, mode: 'online', preferredSlots: slots.slice(0, 2) });
  assert.equal(conflict.status, 409); assert.equal(conflict.body.code, 'SLOT_TAKEN');
  assert.match(conflict.body.error, /That slot was just taken/);
}));
test('S4 trial requires lead first, handles wrong/expired/resent OTP and stays pending BD review', async () => fixture(async (call, mock) => {
  const body = { companyName: contact.company, email: contact.email, mobile: contact.phone, trialDays: 14, companySize: 10, industryId: 1, modulesRequested: 'Core HR, Payroll' };
  assert.equal((await call('/trial-requests', body)).status, 400);
  const lead = (await call('/leads', contact)).body;
  const trial = await call('/trial-requests', { ...body, leadId: lead.leadId });
  assert.equal(trial.status, 200); assert.equal(trial.body.provisioningStatus, 'OTP Sent');
  assert.equal('sandboxUrl' in trial.body, false);
  const id = trial.body.trialRequestId, resend = `/trial-requests/${id}/resend-otp`;
  const verify = (otp: string) => call('/trial-requests/verify-otp', { trialRequestId: id, otp });
  assert.equal((await verify('000000')).body.code, 'OTP_INVALID');
  const tooSoon = await call(resend, {});
  assert.equal(tooSoon.status, 429); assert.ok(Number(tooSoon.retryAfter) >= 29);
  const state = mock.trials.get(id)!;
  state.until = Date.now() - 1;
  assert.equal((await verify('123456')).body.code, 'OTP_EXPIRED');
  state.sent[0] = Date.now() - 300_001;
  assert.equal((await call(resend, {})).status, 200); assert.notEqual(state.otp, '123456');
  assert.equal((await verify('123456')).body.code, 'OTP_INVALID');
  const done = await verify(state.otp);
  assert.equal(done.body.verified, true); assert.equal(done.body.provisioningStatus, 'Pending BD Review');
  assert.equal('sandboxUrl' in done.body, false);
}));
test('S4 mock server enforces three resends per mobile per hour', async () => fixture(async (call, mock) => {
  const lead = (await call('/leads', contact)).body;
  const trial = (await call('/trial-requests', { leadId: lead.leadId, companyName: contact.company, email: contact.email, mobile: contact.phone, trialDays: 14 })).body;
  const state = mock.trials.get(trial.trialRequestId)!;
  for (let i = 0; i < 3; i++) { state.sent[state.sent.length - 1] = Date.now() - 30_001; assert.equal((await call(`/trial-requests/${trial.trialRequestId}/resend-otp`, {})).status, 200); }
  state.sent[state.sent.length - 1] = Date.now() - 30_001;
  const limited = await call(`/trial-requests/${trial.trialRequestId}/resend-otp`, {});
  assert.equal(limited.status, 429); assert.equal(limited.body.code, 'RATE_LIMIT'); assert.ok(Number(limited.retryAfter) > 3500);
}));
test('S4 tracking accepts Admin integer package IDs and newsletter never calls real adapter', async () => fixture(async call => {
  assert.equal((await call('/track/events', { sessionId: 's4-session', eventType: 'plan_selected', packageId: 25, billingCycle: '1' })).status, 202);
  assert.equal((await call('/track/events', { sessionId: 's4-session', eventType: 'plan_selected', packageId: '25' })).status, 400);
  let calls = 0;
  const app = express(); app.use(express.json(), createGateway({ mode: 'real', request: async () => { calls++; throw new Error('Must not contact Admin'); } }));
  const server = app.listen(0, '127.0.0.1'); await new Promise<void>(resolve => server.once('listening', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${(server.address() as {port: number}).port}/mock/newsletter`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'newsletter@example.test' }) });
    assert.equal(response.status, 200); assert.deepEqual(await response.json(), { accepted: true, mock: true }); assert.equal(calls, 0);
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
}));
