import * as schemas from "@workspace/api-zod";
import type { AdminError } from "@workspace/api-zod";

export type Method = "GET" | "POST";
export interface CallOptions {
  body?: unknown;
  accessToken?: string;
  idempotencyKey?: string;
  retry?: boolean;
}
export interface AdminReply<T> { data: T; requestId: string; status: number }
export interface AdminAdapter {
  readonly mode: "mock" | "real";
  request<T>(method: Method, path: string, options?: CallOptions): Promise<AdminReply<T>>;
}
export class AdminFault extends Error {
  constructor(
    public status: number, public code: AdminError["code"], message: string,
    public fields: Record<string, string> = {}, public requestId?: string,
    public retryAfter?: string,
  ) { super(message); }
}
export function invalid(field: string, message: string): never {
  throw new AdminFault(400, "VALIDATION", message, { [field]: message });
}
export function missing(): never { throw new AdminFault(404, "NOT_FOUND", "The requested record was not found."); }

type Parser = { parse: (data: unknown) => unknown; safeParse: (data: unknown) => {
  success: boolean; data?: unknown; error?: { issues: { path: PropertyKey[]; message: string }[] };
} };
const endpoints: [Method, RegExp, Parser | undefined, Parser][] = [
  ["GET", /^\/public\/packages$/, undefined, schemas.AdminPackagesResponse],
  ["GET", /^\/public\/modules$/, undefined, schemas.AdminModulesResponse],
  ["GET", /^\/public\/demo-availability$/, undefined, schemas.AdminDemoAvailabilityResponse],
  ["POST", /^\/public\/coupons\/validate$/, schemas.AdminCouponBody, schemas.AdminCouponResponse],
  ["GET", /^\/public\/lookups$/, undefined, schemas.AdminLookupsResponse],
  ["GET", /^\/public\/lookups\/states$/, undefined, schemas.AdminStatesResponse],
  ["GET", /^\/public\/lookups\/cities$/, undefined, schemas.AdminCitiesResponse],
  ["POST", /^\/public\/newsletter-subscribe$/, schemas.SubscribeNewsletterBody, schemas.SubscribeNewsletterResponse],
  ["POST", /^\/public\/newsletter-unsubscribe$/, schemas.UnsubscribeNewsletterBody, schemas.UnsubscribeNewsletterResponse],
  ["POST", /^\/leads$/, schemas.AdminLeadBody, schemas.AdminLeadResponse],
  ["POST", /^\/demo-requests$/, schemas.AdminDemoBody, schemas.AdminDemoResponse],
  ["POST", /^\/trial-requests$/, schemas.AdminTrialBody, schemas.AdminTrialResponse],
  ["POST", /^\/trial-requests\/verify-otp$/, schemas.AdminOtpBody, schemas.AdminOtpResponse],
  ["POST", /^\/trial-requests\/[^/]+\/resend-otp$/, undefined, schemas.AdminResendOtpResponse],
  ["POST", /^\/orders$/, schemas.AdminCreateOrderBody, schemas.AdminCreateOrderResponse],
  ["POST", /^\/orders\/[^/]+\/payment\/verify$/, schemas.AdminVerifyPaymentBody, schemas.AdminVerifyPaymentResponse],
  ["GET", /^\/orders\/[^/]+$/, undefined, schemas.AdminOrderStatusResponse],
  ["POST", /^\/portal\/login$/, schemas.AdminLoginBody, schemas.AdminLoginResponse],
  ["POST", /^\/portal\/refresh-token$/, schemas.AdminRefreshBody, schemas.AdminRefreshResponse],
  ["POST", /^\/portal\/logout$/, schemas.AdminLogoutBody, schemas.AdminLogoutResponse],
  ["GET", /^\/portal\/me$/, undefined, schemas.AdminMeResponse],
  ["GET", /^\/portal\/invoices$/, undefined, schemas.AdminInvoicesResponse],
  ["GET", /^\/portal\/invoices\/[^/]+\/pdf$/, undefined, schemas.AdminReceiptResponse],
  ["GET", /^\/portal\/subscription$/, undefined, schemas.AdminSubscriptionResponse],
  ["GET", /^\/portal\/hrms-status$/, undefined, schemas.AdminHrmsResponse],
  ["POST", /^\/portal\/subscription\/renew$/, undefined, schemas.AdminRenewResponse],
  ["GET", /^\/portal\/users$/, undefined, schemas.AdminUsersResponse],
  ["POST", /^\/portal\/users\/invite$/, schemas.AdminInviteBody, schemas.AdminInviteResponse],
  ["POST", /^\/track\/events$/, schemas.AdminTrackBody, schemas.AdminTrackResponse],
  ["GET", /^\/healthz$/, undefined, schemas.AdminHealthResponse],
];
export function contract(method: Method, path: string) {
  const endpoint = endpoints.find(([m, re]) => m === method && re.test(path.split("?")[0]));
  if (!endpoint) missing();
  return { input: endpoint[2], output: endpoint[3] };
}
export function validateInput(parser: Parser | undefined, value: unknown): unknown {
  if (!parser) return undefined;
  const parsed = parser.safeParse(value);
  if (!parsed.success) {
    const fields = Object.fromEntries((parsed.error?.issues ?? []).map(i => [
      i.path.join(".") || "body", "Invalid or missing value.",
    ]));
    throw new AdminFault(400, "VALIDATION", "Check the highlighted fields.", fields);
  }
  wholeNumbers(parsed.data);
  return parsed.data;
}
// Orval's Zod 3 generator emits number() for OpenAPI integer. Enforce the
// contract's integer semantics at the adapter boundary as well.
export function wholeNumbers(value: unknown, field = ""): void {
  if (typeof value === "number" && field.split(".").at(-1) !== "discountPercent" && !Number.isSafeInteger(value)) {
    invalid(field || "body", "Use a whole number within the supported range.");
  }
  if (Array.isArray(value)) value.forEach((v, i) => wholeNumbers(v, field ? `${field}.${i}` : String(i)));
  else if (value && typeof value === "object") for (const [key, child] of Object.entries(value)) wholeNumbers(child, field ? `${field}.${key}` : key);
}
export const isPortalCall = (path: string) => path.startsWith("/portal/") &&
  !["/portal/login", "/portal/refresh-token", "/portal/logout"].includes(path.split("?")[0]);
