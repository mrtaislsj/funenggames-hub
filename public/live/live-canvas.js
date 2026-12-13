// 32-Bit Procedural HTML5 <canvas> Theme, Icon, Shape, Chart, Word Cloud, Slider, Pin & Podium Engine
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this file.

import { parseEquippedPokemonId } from "../safari/safari-roster.js";

export const LIVE_THEME_LIST = Object.freeze([
  { id: "stadium", name: "Pokemon Arena", sub: "Poke-grid turf & stadium floodlights", accent: "#38bdf8" },
  { id: "synthwave", name: "80s Synthwave", sub: "Neon sunset grid & palm horizon", accent: "#f43f5e" },
  { id: "castle", name: "Medieval Keep", sub: "Stone battlements & pixel torches", accent: "#f59e0b" },
  { id: "arcade", name: "16-Bit Arcade", sub: "CRT bezel & high-score starfield", accent: "#00f0ff" },
  { id: "safari", name: "Tropical Safari", sub: "Tall grass, waterfall & explorer wood", accent: "#84cc16" },
  { id: "space", name: "Starfleet Command", sub: "Deep space parallax & tactical grid", accent: "#60a5fa" },
  { id: "gameshow", name: "TV Quiz Spotlight", sub: "Gold curtains & sweeping spotlights", accent: "#fbbf24" },
  { id: "classroom", name: "Chalkboard & Wood", sub: "High-contrast slate & wooden ruler", accent: "#86efac" }
]);

export const CHOICE_COLORS = Object.freeze([
  "#dc2626",
  "#2563eb",
  "#d97706",
  "#16a34a",
  "#9333ea",
  "#0891b2"
]);

/* =========================================================================
   1. 12x12 PIXEL ART ICON RENDERER (ZERO EMOJI / ZERO SVG)
   ========================================================================= */

const PAL = {
  K: "#080d1a",
  W: "#ffffff",
  S: "#cbd5e1",
  N: "#64748b",
  R: "#ef4444",
  D: "#991b1b",
  G: "#22c55e",
  E: "#15803d",
  Y: "#facc15",
  T: "#d97706",
  M: "#92400e",
  C: "#22d3ee",
  B: "#2563eb",
  P: "#ec4899",
  V: "#a855f7"
};

