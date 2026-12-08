import { randomUUID } from "node:crypto";
import { logger } from "../lib/logger";
import { AdminFault, contract, isPortalCall, validateInput, wholeNumbers, type AdminAdapter, type AdminReply, type CallOptions, type Method } from "./protocol";
import type { AdminError } from "@workspace/api-zod";

const codes = new Set(["VALIDATION", "NOT_PURCHASABLE", "OTP_INVALID", "OTP_EXPIRED", "PAYMENT_INVALID",
  "UNAUTHORIZED", "AUTH_FAILED", "FORBIDDEN", "NOT_FOUND", "EMAIL_EXISTS", "SLOT_TAKEN", "RATE_LIMIT", "SERVER_ERROR"]);

// Lookup diagnostics contain only counts/types, never values, headers or the configured host.
function lookupShape(value: unknown) {
  const record = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return Object.fromEntries(["industries", "countries"].map(key => {
    const rows = record[key];
    if (!Array.isArray(rows)) return [key, { type: rows === null ? "null" : typeof rows }];
    const fields = key === "industries" ? ["id", "name"] : ["id", "name", "code", "phoneCode"];
    return [key, { count: rows.length, fieldTypes: Object.fromEntries(fields.map(field => {
      const counts: Record<string, number> = {};
      for (const row of rows) {
        const item = row && typeof row === "object" ? row[field] : undefined;
        const type = item === null ? "null" : typeof item;
        counts[type] = (counts[type] ?? 0) + 1;
      }
      return [field, counts];
    })) }];
  }));
}

export class RealAdminAdapter implements AdminAdapter {
  readonly mode = "real" as const;
  constructor(private config: { baseUrl: string; apiKey: string; timeoutMs?: number; fetch?: typeof fetch }) {}

  async request<T>(method: Method, path: string, options: CallOptions = {}): Promise<AdminReply<T>> {
    const spec = contract(method, path);
    const body = validateInput(spec.input, options.body);
    const bodyFields = body && typeof body === "object" ? body as Record<string, unknown> : {};
    const sensitive = [this.config.apiKey, options.accessToken, bodyFields.password, bodyFields.refreshToken]
      .filter((v): v is string => typeof v === "string" && v.length > 0);
    const safeText = (text: string) => sensitive.reduce((result, secret) => result.split(secret).join("[redacted]"), text);
    let base: URL;
    try {
      base = new URL(this.config.baseUrl.trim().replace(/\/+$/, "") + "/");
      if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) throw new Error();
      if (base.pathname === "/") base.pathname = "/api/WebsiteCustomerPortal/";
      if (!base.pathname.endsWith("/api/WebsiteCustomerPortal/")) throw new Error();
      if (!this.config.apiKey) throw new Error();
    } catch {
      throw new AdminFault(503, "SERVER_ERROR", "The Admin connection is not configured correctly.");
    }
    const retryable = options.retry !== false && method === "POST" && !!options.idempotencyKey &&
      (path === "/orders" || /^\/orders\/[^/]+\/payment\/verify$/.test(path));
    for (let attempt = 0; attempt < (retryable ? 2 : 1); attempt++) {
      let requestId = randomUUID() as string;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.config.timeoutMs ?? 10_000);
      try {
        const headers = new Headers({ Accept: "application/json", "X-Request-Id": requestId });
        if (isPortalCall(path)) {
          if (!options.accessToken) throw new AdminFault(401, "UNAUTHORIZED", "Your session expired. Please sign in.");
          headers.set("Authorization", `Bearer ${options.accessToken}`);
        } else headers.set("X-API-Key", this.config.apiKey);
        if (body !== undefined) headers.set("Content-Type", "application/json");
        if (options.idempotencyKey) headers.set("Idempotency-Key", options.idempotencyKey);
        const response = await (this.config.fetch ?? fetch)(new URL(path.slice(1), base), {
          method, headers, body: body === undefined ? undefined : JSON.stringify(body),
          signal: controller.signal, redirect: "error", cache: "no-store",
        });
        const echoed = response.headers.get("X-Request-Id");
        if (echoed && /^[A-Za-z0-9._-]{1,64}$/.test(echoed)) requestId = echoed;
        logger.info({ requestId, method, path: path.split("?")[0], status: response.status }, "Admin call completed");
        const text = await response.text();
        if (!response.ok) {
          if (response.status >= 500 && attempt === 0 && retryable) continue;
          let error: Partial<AdminError> = {};
          try { error = JSON.parse(text); } catch { /* HTML errors are never forwarded. */ }
          const code = codes.has(error.code ?? "") ? error.code! : "SERVER_ERROR";
          const publicMessage = response.status >= 500 || code === "SERVER_ERROR"
            ? "The service is temporarily unavailable. Please try again."
            : typeof error.error === "string" ? safeText(error.error).slice(0, 500) : "The request could not be completed.";
          const fields = response.status < 500 && error.fields && typeof error.fields === "object"
            ? Object.fromEntries(Object.entries(error.fields).filter(([k, v]) => k.length <= 100 && typeof v === "string")
              .map(([k, v]) => [safeText(k), safeText(v).slice(0, 300)])) : {};
          throw new AdminFault(response.status, code, publicMessage, fields, requestId, response.headers.get("Retry-After") ?? undefined);
        }
        let value: unknown;
        try { value = response.headers.get("content-type")?.includes("text/html") ? text : JSON.parse(text); }
        catch { throw new AdminFault(502, "SERVER_ERROR", "The service returned an invalid response.", {}, requestId); }
        const parsed = spec.output.safeParse(value);
        if (path === "/public/lookups") {
          logger.info({
            requestId, method, upstreamUrl: "[ADMIN_BASE_URL]/public/lookups", upstreamStatus: response.status,
            attempt: attempt + 1, maxAttempts: retryable ? 2 : 1, bodyShape: lookupShape(value),
            responseValidation: parsed.success ? "passed" : "failed",
            validationIssues: parsed.success ? [] : parsed.error?.issues.map(issue => ({
              path: issue.path.join("."), message: issue.message,
            })),
          }, "Admin lookup response validated");
        }
        if (!parsed.success) throw new AdminFault(502, "SERVER_ERROR", "The service returned an invalid response.", {}, requestId);
        try { wholeNumbers(parsed.data); }
        catch { throw new AdminFault(502, "SERVER_ERROR", "The service returned invalid amounts or identifiers.", {}, requestId); }
        return { data: parsed.data as T, status: response.status, requestId };
      } catch (error) {
        if (error instanceof AdminFault) throw error;
        logger.warn({ requestId, method, path: path.split("?")[0], timedOut: controller.signal.aborted }, "Admin call unavailable");
        if (retryable && attempt === 0) continue;
        throw new AdminFault(controller.signal.aborted ? 504 : 502, "SERVER_ERROR",
          "The service is temporarily unavailable. Please try again.", {}, requestId);
      } finally { clearTimeout(timer); }
    }
    throw new AdminFault(502, "SERVER_ERROR", "The service is temporarily unavailable.");
  }
}
