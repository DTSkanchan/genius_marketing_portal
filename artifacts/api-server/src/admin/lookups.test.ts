import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { AdminLookupsResponse, GetFormLookupsResponse, AdminStatesResponse, AdminCitiesResponse } from "@workspace/api-zod";
import { RealAdminAdapter } from "./real";
import { MockAdminAdapter } from "./mock";
import { AdminFault } from "./protocol";
import { createGateway } from "../routes/gateway";

const fixture = () => ({
  industries: [{ id: 1, name: "IT Services" }],
  countries: [
    { id: 1, name: "India", code: "IN", phoneCode: "+91" },
    { id: 2, name: "United Arab Emirates", code: null, phoneCode: "+971" },
  ],
});
const adapter = (body: unknown) => new RealAdminAdapter({
  baseUrl: "https://admin.example.test/api/WebsiteCustomerPortal", apiKey: "fixture-key",
  fetch: async () => Response.json(body),
});

test("real lookups: required nullable country metadata survives adapter and gateway unchanged", async () => {
  const body = fixture();
  const real = adapter(body);
  assert.deepEqual((await real.request("GET", "/public/lookups")).data, body);
  const app = express();
  app.use("/api", createGateway(real));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/public/lookups`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), body);
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

test("real lookup gateway: returned country and state IDs drive dependent GET requests", async () => {
  const lookups = fixture();
  const country = lookups.countries[1]; // Nullable metadata must not prevent selecting this country.
  const states = [{ id: 713, name: "Returned state" }];
  const cities = [{ id: 9417, name: "Returned city" }];
  const paths: string[] = [];
  const responses = new Map<string, unknown>([
    ["/public/lookups", lookups],
    [`/public/lookups/states?countryId=${country.id}`, states],
    [`/public/lookups/cities?stateId=${states[0].id}`, cities],
  ]);
  const real = new RealAdminAdapter({
    baseUrl: "https://admin.example.test/api/WebsiteCustomerPortal", apiKey: "fixture-key",
    fetch: async (input, init) => {
      assert.equal(init?.method, "GET");
      assert.equal(init?.body, undefined);
      const url = new URL(String(input));
      const path = url.pathname.replace("/api/WebsiteCustomerPortal", "") + url.search;
      assert.ok(responses.has(path), "Only the expected read-only lookup paths may be called");
      paths.push(path);
      return Response.json(responses.get(path));
    },
  });
  const app = express();
  app.use("/api", createGateway(real));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/public/lookups`;
  try {
    const response = await fetch(base);
    assert.equal(response.status, 200);
    const returnedLookups = AdminLookupsResponse.parse(await response.json());
    const returnedCountry = returnedLookups.countries.find(row => row.id === country.id);
    assert.ok(returnedCountry);
    assert.equal(returnedCountry.code, null);
    assert.equal(returnedCountry.phoneCode, "+971");
    const stateResponse = await fetch(`${base}/states?countryId=${returnedCountry.id}`);
    assert.equal(stateResponse.status, 200);
    const returnedStates = AdminStatesResponse.parse(await stateResponse.json());
    assert.deepEqual(returnedStates, states);
    const cityResponse = await fetch(`${base}/cities?stateId=${returnedStates[0].id}`);
    assert.equal(cityResponse.status, 200);
    assert.deepEqual(AdminCitiesResponse.parse(await cityResponse.json()), cities);
    assert.deepEqual(paths, [...responses.keys()]);
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

test("real lookups: missing keys, wrong types and malformed industry/country identity still fail closed without retries", async () => {
  const changes = [
    (b: any) => { delete b.countries[1].code; },
    (b: any) => { delete b.countries[1].phoneCode; },
    (b: any) => { b.countries[1].phoneCode = null; },
    (b: any) => { b.countries[1].phoneCode = ""; },
    (b: any) => { b.countries[1].code = 44; },
    (b: any) => { b.countries[1].phoneCode = 44; },
    (b: any) => { b.countries[1].id = null; },
    (b: any) => { b.countries[1].id = 1.5; },
    (b: any) => { b.countries[1].name = null; },
    (b: any) => { b.industries[0].name = null; },
    (b: any) => { b.industries = null; },
    (b: any) => { b.countries = null; },
  ];
  for (const change of changes) {
    const body = fixture(); change(body);
    let calls = 0;
    const real = new RealAdminAdapter({
      baseUrl: "https://admin.example.test/api/WebsiteCustomerPortal", apiKey: "fixture-key",
      fetch: async () => { calls++; return Response.json(body); },
    });
    await assert.rejects(real.request("GET", "/public/lookups"), error => error instanceof AdminFault && error.status === 502);
    assert.equal(calls, 1);
  }
});

test("mock countries response requires non-null phoneCode and omits ids 65 and 66", async () => {
  const result = await new MockAdminAdapter().request("GET", "/public/lookups");
  for (const schema of [AdminLookupsResponse, GetFormLookupsResponse]) {
    const parsed = schema.parse(result.data);
    assert.equal(parsed.countries.some(row => row.id === 65 || row.id === 66), false);
    assert.ok(parsed.countries.every(row => typeof row.phoneCode === "string" && row.phoneCode.length > 0));
    assert.deepEqual(parsed.countries.find(row => row.id === 1), { id: 1, name: "India", code: "IN", phoneCode: "+91" });
  }
});

test("mock lookups: countries and dependent states/cities retain their contract", async () => {
  const mock = new MockAdminAdapter();
  const result = await mock.request<ReturnType<typeof fixture>>("GET", "/public/lookups");
  const india = result.data.countries.find(country => country.code === "IN")!;
  assert.ok(india);
  const states = await mock.request<{ id: number; name: string }[]>("GET", `/public/lookups/states?countryId=${india.id}`);
  assert.ok(states.data.length > 0);
  const cities = await mock.request<{ id: number; name: string }[]>("GET", `/public/lookups/cities?stateId=${states.data[0].id}`);
  assert.ok(cities.data.length > 0);
});
