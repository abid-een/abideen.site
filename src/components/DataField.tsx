"use client";

import { useEffect, useRef } from "react";

const vertex = `
attribute vec4 seed;
attribute float index;
uniform float time, stage, aspect, pixel, intro;
uniform vec2 pointer;
uniform vec4 box; // centre x, centre y, half width, half height
varying vec4 tint; // accent amount, alpha

const float TAU = 6.2831853;

// Every shape returns x, y, depth, accent.
vec4 terrain() {
  float row = floor(seed.x * 46.0) / 46.0;
  float z = row * row * 5.0;
  float x = (seed.y * 2.0 - 1.0) * aspect * (1.15 + z * 1.1);
  float wave = sin(x * 1.6 + time * 0.5) * 0.16
    + sin(x * 3.1 - time * 0.35 + z * 2.0) * 0.09
    + sin(z * 3.0 + time * 0.6 + x) * 0.13;
  float ground = aspect > 1.0 ? -0.62 : -0.34;
  return vec4(x, ground + wave * (0.5 + z * 0.55), z, step(0.965, seed.z));
}
vec4 mess() {
  float a = seed.x * TAU + time * (0.06 + seed.z * 0.12);
  float b = acos(seed.y * 2.0 - 1.0);
  float r = 0.45 + seed.z * 0.75 + 0.12 * sin(time * 0.7 + seed.w * TAU);
  return vec4(sin(b) * cos(a) * r, cos(b) * r + 0.08 * sin(a * 3.0 + time), sin(b) * sin(a) * 0.45, step(0.88, seed.w));
}
vec4 checked() {
  float bad = step(0.88, seed.w);
  float travel = fract(seed.x + time * (0.05 + seed.z * 0.03));
  float lane = floor(seed.y * 9.0) / 8.0 * 2.0 - 1.0;
  float loose = sin(seed.z * 90.0 + travel * 9.0) * 0.55 + lane * 0.6;
  float sorted = smoothstep(0.3, 0.52, travel);
  float y = mix(loose, lane * 0.62 + 0.2, sorted);
  float fall = smoothstep(0.48, 0.72, travel);
  y = mix(y, -0.86 + seed.y * 0.12, fall * bad);
  return vec4(travel * 2.2 - 1.1, y, 0.0, bad);
}
vec4 tables() {
  float t = seed.w;
  vec2 centre = vec2(0.0), half_ = vec2(0.3, 0.36);
  float accent = 1.0;
  if (t > 0.36) {
    float k = floor((t - 0.36) / 0.16);
    centre = vec2(mod(k, 2.0) < 0.5 ? -0.74 : 0.74, k < 1.5 ? 0.62 : -0.62);
    half_ = vec2(0.24, 0.24);
    accent = 0.0;
  }
  vec2 cells = accent > 0.5 ? vec2(18.0, 20.0) : vec2(15.0, 13.0);
  vec2 cell = (floor(seed.xy * cells) + 0.5) / cells * 2.0 - 1.0;
  if (seed.z > 0.93 && accent < 0.5) {
    // Dots on the join between a side table and the middle one.
    float along = fract(seed.x + time * 0.12);
    return vec4(mix(centre, vec2(0.0), 0.3 + along * 0.4), 0.0, 1.0);
  }
  return vec4(centre + cell * half_, 0.0, accent);
}
vec4 answers() {
  float n = floor(seed.x * 9.0);
  float tall = 0.42 + 0.95 * fract(sin((n + 2.0) * 12.99) * 43.7) + n * 0.055;
  tall = min(tall, 1.7) * (0.97 + 0.03 * sin(time + n));
  vec2 cell = (floor(vec2(seed.y * 8.0, seed.z * 44.0)) + 0.5) / vec2(8.0, 44.0);
  return vec4((n + 0.12 + cell.x * 0.76) / 9.0 * 2.0 - 1.0, -0.85 + cell.y * tall, 0.0, step(7.5, n));
}
vec4 shape(float s) {
  if (s < 1.5) return mess();
  if (s < 2.5) return checked();
  if (s < 3.5) return tables();
  return answers();
}
vec4 place(vec4 p) {
  float w = 1.0 + p.z * 0.5;
  return vec4(box.x + p.x * box.z / w, box.y + p.y * box.w / w, w, p.w);
}
vec4 spot(float s) {
  if (s < 0.5) {
    vec4 p = terrain();
    float w = 1.0 + p.z * 0.62;
    return vec4(p.x / w, p.y / w, w, p.w);
  }
  return place(shape(s));
}
void main() {
  float s = floor(min(stage, 3.999));
  float f = stage - s;
  f = smoothstep(0.2, 0.8, f);
  float k = clamp(f * 1.45 - index * 0.45, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  vec4 p = mix(spot(s), spot(s + 1.0), k);
  float swirl = sin(k * 3.14159) * 0.16;
  p.xy += swirl * vec2(cos(seed.z * TAU + k * 3.0), sin(seed.z * TAU + k * 3.0));
  vec2 away = p.xy - pointer;
  float near = smoothstep(0.34, 0.0, length(away));
  p.xy += normalize(away + 0.0001) * near * 0.11;
  // Keep the ground under the introduction clear so it stays readable.
  float floor_ = aspect > 1.0 ? -0.66 : -0.4;
  float clear_ = mix(smoothstep(floor_ - 0.04, floor_ + 0.16, p.y), 1.0, min(stage * 2.0, 1.0));
  p.y -= (1.0 - intro) * (0.5 + seed.z) * 0.8;
  gl_Position = vec4(p.x / aspect, p.y, 0.0, 1.0);
  gl_PointSize = pixel * mix(3.4, 2.7, min(stage, 1.0)) * (0.7 + seed.z * 0.6) / p.z;
  tint = vec4(p.w, clamp(1.25 / p.z, 0.25, 1.0) * intro * clear_, 0.0, 0.0);
}`;

