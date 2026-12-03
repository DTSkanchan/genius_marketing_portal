import type { AdminAdapter } from "./protocol";
import { MockAdminAdapter } from "./mock";
import { RealAdminAdapter } from "./real";

export function createAdminAdapter(): AdminAdapter {
  const mode = process.env.ADMIN_MODE ?? "mock";
  if (mode !== "mock" && mode !== "real") throw new Error("ADMIN_MODE must be mock or real.");
  return mode === "mock" ? new MockAdminAdapter() : new RealAdminAdapter({
    baseUrl: process.env.ADMIN_BASE_URL ?? "", apiKey: process.env.ADMIN_API_KEY ?? "",
  });
}
