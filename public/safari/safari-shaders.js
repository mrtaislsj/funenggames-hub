// Custom GLSL for the HD-2D Safari diorama.
// - patchStandardMaterial(): safe onBeforeCompile injector that keeps three.js PBR lighting,
//   shadows and fog while adding world-space varyings, wind, splats, emissive & cloud shadows.
// - Terrain splat (8-layer DataArrayTexture, height-blend, triplanar cliffs, magma veins,
//   rune circuits, lagoon caustics, drifting cloud shadows)
// - Wetland water, lagoon ocean (Gerstner waves), magma pools, light shafts, GPU particles.
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";

export const GLSL_NOISE = /* glsl */ `
float sfHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float sfNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(sfHash(i), sfHash(i + vec2(1.0, 0.0)), u.x),
             mix(sfHash(i + vec2(0.0, 1.0)), sfHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float sfFbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * sfNoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return s;
}
float sfCloudShadow(vec2 xz, float t) {
  vec2 p = xz * 0.032 + vec2(t * 0.011, t * 0.006);
  float c = sfFbm(p);
  return mix(1.0, 0.6, smoothstep(0.46, 0.66, c));
}
`;

/**
 * Inject GLSL into a MeshStandard/Physical material without replacing its lighting.
 * opts.uniforms: shared uniform objects ({ value }) - shared across materials.
 * opts.vertexHeader / vertexBegin / vertexPreProject / vertexNormal
 * opts.fragmentHeader / fragmentMap / fragmentRoughness / fragmentNormal / fragmentEmissive / fragmentPostLights
 */
export function patchStandardMaterial(material, opts) {
  const {
    key,
    uniforms = {},
    vertexHeader = "",
    vertexBegin = "",
    vertexPreProject = "",
    fragmentHeader = "",
    fragmentMap = null,
    fragmentRoughness = null,
    fragmentNormal = null,
    fragmentEmissive = "",
    fragmentPostLights = "",
    cloudShadows = true
  } = opts;

  material.onBeforeCompile = (shader) => {
    for (const k of Object.keys(uniforms)) shader.uniforms[k] = uniforms[k];
    shader.uniforms.uSfTime = shader.uniforms.uSfTime || uniforms.uSfTime;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uSfTime;
         varying vec3 vSfWorld;
         varying vec3 vSfWNormal;
         ${GLSL_NOISE}
         ${vertexHeader}`
      )
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertexBegin}`)
      .replace(
        "#include <project_vertex>",
        `${vertexPreProject}
         {
           vec4 sfWp = vec4(transformed, 1.0);
           vec3 sfN = objectNormal;
           #ifdef USE_INSTANCING
             sfWp = instanceMatrix * sfWp;
             sfN = mat3(instanceMatrix) * sfN;
           #endif
           sfWp = modelMatrix * sfWp;
           vSfWorld = sfWp.xyz;
           vSfWNormal = normalize(mat3(modelMatrix) * sfN);
         }
         #include <project_vertex>`
      );

    let fs = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>
       uniform float uSfTime;
       varying vec3 vSfWorld;
       varying vec3 vSfWNormal;
       ${GLSL_NOISE}
       ${fragmentHeader}`
    );
    // Declare shared per-pixel outputs right after diffuseColor is created.
    fs = fs.replace(
      "#include <clipping_planes_fragment>",
      `#include <clipping_planes_fragment>
       vec3 sfEmissive = vec3(0.0);
       float sfRough = -1.0;
       vec3 sfNormalW = vec3(0.0);
       float sfCloud = 1.0;`
    );
    if (fragmentMap !== null) fs = fs.replace("#include <map_fragment>", fragmentMap);
    if (fragmentRoughness !== null) fs = fs.replace("#include <roughnessmap_fragment>", fragmentRoughness);
    if (fragmentNormal !== null) fs = fs.replace("#include <normal_fragment_maps>", fragmentNormal);
    fs = fs.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       ${fragmentEmissive}
       totalEmissiveRadiance += sfEmissive;`
    );
    fs = fs.replace(
      "#include <aomap_fragment>",
      `${cloudShadows ? "sfCloud = sfCloudShadow(vSfWorld.xz, uSfTime);" : ""}
       reflectedLight.directDiffuse *= sfCloud;
       reflectedLight.directSpecular *= sfCloud;
       ${fragmentPostLights}
       #include <aomap_fragment>`
    );
    shader.fragmentShader = fs;
  };
  material.customProgramCacheKey = () => `sf:${key}`;
  return material;
}

