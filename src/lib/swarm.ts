import * as THREE from "three";
import { stories } from "@/lib/stories";
import type { StoryName } from "@/lib/content";
import { buildSet, clamp, inside, mix, type Room } from "@/lib/studio";

const FLOOR = -1.6;

/** Where one piece should be. Heights are measured from the floor to the middle of the piece. */
export type Goal = {
  x: number; y: number; z: number; tilt?: number; yaw?: number; lean?: number;
  size?: number; tall?: number; color: number;
};
/** Three fixed random numbers that belong to a piece. */
export type Luck = { a: number; b: number; c: number };
export type Story = {
  count: number;
  geometry: () => THREE.BufferGeometry;
  /** Half the thickness of a piece lying flat. */
  half: number;
  color: number;
  /** Something that stands among the pieces. */
  prop?: () => { object: THREE.Object3D; update: (step: number, time: number, delta: number, still: boolean) => void };
  /** One entry per step: camera height, rotation, how far pieces jump under the pointer, and labels. */
  views: { high: number; turn: number; jump: number; labels?: { text: string; count: number; x: number; y: number; z?: number }[] }[];
  goal: (i: number, step: number, time: number, luck: Luck) => Goal;
};
export type SwarmView = {
  width: number; height: number; step: number; time: number; delta: number;
  /** 1 while the title fills the screen, 0 once the story does. */
  title: number;
  opening: Room;
  steps: Room;
  pointerX: number; pointerY: number; labels: HTMLElement[]; still: boolean;
};

/** Every piece is one record. Each step gives it a new place, and a spring takes it there. */
export function createSwarm(environment: THREE.Texture, name: StoryName) {
  const story = stories[name];
  const scene = new THREE.Scene();
  scene.environment = environment;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const draw = buildSet(scene, FLOOR, 16);
  const mesh = new THREE.InstancedMesh(story.geometry(), new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.32, envMapIntensity: 0.85 }), story.count);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const root = new THREE.Group();
  root.position.y = FLOOR;
  root.add(mesh);
  scene.add(root);
  const prop = story.prop?.();
  if (prop) root.add(prop.object);

  const pieces = Array.from({ length: story.count }, (_, i) => {
    const noise = (k: number) => Math.abs((Math.sin((i + 1) * k) * 43758.5453) % 1);
    const luck = { a: noise(12.9898), b: noise(78.233), c: (i * 0.618) % 1 };
    return {
      luck,
      at: new THREE.Vector3(),
      speed: new THREE.Vector3(),
      turn: new THREE.Euler(),
      size: 1,
      tall: 1,
      color: new THREE.Color(story.color),
      pull: 34 + luck.b * 40,
    };
  });

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR);
  const hit = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  const label = new THREE.Vector3();
  let settled = false;
  let high = 0;
  let turn = 0;

  return function render(renderer: THREE.WebGLRenderer, view: SwarmView) {
    const { width, height, step, time, delta, title, labels, still } = view;
    const aim = story.views[step];
    const tall = height > width;
    camera.aspect = width / height;
    // On a phone, stand far enough back for the widest step to fit.
    // Its height has to fit too: above the steps, and while the title is up, between the title and the facts.
    const lens = 2 * Math.tan((13 * Math.PI) / 180);
    const steps = inside(view.steps);
    const opening = inside(view.opening);
    const back = (share: number, high: number) => Math.max(6.9 / camera.aspect, high / share) / lens;
    const far = tall ? mix(back(steps.share, 5.7), back(opening.share, 4.4), title) : 17.5;
    const ease = settled && !still ? Math.min(1, delta * 3) : 1;
    high += (aim.high - high) * ease;
    turn += (aim.turn - turn) * ease;
    camera.position.set(0, far * high, far * 0.88);
    camera.lookAt(0, -0.35, 0);
    camera.setViewOffset(width, height, tall ? 0 : -0.21 * width, (tall ? -mix(steps.middle + 0.03, opening.middle - 0.03, title) : -0.03) * height, width, height);
    camera.updateMatrixWorld();
    root.rotation.y = turn + (still ? 0 : Math.sin(time * 0.3) * 0.08);
    root.updateMatrixWorld();
    pointer.set(view.pointerX, view.pointerY);
    ray.setFromCamera(pointer, camera);
    const over = ray.ray.intersectPlane(ground, hit);
    if (over) root.worldToLocal(hit);

    prop?.update(step, time, delta, still || !settled);
    const parts = still || !settled ? 1 : 2;
    pieces.forEach((piece, i) => {
      const to = story.goal(i, step, time, piece.luck);
      const { tilt = 0, yaw = 0, lean = 0, size = 1, tall: tallness = size } = to;
      const near = over ? Math.exp(-((piece.at.x - hit.x) ** 2 + (piece.at.z - hit.z) ** 2) * 1.6) : 0;
      const jump = near * aim.jump;
      if (still || !settled) {
        piece.at.set(to.x, to.y, to.z);
        piece.size = size;
        piece.tall = tallness;
        piece.turn.set(tilt, yaw, lean);
        piece.color.set(to.color);
      } else {
        for (let n = 0; n < parts; n++) {
          const d = delta / parts;
          const { at, speed, turn: angle, pull } = piece;
          // A piece whose path starts again at the top skips there while it is hidden.
          if (to.y - at.y > 3 && size < 0.2) at.set(to.x, to.y, to.z);
          const drag = 2 * Math.sqrt(pull) * 0.72;
          speed.x += ((to.x - at.x) * pull - speed.x * drag) * d;
          speed.y += ((to.y + jump - at.y) * pull - speed.y * drag) * d;
          speed.z += ((to.z - at.z) * pull - speed.z * drag) * d;
          at.addScaledVector(speed, d);
          if (at.y < story.half) {
            at.y = story.half;
            speed.y = Math.abs(speed.y) * 0.3;
          }
          const k = 1 - Math.exp(-d * 8);
          // Turn the short way round.
          const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
          const rush = clamp(speed.length() * 0.1);
          angle.x += wrap(tilt - angle.x) * k + rush * speed.z * d;
          angle.y += wrap(yaw - angle.y) * k;
          angle.z += wrap(lean - angle.z) * k - rush * speed.x * d;
          piece.size += (size - piece.size) * k;
          piece.tall += (tallness - piece.tall) * k;
          piece.color.lerp(color.set(to.color), 1 - Math.exp(-d * 4));
        }
      }
      dummy.position.copy(piece.at);
      dummy.rotation.copy(piece.turn);
      dummy.scale.set(piece.size, piece.tall, piece.size);
      if (piece.size < 0.01) dummy.scale.setScalar(0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, piece.color);
    });
    settled = true;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    let n = 0;
    story.views.forEach((entry, at) => {
      entry.labels?.forEach(({ x, y, z = 0 }) => {
        const el = labels[n++];
        if (!el) return;
        el.style.opacity = at === step ? "1" : "0";
        if (at !== step) return;
        label.set(x, y, z);
        root.localToWorld(label).project(camera);
        el.style.transform = `translate(${(label.x * 0.5 + 0.5) * width}px, ${(0.5 - label.y * 0.5) * height}px) translate(-50%, -50%)`;
      });
    });
    draw(renderer, camera, time);
  };
}
