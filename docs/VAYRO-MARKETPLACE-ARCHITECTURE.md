# VAYRO Marketplace Architecture

**Product:** VAYRO  
**Parent company:** R-Alpha  
**Positioning:** Multi-brand footwear marketplace for retail and wholesale  
**Publishing policy:** Seller-submitted brands and products require R-Alpha approval before public listing.

## 1. Product definition

VAYRO is a marketplace operated by R-Alpha. It is not limited to R-Alpha's own footwear and is not a self-service website builder. Independent footwear brands, manufacturers and distributors can apply to join, manage a seller workspace after approval, and list footwear on the shared VAYRO marketplace.

VAYRO's own collection may be listed as a first-party seller using the same catalogue, order and reporting rules as other brands. First-party ownership must be disclosed internally and must not bypass publication, stock, pricing or audit controls.

## 2. Marketplace audiences and channels

- **Retail (B2C):** individual customers discover and purchase eligible products.
- **Wholesale (B2B):** retailers, resellers and distributors request access to trade pricing and place MOQ-based bulk orders.
- **Brands and sellers:** independent footwear brands apply, submit brand identity and products, manage stock, orders and fulfilment.
- **Manufacturers:** factories can apply as sellers or manufacturing partners. A separate supplier marketplace is a later phase; manufacturing capability must not be implied until verified.
- **R-Alpha operations:** platform administrators verify sellers, moderate brands/products, manage disputes, configure fees and monitor marketplace health.

## 3. Roles and access boundaries

| Role | Capabilities |
|---|---|
| Visitor | Browse approved public brands and products; register or enquire |
| Retail customer | Manage profile, addresses, retail cart, orders, returns and reviews |
| Wholesale buyer | Apply for trade access; after approval see permitted wholesale prices, MOQ and trade checkout |
| Seller owner | Submit business/brand verification, manage own approved store, products, inventory, orders and fulfilment |
| Seller staff | Scoped seller tasks assigned by seller owner; no access to another seller |
| Marketplace moderator | Review seller, brand and product submissions; request changes, approve or reject |
| Marketplace administrator | Full platform configuration, seller controls, commission/settlement oversight, disputes, audit and reporting |
| First-party VAYRO operator | Seller-side operations for VAYRO-owned catalogue, under the same platform policies |

All authorization must be enforced server-side. Seller queries must be scoped by the authenticated seller membership, never by an untrusted request parameter. Administrative actions and status changes must be audited.

## 4. Seller and brand approval lifecycle

1. Seller creates an account and submits a seller application.
2. Seller provides legal/business identity, contact details, address, tax details where applicable, bank/settlement details, brand ownership or authorization evidence, and acceptance of marketplace terms.
3. R-Alpha reviews the seller application and can approve, reject or request more information.
4. An approved seller may create a brand profile and submit products.
5. Each brand profile and each product listing enters a moderation queue.
6. Only approved, active brands and approved, published products are visible in public search, category pages, feeds and sitemaps.
7. Changes to sensitive fields (brand ownership, legal identity, product claims, pricing rules) may trigger re-review.
8. R-Alpha can suspend a seller, brand or listing. Suspension immediately removes public visibility and blocks new orders while preserving records for support, refunds and audit.

**Default-deny rule:** new seller, brand and product records are private/pending until approved. No auto-publishing path is allowed.

Suggested states:
- Seller: PENDING, NEEDS_INFO, APPROVED, REJECTED, SUSPENDED
- Brand: DRAFT, PENDING_REVIEW, NEEDS_CHANGES, APPROVED, REJECTED, SUSPENDED
- Product: DRAFT, PENDING_REVIEW, NEEDS_CHANGES, PUBLISHED, REJECTED, ARCHIVED, SUSPENDED

## 5. Domain model direction

The current single-operator distributor/catalogue model must evolve to a tenant-aware marketplace model. Proposed entities and relationships:

