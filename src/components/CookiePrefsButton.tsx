"use client";
export default function CookiePrefsButton() { return <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.dispatchEvent(new Event("open-consent"))}>Cookie preferences</button>; }