const PIXEL_ICONS = {
  broadcast: [
    "..CC....CC..",
    ".C..C..C..C.",
    "C.CC.KK.CC.C",
    "C.C.KRRK.C.C",
    "C.C.KRRK.C.C",
    "..C..KK..C..",
    ".....KK.....",
    "....KSSK....",
    "....KSSK....",
    "...KSSSSK...",
    "..KKKKKKKK..",
    "............"
  ],
  lock: [
    "...KKKKKK...",
    "..KSSSSSSK..",
    "..KSKKKKKS..",
    "..KSK..KSK..",
    ".KKKKKKKKKK.",
    ".KYYYYYYYYK.",
    ".KYYYKKYYYK.",
    ".KYYYKKYYYK.",
    ".KYYYYYYYYK.",
    ".KTTTTTTTTK.",
    ".KKKKKKKKKK.",
    "............"
  ],
  warning: [
    ".....KK.....",
    "....KYYK....",
    "....KYYK....",
    "...KYYYYK...",
    "...KYKKYK...",
    "..KYYKKYYK..",
    "..KYYKKYYK..",
    ".KYYYYYYYYK.",
    ".KYYYKKYYYK.",
    "KYYYYYYYYYYK",
    "KKKKKKKKKKKK",
    "............"
  ],
  trophy_1: [
    "KKKKKKKKKKKK",
    "KYYYYYYYYYYK",
    "KYKYYWWYYKYK",
    ".KKYYYYYYKK.",
    "..KYYYYYYK..",
    "...KYYYYK...",
    "....KYYK....",
    "....KYYK....",
    "..KKTTTTKK..",
    ".KYYYYYYYYK.",
    ".KKKKKKKKKK.",
    "............"
  ],
  trophy_2: [
    "KKKKKKKKKKKK",
    "KSSSSSSSSSSK",
    "KSKSSWWSSKSK",
    ".KKSSSSSSKK.",
    "..KSSSSSSK..",
    "...KSSSSK...",
    "....KSSK....",
    "....KSSK....",
    "..KKNNNNKK..",
    ".KSSSSSSSSK.",
    ".KKKKKKKKKK.",
    "............"
  ],
  trophy_3: [
    "KKKKKKKKKKKK",
    "KTTTTTTTTTTK",
    "KTKTTWWTTKTK",
    ".KKTTTTTTKK.",
    "..KTTTTTTK..",
    "...KTTTTK...",
    "....KTTK....",
    "....KTTK....",
    "..KKMMMMKK..",
    ".KTTTTTTTTK.",
    ".KKKKKKKKKK.",
    "............"
  ],
  coin: [
    "...KKKKKK...",
    "..KYYYYYYK..",
    ".KYYWWWWYYK.",
    "KYYWYYYYWYYK",
    "KYYWYYYYYYYYK",
    "KYYWYYYYWYYK",
    "KYYYWWWWYYYK",
    ".KTTTTTTTTK.",
    "..KKKKKKKK..",
    "............",
    "............",
    "............"
  ],
  bond: [
    "...KKKKKK...",
    "..KCCCCCCK..",
    ".KCCWWWWCCK.",
    "KCCWBBBBWCCK",
    "KCCBBBBBBCCK",
    "KCCBBBBBBCCK",
    ".KCCBBBBCCK.",
    "..KCCCCCCK..",
    "...KKKKKK...",
    "............",
    "............",
    "............"
  ],
  audio_on: [
    "....KK..C...",
    "...KWWK..C..",
    ".KKWWWK.C.C.",
    "KWWWWWK.C.C.",
    "KWWWWWK.C.C.",
    ".KKWWWK.C.C.",
    "...KWWK..C..",
    "....KK..C...",
    "............",
    "............",
    "............",
    "............"
  ],
  audio_off: [
    "....KK......",
    "...KWWK.R.R.",
    ".KKWWWK..R..",
    "KWWWWWK.R.R.",
    "KWWWWWK.....",
    ".KKWWWK.....",
    "...KWWK.....",
    "....KK......",
    "............",
    "............",
    "............",
    "............"
  ],
  pin: [
    "...KKKKKK...",
    "..KRRRRRRK..",
    ".KRRWWWWRRK.",
    ".KRRWKKWRRK.",
    ".KRRWWWWRRK.",
    "..KRRRRRRK..",
    "...KRRRRK...",
    "....KRRK....",
    "....KSSK....",
    ".....KK.....",
    "............",
    "............"
  ],
  clock: [
    "...KKKKKK...",
    "..KWWWWWWK..",
    ".KWWKKKKWWK.",
    "KWWK..K..WWK",
    "KWWK..K..WWK",
    "KWWK..KKKWWK",
    "KWWK.....WWK",
    ".KWWKKKKWWK.",
    "..KWWWWWWK..",
    "...KKKKKK...",
    "............",
    "............"
  ],
  players: [
    "...KKKK.....",
    "..KCCCCK.KK.",
    "..KCCCCKKYYK",
    "...KKKK.KYYK",
    ".KKKKKKKKKK.",
    "KCCCCCCCCYYK",
    "KCCCCCCCCYYK",
    "KKKKKKKKKKKK",
    "............",
    "............",
    "............",
    "............"
  ],
  check: [
    "............",
    ".........KK.",
    "........KGGK",
    ".......KGGK.",
    "..KK..KGGK..",
    ".KGGKKGGK...",
    "KGGGGGGK....",
    ".KGGGGK.....",
    "..KKKK......",
    "............",
    "............",
    "............"
  ],
  cross: [
    ".KK......KK.",
    "KRRK....KRRK",
    ".KRRK..KRRK.",
    "..KRRKKRRK..",
    "...KRRRRK...",
    "...KRRRRK...",
    "..KRRKKRRK..",
    ".KRRK..KRRK.",
    "KRRK....KRRK",
    ".KK......KK.",
    "............",
    "............"
  ],
  arrow_up: [
    ".....KK.....",
    "....KCCK....",
    "...KCCCCK...",
    "..KCCCCCCK..",
    ".KCCCCCCCCK.",
    "KKKKKKKKKKKK",
    "....KCCK....",
    "....KCCK....",
    "....KCCK....",
    "....KKKK....",
    "............",
    "............"
  ],
  arrow_down: [
    "....KKKK....",
    "....KCCK....",
    "....KCCK....",
    "....KCCK....",
    "KKKKKKKKKKKK",
    ".KCCCCCCCCK.",
    "..KCCCCCCK..",
    "...KCCCCK...",
    "....KCCK....",
    ".....KK.....",
    "............",
    "............"
  ],
  pokeball: [
    "...KKKKKK...",
    "..KRRRRRRK..",
    ".KRRRRRRRRK.",
    "KRRRRRRRRRRK",
    "KKKKKWWKKKKK",
    "KKKKWWWWKKKK",
    "KWWWWKKWWWWK",
    ".KWWWWWWWWK.",
    "..KWWWWWWK..",
    "...KKKKKK...",
    "............",
    "............"
  ]
};

export function paintLivePixelIcon(cvs, name, scale = 2) {
  const rows = PIXEL_ICONS[name] || PIXEL_ICONS.broadcast;
  cvs.width = 12 * scale;
  cvs.height = 12 * scale;
  cvs.classList.add("live-pixel-canvas");
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const hex = PAL[row[x]];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return cvs;
}

export function createLivePixelIconCanvas(name, scale = 2) {
  const cvs = document.createElement("canvas");
  cvs.setAttribute("aria-hidden", "true");
  return paintLivePixelIcon(cvs, name, scale);
}

/* =========================================================================
   2. GEOMETRIC CHOICE SHAPES & SAFARI COMPANION RENDERER
   ========================================================================= */

