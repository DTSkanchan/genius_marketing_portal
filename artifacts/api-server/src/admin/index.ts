import { logger } from "../lib/logger";
import type { AdminAdapter } from "./protocol";
import { MockAdminAdapter } from "./mock";
import { RealAdminAdapter } from "./real";

export type AppEnv = "dev" | "uat" | "prod";
export type AdminEnv = AppEnv | "legacy";
export type AdminMode = "mock" | "real";

export type ResolvedAdminConfig =
  | { env: AdminEnv; mode: "mock" }
  | { env: AdminEnv; mode: "real"; baseUrl: string; apiKey: string };

export type ConfiguredAdminAdapter = AdminAdapter & { readonly env: AdminEnv };

const ENV_SECRET_NAMES: Record<AppEnv, { baseUrl: string; apiKey: string }> = {
  dev: { baseUrl: "ADMIN_BASE_URL_DEV", apiKey: "ADMIN_API_KEY_DEV" },
  uat: { baseUrl: "ADMIN_BASE_URL_UAT", apiKey: "ADMIN_API_KEY_UAT" },
  prod: { baseUrl: "ADMIN_BASE_URL_PROD", apiKey: "ADMIN_API_KEY_PROD" },
};

export function resolveAdminConfig(env: NodeJS.ProcessEnv = process.env): ResolvedAdminConfig {
  const rawAppEnv = env.APP_ENV?.trim();
  if (!rawAppEnv) {
    const mode = env.ADMIN_MODE ?? "mock";
    if (mode !== "mock" && mode !== "real") {
      throw new Error("ADMIN_MODE must be mock or real.");
    }
    if (mode === "mock") {
      return { env: "legacy", mode: "mock" };
    }
    return {
      env: "legacy",
      mode: "real",
      baseUrl: env.ADMIN_BASE_URL ?? "",
      apiKey: env.ADMIN_API_KEY ?? "",
    };
  }

  const appEnv = rawAppEnv.toLowerCase();
  if (appEnv !== "dev" && appEnv !== "uat" && appEnv !== "prod") {
    throw new Error("Invalid APP_ENV value: expected dev, uat, or prod.");
  }

  const rawMode = env.ADMIN_MODE?.trim().toLowerCase();
  let mode: AdminMode;
  if (appEnv === "dev") {
    const resolvedMode = rawMode || "mock";
    if (resolvedMode !== "mock" && resolvedMode !== "real") {
      throw new Error("ADMIN_MODE must be mock or real.");
    }
    mode = resolvedMode;
  } else {
    if (rawMode && rawMode !== "real") {
      if (rawMode === "mock") {
        throw new Error(`ADMIN_MODE=mock is not allowed when APP_ENV=${appEnv}.`);
      }
      throw new Error("ADMIN_MODE must be mock or real.");
    }
    mode = "real";
  }

  if (mode === "mock") {
    return { env: appEnv, mode: "mock" };
  }

  const names = ENV_SECRET_NAMES[appEnv];
  const baseUrl = env[names.baseUrl]?.trim() ?? "";
  const apiKey = env[names.apiKey]?.trim() ?? "";
  const missing: string[] = [];
  if (!baseUrl) missing.push(names.baseUrl);
  if (!apiKey) missing.push(names.apiKey);
  if (missing.length > 0) {
    throw new Error(
      `Missing required Admin secret${missing.length > 1 ? "s" : ""} for APP_ENV=${appEnv}: ${missing.join(", ")}.`,
    );
  }

  return { env: appEnv, mode: "real", baseUrl, apiKey };
}

export function createAdminAdapter(env: NodeJS.ProcessEnv = process.env): ConfiguredAdminAdapter {
  const config = resolveAdminConfig(env);
  logger.info({ env: config.env, mode: config.mode }, "Admin gateway environment selected");
  const adapter: AdminAdapter =
    config.mode === "mock"
      ? new MockAdminAdapter()
      : new RealAdminAdapter({ baseUrl: config.baseUrl, apiKey: config.apiKey });
  return Object.assign(adapter, { env: config.env });
}
