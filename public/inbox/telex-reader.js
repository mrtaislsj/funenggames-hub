// Full-Screen 32-Bit 80s Telex & Continuous Ivory Fanfold Paper Reader
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

const SESSION_USER_CACHE_KEY = "funeng_telex_user";
const SFX_STORAGE_KEY = "funeng_telex_sfx";
const MAX_DPR = 2;
const PAPER_MAX_COLS = 52;
const CHARS_PER_SECOND = 72; // Crisp ~72 cps 9-pin dot-matrix speed
const CR_DURATION_SEC = 0.14; // Mechanical carriage return zip duration

const PENALTY_EXACT_TEXT = "You tried to post bad things.\nPenalty: a 50-coin fine.";
const CLOSED_TRANSMISSION_STAMP =
  "[END OF TRANSMISSION \u2014 ONE-WAY ANNOUNCEMENT (REPLIES OFF)]";

const HKT_TELEX_FMT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Hong_Kong",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false
});

function formatTelexHeaderHkt(ms) {
  const ts = Number(ms);
  if (!Number.isFinite(ts) || ts <= 0) return "01 JAN 2026 00:00 HKT";
  const parts = HKT_TELEX_FMT.formatToParts(new Date(ts));
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  const mon = String(map.month || "JAN").toUpperCase();
  return `${map.day || "01"} ${mon} ${map.year || "2026"} ${map.hour || "00"}:${map.minute || "00"} HKT`;
}

/* =========================================================
   PROCEDURAL WEB AUDIO API 1980S TELEX SYNTHESIZER
   ========================================================= */
function createTelexAudio() {
  let ctx = null;
  let enabled = true;
  let humOsc1 = null;
  let humOsc2 = null;
  let humGain = null;
  let noiseBuffer = null;
  let lastPinBuzzMs = 0;

  try {
    const saved = localStorage.getItem(SFX_STORAGE_KEY);
    if (saved === "0") enabled = false;
  } catch {
    // ignore
  }

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getNoiseBuffer(ac) {
    if (noiseBuffer) return noiseBuffer;
    const length = Math.floor(ac.sampleRate * 0.45);
    const buf = ac.createBuffer(1, length, ac.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      ch[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return buf;
  }

  function startMainsHum() {
    const ac = ensureContext();
    if (!ac || !enabled || document.hidden) return;
    if (humOsc1) {
      if (humGain) {
        humGain.gain.setTargetAtTime(0.0085, ac.currentTime, 0.06);
      }
      return;
    }
    try {
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 145;

      humGain = ac.createGain();
      humGain.gain.setValueAtTime(0.0001, ac.currentTime);
      humGain.gain.exponentialRampToValueAtTime(0.0085, ac.currentTime + 0.18);

      humOsc1 = ac.createOscillator();
      humOsc1.type = "sine";
      humOsc1.frequency.value = 50;

      humOsc2 = ac.createOscillator();
      humOsc2.type = "triangle";
      humOsc2.frequency.value = 100;
      const h2Gain = ac.createGain();
      h2Gain.gain.value = 0.25;

      humOsc1.connect(filter);
      humOsc2.connect(h2Gain);
      h2Gain.connect(filter);
      filter.connect(humGain);
      humGain.connect(ac.destination);

      humOsc1.start();
      humOsc2.start();
    } catch {
      // ignore audio lock
    }
  }

  function pauseMainsHum() {
    if (!ctx || !humGain) return;
    try {
      humGain.gain.setTargetAtTime(0.00001, ctx.currentTime, 0.04);
    } catch {
      // ignore
    }
  }

  function playRelayClick() {
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.028);

    const g = ac.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.032);
    startMainsHum();
  }

  function playPinBuzz(charCode = 65) {
    if (!enabled || document.hidden) return;
    const perfNow = performance.now();
    if (perfNow - lastPinBuzzMs < 24) return;
    lastPinBuzzMs = perfNow;

    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const freq = 960 + ((charCode * 37) % 420);
    const osc = ac.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.linearRampToValueAtTime(freq * 0.88, now + 0.016);

    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1180, now);
    bp.Q.value = 2.4;

    const g = ac.createGain();
    g.gain.setValueAtTime(0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

    osc.connect(bp);
    bp.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  function playCarriageReturn() {
    if (!enabled || document.hidden) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // 1. Downward zip sweep as printhead returns left
    const zipOsc = ac.createOscillator();
    zipOsc.type = "triangle";
    zipOsc.frequency.setValueAtTime(760, now);
    zipOsc.frequency.exponentialRampToValueAtTime(210, now + 0.065);

    const zipGain = ac.createGain();
    zipGain.gain.setValueAtTime(0.05, now);
    zipGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    zipOsc.connect(zipGain);
    zipGain.connect(ac.destination);
    zipOsc.start(now);
    zipOsc.stop(now + 0.072);

    // 2. Mechanical tractor ratchet click-thwip
    const stepTime = now + 0.055;
    const clickOsc = ac.createOscillator();
    clickOsc.type = "square";
    clickOsc.frequency.setValueAtTime(1120, stepTime);
    clickOsc.frequency.exponentialRampToValueAtTime(340, stepTime + 0.024);

    const clickGain = ac.createGain();
    clickGain.gain.setValueAtTime(0.065, stepTime);
    clickGain.gain.exponentialRampToValueAtTime(0.001, stepTime + 0.028);

    clickOsc.connect(clickGain);
    clickGain.connect(ac.destination);
    clickOsc.start(stepTime);
    clickOsc.stop(stepTime + 0.03);
  }

  function playEndBell() {
    if (!enabled || document.hidden) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const partials = [
      { freq: 1760, amp: 0.11, decay: 0.78 },
      { freq: 3520, amp: 0.045, decay: 0.46 },
      { freq: 5240, amp: 0.022, decay: 0.25 }
    ];
    partials.forEach((p) => {
      const osc = ac.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(p.freq, now);

      const g = ac.createGain();
      g.gain.setValueAtTime(p.amp, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + p.decay);

      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + p.decay + 0.02);
    });
  }

  function playPaperTear() {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);

    const bp = ac.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.17);
    bp.Q.value = 1.3;

    const g = ac.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.002, now + 0.19);

    src.connect(bp);
    bp.connect(g);
    g.connect(ac.destination);
    src.start(now);
    src.stop(now + 0.2);
  }

  function playPenaltyBuzzer() {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    [0, 0.14].forEach((offset) => {
      const osc = ac.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, now + offset);

      const g = ac.createGain();
      g.gain.setValueAtTime(0.11, now + offset);
      g.gain.exponentialRampToValueAtTime(0.002, now + offset + 0.11);

      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.12);
    });
  }

  return {
    isEnabled: () => enabled,
    setEnabled(next) {
      enabled = Boolean(next);
      try {
        localStorage.setItem(SFX_STORAGE_KEY, enabled ? "1" : "0");
      } catch {
        // ignore
      }
      if (enabled) {
        playRelayClick();
      } else {
        pauseMainsHum();
      }
    },
    unlock() {
      if (enabled) {
        ensureContext();
        startMainsHum();
      }
    },
    onVisibilityChange() {
      if (document.hidden || !enabled) {
        pauseMainsHum();
      } else if (ctx) {
        startMainsHum();
      }
    },
    playRelayClick,
    playPinBuzz,
    playCarriageReturn,
    playEndBell,
    playPaperTear,
    playPenaltyBuzzer
  };
}

