export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);
/** Indian financial year label, e.g. 2026-27 (April to March). */
export function fiscalYear(d: Date) {
  const y = d.getUTCFullYear() + (d.getUTCMonth() >= 3 ? 0 : -1);
  return `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
}
export const pad = (n: number, w = 6) => String(n).padStart(w, "0");
export const escapeHtml = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const inr = (v: unknown) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(v ?? 0));
export const when = (d: Date | string | null | undefined) => (d ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(d)) : "—");
/** Only same-site relative paths are allowed as post-login destinations (blocks open redirects). */
export const safeNext = (n?: string | null) => (n && /^\/(?!\/)[\w\-./?=&%]*$/.test(n) ? n : null);
/** CSV cell with quoting, plus a leading apostrophe on cells that spreadsheets would execute as formulas. */
export function csvCell(v: unknown) { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }
