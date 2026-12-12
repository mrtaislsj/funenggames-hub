// Authentic GitHub Animated GIF Sprite Billboard in 3D Space
// Combines:
// 1. Native ImageDecoder frame-to-CanvasTexture playback (THREE.NearestFilter, tilted ~50 deg to match overhead camera)
// 2. Grounded 3D shadow disc + optional Epic / Apex / Shiny 3D rotating aura ring
// 3. Synchronized 3D-to-2D screen-projected pixelated <img> fallback layer so animated GIF frames NEVER freeze on iPad Safari or desktop!
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";
import { getPokemonSpriteUrls } from "./safari-roster.js";

const _decodedGifCache = new Map();

async function decodeGifFrames(url) {
  if (_decodedGifCache.has(url)) return _decodedGifCache.get(url);
  if (typeof window === "undefined" || typeof window.ImageDecoder === "undefined") {
    return null;
  }
  const job = (async () => {
    try {
      const res = await fetch(url, { mode: "cors" });
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      const decoder = new window.ImageDecoder({ data: buf, type: "image/gif" });
      await decoder.tracks.ready;
      const track = decoder.tracks.selectedTrack;
      const frameCount = Math.min(96, Math.max(1, track?.frameCount || 1));
      const frames = [];
      for (let i = 0; i < frameCount; i += 1) {
        const result = await decoder.decode({ frameIndex: i });
        const vf = result.image;
        const w = vf.displayWidth || vf.codedWidth || 96;
        const h = vf.displayHeight || vf.codedHeight || 96;
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const cctx = c.getContext("2d");
        cctx.imageSmoothingEnabled = false;
        cctx.drawImage(vf, 0, 0, w, h);
        // VideoFrame duration is in microseconds; default 80ms if absent/tiny
        const durMs = vf.duration ? Math.max(30, Math.round(vf.duration / 1000)) : 80;
        vf.close();
        frames.push({ canvas: c, durationMs: durMs, width: w, height: h });
      }
      decoder.close();
      return frames.length > 0 ? frames : null;
    } catch {
      return null;
    }
  })();

  _decodedGifCache.set(url, job);
  return job;
}

export class SafariGifBillboard {
  /**
   * @param {object} opts
   * @param {HTMLElement} opts.overlayLayer - Absolute container overlaid above the WebGL canvas for iPad Safari GIF fallback projection
   * @param {number} [opts.cameraTiltPitch] - Fixed ~50 deg overhead tilt match (radians)
   */
  constructor({ overlayLayer, cameraTiltPitch = -0.88 } = {}) {
    this.overlayLayer = overlayLayer || null;
    this.group = new THREE.Group();

    // Grounded soft pixel-disc shadow
    const shadowTex = this._makeRadialShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.3, 1.55);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.position.y = 0.03;
    this.group.add(this.shadowMesh);

    // Dramatic Epic / Apex / Shiny 3D Aura Ring on the ground
    const auraGeo = new THREE.RingGeometry(1.15, 1.62, 32);
    auraGeo.rotateX(-Math.PI / 2);
    this.auraMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.auraMesh = new THREE.Mesh(auraGeo, this.auraMat);
    this.auraMesh.position.y = 0.045;
    this.auraMesh.visible = false;
    this.group.add(this.auraMesh);

    // Offscreen canvas driving THREE.CanvasTexture with NearestFilter
    this.canvas = document.createElement("canvas");
    this.canvas.width = 128;
    this.canvas.height = 128;
    this.ctx = this.canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.NearestFilter;
    this.texture.generateMipmaps = false;
    this.texture.colorSpace = THREE.SRGBColorSpace;

