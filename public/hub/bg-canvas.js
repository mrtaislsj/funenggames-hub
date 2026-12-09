/**
 * Sleek 4-Sided Cabinet Neon Tube Controller & Synthwave Grid Background
 * ----------------------------------------------------------------------
 * - Drives 4 realistic physical glass neon tubes mounted along the Top, Right,
 *   Bottom, and Left edges of the middle panel (.arcade-cabinet) with realistic
 *   independent electrical flicker and smooth colour cycling:
 *     * Default: 80s Cyberpunk (Electric Cyan, Hot Magenta, Laser Violet, Synth Orange, Acid Teal)
 *     * Christmas (Dec 18 – Jan 1 HKT / ?xmas_preview=1): Emerald Green, Crimson Red & Frost White
 *     * Lunar New Year (Feb 1 – Feb 15 HKT / ?lny_preview=1): Imperial Gold, Royal Purple & Crimson Red
 * - Renders the clean 60fps perspective grid & subtle ambient particles on #neonBgCanvas.
 */

export function getSeasonalHudMode(nowMs = Date.now()) {
  if (typeof window !== "undefined") {
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.get("xmas_preview") === "1") return "xmas";
      if (p.get("lny_preview") === "1") return "lny";
    } catch {
      // ignore
    }
  }
  const hk = new Date(nowMs + 8 * 3600 * 1000);
  const month = hk.getUTCMonth() + 1;
  const day = hk.getUTCDate();
  if ((month === 12 && day >= 18) || (month === 1 && day === 1)) return "xmas";
  if (month === 2 && day >= 1 && day <= 15) return "lny";
  return "cyberpunk";
}

const PALETTES = {
  cyberpunk: [
    { top: [0, 245, 255], right: [255, 30, 142], bottom: [181, 55, 255], left: [0, 245, 255] },
    { top: [255, 30, 142], right: [181, 55, 255], bottom: [0, 245, 255], left: [255, 107, 26] },
    { top: [181, 55, 255], right: [0, 255, 166], bottom: [255, 30, 142], left: [0, 245, 255] },
    { top: [255, 107, 26], right: [255, 30, 142], bottom: [255, 208, 0], left: [181, 55, 255] },
    { top: [0, 255, 166], right: [0, 245, 255], bottom: [255, 42, 133], left: [45, 125, 255] }
  ],
  xmas: [
    { top: [255, 34, 68], right: [0, 232, 108], bottom: [255, 34, 68], left: [0, 232, 108] },
    { top: [0, 232, 108], right: [240, 250, 255], bottom: [0, 232, 108], left: [255, 34, 68] },
    { top: [240, 250, 255], right: [255, 34, 68], bottom: [0, 232, 108], left: [240, 250, 255] },
    { top: [255, 34, 68], right: [0, 232, 108], bottom: [240, 250, 255], left: [255, 34, 68] }
  ],
  lny: [
    { top: [255, 210, 20], right: [255, 28, 56], bottom: [176, 56, 255], left: [255, 28, 56] },
    { top: [255, 28, 56], right: [255, 210, 20], bottom: [255, 28, 56], left: [176, 56, 255] },
    { top: [176, 56, 255], right: [255, 210, 20], bottom: [255, 210, 20], left: [255, 28, 56] }
  ]
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRgb(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t))
  ];
}

