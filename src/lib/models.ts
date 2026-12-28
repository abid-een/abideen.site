import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { dice } from "@/lib/studio";

/** What a part is made of. Everything is metal, and glow makes it a light. */
type Finish = { color: number; rough: number; glow?: number };
const SILVER: Finish = { color: 0xd3d9e2, rough: 0.26 };
const STEEL: Finish = { color: 0x8d96a3, rough: 0.34 };
const DARK: Finish = { color: 0x24272d, rough: 0.36 };
const BLACK: Finish = { color: 0x0b0c0e, rough: 0.5 };
const GLASS: Finish = { color: 0x1c2836, rough: 0.08 };
const GOLD: Finish = { color: 0xf2ad35, rough: 0.2 };
const COPPER: Finish = { color: 0xd0703a, rough: 0.24 };
const LAMP: Finish = { color: 0xffd9a0, rough: 0.5, glow: 2.2 };
const AMBER: Finish = { color: 0xff8412, rough: 0.5, glow: 1.3 };
const RED: Finish = { color: 0xf0140a, rough: 0.5, glow: 0.85 };

type Point = [number, number, number];
type Place = { at?: Point; turn?: Point; size?: Point };

/** Collects parts and joins them into one mesh. */
class Kit {
  private parts: THREE.BufferGeometry[] = [];

  add(shape: THREE.BufferGeometry, { color, rough, glow = 0 }: Finish, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] }: Place = {}) {
    const part = shape.index ? shape.toNonIndexed() : shape.clone();
    for (const name of Object.keys(part.attributes)) if (name !== "position" && name !== "normal") part.deleteAttribute(name);
    part.applyMatrix4(
      new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size)),
    );
    const { count } = part.getAttribute("position");
    const { r, g, b } = new THREE.Color(color);
    const paint = new Float32Array(count * 3);
    const look = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      paint.set([r, g, b], i * 3);
      look.set([rough, glow], i * 2);
    }
    part.setAttribute("color", new THREE.BufferAttribute(paint, 3));
    part.setAttribute("look", new THREE.BufferAttribute(look, 2));
    this.parts.push(part);
    return this;
  }

  box(w: number, h: number, d: number, finish: Finish, at: Point, bevel = 0.02, turn?: Point) {
    const r = Math.min(bevel, w / 2.01, h / 2.01, d / 2.01);
    return this.add(bevel ? new RoundedBoxGeometry(w, h, d, Math.min(w, h, d) < 0.14 ? 1 : 2, r) : new THREE.BoxGeometry(w, h, d), finish, { at, turn });
  }

  rod(radius: number, length: number, finish: Finish, at: Point, turn?: Point, sides = 32, top = radius) {
    return this.add(new THREE.CylinderGeometry(top, radius, length, sides), finish, { at, turn });
  }

  /** Spins a profile of [radius, height] corners round the y axis, keeping the corners sharp. */
  lathe(profile: [number, number][], finish: Finish, place?: Place, sides = 96) {
    const points = profile.flatMap(([x, y], i) => {
      const p = new THREE.Vector2(x, y);
      return i && i < profile.length - 1 ? [p, p.clone()] : [p];
    });
    return this.add(new THREE.LatheGeometry(points, sides), finish, place);
  }

  /** Pushes a side view out to a width, centred, with rounded edges. */
  slab(outline: [number, number][], width: number, finish: Finish, place?: Place, bevel = 0.03) {
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    const solid = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 24 });
    solid.translate(0, 0, -width / 2 + bevel);
    return this.add(toCreasedNormals(solid, 0.5), finish, place);
  }

  mesh() {
    return new THREE.Mesh(mergeGeometries(this.parts));
  }
}

export type Model = {
  root: THREE.Object3D;
  /** Moves the parts. An amount of 0 is the pose the blocks are placed on. */
  live?: (time: number, amount: number) => void;
};

