"use client";

import { useEffect } from "react";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Drives the scroll effects from data attributes:
 * [data-reveal] fades in once, [data-scrub] lights up word by word, [data-steps] tracks the active step.
 */
export function ScrollEffects() {
  useEffect(() => {
    const steps = document.querySelector<HTMLElement>("[data-steps]");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scrubs = still ? [] : [...document.querySelectorAll<HTMLElement>("[data-scrub]")];

    let active = -1;
    const update = () => {
      for (const el of scrubs) {
        const box = el.getBoundingClientRect();
        if (box.bottom < -200 || box.top > innerHeight + 200) continue;
        const words = el.querySelectorAll<HTMLElement>(".word > span");
        const k = clamp((innerHeight * 0.85 - box.top) / (innerHeight * 0.45 + box.height));
        words.forEach((word, i) => {
          const on = clamp(k * (words.length + 5) - i) || 0;
          word.style.opacity = String(0.12 + on * 0.88);
          word.style.filter = on < 1 ? `blur(${(1 - on) * 5}px)` : "";
        });
      }
      if (!steps) return;
      const box = steps.getBoundingClientRect();
      const count = Number(steps.dataset.steps);
      const k = clamp(-box.top / Math.max(1, box.height - innerHeight));
      steps.style.setProperty("--progress", String(k));
      const next = Math.min(count - 1, Math.floor(k * count));
      if (next === active) return;
      active = next;
      steps.dataset.active = String(next);
      steps.querySelectorAll("[data-step]").forEach((el) => {
        el.classList.toggle("on", Number(el.getAttribute("data-step")) === next);
      });
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("shown");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    if (!still) {
      for (const el of document.querySelectorAll("[data-reveal]")) {
        if (el.getBoundingClientRect().top < innerHeight) continue;
        el.classList.add("armed");
        observer.observe(el);
      }
    }
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
      observer.disconnect();
    };
  }, []);
  return null;
}
