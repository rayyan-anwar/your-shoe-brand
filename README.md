# VAYRO — multi-brand footwear marketplace by R-Alpha
Developer: Rayyan Anwar. Next.js 16 · TypeScript · Prisma 6 (client engine + `@prisma/adapter-pg`) · PostgreSQL · Zod · argon2id.
VAYRO is planned as a retail + wholesale marketplace where independent footwear businesses can apply to sell. R-Alpha approves every seller, brand and product before publication. The current application is still a single-operator wholesale platform; the marketplace target architecture is documented in `docs/VAYRO-MARKETPLACE-ARCHITECTURE.md`.

## Codebase guide

For a plain-language map of the folders, readable-code conventions, safe change workflow and current marketplace rules, see [docs/CODEBASE-GUIDE.md](docs/CODEBASE-GUIDE.md). The codebase is editable; make focused changes and keep business rules, access checks and tests intact.

## Run locally
1. `npm install`, then copy `.env.example` to `.env` and set `DATABASE_URL` and `FIRST_ADMIN_SETUP_TOKEN`.
2. `npx prisma migrate dev --create-only --name init`, then **append `prisma/sql/post-init.sql` to the generated `migration.sql`** (stock CHECKs, partial unique indexes), then `npx prisma migrate dev`.
3. `npm run db:seed` (synthetic sample category/product, flagged `isSample`; creates no users).
4. `npm run dev`. Create the first admin once: `POST /api/setup/admin {setupToken,email,name,password}`; then delete `FIRST_ADMIN_SETUP_TOKEN`.
5. Checks: `npm test` (unit), `npm run typecheck`, `npm run build`.

## Required configuration before orders work
`PUT /api/admin/settings/business` (legal name, address, 2-digit state code, GSTIN), `.../shipping`, `.../payments`. Orders are refused until the business profile exists, so tax is never computed against an invented seller state.

## End-to-end flow (API)
apply `POST /api/applications` → admin `PATCH /api/admin/applications/{id} {action:"approve",pricingGroupId}` (returns a one-time `setupLink`) → distributor sets password at `/reset-password?token=…` → `POST /api/auth/login` → `GET /api/wholesale/products` → `PUT /api/cart/items` or `POST /api/cart/import` (CSV) → `POST /api/checkout/preview` → `POST /api/checkout` (header `Idempotency-Key`) → admin `POST /api/admin/orders/{id}/status {to:"CONFIRMED"}` → payment (`POST /api/orders/{id}/pay` + Razorpay, or admin `POST …/payments`) → `POST …/invoice` → `…/status {to:"PACKED"}`, then `{to:"SHIPPED",shipment:{carrier,trackingNumber}}` → `DELIVERED`. Invoice: `GET /api/orders/{id}/invoice`.
Quotations: `POST /api/quotations` → admin `POST /api/admin/quotations/{id}/quote` → buyer `…/accept` → `…/convert`.

## VAYRO marketplace direction

VAYRO is the public-facing footwear marketplace brand under R-Alpha. The platform supports both retail (B2C) and wholesale (B2B) as the target business model. It is a shared marketplace, not a store builder.

- **Multi-brand:** independent footwear businesses can apply to become sellers and create brand profiles.
- **Approval-first publishing:** R-Alpha must approve seller applications, brand profiles and product submissions. New or changed submissions remain private/pending until approved; no automatic public publishing.
- **Seller workspaces:** approved sellers will manage only their own products, variants, inventory, orders, fulfilment and reports.
- **Buyer journeys:** retail customers browse and purchase; approved wholesale buyers access trade pricing, MOQ and bulk-order workflows.
- **Platform operations:** R-Alpha manages seller verification, moderation, suspensions, commissions, disputes, settlements and audit.
- **VAYRO first-party range:** VAYRO-owned products use the same seller and catalogue controls as other brands.
- **Seller billing:** each seller can configure its own legal invoice issuer identity, GST details, logo, invoice series and payment terms. Issued documents show the seller as issuer and VAYRO as a separate marketplace attribution.
- **Dashboards:** dedicated seller-business, retail/wholesale customer and R-Alpha administrator workspaces with strict account and seller-level access controls.
- **Payments:** provider abstraction for eligible India gateways, signed webhooks, refunds, reconciliation and marketplace-capable seller settlements.
- **Promotions and sales:** seller/platform coupons, campaigns, sponsored placement disclosure, customer management, sales analytics and reports.
- **Brand motion:** original VAYRO wordmark/monogram with a short animated reveal and static/reduced-motion variants.

