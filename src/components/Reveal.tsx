"use client";

import { useEffect } from "react";

/** Keeps the menu readable on the accent colour, hides [data-reveal] elements below the fold, then shows each one as it scrolls in. */
export function Reveal() {
  useEffect(() => {
    const nav = document.querySelector(".nav");
    const project = document.querySelector(".project");
    if (!nav || !project) return;
    const update = () => {
      const box = project.getBoundingClientRect();
      nav.classList.toggle("on-accent", box.top < 36 && box.bottom > 36);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
    for (const el of document.querySelectorAll("[data-reveal]")) {
      if (el.getBoundingClientRect().top < innerHeight) continue;
      el.classList.add("armed");
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);
  return null;
}
