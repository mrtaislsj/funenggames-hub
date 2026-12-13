/**
 * Interactive Class Pet Sanctuary Frontend Engine (funenggames.uk)
 * ----------------------------------------------------------------
 * - 5 Evolution Stages (Mystery Egg -> Baby Blob -> Sprout Knight -> Robo-Dragon -> Cosmic Phoenix)
 * - 32-bit Habitat PNGs + live animated 32-bit ambient particle pass (Zero SVG)
 * - 16-bit Pet Sprites + Equippable Costume Overlays (Pixel Shades, HK Minibus Sign, Rocket Jetpack, Rayquaza Wings)
 * - Eating, Playing, Hand-Petting & iPad Tap-to-Interact animations + WebAudio SFX
 * - Dynamic Curriculum Speech Bubbles (Care Reminders, 2x Daily Quest Nudges, 3A/4A Word/Idiom Tips)
 * - Class Piggy Bank collaborative donations & milestone unlocks
 * - Weekly Best Carer (+20 Coins) Live Leader Badge + Winner Spotlight Banner
 * - 3A vs 4A Rival Window + Live Activity Ticker + Teacher Control Drawer
 */

import { renderMiniAvatar } from "./sprites-student.js";

const AUDIO = {
  ctx: null,
  muted: false
};

function getCtx() {
  if (!AUDIO.ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) AUDIO.ctx = new Ctx();
  }
  if (AUDIO.ctx && AUDIO.ctx.state === "suspended") {
    AUDIO.ctx.resume().catch(() => {});
  }
  return AUDIO.ctx;
}

function tone(freq, dur, { type = "sine", vol = 0.08, delay = 0, slideTo = null } = {}) {
  if (AUDIO.muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0008, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  } catch {
    // ignore before gesture
  }
}

function noiseBurst(dur, { freq = 1400, q = 2.0, vol = 0.07, delay = 0 } = {}) {
  if (AUDIO.muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const len = Math.max(64, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = freq;
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    src.start(ctx.currentTime + delay);
  } catch {
    // ignore
  }
}

export const PET_SFX = {
  drink() {
    [300, 380, 460].forEach((f, i) => {
      tone(f, 0.11, { type: "sine", vol: 0.09, delay: i * 0.09, slideTo: f * 1.95 });
    });
    tone(1046, 0.22, { type: "triangle", vol: 0.06, delay: 0.28 });
  },
  eat() {
    [0, 0.13, 0.26].forEach((d, i) => {
      noiseBurst(0.08, { freq: 1100 + i * 220, q: 1.8, vol: 0.1, delay: d });
      tone(220 + i * 35, 0.06, { type: "triangle", vol: 0.06, delay: d });
    });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, 0.16, { type: "triangle", vol: 0.075, delay: 0.36 + i * 0.06 });
    });
  },
  play() {
    tone(260, 0.16, { type: "sawtooth", vol: 0.07, delay: 0, slideTo: 690 });
    tone(690, 0.14, { type: "sawtooth", vol: 0.06, delay: 0.14, slideTo: 320 });
    tone(1046, 0.18, { type: "triangle", vol: 0.07, delay: 0.28 });
  },
  pet() {
    tone(587, 0.12, { type: "sine", vol: 0.08, delay: 0, slideTo: 880 });
    tone(784, 0.18, { type: "triangle", vol: 0.08, delay: 0.11, slideTo: 1046 });
  },
  coin() {
    tone(987.77, 0.09, { type: "square", vol: 0.06, delay: 0 });
    tone(1318.51, 0.22, { type: "square", vol: 0.06, delay: 0.08 });
  },
  evolve() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0];
    fanfare.forEach((f, i) => {
      tone(f, 0.26, { type: i < 3 ? "triangle" : "sine", vol: 0.09, delay: i * 0.09 });
    });
  },
  tap() {
    tone(660, 0.09, { type: "sine", vol: 0.08, delay: 0, slideTo: 990 });
  }
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function vitalColor(v) {
  if (v >= 70) return "#4ade80";
  if (v >= 40) return "#fbbf24";
  return "#fb7185";
}

