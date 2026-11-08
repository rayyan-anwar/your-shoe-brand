"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
/** One observer for the whole site: reveals `[data-reveal]` elements when they scroll into view and drives the card pointer-glow. */
export default function MotionInit() {
  const path = usePathname();
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)")];
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("is-in")); return; }
    const timers: number[] = [];
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target as HTMLElement; io.unobserve(el); el.classList.add("is-in");
      // After the reveal finishes, hand the element back to its normal styles so hover transitions are not delayed by the stagger.
      timers.push(window.setTimeout(() => { el.removeAttribute("data-reveal"); el.classList.remove("is-in"); }, 1100 + (Number(el.style.getPropertyValue("--i")) || 0) * 80));
    }), { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    els.forEach((e) => io.observe(e));
    let raf = 0;
    const move = (ev: PointerEvent) => {
      const card = (ev.target as Element | null)?.closest?.<HTMLElement>(".lift"); if (!card) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { const r = card.getBoundingClientRect(); card.style.setProperty("--mx", `${ev.clientX - r.left}px`); card.style.setProperty("--my", `${ev.clientY - r.top}px`); });
    };
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (fine) document.addEventListener("pointermove", move, { passive: true });
    return () => { io.disconnect(); timers.forEach(clearTimeout); document.removeEventListener("pointermove", move); cancelAnimationFrame(raf); };
  }, [path]);
  return null;
}