See [VAYRO marketplace architecture](docs/VAYRO-MARKETPLACE-ARCHITECTURE.md) for roles, approval states, seller invoice/billing system, dashboards, payment architecture, promotions, analytics, security boundaries, phased delivery and release gates. These are target capabilities, not all currently implemented. This is the approved target scope, not a claim that multi-vendor capabilities are already live.

## Buying tools added
- **Guided footwear finder** (`/finder`): filters the published catalogue by keyword, product type, material and brand. This is deterministic catalogue search, not an AI model or an invented recommendation engine.
- **Side-by-side product comparison** (`/products`): buyers can select up to three styles on the current catalogue result page and compare category, brand, type, material, MOQ and in-stock status. No wholesale prices or private inventory counts are exposed.
- **Custom shoe order enquiries** (`/custom-orders`): captures business contact details, target quantity and requested specifications through the existing validated, rate-limited enquiry endpoint. Submission requests a review; it does not promise production capacity or an automatic quote.
- **Distributor support centre** (`/dashboard/support`): signed-in users can submit support requests and view only support enquiries tied to their account email. The existing admin enquiry queue handles review.

## Visual design and motion
See `docs/DESIGN-SYSTEM.md` for tokens, utility classes, performance and accessibility rules. Fonts are self-hosted (no Google requests).

## Current dashboards (single-operator stage 6)
Sign in at `/login`; staff land on `/admin`, everyone else on `/dashboard`. Every page re-checks the session and permission on the server (`src/lib/auth/guard.ts`); hiding a menu link is cosmetic only.
- **Admin** (`/admin/...`): overview (live totals, best sellers, low stock, recent activity), applications (review/approve/reject/request info), distributors (pricing group, discount, credit, suspend, purchase history), products (create, edit, publish/archive, tier editor, CSV export), inventory (audited stock adjustments), orders (status changes with shipment details, offline payments, invoices), quotations (price and send), sales report by day, settings (business profile, shipping, payment methods, coupons), audit log. Sales managers see only applications, orders, quotations and reports; approvals, payments, invoices, stock, settings and distributor terms are administrator-only.
- **Distributor** (`/dashboard/...`): overview with approval status and credit usage, wholesale catalogue with their own tier prices and availability, quick-order table with CSV import, checkout (Razorpay / bank transfer / COD / credit terms as enabled), orders with tracking and invoice links, quotations (request, accept, decline, convert), payment history, saved products, support centre and password change.

## Shipping and seller pickup workflow

The selected VAYRO policy is **seller packs; VAYRO books the courier; customer pays the configured delivery charge at checkout**. The current checkout shipping charge is the flat amount configured under Admin → Settings → Shipping (or zero above the configured free-shipping threshold). It is not a live courier quote. Actual Shiprocket freight is stored separately on each pickup shipment so the platform can reconcile the difference.

- Admin confirms payment (except COD), marks the order PACKED, then books a pickup for each pickup group from the order page.
- For VAYRO-owned/legacy products, configure `SHIPROCKET_PICKUP_LOCATION` and the `VAYRO_PICKUP_*` warehouse fields. The location name must already exist in the connected Shiprocket account.
- For third-party products, the seller must be APPROVED and its `Seller.address` JSON must include `pickupLocationName`, `name`, `line1`, `city`, `state`, `pin`, `phone`, and `email`. That pickup location must also be registered in the same Shiprocket account.
- Booking checks pickup/delivery PIN serviceability, chooses the lowest quoted available courier, creates the Shiprocket order, assigns an AWB, schedules pickup and attempts to generate a label. Booking is retry-safe and stores provider IDs before subsequent steps.
- The order is not marked SHIPPED merely because a label or pickup request exists. Staff must confirm the courier handover and update the order status; DELIVERED is recorded separately.
- Customer order details show pickup group, courier, AWB/tracking and shipment status. Admin order details show courier freight and the label link.
- Required server-only environment variables are listed in `.env.example`: `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION`, and `VAYRO_PICKUP_*`. Never expose these in browser code or commit real credentials.

