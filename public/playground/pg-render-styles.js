// Class Playground - Six High-End 3D Renderers & Dynamic Quality Pipeline (Three.js r170 WebGL2)
// 1. pbr_ultra           — Physical PBR Ultra + Sky/Bounce IBL, Contact GTAO/SSAO & Wet Reflections
// 2. aaa_cel_toon        — Modern AAA Anime PBR-Toon + Fresnel Rim Light & Chromatic Deep-Ink Outlines
// 3. cinematic_bokeh     — Cinematic HDR Optical Bokeh Depth-of-Field, Volumetric God-Rays & Optical Glass
// 4. volcanic_hdr        — High-Contrast Subsurface Magma HDR, Wet Basalt Sheen & Volumetric Heat-Haze
// 5. gothic_chiaroscuro  — Gothic Moonlight Chiaroscuro, Crevice AO, Shadow Cross-Hatch & Volumetric Mist
// 6. sunlit_arch_gi      — Sunlit Architectural Daylight Bounce GI, Atmospheric Scatter & Crisp SMAA
// Strictly ZERO emojis, ZERO SVG, and ZERO pixelated/retro low-res modes.

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import {
  PLAYGROUND_ARENA_BY_ID,
  PLAYGROUND_QUALITY_PRESETS,
  PLAYGROUND_RENDER_STYLES,
  PLAYGROUND_RENDER_STYLE_BY_ID
} from "./pg-modes.js";

export { PLAYGROUND_QUALITY_PRESETS, PLAYGROUND_RENDER_STYLES, PLAYGROUND_RENDER_STYLE_BY_ID };

const STYLE_MODE_INDEX = {
  pbr_ultra: 0,
  aaa_cel_toon: 1,
  gothic_chiaroscuro: 2,
  volcanic_hdr: 3,
  sunlit_arch_gi: 4,
  cinematic_bokeh: 5
};

// Shared material-level uniforms so live renderer switching happens in 0ms without shader recompilation
export const PG_STYLE_UNIFORMS = {
  uPgStyleMode: { value: 0 },
  uPgRimColor: { value: new THREE.Color("#fff3d1") },
  uPgRimStrength: { value: 0.35 },
  uPgShadowTint: { value: new THREE.Color("#3b4d7a") },
  uPgBounceTint: { value: new THREE.Color("#e8c396") },
  uPgTime: { value: 0 }
};

export function detectIsMobileOrIPad() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const touch = (navigator.maxTouchPoints || 0) > 1;
  return /iPad|iPhone|Android/i.test(ua) || (touch && /Macintosh/i.test(ua));
}

export function resolveQualityPreset(qualityId = "auto") {
  if (qualityId === "ultra") return "ultra";
  if (qualityId === "balanced_ipad") return "balanced_ipad";
  return detectIsMobileOrIPad() ? "balanced_ipad" : "ultra";
}

export function resolveRenderStyleId(requestedStyle = "auto", arenaId = "") {
  if (requestedStyle && requestedStyle !== "auto" && STYLE_MODE_INDEX[requestedStyle] !== undefined) {
    return requestedStyle;
  }
  const arenaDefault = PLAYGROUND_ARENA_BY_ID[arenaId]?.defaultRenderer;
  if (arenaDefault && STYLE_MODE_INDEX[arenaDefault] !== undefined) {
    return arenaDefault;
  }
  return "pbr_ultra";
}

export function getRenderStyleLabel(styleId) {
  return PLAYGROUND_RENDER_STYLE_BY_ID[styleId]?.name || "Physical PBR Ultra";
}

/* ========================================================================= */
/* Material-Level AAA Shader Hook + Physical PBR Surface Upgrader            */
/* ========================================================================= */

const STYLE_FRAG_PARS = `
uniform float uPgStyleMode;
uniform vec3 uPgRimColor;
uniform float uPgRimStrength;
uniform vec3 uPgShadowTint;
uniform vec3 uPgBounceTint;
uniform float uPgIsFoliage;
`;

