// Class Playground - Next-Gen GPU Particle Systems, Volumetric Fire/Steam/Mist Shaders,
// Enhanced Water/Lava/Macro-Terrain Materials & Instanced Ambient Wildlife Flocks.
// Engineered for 60 FPS iPad budget: GPU vertex/fragment animation, InstancedMesh batching,
// zero dynamic PointLights, and deterministic procedural sprite textures.
// Strictly ZERO emojis, ZERO SVG, and ZERO external asset downloads.

import * as THREE from "three";

export const WIND_TIME_UNIFORM = { value: 0 };

export const IS_TOUCH_DEVICE =
  typeof navigator !== "undefined" &&
  ((navigator.maxTouchPoints || 0) > 1 || /iPad|iPhone|Android/i.test(navigator.userAgent || ""));

export function scaleDetailCount(count, min = 6) {
  const scaled = IS_TOUCH_DEVICE ? Math.round(count * 0.62) : count;
  return Math.max(min, scaled);
}

function makeFxRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/* ========================================================================= */
/* Procedural High-Craft Particle & Decal Sprite Bank (Cached Singletons)    */
/* ========================================================================= */

let glowOrbTex = null;
export function getGlowOrbTexture() {
  if (glowOrbTex) return glowOrbTex;
  const c = makeCanvas(64, 64);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.22, "rgba(255,252,240,0.92)");
  g.addColorStop(0.52, "rgba(255,255,255,0.42)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  glowOrbTex = new THREE.CanvasTexture(c);
  glowOrbTex.colorSpace = THREE.SRGBColorSpace;
  return glowOrbTex;
}

let sparkleStarTex = null;
export function getSparkleStarTexture() {
  if (sparkleStarTex) return sparkleStarTex;
  const c = makeCanvas(64, 64);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(255,255,255,0.48)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);

  // Crisp 4-point diamond star rays + subtle diagonal glint
  x.fillStyle = "rgba(255,255,255,0.95)";
  for (let i = 0; i < 4; i += 1) {
    x.save();
    x.translate(32, 32);
    x.rotate((i * Math.PI) / 4);
    const len = i % 2 === 0 ? 29 : 15;
    const wid = i % 2 === 0 ? 3.2 : 1.8;
    x.beginPath();
    x.moveTo(0, -len);
    x.quadraticCurveTo(wid, 0, 0, len);
    x.quadraticCurveTo(-wid, 0, 0, -len);
    x.fill();
    x.restore();
  }
  sparkleStarTex = new THREE.CanvasTexture(c);
  sparkleStarTex.colorSpace = THREE.SRGBColorSpace;
  return sparkleStarTex;
}

let snowflakeTex = null;
export function getSnowflakeTexture() {
  if (snowflakeTex) return snowflakeTex;
  const c = makeCanvas(64, 64);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.45, "rgba(240,248,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);

  x.strokeStyle = "rgba(255,255,255,0.92)";
  x.lineCap = "round";
  for (let i = 0; i < 6; i += 1) {
    x.save();
    x.translate(32, 32);
    x.rotate((i * Math.PI) / 3);
    x.lineWidth = 2.4;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(0, -24);
    x.stroke();
    x.lineWidth = 1.6;
    for (const by of [-11, -18]) {
      x.beginPath();
      x.moveTo(-6, by - 4);
      x.lineTo(0, by);
      x.lineTo(6, by - 4);
      x.stroke();
    }
    x.restore();
  }
  snowflakeTex = new THREE.CanvasTexture(c);
  snowflakeTex.colorSpace = THREE.SRGBColorSpace;
  return snowflakeTex;
}

let leafPetalTex = null;
export function getLeafPetalTexture() {
  if (leafPetalTex) return leafPetalTex;
  const c = makeCanvas(64, 64);
  const x = c.getContext("2d");
  x.save();
  x.translate(32, 32);
  const g = x.createLinearGradient(0, -24, 0, 24);
  g.addColorStop(0, "rgba(255,255,255,0.98)");
  g.addColorStop(0.55, "rgba(240,240,240,0.94)");
  g.addColorStop(1, "rgba(205,205,205,0.85)");
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(0, -25);
  x.bezierCurveTo(17, -12, 16, 12, 0, 25);
  x.bezierCurveTo(-16, 12, -17, -12, 0, -25);
  x.fill();
  x.strokeStyle = "rgba(255,255,255,0.55)";
  x.lineWidth = 1.6;
  x.beginPath();
  x.moveTo(0, -21);
  x.lineTo(0, 22);
  x.stroke();
  x.restore();
  leafPetalTex = new THREE.CanvasTexture(c);
  leafPetalTex.colorSpace = THREE.SRGBColorSpace;
  return leafPetalTex;
}

