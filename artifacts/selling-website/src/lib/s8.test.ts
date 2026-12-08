import test from 'node:test';
import assert from 'node:assert/strict';
import type { AdminPackage } from '@workspace/api-client-react';
import {
  buildEstimateRows,
  formatEstimateTitle,
} from '../components/pricing/PricingEstimatePanel.tsx';
import { getWebsitePackages } from '../components/pricing/websitePackages.ts';
import { getPageMeta, PAGE_META_BY_ROUTE } from './page-meta.ts';

test('estimate panel hides Discount when 0 and shows negative Discount with coupon code when > 0', () => {
  assert.equal(
    formatEstimateTitle(10, 'Quarterly'),
    'Estimate for 10 employees · Quarterly',
  );
  assert.equal(
    formatEstimateTitle(1, 'Monthly'),
    'Estimate for 1 employee · Monthly',
  );

  const withoutCoupon = buildEstimateRows({
    gross: 28497,
    discount: 0,
    net: 28497,
    gst: 5129,
    total: 33626,
  });
  assert.deepEqual(
    withoutCoupon.map((r) => [r.label, r.amount]),
    [
      ['Plan price', '₹28,497'],
      ['Net amount', '₹28,497'],
      ['GST (18%)', '₹5,129'],
    ],
  );

  const withCoupon = buildEstimateRows(
    {
      gross: 28497,
      discount: 2850,
      net: 25647,
      gst: 4616,
      total: 30263,
    },
    'welcome10',
  );
  assert.deepEqual(
    withCoupon.map((r) => [r.label, r.amount]),
    [
      ['Plan price', '₹28,497'],
      ['Discount (WELCOME10)', '−₹2,850'],
      ['Net amount', '₹25,647'],
      ['GST (18%)', '₹4,616'],
    ],
  );
});

test('getWebsitePackages returns only real API packages with no placeholder slots', () => {
  const real: AdminPackage[] = [
    {
      id: 25,
      code: 'ESSENTIAL',
      name: 'Essential HR',
      tagline: 'Core HR',
      isPopular: false,
      isCustom: false,
      isFreeTrial: false,
      trialDays: 0,
      maxUsers: 100,
      supportLevel: 'Email',
      prices: { monthly: 4999, quarterly: 14247, annual: 50990 },
      pricingTiers: [],
      features: [],
    },
    {
      id: 26,
      code: 'PRO',
      name: 'Professional HR',
      tagline: 'Full suite',
      isPopular: true,
      isCustom: false,
      isFreeTrial: false,
      trialDays: 0,
      maxUsers: 500,
      supportLevel: 'Priority',
      prices: { monthly: 9999, quarterly: 28497, annual: 101990 },
      pricingTiers: [],
      features: [],
    },
  ];
  const result = getWebsitePackages(real, []);
  assert.equal(result.length, 2);
  assert.deepEqual(
    result.map((p) => p.name),
    ['Essential HR', 'Professional HR'],
  );
});

test('page metadata covers all 7 main pages with no Replit placeholder copy', () => {
  const routes = ['/', '/pricing', '/compare', '/demo', '/trial', '/contact', '/resources'];
  for (const route of routes) {
    const meta = getPageMeta(route);
    assert.ok(meta, `missing meta for ${route}`);
    assert.ok(PAGE_META_BY_ROUTE[route], `missing explicit entry for ${route}`);
    assert.ok(!meta.description.includes('built on Replit'));
    assert.ok(!meta.description.includes('Update this description'));
    assert.ok(meta.title.includes('GeniusPayHR'));
  }
  assert.equal(getPageMeta('/portal/dashboard'), null);
});
