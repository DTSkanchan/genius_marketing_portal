import test from 'node:test';
import assert from 'node:assert/strict';
import { runSmoke } from './admin-real-smoke.mjs';

const packageRow = (id, name) => ({
  id, name, isCustom: false,
  pricingTiers: [{ tierId: 20, minUsers: 1, maxUsers: 50,
    prices: { monthly: 4999, quarterly: 14247, annual: null } }],
});
const fixtures = () => ({
  '/api/health': { mode: 'real', adminReachable: true },
  '/api/public/packages': [packageRow(25, 'Essential HR'), packageRow(26, 'Professional HR')],
  '/api/public/lookups': { countries: [{ id: 901, name: 'India', code: 'IN' }] },
  '/api/public/lookups/states?countryId=901': [{ id: 812, name: 'Maharashtra' }],
  '/api/public/lookups/cities?stateId=812': [{ id: 723, name: 'Mumbai' }],
});
async function check(overrides = {}, baseUrl = 'https://website.example') {
  const data = { ...fixtures(), ...overrides };
  const calls = [];
  const output = [];
  const code = await runSmoke({
    baseUrl, log: line => output.push(line),
    fetchImpl: async (url, options) => {
      assert.equal(url.origin, 'https://website.example');
      assert.equal(options.method, 'GET');
      assert.equal(options.body, undefined);
      assert.deepEqual(options.headers, { Accept: 'application/json' });
      assert.equal(options.redirect, 'manual');
      assert.ok(options.signal instanceof AbortSignal);
      const path = url.pathname + url.search;
      calls.push(path);
      assert.ok(Object.hasOwn(data, path), `Unexpected request: ${path}`);
      const value = data[path];
      if (value instanceof Error) throw value;
      return value instanceof Response ? value : Response.json(value);
    },
  });
  return { code, calls, text: output.join('\n') };
}

test('passes real contract using the existing estimator and response-provided parent IDs', async () => {
  const result = await check();
  assert.equal(result.code, 0);
  assert.equal(result.calls.length, 5);
  assert.match(result.text, /subtotal=14247 GST=2564 total=16811/);
});
test('refuses mock mode without continuing into fixture data', async () => {
  const result = await check({ '/api/health': { mode: 'mock', adminReachable: null } });
  assert.equal(result.code, 1);
  assert.deepEqual(result.calls, ['/api/health']);
  assert.match(result.text, /\[CONTRACT\]/);
});
test('unreachable Admin and transport errors are upstream failures without exception leakage', async () => {
  for (const health of [{ mode: 'real', adminReachable: false }, new Error('secret-value')]) {
    const result = await check({ '/api/health': health });
    assert.equal(result.code, 2);
    assert.match(result.text, /\[UPSTREAM\]/);
    assert.doesNotMatch(result.text, /secret-value/);
  }
});
test('invalid health is a contract failure', async () => {
  assert.equal((await check({ '/api/health': { mode: 'real' } })).code, 1);
});
test('missing package, missing tiers, mock contamination and changed price fail the contract', async () => {
  for (const packages of [
    [packageRow(25, 'Essential HR')],
    [packageRow(25, 'Essential HR'), { id: 26, name: 'Professional HR' }],
    [...fixtures()['/api/public/packages'], { id: 99, name: 'Mock HR Plus' }],
    [packageRow(25, 'Essential HR'), packageRow(26, 'Mock HR Plus')],
    [ { ...packageRow(25, 'Essential HR'), pricingTiers: [
      { tierId: 20, minUsers: 1, maxUsers: 50, prices: { monthly: 1, quarterly: 14248, annual: null } },
    ] }, packageRow(26, 'Professional HR')],
  ]) {
    const result = await check({ '/api/public/packages': packages });
    assert.equal(result.code, 1);
    assert.match(result.text, /\[CONTRACT\]/);
    assert.ok(result.calls.includes('/api/public/lookups'));
  }
});
test('distinguishes gateway-rejected contract from upstream outage and never prints bodies', async () => {
  for (const [error, code] of [
    ['The service returned an invalid response.', 1],
    ['The service returned invalid amounts or identifiers.', 1],
    ['secret-value', 2],
  ]) {
    const result = await check({ '/api/public/packages': Response.json({ error, secret: 'secret-value' }, { status: 502 }) });
    assert.equal(result.code, code);
    assert.doesNotMatch(result.text, /secret-value/);
  }
});
test('HTML login pages, redirects and missing routes fail rather than passing', async () => {
  for (const response of [
    new Response('<html>secret-value</html>'),
    new Response(null, { status: 302, headers: { Location: 'https://other.example' } }),
    Response.json({}, { status: 404 }),
  ]) {
    const result = await check({ '/api/health': response });
    assert.equal(result.code, 1);
    assert.doesNotMatch(result.text, /secret-value/);
    assert.equal(result.calls.length, 1);
  }
});
test('empty or malformed locations fail without invented dependent IDs', async () => {
  for (const countries of [[], [{ id: '901', name: 'India' }], null]) {
    const result = await check({ '/api/public/lookups': { countries } });
    assert.equal(result.code, 1);
    assert.equal(result.calls.length, 3);
  }
  const stateResult = await check({ '/api/public/lookups/states?countryId=901': [] });
  assert.equal(stateResult.code, 1);
  assert.equal(stateResult.calls.length, 4);
  assert.equal((await check({ '/api/public/lookups/cities?stateId=812': [] })).code, 1);
});
test('rejects unsafe or ambiguous base URLs without logging them or making requests', async () => {
  for (const base of ['https://user:secret-value@example.com', 'https://website.example/api',
    'https://website.example?key=secret-value', 'not-a-url']) {
    const result = await check({}, base);
    assert.equal(result.code, 3);
    assert.equal(result.calls.length, 0);
    assert.doesNotMatch(result.text, /secret-value/);
  }
});
