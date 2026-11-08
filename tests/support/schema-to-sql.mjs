// TEST FIXTURE ONLY: turns prisma/schema.prisma into SQL so tests can run on a plain PostgreSQL without Prisma's migration engine.
// The real migration is created with `prisma migrate dev` (or `prisma db push` in CI). Do not ship this output.
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../../prisma/schema.prisma", import.meta.url), "utf8").replace(/\/\/.*$/gm, "");
const enums = [...src.matchAll(/^enum (\w+) \{([^}]*)\}/gm)].map((m) => ({ name: m[1], values: m[2].split(/\s+/).filter(Boolean) }));
const enumNames = new Set(enums.map((e) => e.name));
const blocks = [...src.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)].map((m) => ({ name: m[1], lines: m[2].split("\n").map((l) => l.trim()).filter(Boolean) }));
const modelNames = new Set(blocks.map((b) => b.name));
const SCALAR = { String: "TEXT", Int: "INTEGER", Boolean: "BOOLEAN", DateTime: "TIMESTAMP(3)", Json: "JSONB", Decimal: "DECIMAL(65,30)", Float: "DOUBLE PRECISION", BigInt: "BIGINT" };
const q = (s) => `"${s}"`;
const out = [];
for (const e of enums) out.push(`CREATE TYPE ${q(e.name)} AS ENUM (${e.values.map((v) => `'${v}'`).join(", ")});`);
const fks = [], idx = [];
for (const b of blocks) {
  const cols = [], pk = [];
  for (const l of b.lines) {
    if (l.startsWith("@@")) {
      const list = (l.match(/\[([^\]]*)\]/)?.[1] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
      if (l.startsWith("@@id")) pk.push(...list);
      else if (l.startsWith("@@unique")) idx.push(`CREATE UNIQUE INDEX ${q(`${b.name}_${list.join("_")}_key`)} ON ${q(b.name)} (${list.map(q).join(", ")});`);
      else if (l.startsWith("@@index")) idx.push(`CREATE INDEX ${q(`${b.name}_${list.join("_")}_idx`)} ON ${q(b.name)} (${list.map(q).join(", ")});`);
      continue;
    }
    const m = l.match(/^(\w+)\s+(\w+)(\[\]|\?)?\s*(.*)$/); if (!m) continue;
    const [, name, type, mod, rest] = m;
    if (modelNames.has(type)) { // relation field: emit FK only when this side owns it
      const r = rest.match(/@relation\((?:"[^"]*",\s*)?fields:\s*\[([^\]]*)\],\s*references:\s*\[([^\]]*)\](?:,\s*onDelete:\s*(\w+))?/);
      if (r) { const f = r[1].split(",").map((s) => s.trim()), t = r[2].split(",").map((s) => s.trim()); const od = r[3] ?? (mod === "?" ? "SetNull" : "Restrict");
        fks.push(`ALTER TABLE ${q(b.name)} ADD CONSTRAINT ${q(`${b.name}_${f.join("_")}_fkey`)} FOREIGN KEY (${f.map(q).join(", ")}) REFERENCES ${q(type)} (${t.map(q).join(", ")}) ON DELETE ${od === "SetNull" ? "SET NULL" : od === "Cascade" ? "CASCADE" : "RESTRICT"} ON UPDATE CASCADE;`); }
      continue;
    }
    let sql = enumNames.has(type) ? q(type) : SCALAR[type];
    const dec = rest.match(/@db\.Decimal\((\d+),\s*(\d+)\)/); if (dec) sql = `DECIMAL(${dec[1]},${dec[2]})`;
    if (mod === "[]") sql += "[]";
    let line = `${q(name)} ${sql}`;
    if (mod !== "?" && mod !== "[]") line += " NOT NULL";
    const d = rest.match(/@default\(([^)]*(?:\([^)]*\))?[^)]*)\)/)?.[1];
    if (d !== undefined && !/cuid|uuid|autoincrement/.test(d)) line += ` DEFAULT ${d === "now()" ? "CURRENT_TIMESTAMP" : /^".*"$/.test(d) ? `'${d.slice(1, -1)}'` : /^(true|false|-?[\d.]+)$/.test(d) ? d : `'${d}'`}`;
    if (/@id\b/.test(rest)) pk.push(name);
    if (/@unique\b/.test(rest)) idx.push(`CREATE UNIQUE INDEX ${q(`${b.name}_${name}_key`)} ON ${q(b.name)} (${q(name)});`);
    cols.push(line);
  }
  out.push(`CREATE TABLE ${q(b.name)} (\n  ${cols.join(",\n  ")}${pk.length ? `,\n  PRIMARY KEY (${pk.map(q).join(", ")})` : ""}\n);`);
}
console.log([...out, ...idx, ...fks].join("\n"));