/** A block of floors: slabs, dark glass, bars between the panes and some rooms lit. */
function floors(kit: Kit, x: number, z: number, w: number, d: number, count: number, high: number, base: number, random: () => number) {
  const pane = 0.19;
  for (let f = 0; f < count; f++) {
    const y = base + f * high;
    kit.box(w - 0.08, high, d - 0.08, GLASS, [x, y + high / 2, z], 0);
    kit.box(w, high * 0.3, d, SILVER, [x, y + high * 0.12, z], 0.015);
    for (const [length, turned] of [[w, false], [d, true]] as const) {
      const n = Math.round((length - 0.1) / pane);
      const gap = (length - 0.1) / n;
      for (let i = 0; i <= n; i++) {
        const along = -length / 2 + 0.05 + i * gap;
        for (const side of [-1, 1]) {
          const out = side * ((turned ? w : d) / 2 - 0.03);
          const at = (o: number, a: number): Point => (turned ? [x + o, y + high * 0.63, z + a] : [x + a, y + high * 0.63, z + o]);
          kit.box(turned ? 0.03 : 0.016, high * 0.74, turned ? 0.016 : 0.03, STEEL, at(out, along), 0);
          if (i < n && random() < 0.42) {
            const warm = { ...LAMP, glow: 0.35 + random() * 1.1 };
            kit.box(turned ? 0.01 : gap * 0.8, high * 0.5, turned ? gap * 0.8 : 0.01, warm, at(out - side * 0.006, along + gap / 2), 0);
          }
        }
      }
    }
  }
  const top = base + count * high;
  kit.box(w + 0.05, 0.1, d + 0.05, SILVER, [x, top + 0.03, z], 0.02);
  kit.box(w - 0.08, 0.02, d - 0.08, DARK, [x, top + 0.08, z], 0);
  return top + 0.09;
}

function wheel(kit: Kit, x: number, y: number, z: number, radius: number, wide: number, rim: Finish) {
  const side = Math.sign(z) || 1;
  const turn: Point = [(side * Math.PI) / 2, 0, 0];
  const r = radius;
  const h = wide / 2;
  kit.lathe([[r * 0.6, -h], [r * 0.93, -h], [r, -h * 0.72], [r, h * 0.72], [r * 0.93, h], [r * 0.62, h], [r * 0.6, h * 0.8]], BLACK, { at: [x, y, z], turn }, 48);
  kit.lathe([[r * 0.62, h * 0.95], [r * 0.56, h * 0.98], [r * 0.5, h * 0.45], [r * 0.26, h * 0.35], [r * 0.22, h * 0.9], [0, h * 0.95]], rim, { at: [x, y, z], turn }, 48);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    kit.rod(r * 0.05, 0.03, STEEL, [x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36, z + side * h * 0.44], turn, 8);
  }
}