export function createChoiceShapeCanvas(index, size = 34) {
  const cvs = document.createElement("canvas");
  cvs.width = size;
  cvs.height = size;
  cvs.className = "live-pixel-canvas";
  cvs.setAttribute("aria-hidden", "true");
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const pad = Math.max(4, Math.round(size * 0.14));
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - pad;

  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#080d1a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();

  const shapeIdx = ((index % 6) + 6) % 6;
  if (shapeIdx === 0) {
    // Triangle
    ctx.moveTo(cx, pad);
    ctx.lineTo(size - pad, size - pad);
    ctx.lineTo(pad, size - pad);
    ctx.closePath();
  } else if (shapeIdx === 1) {
    // Diamond
    ctx.moveTo(cx, pad);
    ctx.lineTo(size - pad, cy);
    ctx.lineTo(cx, size - pad);
    ctx.lineTo(pad, cy);
    ctx.closePath();
  } else if (shapeIdx === 2) {
    // Circle
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  } else if (shapeIdx === 3) {
    // Square
    ctx.rect(pad, pad, size - pad * 2, size - pad * 2);
  } else if (shapeIdx === 4) {
    // 5-Point Star
    for (let i = 0; i < 10; i += 1) {
      const rad = i % 2 === 0 ? r : r * 0.46;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    // Hexagon
    for (let i = 0; i < 6; i += 1) {
      const ang = (i * Math.PI) / 3;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  ctx.fill();
  ctx.stroke();
  return cvs;
}

export function createCompanionElement(petId, size = 36) {
  const wrap = document.createElement("span");
  wrap.style.display = "inline-flex";
  wrap.style.alignItems = "center";
  wrap.style.justifyContent = "center";
  wrap.style.width = `${size}px`;
  wrap.style.height = `${size}px`;
  wrap.style.flexShrink = "0";

  const parsed = petId ? parseEquippedPokemonId(petId) : null;
  if (parsed?.urls) {
    const img = document.createElement("img");
    img.alt = parsed.displayName || "Pokemon";
    img.style.maxWidth = `${size}px`;
    img.style.maxHeight = `${size}px`;
    img.style.imageRendering = "pixelated";
    img.decoding = "async";
    img.onerror = () => {
      if (img.src !== parsed.urls.fallbackPngUrl) {
        img.src = parsed.urls.fallbackPngUrl;
      } else {
        wrap.innerHTML = "";
        wrap.appendChild(createLivePixelIconCanvas("pokeball", Math.max(2, Math.floor(size / 12))));
      }
    };
    img.src = parsed.urls.animUrl;
    wrap.appendChild(img);
    return wrap;
  }

  wrap.appendChild(createLivePixelIconCanvas("pokeball", Math.max(2, Math.floor(size / 12))));
  return wrap;
}

/* =========================================================================
   3. 8 SWITCHABLE 32-BIT PROCEDURAL ROOM THEME BACKDROPS
   ========================================================================= */

export function mountLiveThemeBackdrop(canvas, getThemeId) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  let rafId = 0;
  let running = true;

  // Low-res pixel art buffer scaled cleanly to full viewport for authentic 32-bit look
  const stars = Array.from({ length: 65 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    s: (i % 3) + 1,
    v: 0.015 + (i % 5) * 0.008
  }));

  function resize() {
    const scaleDown = 3;
    const w = Math.max(240, Math.floor(window.innerWidth / scaleDown));
    const h = Math.max(160, Math.floor(window.innerHeight / scaleDown));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }
  resize();
  window.addEventListener("resize", resize);

  function drawFrame(ts) {
    if (!running) return;
    if (document.hidden) {
      rafId = requestAnimationFrame(drawFrame);
      return;
    }
    const t = ts * 0.001;
    const w = canvas.width;
    const h = canvas.height;
    ctx.imageSmoothingEnabled = false;

    const theme = typeof getThemeId === "function" ? getThemeId() : String(getThemeId || "stadium");
    document.body?.setAttribute("data-live-theme", theme);

    if (theme === "synthwave") {
      const grad = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      grad.addColorStop(0, "#120428");
      grad.addColorStop(0.6, "#3b0764");
      grad.addColorStop(1, "#be185d");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Sliced retro sun
      const sunR = Math.round(Math.min(w, h) * 0.22);
      const sunY = Math.round(h * 0.48);
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(w / 2, sunY, sunR, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#3b0764";
      for (let sy = sunY - 4; sy > sunY - sunR; sy -= 7) {
        ctx.fillRect(w / 2 - sunR, sy, sunR * 2, 2);
      }

      // Neon grid floor
      const hy = Math.round(h * 0.56);
      ctx.fillStyle = "#14052b";
      ctx.fillRect(0, hy, w, h - hy);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(0, hy, w, 2);
      const scroll = (t * 22) % 14;
      for (let y = hy + Math.floor(scroll); y < h; y += 14) {
        ctx.fillStyle = "rgba(244, 63, 94, 0.42)";
        ctx.fillRect(0, y, w, 1);
      }
      for (let i = -8; i <= 8; i += 1) {
        ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(w / 2 + i * 12, hy);
        ctx.lineTo(w / 2 + i * 54, h);
        ctx.stroke();
      }
    } else if (theme === "castle") {
      ctx.fillStyle = "#16121d";
      ctx.fillRect(0, 0, w, h);
      // Stone brick rows
      ctx.fillStyle = "#221c2b";
      for (let y = 0; y < h; y += 16) {
        const offset = (y / 16) % 2 === 0 ? 0 : 12;
        for (let x = -12; x < w; x += 24) {
          ctx.fillRect(x + offset + 1, y + 1, 22, 14);
        }
      }
      // Battlements silhouette along bottom
      ctx.fillStyle = "#0e0b13";
      ctx.fillRect(0, h - 22, w, 22);
      for (let x = 0; x < w; x += 20) {
        ctx.fillRect(x, h - 30, 12, 8);
      }
      // Flickering pixel torches
      const torchXs = [Math.round(w * 0.12), Math.round(w * 0.88)];
      for (const tx of torchXs) {
        const ty = Math.round(h * 0.38);
        const flick = Math.sin(t * 9 + tx) * 3;
        ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
        ctx.beginPath();
        ctx.arc(tx, ty, 28 + flick, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#78350f";
        ctx.fillRect(tx - 2, ty + 4, 4, 14);
        ctx.fillStyle = "#f97316";
        ctx.fillRect(tx - 4, ty - 4, 8, 8);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(tx - 2, ty - 6 + Math.round(flick * 0.4), 4, 6);
      }
    } else if (theme === "arcade") {
      ctx.fillStyle = "#040714";
      ctx.fillRect(0, 0, w, h);
      for (const st of stars) {
        const sy = ((st.y + t * st.v) % 1) * h;
        const sx = Math.round(st.x * w);
        ctx.fillStyle = st.s === 3 ? "#00f0ff" : st.s === 2 ? "#ff2a85" : "#fde047";
        ctx.fillRect(sx, Math.round(sy), st.s, st.s);
      }
      // CRT neon frame trim
      ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    } else if (theme === "safari") {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
      sky.addColorStop(0, "#0ea5e9");
      sky.addColorStop(1, "#bae6fd");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.55);
      // Distant cliff + animated waterfall
      ctx.fillStyle = "#3f6212";
      ctx.fillRect(0, Math.round(h * 0.45), w, Math.round(h * 0.55));
      const wfX = Math.round(w * 0.78);
      ctx.fillStyle = "#57534e";
      ctx.fillRect(wfX - 18, Math.round(h * 0.26), 36, Math.round(h * 0.26));
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(wfX - 7, Math.round(h * 0.26), 14, Math.round(h * 0.28));
      ctx.fillStyle = "#e0f2fe";
      for (let wy = 0; wy < 28; wy += 7) {
        const yy = Math.round(h * 0.27) + ((wy + Math.floor(t * 24)) % 28);
        ctx.fillRect(wfX - 5, yy, 10, 2);
      }
      // Swaying foreground tall grass blades
      ctx.fillStyle = "#14532d";
      ctx.fillRect(0, h - 24, w, 24);
      ctx.fillStyle = "#22c55e";
      for (let gx = 0; gx < w; gx += 8) {
        const sway = Math.round(Math.sin(t * 2.4 + gx * 0.1) * 2);
        ctx.fillRect(gx + sway, h - 32, 3, 12);
      }
    } else if (theme === "space") {
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, w, h);
      for (const st of stars) {
        const sx = ((st.x + t * st.v * 0.5) % 1) * w;
        ctx.fillStyle = st.s > 1 ? "#93c5fd" : "#e2e8f0";
        ctx.fillRect(Math.round(sx), Math.round(st.y * h), st.s, st.s);
      }
      // Tactical holographic radar rings
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1;
      for (let r = 28; r < Math.min(w, h) * 0.55; r += 28) {
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      const sweep = t * 0.9;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.lineTo(w / 2 + Math.cos(sweep) * 120, h / 2 + Math.sin(sweep) * 120);
      ctx.stroke();
    } else if (theme === "gameshow") {
      ctx.fillStyle = "#240610";
      ctx.fillRect(0, 0, w, h);
      // Crimson velvet curtain folds
      for (let x = 0; x < w; x += 16) {
        ctx.fillStyle = (x / 16) % 2 === 0 ? "#4c0519" : "#380412";
        ctx.fillRect(x, 0, 16, h);
      }
      // Sweeping gold spotlights
      for (const dir of [-1, 1]) {
        const baseX = dir < 0 ? w * 0.18 : w * 0.82;
        const tipX = w * 0.5 + Math.sin(t * 1.4 * dir) * (w * 0.25);
        ctx.fillStyle = "rgba(253, 224, 71, 0.11)";
        ctx.beginPath();
        ctx.moveTo(baseX - 8, h);
        ctx.lineTo(baseX + 8, h);
        ctx.lineTo(tipX + 34, 0);
        ctx.lineTo(tipX - 34, 0);
        ctx.closePath();
        ctx.fill();
      }
      // Marquee studio bulbs along top
      for (let x = 8; x < w; x += 16) {
        const lit = (Math.floor(x / 16) + Math.floor(t * 4)) % 2 === 0;
        ctx.fillStyle = lit ? "#fde047" : "#78350f";
        ctx.fillRect(x, 4, 4, 4);
      }
    } else if (theme === "classroom") {
      // Classic slate chalkboard + wooden ruler border
      ctx.fillStyle = "#1d3829";
      ctx.fillRect(0, 0, w, h);
      // Drifting chalk dust motes
      ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
      for (let i = 0; i < 32; i += 1) {
        const dx = ((stars[i].x * w + Math.sin(t + i) * 6) + w) % w;
        const dy = ((stars[i].y * h - t * 3) % h + h) % h;
        ctx.fillRect(Math.round(dx), Math.round(dy), 2, 1);
      }
      // Wooden frame + ruler ticks along bottom
      ctx.fillStyle = "#92400e";
      ctx.fillRect(0, h - 10, w, 10);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(0, h - 10, w, 2);
      ctx.fillStyle = "#451a03";
      for (let rx = 6; rx < w; rx += 10) {
        ctx.fillRect(rx, h - 8, 1, rx % 30 === 6 ? 5 : 3);
      }
    } else {
      // Default: stadium (Pokemon Championship Arena)
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
      sky.addColorStop(0, "#061224");
      sky.addColorStop(1, "#0c2d48");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.56);

      // Stadium floodlight beams
      for (const lx of [w * 0.14, w * 0.86]) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
        ctx.beginPath();
        ctx.moveTo(lx, 12);
        ctx.lineTo(w * 0.5 - 40, h * 0.65);
        ctx.lineTo(w * 0.5 + 40, h * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#e0f2fe";
        ctx.fillRect(Math.round(lx) - 6, 8, 12, 5);
      }

      // Animated crowd tier
      const crowdY = Math.round(h * 0.46);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, crowdY, w, 18);
      for (let cx = 4; cx < w; cx += 9) {
        const bounce = Math.round(Math.abs(Math.sin(t * 4 + cx)) * 2);
        ctx.fillStyle = cx % 18 === 4 ? "#facc15" : "#38bdf8";
        ctx.fillRect(cx, crowdY + 6 - bounce, 3, 3);
      }

      // Poke-grid emerald turf
      const turfY = crowdY + 18;
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(0, turfY, w, h - turfY);
      ctx.fillStyle = "#047857";
      for (let sx = 0; sx < w; sx += 24) {
        ctx.fillRect(sx, turfY, 12, h - turfY);
      }
      // Center Pokeball field emblem
      const cy = Math.round(turfY + (h - turfY) * 0.48);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
      ctx.fillRect(0, cy, w, 2);
      ctx.beginPath();
      ctx.arc(w / 2, cy + 1, 18, 0, Math.PI * 2);
      ctx.stroke();
    }

    rafId = requestAnimationFrame(drawFrame);
  }

  rafId = requestAnimationFrame(drawFrame);
  return () => {
    running = false;
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", resize);
  };
}

