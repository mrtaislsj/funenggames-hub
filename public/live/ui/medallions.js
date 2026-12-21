// Procedural Canvas 2D Post-Match Medallions (Beat 4). Zero SVG, zero emojis, DPR capped at 2.
// Text (title, winner nameplate) is rendered in DOM beneath each canvas for crisp readability.

import { el, rgba, shade } from "./toy-kit.js?v=1";

const MEDAL_STYLE = Object.freeze({
  zero_mistake_ace: { metal: "#e8c25a", ribbon: "#2f9e6e", emblem: "star" },
  sharpest_sniper: { metal: "#c9d3e2", ribbon: "#d9385a", emblem: "reticle" },
  comeback_star: { metal: "#f2a65a", ribbon: "#6b4bd9", emblem: "arrow" },
  biggest_risk_taker: { metal: "#e86b4a", ribbon: "#1f2f6b", emblem: "bolt" },
  clutch_saviour: { metal: "#7fd1be", ribbon: "#b8342e", emblem: "shield" },
  teamwork_anchor: { metal: "#8ab4f8", ribbon: "#c98a32", emblem: "anchor" }
});

export function paintMedallion(canvas, medalId, size = 72) {
  const st = MEDAL_STYLE[medalId] || MEDAL_STYLE.zero_mistake_ace;
  const dpr = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * 1.25 * dpr);
  canvas.style.width = `${size}px`;
  canvas.style.height = `${Math.round(size * 1.25)}px`;
  const c = canvas.getContext("2d");
  if (!c) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cx = size / 2;
  const cy = size * 0.72;
  const r = size * 0.38;

  // Ribbon tails
  c.fillStyle = st.ribbon;
  c.beginPath();
  c.moveTo(cx - r * 0.75, 0);
  c.lineTo(cx - r * 0.1, 0);
  c.lineTo(cx + r * 0.25, cy - r * 0.6);
  c.lineTo(cx - r * 0.35, cy - r * 0.45);
  c.closePath();
  c.fill();
  c.fillStyle = shade(st.ribbon, -0.25);
  c.beginPath();
  c.moveTo(cx + r * 0.75, 0);
  c.lineTo(cx + r * 0.1, 0);
  c.lineTo(cx - r * 0.25, cy - r * 0.6);
  c.lineTo(cx + r * 0.35, cy - r * 0.45);
  c.closePath();
  c.fill();

  // Metal disc with bevel + reeded edge
  const g = c.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  g.addColorStop(0, shade(st.metal, 0.55));
  g.addColorStop(0.55, st.metal);
  g.addColorStop(1, shade(st.metal, -0.45));
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = shade(st.metal, -0.55);
  c.lineWidth = 1;
  for (let i = 0; i < 36; i += 1) {
    const a = (i / 36) * Math.PI * 2;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
    c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    c.stroke();
  }
  c.fillStyle = rgba(st.ribbon, 0.2);
  c.beginPath();
  c.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
  c.fill();

  // Emblem
  c.fillStyle = shade(st.ribbon, -0.3);
  c.strokeStyle = shade(st.ribbon, -0.3);
  c.lineWidth = Math.max(2, r * 0.12);
  const e = r * 0.5;
  c.beginPath();
  if (st.emblem === "star") {
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const rr = i % 2 ? e * 0.45 : e;
      c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    c.closePath();
    c.fill();
  } else if (st.emblem === "reticle") {
    c.arc(cx, cy, e * 0.7, 0, Math.PI * 2);
    c.moveTo(cx - e, cy);
    c.lineTo(cx + e, cy);
    c.moveTo(cx, cy - e);
    c.lineTo(cx, cy + e);
    c.stroke();
  } else if (st.emblem === "arrow") {
    c.moveTo(cx, cy - e);
    c.lineTo(cx + e * 0.8, cy);
    c.lineTo(cx + e * 0.3, cy);
    c.lineTo(cx + e * 0.3, cy + e);
    c.lineTo(cx - e * 0.3, cy + e);
    c.lineTo(cx - e * 0.3, cy);
    c.lineTo(cx - e * 0.8, cy);
    c.closePath();
    c.fill();
  } else if (st.emblem === "bolt") {
    c.moveTo(cx + e * 0.2, cy - e);
    c.lineTo(cx - e * 0.6, cy + e * 0.1);
    c.lineTo(cx - e * 0.05, cy + e * 0.1);
    c.lineTo(cx - e * 0.25, cy + e);
    c.lineTo(cx + e * 0.6, cy - e * 0.15);
    c.lineTo(cx + e * 0.05, cy - e * 0.15);
    c.closePath();
    c.fill();
  } else if (st.emblem === "shield") {
    c.moveTo(cx, cy - e);
    c.lineTo(cx + e * 0.8, cy - e * 0.6);
    c.quadraticCurveTo(cx + e * 0.7, cy + e * 0.6, cx, cy + e);
    c.quadraticCurveTo(cx - e * 0.7, cy + e * 0.6, cx - e * 0.8, cy - e * 0.6);
    c.closePath();
    c.fill();
  } else {
    c.arc(cx, cy - e * 0.7, e * 0.22, 0, Math.PI * 2);
    c.moveTo(cx, cy - e * 0.5);
    c.lineTo(cx, cy + e * 0.85);
    c.moveTo(cx - e * 0.75, cy + e * 0.2);
    c.quadraticCurveTo(cx - e * 0.6, cy + e * 0.95, cx, cy + e * 0.85);
    c.quadraticCurveTo(cx + e * 0.6, cy + e * 0.95, cx + e * 0.75, cy + e * 0.2);
    c.stroke();
  }

  // Specular glint
  c.fillStyle = "rgba(250, 246, 236, 0.35)";
  c.beginPath();
  c.ellipse(cx - r * 0.35, cy - r * 0.45, r * 0.28, r * 0.12, -0.6, 0, Math.PI * 2);
  c.fill();
}

export function renderMedallionStrip(host, medallions = [], { size = 72, onlyMine = false } = {}) {
  const list = (Array.isArray(medallions) ? medallions : []).filter((m) => !onlyMine || m.is_me);
  if (!host || !list.length) return null;
  const strip = el("div", "live-medallion-strip");
  for (const m of list) {
    const card = el("div", `live-medallion-card ${m.is_me ? "is-me" : ""}`);
    const cvs = document.createElement("canvas");
    cvs.setAttribute("aria-hidden", "true");
    paintMedallion(cvs, m.id, size);
    card.appendChild(cvs);
    card.appendChild(el("strong", "live-medallion-title", m.title));
    card.appendChild(el("span", "live-medallion-name", m.is_me ? "YOU!" : m.display_name || ""));
    card.appendChild(el("small", "live-medallion-desc", m.desc || ""));
    strip.appendChild(card);
  }
  host.appendChild(strip);
  return strip;
}