let smokePuffTex = null;
export function getSmokePuffTexture() {
  if (smokePuffTex) return smokePuffTex;
  const c = makeCanvas(128, 128);
  const x = c.getContext("2d");
  const rng = makeFxRng(719);
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * Math.PI * 2 + rng() * 0.3;
    const rad = i < 4 ? rng() * 10 : 12 + rng() * 20;
    const cx = 64 + Math.cos(a) * rad;
    const cy = 64 + Math.sin(a) * rad;
    const r = 24 + rng() * 18;
    const g = x.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0, "rgba(255,255,255,0.22)");
    g.addColorStop(0.55, "rgba(248,250,252,0.1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fill();
  }
  smokePuffTex = new THREE.CanvasTexture(c);
  smokePuffTex.colorSpace = THREE.SRGBColorSpace;
  return smokePuffTex;
}

let lightPoolTex = null;
export function getLightPoolTexture() {
  if (lightPoolTex) return lightPoolTex;
  const c = makeCanvas(128, 128);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,0.85)");
  g.addColorStop(0.35, "rgba(255,245,220,0.42)");
  g.addColorStop(0.72, "rgba(255,235,200,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  lightPoolTex = new THREE.CanvasTexture(c);
  lightPoolTex.colorSpace = THREE.SRGBColorSpace;
  return lightPoolTex;
}

