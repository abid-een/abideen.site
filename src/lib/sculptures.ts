import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildSet, clamp, coinGeometry, dice, GOLD, mix, smooth } from "@/lib/studio";

// Models: mint.gg, CC0 1.0. Repainted as copper, silver and gold.
const MODELS = [
  { file: "heart", size: 2.05, yaw: -0.25, lift: 0.12, row: 0.5 },
  { file: "truck", size: 2.95, yaw: -0.85, lift: -1.05, row: 0.44 },
  { file: "arm", size: 2.05, yaw: -0.75, lift: 0, row: 0.5 },
  { file: "vault", size: 1.95, yaw: 0.42, lift: 0.02, row: 0.48 },
];
const FLOOR = -1.95;
const PIECES = 3600;

export type View = { width: number; height: number; stage: number; time: number; tiltX: number; tiltY: number; intro: number };

const NOISE = /* glsl */ `
float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float lump(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/** Adds a cut to a material: 0 hides the model, 1 shows all of it, and the cut line glows. */
function addCut(material: THREE.Material, cut: { value: number }, solid: boolean) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCut = cut;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform float uCut;\nvarying vec3 vRest;\n${NOISE}`)
      .replace(
        "void main() {",
        `void main() {
          float edge = (uCut * 1.12 - .06) - (lump(vRest * 5.) * .45 + lump(vRest * 17.) * .15 + (vRest.y / 4.4 + .5) * .4);
          if (edge < 0.) discard;`,
      );
    if (solid) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .5, .16) * 3. * (1. - smoothstep(0., .035, edge)) * step(uCut, .995);",
      );
    }
  };
}

type Sculpture = { group: THREE.Group; mesh: THREE.Mesh; cut: { value: number } };

async function loadModels() {
  const gltf = new GLTFLoader();
  const images = new THREE.TextureLoader();
  return Promise.all(
    MODELS.map(async ({ file, size, yaw, lift }) => {
      const picture = async (kind: string) => {
        const texture = await images.loadAsync(`models/${file}-${kind}.webp`);
        texture.flipY = false;
        texture.anisotropy = 8;
        return texture;
      };
      const [model, map, normalMap, rough] = await Promise.all([
        gltf.loadAsync(`models/${file}.glb`),
        picture("color"),
        picture("normal"),
        picture("rough"),
      ]);
      map.colorSpace = THREE.SRGBColorSpace;
      let source: THREE.Mesh | undefined;
      model.scene.updateMatrixWorld(true);
      model.scene.traverse((node) => {
        if (node instanceof THREE.Mesh) source = node;
      });
      const { geometry, matrixWorld } = source!;
      // Unpack to plain floats, then bake the pose in, so pieces can be placed on the surface directly.
      const packed = geometry.getAttribute("position");
      const spread = new Float32Array(packed.count * 3);
      const point = new THREE.Vector3();
      const pose = new THREE.Matrix4()
        .makeTranslation(0, lift, 0)
        .multiply(new THREE.Matrix4().makeRotationY(yaw))
        .multiply(new THREE.Matrix4().makeScale(size, size, size))
        .multiply(matrixWorld);
      for (let i = 0; i < packed.count; i++) point.fromBufferAttribute(packed, i).applyMatrix4(pose).toArray(spread, i * 3);
      geometry.setAttribute("position", new THREE.BufferAttribute(spread, 3));
      const old = geometry.getAttribute("normal");
      const normals = new Float32Array(old.count * 3);
      for (let i = 0; i < old.count; i++) point.fromBufferAttribute(old, i).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).normalize().toArray(normals, i * 3);
      geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
      geometry.computeBoundingSphere();
      const cut = { value: 1 };
      const material = new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap: rough, metalness: 1, roughness: 0.52 });
      addCut(material, cut, true);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      addCut(mesh.customDepthMaterial, cut, false);
      const group = new THREE.Group();
      group.add(mesh);
      return { group, mesh, cut, image: map.image as CanvasImageSource };
    }),
  );
}

/** Small metal blocks that carry one model over to the next. */
function buildPieces(models: { mesh: THREE.Mesh; image: CanvasImageSource }[]) {
  const box = new RoundedBoxGeometry(1, 0.7, 1, 1, 0.14);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = box.index;
  geometry.setAttribute("position", box.getAttribute("position"));
  geometry.setAttribute("normal", box.getAttribute("normal"));
  geometry.instanceCount = PIECES;
  const random = dice(11);
  models.forEach(({ mesh, image }, m) => {
    const sampler = new MeshSurfaceSampler(mesh).build();
    const page = document.createElement("canvas");
    page.width = page.height = 256;
    const c = page.getContext("2d", { willReadFrequently: true })!;
    c.drawImage(image, 0, 0, 256, 256);
    const { data } = c.getImageData(0, 0, 256, 256);
    const uv = new THREE.Vector2();
    const color = new THREE.Color();
    const spots = Array.from({ length: PIECES }, () => {
      const at = new THREE.Vector3();
      sampler.sample(at, undefined, undefined, uv);
      const i = (Math.min(255, Math.floor(uv.y * 256)) * 256 + Math.min(255, Math.floor(uv.x * 256))) * 4;
      color.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, THREE.SRGBColorSpace);
      return { at, color: color.toArray() };
    });
    // Keep neighbours together, so the swarm moves as one body.
    spots.sort((a, b) => a.at.y - b.at.y + (a.at.x - b.at.x) * 0.25);
    geometry.setAttribute(`spot${m}`, new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => s.at.toArray())), 3));
    geometry.setAttribute(`tone${m}`, new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => s.color)), 3));
  });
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
        float shown = smoothstep(0., .1, uMove - wait * .55) * (1. - smoothstep(.88, .95, uMove - seed.w * .03));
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

