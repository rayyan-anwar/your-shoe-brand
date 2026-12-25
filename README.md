# YOUR SHOE BRAND – B2B wholesale platform (stages 1–6)
Developer: Rayyan Anwar. Next.js 16 · TypeScript · Prisma 6 (client engine + `@prisma/adapter-pg`) · PostgreSQL · Zod · argon2id.
Branding is a placeholder. Nothing here invents business details: configure them via `PUT /api/admin/settings/business`.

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

## Buying tools added
- **Guided footwear finder** (`/finder`): filters the published catalogue by keyword, product type, material and brand. This is deterministic catalogue search, not an AI model or an invented recommendation engine.
- **Side-by-side product comparison** (`/products`): buyers can select up to three styles on the current catalogue result page and compare category, brand, type, material, MOQ and in-stock status. No wholesale prices or private inventory counts are exposed.
- **Custom shoe order enquiries** (`/custom-orders`): captures business contact details, target quantity and requested specifications through the existing validated, rate-limited enquiry endpoint. Submission requests a review; it does not promise production capacity or an automatic quote.
- **Distributor support centre** (`/dashboard/support`): signed-in users can submit support requests and view only support enquiries tied to their account email. The existing admin enquiry queue handles review.

## Visual design and motion
See `docs/DESIGN-SYSTEM.md` for tokens, utility classes, performance and accessibility rules. Fonts are self-hosted (no Google requests).

## Dashboards (stage 6)
Sign in at `/login`; staff land on `/admin`, everyone else on `/dashboard`. Every page re-checks the session and permission on the server (`src/lib/auth/guard.ts`); hiding a menu link is cosmetic only.
- **Admin** (`/admin/...`): overview (live totals, best sellers, low stock, recent activity), applications (review/approve/reject/request info), distributors (pricing group, discount, credit, suspend, purchase history), products (create, edit, publish/archive, tier editor, CSV export), inventory (audited stock adjustments), orders (status changes with shipment details, offline payments, invoices), quotations (price and send), sales report by day, settings (business profile, shipping, payment methods, coupons), audit log. Sales managers see only applications, orders, quotations and reports; approvals, payments, invoices, stock, settings and distributor terms are administrator-only.
- **Distributor** (`/dashboard/...`): overview with approval status and credit usage, wholesale catalogue with their own tier prices and availability, quick-order table with CSV import, checkout (Razorpay / bank transfer / COD / credit terms as enabled), orders with tracking and invoice links, quotations (request, accept, decline, convert), payment history, saved products, support centre and password change.

## Docs
`docs/DEPLOYMENT.md` (setup, production, launch checklist), `docs/API.md` (generated), `docs/ANALYTICS.md`, `docs/SEARCH-CONSOLE.md`, `docs/REDIRECTS.md`, `docs/TROUBLESHOOTING.md`, `docs/DESIGN-SYSTEM.md`. Regenerate the API list with `python3 scripts/gen-api-doc.py`.

## Verification status (be honest about this)
- **Previously recorded as passing:** unit tests (`npm test`, 73, including real AVIF/WebP encoding and PDF generation); 32 integration tests on a real PostgreSQL 16 (`npm run test:db`: approval, pricing tiers, MOQ, atomic stock reservation under concurrency, idempotent orders, GST totals, order lifecycle, offline payments, Razorpay webhook handling, invoices incl. PDF text, quotations, credit limits, admin reports, real SMTP delivery and failure/retry, photo upload and deletion, application documents, CSV import); a 20-step end-to-end run over HTTP against the production build (`scripts/live-flow.mjs`); `prisma validate`, `tsc --noEmit`, `next build`; live-server SEO checks (`npm run test:seo`): titles, descriptions, one H1, canonicals, Open Graph, JSON-LD, robots, sitemap, 301 redirect, 404s, route guards, contact form and rate limiting.
- **Not verified for the current release branch head:** the above test suite, the official Prisma migration (the original sandbox could not download Prisma's migration engine; a test-only SQL generator and `post-init.sql` were used instead), Razorpay calls, Google Analytics in a browser, Playwright (`npm run e2e`), real browser rendering or animation timing, screen-reader checks, and production deployment. The latest GitHub Actions run failed before creating any jobs, so it provides no build or test result.

## Known gaps
Still not built: an AI/ML recommendation engine, manufacturer onboarding and supplier marketplace, cross-page/cross-device comparison lists, product-specific custom-order workflow with production feasibility and quotation, demand forecasting, multi-currency checkout, multi-language content, WhatsApp integration, an S3-compatible storage driver (uploads use local disk), virus scanning of uploaded documents, email verification, a CSP header, a database-backed redirect editor, notification and SEO settings pages, a shared rate limiter, and a LICENSE (your choice). Known limitation: missing product/category URLs return a correct 404 + noindex but render their text after JavaScript loads (`docs/TROUBLESHOOTING.md`). Notifications other than the contact-form email are sent once and not retried automatically.

## Review before production
GST rates per product, intra/inter-state logic, shipping GST rate, state-code table and invoice layout are drafts that need review by your tax adviser. Invoices carry a DRAFT notice until `invoiceDraft` is set to false.