function hospital(): Model {
  const kit = new Kit();
  const random = dice(41);
  kit.box(4.7, 0.1, 3.1, DARK, [0, 0.05, 0.15], 0.03);
  kit.box(4.5, 0.05, 2.9, STEEL, [0, 0.12, 0.15], 0.02);
  const ground = 0.145;
  const tower = floors(kit, 0.75, -0.35, 2.3, 1.35, 9, 0.33, ground, random);
  const wing = floors(kit, -1.3, -0.1, 1.75, 1.85, 4, 0.33, ground, random);

  // The spine with the cross
  kit.box(0.74, tower + 0.28, 0.3, SILVER, [0.35, (tower + 0.28 + ground) / 2, 0.4], 0.035);
  kit.box(0.44, 0.13, 0.06, RED, [0.35, tower - 0.22, 0.56], 0.02).box(0.13, 0.44, 0.06, RED, [0.35, tower - 0.22, 0.56], 0.02);
  for (let i = 0; i < 6; i++) kit.box(0.42, 0.16, 0.02, i % 3 ? { ...LAMP, glow: 0.9 } : GLASS, [0.35, 0.95 + i * 0.27, 0.55], 0.008);

  // Entrance
  kit.box(1.25, 0.08, 0.95, SILVER, [0.35, 0.72, 0.98], 0.025).box(1.2, 0.03, 0.03, RED, [0.35, 0.72, 1.46], 0.01);
  for (const x of [-0.15, 0.85]) kit.rod(0.03, 0.56, SILVER, [x, 0.42, 1.36]);
  for (let i = 0; i < 4; i++) kit.box(0.16, 0.42, 0.02, { ...LAMP, glow: 1.5 }, [0.1 + i * 0.175, 0.37, 0.56], 0.006);
  kit.box(1.1, 0.03, 0.8, SILVER, [0.35, 0.155, 1.0], 0.012);

  // Landing pad on the wing
  kit.rod(0.72, 0.06, DARK, [-1.3, wing + 0.05, -0.1], undefined, 64);
  kit.add(new THREE.TorusGeometry(0.6, 0.018, 12, 96), GOLD, { at: [-1.3, wing + 0.085, -0.1], turn: [Math.PI / 2, 0, 0] });
  for (const x of [-0.17, 0.17]) kit.box(0.08, 0.02, 0.5, SILVER, [-1.3 + x, wing + 0.088, -0.1], 0.006);
  kit.box(0.3, 0.02, 0.08, SILVER, [-1.3, wing + 0.088, -0.1], 0.006);
  for (let i = 0; i < 12; i++) kit.add(new THREE.SphereGeometry(0.02, 10, 8), LAMP, { at: [-1.3 + Math.cos(i * 0.5236) * 0.68, wing + 0.09, -0.1 + Math.sin(i * 0.5236) * 0.68] });

  // Roof plant
  for (const [x, z, w] of [[1.35, -0.55, 0.5], [0.9, -0.6, 0.3], [1.5, -0.12, 0.3]]) {
    kit.box(w, 0.2, 0.3, STEEL, [x, tower + 0.1, z], 0.02);
    kit.rod(0.09, 0.04, DARK, [x, tower + 0.21, z]);
  }
  kit.rod(0.012, 0.7, SILVER, [1.75, tower + 0.35, -0.8], undefined, 12).add(new THREE.SphereGeometry(0.03, 12, 10), RED, { at: [1.75, tower + 0.71, -0.8] });

  // Ambulance
  const [ax, az] = [1.55, 1.12];
  kit.slab([[-0.36, 0.08], [0.36, 0.08], [0.36, 0.2], [0.27, 0.23], [0.19, 0.37], [0.12, 0.4], [-0.36, 0.4]], 0.32, SILVER, { at: [ax, ground, az] }, 0.02);
  kit.box(0.4, 0.05, 0.33, RED, [ax - 0.14, ground + 0.2, az], 0.01);
  kit.box(0.16, 0.035, 0.24, { ...RED, glow: 1.4 }, [ax + 0.05, ground + 0.42, az], 0.012);
  kit.box(0.1, 0.1, 0.325, GLASS, [ax + 0.17, ground + 0.29, az], 0.01);
  kit.box(0.02, 0.04, 0.26, LAMP, [ax + 0.355, ground + 0.16, az], 0.006);
  for (const x of [-0.2, 0.22]) for (const z of [-0.14, 0.14]) wheel(kit, ax + x, ground + 0.075, az + z, 0.075, 0.05, SILVER);
  return { root: kit.mesh() };
}

