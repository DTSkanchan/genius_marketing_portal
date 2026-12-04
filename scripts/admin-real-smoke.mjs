import { pathToFileURL } from 'node:url';
import { estimate } from '../artifacts/selling-website/src/lib/checkout/pricing.ts';

class SmokeFailure extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind;
  }
}

const requireContract = (condition, message) => {
  if (!condition) throw new SmokeFailure('CONTRACT', message);
};
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const positiveId = value => Number.isSafeInteger(value) && value > 0;
const namedRows = rows => Array.isArray(rows) && rows.length > 0 &&
  rows.every(row => record(row) && positiveId(row.id) && typeof row.name === 'string' && row.name.trim()) &&
  new Set(rows.map(row => row.id)).size === rows.length;

function websiteBase(value) {
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
        url.search || url.hash || url.pathname !== '/') throw new Error();
    return url;
  } catch {
    throw new SmokeFailure('SETUP', 'Supply the website origin only, without credentials, path, query or fragment.');
  }
}

// Deliberately opt-in: never imported by application startup or normal test/build scripts.
export async function runSmoke({ baseUrl, fetchImpl = fetch, log = console.log }) {
  const failures = [];
  const fail = error => {
    const known = error instanceof SmokeFailure;
    const kind = known ? error.kind : 'CONTRACT';
    failures.push(kind);
    // Never print URLs, response bodies, request headers or raw exception messages.
    log(`FAIL [${kind}] ${known ? error.message : 'Unexpected response or calculation failure.'}`);
  };
  let base;
  try { base = websiteBase(baseUrl); } catch (error) {
    fail(error);
    return 3;
  }

  async function get(path) {
    let response;
    try {
      response = await fetchImpl(new URL(path, base), {
        method: 'GET',
        headers: { Accept: 'application/json' },
        redirect: 'manual',
        cache: 'no-store',
        signal: AbortSignal.timeout(15_000),
      });
    } catch {
      throw new SmokeFailure('UPSTREAM', `GET ${path.split('?')[0]} connection failed or timed out.`);
    }
    let data;
    try { data = await response.json(); } catch {
      if (response.status >= 500) throw new SmokeFailure('UPSTREAM', `GET ${path.split('?')[0]} HTTP ${response.status}.`);
      throw new SmokeFailure('CONTRACT', `GET ${path.split('?')[0]} did not return JSON (HTTP ${response.status}).`);
    }
    // The existing adapter reports response-validation failures as 502 SERVER_ERROR.
    // Inspect only its two fixed messages, never echo arbitrary upstream content.
    if (!response.ok) {
      const invalidResponse = record(data) && [
        'The service returned an invalid response.',
        'The service returned invalid amounts or identifiers.',
      ].includes(data.error);
      const kind = invalidResponse ? 'CONTRACT' :
        response.status >= 500 || [401, 403, 429].includes(response.status) ? 'UPSTREAM' : 'CONTRACT';
      throw new SmokeFailure(kind, `GET ${path.split('?')[0]} HTTP ${response.status}${invalidResponse ? ' (gateway rejected Admin response)' : ''}.`);
    }
    return data;
  }

  try {
    const health = await get('/api/health');
    requireContract(record(health) && health.mode === 'real', 'Health must report mode=real; mock mode is not a live check.');
    if (health.adminReachable === false) throw new SmokeFailure('UPSTREAM', 'Health reports adminReachable=false.');
    requireContract(health.adminReachable === true, 'Health must report adminReachable=true.');
    log('PASS health: real mode, Admin reachable');
  } catch (error) {
    fail(error);
    log('SKIP packages, estimate and locations: real reachable Admin not confirmed.');
    return failures.includes('UPSTREAM') ? 2 : 1;
  }

  try {
    const packages = await get('/api/public/packages');
    requireContract(Array.isArray(packages), 'Packages must be an array.');
    requireContract(!packages.some(pkg => record(pkg) && typeof pkg.name === 'string' && /mock\s*hr\s*plus/i.test(pkg.name)),
      'Catalogue must not contain Mock HR Plus.');
    for (const [id, name] of [[25, 'Essential HR'], [26, 'Professional HR']]) {
      const matches = packages.filter(pkg => record(pkg) && pkg.id === id);
      requireContract(matches.length === 1 && matches[0].name === name, `Package ${id} must appear once with its real Admin name.`);
      const pkg = matches[0];
      requireContract(pkg.isCustom === false && Array.isArray(pkg.pricingTiers) && pkg.pricingTiers.length > 0,
        `Package ${id} must be purchasable and include pricingTiers.`);
      requireContract(pkg.pricingTiers.every(tier => record(tier) && positiveId(tier.tierId) &&
        positiveId(tier.minUsers) && positiveId(tier.maxUsers) && tier.maxUsers >= tier.minUsers &&
        record(tier.prices) && ['monthly', 'quarterly', 'annual'].every(key =>
          tier.prices[key] === null || positiveId(tier.prices[key]))),
      `Package ${id} pricingTiers must contain valid bands and whole-rupee prices.`);
    }
    log('PASS packages: 25/Essential HR and 26/Professional HR have pricingTiers; no Mock HR Plus');
    const pkg = packages.find(pkg => pkg.id === 25);
    requireContract(pkg.pricingTiers.filter(tier => tier.minUsers <= 10 && tier.maxUsers >= 10).length === 1,
      'Essential HR must have exactly one pricing band covering 10 employees.');
    const result = estimate(pkg, 10, 1);
    requireContract(!('error' in result) && result.gross === 14247 && result.discount === 0 &&
      result.net === 14247 && result.gst === 2564 && result.total === 16811,
    'Essential HR/10 employees/quarterly must produce subtotal 14247, GST 2564, total 16811.');
    log('PASS existing estimate: subtotal=14247 GST=2564 total=16811 (Essential HR/10/quarterly)');
  } catch (error) {
    fail(error);
  }

  try {
    const lookups = await get('/api/public/lookups');
    requireContract(record(lookups) && namedRows(lookups.countries), 'Countries must be a non-empty list of unique numeric IDs and names.');
    // Prefer India/Maharashtra for a populated chain; IDs always come from responses.
    const country = lookups.countries.find(row => row.code === 'IN' || row.name === 'India') ?? lookups.countries[0];
    const states = await get(`/api/public/lookups/states?countryId=${encodeURIComponent(country.id)}`);
    requireContract(namedRows(states), 'States for the returned country ID must be a non-empty list of unique numeric IDs and names.');
    const state = states.find(row => row.name === 'Maharashtra') ?? states[0];
    const cities = await get(`/api/public/lookups/cities?stateId=${encodeURIComponent(state.id)}`);
    requireContract(namedRows(cities), 'Cities for the returned state ID must be a non-empty list of unique numeric IDs and names.');
    log('PASS countries -> states -> cities using IDs returned by the website API');
  } catch (error) {
    fail(error);
    log('NOTE dependent location requests stop at the first failed lookup; no IDs are invented.');
  }
  const exitCode = failures.includes('CONTRACT') ? 1 : failures.includes('UPSTREAM') ? 2 : 0;
  log(exitCode === 0 ? 'PASS real Admin read-only smoke check (GET only; no writes).' :
    `FAIL smoke check: ${failures.length} failed group(s); no writes performed.`);
  return exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) {
    console.error('Usage: pnpm --filter @workspace/scripts smoke:admin https://website-origin');
    process.exitCode = 3;
  } else {
    process.exitCode = await runSmoke({ baseUrl: process.argv[2] });
  }
}
