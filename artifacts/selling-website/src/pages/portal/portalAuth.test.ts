import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarDate, formatDate, formatDateTime, loginMessage, retryAfterSeconds } from './portalAuth';

test('S3 login messages do not enumerate accounts, but explain lockout and permissions', () => {
  for (const message of ['Unknown account', 'Wrong password', 'Invited user cannot sign in', 'Company deleted']) {
    assert.equal(loginMessage({ status: 401, data: { error: message } }), 'Incorrect email or password.');
  }
  assert.equal(loginMessage({ status: 401, data: { error: 'Account temporarily locked' } }), 'Too many attempts. Try again in 15 minutes.');
  assert.match(loginMessage({ status: 403 }), /permission.*Company Admin/);
});
test('S3 Retry-After accepts seconds or HTTP dates; invoice dates use IST and calendar dates stay unchanged', () => {
  assert.equal(retryAfterSeconds({ headers: new Headers({ 'Retry-After': '7' }) }), 7);
  const seconds = retryAfterSeconds({ headers: new Headers({ 'Retry-After': new Date(Date.now() + 10_000).toUTCString() }) });
  assert.ok(seconds >= 9 && seconds <= 10);
  assert.match(formatDate('2026-12-03T20:00:00Z'), /04.*Dec.*2026/);
  assert.match(formatDateTime('2026-12-03T20:00:00Z'), /04.*Dec.*2026.*01:30.*am/i);
  assert.match(calendarDate('2026-12-03T05:30:00+05:30'), /03.*Dec.*2026/);
  assert.equal(calendarDate(null), 'Not available');
});
