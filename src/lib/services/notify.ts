import { after } from "next/server";
import { db } from "../db";
import { sendMail } from "../email";
export type NotifyArgs = { type: string; to: string; subject: string; text: string; relatedType?: string; relatedId?: string };
/** Records the attempt, then sends. SENT = accepted by the mail server; QUEUED = email not configured; FAILED = the server refused or was unreachable. */
export async function notify(a: NotifyArgs): Promise<"SENT" | "FAILED" | "QUEUED"> {
  const row = await db.notification.create({ data: { type: a.type, toAddress: a.to, relatedType: a.relatedType, relatedId: a.relatedId } });
  const r = await sendMail(a);
  const data = r.ok ? { status: "SENT" as const, providerRef: r.id } : r.reason === "not_configured" ? { status: "QUEUED" as const, error: "Email is not configured" } : { status: "FAILED" as const, error: r.error };
  await db.notification.update({ where: { id: row.id }, data });
  return data.status;
}
const pending = new Set<Promise<unknown>>();
/** Runs after the response is sent (Next `after`) so email never slows or breaks the request; falls back to a detached promise outside a request. */
export function queueTask(fn: () => Promise<unknown>) {
  const run = () => { const p = fn().catch((e) => console.error("notification failed", (e as Error).message)).finally(() => pending.delete(p)); pending.add(p); return p; };
  try { after(run); } catch { void run(); }
}
export const settleNotifications = () => Promise.allSettled([...pending]);
