"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CONSENT_COOKIE, parseConsent, readCookie } from "@/lib/consent";
type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; __gaReady?: boolean; __gaQueue?: [string, Record<string, unknown>][]; [k: string]: unknown };
/** Loads GA4 only while the visitor has accepted analytics; withdrawing consent switches it off and clears its cookies. */
export default function Analytics({ gaId }: { gaId: string }) {
  const path = usePathname(); const [on, setOn] = useState(false);
  useEffect(() => { const sync = () => setOn(parseConsent(readCookie(CONSENT_COOKIE, document.cookie))?.analytics === true); sync(); window.addEventListener("consent-changed", sync); return () => window.removeEventListener("consent-changed", sync); }, []);
  useEffect(() => {
    const w = window as unknown as W;
    if (!on) { w[`ga-disable-${gaId}`] = true; w.__gaReady = false; document.cookie.split(";").map((c) => c.split("=")[0].trim()).filter((n) => n.startsWith("_ga")).forEach((n) => { document.cookie = `${n}=; Max-Age=0; Path=/`; document.cookie = `${n}=; Max-Age=0; Path=/; Domain=${location.hostname.replace(/^www\./, ".")}`; }); return; }
    w[`ga-disable-${gaId}`] = false; w.dataLayer = w.dataLayer || [];
    if (!w.gtag) { w.gtag = function () { (w.dataLayer as unknown[]).push(arguments); }; w.gtag("js", new Date()); w.gtag("config", gaId, { send_page_view: false }); const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`; document.head.appendChild(s); }
    w.__gaReady = true; (w.__gaQueue ?? []).splice(0).forEach(([n, p]) => w.gtag!("event", n, p));
  }, [on, gaId]);
  useEffect(() => { if (on) (window as unknown as W).gtag?.("event", "page_view", { page_path: path, page_title: document.title }); }, [on, path]); // pathname only: never send query strings
  return null;
}