- User and Membership: a user can hold a role within one or more seller organisations.
- Seller: legal/business account, verification status, payout configuration and platform status.
- SellerMember: seller-scoped membership and permissions.
- Brand: belongs to a seller; has public profile, brand assets, ownership evidence and moderation status.
- Product: belongs to exactly one seller and one brand; includes category, descriptions, size/colour variants, media, MOQ and listing status.
- InventoryLocation / InventoryItem: seller-owned stock by location and variant.
- PriceList / PriceRule: retail price, seller-specific wholesale price, buyer-group price and quantity breaks.
- Cart / Order / OrderLine: each line records seller, product, variant, price and tax snapshots at purchase time.
- SellerOrder or fulfilment group: splits a multi-seller customer checkout into independently fulfilable seller shipments while retaining one buyer-facing checkout.
- CommissionRule / PlatformFee: transparent marketplace fee rules with effective dates and immutable order snapshots.
- Settlement / Payout: seller payable, fees, refunds, reserves and payout reconciliation.
- ReturnRequest / Dispute: buyer support and seller response workflow.
- Review: verified-purchase reviews with moderation and seller/product scope.
- ModerationCase / AuditEvent: immutable record of submission, decision, actor, reason and timestamps.

Do not implement these as loose JSON blobs. Use relational foreign keys, unique constraints and indexes. Use explicit decimal money fields and store currency with each amount. Keep GST/tax calculation and invoice ownership under a reviewed legal/tax design.

## 6. Marketplace transaction flow

### Retail
Browse approved listing → add products (possibly from multiple sellers) → checkout preview → payment authorization/capture → create order and seller fulfilment groups → seller dispatches own lines → tracking and delivery → returns/refunds/review.

### Wholesale
Buyer submits trade application → R-Alpha approves buyer and assigns buyer group → approved buyer sees permitted trade price and MOQ → request quote or place bulk order → seller confirms availability → payment/credit terms → seller fulfilment → invoice and reconciliation.

### Multi-seller checkout
A buyer may have one cart containing products from multiple sellers. The platform must calculate shipping, tax, discounts and fees per applicable seller/order line, then create seller-specific fulfilment groups. Payment allocation and refunds must be reconcilable. Do not launch multi-seller checkout until split-order, payment allocation, partial cancellation/refund and settlement tests pass. A safer initial release may constrain one checkout to one seller while the data model is prepared for multi-seller orders.

## 7. Platform revenue model

Configurable revenue streams:
- Commission per completed order, optionally category- or seller-specific.
- Seller subscription plans for advanced tools, if later introduced.
- Optional promoted placement with clear advertising disclosure.
- Seller onboarding or verification fees only if approved by R-Alpha policy and disclosed before payment.

No fee percentage is hard-coded in application logic. Store effective-dated rules and snapshot the applied fee on each order. Refund and cancellation commission treatment must be explicit.

## 8. Public experience and seller workspace

Public VAYRO:
- Marketplace home with approved brands and products.
- Brand directory and individual brand storefront pages.
- Search and filters for category, brand, size, material, price and availability.
- Separate retail and wholesale journeys with clear eligibility and price visibility.
- Product detail pages with seller identity, delivery/return information and stock status.
- Trust, seller verification and reporting mechanisms.

Seller workspace:
- Application and verification status.
- Brand profile and product submission/moderation status.
- Product, variant, image and inventory management.
- Retail and wholesale price lists, MOQ and quantity tiers.
- Seller-specific orders, packing, shipment and returns.
- Sales, fees, settlement and downloadable reports.
- Team members and permission management.

R-Alpha operations:
- Seller and buyer verification queues.
- Brand/product moderation queue with reasoned decisions.
- Seller suspension and listing takedown.
- Commission, payout, refund and dispute controls.
- Marketplace-wide analytics and audit log.

## 9. Security, trust and compliance requirements

- Enforce tenant isolation in every seller-facing query and mutation.
- Verify business identity and brand ownership/authorization before approval.
- Validate image/document type and size; scan uploaded files before staff downloads.
- Rate-limit registration, login, applications, reviews and enquiry endpoints.
- Use email verification and secure account recovery before seller activation.
- Keep payout/bank details private and encrypt sensitive values where appropriate.
- Record moderation decisions, seller changes, order adjustments, refunds and payouts in audit logs.
- Prevent sellers from changing platform fees, another seller's products, buyer private data or marketplace settings.
- Publish clear seller terms, buyer terms, privacy, returns, shipping, grievance and fee disclosures.
- Obtain Indian GST, consumer-protection, payment, marketplace and international trade advice before enabling the corresponding flows. This document is product architecture, not legal or tax advice.

## 10. Phased implementation plan

### Phase A — Brand and seller foundation
- Rename public experience to VAYRO with “A marketplace by R-Alpha” attribution.
- Add seller organisation and seller application models.
- Add brand profiles with mandatory R-Alpha approval.
- Add seller-scoped workspace and server-side tenant authorization.
- Add admin seller/brand review queues and audit events.
- Ensure all existing first-party catalogue records have an explicit owner.

