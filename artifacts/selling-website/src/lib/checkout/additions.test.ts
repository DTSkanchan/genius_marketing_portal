import assert from 'node:assert/strict';
import test from 'node:test';
import type { AdminPackage } from '@workspace/api-client-react';
import {
  cycles,
  cycleSummaryLabel,
  estimate,
  firstOfferedCycle,
  isBillingCycleValidationError,
  offeredCycles,
  parseCycle,
  UNAVAILABLE_CYCLE_MESSAGE,
} from './pricing';
import {
  classifyNewsletterError,
  NEWSLETTER_NETWORK_ERROR_MESSAGE,
  NEWSLETTER_RATE_LIMIT_MESSAGE,
} from '../../hooks/useNewsletterForm';
import { getPageMeta } from '../page-meta';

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