/* ------------------------------------------------------------------------- */
/* Terrain splat material                                                    */
/* ------------------------------------------------------------------------- */

export function createTerrainMaterial({ arrays, shared, texScale = 0.32, lagoon, waterLevel }) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  const uniforms = {
    uSfTime: shared.uTime,
    uAlbedoArr: { value: arrays.albedo },
    uNrhArr: { value: arrays.nrh },
    uTexScale: { value: texScale },
    uLagoon: { value: new THREE.Vector3(lagoon.x, lagoon.z, lagoon.r) },
    uWaterLevel: { value: waterLevel }
  };
  return patchStandardMaterial(mat, {
    key: "terrainSplat",
    uniforms,
    vertexHeader: `
      attribute vec4 aSplatA;
      attribute vec4 aSplatB;
      varying vec4 vSplatA;
      varying vec4 vSplatB;`,
    vertexBegin: `vSplatA = aSplatA; vSplatB = aSplatB;`,
    fragmentHeader: `
      uniform sampler2DArray uAlbedoArr;
      uniform sampler2DArray uNrhArr;
      uniform float uTexScale;
      uniform vec3 uLagoon;
      uniform float uWaterLevel;
      varying vec4 vSplatA;
      varying vec4 vSplatB;
      float sfCaustic(vec2 xz, float t) {
        vec2 p = mod(xz * 0.85, 6.28318) - 250.0;
        vec2 i = p;
        float c = 1.0;
        float inten = 0.005;
        for (int n = 0; n < 4; n++) {
          float tt = t * 0.55 * (1.0 - (3.5 / float(n + 1)));
          i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
          c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
        }
        c /= 4.0;
        c = 1.17 - pow(c, 1.4);
        return clamp(pow(abs(c), 8.0), 0.0, 1.5);
      }`,
    fragmentMap: `
      vec2 sfUv = vSfWorld.xz * uTexScale;
      float sfW[8];
      sfW[0] = vSplatA.x; sfW[1] = vSplatA.y; sfW[2] = vSplatA.z; sfW[3] = vSplatA.w;
      sfW[4] = vSplatB.x; sfW[5] = vSplatB.y; sfW[6] = vSplatB.z; sfW[7] = vSplatB.w;
      vec4 sfA[8];
      vec4 sfN[8];
      float sfHb[8];
      float sfMax = -1.0;
      vec3 sfBl = pow(abs(vSfWNormal), vec3(4.0));
      sfBl /= (sfBl.x + sfBl.y + sfBl.z + 1e-4);
      for (int i = 0; i < 8; i++) {
        sfA[i] = vec4(0.0);
        sfN[i] = vec4(0.5, 0.5, 0.8, 0.0);
        sfHb[i] = -1.0;
        if (sfW[i] > 0.015) {
          float layer = float(i);
          if (i == 7) {
            vec2 uvX = vSfWorld.zy * uTexScale;
            vec2 uvY = vSfWorld.xz * uTexScale;
            vec2 uvZ = vSfWorld.xy * uTexScale;
            sfA[i] = texture(uAlbedoArr, vec3(uvX, layer)) * sfBl.x + texture(uAlbedoArr, vec3(uvY, layer)) * sfBl.y + texture(uAlbedoArr, vec3(uvZ, layer)) * sfBl.z;
            sfN[i] = texture(uNrhArr, vec3(uvX, layer)) * sfBl.x + texture(uNrhArr, vec3(uvY, layer)) * sfBl.y + texture(uNrhArr, vec3(uvZ, layer)) * sfBl.z;
          } else {
            sfA[i] = texture(uAlbedoArr, vec3(sfUv, layer));
            sfN[i] = texture(uNrhArr, vec3(sfUv, layer));
          }
          sfHb[i] = sfW[i] + sfN[i].a * 0.45;
          sfMax = max(sfMax, sfHb[i]);
        }
      }
      vec3 sfAlb = vec3(0.0);
      vec2 sfNt = vec2(0.0);
      float sfR = 0.0;
      float sfMag = 0.0;
      float sfRune = 0.0;
      float sfSum = 0.0;
      for (int i = 0; i < 8; i++) {
        if (sfHb[i] < 0.0) continue;
        float bw = max(sfHb[i] - (sfMax - 0.26), 0.0);
        sfAlb += sfA[i].rgb * bw;
        sfNt += (sfN[i].xy * 2.0 - 1.0) * bw;
        sfR += sfN[i].z * bw;
        if (i == 2) sfMag += sfA[i].a * bw;
        if (i == 4) sfRune += sfA[i].a * bw;
        sfSum += bw;
      }
      sfSum = max(sfSum, 1e-4);
      sfAlb /= sfSum;
      sfNt /= sfSum;
      sfR /= sfSum;
      sfMag /= sfSum;
      sfRune /= sfSum;
      diffuseColor.rgb *= sfAlb;
      sfRough = clamp(sfR, 0.04, 1.0);
      sfNormalW = normalize(vSfWNormal + vec3(sfNt.x, 0.0, sfNt.y) * 0.95);

      float sfPulse = 0.62 + 0.38 * sin(uSfTime * 2.3 + sfNoise(vSfWorld.xz * 0.45 + uSfTime * 0.15) * 6.2831);
      sfEmissive += vec3(3.4, 0.95, 0.16) * smoothstep(0.25, 0.75, sfMag) * sfPulse;
      float sfFlow = 0.5 + 0.5 * sin(uSfTime * 2.2 - (vSfWorld.x + vSfWorld.z) * 0.55);
      sfEmissive += vec3(0.22, 1.5, 2.2) * smoothstep(0.3, 0.8, sfRune) * (0.35 + 0.65 * sfFlow);

      float sfDepth = uWaterLevel - vSfWorld.y;
      float sfLagM = 1.0 - smoothstep(uLagoon.z * 0.72, uLagoon.z, length(vSfWorld.xz - uLagoon.xy));
      if (sfDepth > 0.0 && sfLagM > 0.0) {
        float cst = sfCaustic(vSfWorld.xz, uSfTime);
        sfEmissive += vec3(0.5, 0.9, 1.0) * cst * 0.42 * sfLagM * smoothstep(0.0, 0.07, sfDepth) * exp(-sfDepth * 1.6);
      }`,
    fragmentRoughness: `float roughnessFactor = sfRough;`,
    fragmentNormal: `normal = normalize((viewMatrix * vec4(sfNormalW, 0.0)).xyz);`
  });
}

