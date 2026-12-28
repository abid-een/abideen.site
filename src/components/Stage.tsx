"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { StoryName } from "@/lib/content";
import { clamp, studioLight } from "@/lib/studio";

/**
 * The 3D picture behind the page. On the home page it follows [data-journey], [data-stack] and
 * [data-finale]. On a project page it tells that project's story along [data-steps].
 */
export function Stage({ story }: { story?: StoryName }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const track = document.querySelector<HTMLElement>("[data-journey]");
    const shelf = document.querySelector<HTMLElement>("[data-stack]");
    const project = document.querySelector<HTMLElement>("[data-steps]");
    const finale = document.querySelector<HTMLElement>("[data-finale]");
    const intro = document.querySelector<HTMLElement>("[data-intro]");
    const where = document.querySelector<HTMLElement>("[data-where]");
    const captions = [...document.querySelectorAll<HTMLElement>("[data-caption]")];
    const labels = [...document.querySelectorAll<HTMLElement>("[data-label]")];
    const kinds = [...document.querySelectorAll<HTMLElement>("[data-kind]")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      // The page still reads well without the picture.
    }
    let sculptures: Awaited<ReturnType<typeof import("@/lib/sculptures").createSculptures>> | null = null;
    let blocks: ReturnType<typeof import("@/lib/stackScene").createStack> | null = null;
    let swarm: ReturnType<typeof import("@/lib/swarm").createSwarm> | null = null;
    let kind = -1;
    let hovered = -1;
    let width = 1;
    let height = 1;
    let frame = 0;
    let last = 0;
    let time = 0;
    let born = -1;
    let stage = -1;
    let gone = false;
    const pointer = { x: 0, y: 0 };
    // The pointer pushes the model and a spring brings it back.
    const tilt = { x: 0, y: 0, vx: 0, vy: 0 };

    const draw = (now: number) => {
      frame = 0;
      const delta = Math.min(0.04, (now - last) / 1000 || 0.016);
      last = now;
      time = still ? 2 : time + delta;
      tilt.vx += ((pointer.x - tilt.x) * 38 - tilt.vx * 6) * delta;
      tilt.vy += ((-pointer.y - tilt.y) * 38 - tilt.vy * 6) * delta;
      tilt.x += tilt.vx * delta;
      tilt.y += tilt.vy * delta;

      const box = track?.getBoundingClientRect();
      const row = shelf?.getBoundingClientRect();
      const middle = project?.getBoundingClientRect();
      const opening = !!box && box.bottom > 0;
      const ending = !!finale && finale.getBoundingClientRect().top < height;
      if (opening) {
        const goal = clamp(-box.top / (box.height - height)) * captions.length;
        stage = stage < 0 || still ? goal : stage + (goal - stage) * (1 - Math.exp(-delta * 7));
        if (intro) {
          const away = clamp(stage * 3.4);
          intro.style.opacity = String(1 - away);
          intro.style.visibility = away === 1 ? "hidden" : "visible";
          intro.style.transform = `translateY(${-away * 80}px)`;
        }
        if (where) where.style.opacity = String(clamp((stage - 0.6) / 0.3));
        captions.forEach((caption, i) => {
          const at = stage - i - 1;
          const seen = clamp((at + 0.36) / 0.22) * (i === captions.length - 1 ? 1 : clamp((0.42 - at) / 0.16));
          caption.style.opacity = String(seen);
          caption.style.transform = `translateY(${(1 - seen) * (at < 0 ? 50 : -50)}px)`;
          caption.style.filter = seen < 1 ? `blur(${(1 - seen) * 10}px)` : "";
        });
      }
      if (renderer && (opening || ending) && sculptures) {
        if (born < 0) born = time;
        sculptures(renderer, {
          width, height, time, tiltX: tilt.x, tiltY: tilt.y,
          ending: ending && !opening,
          stage: ending ? 0 : stage,
          intro: still ? 2 : (time - born) / 1.5,
        });
      } else if (renderer && blocks && row && row.top < height && row.bottom > 0) {
        // Groups take turns to stand up until the pointer picks one.
        const next = hovered >= 0 ? hovered : still || row.top > height * 0.3 ? -1 : Math.floor(time / 2.6) % kinds.length;
        if (next !== kind) {
          kind = next;
          kinds.forEach((el, i) => el.classList.toggle("on", i === kind));
        }
        blocks(renderer, { width, height, time, delta, pointerX: pointer.x, pointerY: pointer.y, group: kind, still });
      } else if (renderer && swarm && middle && middle.bottom > 0) {
        const step = Math.min(3, Math.floor(clamp(-middle.top / (middle.height - height)) * 4));
        swarm(renderer, { width, height, time, delta, step, title: clamp(middle.top / height), pointerX: pointer.x, pointerY: pointer.y, labels, still });
      }
      if (!still && !gone) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (renderer) {
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(4e6 / (width * height))));
        renderer.setSize(width, height, false);
      }
      request();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.x = (event.clientX / width) * 2 - 1;
      pointer.y = 1 - (event.clientY / height) * 2;
    };

    if (renderer) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const light = studioLight(renderer);
      const ready = () => {
        if (!gone) request();
      };
      if (story) {
        import("@/lib/swarm").then(({ createSwarm }) => {
          swarm = createSwarm(light, story);
          ready();
        }, console.error);
      } else {
        import("@/lib/sculptures").then(({ createSculptures }) => createSculptures(light)).then((render) => {
          sculptures = render;
          ready();
        }, console.error);
        // The names on the blocks look best in the page's font, but don't have to wait for it for ever.
        const font = document.fonts.load('600 100px "Geologica Variable"', "Python").catch(() => null);
        Promise.all([import("@/lib/stackScene"), font]).then(([{ createStack }]) => {
          blocks = createStack(light);
          ready();
        }, console.error);
      }
    }
    const enter = (event: Event) => {
      hovered = kinds.indexOf(event.currentTarget as HTMLElement);
    };
    const leave = () => {
      hovered = -1;
    };
    kinds.forEach((el) => {
      el.addEventListener("pointerenter", enter);
      el.addEventListener("pointerleave", leave);
    });
    resize();
    addEventListener("scroll", request, { passive: true });
    addEventListener("pointermove", move, { passive: true });
    addEventListener("resize", resize);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      removeEventListener("scroll", request);
      removeEventListener("pointermove", move);
      removeEventListener("resize", resize);
      kinds.forEach((el) => {
        el.removeEventListener("pointerenter", enter);
        el.removeEventListener("pointerleave", leave);
      });
      renderer?.dispose();
    };
  }, [story]);

  return <canvas ref={ref} className="scene" aria-hidden="true" />;
}