/* =========================================================
   32-BIT PIXEL ART CANVASES (COIN, WARNING BADGE, PAPER TILE)
   ========================================================= */
function paintCoinCanvas(cvs) {
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const grid = [
    "..KKKK..",
    ".KYYYYK.",
    "KYWWWWYK",
    "KYWGGWYK",
    "KYWGGWYK",
    "KYGGGGYK",
    ".KDDDDK.",
    "..KKKK.."
  ];
  const pal = { K: "#090d16", Y: "#fde047", W: "#fef9c3", G: "#eab308", D: "#a16207" };
  const s = 2;
  cvs.width = 8 * s;
  cvs.height = 8 * s;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const c = pal[grid[y][x]];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(x * s, y * s, s, s);
    }
  }
}

function paintPenaltyWarningCanvas(cvs) {
  if (!cvs) return;
  const grid = [
    "......KK......",
    ".....KRRK.....",
    ".....KYYK.....",
    "....KRYYRK....",
    "....KYYYYK....",
    "...KRYYYYRK...",
    "...KYYKKYYK...",
    "..KRYYKKYYRK..",
    "..KYYYKKYYYK..",
    ".KRYYYKKYYYRK.",
    ".KYYYYYYYYYYK.",
    "KRYYYYKKYYYYRK",
    "KRRRRRRRRRRRRK",
    ".KKKKKKKKKKKK."
  ];
  const pal = { K: "#111827", R: "#b91c1c", Y: "#facc15" };
  const s = 4;
  cvs.width = 14 * s;
  cvs.height = 14 * s;
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cvs.width, cvs.height);
  for (let y = 0; y < grid.length; y += 1) {
    for (let x = 0; x < grid[y].length; x += 1) {
      const c = pal[grid[y][x]];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(x * s, y * s, s, s);
    }
  }
}

