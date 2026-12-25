import { createHash } from "node:crypto";

export function normalizeBrandName(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
}

export function productFingerprint(name: string, model: string, url: string) {
  return createHash("sha256").update([normalizeBrandName(name), model.toLowerCase().trim(), url].join("|")).digest("hex");
}
