/**
 * Fishing Zone Frontend Engine
 * ----------------------------
 * Sci4au4v2-inspired crisp 32-bit pixel-art fishing arcade view:
 * - 40 coins per 1.5-minute admission (wall-clock synced to server expiresMs)
 * - 5 crisp 32-bit organic-foliage locations + 3 Mega Store Rod Tiers
 * - 70 exclusive fish (14 per location, very_common -> mystical)
 * - Animated canvas water/foliage particles/bobber/splashes + tension bar reeling
 * - Automatic 1.5-minute expiry redirect back to Student Profile Fish Display
 */

import { getRuneScapeMidiPlayer } from "./rs-midi-player.js?v=5";

const SOUND = {
  ctx: null,
  muted: false,
  midiPlayer: null,
  midiLoaded: false
};

function ensureAudioCtx() {
  if (!SOUND.ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) SOUND.ctx = new AudioCtx();
  }
  if (SOUND.ctx && SOUND.ctx.state === "suspended") {
    SOUND.ctx.resume().catch(() => {});
  }
  return SOUND.ctx;
}

function playTone(freq, dur, type = "square", vol = 0.08, delay = 0) {
  if (SOUND.muted) return;
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Ignore autoplay restrictions before gesture
  }
}

function playNoiseSplash(dur = 0.22, vol = 0.09) {
  if (SOUND.muted) return;
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start();
  } catch {
    // Ignore
  }
}

