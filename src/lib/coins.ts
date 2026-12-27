import * as THREE from "three";
import { BRONZE, buildSet, clamp, coinGeometry, dice, GOLD } from "@/lib/studio";

export const GROUPS = [
  { name: "Paid", count: 20 },
  { name: "Late", count: 9 },
  { name: "Failed", count: 5 },
];
const GOOD = GROUPS.reduce((sum, g) => sum + g.count, 0);
const COPIES = 6;
const BAD = 5;
const COUNT = GOOD + COPIES + BAD;
const RADIUS = 0.42;
const THICK = 0.13;
const FLOOR = -1.6;

type Coin = {
  at: THREE.Vector3; speed: THREE.Vector3; turn: THREE.Euler; size: number; color: THREE.Color; pull: number;
  a: number; b: number; c: number;
};
type Goal = { x: number; y: number; z: number; tilt: number; lean: number; size: number; color: number };

/** Every coin is one payment. Each step gives it a new place, and a spring takes it there. */
export function createCoins(environment: THREE.Texture) {
  const scene = new THREE.Scene();
  scene.environment = environment;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  buildSet(scene, FLOOR, 16);
  const mesh = new THREE.InstancedMesh(coinGeometry(RADIUS, THICK), new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.3 }), COUNT);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const root = new THREE.Group();
  root.add(mesh);
  scene.add(root);

  const random = dice(23);
  const coins: Coin[] = Array.from({ length: COUNT }, (_, i) => ({
    at: new THREE.Vector3((random() - 0.5) * 6, 4 + random() * 4, 0),
    speed: new THREE.Vector3(),
    turn: new THREE.Euler(random() * 6, 0, random() * 6),
    size: 1,
    color: new THREE.Color(BRONZE),
    pull: 34 + random() * 40,
    a: random(),
    b: random(),
    c: (i * 0.618) % 1,
  }));
  // Order of arrival is mixed, so copies and bad records sit among the good ones.
  const order = coins.map((coin, i) => ({ i, k: coin.b })).sort((p, q) => p.k - q.k).map((o) => o.i);
  const arrival = coins.map((_, i) => order.indexOf(i));

  const goal = (i: number, step: number, time: number): Goal => {
    const coin = coins[i];
    const bad = i >= COUNT - BAD;
    const copy = i >= GOOD && !bad;
    if (step === 0) {
      const k = (arrival[i] / COUNT + time * 0.055) % 1;
      const angle = k * 9;
      const wide = 1.95 + Math.sin(k * 5) * 0.35;
      return {
        x: Math.cos(angle) * wide + (coin.a - 0.5) * 0.3, y: 1.9 - k * 3.5, z: Math.sin(angle) * wide + (coin.c - 0.5) * 0.3,
        tilt: time * (0.6 + coin.a) + coin.b * 6, lean: time * 0.5 + coin.c * 6, size: Math.min(1, k * 9, (1 - k) * 9), color: BRONZE,
      };
    }
    if (step === 1) {
      // Three layers dropped as they came.
      const n = arrival[i];
      const layer = n < 22 ? 0 : n < 37 ? 1 : 2;
      const inside = layer === 0 ? n : layer === 1 ? n - 22 : n - 37;
      const size = [22, 15, 8][layer];
      const angle = inside * 2.39996 + layer;
      const far = Math.sqrt((inside + 0.4) / size) * [2.15, 1.55, 0.9][layer];
      return {
        x: Math.cos(angle) * far, y: FLOOR + THICK / 2 + layer * 0.17 + coin.a * 0.07, z: Math.sin(angle) * far * 0.9,
        tilt: (coin.a - 0.5) * (0.35 + layer * 0.5), lean: (coin.b - 0.5) * (0.35 + layer * 0.5), size: 1, color: bad ? 0x5a140a : BRONZE,
      };
    }
    if (step === 2) {
      if (bad) {
        return { x: (i - (COUNT - BAD) - 2) * 0.62, y: FLOOR + THICK / 2, z: 2.75, tilt: 0.06, lean: 0, size: 0.8, color: 0x6b140a };
      }
      const n = copy ? (i - GOOD) * 5 + 2 : i;
      return {
        x: ((n % 6) - 2.5) * 0.94, y: FLOOR + THICK / 2 + (copy ? 0.14 : 0), z: (Math.floor(n / 6) - 2.5) * 0.92 - 0.25,
        tilt: 0, lean: 0, size: copy ? 0 : 1, color: 0x9ea7b4,
      };
    }
    if (bad || copy) return { x: 0, y: FLOOR, z: 3.6, tilt: 0, lean: 0, size: 0, color: BRONZE };
    let n = i;
    let group = 0;
    while (n >= GROUPS[group].count) n -= GROUPS[group++].count;
    return {
      x: (group - 1) * 1.55 + (coin.a - 0.5) * 0.05, y: FLOOR + THICK * (n + 0.5), z: (coin.b - 0.5) * 0.05,
      tilt: 0, lean: 0, size: 1.24, color: GOLD,
    };
  };

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR);
  const hit = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  const label = new THREE.Vector3();
  let settled = false;

  return function render(
    renderer: THREE.WebGLRenderer,
    view: { width: number; height: number; step: number; time: number; delta: number; pointerX: number; pointerY: number; labels: HTMLElement[]; still: boolean },
  ) {
    const { width, height, step, time, delta, labels, still } = view;
    const tall = height > width;
    camera.aspect = width / height;
    const far = tall ? 30 : 19;
    const high = step === 3 ? 0.3 : 0.52;
    camera.userData.high = settled ? camera.userData.high + (high - camera.userData.high) * Math.min(1, delta * 3) : high;
    camera.position.set(0, far * camera.userData.high, far * 0.88);
    camera.lookAt(0, -0.35, 0);
    camera.setViewOffset(width, height, tall ? 0 : -0.21 * width, (tall ? -0.015 : -0.1) * height, width, height);
    camera.updateMatrixWorld();
    root.rotation.y = step === 3 ? -0.12 : 0.35;
    root.rotation.y += Math.sin(time * 0.3) * 0.08;
    root.updateMatrixWorld();
    pointer.set(view.pointerX, view.pointerY);
    ray.setFromCamera(pointer, camera);
    const over = ray.ray.intersectPlane(ground, hit);
    if (over) root.worldToLocal(hit);

    const parts = still || !settled ? 1 : 2;
    coins.forEach((coin, i) => {
      const to = goal(i, step, time);
      // Coins near the pointer jump, as the blocks did.
      const near = over && step > 0 ? Math.exp(-((coin.at.x - hit.x) ** 2 + (coin.at.z - hit.z) ** 2) * 1.6) : 0;
      const jump = near * (step === 3 ? 0.12 : 0.5);
      for (let n = 0; n < parts; n++) {
        const d = delta / parts;
        if (still || !settled) {
          coin.at.set(to.x, to.y, to.z);
          coin.speed.set(0, 0, 0);
          coin.size = to.size;
          coin.turn.set(to.tilt, 0, to.lean);
          coin.color.set(to.color);
          continue;
        }
        const drag = 2 * Math.sqrt(coin.pull) * 0.72;
        coin.speed.x += ((to.x - coin.at.x) * coin.pull - coin.speed.x * drag) * d;
        coin.speed.y += ((to.y + jump - coin.at.y) * coin.pull - coin.speed.y * drag) * d;
        coin.speed.z += ((to.z - coin.at.z) * coin.pull - coin.speed.z * drag) * d;
        // The stream starts again at the top, so let coins skip there while they are hidden.
        if (step === 0 && to.y - coin.at.y > 3) coin.at.set(to.x, to.y, to.z);
        coin.at.addScaledVector(coin.speed, d);
        if (coin.at.y < FLOOR + THICK / 2) {
          coin.at.y = FLOOR + THICK / 2;
          coin.speed.y = Math.abs(coin.speed.y) * 0.3;
        }
        const k = 1 - Math.exp(-d * 8);
        // Turn the short way round.
        const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
        const rush = clamp(coin.speed.length() * 0.1);
        coin.turn.x += wrap(to.tilt - coin.turn.x) * k + rush * coin.speed.z * d;
        coin.turn.z += wrap(to.lean - coin.turn.z) * k - rush * coin.speed.x * d;
        coin.size += (to.size - coin.size) * k;
        coin.color.lerp(color.set(to.color), 1 - Math.exp(-d * 4));
      }
      dummy.position.copy(coin.at);
      dummy.rotation.copy(coin.turn);
      dummy.scale.set(coin.size, step === 3 ? 1 : coin.size, coin.size);
      if (coin.size < 0.01) dummy.scale.setScalar(0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, coin.color);
    });
    settled = true;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    labels.forEach((el, i) => {
      const { count } = GROUPS[i];
      label.set((i - 1) * 1.55, FLOOR + THICK * count + 0.42, 0);
      root.localToWorld(label).project(camera);
      el.style.transform = `translate(${(label.x * 0.5 + 0.5) * width}px, ${(0.5 - label.y * 0.5) * height}px) translate(-50%, -50%)`;
      el.style.opacity = step === 3 ? "1" : "0";
    });
    renderer.render(scene, camera);
  };
}
