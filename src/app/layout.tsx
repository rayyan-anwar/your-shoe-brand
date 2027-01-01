import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import "./storefront.css";
import "./vayro-motion.css";
import "./vayro-features.css";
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
  return (<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('motion');try{var t=localStorage.getItem('vayro-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}catch(e){}" }} /></head>
    <body><div className="scroll-progress" aria-hidden="true" /><SiteHeader /><div className="vayro-page-shell">{children}</div>
      <footer className="vayro-footer"><div className="vayro-footer-top"><div className="vayro-footer-brand"><strong>VAYRO</strong><span>FOOTWEAR MARKETPLACE</span><p>Discover footwear across brands. Shop retail or source wholesale through a marketplace by R-Alpha.</p></div><div><b>SHOP</b><Link href="/products">All footwear</Link><Link href="/products">Browse categories & footwear</Link><Link href="/finder">Shoe finder</Link><Link href="/stores">Seller directory</Link><Link href="/custom-orders">Custom orders</Link></div><div><b>BUSINESS</b><Link href="/become-a-distributor">Distributor application</Link><Link href="/brand-partnerships">Brand partnerships</Link><Link href="/products">Wholesale catalogue</Link><Link href="/contact">Business enquiries</Link></div><div><b>YOUR ACCOUNT</b><Link href="/login">Sign in</Link><Link href="/register">Customer sign up</Link><Link href="/dashboard">Orders & account</Link><Link href="/seller-login">Seller sign in</Link><Link href="/seller-register">Become a seller</Link><Link href="/contact">Help & support</Link><Link href="/trust">Trust centre</Link></div></div><nav aria-label="Legal and preferences" className="foot-links">{LEGAL_LINKS.map(([l, h]) => <Link key={h} className="link-u" href={h}>{l}</Link>)}{ga && <CookiePrefsButton />}</nav><p className="vayro-footer-note">{SITE_NAME} is a footwear marketplace by R-Alpha. Seller and product listings are subject to platform approval.</p></footer>
      {ga && <><ConsentBanner /><Analytics gaId={ga} /></>}<MotionInit /></body></html>);
}
