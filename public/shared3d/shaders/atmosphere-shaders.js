// Multi-Style 3D Shader Pipeline, Sky Scattering Dome, Caustic Water, Volumetric Beams & Hearth Fire
// Built for Three.js r170 WebGL2/WebGL1. Zero vector markup, zero emojis.

import * as THREE from "three";
import { ART_STYLE_PALETTES, TIME_OF_DAY_PRESETS } from "../compat-3d.js";

export const SHARED_STYLE_UNIFORMS = {
  uStyleMode: { value: 0 },
  uRimColor: { value: new THREE.Color("#fff1cf") },
  uRimStrength: { value: 0.24 },
  uShadowTint: { value: new THREE.Color("#435377") },
  uBounceTint: { value: new THREE.Color("#e7c39a") },
  uTime: { value: 0 },
  uWindStrength: { value: 1.0 },
  uLampGlow: { value: 0.15 },
  uWindowGlow: { value: 0.2 }
};

export function setGlobalArtStyle(styleId = "storybook_pbr") {
  const pal = ART_STYLE_PALETTES[styleId] || ART_STYLE_PALETTES.storybook_pbr;
  SHARED_STYLE_UNIFORMS.uStyleMode.value = pal.shaderMode;
  SHARED_STYLE_UNIFORMS.uRimColor.value.set(pal.rimColor);
  SHARED_STYLE_UNIFORMS.uRimStrength.value = pal.rimStrength;
  SHARED_STYLE_UNIFORMS.uShadowTint.value.set(pal.shadowTint);
  SHARED_STYLE_UNIFORMS.uBounceTint.value.set(pal.bounceTint);
  return pal;
}

export function attachMultiStyleShader(material, { foliageSway = 0, styleOverride = -1 } = {}) {
  if (!material) return material;
  const swayAmt = Number(foliageSway) || 0;
  const fixedMode = Number(styleOverride);

  material.customProgramCacheKey = () => `ch3d_ms_${swayAmt > 0 ? "sway" : "stat"}_${fixedMode}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uStyleMode = SHARED_STYLE_UNIFORMS.uStyleMode;
    shader.uniforms.uRimColor = SHARED_STYLE_UNIFORMS.uRimColor;
    shader.uniforms.uRimStrength = SHARED_STYLE_UNIFORMS.uRimStrength;
    shader.uniforms.uShadowTint = SHARED_STYLE_UNIFORMS.uShadowTint;
    shader.uniforms.uBounceTint = SHARED_STYLE_UNIFORMS.uBounceTint;
    shader.uniforms.uTime = SHARED_STYLE_UNIFORMS.uTime;
    shader.uniforms.uWindStrength = SHARED_STYLE_UNIFORMS.uWindStrength;
    shader.uniforms.uLocalSway = { value: swayAmt };
    shader.uniforms.uFixedStyle = { value: fixedMode };

    if (swayAmt > 0) {
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           uniform float uTime;
           uniform float uWindStrength;
           uniform float uLocalSway;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           float chH = max(0.0, transformed.y);
           float chPhase = uTime * 1.85 + transformed.x * 1.7 + transformed.z * 1.3;
           transformed.x += sin(chPhase) * uLocalSway * uWindStrength * chH * 0.06;
           transformed.z += cos(chPhase * 0.82) * uLocalSway * uWindStrength * chH * 0.045;`
        );
    }

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uStyleMode;
         uniform vec3 uRimColor;
         uniform float uRimStrength;
         uniform vec3 uShadowTint;
         uniform vec3 uBounceTint;
         uniform float uFixedStyle;`
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        {
          float activeMode = uFixedStyle >= 0.0 ? uFixedStyle : uStyleMode;
          vec3 chViewDir = normalize(vViewPosition);
          float chNdotV = clamp(dot(normal, chViewDir), 0.0, 1.0);
          float chFresnel = pow(1.0 - chNdotV, 3.0);

          if (activeMode > 0.5 && activeMode < 1.5) {
            // Mode 1: Modern Cel-Toon / Anime Villa (4-band quantized half-Lambert + cool indigo shadow bounce + rim)
            float baseMag = max(0.08, dot(diffuseColor.rgb, vec3(0.3333)) + 0.06);
            float rawLit = dot(reflectedLight.directDiffuse, vec3(0.3333)) / baseMag;
            float b1 = smoothstep(0.06, 0.14, rawLit);
            float b2 = smoothstep(0.34, 0.44, rawLit);
            float b3 = smoothstep(0.72, 0.84, rawLit);
            float toonK = 0.24 + b1 * 0.34 + b2 * 0.28 + b3 * 0.22;
            vec3 coolBounce = diffuseColor.rgb * uShadowTint * 0.86;
            reflectedLight.directDiffuse = mix(coolBounce, diffuseColor.rgb * toonK * 1.12, b1);
            float specMag = dot(reflectedLight.directSpecular, vec3(0.3333));
            reflectedLight.directSpecular = step(0.14, specMag) * reflectedLight.directSpecular * 1.25;
            reflectedLight.indirectDiffuse += uRimColor * chFresnel * (uRimStrength * 1.35);
          } else if (activeMode > 1.5 && activeMode < 2.5) {
            // Mode 2: Glossy Brushed Brass & Retro-Arcade Boutique
            reflectedLight.directSpecular *= 1.22;
            reflectedLight.indirectDiffuse += uBounceTint * 0.06 + uRimColor * chFresnel * uRimStrength;
          } else if (activeMode > 2.5 && activeMode < 3.5) {
            // Mode 3: Warm Woodcraft & Botanical Sunroom (soft skylight bounce & foliage warmth)
            reflectedLight.indirectDiffuse += uBounceTint * 0.08 + uRimColor * chFresnel * (uRimStrength * 0.95);
          } else if (activeMode > 3.5) {
            // Mode 4: Cozy Twilight / Nocturnal Lantern Glow
            reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, diffuseColor.rgb * uShadowTint, 0.28);
            reflectedLight.indirectDiffuse += uRimColor * chFresnel * (uRimStrength * 1.15);
          } else {
            // Mode 0: Sunlit Storybook Architectural PBR
            reflectedLight.indirectDiffuse += uBounceTint * 0.05 + uRimColor * chFresnel * (uRimStrength * 0.75);
          }
        }`
      );
  };
  return material;
}

