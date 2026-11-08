import { requirePerm } from "@/lib/auth/guard";
import { salesByDay } from "@/lib/services/admin";
import { DataTable } from "@/components/ui";
import { D, s2, sum } from "@/lib/money";
import { inr } from "@/lib/format";
const iso = (d: Date) => d.toISOString().slice(0, 10);
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePerm("admin:orders", "/admin/reports"); const sp = await searchParams;
  const ok = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) ? s : undefined);
  const to = ok(sp.to) ?? iso(new Date()), from = ok(sp.from) ?? iso(new Date(Date.now() - 29 * 864e5));
  const start = new Date(`${from}T00:00:00+05:30`), end = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 864e5);
  const span = (end.getTime() - start.getTime()) / 864e5; const rows = span > 0 && span <= 366 ? await salesByDay(start, end) : null;
  return (<><h1>Sales report</h1><form method="get" className="inline"><div><label htmlFor="from">From</label><input id="from" name="from" type="date" defaultValue={from} /></div><div><label htmlFor="to">To</label><input id="to" name="to" type="date" defaultValue={to} /></div><button type="submit">Run report</button></form>
    {rows === null ? <p className="err" role="alert">Choose a range of 1 to 366 days.</p> : <><DataTable caption={`Booked sales by day (India time), ${from} to ${to}. Cancelled orders excluded; totals include GST.`} head={["Date", "Orders", "Booked total"]} rows={rows.map((r) => [r.day, r.orders, inr(r.total)])} empty="No orders in this range." />
      <p><strong>{rows.reduce((n, r) => n + r.orders, 0)} orders · {inr(s2(sum(rows.map((r) => D(r.total)))))}</strong></p></>}</>);
}