function ensureSanctuaryStyles() {
  if (document.getElementById("petSanctuaryStyles")) return;
  const st = document.createElement("style");
  st.id = "petSanctuaryStyles";
  st.textContent = `
    .pet-spotlight-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      padding: 10px 16px; border-radius: 12px; margin-bottom: 12px;
      background: linear-gradient(90deg, rgba(234,179,8,0.22), rgba(249,115,22,0.18), rgba(234,179,8,0.22));
      border: 1.5px solid #facc15; color: #fef08a; font-weight: 800; font-size: 13px;
      box-shadow: 0 0 20px rgba(250,204,21,0.2);
    }
    .pet-weekly-leader-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      margin-top: 10px; padding: 9px 13px; border-radius: 10px;
      background: rgba(15, 23, 42, 0.85); border: 1.5px solid rgba(56, 189, 248, 0.55);
      color: #e0f2fe; font-size: 12.5px; font-weight: 700;
    }
    .pet-dialogue-box {
      margin-top: 10px; padding: 10px 14px; border-radius: 10px;
      background: rgba(15, 23, 42, 0.9); border: 1.5px solid rgba(250, 204, 21, 0.55);
      color: #fef9c3; font-size: 13px; font-weight: 700;
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    }
    .pet-dialogue-link {
      padding: 5px 11px; border-radius: 8px; text-decoration: none; font-size: 12px; font-weight: 800;
      background: linear-gradient(180deg, #38bdf8, #0284c7); color: #020617; white-space: nowrap;
    }
    .pet-piggy-box {
      background: rgba(15, 23, 42, 0.72); border: 1.5px solid rgba(244, 114, 182, 0.45);
      border-radius: 12px; padding: 12px; margin-bottom: 12px;
    }
    .pet-piggy-controls { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 8px; }
    .pet-piggy-input {
      width: 92px; padding: 6px 8px; border-radius: 8px; border: 1px solid #475569;
      background: #0f172a; color: #f8fafc; font-weight: 800; font-size: 13px;
    }
    .pet-rival-card {
      background: linear-gradient(145deg, rgba(30,27,75,0.88), rgba(15,23,42,0.92));
      border: 1.5px solid rgba(244, 63, 94, 0.55); border-radius: 14px; padding: 12px 14px; margin-bottom: 14px;
    }
    .pet-rival-row { display: flex; align-items: center; gap: 12px; margin-top: 8px; }
    .pet-rival-thumb {
      width: 56px; height: 56px; border-radius: 10px; border: 1.5px solid #475569;
      background: #020617; object-fit: contain; image-rendering: pixelated; padding: 4px;
    }
    .pet-teacher-drawer {
      background: linear-gradient(145deg, rgba(15,23,42,0.94), rgba(30,41,59,0.92));
      border: 1.5px solid #a855f7; border-radius: 14px; padding: 12px 14px; margin-bottom: 14px;
    }
    .pet-teacher-grid { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 8px; }
    .pet-stage-roadmap {
      display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; margin-top: 10px;
    }
    .pet-stage-pip {
      background: rgba(15,23,42,0.75); border: 1px solid #334155; border-radius: 9px;
      padding: 6px 4px; text-align: center; font-size: 10.5px; color: #94a3b8;
    }
    .pet-stage-pip.reached { border-color: #38bdf8; color: #e0f2fe; }
    .pet-stage-pip.current { border-color: #facc15; background: rgba(250,204,21,0.14); color: #fef08a; font-weight: 800; }
    .pet-stage-pip img { width: 34px; height: 34px; image-rendering: pixelated; display: block; margin: 0 auto 3px; }
    .pet-cosmetic-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(185px, 1fr)); gap: 10px; }
    .pet-cosmetic-card {
      background: rgba(15,23,42,0.78); border: 1.5px solid #334155; border-radius: 12px; padding: 10px;
      display: flex; flex-direction: column; gap: 6px;
    }
    .pet-cosmetic-card.unlocked { border-color: rgba(74, 222, 128, 0.55); }
    .pet-cosmetic-card.equipped { border-color: #facc15; box-shadow: 0 0 14px rgba(250,204,21,0.25); }
    .pet-cosmetic-preview {
      width: 100%; height: 76px; object-fit: cover; border-radius: 8px; image-rendering: pixelated; background: #020617;
    }
    .pet-cosmetic-preview.contain { object-fit: contain; padding: 4px; }
    .pet-feed-list {
      display: flex; flex-direction: column; gap: 7px; max-height: 260px; overflow-y: auto;
    }
    .pet-feed-row {
      display: flex; align-items: center; gap: 8px; padding: 7px 10px;
      border-radius: 10px; background: rgba(15, 23, 42, 0.82);
      border: 1px solid rgba(148, 163, 184, 0.18); font-size: 12.5px;
    }
    .pet-feed-row .leader-mini-avatar {
      display: inline-flex; align-items: center; justify-content: center;
      width: 28px; height: 28px; flex: 0 0 28px;
    }
    .pet-feed-row .avatar-portrait-wrap,
    .pet-feed-row .mini-avatar-pixel {
      width: 28px; height: 28px;
    }
    .pet-feed-row .avatar-pet-badge,
    .pet-leader-row .avatar-pet-badge {
      width: 15px; height: 15px; min-width: 15px; min-height: 15px; right: -4px; bottom: -4px;
    }
    .pet-feed-row .avatar-pet-shiny-star,
    .pet-leader-row .avatar-pet-shiny-star {
      width: 8px; height: 8px; top: -2px; right: -2px;
    }
    @media (max-width: 640px) {
      .pet-stage-roadmap { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
  `;
  document.head.appendChild(st);
}

