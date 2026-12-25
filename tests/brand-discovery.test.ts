import { describe, expect, it } from "vitest";
import { normalizeBrandName, productFingerprint } from "../src/lib/brand-discovery-utils";

describe("brand discovery normalization", () => {
  it("normalizes case, punctuation and spacing consistently", () => {
    expect(normalizeBrandName("  Dr. Martens  ")).toBe("dr martens");
    expect(normalizeBrandName("PUMA®")).toBe("puma");
  });

  it("creates stable fingerprints for the same source product", () => {
    const a = productFingerprint("Runner Shoe", "RS-1", "https://brand.example/products/rs-1");
    const b = productFingerprint("Runner Shoe", "rs-1", "https://brand.example/products/rs-1");
    expect(a).toBe(b);
    expect(a).toHaveLength(64);
  });

  it("keeps different models and source URLs distinct", () => {
    expect(productFingerprint("Runner Shoe", "RS-1", "https://brand.example/rs-1"))
      .not.toBe(productFingerprint("Runner Shoe", "RS-2", "https://brand.example/rs-2"));
  });
});