export function truck(): Model {
  const kit = new Kit();
  // Trailer, with the ribs of a shipping container
  const [t0, t1] = [-2.75, 0.92];
  const middle = (t0 + t1) / 2;
  const long = t1 - t0;
  kit.box(long, 1.34, 1.06, SILVER, [middle, 1.3, 0], 0.03);
  const ribs = 44;
  for (let i = 0; i < ribs; i++) {
    const x = t0 + 0.12 + ((long - 0.24) * (i + 0.5)) / ribs;
    for (const side of [-1, 1]) kit.box(0.042, 1.1, 0.03, SILVER, [x, 1.3, side * 0.535], 0.012);
    if (i % 2) kit.box(0.05, 0.02, 0.9, SILVER, [x, 1.975, 0], 0.008);
  }
  for (const y of [0.67, 1.93]) for (const side of [-1, 1]) kit.box(long + 0.04, 0.09, 0.06, STEEL, [middle, y, side * 0.535], 0.015);
  for (const x of [t0, t1]) for (const side of [-1, 1]) kit.box(0.09, 1.38, 0.09, STEEL, [x, 1.3, side * 0.52], 0.015);
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) kit.box(0.07, 0.03, 0.02, AMBER, [t0 + 0.35 + i * 0.6, 0.67, side * 0.57], 0.006);
  for (const z of [-0.36, -0.14, 0.14, 0.36]) kit.rod(0.014, 1.2, SILVER, [t0 - 0.05, 1.3, z], undefined, 12);
  for (const z of [-0.38, 0.38]) kit.box(0.03, 0.08, 0.16, RED, [t0 - 0.05, 0.6, z], 0.01);

  // Frame
  for (const z of [-0.22, 0.22]) kit.box(4.6, 0.12, 0.08, DARK, [-0.35, 0.52, z], 0.015);
  kit.box(1.5, 0.3, 0.05, STEEL, [-0.75, 0.42, 0.5], 0.02).box(1.5, 0.3, 0.05, STEEL, [-0.75, 0.42, -0.5], 0.02);
  for (const z of [-0.4, 0.4]) kit.box(0.06, 0.5, 0.08, STEEL, [0.15, 0.36, z], 0.01).box(0.16, 0.03, 0.16, STEEL, [0.15, 0.12, z], 0.01);

  // Cab
  const cab: [number, number][] = [[1.05, 0.42], [2.12, 0.42], [2.16, 0.62], [2.14, 1.0], [2.02, 1.62], [1.86, 1.98], [1.5, 2.16], [1.08, 2.2]];
  kit.slab(cab, 1.08, GOLD, undefined, 0.07);
  kit.slab([[2.13, 1.04], [2.165, 1.06], [2.055, 1.6], [2.02, 1.6]], 0.92, GLASS, undefined, 0.01);
  kit.slab([[1.9, 1.86], [2.1, 1.68], [2.12, 1.7], [1.93, 1.92]], 0.98, DARK, undefined, 0.008);
  for (const side of [-1, 1]) {
    kit.slab([[1.52, 1.1], [2.02, 1.1], [1.93, 1.56], [1.52, 1.56]], 0.02, GLASS, { at: [0, 0, side * 0.537] }, 0.006);
    kit.box(0.012, 1.25, 0.012, DARK, [1.45, 1.05, side * 0.54], 0).box(0.16, 0.03, 0.03, SILVER, [1.58, 0.98, side * 0.55], 0.01);
    kit.box(0.05, 0.34, 0.12, DARK, [2.12, 1.42, side * 0.68], 0.02).rod(0.012, 0.18, DARK, [2.08, 1.56, side * 0.6], [Math.PI / 2, 0, 0], 10);
    for (const y of [0.5, 0.68]) kit.box(0.34, 0.035, 0.08, DARK, [1.32, y, side * 0.53], 0.01);
    kit.box(0.04, 0.1, 0.24, { ...LAMP, glow: 3 }, [2.155, 0.6, side * 0.37], 0.015).box(0.03, 0.03, 0.26, AMBER, [2.165, 0.69, side * 0.37], 0.008);
    kit.rod(0.2, 0.8, SILVER, [0.52, 0.45, side * 0.36], [0, 0, Math.PI / 2], 40);
    for (const x of [0.28, 0.76]) kit.rod(0.206, 0.03, STEEL, [x, 0.45, side * 0.36], [0, 0, Math.PI / 2], 40);
    kit.box(0.02, 1.0, 0.03, GOLD, [0.99, 1.6, side * 0.5], 0.008);
  }
  for (let i = 0; i < 6; i++) kit.box(0.03, 0.035, 0.74, i % 2 ? DARK : SILVER, [2.165, 0.76 + i * 0.045, 0], 0.01);
  kit.box(0.09, 0.2, 1.08, SILVER, [2.15, 0.4, 0], 0.035).box(0.02, 0.07, 0.3, DARK, [2.2, 0.4, 0], 0.008);
  for (let i = 0; i < 5; i++) kit.box(0.05, 0.03, 0.08, AMBER, [1.62, 2.13, -0.32 + i * 0.16], 0.01);

  const hubs: Point[] = [[1.68, 0.3, 0.42], [0.02, 0.3, 0.42], [-1.55, 0.3, 0.42], [-2.2, 0.3, 0.42]];
  const root = new THREE.Group();
  root.add(kit.mesh());
  const turning = hubs.flatMap(([x, y, z]) =>
    [-1, 1].map((side) => {
      const tyre = new Kit();
      wheel(tyre, 0, 0, side * 0.0001, 0.3, 0.24, SILVER);
      const mesh = tyre.mesh();
      mesh.position.set(x, y, z * side);
      root.add(mesh);
      return mesh;
    }),
  );
  return {
    root,
    live: (time, amount) => {
      for (const mesh of turning) mesh.rotation.z = -time * 2.4;
      root.children[0].position.y = Math.sin(time * 21) * 0.004 * amount;
    },
  };
}

