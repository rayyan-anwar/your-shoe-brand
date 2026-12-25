# Deployment guide (developer: Rayyan Anwar)
Written from what was run in a Linux sandbox. Anything marked **not verified** was not run. Hosting prices and free-tier limits change: check each provider's current page before choosing; no service below is promised to stay free.

## 1. Local setup
1. Node 22 (Next.js 16 needs a current Node). `npm ci`.
2. Copy `.env.example` to `.env` and fill it in (see section 4).
3. Create a PostgreSQL database (16 recommended; any managed provider works).
4. **Create the real migration (once, on your machine):** `npx prisma migrate dev --create-only --name init`, open the new `prisma/migrations/*_init/migration.sql`, append the contents of `prisma/sql/post-init.sql` (stock CHECKs, partial unique indexes), then `npx prisma migrate dev`. Commit the `prisma/migrations` folder. The sandbox could not run Prisma's migration engine, so this step is **not verified here**; CI exercises the same schema with `prisma db push`.
5. `npm run db:seed` for sample data (flagged `isSample`; replace it with real products). No users are seeded.
6. `npm run dev`. Create the first administrator once: `POST /api/setup/admin` with `{setupToken, email, name, password}` where `setupToken` equals `FIRST_ADMIN_SETUP_TOKEN`. It works only while no admin exists. Then delete that variable.
7. Sign in at `/login`, then in `/admin/settings` fill the business profile (orders are refused until it exists), shipping and payment methods.

## 2. Tests
`npm test` (unit), `npm run typecheck`, `npm run build`. Database tests: create an empty database whose name contains `shoe_test`, then `TEST_DATABASE_URL=... npm run test:db` (**it wipes every table**). SEO checks against a running build: `SITE=https://your-domain npm run test:seo -- http://localhost:3000`. Browser tests: `npx playwright install chromium && npm run e2e` (**not run yet**). A full business flow over HTTP against a running build and an EMPTY database (setup, product, photo, application, approval, order, payment, invoice PDF, shipment): `node scripts/live-flow.mjs http://localhost:3000` (start the server with `FIRST_ADMIN_SETUP_TOKEN` and `RAZORPAY_*` set; the script reads `FIRST_ADMIN_SETUP_TOKEN` and `RAZORPAY_WEBHOOK_SECRET` from its own environment).

## 3. Production
- Build: `npm run build` then `npm run start` on any Node host (Vercel, a VPS, Docker). Run `npx prisma migrate deploy` against the production database before starting.
- Domain and HTTPS: point DNS at the host and enable its managed certificate. Set `NEXT_PUBLIC_SITE_URL` to the final `https://` origin **before building** (it is inlined into the build). Without it the sitemap is empty and canonical URLs are relative.
- Database: use a managed PostgreSQL with backups and a connection pooler if the host is serverless. Use a least-privilege database user (no superuser).
- Rate limiting is in memory per server instance: on serverless or multiple instances it is weak. Put a shared limiter (for example Redis) in front before real traffic. **Not built.**
- **Uploads** use Cloudflare R2 when all four `R2_*` variables are set. Create an R2 bucket and an S3 API token scoped to that bucket, then add the account ID, access key ID, secret access key and bucket name to Vercel Preview and Production environment variables. The app signs S3-compatible GET/PUT/DELETE requests directly, so no SDK dependency is required. Public images are served from `/media/...` with year-long caching; originals and documents remain private. On Vercel, uploads fail with a clear configuration error until R2 is connected; they are never written to ephemeral local disk. For local development, `STORAGE_DIR` continues to use local disk.
- Photos are converted to AVIF + WebP + a JPEG fallback with `sharp`; documents get no virus scanning.
- Logs: errors are logged without request bodies. Watch your host's log stream for `api error` and `notification failed`.

## 4. Environment variables
| Variable | Needed for | Notes |
|---|---|---|
| `DATABASE_URL` | everything | PostgreSQL connection string |
| `NEXT_PUBLIC_SITE_URL` | SEO | final https origin, no trailing slash |
| `FIRST_ADMIN_SETUP_TOKEN` | first admin | 16+ random characters; remove after use |
| `EMAIL_SERVER_HOST/PORT/USER/PASSWORD`, `EMAIL_FROM`, `CONTACT_EMAIL` | email | any SMTP service (needs an account; some charge). `CONTACT_EMAIL` receives staff notifications |
| `IP_HASH_SALT` | contact form | random string |
| `STORAGE_DIR` | local uploads | development only, default `./storage` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | persistent uploads on Vercel | Cloudflare R2 bucket and S3 API credentials; configure in both Preview and Production |
| `RAZORPAY_KEY_ID/KEY_SECRET/WEBHOOK_SECRET` | online payment | needs a Razorpay account. Use `rzp_test_` keys first; test or live is detected from the prefix |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | analytics | see docs/ANALYTICS.md |
| `GOOGLE_SITE_VERIFICATION` | Search Console | see docs/SEARCH-CONSOLE.md |

## 5. Payments
In the Razorpay dashboard add a webhook to `https://your-domain/api/payments/razorpay/webhook` with the same secret as `RAZORPAY_WEBHOOK_SECRET`, events `payment.captured`, `order.paid` and `payment.failed`. Turn on "Online payment" in `/admin/settings`. **Live Razorpay calls were never made in the sandbox**; test with `rzp_test_` keys and Razorpay's test cards before going live. If keys are missing, online payment is refused and bank transfer still works.

## 6. Email
Without SMTP settings nothing is sent: notification rows stay `QUEUED`. With SMTP, `SENT` means the mail server accepted the message, not that it was read. Failed contact-form emails show as FAILED in `/admin/enquiries` with a Resend button. WhatsApp is **not built**.

## 7. Launch checklist
- [ ] Real migration committed and applied; first admin created; setup token removed.
- [ ] Business profile, shipping, payment settings saved; invoices reviewed by your tax adviser, then "draft" switched off.
- [ ] Legal pages edited in `/admin/content` and reviewed by a lawyer.
- [ ] Sample products replaced; stock and tiers real.
- [ ] Razorpay test payment and webhook completed; then live keys.
- [ ] Place a test order end to end (apply, approve, order, pay, invoice, ship).
- [ ] GA and Search Console set up; sitemap submitted.
- [ ] Shared rate limiter and backups in place.
