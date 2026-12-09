/**
 * AAA-Grade Realistic Cyber-Neon & Seasonal HUD Tube Renderer
 * -----------------------------------------------------------
 * Renders massive, physical multi-pass glass neon light tubes framing the
 * viewport with mounting brackets, volumetric wall-wash bloom, white-hot
 * plasma cores, realistic electrical transformer flicker, and smooth colour
 * cycling across:
 *   - Default: 80s Cyberpunk (Cyan, Hot Magenta, Laser Violet, Synth Orange, Acid Teal)
 *   - Christmas (Dec 18 – Jan 1 HKT / ?xmas_preview=1): Emerald Green, Crimson Red & Frost White
 *   - Lunar New Year (Feb 1 – Feb 15 HKT / ?lny_preview=1): Imperial Gold, Royal Purple & Crimson Red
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
    { a: [0, 245, 255], b: [255, 30, 142], c: [181, 55, 255] },   // Electric Cyan + Hot Magenta
    { a: [181, 55, 255], b: [0, 245, 255], c: [255, 42, 133] },   // Laser Violet + Cyan
    { a: [255, 107, 26], b: [255, 30, 142], c: [255, 208, 0] },   // Synthwave Sunset + Magenta
    { a: [0, 255, 166], b: [45, 125, 255], c: [192, 132, 252] },  // Acid Teal + Electric Blue
    { a: [255, 42, 133], b: [255, 208, 0], c: [0, 245, 255] }     // Hot Pink + Cyber Gold
  ],
  xmas: [
    { a: [255, 28, 62], b: [0, 235, 105], c: [240, 249, 255] },   // Crimson Red + Emerald Green + Frost White
    { a: [0, 235, 105], b: [255, 28, 62], c: [255, 255, 255] },   // Emerald Green + Crimson Red + Pure White
    { a: [255, 36, 72], b: [236, 250, 255], c: [16, 220, 112] },  // Crimson Red + Frost White + Pine Green
    { a: [16, 230, 110], b: [242, 250, 255], c: [255, 36, 72] }   // Emerald Green + Frost White + Red
  ],
  lny: [
    { a: [255, 208, 0], b: [255, 26, 52], c: [176, 56, 255] },    // Imperial Gold + Crimson Red + Royal Purple
    { a: [255, 26, 52], b: [180, 52, 255], c: [255, 215, 20] },   // Crimson Red + Royal Purple + Gold
    { a: [176, 56, 255], b: [255, 208, 0], c: [255, 34, 64] }     // Royal Purple + Imperial Gold + Crimson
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

function rgba(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

function createFlickerChannel(seed) {
  return {
    seed,
    nextEvent: 1.8 + (seed * 1.37) % 4.5,
    timer: 0,
    pattern: [],
    patternIdx: 0,
    stepTime: 0,
    intensity: 1
  };
}

function updateFlickerChannel(ch, dt, timeSec) {
  // Subtle 60Hz gas-discharge hum
  const hum = 0.985 + 0.015 * Math.sin(timeSec * 38 + ch.seed * 5.1);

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
        ch.nextEvent = 2.6 + Math.random() * 6.5;
        ch.timer = 0;
      }
    }
    return ch.intensity * hum;
  }

  ch.timer += dt;
  if (ch.timer >= ch.nextEvent) {
    // Trigger realistic neon transformer stutter
    const roll = Math.random();
    if (roll < 0.45) {
      // Quick double-blink
      ch.pattern = [
        { level: 0.22, dur: 0.045 },
        { level: 0.95, dur: 0.055 },
        { level: 0.14, dur: 0.07 },
        { level: 1.0, dur: 0.04 }
      ];
    } else if (roll < 0.8) {
      // Single brownout dip
      ch.pattern = [
        { level: 0.32, dur: 0.065 },
        { level: 0.72, dur: 0.04 },
        { level: 0.18, dur: 0.05 },
        { level: 1.0, dur: 0.05 }
      ];
    } else {
      // Heavy tube buzz & restart
      ch.pattern = [
        { level: 0.12, dur: 0.09 },
        { level: 0.6, dur: 0.035 },
        { level: 0.08, dur: 0.11 },
        { level: 0.85, dur: 0.04 },
        { level: 0.28, dur: 0.045 },
        { level: 1.0, dur: 0.06 }
      ];
    }
    ch.patternIdx = 0;
    ch.stepTime = 0;
  }

  return hum;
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

  // Independent flicker channels for architectural neon tubes
  const flickerChannels = [
    createFlickerChannel(1.1), // Left outer tube
    createFlickerChannel(2.7), // Left inner accent tube
    createFlickerChannel(4.3), // Right outer tube
    createFlickerChannel(5.9), // Right inner accent tube
    createFlickerChannel(7.5), // Top-left corner bend
    createFlickerChannel(9.2)  // Top-right corner bend
  ];

  const particles = [];
  const PARTICLE_COUNT = 46;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getActiveColors(timeSec) {
    const holdSec = 8.5;
    const blendSec = 2.5;
    const cycleSec = holdSec + blendSec;
    const totalIdx = Math.floor(timeSec / cycleSec);
    const localT = timeSec % cycleSec;
    const curr = paletteList[totalIdx % paletteList.length];
    const next = paletteList[(totalIdx + 1) % paletteList.length];
    let blend = 0;
    if (localT > holdSec) {
      const raw = (localT - holdSec) / blendSec;
      blend = raw * raw * (3 - 2 * raw); // smoothstep
    }
    return {
      a: lerpRgb(curr.a, next.a, blend),
      b: lerpRgb(curr.b, next.b, blend),
      c: lerpRgb(curr.c, next.c, blend)
    };
  }

  function makeParticle(randomY = false) {
    const shapes = ["diamond", "pixel", "cross"];
    return {
      x: Math.random() * (width || 1200),
      y: randomY ? Math.random() * (height || 800) : (height || 800) + 12,
      vy: 0.22 + Math.random() * 0.48,
      vx: (Math.random() - 0.5) * 0.22,
      size: 2 + Math.random() * 3.2,
      alpha: 0.16 + Math.random() * 0.4,
      pulseSpeed: 0.015 + Math.random() * 0.03,
      phase: Math.random() * Math.PI * 2,
      slot: Math.floor(Math.random() * 3),
      shape: shapes[Math.floor(Math.random() * shapes.length)]
    };
  }

  function seedParticles() {
    particles.length = 0;
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      particles.push(makeParticle(true));
    }
  }

  function drawBracket(x, y, horizontal = true) {
    ctx.save();
    ctx.fillStyle = "#111827";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.42)";
    ctx.lineWidth = 1;
    if (horizontal) {
      ctx.fillRect(x - 10, y - 3, 20, 6);
      ctx.strokeRect(x - 10, y - 3, 20, 6);
    } else {
      ctx.fillRect(x - 3, y - 10, 6, 20);
      ctx.strokeRect(x - 3, y - 10, 6, 20);
    }
    ctx.restore();
  }

  /**
   * Renders a massive, physical multi-pass glass neon tube along `points`.
   */
  function drawGlassNeonTube(points, rgb, intensity, thickness = 7.5) {
    if (points.length < 2) return;
    const clamped = Math.max(0.06, Math.min(1.15, intensity));

    function tracePath() {
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i += 1) {
        const prev = points[i - 1];
        const curr = points[i];
        const next = points[i + 1];
        if (next) {
          ctx.arcTo(curr[0], curr[1], next[0], next[1], 14);
        } else {
          ctx.lineTo(curr[0], curr[1]);
        }
      }
    }

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 1. Dark glass casing shadow (always visible even during a flicker brownout)
    tracePath();
    ctx.strokeStyle = "rgba(4, 8, 22, 0.92)";
    ctx.lineWidth = thickness + 5;
    ctx.stroke();

    // Unlit glass tube reflection
    tracePath();
    ctx.strokeStyle = rgba(rgb, 0.16);
    ctx.lineWidth = thickness;
    ctx.stroke();

    // 2. Volumetric additive plasma bloom passes
    ctx.globalCompositeOperation = "lighter";

    // Pass A: Massive atmospheric wall-wash glow
    tracePath();
    ctx.strokeStyle = rgba(rgb, 0.11 * clamped);
    ctx.lineWidth = thickness * 7.2;
    ctx.stroke();

    // Pass B: Wide outer gas halo
    tracePath();
    ctx.strokeStyle = rgba(rgb, 0.22 * clamped);
    ctx.lineWidth = thickness * 3.6;
    ctx.stroke();

    // Pass C: Tight neon corona
    tracePath();
    ctx.strokeStyle = rgba(rgb, 0.48 * clamped);
    ctx.lineWidth = thickness * 1.85;
    ctx.stroke();

    // Pass D: Saturated glowing glass body
    tracePath();
    ctx.strokeStyle = rgba(rgb, 0.92 * clamped);
    ctx.lineWidth = thickness;
    ctx.stroke();

    // Pass E: White-hot incandescent plasma core
    const coreRgb = [
      Math.min(255, rgb[0] + 195),
      Math.min(255, rgb[1] + 195),
      Math.min(255, rgb[2] + 195)
    ];
    tracePath();
    ctx.strokeStyle = rgba(coreRgb, 0.95 * Math.pow(clamped, 1.3));
    ctx.lineWidth = Math.max(2.2, thickness * 0.42);
    ctx.stroke();

    ctx.restore();
  }

  function drawArchitecturalNeonTubes(colors, intensities) {
    const cab = document.querySelector(".arcade-cabinet");
    const rect = cab ? cab.getBoundingClientRect() : null;
    const compact = width < 900;
    const tubeThick = compact ? 6.0 : 9.0;
    const innerThick = compact ? 3.8 : 5.4;

    // Anchor directly to the left & right sides of the middle panel window (.arcade-cabinet)
    let leftX = compact ? 10 : 20;
    let rightX = width - leftX;
    let topY = 16;
    let botY = height - 18;

    if (rect && rect.width > 200) {
      leftX = Math.max(8, rect.left - (compact ? 2 : 6));
      rightX = Math.min(width - 8, rect.right + (compact ? 2 : 6));
      topY = Math.max(10, Math.min(height - 80, rect.top + 8));
      botY = Math.min(height - 10, Math.max(topY + 120, rect.bottom - 8));
    }

    const bendLen = compact ? 28 : 64;
    const outerOffset = compact ? 0 : 14;

    // Metallic mounting brackets clamped to the middle panel sides
    for (let y = topY + 64; y < botY - 50; y += 140) {
      drawBracket(leftX, y, true);
      drawBracket(rightX, y, true);
    }

    // Left massive glass neon tube hugging the left side of the middle panel
    drawGlassNeonTube(
      [
        [leftX + bendLen, topY],
        [leftX, topY],
        [leftX, botY],
        [leftX + bendLen, botY]
      ],
      colors.a,
      intensities[0],
      tubeThick
    );

    // Left outer parallel accent tube (on wider screens)
    if (!compact && leftX > 24) {
      drawGlassNeonTube(
        [
          [leftX - outerOffset, topY + 46],
          [leftX - outerOffset, botY - 46]
        ],
        colors.b,
        intensities[1],
        innerThick
      );
    }

    // Right massive glass neon tube hugging the right side of the middle panel
    drawGlassNeonTube(
      [
        [rightX - bendLen, topY],
        [rightX, topY],
        [rightX, botY],
        [rightX - bendLen, botY]
      ],
      colors.b,
      intensities[2],
      tubeThick
    );

    // Right outer parallel accent tube (on wider screens)
    if (!compact && width - rightX > 24) {
      drawGlassNeonTube(
        [
          [rightX + outerOffset, topY + 46],
          [rightX + outerOffset, botY - 46]
        ],
        colors.a,
        intensities[3],
        innerThick
      );
    }

    // Top marquee accent neon bars along the top edge of the middle panel
    const panelW = rightX - leftX;
    const span = Math.min(220, panelW * 0.22);
    if (panelW >= 540) {
      drawGlassNeonTube(
        [
          [leftX + bendLen + 18, topY],
          [leftX + bendLen + 18 + span, topY]
        ],
        colors.c,
        intensities[4],
        compact ? 4 : 5.5
      );
      drawGlassNeonTube(
        [
          [rightX - bendLen - 18, topY],
          [rightX - bendLen - 18 - span, topY]
        ],
        colors.c,
        intensities[5],
        compact ? 4 : 5.5
      );
    }
  }

  function drawPerspectiveGrid(colors) {
    const horizonY = height * 0.68;
    const bottomY = height;
    const centerX = width * 0.5;

    // Soft horizon neon bloom
    const glow = ctx.createLinearGradient(0, horizonY - 56, 0, bottomY);
    glow.addColorStop(0, rgba(colors.a, 0));
    glow.addColorStop(0.22, rgba(colors.b, 0.09));
    glow.addColorStop(1, rgba(colors.a, 0.08));
    ctx.fillStyle = glow;
    ctx.fillRect(0, horizonY - 56, width, bottomY - horizonY + 56);

    // Horizon line
    ctx.strokeStyle = rgba(colors.b, 0.34);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(width, horizonY);
    ctx.stroke();

    // Perspective vertical rays
    ctx.strokeStyle = rgba(colors.a, 0.13);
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

    // Moving horizontal perspective lines
    const rows = 9;
    const fieldH = bottomY - horizonY;
    for (let r = 0; r < rows; r += 1) {
      const t = ((r + gridOffset) / rows) % 1;
      const eased = t * t;
      const y = horizonY + eased * fieldH;
      const alpha = 0.04 + eased * 0.19;
      ctx.strokeStyle = rgba(colors.a, alpha);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  function drawParticles(colors) {
    const slotColors = [colors.a, colors.b, colors.c];
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.y -= p.vy;
      p.x += p.vx;
      p.phase += p.pulseSpeed;

      if (p.y < -15) {
        particles[i] = makeParticle(false);
        continue;
      }

      const col = slotColors[p.slot % 3];
      const flicker = 0.65 + 0.35 * Math.sin(p.phase);
      ctx.save();
      ctx.globalAlpha = p.alpha * flicker;
      ctx.fillStyle = rgba(col, 1);
      ctx.shadowColor = rgba(col, 0.9);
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

  function syncCssNeonVars(colors, ts) {
    if (ts - lastCssSync < 180) return;
    lastCssSync = ts;
    const root = document.documentElement;
    if (!root) return;
    root.style.setProperty("--hud-neon-a", `rgb(${colors.a[0]}, ${colors.a[1]}, ${colors.a[2]})`);
    root.style.setProperty("--hud-neon-b", `rgb(${colors.b[0]}, ${colors.b[1]}, ${colors.b[2]})`);
    root.style.setProperty("--hud-neon-c", `rgb(${colors.c[0]}, ${colors.c[1]}, ${colors.c[2]})`);
    root.style.setProperty("--hud-neon-a-glow", rgba(colors.a, 0.24));
    root.style.setProperty("--hud-neon-b-glow", rgba(colors.b, 0.24));
  }

  function renderStaticFrame() {
    ctx.clearRect(0, 0, width, height);
    const colors = getActiveColors(0);
    drawPerspectiveGrid(colors);
    drawArchitecturalNeonTubes(colors, [1, 1, 1, 1, 1, 1]);
    syncCssNeonVars(colors, performance.now() + 999);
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
    const intensities = flickerChannels.map((ch) => updateFlickerChannel(ch, dt, timeSec));

    drawPerspectiveGrid(colors);
    drawParticles(colors);
    drawArchitecturalNeonTubes(colors, intensities);
    syncCssNeonVars(colors, ts);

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
