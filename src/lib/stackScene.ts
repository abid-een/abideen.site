import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { stack } from "@/lib/content";
import { colors, icons } from "@/lib/icons";
import { buildSet, inside, pause, type Room } from "@/lib/studio";

const FLOOR = -1.2;
const KEY = { size: 1.1, tall: 0.42 };
const EDGE = 0.12;
const STRIP = 0.46;

/** Trays per row: the domain, its number of columns, and the space each key gets. */
const WIDE = [
  [{ group: 0, columns: 2, cell: 1.56 }, { group: 1, columns: 3, cell: 1.56 }],
  [{ group: 2, columns: 2, cell: 1.18 }, { group: 3, columns: 2, cell: 1.18 }, { group: 4, columns: 2, cell: 1.18 }],
];
const TALL = [
  [{ group: 0, columns: 4, cell: 1.34 }],
  [{ group: 1, columns: 5, cell: 1.07 }],
  [{ group: 2, columns: 2, cell: 1.21 }, { group: 3, columns: 2, cell: 1.21 }],
  [{ group: 4, columns: 2, cell: 1.21 }],
];

/** Text as a picture that lies flat. Width and height are in scene units. */
function plate(text: string, width: number, height: number, size: number, ink: string, align: "left" | "center") {
  const canvas = document.createElement("canvas");
  const unit = 256;
  canvas.width = width * unit;
  canvas.height = height * unit;
  const c = canvas.getContext("2d")!;
  const font = (px: number) => `600 ${px}px ${getComputedStyle(document.body).fontFamily}`;
  c.font = font(size * unit);
  c.font = font(Math.min(size * unit, (size * unit * canvas.width * 0.94) / c.measureText(text).width));
  c.fillStyle = ink;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(text, align === "left" ? 0 : canvas.width / 2, canvas.height * 0.54);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
}

/** An icon outline as a thin raised piece of metal, lying flat around its middle. */
function relief(path: string) {
  const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${path}"/></svg>`);
  const shapes = paths.flatMap((item) => SVGLoader.createShapes(item));
  const scale = 0.52 / 24;
  return new THREE.ExtrudeGeometry(shapes, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.12, bevelSegments: 1, curveSegments: 6 })
    .translate(-12, -12, 0)
    .rotateX(Math.PI / 2)
    // The outline's y axis points down, so after the turn the piece faces the floor. Mirror it back up.
    .scale(scale, -scale, scale);
}

export type StackView = {
  width: number; height: number; time: number; delta: number; pointerX: number; pointerY: number;
  /** The domain whose keys stand up, or -1. */
  group: number;
  room: Room;
  still: boolean;
};

