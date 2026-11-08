import Link from "next/link";
import type { ReactNode } from "react";
export function DataTable({ caption, head, rows, empty }: { caption: string; head: string[]; rows: ReactNode[][]; empty?: string }) {
  if (!rows.length) return <p className="mute">{empty ?? "Nothing to show yet."}</p>;
  return (<div className="scroll"><table><caption>{caption}</caption><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody></table></div>);
}
export const Stat = ({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) => (<div className="card"><p className="mute">{label}</p><p className="stat">{value}</p>{hint && <small className="mute">{hint}</small>}</div>);
export const Badge = ({ children }: { children: ReactNode }) => <span className="badge">{children}</span>;
export function Pager({ base, page, hasMore }: { base: string; page: number; hasMore: boolean }) {
  const href = (p: number) => `${base}${base.includes("?") ? "&" : "?"}page=${p}`;
  return (<nav aria-label="Pagination" className="pager">{page > 1 && <Link href={href(page - 1)}>Previous</Link>} <span className="mute">Page {page}</span> {hasMore && <Link href={href(page + 1)}>Next</Link>}</nav>);
}
export const pageNum = (v: string | undefined) => Math.max(1, Math.min(500, Number(v) || 1));
