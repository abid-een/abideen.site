import * as THREE from "three";

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const BRONZE = 0xc4713a;
export const GOLD = 0xf2ad35;

/** Repeatable random numbers, so every visit gets the same arrangement. */
export function dice(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** A dark room with long soft lights, which gives metal something to reflect. */
export function studioLight(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x15161b);
  const panel = (color: number, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(0xffeed8, 1.5, 22, 7, 0, 5.5, -11);
  panel(0xfff4e6, 2.6, 13, 7, 1, 8, -7);
  panel(0xffffff, 1.2, 14, 14, 0, 10, 1);
  panel(0xffffff, 5, 12, 0.7, 0, 9, -1.5);
  panel(0xfff0dd, 6, 2, 9, -9, 3, 2);
  panel(0x9db8ff, 7, 2, 10, 9, 2, -5);
  panel(0xffffff, 3, 10, 1.4, 0, 2, 11);
  panel(0xffffff, 1.4, 4, 9, 6, 4, 9);
  panel(0xffc890, 2.5, 8, 2, -3, -7, 4);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.03);
  generator.dispose();
  return texture;
}

/** Key and rim lights plus a dark polished floor that fades out into the page. */
export function buildSet(scene: THREE.Scene, floorY: number, size: number) {
  const key = new THREE.DirectionalLight(0xfff1e0, 3);
  key.position.set(-5, 11, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 28 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 5;
  const rim = new THREE.DirectionalLight(0x86a8ff, 2.2);
  rim.position.set(8, 3, -8);
  scene.add(key, rim);

  const fade = document.createElement("canvas");
  fade.width = fade.height = 256;
  const c = fade.getContext("2d")!;
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.4, "#777");
  g.addColorStop(1, "#000");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({
      color: 0x100f10,
      roughness: 0.62,
      metalness: 0.2,
      envMapIntensity: 0.16,
      alphaMap: new THREE.CanvasTexture(fade),
      transparent: true,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = floorY;
  floor.receiveShadow = true;
  scene.add(floor);
  return { floor };
}

/** A coin with a raised rim and a ridged edge. */
export function coinGeometry(radius: number, thick: number) {
  const t = thick / 2;
  const profile = [
    [0, -t * 0.62], [radius * 0.8, -t * 0.62], [radius * 0.84, -t], [radius * 0.97, -t], [radius, -t * 0.8],
    [radius, t * 0.8], [radius * 0.97, t], [radius * 0.84, t], [radius * 0.8, t * 0.62], [0, t * 0.62],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  // Repeat each corner, so faces stay flat and edges catch the light.
  const sharp = profile.flatMap((p, i) => (i && i < profile.length - 1 ? [p, p.clone()] : [p]));
  return new THREE.LatheGeometry(sharp, 48);
}