const STYLE_FRAG_LIGHTS_HOOK = `
#include <lights_fragment_end>
{
  vec3 pgViewDir = normalize( vViewPosition );
  float pgNdotV = clamp( dot( normal, pgViewDir ), 0.0, 1.0 );
  float pgFresnel = pow( 1.0 - pgNdotV, 3.0 );
  float pgWorldNy = ( vec4( normal, 0.0 ) * viewMatrix ).y;

  if ( uPgStyleMode > 0.5 && uPgStyleMode < 1.5 ) {
    // 1. AAA Anime PBR-Toon: 4-band soft-stepped irradiance + cool indigo shadow bounce + crisp specular + sunlit rim
    float pgBaseMag = max( 0.06, dot( diffuseColor.rgb, vec3( 0.3333 ) ) + 0.06 );
    float pgRawLit = dot( reflectedLight.directDiffuse, vec3( 0.3333 ) ) / pgBaseMag;
    float pgBand1 = smoothstep( 0.06, 0.14, pgRawLit );
    float pgBand2 = smoothstep( 0.34, 0.44, pgRawLit );
    float pgBand3 = smoothstep( 0.74, 0.86, pgRawLit );
    float pgToonFactor = 0.24 + pgBand1 * 0.34 + pgBand2 * 0.30 + pgBand3 * 0.22;
    vec3 pgShadowCol = diffuseColor.rgb * uPgShadowTint * 0.88;
    vec3 pgKeyCol = diffuseColor.rgb * ( 1.08 + pgBand3 * 0.12 );
    reflectedLight.directDiffuse = mix( pgShadowCol, pgKeyCol, clamp( ( pgToonFactor - 0.24 ) / 0.86, 0.0, 1.0 ) );
    reflectedLight.indirectDiffuse *= mix( uPgShadowTint * 1.18, vec3( 1.05 ), pgBand1 );

    // Crisp quantized specular pop for hair, brass, armor, water & eyes
    float pgSpecLum = dot( reflectedLight.directSpecular, vec3( 0.3333 ) );
    float pgSpecPop = smoothstep( 0.08, 0.16, pgSpecLum );
    reflectedLight.directSpecular = mix( reflectedLight.directSpecular * 0.32, reflectedLight.directSpecular * 1.48, pgSpecPop );

    // Sunlit Fresnel rim + backlit subsurface leaf translucency
    float pgRimMask = pgFresnel * ( 0.32 + 0.68 * pgBand1 );
    reflectedLight.directDiffuse += uPgRimColor * pgRimMask * uPgRimStrength;
    if ( uPgIsFoliage > 0.5 ) {
      reflectedLight.directDiffuse += diffuseColor.rgb * uPgRimColor * ( 0.22 * ( 1.0 - pgNdotV ) );
    }
  } else if ( uPgStyleMode > 1.5 && uPgStyleMode < 2.5 ) {
    // 2. Gothic Chiaroscuro: deep cool moonlight shadows + dramatic silver-indigo rim + rich warm sconce pools
    reflectedLight.indirectDiffuse *= uPgShadowTint * 0.82;
    float pgMoonRim = pow( 1.0 - pgNdotV, 2.5 );
    reflectedLight.directSpecular += uPgRimColor * pgMoonRim * ( uPgRimStrength * 0.72 );
    reflectedLight.directDiffuse += uPgRimColor * pgMoonRim * ( uPgRimStrength * 0.28 );
  } else if ( uPgStyleMode > 2.5 && uPgStyleMode < 3.5 ) {
    // 3. Volcanic Atmospheric HDR: incandescent magma under-bounce + wet basalt Fresnel sheen
    float pgUnderMask = clamp( -pgWorldNy * 0.5 + 0.38, 0.0, 1.0 );
    reflectedLight.indirectDiffuse += diffuseColor.rgb * uPgBounceTint * ( pgUnderMask * 0.44 );
    reflectedLight.directSpecular += uPgRimColor * pgFresnel * ( uPgRimStrength * 0.55 );
  } else if ( uPgStyleMode > 3.5 && uPgStyleMode < 4.5 ) {
    // 4. Sunlit Architectural Daylight GI: warm multi-bounce stone/earth radiosity inside shaded arches & cloisters
    float pgBounceMask = clamp( 0.68 - pgWorldNy * 0.35, 0.16, 1.0 );
    reflectedLight.indirectDiffuse += diffuseColor.rgb * uPgBounceTint * ( pgBounceMask * 0.40 );
    reflectedLight.directDiffuse += uPgRimColor * pgFresnel * 0.12;
  } else {
    // 0 & 5. Physical PBR Ultra / Cinematic Bokeh HDR: subtle physical grazing micro-sheen
    reflectedLight.indirectSpecular += uPgRimColor * pgFresnel * 0.08;
  }
}
`;

export function attachPlaygroundStyleShader(material, { isFoliage = false } = {}) {
  if (!material || material.userData._pgStyleHooked) return material;
  if (!(material.isMeshStandardMaterial || material.isMeshPhysicalMaterial)) return material;

  const priorCompile = material.onBeforeCompile;
  const priorKey = material.customProgramCacheKey ? material.customProgramCacheKey.bind(material) : null;
  material.userData._pgStyleHooked = true;
  material.userData._pgIsFoliage = Boolean(isFoliage);

  material.onBeforeCompile = (shader, renderer) => {
    if (typeof priorCompile === "function") {
      priorCompile(shader, renderer);
    }
    shader.uniforms.uPgStyleMode = PG_STYLE_UNIFORMS.uPgStyleMode;
    shader.uniforms.uPgRimColor = PG_STYLE_UNIFORMS.uPgRimColor;
    shader.uniforms.uPgRimStrength = PG_STYLE_UNIFORMS.uPgRimStrength;
    shader.uniforms.uPgShadowTint = PG_STYLE_UNIFORMS.uPgShadowTint;
    shader.uniforms.uPgBounceTint = PG_STYLE_UNIFORMS.uPgBounceTint;
    shader.uniforms.uPgIsFoliage = { value: material.userData._pgIsFoliage ? 1.0 : 0.0 };

    if (shader.fragmentShader.includes("#include <lights_fragment_end>")) {
      shader.fragmentShader = `${STYLE_FRAG_PARS}\n${shader.fragmentShader}`.replace(
        "#include <lights_fragment_end>",
        STYLE_FRAG_LIGHTS_HOOK
      );
    }
  };

  material.customProgramCacheKey = () => {
    const base = priorKey ? priorKey() : "";
    return `${base}|pgstyle_v2_${material.userData._pgIsFoliage ? "fol" : "std"}`;
  };
  material.needsUpdate = true;
  return material;
}

