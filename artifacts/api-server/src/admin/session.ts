import { randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import type { AdminSession } from "@workspace/api-zod";
import { AdminFault, type AdminAdapter, type AdminReply, type CallOptions, type Method } from "./protocol";

const COOKIE = "__Host-genius_portal";
type Session = { credentials: AdminSession; expires: number; generation: number; refresh?: Promise<void> };
/** Single-process session store. Restart signs customers out; use a shared encrypted
 * store before running multiple gateway instances. No Admin credentials leave it. */
export class PortalSessions {
  private sessions = new Map<string, Session>();
  constructor(private adapter: AdminAdapter) {}
  private id(req: Request) { return req.cookies?.[COOKIE] as string | undefined; }
  private prune() {
    for (const [id, session] of this.sessions) if (session.expires <= Date.now()) this.sessions.delete(id);
  }
  establish(req: Request, res: Response, credentials: AdminSession) {
    this.prune();
    const old = this.id(req); if (old) this.sessions.delete(old);
    const id = randomBytes(32).toString("base64url");
    this.sessions.set(id, { credentials, expires: Date.now() + 604_800_000, generation: 0 });
    res.cookie(COOKIE, id, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 604_800_000 });
    return id;
  }
  clear(req: Request, res: Response) {
    const id = this.id(req); if (id) this.sessions.delete(id);
    res.clearCookie(COOKIE, { httpOnly: true, secure: true, sameSite: "lax", path: "/" });
  }
  private get(req: Request) {
    const id = this.id(req), session = id ? this.sessions.get(id) : undefined;
    if (!session || session.expires <= Date.now()) {
      if (id) this.sessions.delete(id);
      throw new AdminFault(401, "UNAUTHORIZED", "Your session expired. Please sign in.");
    }
    return session;
  }
  private async rotate(session: Session) {
    if (session.refresh) return session.refresh;
    session.refresh = (async () => {
      const reply = await this.adapter.request<AdminSession>("POST", "/portal/refresh-token", {
        body: { refreshToken: session.credentials.refreshToken },
      });
      session.credentials = reply.data;
      session.generation++;
    })();
    try { await session.refresh; } finally { session.refresh = undefined; }
  }
  async call<T>(req: Request, res: Response, method: Method, path: string, options: CallOptions = {}): Promise<AdminReply<T>> {
    let session: Session;
    try { session = this.get(req); } catch (e) { this.clear(req, res); throw e; }
    const rotateOrClear = async () => {
      try { await this.rotate(session); } catch (e) {
        this.clear(req, res);
        if (e instanceof AdminFault && e.status === 401) throw e;
        throw new AdminFault(401, "UNAUTHORIZED", "Your session expired.");
      }
    };
    try {
      let refreshed = false;
      if (Date.parse(session.credentials.accessTokenExpiresAt) <= Date.now() + 30_000) { await rotateOrClear(); refreshed = true; }
      // Capture the generation BEFORE the call so overlapping 401 responses only
      // rotate once, even if another request has already finished its refresh.
      const generation = session.generation;
      try {
        return await this.adapter.request<T>(method, path, { ...options, accessToken: session.credentials.accessToken });
      } catch (e) {
        if (!(e instanceof AdminFault) || e.status !== 401) throw e;
        if (refreshed) throw e;
        if (generation === session.generation) await rotateOrClear();
        return await this.adapter.request<T>(method, path, { ...options, accessToken: session.credentials.accessToken });
      }
    } catch (e) {
      if (e instanceof AdminFault && (e.status === 401 || path === "/portal/refresh-token")) this.clear(req, res);
      throw e;
    }
  }
  async refresh(req: Request, res: Response) {
    try { await this.rotate(this.get(req)); } catch (e) { this.clear(req, res); throw e; }
  }
  async logout(req: Request, res: Response) {
    try {
      const session = this.get(req);
      if (session.refresh) await session.refresh;
      await this.adapter.request("POST", "/portal/logout", { body: { refreshToken: session.credentials.refreshToken } });
    } finally { this.clear(req, res); }
  }
}
