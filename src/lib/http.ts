import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { getCurrentUser, type SessionUser } from "./auth/session";
import { can, type Perm } from "./rbac";
import { sharedRateLimit } from "./rate-limit";

export class HttpError extends Error {
  constructor(public status: number, message: string, public code = "ERROR", public details?: unknown) { super(message); }
}
type Ctx<U> = { req: Request; user: U; params: Record<string, string>; ip: string; json: () => Promise<unknown> };
type Opts = { limit?: { name: string; max: number; windowMs: number }; csrf?: boolean };
type Route = { params: Promise<Record<string, string>> };

function sameOrigin(req: Request) {
  const origin = req.headers.get("origin"); if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try { const o = new URL(origin); return o.host === host || (!!process.env.NEXT_PUBLIC_SITE_URL && o.origin === new URL(process.env.NEXT_PUBLIC_SITE_URL).origin); } catch { return false; }
}
const err = (status: number, message: string, code: string, extra?: Record<string, unknown>, headers?: HeadersInit) => Response.json({ error: { code, message, ...extra } }, { status, headers });

async function run<U>(opts: Opts, need: Perm | true | false, req: Request, rc: Route | undefined, fn: (c: Ctx<U>) => Promise<unknown>): Promise<Response> {
  try {
    const ip = req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown"; // prefer Vercel edge IP; fall back to the nearest proxy hop
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && opts.csrf !== false && !sameOrigin(req)) throw new HttpError(403, "Cross-site request blocked.", "CSRF");
    if (opts.limit) { const r = await sharedRateLimit(`${opts.limit.name}:${ip}`, opts.limit.max, opts.limit.windowMs); if (!r.ok) return err(429, "Too many requests. Try again later.", "RATE_LIMITED", {}, { "Retry-After": String(r.retryAfter) }); }
    const user = need === false ? null : await getCurrentUser();
    if (need !== false) { if (!user) throw new HttpError(401, "Please sign in.", "UNAUTHENTICATED"); if (need !== true && !can(user.role, need)) throw new HttpError(403, "You do not have permission to do this.", "FORBIDDEN"); }
    const params = rc ? await rc.params : {};
    const out = await fn({ req, user: user as U, params, ip, json: async () => { try { return await req.json(); } catch { throw new HttpError(400, "Request body must be valid JSON.", "BAD_JSON"); } } });
    return out instanceof Response ? out : Response.json(out ?? { ok: true });
  } catch (e) {
    if (e instanceof HttpError) return err(e.status, e.message, e.code, e.details ? { details: e.details } : undefined);
    if (e instanceof ZodError) return err(422, "Please correct the highlighted fields.", "VALIDATION", { fields: Object.fromEntries(e.issues.map((i) => [i.path.join(".") || "_", i.message])) });
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") return err(409, "That record already exists.", "CONFLICT");
      if (e.code === "P2003") return err(422, "A referenced record does not exist.", "BAD_REFERENCE");
      if (e.code === "P2025") return err(404, "Not found.", "NOT_FOUND");
    }
    console.error("api error", e instanceof Error ? e.name + ": " + e.message : "unknown"); // never log request bodies, tokens or secrets
    return err(500, "Something went wrong. Please try again.", "INTERNAL");
  }
}
/** Public route. */
export const api = (opts: Opts, fn: (c: Ctx<null>) => Promise<unknown>) => (req: Request, rc?: Route) => run<null>(opts, false, req, rc, fn);
/** Signed-in route; pass a permission (checked on the server) or true for any active user. */
export const authed = (need: Perm | true, opts: Opts, fn: (c: Ctx<SessionUser>) => Promise<unknown>) => (req: Request, rc?: Route) => run<SessionUser>(opts, need, req, rc, fn);