export function createGroundLightPool({ colorHex = "#ffaa3b", radius = 2.2, opacity = 0.32, y = 0.022, track = (o) => o } = {}) {
  const geo = track(new THREE.PlaneGeometry(radius * 2, radius * 2).rotateX(-Math.PI / 2));
  const mat = track(
    new THREE.MeshBasicMaterial({
      map: getLightPoolTexture(),
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.renderOrder = 2;
  return { mesh, mat };
}

/* ========================================================================= */
/* GPU-Driven Biome Particle System (Single Draw Call, Zero CPU Loops)       */
/* ========================================================================= */

const PARTICLE_VERT = `
uniform float uTime;
uniform float uAreaHalf;
uniform float uYMin;
uniform float uYMax;
uniform float uBaseSize;
uniform int uMode;

attribute vec4 aSeed;
attribute float aScale;

varying float vAlpha;
varying float vMix;
varying float vAngle;
varying float vLife;

void main() {
  vec3 p = position;
  float ph = aSeed.x;
  float sp = aSeed.y;
  float mixVal = aSeed.z;
  float spin = aSeed.w;
  float spanY = max(0.5, uYMax - uYMin);
  float spanXZ = uAreaHalf * 2.0;
  float alpha = 1.0;
  float life = 0.5;

  if (uMode == 1) {
    // Snow: crystalline swirling descent with cross-breeze gusts
    float fall = mod((p.y - uYMin) - uTime * (0.85 * sp), spanY);
    p.y = uYMin + fall;
    life = fall / spanY;
    p.x = mod(p.x + uAreaHalf + sin(uTime * 1.15 + ph) * 0.85 + uTime * 0.32 * spin, spanXZ) - uAreaHalf;
    p.z = mod(p.z + uAreaHalf + cos(uTime * 0.95 + ph * 1.3) * 0.75, spanXZ) - uAreaHalf;
    alpha = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.86, life);
  } else if (uMode == 2 || uMode == 3) {
    // Embers (2) & Bioluminescent Spores (3): helical rising thermal updraft
    float riseRate = (uMode == 2) ? 1.28 : 0.52;
    float prog = mod((p.y - uYMin) + uTime * (riseRate * sp), spanY);
    p.y = uYMin + prog;
    life = prog / spanY;
    float swirlR = (uMode == 2) ? (0.35 + life * 0.65) : 0.55;
    p.x += sin(uTime * 1.85 * sp + ph) * swirlR;
    p.z += cos(uTime * 1.55 * sp + ph * 1.2) * swirlR;
    alpha = smoothstep(0.0, 0.14, life) * smoothstep(1.0, 0.72, life);
    if (uMode == 3) {
      alpha *= 0.58 + 0.42 * sin(uTime * 2.6 * sp + ph * 3.0);
    }
  } else if (uMode == 4) {
    // Desert Sand: fast horizontal wind-streaked grit
    float sweep = mod((p.x + uAreaHalf) + uTime * (3.8 * sp), spanXZ);
    p.x = sweep - uAreaHalf;
    life = sweep / spanXZ;
    p.y = clamp(p.y + sin(uTime * 2.6 + ph) * 0.32, uYMin, uYMax);
    p.z += cos(uTime * 1.8 + ph) * 0.35;
    alpha = smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.9, life);
  } else if (uMode == 5) {
    // Fireflies: figure-8 hovering + rhythmic bioluminescent pulse
    p.x += sin(uTime * 0.92 * sp + ph) * 1.15;
    p.y += sin(uTime * 1.45 * sp + ph * 1.7) * 0.42;
    p.z += cos(uTime * 0.86 * sp + ph * 0.9) * 1.15;
    float blink = 0.5 + 0.5 * sin(uTime * (2.2 + sp * 1.4) + ph * 4.0);
    alpha = 0.18 + 0.82 * pow(blink, 2.6);
  } else if (uMode == 6) {
    // Leaves / Petals: gentle tumbling canopy drift
    float fall = mod((p.y - uYMin) - uTime * (0.48 * sp), spanY);
    p.y = uYMin + fall;
    life = fall / spanY;
    p.x = mod(p.x + uAreaHalf + sin(uTime * 1.35 + ph) * 1.25 + uTime * 0.28, spanXZ) - uAreaHalf;
    p.z = mod(p.z + uAreaHalf + cos(uTime * 1.1 + ph * 1.4) * 1.05, spanXZ) - uAreaHalf;
    alpha = smoothstep(0.0, 0.12, life) * smoothstep(1.0, 0.85, life);
  } else {
    // Pollen (0) & Golden Glints (7): floating sun-mote drift + twinkle
    p.x += sin(uTime * 0.85 * sp + ph) * 0.78;
    p.y += sin(uTime * 1.25 * sp + ph * 1.3) * 0.36;
    p.z += cos(uTime * 0.8 * sp + ph) * 0.78;
    float tw = 0.5 + 0.5 * sin(uTime * (2.8 * sp) + ph * 5.0);
    alpha = (uMode == 7) ? (0.25 + 0.75 * pow(tw, 3.0)) : (0.48 + 0.52 * tw);
  }

  vAlpha = alpha;
  vMix = mixVal;
  vLife = life;
  vAngle = ph + uTime * spin * 1.8;

  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  float sizeLife = (uMode == 2) ? (1.15 - life * 0.55) : 1.0;
  gl_PointSize = clamp(uBaseSize * aScale * sizeLife * (310.0 / max(1.2, -mvPosition.z)), 1.5, 68.0);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const PARTICLE_FRAG = `
uniform sampler2D uSprite;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
uniform int uMode;

varying float vAlpha;
varying float vMix;
varying float vAngle;
varying float vLife;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float c = cos(vAngle);
  float s = sin(vAngle);
  vec2 rUv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c) + 0.5;
  if (rUv.x < 0.0 || rUv.x > 1.0 || rUv.y < 0.0 || rUv.y > 1.0) discard;

  vec4 tex = texture2D(uSprite, rUv);
  float a = tex.a * vAlpha * uOpacity;
  if (a < 0.012) discard;

  vec3 col = mix(uColorA, uColorB, vMix);
  if (uMode == 2) {
    // Embers cool from white-hot gold at bottom to deep fiery orange-red aloft
    col = mix(vec3(1.0, 0.92, 0.62), col, clamp(vLife * 1.25, 0.0, 1.0));
  }
  gl_FragColor = vec4(col * tex.rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createBiomeParticleSystem({
  kind = "pollen",
  count = 80,
  colorHex = "#fde68a",
  secondaryHex = null,
  areaHalf = 21,
  yMin = 0.35,
  yMax = 4.8,
  size = 0.18,
  track = (o) => o
} = {}) {
  const finalCount = scaleDetailCount(count, 16);
  const rng = makeFxRng(kind.length * 1301 + count * 29);

  const positions = new Float32Array(finalCount * 3);
  const seeds = new Float32Array(finalCount * 4);
  const scales = new Float32Array(finalCount);

  for (let i = 0; i < finalCount; i += 1) {
    positions[i * 3] = (rng() * 2 - 1) * areaHalf;
    positions[i * 3 + 1] = yMin + rng() * (yMax - yMin);
    positions[i * 3 + 2] = (rng() * 2 - 1) * areaHalf;
    seeds[i * 4] = rng() * Math.PI * 2;
    seeds[i * 4 + 1] = 0.62 + rng() * 0.82;
    seeds[i * 4 + 2] = rng();
    seeds[i * 4 + 3] = (rng() - 0.5) * 2.2;
    scales[i] = 0.65 + rng() * 0.85;
  }

  const geo = track(new THREE.BufferGeometry());
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  geo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));

  const modeMap = {
    pollen: 0,
    snow: 1,
    embers: 2,
    spores: 3,
    sand: 4,
    fireflies: 5,
    leaves: 6,
    petals: 6,
    glints: 7
  };
  const mode = modeMap[kind] ?? 0;

  let sprite = getGlowOrbTexture();
  if (kind === "snow") sprite = getSnowflakeTexture();
  else if (kind === "glints" || kind === "spores" || kind === "fireflies") sprite = getSparkleStarTexture();
  else if (kind === "leaves" || kind === "petals") sprite = getLeafPetalTexture();

  const defaultSecondary = {
    pollen: "#ffffff",
    snow: "#bae6fd",
    embers: "#ef4444",
    spores: "#c084fc",
    sand: "#d97706",
    fireflies: "#fde047",
    leaves: "#84cc16",
    petals: "#fbcfe8",
    glints: "#fffbeb"
  };
  const colA = new THREE.Color(colorHex);
  const colB = new THREE.Color(secondaryHex || defaultSecondary[kind] || colorHex);
  const additive = kind === "embers" || kind === "fireflies" || kind === "spores" || kind === "glints";

  const mat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: WIND_TIME_UNIFORM,
        uAreaHalf: { value: areaHalf },
        uYMin: { value: yMin },
        uYMax: { value: yMax },
        uBaseSize: { value: size * 6.2 },
        uMode: { value: mode },
        uSprite: { value: sprite },
        uColorA: { value: colA },
        uColorB: { value: colB },
        uOpacity: { value: kind === "snow" ? 0.9 : additive ? 0.94 : 0.78 }
      },
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    })
  );

  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 4;
  return pts;
}