/* =========================================================================
   4. COUNTDOWN GAUGE, BAR CHARTS, WORD CLOUD & CHAMPIONSHIP PODIUM CANVASES
   ========================================================================= */

export function renderCountdownBarCanvas(canvas, remainingSec, totalSec) {
  if (!canvas) return;
  const w = 360;
  const h = 34;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const pct = totalSec > 0 ? Math.max(0, Math.min(1, remainingSec / totalSec)) : 0;
  ctx.fillStyle = "#090d1a";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

  const fillColor = pct > 0.45 ? "#22c55e" : pct > 0.2 ? "#facc15" : "#ef4444";
  const barW = Math.round((w - 10) * pct);
  if (barW > 0) {
    ctx.fillStyle = fillColor;
    ctx.fillRect(5, 5, barW, h - 10);
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(5, 5, barW, 5);
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 15px Orbitron, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${Math.max(0, Math.ceil(remainingSec))}s`, w / 2, h / 2 + 1);
}

export function renderBarChartCanvas(
  canvas,
  { labels = [], counts = [], correctIndices = null, colors = CHOICE_COLORS, summaryText = "" } = {}
) {
  if (!canvas) return;
  const n = Math.max(1, labels.length);
  const w = Math.max(520, n * 95);
  const h = 250;
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = "100%";
  canvas.style.maxWidth = "760px";
  canvas.style.height = "auto";
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = "rgba(7, 11, 26, 0.92)";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  if (summaryText) {
    ctx.fillStyle = "#fde047";
    ctx.font = "900 15px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(summaryText, w / 2, 24);
  }

  const maxCount = Math.max(1, ...counts.map((c) => Number(c) || 0));
  const topY = summaryText ? 46 : 30;
  const bottomY = h - 46;
  const maxBarH = bottomY - topY - 18;
  const slotW = (w - 48) / n;

  for (let i = 0; i < n; i += 1) {
    const val = Number(counts[i]) || 0;
    const barW = Math.min(68, Math.max(24, Math.floor(slotW * 0.62)));
    const bx = Math.round(24 + i * slotW + (slotW - barW) / 2);
    const barH = Math.max(6, Math.round((val / maxCount) * maxBarH));
    const by = bottomY - barH;

    const isCorrect = Array.isArray(correctIndices) ? correctIndices.includes(i) : null;
    const col = colors[i % colors.length] || "#38bdf8";
    ctx.globalAlpha = isCorrect === false ? 0.36 : 1;
    ctx.fillStyle = col;
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(bx, by, barW, 5);
    ctx.globalAlpha = 1;

    if (isCorrect === true) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.strokeRect(bx - 2, by - 2, barW + 4, barH + 4);
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 15px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(val), bx + barW / 2, by - 7);

    const shortLbl = String(labels[i] ?? "").slice(0, 14);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "800 12.5px Nunito, sans-serif";
    ctx.fillText(shortLbl, bx + barW / 2, bottomY + 18);
  }
}

export function renderWordCloudCanvas(canvas, words = []) {
  if (!canvas) return;
  const w = 780;
  const h = 360;
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = "100%";
  canvas.style.maxWidth = "780px";
  canvas.style.height = "auto";

  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "rgba(8, 13, 30, 0.94)";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(9, 9, w - 18, h - 18);

  if (!words.length) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "800 18px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("WAITING FOR WORD SUBMISSIONS...", w / 2, h / 2);
    return;
  }

  const palette = ["#fde047", "#38bdf8", "#4ade80", "#f472b6", "#fb923c", "#c084fc", "#ffffff"];
  const maxFreq = Math.max(1, ...words.map((x) => Number(x.count) || 1));
  const placed = [];

  function overlaps(box) {
    if (box.x < 18 || box.y < 18 || box.x + box.w > w - 18 || box.y + box.h > h - 18) return true;
    return placed.some(
      (p) =>
        box.x < p.x + p.w + 8 &&
        box.x + box.w + 8 > p.x &&
        box.y < p.y + p.h + 6 &&
        box.y + box.h + 6 > p.y
    );
  }

  words.slice(0, 42).forEach((entry, idx) => {
    const ratio = (Number(entry.count) || 1) / maxFreq;
    const fontSize = Math.round(16 + ratio * 30);
    ctx.font = `900 ${fontSize}px Nunito, "Noto Sans TC", sans-serif`;
    const label = entry.count > 1 ? `${entry.text} (${entry.count})` : entry.text;
    const tw = Math.ceil(ctx.measureText(label).width);
    const th = Math.ceil(fontSize * 1.15);

    for (let step = 0; step < 340; step += 1) {
      const angle = step * 0.42 + idx * 1.1;
      const radius = step * 1.45;
      const cx = w / 2 + Math.cos(angle) * radius * 1.45;
      const cy = h / 2 + Math.sin(angle) * radius * 0.82;
      const candidate = { x: cx - tw / 2, y: cy - th / 2, w: tw, h: th };
      if (!overlaps(candidate)) {
        placed.push(candidate);
        ctx.fillStyle = palette[idx % palette.length];
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(label, candidate.x, candidate.y);
        break;
      }
    }
  });
}

export function renderPodiumCanvas(canvas, podiumList = []) {
  if (!canvas) return;
  const w = 720;
  const h = 290;
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = "100%";
  canvas.style.maxWidth = "720px";
  canvas.style.height = "auto";
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = "rgba(7, 12, 28, 0.92)";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  // Pixel confetti
  const confettiCols = ["#fde047", "#38bdf8", "#f43f5e", "#4ade80", "#c084fc"];
  for (let i = 0; i < 48; i += 1) {
    ctx.fillStyle = confettiCols[i % confettiCols.length];
    ctx.fillRect((i * 53) % (w - 16) + 8, (i * 29) % 85 + 8, 5, 5);
  }

  // Order on stage: 2nd (left), 1st (center), 3rd (right)
  const slots = [
    { rank: 2, player: podiumList[1] || null, x: 110, barH: 105, col: "#94a3b8", trim: "#e2e8f0" },
    { rank: 1, player: podiumList[0] || null, x: 285, barH: 148, col: "#ca8a04", trim: "#fef08a" },
    { rank: 3, player: podiumList[2] || null, x: 460, barH: 82, col: "#9a3412", trim: "#fdba74" }
  ];

  const baseY = h - 18;
  for (const s of slots) {
    const bw = 150;
    const by = baseY - s.barH;
    ctx.fillStyle = s.col;
    ctx.fillRect(s.x, by, bw, s.barH);
    ctx.fillStyle = s.trim;
    ctx.fillRect(s.x, by, bw, 7);
    ctx.strokeStyle = "#080d1a";
    ctx.lineWidth = 3;
    ctx.strokeRect(s.x, by, bw, s.barH);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 26px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`#${s.rank}`, s.x + bw / 2, by + 38);

    if (s.player) {
      const name = String(s.player.display_name || "Player").slice(0, 14);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 15px Nunito, sans-serif";
      ctx.fillText(name, s.x + bw / 2, by - 26);

      ctx.fillStyle = "#fde047";
      ctx.font = "900 13px Orbitron, sans-serif";
      ctx.fillText(`${s.player.score || 0} pts`, s.x + bw / 2, by - 9);

      if (s.player.total_coins) {
        ctx.fillStyle = "#080d1a";
        ctx.fillRect(s.x + 14, baseY - 30, bw - 28, 22);
        ctx.fillStyle = "#86efac";
        ctx.font = "900 11.5px Orbitron, sans-serif";
        ctx.fillText(`+${s.player.total_coins}C / +${s.player.total_bonds}B`, s.x + bw / 2, baseY - 15);
      }
    } else {
      ctx.fillStyle = "#64748b";
      ctx.font = "800 13px Nunito, sans-serif";
      ctx.fillText("---", s.x + bw / 2, by - 14);
    }
  }
}