### Phase B — Multi-brand catalogue
- Seller-owned product submissions and moderation.
- Brand storefronts and public brand directory.
- Seller-scoped variants, inventory, media and product imports.
- Search/filter by brand and seller; sitemap only approved listings.
- Seller-specific retail and wholesale pricing, MOQ and quantity tiers.

### Phase C — Marketplace orders
- Buyer retail accounts and wholesale buyer approval.
- Seller-aware cart and checkout.
- Seller fulfilment groups, shipment tracking, returns and partial refunds.
- Marketplace fee snapshots, seller ledger and settlement reconciliation.
- Payment-provider design validated for marketplace/platform settlements before live payouts.

### Phase D — Growth and operations
- Seller plans, promotions and clearly disclosed sponsored listings.
- Reviews, disputes, messaging and seller performance.
- Multi-currency and localisation after tax, payments and support readiness.
- Manufacturer sourcing/private-label programme only after partner verification and operational design.

## 11. Release gates

Do not describe VAYRO as a live multi-vendor marketplace until all of the following are verified:
- A seller can apply and cannot publish before R-Alpha approval.
- Admin can approve, reject, request information and suspend sellers/brands/listings.
- Seller A cannot read or mutate Seller B's data through UI, API, IDs or exports.
- Unapproved/suspended products never appear in public search, category pages, product APIs or sitemap.
- Retail and wholesale price visibility follows buyer eligibility.
- Order ownership, fulfilment, fees, refunds and seller balances reconcile.
- Automated tests cover authorization, moderation transitions, tenant isolation and marketplace order flows.
- Production payment, payout, tax, privacy and legal configuration is reviewed and tested.


## 12. Brand identity and animated VAYRO logo

- Create an original VAYRO wordmark and compact monogram, with a restrained midnight/black and champagne-gold visual system consistent with R-Alpha.
- Provide a lightweight SVG/CSS animation for the initial logo reveal: a precise line/monogram draw, subtle metallic highlight sweep and short wordmark reveal. Animation must finish quickly and settle into a static mark; no perpetual flashing, excessive glow or layout shift.
- Provide static SVG/PNG fallbacks for invoices, emails, print, low-power devices and users who prefer reduced motion.
- Respect `prefers-reduced-motion`, keyboard/accessibility needs and performance budgets. Never make the animation block navigation or page content.
- Keep the R-Alpha parent-company attribution in footer, About and legal pages; use VAYRO as the marketplace's primary customer-facing brand.

## 13. Seller business profile, invoice builder and billing

Each approved seller must have a business profile separate from the VAYRO platform profile. Seller-owned invoice identity must be configurable and validated before invoice issuance.

### Seller invoice profile
- Legal business name and trade/brand name.
- Registered/business address and contact details.
- GSTIN and state/place-of-supply details where applicable.
- Invoice prefix, numbering series, financial-year settings and authorised signatory details where legally applicable.
- Seller logo and optional seller-colour/branding settings, subject to document layout rules.
- Bank/payment instructions and terms, with sensitive details protected.
- Tax registration and invoice configuration status, with review/verification workflow.

### Invoice generation and presentation
- Generate seller-issued invoices under the seller's own legal name and tax identity, not under VAYRO's legal identity.
- Show a distinct **“Marketplace: VAYRO”** attribution with the VAYRO logo in a separate header/footer block. Never visually imply that VAYRO is the seller, manufacturer, shipper or tax supplier unless the actual transaction structure establishes that role.
- Support tax invoice, bill of supply where applicable, quotation/pro-forma, credit note and debit note workflows only after tax/legal review.
- Generate PDF and printable invoices; email/download from seller and customer dashboards.
- Snapshot issuer identity, buyer identity, line descriptions, HSN/SAC where relevant, quantities, taxable values, discounts, shipping, tax rates/amounts, currency and totals at issuance so later profile edits do not rewrite historical invoices.
- Use immutable invoice numbers; void/cancel with reason and issue the legally appropriate adjustment document instead of silently editing an issued invoice.
- Maintain invoice status, payment status, due dates, partial payments, credit terms, refunds and reconciliation.
- Keep draft invoices visibly marked as drafts; do not present drafts as valid tax invoices.
- Invoice layout can carry both seller's own name/logo and VAYRO's marketplace mark, with seller identity prominent as issuer and marketplace attribution clearly secondary.

