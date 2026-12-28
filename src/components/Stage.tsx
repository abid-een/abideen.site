"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { StoryName } from "@/lib/content";
import { clamp, studioLight, type Room } from "@/lib/studio";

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
    const words = shelf?.querySelector<HTMLElement>(".pin");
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
    let sculptures: Awaited<ReturnType<typeof import("@/lib/sculptures").createSculptures>>["render"] | null = null;
    let blocks: Awaited<ReturnType<typeof import("@/lib/stackScene").createStack>> | null = null;
    let swarm: ReturnType<typeof import("@/lib/swarm").createSwarm> | null = null;
    let kind = -1;
    let hovered = -1;
    let width = 1;
    let height = 1;
    let frame = 0;
    let last = 0;
    let time = 0;
    let count = 0;
    let warm = false;
    // How much of the screen's own sharpness to draw. Slow computers get less of it, and keep moving smoothly.
    let sharp = 1;
    let slow = 0;
    let steady = 0;
    let stage = -1;
    let gone = false;
    const pointer = { x: 0, y: 0 };
    // The pointer pushes the model and a spring brings it back.
    const tilt = { x: 0, y: 0, vx: 0, vy: 0 };

    // Where the text leaves space for the picture on a phone, for each part of the page.
    const FULL: Room = { top: 0, bottom: 1 };
    const rooms = { intro: FULL, caption: FULL, ending: FULL, stack: FULL, opening: FULL, steps: FULL };
    const measure = () => {
      const bar = 64;
      const find = (query: string) => document.querySelector<HTMLElement>(query);
      const above = (el: HTMLElement | null | undefined) => el?.offsetTop ?? height;
      const below = (el: HTMLElement | null) => (el ? el.offsetTop + el.offsetHeight : bar);
      const room = (top: number, bottom: number) => ({ top: top / height, bottom: bottom / height });
      const seen = find(".pin")?.offsetHeight ?? height;
      rooms.intro = room(below(intro), seen);
      rooms.caption = room(below(where), Math.min(...captions.map(above)));
      rooms.ending = room(below(find(".mail")), above(find(".links")));
      rooms.stack = room(below(find(".stack dl")), seen);
      rooms.opening = room(below(find(".opening .line")), Math.min(seen, above(find(".opening dl"))));
      rooms.steps = room(bar, above(find(".steps")));
    };

    const setSize = () => {
      if (!renderer) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3e6 / (width * height))) * sharp);
      renderer.setSize(width, height, false);
    };
    /** Fades the canvas in over the still picture. */
    const drawn = (name: string) => {
      if (canvas.dataset.drawn) return;
      canvas.dataset.drawn = name;
    };

    const draw = (now: number) => {
      frame = 0;
      const gap = now - last;
      if (gap > 1 && gap < 200 && canvas.dataset.drawn) {
        slow = slow * 0.95 + Math.min(gap, 50) * 0.05;
        if (++steady > 45 && slow > 22 && sharp > 0.65) {
          sharp *= 0.8;
          steady = 0;
          slow = 16;
          setSize();
        }
      }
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
          caption.style.visibility = seen ? "visible" : "hidden";
          caption.style.transform = `translateY(${(1 - seen) * (at < 0 ? 50 : -50)}px)`;
        });
      }
      // On a phone the tiles stay where they are, so the text above them waits until it has arrived.
      if (words && row) words.style.setProperty("--here", height > width ? String(clamp(1 - row.top / (height * 0.12))) : "1");
      // Shadows move slowly, so most frames can keep the last ones.
      if (renderer) renderer.shadowMap.needsUpdate = count++ % (stage > 1 && opening ? 2 : 3) === 0;
      if (renderer && sculptures && warm) {
        // Draw the move between two models once before it's needed. The real frame below covers it.
        warm = false;
        renderer.shadowMap.needsUpdate = true;
        sculptures(renderer, { width, height, time, tiltX: 0, tiltY: 0, ending: false, stage: 1.65, scene: rooms.intro, single: rooms.caption });
        renderer.shadowMap.needsUpdate = true;
      }
      if (renderer && (opening || ending) && sculptures) {
        sculptures(renderer, { width, height, time, tiltX: tilt.x, tiltY: tilt.y, ending: ending && !opening, stage: ending ? 0 : stage, scene: ending ? rooms.ending : rooms.intro, single: rooms.caption });
        drawn("home");
      } else if (renderer && blocks && row && row.top < height && row.bottom > 0) {
        // Groups take turns to stand up until the pointer picks one.
        const next = hovered >= 0 ? hovered : still || row.top > height * 0.3 ? -1 : Math.floor(time / 2.6) % kinds.length;
        if (next !== kind) {
          kind = next;
          kinds.forEach((el, i) => el.classList.toggle("on", i === kind));
        }
        blocks(renderer, { width, height, time, delta, pointerX: pointer.x, pointerY: pointer.y, group: kind, still, room: rooms.stack });
      } else if (renderer && swarm && middle && middle.bottom > 0) {
        const step = Math.min(3, Math.floor(clamp(-middle.top / (middle.height - height)) * 4));
        swarm(renderer, { width, height, time, delta, step, title: clamp(middle.top / height), pointerX: pointer.x, pointerY: pointer.y, labels, still, steps: rooms.steps, opening: rooms.opening });
        drawn("project");
      }
      if (!still && !gone) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const resize = () => {
      // Phones also call this when their address bar slides away, and then the canvas keeps its size.
      if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        setSize();
      }
      measure();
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
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false;
      const light = studioLight(renderer);
      const compile = (scene: THREE.Scene, camera: THREE.Camera) => renderer.compileAsync(scene, camera);
      const ready = () => {
        if (!gone) request();
      };
      if (story) {
        import("@/lib/swarm").then(({ createSwarm }) => {
          swarm = createSwarm(light, story);
          ready();
        }, console.error);
      } else {
        // One thing at a time: the opening scene, then its moves, then the stack further down.
        (async () => {
          const { createSculptures } = await import("@/lib/sculptures");
          const { render, finish } = await createSculptures(light, compile);
          sculptures = render;
          ready();
          // Names on the tiles look best in the page's font, but don't have to wait for it for ever.
          await document.fonts.load('600 100px "Geologica Variable"', "Python").catch(() => null);
          const { createStack } = await import("@/lib/stackScene");
          const stackScene = await createStack(light, compile);
          blocks = stackScene;
          await finish();
          warm = true;
        })().catch(console.error);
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
    document.fonts.ready.then(() => {
      if (!gone) measure();
    });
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

  return (
    <>
      {!story && (
        // The opening scene as a picture, on screen until the real one is ready.
        <picture className="scene poster">
          <source media="(max-aspect-ratio: 1)" srcSet="/hero-tall.webp" />
          <img src="/hero.webp" alt="" fetchPriority="high" />
        </picture>
      )}
      <canvas ref={ref} className="scene" aria-hidden="true" />
    </>
  );
}
