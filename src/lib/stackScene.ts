import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { stack } from "@/lib/content";
import { buildSet } from "@/lib/studio";

const FLOOR = -1.2;
const SIZE = { x: 1.72, y: 0.62, z: 1.06 };
const GAP = 0.15;

/** The name of a tool, drawn as a picture that lies on top of its block. */
function nameplate(text: string, ink: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 316;
  const c = canvas.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily;
  c.font = `600 104px ${family}`;
  const size = Math.min(104, (104 * 430) / c.measureText(text).width);
  c.font = `600 ${size}px ${family}`;
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 256, 164);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export type StackView = {
  width: number; height: number; time: number; delta: number; pointerX: number; pointerY: number;
  /** The group whose blocks stand up, or -1. */
  group: number;
  still: boolean;
};

/** One metal block per tool. They drop into place, and sink under the pointer like keys. */
export function createStack(environment: THREE.Texture) {
  const scene = new THREE.Scene();
  scene.environment = environment;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  buildSet(scene, FLOOR, 18);
  const root = new THREE.Group();
  root.position.y = FLOOR;
  scene.add(root);

  const box = new RoundedBoxGeometry(SIZE.x, SIZE.y, SIZE.z, 5, 0.1);
  const plate = new THREE.PlaneGeometry(SIZE.x * 0.96, SIZE.z * 0.96).rotateX(-Math.PI / 2).translate(0, SIZE.y / 2 + 0.004, 0);
  const blocks = stack.flatMap(({ metal, items }, group) => {
    const material = new THREE.MeshStandardMaterial({ color: metal, metalness: 1, roughness: 0.34 });
    return items.map((name) => {
      const mesh = new THREE.Mesh(box, material);
      mesh.castShadow = mesh.receiveShadow = true;
      const ink = group === stack.length - 1 ? "#f4f2ee" : "#0b0b0d";
      const label = new THREE.Mesh(
        plate,
        new THREE.MeshBasicMaterial({ map: nameplate(name, ink), transparent: true, depthWrite: false }),
      );
      mesh.add(label);
      root.add(mesh);
      return { mesh, group, y: 0, speed: 0 };
    });
  });

  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLOOR - SIZE.y);
  const hit = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  let settled = false;

  return function render(renderer: THREE.WebGLRenderer, view: StackView) {
    const { width, height, time, delta, group, still } = view;
    const tall = height > width || width < 760;
    const columns = tall ? 3 : 4;
    const rows = Math.ceil(blocks.length / columns);
    if (!settled) {
      blocks.forEach((block, i) => {
        block.y = still ? 0 : 5 + i * 0.55;
      });
      settled = true;
    }
    camera.aspect = width / height;
    // Stand far enough back for all columns to fit the free part of the screen.
    const across = (columns * (SIZE.x + GAP) + 0.9) / (tall ? 1 : 0.58);
    const far = Math.max(12.5, across / (2 * Math.tan((13 * Math.PI) / 180) * camera.aspect));
    camera.position.set(0, far * 0.72, far * 0.7);
    camera.lookAt(0, FLOOR, 0);
    camera.setViewOffset(width, height, tall ? 0 : -0.195 * width, tall ? -0.2 * height : -0.01 * height, width, height);
    camera.updateMatrixWorld();
    root.rotation.y = tall ? 0 : -0.16;
    root.updateMatrixWorld();

    pointer.set(view.pointerX, view.pointerY);
    ray.setFromCamera(pointer, camera);
    const over = !still && ray.ray.intersectPlane(ground, hit);
    if (over) root.worldToLocal(hit);

    blocks.forEach((block, i) => {
      const x = ((i % columns) - (columns - 1) / 2) * (SIZE.x + GAP);
      const z = (Math.floor(i / columns) - (rows - 1) / 2) * (SIZE.z + GAP);
      const near = over ? Math.exp(-((x - hit.x) ** 2 + (z - hit.z) ** 2) * 1.1) : 0;
      const goal = (block.group === group ? 0.42 : 0) + near * 0.3 + (still ? 0 : (Math.sin(time * 0.9 - x * 0.5 - z * 0.7) + 1) * 0.03);
      if (still) block.y = goal;
      for (let n = 0; n < 2 && !still; n++) {
        const d = delta / 2;
        block.speed += block.y > 1 ? -22 * d : ((goal - block.y) * 90 - block.speed * 9) * d;
        block.y += block.speed * d;
        if (block.y < 0) {
          block.y = 0;
          block.speed = Math.abs(block.speed) * 0.28;
        }
      }
      block.mesh.position.set(x, SIZE.y / 2 + block.y, z);
      block.mesh.rotation.set(over ? (hit.z - z) * near * 0.12 : 0, 0, over ? (x - hit.x) * near * 0.12 : 0);
    });
    renderer.render(scene, camera);
  };
}
