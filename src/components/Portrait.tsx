"use client";

import { useEffect, useRef } from "react";
import { portraitRows, portraitWidth } from "@/lib/portrait";

const height = portraitRows.length;
const LEVELS = 35;
/** From dark bronze to gold to warm white, the metals used in the 3D scenes. */
const METAL = [
  [0, 58, 34, 24],
  [0.35, 176, 98, 46],
  [0.65, 242, 173, 53],
  [1, 255, 246, 226],
];

function metal(k: number) {
  const next = Math.max(1, METAL.findIndex(([at]) => at >= k));
  const [a, ...from] = METAL[next - 1];
  const [b, ...to] = METAL[next];
  return `rgb(${from.map((v, i) => Math.round(v + ((to[i] - v) * (k - a)) / (b - a))).join(" ")})`;
}

/** Portrait made of metal beads that fly into place and spring away from the pointer. */
export function Portrait() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dots: { x: number; y: number; level: number; dx: number; dy: number; vx: number; vy: number; ox: number; oy: number; wait: number }[] = [];
    portraitRows.forEach((row, y) => {
      for (let x = 0; x < portraitWidth; x++) {
        const level = parseInt(row[x], 36);
        if (!level) continue;
        const angle = Math.random() * 6.283;
        const far = 30 + Math.random() * 70;
        dots.push({
          x, y, level, dx: 0, dy: 0, vx: 0, vy: 0,
          ox: Math.cos(angle) * far, oy: Math.sin(angle) * far, wait: (1 - y / height) * 0.5 + Math.random() * 0.35,
        });
      }
    });

    // One picture per brightness. Copying these is much faster than drawing each circle.
    let beads: HTMLCanvasElement[] = [];
    const drawBeads = (scale: number) => {
      beads = Array.from({ length: LEVELS + 1 }, (_, level) => {
        const k = level / LEVELS;
        const bead = document.createElement("canvas");
        const size = Math.ceil(scale * 1.2) + 2;
        bead.width = bead.height = size;
        const c = bead.getContext("2d")!;
        c.fillStyle = metal(k);
        c.arc(size / 2, size / 2, (0.2 + 0.34 * k) * scale, 0, 6.284);
        c.fill();
        return bead;
      });
    };

    let scale = 1;
    let time = 0;
    let last = 0;
    let frame = 0;
    let seen = false;
    let pointer: { x: number; y: number } | null = null;

    const draw = (now: number) => {
      frame = 0;
      const delta = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      time = still ? 9 : time + delta / 1.5;
      let moving = time < 1.9;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const half = beads[0].width / 2;
      for (const p of dots) {
        let tx = 0;
        let ty = 0;
        if (pointer) {
          const ax = p.x - pointer.x;
          const ay = p.y - pointer.y;
          const far = Math.hypot(ax, ay) || 1;
          if (far < 20) {
            const push = (20 - far) * 0.55;
            tx = (ax / far) * push;
            ty = (ay / far) * push;
          }
        }
        if (tx || ty || p.dx || p.dy) {
          p.vx += ((tx - p.dx) * 140 - p.vx * 13) * delta;
          p.vy += ((ty - p.dy) * 140 - p.vy * 13) * delta;
          p.dx += p.vx * delta;
          p.dy += p.vy * delta;
          if (Math.abs(tx - p.dx) + Math.abs(ty - p.dy) + (Math.abs(p.vx) + Math.abs(p.vy)) * 0.1 > 0.02) moving = true;
          else {
            p.dx = tx;
            p.dy = ty;
            p.vx = p.vy = 0;
          }
        }
        const k = Math.min(1, Math.max(0, time - p.wait));
        if (!k) continue;
        const away = (1 - k) ** 4;
        ctx.globalAlpha = Math.min(1, k * 3);
        ctx.drawImage(beads[p.level], (p.x + 0.5 + p.dx + p.ox * away) * scale - half, (p.y + 0.5 + p.dy + p.oy * away) * scale - half);
      }
      if (moving) request();
      else last = 0;
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const resize = new ResizeObserver(() => {
      canvas.width = canvas.clientWidth * Math.min(devicePixelRatio, 2);
      canvas.height = (canvas.width * height) / portraitWidth;
      scale = canvas.width / portraitWidth;
      drawBeads(scale);
      if (seen) request();
    });
    resize.observe(canvas);
    const view = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen = true;
        view.disconnect();
        if (beads.length) request();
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
    canvas.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointercancel", leave);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="portrait"
      style={{ aspectRatio: `${portraitWidth} / ${height}` }}
      role="img"
      aria-label="Portrait of Syed Zain Ul Abideen Bukhari made of small gold dots"
    />
  );
}