const SFX = {
  cast() {
    playTone(280, 0.08, "triangle", 0.08, 0);
    playTone(540, 0.14, "sine", 0.07, 0.05);
    playNoiseSplash(0.18, 0.07);
  },
  bite() {
    playTone(880, 0.08, "square", 0.09, 0);
    playTone(1174, 0.14, "square", 0.09, 0.09);
    playNoiseSplash(0.24, 0.1);
  },
  reelTick() {
    playTone(420 + Math.random() * 90, 0.04, "triangle", 0.04, 0);
  },
  catch(rarity) {
    const notes =
      rarity === "mystical" || rarity === "epic"
        ? [523, 659, 784, 1046, 1318]
        : [440, 554, 659, 880];
    notes.forEach((f, idx) => playTone(f, 0.16, "triangle", 0.09, idx * 0.07));
  },
  escape() {
    playTone(392, 0.14, "sawtooth", 0.06, 0);
    playTone(261, 0.24, "sawtooth", 0.06, 0.13);
  },
  timesUp() {
    [784, 659, 523].forEach((f, idx) => playTone(f, 0.22, "triangle", 0.09, idx * 0.16));
  },
  async startBgm() {
    this.stopBgm({ allowFade: true });
    if (SOUND.muted) return;
    const myToken = (SOUND.bgmToken = (SOUND.bgmToken || 0) + 1);
    const pendingFade = typeof window !== "undefined" ? window.__funengBgmFadePromise : null;
    if (pendingFade) {
      await pendingFade.catch(() => {});
    }
    if (SOUND.muted || myToken !== SOUND.bgmToken) return;
    const player = getRuneScapeMidiPlayer();
    if (player) {
      SOUND.midiPlayer = player;
      player.setMuted(false, { persist: false });
      void player
        .playUrl("/hub/assets/audio/fishing.mid?v=1", {
          volume: 0.2,
          loop: true,
          muted: SOUND.muted,
          sourceTag: "game-bgm",
          label: "Fishing Zone (Sea Shanty)",
          fileName: "fishing.mid",
          autoplay: true,
          force: true
        })
        .then((ok) => {
          SOUND.midiLoaded = !!ok;
        });
    }
  },
  stopBgm({ allowFade = false, forceStop = false } = {}) {
    SOUND.bgmToken = (SOUND.bgmToken || 0) + 1;
    if (!forceStop && (allowFade || (typeof window !== "undefined" && window.__funengBgmFadingOut))) {
      return;
    }
    if (SOUND.midiPlayer && SOUND.midiPlayer.sourceTag === "game-bgm") {
      SOUND.midiPlayer.stop();
    }
  }
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatTimerMs(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function createFishingZoneController(options) {
  const {
    container,
    getHudPoints,
    onPointsChanged,
    onInventoryChanged,
    onOpenMegaShopFishingRods,
    onRedirectToProfileFishDisplay,
    onNotify
  } = options;

  let fishingData = null;
  let selectedLocationId = "loc_emerald_creek";
  let selectedRodId = "rod_bamboo";
  let lobbyPreviewLocId = "loc_emerald_creek";
  let sessionExpiresAtClientMs = 0;

  // Game canvas & animation state
  let phase = "idle"; // "idle" | "waiting" | "bitten" | "reeling" | "result" | "expired"
  let activeBite = null;
  let lastResult = null;
  let biteTimeoutId = null;
  let rafId = null;
  let lastFrameTs = 0;
  let tickTimerId = null;
  let redirectTimeoutId = null;
  let disposed = true;

  // Reeling tension physics (calibrated from sci4au4v2 reference!)
  let holdingReel = false;
  let markerPos = 30;
  let markerVel = 0;
  let zoneCenter = 50;
  let zoneTarget = 65;
  let zoneWidth = 28;
  let zoneSpeed = 28;
  let gainRate = 28;
  let lossRate = 13;
  let catchProgress = 34;
  let reelSfxCooldown = 0;

  // Canvas visual particle / backdrop cache
  const imageCache = new Map();
  let bobberX = 0.64;
  let bobberY = 0.72;
  let splashParticles = [];
  let ambientMotes = [];
  let ripples = [];
  let keyDownBound = null;
  let keyUpBound = null;
  let pointerUpBound = null;

  function loadImg(src) {
    if (imageCache.has(src)) return imageCache.get(src);
    const img = new Image();
    img.src = src;
    imageCache.set(src, img);
    return img;
  }

  function resetAmbientMotes() {
    ambientMotes = Array.from({ length: 18 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.72,
      vx: (Math.random() - 0.5) * 0.035,
      vy: 0.015 + Math.random() * 0.03,
      size: 2 + Math.floor(Math.random() * 2),
      phase: Math.random() * Math.PI * 2
    }));
  }

  function spawnSplash(normX, normY, color, count = 14) {
    for (let i = 0; i < count; i += 1) {
      splashParticles.push({
        x: normX * 480,
        y: normY * 240,
        vx: (Math.random() - 0.5) * 140,
        vy: -35 - Math.random() * 85,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color
      });
    }
    ripples.push({ x: normX * 480, y: normY * 240, r: 4, maxR: 38, alpha: 0.95 });
  }

  function clearTimers() {
    if (biteTimeoutId) {
      clearTimeout(biteTimeoutId);
      biteTimeoutId = null;
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (tickTimerId) {
      clearInterval(tickTimerId);
      tickTimerId = null;
    }
    if (redirectTimeoutId) {
      clearTimeout(redirectTimeoutId);
      redirectTimeoutId = null;
    }
  }

  function detachInputHandlers() {
    if (keyDownBound) window.removeEventListener("keydown", keyDownBound);
    if (keyUpBound) window.removeEventListener("keyup", keyUpBound);
    if (pointerUpBound) {
      window.removeEventListener("pointerup", pointerUpBound);
      window.removeEventListener("pointercancel", pointerUpBound);
    }
    keyDownBound = null;
    keyUpBound = null;
    pointerUpBound = null;
    holdingReel = false;
  }

  function attachInputHandlers() {
    detachInputHandlers();
    keyDownBound = (e) => {
      if (disposed) return;
      if (e.code === "Space" || e.code === "ArrowUp") {
        const tag = (document.activeElement?.tagName || "").toUpperCase();
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        e.preventDefault();
        if (phase === "idle" && fishingData?.activeSession) {
          startCast();
        } else if (phase === "bitten") {
          holdingReel = true;
          beginReelingPhase();
        } else if (phase === "reeling") {
          holdingReel = true;
        }
      }
    };
    keyUpBound = (e) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        holdingReel = false;
      }
    };
    pointerUpBound = () => {
      holdingReel = false;
    };
    window.addEventListener("keydown", keyDownBound);
    window.addEventListener("keyup", keyUpBound);
    window.addEventListener("pointerup", pointerUpBound);
    window.addEventListener("pointercancel", pointerUpBound);
  }

  async function apiJson(path, body = null) {
    const res = await fetch(path, {
      method: body ? "POST" : "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({ ok: false, error: "Network error" }));
    if (res.status === 401) {
      window.location.replace("/?timed_out=1");
      return { ok: false, status: 401, data };
    }
    if (res.status === 403 && data?.accountLocked) {
      window.location.replace("/?account_locked=1");
      return { ok: false, status: 403, data };
    }
    return { ok: res.ok, status: res.status, data };
  }

  async function refreshState() {
    const res = await apiJson("/api/fishing");
    if (!res.ok || !res.data?.ok) {
      onNotify?.(res.data?.error || "Could not load Fishing Zone.");
      return;
    }
    fishingData = res.data;
    const ownedRods = fishingData.ownedRodIds || [];
    if (fishingData.activeSession) {
      selectedLocationId = fishingData.activeSession.locationId;
      selectedRodId = fishingData.activeSession.rodId;
      sessionExpiresAtClientMs = Date.now() + Number(fishingData.activeSession.remainingMs || 0);
      if (fishingData.activeSession.pendingBite && phase === "idle") {
        activeBite = fishingData.activeSession.pendingBite;
        beginReelingPhase();
      }
    } else {
      sessionExpiresAtClientMs = 0;
      if (ownedRods.length > 0 && !ownedRods.includes(selectedRodId)) {
        selectedRodId = ownedRods[ownedRods.length - 1];
      }
    }
    render();
  }

  async function buyRodInline(rodId) {
    ensureAudioCtx();
    const res = await apiJson("/api/shop/buy", { itemId: rodId });
    if (!res.ok || !res.data?.ok) {
      onNotify?.(res.data?.error || "Not enough coins yet!");
      return;
    }
    SFX.catch("rare");
    if (typeof res.data.points === "number") onPointsChanged?.(res.data.points);
    if (Array.isArray(res.data.ownedIds)) onInventoryChanged?.(res.data.ownedIds, res.data.equipped);
    selectedRodId = rodId;
    await refreshState();
    onNotify?.(`🎣 Bought & selected "${res.data.purchased?.name || rodId}"!`);
  }

  async function enterFishingSession() {
    ensureAudioCtx();
    const ownedRods = fishingData?.ownedRodIds || [];
    if (ownedRods.length === 0) {
      onNotify?.("Buy at least 1 Fishing Rod (Tier 1 costs 40 coins!) first!");
      return;
    }
    const rodToUse = ownedRods.includes(selectedRodId) ? selectedRodId : ownedRods[0];
    const res = await apiJson("/api/fishing/enter", {
      locationId: selectedLocationId,
      rodId: rodToUse
    });
    if (!res.ok || !res.data?.ok) {
      onNotify?.(res.data?.error || "Cannot enter Fishing Zone right now.");
      return;
    }
    fishingData = res.data;
    if (typeof res.data.points === "number") onPointsChanged?.(res.data.points);
    selectedLocationId = fishingData.activeSession.locationId;
    selectedRodId = fishingData.activeSession.rodId;
    sessionExpiresAtClientMs = Date.now() + Number(fishingData.activeSession.remainingMs || 0);
    phase = "idle";
    lastResult = null;
    SFX.startBgm();
    resetAmbientMotes();
    render();
    if (res.data.chargedCoins > 0) {
      const fee = fishingData?.config?.admissionCoins ?? 40;
      onNotify?.(`🎟️ Paid ${fee} coins! You have 1:30 to fish across 5 locations!`);
    }
  }

  async function switchLoadoutMidSession({ locationId, rodId }) {
    if (!fishingData?.activeSession) {
      if (locationId) selectedLocationId = locationId;
      if (rodId) selectedRodId = rodId;
      lobbyPreviewLocId = selectedLocationId;
      render();
      return;
    }
    if (phase === "waiting" || phase === "bitten" || phase === "reeling") {
      if (biteTimeoutId) {
        clearTimeout(biteTimeoutId);
        biteTimeoutId = null;
      }
      phase = "idle";
      activeBite = null;
      holdingReel = false;
    }
    const res = await apiJson("/api/fishing/loadout", { locationId, rodId });
    if (!res.ok || !res.data?.ok) {
      if (res.data?.expired) {
        handleSessionExpired();
        return;
      }
      onNotify?.(res.data?.error || "Could not switch loadout.");
      return;
    }
    fishingData = res.data;
    selectedLocationId = fishingData.activeSession.locationId;
    selectedRodId = fishingData.activeSession.rodId;
    sessionExpiresAtClientMs = Date.now() + Number(fishingData.activeSession.remainingMs || 0);
    SFX.cast();
    render();
  }

  function startCast() {
    if (!fishingData?.activeSession || phase === "waiting" || phase === "reeling" || phase === "expired") return;
    ensureAudioCtx();
    lastResult = null;
    activeBite = null;
    phase = "waiting";
    bobberX = 0.56 + Math.random() * 0.22;
    bobberY = 0.72 + Math.random() * 0.14;
    SFX.cast();
    spawnSplash(bobberX, bobberY, "#e0f2fe", 10);
    render();

    const rod = fishingData.rods.find((r) => r.id === selectedRodId) || fishingData.rods[0];
    const waitMs = rod.biteMsMin + Math.random() * (rod.biteMsMax - rod.biteMsMin);

    biteTimeoutId = setTimeout(async () => {
      if (disposed || phase !== "waiting") return;
      const res = await apiJson("/api/fishing/bite", {});
      if (!res.ok || !res.data?.ok) {
        if (res.data?.expired) {
          handleSessionExpired();
          return;
        }
        phase = "idle";
        render();
        return;
      }
      sessionExpiresAtClientMs = Date.now() + Number(res.data.remainingMs || 0);
      activeBite = res.data.bite;
      phase = "bitten";
      SFX.bite();
      spawnSplash(bobberX, bobberY, "#fde047", 20);
      render();

      // Auto-transition swiftly into tension reeling bar so fast tappers never miss!
      biteTimeoutId = setTimeout(() => {
        if (!disposed && phase === "bitten") {
          beginReelingPhase();
        }
      }, 650);
    }, waitMs);
  }

  function beginReelingPhase() {
    if (!activeBite) return;
    phase = "reeling";
    holdingReel = false;
    const rarity = activeBite.rarity;
    const rod = fishingData.rods.find((r) => r.id === selectedRodId) || fishingData.rods[0];

    zoneWidth = Math.min(46, (rarity.zoneWidth || 24) + (rod.zoneBonus || 0));
    zoneSpeed = (rarity.zoneSpeed || 28) * (rod.speedControl || 1.0);
    gainRate = (rarity.gainRate || 26) * (rod.gainBonus || 1.0);
    lossRate = rarity.lossRate || 13;

    zoneCenter = 50;
    zoneTarget = 22 + Math.random() * 56;
    markerPos = 42;
    markerVel = 0;
    catchProgress = 34;
    lastFrameTs = performance.now();
    render();
  }

  async function resolveCatchAttempt(escaped) {
    if (phase !== "reeling") return;
    phase = "result";
    holdingReel = false;
    const res = await apiJson("/api/fishing/catch", { escaped });
    if (!res.ok || !res.data?.ok) {
      if (res.data?.expired) {
        handleSessionExpired();
        return;
      }
      phase = "idle";
      render();
      return;
    }

    if (typeof res.data.remainingMs === "number") {
      sessionExpiresAtClientMs = Date.now() + res.data.remainingMs;
    }

    if (res.data.escaped) {
      SFX.escape();
      lastResult = { escaped: true };
    } else {
      fishingData.fishDisplay = res.data.fishDisplay;
      if (fishingData.activeSession) {
        fishingData.activeSession.catchesCount = res.data.catchesCount;
      }
      SFX.catch(res.data.caught?.rarity);
      spawnSplash(bobberX, bobberY, res.data.caught?.rarityColor || "#4ade80", 24);
      lastResult = {
        escaped: false,
        fish: res.data.caught,
        isNewSpecies: res.data.isNewSpecies,
        isNewRecord: res.data.isNewRecord
      };
    }
    activeBite = null;
    render();

    if (sessionExpiresAtClientMs - Date.now() <= 0) {
      handleSessionExpired();
    }
  }

  async function handleSessionExpired() {
    if (phase === "expired") return;
    phase = "expired";
    holdingReel = false;
    clearTimers();
    SFX.stopBgm();
    SFX.timesUp();

    const finRes = await apiJson("/api/fishing/finish", {});
    const finalDisplay = finRes.data?.fishDisplay || fishingData?.fishDisplay;
    if (finRes.data?.fishDisplay) {
      fishingData.fishDisplay = finRes.data.fishDisplay;
    }
    if (fishingData) fishingData.activeSession = null;
    sessionExpiresAtClientMs = 0;
    render();

    redirectTimeoutId = setTimeout(() => {
      if (!disposed) {
        onRedirectToProfileFishDisplay?.(finalDisplay);
      }
    }, 1850);
  }

  function stepAnimation(ts) {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - (lastFrameTs || ts)) / 1000));
    lastFrameTs = ts;

    // 1. Live wall-clock check against server-authoritative 1.5-minute expiration
    if (fishingData?.activeSession && phase !== "expired") {
      const rem = sessionExpiresAtClientMs - Date.now();
      const timerEl = container.querySelector("#fishTimerBadge");
      if (timerEl) {
        timerEl.textContent = `⏱️ ${formatTimerMs(rem)}`;
        timerEl.classList.toggle("urgent", rem <= 15000);
      }
      if (rem <= 0) {
        handleSessionExpired();
        return;
      }
    }

    // 2. Reeling Tension Bar physics (adapted from sci4au4v2)
    if (phase === "reeling") {
      const minC = zoneWidth / 2 + 2;
      const maxC = 100 - zoneWidth / 2 - 2;
      if (Math.abs(zoneTarget - zoneCenter) < 3) {
        zoneTarget = minC + Math.random() * (maxC - minC);
      } else {
        zoneCenter += Math.sign(zoneTarget - zoneCenter) * zoneSpeed * dt;
        zoneCenter = Math.max(minC, Math.min(maxC, zoneCenter));
      }

      markerVel += (holdingReel ? 195 : -138) * dt;
      markerVel *= Math.pow(0.08, dt);
      markerPos += markerVel * dt;
      if (markerPos < 2) {
        markerPos = 2;
        markerVel = 0;
      } else if (markerPos > 98) {
        markerPos = 98;
        markerVel = 0;
      }

      const inZone = Math.abs(markerPos - zoneCenter) <= zoneWidth / 2;
      catchProgress = Math.max(0, Math.min(100, catchProgress + (inZone ? gainRate : -lossRate) * dt));

      reelSfxCooldown -= dt;
      if (holdingReel && reelSfxCooldown <= 0) {
        SFX.reelTick();
        reelSfxCooldown = 0.095;
      }

      const zoneEl = container.querySelector("#fishReelZone");
      const markerEl = container.querySelector("#fishReelMarker");
      const progEl = container.querySelector("#fishReelProgress");
      const progPctEl = container.querySelector("#fishReelPct");
      if (zoneEl) {
        zoneEl.style.left = `${zoneCenter - zoneWidth / 2}%`;
        zoneEl.style.width = `${zoneWidth}%`;
        zoneEl.classList.toggle("locked-in", inZone);
      }
      if (markerEl) markerEl.style.left = `${markerPos}%`;
      if (progEl) progEl.style.width = `${catchProgress}%`;
      if (progPctEl) progPctEl.textContent = `${Math.round(catchProgress)}%`;

      if (catchProgress >= 100) {
        resolveCatchAttempt(false);
      } else if (catchProgress <= 0) {
        resolveCatchAttempt(true);
      }
    }

    // 3. Draw 32-Bit Canvas Frame (backdrop + organic ambient motes + ripples + rod/line/bobber)
    const cvs = container.querySelector("#fishingStageCanvas");
    if (cvs) {
      drawStageFrame(cvs, ts, dt);
    }

    rafId = requestAnimationFrame(stepAnimation);
  }

  function drawStageFrame(cvs, ts, dt) {
    const ctx = cvs.getContext("2d");
    const W = cvs.width;
    const H = cvs.height;
    ctx.imageSmoothingEnabled = false;

    const loc =
      fishingData?.locations?.find((l) => l.id === selectedLocationId) || fishingData?.locations?.[0];
    const rod =
      fishingData?.rods?.find((r) => r.id === selectedRodId) || fishingData?.rods?.[0];

    const bgImg = loc ? loadImg(loc.image) : null;
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#081c2e";
      ctx.fillRect(0, 0, W, H);
    }

    // Animated water surface sparkles along shoreline
    const tSec = ts / 1000;
    const horizonPx = Math.floor(H * (loc?.waterLineY || 0.62));
    ctx.fillStyle = loc?.waterHighlight || "#86efac";
    for (let i = 0; i < 16; i += 1) {
      const wx = ((i * 53 + Math.sin(tSec * 1.4 + i) * 18) % (W - 20)) + 10;
      const wy = horizonPx + 8 + ((i * 19) % Math.max(20, H - horizonPx - 14));
      const len = 4 + ((Math.sin(tSec * 2.3 + i) + 1) * 5);
      ctx.globalAlpha = 0.25 + 0.25 * Math.sin(tSec * 3.1 + i * 1.7);
      ctx.fillRect(Math.floor(wx), Math.floor(wy), Math.floor(len), 1);
    }
    ctx.globalAlpha = 1;

    // Subtle underwater swimming fish silhouettes below shoreline
    const drawFishShadow = (fx, fy, dir, len, tint, alpha) => {
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = tint;
      // Torpedo fish silhouette + dorsal peak + forked pixel tail
      ctx.fillRect(ix - Math.floor(len * 0.5), iy - 2, len, 4);
      ctx.fillRect(ix - Math.floor(len * 0.35), iy - 3, Math.floor(len * 0.65), 6);
      ctx.fillRect(ix - (dir > 0 ? 1 : 2), iy - 5, 3, 2);
      const tailX = dir > 0 ? ix - Math.floor(len * 0.5) - 3 : ix + Math.ceil(len * 0.5);
      ctx.fillRect(tailX, iy - 3, 3, 2);
      ctx.fillRect(tailX, iy + 1, 3, 2);
      ctx.fillRect(tailX + (dir > 0 ? 2 : 0), iy - 1, 1, 2);
      ctx.restore();
    };

    for (let s = 0; s < 3; s += 1) {
      const dir = s % 2 === 0 ? 1 : -1;
      const speed = 13 + s * 5;
      const span = W + 48;
      const rawX = ((tSec * speed + s * 157) % span);
      const sx = dir > 0 ? rawX - 24 : W + 24 - rawX;
      const sy = horizonPx + 20 + s * 22 + Math.sin(tSec * 1.8 + s * 2.1) * 3;
      if (sy < H - 10) {
        drawFishShadow(sx, sy, dir, 12 + s * 3, "#04111f", 0.24);
      }
    }

    // Expanding circular pixel ripples
    ripples = ripples.filter((rp) => {
      rp.r += 24 * dt;
      rp.alpha -= 0.75 * dt;
      if (rp.alpha <= 0 || rp.r >= rp.maxR) return false;
      ctx.strokeStyle = loc?.waterHighlight || "#bae6fd";
      ctx.globalAlpha = rp.alpha * 0.75;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return true;
    });

    // Organic drifting foliage particles (leaves / petals / fireflies / spores)
    const pType = loc?.ambientParticle || "leaf";
    ambientMotes.forEach((m) => {
      m.x += (m.vx + Math.sin(tSec + m.phase) * 0.01) * dt;
      m.y += m.vy * dt;
      if (m.y > 0.75) {
        m.y = -0.02;
        m.x = Math.random();
      }
      if (m.x < 0) m.x += 1;
      if (m.x > 1) m.x -= 1;
      const px = Math.floor(m.x * W);
      const py = Math.floor(m.y * H);
      if (pType === "petal") {
        ctx.fillStyle = "#fbcfe8";
        ctx.fillRect(px, py, 3, 2);
      } else if (pType === "firefly") {
        ctx.fillStyle = Math.sin(tSec * 4 + m.phase) > 0 ? "#bef264" : "#22d3ee";
        ctx.fillRect(px, py, 2, 2);
      } else if (pType === "spore") {
        ctx.fillStyle = "#67e8f9";
        ctx.fillRect(px, py, 2, 2);
      } else if (pType === "golden_mote") {
        ctx.fillStyle = "#fde047";
        ctx.fillRect(px, py, 2, 2);
      } else {
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(px, py, 3, 2);
      }
    });

    // Draw Tier-Specific 32-Bit Pixel Rod, Animated Reel, Line Guides & Float Bobber
    const rodTier = rod?.rodTier || 1;
    const buttX = Math.floor(W * 0.022);
    const buttY = Math.floor(H * 0.80);
    const foreX = Math.floor(W * 0.088);
    const foreY = Math.floor(H * 0.65);
    const rodBend =
      phase === "reeling"
        ? (holdingReel ? 18 : 13) + Math.sin(tSec * 19) * 4.5
        : phase === "bitten"
          ? 14 + Math.sin(tSec * 22) * 5
          : Math.sin(tSec * 1.8) * 1.2;
    const ctrlX = W * 0.165;
    const ctrlY = H * 0.43 + rodBend * 0.48;
    const tipX = Math.floor(W * 0.255 + rodBend * 0.22);
    const tipY = Math.floor(H * 0.31 + rodBend);

    const rodPt = (t) => {
      const u = 1 - t;
      return [
        u * u * foreX + 2 * u * t * ctrlX + t * t * tipX,
        u * u * foreY + 2 * u * t * ctrlY + t * t * tipY
      ];
    };

    const guideTs = [0.28, 0.55, 0.80, 0.98];
    const guideCoords = guideTs.map((gt) => {
      const [gx, gy] = rodPt(gt);
      return [Math.floor(gx + 2), Math.floor(gy + 3)];
    });
    const reelX = Math.floor(foreX + 5);
    const reelY = Math.floor(foreY + 6);

    // 1. Bobber + Hooked Fish Shadow + Threaded Line (drawn behind rod shaft overlap)
    if (phase === "waiting" || phase === "bitten" || phase === "reeling") {
      const bx = bobberX * W + (phase === "bitten" || phase === "reeling" ? Math.sin(tSec * 28) * 3.5 : 0);
      const by =
        bobberY * H +
        (phase === "waiting"
          ? Math.sin(tSec * 3.5) * 2
          : phase === "bitten" || phase === "reeling"
            ? 4 + Math.sin(tSec * 24) * 2.5
            : 0);

      // Hooked thrashing fish shadow darting beneath the bobber during bite/reel!
      if (phase === "bitten" || phase === "reeling") {
        const fightOffset = Math.sin(tSec * 9.5) * 12;
        const fightDir = Math.cos(tSec * 9.5) >= 0 ? 1 : -1;
        drawFishShadow(bx + fightOffset, by + 9 + Math.sin(tSec * 15) * 2, fightDir, 16, "#020617", 0.48);
        if (activeBite?.rarity?.color) {
          drawFishShadow(bx + fightOffset, by + 8, fightDir, 12, activeBite.rarity.color, 0.26);
        }
      }

      // Line threaded from reel -> underside eye-ring guides -> rod tip -> water float
      ctx.strokeStyle =
        rodTier === 3 ? "rgba(253, 242, 248, 0.9)" : rodTier === 2 ? "rgba(186, 230, 253, 0.88)" : "rgba(226, 232, 240, 0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(reelX + 2, reelY - 1);
      guideCoords.forEach(([gx, gy]) => ctx.lineTo(gx, gy));
      ctx.lineTo(tipX, tipY);
      const midSagY = phase === "reeling" ? (tipY + by) * 0.5 - 2 : (tipY + by) * 0.5 + 16;
      ctx.quadraticCurveTo((tipX + bx) * 0.5, midSagY, bx, by - 4);
      ctx.stroke();

      // Occasional ripple while waiting or thrashing
      if (Math.random() < (phase === "waiting" ? 0.045 : 0.22)) {
        ripples.push({ x: bx, y: by + 2, r: 3, maxR: phase === "waiting" ? 18 : 28, alpha: 0.7 });
      }

      // Float glow aura on water
      ctx.fillStyle = loc?.bobberGlow || "#fde047";
      ctx.globalAlpha = phase === "bitten" || phase === "reeling" ? 0.5 : 0.24;
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Tier-specific crisp pixel bobber float
      const ibx = Math.floor(bx);
      const iby = Math.floor(by);
      if (rodTier === 3) {
        // Enchanted Starlight Pink-Crystal Winged Float
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(ibx - 4, iby - 6, 8, 10);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(ibx - 1, iby - 9, 2, 3);
        ctx.fillRect(ibx - 5, iby - 3, 2, 3);
        ctx.fillRect(ibx + 3, iby - 3, 2, 3);
        ctx.fillStyle = "#f472b6";
        ctx.fillRect(ibx - 3, iby - 5, 6, 7);
        ctx.fillStyle = "#67e8f9";
        ctx.fillRect(ibx - 1, iby - 3, 2, 3);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ibx - 2, iby - 4, 1, 1);
      } else if (rodTier === 2) {
        // Sai Kung Glowing Neon-Green Electronic Night Iso Float
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(ibx - 3, iby - 6, 6, 10);
        ctx.fillStyle = "#dcfce7";
        ctx.fillRect(ibx - 1, iby - 10, 2, 4);
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(ibx - 2, iby - 5, 4, 4);
        ctx.fillStyle = "#fb923c";
        ctx.fillRect(ibx - 2, iby - 1, 4, 2);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(ibx - 2, iby + 1, 4, 2);
      } else {
        // Classic Red-and-White Creek Bobber
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(ibx - 4, iby - 5, 8, 8);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(ibx - 1, iby - 8, 2, 3);
        ctx.fillStyle = rod?.floatColor || "#ef4444";
        ctx.fillRect(ibx - 3, iby - 4, 6, 3);
        ctx.fillStyle = "#fecaca";
        ctx.fillRect(ibx - 2, iby - 4, 2, 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ibx - 3, iby - 1, 6, 3);
      }
    }

    // 2. Eye-ring line guides underneath rod blank
    guideCoords.forEach(([gx, gy]) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(gx - 1, gy - 2, 3, 3);
      ctx.fillStyle = rodTier === 3 ? "#fef08a" : rodTier === 2 ? "#38bdf8" : "#eab308";
      ctx.fillRect(gx, gy - 1, 1, 1);
    });

    // 3. Mounted Pixel Reel (with spinning crank handle while reeling!)
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(reelX - 5, reelY - 5, 10, 10);
    if (rodTier === 3) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(reelX - 4, reelY - 4, 8, 8);
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(reelX - 2, reelY - 2, 4, 4);
      ctx.fillStyle = "#67e8f9";
      ctx.fillRect(reelX - 1, reelY - 1, 2, 2);
    } else if (rodTier === 2) {
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(reelX - 4, reelY - 4, 8, 7);
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(reelX - 2, reelY - 3, 5, 4);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(reelX + 1, reelY - 4, 3, 3);
    } else {
      ctx.fillStyle = "#eab308";
      ctx.fillRect(reelX - 4, reelY - 4, 8, 8);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(reelX - 2, reelY - 2, 4, 4);
    }
    const crankAng = phase === "reeling" && holdingReel ? tSec * 22 : phase === "reeling" ? tSec * 5 : 0.8;
    const knobX = Math.round(reelX + Math.cos(crankAng) * 5);
    const knobY = Math.round(reelY + Math.sin(crankAng) * 5);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(reelX, reelY);
    ctx.lineTo(knobX, knobY);
    ctx.stroke();
    ctx.fillStyle = rodTier === 3 ? "#f472b6" : rodTier === 2 ? "#38bdf8" : "#78350f";
    ctx.fillRect(knobX - 1, knobY - 1, 3, 3);

    // 4. Contoured Grip Handle (butt -> fore-grip)
    const gripSteps = 14;
    for (let i = 0; i <= gripSteps; i += 1) {
      const gt = i / gripSteps;
      const gx = Math.round(buttX + (foreX - buttX) * gt);
      const gy = Math.round(buttY + (foreY - buttY) * gt);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(gx - 4, gy - 4, 8, 8);
      if (i === 0 || i === gripSteps) {
        ctx.fillStyle = rodTier === 2 ? "#38bdf8" : "#fbbf24";
      } else if (rodTier === 3) {
        ctx.fillStyle = i % 3 === 0 ? "#fbbf24" : "#6d28d9";
      } else if (rodTier === 2) {
        ctx.fillStyle = i >= 5 && i <= 8 ? "#0284c7" : "#1e293b";
      } else {
        ctx.fillStyle = i % 3 === 0 ? "#78350f" : rod?.gripColor || "#b45309";
      }
      ctx.fillRect(gx - 2, gy - 2, 5, 5);
    }

    // 5. Tapered Segmented Pixel Rod Blank (fore-grip -> dynamic curved tip)
    const blankSteps = 34;
    const primaryCol = rod?.rodColor || "#84cc16";
    const hiCol = rodTier === 3 ? "#fef9c3" : rodTier === 2 ? "#bae6fd" : "#d9f99d";
    for (let i = 0; i <= blankSteps; i += 1) {
      const bt = i / blankSteps;
      const [rx, ry] = rodPt(bt);
      const px = Math.round(rx);
      const py = Math.round(ry);
      const rad = bt < 0.35 ? 3 : bt < 0.75 ? 2 : 1;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(px - rad - 1, py - rad - 1, rad * 2 + 3, rad * 2 + 3);
    }
    for (let i = 0; i <= blankSteps; i += 1) {
      const bt = i / blankSteps;
      const [rx, ry] = rodPt(bt);
      const px = Math.round(rx);
      const py = Math.round(ry);
      const rad = bt < 0.35 ? 2 : bt < 0.75 ? 1 : 1;

      const isNode = i === 10 || i === 20 || i === 28;
      if (rodTier === 1 && isNode) {
        ctx.fillStyle = "#dc2626";
      } else if (rodTier === 2 && bt > 0.88) {
        ctx.fillStyle = "#dcfce7";
      } else if (rodTier === 2 && i % 3 === 0) {
        ctx.fillStyle = "#0f172a";
      } else if (rodTier === 3 && isNode) {
        ctx.fillStyle = "#67e8f9";
      } else {
        ctx.fillStyle = primaryCol;
      }
      ctx.fillRect(px - rad, py - rad, rad * 2 + 1, rad * 2 + 1);
      ctx.fillStyle = hiCol;
      ctx.fillRect(px - rad, py - rad, 1, 1);
    }

    // Tier 3 Celestial Crescent Finial & Twinkling Starlight Motes
    if (rodTier === 3) {
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(tipX - 2, tipY - 2, 4, 4);
      ctx.fillStyle = "#67e8f9";
      ctx.fillRect(tipX, tipY - 1, 2, 2);
      if (Math.sin(tSec * 5) > -0.2) {
        ctx.fillStyle = "#fef9c3";
        ctx.fillRect(tipX - 10, tipY - 6, 2, 2);
      }
    }

    // Splash particles
    splashParticles = splashParticles.filter((sp) => {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 240 * dt;
      sp.life -= dt;
      if (sp.life <= 0) return false;
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
      ctx.fillRect(Math.floor(sp.x), Math.floor(sp.y), 3, 3);
      ctx.globalAlpha = 1;
      return true;
    });
  }

  function render() {
    if (!container || !fishingData) return;

    const session = fishingData.activeSession;
    const locations = fishingData.locations || [];
    const rods = fishingData.rods || [];
    const ownedRods = new Set(fishingData.ownedRodIds || []);
    const fishDisplay = fishingData.fishDisplay || { uniqueCount: 0, totalSpecies: 70, byLocation: {}, catches: [] };
    const coins = getHudPoints?.() ?? 0;

    // ---------------------------------------------------------
    // MODE 1: EXPIRED / REDIRECTING TO PROFILE
    // ---------------------------------------------------------
    if (phase === "expired") {
      container.innerHTML = `
        <div class="fishing-expired-card">
          <div class="fishing-expired-icon">⏰</div>
          <h2 class="display-font">1.5 MINUTES UP! TIME'S OVER!</h2>
          <p>Returning to your Profile Page to show off your <strong>Fish Display (${fishDisplay.uniqueCount} / 70 Species)</strong>...</p>
          <div class="fishing-expired-bar"><span></span></div>
        </div>
      `;
      return;
    }

    // ---------------------------------------------------------
    // MODE 2: LOBBY (CHOOSE LOCATION + 3 MEGA STORE RODS + 40 COIN PASS)
    // ---------------------------------------------------------
    if (!session) {
      const previewLoc = locations.find((l) => l.id === lobbyPreviewLocId) || locations[0];
      const locFish = (fishingData.fishCatalog || []).filter((f) => f.locationId === previewLoc?.id);
      const caughtSet = new Set((fishDisplay.catches || []).map((c) => c.fishId));
      const locCaught = fishDisplay.byLocation?.[previewLoc?.id]?.caughtUnique || 0;
      const selectedRod = rods.find((r) => r.id === selectedRodId);
      const hasAnyRod = ownedRods.size > 0;
      const admissionCoins = fishingData?.config?.admissionCoins ?? 40;
      const canEnter = hasAnyRod && coins >= admissionCoins && ownedRods.has(selectedRodId);

      container.innerHTML = `
        <div class="fishing-lobby-shell">
          <div class="fishing-hero-banner">
            <div>
              <span class="pill-cyan">🎣 HARBOUR &amp; CREEK EXPEDITION</span>
              <h2 class="display-font" style="margin:6px 0 4px;">FISHING ZONE · 70 EXCLUSIVE SPECIES</h2>
              <p class="fishing-hero-sub">Pay <strong>🪙 ${admissionCoins} Coins per 1.5-minute admission</strong>. Fish across <strong>5 crisp 32-bit locations</strong> using <strong>3 Tiered Mega Store Rods</strong>! Every fish is saved forever to your Profile Fish Display.</p>
            </div>
            <div class="fishing-hero-cta">
              <div class="fishing-dex-pill">🐟 Fish Display: <strong>${fishDisplay.uniqueCount} / ${fishDisplay.totalSpecies}</strong> Species</div>
              <button type="button" id="fishEnterBtn" class="btn-gold fishing-enter-btn" ${canEnter ? "" : "disabled"}>
                ${hasAnyRod ? `🎟️ Pay ${admissionCoins} Coins &amp; Fish (1:30)` : "🔒 Buy a Rod First to Enter"}
              </button>
              ${coins < admissionCoins && hasAnyRod ? `<div class="fishing-warn-note">Need ${admissionCoins - coins} more coins for admission! Play English quests to earn coins.</div>` : ""}
            </div>
          </div>

          <div class="fishing-lobby-grid">
            <div class="panel-box fishing-panel">
              <div class="fishing-panel-head">
                <h3 class="display-font">1. CHOOSE LOCATION (5 EXCLUSIVE BIOMES)</h3>
                <span class="tag">${locations.length} Spots · 14 Fish Each</span>
              </div>
              <div class="fishing-loc-grid">
                ${locations
                  .map((loc) => {
                    const cnt = fishDisplay.byLocation?.[loc.id]?.caughtUnique || 0;
                    const active = selectedLocationId === loc.id;
                    return `
                    <button type="button" class="fishing-loc-card${active ? " selected" : ""}" data-select-loc="${esc(loc.id)}">
                      <img src="${esc(loc.image)}" alt="${esc(loc.name)}" class="fishing-loc-thumb" />
                      <div class="fishing-loc-meta">
                        <div class="fishing-loc-title">${esc(loc.name)}</div>
                        <div class="fishing-loc-sub">${esc(loc.badge)} · 🐟 ${cnt}/14</div>
                      </div>
                    </button>
                  `;
                  })
                  .join("")}
              </div>

              <div class="fishing-preview-dex">
                <div class="fishing-preview-head">
                  <strong>${esc(previewLoc?.name)} — Exclusive Species (${locCaught}/14 Caught)</strong>
                  <span style="color:var(--text-muted); font-size:12px;">${esc(previewLoc?.desc)}</span>
                </div>
                <div class="fishing-mini-dex-row">
                  ${locFish
                    .map((f) => {
                      const known = caughtSet.has(f.id);
                      const rMeta = fishingData.rarities?.[f.rarity];
                      return `
                      <div class="fishing-mini-fish${known ? " caught" : " locked"}" title="${known ? esc(f.name) : `Uncaught (${rMeta?.label || f.rarity})`}" style="border-color:${known ? rMeta?.color || "#38bdf8" : "rgba(148,163,184,0.22)"}">
                        <img src="${esc(f.image)}" alt="${known ? esc(f.name) : "Mystery Fish"}" class="${known ? "" : "silhouette"}" />
                        <span class="fishing-mini-rarity" style="color:${rMeta?.color || "#94a3b8"}">${esc(rMeta?.label || f.rarity)}</span>
                      </div>
                    `;
                    })
                    .join("")}
                </div>
              </div>
            </div>

            <div class="panel-box fishing-panel">
              <div class="fishing-panel-head">
                <h3 class="display-font">2. CHOOSE ROD (3 MEGA STORE TIERS)</h3>
                <button type="button" id="fishGoShopRodsBtn" class="btn-ghost mini-btn">🛒 Mega Store</button>
              </div>
              <div class="fishing-rods-stack">
                ${rods
                  .map((r) => {
                    const owned = ownedRods.has(r.id);
                    const active = selectedRodId === r.id && owned;
                    return `
                    <div class="fishing-rod-card tier-${r.rodTier}${active ? " selected" : ""}${owned ? " owned" : ""}">
                      <div class="fishing-rod-top">
                        <img src="${esc(r.image)}" alt="${esc(r.name)}" class="fishing-rod-img" />
                        <div class="fishing-rod-info">
                          <span class="tag">${esc(r.subtitle)}</span>
                          <div class="fishing-rod-name">${esc(r.name)}</div>
                          <p class="fishing-rod-desc">${esc(r.desc)}</p>
                          <div class="fishing-rod-stats">
                            <span>🟩 Zone +${r.zoneBonus}%</span>
                            <span>🍀 Luck ×${r.luckMultiplier}</span>
                            <span>⚡ ${Math.round(r.speedControl * 100)}% Thrash</span>
                          </div>
                        </div>
                      </div>
                      <div class="fishing-rod-actions">
                        ${
                          owned
                            ? `<button type="button" class="${active ? "btn-green" : "btn-ghost"} mini-btn" data-select-rod="${esc(r.id)}">${active ? "✓ EQUIPPED FOR FISHING" : "Select This Rod"}</button>`
                            : `<button type="button" class="btn-gold mini-btn" data-buy-rod="${esc(r.id)}" ${coins < r.price ? "disabled" : ""}>Buy Tier ${r.rodTier} · 🪙 ${r.price}</button>`
                        }
                      </div>
                    </div>
                  `;
                  })
                  .join("")}
              </div>
              ${
                selectedRod && !ownedRods.has(selectedRod.id)
                  ? `<div class="fishing-warn-note" style="margin-top:10px;">Select or buy an owned Mega Store Rod above to enable entry!</div>`
                  : ""
              }
            </div>
          </div>
        </div>
      `;

      container.querySelector("#fishEnterBtn")?.addEventListener("click", enterFishingSession);
      container.querySelector("#fishGoShopRodsBtn")?.addEventListener("click", () => onOpenMegaShopFishingRods?.());
      container.querySelectorAll("[data-select-loc]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedLocationId = btn.dataset.selectLoc;
          lobbyPreviewLocId = selectedLocationId;
          render();
        });
      });
      container.querySelectorAll("[data-select-rod]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedRodId = btn.dataset.selectRod;
          render();
        });
      });
      container.querySelectorAll("[data-buy-rod]").forEach((btn) => {
        btn.addEventListener("click", () => buyRodInline(btn.dataset.buyRod));
      });
      return;
    }

    // ---------------------------------------------------------
    // MODE 3: ACTIVE 1.5-MINUTE FISHING STAGE
    // ---------------------------------------------------------
    const curLoc = locations.find((l) => l.id === selectedLocationId) || locations[0];
    const curRod = rods.find((r) => r.id === selectedRodId) || rods[0];
    const remMs = Math.max(0, sessionExpiresAtClientMs - Date.now());
    const rarityColor = activeBite?.rarity?.color || "#38bdf8";

    container.innerHTML = `
      <div class="fishing-stage-shell">
        <div class="fishing-hud-bar">
          <div class="fishing-hud-left">
            <div id="fishTimerBadge" class="fishing-timer-pill${remMs <= 15000 ? " urgent" : ""}">⏱️ ${formatTimerMs(remMs)}</div>
            <div class="fishing-stat-chip">📍 ${esc(curLoc?.name)}</div>
            <div class="fishing-stat-chip">🎣 ${esc(curRod?.name)} (Tier ${curRod?.rodTier})</div>
            <div class="fishing-stat-chip">🐟 Session Catches: <strong>${session.catchesCount || 0}</strong></div>
            <div class="fishing-stat-chip">📚 Dex: <strong>${fishDisplay.uniqueCount} / 70</strong></div>
          </div>
          <div class="fishing-hud-right">
            <button type="button" id="fishSoundToggleBtn" class="btn-ghost mini-btn">${SOUND.muted ? "🔇 Audio Off" : "🎵 Harbor Audio"}</button>
            <button type="button" id="fishFinishEarlyBtn" class="btn-ghost mini-btn" title="End session and view your Profile Fish Display">👤 Profile Display</button>
          </div>
        </div>

        <div class="fishing-viewport-wrap">
          <canvas id="fishingStageCanvas" width="480" height="240" class="fishing-stage-canvas"></canvas>

          ${
            phase === "bitten"
              ? `<div class="fishing-bite-banner"><span>❗</span> BITE ON THE LINE! REEL IN! <span>❗</span></div>`
              : ""
          }

          ${
            phase === "reeling" && activeBite
              ? `
              <div class="fishing-reel-overlay">
                <div class="fishing-reel-card">
                  <div class="fishing-reel-top">
                    <span class="fishing-reel-badge" style="color:${rarityColor}; border-color:${rarityColor};">
                      HOOKED · ${esc(activeBite.rarity?.label || "Fish").toUpperCase()}!
                    </span>
                    <span id="fishReelPct" class="fishing-reel-pct">${Math.round(catchProgress)}%</span>
                  </div>
                  <div class="fishing-tension-track">
                    <div id="fishReelZone" class="fishing-green-zone" style="left:${zoneCenter - zoneWidth / 2}%; width:${zoneWidth}%;"></div>
                    <div id="fishReelMarker" class="fishing-marker" style="left:${markerPos}%;"></div>
                  </div>
                  <div class="fishing-progress-track">
                    <div id="fishReelProgress" class="fishing-progress-fill" style="width:${catchProgress}%;"></div>
                  </div>
                  <p class="fishing-reel-hint">Hold <strong>REEL IN</strong> (or press &amp; hold <strong>SPACE</strong> / touch screen) to keep the white needle inside the green zone!</p>
                </div>
              </div>
              `
              : ""
          }

          ${
            phase === "result" && lastResult
              ? `
              <div class="fishing-result-overlay">
                ${
                  lastResult.escaped
                    ? `
                    <div class="fishing-result-card escaped">
                      <h3>🌊 THE FISH SLIPPED FREE!</h3>
                      <p>Hold &amp; release gently to keep the needle centered in the green zone!</p>
                      <button type="button" id="fishCastAgainBtn" class="btn-green">🎣 Cast Line Again</button>
                    </div>
                    `
                    : `
                    <div class="fishing-result-card caught" style="border-color:${esc(lastResult.fish?.rarityColor || "#4ade80")}">
                      <div class="fishing-result-badges">
                        <span class="fishing-rarity-tag" style="background:${esc(lastResult.fish?.rarityColor || "#4ade80")}22; color:${esc(lastResult.fish?.rarityColor || "#4ade80")}; border-color:${esc(lastResult.fish?.rarityColor || "#4ade80")}">
                          ★ ${esc(lastResult.fish?.rarityLabel || "").toUpperCase()}
                        </span>
                        ${lastResult.isNewSpecies ? `<span class="tag daily">✨ NEW SPECIES!</span>` : ""}
                        ${lastResult.isNewRecord ? `<span class="tag">📏 NEW RECORD!</span>` : ""}
                      </div>
                      <img src="${esc(lastResult.fish?.image)}" alt="${esc(lastResult.fish?.name)}" class="fishing-catch-sprite" />
                      <h3 class="display-font">${esc(lastResult.fish?.name)}</h3>
                      <div class="fishing-catch-meta">
                        <span>📏 ${lastResult.fish?.lengthCm} cm</span>
                        <span>📍 Exclusive: ${esc(lastResult.fish?.locationName)}</span>
                      </div>
                      <p class="fishing-catch-fact">${esc(lastResult.fish?.fact)}</p>
                      <button type="button" id="fishCastAgainBtn" class="btn-green">🎣 Cast Line Again</button>
                    </div>
                    `
                }
              </div>
              `
              : ""
          }
        </div>

        <div class="fishing-controls-bar">
          ${
            phase === "idle"
              ? `<button type="button" id="fishCastBtn" class="btn-green fishing-primary-btn">🎣 CAST LINE INTO ${esc(curLoc?.name?.toUpperCase())}</button>`
              : phase === "waiting"
                ? `<div class="fishing-waiting-pill">🌊 Waiting for a bite... Keep watching your glowing float!</div>`
                : phase === "reeling" || phase === "bitten"
                  ? `<button type="button" id="fishReelHoldBtn" class="btn-gold fishing-reel-hold-btn">✊ HOLD TO REEL IN! (Space / Touch)</button>`
                  : `<button type="button" id="fishCastAgainBarBtn" class="btn-green fishing-primary-btn">🎣 CAST LINE AGAIN</button>`
          }
        </div>

        <div class="fishing-switcher-row">
          <div class="fishing-switch-group">
            <span class="fishing-switch-label">🗺️ Switch Location:</span>
            <div class="fishing-switch-pills">
              ${locations
                .map(
                  (loc) => `
                  <button type="button" class="tab track-tab${loc.id === selectedLocationId ? " active" : ""}" data-switch-loc="${esc(loc.id)}">
                    ${esc(loc.name)} (${fishDisplay.byLocation?.[loc.id]?.caughtUnique || 0}/14)
                  </button>
                `
                )
                .join("")}
            </div>
          </div>

          <div class="fishing-switch-group">
            <span class="fishing-switch-label">🎣 Switch Owned Rod:</span>
            <div class="fishing-switch-pills">
              ${rods
                .map((r) => {
                  const owned = ownedRods.has(r.id);
                  return `
                  <button type="button" class="tab track-tab${r.id === selectedRodId ? " active" : ""}" data-switch-rod="${esc(r.id)}" ${owned ? "" : "disabled title='Buy in Mega Store first'"}>
                    T${r.rodTier}: ${esc(r.name)} ${owned ? "" : "🔒"}
                  </button>
                `;
                })
                .join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    // Wire stage controls
    container.querySelector("#fishCastBtn")?.addEventListener("click", startCast);
    container.querySelector("#fishCastAgainBtn")?.addEventListener("click", startCast);
    container.querySelector("#fishCastAgainBarBtn")?.addEventListener("click", startCast);
    container.querySelector("#fishSoundToggleBtn")?.addEventListener("click", () => {
      SOUND.muted = !SOUND.muted;
      if (SOUND.muted) SFX.stopBgm({ forceStop: true });
      else SFX.startBgm();
      render();
    });
    container.querySelector("#fishFinishEarlyBtn")?.addEventListener("click", async () => {
      await handleSessionExpired();
    });

    const holdBtn = container.querySelector("#fishReelHoldBtn");
    const cvs = container.querySelector("#fishingStageCanvas");
    const engageHold = (e) => {
      e.preventDefault();
      ensureAudioCtx();
      if (phase === "bitten") {
        holdingReel = true;
        beginReelingPhase();
      } else if (phase === "reeling") {
        holdingReel = true;
      } else if (phase === "idle" && e.currentTarget === cvs) {
        startCast();
      }
    };

    if (holdBtn) {
      holdBtn.addEventListener("pointerdown", engageHold);
    }
    if (cvs) {
      cvs.addEventListener("pointerdown", engageHold);
    }

    container.querySelectorAll("[data-switch-loc]").forEach((btn) => {
      btn.addEventListener("click", () => switchLoadoutMidSession({ locationId: btn.dataset.switchLoc }));
    });
    container.querySelectorAll("[data-switch-rod]").forEach((btn) => {
      if (!btn.disabled) {
        btn.addEventListener("click", () => switchLoadoutMidSession({ rodId: btn.dataset.switchRod }));
      }
    });
  }

  return {
    async mount() {
      disposed = false;
      phase = "idle";
      attachInputHandlers();
      resetAmbientMotes();
      await refreshState();
      if (fishingData?.activeSession) {
        SFX.startBgm();
      }
      lastFrameTs = performance.now();
      rafId = requestAnimationFrame(stepAnimation);
    },
    unmount() {
      disposed = true;
      clearTimers();
      detachInputHandlers();
      SFX.stopBgm();
    },
    getFishDisplay() {
      return fishingData?.fishDisplay || null;
    }
  };
}