export function applyStyleToSceneRoot(root, styleId = "pbr_ultra") {
  if (!root) return;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!m || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) continue;
      const surf = m.userData?.pgSurfaceKind || "";
      const isFol = surf === "foliage" || Boolean(m.userData?._pgIsFoliage);
      attachPlaygroundStyleShader(m, { isFoliage: isFol });

      if (!m.userData._pgOrigProps) {
        m.userData._pgOrigProps = {
          roughness: m.roughness,
          envMapIntensity: m.envMapIntensity ?? 1.0
        };
      }
      const orig = m.userData._pgOrigProps;

      if (styleId === "pbr_ultra" || styleId === "cinematic_bokeh") {
        m.envMapIntensity = orig.envMapIntensity * 1.28;
        m.roughness = surf === "wet_stone" || surf === "marble" ? Math.max(0.12, orig.roughness * 0.82) : orig.roughness;
      } else if (styleId === "volcanic_hdr") {
        m.envMapIntensity = orig.envMapIntensity * 1.22;
        m.roughness = surf === "wet_stone" || surf === "basalt" ? Math.max(0.18, orig.roughness * 0.78) : orig.roughness;
      } else if (styleId === "aaa_cel_toon") {
        m.envMapIntensity = orig.envMapIntensity * 0.78;
        m.roughness = orig.roughness;
      } else {
        m.roughness = orig.roughness;
        m.envMapIntensity = orig.envMapIntensity;
      }
    }
  });
}

/* ========================================================================= */
/* 6 Lightweight Per-Style Post-Processing Shaders (Fast <15ms ANGLE Compile)*/
/* ========================================================================= */

const STYLE_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`;

const STYLE_COMMON_HEAD = `
uniform sampler2D tDiffuse;
uniform sampler2D tDepth;
uniform float uHasDepth;
uniform vec2 uResolution;
uniform float uCameraNear;
uniform float uCameraFar;
uniform float uQualityUltra;
uniform float uTime;
uniform float uFocusDist;
uniform float uBokehStrength;
uniform float uAoStrength;
uniform vec3 uOutlineColor;
uniform vec3 uFogColor;
uniform vec2 uSunScreen;
uniform float uSunVisible;
varying vec2 vUv;

