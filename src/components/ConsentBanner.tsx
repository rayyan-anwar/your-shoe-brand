"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CONSENT_COOKIE, parseConsent, readCookie, serializeConsent } from "@/lib/consent";
/** Equal-weight Accept / Reject buttons, no pre-ticked boxes. Shown only when analytics is configured (otherwise no optional cookies exist). */
export default function ConsentBanner() {
  const [open, setOpen] = useState(false), [custom, setCustom] = useState(false), [analytics, setAnalytics] = useState(false);
  useEffect(() => {
    const c = parseConsent(readCookie(CONSENT_COOKIE, document.cookie)); setAnalytics(c?.analytics === true); setOpen(!c);
    const reopen = () => { setCustom(true); setOpen(true); }; window.addEventListener("open-consent", reopen); return () => window.removeEventListener("open-consent", reopen);
  }, []);
  function save(a: boolean) {
    document.cookie = `${CONSENT_COOKIE}=${serializeConsent(a)}; Max-Age=15552000; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    setAnalytics(a); setOpen(false); setCustom(false); window.dispatchEvent(new CustomEvent("consent-changed"));
  }
  if (!open) return null;
  return (<div role="dialog" aria-labelledby="cb-h" aria-describedby="cb-d" className="consent glass"><h2 id="cb-h" style={{ fontSize: "1.1rem", fontFamily: "var(--font-sans)", fontWeight: 650 }}>Cookies and analytics</h2>
    <p id="cb-d" className="mute" style={{ margin: ".4rem 0" }}>We use one necessary cookie to keep you signed in. With your permission we also use Google Analytics to understand how the site is used. Nothing optional is loaded until you choose. <Link href="/privacy-policy">Privacy policy</Link></p>
    {custom && <div className="check"><input id="cb-a" type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} /><label htmlFor="cb-a">Allow analytics cookies</label></div>}
    <div className="actions" style={{ marginTop: ".75rem" }}>{custom ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => save(analytics)}>Save choice</button> : <><button type="button" className="btn btn-ghost btn-sm" onClick={() => save(false)}>Reject analytics</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => save(true)}>Accept analytics</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setCustom(true)}>Customise</button></>}</div></div>);
}
