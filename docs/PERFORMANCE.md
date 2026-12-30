# VAYRO performance notes

## Images

Product uploads are already normalized by `src/lib/images.ts` with Sharp. The upload pipeline writes responsive WebP and AVIF widths plus a JPEG fallback, strips EXIF metadata, and keeps the original private. `ProductPicture` selects AVIF/WebP and lazy-loads non-priority images; only the first hero image is eager/high priority. External brand-discovery photos remain third-party URLs and are not rewritten or re-hosted by this pipeline.

## Catalogue

- Search navigation is debounced by 450 ms in `DebouncedSearchInput`.
- Catalogue results use bounded page sizes (maximum 48) and Previous/Next navigation.
- Product detail data now returns variant availability from its existing product query instead of issuing a second per-product variant query.
- Admin and seller product creation batch size/colour lookup, variant inserts, and opening-stock movements instead of performing sequential queries per variant.

## Redis

Public catalogue and product reads use the optional Upstash Redis REST cache. Cache entries have short TTLs and a versioned namespace; product, category, and stock mutations bump the namespace version. Redis failures fall back to PostgreSQL and do not take the shop offline.

Configure these server-only Vercel environment variables to activate shared caching:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Without both values, the cache safely bypasses Redis. Never expose the token through a `NEXT_PUBLIC_` variable.
