"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Site-wide motion layer: accessible scroll reveals, count-up stats, and micro-interactions. */
export default function MotionInit() {
  const path = usePathname();
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealTargets = [...document.querySelectorAll<HTMLElement>(
      "[data-reveal], .vayro-shop > section:not(.shop-hero), .shop-product-card, .shop-category-tile"
    )].filter((el) => !el.classList.contains("is-in"));
    revealTargets.forEach((el, index) => {
      if (!el.hasAttribute("data-reveal")) el.setAttribute("data-reveal", "");
      if (!el.style.getPropertyValue("--i")) el.style.setProperty("--i", String(Math.min(index % 6, 5)));
    });

    const countTargets = [...document.querySelectorAll<HTMLElement>("[data-count-up]")];
    const countIO = "IntersectionObserver" in window ? new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target as HTMLElement; countIO?.unobserve(el);
      const target = Number(el.dataset.countUp);
      if (!Number.isFinite(target)) return;
      if (reduce) { el.textContent = new Intl.NumberFormat().format(target); return; }
      const duration = 1100, start = performance.now();
      const prefix = el.dataset.countPrefix ?? "", suffix = el.dataset.countSuffix ?? "";
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration), eased = 1 - Math.pow(1 - t, 3);
        el.textContent = prefix + new Intl.NumberFormat().format(Math.round(target * eased)) + suffix;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), { threshold: 0.5 }) : null;
    if (countIO) countTargets.forEach((el) => countIO.observe(el));
    else countTargets.forEach((el) => { const target = Number(el.dataset.countUp); if (Number.isFinite(target)) el.textContent = new Intl.NumberFormat().format(target); });

    const revealIO = reduce || !("IntersectionObserver" in window) ? null : new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target as HTMLElement; revealIO?.unobserve(el); el.classList.add("is-in");
      window.setTimeout(() => { el.removeAttribute("data-reveal"); el.classList.remove("is-in"); }, 1100 + (Number(el.style.getPropertyValue("--i")) || 0) * 80);
    }), { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    if (reduce || !("IntersectionObserver" in window)) revealTargets.forEach((el) => el.classList.add("is-in"));
    else revealTargets.forEach((el) => revealIO?.observe(el));

    const onInvalid = (event: Event) => {
      const form = (event.target as HTMLElement | null)?.closest("form");
      if (!form) return;
      form.classList.remove("form-shake"); void form.offsetWidth; form.classList.add("form-shake");
      window.setTimeout(() => form.classList.remove("form-shake"), 520);
    };
    const onPointerDown = (event: Event) => {
      const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("button, .btn");
      if (!button || button.matches(":disabled")) return;
      button.classList.remove("is-squeezing"); void button.offsetWidth; button.classList.add("is-squeezing");
      window.setTimeout(() => button.classList.remove("is-squeezing"), 240);
    };
    const onBasketAdded = (event: Event) => {
      const button = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-basket-add]");
      if (!button || reduce) return;
      const flyer = document.createElement("span"); flyer.className = "basket-fly"; flyer.textContent = "＋";
      const rect = button.getBoundingClientRect(); flyer.style.left = `${rect.left + rect.width / 2}px`; flyer.style.top = `${rect.top + rect.height / 2}px`;
      document.body.append(flyer);
      const target = document.querySelector<HTMLElement>("[data-basket-target]");
      const end = target?.getBoundingClientRect();
      if (end) { flyer.style.setProperty("--fly-x", `${end.left - rect.left}px`); flyer.style.setProperty("--fly-y", `${end.top - rect.top}px`); }
      requestAnimationFrame(() => flyer.classList.add("is-flying"));
      window.setTimeout(() => flyer.remove(), 760);
    };
    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("vayro:basket-added", onBasketAdded);
    let raf = 0;
    const move = (ev: PointerEvent) => {
      const card = (ev.target as Element | null)?.closest?.<HTMLElement>(".lift"); if (!card) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { const r = card.getBoundingClientRect(); card.style.setProperty("--mx", `${ev.clientX - r.left}px`); card.style.setProperty("--my", `${ev.clientY - r.top}px`); });
    };
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) document.addEventListener("pointermove", move, { passive: true });
    return () => {
      revealIO?.disconnect(); countIO?.disconnect();
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("vayro:basket-added", onBasketAdded);
      document.removeEventListener("pointermove", move); cancelAnimationFrame(raf);
    };
  }, [path]);
  return null;
}
