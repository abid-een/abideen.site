"use client";

import { useEffect, useRef } from "react";
import { drawJourney, SCENES, smooth, WORLD, type Camera } from "@/lib/journey";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Draws the line behind the page, travels along it over [data-journey] and shows all of it again over [data-finale]. */
export function Journey() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    const track = document.querySelector<HTMLElement>("[data-journey]");
    const finale = document.querySelector<HTMLElement>("[data-finale]");
    if (!canvas || !c || !track || !finale) return;
    const intro = track.querySelector<HTMLElement>("[data-intro]");
    const captions = [...track.querySelectorAll<HTMLElement>("[data-caption]")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let frame = 0;
    let stage = -1;
    let last = 0;
    let time = 0;

    const whole = (ground: number): Camera => {
      const middle = (WORLD.from + WORLD.to) / 2;
      if (width >= 760) return { x: middle, ground, zoom: width / (WORLD.to - WORLD.from + 260) };
      // Too long for a phone, so drift along it instead.
      return { x: still ? 1000 : middle - Math.cos(time * 0.11) * 1700, ground, zoom: 0.24 };
    };
    const close = (i: number): Camera => {
      const ground = height * (width < 760 ? 0.52 : 0.6);
      return { x: SCENES[i].x, ground, zoom: Math.max(0.35, Math.min(width / 1240, (ground - 84) / 550)) };
    };

    const draw = (now: number) => {
      frame = 0;
      const step = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const box = track.getBoundingClientRect();
      const end = finale.getBoundingClientRect();
      const ending = end.top < height;
      if (box.bottom < 0 && !ending) return;
      time = still ? 7 : time + step;

      let camera: Camera;
      if (ending) {
        camera = whole(height * 0.84);
      } else {
        const goal = clamp(-box.top / (box.height - height)) * SCENES.length;
        stage = stage < 0 || still ? goal : mix(stage, goal, 1 - Math.exp(-step * 7));
        const from = Math.min(SCENES.length - 1, Math.floor(stage));
        const k = smooth(clamp((stage - from) / 0.62));
        const a = from ? close(from - 1) : whole(height * 0.82);
        const b = close(from);
        camera = { x: mix(a.x, b.x, k), ground: mix(a.ground, b.ground, k), zoom: a.zoom * (b.zoom / a.zoom) ** k };
        // Zoom out a little on the way between two scenes.
        if (from) camera.zoom *= 1 - 0.16 * Math.sin(k * Math.PI);
        if (intro) {
          const gone = clamp(stage * 4.2);
          intro.style.opacity = String(1 - gone);
          intro.style.transform = `translateY(${-gone * 70}px)`;
        }
        captions.forEach((caption, i) => {
          const at = stage - i;
          const seen = clamp((at - 0.36) / 0.2) * (i === captions.length - 1 ? 1 : clamp((1.14 - at) / 0.12));
          caption.style.opacity = String(seen);
          caption.style.transform = `translateY(${(1 - seen) * (at < 0.8 ? 34 : -24)}px)`;
        });
      }
      c.clearRect(0, 0, width, height);
      drawJourney(c, { width, camera, time, drawn: still ? 1 : smooth(clamp((time - 0.2) / 2.8)) });
      if (!still) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / (width * height)));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      c.setTransform(scale, 0, 0, scale, 0, 0);
      request();
    };
    resize();
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", request);
      removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="scene" aria-hidden="true" />;
}
