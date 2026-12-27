"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clean, raw, totals } from "@/lib/ledger";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

// Sheet size in the scene, and the size of the drawing on it.
const WIDE = 7.2;
const DEEP = 4.2;
const PX = 1680;
const PY = 980;
const HEAD = 190;
const FONT = '"Geologica Variable", sans-serif';

const rowY = (i: number, count: number) => HEAD + ((i + 0.5) * (PY - HEAD - 40)) / count;
/** Where a drawn row sits on the sheet, from its back edge to its front edge. */
const rowZ = (i: number, count: number) => (rowY(i, count) / PY - 0.5) * DEEP;

const SHEETS = [
  { metal: 0xb5622f, tint: "#f09a62", title: "Customer export", note: "9 rows, 4 date formats" },
  { metal: 0xb9c0ca, tint: "#dfe5ee", title: "Customers", note: "5 rows, no repeats" },
  { metal: 0xf2ad35, tint: "#ffc65c", title: "Payments by city", note: "" },
];

function drawSheet(index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = PX;
  canvas.height = PY;
  const c = canvas.getContext("2d")!;
  const { tint, title, note } = SHEETS[index];
  const text = (value: string, x: number, y: number, size: number, color: string, weight = 400, align: CanvasTextAlign = "left") => {
    c.font = `${weight} ${size}px ${FONT}`;
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(value, x, y);
  };
  c.fillStyle = "#0c0d10";
  c.fillRect(0, 0, PX, PY);
  c.textBaseline = "middle";
  text(title, 70, 100, 68, tint, 600);
  text(note, PX - 70, 104, 40, "#a9a59e", 400, "right");
  c.fillStyle = tint;
  c.fillRect(70, HEAD - 24, PX - 140, 4);

  if (index === 0) {
    raw.forEach((row, i) => {
      const y = rowY(i, raw.length);
      c.save();
      c.translate(PX / 2, y);
      c.rotate(Math.sin(i * 5.1) * 0.014);
      c.translate(-PX / 2 + Math.sin(i * 3.7) * 26, 0);
      const repeat = raw.findIndex((other) => other.to === row.to) !== i;
      row.cells.forEach((cell, k) => {
        text(cell, [80, 640, 980, PX - 90][k], 0, 48, cell === "n/a" ? "#ff6b4a" : repeat ? "#c08a68" : "#f1e6dc", 400, k === 3 ? "right" : "left");
      });
      c.restore();
    });
  } else if (index === 1) {
    clean.forEach((row, i) => {
      const y = rowY(i, clean.length);
      if (i) {
        c.fillStyle = "#2a2d34";
        c.fillRect(70, y - (PY - HEAD - 40) / clean.length / 2, PX - 140, 2);
      }
      row.cells.forEach((cell, k) => {
        text(cell, [80, 270, 760, 1070, PX - 80][k], y, 54, k ? "#f4f6fa" : "#8e96a3", k === 1 ? 600 : 400, k === 4 ? "right" : "left");
      });
    });
  } else {
    const sum = totals.reduce((all, t) => all + t.amount, 0);
    text(`SAR ${sum.toLocaleString("en-US")}`, PX - 70, 100, 68, "#fff6e2", 600, "right");
    totals.forEach((total, i) => {
      const y = rowY(i, totals.length);
      const long = (total.amount / totals[0].amount) * 900;
      text(total.city, 80, y, 62, "#fff6e2", 500);
      const fill = c.createLinearGradient(420, 0, 420 + long, 0);
      fill.addColorStop(0, "#8a5a12");
      fill.addColorStop(1, "#ffc65c");
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(420, y - 48, long, 96, 12);
      c.fill();
      text(total.amount.toLocaleString("en-US"), 450 + long, y, 58, "#fff6e2", 600);
    });
  }
  return canvas;
}

