const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type TurnstileResult = "valid" | "invalid" | "unavailable";

export async function verifyTurnstileToken(token: string | undefined, remoteIp?: string): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return "unavailable";
  if (!token || token.length > 2048) return "invalid";

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);

  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return "unavailable";
    const result = await response.json() as { success?: unknown };
    return result.success === true ? "valid" : "invalid";
  } catch {
    return "unavailable";
  }
}
