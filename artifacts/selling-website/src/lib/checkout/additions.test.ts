import assert from 'node:assert/strict';
import test from 'node:test';
import type { AdminPackage } from '@workspace/api-client-react';
import {
  collectControlSlabs,
  cycles,
  cycleSummaryLabel,
  describeSlabTransition,
  estimate,
  firstOfferedCycle,
  formatSlabLabel,
  formatSlabRange,
  isBillingCycleValidationError,
  offeredCycles,
  parseCycle,
  resolveSlabContext,
  UNAVAILABLE_CYCLE_MESSAGE,
} from './pricing';
import {
  classifyNewsletterError,
  NEWSLETTER_NETWORK_ERROR_MESSAGE,
  NEWSLETTER_RATE_LIMIT_MESSAGE,
} from '../../hooks/useNewsletterForm';
import { getPageMeta } from '../page-meta';
import { filterSearchableOptions } from '../searchable-select';

const essential: AdminPackage = {
  id: 25,
  name: 'Essential HR',
  tagline: 'Core HR',
  isPopular: false,
  isFreeTrial: true,
  trialDays: 14,
  isCustom: false,
  maxUsers: 500,
  themeColor: '#2563eb',
  supportLevel: null,
  prices: { monthly: 4999, quarterly: 14247, halfYearly: 26995, annual: 50990 },
  pricingTiers: [
    { tierId: 20, minUsers: 1, maxUsers: 50, prices: { monthly: 4999, quarterly: 14247, halfYearly: 26995, annual: 50990 } },
  ],
  features: [],
};

const withoutHalfYearly: AdminPackage = {
  ...essential,
  id: 28,
  name: 'Starter HR',
  prices: { monthly: 2999, quarterly: 8499, halfYearly: null, annual: 29990 },
  pricingTiers: [
    { tierId: 30, minUsers: 1, maxUsers: 50, prices: { monthly: 2999, quarterly: 8499, halfYearly: null, annual: 29990 } },
  ],
};

test('cycles order is Monthly, Quarterly, Half-yearly, Annual and summary reads 6 months', () => {
  assert.deepEqual(
    cycles.map((c) => [c.id, c.name]),
    [
      [0, 'Monthly'],
      [1, 'Quarterly'],
      [2, 'Half-yearly'],
      [3, 'Annual'],
    ],
  );
  assert.equal(parseCycle('2'), 2);
  assert.equal(parseCycle('halfYearly'), 2);
  assert.equal(parseCycle('half-yearly'), 2);
  assert.match(cycleSummaryLabel(2), /6 months/);
});

test('offeredCycles shows halfYearly only when at least one visible package offers it', () => {
  assert.deepEqual(
    offeredCycles([essential, withoutHalfYearly]).map((c) => c.id),
    [0, 1, 2, 3],
  );
  assert.deepEqual(
    offeredCycles([withoutHalfYearly]).map((c) => c.id),
    [0, 1, 3],
  );
  assert.equal(firstOfferedCycle([withoutHalfYearly], 2), 0);
});

test('null half-yearly price returns unavailableCycle error and never rupee 0', () => {
  const result = estimate(withoutHalfYearly, 10, 2);
  assert.ok('error' in result);
  assert.equal(result.error, UNAVAILABLE_CYCLE_MESSAGE);
  assert.equal(result.unavailableCycle, true);
  assert.equal('total' in result, false);
});

test('isBillingCycleValidationError distinguishes VALIDATION on billingCycle from NOT_PURCHASABLE', () => {
  assert.equal(
    isBillingCycleValidationError({ data: { code: 'VALIDATION', fields: { billingCycle: 'Not offered' } } }),
    true,
  );
  assert.equal(
    isBillingCycleValidationError({ data: { code: 'NOT_PURCHASABLE', fields: {} } }),
    false,
  );
});

test('classifyNewsletterError maps rate limit, validation, and network errors', () => {
  assert.deepEqual(classifyNewsletterError({ status: 429, data: { code: 'RATE_LIMIT' } }), {
    status: 'rate_limited',
    message: NEWSLETTER_RATE_LIMIT_MESSAGE,
  });
  assert.deepEqual(
    classifyNewsletterError({ status: 400, data: { code: 'VALIDATION', fields: { email: 'Invalid email' } } }),
    { status: 'validation_error', message: 'Invalid email' },
  );
  assert.deepEqual(classifyNewsletterError(new Error('Failed to fetch')), {
    status: 'network_error',
    message: NEWSLETTER_NETWORK_ERROR_MESSAGE,
  });
});

test('unsubscribe route has noindex page meta', () => {
  const meta = getPageMeta('/newsletter/unsubscribe');
  assert.equal(meta?.noindex, true);
});

