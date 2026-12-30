import * as THREE from "three";

/** Set to light on slow devices: no reflection in the floor, and the room behind is drawn less often. */
export const quality = { light: false };

/** The part of the screen that has no text on it, as fractions of the canvas height. Used on phones. */
export type Room = { top: number; bottom: number };

/** How tall that part is and where its middle lies, counted from the middle of the screen. */
export const inside = ({ top, bottom }: Room) => ({ share: Math.max(0.2, bottom - top), middle: (top + bottom) / 2 - 0.5 });

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const BRONZE = 0xc4713a;
export const ACCENT: string = "#f2ad35";
export const GOLD = parseInt(ACCENT.slice(1), 16);
/** The accent as numbers a shader can use. */
const A = [1, 3, 5].map((i) => (parseInt(ACCENT.slice(i, i + 2), 16) / 255).toFixed(3)).join(",");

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

/** Lets the browser draw and react before the next piece of heavy work. */
export const pause = () => new Promise<void>((done) => setTimeout(done));

/** The layer that holds the room, apart from what stands in it. */
const ROOM = 1;

const HASH = /* glsl */ `float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;

/** Two rows of server racks at the back of the room. Their lights blink in the shader, so they cost one draw. */
function racks(floorY: number, uTime: { value: number }) {
  const random = dice(29);
  const spots: { x: number; z: number; tall: number }[] = [];
  for (const [z, first, step] of [[-7.5, -15.2, 1.52], [-11.5, -19, 1.62]]) {
    for (let x = first; x < -first; x += step) if (random() > 0.1) spots.push({ x, z, tall: 4.3 + Math.floor(random() * 3) * 0.55 });
  }
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: { uTime },
      vertexShader: /* glsl */ `
        varying vec2 vAt; varying vec3 vFace; varying vec4 vRack;
        void main() {
          vec3 size = vec3(length(instanceMatrix[0]), length(instanceMatrix[1]), length(instanceMatrix[2]));
          vAt = vec2(position.x + .5, position.y * size.y);
          vFace = normal;
          vRack = vec4(instanceMatrix[3].xz, float(gl_InstanceID), size.y);
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vAt; varying vec3 vFace; varying vec4 vRack;
        ${HASH}
        void main() {
          float far = smoothstep(-6., -14., vRack.y);
          vec3 color = vec3(.052, .055, .066) + vec3(.03, .024, .018) * smoothstep(3.5, 0., vAt.y);
          if (abs(vFace.x) > .5) color *= vFace.x > 0. ? 1.9 : .7;
          if (vFace.z > .5) {
            // A frame around units of equal height, with a thin gap between them
            float unit = vAt.y / .2;
            float inside = step(.07, vAt.x) * step(vAt.x, .93) * step(.12, vAt.y) * step(vAt.y, vRack.w - .1);
            color = mix(color * 1.7, color * (.62 + .5 * hash(vec2(floor(unit), vRack.z))), inside);
            color *= 1. - .6 * inside * smoothstep(.86, .94, fract(unit));
            // Lamps: a few per unit, some of them busy
            vec2 cell = vec2(floor(vAt.x * 16.), floor(unit));
            vec2 spot = vec2(fract(vAt.x * 16.) - .5, (fract(unit) - .45) * 2.2);
            float pick = hash(cell + vRack.z * 7.);
            float busy = .45 + .55 * step(.45, hash(vec2(floor(uTime * (1. + pick * 5.) + pick * 40.), pick * 91.)));
            float lamp = inside * step(.8, pick) * step(3., cell.x) * step(cell.x, 12.) * smoothstep(.5, .28, length(spot));
            vec3 tint = pick > .93 ? vec3(.8, .86, 1.) : vec3(${A});
            color += tint * lamp * busy * .8;
          }
          // The page's text sits on the left, so the room is darker there.
          float side = mix(.42, 1., smoothstep(-9., 0., vRack.x));
          color = mix(color, vec3(.045, .042, .044), far * .6) * side;
          gl_FragColor = vec4(color, 1.);
        }`,
    }),
    spots.length,
  );
  const place = new THREE.Matrix4();
  spots.forEach(({ x, z, tall }, i) => mesh.setMatrixAt(i, place.makeScale(1.36, tall, 1.5).setPosition(x, floorY, z)));
  mesh.frustumCulled = false;
  return mesh;
}

/** Tracks in the floor with small lights running along them, the way records run through a pipeline. */
function tracks(floorY: number, uTime: { value: number }, uPulse: { value: number }) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uTime, uPulse },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uPulse;
        varying vec2 vAt;
        ${HASH}
        vec2 track(float across, float along, float gap, float seed) {
          float lane = floor(across / gap);
          float off = abs(fract(across / gap) - .5) * gap;
          float soft = fwidth(across) + .004;
          float line = smoothstep(.012 + soft, .012, off);
          float luck = hash(vec2(lane, seed));
          float way = luck > .5 ? 1. : -1.;
          float run = fract(along * .055 * way - uTime * (.05 + luck * .07) + luck * 9.);
          float pulse = smoothstep(.86, 1., run) * smoothstep(.03 + soft, 0., off) * step(.35, luck);
          return vec2(line, pulse);
        }
        void main() {
          vec2 a = track(vAt.x, vAt.y, 1.15, 1.), b = track(vAt.y + .4, vAt.x, 2.3, 5.);
          float far = length(vAt * vec2(.8, 1.));
          float fade = exp(-far * far * .012);
          vec3 color = vec3(.5, .55, .68) * (a.x + b.x) * .13 + vec3(${A}) * (a.y + b.y) * 1.3;
          float base = exp(-far * far * .045);
          color += vec3(.17, .145, .13) * base * base + vec3(.075, .064, .058) * base;
          color += (hash(gl_FragCoord.xy) - .5) / 200.;
          float light = max(color.r, max(color.g, color.b));
          gl_FragColor = vec4(color / max(light, .001), light * fade);
        }`,
    }),
  );
  mesh.position.y = floorY - 0.004;
  mesh.renderOrder = 1;
  return mesh;
}