### Customer billing access
- Customers see their own orders, invoices, receipts, refunds, credit notes and payment history only.
- Customers can download documents, request corrections, submit billing queries and maintain billing addresses/tax details.
- Customer-entered billing name/address/GSTIN is buyer information only; it must never let a customer impersonate a seller or issue an invoice on behalf of another business.

**Tax boundary:** GST applicability, invoice fields, e-invoicing/e-way bill thresholds, place-of-supply, marketplace operator/TCS obligations, seller-of-record and payment settlement treatment must be validated by a qualified Indian tax adviser and payment/legal partners before live invoicing. The platform must not infer legal roles from UI labels.

## 14. Role-specific dashboards

### Seller business dashboard
- Business profile, KYC/verification and payout readiness.
- Brand/store profile and approval status.
- Product catalogue, variants, images, stock and low-stock alerts.
- Retail and wholesale price lists, MOQ and quantity breaks.
- Orders, packing slips, shipments, delivery exceptions, cancellations and returns.
- Invoice builder, invoice series, customer billing records and outstanding balances.
- Payments received, refunds, platform commission, fees, settlements and payout reconciliation.
- Promotions, coupon eligibility, campaign performance and sponsored placement status.
- Sales analytics, product performance, conversion, repeat customers and downloadable reports.
- Customer enquiries, reviews, support tickets, staff accounts and role permissions.
- Notifications and audit trail.

Seller dashboards must be scoped to the authenticated seller organisation. Staff access is permission-based and seller owners can invite/revoke team members.

### Customer dashboard
- Profile, saved addresses and optional business billing profile.
- Retail and wholesale eligibility/application status.
- Cart, saved products, wishlists and recently viewed products.
- Orders grouped by seller with shipment tracking and delivery updates.
- Downloadable invoices, receipts, credit notes and payment history.
- Returns, cancellations, refunds, disputes and support requests.
- Reviews, product questions, notifications and privacy/security settings.
- Wholesale quotations, bulk order history and reorder tools for approved trade buyers.

A customer must only access their own personal data and documents, including when an order contains products from multiple sellers.

### R-Alpha marketplace administration
- Seller onboarding, KYC review, brand/product moderation and suspension.
- Customer and wholesale-buyer verification, abuse prevention and dispute escalation.
- Global order, payment, refund, fee, settlement and payout operations.
- Promotion approvals, campaign placement and advertising disclosure.
- Marketplace analytics, seller performance, fraud/risk queues and audit logs.
- Role-based access, admin MFA, sensitive-action confirmation and immutable audit records.

## 15. Payment gateway and money movement architecture

Implement a payment-provider abstraction rather than coupling checkout to a single gateway.

- Evaluate India-supported providers such as Razorpay, Cashfree and PayU, subject to current marketplace/platform product eligibility, underwriting and commercial approval.
- Support payment methods only when enabled by the selected provider and approved account: UPI, cards, net banking, wallets and other supported methods.
- Separate buyer payment collection from seller settlement/payout. A standard merchant checkout account must not be assumed to support marketplace split settlements.
- Select a provider product that explicitly supports the intended marketplace/partner settlement model. Verify onboarding/KYC, seller sub-accounts, split transfers, refunds, chargebacks, reserves, settlement timing and reconciliation.
- Use signed webhooks, idempotency keys, replay protection, event ledgers and reconciliation jobs. Never trust browser redirects as proof of payment.
- Support payment states, partial/full refunds, failed/pending payments, COD/bank transfer/manual reconciliation only where operationally supported.
- Store provider tokens/references, not raw card data. Never store CVV or sensitive payment credentials.
- Keep gateway secrets server-side, rotate keys and audit administrative changes.
- Do not enable live seller payouts until provider approval, settlement reconciliation and legal/tax review are complete.

## 16. Promotions, campaigns and growth tools

- Platform-wide and seller-funded coupon codes with eligibility, usage limits, dates, minimum basket, product/category/brand scope and budget caps.
- Percentage/fixed discounts, quantity/volume discounts, wholesale tier pricing, bundles and seasonal campaigns.
- Seller-specific promotions and R-Alpha-funded promotions with clear funding responsibility.
- Campaign landing pages, banners and curated collections, each subject to content approval.
- Sponsored product/brand placement with explicit advertising labels and ranking transparency.
- Referral/affiliate campaigns only after fraud controls and attribution rules exist.
- Promotion stacking rules, exclusions, tax treatment and discount allocation across multi-seller baskets must be deterministic and visible before checkout.
- Analytics for impressions, clicks, conversion, coupon redemption, revenue and campaign cost.

