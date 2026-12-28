import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { builders, type Model } from "@/lib/models";
import { buildSet, clamp, coinGeometry, dice, GOLD, mix, pause, smooth } from "@/lib/studio";

// How each model stands on its own, and its place and scale in the opening scene.
const POSES = [
  { size: 0.98, yaw: -0.5, y: -1.95, x: -1.0, z: -1.9, small: 0.74 },
  { size: 1.04, yaw: -0.72, y: -1.95, x: -0.75, z: 1.5, small: 0.6 },
  { size: 3.35, yaw: -0.5, y: -0.95, x: 1.55, z: 1.2, small: 0.62 },
  { size: 0.98, yaw: 0.45, y: 0.02, x: 1.75, z: -1.3, small: 0.6 },
];
const FLOOR = -1.95;
const PIECES = 2600;

export type View = { width: number; height: number; stage: number; time: number; tiltX: number; tiltY: number; ending: boolean };

const NOISE = /* glsl */ `
float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float lump(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/**
 * Gives a material the model's own finishes and, if asked, a cut: 0 hides the model, 1 shows all of it,
 * and the cut line glows. The cut is slow to draw, so whole models use a material without it.
 */
function dress(material: THREE.Material, cut: { value: number }, solid: boolean, cuts: boolean) {
  material.customProgramCacheKey = () => `model-${solid}-${cuts}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCut = cut;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 rest;\nattribute vec2 look;\nvarying vec3 vRest;\nvarying vec2 vLook;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = rest;\nvLook = look;");
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>\nuniform float uCut;\nvarying vec3 vRest;\nvarying vec2 vLook;\n${cuts ? NOISE : ""}`,
    );
    if (cuts) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "void main() {",
        `void main() {
          float edge = (uCut * 1.12 - .06) - (lump(vRest * 5.) * .45 + lump(vRest * 17.) * .15 + (vRest.y / 4.4 + .5) * .4);
          if (edge < 0.) discard;`,
      );
    }
    if (solid) {
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vLook.x;")
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += vColor * vLook.y;
          ${cuts ? "totalEmissiveRadiance += vec3(1., .5, .16) * 3. * (1. - smoothstep(0., .035, edge));" : ""}`,
        );
    }
  };
}

type Sculpture = Model & { group: THREE.Group; cut: { value: number }; surface: THREE.BufferGeometry; wear: (whole: boolean) => void };

/** Poses a model, gives it the metal material and keeps a copy of its surface for placing blocks. */
function mount(model: Model, i: number): Sculpture {
  const { size, yaw, y } = POSES[i];
  const stand = new THREE.Group();
  stand.add(model.root);
  stand.scale.setScalar(size);
  stand.rotation.y = yaw;
  stand.position.y = y;
  const group = new THREE.Group();
  group.add(stand);
  model.live?.(0, 0);
  group.updateMatrixWorld(true);
  const cut = { value: 1 };
  const material = new THREE.MeshStandardMaterial({ metalness: 1, vertexColors: true });
  dress(material, cut, true, false);
  const torn = new THREE.MeshStandardMaterial({ metalness: 1, vertexColors: true });
  dress(torn, cut, true, true);
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  dress(depth, cut, false, true);
  const meshes: THREE.Mesh[] = [];
  const surfaces: THREE.BufferGeometry[] = [];
  group.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const posed: THREE.BufferGeometry = node.geometry.clone().applyMatrix4(node.matrixWorld);
    node.geometry.setAttribute("rest", posed.getAttribute("position"));
    surfaces.push(posed);
    node.material = material;
    meshes.push(node);
    node.castShadow = node.receiveShadow = true;
  });
  let was = true;
  const wear = (whole: boolean) => {
    if (whole === was) return;
    was = whole;
    for (const mesh of meshes) {
      mesh.material = whole ? material : torn;
      if (whole) delete (mesh as Partial<THREE.Mesh>).customDepthMaterial;
      else mesh.customDepthMaterial = depth;
    }
  };
  return { ...model, group, cut, wear, surface: mergeGeometries(surfaces) };
}

