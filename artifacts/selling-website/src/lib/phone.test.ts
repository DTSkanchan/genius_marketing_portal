import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractPhoneServerError,
  findDefaultIndiaId,
  formatCountryOption,
  formatInternationalPhone,
  processPhoneInput,
  sortCountriesWithIndiaFirst,
  validateNationalPhone,
} from './phone.ts';

const sampleCountries = [
  { id: 3, name: 'United States', code: 'US', phoneCode: '+1' },
  { id: 2, name: 'United Arab Emirates', code: 'AE', phoneCode: '+971' },
  { id: 1, name: 'India', code: 'IN', phoneCode: '+91' },
  { id: 6, name: 'Australia', code: 'AU', phoneCode: '+61' },
];

test('sortCountriesWithIndiaFirst puts India first then alphabetical', () => {
  const sorted = sortCountriesWithIndiaFirst(sampleCountries);
  assert.deepEqual(sorted.map(c => c.name), [
    'India',
    'Australia',
    'United Arab Emirates',
    'United States',
  ]);
  assert.equal(findDefaultIndiaId(sorted), 1);
  assert.equal(formatCountryOption(sorted[0]), 'India (+91)');
});

test('processPhoneInput strips spaces and leading +, and extracts known dial codes on paste', () => {
  assert.deepEqual(processPhoneInput(' 98765 43210 ', sampleCountries, 1), {
    value: '9876543210',
    countryId: 1,
  });
  assert.deepEqual(processPhoneInput('+971 50 123 4567', sampleCountries, 1), {
    value: '501234567',
    countryId: 2,
  });
  assert.deepEqual(processPhoneInput('+91 98765-43210', sampleCountries, 2), {
    value: '98765-43210',
    countryId: 1,
  });
  assert.deepEqual(processPhoneInput('+999 12345678', sampleCountries, 1), {
    value: '99912345678',
    countryId: 1,
  });
});

test('validateNationalPhone enforces India 10-digit 6-9 and non-India 7-15 digit rules', () => {
  const india = sampleCountries.find(c => c.id === 1)!;
  const uae = sampleCountries.find(c => c.id === 2)!;

  assert.equal(validateNationalPhone('9876543210', india), null);
  assert.equal(validateNationalPhone('6000000001', india), null);
  assert.ok(validateNationalPhone('987654321', india)); // 9 digits
  assert.ok(validateNationalPhone('5876543210', india)); // starts with 5
  assert.ok(validateNationalPhone('+919876543210', india)); // + sign

  assert.equal(validateNationalPhone('501234567', uae), null); // 9 digits
  assert.equal(validateNationalPhone('1234567', uae), null); // 7 digits
  assert.ok(validateNationalPhone('123456', uae)); // 6 digits
  assert.ok(validateNationalPhone('1234567890123456', uae)); // 16 digits

  // Optional mode (Checkout)
  assert.equal(validateNationalPhone('', india, { optional: true }), null);
  assert.ok(validateNationalPhone('12345', india, { optional: true }));
});

test('extractPhoneServerError maps phone, mobile, and phoneCountryId 400 errors', () => {
  assert.equal(
    extractPhoneServerError({ data: { fields: { phoneCountryId: 'Country required' } } }),
    'Country required',
  );
  assert.equal(
    extractPhoneServerError({ data: { fields: { mobile: 'Invalid mobile' } } }),
    'Invalid mobile',
  );
  assert.equal(
    extractPhoneServerError({ data: { fields: { phone: 'Invalid phone' } } }),
    'Invalid phone',
  );
  assert.equal(extractPhoneServerError({ data: { fields: { email: 'Bad email' } } }), null);
});

test('formatInternationalPhone formats "+<code> <national>" consistently', () => {
  assert.equal(formatInternationalPhone('+91', '9876543210'), '+91 9876543210');
  assert.equal(formatInternationalPhone('971', '501234567'), '+971 501234567');
  assert.equal(formatInternationalPhone('+91', '+91 9876543210'), '+91 9876543210');
});
