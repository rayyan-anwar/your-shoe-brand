export type Consent = { v: 1; analytics: boolean; ts: number };
export const CONSENT_COOKIE = "consent";
export const GA_ID_RE = /^G-[A-Z0-9]{6,12}$/;
export const isValidGaId = (id?: string | null): id is string => !!id && GA_ID_RE.test(id);
export function parseConsent(raw?: string | null): Consent | null {
  try { const o = JSON.parse(decodeURIComponent(raw ?? "")); return o && o.v === 1 && typeof o.analytics === "boolean" ? { v: 1, analytics: o.analytics, ts: Number(o.ts) || 0 } : null; } catch { return null; }
}
export const serializeConsent = (analytics: boolean, now = Date.now()) => encodeURIComponent(JSON.stringify({ v: 1, analytics, ts: now }));
export const readCookie = (name: string, cookie: string) => cookie.split(";").map((c) => c.trim()).find((c) => c.startsWith(name + "="))?.slice(name.length + 1) ?? null;