const multiSlab: AdminPackage = {
  ...essential,
  id: 29,
  name: 'Growth HR',
  pricingTiers: [
    { tierId: 102, minUsers: 51, maxUsers: 100, prices: { monthly: 6999, quarterly: 19999, halfYearly: 37999, annual: 69990 } },
    { tierId: 101, minUsers: 1, maxUsers: 50, prices: { monthly: 4999, quarterly: 14247, halfYearly: 26995, annual: 50990 } },
    { tierId: 103, minUsers: 101, maxUsers: 250, prices: { monthly: 9999, quarterly: 28999, halfYearly: null, annual: 99990 } },
  ],
};

const customPlan: AdminPackage = {
  ...essential,
  id: 30,
  name: 'Enterprise Custom',
  isCustom: true,
  pricingTiers: [],
};

test('formatSlabRange and formatSlabLabel format standard, single-user, and 1000+ ranges', () => {
  assert.equal(formatSlabRange({ minUsers: 1, maxUsers: 50 }), 'Upto 50');
  assert.equal(formatSlabLabel({ minUsers: 51, maxUsers: 100 }), 'Upto 100 Employee');
  assert.equal(formatSlabLabel({ minUsers: 1, maxUsers: 1 }), 'Upto 1 Employee');
  assert.equal(formatSlabRange({ minUsers: 1001, maxUsers: 5000 }), 'Upto 5,000');
});

test('resolveSlabContext finds active and next slabs and handles boundaries and custom plans', () => {
  const at50 = resolveSlabContext(multiSlab, 50);
  assert.equal(at50.active?.minUsers, 1);
  assert.equal(at50.active?.maxUsers, 50);
  assert.equal(at50.next?.minUsers, 51);

  const at51 = resolveSlabContext(multiSlab, 51);
  assert.equal(at51.active?.minUsers, 51);
  assert.equal(at51.next?.minUsers, 101);

  const atHighest = resolveSlabContext(multiSlab, 200);
  assert.equal(atHighest.active?.minUsers, 101);
  assert.equal(atHighest.next, null);

  const outOfRange = resolveSlabContext(multiSlab, 500);
  assert.equal(outOfRange.active, null);
  assert.equal(outOfRange.next, null);
  assert.equal(outOfRange.tiers.length, 3);

  const custom = resolveSlabContext(customPlan, 50);
  assert.equal(custom.active, null);
  assert.equal(custom.tiers.length, 0);
});

test('collectControlSlabs deduplicates across paid packages, skips custom, and sorts ascending', () => {
  assert.deepEqual(collectControlSlabs([multiSlab, essential, customPlan]), [
    { minUsers: 1, maxUsers: 50 },
    { minUsers: 51, maxUsers: 100 },
    { minUsers: 101, maxUsers: 250 },
  ]);
});

test('describeSlabTransition explains 50->51 jumps, downward shifts, and ignores same-slab or unavailable cycles', () => {
  const up = describeSlabTransition(multiSlab, 50, 51, 0);
  assert.ok(up);
  assert.equal(up.direction, 'up');
  assert.equal(up.from.maxUsers, 50);
  assert.equal(up.to.minUsers, 51);
  assert.equal(up.grossDelta, 2000);
  assert.equal(up.totalDelta, (6999 + Math.round(6999 * 0.18)) - (4999 + Math.round(4999 * 0.18)));

  const down = describeSlabTransition(multiSlab, 51, 50, 0);
  assert.ok(down);
  assert.equal(down.direction, 'down');
  assert.equal(down.grossDelta, -2000);

  // Staying inside the same slab produces no transition notice
  assert.equal(describeSlabTransition(multiSlab, 10, 50, 0), null);

  // Moving into a slab where the chosen cycle is unavailable produces no transition notice
  assert.equal(describeSlabTransition(multiSlab, 100, 101, 2), null);

  // Custom plan produces no transition notice
  assert.equal(describeSlabTransition(customPlan, 50, 51, 0), null);
});

test('estimate flags employee counts above all slabs with outsideSlabs and maxSlabUsers for Talk to Sales CTA', () => {
  const result = estimate(multiSlab, 600, 1);
  assert.ok('error' in result);
  assert.equal(result.outsideSlabs, true);
  assert.equal(result.maxSlabUsers, 250);
  assert.match(result.error, /250/);
  assert.match(result.error, /Talk to Sales/i);
});

test('filterSearchableOptions matches country names, dial codes, ISO codes, and city/state substrings', () => {
  const options = [
    { value: 1, label: 'India (+91)', keywords: 'India IN 91 +91' },
    { value: 2, label: 'United Arab Emirates (+971)', keywords: 'United Arab Emirates AE 971 +971' },
    { value: 3, label: 'United Kingdom (+44)', keywords: 'United Kingdom GB 44 +44' },
  ];
  assert.deepEqual(filterSearchableOptions(options, '  +91 ').map((o) => o.value), [1]);
  assert.deepEqual(filterSearchableOptions(options, '971').map((o) => o.value), [2]);
  assert.deepEqual(filterSearchableOptions(options, 'united king').map((o) => o.value), [3]);
  assert.deepEqual(filterSearchableOptions(options, '').map((o) => o.value), [1, 2, 3]);
  assert.deepEqual(filterSearchableOptions(options, 'zzz'), []);
});