/* ------------------------------------------------------------------------- */
/* Instanced grass tufts: wind gusts + trainer/battle parting + sunlit tips   */
/* ------------------------------------------------------------------------- */

export function patchGrassMaterial(material, shared) {
  return patchStandardMaterial(material, {
    key: "grassTuft",
    uniforms: { uSfTime: shared.uTime, uPlayerPos: shared.uPlayerPos, uBattlePos: shared.uBattlePos },
    vertexHeader: `
      uniform vec3 uPlayerPos;
      uniform vec4 uBattlePos;
      varying float vSfTip;`,
    vertexBegin: `
      #ifdef USE_INSTANCING
      {
        vec3 sfIP = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float sfH = clamp(position.y / 0.9, 0.0, 1.0);
        float sfBend = sfH * sfH;
        vSfTip = sfH;
        float gust = sfNoise(sfIP.xz * 0.07 + vec2(uSfTime * 0.32, uSfTime * 0.18));
        vec3 windW = vec3(1.0, 0.0, 0.35) * (sin(uSfTime * 2.1 + sfIP.x * 0.45 + sfIP.z * 0.3) * 0.07 + gust * 0.24) * sfBend;
        vec2 toP = sfIP.xz - uPlayerPos.xz;
        float dP = length(toP) + 1e-4;
        float push = (1.0 - smoothstep(0.2, 1.25, dP)) * sfBend * step(abs(sfIP.y - uPlayerPos.y), 1.6);
        vec3 pushW = vec3(toP.x / dP, -0.45, toP.y / dP) * push * 0.6;
        vec2 toB = sfIP.xz - uBattlePos.xz;
        float dB = length(toB) + 1e-4;
        float pb = uBattlePos.w * (1.0 - smoothstep(0.5, 1.7, dB)) * sfBend;
        pushW += vec3(toB.x / dB, -0.35, toB.y / dB) * pb * 0.6;
        mat3 sfIm = mat3(instanceMatrix);
        float sfS2 = max(dot(sfIm[0], sfIm[0]), 1e-4);
        transformed += (transpose(sfIm) * (windW + pushW)) / sfS2;
      }
      #else
        vSfTip = clamp(position.y / 0.9, 0.0, 1.0);
      #endif`,
    fragmentHeader: `varying float vSfTip;`,
    fragmentMap: `
      #include <map_fragment>
      diffuseColor.rgb *= mix(vec3(0.42, 0.5, 0.36), vec3(1.12, 1.1, 0.88), vSfTip);`
  });
}