function rgbStr(rgb) {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

function rgba(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function createFlickerChannel(seed) {
  return {
    seed,
    nextEvent: 2.2 + (seed * 1.7) % 5.0,
    timer: 0,
    pattern: [],
    patternIdx: 0,
    stepTime: 0,
    intensity: 1
  };
}

function updateFlickerChannel(ch, dt, timeSec) {
  const hum = 0.985 + 0.015 * Math.sin(timeSec * 36 + ch.seed * 4.3);

  if (ch.pattern.length > 0) {
    ch.stepTime += dt;
    const step = ch.pattern[ch.patternIdx];
    ch.intensity = step.level;
    if (ch.stepTime >= step.dur) {
      ch.stepTime = 0;
      ch.patternIdx += 1;
      if (ch.patternIdx >= ch.pattern.length) {
        ch.pattern = [];
        ch.patternIdx = 0;
        ch.intensity = 1;
        ch.nextEvent = 3.2 + Math.random() * 6.8;
        ch.timer = 0;
      }
    }
    return ch.intensity * hum;
  }

  ch.timer += dt;
  if (ch.timer >= ch.nextEvent) {
    const roll = Math.random();
    if (roll < 0.5) {
      ch.pattern = [
        { level: 0.25, dur: 0.045 },
        { level: 0.96, dur: 0.055 },
        { level: 0.16, dur: 0.065 },
        { level: 1.0, dur: 0.04 }
      ];
    } else if (roll < 0.82) {
      ch.pattern = [
        { level: 0.35, dur: 0.06 },
        { level: 0.78, dur: 0.04 },
        { level: 0.22, dur: 0.05 },
        { level: 1.0, dur: 0.04 }
      ];
    } else {
      ch.pattern = [
        { level: 0.14, dur: 0.085 },
        { level: 0.65, dur: 0.035 },
        { level: 0.1, dur: 0.1 },
        { level: 0.9, dur: 0.04 },
        { level: 0.32, dur: 0.045 },
        { level: 1.0, dur: 0.05 }
      ];
    }
    ch.patternIdx = 0;
    ch.stepTime = 0;
  }

  return hum;
}

function mountCabinetNeonFrame() {
  if (typeof document === "undefined") return null;
  const cab = document.querySelector(".arcade-cabinet");
  if (!cab) return null;
  let frame = cab.querySelector(".cabinet-neon-frame");
  if (!frame) {
    frame = document.createElement("div");
    frame.className = "cabinet-neon-frame";
    frame.setAttribute("aria-hidden", "true");
    frame.innerHTML = `
      <span class="neon-tube-rail tube-top"></span>
      <span class="neon-tube-rail tube-right"></span>
      <span class="neon-tube-rail tube-bottom"></span>
      <span class="neon-tube-rail tube-left"></span>
      <span class="neon-tube-cap cap-tl"></span>
      <span class="neon-tube-cap cap-tr"></span>
      <span class="neon-tube-cap cap-br"></span>
      <span class="neon-tube-cap cap-bl"></span>
    `;
    cab.prepend(frame);
  }
  return {
    top: frame.querySelector(".tube-top"),
    right: frame.querySelector(".tube-right"),
    bottom: frame.querySelector(".tube-bottom"),
    left: frame.querySelector(".tube-left")
  };
}

export function initNeonBackground(canvasId = "neonBgCanvas") {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return { setEnabled() {}, isEnabled: () => false };

  const ctx = canvas.getContext("2d");
  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let enabled = localStorage.getItem("arcade_fx") !== "0" && !prefersReduced;
  let width = 0;
  let height = 0;
  let rafId = null;
  let gridOffset = 0;
  let lastTs = performance.now();
  let lastCssSync = 0;

  const seasonMode = getSeasonalHudMode();
  const paletteList = PALETTES[seasonMode] || PALETTES.cyberpunk;
  if (typeof document !== "undefined" && document.body) {
    document.body.dataset.seasonHud = seasonMode;
  }

  const tubes = mountCabinetNeonFrame();

  const flicker = {
    top: createFlickerChannel(1.2),
    right: createFlickerChannel(2.9),
    bottom: createFlickerChannel(4.6),
    left: createFlickerChannel(6.3)
  };

  const particles = [];
  const PARTICLE_COUNT = 42;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getActiveColors(timeSec) {
    const holdSec = 7.5;
    const blendSec = 2.5;
    const cycleSec = holdSec + blendSec;
    const totalIdx = Math.floor(timeSec / cycleSec);
    const localT = timeSec % cycleSec;
    const curr = paletteList[totalIdx % paletteList.length];
    const next = paletteList[(totalIdx + 1) % paletteList.length];
    let blend = 0;
    if (localT > holdSec) {
      const raw = (localT - holdSec) / blendSec;
      blend = raw * raw * (3 - 2 * raw);
    }
    return {
      top: lerpRgb(curr.top, next.top, blend),
      right: lerpRgb(curr.right, next.right, blend),
      bottom: lerpRgb(curr.bottom, next.bottom, blend),
      left: lerpRgb(curr.left, next.left, blend)
    };
  }

  function applyCabinetNeonTubes(colors, intensities, ts) {
    if (tubes) {
      for (const side of ["top", "right", "bottom", "left"]) {
        const el = tubes[side];
        if (!el) continue;
        const c = colors[side];
        const op = Math.max(0.14, Math.min(1, intensities[side]));
        el.style.setProperty("--tube-col", rgbStr(c));
        el.style.setProperty("--tube-glow", rgba(c, 0.72));
        el.style.setProperty("--tube-soft", rgba(c, 0.32));
        el.style.opacity = op.toFixed(3);
      }
    }
    if (ts - lastCssSync >= 140) {
      lastCssSync = ts;
      const root = document.documentElement;
      if (root) {
        root.style.setProperty("--hud-neon-a", rgbStr(colors.top));
        root.style.setProperty("--hud-neon-b", rgbStr(colors.right));
        root.style.setProperty("--hud-neon-c", rgbStr(colors.bottom));
        root.style.setProperty("--hud-neon-a-glow", rgba(colors.top, 0.22));
        root.style.setProperty("--hud-neon-b-glow", rgba(colors.right, 0.22));
      }
    }
  }

  function makeParticle(randomY = false) {
    const shapes = ["diamond", "pixel", "cross"];
    return {
      x: Math.random() * (width || 1200),
      y: randomY ? Math.random() * (height || 800) : (height || 800) + 12,
      vy: 0.2 + Math.random() * 0.45,
      vx: (Math.random() - 0.5) * 0.2,
      size: 2 + Math.random() * 3.0,
      alpha: 0.14 + Math.random() * 0.38,
      pulseSpeed: 0.015 + Math.random() * 0.03,
      phase: Math.random() * Math.PI * 2,
      slot: Math.floor(Math.random() * 4),
      shape: shapes[Math.floor(Math.random() * shapes.length)]
    };
  }

  function seedParticles() {
    particles.length = 0;
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      particles.push(makeParticle(true));
    }
  }

  function drawPerspectiveGrid(colors) {
    const horizonY = height * 0.68;
    const bottomY = height;
    const centerX = width * 0.5;

    const glow = ctx.createLinearGradient(0, horizonY - 50, 0, bottomY);
    glow.addColorStop(0, rgba(colors.top, 0));
    glow.addColorStop(0.22, rgba(colors.right, 0.08));
    glow.addColorStop(1, rgba(colors.top, 0.07));
    ctx.fillStyle = glow;
    ctx.fillRect(0, horizonY - 50, width, bottomY - horizonY + 50);

    ctx.strokeStyle = rgba(colors.right, 0.28);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(width, horizonY);
    ctx.stroke();

    ctx.strokeStyle = rgba(colors.top, 0.12);
    ctx.lineWidth = 1;
    const numRays = 15;
    const span = Math.max(width * 1.5, 1400);
    for (let i = -numRays; i <= numRays; i += 1) {
      const topX = centerX + i * (span / (numRays * 5.2));
      const botX = centerX + i * (span / numRays);
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(botX, bottomY);
      ctx.stroke();
    }

    const rows = 9;
    const fieldH = bottomY - horizonY;
    for (let r = 0; r < rows; r += 1) {
      const t = ((r + gridOffset) / rows) % 1;
      const eased = t * t;
      const y = horizonY + eased * fieldH;
      const alpha = 0.04 + eased * 0.18;
      ctx.strokeStyle = rgba(colors.top, alpha);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  function drawParticles(colors) {
    const slotColors = [colors.top, colors.right, colors.bottom, colors.left];
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.y -= p.vy;
      p.x += p.vx;
      p.phase += p.pulseSpeed;

      if (p.y < -15) {
        particles[i] = makeParticle(false);
        continue;
      }

      const col = slotColors[p.slot % 4];
      const f = 0.65 + 0.35 * Math.sin(p.phase);
      ctx.save();
      ctx.globalAlpha = p.alpha * f;
      ctx.fillStyle = rgbStr(col);
      ctx.shadowColor = rgbStr(col);
      ctx.shadowBlur = 10;

      if (p.shape === "diamond") {
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
      } else if (p.shape === "cross") {
        const s = p.size;
        ctx.fillRect(p.x - s, p.y - 0.8, s * 2, 1.6);
        ctx.fillRect(p.x - 0.8, p.y - s, 1.6, s * 2);
      } else {
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.restore();
    }
  }

  function renderStaticFrame() {
    ctx.clearRect(0, 0, width, height);
    const colors = getActiveColors(0);
    drawPerspectiveGrid(colors);
    applyCabinetNeonTubes(colors, { top: 1, right: 1, bottom: 1, left: 1 }, performance.now() + 999);
  }

  function tick(ts) {
    if (!enabled || document.hidden) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    const timeSec = ts / 1000;

    ctx.clearRect(0, 0, width, height);
    gridOffset = (gridOffset + 0.0065) % 1;

    const colors = getActiveColors(timeSec);
    const intensities = {
      top: updateFlickerChannel(flicker.top, dt, timeSec),
      right: updateFlickerChannel(flicker.right, dt, timeSec),
      bottom: updateFlickerChannel(flicker.bottom, dt, timeSec),
      left: updateFlickerChannel(flicker.left, dt, timeSec)
    };

    drawPerspectiveGrid(colors);
    drawParticles(colors);
    applyCabinetNeonTubes(colors, intensities, ts);

    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (!enabled) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      renderStaticFrame();
      return;
    }
    if (!rafId && !document.hidden) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  resize();
  seedParticles();
  startLoop();

  window.addEventListener("resize", () => {
    resize();
    if (!enabled) renderStaticFrame();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    } else {
      startLoop();
    }
  });

  return {
    seasonMode,
    isEnabled: () => enabled,
    setEnabled(next) {
      enabled = Boolean(next);
      localStorage.setItem("arcade_fx", enabled ? "1" : "0");
      startLoop();
    }
  };
}
