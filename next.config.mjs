import { readFileSync } from "node:fs";
// Permanent moves live in redirects.config.json: [{ "source": "/old", "destination": "/new" }]. 301 by default. See docs/REDIRECTS.md.
const moves = JSON.parse(readFileSync(new URL("./redirects.config.json", import.meta.url), "utf8"));
const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];
export default {
  poweredByHeader: false,
  serverExternalPackages: ["pdfkit", "sharp"], // pdfkit reads font files from disk, so it must not be bundled
  async redirects() { return moves.map((r) => ({ source: r.source, destination: r.destination, statusCode: r.statusCode ?? 301 })); },
  async headers() { return [{ source: "/:path*", headers }]; },
};
