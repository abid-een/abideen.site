"use client";

import { useEffect, useRef } from "react";
import { calm, scripted } from "@/lib/motion";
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

const stops = METAL.map(([, ...rgb]) => `vec3(${rgb.map((v) => (v / 255).toFixed(3)).join(",")})`);
const VERTEX = `
attribute vec4 bead;
uniform vec2 size;
uniform float scale;
varying vec4 tone;
varying float edge;
void main() {
  float k = bead.z;
  vec3 color = k < .35 ? mix(${stops[0]}, ${stops[1]}, k / .35) : k < .65 ? mix(${stops[1]}, ${stops[2]}, (k - .35) / .3) : mix(${stops[2]}, ${stops[3]}, (k - .65) / .35);
  tone = vec4(color, bead.w);
  float wide = (.6 + .6 * k) * scale;
  gl_PointSize = wide + 1.5;
  edge = wide / (wide + 1.5) * .5;
  gl_Position = vec4((bead.x + .5) / size.x * 2. - 1., 1. - (bead.y + .5) / size.y * 2., 0., 1.);
}`;
const FRAGMENT = `
precision mediump float;
varying vec4 tone;
varying float edge;
void main() {
  float far = length(gl_PointCoord - .5);
  float seen = clamp((edge - far) / max(.5 - edge, .02) + .5, 0., 1.) * tone.a;
  gl_FragColor = vec4(tone.rgb * seen, seen);
}`;

function program(gl: WebGLRenderingContext) {
  const made = gl.createProgram()!;
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  gl.useProgram(made);
  return made;
}

/** Portrait made of metal beads that fly into place and spring away from the pointer. */
export function Portrait() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = scripted() && canvas?.getContext("webgl", { antialias: false });
    if (!canvas || !gl) return;
    const still = calm();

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

    // The graphics card draws all beads in one go. Only their positions are sent each frame.
    const made = program(gl);
    const data = new Float32Array(dots.length * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    const slot = gl.getAttribLocation(made, "bead");
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 0, 0);
    gl.uniform2f(gl.getUniformLocation(made, "size"), portraitWidth, height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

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
      let at = 0;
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
        data[at++] = p.x + p.dx + p.ox * away;
        data[at++] = p.y + p.dy + p.oy * away;
        data[at++] = p.level / LEVELS;
        data[at++] = Math.min(1, k * 3);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.drawArrays(gl.POINTS, 0, at / 4);
      if (moving) request();
      else last = 0;
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const resize = new ResizeObserver(() => {
      canvas.width = canvas.clientWidth * Math.min(devicePixelRatio, 2);
      canvas.height = (canvas.width * height) / portraitWidth;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(gl.getUniformLocation(made, "scale"), canvas.width / portraitWidth);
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