function vault(): Model {
  const kit = new Kit();
  const face: Point = [Math.PI / 2, 0, 0];
  const ring = (count: number, radius: number, draw: (x: number, y: number, a: number) => void) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      draw(Math.cos(a) * radius, Math.sin(a) * radius, a);
    }
  };
  // Frame in the wall
  kit.lathe([[1.56, -0.34], [1.92, -0.34], [1.92, 0.1], [1.86, 0.16], [1.62, 0.16], [1.56, 0.08], [1.56, -0.34]], STEEL, { turn: face }, 160);
  ring(28, 1.74, (x, y) => kit.rod(0.04, 0.05, SILVER, [x, y, 0.17], face, 6));
  // Door, stepped like a stopper
  kit.lathe([[0, -0.3], [1.36, -0.3], [1.36, -0.06], [1.5, -0.06], [1.5, 0.2], [1.44, 0.26], [1.16, 0.26], [1.12, 0.2], [0.96, 0.2], [0.92, 0.3], [0.62, 0.34], [0.58, 0.28], [0, 0.28]], SILVER, { turn: face }, 160);
  kit.lathe([[1.165, 0.262], [1.165, 0.285], [1.2, 0.285], [1.2, 0.262]], GOLD, { turn: face }, 160);
  ring(24, 1.32, (x, y) => kit.rod(0.045, 0.06, STEEL, [x, y, 0.28], face, 24).rod(0.022, 0.03, DARK, [x, y, 0.31], face, 6));
  // Bolts that slide into the frame
  ring(12, 1.02, (x, y, a) => {
    kit.rod(0.062, 0.3, GOLD, [x * 1.03, y * 1.03, 0.33], [0, 0, a - Math.PI / 2], 32);
    kit.box(0.2, 0.1, 0.12, STEEL, [x * 0.98, y * 0.98, 0.29], 0.02, [0, 0, a]);
  });
  // Hinge
  for (const y of [-0.85, 0.85]) {
    kit.box(0.72, 0.32, 0.16, STEEL, [-1.78, y, 0.24], 0.04).rod(0.15, 0.52, SILVER, [-2.08, y, 0.24], undefined, 48);
    kit.rod(0.165, 0.04, GOLD, [-2.08, y + 0.2, 0.24], undefined, 48).rod(0.165, 0.04, GOLD, [-2.08, y - 0.2, 0.24], undefined, 48);
    for (const x of [-1.86, -1.62]) kit.rod(0.04, 0.05, DARK, [x, y, 0.33], face, 6);
  }
  kit.rod(0.085, 2.3, STEEL, [-2.08, 0, 0.24], undefined, 32);
  // Dial
  kit.lathe([[0, 0], [0.2, 0], [0.2, 0.06], [0.17, 0.09], [0, 0.09]], DARK, { at: [0, 0.4, 0.28], turn: face }, 64);
  ring(30, 0.17, (x, y, a) => kit.box(0.03, 0.006, 0.008, SILVER, [x, 0.4 + y, 0.365], 0, [0, 0, a]));

  // Handle
  const handle = new Kit();
  handle.lathe([[0, 0], [0.17, 0], [0.17, 0.12], [0.12, 0.2], [0, 0.22]], GOLD, { turn: face }, 64);
  ring(5, 0.3, (x, y, a) => handle.rod(0.032, 0.5, GOLD, [x, y, 0.13], [0, 0, a - Math.PI / 2], 24).add(new THREE.SphereGeometry(0.065, 24, 16), GOLD, { at: [x * 1.9, y * 1.9, 0.13] }));
  const root = new THREE.Group();
  const spin = handle.mesh();
  spin.position.set(0, -0.12, 0.34);
  root.add(kit.mesh(), spin);
  return { root, live: (time, amount) => { spin.rotation.z = -amount * (1 - Math.cos(time * 0.7)) * 1.3; } };
}

