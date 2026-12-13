/**
 * Interactive Class Pet Sanctuary Frontend Controller (funenggames.uk)
 * --------------------------------------------------------------------
 * Strict visual & iPad 60 FPS discipline:
 * - Zero Unicode emojis and zero SVG elements anywhere in HTML/CSS/JS
 * - 960x540 (2x Retina 16:9) 32-bit HD-2D living habitat panoramas + offscreen static caching
 * - 6-pose 32-bit volumetric Blinn-Phong sprite sheets + harmonic spring-damper physics
 * - Anatomically socketed 32-bit costumes (flapping Rayquaza wings, Mach-diamond jetpack,
 *   glint-swept aviator shades, HK Red Minibus SHEK LEI plaque)
 * - Multi-layered procedural Web Audio SFX & habitat ambient soundscape (class-pet-audio.js)
 * - Crisp 16x16 32-bit pixel-art <canvas> HUD badges (class-pet-renderer.js)
 */

import { renderMiniAvatar } from "./sprites-student.js";
import { createClassPetAudioEngine } from "./class-pet-audio.js?v=4";
import {
  STAGE_W,
  STAGE_H,
  createClassPetStageRenderer,
  paintAllPetIconsIn
} from "./class-pet-renderer.js?v=5";

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Strips any historical Unicode pictographs/emojis stored in legacy DB rows
function stripLegacyEmojis(str) {
  return String(str ?? "")
    .replace(/[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function iconTag(kind, size = 16, extraClass = "") {
  const cls = extraClass ? `pet-pixel-icon ${extraClass}` : "pet-pixel-icon";
  return `<canvas width="${size}" height="${size}" data-pet-icon="${esc(kind)}" class="${cls}" aria-hidden="true"></canvas>`;
}

function moodIconKind(mood) {
  if (mood?.icon) return mood.icon;
  if (mood?.id === "ecstatic") return "sparkle";
  if (mood?.id === "hungry") return "hunger";
  if (mood?.id === "sleepy") return "energy";
  if (mood?.id === "lonely") return "lonely";
  return "happiness";
}

function logIconKind(itemId) {
  switch (itemId) {
    case "weekly_crown":
      return "crown";
    case "piggy_donate":
    case "admin_piggy":
      return "piggy";
    case "unlock":
      return "trophy";
    case "admin_xp":
      return "star";
    case "admin_reset":
      return "reset";
    case "equip":
      return "costume";
    case "pet_water":
    case "bubble_tea":
      return "energy";
    case "pet_pat":
      return "happiness";
    case "rubber_chicken":
      return "lonely";
    case "golden_apple":
      return "sparkle";
    case "siu_mai":
      return "hunger";
    default:
      return "paw";
  }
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
    .pet-main-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) clamp(230px, 21vw, 276px);
      gap: 14px;
      align-items: start;
    }
    .pet-left-col, .pet-right-col { min-width: 0; }
    .pet-shell button, .pet-shell a, .pet-shell input { touch-action: manipulation; }
    .pet-pixel-icon {
      display: inline-block; vertical-align: -3px; flex-shrink: 0;
      image-rendering: pixelated; image-rendering: crisp-edges;
    }
    .pet-inline-badge {
      display: inline-flex; align-items: center; gap: 6px;
    }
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
      background: rgba(15, 23, 42, 0.88); border: 1.5px solid rgba(56, 189, 248, 0.55);
      color: #e0f2fe; font-size: 12.5px; font-weight: 700;
    }
    .pet-dialogue-box {
      margin-top: 10px; padding: 10px 14px; border-radius: 10px;
      background: linear-gradient(135deg, rgba(15, 23, 42, 0.94), rgba(30, 41, 59, 0.9));
      border: 1.5px solid rgba(250, 204, 21, 0.55);
      color: #fef9c3; font-size: 13px; font-weight: 700;
      display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
    }
    .pet-dialogue-link {
      padding: 6px 12px; border-radius: 8px; text-decoration: none; font-size: 12px; font-weight: 800;
      background: linear-gradient(180deg, #38bdf8, #0284c7); color: #020617; white-space: nowrap;
    }
    .pet-piggy-box {
      background: rgba(15, 23, 42, 0.78); border: 1.5px solid rgba(244, 114, 182, 0.48);
      border-radius: 12px; padding: 12px; margin-bottom: 12px;
    }
    .pet-piggy-controls { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 8px; }
    .pet-piggy-input {
      width: 92px; padding: 6px 8px; border-radius: 8px; border: 1px solid #475569;
      background: #0f172a; color: #f8fafc; font-weight: 800; font-size: 13px;
    }
    .pet-right-col .panel-box {
      padding: 10px 12px;
      margin-bottom: 0 !important;
    }
    .pet-rival-card {
      background: linear-gradient(145deg, rgba(30,27,75,0.9), rgba(15,23,42,0.94));
      border: 1.5px solid rgba(244, 63, 94, 0.55); border-radius: 14px; padding: 10px 12px; margin-bottom: 0;
    }
    .pet-rival-row { display: flex; align-items: center; gap: 10px; margin-top: 7px; }
    .pet-rival-thumb {
      width: 48px; height: 48px; flex: 0 0 48px; border-radius: 10px; border: 1.5px solid #475569;
      background: radial-gradient(circle at 50% 40%, #1e293b, #020617);
      object-fit: contain; image-rendering: auto; padding: 3px;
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
      background: rgba(15,23,42,0.82); border: 1px solid #334155; border-radius: 10px;
      padding: 7px 4px; text-align: center; font-size: 10.5px; color: #94a3b8;
      transition: transform 0.16s ease, border-color 0.16s ease;
    }
    .pet-stage-pip.reached { border-color: #38bdf8; color: #e0f2fe; }
    .pet-stage-pip.current {
      border-color: #facc15; background: linear-gradient(180deg, rgba(250,204,21,0.18), rgba(15,23,42,0.9));
      color: #fef08a; font-weight: 800; box-shadow: 0 0 14px rgba(250,204,21,0.18);
    }
    .pet-stage-pip.secret {
      border-color: rgba(99, 102, 241, 0.35);
      background: linear-gradient(180deg, rgba(30, 27, 75, 0.55), rgba(15, 23, 42, 0.88));
      color: #a5b4fc;
    }
    .pet-stage-pip.secret img { opacity: 0.9; }
    .pet-stage-pip img {
      width: 42px; height: 42px; object-fit: contain; image-rendering: auto;
      filter: drop-shadow(0 3px 6px rgba(2,6,23,0.6)); display: block; margin: 0 auto 3px;
    }
    .pet-cosmetic-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(185px, 1fr)); gap: 10px; }
    .pet-cosmetic-card {
      background: rgba(15,23,42,0.82); border: 1.5px solid #334155; border-radius: 12px; padding: 10px;
      display: flex; flex-direction: column; gap: 6px;
    }
    .pet-cosmetic-card.unlocked { border-color: rgba(74, 222, 128, 0.55); }
    .pet-cosmetic-card.equipped { border-color: #facc15; box-shadow: 0 0 14px rgba(250,204,21,0.25); }
    .pet-cosmetic-preview {
      width: 100%; height: 84px; object-fit: cover; border-radius: 8px; image-rendering: auto;
      background: radial-gradient(circle at 50% 45%, #1e293b, #020617);
      border: 1px solid rgba(148, 163, 184, 0.2);
    }
    .pet-cosmetic-preview.contain { object-fit: contain; padding: 6px; }
    .pet-item-title { font-size: 13px; font-weight: 900; color: #f8fafc; }
    .pet-item-meta {
      font-size: 11px; font-weight: 800; color: #7dd3fc;
      display: flex; align-items: center; gap: 5px; flex-wrap: wrap;
    }
    .pet-feed-list {
      display: flex; flex-direction: column; gap: 6px; max-height: 360px; overflow-y: auto;
    }
    .pet-feed-row {
      display: flex; align-items: center; gap: 6px; padding: 6px 8px;
      border-radius: 9px; background: rgba(15, 23, 42, 0.82);
      border: 1px solid rgba(148, 163, 184, 0.18); font-size: 11.5px;
    }
    .pet-right-col .pet-leader-row {
      padding: 6px 8px; font-size: 11.5px; gap: 6px;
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
    @media (max-width: 920px) {
      .pet-main-grid { grid-template-columns: 1fr; }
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

  let reactionUntilMs = 0;
  let reactionKind = null; // "eat" | "drink" | "play" | "pet" | "tap" | "evolve" | "donate"
  let activeAction = null; // { mode, itemId, itemImg, startedMs, durationMs }
  let speechCycleIdx = 0;
  let activeDialogue = null; // { icon, text, gameFolder?, gameLabel? }

  const audio = createClassPetAudioEngine();
  const stageRenderer = createClassPetStageRenderer({
    onFireworkBurst(pan) {
      audio.sfx.fireworkBurst(pan);
    }
  });

  function buildNextCurriculumDialogue() {
    if (!petData?.pet) return null;
    const pet = petData.pet;
    const vitals = pet.vitals || {};
    const cur = petData.curriculum || { dailyQuests: [], tips: [] };
    const pool = [];

    if (vitals.hunger < 40) {
      pool.push({ icon: "hunger", text: `My hunger is at ${vitals.hunger}%! Feed me a Siu Mai on a Stick!` });
    }
    if (vitals.energy < 40) {
      pool.push({ icon: "energy", text: `My energy is at ${vitals.energy}%! Treat me to a Bubble Tea Turbo Boost!` });
    }
    if (vitals.happiness < 40) {
      pool.push({ icon: "lonely", text: `My happiness is at ${vitals.happiness}%! Play with the Screaming Rubber Chicken!` });
    }

    for (const q of cur.dailyQuests || []) {
      pool.push({ icon: "energy", text: stripLegacyEmojis(q.line), gameFolder: q.game, gameLabel: q.label });
    }
    for (const tip of cur.tips || []) {
      pool.push({ icon: "book", text: stripLegacyEmojis(tip) });
    }

    if (!pool.length) {
      return { icon: "sparkle", text: `Hi Class ${pet.className}! Let's earn coins and evolve together!` };
    }
    const chosen = pool[speechCycleIdx % pool.length];
    speechCycleIdx += 1;
    return chosen;
  }

  function triggerTapInteraction(evt) {
    if (!petData?.pet) return;
    audio.unlockFromGesture();
    const cvs = evt?.currentTarget;
    if (cvs && typeof evt?.clientX === "number") {
      const rect = cvs.getBoundingClientRect();
      if (rect.width > 0) {
        stageRenderer.setPointerFocus((evt.clientX - rect.left) / rect.width);
      }
    }
    const stageNum = petData.pet.stage?.stage || 2;
    audio.sfx.tap(stageNum);
    stageRenderer.impulseHop(-155, -0.17);
    reactionKind = "tap";
    reactionUntilMs = Date.now() + 950;
    activeDialogue = buildNextCurriculumDialogue();
    stageRenderer.spawnParticles("sparkle", 16, STAGE_W * 0.5, 146);
    updateDialogueDom();
  }

  function updateDialogueDom() {
    const box = container?.querySelector("#petDialogueBox");
    if (!box || !activeDialogue) return;
    box.innerHTML = `
      <span class="pet-inline-badge">${iconTag(activeDialogue.icon || "speech", 16)} <span>${esc(stripLegacyEmojis(activeDialogue.text))}</span></span>
      ${
        activeDialogue.gameFolder
          ? `<a class="pet-dialogue-link" href="/${esc(activeDialogue.gameFolder)}/">Play ${esc(activeDialogue.gameLabel || activeDialogue.gameFolder)} &rarr;</a>`
          : ""
      }
    `;
    paintAllPetIconsIn(box);
  }

  async function fetchState() {
    const q = selectedClass ? `?class=${encodeURIComponent(selectedClass)}` : "";
    const res = await fetch(`/api/pet${q}`, { credentials: "same-origin", cache: "no-store" });
    const data = await res.json();
    if (res.ok && data.ok) {
      petData = data;
      selectedClass = data.className;
      if (data.pet) {
        audio.setHabitat(data.pet.equippedHabitat, data.pet.isSoggy);
        // Preload active 6-pose sprite sheet & habitat for instant zero-flash frame 1
        stageRenderer.loadImg(data.pet.stage?.spriteSheet);
      }
      if (!activeDialogue) {
        activeDialogue = buildNextCurriculumDialogue();
      }
      render();
    }
  }

  async function doCare(itemId) {
    if (busy || !petData) return;
    audio.unlockFromGesture();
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
        onNotify?.(stripLegacyEmojis(data.error || "Could not complete care action."));
        return;
      }
      petData = data;
      audio.setHabitat(data.pet?.equippedHabitat, data.pet?.isSoggy);
      if (typeof data.points === "number") onPointsChanged?.(data.points);
      const item = data.item;
      const mode = item?.animMode || (item?.id === "pet_pat" ? "pet" : "eat");
      const now = Date.now();
      activeAction = {
        mode,
        itemId: item?.id,
        itemImg: mode === "pet" ? "/hub/assets/pet/pet_hand.png?v=4" : item?.image || null,
        startedMs: now,
        durationMs: mode === "pet" ? 1950 : 2150
      };
      reactionKind = data.evolved ? "evolve" : mode;
      reactionUntilMs = now + (data.evolved ? 2900 : 2250);
      if (data.evolved) {
        audio.sfx.evolve();
        stageRenderer.impulseHop(-210, -0.22);
        stageRenderer.spawnRing(STAGE_W * 0.5, 156, 128, "#fde047", 0.45, 0.95, 3);
        stageRenderer.spawnRing(STAGE_W * 0.5, 156, 94, "#38bdf8", 0.45, 0.75, 2.5);
        stageRenderer.spawnParticles("sparkle", 44, STAGE_W * 0.5, 140);
        activeDialogue = {
          icon: "sparkle",
          text: `EVOLUTION! ${data.pet.petName} evolved into ${data.pet.stage.title}!`
        };
        onNotify?.(`${data.pet.petName} evolved into Lv.${data.pet.stage.stage} ${data.pet.stage.title}!`);
      } else {
        const sfxFn = audio.sfx[item?.sfx] || audio.sfx.eat;
        sfxFn();
        if (item?.id === "golden_apple") {
          stageRenderer.impulseHop(-180, -0.2);
          stageRenderer.spawnRing(STAGE_W * 0.5, 162, 112, "#fde047", 0.42, 0.85, 2.8);
          stageRenderer.spawnParticles("gold", 34, STAGE_W * 0.5, 144);
        } else {
          if (mode === "play") stageRenderer.impulseHop(-170, -0.18);
          stageRenderer.spawnParticles(item?.particle || "heart", 24, STAGE_W * 0.5, 146);
        }
        activeDialogue = {
          icon: logIconKind(item?.id),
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
    audio.unlockFromGesture();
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
        onNotify?.(stripLegacyEmojis(data.error || "Donation failed."));
        return;
      }
      petData = data;
      if (typeof data.points === "number") onPointsChanged?.(data.points);
      reactionKind = "donate";
      reactionUntilMs = Date.now() + 1850;
      stageRenderer.impulseHop(-145, -0.15);
      stageRenderer.spawnParticles("gold", 28, STAGE_W * 0.5, 144);
      if (data.newlyUnlocked?.length) {
        audio.sfx.unlock();
        stageRenderer.spawnRing(STAGE_W * 0.5, 160, 118, "#f472b6", 0.4, 0.9, 2.6);
        const names = data.newlyUnlocked.map((u) => u.name).join(", ");
        activeDialogue = {
          icon: "trophy",
          text: `CLASS UNLOCK! Piggy Bank reached ${data.pet.piggyBank} coins — Unlocked ${names}!`
        };
        onNotify?.(`Unlocked ${names} for Class ${data.className}!`);
      } else {
        audio.sfx.donate();
        activeDialogue = {
          icon: "piggy",
          text: `Thank you for donating ${coins} coins (+${coins} Weekly Care Pts)!`
        };
        onNotify?.(`Donated ${coins} coins to Class ${data.className} Piggy Bank!`);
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
    audio.unlockFromGesture();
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
        onNotify?.(stripLegacyEmojis(data.error || "Could not equip item."));
        return;
      }
      petData = data;
      audio.setHabitat(data.pet?.equippedHabitat, data.pet?.isSoggy);
      audio.sfx.equip();
      stageRenderer.impulseHop(-135, -0.14);
      stageRenderer.spawnParticles("sparkle", 18, STAGE_W * 0.5, 144);
      render();
    } catch {
      onNotify?.("Network error while equipping Sanctuary style.");
    } finally {
      busy = false;
    }
  }

  async function doAdminAction(payload) {
    if (busy || !petData?.isAdmin) return;
    audio.unlockFromGesture();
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
        onNotify?.(stripLegacyEmojis(data.error || "Teacher action failed."));
        return;
      }
      petData = data;
      audio.setHabitat(data.pet?.equippedHabitat, data.pet?.isSoggy);
      if (data.crownedWinner) {
        audio.sfx.crown();
        stageRenderer.impulseHop(-195, -0.2);
        stageRenderer.spawnRing(STAGE_W * 0.5, 154, 120, "#fde047", 0.42, 0.9, 2.8);
        stageRenderer.spawnParticles("gold", 42, STAGE_W * 0.5, 136);
        activeDialogue = {
          icon: "crown",
          text: `CROWNED! ${data.crownedWinner.displayName} is Best Carer of the Week (+${data.crownedWinner.bonusCoins} Coins)!`
        };
        onNotify?.(`Crowned ${data.crownedWinner.displayName} (+${data.crownedWinner.bonusCoins} Coins)!`);
      } else {
        audio.sfx.coin();
        onNotify?.(`Updated Class ${data.className} Sanctuary!`);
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
    if (document.hidden) {
      rafId = null;
      return;
    }
    const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
    lastTs = ts;
    if (activeAction && Date.now() - activeAction.startedMs > activeAction.durationMs) {
      activeAction = null;
    }
    const cvs = container?.querySelector("#classPetCanvas");
    if (cvs && petData?.pet) {
      stageRenderer.renderFrame(
        cvs,
        {
          petData,
          reactionKind,
          reactionUntilMs,
          activeAction
        },
        ts / 1000,
        dt
      );
    }
    rafId = requestAnimationFrame(stepAnimation);
  }

  function handleVisibilityChange() {
    if (disposed) return;
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(stepAnimation);
    }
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
    const isMuted = audio.isLocalMuted();

    container.innerHTML = `
      <div class="pet-shell">
        ${
          petData.lastWeekWinner
            ? `
          <div class="pet-spotlight-banner">
            <span class="pet-inline-badge">${iconTag("trophy", 18)} <span>Last Week's Best Carer (${esc(petData.lastWeekWinner.weekKey)}): <strong>${esc(petData.lastWeekWinner.displayName)}</strong> — ${petData.lastWeekWinner.carePoints} Care Pts (+${petData.lastWeekWinner.bonusCoins} Coins!)</span></span>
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
              <strong class="pet-inline-badge" style="color:#e9d5ff;font-size:13px;">${iconTag("wrench", 16)} <span>Teacher Control Drawer &middot; Manage Class Pets</span></strong>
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
              <button type="button" class="btn-ghost mini-btn pet-inline-badge" data-admin-act="boost_xp" data-admin-amt="50">${iconTag("star", 14)} <span>+50 Pet XP</span></button>
              <button type="button" class="btn-ghost mini-btn pet-inline-badge" data-admin-act="boost_xp" data-admin-amt="150">${iconTag("sparkle", 14)} <span>+150 Pet XP</span></button>
              <button type="button" class="btn-ghost mini-btn pet-inline-badge" data-admin-act="boost_piggy" data-admin-amt="100">${iconTag("piggy", 14)} <span>+100 Piggy</span></button>
              <button type="button" class="btn-ghost mini-btn pet-inline-badge" data-admin-act="boost_piggy" data-admin-amt="500">${iconTag("coin", 14)} <span>+500 Piggy</span></button>
              <button type="button" class="btn-primary mini-btn pet-inline-badge" id="petCrownNowBtn">${iconTag("crown", 14)} <span>Crown Best Carer Now (+20 Coins)</span></button>
              <button type="button" class="btn-ghost mini-btn pet-inline-badge" id="petRenameBtn">${iconTag("pencil", 14)} <span>Rename</span></button>
              <button type="button" class="btn-ghost mini-btn pet-inline-badge" id="petTermResetBtn" style="color:#fda4af;">${iconTag("reset", 14)} <span>Term Reset</span></button>
            </div>
          </div>
        `
            : ""
        }

        <div class="pet-header-banner">
          <div>
            <span class="pill-cyan pet-inline-badge">${iconTag("paw", 15)} <span>INTERACTIVE CLASS PET SANCTUARY &middot; CLASS ${esc(pet.className)}</span></span>
            <h2 class="display-font" style="margin:6px 0 3px;">
              ${esc(pet.petName)} &middot; Lv.${pet.stage.stage} ${esc(pet.stage.title)}
            </h2>
            <p class="pet-sub">${esc(pet.stage.desc)}</p>
          </div>
          <div class="pet-head-actions">
            <button type="button" id="petAudioToggleBtn" class="btn-ghost mini-btn pet-inline-badge">
              ${iconTag(isMuted ? "sound_off" : "sound_on", 15)}
              <span>${isMuted ? "SFX Off" : "Sanctuary Audio On"}</span>
            </button>
          </div>
        </div>

        <div class="pet-main-grid">
          <div class="pet-left-col">
            <div class="pet-stage-card">
              <div class="pet-stage-topbar">
                <span class="pet-mood-chip pet-inline-badge">${iconTag(moodIconKind(pet.mood), 15)} <span>${esc(stripLegacyEmojis(pet.mood.label))}</span></span>
                <span class="pet-xp-chip pet-inline-badge">${iconTag("star", 15)} <span>${pet.xp} XP${pet.stage.nextStage ? ` &middot; Next: Lv.${pet.stage.nextStage.stage} ??? (${pet.stage.nextStage.minXp} XP)` : " &middot; MAX STAGE!"}</span></span>
              </div>
              <canvas id="classPetCanvas" width="${STAGE_W}" height="${STAGE_H}" class="pet-stage-canvas" title="Tap your class pet!"></canvas>
              <div class="pet-xp-track"><div class="pet-xp-fill" style="width:${pet.stage.progressPct}%;"></div></div>

              <div class="pet-stage-roadmap">
                ${(petData.stages || [])
                  .map((st) => {
                    const isSecret = Boolean(st.isSecret || st.stage > pet.stage.stage);
                    const pipCls =
                      pet.stage.stage === st.stage
                        ? " current"
                        : pet.stage.stage > st.stage
                          ? " reached"
                          : " secret";
                    const pipSprite = isSecret ? "/hub/assets/pet/stage_secret.png?v=4" : st.idleSprite;
                    const pipTitle = isSecret ? "???" : st.title;
                    return `
                  <div class="pet-stage-pip${pipCls}">
                    <img src="${esc(pipSprite)}" alt="${isSecret ? "Secret Evolution" : esc(st.title)}" loading="lazy" decoding="async" />
                    <div>Lv.${st.stage} ${esc(pipTitle)}</div>
                    <div style="opacity:0.75;">${st.minXp} XP</div>
                  </div>
                `;
                  })
                  .join("")}
              </div>

              <div class="pet-vitals-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:10px;">
                ${[
                  ["hunger", "Hunger", pet.vitals.hunger],
                  ["happiness", "Happiness", pet.vitals.happiness],
                  ["energy", "Energy", pet.vitals.energy]
                ]
                  .map(
                    ([ic, label, val]) => `
                    <div class="pet-vital-box">
                      <div class="pet-vital-head">
                        <span class="pet-inline-badge">${iconTag(ic, 14)} <span>${label}</span></span>
                        <strong style="color:${vitalColor(val)}">${val}%</strong>
                      </div>
                      <div class="pet-vital-bar"><span style="width:${val}%; background:${vitalColor(val)};"></span></div>
                    </div>
                  `
                  )
                  .join("")}
              </div>

              <div class="pet-weekly-leader-bar">
                <span class="pet-inline-badge">${iconTag("crown", 16)} <span>${
                  petData.weeklyLeader
                    ? `Leading Carer This Week: <strong>${esc(petData.weeklyLeader.display_name)}</strong> — ${petData.weeklyLeader.care_points} Care Pts`
                    : `Leading Carer This Week: <em>Be the first to care or donate!</em>`
                }</span></span>
                <span class="pet-inline-badge" style="color:#fde047;"><span>+20</span> ${iconTag("coin", 14)} <span>every Monday HKT</span></span>
              </div>

              <div id="petDialogueBox" class="pet-dialogue-box">
                <span class="pet-inline-badge">${iconTag(activeDialogue?.icon || "speech", 16)} <span>${esc(stripLegacyEmojis(activeDialogue?.text || "Tap the pet for English tips & quest nudges!"))}</span></span>
                ${
                  activeDialogue?.gameFolder
                    ? `<a class="pet-dialogue-link" href="/${esc(activeDialogue.gameFolder)}/">Play ${esc(activeDialogue.gameLabel || activeDialogue.gameFolder)} &rarr;</a>`
                    : ""
                }
              </div>
            </div>

            <div class="panel-box pet-care-panel">
              <div class="pet-care-tabs">
                <button type="button" class="tab pet-inline-badge${activeTab === "pantry" ? " active" : ""}" data-pet-tab="pantry">${iconTag("pantry", 15)} <span>Pet Care Pantry</span></button>
                <button type="button" class="tab pet-inline-badge${activeTab === "habitats" ? " active" : ""}" data-pet-tab="habitats">${iconTag("habitat", 15)} <span>Piggy Bank &amp; Habitats</span></button>
                <button type="button" class="tab pet-inline-badge${activeTab === "costumes" ? " active" : ""}" data-pet-tab="costumes">${iconTag("costume", 15)} <span>Costumes</span></button>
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
                          <img src="${esc(it.image)}" alt="${esc(it.name)}" class="pet-item-img" decoding="async" />
                          <div class="pet-item-body">
                            <div class="pet-item-title">${esc(it.name)}</div>
                            <div class="pet-item-desc">${esc(it.desc)}</div>
                            <div class="pet-item-meta">
                              <span class="pet-inline-badge">${iconTag("star", 13)} <span>+${it.xp} XP</span></span>
                              ${
                                it.price > 0
                                  ? `<span class="pet-inline-badge">&middot; ${iconTag("crown", 13)} <span>+${it.price} Care Pts</span></span>`
                                  : `<span>&middot; FREE</span>`
                              }
                            </div>
                          </div>
                          <button type="button" class="${it.isFree ? "btn-primary" : "btn-ghost"} mini-btn pet-inline-badge" data-care-item="${esc(it.id)}" ${canAfford ? "" : "disabled"}>
                            ${it.isFree ? "<span>FREE</span>" : `${iconTag("coin", 14)} <span>${it.price}</span>`}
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
                    <strong class="pet-inline-badge" style="color:#fbcfe8;">${iconTag("piggy", 16)} <span>Class ${esc(pet.className)} Piggy Bank:</span> ${iconTag("coin", 14)} <span>${pet.piggyBank.toLocaleString()} coins</span></strong>
                    <span class="pet-inline-badge" style="font-size:12px;color:#cbd5e1;">${
                      nextGoal
                        ? `<span>Next Unlock: ${esc(nextGoal.name)} (${pet.piggyBank}/${nextGoal.cost} coins &middot; ${nextGoalPct}%)</span>`
                        : `${iconTag("trophy", 14)} <span>All Habitats &amp; Costumes Unlocked!</span>`
                    }</span>
                  </div>
                  <div class="pet-xp-track" style="margin-top:6px;"><div class="pet-xp-fill" style="width:${nextGoalPct}%;background:linear-gradient(90deg,#f472b6,#facc15);"></div></div>
                  <div class="pet-piggy-controls">
                    <span class="pet-inline-badge" style="font-size:12px;color:#e2e8f0;font-weight:700;"><span>Donate (1</span> ${iconTag("coin", 13)} <span>= 1 Care Pt):</span></span>
                    ${[10, 25, 50, 100]
                      .map(
                        (amt) =>
                          `<button type="button" class="btn-ghost mini-btn pet-inline-badge" data-donate-amt="${amt}" ${coins >= amt ? "" : "disabled"}><span>+</span>${iconTag("coin", 13)}<span>${amt}</span></button>`
                      )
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
                          <img src="${esc(h.image)}" alt="${esc(h.name)}" class="pet-cosmetic-preview" loading="lazy" decoding="async" />
                          <strong style="font-size:13px;color:#f8fafc;">${esc(h.name)}</strong>
                          <div style="font-size:11.5px;color:#cbd5e1;flex:1;">${esc(h.desc)}</div>
                          <button type="button" class="${isEquipped ? "btn-primary" : "btn-ghost"} mini-btn pet-inline-badge" style="justify-content:center;" data-equip-habitat="${esc(h.id)}" ${isUnlocked && !isEquipped ? "" : "disabled"}>
                            ${
                              isEquipped
                                ? `${iconTag("check", 14)} <span>Equipped</span>`
                                : isUnlocked
                                  ? "<span>Equip Habitat</span>"
                                  : `${iconTag("lock", 14)} <span>${h.cost.toLocaleString()} Coins Goal</span>`
                            }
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
                      const previewSrc = c.image || c.previewImage || "/hub/assets/pet/costume_none.png?v=4";
                      return `
                        <div class="pet-cosmetic-card${isUnlocked ? " unlocked" : ""}${isEquipped ? " equipped" : ""}">
                          <img src="${esc(previewSrc)}" alt="${esc(c.name)}" class="pet-cosmetic-preview contain" loading="lazy" decoding="async" />
                          <strong style="font-size:13px;color:#f8fafc;">${esc(c.name)}</strong>
                          <div style="font-size:11.5px;color:#cbd5e1;flex:1;">${esc(c.desc)}</div>
                          <button type="button" class="${isEquipped ? "btn-primary" : "btn-ghost"} mini-btn pet-inline-badge" style="justify-content:center;" data-equip-costume="${esc(c.id)}" ${isUnlocked && !isEquipped ? "" : "disabled"}>
                            ${
                              isEquipped
                                ? `${iconTag("check", 14)} <span>Equipped</span>`
                                : isUnlocked
                                  ? "<span>Wear Costume</span>"
                                  : `${iconTag("lock", 14)} <span>${c.cost.toLocaleString()} Piggy Goal</span>`
                            }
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
                ? (() => {
                    const rivalSecret = Boolean(rival.stage?.isSecret || rival.stage?.stage > pet.stage.stage);
                    const rivalSprite = rivalSecret ? "/hub/assets/pet/stage_secret.png?v=4" : rival.stage.idleSprite;
                    const rivalTitle = rivalSecret ? "???" : rival.stage.title;
                    return `
              <div class="pet-rival-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong class="pet-inline-badge" style="color:#fda4af;font-size:11.5px;">${iconTag("rival", 14)} <span>RIVAL &middot; CLASS ${esc(rival.className)}</span></strong>
                  <span class="pet-inline-badge" style="font-size:11px;color:#fef08a;">${iconTag("piggy", 13)} <span>${rival.piggyBank.toLocaleString()}</span> ${iconTag("coin", 12)}</span>
                </div>
                <div class="pet-rival-row">
                  <img src="${esc(rivalSprite)}" alt="${rivalSecret ? "Secret Evolution" : esc(rival.petName)}" class="pet-rival-thumb" loading="lazy" decoding="async" />
                  <div style="font-size:11.5px;color:#e2e8f0;line-height:1.4;min-width:0;">
                    <div><strong>${esc(rival.petName)}</strong> &middot; Lv.${rival.stage.stage} ${esc(rivalTitle)}</div>
                    <div class="pet-inline-badge" style="color:#cbd5e1;flex-wrap:wrap;gap:4px;">
                      ${iconTag(moodIconKind(rival.mood), 13)}
                      <span>${esc(stripLegacyEmojis(rival.mood.label))}</span>
                      <span>&middot;</span>
                      ${iconTag("star", 12)}
                      <span>${rival.xp} XP</span>
                    </div>
                  </div>
                </div>
              </div>
            `;
                  })()
                : ""
            }

            <div class="panel-box" style="margin-bottom:14px;">
              <h3 class="display-font pet-inline-badge" style="margin:0 0 8px;font-size:15px;">${iconTag("crown", 16)} <span>Best Carer of the Week (${esc(petData.weekKey)})</span></h3>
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
              <h3 class="display-font pet-inline-badge" style="margin:0 0 8px;font-size:15px;">${iconTag("paw", 15)} <span>Live Class Activity Ticker</span></h3>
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
                        <span class="pet-inline-badge" style="flex:1;min-width:0;color:#cbd5e1;">
                          ${iconTag(logIconKind(lg.item_id), 14)}
                          <span style="overflow:hidden;text-overflow:ellipsis;">${esc(stripLegacyEmojis(lg.item_name))}</span>
                        </span>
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

    // Paint all 16x16 32-bit pixel <canvas> icons from cached atlas
    paintAllPetIconsIn(container);

    // Wire interactive stage canvas events (tap + pointer gaze tracking)
    const stageCvs = container.querySelector("#classPetCanvas");
    if (stageCvs) {
      stageCvs.addEventListener("pointerdown", triggerTapInteraction);
      stageCvs.addEventListener("pointermove", (evt) => {
        const rect = stageCvs.getBoundingClientRect();
        if (rect.width > 0) {
          stageRenderer.setPointerFocus((evt.clientX - rect.left) / rect.width);
        }
      });
      stageCvs.addEventListener("pointerleave", () => {
        stageRenderer.clearPointerFocus();
      });
    }

    container.querySelector("#petAudioToggleBtn")?.addEventListener("click", () => {
      const nextMuted = !audio.isLocalMuted();
      audio.setLocalMuted(nextMuted);
      if (!nextMuted) audio.unlockFromGesture();
      window.__funengSetViewAudioMuted?.("pet", nextMuted);
      render();
    });

    container.querySelectorAll("[data-pet-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.unlockFromGesture();
        activeTab = btn.dataset.petTab;
        render();
      });
    });

    container.querySelectorAll("[data-pet-class]").forEach((btn) => {
      btn.addEventListener("click", () => {
        audio.unlockFromGesture();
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
      audio.mount();
      ["pointerdown", "keydown", "touchstart"].forEach((evt) => {
        window.addEventListener(evt, markPetActive, { passive: true });
      });
      document.addEventListener("visibilitychange", handleVisibilityChange);
      await fetchState();
      lastTs = performance.now();
      if (!document.hidden) {
        rafId = requestAnimationFrame(stepAnimation);
      }
      refreshTimerId = setInterval(() => {
        if (disposed || document.hidden || Date.now() - lastActiveMs > 180000) return;
        void fetchState();
      }, 45000);
    },
    unmount() {
      disposed = true;
      audio.unmount();
      ["pointerdown", "keydown", "touchstart"].forEach((evt) => {
        window.removeEventListener(evt, markPetActive);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      if (refreshTimerId) clearInterval(refreshTimerId);
      refreshTimerId = null;
    }
  };
}
