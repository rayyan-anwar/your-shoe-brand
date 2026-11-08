export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some((x) => x.trim() !== "")) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}
export type BulkRow = { line: number; variantSku?: string; sku?: string; size?: string; color?: string; qty: number };
/** Accepts columns: variant_sku,qty  OR  sku,size,color,qty. */
export function parseBulkOrderCsv(text: string, max = 500) {
  const rows: BulkRow[] = []; const errors: { line: number; message: string }[] = [];
  const data = parseCsv(text);
  if (!data.length) return { rows, errors: [{ line: 1, message: "The file is empty." }] };
  const head = data[0].map((h) => h.trim().toLowerCase());
  const ix = (n: string) => head.indexOf(n);
  const [vs, sk, sz, co, q] = [ix("variant_sku"), ix("sku"), ix("size"), ix("color"), ix("qty")];
  if (q < 0 || (vs < 0 && (sk < 0 || sz < 0 || co < 0))) return { rows, errors: [{ line: 1, message: "Header must include qty and either variant_sku or sku,size,color." }] };
  if (data.length - 1 > max) return { rows, errors: [{ line: 1, message: `A file can have at most ${max} rows.` }] };
  data.slice(1).forEach((r, n) => {
    const line = n + 2; const qty = Number((r[q] ?? "").trim());
    if (!Number.isInteger(qty) || qty < 1 || qty > 100000) return void errors.push({ line, message: "qty must be a whole number between 1 and 100000." });
    if (vs >= 0 && (r[vs] ?? "").trim()) return void rows.push({ line, variantSku: r[vs].trim(), qty });
    const [sku, size, color] = [sk, sz, co].map((i) => (i >= 0 ? (r[i] ?? "").trim() : ""));
    if (!sku || !size || !color) return void errors.push({ line, message: "Row needs variant_sku, or sku + size + color." });
    rows.push({ line, sku, size, color, qty });
  });
  return { rows, errors };
}
