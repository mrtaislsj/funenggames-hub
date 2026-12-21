// Pooled 1,800-Particle GPU VFX System (Zero Per-Frame Allocations)
// Supports purchase confetti/sawdust, furniture placement dust, chimney smoke, fountain spray,
// blossoms/leaves, night fireflies, FOR SALE sparkles, window dust motes & rare Greenhouse plant shimmer.
// Zero vector markup, zero emojis.

import * as THREE from "three";

function createSoftParticleTexture() {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.45, "rgba(255,255,255,0.72)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.userData = { sharedAsset: true };
  return tex;
}

let _sharedSpriteTex = null;

export class ParticleVfxPool {
  constructor(maxParticles = 1800) {
    this.capacity = Math.max(256, maxParticles | 0);
    this.cursor = 0;

    this.positions = new Float32Array(this.capacity * 3);
    this.colors = new Float32Array(this.capacity * 3);
    this.velocities = new Float32Array(this.capacity * 3);
    this.ages = new Float32Array(this.capacity);
    this.lifetimes = new Float32Array(this.capacity);
    this.gravities = new Float32Array(this.capacity);
    this.drags = new Float32Array(this.capacity);

    for (let i = 0; i < this.capacity; i += 1) {
      this.positions[i * 3 + 1] = -9999;
      this.ages[i] = 10;
      this.lifetimes[i] = 1;
    }

    this.geometry = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3);
    this.colAttr = new THREE.BufferAttribute(this.colors, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute("position", this.posAttr);
    this.geometry.setAttribute("color", this.colAttr);

    if (!_sharedSpriteTex) _sharedSpriteTex = createSoftParticleTexture();
    this.material = new THREE.PointsMaterial({
      size: 0.24,
      map: _sharedSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      sizeAttenuation: true
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.name = "CityHouseVfxPool";
    this._ambientAcc = 0;
    this._tmpColor = new THREE.Color();
  }

  setActiveLimit(limit) {
    const clamped = Math.max(128, Math.min(this.capacity, limit | 0));
    this.geometry.setDrawRange(0, clamped);
    this.activeLimit = clamped;
  }

  spawn({
    x = 0,
    y = 0,
    z = 0,
    vx = 0,
    vy = 1,
    vz = 0,
    colorHex = "#ffd875",
    lifetime = 1.4,
    gravity = 0,
    drag = 0.98
  }) {
    const limit = this.activeLimit || this.capacity;
    const idx = this.cursor % limit;
    this.cursor = (idx + 1) % limit;

    const i3 = idx * 3;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;

    this.velocities[i3] = vx;
    this.velocities[i3 + 1] = vy;
    this.velocities[i3 + 2] = vz;

    this._tmpColor.set(colorHex);
    this.colors[i3] = this._tmpColor.r;
    this.colors[i3 + 1] = this._tmpColor.g;
    this.colors[i3 + 2] = this._tmpColor.b;

    this.ages[idx] = 0;
    this.lifetimes[idx] = Math.max(0.15, lifetime);
    this.gravities[idx] = gravity;
    this.drags[idx] = drag;
  }

  emitPurchaseCelebration(origin) {
    const confettiPalette = ["#f6c453", "#46d8c8", "#f27a66", "#8be28b", "#92b4ff", "#e8c396"];
    for (let i = 0; i < 120; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.8;
      this.spawn({
        x: origin.x + (Math.random() - 0.5) * 2.2,
        y: origin.y + 0.5 + Math.random() * 1.4,
        z: origin.z + (Math.random() - 0.5) * 2.2,
        vx: Math.cos(ang) * spd,
        vy: 3.2 + Math.random() * 4.5,
        vz: Math.sin(ang) * spd,
        colorHex: confettiPalette[i % confettiPalette.length],
        lifetime: 1.4 + Math.random() * 1.2,
        gravity: -6.2,
        drag: 0.97
      });
    }
  }

  emitPlacementDust(origin, count = 24, tintHex = "#e8dac3") {
    for (let i = 0; i < count; i += 1) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 0.65 + Math.random() * 1.4;
      this.spawn({
        x: origin.x + Math.cos(ang) * 0.25,
        y: origin.y + 0.08 + Math.random() * 0.15,
        z: origin.z + Math.sin(ang) * 0.25,
        vx: Math.cos(ang) * spd,
        vy: 0.35 + Math.random() * 0.65,
        vz: Math.sin(ang) * spd,
        colorHex: tintHex,
        lifetime: 0.55 + Math.random() * 0.35,
        gravity: -0.4,
        drag: 0.92
      });
    }
  }

  emitWaveSparkles(origin) {
    const pal = ["#ffe082", "#6be8f2", "#f9a8d4"];
    for (let i = 0; i < 36; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.8;
      this.spawn({
        x: origin.x,
        y: origin.y + 1.35 + Math.random() * 0.4,
        z: origin.z,
        vx: Math.cos(ang) * spd,
        vy: 1.1 + Math.random() * 1.6,
        vz: Math.sin(ang) * spd,
        colorHex: pal[i % pal.length],
        lifetime: 0.8 + Math.random() * 0.45,
        gravity: -1.8,
        drag: 0.95
      });
    }
  }

  update(dt, { emitters = [], isNight = false } = {}) {
    this._ambientAcc += dt;
    if (this._ambientAcc >= 0.035 && emitters.length > 0) {
      this._ambientAcc = 0;
      for (let e = 0; e < emitters.length; e += 1) {
        const em = emitters[e];
        if (!em) continue;
        if (em.kind === "fountain") {
          for (let k = 0; k < 3; k += 1) {
            const a = Math.random() * Math.PI * 2;
            const r = 0.35 + Math.random() * 0.7;
            this.spawn({
              x: em.x,
              y: em.y + 1.1,
              z: em.z,
              vx: Math.cos(a) * r * 1.5,
              vy: 2.6 + Math.random() * 1.1,
              vz: Math.sin(a) * r * 1.5,
              colorHex: "#bfefff",
              lifetime: 0.95,
              gravity: -5.8,
              drag: 0.99
            });
          }
        } else if (em.kind === "chimney") {
          if (Math.random() < 0.55) {
            this.spawn({
              x: em.x + (Math.random() - 0.5) * 0.16,
              y: em.y,
              z: em.z + (Math.random() - 0.5) * 0.16,
              vx: 0.18 + Math.random() * 0.2,
              vy: 0.65 + Math.random() * 0.35,
              vz: (Math.random() - 0.5) * 0.15,
              colorHex: isNight ? "#d8b384" : "#e5e0d8",
              lifetime: 2.1,
              gravity: 0.08,
              drag: 0.985
            });
          }
        } else if (em.kind === "for_sale" && Math.random() < 0.42) {
          const a = Math.random() * Math.PI * 2;
          const r = (em.radius || 2.5) * Math.sqrt(Math.random());
          this.spawn({
            x: em.x + Math.cos(a) * r,
            y: em.y + 0.15,
            z: em.z + Math.sin(a) * r,
            vx: 0,
            vy: 0.55 + Math.random() * 0.45,
            vz: 0,
            colorHex: "#ffd76e",
            lifetime: 1.25,
            gravity: 0.05,
            drag: 0.98
          });
        } else if (em.kind === "street_ambient") {
          this.spawn({
            x: em.x + (Math.random() - 0.5) * (em.spanX || 60),
            y: isNight ? 1.0 + Math.random() * 2.8 : 4.5 + Math.random() * 4.0,
            z: em.z + (Math.random() - 0.5) * (em.spanZ || 42),
            vx: isNight ? (Math.random() - 0.5) * 0.6 : 0.45 + Math.random() * 0.4,
            vy: isNight ? (Math.random() - 0.5) * 0.35 : -0.45 - Math.random() * 0.3,
            vz: (Math.random() - 0.5) * 0.5,
            colorHex: isNight ? "#ffe484" : "#f7c6d0",
            lifetime: 2.6,
            gravity: 0,
            drag: 0.995
          });
        } else if (em.kind === "sunbeam_motes" && Math.random() < 0.5) {
          this.spawn({
            x: em.x + (Math.random() - 0.5) * 2.6,
            y: em.y + Math.random() * 2.4,
            z: em.z + (Math.random() - 0.5) * 2.6,
            vx: (Math.random() - 0.5) * 0.12,
            vy: 0.06 + Math.random() * 0.1,
            vz: (Math.random() - 0.5) * 0.12,
            colorHex: "#fff0c2",
            lifetime: 2.4,
            gravity: 0,
            drag: 0.99
          });
        } else if (em.kind === "hearth_embers" && Math.random() < 0.65) {
          this.spawn({
            x: em.x + (Math.random() - 0.5) * 0.45,
            y: em.y + 0.15,
            z: em.z + (Math.random() - 0.5) * 0.25,
            vx: (Math.random() - 0.5) * 0.25,
            vy: 0.7 + Math.random() * 0.6,
            vz: (Math.random() - 0.5) * 0.2,
            colorHex: "#ff9b42",
            lifetime: 0.95,
            gravity: 0.2,
            drag: 0.96
          });
        } else if (em.kind === "flora_shimmer" && Math.random() < 0.45) {
          this.spawn({
            x: em.x + (Math.random() - 0.5) * 0.5,
            y: em.y + 0.35 + Math.random() * 0.55,
            z: em.z + (Math.random() - 0.5) * 0.5,
            vx: (Math.random() - 0.5) * 0.15,
            vy: 0.28 + Math.random() * 0.25,
            vz: (Math.random() - 0.5) * 0.15,
            colorHex: em.colorHex || "#9cf6ff",
            lifetime: 1.3,
            gravity: 0,
            drag: 0.98
          });
        }
      }
    }

    const limit = this.activeLimit || this.capacity;
    for (let i = 0; i < limit; i += 1) {
      const age = this.ages[i];
      const life = this.lifetimes[i];
      if (age >= life) continue;

      const nextAge = age + dt;
      this.ages[i] = nextAge;
      const i3 = i * 3;
      if (nextAge >= life) {
        this.positions[i3 + 1] = -9999;
        continue;
      }
      const drag = this.drags[i];
      this.velocities[i3] *= drag;
      this.velocities[i3 + 1] = this.velocities[i3 + 1] * drag + this.gravities[i] * dt;
      this.velocities[i3 + 2] *= drag;

      this.positions[i3] += this.velocities[i3] * dt;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * dt;
      this.positions[i3 + 2] += this.velocities[i3 + 2] * dt;
    }

    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }

  clearAll() {
    for (let i = 0; i < this.capacity; i += 1) {
      this.positions[i * 3 + 1] = -9999;
      this.ages[i] = 10;
    }
    this.posAttr.needsUpdate = true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