**Launch dependency:** Shiprocket API user credentials, registered pickup locations, VAYRO warehouse address, and live provider testing are required before real courier bookings can be made. Seller pickup locations must be onboarded in Shiprocket before booking seller orders.

## Docs
`docs/DEPLOYMENT.md` (setup, production, launch checklist), `docs/API.md` (generated), `docs/ANALYTICS.md`, `docs/SEARCH-CONSOLE.md`, `docs/REDIRECTS.md`, `docs/TROUBLESHOOTING.md`, `docs/DESIGN-SYSTEM.md`. Regenerate the API list with `python3 scripts/gen-api-doc.py`.

## Verification status (be honest about this)
- **Previously recorded as passing:** unit tests (`npm test`, 73, including real AVIF/WebP encoding and PDF generation); 32 integration tests on a real PostgreSQL 16 (`npm run test:db`: approval, pricing tiers, MOQ, atomic stock reservation under concurrency, idempotent orders, GST totals, order lifecycle, offline payments, Razorpay webhook handling, invoices incl. PDF text, quotations, credit limits, admin reports, real SMTP delivery and failure/retry, photo upload and deletion, application documents, CSV import); a 20-step end-to-end run over HTTP against the production build (`scripts/live-flow.mjs`); `prisma validate`, `tsc --noEmit`, `next build`; live-server SEO checks (`npm run test:seo`): titles, descriptions, one H1, canonicals, Open Graph, JSON-LD, robots, sitemap, 301 redirect, 404s, route guards, contact form and rate limiting.
- **Not verified for the current release branch head:** the above test suite, the official Prisma migration (the original sandbox could not download Prisma's migration engine; a test-only SQL generator and `post-init.sql` were used instead), Razorpay calls, Google Analytics in a browser, Playwright (`npm run e2e`), real browser rendering or animation timing, screen-reader checks, and production deployment. The latest GitHub Actions run failed before creating any jobs, so it provides no build or test result.

## Known gaps
Still not built: multi-vendor seller onboarding and tenant isolation, brand and product moderation, dedicated seller business dashboard, retail customer dashboard, seller-specific invoice identity/billing builder and customer invoice centre, marketplace-ready payment gateway abstraction and split settlements, promotions/campaign manager, marketplace sales analytics and CRM, seller workspaces, retail checkout, multi-seller cart/order splitting, commission ledger and seller settlements, returns/disputes across sellers, manufacturer onboarding and supplier marketplace, an AI/ML recommendation engine, cross-page/cross-device comparison lists, product-specific custom-order workflow with production feasibility and quotation, demand forecasting, multi-currency checkout, multi-language content, WhatsApp integration, an S3-compatible storage driver (uploads use local disk), virus scanning of uploaded documents, email verification, a CSP header, a database-backed redirect editor, notification and SEO settings pages, a shared rate limiter, and a LICENSE (your choice). Known limitation: missing product/category URLs return a correct 404 + noindex but render their text after JavaScript loads (`docs/TROUBLESHOOTING.md`). Notifications other than the contact-form email are sent once and not retried automatically.

## Review before production
GST rates per product, intra/inter-state logic, shipping GST rate, state-code table and invoice layout are drafts that need review by your tax adviser. Invoices carry a DRAFT notice until `invoiceDraft` is set to false.


## Automated brand discovery (foundation)
VAYRO now has a documented discovery pipeline and database entities for configured sources, brand candidates, product candidates, image-rights evidence and auditable sync runs. Candidates are deliberately isolated from the live catalogue: discovery never creates public products, inventory, seller authorization or pricing. User-added sources remain disabled until configured and reviewed; the built-in Wikidata source is enabled for metadata-only discovery. See [Automated Brand Discovery](docs/VAYRO-AUTOMATED-BRAND-DISCOVERY.md). The worker now supports public RSS/Atom and JSON feeds plus a built-in Wikidata footwear-manufacturer discovery connector. Admins can register/enable sources, run discovery, review brand/product candidates and verify brands. Only owner-verified brands appear in the public brand showcase; product candidates remain unpublished; candidate-to-product import is a later phase. Daily Vercel Cron is configured for production, subject to the production database migration and initial seed.