function applyProceduralFanfoldTexture(sheetEl) {
  if (!sheetEl) return;
  const w = Math.max(320, Math.round(sheetEl.clientWidth || 720));
  const h = 144; // 6 lines of 24px, repeating vertical tile with fanfold perforation & sprocket holes
  const tile = document.createElement("canvas");
  tile.width = w;
  tile.height = h;
  const ctx = tile.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  // Base warm ivory
  ctx.fillStyle = "#f6f0dc";
  ctx.fillRect(0, 0, w, h);

  // Subtle ordered paper-grain pixel dithering + faint green-bar / ivory ledger micro-rule
  for (let y = 0; y < h; y += 2) {
    if (Math.floor(y / 24) % 2 === 1) {
      ctx.fillStyle = "rgba(224, 215, 188, 0.24)";
      ctx.fillRect(36, y, w - 72, 2);
    }
    for (let x = 0; x < w; x += 4) {
      const hash = ((x * 73856093) ^ (y * 19349663)) & 31;
      if (hash === 0) {
        ctx.fillStyle = "#ede4c8";
        ctx.fillRect(x, y, 2, 2);
      } else if (hash === 1) {
        ctx.fillStyle = "#fbf7ea";
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Left and right tractor-strip tear margin perforation rules
  ctx.fillStyle = "#cfc3a5";
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(34, y, 1, 3);
    ctx.fillRect(w - 35, y, 1, 3);
  }

  // Horizontal dashed fanfold page-fold perforation every 144px
  ctx.fillStyle = "#c5b796";
  for (let x = 36; x < w - 36; x += 10) {
    ctx.fillRect(x, h - 2, 6, 1);
  }

  // Left and right punched circular tractor sprocket holes every 24px (pure pixel canvas)
  const drawSprocketHole = (cx, cy) => {
    // Outer pressed paper rim
    ctx.fillStyle = "#ded3b6";
    ctx.fillRect(cx - 5, cy - 5, 10, 10);
    // Dark desk show-through hole (pixelated circle)
    ctx.fillStyle = "#241d17";
    ctx.fillRect(cx - 4, cy - 2, 8, 4);
    ctx.fillRect(cx - 2, cy - 4, 4, 8);
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    // Inner paper shadow top edge
    ctx.fillStyle = "#8a7d63";
    ctx.fillRect(cx - 2, cy - 4, 4, 1);
    // Bottom highlight rim
    ctx.fillStyle = "#fffdf4";
    ctx.fillRect(cx - 2, cy + 4, 4, 1);
  };

  for (let y = 12; y < h; y += 24) {
    drawSprocketHole(17, y);
    drawSprocketHole(w - 17, y);
  }

  sheetEl.style.backgroundImage = `url("${tile.toDataURL("image/png")}")`;
  sheetEl.style.backgroundRepeat = "repeat-y";
  sheetEl.style.backgroundSize = `${w}px ${h}px`;
}

/* =========================================================
   RETRO COMMUNICATIONS DESK BACKDROP RENDERER
   ========================================================= */
function paintDeskBackdrop(cvs) {
  if (!cvs) return;
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  cvs.width = Math.floor(vw * dpr);
  cvs.height = Math.floor(vh * dpr);
  const ctx = cvs.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;

  // Upper 1980s school office paneled wall
  const wallH = Math.floor(vh * 0.42);
  ctx.fillStyle = "#141820";
  ctx.fillRect(0, 0, vw, wallH);

  // Vertical wood/acoustic wall slats
  for (let x = 0; x < vw; x += 32) {
    ctx.fillStyle = "#10131a";
    ctx.fillRect(x, 0, 2, wallH);
    ctx.fillStyle = "#1a202b";
    ctx.fillRect(x + 2, 0, 2, wallH);
  }

  // Dado rail molding
  ctx.fillStyle = "#2b2119";
  ctx.fillRect(0, wallH - 10, vw, 10);
  ctx.fillStyle = "#3f3024";
  ctx.fillRect(0, wallH - 10, vw, 3);

  // Lower Retro Teak / Walnut School Communications Desk
  ctx.fillStyle = "#261c14";
  ctx.fillRect(0, wallH, vw, vh - wallH);

  // Pixel woodgrain streaks on desk
  for (let y = wallH; y < vh; y += 4) {
    const shade = (y / 4) % 3 === 0 ? "#221811" : (y / 4) % 3 === 1 ? "#2b2017" : "#251b13";
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, vw, 4);
  }

  // Warm 1980s brass desk-lamp pool of light behind paper column
  const grad = ctx.createRadialGradient(vw * 0.5, vh * 0.52, 40, vw * 0.5, vh * 0.52, Math.max(vw * 0.52, 420));
  grad.addColorStop(0, "rgba(251, 191, 36, 0.13)");
  grad.addColorStop(0.55, "rgba(217, 119, 6, 0.05)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0.42)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, vw, vh);
}

/* =========================================================
   FOREGROUND 32-BIT TELEX-80 PRINTER CHASSIS RENDERER
   ========================================================= */
function renderTelexChassis(cvs, animState) {
  if (!cvs) return;
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const cssW = Math.max(320, Math.round(cvs.clientWidth || 860));
  const cssH = Math.max(140, Math.round(cvs.clientHeight || 186));
  const targetW = Math.floor(cssW * dpr);
  const targetH = Math.floor(cssH * dpr);
  if (cvs.width !== targetW || cvs.height !== targetH) {
    cvs.width = targetW;
    cvs.height = targetH;
  }

  const ctx = cvs.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cssW, cssH);

  const marginX = Math.max(6, Math.floor((cssW - Math.min(cssW - 12, 820)) / 2));
  const bodyW = cssW - marginX * 2;
  const topY = 10;
  const bodyH = cssH - topY;

  // Platen paper width matches the emerging ivory fanfold sheet above
  const paperW = Math.min(760, cssW - 20);
  const paperX = Math.floor((cssW - paperW) / 2);

  // 1. Rear ABS housing bevel & platen throat slot
  ctx.fillStyle = "#6e6552";
  ctx.fillRect(marginX + 8, 2, bodyW - 16, 14);
  ctx.fillStyle = "#191c22";
  ctx.fillRect(paperX - 8, 4, paperW + 16, 22);

  // 2. Main 1980s Putty / Beige ABS Casing (#d8cfb8, #bfb49a, #8f846c)
  ctx.fillStyle = "#d8cfb8";
  ctx.fillRect(marginX, topY + 6, bodyW, bodyH - 6);

  // Left & right sculpted ABS side cheeks with pixel bevel shading
  const cheekW = Math.max(22, Math.floor((bodyW - paperW) / 2) - 4);
  ctx.fillStyle = "#e5dec8";
  ctx.fillRect(marginX, topY + 6, bodyW, 5);
  ctx.fillStyle = "#bfb49a";
  ctx.fillRect(marginX, topY + 11, cheekW, bodyH - 11);
  ctx.fillRect(marginX + bodyW - cheekW, topY + 11, cheekW, bodyH - 11);

  // Ordered pixel dithering along lower front fascia
  const fasciaY = topY + Math.floor(bodyH * 0.56);
  ctx.fillStyle = "#bfb49a";
  ctx.fillRect(marginX, fasciaY, bodyW, bodyH - (fasciaY - topY));
  ctx.fillStyle = "#8f846c";
  ctx.fillRect(marginX, fasciaY, bodyW, 4);
  ctx.fillRect(marginX, cssH - 10, bodyW, 10);

  for (let y = fasciaY + 6; y < cssH - 12; y += 4) {
    for (let x = marginX + 12; x < marginX + bodyW - 12; x += 8) {
      if (((x + y) & 8) === 0) {
        ctx.fillStyle = "#b3a88e";
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Ventilation louvers on left & right lower deck
  ctx.fillStyle = "#5c5444";
  for (let i = 0; i < 6; i += 1) {
    const vy = fasciaY + 14 + i * 7;
    if (vy < cssH - 16) {
      ctx.fillRect(marginX + 16, vy, Math.min(54, cheekW + 18), 3);
      ctx.fillRect(marginX + bodyW - 16 - Math.min(54, cheekW + 18), vy, Math.min(54, cheekW + 18), 3);
    }
  }

  // 3. Recessed Dark Platen Throat & Active Paper Strip Inside Machine
  const platenY = topY + 10;
  const platenH = Math.max(54, fasciaY - platenY - 6);
  ctx.fillStyle = "#161920";
  ctx.fillRect(paperX - 10, platenY, paperW + 20, platenH);

  // Dark rubber platen roller bar
  ctx.fillStyle = "#262b36";
  ctx.fillRect(paperX - 6, platenY + 8, paperW + 12, platenH - 16);
  ctx.fillStyle = "#373f4f";
  ctx.fillRect(paperX - 6, platenY + 10, paperW + 12, 4);

  // Emerging Ivory Fanfold Paper Strip seated on platen roller
  ctx.fillStyle = "#f6f0dc";
  ctx.fillRect(paperX, 0, paperW, platenY + platenH - 8);
  ctx.fillStyle = "#dfd5ba";
  ctx.fillRect(paperX, platenY + platenH - 12, paperW, 4);

  // Rotating Left & Right Tractor-Feed Sprockets
  const drawTractorWheel = (wx) => {
    ctx.fillStyle = "#3f4654";
    ctx.fillRect(wx - 9, 4, 18, platenY + platenH - 10);
    ctx.fillStyle = "#9ca3af";
    ctx.fillRect(wx - 6, 6, 12, platenY + platenH - 14);
    const phase = Math.floor(animState.sprocketPhase * 12) % 12;
    ctx.fillStyle = "#1f2937";
    for (let py = 6 + phase; py < platenY + platenH - 10; py += 12) {
      ctx.fillRect(wx - 4, py, 8, 4);
    }
  };
  drawTractorWheel(paperX + 16);
  drawTractorWheel(paperX + paperW - 16);

  // Active line preview visible under printhead on the platen
  if (animState.currentLinePreview) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(paperX + 42, platenY + 4, paperW - 84, 24);
    ctx.clip();
    ctx.fillStyle = "#1d222b";
    ctx.font = 'bold 13px "Courier New", Consolas, monospace';
    ctx.fillText(animState.currentLinePreview, paperX + 48, platenY + 21);
    ctx.restore();
  }

  // 4. Precision Steel Guide Bar + Ribbon Drive Cable
  const railY = platenY + platenH - 22;
  ctx.fillStyle = "#4b5563";
  ctx.fillRect(paperX - 4, railY + 4, paperW + 8, 6);
  ctx.fillStyle = "#d1d5db";
  ctx.fillRect(paperX - 4, railY + 5, paperW + 8, 2);
  ctx.fillStyle = "#92400e"; // Copper drive belt
  ctx.fillRect(paperX - 4, railY + 12, paperW + 8, 2);

  // 5. Shuttling 9-Pin Printhead & Black Ink Ribbon Cartridge
  const printTrackLeft = paperX + 46;
  const printTrackWidth = Math.max(80, paperW - 116);
  const headX = Math.round(printTrackLeft + animState.headNormX * printTrackWidth);
  const headY = platenY + 10;

  // Ribbon wings feeding into 9-pin nose
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(headX - 18, headY + 12);
  ctx.lineTo(headX + 2, headY + 4);
  ctx.lineTo(headX + 22, headY + 12);
  ctx.stroke();

  // Black ABS ribbon cartridge + finned aluminum heatsink
  ctx.fillStyle = "#1f242d";
  ctx.fillRect(headX - 20, headY + 10, 44, 24);
  ctx.fillStyle = "#374151";
  ctx.fillRect(headX - 18, headY + 12, 40, 5);
  // Heatsink fins on 9-pin solenoid head
  ctx.fillStyle = "#9ca3af";
  for (let fx = -10; fx <= 10; fx += 4) {
    ctx.fillRect(headX + fx, headY + 2, 2, 10);
  }
  // Orange ribbon advance knob
  ctx.fillStyle = "#ea580c";
  ctx.fillRect(headX + 12, headY + 18, 6, 6);

  // Dark Ribbon Ink Micro-Particles on Character Impact
  for (let i = 0; i < animState.particles.length; i += 1) {
    const pt = animState.particles[i];
    const px = printTrackLeft + pt.normX * printTrackWidth + pt.ox;
    const py = platenY + 14 + pt.oy;
    ctx.fillStyle = pt.alpha > 0.5 ? "#111827" : "rgba(31, 41, 55, 0.55)";
    ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
  }

  // 6. Smoked Translucent Acrylic Acoustic Cover Over Platen Window
  ctx.fillStyle = "rgba(34, 42, 54, 0.28)";
  ctx.fillRect(paperX - 12, platenY - 2, paperW + 24, platenH - 2);
  ctx.strokeStyle = "rgba(226, 232, 240, 0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(paperX - 11, platenY - 1, paperW + 22, platenH - 4);

  // Diagonal pixel glare reflection streaks on acrylic hood
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  for (let s = 0; s < 3; s += 1) {
    const gx = paperX + 40 + s * 210;
    if (gx + 55 < paperX + paperW) {
      ctx.beginPath();
      ctx.moveTo(gx, platenY);
      ctx.lineTo(gx + 22, platenY);
      ctx.lineTo(gx - 10, platenY + platenH - 6);
      ctx.lineTo(gx - 32, platenY + platenH - 6);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 7. Brushed Metal Nameplate: "TELEX-80 // DOT-MATRIX" + Glowing Pixel LEDs
  const plateW = Math.min(bodyW - 40, 540);
  const plateX = Math.floor((cssW - plateW) / 2);
  const plateY = fasciaY + 12;
  const plateH = 38;

  ctx.fillStyle = "#1f242c";
  ctx.fillRect(plateX, plateY, plateW, plateH);
  ctx.fillStyle = "#6b7280";
  ctx.fillRect(plateX, plateY, plateW, 2);
  ctx.fillStyle = "#111827";
  ctx.fillRect(plateX, plateY + plateH - 2, plateW, 2);

  // Brushed aluminum badge on left of plate (responsive width for narrow mobile screens)
  const compactPlate = plateW < 455;
  const badgeW = compactPlate ? 136 : 198;
  ctx.fillStyle = "#d1d5db";
  ctx.fillRect(plateX + 8, plateY + 7, badgeW, 24);
  ctx.fillStyle = "#9ca3af";
  ctx.fillRect(plateX + 8, plateY + 19, badgeW, 12);
  ctx.fillStyle = "#111827";
  ctx.font = compactPlate
    ? '900 11px "Courier New", Consolas, monospace'
    : '900 12.5px "Courier New", Consolas, monospace';
  ctx.fillText(compactPlate ? "TELEX-80 // 9-PIN" : "TELEX-80 // DOT-MATRIX", plateX + 14, plateY + 23);

  // Three Pixel LEDs: POWER (green), ONLINE (amber), PRINTING (pulsing red)
  const leds = [
    { label: "POWER", on: true, colorOn: "#22c55e", glow: "rgba(34,197,94,0.45)", colorOff: "#143821" },
    { label: "ONLINE", on: animState.online, colorOn: "#f59e0b", glow: "rgba(245,158,11,0.45)", colorOff: "#3d2908" },
    {
      label: "PRINTING",
      on: animState.printing && Math.sin(animState.clock * 18) > -0.25,
      colorOn: "#ef4444",
      glow: "rgba(239,68,68,0.55)",
      colorOff: "#3f1515"
    }
  ];

  const ledStep = compactPlate ? 56 : 80;
  const ledStartX = plateX + plateW - (compactPlate ? 168 : 242);
  leds.forEach((led, idx) => {
    const lx = ledStartX + idx * ledStep;
    const ly = plateY + 10;
    if (lx < plateX + badgeW + 12) return;
    if (led.on) {
      ctx.fillStyle = led.glow;
      ctx.fillRect(lx - 3, ly - 3, 16, 12);
    }
    ctx.fillStyle = "#090d16";
    ctx.fillRect(lx - 1, ly - 1, 12, 8);
    ctx.fillStyle = led.on ? led.colorOn : led.colorOff;
    ctx.fillRect(lx, ly, 10, 6);
    if (led.on) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(lx + 1, ly + 1, 3, 2);
    }
    ctx.fillStyle = "#cbd5e1";
    ctx.font = 'bold 9.5px "Courier New", Consolas, monospace';
    ctx.fillText(led.label, lx - 2, ly + 20);
  });
}

/* =========================================================
   WORD-WRAPPER FOR CONTINUOUS IVORY FANFOLD PAPER
   ========================================================= */
function isCjkCode(code) {
  return (
    (code >= 0x4e00 && code <= 0x9fff) ||
    (code >= 0x3400 && code <= 0x4dbf) ||
    (code >= 0x3000 && code <= 0x303f) ||
    (code >= 0xff00 && code <= 0xffef)
  );
}

function charDisplayCols(ch) {
  return isCjkCode(ch.codePointAt(0) || 0) ? 2 : 1;
}

function wrapTextToPaperCols(rawText, maxCols = PAPER_MAX_COLS) {
  const normalized = String(rawText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const paragraphs = normalized.split("\n");
  const lines = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push("");
      continue;
    }

    // Tokenize into words + whitespace + individual CJK characters so both English & Chinese wrap cleanly
    const tokens = [];
    let currentWord = "";
    for (const ch of para) {
      if (ch === " " || ch === "\t") {
        if (currentWord) {
          tokens.push(currentWord);
          currentWord = "";
        }
        tokens.push(" ");
      } else if (isCjkCode(ch.codePointAt(0) || 0)) {
        if (currentWord) {
          tokens.push(currentWord);
          currentWord = "";
        }
        tokens.push(ch);
      } else {
        currentWord += ch;
      }
    }
    if (currentWord) tokens.push(currentWord);

    let line = "";
    let cols = 0;

    for (const tok of tokens) {
      if (tok === " ") {
        if (cols === 0) continue;
        if (cols + 1 <= maxCols) {
          line += " ";
          cols += 1;
        } else {
          lines.push(line);
          line = "";
          cols = 0;
        }
        continue;
      }

      let tokCols = 0;
      for (const c of tok) tokCols += charDisplayCols(c);

      if (tokCols > maxCols) {
        if (line) {
          lines.push(line.trimEnd());
          line = "";
          cols = 0;
        }
        for (const c of tok) {
          const w = charDisplayCols(c);
          if (cols + w > maxCols) {
            lines.push(line);
            line = c;
            cols = w;
          } else {
            line += c;
            cols += w;
          }
        }
      } else if (cols + tokCols > maxCols) {
        lines.push(line.trimEnd());
        line = tok;
        cols = tokCols;
      } else {
        line += tok;
        cols += tokCols;
      }
    }
    if (line || cols > 0) {
      lines.push(line.trimEnd());
    }
  }

  return lines;
}

function buildStrictMessageLines(msg) {
  const audience = msg.audience_label || (
    msg.target_type === "all"
      ? "All Students"
      : msg.target_type === "class"
        ? `Class ${String(msg.target_value || "").toUpperCase()}`
        : "Personal"
  );
  const headerLines = [
    "ST. JOHN'S SCHOOL TELEX RELAY // HKT",
    `FROM: ${msg.sender_name || "Teacher"}`,
    `TO: ${audience}`,
    `DATE: ${formatTelexHeaderHkt(msg.created_ms)}`,
    ...wrapTextToPaperCols(`SUBJECT: ${msg.subject || ""}`, PAPER_MAX_COLS),
    "========================================"
  ];
  const bodyLines = wrapTextToPaperCols(msg.body_text || "", PAPER_MAX_COLS);
  return [...headerLines, ...bodyLines];
}

/* =========================================================
   MAIN TELEX READER CONTROLLER
   ========================================================= */
const audio = createTelexAudio();

const els = {
  deskCanvas: document.getElementById("telexDeskCanvas"),
  chassisCanvas: document.getElementById("telexChassisCanvas"),
  coinCanvas: document.getElementById("telexCoinCanvas"),
  penaltyCanvas: document.getElementById("telexPenaltyCanvas"),
  btnTearBack: document.getElementById("btnTearBack"),
  btnFastForward: document.getElementById("btnFastForward"),
  btnReprint: document.getElementById("btnReprint"),
  btnSfxToggle: document.getElementById("btnSfxToggle"),
  userTag: document.getElementById("telexUserTag"),
  coinBalance: document.getElementById("telexCoinBalance"),
  viewport: document.getElementById("telexPaperViewport"),
  paperSheet: document.getElementById("telexPaperSheet"),
  statusBanner: document.getElementById("telexStatusBanner"),
  printedLines: document.getElementById("telexPrintedLines"),
  replySlip: document.getElementById("telexReplySlip"),
  penaltyModal: document.getElementById("telexPenaltyModal"),
  penaltyMessage: document.getElementById("telexPenaltyMessage"),
  penaltyDismissBtn: document.getElementById("telexPenaltyDismissBtn")
};

const state = {
  messageId: 0,
  viewerRole: "student",
  viewer: null,
  message: null,
  replies: [],
  threads: [],
  lines: [],
  lineIdx: 0,
  charIdx: 0,
  charAccumulator: 0,
  crRemainingSec: 0,
  crStartNormX: 0,
  printingActive: false,
  printFinished: false,
  appendQueue: [], // For animating newly transmitted replies onto slip
  anim: {
    clock: 0,
    online: false,
    printing: false,
    headNormX: 0,
    sprocketPhase: 0,
    currentLinePreview: "",
    particles: []
  },
  lastRafMs: 0,
  bounceTimer: null
};

function readCachedUserSnapshot() {
  for (const store of [window.sessionStorage, window.localStorage]) {
    try {
      const raw = store.getItem(SESSION_USER_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.login_id) return parsed;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

function updateCachedUserPoints(newPoints) {
  for (const store of [window.sessionStorage, window.localStorage]) {
    try {
      const raw = store.getItem(SESSION_USER_CACHE_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        parsed.points = Number(newPoints);
        store.setItem(SESSION_USER_CACHE_KEY, JSON.stringify(parsed));
      }
    } catch {
      // ignore
    }
  }
}

function clearCachedUserSnapshot() {
  try {
    sessionStorage.removeItem(SESSION_USER_CACHE_KEY);
    localStorage.removeItem(SESSION_USER_CACHE_KEY);
  } catch {
    // ignore
  }
}

function syncStatusStrip(viewer) {
  if (!viewer) return;
  const isAdmin = viewer.role === "admin" || viewer.role === "teacher";
  const clsPart =
    !isAdmin && viewer.class
      ? `${viewer.class}${viewer.class_number ? ` #${viewer.class_number}` : ""} // `
      : isAdmin
        ? "ADMIN // "
        : "";
  if (els.userTag) {
    els.userTag.textContent = `${clsPart}${viewer.display_name || viewer.login_id}`;
  }
  if (els.coinBalance && viewer.points !== undefined && viewer.points !== null) {
    els.coinBalance.textContent = Number(viewer.points).toLocaleString();
  }
}

function syncSfxButton() {
  if (!els.btnSfxToggle) return;
  const on = audio.isEnabled();
  els.btnSfxToggle.textContent = on ? "[SFX: ON]" : "[SFX: OFF]";
  els.btnSfxToggle.classList.toggle("is-on", on);
}

function showStatusBanner(msg) {
  if (!els.statusBanner) return;
  els.statusBanner.textContent = msg;
  els.statusBanner.classList.remove("hidden");
}

function triggerPaperMicroBounce() {
  if (!els.paperSheet) return;
  els.paperSheet.classList.add("step-bounce");
  clearTimeout(state.bounceTimer);
  state.bounceTimer = setTimeout(() => {
    els.paperSheet?.classList.remove("step-bounce");
  }, 65);
}

function spawnInkMicroParticles(normX) {
  for (let i = 0; i < 3; i += 1) {
    state.anim.particles.push({
      normX,
      ox: (Math.random() - 0.5) * 8,
      oy: (Math.random() - 0.5) * 6,
      vy: -8 - Math.random() * 12,
      alpha: 0.9
    });
  }
  if (state.anim.particles.length > 42) {
    state.anim.particles.splice(0, state.anim.particles.length - 42);
  }
}

function scrollPaperToActivePlaten(forceBottom = false) {
  if (!els.viewport) return;
  if (forceBottom || state.printingActive) {
    els.viewport.scrollTop = els.viewport.scrollHeight;
  }
}

function renderPrintedTextDom() {
  if (!els.printedLines) return;
  if (!state.lines.length) {
    els.printedLines.textContent = "";
    return;
  }

  if (state.printFinished) {
    els.printedLines.textContent = state.lines.join("\n");
    state.anim.currentLinePreview = state.lines[state.lines.length - 1] || "";
    return;
  }

  const completed = state.lines.slice(0, state.lineIdx);
  const activeFull = state.lines[state.lineIdx] ?? "";
  const activePartial = activeFull.slice(0, state.charIdx);
  completed.push(activePartial);
  state.anim.currentLinePreview = activePartial;

  els.printedLines.textContent = completed.join("\n");
  const caret = document.createElement("span");
  caret.className = "telex-cursor-caret";
  caret.setAttribute("aria-hidden", "true");
  els.printedLines.appendChild(caret);
}

function beginMessagePrintSequence() {
  if (!state.message) return;
  state.lines = buildStrictMessageLines(state.message);
  state.lineIdx = 0;
  state.charIdx = 0;
  state.charAccumulator = 0;
  state.crRemainingSec = 0;
  state.printingActive = true;
  state.printFinished = false;
  state.anim.headNormX = 0;
  state.anim.printing = true;

  if (els.replySlip) {
    els.replySlip.classList.add("hidden");
  }
  if (els.btnFastForward) {
    els.btnFastForward.disabled = false;
  }

  audio.playRelayClick();
  renderPrintedTextDom();
  scrollPaperToActivePlaten(true);
}

function finishPrintingImmediately({ playBell = true } = {}) {
  if (!state.message) return;
  state.printingActive = false;
  state.printFinished = true;
  state.lineIdx = state.lines.length;
  state.charIdx = 0;
  state.crRemainingSec = 0;
  state.anim.printing = false;
  state.anim.headNormX = 0;

  if (els.btnFastForward) {
    els.btnFastForward.disabled = true;
  }

  renderPrintedTextDom();
  triggerPaperMicroBounce();
  if (playBell) {
    audio.playEndBell();
  }
  revealTransmissionResponseSlip();
}

/* =========================================================
   INTEGRATED FANFOLD TRANSMISSION RESPONSE SLIP & PENALTY MODAL
   ========================================================= */
function openPenaltyModal(errorText, updatedPoints) {
  if (typeof updatedPoints === "number" && Number.isFinite(updatedPoints)) {
    if (state.viewer) state.viewer.points = updatedPoints;
    if (els.coinBalance) els.coinBalance.textContent = updatedPoints.toLocaleString();
    updateCachedUserPoints(updatedPoints);
  }
  audio.playPenaltyBuzzer();
  if (els.penaltyMessage) {
    els.penaltyMessage.textContent = errorText || PENALTY_EXACT_TEXT;
  }
  els.penaltyModal?.classList.remove("hidden");
  els.penaltyDismissBtn?.focus();
}

function closePenaltyModal() {
  els.penaltyModal?.classList.add("hidden");
}

function animateNewReplyStamp(entryEl, fullBodyText) {
  const bodyEl = entryEl.querySelector(".telex-reply-body");
  if (!bodyEl) return;
  bodyEl.textContent = "";
  let idx = 0;
  state.anim.printing = true;

  const step = () => {
    if (document.hidden) {
      requestAnimationFrame(step);
      return;
    }
    const burst = 3;
    for (let b = 0; b < burst && idx < fullBodyText.length; b += 1) {
      const ch = fullBodyText[idx];
      idx += 1;
      if (ch.trim()) {
        audio.playPinBuzz(ch.charCodeAt(0));
      }
    }
    bodyEl.textContent = fullBodyText.slice(0, idx);
    state.anim.headNormX = Math.min(1, (idx % PAPER_MAX_COLS) / PAPER_MAX_COLS);
    spawnInkMicroParticles(state.anim.headNormX);
    scrollPaperToActivePlaten(true);

    if (idx < fullBodyText.length) {
      requestAnimationFrame(step);
    } else {
      state.anim.printing = false;
      state.anim.headNormX = 0;
      triggerPaperMicroBounce();
      audio.playEndBell();
    }
  };
  requestAnimationFrame(step);
}

function buildReplyEntryDom(rep) {
  const isTeacher = rep.sender_role === "admin" || rep.sender_role === "teacher";
  const box = document.createElement("div");
  box.className = `telex-reply-entry ${isTeacher ? "is-teacher" : "is-student"}`;

  const stamp = document.createElement("div");
  stamp.className = "telex-reply-stamp";
  stamp.textContent = isTeacher
    ? `[TEACHER // ${rep.sender_name || "Teacher"} // ${formatTelexHeaderHkt(rep.created_ms)}]`
    : `[STUDENT // ${rep.sender_name || rep.student_login_id}${
        rep.sender_class ? ` (${rep.sender_class})` : ""
      } // ${formatTelexHeaderHkt(rep.created_ms)}]`;

  const body = document.createElement("div");
  body.className = "telex-reply-body";
  body.textContent = rep.body_text || "";

  box.append(stamp, body);
  return box;
}

function revealTransmissionResponseSlip() {
  if (!els.replySlip || !state.message) return;
  els.replySlip.innerHTML = "";
  els.replySlip.classList.remove("hidden");

  const perfTag = document.createElement("div");
  perfTag.className = "telex-perforation-tag";
  perfTag.textContent = "// TRANSMISSION RESPONSE SLIP (PERFORATED TEAR-OFF SECTION) //";
  els.replySlip.appendChild(perfTag);

  if (state.viewerRole === "admin") {
    renderAdminResponseSlip();
  } else {
    renderStudentResponseSlip();
  }

  requestAnimationFrame(() => {
    if (els.viewport) {
      els.viewport.scrollBy({ top: 140, behavior: "smooth" });
    }
  });
}

function renderAdminResponseSlip() {
  const msg = state.message;
  const adminBar = document.createElement("div");
  adminBar.className = "telex-admin-bar";

  const statsSpan = document.createElement("span");
  statsSpan.style.fontWeight = "900";
  statsSpan.style.fontSize = "12.5px";
  statsSpan.textContent = `ADMIN OVERSIGHT // READ BY ${msg.read_count ?? 0} STUDENT(S) // ${state.threads.length} THREAD(S)`;

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  const syncToggleVisual = () => {
    const on = Number(msg.allow_replies) === 1;
    toggleBtn.className = `telex-paper-btn telex-paper-btn-toggle ${on ? "is-on" : "is-off"}`;
    toggleBtn.textContent = `[ALLOW REPLIES: ${on ? "ON" : "OFF"}]`;
  };
  syncToggleVisual();

  toggleBtn.addEventListener("click", async () => {
    audio.unlock();
    toggleBtn.disabled = true;
    const nextAllow = Number(msg.allow_replies) === 1 ? 0 : 1;
    try {
      const res = await fetch(`/api/messages/${msg.id}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allow_replies: nextAllow })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        msg.allow_replies = nextAllow;
        audio.playRelayClick();
        syncToggleVisual();
      }
    } finally {
      toggleBtn.disabled = false;
    }
  });

  adminBar.append(statsSpan, toggleBtn);
  els.replySlip.appendChild(adminBar);

  if (!state.threads.length) {
    const emptyBox = document.createElement("div");
    emptyBox.className = "telex-status-banner";
    emptyBox.textContent = "NO STUDENT REPLIES RECEIVED ON THIS TRANSMISSION YET.";
    els.replySlip.appendChild(emptyBox);
    return;
  }

  state.threads.forEach((th) => {
    const group = document.createElement("div");
    group.className = "telex-admin-student-group";

    const title = document.createElement("div");
    title.className = "telex-admin-student-title";
    title.textContent = `THREAD // ${th.student_label} (${th.student_login_id})`;
    group.appendChild(title);

    const threadList = document.createElement("div");
    threadList.className = "telex-thread-list";
    th.replies.forEach((rep) => {
      threadList.appendChild(buildReplyEntryDom(rep));
    });
    group.appendChild(threadList);

    const form = document.createElement("form");
    form.className = "telex-reply-form";

    const head = document.createElement("div");
    head.className = "telex-reply-form-head";
    const lbl = document.createElement("span");
    lbl.textContent = `TEACHER REPLY TO ${th.student_label.toUpperCase()}`;
    const counter = document.createElement("span");
    counter.textContent = "0 / 500";
    head.append(lbl, counter);

    const area = document.createElement("textarea");
    area.className = "telex-reply-textarea";
    area.maxLength = 500;
    area.placeholder = "Type teacher response (plain text, <= 500 chars)...";
    area.addEventListener("input", () => {
      counter.textContent = `${area.value.length} / 500`;
    });

    const act = document.createElement("div");
    act.className = "telex-reply-actions";
    const note = document.createElement("span");
    note.className = "telex-kind-note";
    note.textContent = `PRIVATE THREAD WITH ${th.student_login_id}`;
    const sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.className = "telex-paper-btn";
    sendBtn.textContent = "[TRANSMIT REPLY]";
    act.append(note, sendBtn);

    const errLine = document.createElement("div");
    errLine.className = "telex-status-banner hidden";

    form.append(head, area, errLine, act);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      audio.unlock();
      const text = area.value.trim();
      if (!text || sendBtn.disabled) return;
      sendBtn.disabled = true;
      sendBtn.textContent = "[TRANSMITTING...]";
      errLine.classList.add("hidden");

      try {
        const res = await fetch("/api/messages/reply", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message_id: msg.id,
            student_login_id: th.student_login_id,
            body_text: text
          })
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          errLine.textContent = data?.error || "Transmission failed.";
          errLine.classList.remove("hidden");
          return;
        }
        area.value = "";
        counter.textContent = "0 / 500";
        th.replies.push(data.reply);
        state.replies.push(data.reply);
        const entryDom = buildReplyEntryDom(data.reply);
        threadList.appendChild(entryDom);
        animateNewReplyStamp(entryDom, data.reply.body_text);
      } catch {
        errLine.textContent = "Network error during Telex transmission.";
        errLine.classList.remove("hidden");
      } finally {
        sendBtn.disabled = false;
        sendBtn.textContent = "[TRANSMIT REPLY]";
      }
    });

    group.appendChild(form);
    els.replySlip.appendChild(group);
  });
}

function renderStudentResponseSlip() {
  const msg = state.message;
  const threadList = document.createElement("div");
  threadList.className = "telex-thread-list";

  state.replies.forEach((rep) => {
    threadList.appendChild(buildReplyEntryDom(rep));
  });
  els.replySlip.appendChild(threadList);

  if (Number(msg.allow_replies) !== 1) {
    const closedStamp = document.createElement("div");
    closedStamp.className = "telex-closed-stamp";
    closedStamp.textContent = CLOSED_TRANSMISSION_STAMP;
    els.replySlip.appendChild(closedStamp);
    return;
  }

  const form = document.createElement("form");
  form.className = "telex-reply-form";

  const head = document.createElement("div");
  head.className = "telex-reply-form-head";
  const lbl = document.createElement("span");
  lbl.textContent = "PRIVATE TELEX REPLY TO TEACHER";
  const counter = document.createElement("span");
  counter.textContent = "0 / 500 CHARS";
  head.append(lbl, counter);

  const area = document.createElement("textarea");
  area.className = "telex-reply-textarea";
  area.maxLength = 500;
  area.required = true;
  area.placeholder = "Type your reply to your teacher here (plain text only, no emojis)...";
  area.addEventListener("input", () => {
    counter.textContent = `${area.value.length} / 500 CHARS`;
  });

  const errLine = document.createElement("div");
  errLine.className = "telex-status-banner hidden";

  const act = document.createElement("div");
  act.className = "telex-reply-actions";
  const note = document.createElement("span");
  note.className = "telex-kind-note";
  note.textContent = "KIND CLASSROOM LANGUAGE ONLY (EN / CANTONESE / CHINESE) -- ZERO EMOJIS";
  const sendBtn = document.createElement("button");
  sendBtn.type = "submit";
  sendBtn.className = "telex-paper-btn";
  sendBtn.textContent = "[TRANSMIT REPLY]";
  act.append(note, sendBtn);

  form.append(head, area, errLine, act);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    audio.unlock();
    const text = area.value.trim();
    if (!text || sendBtn.disabled) return;
    sendBtn.disabled = true;
    sendBtn.textContent = "[TRANSMITTING...]";
    errLine.classList.add("hidden");

    try {
      const res = await fetch("/api/messages/reply", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message_id: msg.id,
          body_text: text
        })
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.ok) {
        if (data?.penalized) {
          openPenaltyModal(data.error || PENALTY_EXACT_TEXT, data.points);
          return;
        }
        if (res.status === 403 && Number(msg.allow_replies) === 1) {
          // Teacher closed replies live while page was open
          msg.allow_replies = 0;
          revealTransmissionResponseSlip();
          return;
        }
        errLine.textContent = data?.error || "Could not transmit reply.";
        errLine.classList.remove("hidden");
        return;
      }

      area.value = "";
      counter.textContent = "0 / 500 CHARS";
      state.replies.push(data.reply);
      const entryDom = buildReplyEntryDom(data.reply);
      threadList.appendChild(entryDom);
      animateNewReplyStamp(entryDom, data.reply.body_text);
    } catch {
      errLine.textContent = "Network error while transmitting reply.";
      errLine.classList.remove("hidden");
    } finally {
      sendBtn.disabled = false;
      sendBtn.textContent = "[TRANSMIT REPLY]";
    }
  });

  els.replySlip.appendChild(form);
}