float linearizeDepth( float d ) {
  float z = d * 2.0 - 1.0;
  return ( 2.0 * uCameraNear * uCameraFar ) / max( 0.0001, ( uCameraFar + uCameraNear - z * ( uCameraFar - uCameraNear ) ) );
}
float readLinDepth( vec2 uv ) {
  if ( uHasDepth < 0.5 ) return uFocusDist;
  return linearizeDepth( texture2D( tDepth, clamp( uv, 0.001, 0.999 ) ).x );
}
float luma( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
`;

const STYLE_AO_HELPER = `
float computeFastAO( vec2 uv, vec2 texel, float cDepth ) {
  if ( uHasDepth < 0.5 || cDepth > 110.0 ) return 1.0;
  float rPx = clamp( 13.0 / max( 2.2, cDepth * 0.25 ), 2.0, 12.0 );
  vec2 d1 = vec2(  0.707,  0.707 ) * texel * rPx;
  vec2 d2 = vec2( -0.707,  0.707 ) * texel * rPx;
  vec2 d3 = vec2(  1.0,    0.0   ) * texel * ( rPx * 0.55 );
  vec2 d4 = vec2(  0.0,    1.0   ) * texel * ( rPx * 0.55 );
  float occ = 0.0;
  float df;
  df = cDepth - readLinDepth( uv + d1 ); occ += step( 0.05, df ) * smoothstep( 1.7, 0.15, abs( df ) );
  df = cDepth - readLinDepth( uv - d1 ); occ += step( 0.05, df ) * smoothstep( 1.7, 0.15, abs( df ) );
  df = cDepth - readLinDepth( uv + d2 ); occ += step( 0.05, df ) * smoothstep( 1.7, 0.15, abs( df ) );
  df = cDepth - readLinDepth( uv - d2 ); occ += step( 0.05, df ) * smoothstep( 1.7, 0.15, abs( df ) );
  df = cDepth - readLinDepth( uv + d3 ); occ += step( 0.04, df ) * smoothstep( 1.3, 0.12, abs( df ) ) * 0.7;
  df = cDepth - readLinDepth( uv - d4 ); occ += step( 0.04, df ) * smoothstep( 1.3, 0.12, abs( df ) ) * 0.7;
  return clamp( 1.0 - ( occ / 5.4 ) * uAoStrength, 0.42, 1.0 );
}
`;

const STYLE_FRAGS = {
  pbr_ultra: `${STYLE_COMMON_HEAD}${STYLE_AO_HELPER}
void main() {
  vec2 texel = 1.0 / max( vec2( 2.0 ), uResolution );
  vec4 base = texture2D( tDiffuse, vUv );
  float cDepth = readLinDepth( vUv );
  vec3 col = base.rgb * computeFastAO( vUv, texel, cDepth );
  float lm = luma( col );
  col = mix( col * vec3( 0.98, 0.99, 1.02 ), col * vec3( 1.02, 1.01, 0.99 ), smoothstep( 0.15, 0.78, lm ) );
  gl_FragColor = vec4( max( vec3( 0.0 ), col ), base.a );
}`,

  aaa_cel_toon: `${STYLE_COMMON_HEAD}
void main() {
  vec2 texel = 1.0 / max( vec2( 2.0 ), uResolution );
  vec4 base = texture2D( tDiffuse, vUv );
  vec3 col = base.rgb;
  float cDepth = readLinDepth( vUv );
  if ( uHasDepth > 0.5 && cDepth < 145.0 ) {
    float lineScale = clamp( 1.3 - cDepth * 0.008, 0.55, 1.3 );
    vec2 o = texel * lineScale;
    float dNW = readLinDepth( vUv + vec2( -o.x,  o.y ) );
    float dNE = readLinDepth( vUv + vec2(  o.x,  o.y ) );
    float dSW = readLinDepth( vUv + vec2( -o.x, -o.y ) );
    float dSE = readLinDepth( vUv + vec2(  o.x, -o.y ) );
    float rob = length( vec2( dNW - dSE, dNE - dSW ) );
    float inkMask = smoothstep( 0.24 + cDepth * 0.032, 0.62 + cDepth * 0.055, rob ) * smoothstep( 140.0, 42.0, cDepth ) * 0.85;
    vec3 inkCol = mix( uOutlineColor, col * 0.34 + uOutlineColor * 0.5, 0.45 );
    col = mix( col, inkCol, inkMask );
    float grey = luma( col );
    col = mix( vec3( grey ), col, 1.15 );
    col = mix( col, uFogColor * 1.04, smoothstep( 44.0, 145.0, cDepth ) * 0.20 );
  }
  gl_FragColor = vec4( max( vec3( 0.0 ), col ), base.a );
}`,

  cinematic_bokeh: `${STYLE_COMMON_HEAD}
void main() {
  vec2 texel = 1.0 / max( vec2( 2.0 ), uResolution );
  vec4 base = texture2D( tDiffuse, vUv );
  vec3 col = base.rgb;
  float cDepth = readLinDepth( vUv );
  if ( uHasDepth > 0.5 ) {
    float coc = clamp( ( abs( cDepth - uFocusDist ) - 5.2 ) / ( cDepth < uFocusDist ? 5.5 : 32.0 ), 0.0, 1.0 ) * uBokehStrength;
    // Keep player avatar & overhead nameplate sprites razor-sharp in the center gameplay zone
    float centerSafe = smoothstep( 0.16, 0.34, length( vUv - vec2( 0.5, 0.46 ) ) );
    coc *= centerSafe;
    if ( coc > 0.03 ) {
      float rad = mix( 3.5, 6.5, uQualityUltra ) * coc;
      vec3 acc = col * 1.4;
      float wTot = 1.4;
      vec2 taps[6];
      taps[0] = vec2(  1.0,    0.0   );
      taps[1] = vec2(  0.5,    0.866 );
      taps[2] = vec2( -0.5,    0.866 );
      taps[3] = vec2( -1.0,    0.0   );
      taps[4] = vec2( -0.5,   -0.866 );
      taps[5] = vec2(  0.5,   -0.866 );
      for ( int i = 0; i < 6; i ++ ) {
        vec2 sUv = clamp( vUv + taps[i] * texel * rad, 0.001, 0.999 );
        vec3 sCol = texture2D( tDiffuse, sUv ).rgb;
        float w = 1.0 + smoothstep( 0.8, 2.2, luma( sCol ) ) * 0.7;
        acc += sCol * w;
        wTot += w;
      }
      col = acc / wTot;
    }
    if ( uSunVisible > 0.05 ) {
      float sd = length( ( vUv - uSunScreen ) * vec2( uResolution.x / max( 1.0, uResolution.y ), 1.0 ) );
      col += vec3( 1.0, 0.91, 0.72 ) * ( exp( -sd * 2.2 ) * 0.11 * uSunVisible );
    }
  }
  float lm = luma( col );
  col = mix( col * vec3( 0.95, 0.98, 1.06 ), col * vec3( 1.05, 1.01, 0.95 ), smoothstep( 0.15, 0.75, lm ) );
  gl_FragColor = vec4( max( vec3( 0.0 ), col ), base.a );
}`,

  volcanic_hdr: `${STYLE_COMMON_HEAD}
void main() {
  float cDepth = readLinDepth( vUv );
  float distMask = smoothstep( uFocusDist + 2.5, uFocusDist + 26.0, cDepth ) * ( 1.0 - smoothstep( 140.0, 230.0, cDepth ) );
  float verticalMask = smoothstep( 0.88, 0.12, vUv.y );
  float shimmerA = sin( vUv.y * 50.0 - uTime * 5.6 + vUv.x * 18.0 );
  float shimmerB = cos( vUv.y * 80.0 - uTime * 7.6 - vUv.x * 24.0 );
  float playerSafe = smoothstep( 0.11, 0.30, length( vUv - vec2( 0.5, 0.44 ) ) );
  vec2 sUv = clamp( vUv + vec2( shimmerA, shimmerB * 0.55 ) * ( 0.0022 * ( 0.35 + 0.65 * distMask ) * verticalMask * playerSafe ), 0.001, 0.999 );
  vec4 base = texture2D( tDiffuse, sUv );
  vec3 col = base.rgb;
  float warmth = clamp( col.r - max( col.g * 0.8, col.b ), 0.0, 1.0 );
  col += vec3( 1.0, 0.36, 0.06 ) * pow( warmth, 1.6 ) * 0.28;
  float lm = luma( col );
  col = mix( col * vec3( 0.92, 0.97, 1.06 ), col * vec3( 1.08, 0.98, 0.90 ), smoothstep( 0.18, 0.78, lm ) );
  gl_FragColor = vec4( max( vec3( 0.0 ), col ), base.a );
}`,

  gothic_chiaroscuro: `${STYLE_COMMON_HEAD}${STYLE_AO_HELPER}
void main() {
  vec2 texel = 1.0 / max( vec2( 2.0 ), uResolution );
  vec4 base = texture2D( tDiffuse, vUv );
  float cDepth = readLinDepth( vUv );
  vec3 col = base.rgb * computeFastAO( vUv, texel, cDepth );
  float lm = luma( col );
  if ( lm < 0.25 && cDepth < 110.0 ) {
    vec2 px = vUv * uResolution;
    float h1 = sin( ( px.x + px.y ) * 0.85 );
    float h2 = sin( ( px.x - px.y ) * 0.85 );
    float stroke = clamp( smoothstep( 0.24, 0.08, lm ) * smoothstep( 0.2, -0.4, h1 ) * 0.14 + smoothstep( 0.12, 0.02, lm ) * smoothstep( 0.2, -0.4, h2 ) * 0.12, 0.0, 0.24 );
    col *= ( 1.0 - stroke );
  }
  float mist = smoothstep( 18.0, 92.0, cDepth ) * ( 1.0 - smoothstep( 0.08, 0.68, vUv.y ) ) * 0.18;
  col = mix( col, vec3( 0.36, 0.44, 0.62 ), mist );
  col = mix( col * vec3( 0.88, 0.93, 1.12 ), col * vec3( 1.08, 0.99, 0.88 ), smoothstep( 0.14, 0.62, lm ) );
  float grain = fract( sin( dot( vUv + fract( uTime * 0.37 ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5;
  col += grain * 0.014;
  float vig = smoothstep( 0.92, 0.36, length( ( vUv - 0.5 ) * vec2( 1.08, 1.0 ) ) );
  col *= mix( 0.72, 1.0, vig );
  gl_FragColor = vec4( max( vec3( 0.0 ), col ), base.a );
}`,

  sunlit_arch_gi: `${STYLE_COMMON_HEAD}${STYLE_AO_HELPER}
void main() {
  vec2 texel = 1.0 / max( vec2( 2.0 ), uResolution );
  vec4 base = texture2D( tDiffuse, vUv );
  float cDepth = readLinDepth( vUv );
  vec3 col = base.rgb * computeFastAO( vUv, texel, cDepth );
  if ( uSunVisible > 0.05 ) {
    float sunDist = length( ( vUv - uSunScreen ) * vec2( uResolution.x / max( 1.0, uResolution.y ), 1.0 ) );
    col += vec3( 1.0, 0.93, 0.76 ) * ( exp( -sunDist * 2.5 ) * 0.09 * uSunVisible );
  }
  float lm = luma( col );
  col = mix( col * vec3( 1.03, 1.01, 0.97 ), col * vec3( 1.04, 1.02, 0.96 ), smoothstep( 0.1, 0.7, lm ) );
  gl_FragColor = vec4( max( vec3( 0.0 ), col ), base.a );
}`
};

function makeStyleUniforms() {
  return {
    tDiffuse: { value: null },
    tDepth: { value: null },
    uHasDepth: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uCameraNear: { value: 0.1 },
    uCameraFar: { value: 420.0 },
    uStyleId: { value: 0.0 },
    uQualityUltra: { value: 1.0 },
    uTime: { value: 0.0 },
    uFocusDist: { value: 8.0 },
    uBokehStrength: { value: 1.0 },
    uAoStrength: { value: 0.52 },
    uOutlineColor: { value: new THREE.Color("#1c2438") },
    uFogColor: { value: new THREE.Color("#cfdceb") },
    uSunScreen: { value: new THREE.Vector2(0.68, 0.82) },
    uSunVisible: { value: 1.0 }
  };
}

class DepthAwareStylePass extends ShaderPass {
  constructor() {
    const sharedUniforms = makeStyleUniforms();
    super({
      uniforms: sharedUniforms,
      vertexShader: STYLE_VERT,
      fragmentShader: STYLE_FRAGS.pbr_ultra
    });
    // Share exact uniforms reference across all 6 cached per-style materials
    this.uniforms = this.material.uniforms;
    this._matCache = new Map([["pbr_ultra", this.material]]);
    this._activeStyleKey = "pbr_ultra";
    this.sourceRT = null;
    this.needsSwap = true;
    this.clear = true;
  }

  setStyleKey(styleId = "pbr_ultra") {
    const key = STYLE_FRAGS[styleId] ? styleId : "pbr_ultra";
    if (this._activeStyleKey === key) return;
    this._activeStyleKey = key;
    let mat = this._matCache.get(key);
    if (!mat) {
      mat = new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: STYLE_VERT,
        fragmentShader: STYLE_FRAGS[key]
      });
      this._matCache.set(key, mat);
    }
    this.material = mat;
    if (this.fsQuad) this.fsQuad.material = mat;
  }

  render(renderer, writeBuffer, readBuffer, deltaTime, maskActive) {
    if (this.sourceRT) {
      this.uniforms.tDiffuse.value = this.sourceRT.texture;
      if (this.sourceRT.depthTexture) {
        this.uniforms.tDepth.value = this.sourceRT.depthTexture;
        this.uniforms.uHasDepth.value = 1.0;
      } else {
        this.uniforms.tDepth.value = null;
        this.uniforms.uHasDepth.value = 0.0;
      }
      this.material.uniformsNeedUpdate = true;
      if (this.renderToScreen) {
        renderer.setRenderTarget(null);
        this.fsQuad.render(renderer);
      } else {
        renderer.setRenderTarget(writeBuffer);
        if (this.clear) renderer.clear(renderer.autoClearColor, renderer.autoClearDepth, renderer.autoClearStencil);
        this.fsQuad.render(renderer);
      }
      return;
    }
    this.uniforms.uHasDepth.value = 0.0;
    super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
  }

  dispose() {
    for (const m of this._matCache.values()) {
      if (m?.dispose) m.dispose();
    }
    this._matCache.clear();
    if (super.dispose) super.dispose();
  }
}

/* ========================================================================= */
/* Multi-Light Procedural HDR Sky & Bounce IBL Builder                       */
/* ========================================================================= */

function detectBestRTType(renderer) {
  try {
    const gl = renderer?.getContext?.();
    if (!gl) return THREE.UnsignedByteType;
    const isWebGL2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
    if (isWebGL2 && gl.getExtension("EXT_color_buffer_float")) return THREE.HalfFloatType;
    if (gl.getExtension("EXT_color_buffer_half_float")) return THREE.HalfFloatType;
  } catch (_) {}
  return THREE.UnsignedByteType;
}

function createSceneRenderTarget(w, h, rtType) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    type: rtType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false
  });
  try {
    const dt = new THREE.DepthTexture(w, h);
    dt.type = THREE.UnsignedIntType;
    dt.minFilter = THREE.NearestFilter;
    dt.magFilter = THREE.NearestFilter;
    rt.depthTexture = dt;
  } catch (_) {
    rt.depthTexture = null;
  }
  return rt;
}

export class PlaygroundRenderPipeline {
  constructor({ renderer, scene, camera }) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    this.requestedStyle = "auto";
    this.activeStyle = "pbr_ultra";
    this.requestedQuality = "auto";
    this.activeQuality = resolveQualityPreset("auto");
    this.currentArenaId = "";
    this.baseMood = null;

    this.width = 800;
    this.height = 600;
    this.dpr = 1;
    this._rtType = detectBestRTType(renderer);
    this._composerFailed = false;

    this.sceneRT = null;
    this.composer = null;
    this.stylePass = null;
    this.bloomPass = null;
    this.outputPass = null;
    this.fxaaPass = null;
    this._iblCache = new Map();
    this._sunProjTmp = new THREE.Vector3();

    this._initComposer();
  }

  _initComposer() {
    try {
      const dpr = this._computeDpr();
      this.dpr = dpr;
      this.renderer.setPixelRatio(dpr);

      const pw = Math.max(2, Math.floor(this.width * dpr));
      const ph = Math.max(2, Math.floor(this.height * dpr));

      // Dedicated scene render target with DepthTexture (never written to by post-FX -> zero WebGL2 feedback loop!)
      this.sceneRT = createSceneRenderTarget(pw, ph, this._rtType);

      // Clean, depth-free ping-pong targets for EffectComposer post-processing
      const ppRT = new THREE.WebGLRenderTarget(pw, ph, {
        type: this._rtType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
        stencilBuffer: false
      });
      const composer = new EffectComposer(this.renderer, ppRT);
      composer.setPixelRatio(dpr);
      composer.setSize(this.width, this.height);

      this.stylePass = new DepthAwareStylePass();
      this.stylePass.sourceRT = this.sceneRT;
      this.stylePass.uniforms.uResolution.value.set(pw, ph);
      this.stylePass.uniforms.uCameraNear.value = this.camera.near;
      this.stylePass.uniforms.uCameraFar.value = this.camera.far;

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(this.width / 2)), Math.max(1, Math.floor(this.height / 2))),
        0.26,
        0.44,
        1.12
      );
      this.outputPass = new OutputPass();

      composer.addPass(this.stylePass);
      composer.addPass(this.bloomPass);
      composer.addPass(this.outputPass);

      this.composer = composer;
      this._syncPipelineUniforms();
    } catch (err) {
      if (typeof console !== "undefined") console.error("[PlaygroundRenderPipeline] Composer init fallback:", err);
      this.composer = null;
    }
  }

  _computeDpr() {
    const raw = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const pixels = this.width * this.height;
    if (this.activeQuality === "balanced_ipad") return Math.min(raw, 1.25);
    if (pixels > 2100000) return Math.min(raw, 1.25);
    return Math.min(raw, 1.5);
  }

  _getOrBuildIBL(styleId, mood) {
    const skyHex = mood?.top || "#3b7ec9";
    const horHex = mood?.horizon || "#c6dff4";
    const botHex = mood?.hemiBot || "#786c58";
    const sunHex = mood?.sunCol || "#fff3d4";
    const key = `${styleId}|${skyHex}|${horHex}|${botHex}`;
    if (this._iblCache.has(key)) return this._iblCache.get(key);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();

      // Sky dome + warm/cool horizon ring + ground bounce
      envScene.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(24, 24, 14),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(skyHex), side: THREE.BackSide })
        )
      );
      const horBand = new THREE.Mesh(
        new THREE.CylinderGeometry(22, 22, 9, 24, 1, true),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(horHex), side: THREE.BackSide })
      );
      envScene.add(horBand);

      const sunBoost = styleId === "pbr_ultra" || styleId === "volcanic_hdr" ? 4.2 : 2.8;
      const sunCol = new THREE.Color(sunHex).multiplyScalar(sunBoost);
      const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 10), new THREE.MeshBasicMaterial({ color: sunCol }));
      sunDisc.position.set(8, 14, 7);

      const rimCol = new THREE.Color(horHex).multiplyScalar(1.65);
      const rimPanel = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 1), new THREE.MeshBasicMaterial({ color: rimCol }));
      rimPanel.position.set(-10, 5, -12);

      const bounceCol = new THREE.Color(styleId === "volcanic_hdr" ? "#c2410c" : botHex).multiplyScalar(1.25);
      const groundCard = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 26), new THREE.MeshBasicMaterial({ color: bounceCol }));
      groundCard.position.set(0, -8, 0);

      envScene.add(sunDisc, rimPanel, groundCard);
      const rt = pmrem.fromScene(envScene, 0.03);
      envScene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      pmrem.dispose();

      if (this._iblCache.size >= 8) {
        const oldest = this._iblCache.keys().next().value;
        const oldRt = this._iblCache.get(oldest);
        if (oldRt?.dispose) oldRt.dispose();
        this._iblCache.delete(oldest);
      }
      this._iblCache.set(key, rt);
      return rt;
    } catch (_) {
      return null;
    }
  }

  setSize(w, h) {
    this.width = Math.max(2, w);
    this.height = Math.max(2, h);
    const dpr = this._computeDpr();
    this.dpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height, false);
    const pw = Math.max(2, Math.floor(this.width * dpr));
    const ph = Math.max(2, Math.floor(this.height * dpr));
    if (this.sceneRT) {
      this.sceneRT.setSize(pw, ph);
    }
    if (this.composer) {
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(this.width, this.height);
    }
    if (this.stylePass) {
      this.stylePass.uniforms.uResolution.value.set(pw, ph);
      this.stylePass.uniforms.uCameraNear.value = this.camera.near;
      this.stylePass.uniforms.uCameraFar.value = this.camera.far;
    }
    if (this.bloomPass) {
      const div = this.activeQuality === "balanced_ipad" ? 3 : 2;
      this.bloomPass.setSize(Math.max(1, Math.floor(this.width / div)), Math.max(1, Math.floor(this.height / div)));
    }
  }

  configureWorld({ arenaId = "", mood = null, worldGroup = null, sunLight = null, hemiLight = null, skyUniforms = null } = {}) {
    this.currentArenaId = arenaId;
    this.baseMood = mood ? { ...mood } : this.baseMood;
    this._worldGroup = worldGroup || this._worldGroup;
    this._sunLight = sunLight || this._sunLight;
    this._hemiLight = hemiLight || this._hemiLight;
    this._skyUniforms = skyUniforms || this._skyUniforms;
    this.activeStyle = resolveRenderStyleId(this.requestedStyle, this.currentArenaId);
    this._applyActiveStyleAndQuality();
  }

  setRenderStyle(styleId = "auto") {
    this.requestedStyle = PLAYGROUND_RENDER_STYLE_BY_ID[styleId] ? styleId : "auto";
    this.activeStyle = resolveRenderStyleId(this.requestedStyle, this.currentArenaId);
    this._applyActiveStyleAndQuality();
    return this.activeStyle;
  }

  setQualityPreset(qualityId = "auto") {
    this.requestedQuality = qualityId || "auto";
    this.activeQuality = resolveQualityPreset(this.requestedQuality);
    this.setSize(this.width, this.height);
    this._applyActiveStyleAndQuality();
    return this.activeQuality;
  }

  getActiveStyleId() {
    return this.activeStyle;
  }

  getActiveStyleLabel() {
    return getRenderStyleLabel(this.activeStyle);
  }

  _syncPipelineUniforms() {
    const s = this.activeStyle;
    const ultra = this.activeQuality === "ultra";
    const modeIdx = STYLE_MODE_INDEX[s] ?? 0;

    PG_STYLE_UNIFORMS.uPgStyleMode.value = modeIdx;
    if (this.stylePass) {
      this.stylePass.setStyleKey(s);
      this.stylePass.uniforms.uStyleId.value = modeIdx;
      this.stylePass.uniforms.uQualityUltra.value = ultra ? 1.0 : 0.0;
    }
  }

  _applyActiveStyleAndQuality() {
    const s = this.activeStyle;
    const ultra = this.activeQuality === "ultra";
    const m = this.baseMood || {
      top: "#3b7ec9",
      horizon: "#c6dff4",
      bottom: "#617266",
      fog: "#c8dce9",
      fogDensity: 0.0052,
      sunCol: "#fff3d4",
      sunI: 1.72,
      hemiTop: "#d8eeff",
      hemiBot: "#786c58",
      hemiI: 0.78,
      exposure: 0.94,
      bloomStrength: 0.24,
      bloomThreshold: 1.12
    };

    // Shadow map resolution scaling per Quality tier
    if (this._sunLight && this._sunLight.shadow) {
      const targetMap = ultra ? 1536 : 1024;
      if (this._sunLight.shadow.mapSize.x !== targetMap) {
        this._sunLight.shadow.mapSize.set(targetMap, targetMap);
        if (this._sunLight.shadow.map) {
          this._sunLight.shadow.map.dispose();
          this._sunLight.shadow.map = null;
        }
      }
    }

    // Update IBL
    const ibl = this._getOrBuildIBL(s, m);
    if (ibl) this.scene.environment = ibl.texture;

    // Style-specific lighting, IBL intensity, bloom, AO & shader palette calibration
    let sunMult = 1.0;
    let hemiMult = 1.0;
    let envInt = 0.85;
    let exp = m.exposure ?? 0.94;
    let bloomStr = m.bloomStrength ?? 0.24;
    let bloomThr = m.bloomThreshold ?? 1.12;
    let aoStr = 0.48;

    if (s === "pbr_ultra") {
      envInt = 1.15;
      sunMult = 1.05;
      aoStr = 0.56;
      bloomStr = Math.max(bloomStr, 0.25);
      bloomThr = 1.08;
      PG_STYLE_UNIFORMS.uPgRimColor.value.set(m.sunCol || "#fff3d4");
      PG_STYLE_UNIFORMS.uPgRimStrength.value = 0.22;
    } else if (s === "aaa_cel_toon") {
      envInt = 0.65;
      sunMult = 1.14;
      hemiMult = 1.12;
      exp = (m.exposure ?? 0.94) * 1.04;
      bloomStr = 0.28;
      bloomThr = 1.06;
      PG_STYLE_UNIFORMS.uPgRimColor.value.set("#fff6d6");
      PG_STYLE_UNIFORMS.uPgRimStrength.value = 0.44;
      PG_STYLE_UNIFORMS.uPgShadowTint.value.set("#52689c");
      if (this.stylePass) {
        this.stylePass.uniforms.uOutlineColor.value.set("#1c2438");
      }
    } else if (s === "cinematic_bokeh") {
      envInt = 1.08;
      aoStr = 0.48;
      bloomStr = 0.31;
      bloomThr = 1.02;
      PG_STYLE_UNIFORMS.uPgRimColor.value.set("#ffecc4");
      PG_STYLE_UNIFORMS.uPgRimStrength.value = 0.28;
      if (this.stylePass) {
        this.stylePass.uniforms.uBokehStrength.value = ultra ? 1.0 : 0.72;
      }
    } else if (s === "volcanic_hdr") {
      envInt = 1.05;
      sunMult = 1.08;
      aoStr = 0.54;
      bloomStr = 0.46;
      bloomThr = 0.92;
      exp = Math.max(0.88, (m.exposure ?? 0.92) * 1.02);
      PG_STYLE_UNIFORMS.uPgRimColor.value.set("#ff944d");
      PG_STYLE_UNIFORMS.uPgRimStrength.value = 0.48;
      PG_STYLE_UNIFORMS.uPgBounceTint.value.set("#ea580c");
    } else if (s === "gothic_chiaroscuro") {
      envInt = 0.62;
      sunMult = 0.86;
      hemiMult = 0.78;
      aoStr = 0.68;
      bloomStr = 0.34;
      bloomThr = 0.96;
      PG_STYLE_UNIFORMS.uPgRimColor.value.set("#93c5fd");
      PG_STYLE_UNIFORMS.uPgRimStrength.value = 0.52;
      PG_STYLE_UNIFORMS.uPgShadowTint.value.set("#38496e");
    } else if (s === "sunlit_arch_gi") {
      envInt = 0.96;
      sunMult = 1.16;
      hemiMult = 1.24;
      aoStr = 0.52;
      bloomStr = 0.22;
      bloomThr = 1.14;
      exp = (m.exposure ?? 0.94) * 1.04;
      PG_STYLE_UNIFORMS.uPgRimColor.value.set("#fff4d2");
      PG_STYLE_UNIFORMS.uPgRimStrength.value = 0.25;
      PG_STYLE_UNIFORMS.uPgBounceTint.value.set("#f3c892");
    }

    this.scene.environmentIntensity = envInt;
    this.renderer.toneMappingExposure = exp;
    if (this._sunLight) {
      this._sunLight.color.set(s === "gothic_chiaroscuro" ? "#bfd9ff" : m.sunCol);
      this._sunLight.intensity = (m.sunI ?? 1.72) * sunMult;
    }
    if (this._hemiLight) {
      this._hemiLight.color.set(s === "gothic_chiaroscuro" ? "#7da2d4" : m.hemiTop);
      this._hemiLight.groundColor.set(s === "sunlit_arch_gi" ? "#b8956c" : m.hemiBot);
      this._hemiLight.intensity = (m.hemiI ?? 0.78) * hemiMult;
    }
    if (this._skyUniforms && this._skyUniforms.uScatterBoost) {
      this._skyUniforms.uScatterBoost.value = s === "sunlit_arch_gi" ? 1.45 : s === "cinematic_bokeh" ? 1.18 : 1.0;
    }
    if (this.bloomPass) {
      this.bloomPass.strength = bloomStr;
      this.bloomPass.threshold = bloomThr;
    }
    if (this.stylePass) {
      this.stylePass.uniforms.uAoStrength.value = aoStr;
      this.stylePass.uniforms.uFogColor.value.set(m.fog || "#cfdceb");
    }

    this._syncPipelineUniforms();
    if (this._worldGroup) {
      applyStyleToSceneRoot(this._worldGroup, s);
    }
    applyStyleToSceneRoot(this.scene, s);
  }

  updateFrame({ clock = 0, focusPos = null, sunDir = null } = {}) {
    PG_STYLE_UNIFORMS.uPgTime.value = clock;
    if (!this.stylePass) return;
    const u = this.stylePass.uniforms;
    u.uTime.value = clock;
    u.uCameraNear.value = this.camera.near;
    u.uCameraFar.value = this.camera.far;
    if (this.scene.fog) {
      u.uFogColor.value.copy(this.scene.fog.color);
    }
    if (focusPos) {
      const dist = this.camera.position.distanceTo(focusPos);
      u.uFocusDist.value += (Math.max(2.5, dist) - u.uFocusDist.value) * 0.25;
    }
    if (sunDir) {
      this._sunProjTmp.copy(this.camera.position).addScaledVector(sunDir, 180).project(this.camera);
      const vis = this._sunProjTmp.z < 1.0 ? THREE.MathUtils.clamp(1.25 - Math.hypot(this._sunProjTmp.x, this._sunProjTmp.y) * 0.45, 0, 1) : 0;
      u.uSunScreen.value.set(this._sunProjTmp.x * 0.5 + 0.5, this._sunProjTmp.y * 0.5 + 0.5);
      u.uSunVisible.value = vis;
    }
  }

  render() {
    if (this.composer && this.sceneRT && !this._composerFailed) {
      try {
        this.renderer.setRenderTarget(this.sceneRT);
        this.renderer.clear();
        this.renderer.render(this.scene, this.camera);
        this.renderer.setRenderTarget(null);
        this.composer.render();
        return;
      } catch (err) {
        this._composerFailed = true;
        if (typeof console !== "undefined") console.error("[PlaygroundRenderPipeline] Post-FX fallback:", err);
      }
    }
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    for (const rt of this._iblCache.values()) {
      if (rt?.dispose) rt.dispose();
    }
    this._iblCache.clear();
    if (this.sceneRT) {
      if (this.sceneRT.depthTexture) this.sceneRT.depthTexture.dispose();
      this.sceneRT.dispose();
    }
    if (this.composer) {
      this.composer.dispose();
    }
  }
}