export function createClassPetController({
  container,
  getHudPoints,
  onPointsChanged,
  onOpenStudentProfile,
  onNotify
}) {
  let petData = null;
  let selectedClass = null;
  let activeTab = "pantry"; // "pantry" | "habitats" | "costumes"
  let busy = false;
  let rafId = null;
  let lastTs = 0;
  let disposed = true;
  let refreshTimerId = null;

  // Live animations & curriculum speech bubble state
  const imgCache = new Map();
  let reactionUntilMs = 0;
  let reactionKind = null; // "eat" | "play" | "pet" | "tap" | "evolve" | "donate"
  let activeAction = null; // { mode: "eat"|"play"|"pet", itemImg, startedMs, durationMs }
  let speechCycleIdx = 0;
  let activeDialogue = null; // { text, gameFolder?, gameLabel? }
  let particles = [];
  const ambientMotes = Array.from({ length: 24 }, (_, i) => ({
    x: 16 + ((i * 53) % 448),
    y: 18 + ((i * 37) % 210),
    vx: ((i % 2 === 0 ? 1 : -1) * (6 + (i % 5) * 3)),
    vy: -10 - (i % 4) * 5,
    size: i % 3 === 0 ? 3 : 2,
    phase: i * 0.7,
    color: i % 3 === 0 ? "#fef08a" : i % 3 === 1 ? "#7dd3fc" : "#f9a8d4"
  }));

  function loadImg(src) {
    if (!src) return null;
    if (imgCache.has(src)) return imgCache.get(src);
    const img = new Image();
    img.src = src;
    imgCache.set(src, img);
    return img;
  }

  function spawnParticles(kind, count = 18, cx = 240, cy = 148) {
    const palette = {
      droplet: ["#38bdf8", "#7dd3fc", "#e0f2fe"],
      heart: ["#fb7185", "#f472b6", "#fda4af"],
      crumb: ["#facc15", "#fb923c", "#fde68a"],
      sparkle: ["#fde047", "#38bdf8", "#c084fc", "#4ade80"],
      note: ["#f472b6", "#38bdf8", "#facc15"]
    };
    const colors = palette[kind] || palette.sparkle;
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 88;
      particles.push({
        x: cx + (Math.random() - 0.5) * 44,
        y: cy + (Math.random() - 0.5) * 32,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 36,
        life: 0.75 + Math.random() * 0.65,
        maxLife: 1.4,
        kind,
        color: colors[i % colors.length]
      });
    }
  }

  function buildNextCurriculumDialogue() {
    if (!petData?.pet) return null;
    const pet = petData.pet;
    const vitals = pet.vitals || {};
    const cur = petData.curriculum || { dailyQuests: [], tips: [] };
    const pool = [];

    if (vitals.hunger < 40) {
      pool.push({ text: `🍢 My hunger is at ${vitals.hunger}%! Feed me a Siu Mai on a Stick!` });
    }
    if (vitals.energy < 40) {
      pool.push({ text: `🧋 My energy is at ${vitals.energy}%! Treat me to a Bubble Tea Turbo Boost!` });
    }
    if (vitals.happiness < 40) {
      pool.push({ text: `🐔 My happiness is at ${vitals.happiness}%! Play with the Screaming Rubber Chicken!` });
    }

    for (const q of cur.dailyQuests || []) {
      pool.push({ text: `⚡ ${q.line}`, gameFolder: q.game, gameLabel: q.label });
    }
    for (const tip of cur.tips || []) {
      pool.push({ text: `📖 ${tip}` });
    }

    if (!pool.length) {
      return { text: `✨ Hi Class ${pet.className}! Let's earn coins and evolve together!` };
    }
    const chosen = pool[speechCycleIdx % pool.length];
    speechCycleIdx += 1;
    return chosen;
  }

  function triggerTapInteraction() {
    if (!petData?.pet) return;
    PET_SFX.tap();
    reactionKind = "tap";
    reactionUntilMs = Date.now() + 900;
    activeDialogue = buildNextCurriculumDialogue();
    spawnParticles("sparkle", 14, 240, 146);
    updateDialogueDom();
  }

  function updateDialogueDom() {
    const box = container?.querySelector("#petDialogueBox");
    if (!box || !activeDialogue) return;
    box.innerHTML = `
      <span>💬 ${esc(activeDialogue.text)}</span>
      ${
        activeDialogue.gameFolder
          ? `<a class="pet-dialogue-link" href="/${esc(activeDialogue.gameFolder)}/">Play ${esc(activeDialogue.gameLabel || activeDialogue.gameFolder)} →</a>`
          : ""
      }
    `;
  }

  async function fetchState() {
    const q = selectedClass ? `?class=${encodeURIComponent(selectedClass)}` : "";
    const res = await fetch(`/api/pet${q}`, { credentials: "same-origin", cache: "no-store" });
    const data = await res.json();
    if (res.ok && data.ok) {
      petData = data;
      selectedClass = data.className;
      if (!activeDialogue) {
        activeDialogue = buildNextCurriculumDialogue();
      }
      render();
    }
  }

  async function doCare(itemId) {
    if (busy || !petData) return;
    busy = true;
    try {
      const res = await fetch("/api/pet/care", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, className: selectedClass })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify?.(data.error || "Could not complete care action.");
        return;
      }
      petData = data;
      if (typeof data.points === "number") onPointsChanged?.(data.points);
      const item = data.item;
      const mode = item?.animMode || (item?.id === "pet_pat" ? "pet" : "eat");
      const now = Date.now();
      activeAction = {
        mode,
        itemImg: mode === "pet" ? "/hub/assets/pet/pet_hand.png?v=1" : item?.image || null,
        startedMs: now,
        durationMs: mode === "pet" ? 1900 : 2100
      };
      reactionKind = data.evolved ? "evolve" : mode;
      reactionUntilMs = now + (data.evolved ? 2800 : 2200);
      if (data.evolved) {
        PET_SFX.evolve();
        spawnParticles("sparkle", 36, 240, 140);
        activeDialogue = { text: `🌟 EVOLUTION! ${data.pet.petName} evolved into ${data.pet.stage.title}!` };
        onNotify?.(`🌟 ${data.pet.petName} evolved into Lv.${data.pet.stage.stage} ${data.pet.stage.title}!`);
      } else {
        (PET_SFX[item?.sfx] || PET_SFX.eat)();
        spawnParticles(item?.particle || "heart", 22, 240, 144);
        activeDialogue = {
          text: `${item.name}! +${item.xp} Pet XP${item.price > 0 ? ` (+${item.price} Weekly Care Pts!)` : ""}`
        };
      }
      render();
    } catch {
      onNotify?.("Network error while caring for class pet.");
    } finally {
      busy = false;
    }
  }

  async function doDonate(amount) {
    if (busy || !petData) return;
    const coins = Math.floor(Number(amount));
    if (!Number.isFinite(coins) || coins < 1) {
      onNotify?.("Enter a valid coin amount to donate.");
      return;
    }
    busy = true;
    try {
      const res = await fetch("/api/pet/donate", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: coins, className: selectedClass })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify?.(data.error || "Donation failed.");
        return;
      }
      petData = data;
      if (typeof data.points === "number") onPointsChanged?.(data.points);
      PET_SFX.coin();
      reactionKind = "donate";
      reactionUntilMs = Date.now() + 1800;
      spawnParticles("sparkle", 26, 240, 144);
      if (data.newlyUnlocked?.length) {
        PET_SFX.evolve();
        const names = data.newlyUnlocked.map((u) => u.name).join(", ");
        activeDialogue = { text: `🎉 CLASS UNLOCK! Piggy Bank reached ${data.pet.piggyBank} coins — Unlocked ${names}!` };
        onNotify?.(`🎉 Unlocked ${names} for Class ${data.className}!`);
      } else {
        activeDialogue = { text: `🏦 Thank you for donating ${coins} coins (+${coins} Weekly Care Pts)!` };
        onNotify?.(`🏦 Donated ${coins} coins to Class ${data.className} Piggy Bank!`);
      }
      render();
    } catch {
      onNotify?.("Network error while donating coins.");
    } finally {
      busy = false;
    }
  }

  async function doEquip({ habitatId, costumeId }) {
    if (busy || !petData) return;
    busy = true;
    try {
      const res = await fetch("/api/pet/equip", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ habitatId, costumeId, className: selectedClass })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify?.(data.error || "Could not equip item.");
        return;
      }
      petData = data;
      PET_SFX.tap();
      spawnParticles("sparkle", 16, 240, 140);
      render();
    } catch {
      onNotify?.("Network error while equipping Sanctuary style.");
    } finally {
      busy = false;
    }
  }

  async function doAdminAction(payload) {
    if (busy || !petData?.isAdmin) return;
    busy = true;
    try {
      const res = await fetch("/api/pet/admin", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, className: selectedClass })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify?.(data.error || "Teacher action failed.");
        return;
      }
      petData = data;
      if (data.crownedWinner) {
        PET_SFX.evolve();
        spawnParticles("sparkle", 42, 240, 130);
        activeDialogue = {
          text: `🏆 CROWNED! ${data.crownedWinner.displayName} is Best Carer of the Week (+${data.crownedWinner.bonusCoins} Coins)!`
        };
        onNotify?.(`👑 Crowned ${data.crownedWinner.displayName} (+${data.crownedWinner.bonusCoins} Coins)!`);
      } else {
        PET_SFX.coin();
        onNotify?.(`✅ Updated Class ${data.className} Sanctuary!`);
      }
      render();
    } catch {
      onNotify?.("Network error executing teacher command.");
    } finally {
      busy = false;
    }
  }

  function stepAnimation(ts) {
    if (disposed) return;
    const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
    lastTs = ts;
    drawStage(ts / 1000, dt);
    rafId = requestAnimationFrame(stepAnimation);
  }

  function drawStage(tSec, dt) {
    const cvs = container?.querySelector("#classPetCanvas");
    if (!cvs || !petData?.pet) return;
    const ctx = cvs.getContext("2d");
    const W = cvs.width;
    const H = cvs.height;
    const pet = petData.pet;
    const now = Date.now();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    // 1. Equipped 32-bit Habitat PNG Background (soggy box_fort when meters < 40%)
    const habSpec = (petData.habitats || []).find((h) => h.id === pet.equippedHabitat) || petData.habitats?.[0];
    const bgSrc = pet.isSoggy && habSpec?.soggyImage ? habSpec.soggyImage : habSpec?.image;
    const bgImg = loadImg(bgSrc);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Habitat-specific Live 32-bit Ambient Particle Pass
    ambientMotes.forEach((m, idx) => {
      if (pet.equippedHabitat === "shark_tank") {
        m.y -= (14 + (idx % 4) * 6) * dt;
        m.x += Math.sin(tSec * 2 + m.phase) * 10 * dt;
        if (m.y < 14) { m.y = H - 20; m.x = 20 + ((idx * 59) % (W - 40)); }
        ctx.strokeStyle = "rgba(186, 230, 253, 0.72)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 2.5 + (idx % 3), 0, Math.PI * 2);
        ctx.stroke();
      } else if (pet.equippedHabitat === "hk_disneyland") {
        const pulse = 0.25 + 0.65 * (Math.sin(tSec * 4.5 + m.phase) * 0.5 + 0.5);
        ctx.fillStyle = m.color;
        ctx.globalAlpha = pulse;
        ctx.fillRect(Math.floor(m.x), Math.floor((m.y * 0.55) + 12), 3, 3);
      } else if (pet.equippedHabitat === "ufo_station") {
        const pulse = 0.2 + 0.7 * (Math.sin(tSec * 3.1 + m.phase) * 0.5 + 0.5);
        ctx.fillStyle = idx % 2 === 0 ? "#7dd3fc" : "#fef08a";
        ctx.globalAlpha = pulse;
        ctx.fillRect(Math.floor(m.x), Math.floor(m.y * 0.68), 2, 2);
      } else if (pet.isSoggy) {
        m.y += 140 * dt;
        m.x -= 26 * dt;
        if (m.y > H) { m.y = -6; m.x = (m.x + W + 40) % W; }
        ctx.fillStyle = "rgba(147, 197, 253, 0.55)";
        ctx.fillRect(Math.floor(m.x), Math.floor(m.y), 1, 9);
      } else {
        m.x += (m.vx + Math.sin(tSec * 1.2 + m.phase) * 5) * dt;
        m.y += m.vy * dt;
        if (m.y < 20) { m.y = 225; m.x = 40 + Math.random() * 400; }
        ctx.fillStyle = m.color;
        ctx.globalAlpha = 0.25 + 0.35 * (Math.sin(tSec * 2.8 + m.phase) * 0.5 + 0.5);
        ctx.fillRect(Math.floor(m.x), Math.floor(m.y), m.size, m.size);
      }
    });
    ctx.globalAlpha = 1;

    // 3. Pet Motion + Costume Hover / Aura + Tap Bounce/Spin + Eating/Playing/Petting Animations
    const costumeSpec = (petData.costumes || []).find((c) => c.id === pet.equippedCostume);
    const isReacting = now < reactionUntilMs;
    const isHovering = Boolean(costumeSpec?.hovers || pet.stage.stage >= 4);

    if (activeAction && now - activeAction.startedMs > activeAction.durationMs) {
      activeAction = null;
    }

    let bobY = Math.sin(tSec * (isHovering ? 3.8 : 2.6)) * (isHovering ? 7 : 3.5);
    let hoverLift = costumeSpec?.hovers ? -18 : 0;
    let offsetX = 0;
    let scaleX = 1;
    let scaleY = 1;
    let rot = 0;

    if (pet.stage.stage === 1) {
      // Mystery Egg wobbles gently & excitedly on tap
      rot = Math.sin(tSec * (isReacting ? 16 : 3.2)) * (isReacting ? 0.16 : 0.05);
    }

    if (isReacting && reactionKind === "tap") {
      const p = 1 - (reactionUntilMs - now) / 900;
      bobY -= Math.abs(Math.sin(p * Math.PI * 2)) * 20;
      rot += Math.sin(p * Math.PI * 2) * 0.22;
      scaleX = 1 + Math.sin(p * Math.PI * 4) * 0.08;
      scaleY = 1 - Math.sin(p * Math.PI * 4) * 0.08;
    } else if (activeAction?.mode === "eat") {
      const p = Math.min(1, (now - activeAction.startedMs) / activeAction.durationMs);
      if (p > 0.35 && p < 0.85) {
        const chew = Math.sin(tSec * 24);
        scaleX = 1 + chew * 0.09;
        scaleY = 1 - chew * 0.08;
      }
    } else if (activeAction?.mode === "play") {
      const p = Math.min(1, (now - activeAction.startedMs) / activeAction.durationMs);
      bobY -= Math.abs(Math.sin(p * Math.PI * 5)) * 24;
      offsetX = Math.sin(p * Math.PI * 4) * 26;
    } else if (activeAction?.mode === "pet") {
      scaleX = 1.07;
      scaleY = 0.93;
    } else if (isReacting && (reactionKind === "evolve" || reactionKind === "donate")) {
      bobY -= Math.abs(Math.sin(tSec * 12)) * 18;
    }

    const drawX = W / 2 + offsetX;
    const drawY = 172 + bobY + hoverLift;
    const spriteSize = 114;

    // Ground shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.42)";
    ctx.beginPath();
    ctx.ellipse(drawX, 226, isHovering ? 34 : 42, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shiny Rayquaza glowing emerald aura behind pet
    if (costumeSpec?.hasAura) {
      const auraPulse = 0.28 + 0.16 * Math.sin(tSec * 5);
      ctx.fillStyle = `rgba(16, 185, 129, ${auraPulse})`;
      ctx.beginPath();
      ctx.arc(drawX, drawY, 64, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back-layer costumes (wings / jetpack)
    const backCostume = pet.equippedCostume === "rayquaza_wings" || pet.equippedCostume === "rocket_jetpack";
    const costumeImg = costumeSpec?.image ? loadImg(costumeSpec.image) : null;

    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);

    if (backCostume && costumeImg && costumeImg.complete && costumeImg.naturalWidth > 0) {
      ctx.drawImage(costumeImg, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
      if (pet.equippedCostume === "rocket_jetpack") {
        // Animated rocket pixel flames
        const flameH = 10 + Math.sin(tSec * 36) * 5;
        ctx.fillStyle = "#f97316";
        ctx.fillRect(-31, 34, 8, flameH);
        ctx.fillRect(23, 34, 8, flameH);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(-29, 34, 4, flameH * 0.65);
        ctx.fillRect(25, 34, 4, flameH * 0.65);
      }
    }

    // Main 16-bit Pet Evolution Sprite
    const petSpriteSrc = isReacting || pet.mood.id === "ecstatic" ? pet.stage.happySprite : pet.stage.idleSprite;
    const petImg = loadImg(petSpriteSrc);
    if (petImg && petImg.complete && petImg.naturalWidth > 0) {
      ctx.drawImage(petImg, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
    }

    // Front-layer costumes (Pixel Sunglasses / HK Red Minibus Sign)
    if (!backCostume && costumeImg && costumeImg.complete && costumeImg.naturalWidth > 0) {
      ctx.drawImage(costumeImg, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
      if (pet.equippedCostume === "minibus_sign") {
        ctx.fillStyle = "#dc2626";
        ctx.font = "bold 8px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SHEK LEI 終點站", 34, 24);
        ctx.textAlign = "left";
      }
    }
    ctx.restore();

    // 4. Eating / Playing / Hand-Petting Prop Animations
    if (activeAction) {
      const p = Math.min(1, (now - activeAction.startedMs) / activeAction.durationMs);
      const propImg = loadImg(activeAction.itemImg);
      if (propImg && propImg.complete && propImg.naturalWidth > 0) {
        if (activeAction.mode === "eat") {
          const arcT = Math.min(1, p / 0.42);
          const ix = drawX - 95 * (1 - arcT);
          const iy = drawY - 12 - Math.sin(arcT * Math.PI) * 52;
          const sz = p > 0.42 ? Math.max(0, 46 * (1 - (p - 0.42) / 0.45)) : 46;
          if (sz > 2) ctx.drawImage(propImg, ix - sz / 2, iy - sz / 2, sz, sz);
        } else if (activeAction.mode === "play") {
          const ix = drawX + Math.cos(p * Math.PI * 4) * 68;
          const iy = drawY - 22 - Math.abs(Math.sin(p * Math.PI * 5)) * 46;
          ctx.drawImage(propImg, ix - 24, iy - 24, 48, 48);
        } else if (activeAction.mode === "pet") {
          const hx = drawX + Math.sin(p * Math.PI * 6) * 20;
          const hy = drawY - 56 + Math.abs(Math.cos(p * Math.PI * 6)) * 6;
          ctx.drawImage(propImg, hx - 26, hy - 22, 52, 44);
        }
      }
    }

    // 5. Reaction Pixel Particles
    particles = particles.filter((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += (pt.kind === "crumb" ? 130 : -14) * dt;
      pt.life -= dt;
      if (pt.life <= 0) return false;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      if (pt.kind === "heart") {
        ctx.fillRect(Math.floor(pt.x) - 3, Math.floor(pt.y) - 2, 2, 2);
        ctx.fillRect(Math.floor(pt.x) + 1, Math.floor(pt.y) - 2, 2, 2);
        ctx.fillRect(Math.floor(pt.x) - 3, Math.floor(pt.y), 6, 2);
        ctx.fillRect(Math.floor(pt.x) - 1, Math.floor(pt.y) + 2, 2, 2);
      } else {
        ctx.fillRect(Math.floor(pt.x), Math.floor(pt.y), 4, 4);
      }
      ctx.globalAlpha = 1;
      return true;
    });
  }

  function render() {
    if (!container || !petData?.pet) return;
    ensureSanctuaryStyles();
    const pet = petData.pet;
    const rival = petData.rivalPet;
    const unlocked = new Set(petData.unlockedIds || ["box_fort", "none"]);
    const coins = getHudPoints?.() ?? 0;
    const nextGoal = [...(petData.habitats || []), ...(petData.costumes || [])]
      .filter((x) => x.cost > 0 && !unlocked.has(x.id))
      .sort((a, b) => a.cost - b.cost)[0];
    const nextGoalPct = nextGoal ? Math.min(100, Math.round((pet.piggyBank / nextGoal.cost) * 100)) : 100;

    container.innerHTML = `
      <div class="pet-shell">
        ${
          petData.lastWeekWinner
            ? `
          <div class="pet-spotlight-banner">
            <span>🏆 Last Week's Best Carer (${esc(petData.lastWeekWinner.weekKey)}): <strong>${esc(petData.lastWeekWinner.displayName)}</strong> — ${petData.lastWeekWinner.carePoints} Care Pts (+${petData.lastWeekWinner.bonusCoins} Coins!)</span>
            <span class="pill-cyan">Class ${esc(pet.className)} Champion</span>
          </div>
        `
            : ""
        }

        ${
          petData.isAdmin
            ? `
          <div class="pet-teacher-drawer">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="color:#e9d5ff;font-size:13px;">🛠️ Teacher Control Drawer · Manage Class Pets</strong>
              <div class="tabs" style="margin:0;">
                ${["3A", "3B", "3C", "3D", "4A", "4B", "4C"]
                  .map(
                    (cls) =>
                      `<button type="button" class="tab track-tab${selectedClass === cls ? " active" : ""}" data-pet-class="${cls}">${cls}</button>`
                  )
                  .join("")}
              </div>
            </div>
            <div class="pet-teacher-grid">
              <button type="button" class="btn-ghost mini-btn" data-admin-act="boost_xp" data-admin-amt="50">⭐ +50 Pet XP</button>
              <button type="button" class="btn-ghost mini-btn" data-admin-act="boost_xp" data-admin-amt="150">🌟 +150 Pet XP</button>
              <button type="button" class="btn-ghost mini-btn" data-admin-act="boost_piggy" data-admin-amt="100">🏦 +100 Piggy</button>
              <button type="button" class="btn-ghost mini-btn" data-admin-act="boost_piggy" data-admin-amt="500">💰 +500 Piggy</button>
              <button type="button" class="btn-primary mini-btn" id="petCrownNowBtn">👑 Crown Best Carer Now (+20 Coins)</button>
              <button type="button" class="btn-ghost mini-btn" id="petRenameBtn">✏️ Rename</button>
              <button type="button" class="btn-ghost mini-btn" id="petTermResetBtn" style="color:#fda4af;">🔄 Term Reset</button>
            </div>
          </div>
        `
            : ""
        }

        <div class="pet-header-banner">
          <div>
            <span class="pill-cyan">🐾 INTERACTIVE CLASS PET SANCTUARY · CLASS ${esc(pet.className)}</span>
            <h2 class="display-font" style="margin:6px 0 3px;">
              ${esc(pet.petName)} · Lv.${pet.stage.stage} ${esc(pet.stage.title)}
            </h2>
            <p class="pet-sub">${esc(pet.stage.desc)}</p>
          </div>
          <div class="pet-head-actions">
            <button type="button" id="petAudioToggleBtn" class="btn-ghost mini-btn">${AUDIO.muted ? "🔇 SFX Off" : "🔊 Cute SFX On"}</button>
          </div>
        </div>

        <div class="pet-main-grid">
          <div class="pet-left-col">
            <div class="pet-stage-card">
              <div class="pet-stage-topbar">
                <span class="pet-mood-chip">${esc(pet.mood.emoji)} ${esc(pet.mood.label)}</span>
                <span class="pet-xp-chip">⭐ ${pet.xp} XP${pet.stage.nextStage ? ` · Next: ${pet.stage.nextStage.title} (${pet.stage.nextStage.minXp} XP)` : " · MAX STAGE!"}</span>
              </div>
              <canvas id="classPetCanvas" width="480" height="260" class="pet-stage-canvas" title="Tap your class pet!"></canvas>
              <div class="pet-xp-track"><div class="pet-xp-fill" style="width:${pet.stage.progressPct}%;"></div></div>

              <div class="pet-stage-roadmap">
                ${(petData.stages || [])
                  .map(
                    (st) => `
                  <div class="pet-stage-pip${pet.stage.stage === st.stage ? " current" : pet.stage.stage > st.stage ? " reached" : ""}">
                    <img src="${esc(st.idleSprite)}" alt="${esc(st.title)}" />
                    <div>Lv.${st.stage} ${esc(st.title)}</div>
                    <div style="opacity:0.75;">${st.minXp} XP</div>
                  </div>
                `
                  )
                  .join("")}
              </div>

              <div class="pet-vitals-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:10px;">
                ${[
                  ["🍢 Hunger", pet.vitals.hunger],
                  ["💖 Happiness", pet.vitals.happiness],
                  ["⚡ Energy", pet.vitals.energy]
                ]
                  .map(
                    ([label, val]) => `
                    <div class="pet-vital-box">
                      <div class="pet-vital-head"><span>${label}</span><strong style="color:${vitalColor(val)}">${val}%</strong></div>
                      <div class="pet-vital-bar"><span style="width:${val}%; background:${vitalColor(val)};"></span></div>
                    </div>
                  `
                  )
                  .join("")}
              </div>

              <div class="pet-weekly-leader-bar">
                <span>${
                  petData.weeklyLeader
                    ? `👑 Leading Carer This Week: <strong>${esc(petData.weeklyLeader.display_name)}</strong> — ${petData.weeklyLeader.care_points} Care Pts`
                    : `👑 Leading Carer This Week: <em>Be the first to care or donate!</em>`
                }</span>
                <span style="color:#fde047;">+20 🪙 every Monday HKT</span>
              </div>

              <div id="petDialogueBox" class="pet-dialogue-box">
                <span>💬 ${esc(activeDialogue?.text || "Tap the pet for English tips & quest nudges!")}</span>
                ${
                  activeDialogue?.gameFolder
                    ? `<a class="pet-dialogue-link" href="/${esc(activeDialogue.gameFolder)}/">Play ${esc(activeDialogue.gameLabel || activeDialogue.gameFolder)} →</a>`
                    : ""
                }
              </div>
            </div>

            <div class="panel-box pet-care-panel">
              <div class="pet-care-tabs">
                <button type="button" class="tab${activeTab === "pantry" ? " active" : ""}" data-pet-tab="pantry">🍢 Pet Care Pantry</button>
                <button type="button" class="tab${activeTab === "habitats" ? " active" : ""}" data-pet-tab="habitats">🏦 Piggy Bank &amp; Habitats</button>
                <button type="button" class="tab${activeTab === "costumes" ? " active" : ""}" data-pet-tab="costumes">🕶️ Costumes</button>
              </div>

              ${
                activeTab === "pantry"
                  ? `
                <div class="pet-items-grid">
                  ${(petData.items || [])
                    .map((it) => {
                      const canAfford = it.isFree || coins >= it.price;
                      return `
                        <div class="pet-item-card${it.isFree ? " free-item" : ""}">
                          <img src="${esc(it.image)}" alt="${esc(it.name)}" class="pet-item-img" />
                          <div class="pet-item-body">
                            <div class="pet-item-title">${esc(it.name)}</div>
                            <div class="pet-item-desc">${esc(it.desc)}</div>
                            <div class="pet-item-meta">⭐ +${it.xp} XP${it.price > 0 ? ` · 👑 +${it.price} Care Pts` : " · FREE"}</div>
                          </div>
                          <button type="button" class="${it.isFree ? "btn-primary" : "btn-ghost"} mini-btn" data-care-item="${esc(it.id)}" ${canAfford ? "" : "disabled"}>
                            ${it.isFree ? "FREE" : `🪙 ${it.price}`}
                          </button>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
              `
                  : ""
              }

              ${
                activeTab === "habitats"
                  ? `
                <div class="pet-piggy-box">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong style="color:#fbcfe8;">🏦 Class ${esc(pet.className)} Piggy Bank: 🪙 ${pet.piggyBank.toLocaleString()} coins</strong>
                    <span style="font-size:12px;color:#cbd5e1;">${
                      nextGoal
                        ? `Next Unlock: ${esc(nextGoal.name)} (${pet.piggyBank}/${nextGoal.cost} 🪙 · ${nextGoalPct}%)`
                        : "🎉 All Habitats & Costumes Unlocked!"
                    }</span>
                  </div>
                  <div class="pet-xp-track" style="margin-top:6px;"><div class="pet-xp-fill" style="width:${nextGoalPct}%;background:linear-gradient(90deg,#f472b6,#facc15);"></div></div>
                  <div class="pet-piggy-controls">
                    <span style="font-size:12px;color:#e2e8f0;font-weight:700;">Donate (1 🪙 = 1 Care Pt):</span>
                    ${[10, 25, 50, 100]
                      .map((amt) => `<button type="button" class="btn-ghost mini-btn" data-donate-amt="${amt}" ${coins >= amt ? "" : "disabled"}>+🪙${amt}</button>`)
                      .join("")}
                    <input type="number" id="petCustomDonateInput" class="pet-piggy-input" min="1" max="5000" placeholder="Amount" />
                    <button type="button" id="petCustomDonateBtn" class="btn-primary mini-btn">Donate</button>
                  </div>
                </div>
                <div class="pet-cosmetic-grid">
                  ${(petData.habitats || [])
                    .map((h) => {
                      const isUnlocked = h.isStarter || unlocked.has(h.id) || petData.isAdmin;
                      const isEquipped = pet.equippedHabitat === h.id;
                      return `
                        <div class="pet-cosmetic-card${isUnlocked ? " unlocked" : ""}${isEquipped ? " equipped" : ""}">
                          <img src="${esc(h.image)}" alt="${esc(h.name)}" class="pet-cosmetic-preview" />
                          <strong style="font-size:13px;color:#f8fafc;">${esc(h.name)}</strong>
                          <div style="font-size:11.5px;color:#cbd5e1;flex:1;">${esc(h.desc)}</div>
                          <button type="button" class="${isEquipped ? "btn-primary" : "btn-ghost"} mini-btn" data-equip-habitat="${esc(h.id)}" ${isUnlocked && !isEquipped ? "" : isEquipped ? "disabled" : "disabled"}>
                            ${isEquipped ? "✅ Equipped" : isUnlocked ? "Equip Habitat" : `🔒 ${h.cost.toLocaleString()} 🪙 Goal`}
                          </button>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
              `
                  : ""
              }

              ${
                activeTab === "costumes"
                  ? `
                <div class="pet-cosmetic-grid">
                  ${(petData.costumes || [])
                    .map((c) => {
                      const isUnlocked = c.isStarter || unlocked.has(c.id) || petData.isAdmin;
                      const isEquipped = pet.equippedCostume === c.id;
                      return `
                        <div class="pet-cosmetic-card${isUnlocked ? " unlocked" : ""}${isEquipped ? " equipped" : ""}">
                          ${
                            c.image
                              ? `<img src="${esc(c.image)}" alt="${esc(c.name)}" class="pet-cosmetic-preview contain" />`
                              : `<div class="pet-cosmetic-preview contain" style="display:flex;align-items:center;justify-content:center;font-size:26px;">🐾</div>`
                          }
                          <strong style="font-size:13px;color:#f8fafc;">${esc(c.name)}</strong>
                          <div style="font-size:11.5px;color:#cbd5e1;flex:1;">${esc(c.desc)}</div>
                          <button type="button" class="${isEquipped ? "btn-primary" : "btn-ghost"} mini-btn" data-equip-costume="${esc(c.id)}" ${isUnlocked && !isEquipped ? "" : "disabled"}>
                            ${isEquipped ? "✅ Equipped" : isUnlocked ? "Wear Costume" : `🔒 ${c.cost.toLocaleString()} 🪙 Piggy Goal`}
                          </button>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
              `
                  : ""
              }
            </div>
          </div>

          <div class="pet-right-col">
            ${
              rival
                ? `
              <div class="pet-rival-card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="color:#fda4af;font-size:12.5px;">⚔️ RIVAL CLASS WATCH · CLASS ${esc(rival.className)}</strong>
                  <span style="font-size:11px;color:#fef08a;">🏦 ${rival.piggyBank.toLocaleString()} 🪙</span>
                </div>
                <div class="pet-rival-row">
                  <img src="${esc(rival.stage.idleSprite)}" alt="${esc(rival.petName)}" class="pet-rival-thumb" />
                  <div style="font-size:12px;color:#e2e8f0;line-height:1.45;">
                    <div><strong>${esc(rival.petName)}</strong> · Lv.${rival.stage.stage} ${esc(rival.stage.title)}</div>
                    <div style="color:#cbd5e1;">${esc(rival.mood.emoji)} ${esc(rival.mood.label)} · ⭐ ${rival.xp} XP</div>
                  </div>
                </div>
              </div>
            `
                : ""
            }

            <div class="panel-box" style="margin-bottom:14px;">
              <h3 class="display-font" style="margin:0 0 8px;font-size:15px;">Best Carer of the Week (${esc(petData.weekKey)})</h3>
              ${
                (petData.topWeeklyCarers || []).length
                  ? (petData.topWeeklyCarers || [])
                      .map(
                        (c, i) => `
                    <div class="pet-leader-row" ${c.class && c.class_number != null ? `data-open-prof-cls="${esc(c.class)}" data-open-prof-num="${esc(c.class_number)}" style="cursor:pointer;"` : ""}>
                      <span style="display:inline-flex;align-items:center;gap:8px;">
                        <span class="leader-mini-avatar" style="width:32px;height:32px;">${renderMiniAvatar(c.gender || "girl", Boolean(c.hasEmperorCrown), {
                          hair: c.equipped_hair,
                          outfit: c.equipped_outfit,
                          accessory: c.equipped_accessory,
                          equipped_pet: c.equipped_pet
                        })}</span>
                        <span>#${i + 1} <strong>${esc(c.display_name)}</strong></span>
                      </span>
                      <span style="color:#fde047;font-weight:800;">${c.care_points} Care Pts</span>
                    </div>
                  `
                      )
                      .join("")
                  : `<p style="font-size:12.5px;color:#94a3b8;margin:4px 0;">Spend coins in the Pantry or donate to the Piggy Bank to climb the weekly board!</p>`
              }
            </div>

            <div class="panel-box">
              <h3 class="display-font" style="margin:0 0 8px;font-size:15px;">Live Class Activity Ticker</h3>
              <div class="pet-feed-list">
                ${
                  (petData.recentLogs || []).length
                    ? (petData.recentLogs || [])
                        .map(
                          (lg) => `
                      <div class="pet-feed-row" ${lg.actor_class && lg.actor_class_number != null ? `data-open-prof-cls="${esc(lg.actor_class)}" data-open-prof-num="${esc(lg.actor_class_number)}" style="cursor:pointer;"` : ""}>
                        <span class="leader-mini-avatar" style="width:28px;height:28px;">${renderMiniAvatar(lg.gender || "girl", Boolean(lg.hasEmperorCrown), {
                          hair: lg.equipped_hair,
                          outfit: lg.equipped_outfit,
                          accessory: lg.equipped_accessory,
                          equipped_pet: lg.equipped_pet
                        })}</span>
                        <strong>${esc(lg.actor_display_name)}</strong>
                        <span style="flex:1;min-width:0;color:#cbd5e1;">${esc(lg.item_name)}</span>
                        ${lg.xp_gained > 0 ? `<span style="color:#4ade80;font-weight:700;white-space:nowrap;margin-left:auto;">+${lg.xp_gained} XP</span>` : ""}
                      </div>
                    `
                        )
                        .join("")
                    : `<p style="font-size:12.5px;color:#94a3b8;margin:4px 0;">No class activity yet — feed or tap your pet to start!</p>`
                }
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Wire events
    container.querySelector("#classPetCanvas")?.addEventListener("pointerdown", triggerTapInteraction);
    container.querySelector("#petAudioToggleBtn")?.addEventListener("click", () => {
      AUDIO.muted = !AUDIO.muted;
      window.__funengSetViewAudioMuted?.("pet", AUDIO.muted);
      render();
    });

    container.querySelectorAll("[data-pet-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.petTab;
        render();
      });
    });

    container.querySelectorAll("[data-pet-class]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedClass = btn.dataset.petClass;
        activeDialogue = null;
        void fetchState();
      });
    });

    container.querySelectorAll("[data-care-item]").forEach((btn) => {
      btn.addEventListener("click", () => void doCare(btn.dataset.careItem));
    });

    container.querySelectorAll("[data-donate-amt]").forEach((btn) => {
      btn.addEventListener("click", () => void doDonate(Number(btn.dataset.donateAmt)));
    });

    container.querySelector("#petCustomDonateBtn")?.addEventListener("click", () => {
      const inp = container.querySelector("#petCustomDonateInput");
      if (inp) void doDonate(Number(inp.value));
    });

    container.querySelectorAll("[data-equip-habitat]").forEach((btn) => {
      btn.addEventListener("click", () => void doEquip({ habitatId: btn.dataset.equipHabitat }));
    });

    container.querySelectorAll("[data-equip-costume]").forEach((btn) => {
      btn.addEventListener("click", () => void doEquip({ costumeId: btn.dataset.equipCostume }));
    });

    container.querySelectorAll("[data-open-prof-cls]").forEach((row) => {
      row.addEventListener("click", () => {
        onOpenStudentProfile?.(row.dataset.openProfCls, row.dataset.openProfNum);
      });
    });

    // Teacher Control Drawer bindings
    container.querySelectorAll("[data-admin-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        void doAdminAction({ action: btn.dataset.adminAct, amount: Number(btn.dataset.adminAmt) });
      });
    });

    container.querySelector("#petCrownNowBtn")?.addEventListener("click", () => {
      if (!confirm(`Crown Class ${selectedClass}'s Best Carer Now and award +20 Coins?`)) return;
      void doAdminAction({ action: "crown_now" });
    });

    container.querySelector("#petRenameBtn")?.addEventListener("click", () => {
      const next = prompt(`Rename Class ${selectedClass} Pet:`, pet.petName);
      if (next && next.trim().length >= 2) {
        void doAdminAction({ action: "rename", petName: next.trim() });
      }
    });

    container.querySelector("#petTermResetBtn")?.addEventListener("click", () => {
      if (!confirm(`Reset Class ${selectedClass} Pet back to Lv.1 Mystery Egg (0 XP, 0 Piggy Bank) for a new term?`)) return;
      void doAdminAction({ action: "reset_term" });
    });
  }

  let lastActiveMs = Date.now();
  const markPetActive = () => {
    lastActiveMs = Date.now();
  };

  return {
    async mount() {
      disposed = false;
      lastActiveMs = Date.now();
      ["pointerdown", "keydown", "touchstart"].forEach((evt) => {
        window.addEventListener(evt, markPetActive, { passive: true });
      });
      await fetchState();
      lastTs = performance.now();
      rafId = requestAnimationFrame(stepAnimation);
      refreshTimerId = setInterval(() => {
        if (disposed || document.hidden || Date.now() - lastActiveMs > 180000) return;
        void fetchState();
      }, 45000);
    },
    unmount() {
      disposed = true;
      ["pointerdown", "keydown", "touchstart"].forEach((evt) => {
        window.removeEventListener(evt, markPetActive);
      });
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      if (refreshTimerId) clearInterval(refreshTimerId);
      refreshTimerId = null;
    }
  };
}