/* ========================================================================= */
/* Volumetric Procedural Shader Flame Plume (Braziers, Torches, Fissures)    */
/* ========================================================================= */

const FLAME_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FLAME_FRAG = `
uniform float uTime;
uniform float uSeed;
uniform vec3 uCoreCol;
uniform vec3 uMidCol;
uniform vec3 uTipCol;
varying vec2 vUv;

float fHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float fNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(fHash(i), fHash(i + vec2(1.0, 0.0)), f.x),
    mix(fHash(i + vec2(0.0, 1.0)), fHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  vec2 uv = vUv;
  float y = uv.y;
  float x = (uv.x - 0.5) * 2.0;

  // Rising turbulent flame tongues
  float t = uTime * 3.6 + uSeed;
  float n1 = fNoise(vec2(x * 2.4, y * 3.6 - t));
  float n2 = fNoise(vec2(x * 5.2 + 3.1, y * 7.2 - t * 1.45));
  float turb = (n1 * 0.65 + n2 * 0.35 - 0.5) * (0.35 + y * 0.75);

  float halfWidth = (1.0 - pow(y, 0.82)) * 0.78;
  float dist = abs(x + turb * 0.55);
  float shape = smoothstep(halfWidth, halfWidth * 0.18, dist) * smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.68, y + n1 * 0.22);

  if (shape < 0.02) discard;

  float core = smoothstep(0.52, 0.95, shape) * (1.0 - y * 0.65);
  vec3 col = mix(uTipCol, uMidCol, smoothstep(0.12, 0.68, shape));
  col = mix(col, uCoreCol, core);

  gl_FragColor = vec4(col * 1.45, shape * 0.92);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createFlamePlume({
  width = 0.72,
  height = 1.15,
  seed = 1.0,
  coreHex = "#fffbeb",
  midHex = "#fb923c",
  tipHex = "#dc2626",
  track = (o) => o
} = {}) {
  const grp = new THREE.Group();
  const geo = track(new THREE.PlaneGeometry(width, height));
  geo.translate(0, height * 0.46, 0);

  const mat = track(
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: WIND_TIME_UNIFORM,
        uSeed: { value: seed },
        uCoreCol: { value: new THREE.Color(coreHex) },
        uMidCol: { value: new THREE.Color(midHex) },
        uTipCol: { value: new THREE.Color(tipHex) }
      },
      vertexShader: FLAME_VERT,
      fragmentShader: FLAME_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    })
  );

  for (let i = 0; i < 3; i += 1) {
    const plane = new THREE.Mesh(geo, mat);
    plane.rotation.y = (i * Math.PI) / 3;
    plane.renderOrder = 5;
    grp.add(plane);
  }
  return grp;
}

/* ========================================================================= */
/* Billowing Soft Steam & Chimney Smoke Plumes                               */
/* ========================================================================= */

export function createSteamPlume({
  count = 9,
  height = 2.8,
  spread = 0.34,
  baseSize = 0.55,
  endSize = 1.65,
  colorHex = "#f1f5f9",
  opacity = 0.48,
  speed = 0.78,
  driftX = 0.0,
  driftZ = 0.0,
  activeFn = null,
  track = (o) => o
} = {}) {
  const finalCount = scaleDetailCount(count, 5);
  const grp = new THREE.Group();
  const tex = getSmokePuffTexture();
  const puffs = [];

  for (let i = 0; i < finalCount; i += 1) {
    const mat = track(
      new THREE.SpriteMaterial({
        map: tex,
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 0,
        depthWrite: false
      })
    );
    const sp = new THREE.Sprite(mat);
    sp.renderOrder = 4;
    grp.add(sp);
    puffs.push({ sprite: sp, mat, phase: i / finalCount, rotOff: i * 1.37 });
  }

  const update = (_dt, t) => {
    const isActive = activeFn ? activeFn(t) : true;
    for (const p of puffs) {
      if (!isActive) {
        p.sprite.visible = false;
        continue;
      }
      p.sprite.visible = true;
      const u = (t * speed + p.phase) % 1;
      const curve = Math.sin(u * Math.PI);
      const wx = driftX * u * height + Math.sin(t * 2.1 + p.rotOff) * spread * u;
      const wz = driftZ * u * height + Math.cos(t * 1.8 + p.rotOff) * spread * u;
      p.sprite.position.set(wx, u * height, wz);
      const sc = baseSize + (endSize - baseSize) * Math.pow(u, 0.78);
      p.sprite.scale.set(sc, sc, 1);
      p.mat.rotation = p.rotOff + u * 1.4;
      p.mat.opacity = opacity * curve * (1 - u * 0.35);
    }
  };

  return { group: grp, update };
}

/* ========================================================================= */
/* Drifting Low-Lying Volumetric Ground Mist Ribbons                         */
/* ========================================================================= */

export function createGroundMistLayer({
  count = 14,
  areaHalf = 19,
  y = 0.28,
  colorHex = "#bae6fd",
  opacity = 0.24,
  seed = 101,
  track = (o) => o
} = {}) {
  const finalCount = scaleDetailCount(count, 7);
  const grp = new THREE.Group();
  const rng = makeFxRng(seed);
  const geo = track(new THREE.PlaneGeometry(7.8, 7.8).rotateX(-Math.PI / 2));
  const mat = track(
    new THREE.MeshBasicMaterial({
      map: getSmokePuffTexture(),
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );

  const sheets = [];
  for (let i = 0; i < finalCount; i += 1) {
    const m = new THREE.Mesh(geo, mat);
    const x0 = (rng() * 2 - 1) * areaHalf;
    const z0 = (rng() * 2 - 1) * areaHalf;
    const y0 = y + rng() * 0.34;
    const sc = 0.8 + rng() * 0.85;
    m.position.set(x0, y0, z0);
    m.scale.set(sc, 1, sc * (0.75 + rng() * 0.5));
    m.rotation.y = rng() * Math.PI * 2;
    m.renderOrder = 3;
    grp.add(m);
    sheets.push({ mesh: m, x0, y0, z0, ph: rng() * Math.PI * 2, sp: 0.32 + rng() * 0.35 });
  }

  const update = (_dt, t) => {
    mat.opacity = opacity * (0.85 + 0.15 * Math.sin(t * 0.7));
    for (const s of sheets) {
      s.mesh.position.x = s.x0 + Math.sin(t * s.sp + s.ph) * 2.2;
      s.mesh.position.z = s.z0 + Math.cos(t * s.sp * 0.85 + s.ph) * 1.9;
    }
  };

  return { group: grp, update };
}

/* ========================================================================= */
/* Upgraded Water, Molten Lava & Macro-Terrain Variation Shaders             */
/* ========================================================================= */

export function enhanceWaterMaterial(
  mat,
  { foamTint = "#e0f8ff", deepTint = "#0e3b52", waveAmp = 0.032, waveFreq = 1.95 } = {}
) {
  const foamCol = new THREE.Color(foamTint);
  const deepCol = new THREE.Color(deepTint);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = WIND_TIME_UNIFORM;
    shader.uniforms.uFoamColor = { value: foamCol };
    shader.uniforms.uDeepColor = { value: deepCol };

    shader.vertexShader = `uniform float uWaterTime;\nvarying vec3 vPgWorldPos;\n${shader.vertexShader}`
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 pgW = modelMatrix * vec4(transformed, 1.0);
        float pgWave = sin(pgW.x * 1.35 + uWaterTime * ${waveFreq.toFixed(2)}) * cos(pgW.z * 1.25 - uWaterTime * ${(waveFreq * 0.82).toFixed(2)});
        transformed.y += pgWave * ${waveAmp.toFixed(4)};
        vPgWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = `uniform float uWaterTime;\nuniform vec3 uFoamColor;\nuniform vec3 uDeepColor;\nvarying vec3 vPgWorldPos;\n${shader.fragmentShader}`
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        #ifdef USE_MAP
          vec2 pgUvA = vMapUv * 1.28 + vec2(uWaterTime * 0.032, -uWaterTime * 0.024);
          vec2 pgUvB = vMapUv * 1.85 + vec2(-uWaterTime * 0.041, uWaterTime * 0.033);
          vec4 pgCausticA = texture2D(map, pgUvA);
          vec4 pgCausticB = texture2D(map, pgUvB);
          float pgNet = clamp((sampledDiffuseColor.g + pgCausticA.g * 0.85 + pgCausticB.b * 0.65) * 0.48, 0.0, 1.0);
          float pgDepthShade = 0.5 + 0.5 * sin(vPgWorldPos.x * 0.45 + vPgWorldPos.z * 0.38 + uWaterTime * 0.6);
          diffuseColor.rgb = mix(uDeepColor, diffuseColor.rgb, 0.58 + pgDepthShade * 0.32);
          diffuseColor.rgb = mix(diffuseColor.rgb, uFoamColor, pow(pgNet, 2.75) * 0.46);
          float pgSpark = pow(max(0.0, pgCausticA.r * pgCausticB.g), 3.6);
          diffuseColor.rgb += uFoamColor * pgSpark * 0.55;
        #endif`
      );
  };
  mat.customProgramCacheKey = () => `pg_water_v2_${foamTint}_${deepTint}_${waveAmp}`;
  return mat;
}