/** One key per tool in the tool's own color, on a tray per domain. Keys drop into place and rise under the pointer. */
export async function createStack(environment: THREE.Texture, compile: (scene: THREE.Scene, camera: THREE.Camera) => Promise<unknown>) {
  const scene = new THREE.Scene();
  scene.environment = environment;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const draw = buildSet(scene, FLOOR, 20);
  const root = new THREE.Group();
  root.position.y = FLOOR;
  scene.add(root);

  const body = new RoundedBoxGeometry(KEY.size, KEY.tall, KEY.size, 4, 0.09);
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.55, metalness: 0, roughness: 0.6, side: THREE.DoubleSide });
  const base = new THREE.MeshStandardMaterial({ color: 0x24262c, metalness: 1, roughness: 0.5 });

  const keys: { mesh: THREE.Group; group: number; place: number; x: number; z: number; scale: number; y: number; speed: number }[] = [];
  for (const [group, { items }] of stack.entries()) {
    await pause();
    items.forEach((name, place) => {
      const mesh = new THREE.Group();
      // Glossy enamel keeps the color. Bare metal would mostly show the room.
      const block = new THREE.Mesh(body, new THREE.MeshStandardMaterial({ color: new THREE.Color(colors[name]).multiplyScalar(0.5), metalness: 0.2, roughness: 0.38, envMapIntensity: 0.55 }));
      const icon = new THREE.Mesh(relief(icons[name]), white);
      icon.position.set(0, KEY.tall / 2, -0.12);
      const label = plate(name, KEY.size * 0.94, 0.26, 0.19, "#ffffff", "center");
      label.position.set(0, KEY.tall / 2 + 0.004, 0.35);
      block.castShadow = block.receiveShadow = icon.castShadow = true;
      mesh.add(block, icon, label);
      root.add(mesh);
      keys.push({ mesh, group, place, x: 0, z: 0, scale: 1, y: 0, speed: 0 });
    });
  }

  let trays: THREE.Group | null = null;
  let size = { width: 1, depth: 1 };
  let tall: boolean | null = null;
  const arrange = () => {
    if (trays) root.remove(trays);
    const gap = tall ? 0.5 : 0.28;
    trays = new THREE.Group();
    const rows = (tall ? TALL : WIDE).map((row) =>
      row.map((tray) => ({
        ...tray,
        width: tray.columns * tray.cell + EDGE * 2,
        depth: Math.ceil(stack[tray.group].items.length / tray.columns) * tray.cell + EDGE + STRIP,
      })),
    );
    const widths = rows.map((row) => row.reduce((sum, tray) => sum + tray.width + gap, -gap));
    const depths = rows.map((row) => Math.max(...row.map((tray) => tray.depth)));
    size = { width: Math.max(...widths), depth: depths.reduce((sum, depth) => sum + depth + gap, -gap) };
    let top = -size.depth / 2;
    rows.forEach((row, r) => {
      let left = -widths[r] / 2;
      row.forEach(({ group, columns, cell, width, depth }) => {
        const tray = new THREE.Mesh(new RoundedBoxGeometry(width, 0.14, depth, 4, 0.06), base);
        tray.position.set(left + width / 2, 0.07, top + depth / 2);
        tray.castShadow = tray.receiveShadow = true;
        const title = plate(stack[group].name, width - 0.4, 0.36, 0.25, "#f4f2ee", "left");
        title.position.set(left + width / 2, 0.146, top + depth - STRIP / 2 - 0.01);
        trays!.add(tray, title);
        keys.forEach((key) => {
          if (key.group !== group) return;
          const line = Math.floor(key.place / columns);
          // A last line that isn't full sits in the middle.
          const empty = columns - Math.min(columns, stack[group].items.length - line * columns);
          key.x = left + EDGE + ((key.place % columns) + 0.5 + empty / 2) * cell;
          key.z = top + EDGE + (line + 0.5) * cell;
          key.scale = (cell * 0.92) / KEY.size;
        });
        left += width + gap;
      });
      top += depths[r] + gap;
    });
    root.add(trays);
  };

  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR - KEY.tall);
  const hit = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  let settled = false;
  camera.position.set(0, 8, 6);
  await compile(scene, camera);

  return function render(renderer: THREE.WebGLRenderer, view: StackView) {
    const { width, height, time, delta, group, still } = view;
    const upright = height > width;
    if (upright !== tall) {
      tall = upright;
      arrange();
    }
    if (!settled) {
      keys.forEach((key, i) => {
        // On a phone the text is right above the trays, so the tiles drop from lower down.
        key.y = still ? 0 : tall ? 1.2 + i * 0.1 : 5 + i * 0.5;
      });
      settled = true;
    }
    camera.aspect = width / height;
    // Stand far enough back for the trays to fit the free part of the screen.
    const lens = 2 * Math.tan((13 * Math.PI) / 180);
    const free = inside(view.room);
    const across = (size.width + 0.5) / (tall ? 1 : 0.58) / (lens * camera.aspect);
    const down = (size.depth * 0.8 + 0.6) / (tall ? free.share : 0.8) / lens;
    const far = Math.max(across, down) + size.depth * 0.3;
    camera.position.set(0, FLOOR + far * 0.8, far * 0.6);
    camera.lookAt(0, FLOOR, 0);
    camera.setViewOffset(width, height, tall ? 0 : -0.2 * width, (tall ? -free.middle : -0.03) * height, width, height);
    camera.updateMatrixWorld();
    root.rotation.y = tall ? 0 : -0.1;
    root.updateMatrixWorld();

    pointer.set(view.pointerX, view.pointerY);
    ray.setFromCamera(pointer, camera);
    const over = !still && ray.ray.intersectPlane(ground, hit);
    if (over) root.worldToLocal(hit);

    keys.forEach((key) => {
      const { x, z } = key;
      const near = over ? Math.exp(-((x - hit.x) ** 2 + (z - hit.z) ** 2) * 1.6) : 0;
      const goal = (key.group === group ? 0.3 : 0) + near * 0.24;
      if (still) key.y = goal;
      for (let n = 0; n < 2 && !still; n++) {
        const d = delta / 2;
        key.speed += key.y > 1 ? -22 * d : ((goal - key.y) * 90 - key.speed * 9) * d;
        key.y += key.speed * d;
        if (key.y < 0) {
          key.y = 0;
          key.speed = Math.abs(key.speed) * 0.28;
        }
      }
      key.mesh.scale.setScalar(key.scale);
      key.mesh.position.set(x, 0.14 + (KEY.tall / 2) * key.scale + key.y + (still ? 0 : (Math.sin(time * 0.9 - x * 0.5) + 1) * 0.012), z);
      key.mesh.rotation.set(over ? (hit.z - z) * near * 0.14 : 0, 0, over ? (x - hit.x) * near * 0.14 : 0);
    });
    draw(renderer, camera, time);
  };
}
