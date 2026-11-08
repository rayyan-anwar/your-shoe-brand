# Visual and motion system (developer: Rayyan Anwar)
Plain CSS tokens in `src/app/globals.css`, one tiny client component (`src/components/motion/MotionInit.tsx`), no animation library. Light by default; dark follows the system (`<html data-theme="dark|light">` forces one).

## Tokens
| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` / `--surface` / `--surface-2` | #f7f6f3 / #fff / #f0efeb | #0a0a0c / #121215 / #1a1a20 | page, cards, table header |
| `--ink` / `--muted` | #141416 / #585a61 | #f3f2ee / #a2a3ab | text |
| `--accent` (text, rings) | #7d5f26 bronze | #d4b97f champagne | links, glow, icons |
| `--btn-bg` / `--btn-ink` | #141416 / #fff | #d4b97f / #14110a | primary button |
| `--line` / `--line-strong` | 12% / 26% ink | 10% / 22% white | 1px borders |
| `--sh-sm/md/lg`, `--hi` | soft 2-3 layer shadows | deeper shadows + 1px top highlight | depth |
| `--ease` | cubic-bezier(.16,1,.3,1) | same | all entrances and hovers |
| `--t-fast/base/slow` | 160 / 360 / 800 ms | same | durations |
Fonts: Plus Jakarta Sans Variable (UI) and Fraunces Variable (display headings), self-hosted via `@fontsource-variable/*`.

## Utilities
`.btn` `.btn-ghost` `.btn-sm` · `.card` + `.lift` (hover rise, accent ring, pointer glow) · `.glass` (blur panel) · `.pill` · `.band` (feature panel) · `.link-u` (underline grows from the left) · `.rise` (hero entrance) · `data-reveal` (+ `style={stagger(i)}`) for scroll-in · `.hero` / `.hero-bg` (parallax glow) · `.scroll-progress` (CSS scroll timeline).
```tsx
<ul className="grid">{items.map((x, n) => <li key={x.id} className="card lift" data-reveal="" style={stagger(n % 6)}>…</li>)}</ul>
```

## Performance rules baked in
- Animated properties are `transform` and `opacity` only. Shadows and glows are pseudo-elements whose `opacity` fades, never animated `box-shadow` on big surfaces.
- The hero text uses a transform-only entrance, so it is painted immediately and Largest Contentful Paint is not delayed. Do not put `data-reveal` (opacity 0) on the main hero element.
- Scroll effects (progress bar, parallax) use CSS scroll-driven animations inside `@supports`; unsupported browsers simply show a static page.
- After a reveal ends, `MotionInit` removes `data-reveal` so hover transitions are not delayed by the stagger.
- Blur is limited to the sticky header and `.glass` panels; there is a solid fallback where `backdrop-filter` is missing. Keep `.glass` off long lists on low-end phones.

## Accessibility
`prefers-reduced-motion: reduce` removes all movement and keeps content visible; contrast of body, muted, accent, button and error text was computed at 5.5:1 or higher in both themes; focus rings are visible; content is in the server HTML (JS only adds the reveal).
Notes: the inline script in `layout.tsx` needs a CSP nonce or hash when the CSP is added in Stage 7. Dashboards inherit the tokens but not the hero effects.
