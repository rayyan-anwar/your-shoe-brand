# Visual and motion system (developer: Rayyan Anwar)

The storefront, administrator workspace and distributor workspace share the R-Alpha-inspired midnight and champagne-gold identity. This is an original adaptation for a footwear wholesale product, not a copy of another site's content or logo.

## Visual direction
- Midnight canvas: `#080a0f`; layered graphite surfaces: `#10141c` and `#171d27`.
- Warm champagne gold: `#d1b477` for actions, links, focus states and restrained highlights.
- Soft ivory text: `#f2f0e9`; cool muted grey: `#a4a8b2`.
- Thin warm-metal borders, deep controlled shadows, restrained glass surfaces and cinematic radial lighting.
- Plus Jakarta Sans Variable for interface text and Fraunces Variable for display headings. Both fonts are self-hosted.

## Tokens
| Token | Value | Use |
|---|---|---|
| `--bg` | `#080a0f` | page canvas |
| `--surface` | `#10141c` | primary surfaces |
| `--surface-2` | `#171d27` | elevated surfaces and table heads |
| `--ink` / `--muted` | `#f2f0e9` / `#a4a8b2` | text |
| `--accent` | `#d1b477` | champagne-gold accent |
| `--btn-bg` / `--btn-ink` | gold gradient / `#111116` | primary action |
| `--line` / `--line-strong` | warm-metal translucent borders | separation |
| `--ease` | `cubic-bezier(.16,1,.3,1)` | motion |
| `--t-fast/base/slow` | 160 / 360 / 800 ms | durations |

## Components and motion
Utilities: `.btn`, `.btn-ghost`, `.btn-sm`, `.card`, `.lift`, `.glass`, `.pill`, `.band`, `.link-u`, `.rise`, `data-reveal`, `.hero`, `.hero-bg`, and `.scroll-progress`.

- Keep gold as an accent; do not flood large surfaces with metallic gradients.
- Use motion primarily through transform and opacity. Do not animate large box shadows.
- Keep the hero headline visible immediately for good Largest Contentful Paint.
- Blur is limited to the header and focused glass panels. Keep long lists opaque for low-end devices.
- On narrow screens, dashboard navigation becomes a horizontally scrollable strip.

## Accessibility
- Dark native controls are enabled with `color-scheme: dark`.
- Focus rings remain visible and gold is not the only carrier of status; status text remains present.
- Reduced-motion preferences disable movement and reveal transitions.
- Maintain readable text contrast and visible keyboard focus when introducing new components.

## Maintenance
Tokens and shared styles live in `src/app/globals.css`. Preserve server-rendered content and permission checks when changing presentation. Dashboards must not hide or bypass server-side authorization.


## VAYRO brand mark and animated logo
- The VAYRO wordmark and compact monogram are first-party brand assets; do not use a generic shoe icon or an unrelated stock logo.
- Use a restrained champagne-metal line reveal, short wordmark fade/clip reveal and one subtle highlight pass. The logo must settle to a clean static mark; no infinite pulsing, strobing or heavy blur.
- Provide a static SVG version for invoices, PDFs, email, print, favicons and environments that do not support motion.
- Respect `prefers-reduced-motion: reduce` by rendering the static mark immediately. Motion must not delay page interaction or cause layout shift.
- Use the animated lockup in the public site hero/loading transition only where it adds meaning; use the static mark in seller/customer dashboards, dense navigation and transactional documents.
- Keep “A marketplace by R-Alpha” as a secondary attribution, not part of the logo animation on every page.

## Transactional document branding
- Seller legal name, registered address and tax identity are the invoice issuer and must remain visually unambiguous.
- VAYRO logo/marketplace attribution appears in a separate, secondary block. Never let decorative branding obscure the issuer, GST details, tax breakdown, invoice number or legal notices.
- Invoice PDFs use static logos, high-contrast print styles and selectable text; no animation or background-only information.


## Locked VAYRO commerce homepage identity

The commerce-first VAYRO homepage is an approved, locked visual baseline. Preserve its Amazon/Flipkart-style shopping information architecture: marketplace header with search and account access, category navigation, campaign/hero area, category discovery, product discovery, wholesale entry and customer support/footer links. Preserve the midnight-black and champagne-gold R-Alpha visual identity, responsive layouts, spacing, typography, product-card treatment and navigation hierarchy. Do not replace it with a corporate/brand-only landing page or redesign these elements unless the user explicitly requests it.

The VAYRO infinity mark and assembled wordmark are part of the approved header identity. The champagne-gold SVG infinity draws on first; the five VAYRO letters then enter from distinct positions around the symbol, move independently, descend beneath it and align into the final wordmark. The assembled letters remain visible after the one-time sequence. Keep the motion lightweight, avoid aggressive glow or continuous flashing, and preserve a fully static VAYRO wordmark under `prefers-reduced-motion`. Transactional documents and print assets must use a static mark.