const fragment = `
precision mediump float;
varying vec4 tint;
uniform vec3 ink;
void main() {
  gl_FragColor = vec4(mix(ink, vec3(1.0, 0.29, 0.11), tint.x) * tint.y, tint.y);
}`;

const dark = [11, 11, 12];
const light = [241, 242, 238];

/** Particles that turn from raw data into tables and a chart as the parent scrolls. */
export function DataField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const story = canvas?.closest<HTMLElement>(".story");
    if (!canvas || !story) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steps = [...story.querySelectorAll<HTMLElement>("[data-step]")];

    // Position in the story: 0 is the hero, 4 is the last stage.
    const progress = () => {
      const middle = innerHeight / 2;
      const centres = steps.map((el) => {
        const box = el.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      if (centres[0] >= middle) return 0;
      for (let i = 1; i < centres.length; i++) {
        if (centres[i] > middle) return i - 1 + (middle - centres[i - 1]) / (centres[i] - centres[i - 1]);
      }
      return centres.length - 1;
    };
    const mixTone = (from: number[], to: number[], k: number) => from.map((v, i) => v + (to[i] - v) * k);
    // Dark before the data takes shape, light after. k runs from 0 to 1.
    const isLight = (stage: number) => (stage > 2.5 ? 1 : 0);
    const paint = (k: number) => {
      const ink = mixTone(light, dark, k);
      story.style.setProperty("--ground", `rgb(${mixTone(dark, light, k).map(Math.round)})`);
      story.style.setProperty("--ink", `rgb(${ink.map(Math.round)})`);
      return ink;
    };

    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true });
    let program: WebGLProgram | null = null;
    if (gl) {
      program = gl.createProgram();
      for (const [type, source] of [
        [gl.VERTEX_SHADER, vertex],
        [gl.FRAGMENT_SHADER, fragment],
      ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
        gl.attachShader(program!, shader);
      }
      gl.linkProgram(program!);
      if (!gl.getProgramParameter(program!, gl.LINK_STATUS)) program = null;
    }
    if (!gl || !program) {
      const onScroll = () => paint(isLight(progress()));
      onScroll();
      addEventListener("scroll", onScroll, { passive: true });
      return () => removeEventListener("scroll", onScroll);
    }

    const small = Math.min(innerWidth, innerHeight) < 600;
    const count = small ? 7000 : 15000;
    const data = new Float32Array(count * 5);
    for (let i = 0; i < data.length; i++) data[i] = Math.random();
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const seed = gl.getAttribLocation(program, "seed");
    const index = gl.getAttribLocation(program, "index");
    gl.enableVertexAttribArray(seed);
    gl.vertexAttribPointer(seed, 4, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, 1, gl.FLOAT, false, 20, 16);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const u = {
      time: uniform("time"),
      stage: uniform("stage"),
      aspect: uniform("aspect"),
      pixel: uniform("pixel"),
      intro: uniform("intro"),
      pointer: uniform("pointer"),
      box: uniform("box"),
      ink: uniform("ink"),
    };

    let aspect = 1;
    const resize = () => {
      const ratio = Math.min(devicePixelRatio, small ? 2 : 1.75);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      aspect = canvas.width / canvas.height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(u.aspect, aspect);
      gl.uniform1f(u.pixel, ratio);
      // Beside the text on wide screens, above it on tall ones.
      if (aspect > 1) gl.uniform4f(u.box, aspect * 0.44, 0, Math.min(aspect * 0.46, 0.95), 0.74);
      else gl.uniform4f(u.box, 0, 0.36, aspect * 0.84, 0.42);
      request();
    };

    const target = { x: 9, y: 9 };
    const pointer = { x: 9, y: 9 };
    let stage = progress();
    let tone = isLight(stage);
    let begin = 0;
    let frame = 0;
    let visible = true;
    const draw = (now: number) => {
      frame = 0;
      begin ||= now;
      const seconds = (now - begin) / 1000;
      const goal = progress();
      stage += (goal - stage) * (still ? 1 : 0.12);
      pointer.x += (target.x - pointer.x) * 0.15;
      pointer.y += (target.y - pointer.y) * 0.15;
      tone += (isLight(stage) - tone) * (still ? 1 : 0.2);
      const ink = paint(tone);
      gl.uniform1f(u.time, still ? 4 : seconds + 4);
      gl.uniform1f(u.stage, stage);
      gl.uniform1f(u.intro, still ? 1 : 1 - (1 - Math.min(1, seconds / 1.8)) ** 3);
      gl.uniform2f(u.pointer, pointer.x, pointer.y);
      gl.uniform3f(u.ink, ink[0] / 255, ink[1] / 255, ink[2] / 255);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
      if (!still) request();
    };
    const request = () => {
      if (visible) frame ||= requestAnimationFrame(draw);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || still) return;
      const x = ((e.clientX / innerWidth) * 2 - 1) * aspect;
      const y = 1 - (e.clientY / innerHeight) * 2;
      if (target.x === 9) Object.assign(pointer, { x, y });
      Object.assign(target, { x, y });
    };
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      request();
    });
    const size = new ResizeObserver(resize);
    view.observe(canvas);
    size.observe(canvas);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("scroll", request, { passive: true });
    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      view.disconnect();
      size.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("scroll", request);
    };
  }, []);

  return (
    <div className="field" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
