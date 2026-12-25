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

**Current implementation note:** the repository presently contains a single-operator wholesale/distributor workflow. The marketplace described here is the approved target architecture and feature scope, not a claim that multi-vendor functionality has already been implemented.
