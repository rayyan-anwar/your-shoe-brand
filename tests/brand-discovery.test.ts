import { describe, expect, it } from "vitest";
import { normalizeBrandName, nextDiscoveryOffset, productFingerprint } from "../src/lib/brand-discovery-utils";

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

describe("Wikidata discovery paging", () => {
  it("advances full batches and resets after the final partial batch", () => {
    expect(nextDiscoveryOffset(0, 250)).toBe(250);
    expect(nextDiscoveryOffset(250, 250)).toBe(500);
    expect(nextDiscoveryOffset(500, 23)).toBe(0);
  });

  it("sanitizes invalid offsets and batch sizes", () => {
    expect(nextDiscoveryOffset(-10, 250)).toBe(250);
    expect(nextDiscoveryOffset(Number.NaN, 12)).toBe(0);
  });
});