/** Scales of justice. The beam tips a little and the pans stay level. */
export function scales(): Model {
  const kit = new Kit();
  kit.box(2.1, 0.16, 2.1, DARK, [0, 0.08, 0], 0.03).box(1.7, 0.16, 1.7, STEEL, [0, 0.24, 0], 0.03);
  kit.lathe([[0, 0.32], [0.62, 0.32], [0.62, 0.4], [0.5, 0.48], [0.24, 0.56], [0.15, 0.72], [0.12, 1], [0.1, 2.9], [0.17, 2.96], [0.17, 3.04], [0.1, 3.1], [0.1, 3.36], [0, 3.36]], GOLD, undefined, 72);
  for (const y of [1.1, 1.18, 2.7]) kit.add(new THREE.TorusGeometry(0.125, 0.03, 14, 56), SILVER, { at: [0, y, 0], turn: [Math.PI / 2, 0, 0] });

  const beam = new Kit();
  beam.rod(0.05, 2.9, GOLD, [0, 0, 0], [0, 0, Math.PI / 2], 24).rod(0.15, 0.3, SILVER, [0, 0, 0], [Math.PI / 2, 0, 0], 40);
  beam.add(new THREE.SphereGeometry(0.12, 32, 20), GOLD, { at: [0, 0.32, 0] }).rod(0.03, 0.3, GOLD, [0, 0.15, 0], undefined, 16);
  for (const x of [-1.45, 1.45]) beam.add(new THREE.SphereGeometry(0.085, 24, 16), GOLD, { at: [x, 0, 0] });
  const arm = beam.mesh();
  const swing = new THREE.Group();
  swing.position.y = 3.3;
  swing.add(arm);
  const pans = [-1.45, 1.45].map((x) => {
    const pan = new Kit();
    pan.lathe([[0, -1.72], [0.3, -1.69], [0.54, -1.58], [0.64, -1.44], [0.68, -1.44], [0.58, -1.62], [0.32, -1.76], [0, -1.79]], GOLD, undefined, 72);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const top = new THREE.Vector3(0, -0.06, 0);
      const end = new THREE.Vector3(Math.cos(a) * 0.65, -1.45, Math.sin(a) * 0.65);
      const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(end).normalize()));
      const middle = top.clone().add(end).multiplyScalar(0.5);
      pan.rod(0.014, top.distanceTo(end), SILVER, [middle.x, middle.y, middle.z], [turn.x, turn.y, turn.z], 8);
    }
    const hung = new THREE.Group();
    hung.position.x = x;
    hung.add(pan.mesh());
    swing.add(hung);
    return hung;
  });
  const root = new THREE.Group();
  root.add(kit.mesh(), swing);
  return {
    root,
    live: (time, amount) => {
      swing.rotation.z = Math.sin(time * 0.9) * 0.11 * amount;
      for (const pan of pans) pan.rotation.z = -swing.rotation.z;
    },
  };
}

