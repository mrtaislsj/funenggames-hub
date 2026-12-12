// Post-processing for the HD-2D diorama look + automatic quality tiers.
// EffectComposer: RenderPass -> UnrealBloomPass (HDR threshold: only emissive surfaces glow)
// -> OutputPass (ACES tone map + sRGB) -> DioramaPass (tilt-shift + vignette + grade).
// Quality is fully automatic: device-class guess, then FPS sampling steps down if < 50 FPS.
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

export const QUALITY_TIERS = {
  high: { id: "high", composer: true, bloom: true, dprCap: 2, shadowMap: 2048, grassFraction: 1, samples: 4, tiltShift: true, shafts: true },
  medium: { id: "medium", composer: true, bloom: true, dprCap: 1.5, shadowMap: 1024, grassFraction: 0.68, samples: 0, tiltShift: true, shafts: true },
  low: { id: "low", composer: false, bloom: false, dprCap: 1.25, shadowMap: 1024, grassFraction: 0.36, samples: 0, tiltShift: false, shafts: false }
};
const ORDER = ["high", "medium", "low"];

export function guessInitialTier() {
  if (typeof navigator === "undefined") return "medium";
  const touch = (navigator.maxTouchPoints || 0) > 1;
  const ua = navigator.userAgent || "";
  const mobile = /iPad|iPhone|Android|Mobile/i.test(ua) || (touch && /Macintosh/i.test(ua));
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile) return cores >= 6 ? "medium" : "low";
  return cores >= 4 ? "high" : "medium";
}

const DioramaShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1, 1) },
    uFocusY: { value: 0.5 },
    uBand: { value: 0.2 },
    uBlur: { value: 5.0 },
    uVignette: { value: 0.55 },
    uSaturation: { value: 1.1 },
    uLift: { value: new THREE.Vector3(0.012, 0.01, 0.022) },
    uGain: { value: new THREE.Vector3(1.03, 1.0, 0.96) },
    uTiltOn: { value: 1.0 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uFocusY;
    uniform float uBand;
    uniform float uBlur;
    uniform float uVignette;
    uniform float uSaturation;
    uniform vec3 uLift;
    uniform vec3 uGain;
    uniform float uTiltOn;
    varying vec2 vUv;
    void main() {
      float dist = abs(vUv.y - uFocusY);
      float amt = smoothstep(uBand, uBand + 0.3, dist) * uBlur * uTiltOn;
      vec3 col;
      if (amt < 0.05) {
        col = texture2D(tDiffuse, vUv).rgb;
      } else {
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 12; i++) {
          float fi = float(i);
          float r = sqrt((fi + 0.5) / 12.0);
          float a = fi * 2.39996;
          vec2 off = vec2(cos(a), sin(a)) * r * amt / uResolution;
          acc += texture2D(tDiffuse, vUv + off).rgb;
        }
        col = acc / 12.0;
      }
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSaturation);
      col = col * uGain + uLift * (1.0 - col);
      // subtle warm highlights / cool shadows split tone
      col += mix(vec3(-0.006, 0.0, 0.014), vec3(0.014, 0.006, -0.01), smoothstep(0.2, 0.8, l));
      vec2 q = (vUv - 0.5) * vec2(1.0, 1.15);
      col *= clamp(1.0 - dot(q, q) * uVignette, 0.0, 1.0);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }`
};

export class SafariPostFX {
  constructor({ renderer, scene, camera, initialTier = guessInitialTier(), onTierChanged = null }) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.onTierChanged = onTierChanged;
    this.width = 800;
    this.height = 450;
    this.tierId = initialTier;
    this.tier = QUALITY_TIERS[initialTier];
    this.composer = null;
    this.bloom = null;
    this.diorama = null;
    this.focusY = 0.5;
    this.band = 0.2;
    this.blur = 5.0;
    this.targetBand = 0.2;
    this.targetBlur = 5.0;

    // FPS monitor state
    this.sampleStart = 0;
    this.sampleFrames = 0;
    this.warmupUntil = 0;
    this.lockedOut = false;
    this._applyTier(true);
  }

  _buildComposer() {
    this._disposeComposer();
    const pr = this.renderer.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(Math.max(1, this.width * pr), Math.max(1, this.height * pr), {
      type: THREE.HalfFloatType,
      samples: this.tier.samples
    });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(this.width, this.height);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    if (this.tier.bloom) {
      // Threshold sits above sunlit albedo (~1.2 linear) so only HDR emissives (>=1.5) bloom.
      this.bloom = new UnrealBloomPass(new THREE.Vector2(this.width, this.height), 0.62, 0.45, 1.45);
      this.composer.addPass(this.bloom);
    }
    this.composer.addPass(new OutputPass());
    this.diorama = new ShaderPass(DioramaShader);
    this.diorama.uniforms.uTiltOn.value = this.tier.tiltShift ? 1 : 0;
    this.composer.addPass(this.diorama);
    this._syncDioramaRes();
  }

  _disposeComposer() {
    if (!this.composer) return;
    for (const p of this.composer.passes) p.dispose?.();
    this.composer.renderTarget1?.dispose();
    this.composer.renderTarget2?.dispose();
    this.composer = null;
    this.bloom = null;
    this.diorama = null;
  }

  _syncDioramaRes() {
    if (!this.diorama) return;
    const pr = this.renderer.getPixelRatio();
    this.diorama.uniforms.uResolution.value.set(this.width * pr, this.height * pr);
  }

  _applyTier(initial = false) {
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    this.renderer.setPixelRatio(Math.min(dpr, this.tier.dprCap, 2));
    this.renderer.setSize(this.width, this.height, false);
    if (this.tier.composer) this._buildComposer();
    else this._disposeComposer();
    this.warmupUntil = performance.now() + 1800;
    this.sampleStart = 0;
    this.sampleFrames = 0;
    if (!initial && this.onTierChanged) this.onTierChanged(this.tier);
  }

  stepDown() {
    const idx = ORDER.indexOf(this.tierId);
    if (idx >= ORDER.length - 1) {
      this.lockedOut = true;
      return false;
    }
    this.tierId = ORDER[idx + 1];
    this.tier = QUALITY_TIERS[this.tierId];
    this._applyTier(false);
    return true;
  }

  setSize(w, h) {
    this.width = w;
    this.height = h;
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w, h);
    }
    this._syncDioramaRes();
  }

  setBattleFocus(active, dramatic = false) {
    this.targetBand = active ? (dramatic ? 0.1 : 0.13) : 0.2;
    this.targetBlur = active ? (dramatic ? 7.5 : 6.5) : 5.0;
  }

  _monitor(now) {
    if (this.lockedOut || now < this.warmupUntil) return;
    if (document.hidden) {
      this.sampleStart = 0;
      return;
    }
    if (!this.sampleStart) {
      this.sampleStart = now;
      this.sampleFrames = 0;
      return;
    }
    this.sampleFrames += 1;
    const elapsed = now - this.sampleStart;
    if (elapsed >= 3000) {
      const fps = (this.sampleFrames * 1000) / elapsed;
      if (fps < 50) {
        this.stepDown();
      } else {
        this.lockedOut = true;
      }
    }
  }

  render(dt) {
    const now = performance.now();
    this._monitor(now);
    const k = 1 - Math.exp(-4 * dt);
    this.band += (this.targetBand - this.band) * k;
    this.blur += (this.targetBlur - this.blur) * k;
    if (this.composer) {
      if (this.diorama) {
        const pr = this.renderer.getPixelRatio();
        this.diorama.uniforms.uBand.value = this.band;
        this.diorama.uniforms.uBlur.value = this.blur * pr;
      }
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this._disposeComposer();
  }
}
