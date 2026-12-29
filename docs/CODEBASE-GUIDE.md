# VAYRO Codebase Guide

This guide explains where the code lives and how to make changes without having to understand the whole application first.

The repository is intentionally kept editable. There are no product, page, component, or styling areas that contributors must treat as permanently locked. Change the implementation when the requirement calls for it, while keeping the business rules and tests intact.

## Start here

| If you want to change... | Start in... |
| --- | --- |
| Homepage content and layout | `src/app/page.tsx` and the relevant storefront styles |
| A page or URL | The matching folder under `src/app/` |
| An API endpoint | The matching `src/app/api/**/route.ts` file |
| Marketplace business rules | `src/lib/services/` |
| Shared helpers and validation | `src/lib/` |
| Database tables and relations | `prisma/schema.prisma` and `prisma/migrations/` |
| Shared UI components | `src/components/` |
| Global styles and design tokens | `src/app/globals.css` and the relevant feature stylesheet |
| Automated checks | `tests/` and `e2e/` |
| One-off maintenance tasks | `scripts/` |

## How the application is organised

- **`src/app/`** contains the Next.js App Router pages, layouts and route handlers. Keep route handlers focused on HTTP concerns: read input, validate it, call the service, and return a response.
- **`src/components/`** contains reusable interface pieces. Prefer a small component with a clear purpose over repeating the same markup on several pages.
- **`src/lib/services/`** contains application workflows and marketplace operations. This is the preferred home for reusable business logic that is used by API routes or multiple pages.
- **`src/lib/`** contains shared utilities such as authentication, validation, pricing, money, tax, shipping, invoices, formatting and database access.
- **`prisma/`** contains the database schema, migrations and seed scripts. A schema change must be accompanied by a migration.
- **`tests/` and `e2e/`** protect business rules and user journeys. Update or add tests when behaviour changes.
- **`docs/`** contains the API, deployment, design-system, architecture and operational notes.

## Readable-code rules

1. Use descriptive names. Prefer `approvedProductCount` over `n`, and `calculateSellerPayout` over `processData`.
2. Use normal formatting and one logical action per line. Do not compress application code into dense one-line expressions.
3. Keep functions focused. Split a long function when it handles multiple distinct jobs, but do not create abstractions that make simple code harder to follow.
4. Keep TypeScript types explicit at boundaries. Validate untrusted request data with the existing Zod patterns before using it.
5. Keep database reads and writes in the existing data/service layer where practical. Avoid duplicating the same query or business rule in multiple route handlers.
6. Keep page components focused on composing the page. Move reusable interface sections into named components when that makes them easier to understand or reuse.
7. Use comments to explain intent, constraints or non-obvious decisions. Do not add comments that merely repeat the next line of code.
8. Use the existing design tokens and shared styles before adding new hard-coded colours, spacing values or effects.
9. Preserve accessibility: semantic HTML, labels, keyboard support, visible focus and reduced-motion support.
10. Never add fake product listings, stock, prices, seller identities, GST details or payment confirmations to make a screen look populated.
11. Never expose secrets in source code. Use environment variables and update `.env.example` with safe placeholder names only.
12. Do not remove authorization checks because a navigation item is hidden. Every protected page and API must continue to enforce access on the server.

## Safe change workflow

Run these checks before opening a pull request:

```bash
npm test
npm run typecheck
npm run build
```

For changes that affect browser journeys, also run:

```bash
npm run e2e
```

For database-backed integration tests, use the dedicated test database and the documented command:

```bash
npm run test:db
```

Do not run migrations, seed scripts or destructive tests against production. Review the diff before merging, and verify the Vercel preview before promoting a change to production.

## Marketplace rules that must remain explicit

- Seller applications, seller brands and product listings require R-Alpha approval before public publication.
- Public catalogue pages show approved, published products only.
- Seller pickup and customer-paid delivery are the current shipping model.
- The seller is the invoice issuer when seller billing is configured; VAYRO is shown separately as the marketplace.
- Payments, refunds, invoices, tax and settlements must use verified provider/database results. A UI success message is not proof of payment.
- Keep admin, seller and customer permissions separate and enforce them on the server.

## Motion and interaction

- The VAYRO discovery tiles are intentionally static. Do not add auto-rotation, 3D tilt, orbiting or hover animation to those tiles unless the product owner explicitly asks.
- Subtle entrance motion may be used on surrounding page sections, provided it does not move the tiles or delay access to content.
- Respect `prefers-reduced-motion`. Keep interaction feedback short and useful rather than decorative.

## Before refactoring existing code

Do not rewrite a whole feature just to change its formatting. First identify its route, service, data model and tests. Make small, reviewable changes, preserve current behaviour, and run the relevant checks after each step. A broad refactor should be split into focused pull requests so a regression can be found and reversed quickly.