/* =========================================================
   DELTA-TIMED RAF LOOP (PAUSES AUTOMATICALLY WHEN HIDDEN)
   ========================================================= */
function updateParticles(dt) {
  for (let i = state.anim.particles.length - 1; i >= 0; i -= 1) {
    const pt = state.anim.particles[i];
    pt.oy += pt.vy * dt;
    pt.alpha -= dt * 2.6;
    if (pt.alpha <= 0) {
      state.anim.particles.splice(i, 1);
    }
  }
}

function stepDotMatrixPrinter(dt) {
  if (!state.printingActive || state.printFinished) return;

  // Handle active carriage return zip + tractor paper feed
  if (state.crRemainingSec > 0) {
    state.crRemainingSec = Math.max(0, state.crRemainingSec - dt);
    const t = state.crRemainingSec / CR_DURATION_SEC;
    state.anim.headNormX = state.crStartNormX * t;
    state.anim.sprocketPhase += dt * 3.2;

    if (state.crRemainingSec === 0) {
      state.lineIdx += 1;
      state.charIdx = 0;
      state.anim.headNormX = 0;
      triggerPaperMicroBounce();

      if (state.lineIdx >= state.lines.length) {
        finishPrintingImmediately({ playBell: true });
        return;
      }
      renderPrintedTextDom();
      scrollPaperToActivePlaten();
    }
    return;
  }

  const currentLine = state.lines[state.lineIdx] ?? "";
  if (currentLine.length === 0) {
    // Blank line: immediate carriage advance
    audio.playCarriageReturn();
    state.crStartNormX = state.anim.headNormX;
    state.crRemainingSec = CR_DURATION_SEC * 0.55;
    return;
  }

  state.charAccumulator += dt * CHARS_PER_SECOND;
  const steps = Math.floor(state.charAccumulator);
  if (steps <= 0) return;
  state.charAccumulator -= steps;

  for (let s = 0; s < steps; s += 1) {
    if (state.charIdx < currentLine.length) {
      const ch = currentLine[state.charIdx];
      state.charIdx += 1;

      let colWidth = 0;
      for (let i = 0; i < state.charIdx; i += 1) {
        colWidth += charDisplayCols(currentLine[i]);
      }
      state.anim.headNormX = Math.min(1, colWidth / PAPER_MAX_COLS);

      if (ch.trim().length > 0) {
        audio.playPinBuzz(ch.codePointAt(0) || 65);
        spawnInkMicroParticles(state.anim.headNormX);
      }
    }

    if (state.charIdx >= currentLine.length) {
      renderPrintedTextDom();
      scrollPaperToActivePlaten();
      audio.playCarriageReturn();
      state.crStartNormX = state.anim.headNormX;
      state.crRemainingSec = CR_DURATION_SEC;
      state.charAccumulator = 0;
      return;
    }
  }

  renderPrintedTextDom();
  scrollPaperToActivePlaten();
}