/** Dark studio with long soft lights, so the metal edges have something to reflect. */
function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x101116);
  const light = (color: number, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(power),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  light(0xffffff, 5, 12, 0.7, 0, 9, -1.5);
  light(0xfff0dd, 6, 2, 9, -9, 3, 2);
  light(0x9db8ff, 7, 2, 10, 9, 2, -5);
  light(0xffffff, 4, 12, 1.4, 0, 1, 11);
  light(0xffc890, 2.5, 8, 2, -3, -7, 4);
  const generator = new THREE.PMREMGenerator(renderer);
  const texture = generator.fromScene(room, 0.03).texture;
  generator.dispose();
  return texture;
}

function glow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d")!;
  const fade = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "#fff");
  fade.addColorStop(0.25, "#ffffffb0");
  fade.addColorStop(1, "#fff0");
  c.fillStyle = fade;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

const POINTS = 30;
const AROUND = 12;

/**
 * Three ledger sheets behind the page: raw export, clean table, totals. They lift apart while
 * [data-layers] scrolls, with a glass pipe of coins for every record, and close again as [data-gather] scrolls in.
 */
export function LedgerSheets() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const story = document.querySelector<HTMLElement>("[data-layers]");
    const end = document.querySelector<HTMLElement>("[data-gather]");
    if (!canvas || !story || !end) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intro = story.querySelector<HTMLElement>("[data-intro]");
    const labels = [...story.querySelectorAll<HTMLElement>("[data-label]")];

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      story.classList.add("flat");
      return;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    scene.environment = studio(renderer);
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
    const group = new THREE.Group();
    scene.add(group);

    const slab = new RoundedBoxGeometry(WIDE + 0.14, 0.13, DEEP + 0.14, 4, 0.06);
    const face = new THREE.PlaneGeometry(WIDE, DEEP).rotateX(-Math.PI / 2);
    const sheets = SHEETS.map(({ metal }) => {
      const sheet = new THREE.Group();
      sheet.add(new THREE.Mesh(slab, new THREE.MeshStandardMaterial({ color: metal, metalness: 1, roughness: 0.22 })));
      const map = new THREE.CanvasTexture(document.createElement("canvas"));
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const print = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map, toneMapped: false }));
      print.position.y = 0.068;
      sheet.add(print);
      group.add(sheet);
      return { sheet, map };
    });
    let w = 0;
    let h = 0;
    let open = 0;
    let begin = 0;
    let frame = 0;
    let gone = false;
    const request = () => {
      if (!gone) frame ||= requestAnimationFrame(draw);
    };
    const paint = () => {
      if (gone) return;
      sheets.forEach(({ map }, i) => {
        map.dispose();
        map.image = drawSheet(i);
        map.needsUpdate = true;
      });
      request();
    };
    Promise.all([400, 500, 600].map((weight) => document.fonts.load(`${weight} 48px ${FONT}`))).then(paint, () => {});

    // One pipe per record. Raw rows leave on the left and clean rows on the right, so the text stays clear.
    const threads = [
      ...raw.map((row, i) => ({ from: 0, side: -1, a: rowZ(i, raw.length), b: rowZ(row.to, clean.length) + ((i % 3) - 1) * 0.15 })),
      ...clean.map((row, i) => ({ from: 1, side: 1, a: rowZ(i, clean.length), b: rowZ(row.to, totals.length) + ((i % 3) - 1) * 0.2 })),
    ];
    const glass = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      metalness: 0.1,
      roughness: 0.06,
      clearcoat: 1,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      envMapIntensity: 1.6,
    });
    // A soft fill in the same shape, so the pipes keep their colour against the dark.
    const tint = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const tones = SHEETS.map((sheet) => new THREE.Color(sheet.metal));
    const mixed = new THREE.Color();
    const pipes = threads.map((thread) => {
      const count = POINTS * (AROUND + 1);
      const colors = new Float32Array(count * 3);
      for (let v = 0; v < count; v++) {
        mixed.lerpColors(tones[thread.from], tones[thread.from + 1], Math.floor(v / (AROUND + 1)) / (POINTS - 1));
        mixed.toArray(colors, v * 3);
      }
      const faces: number[] = [];
      for (let k = 0; k < POINTS - 1; k++) {
        for (let q = 0; q < AROUND; q++) {
          const v = k * (AROUND + 1) + q;
          faces.push(v, v + AROUND + 1, v + 1, v + 1, v + AROUND + 1, v + AROUND + 2);
        }
      }
      const shape = new THREE.BufferGeometry()
        .setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3))
        .setAttribute("normal", new THREE.BufferAttribute(new Float32Array(count * 3), 3))
        .setAttribute("color", new THREE.BufferAttribute(colors, 3));
      shape.setIndex(faces);
      for (const material of [glass, tint]) {
        const mesh = new THREE.Mesh(shape, material);
        mesh.renderOrder = material === tint ? 2 : 1;
        mesh.frustumCulled = false;
        group.add(mesh);
      }
      return { shape, radius: thread.from ? 0.16 : 0.12 };
    });
    const COINS = 4;
    const coins = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(1, 1, 0.26, 28).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xffb93c, metalness: 1, roughness: 0.18, emissive: 0xffa21f, emissiveIntensity: 0.6 }),
      threads.length * COINS,
    );
    coins.frustumCulled = false;
    group.add(coins);
    const pose = new THREE.Object3D();
    const spark = glow();

    const specks = new Float32Array(780);
    for (let i = 0; i < specks.length; i += 3) {
      specks[i] = (Math.random() - 0.5) * 20;
      specks[i + 1] = (Math.random() - 0.5) * 12;
      specks[i + 2] = (Math.random() - 0.5) * 12;
    }
    const dust = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(specks, 3)),
      new THREE.PointsMaterial({ map: spark, color: 0xffdcae, size: 0.09, transparent: true, opacity: 0.45, depthWrite: false }),
    );
    scene.add(dust);

    const spot = new THREE.Vector3();
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      request();
    };
    const here = new THREE.Vector3();
    const ahead = new THREE.Vector3();
    const behind = new THREE.Vector3();
    const across = new THREE.Vector3();
    const up = new THREE.Vector3();

    const draw = (now: number) => {
      frame = 0;
      const storyBox = story.getBoundingClientRect();
      const endBox = end.getBoundingClientRect();
      const inStory = storyBox.bottom > 0;
      const inEnd = endBox.top < innerHeight;
      canvas.style.visibility = inStory || inEnd ? "visible" : "hidden";
      if (!inStory && !inEnd) return;

      begin ||= now;
      const t = still ? 3 : (now - begin) / 1000;
      const scrolled = clamp(-storyBox.top / Math.max(1, storyBox.height - innerHeight));
      open += ((inStory ? clamp((scrolled - 0.04) / 0.56) : clamp(endBox.top / innerHeight)) - open) * (still ? 1 : 0.09);
      pointer.sx += (pointer.x - pointer.sx) * 0.06;
      pointer.sy += (pointer.y - pointer.sy) * 0.06;
      const e = ease(open);
      const enter = still ? 1 : 1 - (1 - clamp(t / 2.4)) ** 4;
      const gap = 0.95 + e * 1.7 + (1 - enter) * 1.6;
      const tall = h > w;

      group.rotation.y = -0.5 + e * 0.24 + Math.sin(t * 0.22) * 0.09 + pointer.sx * 0.12 + (1 - enter) * -0.7;
      group.position.y = (enter - 1) * 3;
      const distance = tall ? 53 + e * 3 : 24 + e * 3.5;
      camera.position.set(0, distance * (0.5 - e * 0.16), distance * (0.86 + e * 0.08));
      camera.lookAt(0, tall ? 3 - e * 0.6 : (1 - e) * 1.9, 0);
      camera.setViewOffset(w, h, tall || !inStory ? 0 : e * 0.17 * w, 0, w, h);
      camera.updateMatrixWorld();

      // Sheets lean towards the reader as they open, so the rows can be read.
      const lean = 0.06 + e * 0.34 - pointer.sy * 0.05;
      sheets.forEach(({ sheet }, i) => {
        sheet.position.set(0, (i - 1) * gap + Math.sin(t * 0.8 + i * 1.4) * 0.05, 0);
        sheet.rotation.x = lean;
      });
      group.updateMatrixWorld();

      const seen = clamp((t - 0.9) / 1.2);
      glass.visible = tint.visible = coins.visible = seen > 0;
      glass.opacity = seen * 0.5;
      tint.opacity = seen * 0.2;
      if (seen > 0) {
        const slope = Math.sin(lean);
        const cos = Math.cos(lean);
        threads.forEach((thread, n) => {
          const { shape, radius } = pipes[n];
          const low = sheets[thread.from].sheet.position.y;
          const high = sheets[thread.from + 1].sheet.position.y;
          const bulge = (0.75 + (n % 5) * 0.12) * (0.7 + e * 0.5);
          const at = (k: number, out: THREE.Vector3) => {
            const bend = ease(k);
            const z = thread.a + (thread.b - thread.a) * bend;
            return out.set(
              thread.side * (WIDE / 2 - 0.05 + bulge * Math.sin(Math.PI * k) ** 0.8),
              low + (high - low) * bend - z * slope,
              z * cos,
            );
          };
          const places = shape.attributes.position as THREE.BufferAttribute;
          const normals = shape.attributes.normal as THREE.BufferAttribute;
          for (let k = 0; k < POINTS; k++) {
            at(k / (POINTS - 1), here);
            at(Math.min(1, k / (POINTS - 1) + 0.01), ahead);
            at(Math.max(0, k / (POINTS - 1) - 0.01), behind);
            ahead.sub(behind).normalize();
            across.set(1, 0, 0).addScaledVector(ahead, -ahead.x).normalize();
            up.crossVectors(ahead, across);
            for (let q = 0; q <= AROUND; q++) {
              const turn = (q / AROUND) * Math.PI * 2;
              const c = Math.cos(turn);
              const d = Math.sin(turn);
              const v = k * (AROUND + 1) + q;
              const nx = across.x * c + up.x * d;
              const ny = across.y * c + up.y * d;
              const nz = across.z * c + up.z * d;
              normals.setXYZ(v, nx, ny, nz);
              places.setXYZ(v, here.x + nx * radius, here.y + ny * radius, here.z + nz * radius);
            }
          }
          places.needsUpdate = normals.needsUpdate = true;
          for (let q = 0; q < COINS; q++) {
            const k = (t * 0.13 + q / COINS + n * 0.137) % 1;
            at(k, pose.position);
            pose.rotation.set(0.25, t * 1.6 + n + q * 2, 0);
            pose.scale.setScalar(radius * 0.92 * seen * clamp(Math.min(k, 1 - k) * 10));
            pose.updateMatrix();
            coins.setMatrixAt(n * COINS + q, pose.matrix);
          }
        });
        coins.instanceMatrix.needsUpdate = true;
      }
      dust.rotation.y = t * 0.015;
      renderer.render(scene, camera);

      if (inStory) {
        if (intro) {
          const out = clamp(scrolled / 0.18);
          intro.style.opacity = String(1 - out);
          intro.style.transform = `translateY(${out * -90}px)`;
          intro.style.filter = out && !still ? `blur(${out * 10}px)` : "";
          intro.style.visibility = out === 1 ? "hidden" : "";
        }
        // Labels run gold, silver, bronze, and follow their sheet on wide screens.
        labels.forEach((label, i) => {
          spot.set(0, 0, 0).applyMatrix4(sheets[2 - i].sheet.matrixWorld).project(camera);
          label.style.setProperty("--y", `${(0.5 - spot.y * 0.5) * h}px`);
          label.style.opacity = String(clamp((e - 0.5 - (2 - i) * 0.12) * 5));
        });
      }
      if (!still) request();
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still) return;
      pointer.x = (event.clientX / innerWidth) * 2 - 1;
      pointer.y = 1 - (event.clientY / innerHeight) * 2;
    };
    paint();
    const watcher = new ResizeObserver(resize);
    watcher.observe(canvas);
    addEventListener("scroll", request, { passive: true });
    addEventListener("pointermove", move, { passive: true });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      removeEventListener("scroll", request);
      removeEventListener("pointermove", move);
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="sheets" aria-hidden="true" />;
}