/* Generic sway for instanced canopies, palms, flowers, reeds, banners */
export function patchSwayMaterial(material, shared, { key, start = 0.6, amp = 0.05, emissiveBoost = null } = {}) {
  return patchStandardMaterial(material, {
    key: `sway:${key}`,
    uniforms: { uSfTime: shared.uTime },
    vertexBegin: `
      {
        vec3 sfIP = vec3(0.0);
        #ifdef USE_INSTANCING
          sfIP = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          sfIP = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        float sfSw = max(position.y - ${start.toFixed(3)}, 0.0) * ${amp.toFixed(4)};
        float sfG = 0.6 + 0.6 * sfNoise(sfIP.xz * 0.06 + uSfTime * 0.25);
        transformed.x += sin(uSfTime * 1.35 + sfIP.x * 0.31 + sfIP.z * 0.2) * sfSw * sfG;
        transformed.z += cos(uSfTime * 1.1 + sfIP.z * 0.27) * sfSw * 0.6 * sfG;
      }`,
    fragmentEmissive: emissiveBoost || ""
  });
}

/* Static props: only cloud shadows */
export function patchPropMaterial(material, shared, key) {
  return patchStandardMaterial(material, { key: `prop:${key}`, uniforms: { uSfTime: shared.uTime } });
}

/* ------------------------------------------------------------------------- */
/* Water (Wetlands) & Ocean (Lagoon)                                         */
/* ------------------------------------------------------------------------- */

const WATER_COMMON = /* glsl */ `
  uniform float uTime;
  uniform sampler2D uDepthTex;
  uniform vec4 uDepthRect;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyColor;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uFoam;
  varying vec3 vW;
  ${GLSL_NOISE}
  float sfDepthAt(vec2 xz) {
    vec2 uv = (xz - uDepthRect.xy) / uDepthRect.zw;
    return texture2D(uDepthTex, uv).r * 1.6;
  }
`;

