# Admin workflow configuration verification

Initial investigation: December 4, 2026, approximately 08:25–08:28 UTC. Subsequent read-only verification below supersedes the initial upstream-outage results.

**Country lookup follow-up:** The countries exception described below is now
resolved in the current development build. See
[country lookup verification](country-lookup-verification.md) for the nullable
metadata cause and successful GET-only country → state → city acceptance results.
The remaining sections preserve the earlier investigation as historical evidence.

## Outcome

**Configuration refresh finalized at the user's request, with one explicit unresolved exception.** Both existing workflows were fully stopped and restarted through workflow controls. Their new serving processes have the intended configuration. After the user restored Admin connectivity, real health, packages, pricing, states, and cities passed. The website's aggregate countries lookup still returns HTTP 502, although the direct Admin lookup returns countries successfully. This is not an all-checks-passed result; the countries endpoint needs separate investigation.

## Final read-only verification

These are the completed follow-up checks after the user reported that Admin and its tunnel were restored. No files or application code were changed during those checks. This finalization updates only this report; it does not rerun workflows or deploy.

| Check | Result | Evidence |
| --- | --- | --- |
| `GET /api/health` | **Pass** | HTTP 200: `{"mode":"real","adminReachable":true}` through the current `.replit.dev` task preview and localhost:8080. |
| Package 25 | **Pass** | Packages endpoint HTTP 200: `Essential HR`, four pricing tiers. Tier 20 covers 1–50 users and has quarterly price 14,247. |
| Package 26 | **Pass** | Packages endpoint HTTP 200: `Professional HR`, four pricing tiers; not `Mock HR Plus`. |
| Essential HR, 10 employees, quarterly | **Pass** | Imported the existing pricing function and called `estimate(pkg, 10, 1)` with the live package 25 response: gross/net 14,247; discount 0; GST 2,564; total 16,811. No order was created. Source packages request HTTP 200; calculation ran locally, without a write endpoint. |
| Countries through website API | **Fail** | `GET /api/public/lookups`: HTTP 502. |
| Countries directly from Admin | **Pass** | Authenticated read-only `GET /public/lookups`: HTTP 200, 66 countries; selected returned country India, ID 1. No credentials were printed. |
| States through website API | **Pass** | `GET /api/public/lookups/states?countryId=1`: HTTP 200, 36 states. Maharashtra, ID 15, was selected from the actual Admin states response, also HTTP 200. |
| Cities through website API | **Pass** | `GET /api/public/lookups/cities?stateId=15`: HTTP 200, 11 cities, including Mumbai (1), Pune (2), and Nagpur (3). Direct Admin dependent cities request also returned HTTP 200. |

The supplied `.repl.co` preview address redirected unauthenticated requests to sign-in. Verification used the same task workspace's `.replit.dev` preview recorded below. No authentication bypass was attempted.

The initial outage findings below remain as historical evidence, not current health results. No new process/environment inspection was needed after the passing checks, and no secrets were printed.

## Scope of changes

No conflicting configuration was found. No application source, configuration, credentials, pricing logic, tests, or dependencies were edited. This report is the only added file. The existing API workflow's normal startup ran its existing build command; generated output was not edited or committed. No deployment was performed.

## Source-by-source trace

| Source | Evidence |
| --- | --- |
| Saved API workflow command | `pnpm --filter @workspace/api-server run dev`; no Admin assignment. |
| Saved website workflow command | `pnpm --filter @workspace/selling-website run dev`; no Admin assignment. |
| Artifact service configuration | API development command matches the saved workflow; no Admin override. Website service environment specifies only `PORT=24488` and `BASE_PATH=/`; no Admin override. |
| Additional opaque workflow environment | **Inaccessible:** supported workflow list/status controls expose commands and ports, but do not expose a separate saved environment map. No claim is made that an inaccessible map was inspected. |
| `.replit` environment sections | Shared `ADMIN_MODE=real`; no development or production override in this file. Already correct and left unchanged. |
| Environment configuration inspection | Development configuration inspection includes shared `ADMIN_MODE=real`. Shared-only inspection independently confirms it. |
| Environment files | No `.env` or `.env.*` files found in the project scan. Dependency, Git, local tooling, cache, and package-manager directories were excluded; their contents were not inspected as application environment sources. |
| Secrets metadata | Development inspection confirms `ADMIN_API_KEY` and `ADMIN_BASE_URL` exist; no `ADMIN_MODE` secret exists. Secret values were not returned by this inspection. |
| Fresh shell | `ADMIN_MODE=real`; API key length 58, recognized prefix `wcp_local_`; base matches expected exactly, without trailing slash. |
| Initial active API process | PID 851, port 8080: real mode, key length 58, recognized prefix `wcp_local_`, exact expected base. The earlier PID 5626/mock baseline was no longer the active state in this workspace. |
| Initial active website process | PID 465, port 24488: same intended Admin metadata. |
| Initial process ancestry | API and website ancestry contained no `ADMIN_MODE=` or `ADMIN_API_KEY=` command-line assignment. Commands and package scripts contain no conflicting Admin override. |