/* =========================================================================
   5. INTERACTIVE 32-BIT SLIDER CANVAS & INTERACTIVE PIN IMAGE CANVAS
   ========================================================================= */

export function mountInteractiveSliderCanvas(
  container,
  {
    min = 0,
    max = 100,
    step = 1,
    unit = "",
    initialValue = null,
    disabled = false,
    revealTarget = null,
    revealMargin = 0,
    submittedValues = [],
    onChange = null
  } = {}
) {
  container.innerHTML = "";
  const cvs = document.createElement("canvas");
  const w = 640;
  const h = 110;
  cvs.width = w;
  cvs.height = h;
  cvs.style.width = "100%";
  cvs.style.maxWidth = "640px";
  cvs.style.height = "auto";
  cvs.style.touchAction = "none";
  cvs.style.cursor = disabled ? "default" : "ew-resize";
  const ctx = cvs.getContext("2d");

  let currentVal =
    initialValue !== null && Number.isFinite(Number(initialValue))
      ? Number(initialValue)
      : Math.round((min + max) / 2);

  function snap(val) {
    const clamped = Math.max(min, Math.min(max, val));
    const steps = Math.round((clamped - min) / step);
    const snapped = min + steps * step;
    return Number(Math.max(min, Math.min(max, snapped)).toFixed(4));
  }
  currentVal = snap(currentVal);

  const trackX = 42;
  const trackW = w - 84;
  const trackY = 58;

  function valToX(v) {
    const ratio = max > min ? (v - min) / (max - min) : 0;
    return trackX + Math.max(0, Math.min(1, ratio)) * trackW;
  }

  function paint() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "rgba(8, 13, 30, 0.94)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // Value header
    const unitSuffix = unit ? ` ${unit}` : "";
    ctx.fillStyle = "#fde047";
    ctx.font = "900 20px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${currentVal}${unitSuffix}`, w / 2, 28);

    // Base track
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(trackX, trackY - 7, trackW, 14);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.strokeRect(trackX, trackY - 7, trackW, 14);

    // Target margin zone (reveal or host preview)
    if (revealTarget !== null && Number.isFinite(Number(revealTarget))) {
      const x1 = valToX(Number(revealTarget) - Number(revealMargin || 0));
      const x2 = valToX(Number(revealTarget) + Number(revealMargin || 0));
      const tx = valToX(Number(revealTarget));
      ctx.fillStyle = "rgba(34, 197, 94, 0.45)";
      ctx.fillRect(Math.min(x1, x2), trackY - 12, Math.max(6, Math.abs(x2 - x1)), 24);
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(tx - 2, trackY - 16, 4, 32);
    }

    // Classmate dots on projector reveal
    if (Array.isArray(submittedValues)) {
      for (const sv of submittedValues) {
        const sx = valToX(sv.value);
        ctx.fillStyle = sv.is_correct ? "#4ade80" : "#f43f5e";
        ctx.fillRect(Math.round(sx) - 4, trackY - 4, 8, 8);
      }
    }

    // Active fill & 32-bit pixel slider handle
    if (!submittedValues.length) {
      const hx = Math.round(valToX(currentVal));
      ctx.fillStyle = "#2563eb";
      ctx.fillRect(trackX + 2, trackY - 5, Math.max(0, hx - trackX), 10);

      ctx.fillStyle = "#facc15";
      ctx.fillRect(hx - 11, trackY - 18, 22, 36);
      ctx.strokeStyle = "#080d1a";
      ctx.lineWidth = 3;
      ctx.strokeRect(hx - 11, trackY - 18, 22, 36);
      ctx.fillStyle = "#92400e";
      ctx.fillRect(hx - 2, trackY - 10, 4, 20);
    }

    // Min / Max ticks
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "800 13px Orbitron, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${min}${unitSuffix}`, trackX, h - 12);
    ctx.textAlign = "right";
    ctx.fillText(`${max}${unitSuffix}`, trackX + trackW, h - 12);
  }

  function updateFromEvent(e) {
    if (disabled) return;
    const rect = cvs.getBoundingClientRect();
    const scaleX = w / Math.max(1, rect.width);
    const localX = (e.clientX - rect.left) * scaleX;
    const ratio = Math.max(0, Math.min(1, (localX - trackX) / trackW));
    currentVal = snap(min + ratio * (max - min));
    paint();
    if (typeof onChange === "function") onChange(currentVal);
  }

  let dragging = false;
  cvs.addEventListener("pointerdown", (e) => {
    if (disabled) return;
    dragging = true;
    cvs.setPointerCapture?.(e.pointerId);
    updateFromEvent(e);
  });
  cvs.addEventListener("pointermove", (e) => {
    if (dragging) updateFromEvent(e);
  });
  cvs.addEventListener("pointerup", () => {
    dragging = false;
  });
  cvs.addEventListener("pointercancel", () => {
    dragging = false;
  });

  paint();
  container.appendChild(cvs);
  return {
    getValue: () => currentVal,
    setValue: (v) => {
      currentVal = snap(v);
      paint();
    }
  };
}

