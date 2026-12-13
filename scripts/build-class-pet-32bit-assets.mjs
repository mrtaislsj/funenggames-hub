/**
 * AAA 32-Bit Volumetric Pre-Rendered Sprite, Sheet, Costume & Item Generator
 * --------------------------------------------------------------------------
 * Pure Node ESM + zlib RGBA PNG encoder (zero external dependencies).
 * Uses a depth-buffered 2.5D/3D Constructive Solid Geometry + Normal-Mapped
 * Blinn-Phong / Subsurface / Rim-Light / Cavity-AO / 4x4 Bayer Dither + Sel-Out
 * pipeline to render crisp, jewel-like 32-bit sprites and 6-frame animation sheets.
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../public/hub/assets/pet");

// ---------------------------------------------------------------------------
// Minimal CRC32 + 32-bit RGBA PNG Encoder
// ---------------------------------------------------------------------------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePngRgba(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit per channel
  ihdr[9] = 6; // Truecolor with alpha (32-bit RGBA)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowOff = y * (stride + 1);
    raw[rowOff] = 0; // Filter 0
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, rowOff + 1);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
}

// ---------------------------------------------------------------------------
// Math & Color Helpers
// ---------------------------------------------------------------------------
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

// ---------------------------------------------------------------------------
// 32-Bit Volumetric G-Buffer Scene
// ---------------------------------------------------------------------------
class VolumetricCanvas {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    const n = w * h;
    this.z = new Float32Array(n).fill(-1e9);
    this.r = new Float32Array(n);
    this.g = new Float32Array(n);
    this.b = new Float32Array(n);
    this.a = new Float32Array(n);
    this.nx = new Float32Array(n);
    this.ny = new Float32Array(n);
    this.nz = new Float32Array(n);
    this.spec = new Float32Array(n);
    this.shininess = new Float32Array(n);
    this.rim = new Float32Array(n);
    this.emit = new Float32Array(n);
    this.subsurface = new Float32Array(n);
    this.partId = new Int16Array(n).fill(0);
    this.noOutline = new Uint8Array(n);
    // Additive glow buffer (rgba premultiplied-style)
    this.glowR = new Float32Array(n);
    this.glowG = new Float32Array(n);
    this.glowB = new Float32Array(n);
    this.glowA = new Float32Array(n);
    this.nextPart = 1;
  }

  newPart() {
    const id = this.nextPart;
    this.nextPart += 1;
    return id;
  }

  addGlow(cx, cy, radius, hexColor, strength = 0.55) {
    const [cr, cg, cb] = hexToRgb(hexColor);
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + radius));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / radius;
        if (d >= 1) continue;
        const falloff = Math.pow(1 - d, 2.2) * strength;
        const idx = y * this.w + x;
        this.glowR[idx] += cr * falloff;
        this.glowG[idx] += cg * falloff;
        this.glowB[idx] += cb * falloff;
        this.glowA[idx] = Math.min(1, this.glowA[idx] + falloff * 0.85);
      }
    }
  }

  writeSample(x, y, z, nx, ny, nz, mat) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return;
    const idx = y * this.w + x;
    const alpha = mat.alpha ?? 1;
    if (alpha < 0.99 && this.a[idx] > 0 && z > this.z[idx]) {
      // Translucent overlay blend (e.g. glass tumbler, jelly coat, visor)
      const [cr, cg, cb] = Array.isArray(mat.color) ? mat.color : hexToRgb(mat.color);
      this.r[idx] = lerp(this.r[idx], cr, alpha);
      this.g[idx] = lerp(this.g[idx], cg, alpha);
      this.b[idx] = lerp(this.b[idx], cb, alpha);
      this.a[idx] = Math.min(1, this.a[idx] + alpha * (1 - this.a[idx]));
      this.z[idx] = z;
      this.nx[idx] = nx;
      this.ny[idx] = ny;
      this.nz[idx] = nz;
      this.spec[idx] = Math.max(this.spec[idx], mat.spec ?? 0.65);
      this.shininess[idx] = mat.shininess ?? 36;
      this.rim[idx] = Math.max(this.rim[idx], mat.rim ?? 0.45);
      this.emit[idx] = lerp(this.emit[idx], mat.emit ?? 0, alpha);
      this.subsurface[idx] = Math.max(this.subsurface[idx], mat.subsurface ?? 0.3);
      if (mat.partId) this.partId[idx] = mat.partId;
      return;
    }
    if (z < this.z[idx]) return;
    const [cr, cg, cb] = Array.isArray(mat.color) ? mat.color : hexToRgb(mat.color);
    this.z[idx] = z;
    this.r[idx] = cr;
    this.g[idx] = cg;
    this.b[idx] = cb;
    this.a[idx] = Math.max(this.a[idx], alpha);
    this.nx[idx] = nx;
    this.ny[idx] = ny;
    this.nz[idx] = nz;
    this.spec[idx] = mat.spec ?? 0.28;
    this.shininess[idx] = mat.shininess ?? 20;
    this.rim[idx] = mat.rim ?? 0.25;
    this.emit[idx] = mat.emit ?? 0;
    this.subsurface[idx] = mat.subsurface ?? 0.12;
    this.partId[idx] = mat.partId ?? 1;
    this.noOutline[idx] = mat.noOutline ? 1 : 0;
  }

  ellipsoid(cx, cy, cz, rx, ry, rz, mat = {}, rot = 0) {
    const partId = mat.partId ?? this.newPart();
    const m = { ...mat, partId };
    const cosR = Math.cos(-rot);
    const sinR = Math.sin(-rot);
    const cosF = Math.cos(rot);
    const sinF = Math.sin(rot);
    const maxR = Math.max(rx, ry) + 2;
    const x0 = Math.max(0, Math.floor(cx - maxR));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + maxR));
    const y0 = Math.max(0, Math.floor(cy - maxR));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + maxR));

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const lx = dx * cosR - dy * sinR;
        const ly = dx * sinR + dy * cosR;
        const u = lx / rx;
        const v = ly / ry;
        const rr = u * u + v * v;
        if (rr > 1) continue;
        const w = Math.sqrt(1 - rr);
        const z = cz + w * rz;
        // Normal transformed back to screen space
        const lnx = u / rx;
        const lny = v / ry;
        const lnz = w / Math.max(1, rz * 0.65);
        const len = Math.hypot(lnx, lny, lnz) || 1;
        const snx = (lnx * cosF - lny * sinF) / len;
        const sny = (lnx * sinF + lny * cosF) / len;
        const snz = lnz / len;
        let pixelMat = m;
        if (typeof mat.shader === "function") {
          const custom = mat.shader(u, v, w, x, y);
          if (custom === null) continue;
          pixelMat = { ...m, ...custom };
        }
        this.writeSample(x, y, z, snx, sny, snz, pixelMat);
      }
    }
    return partId;
  }

  capsule(x0, y0, z0, r0, x1, y1, z1, r1, mat = {}) {
    const partId = mat.partId ?? this.newPart();
    const m = { ...mat, partId };
    const maxR = Math.max(r0, r1) + 2;
    const minX = Math.max(0, Math.floor(Math.min(x0, x1) - maxR));
    const maxX = Math.min(this.w - 1, Math.ceil(Math.max(x0, x1) + maxR));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1) - maxR));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(y0, y1) + maxR));
    const vx = x1 - x0;
    const vy = y1 - y0;
    const segLenSq = vx * vx + vy * vy || 1e-6;

    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const px = x + 0.5;
        const py = y + 0.5;
        const t = clamp(((px - x0) * vx + (py - y0) * vy) / segLenSq, 0, 1);
        const cx = x0 + vx * t;
        const cy = y0 + vy * t;
        const r = lerp(r0, r1, t);
        if (r <= 0.2) continue;
        const dx = px - cx;
        const dy = py - cy;
        const dSq = dx * dx + dy * dy;
        if (dSq > r * r) continue;
        const dz = Math.sqrt(r * r - dSq);
        const z = lerp(z0, z1, t) + dz;
        const nx = dx / r;
        const ny = dy / r;
        const nz = dz / r;
        let pixelMat = m;
        if (typeof mat.shader === "function") {
          const custom = mat.shader(t, dx / r, dy / r, dz / r);
          if (custom === null) continue;
          pixelMat = { ...m, ...custom };
        }
        this.writeSample(x, y, z, nx, ny, nz, pixelMat);
      }
    }
    return partId;
  }

  roundedBox(cx, cy, cz, hw, hh, depth, cornerR, mat = {}, rot = 0) {
    const partId = mat.partId ?? this.newPart();
    const m = { ...mat, partId };
    const cosR = Math.cos(-rot);
    const sinR = Math.sin(-rot);
    const cosF = Math.cos(rot);
    const sinF = Math.sin(rot);
    const bound = Math.hypot(hw, hh) + 3;
    const x0 = Math.max(0, Math.floor(cx - bound));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + bound));
    const y0 = Math.max(0, Math.floor(cy - bound));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + bound));

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const lx = dx * cosR - dy * sinR;
        const ly = dx * sinR + dy * cosR;
        const qx = Math.abs(lx) - (hw - cornerR);
        const qy = Math.abs(ly) - (hh - cornerR);
        const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - cornerR;
        if (outDist > 0) continue;
        // Bevel normal near edge
        const bevel = clamp(-outDist / Math.max(2, cornerR * 1.3), 0, 1);
        const w = Math.sqrt(1 - (1 - bevel) * (1 - bevel));
        const z = cz + w * depth;
        let lnx = 0;
        let lny = 0;
        if (bevel < 0.99) {
          const ex = Math.max(qx, 0) * Math.sign(lx);
          const ey = Math.max(qy, 0) * Math.sign(ly);
          const el = Math.hypot(ex, ey);
          if (el > 1e-4) {
            lnx = (ex / el) * (1 - bevel) * 0.85;
            lny = (ey / el) * (1 - bevel) * 0.85;
          } else {
            lnx = (lx / hw) * 0.22;
            lny = (ly / hh) * 0.22;
          }
        } else {
          lnx = (lx / hw) * 0.16;
          lny = (ly / hh) * 0.16;
        }
        const lnz = Math.sqrt(Math.max(0.05, 1 - lnx * lnx - lny * lny));
        const snx = lnx * cosF - lny * sinF;
        const sny = lnx * sinF + lny * cosF;
        let pixelMat = m;
        if (typeof mat.shader === "function") {
          const custom = mat.shader(lx / hw, ly / hh, bevel);
          if (custom === null) continue;
          pixelMat = { ...m, ...custom };
        }
        this.writeSample(x, y, z, snx, sny, lnz, pixelMat);
      }
    }
    return partId;
  }

  // Extruded 2D polygon with dome/pillow bevel relief
  polygon3D(points, cz, depth, bevelPx, mat = {}) {
    const partId = mat.partId ?? this.newPart();
    const m = { ...mat, partId };
    let minX = this.w;
    let maxX = 0;
    let minY = this.h;
    let maxY = 0;
    for (const [px, py] of points) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    minX = Math.max(0, Math.floor(minX - 1));
    maxX = Math.min(this.w - 1, Math.ceil(maxX + 1));
    minY = Math.max(0, Math.floor(minY - 1));
    maxY = Math.min(this.h - 1, Math.ceil(maxY + 1));

    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const px = x + 0.5;
        const py = y + 0.5;
        let inside = false;
        let minEdgeDist = 1e9;
        let nearNx = 0;
        let nearNy = 0;

        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
          const [xi, yi] = points[i];
          const [xj, yj] = points[j];
          if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi) {
            inside = !inside;
          }
          const vx = xi - xj;
          const vy = yi - yj;
          const lSq = vx * vx + vy * vy || 1e-6;
          const t = clamp(((px - xj) * vx + (py - yj) * vy) / lSq, 0, 1);
          const cx = xj + vx * t;
          const cy = yj + vy * t;
          const d = Math.hypot(px - cx, py - cy);
          if (d < minEdgeDist) {
            minEdgeDist = d;
            nearNx = cx - px;
            nearNy = cy - py;
          }
        }
        if (!inside) continue;
        const b = clamp(minEdgeDist / Math.max(1.5, bevelPx), 0, 1);
        const w = Math.sqrt(1 - (1 - b) * (1 - b));
        const nl = Math.hypot(nearNx, nearNy) || 1;
        const nx = (nearNx / nl) * (1 - b) * 0.85;
        const ny = (nearNy / nl) * (1 - b) * 0.85;
        const nz = Math.sqrt(Math.max(0.08, 1 - nx * nx - ny * ny));
        let pixelMat = m;
        if (typeof mat.shader === "function") {
          const custom = mat.shader(px, py, b);
          if (custom === null) continue;
          pixelMat = { ...m, ...custom };
        }
        this.writeSample(x, y, cz + w * depth, nx, ny, nz, pixelMat);
      }
    }
    return partId;
  }

  renderToRgba() {
    const out = new Uint8Array(this.w * this.h * 4);
    // Key light (warm top-left), Fill light (cool sky), Rim light
    const lx = -0.46;
    const ly = -0.62;
    const lz = 0.635;
    // Halfway vector with view (0, 0, 1)
    const hx = lx;
    const hy = ly;
    const hz = lz + 1.0;
    const hLen = Math.hypot(hx, hy, hz);
    const nhx = hx / hLen;
    const nhy = hy / hLen;
    const nhz = hz / hLen;

    // Pass 1: Lit surface shading + cavity AO + 4x4 Bayer dithering
    const litR = new Float32Array(this.w * this.h);
    const litG = new Float32Array(this.w * this.h);
    const litB = new Float32Array(this.w * this.h);
    const litA = new Float32Array(this.w * this.h);

    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        const idx = y * this.w + x;
        const a = this.a[idx];
        if (a <= 0.001) continue;

        const nx = this.nx[idx];
        const ny = this.ny[idx];
        const nz = this.nz[idx];

        // Screen-space part-seam Cavity Ambient Occlusion
        let seamDiffs = 0;
        let zOcclusion = 0;
        const myPart = this.partId[idx];
        const myZ = this.z[idx];
        const dirs = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1]
        ];
        for (const [ox, oy] of dirs) {
          const sx = x + ox;
          const sy = y + oy;
          if (sx < 0 || sx >= this.w || sy < 0 || sy >= this.h) continue;
          const sIdx = sy * this.w + sx;
          if (this.a[sIdx] > 0.1) {
            if (this.partId[sIdx] !== myPart) seamDiffs += 1;
            if (this.z[sIdx] > myZ + 2.5) zOcclusion += 1;
          }
        }
        const ao = 1 - Math.min(0.38, seamDiffs * 0.035 + zOcclusion * 0.045);

        const ndotl = nx * lx + ny * ly + nz * lz;
        const wrapDiff = clamp((ndotl + this.subsurface[idx]) / (1 + this.subsurface[idx]), 0, 1);
        // Quantized-smooth 32-bit cel+gradient hybrid ramp
        const smoothDiff = 0.28 + 0.78 * Math.pow(wrapDiff, 0.92);

        // Sky hemisphere vs warm floor bounce
        const skyT = clamp(-ny * 0.5 + 0.5, 0, 1);
        const ambR = lerp(1.06, 0.94, skyT);
        const ambG = lerp(0.95, 0.98, skyT);
        const ambB = lerp(0.92, 1.09, skyT);

        // Blinn-Phong Specular
        const ndoth = Math.max(0, nx * nhx + ny * nhy + nz * nhz);
        const specPow = Math.pow(ndoth, this.shininess[idx]) * this.spec[idx];

        // Grazing Fresnel Rim light
        const fresnel = Math.pow(clamp(1 - nz, 0, 1), 2.6) * this.rim[idx] * (0.4 + 0.6 * clamp(-ny + 0.4, 0, 1));

        // Hue-shift shadows slightly cooler/deeper violet-indigo for authentic 32-bit richness
        const shadowT = clamp(1 - wrapDiff, 0, 1);
        let cr = this.r[idx] * smoothDiff * ambR * ao;
        let cg = this.g[idx] * smoothDiff * ambG * ao;
        let cb = this.b[idx] * smoothDiff * ambB * ao;

        cr = lerp(cr, cr * 0.82 + 12, shadowT * 0.28);
        cg = lerp(cg, cg * 0.85 + 8, shadowT * 0.28);
        cb = lerp(cb, cb * 0.96 + 26, shadowT * 0.34);

        // Add specular & rim & emissive
        cr += specPow * 255 + fresnel * 175;
        cg += specPow * 250 + fresnel * 225;
        cb += specPow * 240 + fresnel * 255;

        const em = this.emit[idx];
        if (em > 0) {
          cr = lerp(cr, this.r[idx] * 1.18 + 38, em);
          cg = lerp(cg, this.g[idx] * 1.18 + 38, em);
          cb = lerp(cb, this.b[idx] * 1.18 + 38, em);
        }

        // Subtle 4x4 Bayer 32-bit dither (+/- 4.5 levels)
        const bayer = (BAYER_4X4[y & 3][x & 3] / 15 - 0.5) * 8.5;
        litR[idx] = clamp(cr + bayer, 0, 255);
        litG[idx] = clamp(cg + bayer, 0, 255);
        litB[idx] = clamp(cb + bayer, 0, 255);
        litA[idx] = a;
      }
    }

    // Pass 2: Crisp Sel-Out (Selective Hue-Matched Dark Silhouette & Crease Outlines) + Glow Composite
    for (let y = 0; y < this.h; y += 1) {
      for (let x = 0; x < this.w; x += 1) {
        const idx = y * this.w + x;
        const oOff = idx * 4;
        const a = litA[idx];

        if (a > 0.01) {
          // Check internal major depth cliff crease
          let isCrease = false;
          if (!this.noOutline[idx] && this.emit[idx] < 0.65) {
            const myZ = this.z[idx];
            const n4 = [
              [x - 1, y],
              [x + 1, y],
              [x, y - 1],
              [x, y + 1]
            ];
            for (const [nxp, nyp] of n4) {
              if (nxp < 0 || nxp >= this.w || nyp < 0 || nyp >= this.h) continue;
              const nIdx = nyp * this.w + nxp;
              if (litA[nIdx] > 0.5 && this.z[nIdx] - myZ > 11 && this.partId[nIdx] !== this.partId[idx]) {
                isCrease = true;
                break;
              }
            }
          }

          let fr = litR[idx];
          let fg = litG[idx];
          let fb = litB[idx];
          if (isCrease) {
            fr = fr * 0.42 + 8;
            fg = fg * 0.4 + 6;
            fb = fb * 0.52 + 18;
          }

          // Additive glow bloom on top
          fr = clamp(fr + this.glowR[idx] * 0.45, 0, 255);
          fg = clamp(fg + this.glowG[idx] * 0.45, 0, 255);
          fb = clamp(fb + this.glowB[idx] * 0.45, 0, 255);

          out[oOff] = Math.round(fr);
          out[oOff + 1] = Math.round(fg);
          out[oOff + 2] = Math.round(fb);
          out[oOff + 3] = Math.round(clamp(a * 255, 0, 255));
        } else {
          // Check 4-connected & diagonal neighbors for 1px Sel-Out silhouette outline
          let bestN = -1;
          let touch4 = false;
          const n4 = [
            [x - 1, y],
            [x + 1, y],
            [x, y - 1],
            [x, y + 1]
          ];
          for (const [nxp, nyp] of n4) {
            if (nxp < 0 || nxp >= this.w || nyp < 0 || nyp >= this.h) continue;
            const nIdx = nyp * this.w + nxp;
            if (litA[nIdx] > 0.55 && !this.noOutline[nIdx]) {
              touch4 = true;
              if (bestN < 0 || this.z[nIdx] > this.z[bestN]) bestN = nIdx;
            }
          }

          if (touch4 && bestN >= 0) {
            // Selective hue-matched outline (darker on bottom/right, slightly brighter on top-left)
            const shade = y < this.h * 0.45 ? 0.32 : 0.21;
            const or = clamp(litR[bestN] * shade + 10 + this.glowR[idx] * 0.35, 0, 255);
            const og = clamp(litG[bestN] * shade + 8 + this.glowG[idx] * 0.35, 0, 255);
            const ob = clamp(litB[bestN] * (shade + 0.07) + 22 + this.glowB[idx] * 0.35, 0, 255);
            out[oOff] = Math.round(or);
            out[oOff + 1] = Math.round(og);
            out[oOff + 2] = Math.round(ob);
            out[oOff + 3] = 248;
          } else if (this.glowA[idx] > 0.008) {
            // Soft 32-bit alpha glow halo around emissive parts
            const ga = clamp(this.glowA[idx], 0, 0.85);
            out[oOff] = Math.round(clamp(this.glowR[idx] / Math.max(0.18, ga), 0, 255));
            out[oOff + 1] = Math.round(clamp(this.glowG[idx] / Math.max(0.18, ga), 0, 255));
            out[oOff + 2] = Math.round(clamp(this.glowB[idx] / Math.max(0.18, ga), 0, 255));
            out[oOff + 3] = Math.round(ga * 255);
          }
        }
      }
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Shared Expressive 32-Bit Eye & Mouth Helper
// pose: 0=idleA, 1=idleB, 2=blink, 3=happy, 4=eat, 5=sleepy
// ---------------------------------------------------------------------------
function drawExpressiveEyesAndMouth(vc, {
  cx = 80,
  eyeY = 76,
  eyeSep = 17,
  eyeRx = 7.2,
  eyeRy = 8.4,
  zBase = 34,
  irisColor = "#0ea5e9",
  blushColor = "#fb7185",
  pose = 0,
  showMouth = true,
  mouthY = 91
}) {
  const sides = [-1, 1];
  for (const s of sides) {
    const ex = cx + s * eyeSep;
    // Rosy 32-bit cheek blush
    vc.ellipsoid(ex + s * 6.5, eyeY + 9.5, zBase - 1, 6.2, 3.6, 2.5, {
      color: blushColor,
      alpha: pose === 3 ? 0.78 : 0.48,
      emit: 0.25,
      noOutline: true
    });

    if (pose === 2) {
      // Cozy closed blink arc
      vc.capsule(ex - eyeRx * 0.85, eyeY + 1, zBase + 3, 2.1, ex + eyeRx * 0.85, eyeY + 1.5, zBase + 3, 2.1, {
        color: "#1e1b4b",
        spec: 0.2
      });
    } else if (pose === 3) {
      // Joyful happy ^ ^ arched crescent eyes!
      vc.capsule(ex - eyeRx * 0.85, eyeY + 2.5, zBase + 3, 2.2, ex, eyeY - 3.5, zBase + 3.5, 2.3, {
        color: "#1e1b4b",
        spec: 0.35
      });
      vc.capsule(ex, eyeY - 3.5, zBase + 3.5, 2.3, ex + eyeRx * 0.85, eyeY + 2.5, zBase + 3, 2.2, {
        color: "#1e1b4b",
        spec: 0.35
      });
    } else if (pose === 5) {
      // Half-lidded sleepy eyes
      vc.ellipsoid(ex, eyeY + 1, zBase + 2, eyeRx * 0.9, eyeRy * 0.65, 4, {
        color: "#0f172a",
        spec: 0.6,
        shininess: 40
      });
      vc.ellipsoid(ex, eyeY - 2.2, zBase + 4.5, eyeRx * 1.02, eyeRy * 0.52, 3.5, {
        color: "#cbd5e1",
        spec: 0.2
      });
    } else {
      // Glossy 32-bit liquid-gem eyes with iris gradient & dual specular catchlights
      const [ir, ig, ib] = hexToRgb(irisColor);
      vc.ellipsoid(ex, eyeY, zBase + 2.5, eyeRx, eyeRy, 5.5, {
        color: "#0f172a",
        spec: 0.95,
        shininess: 56,
        shader(u, v) {
          // Lower iris crescent glow
          if (v > 0.08 && u * u + v * v < 0.72) {
            const t = clamp((v - 0.08) / 0.75, 0, 1);
            return {
              color: [lerp(15, ir, t), lerp(23, ig, t), lerp(42, ib, t)],
              emit: t * 0.45
            };
          }
          return {};
        }
      });
      // Primary top-left starlight catchlight
      vc.ellipsoid(ex - eyeRx * 0.34, eyeY - eyeRy * 0.34, zBase + 8.5, eyeRx * 0.34, eyeRy * 0.32, 2, {
        color: "#ffffff",
        emit: 0.95,
        noOutline: true
      });
      // Secondary bottom-right pin catchlight
      vc.ellipsoid(ex + eyeRx * 0.32, eyeY + eyeRy * 0.32, zBase + 8.2, eyeRx * 0.17, eyeRy * 0.17, 1.5, {
        color: "#e0f2fe",
        emit: 0.85,
        noOutline: true
      });
    }
  }

  if (!showMouth) return;
  if (pose === 4) {
    // Open happy eating chomp mouth with cute pink tongue!
    vc.ellipsoid(cx, mouthY + 1, zBase + 2.5, 7.5, 6.8, 3, {
      color: "#881337",
      spec: 0.15
    });
    vc.ellipsoid(cx, mouthY + 4.2, zBase + 3.8, 5.2, 3.3, 2.5, {
      color: "#fb7185",
      emit: 0.25,
      noOutline: true
    });
  } else if (pose === 3) {
    // Big cheerful open smile
    vc.ellipsoid(cx, mouthY, zBase + 2.5, 6.4, 4.5, 2.5, {
      color: "#9f1239",
      shader(u, v) {
        if (v < -0.15) return null;
        return {};
      }
    });
    vc.ellipsoid(cx, mouthY + 2.2, zBase + 3.4, 4.2, 2.2, 2, {
      color: "#fda4af",
      emit: 0.2,
      noOutline: true
    });
  } else if (pose === 5) {
    // Tiny sleepy 'o' yawn mouth
    vc.ellipsoid(cx, mouthY + 1, zBase + 2.5, 3.0, 3.4, 2, {
      color: "#4c1d95"
    });
  } else {
    // Cute cat/mascot 'w' smile
    vc.capsule(cx - 5.2, mouthY - 0.5, zBase + 2.8, 1.4, cx - 1.5, mouthY + 1.8, zBase + 3, 1.4, {
      color: "#312e81"
    });
    vc.capsule(cx - 1.5, mouthY + 1.8, zBase + 3, 1.4, cx + 1.5, mouthY + 0.2, zBase + 3, 1.3, {
      color: "#312e81"
    });
    vc.capsule(cx + 1.5, mouthY + 0.2, zBase + 3, 1.3, cx + 5.2, mouthY - 0.5, zBase + 2.8, 1.4, {
      color: "#312e81"
    });
  }
}

// ===========================================================================
// STAGE 1: MYSTERY EGG (Pearlescent Dragon-Rune Sanctuary Egg in Golden Nest)
// ===========================================================================
function renderStage1EggFrame(pose = 0) {
  const vc = new VolumetricCanvas(160, 160);
  const rock = pose === 1 ? 0.055 : pose === 3 ? -0.075 : pose === 4 ? 0.08 : 0;
  const runeGlow = pose === 3 ? 0.95 : pose === 1 ? 0.8 : pose === 5 ? 0.35 : 0.62;

  // Soft radiant aura behind the egg
  vc.addGlow(80, 84, 54, pose === 3 ? "#fde047" : "#38bdf8", pose === 3 ? 0.55 : 0.35);

  // Velvet moss leaves beneath the braided golden nest
  const leaves = [
    [-28, 125, -0.38],
    [28, 125, 0.38],
    [-16, 130, -0.18],
    [16, 130, 0.18]
  ];
  for (const [dx, ly, rot] of leaves) {
    vc.ellipsoid(80 + dx, ly, -8, 16, 7.5, 5, {
      color: "#16a34a",
      spec: 0.35,
      rim: 0.35
    }, rot);
  }

  // Braided golden-wheat straw nest ring (back & front woven bolsters)
  vc.ellipsoid(80, 118, -4, 44, 15, 14, {
    color: "#d97706",
    spec: 0.32,
    shader(u, v) {
      const weave = Math.sin((u * 11 + v * 6) * Math.PI);
      return {
        color: weave > 0 ? "#f59e0b" : "#b45309"
      };
    }
  });

  // Main Sculpted Egg Shell (tapered ovoid via shader-warped ellipsoid)
  const eggCy = pose === 3 ? 78 : 82;
  vc.ellipsoid(80, eggCy, 14, 34, 43, 32, {
    color: "#fef9c3",
    spec: 0.72,
    shininess: 42,
    subsurface: 0.35,
    rim: 0.52,
    shader(u, v) {
      // Taper top like a real egg!
      const taper = 1 - Math.max(0, -v) * 0.22 - Math.min(0, -v) * 0.06;
      const tu = u / taper;
      if (tu * tu + v * v > 1) return null;

      // Ornate royal band & glowing starlight runes
      const wave = Math.sin(tu * Math.PI * 3) * 0.08;
      const distBand = Math.abs(v - (0.08 + wave));
      const upperCrown = v < -0.52;
      const lowerBase = v > 0.58;

      if (distBand < 0.095) {
        return {
          color: pose === 3 ? "#fde047" : "#38bdf8",
          emit: runeGlow,
          spec: 0.9
        };
      }
      if (distBand < 0.145) {
        return {
          color: "#f59e0b",
          spec: 0.85,
          shininess: 48
        };
      }
      // Diamond rune medallions around equator
      const d1 = Math.abs(tu - -0.45) + Math.abs(v - -0.22);
      const d2 = Math.abs(tu - 0.0) + Math.abs(v - -0.28);
      const d3 = Math.abs(tu - 0.45) + Math.abs(v - -0.22);
      if (d1 < 0.14 || d2 < 0.16 || d3 < 0.14) {
        return {
          color: pose === 3 ? "#f472b6" : "#67e8f9",
          emit: runeGlow,
          spec: 0.95
        };
      }
      if (upperCrown) {
        return { color: "#c084fc", spec: 0.75 };
      }
      if (lowerBase) {
        return { color: "#fed7aa" };
      }
      return { color: "#fffbeb" };
    }
  }, rock);

  // Center faceted star-gem set into egg shell front
  vc.ellipsoid(80 + rock * 18, eggCy - 10, 47, 6.5, 8.5, 5, {
    color: pose === 3 ? "#fde047" : "#22d3ee",
    emit: 0.78,
    spec: 0.98,
    shininess: 64
  }, rock);

  // Front woven golden nest rim cradling the bottom of the egg
  const nestFrontPart = vc.newPart();
  for (let i = -4; i <= 4; i += 1) {
    const ang = (i / 4.5) * 1.15;
    const nx = 80 + Math.sin(ang) * 34;
    const ny = 115 + Math.cos(ang) * 10;
    vc.ellipsoid(nx, ny, 34 + Math.cos(ang) * 8, 9.5, 6.2, 8, {
      color: i % 2 === 0 ? "#fbbf24" : "#d97706",
      spec: 0.38,
      partId: nestFrontPart
    }, ang * 0.45);
  }

  // Cute glowing star-motes when happy or eating
  if (pose === 3 || pose === 4) {
    const stars = [
      [34, 52, "#fde047"],
      [126, 48, "#38bdf8"],
      [42, 92, "#f472b6"],
      [120, 88, "#4ade80"]
    ];
    for (const [sx, sy, col] of stars) {
      vc.addGlow(sx, sy, 10, col, 0.7);
      vc.ellipsoid(sx, sy, 50, 3.2, 3.2, 3, { color: "#ffffff", emit: 0.95, noOutline: true });
    }
  }

  return vc.renderToRgba();
}

// ===========================================================================
// STAGE 2: BABY BLOB (Translucent 32-Bit Sakura-Aqua Mochi Slime Mascot)
// ===========================================================================
function renderStage2BlobFrame(pose = 0) {
  const vc = new VolumetricCanvas(160, 160);
  const squishX = pose === 1 ? 1.05 : pose === 3 ? 0.95 : pose === 4 ? 1.07 : pose === 5 ? 1.09 : 1.0;
  const squishY = pose === 1 ? 0.95 : pose === 3 ? 1.06 : pose === 4 ? 0.95 : pose === 5 ? 0.91 : 1.0;
  const bodyCy = pose === 3 ? 90 : pose === 5 ? 99 : 95;

  vc.addGlow(80, bodyCy, 56, "#f472b6", 0.32);

  // Cute little translucent feet nubbins
  vc.ellipsoid(61, 130, 12, 12, 6.5, 9, { color: "#f472b6", subsurface: 0.45, spec: 0.65 }, -0.15);
  vc.ellipsoid(99, 130, 12, 12, 6.5, 9, { color: "#f472b6", subsurface: 0.45, spec: 0.65 }, 0.15);

  // Inner suspended starlight jelly bubbles (drawn before translucent outer coat? Or embedded via shader!)
  const bodyPart = vc.newPart();
  vc.ellipsoid(80, bodyCy, 16, 43 * squishX, 38 * squishY, 36, {
    partId: bodyPart,
    color: "#fbcfe8",
    spec: 0.88,
    shininess: 52,
    subsurface: 0.55,
    rim: 0.62,
    shader(u, v) {
      // Mochi dome shape (flatter cozy base, plump rounded top)
      const domeU = u / (1 + v * 0.16);
      if (domeU * domeU + v * v > 1) return null;
      // Smooth sakura-to-aqua-cream vertical 32-bit gradient + internal suspended star bubbles!
      const b1 = Math.hypot(domeU + 0.45, v - 0.25);
      const b2 = Math.hypot(domeU - 0.48, v - 0.2);
      const b3 = Math.hypot(domeU - 0.35, v + 0.38);
      if (b1 < 0.1 || b2 < 0.08 || b3 < 0.07) {
        return { color: "#fef08a", emit: 0.65 };
      }
      const t = clamp((v + 0.85) / 1.75, 0, 1);
      return {
        color: [
          lerp(125, 249, t), // sky-aqua crown -> warm sakura pink base!
          lerp(211, 168, t),
          lerp(252, 212, t)
        ]
      };
    }
  });

  // Glossy jelly highlight crescent on upper-left brow
  vc.ellipsoid(62, bodyCy - 20 * squishY, 48, 10, 5.2, 3, {
    color: "#ffffff",
    alpha: 0.72,
    emit: 0.8,
    noOutline: true
  }, -0.48);

  // Bouncy Dewdrop Crown Antenna on top of head!
  const antSwing = pose === 1 ? 6 : pose === 3 ? -5 : pose === 5 ? 10 : 0;
  vc.capsule(80, bodyCy - 34 * squishY, 18, 5.2, 82 + antSwing, bodyCy - 51 * squishY, 20, 3.2, {
    color: "#38bdf8",
    subsurface: 0.5,
    spec: 0.8
  });
  vc.ellipsoid(84 + antSwing * 1.25, bodyCy - 54 * squishY, 22, 7.5, 7.5, 7.5, {
    color: "#fde047",
    emit: 0.55,
    spec: 0.9,
    shininess: 56
  });
  vc.addGlow(84 + antSwing * 1.25, bodyCy - 54 * squishY, 14, "#fde047", 0.55);

  // Stubby waving mochi arms!
  const armUp = pose === 3 ? -16 : pose === 1 ? -5 : pose === 4 ? -10 : 4;
  vc.capsule(43 * squishX + (1 - squishX) * 80, bodyCy + 2, 22, 8.5, 27, bodyCy + armUp, 26, 7.2, {
    color: "#f9a8d4",
    subsurface: 0.5,
    spec: 0.75
  });
  vc.capsule(160 - (43 * squishX + (1 - squishX) * 80), bodyCy + 2, 22, 8.5, 133, bodyCy + armUp, 26, 7.2, {
    color: "#f9a8d4",
    subsurface: 0.5,
    spec: 0.75
  });

  // Expressive 32-bit eyes & mouth
  drawExpressiveEyesAndMouth(vc, {
    cx: 80,
    eyeY: bodyCy - 3,
    eyeSep: 16.5,
    eyeRx: 7.4,
    eyeRy: 8.6,
    zBase: 48,
    irisColor: "#38bdf8",
    blushColor: "#fb7185",
    pose,
    mouthY: bodyCy + 10
  });

  return vc.renderToRgba();
}

// ===========================================================================
// STAGE 3: SPROUT KNIGHT (Emerald Acorn-Helm Paladin + #2 Golden Pencil Sword)
// ===========================================================================
function renderStage3SproutKnightFrame(pose = 0) {
  const vc = new VolumetricCanvas(160, 160);
  const bob = pose === 1 ? -2 : pose === 3 ? -6 : pose === 5 ? 3 : 0;
  const swordRot = pose === 3 ? -0.35 : pose === 1 ? -0.72 : pose === 4 ? -0.9 : -0.62;

  vc.addGlow(80, 88 + bob, 56, "#4ade80", 0.28);

  // Flowing Crimson Paladin Cape behind Knight
  const capeWave = pose === 1 ? 6 : pose === 3 ? -7 : 0;
  vc.polygon3D(
    [
      [54, 78 + bob],
      [106, 78 + bob],
      [122 + capeWave, 134 + bob],
      [80 + capeWave * 0.5, 139 + bob],
      [38 + capeWave * 0.3, 133 + bob]
    ],
    -14,
    12,
    8,
    {
      color: "#dc2626",
      spec: 0.28,
      rim: 0.38,
      shader(px, py) {
        if (py > 128 + bob) return { color: "#fbbf24", spec: 0.75 }; // Gold trim hem
        return {};
      }
    }
  );

  // Armored Knight Boots
  vc.ellipsoid(65, 136, 10, 11, 7.5, 10, { color: "#78350f", spec: 0.45 }, -0.1);
  vc.ellipsoid(95, 136, 10, 11, 7.5, 10, { color: "#78350f", spec: 0.45 }, 0.1);
  vc.ellipsoid(65, 133, 14, 9, 4, 6, { color: "#fbbf24", spec: 0.8 }, -0.1);
  vc.ellipsoid(95, 133, 14, 9, 4, 6, { color: "#fbbf24", spec: 0.8 }, 0.1);

  // Chibi Tunic & Emerald Breastplate Torso
  vc.ellipsoid(80, 112 + bob, 14, 25, 22, 22, {
    color: "#15803d",
    spec: 0.55,
    shininess: 32,
    shader(u, v) {
      // Gold belt & buckle
      if (Math.abs(v - 0.32) < 0.14) {
        if (Math.abs(u) < 0.24) return { color: "#fde047", spec: 0.95 };
        return { color: "#92400e", spec: 0.4 };
      }
      // Silver-steel chest cuirass upper
      if (v < 0.22 && Math.abs(u) < 0.72) {
        return { color: "#cbd5e1", spec: 0.88, shininess: 48 };
      }
      return {};
    }
  });

  // Head / Cream Chibi Face
  const headY = 74 + bob;
  vc.ellipsoid(80, headY + 3, 20, 29, 25, 26, {
    color: "#fef3c7",
    subsurface: 0.35,
    spec: 0.3
  });

  // Enameled Forest-Emerald Knight Helmet Dome + Gold Visor Rim!
  vc.ellipsoid(80, headY - 6, 23, 32.5, 23, 29, {
    color: "#16a34a",
    spec: 0.78,
    shininess: 44,
    rim: 0.48,
    shader(u, v) {
      // Curved open face arch cutout at bottom
      const arch = 0.32 - (1 - u * u) * 0.34;
      if (v > arch + 0.16) return null;
      if (v > arch) {
        return { color: "#fbbf24", spec: 0.92, shininess: 56 }; // Gleaming gold visor brow trim!
      }
      // Vertical gold knight crest ridge
      if (Math.abs(u) < 0.09) {
        return { color: "#f59e0b", spec: 0.9 };
      }
      return {};
    }
  });

  // Helmet cheek-guards
  vc.ellipsoid(51, headY + 5, 25, 7, 12, 10, { color: "#15803d", spec: 0.7 }, 0.2);
  vc.ellipsoid(109, headY + 5, 25, 7, 12, 10, { color: "#15803d", spec: 0.7 }, -0.2);

  // Twin Lush Sprout Leaves growing from top of Knight Helm!
  const leafSway = pose === 1 ? 0.14 : pose === 3 ? -0.12 : 0;
  vc.capsule(80, headY - 27, 22, 3.2, 80, headY - 39, 22, 2.4, { color: "#22c55e", spec: 0.5 });
  vc.ellipsoid(67, headY - 41, 23, 13, 6.5, 5, {
    color: "#4ade80",
    spec: 0.55,
    subsurface: 0.4,
    shader(u, v) {
      if (Math.abs(v) < 0.14) return { color: "#bbf7d0" }; // Leaf midrib vein
      return {};
    }
  }, -0.32 + leafSway);
  vc.ellipsoid(93, headY - 42, 23, 13.5, 6.5, 5, {
    color: "#22c55e",
    spec: 0.55,
    subsurface: 0.4,
    shader(u, v) {
      if (Math.abs(v) < 0.14) return { color: "#bbf7d0" };
      return {};
    }
  }, 0.34 + leafSway);

  // Expressive Knight Eyes & Smile
  drawExpressiveEyesAndMouth(vc, {
    cx: 80,
    eyeY: headY + 6,
    eyeSep: 14,
    eyeRx: 6.2,
    eyeRy: 7.4,
    zBase: 44,
    irisColor: "#10b981",
    blushColor: "#fb7185",
    pose,
    mouthY: headY + 17
  });

  // Left Arm + Oak & Gold Acorn Buckler Shield!
  vc.ellipsoid(44, 108 + bob, 32, 16, 18, 10, {
    color: "#b45309",
    spec: 0.55,
    shader(u, v) {
      const r = Math.hypot(u, v);
      if (r > 0.78) return { color: "#fbbf24", spec: 0.92, shininess: 52 }; // Gold shield rim
      if (Math.abs(u) < 0.14 || Math.abs(v) < 0.14) return { color: "#fde047", spec: 0.85 }; // Paladin cross
      return {};
    }
  }, 0.15);

  // Right Arm + Trusty #2 Golden Wooden Pencil Sword!
  const handX = 114;
  const handY = (pose === 3 ? 96 : 106) + bob;
  const dirX = Math.cos(swordRot);
  const dirY = Math.sin(swordRot);

  // Pink Eraser Pommel
  vc.capsule(
    handX - dirX * 13,
    handY - dirY * 13,
    30,
    5.4,
    handX - dirX * 6,
    handY - dirY * 6,
    31,
    5.4,
    { color: "#f472b6", spec: 0.45 }
  );
  // Silver Ferrule Ring
  vc.capsule(
    handX - dirX * 6,
    handY - dirY * 6,
    32,
    5.6,
    handX + dirX * 2,
    handY + dirY * 2,
    32,
    5.6,
    { color: "#e2e8f0", spec: 0.92, shininess: 56 }
  );
  // Crossguard Hilt
  vc.capsule(
    handX + dirX * 4 - dirY * 11,
    handY + dirY * 4 + dirX * 11,
    34,
    3.5,
    handX + dirX * 4 + dirY * 11,
    handY + dirY * 4 - dirX * 11,
    34,
    3.5,
    { color: "#fbbf24", spec: 0.9 }
  );
  // Hexagonal Yellow #2 Pencil Blade Shaft
  vc.capsule(
    handX + dirX * 5,
    handY + dirY * 5,
    33,
    5.2,
    handX + dirX * 36,
    handY + dirY * 36,
    35,
    4.8,
    {
      color: "#facc15",
      spec: 0.65,
      shader(_t, nx) {
        if (nx < -0.32) return { color: "#fde047" };
        if (nx > 0.32) return { color: "#ca8a04" };
        return {};
      }
    }
  );
  // Sharpened Cedar Cone + Dark Graphite Sword Point!
  vc.capsule(
    handX + dirX * 36,
    handY + dirY * 36,
    35,
    4.7,
    handX + dirX * 48,
    handY + dirY * 48,
    36,
    1.2,
    {
      color: "#fed7aa",
      spec: 0.35,
      shader(t) {
        if (t > 0.58) return { color: "#1e293b", spec: 0.85 }; // Graphite lead tip!
        return {};
      }
    }
  );
  // Knight Gauntlet gripping the sword
  vc.ellipsoid(handX, handY, 36, 7.5, 7, 7, { color: "#16a34a", spec: 0.7 });

  return vc.renderToRgba();
}

// ===========================================================================
// STAGE 4: ROBO-DRAGON (Titanium-Cyan Mecha-Wyvern with LED Visor & Plasma Wings)
// ===========================================================================
function renderStage4RoboDragonFrame(pose = 0) {
  const vc = new VolumetricCanvas(160, 160);
  const hover = pose === 1 ? -4 : pose === 3 ? -8 : pose === 5 ? 5 : 0;
  const wingFlap = pose === 1 ? -12 : pose === 3 ? -18 : pose === 5 ? 10 : 0;

  vc.addGlow(80, 88 + hover, 62, "#22d3ee", pose === 3 ? 0.48 : 0.32);

  // Articulated Twin Cyber-Booster Wings (Left & Right)
  for (const s of [-1, 1]) {
    const shX = 80 + s * 22;
    const shY = 92 + hover;
    const tipX = 80 + s * 66;
    const tipY = 58 + hover + wingFlap;
    const lowX = 80 + s * 56;
    const lowY = 104 + hover + wingFlap * 0.6;

    // Translucent holographic cyan plasma wing membrane
    vc.addGlow((shX + tipX) * 0.5, (shY + lowY) * 0.5, 26, "#06b6d4", 0.38);
    vc.polygon3D(
      [
        [shX, shY - 4],
        [tipX, tipY + 6],
        [lowX, lowY],
        [shX + s * 6, shY + 14]
      ],
      -10,
      7,
      4,
      {
        color: pose === 3 ? "#fde047" : "#22d3ee",
        emit: 0.72,
        spec: 0.85
      }
    );
    // Brushed Titanium Wing Spar Armature
    vc.capsule(shX, shY - 5, -4, 5.2, tipX, tipY, -2, 3.4, {
      color: "#38bdf8",
      spec: 0.9,
      shininess: 52
    });
    // Wing shoulder thruster pod
    vc.ellipsoid(shX + s * 8, shY - 4, 2, 7.5, 7.5, 8, {
      color: "#e2e8f0",
      spec: 0.92,
      shininess: 56
    });
  }

  // Segmented Mecha Tail curving out to the right-back
  const tailWag = pose === 1 ? -5 : pose === 3 ? -10 : 0;
  const tailPts = [
    [98, 122 + hover, 6, 8.5],
    [114, 126 + hover + tailWag * 0.4, 4, 7.0],
    [129, 121 + hover + tailWag * 0.8, 2, 5.5],
    [141, 111 + hover + tailWag * 1.2, 0, 4.2]
  ];
  for (let i = 0; i < tailPts.length - 1; i += 1) {
    const a = tailPts[i];
    const b = tailPts[i + 1];
    vc.capsule(a[0], a[1], a[2], a[3], b[0], b[1], b[2], b[3], {
      color: i % 2 === 0 ? "#0284c7" : "#e2e8f0",
      spec: 0.85,
      shininess: 48
    });
  }
  // Glowing cyan plasma tail blade fin!
  vc.ellipsoid(145, 106 + hover + tailWag * 1.3, 2, 8.5, 5, 4, {
    color: "#22d3ee",
    emit: 0.85,
    spec: 0.9
  }, -0.6);

  // Mecha Dragon Clawed Feet (hovering with thruster glow underneath!)
  for (const s of [-1, 1]) {
    const fx = 80 + s * 18;
    const fy = 132 + hover;
    vc.addGlow(fx, fy + 8, 14, "#38bdf8", 0.55);
    vc.ellipsoid(fx, fy, 14, 10.5, 7.5, 10, {
      color: "#cbd5e1",
      spec: 0.9,
      shininess: 52
    });
    vc.ellipsoid(fx, fy + 5, 12, 6, 3.5, 4, {
      color: "#22d3ee",
      emit: 0.9,
      noOutline: true
    });
  }

  // Armored Chassis Torso + Glowing Arc-Reactor Grammar Core!
  vc.ellipsoid(80, 107 + hover, 16, 25, 24, 24, {
    color: "#0284c7",
    spec: 0.88,
    shininess: 52,
    rim: 0.55,
    shader(u, v) {
      // Pearl-titanium belly plate ribs
      if (Math.abs(u) < 0.54 && v > -0.15) {
        const rib = Math.sin(v * 18);
        return { color: rib > 0.65 ? "#64748b" : "#f1f5f9", spec: 0.9 };
      }
      return {};
    }
  });
  // Glowing Arc-Reactor Core in Chest
  vc.addGlow(80, 103 + hover, 18, "#22d3ee", 0.65);
  vc.ellipsoid(80, 103 + hover, 40, 8.5, 8.5, 5, {
    color: "#facc15",
    spec: 0.95,
    shader(u, v) {
      if (u * u + v * v < 0.52) {
        return { color: pose === 3 ? "#fde047" : "#67e8f9", emit: 0.95 };
      }
      return {};
    }
  });

  // Posable Mecha Arms with Claws
  const armLift = pose === 3 ? -12 : pose === 4 ? -7 : 0;
  for (const s of [-1, 1]) {
    vc.capsule(80 + s * 22, 99 + hover, 22, 6.5, 80 + s * 36, 106 + hover + armLift, 28, 5.8, {
      color: "#e2e8f0",
      spec: 0.9,
      shininess: 50
    });
    vc.ellipsoid(80 + s * 38, 107 + hover + armLift, 30, 6.5, 6, 6.5, {
      color: "#0284c7",
      spec: 0.88
    });
  }

  // Sleek Cyber-Wyvern Helmeted Head + Golden Crest Horns + Ear Fins!
  const headY = 67 + hover;
  // Swept Golden Dragon Horns
  for (const s of [-1, 1]) {
    vc.capsule(80 + s * 14, headY - 16, 18, 5.6, 80 + s * 30, headY - 36, 12, 2.0, {
      color: "#fbbf24",
      spec: 0.95,
      shininess: 60
    });
    // Side ear sensor fins
    vc.ellipsoid(80 + s * 30, headY + 1, 20, 7.5, 5, 5, {
      color: "#38bdf8",
      emit: 0.45,
      spec: 0.85
    }, s * -0.35);
  }
  // Center forehead plasma crest blade
  vc.polygon3D(
    [
      [76, headY - 18],
      [80, headY - 38],
      [84, headY - 18]
    ],
    26,
    5,
    2.5,
    { color: "#22d3ee", emit: 0.8, spec: 0.95 }
  );

  // Main Head Cowl (Cobalt & Pearl Titanium)
  vc.ellipsoid(80, headY, 22, 29, 24, 27, {
    color: "#0369a1",
    spec: 0.9,
    shininess: 54,
    rim: 0.55,
    shader(u, v) {
      if (v < -0.3 && Math.abs(u) < 0.45) return { color: "#f8fafc", spec: 0.95 };
      return {};
    }
  });

  // Curved Black-Glass CRT LED Visor Screen!
  vc.roundedBox(80, headY + 2, 46, 22, 11.5, 6, 6, {
    color: "#020617",
    spec: 0.98,
    shininess: 68
  });

  // Glowing Cyan LED Visor Eyes inside the glass screen!
  const eyeCol = pose === 3 ? "#fde047" : pose === 5 ? "#38bdf8" : "#22d3ee";
  for (const s of [-1, 1]) {
    const ex = 80 + s * 10.5;
    const ey = headY + 2;
    if (pose === 2) {
      vc.capsule(ex - 5, ey, 53, 1.6, ex + 5, ey, 53, 1.6, { color: eyeCol, emit: 0.98, noOutline: true });
    } else if (pose === 3) {
      vc.capsule(ex - 4.5, ey + 2, 53, 1.8, ex, ey - 3, 53, 1.8, { color: eyeCol, emit: 0.98, noOutline: true });
      vc.capsule(ex, ey - 3, 53, 1.8, ex + 4.5, ey + 2, 53, 1.8, { color: eyeCol, emit: 0.98, noOutline: true });
    } else if (pose === 5) {
      vc.capsule(ex - 4.5, ey + 1.5, 53, 1.5, ex + 4.5, ey + 2.2, 53, 1.5, { color: "#64748b", emit: 0.7, noOutline: true });
    } else {
      vc.ellipsoid(ex, ey, 53, 4.8, 5.8, 2, { color: eyeCol, emit: 0.98, noOutline: true });
      vc.ellipsoid(ex - 1.5, ey - 1.8, 55, 1.8, 1.8, 1, { color: "#ffffff", emit: 1.0, noOutline: true });
    }
  }

  // Snout / Jaw (opens in pose 4 for chomp!)
  if (pose === 4) {
    vc.roundedBox(80, headY + 16, 44, 12, 5.5, 5, 3, { color: "#0f172a" });
    vc.ellipsoid(80, headY + 17, 47, 7, 3.2, 2, { color: "#22d3ee", emit: 0.85, noOutline: true });
  } else {
    vc.roundedBox(80, headY + 16, 44, 13, 4.2, 5, 2.5, { color: "#e2e8f0", spec: 0.9 });
  }

  return vc.renderToRgba();
}

// ===========================================================================
// STAGE 5: COSMIC PHOENIX (Radiant Solar-Nebula Endgame Guardian)
// ===========================================================================
function renderStage5CosmicPhoenixFrame(pose = 0) {
  const vc = new VolumetricCanvas(160, 160);
  const hover = pose === 1 ? -4 : pose === 3 ? -7 : pose === 5 ? 4 : 0;
  const wingBeat = pose === 1 ? -14 : pose === 3 ? -20 : pose === 5 ? 12 : 0;

  // Multi-colored celestial nebula corona
  vc.addGlow(80, 82 + hover, 68, "#c084fc", 0.38);
  vc.addGlow(80, 74 + hover, 48, "#fde047", 0.34);

  // Floating Radiant Astral Halo Crown above Phoenix!
  vc.ellipsoid(80, 20 + hover, 12, 20, 5.8, 5, {
    color: "#fde047",
    emit: 0.85,
    spec: 0.95,
    noOutline: true,
    shader(u, v) {
      const r = Math.hypot(u, v);
      if (r < 0.56) return null; // Hollow golden ring!
      return {};
    }
  });

  // Three Undulating Prismatic Nebula Ribbon Tail Plumes
  const tailSway = pose === 1 ? 8 : pose === 3 ? -9 : 0;
  const plumes = [
    [-16, "#38bdf8", "#818cf8"],
    [0, "#fde047", "#f472b6"],
    [16, "#c084fc", "#38bdf8"]
  ];
  for (const [dx, cTop, cTip] of plumes) {
    vc.capsule(80 + dx * 0.4, 114 + hover, -8, 7.5, 80 + dx * 1.35 + tailSway, 148 + hover, -12, 3.8, {
      color: cTop,
      emit: 0.52,
      spec: 0.7,
      shader(t) {
        const [r1, g1, b1] = hexToRgb(cTop);
        const [r2, g2, b2] = hexToRgb(cTip);
        return { color: [lerp(r1, r2, t), lerp(g1, g2, t), lerp(b1, b2, t)] };
      }
    });
    vc.ellipsoid(80 + dx * 1.42 + tailSway, 149 + hover, -10, 6.2, 6.2, 4, {
      color: "#fde047",
      emit: 0.85
    });
  }

  // Sweeping Multi-Layered Solar-Aurora Wings (3 sculpted feather tiers per side!)
  for (const s of [-1, 1]) {
    const feathers = [
      { len: 68, ang: -0.45 + (wingBeat * 0.015), w0: 10, w1: 4.5, col1: "#f59e0b", col2: "#fde047", z: -4 },
      { len: 62, ang: -0.15 + (wingBeat * 0.013), w0: 9.5, w1: 4.2, col1: "#ec4899", col2: "#f472b6", z: -7 },
      { len: 52, ang: 0.16 + (wingBeat * 0.01), w0: 8.5, w1: 3.8, col1: "#7c3aed", col2: "#38bdf8", z: -10 }
    ];
    for (const f of feathers) {
      const x0 = 80 + s * 18;
      const y0 = 88 + hover;
      const x1 = x0 + s * Math.cos(f.ang) * f.len;
      const y1 = y0 + Math.sin(f.ang) * f.len;
      vc.capsule(x0, y0, f.z, f.w0, x1, y1, f.z - 2, f.w1, {
        color: f.col1,
        emit: 0.45,
        spec: 0.78,
        rim: 0.6,
        shader(t) {
          const [r1, g1, b1] = hexToRgb(f.col1);
          const [r2, g2, b2] = hexToRgb(f.col2);
          return { color: [lerp(r1, r2, t), lerp(g1, g2, t), lerp(b1, b2, t)] };
        }
      });
    }
  }

  // Royal Plumage Body & Starfire Breastplate
  vc.ellipsoid(80, 102 + hover, 16, 24, 25, 23, {
    color: "#fffbeb",
    spec: 0.75,
    subsurface: 0.45,
    rim: 0.65,
    shader(u, v) {
      const t = clamp((v + 0.9) / 1.8, 0, 1);
      // Warm ivory-gold chest -> cosmic rose-violet lower plumage
      return {
        color: [lerp(254, 236, t), lerp(240, 72, t * 0.85), lerp(138, 153, t)]
      };
    }
  });

  // Astral Cyan Crystal Star Gem on Chest Ruff
  vc.ellipsoid(80, 95 + hover, 39, 15, 8, 6, {
    color: "#fbbf24",
    spec: 0.92,
    shininess: 52
  });
  vc.ellipsoid(80, 96 + hover, 44, 6.2, 7.5, 5, {
    color: "#38bdf8",
    emit: 0.88,
    spec: 0.98
  });

  // Golden Talons tucked gracefully
  vc.ellipsoid(68, 126 + hover, 22, 6.5, 5, 6, { color: "#f59e0b", spec: 0.85 });
  vc.ellipsoid(92, 126 + hover, 22, 6.5, 5, 6, { color: "#f59e0b", spec: 0.85 });

  // Noble Chibi Phoenix Head + Triple Starfire Crown Plumes!
  const headY = 64 + hover;
  const crownPlumes = [
    [-12, -26, "#f472b6"],
    [0, -33, "#fde047"],
    [12, -26, "#38bdf8"]
  ];
  for (const [dx, dy, col] of crownPlumes) {
    vc.capsule(80 + dx * 0.35, headY - 16, 20, 5.2, 80 + dx, headY + dy, 18, 2.6, {
      color: col,
      emit: 0.68,
      spec: 0.85
    });
    vc.ellipsoid(80 + dx * 1.08, headY + dy - 1, 20, 4.2, 4.2, 4, {
      color: "#fef08a",
      emit: 0.9
    });
  }

  vc.ellipsoid(80, headY, 22, 26, 23, 25, {
    color: "#fef3c7",
    subsurface: 0.42,
    spec: 0.68,
    rim: 0.6,
    shader(u, v) {
      if (v < -0.25) return { color: "#fde047", emit: 0.3 };
      return {};
    }
  });

  // Swept Cheek Feather Tufts
  vc.ellipsoid(53, headY + 5, 22, 9, 5.5, 5, { color: "#f472b6", emit: 0.35 }, 0.25);
  vc.ellipsoid(107, headY + 5, 22, 9, 5.5, 5, { color: "#f472b6", emit: 0.35 }, -0.25);

  // Expressive Celestial Eyes
  drawExpressiveEyesAndMouth(vc, {
    cx: 80,
    eyeY: headY + 2,
    eyeSep: 13.5,
    eyeRx: 6.4,
    eyeRy: 7.8,
    zBase: 44,
    irisColor: "#c084fc",
    blushColor: "#f472b6",
    pose,
    showMouth: false
  });

  // Sculpted Golden Phoenix Beak (opens in pose 4 & pose 3!)
  if (pose === 4 || pose === 3) {
    vc.ellipsoid(80, headY + 9.5, 49, 6.2, 4.2, 6, { color: "#fbbf24", spec: 0.92 });
    vc.ellipsoid(80, headY + 13.5, 47, 5.0, 4.0, 4, { color: "#be123c" });
    vc.ellipsoid(80, headY + 15.2, 48, 4.6, 2.8, 4, { color: "#f59e0b", spec: 0.88 });
  } else {
    vc.polygon3D(
      [
        [73.5, headY + 8],
        [86.5, headY + 8],
        [80, headY + 16.5]
      ],
      48,
      7,
      3,
      { color: "#fbbf24", spec: 0.95, shininess: 56 }
    );
  }

  return vc.renderToRgba();
}

// ===========================================================================
// 6 PANTRY CARE ITEMS + PETTING HAND (128 x 128 32-Bit Studio Renders)
// ===========================================================================
function renderItemWater() {
  const vc = new VolumetricCanvas(128, 128);
  vc.addGlow(64, 68, 48, "#38bdf8", 0.36);

  // Fresh Lime Garnish Wheel on Rim
  vc.ellipsoid(90, 32, 6, 15, 15, 5, {
    color: "#84cc16",
    spec: 0.55,
    shader(u, v) {
      const r = Math.hypot(u, v);
      if (r < 0.78 && r > 0.18) return { color: "#ecfccb", emit: 0.25 };
      return {};
    }
  });

  // Mint Leaf Sprig
  vc.ellipsoid(42, 30, 8, 11, 6, 4, { color: "#22c55e", spec: 0.5 }, -0.45);
  vc.ellipsoid(51, 26, 9, 9, 5, 4, { color: "#4ade80", spec: 0.5 }, 0.35);

  // Sparkling Glacial Spring Water Body inside Tumbler
  vc.polygon3D(
    [
      [36, 38],
      [92, 38],
      [85, 106],
      [43, 106]
    ],
    10,
    22,
    10,
    {
      color: "#38bdf8",
      spec: 0.88,
      shininess: 52,
      subsurface: 0.6,
      rim: 0.65,
      shader(px, py) {
        const t = clamp((py - 38) / 68, 0, 1);
        return {
          color: [lerp(186, 14, t), lerp(230, 165, t), lerp(253, 233, t)]
        };
      }
    }
  );

  // Floating 3D Crystal Ice Cubes inside water!
  vc.roundedBox(55, 56, 33, 10, 9, 6, 2.5, { color: "#e0f2fe", emit: 0.55, spec: 0.95 }, -0.22);
  vc.roundedBox(73, 68, 33, 9.5, 9, 6, 2.5, { color: "#bae6fd", emit: 0.48, spec: 0.95 }, 0.28);

  // Top water meniscus ellipse
  vc.ellipsoid(64, 38, 30, 28, 6.5, 5, { color: "#e0f2fe", emit: 0.5, spec: 0.95 });

  // Thick Crystal Glass Base & Vertical Specular Glass Highlight Ribbons
  vc.roundedBox(64, 107, 26, 22, 5.5, 10, 3, { color: "#cbd5e1", spec: 0.95, shininess: 60 });
  vc.capsule(43, 40, 36, 2.6, 48, 100, 36, 2.0, {
    color: "#ffffff",
    alpha: 0.8,
    emit: 0.85,
    noOutline: true
  });
  vc.ellipsoid(64, 34, 28, 30, 6.8, 4, {
    color: "#f8fafc",
    spec: 0.95,
    shader(u, v) {
      if (Math.hypot(u, v) < 0.78) return null;
      return {};
    }
  });

  return vc.renderToRgba();
}

function renderItemHand(withHearts = true) {
  const vc = new VolumetricCanvas(128, 128);
  if (withHearts) vc.addGlow(64, 58, 52, "#fb7185", 0.35);

  // Cozy Royal Cuff Sleeve
  vc.roundedBox(68, 104, 10, 22, 10, 12, 5, { color: "#38bdf8", spec: 0.6 }, -0.15);
  vc.ellipsoid(80, 103, 23, 4.5, 4.5, 4, { color: "#fbbf24", spec: 0.95 });

  // Plush Cartoon White-Gloved Caring Palm & Sculpted Fingers!
  const glovePart = vc.newPart();
  const gloveMat = { color: "#f8fafc", spec: 0.52, subsurface: 0.35, rim: 0.45, partId: glovePart };
  vc.ellipsoid(64, 78, 18, 25, 21, 18, gloveMat, -0.15);
  // Thumb
  vc.capsule(44, 78, 22, 8.2, 31, 65, 24, 7.2, gloveMat);
  // 4 Gently Curved Petting Fingers
  const fingers = [
    [48, 63, 41, 41],
    [59, 59, 57, 35],
    [71, 60, 73, 37],
    [82, 65, 87, 45]
  ];
  for (const [x0, y0, x1, y1] of fingers) {
    vc.capsule(x0, y0, 19, 7.2, x1, y1, 21, 6.2, gloveMat);
  }

  if (withHearts) {
    // 3D Sculpted Ruby Heart above the petting hand!
    const drawHeart = (hx, hy, sc, col) => {
      const hp = vc.newPart();
      vc.ellipsoid(hx - 4.5 * sc, hy - 3 * sc, 32, 5.8 * sc, 5.8 * sc, 5 * sc, {
        color: col,
        spec: 0.85,
        emit: 0.3,
        partId: hp
      });
      vc.ellipsoid(hx + 4.5 * sc, hy - 3 * sc, 32, 5.8 * sc, 5.8 * sc, 5 * sc, {
        color: col,
        spec: 0.85,
        emit: 0.3,
        partId: hp
      });
      vc.polygon3D(
        [
          [hx - 10 * sc, hy - 1 * sc],
          [hx + 10 * sc, hy - 1 * sc],
          [hx, hy + 10.5 * sc]
        ],
        31,
        5 * sc,
        3 * sc,
        { color: col, spec: 0.85, emit: 0.3, partId: hp }
      );
    };
    drawHeart(32, 28, 0.95, "#fb7185");
    drawHeart(98, 26, 0.8, "#f472b6");
  }

  return vc.renderToRgba();
}

function renderItemSiuMai() {
  const vc = new VolumetricCanvas(128, 128);
  vc.addGlow(64, 64, 50, "#fbbf24", 0.3);

  // Carved Bamboo Skewer Stick (diagonal bottom-left to top-right)
  vc.capsule(18, 110, 4, 3.6, 108, 20, 4, 2.2, {
    color: "#fde68a",
    spec: 0.45
  });

  // 3 Plump Hong Kong Yellow-Wrapper Siu Mai Dumplings on the Skewer!
  const centers = [
    [44, 84, 14],
    [65, 63, 20],
    [86, 42, 26]
  ];
  for (const [cx, cy, zb] of centers) {
    // Pleated golden wonton wrapper cup
    vc.ellipsoid(cx, cy, zb, 18.5, 16.5, 16, {
      color: "#facc15",
      spec: 0.48,
      subsurface: 0.3,
      shader(u, v) {
        const pleat = Math.sin(Math.atan2(v, u) * 9) * 0.5 + 0.5;
        return {
          color: pleat > 0.55 ? "#fde047" : "#eab308"
        };
      }
    }, -0.5);
    // Savory pork & shrimp crown filling
    vc.ellipsoid(cx - 2, cy - 5, zb + 11, 13.5, 9.5, 8, {
      color: "#fed7aa",
      spec: 0.55
    }, -0.35);
    // Glossy orange crab-roe garnish pearl on top!
    vc.ellipsoid(cx - 2.5, cy - 6.5, zb + 18, 5.8, 4.5, 5, {
      color: "#f97316",
      emit: 0.35,
      spec: 0.92,
      shininess: 56
    });
  }

  return vc.renderToRgba();
}

function renderItemBubbleTea() {
  const vc = new VolumetricCanvas(128, 128);
  vc.addGlow(64, 66, 52, "#f59e0b", 0.32);

  // Wide Striped Boba Straw piercing the dome lid
  vc.capsule(76, 12, 16, 5.8, 66, 52, 16, 5.5, {
    color: "#38bdf8",
    spec: 0.75,
    shader(t) {
      return Math.floor(t * 9) % 2 === 0 ? { color: "#f472b6" } : { color: "#38bdf8" };
    }
  });

  // Clear Dome Lid & Rim Seal
  vc.ellipsoid(64, 42, 14, 27, 17, 18, {
    color: "#e0f2fe",
    spec: 0.95,
    shininess: 60,
    subsurface: 0.5,
    shader(_u, v) {
      if (v > 0.1) return null;
      return {};
    }
  });
  vc.roundedBox(64, 43, 28, 30, 3.6, 8, 2, { color: "#f8fafc", spec: 0.9 });

  // Creamy Milk Tea Cup with Brown-Sugar Tiger Swirls!
  vc.polygon3D(
    [
      [37, 45],
      [91, 45],
      [83, 112],
      [45, 112]
    ],
    12,
    22,
    10,
    {
      color: "#fed7aa",
      spec: 0.85,
      shininess: 48,
      subsurface: 0.35,
      shader(px, py) {
        const t = clamp((py - 45) / 67, 0, 1);
        const swirl = Math.sin(px * 0.22 + py * 0.16) * 0.5 + 0.5;
        if (t > 0.52 && swirl > 0.62) {
          return { color: "#92400e" }; // Caramel brown-sugar tiger stripe!
        }
        return {
          color: [lerp(254, 217, t), lerp(226, 155, t), lerp(185, 102, t)]
        };
      }
    }
  );

  // Glossy 3D Tapioca Boba Pearls at the bottom of the cup!
  const pearls = [
    [52, 103],
    [63, 105],
    [74, 103],
    [57, 94],
    [69, 95],
    [63, 87]
  ];
  for (const [bx, by] of pearls) {
    vc.ellipsoid(bx, by, 33, 5.4, 5.2, 5, {
      color: "#1c1917",
      spec: 0.95,
      shininess: 64
    });
  }

  // Turbo Golden Lightning Badge on Cup Front!
  vc.polygon3D(
    [
      [67, 56],
      [56, 72],
      [64, 72],
      [59, 86],
      [73, 68],
      [65, 68]
    ],
    36,
    4,
    1.5,
    { color: "#fde047", emit: 0.75, spec: 0.95 }
  );

  return vc.renderToRgba();
}

function renderItemRubberChicken() {
  const vc = new VolumetricCanvas(128, 128);
  vc.addGlow(64, 64, 50, "#facc15", 0.3);

  const chkMat = { color: "#facc15", spec: 0.62, shininess: 32, subsurface: 0.28 };
  // Skinny dangly chicken legs
  vc.capsule(56, 98, 10, 3.8, 50, 118, 12, 3.2, { color: "#f59e0b", spec: 0.5 });
  vc.capsule(72, 98, 10, 3.8, 78, 118, 12, 3.2, { color: "#f59e0b", spec: 0.5 });

  // Plump Squeeze Belly + Floppy Wings
  vc.ellipsoid(64, 85, 16, 21, 22, 20, chkMat);
  vc.capsule(45, 78, 18, 6.2, 31, 92, 20, 4.5, chkMat);
  vc.capsule(83, 78, 18, 6.2, 97, 64, 20, 4.5, chkMat);

  // Ribbed Comedy Neck
  vc.capsule(64, 66, 16, 7.5, 62, 42, 18, 6.8, {
    ...chkMat,
    shader(t) {
      return Math.sin(t * Math.PI * 5) > 0.3 ? { color: "#eab308" } : {};
    }
  });

  // Goofy Screaming Head + Red Comb!
  vc.ellipsoid(61, 32, 20, 15, 13, 15, chkMat);
  vc.ellipsoid(56, 17, 19, 5.5, 7, 5, { color: "#ef4444", spec: 0.5 }, -0.2);
  vc.ellipsoid(63, 16, 20, 5.5, 8, 5, { color: "#dc2626", spec: 0.5 }, 0.1);
  vc.ellipsoid(56, 44, 22, 4.5, 6, 4, { color: "#ef4444", spec: 0.5 }); // Wattle

  // Bulging Goofy Cartoon Eyes
  vc.ellipsoid(53, 28, 33, 5.8, 6.2, 5, { color: "#ffffff", spec: 0.9 });
  vc.ellipsoid(54, 28, 38, 2.4, 2.4, 2, { color: "#0f172a", noOutline: true });
  vc.ellipsoid(66, 27, 34, 6.6, 7.0, 5, { color: "#ffffff", spec: 0.9 });
  vc.ellipsoid(67, 27, 39, 2.6, 2.6, 2, { color: "#0f172a", noOutline: true });

  // Wide-Open Screaming Orange Beak + Acoustic Shockwave Arcs!
  vc.capsule(68, 33, 30, 4.2, 86, 24, 30, 2.5, { color: "#f97316", spec: 0.7 });
  vc.ellipsoid(74, 35, 28, 7, 6, 4, { color: "#991b1b" });
  vc.capsule(68, 38, 30, 4.0, 85, 42, 30, 2.4, { color: "#f97316", spec: 0.7 });

  // Honk sound-wave crescents
  vc.capsule(96, 24, 25, 2.0, 99, 38, 25, 2.0, { color: "#38bdf8", emit: 0.85, noOutline: true });
  vc.capsule(105, 19, 25, 2.2, 109, 43, 25, 2.2, { color: "#fde047", emit: 0.9, noOutline: true });

  return vc.renderToRgba();
}

function renderItemGoldenApple() {
  const vc = new VolumetricCanvas(128, 128);
  vc.addGlow(64, 68, 56, "#fde047", 0.52);

  // Carved Wooden Stem
  vc.capsule(64, 42, 14, 3.8, 68, 20, 16, 2.6, { color: "#78350f", spec: 0.45 });

  // Faceted Emerald Crystal Leaf!
  vc.ellipsoid(82, 28, 22, 15, 7.5, 6, {
    color: "#10b981",
    emit: 0.35,
    spec: 0.95,
    shininess: 60,
    shader(_u, v) {
      if (Math.abs(v) < 0.14) return { color: "#a7f3d0", emit: 0.6 };
      return {};
    }
  }, -0.35);

  // Mirror-Polished 24k Golden Apple (twin-lobed heart-apple silhouette)
  const applePart = vc.newPart();
  const appleMat = {
    partId: applePart,
    color: "#fbbf24",
    spec: 0.98,
    shininess: 58,
    rim: 0.7,
    emit: 0.18,
    shader(u, v) {
      const t = clamp((v + 1) * 0.5, 0, 1);
      return {
        color: [lerp(254, 217, t), lerp(240, 119, t * 0.85), lerp(100, 6, t)]
      };
    }
  };
  vc.ellipsoid(53, 72, 18, 24, 29, 26, appleMat, -0.14);
  vc.ellipsoid(75, 72, 18, 24, 29, 26, appleMat, 0.14);

  // Starlight Gleam Sparkles
  const glints = [
    [32, 42],
    [98, 48],
    [46, 58]
  ];
  for (const [gx, gy] of glints) {
    vc.addGlow(gx, gy, 11, "#ffffff", 0.75);
    vc.capsule(gx - 5, gy, 48, 1.3, gx + 5, gy, 48, 1.3, { color: "#ffffff", emit: 1, noOutline: true });
    vc.capsule(gx, gy - 5, 48, 1.3, gx, gy + 5, 48, 1.3, { color: "#ffffff", emit: 1, noOutline: true });
  }

  return vc.renderToRgba();
}

// ===========================================================================
// 5 COSTUME RENDERS (160 x 160 32-Bit Studio Overlays & Badge Icons)
// ===========================================================================
function renderCostumeNoneBadge() {
  const vc = new VolumetricCanvas(128, 128);
  vc.addGlow(64, 64, 48, "#38bdf8", 0.35);
  // Sanctuary Star Medallion Ring (for the "No Costume" preview card — zero emoji!)
  vc.ellipsoid(64, 64, 14, 38, 38, 12, {
    color: "#38bdf8",
    spec: 0.9,
    shininess: 52,
    shader(u, v) {
      const r = Math.hypot(u, v);
      if (r < 0.72 && r > 0.52) return { color: "#0f172a" };
      if (r <= 0.52) return { color: "#fbbf24", spec: 0.95 };
      return {};
    }
  });
  return vc.renderToRgba();
}

function renderCostumeSunglasses() {
  // Centered around (80, 80) so canvas renderer can position & scale precisely onto any stage's eye socket!
  const vc = new VolumetricCanvas(160, 160);
  const frameMat = { color: "#0f172a", spec: 0.92, shininess: 58, rim: 0.55 };

  // Gleaming 24k Gold Aviator Brow Bar + Nose Bridge + Sculpted Temple Arms!
  vc.capsule(30, 68, 17, 2.8, 130, 68, 17, 2.8, { color: "#fbbf24", spec: 0.96, shininess: 60 });
  vc.roundedBox(80, 76, 19, 10, 3.0, 5, 1.5, { color: "#f59e0b", spec: 0.95 });
  vc.capsule(18, 72, 12, 3.2, 38, 76, 18, 3.6, { color: "#fbbf24", spec: 0.95 });
  vc.capsule(122, 76, 18, 3.6, 142, 72, 12, 3.2, { color: "#fbbf24", spec: 0.95 });

  // Left & Right Polarized Iridescent "Deal-With-It" Aviator Lenses!
  for (const s of [-1, 1]) {
    const lx = 80 + s * 24;
    vc.roundedBox(lx, 80, 16, 20.5, 14, 7, 5, frameMat);
    vc.roundedBox(lx, 80, 21, 17, 10.5, 5, 3.5, {
      color: "#020617",
      spec: 0.98,
      shininess: 68,
      shader(u, v) {
        // Iconic diagonal white-cyan pixel glint bars + polarized sunset/indigo sheen!
        const d = u + v;
        if (Math.abs(d + 0.36) < 0.15 || Math.abs(d - 0.14) < 0.08) {
          return { color: "#f0f9ff", emit: 0.92 };
        }
        const t = clamp((v + 1) * 0.5, 0, 1);
        return {
          color: [lerp(14, 88, t), lerp(116, 28, t), lerp(194, 135, t)],
          emit: 0.22
        };
      }
    });
  }
  return vc.renderToRgba();
}

function renderCostumeMinibusSign() {
  // Centered around (80, 80) — iconic Hong Kong Red-Top Minibus acrylic destination sign!
  const vc = new VolumetricCanvas(160, 160);
  // Outer glossy crimson & cream acrylic minibus destination plaque
  vc.roundedBox(80, 80, 14, 52, 34, 8, 7, {
    color: "#f8fafc",
    spec: 0.88,
    shininess: 52,
    shader(u, v) {
      //Outer red plastic border
      if (Math.abs(u) > 0.88 || Math.abs(v) > 0.84) {
        return { color: "#dc2626", spec: 0.85 };
      }
      // Classic red arched top destination header band
      if (v < -0.34) {
        return { color: "#dc2626", spec: 0.85 };
      }
      // Crisp blue divider stripe
      if (Math.abs(v - 0.42) < 0.07 && Math.abs(u) < 0.78) {
        return { color: "#1d4ed8" };
      }
      return { color: "#fffbeb" };
    }
  });
  return vc.renderToRgba();
}

function renderCostumeRocketJetpack() {
  // Centered around (80, 80) — twin chrome-and-cobalt rocket cylinders
  const vc = new VolumetricCanvas(160, 160);
  // Crossbar harness manifold
  vc.roundedBox(80, 78, 8, 38, 12, 8, 4, { color: "#334155", spec: 0.75 });
  // Center pressure gauge dial
  vc.ellipsoid(80, 78, 18, 11, 11, 6, {
    color: "#fbbf24",
    spec: 0.92,
    shader(u, v) {
      if (Math.hypot(u, v) < 0.72) return { color: "#e0f2fe", emit: 0.45 };
      return {};
    }
  });

  for (const s of [-1, 1]) {
    const tx = 80 + s * 40;
    // Crimson nose cone
    vc.polygon3D(
      [
        [tx - 13, 52],
        [tx + 13, 52],
        [tx, 30]
      ],
      14,
      12,
      5,
      { color: "#ef4444", spec: 0.88, shininess: 52 }
    );
    // Brushed Chrome Rocket Cylinder Body with cobalt racing band
    vc.roundedBox(tx, 78, 14, 14, 27, 14, 6, {
      color: "#e2e8f0",
      spec: 0.95,
      shininess: 60,
      shader(_u, v) {
        if (Math.abs(v) < 0.24) return { color: "#0284c7", spec: 0.88 };
        return {};
      }
    });
    // Flared Dark-Titanium Exhaust Bell Nozzle
    vc.polygon3D(
      [
        [tx - 9, 104],
        [tx + 9, 104],
        [tx + 14, 118],
        [tx - 14, 118]
      ],
      12,
      10,
      4,
      { color: "#475569", spec: 0.85 }
    );
  }
  return vc.renderToRgba();
}

function renderCostumeRayquazaWings() {
  // Centered around (80, 80) — Legendary Shiny Obsidian-Gold-Emerald Dragon Wings!
  // Also renders a single RIGHT wing (`costume_rayquaza_wing_r.png`) so the live 60 FPS canvas
  // can mirror & articulate independent flapping angles!
  const vc = new VolumetricCanvas(160, 160);
  vc.addGlow(80, 80, 68, "#10b981", 0.36);

  for (const s of [-1, 1]) {
    // Upper emerald-rimmed obsidian dragon wing blade
    vc.polygon3D(
      [
        [80 + s * 10, 74],
        [80 + s * 46, 30],
        [80 + s * 76, 38],
        [80 + s * 64, 76],
        [80 + s * 72, 106],
        [80 + s * 40, 118],
        [80 + s * 14, 96]
      ],
      10,
      10,
      6,
      {
        color: "#0f172a",
        spec: 0.88,
        shininess: 48,
        rim: 0.65,
        shader(px, py) {
          const dx = Math.abs(px - 80);
          // Glowing golden-crimson legendary Rayquaza rune rings & emerald edge!
          const ring1 = Math.abs(Math.hypot(dx - 44, py - 62) - 13);
          const ring2 = Math.abs(Math.hypot(dx - 48, py - 94) - 10);
          if (ring1 < 2.6 || ring2 < 2.4) {
            return { color: "#fbbf24", emit: 0.85, spec: 0.95 };
          }
          if (dx > 62) {
            return { color: "#10b981", emit: 0.55 };
          }
          return {};
        }
      }
    );
    // Golden Dragon Spine Spar
    vc.capsule(80 + s * 10, 74, 18, 4.8, 80 + s * 72, 37, 18, 2.5, {
      color: "#fbbf24",
      spec: 0.95,
      shininess: 58,
      emit: 0.35
    });
  }
  return vc.renderToRgba();
}

// ---------------------------------------------------------------------------
function renderStageSecretBadge() {
  // 160x160 32-bit Sealed Astral Mystery Orb & Golden '?' Rune Pedestal (zero spoiler silhouette!)
  const vc = new VolumetricCanvas(160, 160);
  vc.addGlow(80, 78, 58, "#6366f1", 0.36);
  vc.addGlow(80, 72, 34, "#fde047", 0.24);

  // Ornate Obsidian & Brushed-Gold Sanctuary Seal Pedestal
  vc.ellipsoid(80, 128, 8, 38, 11, 14, {
    color: "#1e1b4b",
    spec: 0.78,
    shininess: 48,
    shader(u, v) {
      if (Math.abs(v) < 0.26) return { color: "#fbbf24", spec: 0.95 };
      return {};
    }
  });
  vc.ellipsoid(80, 118, 12, 31, 8.5, 11, {
    color: "#fbbf24",
    spec: 0.92,
    shininess: 56
  });

  // Deep Cosmic Nebula Mystery Crystal Sphere
  vc.ellipsoid(80, 76, 16, 42, 42, 38, {
    color: "#1e1b4b",
    spec: 0.92,
    shininess: 60,
    subsurface: 0.42,
    rim: 0.72,
    shader(u, v) {
      const r = Math.hypot(u, v);
      const swirl = Math.sin(u * 5 - v * 4) * 0.5 + 0.5;
      const t = clamp(r * 0.85 + swirl * 0.22, 0, 1);
      return {
        color: [lerp(49, 15, t), lerp(46, 23, t), lerp(129, 42, t)]
      };
    }
  });

  // Sculpted 3D 24-Karat Gold '?' Question-Mark Rune suspended inside the orb!
  const qPart = vc.newPart();
  const qMat = {
    partId: qPart,
    color: "#fde047",
    emit: 0.55,
    spec: 0.96,
    shininess: 62
  };
  vc.capsule(66, 61, 48, 5.4, 73, 50, 50, 5.6, qMat);
  vc.capsule(73, 50, 50, 5.6, 87, 50, 50, 5.6, qMat);
  vc.capsule(87, 50, 50, 5.6, 94, 60, 50, 5.6, qMat);
  vc.capsule(94, 60, 50, 5.6, 86, 71, 50, 5.4, qMat);
  vc.capsule(86, 71, 50, 5.4, 80, 78, 50, 5.2, qMat);
  vc.capsule(80, 78, 50, 5.2, 80, 86, 50, 5.0, qMat);
  // Question mark gem dot
  vc.ellipsoid(80, 99, 50, 5.8, 5.8, 5.5, {
    color: "#38bdf8",
    emit: 0.85,
    spec: 0.98
  });

  // Specular crystal glass catchlight crescent on upper-left of orb
  vc.ellipsoid(61, 53, 52, 9.5, 5.0, 3, {
    color: "#e0f2fe",
    alpha: 0.72,
    emit: 0.85,
    noOutline: true
  }, -0.52);

  return vc.renderToRgba();
}

// Sheet Assembler & Asset Build Runner
// ---------------------------------------------------------------------------
function buildHorizontalSheet(frameFn, frameW = 160, frameH = 160, frameCount = 6) {
  const sheetW = frameW * frameCount;
  const sheetRgba = new Uint8Array(sheetW * frameH * 4);
  const frames = [];

  for (let f = 0; f < frameCount; f += 1) {
    const rgba = frameFn(f);
    frames.push(rgba);
    for (let y = 0; y < frameH; y += 1) {
      const srcOff = y * frameW * 4;
      const dstOff = (y * sheetW + f * frameW) * 4;
      sheetRgba.set(rgba.subarray(srcOff, srcOff + frameW * 4), dstOff);
    }
  }
  return { sheetRgba, sheetW, sheetH: frameH, frames };
}

function writePng(filename, width, height, rgba) {
  const buf = encodePngRgba(width, height, rgba);
  const full = path.join(OUT_DIR, filename);
  fs.writeFileSync(full, buf);
  return { filename, bytes: buf.length };
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const results = [];

  // 1. 5 Evolution Stages (6-frame 960x160 sprite sheets + standalone 160x160 idle & happy PNGs)
  const stages = [
    { base: "stage1_egg", fn: renderStage1EggFrame, hasHappyFile: false },
    { base: "stage2_blob", fn: renderStage2BlobFrame, hasHappyFile: true },
    { base: "stage3_sprout_knight", fn: renderStage3SproutKnightFrame, hasHappyFile: true },
    { base: "stage4_robo_dragon", fn: renderStage4RoboDragonFrame, hasHappyFile: true },
    { base: "stage5_cosmic_phoenix", fn: renderStage5CosmicPhoenixFrame, hasHappyFile: true }
  ];

  for (const st of stages) {
    const { sheetRgba, sheetW, sheetH, frames } = buildHorizontalSheet(st.fn, 160, 160, 6);
    results.push(writePng(`${st.base}_sheet.png`, sheetW, sheetH, sheetRgba));
    results.push(writePng(`${st.base}.png`, 160, 160, frames[0]));
    if (st.hasHappyFile) {
      results.push(writePng(`${st.base}_happy.png`, 160, 160, frames[3]));
    } else {
      results.push(writePng(`${st.base}_happy.png`, 160, 160, frames[3]));
    }
  }

  // 2. 6 Pantry Items + Petting Hand (128x128 32-bit renders)
  results.push(writePng("pet_water.png", 128, 128, renderItemWater()));
  results.push(writePng("pet_pat.png", 128, 128, renderItemHand(true)));
  results.push(writePng("pet_hand.png", 128, 128, renderItemHand(false)));
  results.push(writePng("item_siu_mai.png", 128, 128, renderItemSiuMai()));
  results.push(writePng("item_bubble_tea.png", 128, 128, renderItemBubbleTea()));
  results.push(writePng("item_rubber_chicken.png", 128, 128, renderItemRubberChicken()));
  results.push(writePng("item_golden_apple.png", 128, 128, renderItemGoldenApple()));

  // 3. 5 Costumes (160x160 overlays + 128x128 badge for none)
  results.push(writePng("costume_none.png", 128, 128, renderCostumeNoneBadge()));
  results.push(writePng("costume_pixel_sunglasses.png", 160, 160, renderCostumeSunglasses()));
  results.push(writePng("costume_minibus_sign.png", 160, 160, renderCostumeMinibusSign()));
  results.push(writePng("costume_rocket_jetpack.png", 160, 160, renderCostumeRocketJetpack()));
  results.push(writePng("costume_rayquaza_wings.png", 160, 160, renderCostumeRayquazaWings()));
  results.push(writePng("stage_secret.png", 160, 160, renderStageSecretBadge()));

  const totalKb = Math.round(results.reduce((s, r) => s + r.bytes, 0) / 1024);
  console.log(`Built ${results.length} 32-bit RGBA PNG assets (${totalKb} KB total).`);
}

main();
