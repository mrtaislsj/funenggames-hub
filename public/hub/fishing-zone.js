/**
 * Fishing Zone Frontend Controller (32-Bit Overhaul)
 * --------------------------------------------------
 * Preserves 100% of existing D1 persistence & /api/fishing/* contracts:
 * - 40-Coin 1:30 server-authoritative admission pass
 * - 70 Exclusive Species (14 per location across 5 biomes) -> Profile Fish Display
 * - 3 Mega Store Rods (Jade Bamboo Splitter, Iso Carbon Pro 540, Celestial Starlight Rod)
 * - Orchestrates fishing-physics.js, fishing-renderer.js, and fishing-audio.js
 * - Auto-pauses RAF & audio when document.hidden is true
 * - Zero Unicode emojis and zero SVG elements anywhere
 */

import { createFishingAudioEngine } from "./fishing-audio.js?v=1";
import { createFishingPhysicsWorld } from "./fishing-physics.js?v=1";
import { createFishingStageRenderer, paintFishingPixelIcon } from "./fishing-renderer.js?v=1";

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

  let uiMode = "lobby"; // "lobby" | "stage" | "expired"
  let stageMountedKey = "";
  let lastActionPhase = "";
  let lastResult = null;
  let rafId = null;
  let lastFrameTs = 0;
  let redirectTimeoutId = null;
  let disposed = true;
  let castGeneration = 0;
  let pendingCatchPromise = null;
  let resolvingLoss = false;

  let keyDownBound = null;
  let keyUpBound = null;
  let pointerUpBound = null;
  let visibilityBound = null;

  const audio = createFishingAudioEngine();

  const renderer = createFishingStageRenderer({
    onWaterDrip: () => audio.playWaterDrip()
  });

  const physics = createFishingPhysicsWorld({
    onWindup: () => audio.playWindup(),
    onCastWhoosh: (power, rodTier) => audio.playCastWhoosh(power, rodTier),
    onSplashdown: (intensity) => audio.playSplashdown(intensity),
    onRequestBite: () => {
      void requestServerBite();
    },
    onNibble: () => audio.playNibble(),
    onDip: () => audio.playDip(),
    onStrike: () => {
      audio.playStrike();
      syncActionBarUi();
    },
    onReelClick: (speedNorm) => audio.playReelClick(speedNorm),
    onDragSurge: (active, intensity, rarityOrder) => {
      audio.updateDragWhine(active, intensity, rarityOrder);
    },
    onBreachStart: () => {
      audio.playBreach();
      syncActionBarUi();
    },
    onBattleWon: () => {
      const gen = castGeneration;
      pendingCatchPromise = submitCatchResolution(false, gen);
    },
    onBreachComplete: () => {
      void finalizeBreachResult();
    },
    onBattleLost: () => {
      void handleBattleEscaped();
    }
  });

  function getActiveLocation() {
    const list = fishingData?.locations || [];
    return list.find((l) => l.id === selectedLocationId) || list[0] || null;
  }

  function getActiveRod() {
    const list = fishingData?.rods || [];
    return list.find((r) => r.id === selectedRodId) || list[0] || null;
  }

  function syncPhysicsLoadout() {
    physics.configureLoadout({
      location: getActiveLocation(),
      rod: getActiveRod()
    });
  }

  function clearTimers() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (redirectTimeoutId) {
      clearTimeout(redirectTimeoutId);
      redirectTimeoutId = null;
    }
  }

  function startRafLoop() {
    if (disposed || rafId || (typeof document !== "undefined" && document.hidden)) return;
    lastFrameTs = performance.now();
    rafId = requestAnimationFrame(stepAnimation);
  }

  function stopRafLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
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

  function handlePressDown() {
    if (disposed || uiMode !== "stage" || !fishingData?.activeSession) return;
    audio.ensureCtx();
    const ph = physics.state.phase;
    if (ph === "idle" || ph === "result") {
      lastResult = null;
      castGeneration += 1;
      pendingCatchPromise = null;
      resolvingLoss = false;
      if (physics.beginCastCharge()) {
        syncActionBarUi();
      }
    } else if (ph === "strike" || ph === "reeling") {
      physics.setHoldingReel(true);
      syncActionBarUi();
    }
  }

  function handlePressUp() {
    if (disposed) return;
    const ph = physics.state.phase;
    if (ph === "charging") {
      physics.releaseCast();
      syncActionBarUi();
    }
    if (physics.state.holdingReel) {
      physics.setHoldingReel(false);
    }
  }

  function attachInputHandlers() {
    detachInputHandlers();

    keyDownBound = (e) => {
      if (disposed || uiMode !== "stage") return;
      if (e.code === "Space" || e.code === "ArrowUp") {
        const tag = (document.activeElement?.tagName || "").toUpperCase();
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        e.preventDefault();
        if (e.repeat) return;
        handlePressDown();
      }
    };

    keyUpBound = (e) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        handlePressUp();
      }
    };

    pointerUpBound = () => {
      handlePressUp();
    };

    visibilityBound = () => {
      const hidden = Boolean(document.hidden);
      audio.setPageHidden(hidden);
      if (hidden) {
        physics.setHoldingReel(false);
        stopRafLoop();
      } else if (!disposed) {
        if (fishingData?.activeSession && uiMode === "stage") {
          const rem = sessionExpiresAtClientMs - Date.now();
          if (rem <= 0) {
            void handleSessionExpired();
            return;
          }
        }
        startRafLoop();
      }
    };

    window.addEventListener("keydown", keyDownBound);
    window.addEventListener("keyup", keyUpBound);
    window.addEventListener("pointerup", pointerUpBound);
    window.addEventListener("pointercancel", pointerUpBound);
    document.addEventListener("visibilitychange", visibilityBound);
  }

  function detachInputHandlers() {
    if (keyDownBound) window.removeEventListener("keydown", keyDownBound);
    if (keyUpBound) window.removeEventListener("keyup", keyUpBound);
    if (pointerUpBound) {
      window.removeEventListener("pointerup", pointerUpBound);
      window.removeEventListener("pointercancel", pointerUpBound);
    }
    if (visibilityBound) {
      document.removeEventListener("visibilitychange", visibilityBound);
    }
    keyDownBound = null;
    keyUpBound = null;
    pointerUpBound = null;
    visibilityBound = null;
    physics.setHoldingReel(false);
  }

  async function requestServerBite() {
    if (disposed || !fishingData?.activeSession || uiMode !== "stage") return;
    const myGen = castGeneration;
    const res = await apiJson("/api/fishing/bite", {});
    if (disposed || myGen !== castGeneration) return;
    if (!res.ok || !res.data?.ok) {
      if (res.data?.expired) {
        await handleSessionExpired();
        return;
      }
      physics.resetToIdle();
      syncActionBarUi();
      return;
    }
    sessionExpiresAtClientMs = Date.now() + Number(res.data.remainingMs || 0);
    physics.setPendingBite(res.data.bite);
  }

  async function submitCatchResolution(escaped, gen) {
    const res = await apiJson("/api/fishing/catch", { escaped });
    if (disposed || gen !== castGeneration) return null;
    if (!res.ok || !res.data?.ok) {
      if (res.data?.expired) {
        await handleSessionExpired();
        return null;
      }
      return { error: true };
    }
    if (typeof res.data.remainingMs === "number") {
      sessionExpiresAtClientMs = Date.now() + res.data.remainingMs;
    }
    return res.data;
  }

  async function finalizeBreachResult() {
    const myGen = castGeneration;
    const data = pendingCatchPromise ? await pendingCatchPromise : null;
    pendingCatchPromise = null;
    if (disposed || myGen !== castGeneration || uiMode === "expired") return;

    if (!data || data.error) {
      physics.resetToIdle();
      syncActionBarUi();
      return;
    }

    if (data.escaped) {
      audio.playEscape();
      lastResult = { escaped: true };
    } else {
      fishingData.fishDisplay = data.fishDisplay;
      if (fishingData.activeSession) {
        fishingData.activeSession.catchesCount = data.catchesCount;
      }
      audio.playCatchFanfare(data.caught?.rarity || "common");
      lastResult = {
        escaped: false,
        fish: data.caught,
        isNewSpecies: data.isNewSpecies,
        isNewRecord: data.isNewRecord
      };
      updateStageHudCounters();
    }

    physics.enterResultPhase(lastResult);
    syncActionBarUi();

    if (sessionExpiresAtClientMs - Date.now() <= 0) {
      await handleSessionExpired();
    }
  }

  async function handleBattleEscaped() {
    if (resolvingLoss) return;
    resolvingLoss = true;
    const myGen = castGeneration;
    const data = await submitCatchResolution(true, myGen);
    resolvingLoss = false;
    if (disposed || myGen !== castGeneration || uiMode === "expired") return;

    audio.playEscape();
    lastResult = { escaped: true };
    physics.enterResultPhase(lastResult);
    syncActionBarUi();

    if (data && sessionExpiresAtClientMs - Date.now() <= 0) {
      await handleSessionExpired();
    }
  }

  async function refreshState() {
    const res = await apiJson("/api/fishing");
    if (!res.ok || !res.data?.ok) {
      onNotify?.(res.data?.error || "Could not load Fishing Zone.");
      return;
    }
    fishingData = res.data;
    renderer.preloadCatalogSprites(fishingData);

    const ownedRods = fishingData.ownedRodIds || [];
    if (fishingData.activeSession) {
      selectedLocationId = fishingData.activeSession.locationId;
      selectedRodId = fishingData.activeSession.rodId;
      sessionExpiresAtClientMs = Date.now() + Number(fishingData.activeSession.remainingMs || 0);
      uiMode = "stage";
      syncPhysicsLoadout();
      if (fishingData.activeSession.pendingBite && physics.state.phase === "idle") {
        physics.setPendingBite(fishingData.activeSession.pendingBite);
        physics.beginReelingBattle();
      }
      void audio.startSessionAudio(getActiveLocation()?.biome);
    } else {
      sessionExpiresAtClientMs = 0;
      uiMode = "lobby";
      stageMountedKey = "";
      audio.stopSessionAudio({ forceStop: true });
      if (ownedRods.length > 0 && !ownedRods.includes(selectedRodId)) {
        selectedRodId = ownedRods[ownedRods.length - 1];
      }
      physics.resetToIdle();
    }
    render();
  }

  async function buyRodInline(rodId) {
    audio.ensureCtx();
    const res = await apiJson("/api/shop/buy", { itemId: rodId });
    if (!res.ok || !res.data?.ok) {
      onNotify?.(res.data?.error || "Not enough coins yet!");
      return;
    }
    audio.playCatchFanfare("rare");
    if (typeof res.data.points === "number") onPointsChanged?.(res.data.points);
    if (Array.isArray(res.data.ownedIds)) onInventoryChanged?.(res.data.ownedIds, res.data.equipped);
    selectedRodId = rodId;
    await refreshState();
    onNotify?.(`Bought and selected "${res.data.purchased?.name || rodId}"!`);
  }

  async function enterFishingSession() {
    audio.ensureCtx();
    const ownedRods = fishingData?.ownedRodIds || [];
    if (ownedRods.length === 0) {
      onNotify?.("Buy at least 1 Fishing Rod (Tier 1 costs 40 coins) first!");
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
    renderer.preloadCatalogSprites(fishingData);
    if (typeof res.data.points === "number") onPointsChanged?.(res.data.points);
    selectedLocationId = fishingData.activeSession.locationId;
    selectedRodId = fishingData.activeSession.rodId;
    sessionExpiresAtClientMs = Date.now() + Number(fishingData.activeSession.remainingMs || 0);

    uiMode = "stage";
    stageMountedKey = "";
    lastResult = null;
    castGeneration += 1;
    syncPhysicsLoadout();
    physics.resetToIdle();

    void audio.startSessionAudio(getActiveLocation()?.biome);
    render();
    startRafLoop();

    if (res.data.chargedCoins > 0) {
      const fee = fishingData?.config?.admissionCoins ?? 40;
      onNotify?.(`Admission active (${fee} Coins) - 01:30 expedition started across 5 spots!`);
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

    castGeneration += 1;
    pendingCatchPromise = null;
    lastResult = null;
    physics.resetToIdle();

    const res = await apiJson("/api/fishing/loadout", { locationId, rodId });
    if (!res.ok || !res.data?.ok) {
      if (res.data?.expired) {
        await handleSessionExpired();
        return;
      }
      onNotify?.(res.data?.error || "Could not switch loadout.");
      return;
    }

    fishingData = res.data;
    renderer.preloadCatalogSprites(fishingData);
    selectedLocationId = fishingData.activeSession.locationId;
    selectedRodId = fishingData.activeSession.rodId;
    sessionExpiresAtClientMs = Date.now() + Number(fishingData.activeSession.remainingMs || 0);

    const loc = getActiveLocation();
    syncPhysicsLoadout();
    renderer.invalidateStaticCache();
    audio.setBiome(loc?.biome);
    audio.playWindup();

    stageMountedKey = "";
    render();
  }

  async function handleSessionExpired() {
    if (uiMode === "expired") return;
    uiMode = "expired";
    stageMountedKey = "";
    castGeneration += 1;
    pendingCatchPromise = null;
    physics.setHoldingReel(false);
    clearTimers();
    audio.stopSessionAudio({ forceStop: true });
    audio.playTimesUp();

    const finRes = await apiJson("/api/fishing/finish", {});
    const finalDisplay = finRes.data?.fishDisplay || fishingData?.fishDisplay;
    if (finRes.data?.fishDisplay && fishingData) {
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

  function updateStageHudCounters() {
    if (!container || !fishingData) return;
    const fishDisplay = fishingData.fishDisplay || { uniqueCount: 0, totalSpecies: 70, byLocation: {} };
    const catchesEl = container.querySelector("#fishSessionCatchesVal");
    if (catchesEl) {
      catchesEl.textContent = String(fishingData.activeSession?.catchesCount || 0);
    }
    const dexEl = container.querySelector("#fishDexCountVal");
    if (dexEl) {
      dexEl.textContent = `${fishDisplay.uniqueCount} / ${fishDisplay.totalSpecies || 70}`;
    }
    container.querySelectorAll("[data-switch-loc]").forEach((btn) => {
      const locId = btn.dataset.switchLoc;
      const locObj = (fishingData.locations || []).find((l) => l.id === locId);
      if (locObj) {
        const cnt = fishDisplay.byLocation?.[locId]?.caughtUnique || 0;
        btn.textContent = `${locObj.name} (${cnt}/14)`;
      }
    });
  }

  function syncActionBarUi() {
    if (!container || uiMode !== "stage") return;
    const ph = physics.state.phase;
    if (ph === lastActionPhase) return;
    lastActionPhase = ph;

    const btn = container.querySelector("#fishActionBtn");
    if (!btn) return;
    const locName = (getActiveLocation()?.name || "WATER").toUpperCase();

    if (ph === "idle") {
      btn.disabled = false;
      btn.className = "btn-green fishing-primary-btn";
      btn.textContent = `HOLD OR TAP TO CAST INTO ${locName} [SPACE]`;
    } else if (ph === "charging") {
      btn.disabled = false;
      btn.className = "btn-gold fishing-primary-btn";
      btn.textContent = "AIMING TRAJECTORY... RELEASE TO WHIP CAST!";
    } else if (ph === "auto_windup" || ph === "whip" || ph === "flying") {
      btn.disabled = true;
      btn.className = "btn-ghost fishing-primary-btn";
      btn.textContent = "CASTING LINE...";
    } else if (ph === "waiting" || ph === "approach" || ph === "nibble" || ph === "dip") {
      btn.disabled = true;
      btn.className = "btn-ghost fishing-primary-btn";
      btn.textContent =
        ph === "nibble" || ph === "dip"
          ? "SOMETHING IS TESTING THE FLOAT... GET READY!"
          : "WATCHING FLOAT ON THE WAVES...";
    } else if (ph === "strike" || ph === "reeling") {
      btn.disabled = false;
      btn.className = "btn-gold fishing-reel-hold-btn";
      btn.textContent = "HOLD TO REEL IN! (SPACE / TOUCH)";
    } else if (ph === "breaching") {
      btn.disabled = true;
      btn.className = "btn-gold fishing-primary-btn";
      btn.textContent = "LANDING TROPHY CATCH...";
    } else if (ph === "result") {
      btn.disabled = false;
      btn.className = "btn-green fishing-primary-btn";
      btn.textContent = "CAST LINE AGAIN [SPACE]";
    }
  }

  function stepAnimation(ts) {
    rafId = null;
    if (disposed || (typeof document !== "undefined" && document.hidden)) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - (lastFrameTs || ts)) / 1000));
    lastFrameTs = ts;

    if (fishingData?.activeSession && uiMode === "stage") {
      const rem = sessionExpiresAtClientMs - Date.now();
      const timerBadge = container.querySelector("#fishTimerBadge");
      const timerText = container.querySelector("#fishTimerText");
      if (timerText) {
        timerText.textContent = formatTimerMs(rem);
      }
      if (timerBadge) {
        timerBadge.classList.toggle("urgent", rem <= 15000);
      }
      if (rem <= 0) {
        void handleSessionExpired();
        return;
      }

      const prevPhase = physics.state.phase;
      const world = physics.step(dt);
      if (world.phase !== prevPhase) {
        syncActionBarUi();
      }

      const cvs = container.querySelector("#fishingStageCanvas");
      if (cvs) {
        renderer.renderStageFrame({
          canvas: cvs,
          world,
          waveMesh: physics.waveMesh,
          location: getActiveLocation(),
          rod: getActiveRod(),
          fishCatalog: fishingData.fishCatalog,
          lastResult,
          dt
        });
      }
    }

    startRafLoop();
  }

  function hydratePixelIcons() {
    if (!container) return;
    container.querySelectorAll("canvas[data-fish-icon]").forEach((cvs) => {
      paintFishingPixelIcon(cvs, cvs.dataset.fishIcon);
    });
  }

  function render() {
    if (!container || !fishingData) return;

    const session = fishingData.activeSession;
    const locations = fishingData.locations || [];
    const rods = fishingData.rods || [];
    const ownedRods = new Set(fishingData.ownedRodIds || []);
    const fishDisplay = fishingData.fishDisplay || {
      uniqueCount: 0,
      totalSpecies: 70,
      byLocation: {},
      catches: []
    };
    const coins = getHudPoints?.() ?? 0;

    // ---------------------------------------------------------
    // MODE 1: EXPIRED / REDIRECTING TO PROFILE
    // ---------------------------------------------------------
    if (uiMode === "expired") {
      container.innerHTML = `
        <div class="fishing-expired-card">
          <div class="fishing-expired-icon">
            <canvas width="16" height="16" data-fish-icon="clock" class="fishing-pixel-icon-lg" aria-hidden="true"></canvas>
          </div>
          <h2 class="display-font">1.5 MINUTES UP! TIME IS OVER!</h2>
          <p>Returning to your Profile Page to showcase your <strong>Fish Display (${fishDisplay.uniqueCount} / 70 Species)</strong>...</p>
          <div class="fishing-expired-bar"><span></span></div>
        </div>
      `;
      hydratePixelIcons();
      return;
    }

    // ---------------------------------------------------------
    // MODE 2: LOBBY (CHOOSE LOCATION + 3 MEGA STORE RODS + 40 COIN PASS)
    // ---------------------------------------------------------
    if (!session) {
      uiMode = "lobby";
      stageMountedKey = "";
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
              <span class="pill-cyan">HARBOUR &amp; CREEK EXPEDITION</span>
              <h2 class="display-font" style="margin:6px 0 4px;">FISHING ZONE &middot; 70 EXCLUSIVE SPECIES</h2>
              <p class="fishing-hero-sub">Pay <strong>${admissionCoins} Coins per 1.5-minute admission</strong>. Fish across <strong>5 living 32-bit locations</strong> using <strong>3 Tiered Mega Store Rods</strong>! Every catch is saved forever to your Profile Fish Display.</p>
            </div>
            <div class="fishing-hero-cta">
              <div class="fishing-dex-pill">
                <canvas width="16" height="16" data-fish-icon="fish" class="fishing-inline-icon" aria-hidden="true"></canvas>
                <span>Fish Display: <strong>${fishDisplay.uniqueCount} / ${fishDisplay.totalSpecies}</strong> Species</span>
              </div>
              <button type="button" id="fishEnterBtn" class="btn-gold fishing-enter-btn" ${canEnter ? "" : "disabled"}>
                ${hasAnyRod ? `Pay ${admissionCoins} Coins &amp; Fish (01:30)` : "Buy a Rod First to Enter"}
              </button>
              ${coins < admissionCoins && hasAnyRod ? `<div class="fishing-warn-note">Need ${admissionCoins - coins} more coins for admission! Play English quests to earn coins.</div>` : ""}
            </div>
          </div>

          <div class="fishing-lobby-grid">
            <div class="panel-box fishing-panel">
              <div class="fishing-panel-head">
                <h3 class="display-font">1. CHOOSE LOCATION (5 EXCLUSIVE BIOMES)</h3>
                <span class="tag">${locations.length} Spots &middot; 14 Fish Each</span>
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
                        <div class="fishing-loc-sub">${esc(loc.badge)} &middot; ${cnt}/14 Caught</div>
                      </div>
                    </button>
                  `;
                  })
                  .join("")}
              </div>

              <div class="fishing-preview-dex">
                <div class="fishing-preview-head">
                  <strong>${esc(previewLoc?.name)} &mdash; Exclusive Species (${locCaught}/14 Caught)</strong>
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
                <button type="button" id="fishGoShopRodsBtn" class="btn-ghost mini-btn">Open Mega Store</button>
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
                            <span>Zone +${r.zoneBonus}%</span>
                            <span>Luck x${r.luckMultiplier}</span>
                            <span>${Math.round(r.speedControl * 100)}% Thrash</span>
                          </div>
                        </div>
                      </div>
                      <div class="fishing-rod-actions">
                        ${
                          owned
                            ? `<button type="button" class="${active ? "btn-green" : "btn-ghost"} mini-btn" data-select-rod="${esc(r.id)}">${active ? "EQUIPPED FOR FISHING" : "Select This Rod"}</button>`
                            : `<button type="button" class="btn-gold mini-btn" data-buy-rod="${esc(r.id)}" ${coins < r.price ? "disabled" : ""}>Buy Tier ${r.rodTier} &middot; ${r.price} Coins</button>`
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

      hydratePixelIcons();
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
    // MODE 3: ACTIVE 1.5-MINUTE FISHING STAGE (PERSISTENT CANVAS DOM)
    // ---------------------------------------------------------
    uiMode = "stage";
    const curLoc = getActiveLocation();
    const curRod = getActiveRod();
    const remMs = Math.max(0, sessionExpiresAtClientMs - Date.now());
    const muted = audio.isMuted();
    const nextStageKey = `${curLoc?.id}:${curRod?.id}:${muted ? "m1" : "m0"}`;

    if (stageMountedKey === nextStageKey && container.querySelector("#fishingStageCanvas")) {
      updateStageHudCounters();
      syncActionBarUi();
      return;
    }
    stageMountedKey = nextStageKey;
    lastActionPhase = "";

    container.innerHTML = `
      <div class="fishing-stage-shell">
        <div class="fishing-hud-bar">
          <div class="fishing-hud-left">
            <div id="fishTimerBadge" class="fishing-timer-pill${remMs <= 15000 ? " urgent" : ""}">
              <canvas width="16" height="16" data-fish-icon="clock" class="fishing-inline-icon" aria-hidden="true"></canvas>
              <span id="fishTimerText">${formatTimerMs(remMs)}</span>
            </div>
            <div class="fishing-stat-chip">Spot: <strong>${esc(curLoc?.name)}</strong></div>
            <div class="fishing-stat-chip">Rod: <strong>${esc(curRod?.name)}</strong> (T${curRod?.rodTier})</div>
            <div class="fishing-stat-chip">Catches: <strong id="fishSessionCatchesVal">${session.catchesCount || 0}</strong></div>
            <div class="fishing-stat-chip">Dex: <strong id="fishDexCountVal">${fishDisplay.uniqueCount} / 70</strong></div>
          </div>
          <div class="fishing-hud-right">
            <button type="button" id="fishSoundToggleBtn" class="btn-ghost mini-btn fishing-icon-btn">
              <canvas width="16" height="16" data-fish-icon="${muted ? "sound_off" : "sound_on"}" class="fishing-inline-icon" aria-hidden="true"></canvas>
              <span>${muted ? "Audio Muted" : "Harbour Audio"}</span>
            </button>
            <button type="button" id="fishFinishEarlyBtn" class="btn-ghost mini-btn" title="End session and view your Profile Fish Display">Profile Display</button>
          </div>
        </div>

        <div class="fishing-viewport-wrap">
          <canvas id="fishingStageCanvas" width="480" height="240" class="fishing-stage-canvas"></canvas>
        </div>

        <div class="fishing-controls-bar">
          <button type="button" id="fishActionBtn" class="btn-green fishing-primary-btn">HOLD OR TAP TO CAST</button>
        </div>

        <div class="fishing-switcher-row">
          <div class="fishing-switch-group">
            <span class="fishing-switch-label">Switch Location:</span>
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
            <span class="fishing-switch-label">Switch Owned Rod:</span>
            <div class="fishing-switch-pills">
              ${rods
                .map((r) => {
                  const owned = ownedRods.has(r.id);
                  return `
                  <button type="button" class="tab track-tab${r.id === selectedRodId ? " active" : ""}" data-switch-rod="${esc(r.id)}" ${owned ? "" : "disabled title='Buy in Mega Store first'"}>
                    T${r.rodTier}: ${esc(r.name)}${owned ? "" : " [LOCKED]"}
                  </button>
                `;
                })
                .join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    hydratePixelIcons();
    syncActionBarUi();

    const actionBtn = container.querySelector("#fishActionBtn");
    const cvs = container.querySelector("#fishingStageCanvas");

    if (actionBtn) {
      actionBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        handlePressDown();
      });
    }

    if (cvs) {
      cvs.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (physics.state.phase === "result") {
          const rect = cvs.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const nx = (e.clientX - rect.left) / rect.width;
            const ny = (e.clientY - rect.top) / rect.height;
            // Allow tapping anywhere on the canvas or directly on the Canvas button to cast again
            renderer.hitTestResultAction(nx, ny);
          }
        }
        handlePressDown();
      });
    }

    container.querySelector("#fishSoundToggleBtn")?.addEventListener("click", () => {
      audio.toggleLocalMute();
      stageMountedKey = "";
      render();
    });

    container.querySelector("#fishFinishEarlyBtn")?.addEventListener("click", async () => {
      await handleSessionExpired();
    });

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
      lastResult = null;
      stageMountedKey = "";
      attachInputHandlers();
      await refreshState();
      startRafLoop();
    },
    unmount() {
      disposed = true;
      stageMountedKey = "";
      clearTimers();
      detachInputHandlers();
      audio.stopSessionAudio({ forceStop: true });
    },
    getFishDisplay() {
      return fishingData?.fishDisplay || null;
    }
  };
}
