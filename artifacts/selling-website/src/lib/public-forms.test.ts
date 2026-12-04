import test from 'node:test';
import assert from 'node:assert/strict';
import { leadAttribution, publicFormError } from './public-forms';
import { OTP_VALID_MS, OTP_COOLDOWN_MS, secondsLeft } from './useTrialRequest';
import { getSessionId } from './tracking';

test('S4 lead attribution reads all URL UTM fields, referrer and package interest', () => {
  Object.assign(globalThis, {
    window: { location: { search: '?utm_source=ads&utm_medium=cpc&utm_campaign=launch&utm_term=hr&utm_content=hero&packageId=25' } },
    document: { referrer: 'https://example.test/referral' },
  });
  assert.deepEqual(leadAttribution(), { utmSource: 'ads', utmMedium: 'cpc', utmCampaign: 'launch', utmTerm: 'hr', utmContent: 'hero', referrer: 'https://example.test/referral', packageInterest: '25' });
  Object.assign(globalThis, { window: { location: { search: '' } } });
  assert.equal(leadAttribution('Payroll').packageInterest, 'Payroll');
});
test('S4 public forms retain server validation and exact slot-conflict messages', () => {
  assert.equal(publicFormError({ data: { code: 'SLOT_TAKEN', error: 'Conflict' } }), 'That slot was just taken, pick another');
  assert.equal(publicFormError({ data: { code: 'VALIDATION', fields: { phone: 'Enter phone.' } } }), 'Enter phone.');
  assert.equal(publicFormError({ data: { code: 'OTP_EXPIRED', error: 'The OTP expired. Request another.' } }), 'The OTP expired. Request another.');
});
test('S4 client OTP timing and storage-blocked analytics remain safe', () => {
  assert.equal(OTP_VALID_MS, 5 * 60_000); assert.equal(OTP_COOLDOWN_MS, 30_000);
  assert.equal(secondsLeft(300_000, 0), 300); assert.equal(secondsLeft(300_000, 300_000), 0);
  assert.equal(secondsLeft(30_000, 29_999), 1); assert.equal(secondsLeft(30_000, 30_001), 0);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw new Error('storage blocked'); } });
  const first = getSessionId(); assert.ok(first); assert.equal(getSessionId(), first);
});
