"use client";
import { CONSENT_COOKIE, parseConsent, readCookie } from "./consent";
type W = Window & { gtag?: (...a: unknown[]) => void; __gaReady?: boolean; __gaQueue?: [string, Record<string, unknown>][] };
/** Sends a GA4 event only if the visitor has accepted analytics. Never pass personal data (names, emails, phone numbers, addresses, prices of private tiers). */
export function track(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return; const w = window as unknown as W;
  if (parseConsent(readCookie(CONSENT_COOKIE, document.cookie))?.analytics !== true) return;
  if (w.__gaReady && w.gtag) w.gtag("event", name, params); else (w.__gaQueue ??= []).push([name, params]);
}