/** Small metal blocks that carry one model over to the next. */
async function buildPieces(models: Sculpture[]) {
  const box = new RoundedBoxGeometry(1, 0.7, 1, 1, 0.14);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = box.index;
  geometry.setAttribute("position", box.getAttribute("position"));
  geometry.setAttribute("normal", box.getAttribute("normal"));
  geometry.instanceCount = PIECES;
  const random = dice(11);
  for (const [m, { surface }] of models.entries()) {
    await pause();
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(surface)).build();
    const color = new THREE.Color();
    const spots = Array.from({ length: PIECES }, () => {
      const at = new THREE.Vector3();
      sampler.sample(at, undefined, color);
      return { at, color: color.toArray() };
    });
    // Keep neighbours together, so the swarm moves as one body.
    spots.sort((a, b) => a.at.y - b.at.y + (a.at.x - b.at.x) * 0.25);
    geometry.setAttribute(`spot${m}`, new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => s.at.toArray())), 3));
    geometry.setAttribute(`tone${m}`, new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => s.color)), 3));
  }
  geometry.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: PIECES * 4 }, random), 4));

  const uniforms = { uFrom: { value: 0 }, uMove: { value: 0 }, uTime: { value: 0 } };
  const material = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.26 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec3 spot0, spot1, spot2, spot3, tone0, tone1, tone2, tone3;
        attribute vec4 seed;
        uniform float uFrom, uMove, uTime;
        varying vec3 vTone;
        vec3 pickSpot(float i){return i<.5?spot0:i<1.5?spot1:i<2.5?spot2:spot3;}
        vec3 pickTone(float i){return i<.5?tone0:i<1.5?tone1:i<2.5?tone2:tone3;}
        vec3 turn(vec3 v, vec3 k, float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `float wait = seed.x * .3 + (pickSpot(uFrom).y / 4.4 + .5) * .16;
        float go = clamp((uMove - .04 - wait) / .46, 0., 1.);
        float ride = go * go * (3. - 2. * go);
        vec3 axis = normalize(seed.yzw - .5 + .001);
        float spin = (1. - pow(abs(ride * 2. - 1.), 3.)) * 5. * (seed.y - .5) + ride * 6.283 * floor(seed.z * 3.);
        vec3 objectNormal = turn(normal, axis, spin);`,
      )
      .replace(
        "#include <begin_vertex>",
        `float air = sin(ride * 3.14159);
        float shown = smoothstep(0., .1, uMove - wait * .55) * (1. - smoothstep(.83, .9, uMove - seed.w * .03));
        vec3 path = mix(pickSpot(uFrom), pickSpot(uFrom + 1.), ride);
        float swirl = air * (1.5 + seed.y * 1.4);
        path.xz = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * path.xz;
        path += air * (axis * (.35 + seed.z * .95) + vec3(0., .25 + .1 * sin(uTime * 2. + seed.x * 20.), 0.));
        vec3 transformed = turn(position, axis, spin) * shown * (.055 + seed.w * .075) * (1. + air * .35) + path;
        vTone = mix(pickTone(uFrom), pickTone(uFrom + 1.), ride);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTone;")
      .replace("#include <color_fragment>", "diffuseColor.rgb = max(vTone, vec3(.06)) * 1.05;");
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

/** Four coins that float around the vault. */
function buildCoins() {
  const mesh = new THREE.InstancedMesh(coinGeometry(0.3, 0.07), new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.2 }), 12);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const random = dice(5);
  const orbits = Array.from({ length: mesh.count }, (_, i) => ({ angle: (i / 12) * 6.28 + random() * 0.4, far: 2.35 + random() * 0.75, y: (random() - 0.5) * 3, spin: random() * 6 }));
  return {
    mesh,
    update(seen: number, time: number) {
      mesh.visible = seen > 0.001;
      if (!mesh.visible) return;
      orbits.forEach((o, i) => {
        const a = o.angle + time * 0.16 + (1 - seen) * 1.6;
        const far = o.far * (0.35 + 0.65 * seen);
        dummy.position.set(Math.cos(a) * far, o.y + Math.sin(time * 0.8 + o.spin) * 0.12, Math.sin(a) * far);
        dummy.rotation.set(1.3 + Math.sin(time * 0.6 + o.spin) * 0.5, 0, time * 0.7 + o.spin);
        dummy.scale.setScalar(seen);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Builds the four models first, so the page can show them. finish() then adds what the moves between them need. */
export async function createSculptures(environment: THREE.Texture, compile: (scene: THREE.Scene, camera: THREE.Camera) => Promise<unknown>) {
  const scene = new THREE.Scene();
  scene.environment = environment;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const draw = buildSet(scene, FLOOR, 13);
  const root = new THREE.Group();
  scene.add(root);
  const models: Sculpture[] = [];
  for (const build of builders) {
    await pause();
    const model = await build();
    await pause();
    models.push(mount(model, models.length));
    root.add(models[models.length - 1].group);
  }
  let pieces: Awaited<ReturnType<typeof buildPieces>> | null = null;
  const coins = buildCoins();
  root.add(coins.mesh);
  const last = POSES.length - 1;
  camera.position.set(0, 3, 14);
  await compile(scene, camera);

  const finish = async () => {
    const made = await buildPieces(models);
    models.forEach((model) => model.wear(false));
    made.mesh.visible = false;
    root.add(made.mesh);
    await compile(scene, camera);
    pieces = made;
  };

  /** stage 0 shows all four as one scene, stage 1 to 4 one each, and whatever is between is the move. */
  const render = (renderer: THREE.WebGLRenderer, { width, height, stage, time, tiltX, tiltY, ending }: View) => {
    const tall = height > width;
    const open = smooth(clamp(stage / 0.6));
    const step = clamp(stage - 1, 0, last);
    const from = Math.min(last - 1, Math.floor(step));
    const move = clamp((step - from - 0.3) / 0.7);
    const moving = stage > 1 && move > 0 && move < 0.99;

    camera.aspect = width / height;
    // On a phone, stand far enough back for the whole scene to fit the width.
    const fit = Math.max(22.5, 6.3 / (2 * Math.tan((13 * Math.PI) / 180) * camera.aspect));
    const far = tall ? mix(fit, 22.5, open) : ending ? 16 : 13.4;
    const home = 1 - open;
    camera.position.set(0, mix(3.1, 1.5, open), far);
    camera.lookAt(0, 0, 0);
    // Slide the picture, not the camera, so the perspective stays straight on.
    const aside = tall ? 0 : mix(ending ? 0 : 0.2, 0.17, open);
    const down = tall ? mix(ending ? 0.12 : 0.2, -0.1, open) : mix(ending ? 0.13 : 0.03, -0.01, open);
    camera.setViewOffset(width, height, -aside * width, -down * height, width, height);

    root.rotation.y = mix(Math.sin(time * 0.25) * 0.1 + tiltX * 0.22, Math.sin(time * 0.35) * 0.22 + tiltX * 0.55, open);
    root.rotation.x = tiltY * mix(0.05, 0.16, open);

    models.forEach((model, i) => {
      const { group, cut } = model;
      const { x, z, small } = POSES[i];
      // The first model walks to the middle while the others leave.
      const away = i && stage < 1 ? 1 : home;
      const scale = mix(1, small, away);
      group.scale.setScalar(scale);
      // Scaling happens around the middle, so lower the model until it stands on the floor again.
      group.position.set(x * away, FLOOR * (1 - scale), z * away);
      if (stage < 1) cut.value = i === 0 ? 1 : 1 - smooth(clamp(stage / 0.5));
      else if (i === from) cut.value = 1 - clamp(move / 0.4);
      else if (i === from + 1) cut.value = clamp((move - 0.6) / 0.38);
      else cut.value = 0;
      group.visible = cut.value > 0.001;
      model.wear(cut.value > 0.999);
    });
    // Parts move while a model stands still, and return to their pose before it breaks up.
    models.forEach((model, i) => {
      const at = stage - 1 - i;
      if (model.group.visible) model.live?.(time, stage < 1 ? 1 : smooth(clamp(1 - Math.abs(at) / 0.28)));
    });

    if (pieces) {
      pieces.mesh.visible = moving;
      pieces.uniforms.uFrom.value = from;
      pieces.uniforms.uMove.value = move;
      pieces.uniforms.uTime.value = time;
    }
    coins.update(smooth(clamp((stage - 3.75) / 0.25)), time);
    draw(renderer, camera, time);
  };
  return { render, finish };
}
