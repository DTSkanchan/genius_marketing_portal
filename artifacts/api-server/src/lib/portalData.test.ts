import { test } from "node:test";
import assert from "node:assert/strict";
import { companies, portalUsers, invoices, seedDemoPortalAccount, publicUser } from "./portalData";

const demoEmail = "portal.demo.1791925716@example.com";

test("public demo is available immediately after module startup", () => {
  const user = [...portalUsers.values()].find(item => item.email === demoEmail);
  assert.ok(user);
  assert.equal(user.password, "PortalDemo@123");
  assert.equal(user.role, "company_admin");
  assert.ok(companies.has(user.companyId));
  assert.equal("password" in publicUser(user), false);
});

test("empty volatile stores recreate a complete, active demo account", () => {
  companies.clear();
  portalUsers.clear();
  invoices.clear();
  seedDemoPortalAccount();
  const user = [...portalUsers.values()].find(item => item.email === demoEmail);
  assert.ok(user);
  assert.equal(user.password, "PortalDemo@123");
  const company = companies.get(user.companyId);
  assert.ok(company);
  assert.ok(Date.parse(company.endDate) > Date.now());
  assert.ok([...invoices.values()].some(invoice => invoice.companyId === company.companyId));
});

test("seeding is idempotent and does not erase existing prototype accounts", () => {
  const demo = [...portalUsers.values()].find(item => item.email === demoEmail)!;
  const other = { ...demo, userId: "usr-other-test", email: "other@example.com" };
  portalUsers.set(other.userId, other);
  const sizes = [companies.size, portalUsers.size, invoices.size];
  seedDemoPortalAccount();
  seedDemoPortalAccount();
  assert.deepEqual([companies.size, portalUsers.size, invoices.size], sizes);
  assert.equal(portalUsers.get(other.userId), other);
});
