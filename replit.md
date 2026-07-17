# GeniusPayHR Selling Website

Public marketing and lead-conversion site for GeniusPayHR (Indian HRMS/payroll SaaS): module showcase, pricing, demo booking, free trial signup, checkout with GST, chatbot lead capture, and visitor tracking — per the PRD in `attached_assets/`.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- Frontend: `artifacts/selling-website` (React + Vite + wouter, pages under `src/pages/`, chatbot + tracking under `src/components`/`src/hooks`)
- API contract: `lib/api-spec/openapi.yaml` (single source of truth)
- Backend routes: `artifacts/api-server/src/routes/{public,conversions}.ts`
- Mock Admin data (packages, modules, demo slots, coupons): `artifacts/api-server/src/lib/mockData.ts`

## Architecture decisions

- Prototype phase per PRD §9: all Admin-facing data is mocked in-memory in the api-server with payload shapes matching the Admin contract exactly, so the real API can be swapped in later with no payload changes. No database used.
- Mock trial OTP is `123456`; payment is simulated via `POST /orders/:id/pay` (no real Razorpay/Stripe keys).
- GST is 18%, computed server-side at order creation; prototype gross assumes a flat 100-employee count.
- Coupons: WELCOME10 (10%), GENIUS20 (20%), ANNUAL15 (15%).

## Product

Home, module showcase with persona filtering (HR/CFO/Compliance Officer), pricing with billing-cycle toggle, competitor compare, gated resources, Book a Demo (pick 2–3 real slots → Pending Confirmation), free trial with OTP + onboarding wizard, checkout with coupon/GST/invoice, contact form, persistent chatbot lead capture, page-view tracking.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
