// TraumaCutInFX.js — Kinetic Cut-In Banners, Damped Screen Shake & Attending Chief Alerts
import { getMedSpriteCanvas } from "../sprites/med-sprites.js";

export class TraumaCutInFX {
  constructor(bannerEl, toastEl, shellEl) {
    this.bannerEl = bannerEl;
    this.toastEl = toastEl;
    this.shellEl = shellEl;
    this.bannerTimer = null;
    this.toastTimer = null;
  }

  fireCutIn(headline, sub = "", tone = "cyan", durationMs = 1150) {
    if (!this.bannerEl) return;
    if (this.bannerTimer) clearTimeout(this.bannerTimer);
    this.bannerEl.className = `cutin-banner ${tone} active`;
    const hEl = this.bannerEl.querySelector(".cutin-headline");
    const sEl = this.bannerEl.querySelector(".cutin-sub");
    if (hEl) hEl.textContent = headline;
    if (sEl) sEl.textContent = sub;
    this.bannerTimer = setTimeout(() => {
      this.bannerEl.classList.remove("active");
    }, durationMs);
  }

  shake(intensity = 8, durationMs = 260) {
    if (!this.shellEl) return;
    const start = performance.now();
    const tick = (now) => {
      const p = (now - start) / durationMs;
      if (p >= 1) {
        this.shellEl.style.transform = "";
        return;
      }
      const damp = 1 - p;
      const dx = (Math.random() - 0.5) * 2 * intensity * damp;
      const dy = (Math.random() - 0.5) * 2 * intensity * damp;
      this.shellEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  showChiefToast(title, body, tone = "amber", durationMs = 4200) {
    if (!this.toastEl) return;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastEl.className = `chief-toast ${tone}`;
    this.toastEl.textContent = "";

    const portrait = document.createElement("canvas");
    portrait.width = 48;
    portrait.height = 48;
    portrait.className = "pixel-icon";
    const pCtx = portrait.getContext("2d");
    pCtx.imageSmoothingEnabled = false;
    pCtx.drawImage(getMedSpriteCanvas("chief_portrait"), 0, 0, 48, 48);

    const textCol = document.createElement("div");
    const h = document.createElement("div");
    h.style.fontWeight = "800";
    h.style.fontSize = "0.84rem";
    h.style.color = tone === "danger" ? "#fda4af" : tone === "success" ? "#6ee7b7" : "#fde68a";
    h.textContent = title;
    const p = document.createElement("div");
    p.style.fontSize = "0.82rem";
    p.style.color = "#e2e8f0";
    p.style.marginTop = "3px";
    p.textContent = body;
    textCol.append(h, p);

    this.toastEl.append(portrait, textCol);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add("hidden");
    }, durationMs);
  }
}