function rafTick(nowMs) {
  requestAnimationFrame(rafTick);
  if (document.hidden) {
    state.lastRafMs = nowMs;
    return;
  }
  const rawDt = state.lastRafMs > 0 ? (nowMs - state.lastRafMs) / 1000 : 0.016;
  state.lastRafMs = nowMs;
  const dt = Math.min(0.08, Math.max(0.001, rawDt));

  state.anim.clock += dt;
  stepDotMatrixPrinter(dt);
  updateParticles(dt);
  renderTelexChassis(els.chassisCanvas, state.anim);
}

/* =========================================================
   BOOT, SESSION CHECK & THREAD FETCH
   ========================================================= */
async function bootTelexReader() {
  paintCoinCanvas(els.coinCanvas);
  paintPenaltyWarningCanvas(els.penaltyCanvas);
  paintDeskBackdrop(els.deskCanvas);
  applyProceduralFanfoldTexture(els.paperSheet);
  syncSfxButton();

  const cachedUser = readCachedUserSnapshot();
  if (cachedUser) {
    syncStatusStrip(cachedUser);
  }

  const params = new URLSearchParams(window.location.search);
  const msgId = Number(params.get("id") || params.get("message_id") || 0);
  if (!Number.isInteger(msgId) || msgId <= 0) {
    window.location.replace("/");
    return;
  }
  state.messageId = msgId;

  // Start hardware render loop immediately
  requestAnimationFrame(rafTick);

  try {
    const loginParam = cachedUser?.login_id ? `&login_id=${encodeURIComponent(cachedUser.login_id)}` : "";
    const res = await fetch(`/api/messages/thread?message_id=${encodeURIComponent(String(msgId))}${loginParam}`, {
      credentials: "same-origin",
      cache: "no-store"
    });

    if (res.status === 401) {
      clearCachedUserSnapshot();
      window.location.replace("/");
      return;
    }

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok || !data?.message) {
      showStatusBanner(data?.error || "TELETYPE ERROR // UNABLE TO LOAD MESSAGE RELAY.");
      if (els.btnFastForward) els.btnFastForward.disabled = true;
      if (els.btnReprint) els.btnReprint.disabled = true;
      return;
    }

    state.viewerRole = data.viewerRole || "student";
    state.viewer = data.viewer || cachedUser;
    state.message = data.message;
    state.replies = Array.isArray(data.replies) ? data.replies : [];
    state.threads = Array.isArray(data.threads) ? data.threads : [];
    state.anim.online = true;

    syncStatusStrip(state.viewer);
    if (state.viewer?.points !== undefined) {
      updateCachedUserPoints(state.viewer.points);
    }

    // Mark message and replies as read on load
    if (state.viewerRole === "student") {
      fetch("/api/messages/read", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message_id: msgId,
          login_id: state.viewer?.login_id || ""
        })
      }).catch(() => {});
    }

    beginMessagePrintSequence();
  } catch {
    showStatusBanner("TELETYPE LINE FAULT // CHECK NETWORK CONNECTION AND RETRY.");
  }
}

