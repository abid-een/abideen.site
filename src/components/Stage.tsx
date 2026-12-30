"use client";

import { useEffect, useRef } from "react";
import type * as THREE from "three";
import type { StoryName } from "@/lib/content";
import { asked, createFilm, needsFilm, type FilmName } from "@/lib/film";
import { calm, scripted } from "@/lib/motion";
import type { Room } from "@/lib/studio";

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/**
 * The 3D picture behind the page. On the home page it follows [data-journey], [data-stack] and
 * [data-finale]. On a project page it tells that project's story along [data-steps].
 * Devices that are too slow for 3D, or have none, get recordings of the same scenes.
 */
export function Stage({ story }: { story?: StoryName }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !scripted()) return;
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
    const still = calm();
    document.documentElement.dataset.run = "";

    let renderer: THREE.WebGLRenderer | null = null;
    let quality: { light: boolean } | null = null;
    let films: Partial<Record<FilmName, ReturnType<typeof createFilm>>> | null = null;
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
    let blocksReady = false;
    // How much of the screen's own sharpness to draw. Slow computers get less of it, and keep moving smoothly.
    let sharp = 1;
    let slow = 16;
    let steady = 0;
    let since = 0;
    let drew = false;
    const live = asked() === "3d";
    let stage = -1;
    let gone = false;
    const pointer = { x: 0, y: 0 };
    // The pointer pushes the model and a spring brings it back.
    const tilt = { x: 0, y: 0, vx: 0, vy: 0 };
    // Playing with the models: drag to turn them, press and hold to take them apart, tap to shake them.
    const play = { down: false, at: 0, x: 0, moved: 0, apart: false, pop: 0, spin: 0, speed: 0, burst: 0 };
    let opened = 0;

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
      drew = true;
      if (canvas.dataset.drawn) return;
      canvas.dataset.drawn = name;
      uncover();
    };
    const uncover = () => canvas.parentElement?.querySelector(".poster")?.classList.add("gone");
    /** Gives up on live 3D and plays the recordings. */
    const switchToFilm = () => {
      if (films) return;
      films = {};
      sculptures = blocks = swarm = null;
      delete canvas.dataset.drawn;
      renderer?.dispose();
      renderer = null;
      canvas.parentElement?.querySelector(".hint")?.remove();
      try {
        sessionStorage.setItem("film", "1");
      } catch {
        // Without storage, the next page finds out by itself.
      }
      request();
    };
    const film = (name: FilmName) => (films![name] ??= createFilm(name, canvas, still, uncover));

    /** Draws less when frames come too slowly: first fewer dots, then no reflection, then the recordings. */
    const pace = (gap: number, now: number) => {
      if (!drew || live || gap < 1 || gap > 1500 || !(story || blocksReady)) {
        since = now;
        steady = 0;
        return;
      }
      slow = slow * 0.9 + gap * 0.1;
      steady++;
      if (steady < 5 || (steady < 45 && now - since < 1500)) return;
      if (slow > 120 || (quality?.light && slow > 60)) return switchToFilm();
      if (slow > 22 && sharp > 0.65) {
        sharp *= 0.8;
        setSize();
      } else if (slow > 32 && quality) quality.light = true;
      else return;
      since = now;
      steady = 0;
      slow = 20;
    };

    /** Marks the group of tools that stands up, or none for -1. */
    const pick = (next: number) => {
      if (next === kind) return;
      kind = next;
      kinds.forEach((el, i) => el.classList.toggle("on", i === kind));
      shelf?.querySelector("dl")?.classList.toggle("busy", kind >= 0);
    };

    const draw = (now: number) => {
      frame = 0;
      const gap = now - last;
      pace(gap, now);
      drew = false;
      // Slow devices take bigger steps, so that everything still moves at its real speed.
      const delta = Math.min(0.1, (now - last) / 1000 || 0.016);
      last = now;
      time = still ? 2 : time + delta;
      tilt.vx += ((pointer.x - tilt.x) * 38 - tilt.vx * 6) * delta;
      tilt.vy += ((-pointer.y - tilt.y) * 38 - tilt.vy * 6) * delta;
      tilt.x += tilt.vx * delta;
      tilt.y += tilt.vy * delta;

      if (!opened && sculptures && blocksReady) opened = now;
      // The first sight of the page is the blocks coming together.
      if (play.down && play.moved < 14 && now - play.at > 230) play.apart = true;
      const want = play.apart || now < play.pop ? 1 : 0;
      play.burst += ((still ? 0 : want) - play.burst) * (1 - Math.exp(-delta * (want ? 6 : 2.6)));
      if (play.burst < 0.003) play.burst = 0;
      if (!play.down) {
        play.spin += play.speed * delta;
        play.speed *= Math.exp(-delta * 2.2);
        // Once it has stopped, it eases round to face the front again.
        if (Math.abs(play.speed) < 0.4) play.spin += (Math.round(play.spin / (2 * Math.PI)) * 2 * Math.PI - play.spin) * (1 - Math.exp(-delta * 1.2));
      }
      const box = track?.getBoundingClientRect();
      const hint = canvas.parentElement?.querySelector<HTMLElement>(".hint");
      if (hint && box) hint.style.visibility = box.bottom > height * 0.8 ? "visible" : "hidden";
      const row = shelf?.getBoundingClientRect();
      const middle = project?.getBoundingClientRect();
      const opening = !!box && box.bottom > 0;
      const ending = !!finale && finale.getBoundingClientRect().top < height;
      if (opening) {
        const goal = clamp(-box.top / (box.height - height)) * captions.length;
        stage = stage < 0 || still ? goal : stage + (goal - stage) * (1 - Math.exp(-delta * 4));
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
      if (renderer) renderer.shadowMap.needsUpdate = count++ % (quality?.light ? 12 : stage > 1 && opening ? 2 : 3) === 0;
      if (renderer && sculptures && warm) {
        // Draw the move between two models once before it's needed. The real frame below covers it.
        warm = false;
        renderer.shadowMap.needsUpdate = true;
        sculptures(renderer, { width, height, time, tiltX: 0, tiltY: 0, ending: false, stage: 1.65, scene: rooms.intro, single: rooms.caption });
        renderer.shadowMap.needsUpdate = true;
      }
      if (renderer && (opening || ending) && sculptures) {
        sculptures(renderer, { width, height, time, tiltX: tilt.x, tiltY: tilt.y, ending: ending && !opening, stage: ending ? 0 : stage, scene: ending ? rooms.ending : rooms.intro, single: rooms.caption, spin: play.spin, burst: blocksReady ? play.burst : 0, point: pointer });
        drawn("home");
      } else if (renderer && blocks && row && row.top < height && row.bottom > 0) {
        // Groups take turns to stand up until the pointer picks one.
        const next = hovered >= 0 ? hovered : still || row.top > height * 0.3 ? -1 : Math.floor(time / 2.6) % kinds.length;
        pick(next);
        blocks(renderer, { width, height, time, delta, pointerX: pointer.x, pointerY: pointer.y, group: kind, still, room: rooms.stack });
      } else if (renderer && swarm && middle && middle.bottom > 0) {
        const step = Math.min(3, Math.floor(clamp(-middle.top / (middle.height - height)) * 4));
        swarm(renderer, { width, height, time, delta, step, title: clamp(middle.top / height), pointerX: pointer.x, pointerY: pointer.y, labels, still, steps: rooms.steps, opening: rooms.opening });
        drawn("project");
      }
      if (films) {
        const shelved = !!row && row.top < height && row.bottom > 0 && !opening && !ending;
        if (track && box) {
          const goal = Math.round(clamp(-box.top / (box.height - height)) * captions.length);
          film("home").show(opening || ending, opening ? goal : 0);
        }
        if (row && (films.stack || row.top < height * 2)) {
          const stack = film("stack");
          stack.show(shelved);
          const next = still || !shelved ? -1 : Math.floor(stack.time() / 2.6) % kinds.length;
          pick(next);
        }
        if (story && middle) {
          const told = film(story);
          const step = Math.min(3, Math.floor(clamp(-middle.top / (middle.height - height)) * 4));
          told.show(middle.bottom > 0, middle.top > height * 0.35 ? 0 : step + 1);
          told.labels(step, width, height).forEach((spot, i) => {
            if (!labels[i]) return;
            labels[i].style.opacity = spot ? "1" : "0";
            if (spot) labels[i].style.transform = `translate(${spot[0]}px, ${spot[1]}px) translate(-50%, -50%)`;
          });
        }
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
    const grab = (event: PointerEvent) => {
      if (story || still || films || event.button || (event.target as Element).closest("a, button, nav, .stack")) return;
      Object.assign(play, { down: true, at: performance.now(), x: event.clientX, moved: 0, speed: 0 });
      pointer.x = (event.clientX / width) * 2 - 1;
      pointer.y = 1 - (event.clientY / height) * 2;
      document.body.style.userSelect = "none";
    };
    const drop = (event: Event) => {
      if (!play.down) return;
      if (event.type === "pointerup" && !play.apart && play.moved < 8) play.pop = performance.now() + 260;
      play.down = play.apart = false;
      document.body.style.userSelect = "";
    };
    const menu = (event: Event) => play.down && event.preventDefault();
    const move = (event: PointerEvent) => {
      if (play.down) {
        const dx = event.clientX - play.x;
        play.x = event.clientX;
        play.moved += Math.abs(dx);
        const turn = (dx / width) * 6;
        play.spin += turn;
        play.speed = turn * 50;
        pointer.x = (event.clientX / width) * 2 - 1;
        pointer.y = 1 - (event.clientY / height) * 2;
      }
      if (event.pointerType === "touch") return;
      pointer.x = (event.clientX / width) * 2 - 1;
      pointer.y = 1 - (event.clientY / height) * 2;
    };

    const start = async () => {
      if (needsFilm()) return switchToFilm();
      const [three, studio] = await Promise.all([import("three"), import("@/lib/studio")]);
      if (gone) return;
      const made = new three.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer = made;
      quality = studio.quality;
      made.toneMapping = three.ACESFilmicToneMapping;
      made.toneMappingExposure = 1.12;
      made.shadowMap.enabled = true;
      made.shadowMap.type = three.PCFShadowMap;
      made.shadowMap.autoUpdate = false;
      setSize();
      const light = studio.studioLight(made);
      const compile = (scene: THREE.Scene, camera: THREE.Camera) => made.compileAsync(scene, camera);
      const ready = () => {
        if (!gone) request();
      };
      if (story) {
        const { createSwarm } = await import("@/lib/swarm");
        swarm = createSwarm(light, story);
        ready();
        return;
      }
      // One thing at a time: the opening scene, then its moves, then the stack further down.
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
      blocksReady = true;
    };
    const lost = (event: Event) => {
      event.preventDefault();
      switchToFilm();
    };
    canvas.addEventListener("webglcontextlost", lost);
    start().catch((error) => {
      console.error(error);
      if (!gone) switchToFilm();
    });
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
    addEventListener("pointerdown", grab, { passive: true });
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);
    addEventListener("contextmenu", menu);
    addEventListener("resize", resize);
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      removeEventListener("scroll", request);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", grab);
      removeEventListener("pointerup", drop);
      removeEventListener("pointercancel", drop);
      removeEventListener("contextmenu", menu);
      removeEventListener("resize", resize);
      kinds.forEach((el) => {
        el.removeEventListener("pointerenter", enter);
        el.removeEventListener("pointerleave", leave);
      });
      canvas.removeEventListener("webglcontextlost", lost);
      Object.values(films ?? {}).forEach((entry) => entry.remove());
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
      {!story && <p className="hint" aria-hidden="true">Drag to spin. Hold to break it apart.</p>}
    </>
  );
}