export function mountInteractivePinCanvas(
  container,
  {
    imageUrl = "",
    initialPin = null,
    targetZone = null,
    pins = [],
    interactive = true,
    onSelect = null
  } = {}
) {
  container.innerHTML = "";
  const cvs = document.createElement("canvas");
  const w = 640;
  const h = 400;
  cvs.width = w;
  cvs.height = h;
  cvs.style.width = "100%";
  cvs.style.maxWidth = "640px";
  cvs.style.height = "auto";
  cvs.style.borderRadius = "10px";
  cvs.style.border = "3px solid var(--live-border)";
  cvs.style.touchAction = "manipulation";
  cvs.style.cursor = interactive ? "crosshair" : "default";
  const ctx = cvs.getContext("2d");

  let selectedPin = initialPin ? { x: initialPin.x, y: initialPin.y } : null;
  let loadedImg = null;

  function drawPinMarker(px, py, colorHex, labelText = "") {
    const x = Math.round(px);
    const y = Math.round(py);
    // Needle
    ctx.fillStyle = "#080d1a";
    ctx.fillRect(x - 2, y - 10, 4, 11);
    // Pin head
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.arc(x, y - 15, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#080d1a";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 3, y - 18, 3, 3);

    if (labelText) {
      ctx.font = "900 11.5px Nunito, sans-serif";
      const tw = Math.ceil(ctx.measureText(labelText).width) + 10;
      const lx = Math.max(4, Math.min(w - tw - 4, x - tw / 2));
      const ly = Math.max(4, y - 42);
      ctx.fillStyle = "rgba(8, 13, 26, 0.9)";
      ctx.fillRect(lx, ly, tw, 17);
      ctx.strokeStyle = colorHex;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lx, ly, tw, 17);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labelText, lx + tw / 2, ly + 9);
    }
  }

  function paint() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#0b132b";
    ctx.fillRect(0, 0, w, h);

    if (loadedImg) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(loadedImg, 0, 0, w, h);
      ctx.imageSmoothingEnabled = false;
    } else {
      // Tactical fallback grid if no image attached yet
      ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 15px Orbitron, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(imageUrl ? "LOADING IMAGE..." : "TAP CANVAS TO PLACE PIN", w / 2, h / 2);
    }

    if (targetZone && Number.isFinite(targetZone.x) && Number.isFinite(targetZone.y)) {
      const tx = targetZone.x * w;
      const ty = targetZone.y * h;
      const tr = (targetZone.radius || 0.12) * Math.min(w, h);
      ctx.fillStyle = "rgba(34, 197, 94, 0.28)";
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (Array.isArray(pins)) {
      for (const p of pins) {
        const col = p.is_correct === false ? "#ef4444" : "#38bdf8";
        drawPinMarker(p.x * w, p.y * h, col, p.label || "");
      }
    }

    if (selectedPin) {
      drawPinMarker(selectedPin.x * w, selectedPin.y * h, "#facc15", "YOUR PIN");
    }
  }

  if (imageUrl) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      loadedImg = img;
      paint();
    };
    img.onerror = () => {
      // Retry without crossOrigin if third-party CDN blocks CORS canvas read (we never call getImageData)
      const fallbackImg = new Image();
      fallbackImg.onload = () => {
        loadedImg = fallbackImg;
        paint();
      };
      fallbackImg.src = imageUrl;
    };
    img.src = imageUrl;
  }

  cvs.addEventListener("pointerdown", (e) => {
    if (!interactive) return;
    const rect = cvs.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    selectedPin = { x: Number(nx.toFixed(4)), y: Number(ny.toFixed(4)) };
    paint();
    if (typeof onSelect === "function") onSelect(selectedPin);
  });

  paint();
  container.appendChild(cvs);
  return {
    getPin: () => selectedPin,
    repaint: paint
  };
}

