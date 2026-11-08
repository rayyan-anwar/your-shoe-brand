export type Redirect = { source: string; destination: string; statusCode?: number };
/** Returns a list of problems (empty = valid): duplicates, self-redirects, loops, chains and bad paths. */
export function validateRedirects(list: Redirect[]): string[] {
  const errs: string[] = [], map = new Map<string, string>();
  for (const r of list) {
    if (!r.source?.startsWith("/") || !(r.destination?.startsWith("/") || /^https?:\/\//.test(r.destination ?? ""))) errs.push(`Bad path in ${JSON.stringify(r)}`);
    if (r.source === r.destination) errs.push(`Self redirect: ${r.source}`);
    if (map.has(r.source)) errs.push(`Duplicate source: ${r.source}`); map.set(r.source, r.destination);
    if (r.statusCode && ![301, 302, 307, 308].includes(r.statusCode)) errs.push(`Unsupported status ${r.statusCode} for ${r.source}`);
  }
  for (const [s, d] of map) { if (map.has(d)) errs.push(map.get(d) === s ? `Loop: ${s} <-> ${d}` : `Chain: ${s} -> ${d} -> ${map.get(d)}`); }
  return errs;
}
