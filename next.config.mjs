import { readFileSync } from "node:fs";
// Permanent moves live in redirects.config.json: [{ "source": "/old", "destination": "/new" }]. 301 by default. See docs/REDIRECTS.md.
const moves = JSON.parse(readFileSync(new URL("./redirects.config.json", import.meta.url), "utf8"));
const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Cross-Origin-Resource-Policy", value: "same-site" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "Origin-Agent-Cluster", value: "?1" },
  { key: "Content-Security-Policy", value: "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self' https://api.razorpay.com; script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://www.google-analytics.com https://region1.google-analytics.com; frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com; media-src 'self' blob: https:; upgrade-insecure-requests" },
];
export default {
  poweredByHeader: false,
  serverExternalPackages: ["pdfkit", "sharp"], // pdfkit reads font files from disk, so it must not be bundled
  async redirects() { return moves.map((r) => ({ source: r.source, destination: r.destination, statusCode: r.statusCode ?? 301 })); },
  async headers() { return [{ source: "/:path*", headers }]; },
};
