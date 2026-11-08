"use client";
import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics";
/** Fires one GA4 event when mounted (only with consent). Used from server pages. */
export default function Track({ event, params }: { event: string; params?: Record<string, unknown> }) {
  const done = useRef(false);
  useEffect(() => { if (!done.current) { done.current = true; track(event, params); } }, [event, params]);
  return null;
}
