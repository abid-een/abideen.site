"use client";

import { useEffect } from "react";
import { calm, scripted } from "@/lib/motion";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Drives the scroll effects from data attributes:
 * [data-reveal] fades in once, [data-steps] tracks the active step,
 * and the menu marks the section on screen.
 */
export function ScrollEffects() {
  useEffect(() => {
    if (!scripted()) return;
    const steps = document.querySelector<HTMLElement>("[data-steps]");
    const still = calm();

    const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav nav a[href^="#"]')];
    const places = links.map((link) => document.querySelector(link.hash));
    let active = -1;
    const update = () => {
      let here = -1;
      places.forEach((place, i) => {
        if (place && place.getBoundingClientRect().top < innerHeight * 0.4) here = i;
      });
      links.forEach((link, i) => {
        const box = places[i]?.getBoundingClientRect();
        if (i === here && box && box.bottom > 0) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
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