export function enhanceMoltenLavaMaterial(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLavaTime = WIND_TIME_UNIFORM;
    shader.vertexShader = `uniform float uLavaTime;\nvarying vec3 vLavaWorld;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vLavaWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
      transformed.y += sin(vLavaWorld.x * 2.2 + uLavaTime * 2.4) * cos(vLavaWorld.z * 2.1 - uLavaTime * 1.9) * 0.028;`
    );
    shader.fragmentShader = `uniform float uLavaTime;\nvarying vec3 vLavaWorld;\n${shader.fragmentShader}`.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float lvPulse = 0.5 + 0.5 * sin(uLavaTime * 2.8 + vLavaWorld.x * 1.7 + vLavaWorld.z * 1.5);
      float lvVein = 0.5 + 0.5 * cos(uLavaTime * 1.9 - vLavaWorld.x * 2.9 + vLavaWorld.z * 2.4);
      totalEmissiveRadiance *= (0.82 + lvPulse * 0.52);
      totalEmissiveRadiance += vec3(1.0, 0.62, 0.12) * pow(lvPulse * lvVein, 2.4) * 1.15;`
    );
  };
  mat.customProgramCacheKey = () => "pg_molten_lava_v2";
  return mat;
}

export function createMacroVariedGroundMaterial(baseMat, { warmHex = "#fff4d6", coolHex = "#cbd5e1", strength = 0.16, scale = 0.085, track = (o) => o } = {}) {
  const mat = track(baseMat.clone());
  const warmCol = new THREE.Color(warmHex);
  const coolCol = new THREE.Color(coolHex);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMacroWarm = { value: warmCol };
    shader.uniforms.uMacroCool = { value: coolCol };
    shader.vertexShader = `varying vec3 vMacroWorld;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      vMacroWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`
    );
    shader.fragmentShader = `uniform vec3 uMacroWarm;\nuniform vec3 uMacroCool;\nvarying vec3 vMacroWorld;\n${shader.fragmentShader}`.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      float mA = sin(vMacroWorld.x * ${scale.toFixed(4)} + cos(vMacroWorld.z * ${(scale * 0.85).toFixed(4)}) * 1.6);
      float mB = cos(vMacroWorld.z * ${(scale * 1.35).toFixed(4)} - sin(vMacroWorld.x * ${(scale * 0.92).toFixed(4)}) * 1.4);
      float macroT = clamp(0.5 + (mA * 0.55 + mB * 0.45) * 0.5, 0.0, 1.0);
      vec3 macroTint = mix(uMacroCool, uMacroWarm, macroT);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * macroTint * 1.14, ${strength.toFixed(3)});`
    );
  };
  mat.customProgramCacheKey = () => `pg_macro_ground_${warmHex}_${coolHex}_${strength}_${scale}`;
  return mat;
}