/** Light behind the racks, warm near the floor and cool above. */
function glow(floorY: number, uTime: { value: number }) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(64, 22),
    new THREE.ShaderMaterial({
      uniforms: { uTime },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vAt; void main() { vAt = uv - vec2(.5, 0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vAt;
        ${HASH}
        void main() {
          vec2 p = vAt * vec2(64., 22.);
          vec2 w = (p - vec2(3., 1.5)) * vec2(.1, .3);
          float warm = exp(-dot(w, w)) * smoothstep(0., 2.5, p.y);
          vec2 q = p - vec2(11., 7.);
          float cool = exp(-dot(q * vec2(.09, .16), q * vec2(.09, .16)));
          vec3 a = vec3(${A});
          vec3 color = a * .3 * warm + vec3(.07, .1, .2) * cool;
          // Slow shafts of light from above
          float x = p.x * .16 + sin(p.y * .02) ;
          float shaft = pow(max(0., sin(x * 2.3 + uTime * .12) * sin(x * 1.1 - uTime * .07)), 3.);
          color += mix(a, vec3(.5, .65, 1.), .35) * shaft * .34 * smoothstep(1., 12., p.y) * exp(-pow((p.x - 6.) * .07, 2.));
          color += (hash(gl_FragCoord.xy) - .5) / 128.;
          gl_FragColor = vec4(color, 1.);
        }`,
      blending: THREE.AdditiveBlending,
    }),
  );
  mesh.position.set(0, floorY + 11, -15);
  mesh.renderOrder = -2;
  return mesh;
}

/** Soft warm light standing behind the models. */
function halo() {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        ${HASH}
        void main() {
          vec2 p = vAt * vec2(.85, 1.15) - vec2(0., .4);
          float r2 = dot(p, p);
          vec3 color = vec3(${A}) * (exp(-r2 * .11) * .15 + exp(-r2 * .03) * .06) + vec3(.09, .08, .07) * exp(-r2 * .25);
          color *= smoothstep(-3.6, .4, vAt.y) * (1. - smoothstep(4.5, 6.9, length(vAt)));
          color += (hash(gl_FragCoord.xy) - .5) / 160.;
          gl_FragColor = vec4(max(color, 0.), 1.);
        }`,
    }),
  );
  mesh.position.set(0.35, -1.1, -5.6);
  return mesh;
}