## 17. Sales, customer management and business intelligence

- Seller-level and marketplace-level dashboards for gross merchandise value, net sales, orders, average order value, refunds, cancellations, commission, contribution and payout status.
- Filters by date, seller, brand, product, category, channel, region, retail/wholesale and payment method.
- Product sales, stock ageing, sell-through, repeat purchase, customer cohorts and demand trends.
- Export CSV/XLSX/PDF with permission checks and audit trail; exports must never bypass tenant boundaries.
- Customer relationship tools: customer directory, consent-aware notes, enquiry history, support history and seller-specific communication.
- Notifications for new orders, low stock, payment updates, invoice due dates, returns, campaign results and settlement status.
- Metrics must define gross vs net sales, taxes, shipping, discounts and refunds consistently. Do not label GMV as seller revenue or platform income.

## 18. Additional platform capabilities

- Unified search, brand/category pages, product discovery, comparison and wishlists.
- Inventory reservations, stock movement ledger, returns-to-stock and warehouse/location support.
- Shipping rules, serviceability checks, labels, tracking, delivery exceptions and seller-specific fulfilment.
- Support centre, ticket ownership, escalation, FAQs and grievance workflow.
- Email/SMS/WhatsApp notification adapters with consent, templates, delivery status and retry queue.
- Reviews and Q&A with verified-purchase checks, moderation and abuse reporting.
- CMS for home page, banners, help pages, legal policies and SEO metadata.
- Internationalisation, multiple currencies and country-specific tax/shipping only after local compliance and payment readiness.
- Accessibility, responsive web app, installable PWA where appropriate, observability, backups, disaster recovery and incident response.

## 19. Expanded delivery phases

### Phase A — Marketplace identity and secure foundation
- VAYRO logo/wordmark system, animated reveal and static/reduced-motion fallbacks.
- R-Alpha attribution and marketplace public navigation.
- Seller organisations, seller applications, role/permission model and tenant isolation.
- R-Alpha seller, brand and product approval queues with audit history.

### Phase B — Multi-brand storefront and dashboards
- Seller workspace and customer dashboard.
- Brand pages, product submission/moderation and seller-scoped catalogue/inventory.
- Retail and wholesale buyer journeys, buyer verification and pricing visibility.
- Customer order history, seller-specific fulfilment and support.

### Phase C — Billing and payments
- Seller business profiles and invoice identity configuration.
- Seller-issued invoices carrying VAYRO marketplace attribution.
- Customer invoice/document centre and billing correction requests.
- Payment provider abstraction, gateway integration, webhook ledger, refunds and reconciliation.
- Seller settlement and payout workflow after provider approval.

### Phase D — Promotions and sales operations
- Seller/platform coupons, campaigns, sponsored placement disclosure.
- Seller and platform sales analytics, exports and customer management.
- Shipping, returns, disputes, notifications and operational tooling.

### Phase E — Scale and international readiness
- Multi-currency, localisation, country-specific payment/tax/shipping adapters.
- Verified manufacturer/private-label sourcing, partner integrations and advanced analytics.
- Reliability, security, compliance and disaster-recovery maturity.

## 20. Additional release gates

In addition to the release gates above:
- Seller can configure their legal invoice identity and logo; customer sees the seller as issuer and VAYRO only as marketplace attribution.
- Issued invoice snapshots and numbering remain immutable and auditable.
- Customer A cannot access Customer B's dashboard, order or invoice.
- Seller A cannot access Seller B's invoices, customer records, payments or reports.
- Payment webhooks are signature-verified and idempotent; refunds and settlements reconcile against provider statements.
- Seller payout cannot be initiated without verified seller KYC and an approved marketplace-capable payment provider.
- Promotions have explicit funding, eligibility, stacking, expiry and tax allocation rules.
- Analytics distinguish GMV, seller sales, platform commission, taxes, refunds and net settlement.
- Animated logo has static and reduced-motion fallbacks and passes performance/accessibility review.


**Current implementation note:** the repository presently contains a single-operator wholesale/distributor workflow. The marketplace described here is the approved target architecture and feature scope, not a claim that multi-vendor functionality has already been implemented.
