"use client";

import { useEffect, useRef } from "react";
import { portraitRows, portraitWidth } from "@/lib/portrait";

const height = portraitRows.length;

/** Portrait drawn as dots that assemble on view and move away from the pointer. */
export function Portrait() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dots: { x: number; y: number; r: number; dx: number; dy: number; ox: number; oy: number; d: number }[] = [];
    portraitRows.forEach((row, y) => {
      for (let x = 0; x < portraitWidth; x++) {
        const v = Number(row[x]);
        if (!v) continue;
        const a = Math.random() * 6.283;
        const far = 20 + Math.random() * 50;
        dots.push({ x, y, r: 0.12 + v * 0.045, dx: 0, dy: 0, ox: Math.cos(a) * far, oy: Math.sin(a) * far, d: Math.random() * 0.5 });
      }
    });

    let scale = 1;
    let start = 0;
    let frame = 0;
    let pointer: { x: number; y: number } | null = null;

    const draw = (now: number) => {
      frame = 0;
      start ||= now;
      const t = still ? 9 : (now - start) / 1500;
      let moving = t < 1.5;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#f1f2ee";
      for (const p of dots) {
        let tx = 0;
        let ty = 0;
        if (pointer) {
          const ax = p.x - pointer.x;
          const ay = p.y - pointer.y;
          const dist = Math.hypot(ax, ay) || 1;
          if (dist < 13) {
            const push = (13 - dist) * 0.6;
            tx = (ax / dist) * push;
            ty = (ay / dist) * push;
          }
        }
        p.dx += (tx - p.dx) * 0.14;
        p.dy += (ty - p.dy) * 0.14;
        if (Math.abs(tx - p.dx) + Math.abs(ty - p.dy) > 0.02) moving = true;
        const k = Math.min(1, Math.max(0, t - p.d));
        const away = (1 - k) ** 3;
        const size = p.r * 2 * scale * k;
        ctx.fillRect(
          (p.x + 0.5 + p.dx + p.ox * away) * scale - size / 2,
          (p.y + 0.5 + p.dy + p.oy * away) * scale - size / 2,
          size,
          size,
        );
      }
      if (moving) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    let seen = false;
    const resize = new ResizeObserver(() => {
      canvas.width = canvas.clientWidth * Math.min(devicePixelRatio, 2);
      canvas.height = (canvas.width * height) / portraitWidth;
      scale = canvas.width / portraitWidth;
      if (seen) request();
    });
    resize.observe(canvas);
    const view = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen = true;
        view.disconnect();
        request();
      },
      { threshold: 0.25 },
    );
    view.observe(canvas);

    const move = (e: PointerEvent) => {
      if (still || !seen) return;
      const box = canvas.getBoundingClientRect();
      pointer = {
        x: ((e.clientX - box.left) / box.width) * portraitWidth,
        y: ((e.clientY - box.top) / box.height) * height,
      };
      request();
    };
    const leave = () => {
      pointer = null;
      if (seen) request();
    };
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="portrait"
      style={{ aspectRatio: `${portraitWidth} / ${height}` }}
      role="img"
      aria-label="Portrait of Syed Zain Ul Abideen Bukhari drawn in dots"
    />
  );
}