export function createSkyDomeMesh(radius = 260) {
  const geo = new THREE.SphereGeometry(radius, 32, 20);
  const uniforms = {
    uZenith: { value: new THREE.Color(TIME_OF_DAY_PRESETS.morning.skyZenith) },
    uHorizon: { value: new THREE.Color(TIME_OF_DAY_PRESETS.morning.skyHorizon) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.65, 0.42).normalize() },
    uSunColor: { value: new THREE.Color(TIME_OF_DAY_PRESETS.morning.sunColor) },
    uNightFactor: { value: 0.0 },
    uTime: SHARED_STYLE_UNIFORMS.uTime
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uNightFactor;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 0.85 + 0.15, 0.0, 1.0);
        vec3 sky = mix(uHorizon, uZenith, pow(h, 0.68));

        // Sun / Moon atmospheric halo & crisp disc
        float sunAmt = max(0.0, dot(dir, normalize(uSunDir)));
        sky += uSunColor * pow(sunAmt, 12.0) * (0.28 * (1.0 - uNightFactor * 0.55));
        sky += uSunColor * smoothstep(0.9965, 0.9992, sunAmt) * 0.95;

        // Soft drifting storybook clouds
        if (dir.y > 0.03) {
          vec2 cloudUv = dir.xz / (dir.y + 0.28) * 1.35 + vec2(uTime * 0.012, uTime * 0.005);
          float c1 = valueNoise(cloudUv * 2.2);
          float c2 = valueNoise(cloudUv * 4.8 + 7.1);
          float cloud = smoothstep(0.52, 0.82, c1 * 0.68 + c2 * 0.32) * smoothstep(0.03, 0.26, dir.y);
          vec3 cloudCol = mix(mix(uHorizon, vec3(0.98, 0.96, 0.93), 0.72), vec3(0.22, 0.28, 0.46), uNightFactor);
          sky = mix(sky, cloudCol, cloud * (0.62 - uNightFactor * 0.28));
        }

        // Twinkling stars at twilight / night
        if (uNightFactor > 0.15 && dir.y > 0.08) {
          vec2 starGrid = floor(dir.xz / (dir.y + 0.35) * 90.0);
          float s = hash21(starGrid);
          if (s > 0.986) {
            float twinkle = 0.55 + 0.45 * sin(uTime * 2.8 + s * 120.0);
            sky += vec3(0.86, 0.92, 1.0) * twinkle * uNightFactor * smoothstep(0.08, 0.35, dir.y);
          }
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "SkyScatteringDome";
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

export function updateSkyDomeForTime(skyMesh, presetKey = "morning") {
  if (!skyMesh || !skyMesh.material || !skyMesh.material.uniforms) return;
  const p = TIME_OF_DAY_PRESETS[presetKey] || TIME_OF_DAY_PRESETS.morning;
  const u = skyMesh.material.uniforms;
  u.uZenith.value.set(p.skyZenith);
  u.uHorizon.value.set(p.skyHorizon);
  u.uSunColor.value.set(p.sunColor);
  u.uNightFactor.value = presetKey === "night" ? 1.0 : presetKey === "sunset" ? 0.38 : 0.0;
  const elev = p.sunElevation;
  const az = p.sunAzimuth;
  u.uSunDir.value.set(Math.cos(elev) * Math.cos(az), Math.sin(elev), Math.cos(elev) * Math.sin(az)).normalize();
}

export function createCausticWaterMaterial({ deepHex = "#1e6f8c", shallowHex = "#6be5e8", opacity = 0.84 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: SHARED_STYLE_UNIFORMS.uTime,
      uDeep: { value: new THREE.Color(deepHex) },
      uShallow: { value: new THREE.Color(shallowHex) },
      uOpacity: { value: opacity }
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 3.5 + uTime * 2.4) * 0.018 + cos(p.z * 3.1 + uTime * 1.9) * 0.016;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz * 1.65;
        float w1 = sin(p.x * 2.6 + uTime * 1.9) + cos(p.y * 2.4 - uTime * 1.6);
        float w2 = sin((p.x + p.y) * 2.1 - uTime * 2.2) + cos((p.x - p.y) * 2.5 + uTime * 1.5);
        float caustic = smoothstep(1.15, 1.92, abs(w1 + w2 * 0.75));
        float ripple = 0.5 + 0.5 * sin(length(vUv - 0.5) * 22.0 - uTime * 3.2);
        vec3 col = mix(uDeep, uShallow, 0.35 + ripple * 0.25);
        col += vec3(0.82, 0.97, 1.0) * caustic * 0.55;
        gl_FragColor = vec4(col, uOpacity);
      }
    `
  });
}

export function createVolumetricBeamMaterial(colorHex = "#ffe6a8", peakOpacity = 0.16) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: peakOpacity },
      uTime: SHARED_STYLE_UNIFORMS.uTime
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float edgeSoft = pow(abs(dot(vNormalView, vViewDir)), 1.35);
        float vFade = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
        float shimmer = 0.88 + 0.12 * sin(uTime * 1.4 + vUv.y * 8.0);
        gl_FragColor = vec4(uColor, uOpacity * edgeSoft * vFade * shimmer);
      }
    `
  });
}

export function createHearthFlameMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: SHARED_STYLE_UNIFORMS.uTime
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.x += sin(uTime * 7.5 + p.y * 8.0) * 0.035 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float cx = abs(vUv.x - 0.5) * 2.0;
        float wobble = sin(vUv.y * 10.0 - uTime * 9.0) * 0.16 * vUv.y;
        float tongue = 1.0 - smoothstep(0.0, 0.88 - vUv.y * 0.58, cx + wobble);
        float alpha = tongue * (1.0 - smoothstep(0.65, 1.0, vUv.y));
        vec3 col = mix(vec3(0.96, 0.34, 0.09), vec3(1.0, 0.86, 0.36), 1.0 - vUv.y * 0.7);
        gl_FragColor = vec4(col, alpha * 0.92);
      }
    `
  });
}
