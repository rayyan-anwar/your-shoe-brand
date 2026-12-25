import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import Analytics from "@/components/Analytics";
import ConsentBanner from "@/components/ConsentBanner";
import CookiePrefsButton from "@/components/CookiePrefsButton";
import MotionInit from "@/components/motion/MotionInit";
import SiteHeader from "@/components/SiteHeader";
import { isValidGaId } from "@/lib/consent";
import { LEGAL_LINKS, SITE_NAME, baseUrl } from "@/lib/site";
const base = baseUrl();
export const metadata = {
  ...(base ? { metadataBase: new URL(base) } : {}),
  title: { default: "Footwear Marketplace | VAYRO", template: "%s | VAYRO" },
  description: "Discover footwear brands, shop retail collections or access wholesale footwear from approved sellers. A marketplace by R-Alpha.",
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_IN" }, twitter: { card: "summary_large_image" },
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
};
export const viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#080a0f" }, { media: "(prefers-color-scheme: dark)", color: "#080a0f" }] };
// The tiny inline script marks the page as "motion-capable" before first paint, so reveal-on-scroll never flashes. Without JS everything simply shows.
export default function Root({ children }: { children: ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID; const ga = isValidGaId(gaId) ? gaId : null;
  return (<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('motion')" }} /></head>
    <body><div className="scroll-progress" aria-hidden="true" /><SiteHeader />{children}
      <footer><nav aria-label="Footer" className="foot-links">{LEGAL_LINKS.map(([l, h]) => <Link key={h} className="link-u" href={h}>{l}</Link>)}{ga && <CookiePrefsButton />}</nav><p>{SITE_NAME} is a footwear marketplace by R-Alpha. Seller and product listings are subject to platform approval.</p></footer>
      {ga && <><ConsentBanner /><Analytics gaId={ga} /></>}<MotionInit /></body></html>);
}
