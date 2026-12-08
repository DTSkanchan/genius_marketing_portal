import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasPackageTrial,
  modulesForPackage,
  packagePrimaryCta,
  partitionPackageModules,
} from './package-modules.ts';

const sampleModules = [
  { id: 2, name: 'Settings', icon: null, description: null, packageIds: [25, 26] },
  { id: 3, name: 'Recruitment', icon: null, description: null, packageIds: [26] },
  { id: 4, name: 'Leave & Attendance', icon: null, description: null, packageIds: [25, 26] },
  { id: 5, name: 'Employee', icon: null, description: null, packageIds: [25, 26] },
  { id: 6, name: 'Performance & Appraisal', icon: null, description: null, packageIds: [26] },
  { id: 7, name: 'Self Service', icon: null, description: null, packageIds: [25, 26] },
  { id: 44, name: 'Payroll', icon: null, description: null, packageIds: [25, 26] },
  { id: 60, name: 'Income Tax', icon: null, description: null, packageIds: [25, 26] },
  { id: 91, name: 'Report', icon: null, description: null, packageIds: [25, 26] },
];

test('modulesForPackage preserves A2 sort order and returns empty when no modules match', () => {
  assert.deepEqual(
    modulesForPackage(sampleModules, 25).map(m => m.name),
    ['Settings', 'Leave & Attendance', 'Employee', 'Self Service', 'Payroll', 'Income Tax', 'Report'],
  );
  assert.equal(modulesForPackage(sampleModules, 26).length, 9);
  assert.deepEqual(modulesForPackage(sampleModules, 999), []);
});

test('partitionPackageModules shows at most 5 and computes hiddenCount N accurately', () => {
  const pkg25 = modulesForPackage(sampleModules, 25);
  const collapsed = partitionPackageModules(pkg25, false);
  assert.equal(collapsed.visible.length, 5);
  assert.equal(collapsed.hiddenCount, 2);
  assert.equal(collapsed.hasMore, true);

  const expanded = partitionPackageModules(pkg25, true);
  assert.equal(expanded.visible.length, 7);
  assert.equal(expanded.hiddenCount, 2);
  assert.equal(expanded.hasMore, true);

  const short = partitionPackageModules(pkg25.slice(0, 5), false);
  assert.equal(short.visible.length, 5);
  assert.equal(short.hiddenCount, 0);
  assert.equal(short.hasMore, false);
});

test('hasPackageTrial and packagePrimaryCta enforce trial, buy, and custom rules', () => {
  assert.equal(hasPackageTrial({ isFreeTrial: true, trialDays: 14 }), true);
  assert.equal(hasPackageTrial({ isFreeTrial: true, trialDays: 0 }), false);
  assert.equal(hasPackageTrial({ isFreeTrial: false, trialDays: 14 }), false);
  assert.equal(hasPackageTrial({ isFreeTrial: false, trialDays: 0 }), false);

  assert.deepEqual(
    packagePrimaryCta({ id: 25, isCustom: false, isFreeTrial: true, trialDays: 14 }, '/checkout?packageId=25'),
    { kind: 'trial', label: 'Start trial', href: '/trial' },
  );
  assert.deepEqual(
    packagePrimaryCta({ id: 26, isCustom: false, isFreeTrial: false, trialDays: 0 }, '/checkout?packageId=26'),
    { kind: 'buy', label: 'Buy now', href: '/checkout?packageId=26' },
  );
  assert.deepEqual(
    packagePrimaryCta({ id: 27, isCustom: true, isFreeTrial: false, trialDays: 0 }, '/checkout?packageId=27'),
    { kind: 'custom', label: 'Contact sales', href: '/contact?packageId=27' },
  );
});