Expected base, verified by equality rather than dumping process environment:

`https://holdings-car-secondary-former.trycloudflare.com/api/WebsiteCustomerPortal`

Only key length and the recognized fixed prefix were emitted. No credential values or arbitrary fragments were printed or saved.

## Exact changes and restart evidence

1. No saved configuration needed correction; shared real mode was preserved.
2. Stopped `artifacts/api-server: API Server` and `artifacts/selling-website: web` using workflow controls.
3. Confirmed both old PIDs 851 and 465 disappeared and ports 8080 and 24488 stopped accepting connections.
4. Started both existing workflows using workflow restart controls, without configuring replacement servers.
5. Confirmed clean server startup in workflow logs.

| Serving process | New identity | Verified effective configuration |
| --- | --- | --- |
| API | PID 1185, started 08:26:07 UTC, owns listening port 8080 | `ADMIN_MODE=real`; API key length 58; prefix `wcp_local_`; expected base matches exactly; no trailing slash |
| Website | PID 1251, started 08:26:09 UTC, owns listening port 24488 | `ADMIN_MODE=real`; API key length 58; prefix `wcp_local_`; expected base matches exactly; no trailing slash |

## Initial read-only verification during upstream outage

All network requests made for verification were GET requests. No order, lead, trial, payment, event, login, coupon, or other write request was made.

| Check | Result | HTTP status and evidence |
| --- | --- | --- |
| Local API configuration | **Pass** | `GET http://127.0.0.1:8080/api/health`: HTTP 200, `mode=real`. |
| Current task preview configuration | **Pass** | `GET /api/health`: HTTP 200, `mode=real`. |
| Admin reachability | **Fail** | Both health responses return `adminReachable=false`, not the required `true`. Direct authenticated GET to upstream `/healthz` returns HTTP 502. |
| Packages 25 and 26 have pricing tiers; 26 is not Mock HR Plus | **Blocked** | Preview `GET /api/public/packages`: HTTP 502, `SERVER_ERROR`. Direct upstream `GET /public/packages`: HTTP 502. No real package response was available. |
| Essential HR, 10 employees, quarterly: subtotal 14,247, GST 2,564, total 16,811 | **Blocked** | Package request HTTP 502. Existing `estimate` function was imported directly without modification, but not called with invented or mock tiers. Expected arithmetic is not reported as live-data verification. |
| Countries | **Blocked** | Preview `GET /api/public/lookups`: HTTP 502, `SERVER_ERROR`. Direct upstream `/public/lookups`: HTTP 502. |
| Dependent states | **Blocked** | HTTP status: not requested. Country lookup returned 502, so no actual country identifier was available to select. |
| Dependent cities | **Blocked** | HTTP status: not requested. No states response or actual state identifier was available. |

## Preview routing

Current task preview:

`https://1a0ae413-6bfd-437c-8caa-8f0d203762ca-00-65phprcdb3fi-pqb1xx3t.sisko.replit.dev`

Its `/api/health` returned JSON with request ID `ad870bf4-2231-485e-b70e-523611d56616`. That same request ID appears in the API workflow log attributed to PID 1185. Combined with PID 1185 owning listening port 8080 and the artifact service routing `/api` there, this ties the current preview request to the actual restarted API process, rather than relying only on matching response bodies. A browser snapshot through the local preview proxy independently showed real mode and unreachable Admin.

The supplied earlier preview URL:

`https://1a0ae413-6bfd-437c-8caa-8f0d203762ca-00-65phprcdb3fi.sisko.replit.dev/api/health`

returned HTTP 200 with `text/html`, not health JSON, and no request ID. **Blocked:** its actual serving target cannot be identified from this task workspace. It is not established to be a deployment or this workspace's API. Restarting this task's workflows does not prove that another target was restarted.

For this task workspace, the correct controls are the existing API and website workflows named above. If the earlier URL belongs to the main workspace, open that workspace and restart its existing managed API and website workflows there. If it belongs to a published deployment, identify that deployment and obtain separate approval for any production action. No production restart or deployment was attempted.

## Initial next action, subsequently superseded

At the initial investigation, the next action was to restore Admin connectivity. The user subsequently reported restoration, and the final verification above was performed. The remaining action is separate investigation of the website aggregate countries endpoint returning HTTP 502 despite direct Admin returning HTTP 200. No cause is asserted without investigation. The user then requested that this configuration-refresh task be completed and applied with its reported limitation.
