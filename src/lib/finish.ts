import * as THREE from "three";
import { ACCENT } from "@/lib/studio";
const glowing = [1, 3, 5].map((i) => (parseInt(ACCENT.slice(i, i + 2), 16) / 255).toFixed(3)).join(",");

const NOISE = /* glsl */ `
float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float lump(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/**
 * Gives a material the model's own finishes and, if asked, a cut: 0 hides the model, 1 shows all of it,
 * and the cut line glows. The cut is slow to draw, so whole models use a material without it.
 */
export function dress(material: THREE.Material, cut: { value: number }, solid: boolean, cuts: boolean) {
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
          ${cuts ? `totalEmissiveRadiance += vec3(${glowing}) * 3. * (1. - smoothstep(0., .035, edge));` : ""}`,
        );
    }
  };
}