/* =========================================================================
   6. PROCEDURAL WEB AUDIO API GAME-SHOW SYNTHESIZER
   ========================================================================= */

export function createLiveAudioController() {
  let ctx = null;
  let enabled = true;

  function ensureCtx() {
    if (!enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, durationSec, type = "square", gainVal = 0.08, delaySec = 0) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delaySec;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  return {
    isEnabled: () => enabled,
    toggle() {
      enabled = !enabled;
      if (enabled) tone(660, 0.09, "triangle", 0.07);
      return enabled;
    },
    play(kind) {
      if (!enabled) return;
      if (kind === "tick") {
        tone(880, 0.05, "square", 0.04);
      } else if (kind === "join") {
        tone(523.25, 0.08, "triangle", 0.07, 0);
        tone(659.25, 0.1, "triangle", 0.07, 0.07);
      } else if (kind === "lock") {
        tone(587.33, 0.07, "square", 0.06, 0);
        tone(880, 0.11, "square", 0.06, 0.06);
      } else if (kind === "reveal") {
        tone(440, 0.1, "triangle", 0.08, 0);
        tone(554.37, 0.1, "triangle", 0.08, 0.09);
        tone(659.25, 0.18, "triangle", 0.09, 0.18);
      } else if (kind === "podium") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          tone(f, 0.18, "square", 0.08, idx * 0.11);
        });
      } else if (kind === "penalty") {
        tone(180, 0.18, "sawtooth", 0.11, 0);
        tone(135, 0.28, "sawtooth", 0.11, 0.16);
      }
    }
  };
}
