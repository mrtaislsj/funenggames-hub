/**
 * Shared Class Pet (Tamagotchi) Frontend Engine
 * ---------------------------------------------
 * - Crisp 32-bit pixel-art classroom sanctuary & 4-stage evolving pet (Zero SVG)
 * - High-end WebAudio synthesized SFX (glugs, crunches, squeaks, bubbles, music box, fanfare)
 * - Real-time vital meters, FREE water/pat/bath, reasonably priced feeds & toys
 * - Live class teamwork feed & top caretakers leaderboard
 */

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
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    }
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
    // Crisp bubbly water glugs + crystal shimmer
    [300, 380, 460].forEach((f, i) => {
      tone(f, 0.11, { type: "sine", vol: 0.09, delay: i * 0.09, slideTo: f * 1.95 });
    });
    tone(1046, 0.22, { type: "triangle", vol: 0.06, delay: 0.28 });
    tone(1318, 0.26, { type: "triangle", vol: 0.06, delay: 0.36 });
  },
  eat() {
    // Crunchy rhythmic munches + happy marimba triad
    [0, 0.13, 0.26].forEach((d, i) => {
      noiseBurst(0.08, { freq: 1100 + i * 220, q: 1.8, vol: 0.1, delay: d });
      tone(220 + i * 35, 0.06, { type: "triangle", vol: 0.06, delay: d });
    });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, 0.16, { type: "triangle", vol: 0.075, delay: 0.36 + i * 0.06 });
    });
  },
  play() {
    // Springy boing + playful toy squeak + glockenspiel
    tone(190, 0.18, { type: "sine", vol: 0.11, delay: 0, slideTo: 640 });
    tone(980, 0.09, { type: "triangle", vol: 0.08, delay: 0.16, slideTo: 1480 });
    tone(1174, 0.18, { type: "sine", vol: 0.07, delay: 0.26 });
    tone(1568, 0.24, { type: "sine", vol: 0.06, delay: 0.33 });
  },
  bath() {
    // Soft soapy fizz + popping rainbow bubbles
    noiseBurst(0.32, { freq: 2400, q: 1.2, vol: 0.055, delay: 0 });
    [520, 680, 820, 1040, 1280].forEach((f, i) => {
      tone(f, 0.09, { type: "sine", vol: 0.07, delay: 0.06 + i * 0.075, slideTo: f * 1.45 });
    });
  },
  pet() {
    // Warm cute double chirp-purr
    tone(587, 0.12, { type: "sine", vol: 0.08, delay: 0, slideTo: 880 });
    tone(784, 0.18, { type: "triangle", vol: 0.08, delay: 0.11, slideTo: 1046 });
  },
  music() {
    // Delicate music-box celesta melody
    const melody = [1046.5, 1318.5, 1568.0, 1975.5, 1760.0, 1568.0, 1318.5, 1568.0];
    melody.forEach((f, i) => {
      tone(f, 0.32, { type: "sine", vol: 0.065, delay: i * 0.11 });
      tone(f * 2, 0.16, { type: "triangle", vol: 0.02, delay: i * 0.11 });
    });
  },
  poke() {
    tone(660, 0.09, { type: "sine", vol: 0.08, delay: 0, slideTo: 1120 });
  },
  levelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0];
    notes.forEach((f, i) => {
      tone(f, 0.24, { type: "triangle", vol: 0.09, delay: i * 0.085 });
    });
  }
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function createClassPetController(options) {
  const { container, getHudPoints, onPointsChanged, onNotify } = options;

  let petData = null;
  let activeTab = "drink"; // "drink" | "food" | "toy"
  let selectedClass = null;
  let disposed = true;
  let rafId = null;
  let pollTimer = null;
  let lastTs = 0;

  // Live canvas animation state
  const imgCache = new Map();
  let happyUntilMs = 0;
  let jumpOffset = 0;
  let jumpVel = 0;
  let speechText = "";
  let speechUntilMs = 0;
  let particles = [];
  let activeAnim = null; // { mode: "eat"|"drink"|"play"|"bath"|"pet", itemId, imageSrc, startedAt, durationMs, lastPulse }

  // Continuous 32-bit ambient particle pass (sunbeam dust motes & fairy light twinkles)
  const ambientMotes = Array.from({ length: 24 }, (_, i) => ({
    x: 100 + Math.random() * 280,
    y: 40 + Math.random() * 195,
    vx: (Math.random() - 0.5) * 9,
    vy: -4 - Math.random() * 7,
    size: i % 3 === 0 ? 3 : 2,
    phase: Math.random() * Math.PI * 2,
    color: i % 4 === 0 ? "#fef08a" : i % 4 === 1 ? "#fbcfe8" : "#ffffff"
  }));
  const fairyLights = Array.from({ length: 14 }, (_, i) => ({
    x: 16 + i * 32,
    y: 16 + Math.round(Math.abs(Math.sin(((16 + i * 32) / 480) * Math.PI * 3) * 8)),
    phase: i * 0.75,
    color: i % 2 === 0 ? "#fde047" : "#f9a8d4"
  }));

  function loadImg(src) {
    if (!src) return null;
    if (imgCache.has(src)) return imgCache.get(src);
    const img = new Image();
    img.src = src;
    imgCache.set(src, img);
    return img;
  }

  function spawnParticles(kind, count = 14) {
    const palette =
      kind === "droplet"
        ? ["#38bdf8", "#7dd3fc", "#e0f2fe"]
        : kind === "heart"
          ? ["#fb7185", "#f472b6", "#fda4af"]
          : kind === "bubble"
            ? ["#bae6fd", "#fbcfe8", "#fef08a"]
            : kind === "crumb"
              ? ["#fbbf24", "#fde047", "#fb923c"]
              : kind === "note"
                ? ["#c084fc", "#fde047", "#38bdf8"]
                : ["#fde047", "#4ade80", "#f472b6"];

    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: 240 + (Math.random() - 0.5) * 90,
        y: 162 + (Math.random() - 0.5) * 45,
        vx: (Math.random() - 0.5) * 75,
        vy: -40 - Math.random() * 65,
        life: 0.9 + Math.random() * 0.6,
        maxLife: 1.5,
        kind,
        color: palette[i % palette.length]
      });
    }
  }

  function triggerHappyReaction(kind = "heart", msg = "Yay! Thank you! 💖", item = null) {
    const now = Date.now();
    happyUntilMs = now + 2900;
    jumpVel = -165;
    speechText = msg;
    speechUntilMs = now + 3000;
    spawnParticles(kind, 16);

    if (item) {
      let mode = "play";
      if (item.id === "pet_pat") mode = "pet";
      else if (item.id === "pet_bath" || item.id === "pet_bubbles") mode = "bath";
      else if (item.category === "drink") mode = "drink";
      else if (item.category === "food") mode = "eat";
      else mode = "play";

      activeAnim = {
        mode,
        itemId: item.id,
        imageSrc: mode === "pet" ? "/hub/assets/pet/pet_hand.png?v=1" : item.image,
        startedAt: now,
        durationMs: mode === "pet" ? 2400 : 2700,
        lastPulse: 0
      };
      loadImg(activeAnim.imageSrc);
    }
  }

  async function apiJson(path, body = null) {
    const res = await fetch(path, {
      method: body ? "POST" : "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    if (res.status === 401) {
      window.location.replace("/?timed_out=1");
      return { ok: false, data: null };
    }
    const data = await res.json().catch(() => ({ ok: false, error: "Network error" }));
    if (res.status === 403 && data?.accountLocked) {
      window.location.replace("/?account_locked=1");
      return { ok: false, data };
    }
    return { ok: res.ok, status: res.status, data };
  }

  async function refreshState(silent = false) {
    const qs = selectedClass ? `?class=${encodeURIComponent(selectedClass)}` : "";
    const res = await apiJson(`/api/pet${qs}`);
    if (!res.ok || !res.data?.ok) {
      if (!silent) onNotify?.(res.data?.error || "Could not load Class Pet.");
      return;
    }
    petData = res.data;
    selectedClass = petData.className;
    render();
  }

  async function handleCareClick(itemId) {
    getCtx();
    const res = await apiJson("/api/pet/care", {
      itemId,
      className: selectedClass
    });
    if (!res.ok || !res.data?.ok) {
      onNotify?.(res.data?.error || "Could not care for pet right now.");
      return;
    }
    const item = res.data.item;
    if (typeof res.data.points === "number") {
      onPointsChanged?.(res.data.points);
    }
    petData = res.data;
    const sfxFn = PET_SFX[item?.sfx] || PET_SFX.pet;
    sfxFn();
    if (res.data.evolved || res.data.leveledUp) {
      setTimeout(() => PET_SFX.levelUp(), 260);
    }
    const cheer = res.data.evolved
      ? `🌟 EVOLVED TO ${petData.pet.stage.title.toUpperCase()}!`
      : res.data.leveledUp
        ? `🎉 LEVEL ${petData.pet.level} REACHED!`
        : item.isFree
          ? `So refreshing! Thank you! 💖`
          : `Yummy ${item.name}! +${item.xp} XP! ✨`;
    triggerHappyReaction(item?.particle || "heart", cheer, item);
    render();
    if (res.data.evolved) {
      onNotify?.(`🌟 Amazing teamwork! ${petData.pet.petName} evolved into ${petData.pet.stage.title}!`);
    } else if (res.data.leveledUp) {
      onNotify?.(`🎉 ${petData.pet.petName} leveled up to Level ${petData.pet.level}!`);
    }
  }

  async function handleRenamePet() {
    const cur = petData?.pet?.petName || "Mochi";
    const next = window.prompt(`Rename Class ${selectedClass}'s pet (2–20 characters):`, cur);
    if (!next || next.trim() === cur) return;
    const res = await apiJson("/api/admin/pet-rename", { className: selectedClass, petName: next.trim() });
    if (!res.ok || !res.data?.ok) {
      onNotify?.(res.data?.error || "Could not rename pet.");
      return;
    }
    PET_SFX.levelUp();
    await refreshState();
    onNotify?.(`🐾 Class ${selectedClass}'s pet is now named "${res.data.petName}"!`);
  }

  function stepFrame(ts) {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - (lastTs || ts)) / 1000));
    lastTs = ts;

    // Pet hop physics
    if (jumpOffset < 0 || jumpVel !== 0) {
      jumpOffset += jumpVel * dt;
      jumpVel += 480 * dt;
      if (jumpOffset >= 0) {
        jumpOffset = 0;
        jumpVel = 0;
      }
    }

    const cvs = container.querySelector("#classPetCanvas");
    if (cvs && petData?.pet) {
      drawSanctuary(cvs, ts, dt);
    }
    rafId = requestAnimationFrame(stepFrame);
  }

  function drawSanctuary(cvs, ts, dt) {
    const ctx = cvs.getContext("2d");
    const W = cvs.width;
    const H = cvs.height;
    ctx.imageSmoothingEnabled = false;

    const bgImg = loadImg("/hub/assets/pet/habitat_day.png?v=1");
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(0, 0, W, H);
    }

    const tSec = ts / 1000;
    const now = Date.now();
    const pet = petData.pet;
    const animActive = activeAnim && now - activeAnim.startedAt < activeAnim.durationMs ? activeAnim : null;
    if (!animActive) activeAnim = null;

    const animProgress = animActive ? (now - animActive.startedAt) / animActive.durationMs : 0;
    const isHappyNow = now < happyUntilMs || pet.mood?.id === "ecstatic" || Boolean(animActive);
    const spriteSrc = isHappyNow ? pet.stage.happySprite : pet.stage.idleSprite;
    const petImg = loadImg(spriteSrc);

    // Gentle idle breathing + expressive action motion (chomping / chasing toy / petting squish)
    let bobY = Math.sin(tSec * 3.1) * 3.5;
    let wiggleX = pet.stage.stage === 1 ? Math.sin(tSec * 4.5) * 3.0 : Math.sin(tSec * 1.4) * 6.0;
    let scaleX = 1.0;
    let scaleY = 1.0;

    if (animActive) {
      if (animActive.mode === "eat" || animActive.mode === "drink") {
        // Rhythmic happy munching / sipping lean & jaw squash
        const chomp = Math.sin(animProgress * Math.PI * 10);
        scaleX = 1.0 + chomp * 0.055;
        scaleY = 1.0 - chomp * 0.055;
        wiggleX = 8 * Math.sin(animProgress * Math.PI);
        if (Math.floor(animProgress * 6) > animActive.lastPulse) {
          animActive.lastPulse = Math.floor(animProgress * 6);
          spawnParticles(animActive.mode === "drink" ? "droplet" : "crumb", 5);
        }
      } else if (animActive.mode === "play") {
        // Playful hops chasing the chosen toy!
        wiggleX = Math.sin(animProgress * Math.PI * 4) * 28;
        bobY = -Math.abs(Math.sin(animProgress * Math.PI * 6)) * 18;
        if (Math.floor(animProgress * 5) > animActive.lastPulse) {
          animActive.lastPulse = Math.floor(animProgress * 5);
          spawnParticles(animActive.itemId === "pet_musicbox" ? "note" : "sparkle", 4);
        }
      } else if (animActive.mode === "bath") {
        wiggleX = Math.sin(animProgress * Math.PI * 8) * 5;
        if (Math.floor(animProgress * 7) > animActive.lastPulse) {
          animActive.lastPulse = Math.floor(animProgress * 7);
          spawnParticles("bubble", 5);
        }
      } else if (animActive.mode === "pet") {
        // Happy head-pat squish!
        const stroke = (Math.sin(animProgress * Math.PI * 6) + 1) * 0.5;
        scaleX = 1.0 + stroke * 0.07;
        scaleY = 1.0 - stroke * 0.07;
        bobY = stroke * 4;
        if (Math.floor(animProgress * 5) > animActive.lastPulse) {
          animActive.lastPulse = Math.floor(animProgress * 5);
          spawnParticles("heart", 3);
        }
      }
    }

    const drawX = 240 + wiggleX;
    const drawY = 176 + bobY + jumpOffset;

    // Ground shadow under pet
    const shadowScale = Math.max(0.65, 1 + (jumpOffset + Math.min(0, bobY)) / 110);
    ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
    ctx.beginPath();
    ctx.ellipse(drawX, 214, 34 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (petImg && petImg.complete && petImg.naturalWidth > 0) {
      const sw = Math.round(116 * scaleX);
      const sh = Math.round(116 * scaleY);
      ctx.drawImage(petImg, Math.round(drawX - sw / 2), Math.round(drawY + 58 - sh), sw, sh);
    }

    // Draw Interactive Chosen Item / Petting Hand Animation over the Pet!
    if (animActive) {
      const itemImg = loadImg(animActive.imageSrc);
      if (itemImg && itemImg.complete && itemImg.naturalWidth > 0) {
        ctx.save();
        if (animActive.mode === "eat" || animActive.mode === "drink") {
          // Item arcs in front of pet's mouth and shrinks across 3 bites/sips
          const biteScale = Math.max(0.18, 1.0 - Math.floor(animProgress * 3.4) * 0.28);
          const ix = drawX + 34 - Math.sin(animProgress * Math.PI) * 14;
          const iy = drawY + 14 + Math.sin(animProgress * Math.PI * 10) * 3;
          const sz = Math.round(52 * biteScale);
          ctx.drawImage(itemImg, Math.round(ix - sz / 2), Math.round(iy - sz / 2), sz, sz);
        } else if (animActive.mode === "pet") {
          // 16-bit Hand descends gently over the pet's head and strokes left & right!
          const enter = Math.min(1, animProgress * 5);
          const exit = animProgress > 0.85 ? (1 - animProgress) / 0.15 : 1;
          const hx = drawX + 6 + Math.sin(animProgress * Math.PI * 6) * 18;
          const hy = drawY - 44 - (1 - enter) * 34 + Math.abs(Math.sin(animProgress * Math.PI * 6)) * 5;
          ctx.globalAlpha = Math.max(0, Math.min(1, enter * exit));
          ctx.drawImage(itemImg, Math.round(hx - 32), Math.round(hy - 24), 64, 64);
        } else if (animActive.mode === "play") {
          const isBall = animActive.itemId === "pet_ball" || animActive.itemId === "pet_yarn";
          const tx = isBall ? 240 - Math.sin(animProgress * Math.PI * 4) * 58 : drawX + 54;
          const ty = isBall ? 204 - Math.abs(Math.sin(animProgress * Math.PI * 8)) * 46 : 196 + Math.sin(tSec * 7) * 4;
          ctx.drawImage(itemImg, Math.round(tx - 26), Math.round(ty - 26), 52, 52);
        } else if (animActive.mode === "bath") {
          const bx = drawX - 52 + Math.sin(animProgress * Math.PI * 6) * 10;
          const by = drawY + 12 + Math.cos(animProgress * Math.PI * 6) * 8;
          ctx.drawImage(itemImg, Math.round(bx - 26), Math.round(by - 26), 52, 52);
        }
        ctx.restore();
      }
    }

    // Live 32-Bit Ambient Particle Pass (flickering fairy-light halos + sunlit floating motes)
    fairyLights.forEach((fl) => {
      const pulse = 0.22 + 0.25 * (Math.sin(tSec * 3.4 + fl.phase) * 0.5 + 0.5);
      ctx.fillStyle = fl.color;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 9, 0, Math.PI * 2);
      ctx.fill();
    });
    ambientMotes.forEach((m) => {
      m.x += (m.vx + Math.sin(tSec * 1.2 + m.phase) * 5) * dt;
      m.y += m.vy * dt;
      if (m.y < 24) {
        m.y = 228;
        m.x = 90 + Math.random() * 300;
      }
      ctx.fillStyle = m.color;
      ctx.globalAlpha = 0.22 + 0.35 * (Math.sin(tSec * 2.8 + m.phase) * 0.5 + 0.5);
      ctx.fillRect(Math.floor(m.x), Math.floor(m.y), m.size, m.size);
    });
    ctx.globalAlpha = 1;

    // Floating reaction pixel particles
    particles = particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === "crumb" ? 130 : -12) * dt;
      p.life -= dt;
      if (p.life <= 0) return false;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.kind === "bubble") {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === "heart") {
        ctx.fillRect(Math.floor(p.x) - 3, Math.floor(p.y) - 2, 2, 2);
        ctx.fillRect(Math.floor(p.x) + 1, Math.floor(p.y) - 2, 2, 2);
        ctx.fillRect(Math.floor(p.x) - 3, Math.floor(p.y), 6, 2);
        ctx.fillRect(Math.floor(p.x) - 1, Math.floor(p.y) + 2, 2, 2);
      } else {
        ctx.fillRect(Math.floor(p.x), Math.floor(p.y), 4, 4);
      }
      ctx.globalAlpha = 1;
      return true;
    });

    // Cute speech bubble when reacting
    if (Date.now() < speechUntilMs && speechText) {
      ctx.font = "bold 11px system-ui, sans-serif";
      const tw = Math.min(340, ctx.measureText(speechText).width + 22);
      const bx = Math.round(Math.max(12, Math.min(W - tw - 12, drawX - tw / 2)));
      const by = 22;
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, tw, 24);
      ctx.strokeRect(bx, by, tw, 24);
      ctx.fillStyle = "#fef9c3";
      ctx.textAlign = "center";
      ctx.fillText(speechText, bx + tw / 2, by + 16);
      ctx.textAlign = "left";
    }
  }

  function vitalColor(v) {
    if (v >= 70) return "#4ade80";
    if (v >= 40) return "#fbbf24";
    return "#fb7185";
  }

  function render() {
    if (!container || !petData?.pet) return;
    const pet = petData.pet;
    const items = (petData.items || []).filter((it) => it.category === activeTab);
    const coins = getHudPoints?.() ?? 0;

    container.innerHTML = `
      <div class="pet-shell">
        <div class="pet-header-banner">
          <div>
            <span class="pill-cyan">🐾 SHARED CLASS TAMAGOTCHI · CLASS ${esc(pet.className)}</span>
            <h2 class="display-font" style="margin:6px 0 3px;">
              ${esc(pet.petName)} · Lv.${pet.level} ${esc(pet.stage.title)}
            </h2>
            <p class="pet-sub">${esc(pet.stage.desc)}</p>
          </div>
          <div class="pet-head-actions">
            ${
              petData.canSwitchClass
                ? `
                <div class="tabs" style="margin:0;">
                  <button type="button" class="tab track-tab${selectedClass === "3A" ? " active" : ""}" data-pet-class="3A">Class 3A Pet</button>
                  <button type="button" class="tab track-tab${selectedClass === "4A" ? " active" : ""}" data-pet-class="4A">Class 4A Pet</button>
                </div>
                <button type="button" id="petRenameBtn" class="btn-ghost mini-btn">✏️ Rename</button>
              `
                : ""
            }
            <button type="button" id="petAudioToggleBtn" class="btn-ghost mini-btn">${AUDIO.muted ? "🔇 SFX Off" : "🔊 Cute SFX On"}</button>
          </div>
        </div>

        <div class="pet-main-grid">
          <div class="pet-left-col">
            <div class="pet-stage-card">
              <div class="pet-stage-topbar">
                <span class="pet-mood-chip">${esc(pet.mood.emoji)} ${esc(pet.mood.label)}</span>
                <span class="pet-xp-chip">⭐ XP ${pet.xpIntoLevel}/${pet.xpForNextLevel} · Total Cares: ${pet.totalCares}</span>
              </div>
              <canvas id="classPetCanvas" width="480" height="260" class="pet-stage-canvas" title="Tap your class pet to say hi!"></canvas>
              <div class="pet-xp-track"><div class="pet-xp-fill" style="width:${pet.progressPct}%;"></div></div>

              <div class="pet-vitals-grid">
                ${[
                  ["🍖 Hunger", pet.vitals.hunger],
                  ["💧 Thirst", pet.vitals.thirst],
                  ["💖 Happiness", pet.vitals.happiness],
                  ["🫧 Cleanliness", pet.vitals.cleanliness]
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
            </div>

            <div class="panel-box pet-care-panel">
              <div class="pet-care-tabs">
                <button type="button" class="tab${activeTab === "drink" ? " active" : ""}" data-pet-tab="drink">💧 Drinks (FREE Water!)</button>
                <button type="button" class="tab${activeTab === "food" ? " active" : ""}" data-pet-tab="food">🍖 Feeds (6–35 🪙)</button>
                <button type="button" class="tab${activeTab === "toy" ? " active" : ""}" data-pet-tab="toy">🧸 Toys &amp; Care</button>
              </div>
              <div class="pet-items-grid">
                ${items
                  .map((it) => {
                    const effBadges = Object.entries(it.effects || {})
                      .map(([k, v]) => `${v > 0 ? "+" : ""}${v} ${k[0].toUpperCase() + k.slice(1)}`)
                      .join(" · ");
                    const canAfford = it.isFree || coins >= it.price;
                    return `
                    <div class="pet-item-card${it.isFree ? " free-item" : ""}">
                      <img src="${esc(it.image)}" alt="${esc(it.name)}" class="pet-item-img" />
                      <div class="pet-item-body">
                        <div class="pet-item-name">${esc(it.name)}</div>
                        <div class="pet-item-desc">${esc(it.desc)}</div>
                        <div class="pet-item-eff">${esc(effBadges)} · +${it.xp} XP</div>
                      </div>
                      <button type="button" class="${it.isFree ? "btn-green" : "btn-gold"} mini-btn pet-use-btn" data-care-item="${esc(it.id)}" ${canAfford ? "" : "disabled"}>
                        ${it.isFree ? "FREE ✨" : `🪙 ${it.price}`}
                      </button>
                    </div>
                  `;
                  })
                  .join("")}
              </div>
            </div>
          </div>

          <div class="pet-right-col">
            <div class="panel-box">
              <h3 class="display-font" style="margin:0 0 10px; font-size:14px;">🏆 TOP CLASS ${esc(pet.className)} CARETAKERS</h3>
              ${
                (petData.topCaretakers || []).length === 0
                  ? `<div style="color:var(--text-muted); font-size:13px;">Be the first in Class ${esc(pet.className)} to give free water or a snack!</div>`
                  : `<div class="pet-leaders-list">
                      ${petData.topCaretakers
                        .map(
                          (row, idx) => `
                          <div class="pet-leader-row">
                            <span><strong>#${idx + 1}</strong> ${esc(row.display_name)}${row.class_number != null ? ` (#${row.class_number})` : ""}</span>
                            <span class="pet-leader-xp">⭐ ${row.total_xp} XP (${row.care_count}×)</span>
                          </div>
                        `
                        )
                        .join("")}
                    </div>`
              }
            </div>

            <div class="panel-box">
              <h3 class="display-font" style="margin:0 0 10px; font-size:14px;">📜 LIVE CLASS CARE LOG</h3>
              ${
                (petData.recentLogs || []).length === 0
                  ? `<div style="color:var(--text-muted); font-size:13px;">No care actions yet today. Give ${esc(pet.petName)} some FREE Fresh Spring Water!</div>`
                  : `<div class="pet-logs-list">
                      ${petData.recentLogs
                        .map(
                          (log) => `
                          <div class="pet-log-row">
                            <div>
                              <strong>${esc(log.actor_display_name)}${log.actor_class_number != null ? ` #${log.actor_class_number}` : ""}</strong>
                              gave <span>${esc(log.item_name)}</span>
                            </div>
                            <span class="pet-log-xp">+${log.xp_gained} XP</span>
                          </div>
                        `
                        )
                        .join("")}
                    </div>`
              }
            </div>

            <div class="panel-box">
              <h3 class="display-font" style="margin:0 0 10px; font-size:14px;">🌟 EVOLUTION STAGES</h3>
              <div class="pet-evo-row">
                ${(petData.stages || [])
                  .map(
                    (st) => `
                    <div class="pet-evo-chip${pet.stage.stage >= st.stage ? " unlocked" : ""}">
                      <img src="${esc(st.idleSprite)}" alt="${esc(st.title)}" />
                      <span>Lv.${st.minLevel}+ ${esc(st.title)}</span>
                    </div>
                  `
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelector("#classPetCanvas")?.addEventListener("click", () => {
      getCtx();
      PET_SFX.poke();
      triggerHappyReaction("heart", `${pet.petName} loves Class ${pet.className}! 💖`, {
        id: "pet_pat",
        category: "toy",
        image: "/hub/assets/pet/pet_hand.png?v=1"
      });
    });
    container.querySelector("#petAudioToggleBtn")?.addEventListener("click", () => {
      AUDIO.muted = !AUDIO.muted;
      render();
    });
    container.querySelector("#petRenameBtn")?.addEventListener("click", handleRenamePet);
    container.querySelectorAll("[data-pet-class]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedClass = btn.dataset.petClass;
        refreshState();
      });
    });
    container.querySelectorAll("[data-pet-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.petTab;
        render();
      });
    });
    container.querySelectorAll("[data-care-item]").forEach((btn) => {
      btn.addEventListener("click", () => handleCareClick(btn.dataset.careItem));
    });
  }

  return {
    async mount() {
      disposed = false;
      await refreshState();
      lastTs = performance.now();
      rafId = requestAnimationFrame(stepFrame);
      pollTimer = setInterval(() => {
        if (!disposed && document.visibilityState === "visible") refreshState(true);
      }, 12000);
    },
    unmount() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
    }
  };
}