/* ========================================================================= */
/* Instanced Ambient Wildlife Flocks (Butterflies, Birds, Wisps, Moths)      */
/* ========================================================================= */

export function createAmbientFlock({
  kind = "butterflies",
  count = 14,
  radius = 15,
  yMin = 0.9,
  yMax = 3.2,
  colorHex = "#fde047",
  secondaryHex = "#38bdf8",
  seed = 77,
  track = (o) => o
} = {}) {
  const finalCount = scaleDetailCount(count, 5);
  const grp = new THREE.Group();
  const rng = makeFxRng(seed * 31 + kind.length * 17);

  if (kind === "wisps") {
    const coreGeo = track(new THREE.SphereGeometry(0.085, 8, 6));
    const coreMat = track(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        emissive: new THREE.Color(colorHex),
        emissiveIntensity: 2.1,
        roughness: 0.15
      })
    );
    const haloTex = getGlowOrbTexture();
    const agents = [];
    for (let i = 0; i < finalCount; i += 1) {
      const holder = new THREE.Group();
      const col = i % 2 === 0 ? colorHex : secondaryHex;
      const m = new THREE.Mesh(coreGeo, i % 2 === 0 ? coreMat : track(coreMat.clone()));
      if (i % 2 === 1) {
        m.material.color.set(col);
        m.material.emissive.set(col);
      }
      const haloMat = track(
        new THREE.SpriteMaterial({
          map: haloTex,
          color: new THREE.Color(col),
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(0.75, 0.75, 1);
      holder.add(m, halo);
      grp.add(holder);
      agents.push({
        holder,
        halo,
        cx: (rng() * 2 - 1) * (radius * 0.8),
        cz: (rng() * 2 - 1) * (radius * 0.8),
        r: 1.4 + rng() * 2.8,
        y0: yMin + rng() * (yMax - yMin),
        sp: 0.55 + rng() * 0.65,
        ph: rng() * Math.PI * 2
      });
    }
    const update = (_dt, t) => {
      for (const a of agents) {
        const ang = t * a.sp + a.ph;
        a.holder.position.set(
          a.cx + Math.cos(ang) * a.r,
          a.y0 + Math.sin(t * 1.7 + a.ph) * 0.42,
          a.cz + Math.sin(ang * 1.5) * a.r * 0.75
        );
        const pulse = 0.65 + 0.25 * Math.sin(t * 3.4 + a.ph);
        a.halo.scale.set(pulse, pulse, 1);
      }
    };
    return { group: grp, update };
  }

  // Winged wildlife: Butterflies, Plaza Birds / Doves, or Cinder Moths
  const isBird = kind === "birds";
  const wingW = isBird ? 0.34 : 0.13;
  const wingL = isBird ? 0.16 : 0.15;
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -wingL * 0.45);
  wingShape.quadraticCurveTo(wingW * 0.85, -wingL * 0.75, wingW, wingL * 0.15);
  wingShape.quadraticCurveTo(wingW * 0.65, wingL * 0.85, 0, wingL * 0.45);
  wingShape.closePath();

  const leftWingGeo = track(new THREE.ShapeGeometry(wingShape, 5));
  leftWingGeo.rotateX(-Math.PI / 2);
  const rightWingGeo = track(leftWingGeo.clone());
  rightWingGeo.scale(-1, 1, 1);

  const isGlowing = kind === "moths";
  const matOpts = {
    color: new THREE.Color(colorHex),
    roughness: 0.55,
    side: THREE.DoubleSide,
    ...(isGlowing ? { emissive: new THREE.Color(colorHex), emissiveIntensity: 1.35 } : {})
  };
  const wingMatA = track(new THREE.MeshStandardMaterial(matOpts));
  const wingMatB = track(
    new THREE.MeshStandardMaterial({
      ...matOpts,
      color: new THREE.Color(secondaryHex),
      ...(isGlowing ? { emissive: new THREE.Color(secondaryHex), emissiveIntensity: 1.35 } : {})
    })
  );

  const agents = [];
  for (let i = 0; i < finalCount; i += 1) {
    const holder = new THREE.Group();
    const wMat = i % 2 === 0 ? wingMatA : wingMatB;
    const lw = new THREE.Mesh(leftWingGeo, wMat);
    const rw = new THREE.Mesh(rightWingGeo, wMat);
    holder.add(lw, rw);
    grp.add(holder);
    agents.push({
      holder,
      lw,
      rw,
      cx: isBird ? (rng() * 2 - 1) * 5 : (rng() * 2 - 1) * radius,
      cz: isBird ? (rng() * 2 - 1) * 5 : (rng() * 2 - 1) * radius,
      orbitR: isBird ? 7.5 + rng() * (radius - 4) : 1.1 + rng() * 2.4,
      y0: yMin + rng() * (yMax - yMin),
      sp: isBird ? 0.35 + rng() * 0.25 : 0.95 + rng() * 0.75,
      flapSp: isBird ? 6.5 + rng() * 2.5 : 14 + rng() * 5,
      ph: rng() * Math.PI * 2,
      dir: rng() > 0.5 ? 1 : -1
    });
  }

  const update = (_dt, t) => {
    for (const a of agents) {
      const ang = t * a.sp * a.dir + a.ph;
      const nx = a.cx + Math.cos(ang) * a.orbitR;
      const nz = a.cz + Math.sin(ang * (isBird ? 1.0 : 1.35)) * a.orbitR;
      const ny = a.y0 + Math.sin(t * (isBird ? 1.1 : 2.6) + a.ph) * (isBird ? 0.55 : 0.28);
      const dx = -Math.sin(ang) * a.dir;
      const dz = Math.cos(ang * (isBird ? 1.0 : 1.35)) * a.dir;
      a.holder.position.set(nx, ny, nz);
      a.holder.rotation.y = Math.atan2(dx, dz);
      if (isBird) a.holder.rotation.z = -a.dir * 0.22;
      const flap = Math.sin(t * a.flapSp + a.ph) * (isBird ? 0.52 : 0.82);
      a.lw.rotation.z = flap;
      a.rw.rotation.z = -flap;
    }
  };

  return { group: grp, update };
}
