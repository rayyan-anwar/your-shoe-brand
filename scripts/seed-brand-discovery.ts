import { db } from "../src/lib/db";

async function main() {
  const source = await db.brandSource.upsert({
    where: { sourceType_baseUrl: { sourceType: "WIKIDATA", baseUrl: "https://query-next.wikidata.org/sparql" } },
    create: {
      name: "Wikidata footwear manufacturer index",
      sourceType: "WIKIDATA",
      baseUrl: "https://query-next.wikidata.org/sparql",
      enabled: true,
      trustLevel: "VERIFIED",
      permittedUse: "METADATA_ONLY",
      termsUrl: "https://www.wikidata.org/wiki/Wikidata:Reuse",
    },
    update: {},
    select: { id: true, name: true, enabled: true },
  });
  console.log(`Discovery source ready: ${source.name} (${source.enabled ? "enabled" : "disabled"})`);
}

main().finally(() => db.$disconnect());
