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
