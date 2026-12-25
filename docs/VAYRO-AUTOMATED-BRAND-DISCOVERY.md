# VAYRO Automated Brand Discovery & Catalogue Ingestion

## Purpose
Continuously discover footwear brands and product records from explicitly configured sources, normalize and deduplicate them, retain provenance and image-rights evidence, and send candidates through review. This is a discovery pipeline, not permission to represent a brand as an authorized VAYRO seller.

## Safety and publishing boundary
- Discovery records are candidates only. They do not create or publish `Product`, `ProductImage`, seller, brand storefront or inventory rows.
- Public catalogue publication continues to require the existing VAYRO/R-Alpha approval and product validation flow.
- A brand being discoverable does not mean VAYRO is an authorized retailer, distributor or partner.
- Images default to `UNKNOWN` rights. Only explicitly licensed, partner-feed or otherwise documented permitted assets may be considered for display. Metadata-only sources must never cause image copying.
- Respect source terms, robots policies, API limits, copyright, trademarks and attribution requirements. No bypassing access controls or scraping behind logins/paywalls.
- Prices and availability from discovery feeds are indicative and must not become VAYRO selling prices or stock counts without a seller/authorized feed and a separate validation step.

## Data flow
1. Source registry: administrators configure public brand directories, official/partner product feeds and affiliate feeds. User-added sources are disabled by default; the built-in Wikidata connector is seeded enabled for metadata-only discovery.
2. Discovery adapter: source-specific adapters return a normalized feed record with source URL, external key, country, timestamps and evidence.
3. Normalization: canonicalize brand names, URLs, country codes, product model identifiers and currency.
4. Deduplication: enforce source + normalized brand uniqueness and brand + product fingerprint uniqueness. Cross-source fuzzy matches remain review candidates; do not auto-merge uncertain matches.
5. Validation: check source trust, footwear relevance, canonical official URL, model data, image rights and freshness.
6. Review queue: candidates move to VERIFIED/NEEDS_REVIEW/REJECTED. VERIFIED means identity/source evidence passed, not commercial authorization.
7. Catalogue import: not enabled in this release. A future explicit admin import action must map a candidate to an approved seller, category, price, variants and inventory before creating a draft product; no discovery candidate can auto-publish.
8. Monitoring: record each run, counts, timestamps and errors; disable a failing source and alert an administrator after repeated errors.

## Built-in discovery connector

The seed process registers an enabled Wikidata source using the public Wikidata Query Service. Results are sorted and paginated in batches of 250; the worker stores an offset cursor in the source configuration, advances after each full batch, and resets after the final partial batch so later daily runs continue through the index. It discovers manufacturer entities attached to items classified under footwear, stores the Wikidata entity URL and optional country code, and creates unverified brand candidates. These names appear in the storefront only after an administrator reviews and marks the brand candidate VERIFIED. This connector does not copy product images or create product listings. Wikidata Query Service supports structured JSON responses; respect its public query limits and use a low-frequency scheduled batch.

Additional RSS/Atom and JSON feeds can be registered from Admin → Brand discovery. Sources are disabled until the administrator verifies the source and enables it. The worker handles at most four configured sources per run, prioritizing sources least recently checked.

## Source types
- `WIKIDATA`: open structured-data discovery of footwear manufacturers; candidate names require human verification.

- `BRAND_DIRECTORY`: RSS/Atom or JSON brand directory used only for leads/discovery; it is not proof of official status.
- `PRODUCT_FEED`: product metadata feed tied to a configured brand source.
- `OFFICIAL_FEED`: brand-owned structured feed/API.
- `AFFILIATE_FEED`: feed under an affiliate agreement, including its image/content usage rules.
- `PARTNER_API`: contracted partner feed/API with documented usage rights.

## Persistence
- `BrandSource`: source configuration, trust and permitted-use policy.
- `BrandDiscoveryCandidate`: normalized brand candidate and evidence.
- `ProductDiscoveryCandidate`: product metadata, fingerprint and image-rights state.
- `CatalogueDiscoveryRun`: auditable run summary and failures.

## Scheduling and operations
A Vercel Cron schedule calls `/api/cron/brand-discovery` daily at 02:17 UTC (07:47 IST). The production `CRON_SECRET` environment variable is configured in Vercel; Vercel sends it as `Authorization: Bearer ...`. The route also accepts `BRAND_DISCOVERY_CRON_SECRET` for a separately configured runner, but no GitHub Actions secrets are required by this release. The worker checks at most four enabled sources per run, prioritizes sources least recently checked, uses bounded fetch timeouts and idempotent upserts, and disables a source after repeated failures. Feed URLs must use HTTPS and resolve to public IP addresses; redirects are rejected. Keep future partner credentials in server-side environment variables or a secrets manager, never in the browser or repository. The built-in Wikidata connector needs no API key.

## Admin workflow
1. Apply the additive migration using the database's existing Prisma migration history (the PostgreSQL `migration_lock.toml` is included) and register the built-in source with `npm run db:seed:discovery` (this dedicated seed does not create sample products).
2. Open Admin → Brand discovery.
3. Review the seeded Wikidata source and run enabled sources manually, or wait for the daily Vercel Cron after the PR is merged and deployed to production.
4. Review candidate brand identity and country. Mark VERIFIED only when the brand is genuinely a footwear label; VERIFIED brand candidates are then added to the public brand showcase.
5. Register additional RSS/Atom or JSON sources. Keep them disabled until source trust and terms have been checked.
6. Review product candidates individually. Product records, prices, stock and images are never automatically published from discovery. Licensed image status requires a rights-evidence URL.

## Rollout gates
- Apply the Prisma migration in a controlled deployment after backup.
- Run `prisma validate`, `prisma generate`, typecheck, unit tests and a migration test against PostgreSQL.
- Add further source adapters only after source terms and image rights are documented.
- Build and test the explicit candidate-to-draft-product import workflow before any discovered product can enter the catalogue.
- Add automated publishing only for data classes whose source contract explicitly grants that right, while retaining VAYRO product, seller, pricing, inventory and legal approval gates.
