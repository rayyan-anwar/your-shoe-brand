export const SITE_NAME = "YOUR SHOE BRAND";
/** Production origin from NEXT_PUBLIC_SITE_URL. Returns null when unset or invalid, so metadata never falls back to localhost or staging URLs. */
export const baseUrl = () => { const u = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, ""); return u && /^https?:\/\/[^\s/]+/.test(u) ? u : null; };
export const absoluteUrl = (path: string, base: string | null = baseUrl()) => (base ? base + (path.startsWith("/") ? path : `/${path}`) : path);
export const LEGAL_LINKS: [string, string][] = [["About", "/about"], ["Contact", "/contact"], ["Privacy policy", "/privacy-policy"], ["Shipping policy", "/shipping-policy"], ["Wholesale terms", "/wholesale-terms"], ["Returns and refunds", "/returns-policy"], ["Cancellation", "/cancellation-policy"], ["Payment terms", "/payment-terms"], ["Distributor agreement", "/distributor-agreement"]];