function waterUniforms(shared, depthTex, rect, deep, shallow, foam) {
  return THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uTime: { value: 0 },
      uDepthTex: { value: null },
      uDepthRect: { value: new THREE.Vector4() },
      uSunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3) },
      uSunColor: { value: new THREE.Color(0xfff3c4) },
      uSkyColor: { value: new THREE.Color(0x9fd8ff) },
      uDeep: { value: new THREE.Color(deep) },
      uShallow: { value: new THREE.Color(shallow) },
      uFoam: { value: new THREE.Color(foam) }
    }
  ]);
}

function bindWaterShared(mat, shared, depthTex, rect) {
  mat.uniforms.uTime = shared.uTime;
  mat.uniforms.uSunDir = shared.uSunDir;
  mat.uniforms.uSunColor = shared.uSunColor;
  mat.uniforms.uSkyColor = shared.uSkyColor;
  mat.uniforms.uDepthTex.value = depthTex;
  mat.uniforms.uDepthRect.value.set(rect.x, rect.z, rect.w, rect.d);
}

export function createWetlandWaterMaterial({ shared, depthTex, rect }) {
  const mat = new THREE.ShaderMaterial({
    uniforms: waterUniforms(shared, depthTex, rect, 0x0b3d2e, 0x2fb5a0, 0xe8fff6),
    transparent: true,
    depthWrite: false,
    fog: true,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      ${WATER_COMMON}
      #include <fog_pars_fragment>
      void main() {
        float depth = sfDepthAt(vW.xz);
        if (depth <= 0.002) discard;
        vec2 p1 = vW.xz * 0.9 + vec2(uTime * 0.05, uTime * 0.03);
        vec2 p2 = vW.xz * 1.8 - vec2(uTime * 0.045, -uTime * 0.06);
        float e = 0.06;
        float a0 = sfFbm(p1); float ax = sfFbm(p1 + vec2(e, 0.0)); float az = sfFbm(p1 + vec2(0.0, e));
        float b0 = sfFbm(p2); float bx = sfFbm(p2 + vec2(e, 0.0)); float bz = sfFbm(p2 + vec2(0.0, e));
        vec3 N = normalize(vec3((a0 - ax) * 1.6 + (b0 - bx) * 1.0, 1.0, (a0 - az) * 1.6 + (b0 - bz) * 1.0));
        vec3 V = normalize(cameraPosition - vW);
        float fres = 0.06 + 0.9 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 absorb = mix(uShallow, uDeep, smoothstep(0.02, 0.45, depth));
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 220.0) * 4.0;
        float foam = (1.0 - smoothstep(0.0, 0.07, depth)) * (0.55 + 0.45 * sfNoise(vW.xz * 7.0 + uTime * 0.7));
        vec3 col = mix(absorb, uSkyColor, fres) + uSunColor * spec;
        col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.85);
        float alpha = clamp(0.58 + smoothstep(0.0, 0.4, depth) * 0.32 + foam * 0.3, 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  bindWaterShared(mat, shared, depthTex, rect);
  return mat;
}

export function createLagoonOceanMaterial({ shared, depthTex, rect }) {
  const mat = new THREE.ShaderMaterial({
    uniforms: waterUniforms(shared, depthTex, rect, 0x0b6e8a, 0x5eead4, 0xffffff),
    transparent: true,
    depthWrite: false,
    fog: true,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vW;
      varying vec3 vN;
      varying float vCrest;
      #include <fog_pars_vertex>
      vec3 gerstner(vec2 xz, vec2 dir, float steep, float wl, float speed, inout vec3 tangent, inout vec3 binormal) {
        float k = 6.28318 / wl;
        float a = steep / k;
        vec2 d = normalize(dir);
        float f = k * (dot(d, xz) - speed * uTime);
        tangent += vec3(-d.x * d.x * steep * sin(f), d.x * steep * cos(f), -d.x * d.y * steep * sin(f));
        binormal += vec3(-d.x * d.y * steep * sin(f), d.y * steep * cos(f), -d.y * d.y * steep * sin(f));
        return vec3(d.x * a * cos(f), a * sin(f), d.y * a * cos(f));
      }
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vec3 tangent = vec3(1.0, 0.0, 0.0);
        vec3 binormal = vec3(0.0, 0.0, 1.0);
        vec3 disp = vec3(0.0);
        disp += gerstner(wp.xz, vec2(0.6, 1.0), 0.16, 7.5, 1.1, tangent, binormal);
        disp += gerstner(wp.xz, vec2(-0.4, 1.0), 0.12, 4.2, 0.9, tangent, binormal);
        disp += gerstner(wp.xz, vec2(1.0, 0.3), 0.08, 2.6, 0.7, tangent, binormal);
        wp.xyz += disp;
        vCrest = disp.y;
        vN = normalize(cross(binormal, tangent));
        vW = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      ${WATER_COMMON}
      varying vec3 vN;
      varying float vCrest;
      #include <fog_pars_fragment>
      void main() {
        float depth = sfDepthAt(vW.xz);
        if (depth <= 0.002) discard;
        vec2 p = vW.xz * 1.4 + vec2(uTime * 0.07, uTime * 0.04);
        float e = 0.06;
        float a0 = sfFbm(p); float ax = sfFbm(p + vec2(e, 0.0)); float az = sfFbm(p + vec2(0.0, e));
        vec3 N = normalize(vN + vec3((a0 - ax) * 1.4, 0.0, (a0 - az) * 1.4));
        vec3 V = normalize(cameraPosition - vW);
        float fres = 0.05 + 0.85 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 absorb = mix(uShallow, uDeep, smoothstep(0.02, 0.5, depth));
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 260.0) * 4.5;
        float surf = (1.0 - smoothstep(0.0, 0.12, depth)) * smoothstep(0.35, 0.9, 0.5 + 0.5 * sin(depth * 42.0 - uTime * 2.4));
        float crest = smoothstep(0.1, 0.22, vCrest) * (0.5 + 0.5 * sfNoise(vW.xz * 5.0 + uTime));
        float foam = clamp(surf + crest * 0.6 + (1.0 - smoothstep(0.0, 0.04, depth)), 0.0, 1.0);
        vec3 col = mix(absorb, uSkyColor, fres) + uSunColor * spec;
        col = mix(col, uFoam, foam * 0.85);
        float alpha = clamp(0.38 + smoothstep(0.0, 0.5, depth) * 0.45 + foam * 0.35, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  bindWaterShared(mat, shared, depthTex, rect);
  return mat;
}

/* ------------------------------------------------------------------------- */
/* Magma pool, light shafts, GPU drift particles, dynamic particle pool      */
/* ------------------------------------------------------------------------- */

export function createMagmaMaterial(shared) {
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 } }]),
    fog: true,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vW;
      varying vec2 vUv;
      ${GLSL_NOISE}
      #include <fog_pars_fragment>
      void main() {
        vec2 p = vW.xz * 1.1;
        vec2 warp = vec2(sfFbm(p + uTime * 0.12), sfFbm(p - uTime * 0.09 + 5.2));
        float n = sfFbm(p * 1.6 + warp * 2.2 + vec2(uTime * 0.05, -uTime * 0.04));
        float crust = smoothstep(0.52, 0.66, n);
        vec3 hot = mix(vec3(4.2, 1.5, 0.25), vec3(3.0, 0.55, 0.08), n);
        vec3 col = mix(hot, vec3(0.09, 0.04, 0.03), crust);
        float rim = smoothstep(0.38, 0.5, length(vUv - 0.5));
        col = mix(col, vec3(0.06, 0.03, 0.02), rim);
        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  mat.uniforms.uTime = shared.uTime;
  return mat;
}

export function createLightShaftMaterial(shared, colorHex, intensity = 0.32) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uColor: { value: new THREE.Color(colorHex) }, uIntensity: { value: intensity }, uPhase: { value: Math.random() * 10 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uPhase;
      varying vec2 vUv;
      ${GLSL_NOISE}
      void main() {
        float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        float fall = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.7, 1.0, vUv.y));
        float streak = 0.55 + 0.45 * sfNoise(vec2(vUv.x * 9.0 + uPhase, uTime * 0.25 + uPhase));
        float flicker = 0.8 + 0.2 * sin(uTime * 0.7 + uPhase);
        float a = edge * fall * streak * flicker * uIntensity;
        gl_FragColor = vec4(uColor * a, a);
      }`
  });
  return mat;
}

// Static GPU-animated ambient particles (fireflies, embers, ash, motes, spray, seeds, butterflies)
export function createDriftPointsMaterial(shared, { map, tiles = 1, tile = 0, flapTiles = 0, yMin = 0, yRange = 4, rise = 0.2, drift = 0.6, opacity = 0.9, additive = false, twinkle = 0.0 }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: shared.uTime,
      uPointScale: shared.uPointScale,
      uMap: { value: map },
      uTiles: { value: tiles },
      uTile: { value: tile },
      uFlap: { value: flapTiles },
      uYMin: { value: yMin },
      uYRange: { value: yRange },
      uRise: { value: rise },
      uDrift: { value: drift },
      uOpacity: { value: opacity },
      uTwinkle: { value: twinkle }
    },
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPointScale;
      uniform float uYMin;
      uniform float uYRange;
      uniform float uRise;
      uniform float uDrift;
      uniform float uTwinkle;
      attribute float aPhase;
      attribute float aSize;
      attribute vec3 aColor;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vPhase;
      void main() {
        vec3 p = position;
        float sp = 0.6 + aPhase * 0.8;
        p.y = uYMin + mod(position.y - uYMin + uTime * uRise * sp, uYRange);
        p.x += sin(uTime * 0.7 * sp + aPhase * 12.0) * uDrift;
        p.z += cos(uTime * 0.6 * sp + aPhase * 9.0) * uDrift;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPointScale / max(-mv.z, 0.5);
        float edge = smoothstep(0.0, 0.12, (p.y - uYMin) / uYRange) * (1.0 - smoothstep(0.85, 1.0, (p.y - uYMin) / uYRange));
        vAlpha = edge * mix(1.0, 0.25 + 0.75 * (0.5 + 0.5 * sin(uTime * 3.0 + aPhase * 40.0)), uTwinkle);
        vColor = aColor;
        vPhase = aPhase;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTiles;
      uniform float uTile;
      uniform float uFlap;
      uniform float uTime;
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vPhase;
      void main() {
        float t = uTile;
        if (uFlap > 0.5) t = uTile + floor(mod(uTime * 8.0 + vPhase * 7.0, uFlap));
        vec2 uv = vec2((gl_PointCoord.x + t) / uTiles, 1.0 - gl_PointCoord.y);
        vec4 tex = texture2D(uMap, uv);
        float a = tex.a * vAlpha * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor * tex.rgb, a);
      }`
  });
}

// CPU-driven dynamic particle pool (leaves, dust, mud, hearts, notes, sparkles)
export function createPoolPointsMaterial(shared, { map, tiles, additive = false }) {
  return new THREE.ShaderMaterial({
    uniforms: { uPointScale: shared.uPointScale, uMap: { value: map }, uTiles: { value: tiles } },
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      uniform float uPointScale;
      attribute float aSize;
      attribute float aAlpha;
      attribute float aTile;
      attribute vec3 aColor;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vTile;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPointScale / max(-mv.z, 0.5);
        vColor = aColor;
        vAlpha = aAlpha;
        vTile = aTile;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTiles;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vTile;
      void main() {
        if (vAlpha <= 0.001) discard;
        vec2 uv = vec2((gl_PointCoord.x + vTile) / uTiles, 1.0 - gl_PointCoord.y);
        vec4 tex = texture2D(uMap, uv);
        float a = tex.a * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor * tex.rgb, a);
      }`
  });
}