export async function createSculptures(environment: THREE.Texture) {
  const scene = new THREE.Scene();
  scene.environment = environment;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const { floor } = buildSet(scene, FLOOR, 13);
  const root = new THREE.Group();
  scene.add(root);
  const models: (Sculpture & { image: CanvasImageSource })[] = await loadModels();
  models.forEach((model) => root.add(model.group));
  const pieces = buildPieces(models);
  root.add(pieces.mesh);
  const coins = buildCoins();
  root.add(coins.mesh);
  const last = MODELS.length - 1;

  /** stage 0 shows all four in a row, stage 1 to 4 one each, and whatever is between is the move. */
  return function render(renderer: THREE.WebGLRenderer, { width, height, stage, time, tiltX, tiltY, intro }: View) {
    const tall = height > width;
    const open = smooth(clamp(stage / 0.6));
    const step = clamp(stage - 1, 0, last);
    const from = Math.min(last - 1, Math.floor(step));
    const move = clamp((step - from - 0.3) / 0.7);
    const moving = stage > 1 && move > 0 && move < 0.99;

    camera.aspect = width / height;
    const far = tall ? mix(21, 19, open) : 13.4;
    camera.position.set(0, mix(1.1, 1.5, open), far);
    camera.lookAt(0, 0, 0);
    // Slide the picture, not the camera, so the perspective stays straight on.
    const aside = tall ? 0 : 0.17 * open;
    const down = tall ? mix(0.19, -0.13, open) : mix(0.235, -0.01, open);
    camera.setViewOffset(width, height, -aside * width, -down * height, width, height);

    root.rotation.y = open * (Math.sin(time * 0.35) * 0.22 + tiltX * 0.55) + tiltX * 0.04;
    root.rotation.x = tiltY * 0.16;
    (floor.material as THREE.MeshStandardMaterial).opacity = open;

    // The row fits the width of the screen, or becomes two by two on a phone.
    const room = 2 * Math.tan((13 * Math.PI) / 180) * far * camera.aspect;
    models.forEach((model, i) => {
      const { group, cut } = model;
      const slot = tall ? { x: (i % 2 ? 0.25 : -0.25) * room, y: i < 2 ? 0.95 : -1.25 } : { x: ((i - 1.5) / 4) * Math.min(room, 11.5), y: 0 };
      const small = MODELS[i].row * (tall ? Math.min(1, room / 5.2) : Math.min(1, room / 10.5));
      const enter = smooth(clamp(intro * 1.6 - i * 0.2));
      const toStage = i === 0 ? open : 0;
      group.position.set(mix(slot.x, 0, toStage), mix(slot.y - (1 - enter) * 1.2, 0, toStage), 0);
      group.scale.setScalar(mix(small, 1, stage >= 1 ? 1 : toStage));
      if (stage >= 1) group.position.set(0, 0, 0);
      group.rotation.y = (1 - (stage >= 1 ? 1 : toStage)) * (Math.sin(time * 0.5 + i * 1.3) * 0.35 + tiltX * 0.5 + (1 - enter) * 2);
      if (stage < 1) cut.value = i === 0 ? enter : enter * (1 - smooth(clamp(stage / 0.5)));
      else if (i === from) cut.value = 1 - clamp(move / 0.4);
      else if (i === from + 1) cut.value = clamp((move - 0.6) / 0.38);
      else cut.value = 0;
      group.visible = cut.value > 0.001;
    });
    // A heartbeat, two quick squeezes at a time.
    const beat = (time * 1.05) % 1;
    const squeeze = Math.exp(-((beat - 0.12) ** 2) / 0.0028) + 0.6 * Math.exp(-((beat - 0.32) ** 2) / 0.004);
    models[0].mesh.scale.set(1 + squeeze * 0.03, 1 + squeeze * 0.014, 1 + squeeze * 0.03);
    // The truck idles.
    models[1].mesh.position.y = Math.sin(time * 27) * 0.004;

    pieces.mesh.visible = moving;
    pieces.uniforms.uFrom.value = from;
    pieces.uniforms.uMove.value = move;
    pieces.uniforms.uTime.value = time;
    coins.update(smooth(clamp((stage - 3.75) / 0.25)), time);
    renderer.render(scene, camera);
  };
}