/** The arm is a Universal Robots UR10e from MuJoCo Menagerie (BSD-3-Clause), see models/robot-license.txt. */
async function robot(): Promise<Model> {
  const { scene } = await new GLTFLoader().loadAsync("models/robot.glb");
  scene.updateMatrixWorld(true);
  const finishes: Record<string, Finish> = { link: GOLD, blue: COPPER, joint: SILVER, black: DARK };
  const kits: Record<string, Kit> = {};
  scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const [link, finish] = (node.name || node.parent!.name).split("-");
    const packed = node.geometry.getAttribute("position");
    const plain = new THREE.BufferGeometry();
    const point = new THREE.Vector3();
    const spread = new Float32Array(packed.count * 3);
    for (let i = 0; i < packed.count; i++) point.fromBufferAttribute(packed, i).applyMatrix4(node.matrixWorld).toArray(spread, i * 3);
    plain.setAttribute("position", new THREE.BufferAttribute(spread, 3));
    plain.setIndex(node.geometry.index);
    (kits[link] ??= new Kit()).add(toCreasedNormals(plain, 0.6), finishes[finish]);
  });
  // A gripper with a part in it
  kits.wrist3
    .rod(0.045, 0.05, DARK, [0, 0.125, 0]).box(0.17, 0.05, 0.07, SILVER, [0, 0.17, 0], 0.01)
    .box(0.022, 0.1, 0.05, DARK, [-0.066, 0.235, 0], 0.005).box(0.022, 0.1, 0.05, DARK, [0.066, 0.235, 0], 0.005)
    .box(0.108, 0.108, 0.108, GOLD, [0, 0.275, 0], 0.012);

  const half = Math.SQRT1_2;
  const joints: { link: string; at: Point; quat: [number, number, number, number]; axis: "y" | "z"; angle: number; sway: number }[] = [
    { link: "base", at: [0, 0, 0], quat: [0, 0, -1, 0], axis: "z", angle: 0, sway: 0 },
    { link: "shoulder", at: [0, 0, 0.181], quat: [0, 0, 0, 1], axis: "z", angle: 0.5, sway: 0.35 },
    { link: "upperarm", at: [0, 0.176, 0], quat: [0, half, 0, half], axis: "y", angle: -2.05, sway: 0.13 },
    { link: "forearm", at: [0, -0.137, 0.613], quat: [0, 0, 0, 1], axis: "y", angle: 1.95, sway: -0.2 },
    { link: "wrist1", at: [0, 0, 0.571], quat: [0, half, 0, half], axis: "y", angle: -1.47, sway: 0.1 },
    { link: "wrist2", at: [0, 0.135, 0], quat: [0, 0, 0, 1], axis: "z", angle: -Math.PI / 2, sway: 0.15 },
    { link: "wrist3", at: [0, 0, 0.12], quat: [0, 0, 0, 1], axis: "y", angle: 0.4, sway: 0.5 },
  ];
  const root = new THREE.Group();
  const stand = new Kit();
  stand.lathe([[0, -0.3], [0.3, -0.3], [0.3, -0.27], [0.27, -0.25], [0.16, -0.23], [0.13, -0.18], [0.13, -0.05], [0.17, -0.02], [0.17, 0], [0, 0]], STEEL, { turn: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) stand.rod(0.016, 0.03, DARK, [Math.cos(i * 0.785) * 0.235, Math.sin(i * 0.785) * 0.235, -0.24], [Math.PI / 2, 0, 0], 6);
  root.add(stand.mesh());
  let parent: THREE.Object3D = root;
  const moving = joints.map((joint) => {
    const holder = new THREE.Group();
    holder.position.set(...joint.at);
    holder.quaternion.set(...joint.quat);
    const turn = new THREE.Group();
    turn.rotation[joint.axis] = joint.angle;
    turn.add(kits[joint.link].mesh());
    holder.add(turn);
    parent.add(holder);
    parent = turn;
    return { ...joint, turn };
  });
  root.rotation.x = -Math.PI / 2;
  const wrap = new THREE.Group();
  wrap.add(root);
  return {
    root: wrap,
    live: (time, amount) => {
      moving.forEach(({ turn, axis, angle, sway }, i) => {
        turn.rotation[axis] = angle + Math.sin(time * 0.8 - i * 0.35) * sway * amount;
      });
    },
  };
}

/** In the order of the industries on the home page. */
export const builders: (() => Model | Promise<Model>)[] = [hospital, truck, robot, vault, scales];
