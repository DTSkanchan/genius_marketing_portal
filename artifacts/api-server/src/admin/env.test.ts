import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { createAdminAdapter, resolveAdminConfig } from "./index";
import { createGateway } from "../routes/gateway";

test("a) APP_ENV unset uses legacy variables as before", () => {
  assert.deepEqual(resolveAdminConfig({}), { env: "legacy", mode: "mock" });
  assert.deepEqual(
    resolveAdminConfig({
      ADMIN_MODE: "real",
      ADMIN_BASE_URL: "https://legacy.example/api/WebsiteCustomerPortal",
      ADMIN_API_KEY: "legacy-key",
      ADMIN_BASE_URL_DEV: "https://dev.example/api/WebsiteCustomerPortal",
      ADMIN_API_KEY_DEV: "dev-key",
    }),
    {
      env: "legacy",
      mode: "real",
      baseUrl: "https://legacy.example/api/WebsiteCustomerPortal",
      apiKey: "legacy-key",
    },
  );
});

test("b) APP_ENV=dev with ADMIN_MODE=mock starts with no Admin secrets", () => {
  assert.deepEqual(resolveAdminConfig({ APP_ENV: "dev", ADMIN_MODE: "mock" }), {
    env: "dev",
    mode: "mock",
  });
  assert.deepEqual(resolveAdminConfig({ APP_ENV: "DEV" }), {
    env: "dev",
    mode: "mock",
  });
  const adapter = createAdminAdapter({ APP_ENV: "dev", ADMIN_MODE: "mock" });
  assert.equal(adapter.mode, "mock");
  assert.equal(adapter.env, "dev");
});

test("c) APP_ENV=uat with _UAT secrets uses only _UAT and ignores _DEV and _PROD", () => {
  const resolved = resolveAdminConfig({
    APP_ENV: "UAT",
    ADMIN_BASE_URL_DEV: "https://dev.example/api/WebsiteCustomerPortal",
    ADMIN_API_KEY_DEV: "dev-secret",
    ADMIN_BASE_URL_UAT: "https://uat.example/api/WebsiteCustomerPortal",
    ADMIN_API_KEY_UAT: "uat-secret",
    ADMIN_BASE_URL_PROD: "https://prod.example/api/WebsiteCustomerPortal",
    ADMIN_API_KEY_PROD: "prod-secret",
  });
  assert.deepEqual(resolved, {
    env: "uat",
    mode: "real",
    baseUrl: "https://uat.example/api/WebsiteCustomerPortal",
    apiKey: "uat-secret",
  });
});

test("d) APP_ENV=uat with missing key fails closed naming ADMIN_API_KEY_UAT without leaking values", () => {
  const secretUrl = "https://uat-secret-host.example/api/WebsiteCustomerPortal";
  assert.throws(
    () => resolveAdminConfig({ APP_ENV: "uat", ADMIN_BASE_URL_UAT: secretUrl }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /ADMIN_API_KEY_UAT/);
      assert.equal(err.message.includes(secretUrl), false);
      return true;
    },
  );

  // Also verify dev+real and prod fail closed naming the missing secret
  assert.throws(
    () => resolveAdminConfig({ APP_ENV: "dev", ADMIN_MODE: "real", ADMIN_API_KEY_DEV: "dev-key" }),
    (err: unknown) => err instanceof Error && /ADMIN_BASE_URL_DEV/.test(err.message) && !err.message.includes("dev-key"),
  );
  assert.throws(
    () => resolveAdminConfig({ APP_ENV: "prod", ADMIN_BASE_URL_PROD: "https://prod.example" }),
    (err: unknown) => err instanceof Error && /ADMIN_API_KEY_PROD/.test(err.message) && !err.message.includes("prod.example"),
  );
});

test("e) APP_ENV=prod or uat with ADMIN_MODE=mock refuses to start", () => {
  assert.throws(
    () => resolveAdminConfig({
      APP_ENV: "prod",
      ADMIN_MODE: "mock",
      ADMIN_BASE_URL_PROD: "https://prod.example/api/WebsiteCustomerPortal",
      ADMIN_API_KEY_PROD: "prod-key",
    }),
    /ADMIN_MODE=mock is not allowed when APP_ENV=prod/,
  );
  assert.throws(
    () => resolveAdminConfig({
      APP_ENV: "uat",
      ADMIN_MODE: "mock",
      ADMIN_BASE_URL_UAT: "https://uat.example/api/WebsiteCustomerPortal",
      ADMIN_API_KEY_UAT: "uat-key",
    }),
    /ADMIN_MODE=mock is not allowed when APP_ENV=uat/,
  );
});

test("f) APP_ENV=staging (unknown) refuses to start", () => {
  assert.throws(
    () => resolveAdminConfig({ APP_ENV: "staging" }),
    /Invalid APP_ENV/,
  );
});

test("g) /api/health returns env, mode, and adminReachable with no URL, key, or host", async () => {
  const secretHost = "uat-private-admin.example";
  const secretKey = "super-secret-uat-key-999";
  const devAdapter = createAdminAdapter({ APP_ENV: "dev", ADMIN_MODE: "mock" });
  const legacyAdapter = createAdminAdapter({});
  const uatAdapter = Object.assign(
    {
      mode: "real" as const,
      async request<T>() {
        return { data: { status: "ok" } as T, status: 200, requestId: "req-health-1" };
      },
    },
    { env: "uat" as const },
  );

  const app = express();
  app.use("/dev", createGateway(devAdapter));
  app.use("/legacy", createGateway(legacyAdapter));
  app.use("/uat", createGateway(uatAdapter));

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = (server.address() as AddressInfo).port;
  try {
    for (const [prefix, expected] of [
      ["/dev", { env: "dev", mode: "mock", adminReachable: null }],
      ["/legacy", { env: "legacy", mode: "mock", adminReachable: null }],
      ["/uat", { env: "uat", mode: "real", adminReachable: true }],
    ] as const) {
      const res = await fetch(`http://127.0.0.1:${port}${prefix}/health`);
      const text = await res.text();
      assert.equal(res.status, 200);
      assert.deepEqual(JSON.parse(text), expected);
      assert.equal(text.includes(secretHost), false);
      assert.equal(text.includes(secretKey), false);
      assert.equal(/https?:\/\//i.test(text), false);
      assert.deepEqual(Object.keys(JSON.parse(text)).sort(), ["adminReachable", "env", "mode"]);
    }
  } finally {
    server.close();
  }
});