    const spriteGeo = new THREE.PlaneGeometry(2.5, 2.5);
    // Anchor bottom of sprite plane near y=0 so feet rest right on the ground shadow!
    spriteGeo.translate(0, 1.22, 0);
    this.spriteMat = new THREE.MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide
    });
    this.spriteMesh = new THREE.Mesh(spriteGeo, this.spriteMat);
    // Tilt backward around X / face fixed overhead camera angle (~50 deg pitch looking NNW)
    this.cameraTiltPitch = cameraTiltPitch;
    this.group.add(this.spriteMesh);

    // Synchronized 3D-to-2D screen-projected <img> fallback element (guarantees live animated GIF on iPad Safari!)
    this.domImg = null;
    if (this.overlayLayer && typeof document !== "undefined") {
      this.domImg = document.createElement("img");
      this.domImg.className = "safari-projected-gif hidden";
      this.domImg.decoding = "async";
      this.domImg.alt = "";
      this.overlayLayer.appendChild(this.domImg);
    }

    this.frames = null;
    this.frameIdx = 0;
    this.frameElapsedMs = 0;
    this.useDomFallback = false;
    this.visible = false;
    this.group.visible = false;
    this.captureScale = 1;
    this.bobPhase = 0;
    this.activeToken = 0;
    this._projVec = new THREE.Vector3();
  }

  _makeRadialShadowTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, "rgba(6, 10, 22, 0.85)");
    grad.addColorStop(0.65, "rgba(6, 10, 22, 0.42)");
    grad.addColorStop(1, "rgba(6, 10, 22, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  async setPokemon({ dexId, isShiny = false, rarity = "common", worldScale = 1 } = {}) {
    this.activeToken += 1;
    const token = this.activeToken;
    const urls = getPokemonSpriteUrls(dexId, isShiny);

    this.frames = null;
    this.frameIdx = 0;
    this.frameElapsedMs = 0;
    this.captureScale = 1;
    this.worldScale = worldScale;
    this.visible = true;
    this.group.visible = true;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.texture.needsUpdate = true;

    // Configure dramatic 3D ground aura for Epic, Apex, or Shiny encounters
    if (isShiny || rarity === "apex" || rarity === "epic") {
      this.auraMesh.visible = true;
      this.auraMat.color.setHex(isShiny ? 0x38bdf8 : rarity === "apex" ? 0xd946ef : 0xfbbf24);
      this.auraMat.opacity = 0.72;
    } else {
      this.auraMesh.visible = false;
    }

    // Prime DOM <img> fallback immediately with animated GIF + static PNG fallback on error
    if (this.domImg) {
      this.domImg.onerror = () => {
        if (!this.domImg) return;
        this.domImg.onerror = null;
        this.domImg.src = urls.fallbackPngUrl;
      };
      this.domImg.src = urls.animUrl;
    }

    // Attempt WebCodecs ImageDecoder multi-frame CanvasTexture decoding
    const decoded = await decodeGifFrames(urls.animUrl);
    if (token !== this.activeToken) return;

    if (decoded && decoded.length > 0) {
      this.frames = decoded;
      this.useDomFallback = false;
      this.spriteMesh.visible = true;
      if (this.domImg) this.domImg.classList.add("hidden");
      this._blitFrame(0);
      return;
    }

    // Browser lacks ImageDecoder (e.g. older iPad Safari): use synchronized 3D-to-2D projected live <img> GIF
    // AND load static PNG into 3D plane underneath as depth backup!
    this.useDomFallback = Boolean(this.domImg);
    if (this.useDomFallback) {
      this.spriteMesh.visible = false;
      this.domImg.classList.remove("hidden");
    } else {
      this.spriteMesh.visible = true;
      this._loadStaticFallbackTexture(urls.staticUrl, urls.fallbackPngUrl, token);
    }
  }

  _loadStaticFallbackTexture(primaryUrl, secondaryUrl, token) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (token !== this.activeToken) return;
      this._drawImgCentered(img);
    };
    img.onerror = () => {
      if (token !== this.activeToken || secondaryUrl === primaryUrl) return;
      const fb = new Image();
      fb.crossOrigin = "anonymous";
      fb.onload = () => {
        if (token !== this.activeToken) return;
        this._drawImgCentered(fb);
      };
      fb.src = secondaryUrl;
    };
    img.src = primaryUrl;
  }

  _drawImgCentered(source) {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    this.ctx.clearRect(0, 0, cw, ch);
    this.ctx.imageSmoothingEnabled = false;
    const sw = source.width || 64;
    const sh = source.height || 64;
    const scale = Math.min((cw * 0.84) / sw, (ch * 0.84) / sh);
    const dw = Math.round(sw * scale);
    const dh = Math.round(sh * scale);
    const dx = Math.round((cw - dw) * 0.5);
    const dy = Math.round(ch - dh - 4);
    this.ctx.drawImage(source, dx, dy, dw, dh);
    this.texture.needsUpdate = true;
  }

  _blitFrame(idx) {
    if (!this.frames || !this.frames[idx]) return;
    this._drawImgCentered(this.frames[idx].canvas);
  }

  setCaptureShrink(scale) {
    this.captureScale = Math.max(0, Math.min(1.25, scale));
  }

  hide() {
    this.activeToken += 1;
    this.visible = false;
    this.group.visible = false;
    if (this.domImg) {
      this.domImg.classList.add("hidden");
    }
  }

  update(dtSec, camera, viewportW, viewportH) {
    if (!this.visible) return;
    this.bobPhase += dtSec * 3.2;

    // Face the fixed single-angle overhead camera cleanly without spinning wildly
    if (camera) {
      this.spriteMesh.quaternion.copy(camera.quaternion);
    }

    const s = (this.worldScale || 1) * this.captureScale;
    const hopY = Math.max(0, Math.sin(this.bobPhase)) * 0.09 * this.captureScale;
    this.spriteMesh.scale.set(s, s, s);
    this.spriteMesh.position.y = hopY;
    this.shadowMesh.scale.setScalar(Math.max(0.15, s * (1 - hopY * 0.35)));

    if (this.auraMesh.visible) {
      const pulse = 1 + Math.sin(this.bobPhase * 1.4) * 0.1;
      this.auraMesh.scale.set(pulse * this.captureScale, pulse * this.captureScale, 1);
      this.auraMat.opacity = (0.48 + Math.sin(this.bobPhase * 2.1) * 0.22) * Math.min(1, this.captureScale);
    }

    // Advance decoded GIF frames on 3D CanvasTexture
    if (this.frames && this.frames.length > 1 && !this.useDomFallback) {
      this.frameElapsedMs += dtSec * 1000;
      const curDur = this.frames[this.frameIdx]?.durationMs || 80;
      if (this.frameElapsedMs >= curDur) {
        this.frameElapsedMs = this.frameElapsedMs % curDur;
        this.frameIdx = (this.frameIdx + 1) % this.frames.length;
        this._blitFrame(this.frameIdx);
      }
    }

    // Update synchronized 3D-to-2D screen projection when DOM GIF layer is active
    if (this.useDomFallback && this.domImg && camera && viewportW > 0 && viewportH > 0) {
      if (this.captureScale <= 0.04) {
        this.domImg.classList.add("hidden");
      } else {
        this.domImg.classList.remove("hidden");
        this.group.getWorldPosition(this._projVec);
        const footVec = this._projVec.clone();
        const headVec = this._projVec.clone().add(new THREE.Vector3(0, 2.25 * s, 0));
        footVec.project(camera);
        headVec.project(camera);
        if (footVec.z > 1) {
          this.domImg.classList.add("hidden");
        } else {
          const sx = (footVec.x * 0.5 + 0.5) * viewportW;
          const syFoot = (-footVec.y * 0.5 + 0.5) * viewportH;
          const syHead = (-headVec.y * 0.5 + 0.5) * viewportH;
          const pxSize = Math.max(24, Math.min(240, Math.abs(syFoot - syHead) * 1.15));
          this.domImg.style.width = `${Math.round(pxSize)}px`;
          this.domImg.style.height = `${Math.round(pxSize)}px`;
          this.domImg.style.left = `${Math.round(sx)}px`;
          this.domImg.style.top = `${Math.round(syFoot - hopY * 26)}px`;
        }
      }
    }
  }

  dispose() {
    this.hide();
    if (this.domImg && this.domImg.parentNode) {
      this.domImg.parentNode.removeChild(this.domImg);
    }
    this.domImg = null;
    this.texture.dispose();
    this.spriteMat.dispose();
    this.auraMat.dispose();
  }
}