// Hardware Button & Lifecycle Wiring
["pointerdown", "keydown"].forEach((evt) => {
  window.addEventListener(
    evt,
    () => {
      audio.unlock();
    },
    { once: true, passive: true }
  );
});

document.addEventListener("visibilitychange", () => {
  audio.onVisibilityChange();
});

window.addEventListener("resize", () => {
  paintDeskBackdrop(els.deskCanvas);
  applyProceduralFanfoldTexture(els.paperSheet);
});

els.btnTearBack?.addEventListener("click", () => {
  audio.unlock();
  audio.playPaperTear();
  els.btnTearBack.disabled = true;
  if (els.paperSheet) {
    els.paperSheet.style.transition = "transform 0.16s ease-in, opacity 0.16s ease-in";
    els.paperSheet.style.transform = "translateY(-18px) rotate(-0.6deg)";
    els.paperSheet.style.opacity = "0.75";
  }
  setTimeout(() => {
    window.location.assign("/");
  }, 175);
});

els.btnFastForward?.addEventListener("click", () => {
  audio.unlock();
  if (!state.printFinished && state.message) {
    finishPrintingImmediately({ playBell: true });
  }
});

els.btnReprint?.addEventListener("click", () => {
  audio.unlock();
  if (state.message) {
    beginMessagePrintSequence();
  }
});

els.btnSfxToggle?.addEventListener("click", () => {
  audio.setEnabled(!audio.isEnabled());
  syncSfxButton();
});

els.penaltyDismissBtn?.addEventListener("click", () => {
  audio.playRelayClick();
  closePenaltyModal();
});

els.penaltyModal?.addEventListener("click", (e) => {
  if (e.target === els.penaltyModal) {
    closePenaltyModal();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !els.penaltyModal?.classList.contains("hidden")) {
    closePenaltyModal();
  }
});

void bootTelexReader();
