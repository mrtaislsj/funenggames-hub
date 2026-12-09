import { startSiteWideChristmasBgm } from "./xmas-midi.js?v=3";

/**
 * Seasonal Christmas Side-HUD Decorations (Dec 18 – Dec 31, HK Time)
 * ------------------------------------------------------------------
 * Renders crisp 16-bit raster PNG side garlands + live shimmering/flickering
 * Christmas lights and snow particles along the left & right HUD sides, and
 * loops scape_santa.mid at 20% volume site-wide. Zero SVG.
 */

export function isChristmasHudSeason(nowMs = Date.now()) {
  if (typeof window !== "undefined") {
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.get("xmas_preview") === "1") return true;
    } catch {
      // ignore
    }
  }
  const hk = new Date(nowMs + 8 * 3600 * 1000);
  const month = hk.getUTCMonth() + 1;
  const day = hk.getUTCDate();
  return month === 12 && day >= 18 && day <= 31;
}

function ensureXmasHudStyles() {
  if (document.getElementById("xmasHudInlineStyles")) return;
  const st = document.createElement("style");
  st.id = "xmasHudInlineStyles";
  st.textContent = `
    .xmas-side-hud-layer { position: fixed; inset: 0; pointer-events: none; z-index: 40; overflow: hidden; }
    .xmas-side-garland { position: fixed; top: 76px; width: 64px; height: auto; image-rendering: pixelated; image-rendering: crisp-edges; filter: drop-shadow(0 6px 14px rgba(0,0,0,0.55)); opacity: 0.92; }
    .xmas-side-garland.left { left: 0; }
    .xmas-side-garland.right { right: 0; }
    .xmas-hud-canvas { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .xmas-bgm-pill { position: fixed; bottom: 12px; left: 12px; z-index: 45; pointer-events: auto; min-height: 0; padding: 5px 11px; border-radius: 999px; border: 1.5px solid rgba(253, 224, 71, 0.78); background: rgba(15, 23, 42, 0.86); backdrop-filter: blur(8px); color: #fef08a; font-size: 11.5px; font-weight: 800; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.45); }
    @media (max-width: 1280px) { .xmas-side-garland { display: none; } }
  `;
  document.head.appendChild(st);
}

export function initChristmasSideHud() {
  if (!isChristmasHudSeason()) return { active: false };
  const bgmCtrl = startSiteWideChristmasBgm({ volume: 0.2 });
  if (document.getElementById("xmasSideHudLayer")) return { active: true, bgm: bgmCtrl };

  ensureXmasHudStyles();
  const layer = document.createElement("div");
  layer.id = "xmasSideHudLayer";
  layer.className = "xmas-side-hud-layer";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = `
    <img class="xmas-side-garland left" src="/hub/assets/xmas/xmas_garland_left.png?v=1" alt="" />
    <img class="xmas-side-garland right" src="/hub/assets/xmas/xmas_garland_right.png?v=1" alt="" />
    <canvas id="xmasHudCanvas" class="xmas-hud-canvas"></canvas>
    <button type="button" id="xmasBgmToggleBtn" class="xmas-bgm-pill" title="Toggle Christmas Theme (20% volume)">
      ${bgmCtrl?.isMuted() ? "🎄 BGM Off" : "🎄 Xmas BGM (20%)"}
    </button>
  `;
  document.body.appendChild(layer);

  const bgmBtn = layer.querySelector("#xmasBgmToggleBtn");
  bgmBtn?.addEventListener("click", () => {
    if (!bgmCtrl) return;
    bgmCtrl.setMuted(!bgmCtrl.isMuted());
    if (bgmBtn) bgmBtn.textContent = bgmCtrl.isMuted() ? "🎄 BGM Off" : "🎄 Xmas BGM (20%)";
  });
  bgmCtrl?.getPlayer?.()?.subscribe((st) => {
    if (bgmBtn) bgmBtn.textContent = st.muted ? "🎄 BGM Off" : "🎄 Xmas BGM (20%)";
  });

  const cvs = layer.querySelector("#xmasHudCanvas");
  const ctx = cvs.getContext("2d");

  const BULB_COLORS = ["#ef4444", "#fde047", "#4ade80", "#38bdf8", "#f472b6"];
  const snowflakes = Array.from({ length: 44 }, (_, i) => ({
    side: i % 2 === 0 ? "left" : "right",
    xFrac: Math.random(),
    y: Math.random(),
    speed: 0.04 + Math.random() * 0.06,
    drift: Math.random() * Math.PI * 2,
    size: i % 3 === 0 ? 4 : 2.5,
    color: i % 5 === 0 ? "#fef08a" : "#ffffff"
  }));

  function resize() {
    cvs.width = window.innerWidth;
    cvs.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    const W = cvs.width;
    const H = cvs.height;
    ctx.clearRect(0, 0, W, H);

    if (!document.body.classList.contains("fx-off")) {
      const t = ts / 1000;
      const sideBand = Math.min(96, Math.max(44, W * 0.08));

      // 1. Shimmering / flickering 16-bit Christmas fairy bulbs down left & right HUD sides
      const bulbCount = Math.max(8, Math.floor(H / 56));
      for (const side of [0, 1]) {
        for (let i = 0; i < bulbCount; i += 1) {
          const by = 28 + i * 54;
          const sway = Math.sin(by * 0.03 + side * 2) * 8;
          const bx = side === 0 ? 18 + sway : W - 18 - sway;
          const col = BULB_COLORS[(i + side * 2) % BULB_COLORS.length];
          // Organic shimmering + subtle crisp flicker
          const shimmer = 0.45 + 0.55 * (Math.sin(t * 3.8 + i * 1.15 + side) * 0.5 + 0.5);
          const flicker = Math.sin(t * 19.0 + i * 7.3) > 0.92 ? 0.55 : 1.0;
          const alpha = shimmer * flicker;

          // Warm outer halo glow
          ctx.fillStyle = col;
          ctx.globalAlpha = alpha * 0.34;
          ctx.beginPath();
          ctx.arc(bx, by, 12, 0, Math.PI * 2);
          ctx.fill();

          // Crisp pixel bulb body + specular glint
          ctx.globalAlpha = 0.65 + alpha * 0.35;
          ctx.fillRect(Math.round(bx - 3), Math.round(by - 4), 6, 8);
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = alpha * 0.9;
          ctx.fillRect(Math.round(bx - 2), Math.round(by - 2), 2, 2);
        }
      }

      // 2. Drifting 32-bit winter snowflakes & golden sparkles on both HUD sides
      snowflakes.forEach((sf) => {
        sf.y += sf.speed * dt;
        if (sf.y > 1.03) {
          sf.y = -0.02;
          sf.xFrac = Math.random();
        }
        const xBase = sf.side === "left" ? sf.xFrac * sideBand : W - sf.xFrac * sideBand;
        const px = xBase + Math.sin(t * 1.8 + sf.drift) * 9;
        const py = sf.y * H;
        ctx.fillStyle = sf.color;
        ctx.globalAlpha = 0.45 + 0.4 * (Math.sin(t * 3 + sf.drift) * 0.5 + 0.5);
        ctx.fillRect(Math.round(px), Math.round(py), sf.size, sf.size);
      });
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return { active: true };
}
