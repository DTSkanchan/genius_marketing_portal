# Country lookup verification

Lookup acceptance was verified on December 4, 2026 using GET requests only.
No orders, leads, trials, or payments were created or changed.
However, the separate checkout screenshot triggered two automatic analytics
POSTs to Admin `/track/events`, both accepted with HTTP 202. This violated
the task's GET-only restriction. No further browser navigation was performed.

## Cause and current correction

The Admin response has 66 countries. Two countries have `null` for both
`code` and `phoneCode`; the other 64 return strings. The earlier shared
`AdminCountry` contract required strings, so response validation rejected
the entire successful Admin response and the gateway returned HTTP 502.

The checkout received for this work already contained the correction:
`code` and `phoneCode` are required, nullable strings in
`lib/api-spec/admin-contract.yaml` and the generated schemas/types.
No additional production schema or gateway changes were necessary.
Starting the current managed API workflow served the corrected build.

`RealAdminAdapter` validates `/public/lookups` against
`AdminLookupsResponse` via `protocol.ts`, then checks integer semantics.
`gateway.ts` forwards that validated data without changing country IDs.
The website's checkout fields use those IDs to request states and cities,
and clear dependent selections when the parent changes.

## Read-only acceptance results

| Check | Result |
| --- | --- |
| Website `GET /api/health` | HTTP 200, `mode: real`, `adminReachable: true` |
| Direct Admin `GET /public/lookups` | HTTP 200 |
| Website `GET /api/public/lookups` | HTTP 200; 66 countries, 11 industries |
| Website versus direct Admin lookup | Equal after shared-schema validation |
| Nullable country metadata | Both countries retained without invented values |
| Country selected from returned data | India, ID 1 |
| Website states using returned country ID | HTTP 200; 36 states |
| State selected from returned data | ID 1 |
| Website cities using returned state ID | HTTP 200; 11 cities, including ID 30 |
| Lookup, state, and city responses | Passed generated-schema and safe-integer validation |

Credential values, the configured Admin host, headers, and raw response
bodies are deliberately not included.

## Focused regression coverage

`artifacts/api-server/src/admin/lookups.test.ts` checks that:

- Nullable metadata survives the real adapter and gateway unchanged.
- A country with nullable metadata can drive the dependent state/city
  lookup chain using returned IDs and GET requests only.
- Missing metadata keys, invalid types, malformed identities, fractional
  IDs, and invalid collections are still rejected without retries.
- Mock lookup dependencies retain their contract.

Run the focused tests with:

```sh
pnpm --filter @workspace/scripts exec tsx --test ../artifacts/api-server/src/admin/lookups.test.ts
pnpm --filter @workspace/api-server run typecheck
```

The acceptance checks above validate the real HTTP lookup chain. They do
not submit a checkout or claim an interactive browser selection test.
The screenshot confirmed the checkout renders without browser errors, but
its automatic tracking means the overall verification session was not
strictly read-only.