/** The room every scene stands in: lights, a dark polished floor with tracks, and racks at the back. */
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

  const shade = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.72 }));
  shade.position.y = floorY;
  shade.receiveShadow = true;
  shade.renderOrder = 2;

  // The room is drawn on its own at half size, and reused for a second frame while the camera stands still.
  // It fills the whole screen, so this saves more work than anything else in the picture.
  const uTime = { value: 0 };
  const uPulse = { value: 0 };
  const spill = new THREE.DirectionalLight(GOLD, 1.9);
  spill.position.set(-9, 2.5, -5);
  const top = new THREE.SpotLight(0xffffff, 140, 26, 0.5, 0.9, 1.6);
  top.position.set(1.5, 10, 3);
  scene.add(spill, top, top.target);
  const room = [glow(floorY, uTime), racks(floorY, uTime), halo(), tracks(floorY, uTime, uPulse), shade];
  for (const part of room) part.layers.set(ROOM);
  key.layers.enable(ROOM);
  rim.layers.enable(ROOM);
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { room: { value: target.texture } },
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: "uniform sampler2D room; varying vec2 at; void main() { gl_FragColor = vec4(texture2D(room, at).rgb, 1.); }",
    }),
  );
  wall.frustumCulled = false;
  wall.renderOrder = -10;
  scene.add(...room, wall);

  const seen = new THREE.Matrix4();
  const now = new THREE.Matrix4();
  const screen = new THREE.Vector2();
  let count = 0;
  /** Draws the scene in its room. */
  const mirror = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
  const gloss = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { seen: { value: mirror.texture } },
      blending: THREE.CustomBlending,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `uniform sampler2D seen; varying vec2 at; void main() {
        vec4 c = vec4(0.);
        for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) c += texture2D(seen, at + vec2(float(i) * .0016, float(j) * .0028));
        c /= 25.;
        gl_FragColor = vec4(c.rgb / max(c.a, .001), c.a * .3 * smoothstep(0., .25, at.y));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  gloss.frustumCulled = false;
  gloss.renderOrder = -9;
  scene.add(gloss);
  return (renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, time: number, pulse = 0) => {
    uPulse.value = pulse;
    camera.updateMatrixWorld();
    now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    renderer.getDrawingBufferSize(screen).multiplyScalar(0.5).ceil();
    const resized = target.width !== screen.x || target.height !== screen.y;
    if (resized) target.setSize(screen.x, screen.y);
    if (resized || count++ % (quality.light ? 3 : 2) === 0 || (!quality.light && !now.equals(seen))) {
      seen.copy(now);
      uTime.value = time;
      const { needsUpdate } = renderer.shadowMap;
      renderer.shadowMap.needsUpdate = false;
      camera.layers.set(ROOM);
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x08090b, 1);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      camera.layers.set(0);
      renderer.shadowMap.needsUpdate = needsUpdate;
    }
    if (quality.light) {
      gloss.visible = false;
      renderer.render(scene, camera);
      return;
    }
    // The floor is polished: draw the models upside down under it, then lay that over the room.
    renderer.getDrawingBufferSize(screen).multiplyScalar(0.5).ceil();
    if (mirror.width !== screen.x || mirror.height !== screen.y) mirror.setSize(screen.x, screen.y);
    wall.visible = gloss.visible = false;
    scene.scale.y = -1;
    scene.position.y = 2 * floorY;
    renderer.setRenderTarget(mirror);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    scene.scale.y = 1;
    scene.position.y = 0;
    scene.updateMatrixWorld(true);
    wall.visible = gloss.visible = true;
    renderer.render(scene, camera);
  };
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
