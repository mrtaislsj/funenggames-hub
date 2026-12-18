// Pure HTML5 Canvas HUD, Padless 3-Category War Council Dock, Phase Timers & Top Defenders Plaque for DEFEND!
// Strictly ZERO Unicode Emojis and ZERO SVG elements anywhere.
// Every icon, OSRS metal crest, weapon badge, Hero Champion crown, countdown banner, and meter is drawn
// natively on HTML5 canvas with ctx.imageSmoothingEnabled = false.

import { createDefendAudio } from "./defend-audio.js?v=3";
import { getMapById } from "./defend-maps.js";
import { DefendBattleSim } from "./defend-sim.js";
import {
  AOE2_TROOP_CATEGORIES,
  AOE2_UNIT_LINES,
  CITADEL_REPAIR_COST,
  CLASS_BANNER_COLORS,
  computeUnitStats,
  formatCampaignCountdown,
  formatClockMmSs,
  getKeepGarrisonConfig,
  getMetal,
  getMetalUpgradeCost,
  getTroopCategoryUpgradeCost,
  getUnitDisplayName,
  getUnlockedLinesForCategory,
  getWeeklyMapWindow,
  MAX_CAMPAIGN_WAVES,
  MAX_METAL_TIER,
  normalizeArmoryState,
  OSRS_METALS,
  OSRS_WEAPONS,
  OSRS_WEAPONS_BY_ID,
  VICTORY_CHAMPION_BONUS_COINS,
  VICTORY_CLASS_COINS,
  WARFARE_CLASSES
} from "./defend-units.js";

/* =========================================================================
   1. PIXEL ICON RENDERER (ZERO SVG, ZERO EMOJI). 'X' = active OSRS metal color.
   ========================================================================= */

const PAL = {
  K: "#081020",
  W: "#ffffff",
  S: "#cbd5e1",
  G: "#4ade80",
  E: "#15803d",
  Y: "#facc15",
  O: "#f97316",
  R: "#ef4444",
  C: "#22d3ee",
  B: "#2563eb",
  P: "#f43f5e",
  V: "#a855f7",
  M: "#92400e",
  T: "#d97706",
  N: "#64748b"
};

const PIXEL_ICONS = {
  defend_crest: [".KKKKKKKKKK.", "KBBBBYYBBBBK", "KBBYYYYYYBBK", "KBYWBBBBWYBK", "KBYBBWWBBYBK", "KBBBBWWBBBBK", "KBBYYYYYYBBK", ".KBBYYYYBBK.", "..KBBBBBBK..", "...KBBBBK...", "....KKKK....", "............"],
  bond: ["...KKKKKK...", "..KYYYYYYK..", ".KYYWWWWYYK.", "KYYWYYYYWYYK", "KYYYYYYYYYYK", "KYYTTTTTTYYK", ".KYYTTTTYYK.", "..KYYYYYYK..", "...KKKKKK...", "............", "............", "............"],
  crown: ["............", ".K...KK...K.", "KYK.KYYK.KYK", "KYYKKYYKKYYK", "KYYYYYYYYYYK", "KYYRYYYYCYYK", "KYYYYYYYYYYK", "KTTTTTTTTTTK", "KKKKKKKKKKKK", "............", "............", "............"],
  citadel_hp: ["K.K.KKKK.K.K", "KSKKSSSSKKSK", "KSSSSSSSSSSK", "KSSGGGGGGSSK", "KSSGGGGGGSSK", "KSSSSKKSSSSK", "KSSSKMMKSSSK", "KSSSKMMKSSSK", "KSSSKMMKSSSK", "KKKKKKKKKKKK", "............", "............"],
  trophy: ["KKKKKKKKKKKK", "KYYYYYYYYYYK", "KYYWYYYYWYYK", ".KYYYYYYYYK.", "..KYYYYYYK..", "...KYYYYK...", "....KYYK....", "....KYYK....", "..KKTTTTKK..", ".KKKKKKKKKK.", "............", "............"],
  audio_on: ["....KK..C...", "...KWWK..C..", ".KKWWWK.C.C.", "KWWWWWK.C.C.", "KWWWWWK.C.C.", ".KKWWWK.C.C.", "...KWWK..C..", "....KK..C...", "............", "............", "............", "............"],
  audio_off: ["....KK......", "...KWWK.R.R.", ".KKWWWK..R..", "KWWWWWK.R.R.", "KWWWWWK.....", ".KKWWWK.....", "...KWWK.....", "....KK......", "............", "............", "............", "............"],
  boss_mech: ["..KKKKKKKK..", ".KSSSSSSSSK.", "KSSRRRRRRSSK", "KSSSWWWWSKSK", "KSSSSSSSSSSK", "KYYSSSSSSYYK", "KSSKSSSSKSSK", ".KSSSSSSSSK.", "..KK....KK..", "............", "............", "............"],
  repair_hammer: ["..KKKKKK....", ".KSSSSSSK...", ".KSSSSSSK...", "..KKKMKK....", "....KMK.....", "....KMK..Y..", "....KMK.YYY.", "....KMK..Y..", "....KMK.....", "....KKK.....", "............", "............"],
  zoom_in: ["...KKKK.....", "..KWWWWK....", ".KWWKKWWK...", ".KWKKKKWK...", ".KWWKKWWK...", "..KWWWWK....", "...KKKKKK...", ".......KMK..", "........KMK.", ".........KK.", "............", "............"],
  zoom_out: ["...KKKK.....", "..KWWWWK....", ".KWWWWWWK...", ".KWKKKKWK...", ".KWWWWWWK...", "..KWWWWK....", "...KKKKKK...", ".......KMK..", "........KMK.", ".........KK.", "............", "............"],
  overview: ["KKKKKKKKKKKK", "KGGGGEGGGGGK", "KGGEEEGGTTGK", "KGGGEGGGTTGK", "KMMMMMMMMMMK", "KGGGGGGEGGGK", "KGCCGGGEEGGK", "KGCCGGGGGGGK", "KKKKKKKKKKKK", "............", "............", "............"],
  keep_focus: ["..K..KK..K..", "..KKKSSKKK..", "..KSSSSSSK..", "..KSSKKSSK..", "..KSSKKSSK..", ".KKKKKKKKKK.", ".KSSSSSSSSK.", ".KSSSMMSSSK.", ".KSSSMMSSSK.", ".KKKKKKKKKK.", "............", "............"],
  barracks: [".....KK.....", "...KKRRKK...", "..KRRRRRRK..", ".KRRRRRRRRK.", "KKKKKKKKKKKK", ".KTTTTTTTTK.", ".KTXKTTKXTK.", ".KTXKMMKXTK.", ".KTTKMMKTTK.", "KKKKKKKKKKKK", "............", "............"],
  stable: ["....KKKKKK..", "...KMMMMMMK.", "..KMMMMMMMMK", ".KKKKKKKKKKK", ".KTTTTTTTTK.", "KTKTKTMMTTK.", "KTKTKTMMTTK.", "KKKKKKKKKKK.", "..YY..YY....", "............", "............", "............"],
  archery_range: ["KK.......KK.", "KMKKKKKKKMK.", "KMEEEEEEEMK.", "KM.......MK.", "KM..KWWK.MK.", "KM.KWRRWKMK.", "KM.KWRYWKMK.", "KM..KWWK.MK.", "KKKKKKKKKKK.", "............", "............", "............"],
  siege_workshop: ["......KKK...", ".....KMMK...", "..KKKKMK....", ".KNNNNNNK...", "KNNNNNNNNK..", "KNKXXKNNNK..", "KNKXXKNKKKK.", "KNNNNNNKXXK.", "KKKKKKKKXXK.", ".......KKKK.", "............", "............"],
  metal_shield: [".KKKKKKKKKK.", "KXXXXXXXXXXK", "KXWWXXXXXXXK", "KXWXXXXXXXXK", "KXXXXXXXXXXK", "KXXXXXXXXXXK", ".KXXXXXXXXK.", "..KXXXXXXK..", "...KXXXXK...", "....KKKK....", "............", "............"],
  dagger: ["..........K.", ".........KXK", "........KXK.", ".......KXK..", "......KXK...", ".....KXK....", "..KKKXK.....", "...KYK......", "..KMKK......", ".KMK........", ".KK.........", "............"],
  scimitar: ["........KK..", ".......KXXK.", "......KXXK..", ".....KXXK...", "....KXXK....", "...KXXK.....", "..KXXK......", ".KYKK.......", "KYKYK.......", ".KMK........", "KMK.........", "KK.........."],
  longsword: ["..........KK", ".........KXK", "........KXK.", ".......KXK..", "......KXK...", ".....KXK....", "....KXK.....", ".KKKXK......", "..KYYK......", "..KMK.......", ".KMK........", "KYK........."],
  mace: [".......KKK..", "......KXKXK.", ".....KXXXXK.", "......KXXXK.", ".....KMKKK..", "....KMK.....", "...KMK......", "..KMK.......", ".KMK........", "KMK.........", "KK..........", "............"],
  battleaxe: ["...KKK.KKK..", "..KXXXKXXXK.", "..KXXXKXXXK.", "...KXXMXXK..", ".....KMK....", ".....KMK....", ".....KMK....", ".....KMK....", ".....KMK....", ".....KMK....", ".....KKK....", "............"]
};

export function createDefendIconCanvas(name, scale = 2, metalHex = "#b8c0c8") {
  const rows = PIXEL_ICONS[name] || PIXEL_ICONS.defend_crest;
  const cvs = document.createElement("canvas");
  cvs.width = 12 * scale;
  cvs.height = 12 * scale;
  cvs.className = "defend-pixel-canvas";
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < 12; y += 1) {
    const row = rows[y] || "";
    for (let x = 0; x < 12; x += 1) {
      const ch = row[x];
      const hex = ch === "X" ? metalHex : PAL[ch];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return cvs;
}

function drawMeter(cvs, cur, max, label, fill, pulse = 0) {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const { width: w, height: h } = cvs;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, w, h);
  const ratio = Math.max(0, Math.min(1, max > 0 ? cur / max : 0));
  ctx.fillStyle = fill;
  ctx.fillRect(2, 2, Math.round((w - 4) * ratio), h - 4);
  if (pulse > 0) {
    ctx.fillStyle = `rgba(255, 60, 60, ${0.25 * pulse})`;
    ctx.fillRect(0, 0, w, h);
  }
  for (let x = 2; x < w - 4; x += 8) {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(x, 2, 1, h - 4);
  }
  ctx.strokeStyle = pulse > 0 ? "#f87171" : "#94a3b8";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 11px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, h / 2 + 0.5);
}

function drawWeeklyBanner(cvs, mapName, factionName, bannerColor, win) {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const { width: w, height: h } = cvs;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(8, 15, 36, 0.92)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 12, h / 2);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.lineTo(12, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = bannerColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = bannerColor;
  ctx.fillRect(18, 5, 4, h - 10);
  ctx.fillRect(w - 22, 5, 4, h - 10);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fef08a";
  ctx.font = "900 11.5px Nunito, sans-serif";
  ctx.fillText(`WEEKLY MAP: ${String(mapName).toUpperCase()} (${String(factionName || "").toUpperCase()})`, w / 2, 15);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "800 10.5px Nunito, sans-serif";
  ctx.fillText(`Shared by all classes | Rotates Mon 00:00 HKT in ${formatCampaignCountdown(win.remainingMs)}`, w / 2, 31);
}

function drawWaveBar(cvs, prog, phase, flash) {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const { width: w, height: h } = cvs;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(8, 15, 36, 0.92)";
  ctx.fillRect(0, 0, w, h);

  let ratio = prog.quota > 0 ? prog.defeated / prog.quota : 0;
  let barCol = prog.waveNumber === MAX_CAMPAIGN_WAVES ? "#f43f5e" : prog.waveNumber % 5 === 0 ? "#fb923c" : "#38bdf8";
  let label = `WAVE ${prog.waveNumber}/${MAX_CAMPAIGN_WAVES}: ${prog.defeated}/${prog.quota} ENEMIES DEFEATED`;

  if (phase === "rebuilding") {
    ratio = 0;
    barCol = "#ef4444";
    label = `KEEP FALLEN AT WAVE ${prog.waveNumber}/${MAX_CAMPAIGN_WAVES} - REBUILDING`;
  } else if (phase === "grace_period") {
    ratio = 1;
    barCol = "#22c55e";
    label = `KEEP RESTORED - RALLYING FOR WAVE ${prog.waveNumber}/${MAX_CAMPAIGN_WAVES}`;
  } else if (phase === "victory") {
    ratio = 1;
    barCol = "#facc15";
    label = `ALL ${MAX_CAMPAIGN_WAVES} WAVES CLEARED - CAMPAIGN VICTORY!`;
  }

  ctx.fillStyle = barCol;
  ctx.fillRect(2, 2, Math.round((w - 4) * ratio), h - 4);
  if (flash > 0) {
    ctx.fillStyle = `rgba(250, 204, 21, ${flash * 0.55})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.strokeStyle = phase === "victory" ? "#facc15" : prog.waveNumber === MAX_CAMPAIGN_WAVES ? "#f43f5e" : "#facc15";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.fillStyle = phase === "victory" ? "#081020" : "#f8fafc";
  ctx.font = "900 11px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, h / 2 + 0.5);
}

function drawPhaseOverlayBanner(cvs, wf, champion, nowMs = Date.now()) {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const { width: w, height: h } = cvs;
  ctx.clearRect(0, 0, w, h);
  const phase = wf?.status || "active";
  if (phase === "active") return false;

  let border = "#facc15";
  let title = "";
  let line1 = "";
  let line2 = "";

  if (phase === "rebuilding") {
    border = "#f97316";
    const rem = Math.max(0, (Number(wf.rebuildEndMs) || 0) - nowMs);
    title = `REBUILDING KEEP: ${formatClockMmSs(rem)}`;
    line1 = "Wooden scaffolding raised around the Castle Keep!";
    line2 = "Play English games now to deposit Class Bonds and upgrade the War Council.";
  } else if (phase === "grace_period") {
    border = "#22c55e";
    const rem = Math.max(0, (Number(wf.invasionStartMs) || 0) - nowMs);
    title = `KEEP RESTORED - INVASION RESUMES IN ${formatClockMmSs(rem)}`;
    line1 = "Your Keep is back at 100% strength and troops are rallying at the Gatehouse!";
    line2 = "Spend your pooled Class Bonds on OSRS Metals, Weapons, and Troops before 00:00.";
  } else if (phase === "victory") {
    border = "#facc15";
    const cls = String(wf.className || "4A").toUpperCase();
    title = `WAVE ${MAX_CAMPAIGN_WAVES} BOSS DEFEATED - CAMPAIGN VICTORY!`;
    line1 =
      wf.className === "staff"
        ? "Sandbox Victory! Student classes earn +300 Coins each (+500 Coins for Top Contributor)."
        : `+${VICTORY_CLASS_COINS} COINS AWARDED TO EVERY CLASS ${cls} STUDENT!`;
    line2 = champion?.label
      ? `HERO CHAMPION SPOTLIGHT: ${champion.label} (+${VICTORY_CLASS_COINS + VICTORY_CHAMPION_BONUS_COINS} COINS TOTAL!)`
      : "New weekly battlefield rotates Monday 00:00 HKT!";
  } else {
    return false;
  }

  ctx.fillStyle = "rgba(8, 15, 36, 0.94)";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.fillStyle = border;
  ctx.fillRect(8, 8, 6, h - 16);
  ctx.fillRect(w - 14, 8, 6, h - 16);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fef08a";
  ctx.font = "900 18px Nunito, sans-serif";
  ctx.fillText(title, w / 2, 24);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 12.5px Nunito, sans-serif";
  ctx.fillText(line1, w / 2, 48);

  ctx.fillStyle = phase === "victory" ? "#4ade80" : "#93c5fd";
  ctx.font = "900 12px Nunito, sans-serif";
  ctx.fillText(line2, w / 2, 68);
  return true;
}

function drawWaveFlash(cvs, text, sub, alpha) {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const { width: w, height: h } = cvs;
  ctx.clearRect(0, 0, w, h);
  if (alpha <= 0) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = "rgba(8, 15, 36, 0.88)";
  ctx.fillRect(0, 10, w, h - 20);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 10, w, 4);
  ctx.fillRect(0, h - 14, w, 4);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fef08a";
  ctx.font = "900 28px Nunito, sans-serif";
  ctx.fillText(text, w / 2, h / 2 - 8);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "800 13.5px Nunito, sans-serif";
  ctx.fillText(sub, w / 2, h / 2 + 20);
  ctx.globalAlpha = 1;
}

function drawTopDefendersPlaque(cvs, state) {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const { width: w, height: h } = cvs;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#0b1326";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  const cls = state.warfare?.className || "4A";
  const col = CLASS_BANNER_COLORS[cls] || "#38bdf8";
  ctx.fillStyle = col;
  ctx.fillRect(16, 16, 50, 34);
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 50, 34);
  ctx.fillStyle = "#081020";
  ctx.font = "900 15px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(cls).toUpperCase(), 41, 34);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fef08a";
  ctx.font = "900 14.5px Nunito, sans-serif";
  ctx.fillText(`TOP DEFENDERS - CLASS ${String(cls).toUpperCase()} (+200 CHAMP BONUS)`, 76, 26);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 11.5px Nunito, sans-serif";
  const champTxt = state.champion?.label ? `Hero: ${state.champion.label}` : "Earn Bonds to become Royal Paladin Hero!";
  ctx.fillText(`${champTxt} | Your Bonds: ${state.myBondsContributed || 0}`, 76, 44);
  const list = state.topDefenders || [];
  if (!list.length) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 13px Nunito, sans-serif";
    ctx.fillText("Finish any English game to deposit +10 to +25 Bonds and lead the rally!", 20, 96);
    return;
  }
  const rankColors = ["#facc15", "#e2e8f0", "#fb923c", "#38bdf8", "#a855f7"];
  list.slice(0, 5).forEach((row, i) => {
    const y = 64 + i * 32;
    const isChamp = state.champion && String(row.login_id).toLowerCase() === String(state.champion.loginId).toLowerCase();
    ctx.fillStyle = isChamp ? "rgba(66, 32, 6, 0.85)" : "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(16, y, w - 32, 26);
    ctx.fillStyle = rankColors[i];
    ctx.fillRect(16, y, 6, 26);
    ctx.font = "900 12px Nunito, sans-serif";
    ctx.fillText(isChamp ? "CHAMP" : `#${i + 1}`, 28, y + 14);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 12.5px Nunito, sans-serif";
    const num = Number(row.class_number) > 0 ? `No.${row.class_number} ` : "";
    ctx.fillText(`${num}${row.display_name || row.login_id}`, 80, y + 14);
    ctx.textAlign = "right";
    ctx.fillStyle = "#4ade80";
    ctx.font = "900 12.5px Nunito, sans-serif";
    ctx.fillText(`${row.bonds_contributed} Bonds`, w - 28, y + 14);
    ctx.textAlign = "left";
  });
}

function el(tag, cls = "", text = "") {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function btn(text, cls = "", icon = null) {
  const b = el("button", `defend-hud-btn ${cls}`.trim());
  b.type = "button";
  if (icon) b.appendChild(icon);
  if (text) b.appendChild(el("span", "", text));
  return b;
}

/* =========================================================================
   2. CONTROLLER
   ========================================================================= */

const SFX_GAP_MS = 70;

export function createDefendController({ container, getUser, onNotify = () => {}, onGoHomeGames = () => {} }) {
  const audio = createDefendAudio();
  let world = null;
  let sim = null;
  let mounted = false;
  let rafId = null;
  let lastFrame = 0;
  let pollTimer = null;
  let clockTimer = null;
  let hudAcc = 0;
  let flashT = 0;
  let flashText = "";
  let flashSub = "";
  let waveBarFlash = 0;
  const sfxLast = {};
  const reportQueue = [];
  let reporting = false;
  let lastStage = 0;
  let lastPhasePollMs = 0;
  let lastRotationFetch = 0;

  const state = {
    warfare: null,
    champion: null,
    logs: [],
    topDefenders: [],
    myBondsContributed: 0,
    isAdmin: false,
    activeClass: "",
    councilTab: "metals",
    speed: 1
  };
  let dom = {};

  function toast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.remove("hidden");
    clearTimeout(dom.toastTimer);
    dom.toastTimer = setTimeout(() => dom.toast?.classList.add("hidden"), 3400);
  }

  function flash(text, sub) {
    flashText = text;
    flashSub = sub;
    flashT = 2.6;
  }

  function sfx(name, fn) {
    const now = performance.now();
    if (now - (sfxLast[name] || 0) < SFX_GAP_MS) return;
    sfxLast[name] = now;
    fn();
  }

  /* ---------------------------------------------------------------------- */
  /* Shell                                                                  */
  /* ---------------------------------------------------------------------- */

  function buildShell() {
    container.innerHTML = "";
    const shell = el("div", "defend-shell");
    const staffBar = el("div", "defend-staff-bar hidden");
    const strip = el("div", "defend-campaign-strip");
    const stripLeft = el("div", "defend-campaign-meta");
    const stripRight = el("div", "defend-campaign-meta");
    strip.append(stripLeft, stripRight);

    const vp = el("div", "defend-viewport-card");
    const glCanvas = el("canvas", "defend-webgl-canvas");
    vp.appendChild(glCanvas);

    const hudTop = el("div", "defend-hud-top");
    const hudLeft = el("div", "defend-hud-cluster");
    const hudCenter = el("div", "defend-hud-center");
    const hudRight = el("div", "defend-hud-cluster");

    const bondsPill = el("div", "defend-hud-pill bonds-pill");
    bondsPill.appendChild(createDefendIconCanvas("bond", 2));
    const bondsTxt = el("span", "", "0 Bonds");
    bondsPill.appendChild(bondsTxt);

    const hpPill = el("div", "defend-hud-pill");
    hpPill.appendChild(createDefendIconCanvas("citadel_hp", 2));
    const hpMeter = el("canvas", "defend-pixel-canvas");
    hpMeter.width = 156;
    hpMeter.height = 18;
    hpPill.appendChild(hpMeter);
    const repairBtn = btn(`Repair (-${CITADEL_REPAIR_COST})`, "", createDefendIconCanvas("repair_hammer", 2));
    hpPill.appendChild(repairBtn);
    hudLeft.append(bondsPill, hpPill);

    const bannerCanvas = el("canvas", "defend-pixel-canvas defend-week-banner");
    bannerCanvas.width = 450;
    bannerCanvas.height = 42;
    const waveCanvas = el("canvas", "defend-pixel-canvas defend-wave-bar");
    waveCanvas.width = 380;
    waveCanvas.height = 20;
    hudCenter.append(bannerCanvas, waveCanvas);

    const speedBtn = btn("1x Speed");
    const muteIcon = el("b", "defend-mute-icon");
    muteIcon.appendChild(createDefendIconCanvas("audio_on", 2));
    const muteBtn = btn("Sound");
    muteBtn.prepend(muteIcon);
    const earnBtn = btn("+ Earn Bonds", "gold");
    hudRight.append(speedBtn, muteBtn, earnBtn);
    hudTop.append(hudLeft, hudCenter, hudRight);
    vp.appendChild(hudTop);

    const bossWrap = el("div", "defend-boss-bar-wrap hidden");
    bossWrap.appendChild(createDefendIconCanvas("boss_mech", 2));
    const bossMeter = el("canvas", "defend-pixel-canvas");
    bossMeter.width = 270;
    bossMeter.height = 20;
    bossWrap.appendChild(bossMeter);
    vp.appendChild(bossWrap);

    const phaseWrap = el("div", "defend-phase-banner-wrap hidden");
    const phaseCanvas = el("canvas", "defend-pixel-canvas defend-phase-canvas");
    phaseCanvas.width = 600;
    phaseCanvas.height = 84;
    phaseWrap.appendChild(phaseCanvas);
    vp.appendChild(phaseWrap);

    const flashCanvas = el("canvas", "defend-wave-flash");
    flashCanvas.width = 520;
    flashCanvas.height = 110;
    vp.appendChild(flashCanvas);

    const zoomCluster = el("div", "defend-zoom-cluster");
    const zIn = btn("", "", createDefendIconCanvas("zoom_in", 2));
    const zOut = btn("", "", createDefendIconCanvas("zoom_out", 2));
    const zAll = btn("", "", createDefendIconCanvas("overview", 2));
    const zKeep = btn("", "", createDefendIconCanvas("keep_focus", 2));
    zIn.title = "Zoom in";
    zOut.title = "Zoom out";
    zAll.title = "Whole battlefield";
    zKeep.title = "Inspect the Castle Keep";
    zoomCluster.append(zIn, zOut, zAll, zKeep);
    vp.appendChild(zoomCluster);

    const toastEl = el("div", "defend-toast hidden");
    vp.appendChild(toastEl);

    // 3-Category Padless War Council Dock
    const council = el("div", "defend-council-panel");

    const social = el("div", "defend-social-grid");
    const plaqueBox = el("div", "defend-panel-box");
    const plaqueCanvas = el("canvas", "defend-plaque-canvas");
    plaqueCanvas.width = 560;
    plaqueCanvas.height = 236;
    plaqueBox.appendChild(plaqueCanvas);
    const tickerBox = el("div", "defend-panel-box");
    const tickerHead = el("div", "defend-ticker-head", "LIVE CLASS WARFARE TICKER");
    const tickerList = el("div", "defend-ticker-list");
    tickerBox.append(tickerHead, tickerList);
    social.append(plaqueBox, tickerBox);

    shell.append(staffBar, strip, vp, council, social);
    container.appendChild(shell);

    dom = {
      vp,
      glCanvas,
      staffBar,
      stripLeft,
      stripRight,
      bondsTxt,
      hpMeter,
      repairBtn,
      bannerCanvas,
      waveCanvas,
      speedBtn,
      muteBtn,
      muteIcon,
      earnBtn,
      bossWrap,
      bossMeter,
      phaseWrap,
      phaseCanvas,
      flashCanvas,
      toast: toastEl,
      council,
      plaqueCanvas,
      tickerList
    };

    speedBtn.addEventListener("click", () => {
      state.speed = state.speed === 1 ? 2 : 1;
      speedBtn.querySelector("span").textContent = `${state.speed}x Speed`;
      speedBtn.classList.toggle("active", state.speed === 2);
    });
    muteBtn.addEventListener("click", () => {
      audio.unlock();
      const next = !audio.isMuted();
      audio.setMuted(next);
      if (!next && sim) audio.startBgm({ isBoss: sim.waveNumber % 5 === 0 });
      muteIcon.innerHTML = "";
      muteIcon.appendChild(createDefendIconCanvas(next ? "audio_off" : "audio_on", 2));
      muteBtn.querySelector("span").textContent = next ? "Muted" : "Sound";
    });
    earnBtn.addEventListener("click", () => onGoHomeGames());
    repairBtn.addEventListener("click", () =>
      sendCouncilOrder({ action: "repair_citadel", citadelHp: sim ? Math.ceil(sim.citadelHp) : undefined })
    );
    zIn.addEventListener("click", () => world?.adjustZoom(1.25));
    zOut.addEventListener("click", () => world?.adjustZoom(0.8));
    zAll.addEventListener("click", () => world?.resetView());
    zKeep.addEventListener("click", () => world?.focusCitadel());
    vp.addEventListener("pointerdown", () => audio.unlock(), { once: true });
  }

  /* ---------------------------------------------------------------------- */
  /* Renderers                                                              */
  /* ---------------------------------------------------------------------- */

  function renderStrip() {
    if (!state.warfare) return;
    const wf = state.warfare;
    const map = getMapById(wf.mapId);
    dom.stripLeft.innerHTML = "";
    dom.stripRight.innerHTML = "";

    const clsPill = el("span", "defend-hud-pill", `Class ${String(wf.className).toUpperCase()} Keep`);
    clsPill.style.borderColor = CLASS_BANNER_COLORS[wf.className] || "#38bdf8";
    const mod = el("span", "defend-hud-pill", wf.modifier?.title || "Tactical Arena");
    mod.title = wf.modifier?.desc || "";
    const bossTag = el("span", "defend-hud-pill", `Wave 15 Boss: ${map.finalBossName}`);
    dom.stripLeft.append(clsPill, mod, bossTag);

    if (state.champion?.label) {
      const champPill = el("span", "defend-hud-pill champion-pill", `Hero: ${state.champion.label}`);
      champPill.prepend(createDefendIconCanvas("crown", 2));
      dom.stripRight.appendChild(champPill);
    }
    const rec = el(
      "span",
      "defend-hud-pill",
      `Best Wave ${wf.highestWave}/${MAX_CAMPAIGN_WAVES} | Campaigns Won ${wf.seasonsWon || 0}`
    );
    rec.prepend(createDefendIconCanvas("trophy", 2));
    dom.stripRight.appendChild(rec);
  }

  function renderBanner() {
    if (!state.warfare || !dom.bannerCanvas) return;
    const now = Date.now();
    const win = getWeeklyMapWindow(now);
    const map = getMapById(state.warfare.mapId);
    drawWeeklyBanner(dom.bannerCanvas, state.warfare.mapName, map.factionName, map.bannerColor, win);

    // Check Monday 00:00 HKT rollover or Rebuild/Grace timer completion
    if (win.mapId !== state.warfare.mapId && mounted && now - lastRotationFetch > 15000) {
      lastRotationFetch = now;
      void loadWarfare();
    }
    const st = state.warfare.status;
    if (
      mounted &&
      now - lastPhasePollMs > 2500 &&
      ((st === "rebuilding" && state.warfare.rebuildEndMs && now >= state.warfare.rebuildEndMs) ||
        (st === "grace_period" && state.warfare.invasionStartMs && now >= state.warfare.invasionStartMs))
    ) {
      lastPhasePollMs = now;
      void loadWarfare();
    }
  }

  function renderHud(dt = 0) {
    if (!state.warfare) return;
    const wf = state.warfare;
    const phase = wf.status || "active";
    dom.bondsTxt.textContent = `${wf.bondPool} Bonds`;

    const hp = phase === "rebuilding" ? 0 : sim ? Math.ceil(sim.citadelHp) : wf.citadelHp;
    const max = sim ? sim.maxCitadelHp : wf.maxCitadelHp;
    const r = hp / Math.max(1, max);
    const pulse = phase === "active" && r <= 0.25 ? 0.5 + 0.5 * Math.sin(performance.now() / 160) : 0;
    const stageName =
      phase === "rebuilding"
        ? "REBUILDING"
        : r > 0.75
          ? "Pristine"
          : r > 0.5
            ? "Cracked"
            : r > 0.25
              ? "Crumbling"
              : "BURNING";
    drawMeter(
      dom.hpMeter,
      hp,
      max,
      `KEEP ${hp}/${max} ${stageName}`,
      r > 0.5 ? "#22c55e" : r > 0.25 ? "#f59e0b" : "#ef4444",
      pulse
    );
    dom.repairBtn.disabled = phase !== "active" || wf.bondPool < CITADEL_REPAIR_COST || hp >= max;

    if (sim) {
      waveBarFlash = Math.max(0, waveBarFlash - dt);
      drawWaveBar(dom.waveCanvas, sim.getWaveProgress(), phase, waveBarFlash);
      const boss = phase === "active" ? sim.invaders.find((i) => i.isBoss && i.alive) : null;
      dom.bossWrap.classList.toggle("hidden", !boss);
      if (boss) {
        drawMeter(
          dom.bossMeter,
          Math.ceil(boss.hp),
          boss.maxHp,
          `${String(boss.name).toUpperCase()} ${Math.ceil(boss.hp)}/${boss.maxHp}`,
          "#f43f5e"
        );
      }
    }

    const showPhaseBanner = drawPhaseOverlayBanner(dom.phaseCanvas, wf, state.champion, Date.now());
    dom.phaseWrap.classList.toggle("hidden", !showPhaseBanner);
    drawWaveFlash(dom.flashCanvas, flashText, flashSub, flashT);
  }

  function renderStaffBar() {
    if (!state.isAdmin) {
      dom.staffBar.classList.add("hidden");
      return;
    }
    dom.staffBar.classList.remove("hidden");
    dom.staffBar.innerHTML = "";
    dom.staffBar.appendChild(el("span", "defend-staff-label", "TEACHER COMMAND:"));
    const sel = el("select", "defend-staff-select");
    for (const cls of WARFARE_CLASSES) {
      const opt = el("option", "", cls === "staff" ? "staff (Sandbox)" : `Class ${cls}`);
      opt.value = cls;
      opt.selected = (state.warfare?.className || "staff") === cls;
      sel.appendChild(opt);
    }
    sel.addEventListener("change", () => loadWarfare(sel.value, true));
    dom.staffBar.appendChild(sel);

    const addCmd = (text, fn) => {
      const b = btn(text);
      b.addEventListener("click", fn);
      dom.staffBar.appendChild(b);
    };
    addCmd("+200 Bonds", () => sendAdmin("grant_bonds", { delta: 200 }));
    addCmd("Wave 15 Boss", () => sendAdmin("set_wave", { waveNumber: MAX_CAMPAIGN_WAVES }));
    addCmd("Restore / Skip Timer", () => sendAdmin("restore_citadel"));
    addCmd("Test 1h Rebuild", () => sendAdmin("trigger_rebuild"));
    addCmd("Reset Armory", () => sendAdmin("clear_grid"));
    addCmd("Reset Week", () => sendAdmin("rotate_map"));
  }

  /* ---------------------------------------------------------------------- */
  /* 32-Bit Canvas War Council Dock (Metals | Weapons | Troops)             */
  /* ---------------------------------------------------------------------- */

  function renderWarCouncil() {
    if (!state.warfare) return;
    const wf = state.warfare;
    const armory = normalizeArmoryState(wf.armory || wf.grid);
    const activeMetal = getMetal(armory.metalTier);
    const activeWpn = OSRS_WEAPONS_BY_ID[armory.activeWeapon] || OSRS_WEAPONS[0];
    const garrison = getKeepGarrisonConfig(armory);

    dom.council.innerHTML = "";

    // Header + Active Keep Garrison Summary
    const head = el("div", "defend-council-head");
    const titleWrap = el("div", "defend-council-title-wrap");
    titleWrap.append(
      createDefendIconCanvas("metal_shield", 2, activeMetal.hex),
      el("div", "defend-armory-title", "WAR COUNCIL ARMORY"),
      el("span", "defend-hud-pill", `Metal: ${activeMetal.name} | Weapon: ${activeWpn.shortName}`)
    );

    const garSummary = el(
      "div",
      "defend-garrison-summary",
      `Keep Garrison -> Watchtower Archers: ${garrison.watchtowerArchers}/4 | Rooftop Scorpions: ${garrison.rooftopScorpions}/2 | Courtyard Trebuchet: ${garrison.courtyardTrebuchet ? "DEPLOYED" : "Tier 5 Siege"}`
    );
    head.append(titleWrap, garSummary);
    dom.council.appendChild(head);

    // Strictly 3 Clean Category Tabs
    const tabs = el("div", "defend-council-tabs");
    const tabDefs = [
      { id: "metals", label: `Metal (${activeMetal.name})`, icon: "metal_shield", hex: activeMetal.hex },
      {
        id: "weapons",
        label: `Weapons (${armory.unlockedWeapons.length}/${OSRS_WEAPONS.length})`,
        icon: activeWpn.id,
        hex: activeMetal.hex
      },
      { id: "troops", label: "Troops", icon: "barracks", hex: activeMetal.hex }
    ];
    for (const td of tabDefs) {
      const tb = el("button", `defend-council-tab ${state.councilTab === td.id ? "active" : ""}`);
      tb.type = "button";
      tb.append(createDefendIconCanvas(td.icon, 2, td.hex), el("span", "", td.label));
      tb.addEventListener("click", () => {
        state.councilTab = td.id;
        renderWarCouncil();
      });
      tabs.appendChild(tb);
    }
    dom.council.appendChild(tabs);

    // Tab 1: OSRS Metals (Bronze -> Dragon)
    if (state.councilTab === "metals") {
      const grid = el("div", "defend-metals-grid");
      for (const m of OSRS_METALS) {
        const isCurrent = m.tier === armory.metalTier;
        const isForged = m.tier <= armory.metalTier;
        const isNext = m.tier === armory.metalTier + 1;
        const card = el(
          "div",
          `defend-council-card ${isCurrent ? "active-tier" : isForged ? "unlocked" : ""}`.trim()
        );
        const top = el("div", "defend-card-head");
        top.appendChild(createDefendIconCanvas("metal_shield", 3, m.hex));
        const meta = el("div");
        meta.append(
          el("div", "defend-card-title", `${m.tier}. ${m.name}`),
          el("div", "defend-card-sub", isCurrent ? "ACTIVE METAL" : isForged ? "FORGED" : `${m.upgradeCost} Bonds`)
        );
        top.appendChild(meta);

        const stats = el(
          "div",
          "defend-card-stats",
          `HP x${m.hpMult.toFixed(2)} | DMG x${m.dmgMult.toFixed(2)} | Armor +${m.armor}`
        );

        let actionNode;
        if (isCurrent) {
          actionNode = el("div", "defend-badge-tag", "EQUIPPED ON ALL TROOPS");
        } else if (isForged) {
          actionNode = el("div", "defend-badge-tag", "FORGED");
        } else if (isNext) {
          const cost = getMetalUpgradeCost(m.tier);
          const b = btn(`Forge ${m.name} (-${cost})`, "primary", createDefendIconCanvas("metal_shield", 2, m.hex));
          b.disabled = wf.bondPool < cost;
          b.addEventListener("click", () => sendCouncilOrder({ action: "upgrade_metal" }));
          actionNode = b;
        } else {
          actionNode = el("div", "defend-card-desc", `Forge ${getMetal(m.tier - 1).name} first`);
        }

        card.append(top, stats, actionNode);
        grid.appendChild(card);
      }
      dom.council.appendChild(grid);
      return;
    }

    // Tab 2: OSRS Weapons (Unlock & Switch)
    if (state.councilTab === "weapons") {
      const grid = el("div", "defend-weapons-grid");
      for (const wpn of OSRS_WEAPONS) {
        const unlocked = armory.unlockedWeapons.includes(wpn.id);
        const equipped = armory.activeWeapon === wpn.id;
        const card = el(
          "div",
          `defend-council-card ${equipped ? "active-tier" : unlocked ? "unlocked" : ""}`.trim()
        );
        const top = el("div", "defend-card-head");
        top.appendChild(createDefendIconCanvas(wpn.id, 3, activeMetal.hex));
        const meta = el("div");
        meta.append(
          el("div", "defend-card-title", `${activeMetal.name} ${wpn.name}`),
          el("div", "defend-card-sub", equipped ? "ACTIVE LOADOUT" : unlocked ? "UNLOCKED" : `${wpn.unlockCost} Bonds`)
        );
        top.appendChild(meta);

        const desc = el("div", "defend-card-desc", wpn.desc);
        const stats = el(
          "div",
          "defend-card-stats",
          `Spd x${wpn.speedMult.toFixed(2)} | Dmg x${wpn.dmgMult.toFixed(2)} | Crit ${Math.round(wpn.crit * 100)}%`
        );

        let actionNode;
        if (equipped) {
          actionNode = el("div", "defend-badge-tag", "ACTIVE WEAPON");
        } else if (unlocked) {
          const eb = btn(`Equip ${wpn.shortName} (Free)`, "gold");
          eb.addEventListener("click", () => sendCouncilOrder({ action: "equip_weapon", weaponType: wpn.id }));
          actionNode = eb;
        } else {
          const ub = btn(`Unlock (-${wpn.unlockCost} Bonds)`, "primary");
          ub.disabled = wf.bondPool < wpn.unlockCost;
          ub.addEventListener("click", () => sendCouncilOrder({ action: "unlock_weapon", weaponType: wpn.id }));
          actionNode = ub;
        }

        card.append(top, desc, stats, actionNode);
        grid.appendChild(card);
      }
      dom.council.appendChild(grid);
      return;
    }

    // Tab 3: AoE2 Troop Types (Infantry, Cavalry, Archers, Siege)
    const grid = el("div", "defend-troops-grid");
    for (const cat of AOE2_TROOP_CATEGORIES) {
      const catState = armory.troops[cat.id];
      const tier = catState.tier;
      const unlockedLines = getUnlockedLinesForCategory(cat.id, tier);
      const card = el(
        "div",
        `defend-council-card ${tier >= cat.maxTier ? "active-tier" : tier > 0 ? "unlocked" : ""}`.trim()
      );
      const top = el("div", "defend-card-head");
      top.appendChild(createDefendIconCanvas(cat.icon, 3, activeMetal.hex));
      const meta = el("div");
      meta.append(
        el("div", "defend-card-title", `${cat.name} (Tier ${tier}/${cat.maxTier})`),
        el("div", "defend-card-sub", cat.tierLabels[tier] || "")
      );
      top.appendChild(meta);

      const garNote = el("div", "defend-card-garrison", cat.garrisonNote);

      // Troop line priority selector pills
      const pillRow = el("div", "defend-line-pills");
      for (const lineId of cat.lines) {
        const isOpen = unlockedLines.includes(lineId);
        const isSelected = isOpen && catState.activeLine === lineId;
        const unitName = getUnitDisplayName(lineId, armory.metalTier, Math.max(1, tier));
        const p = el(
          "button",
          `defend-line-pill ${isSelected ? "active" : ""} ${!isOpen ? "locked" : ""}`.trim(),
          isOpen ? unitName : `${AOE2_UNIT_LINES[lineId].names[0]} (T${AOE2_UNIT_LINES[lineId].unlockTier})`
        );
        p.type = "button";
        p.title = AOE2_UNIT_LINES[lineId].desc;
        if (isOpen && !isSelected) {
          p.addEventListener("click", () =>
            sendCouncilOrder({ action: "select_troop_line", category: cat.id, unitLine: lineId })
          );
        }
        pillRow.appendChild(p);
      }

      if (tier > 0 && catState.activeLine) {
        const sample = computeUnitStats(catState.activeLine, armory.metalTier, armory.activeWeapon, tier);
        card.append(
          top,
          garNote,
          el(
            "div",
            "defend-card-stats",
            `Lead Rally: ${sample.name} (HP ${sample.hp} | DMG ${sample.dmg} | Arm ${sample.armor})`
          ),
          pillRow
        );
      } else {
        card.append(top, garNote, pillRow);
      }

      if (tier < cat.maxTier) {
        const nextTier = tier + 1;
        const cost = getTroopCategoryUpgradeCost(cat.id, nextTier);
        const label = tier === 0 ? `Unlock ${cat.name} (-${cost})` : `Upgrade Tier ${nextTier} (-${cost})`;
        const ub = btn(label, "primary");
        ub.disabled = wf.bondPool < cost;
        ub.addEventListener("click", () => sendCouncilOrder({ action: "upgrade_troop_tier", category: cat.id }));
        card.appendChild(ub);
      } else {
        card.appendChild(el("div", "defend-badge-tag", "MAX IMPERIAL TIER"));
      }
      grid.appendChild(card);
    }
    dom.council.appendChild(grid);
  }

  function renderTicker() {
    dom.tickerList.innerHTML = "";
    const logs = state.logs || [];
    if (!logs.length) {
      dom.tickerList.appendChild(
        el("div", "defend-ticker-row", "No orders yet. Upgrade the War Council or clear English games to deposit Bonds!")
      );
      return;
    }
    for (const log of logs) {
      const row = el("div", "defend-ticker-row");
      row.appendChild(el("span", "", log.detail_text));
      if (log.bonds_delta) {
        row.appendChild(
          el(
            "span",
            `defend-ticker-delta ${log.bonds_delta > 0 ? "pos" : "neg"}`,
            `${log.bonds_delta > 0 ? "+" : ""}${log.bonds_delta}`
          )
        );
      }
      dom.tickerList.appendChild(row);
    }
  }

  function renderAll() {
    renderStaffBar();
    renderStrip();
    renderBanner();
    renderHud();
    renderWarCouncil();
    drawTopDefendersPlaque(dom.plaqueCanvas, state);
    renderTicker();
  }

  /* ---------------------------------------------------------------------- */
  /* Data sync                                                              */
  /* ---------------------------------------------------------------------- */

  function startSim(wf, champion) {
    const armory = normalizeArmoryState(wf.armory || wf.grid);
    const phase = wf.status || "active";
    sim = new DefendBattleSim({
      mapId: wf.mapId,
      waveNumber: wf.waveNumber,
      armory,
      champion,
      phase,
      citadelHp: wf.citadelHp,
      maxCitadelHp: wf.maxCitadelHp
    });
    world?.clearSimEntities();
    world?.setWorldPhase(phase, armory);
    if (!audio.isMuted() && phase === "active") {
      audio.startBgm({ isBoss: wf.waveNumber % 5 === 0 });
    }
  }

  function applyWarfareData(data, { forceRebuild = false, fromReport = false } = {}) {
    if (!data?.warfare) return;
    const prev = state.warfare;
    const wf = data.warfare;
    const armory = normalizeArmoryState(wf.armory || wf.grid);
    wf.armory = armory;

    state.warfare = wf;
    if ("champion" in data) state.champion = data.champion || null;
    state.logs = data.logs || state.logs;
    state.topDefenders = data.topDefenders || state.topDefenders;
    if (typeof data.myBondsContributed === "number") state.myBondsContributed = data.myBondsContributed;
    if (typeof data.isAdmin === "boolean") state.isAdmin = data.isAdmin;
    state.activeClass = wf.className;

    const mapChanged = !prev || prev.mapId !== wf.mapId || prev.className !== wf.className || forceRebuild;
    const phase = wf.status || "active";
    if (world && mapChanged) {
      world.loadMap(wf.mapId, wf.className, CLASS_BANNER_COLORS[wf.className] || "#38bdf8");
      startSim(wf, state.champion);
    } else if (sim) {
      sim.syncLoadout(armory, state.champion);
      if (sim.phase !== phase) {
        sim.setPhase(phase, { citadelHp: wf.citadelHp });
      }
      if (!fromReport && reportQueue.length === 0 && !reporting && wf.waveNumber !== sim.waveNumber && phase === "active") {
        sim.setWave(wf.waveNumber, wf.citadelHp);
      }
      world?.setWorldPhase(phase, armory);
    }
    renderAll();
  }

  async function loadWarfare(requestedClass = "", forceRebuild = false) {
    const cls = requestedClass || state.activeClass;
    try {
      const res = await fetch(`/api/warfare${cls ? `?class=${encodeURIComponent(cls)}` : ""}`, {
        credentials: "same-origin",
        cache: "no-store"
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (data?.error) onNotify(data.error);
        return;
      }
      applyWarfareData(data, { forceRebuild });
    } catch {
      toast("Connection hiccup while syncing the battlefield.");
    }
  }

  async function postJson(url, body) {
    const res = await fetch(url, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ className: state.warfare?.className, ...body })
    });
    const data = await res.json().catch(() => null);
    return { res, data };
  }

  async function sendCouncilOrder(payload) {
    audio.unlock();
    try {
      const { res, data } = await postJson("/api/warfare/build", payload);
      if (!res.ok || !data?.ok) {
        toast(data?.error || "Unable to complete that War Council order.");
        if (res.status === 409) void loadWarfare();
        return;
      }
      const nextArmory = normalizeArmoryState(data.warfare?.armory || data.warfare?.grid);
      if (payload.action === "upgrade_metal") {
        audio.playForgeClang(nextArmory.metalTier || 2);
      } else if (payload.action === "repair_citadel") {
        audio.playRepairHammer();
        world?.triggerRepair();
        sim?.setCitadelHp(data.warfare.citadelHp, data.warfare.maxCitadelHp);
      } else if (payload.action === "upgrade_troop_tier" || payload.action === "unlock_weapon") {
        audio.playUpgrade();
      } else {
        audio.playBuild();
      }
      applyWarfareData(data);
      if (data.actionMessage) toast(data.actionMessage);
    } catch {
      toast("Network error while sending War Council orders.");
    }
  }

  async function sendAdmin(action, extra = {}) {
    try {
      const { res, data } = await postJson("/api/warfare/admin", { action, ...extra });
      if (!res.ok || !data?.ok) {
        toast(data?.error || "Teacher command failed.");
        return;
      }
      audio.playBondDeposit();
      if (sim && (action === "set_wave" || action === "rotate_map" || action === "restore_citadel" || action === "trigger_rebuild")) {
        sim.setWave(data.warfare.waveNumber, data.warfare.citadelHp);
        sim.setPhase(data.warfare.status || "active", { citadelHp: data.warfare.citadelHp });
        if (action === "restore_citadel") world?.triggerRepair();
      }
      applyWarfareData(data, { forceRebuild: action === "rotate_map" });
      toast(`Teacher command '${action}' applied.`);
    } catch {
      toast("Network error running teacher command.");
    }
  }

  async function processReports() {
    if (reporting || !reportQueue.length) return;
    reporting = true;
    const job = reportQueue.shift();
    try {
      const { res, data } = await postJson("/api/warfare/wave-result", job);
      if (res.ok && data?.ok) {
        if (job.outcome === "defeat") {
          sim?.resetAfterDefeat(data.warfare.waveNumber, 0);
        } else if (job.campaignVictory) {
          audio.playVictoryFanfare();
          audio.playVictoryFirework();
          world?.triggerVictoryCelebration();
          if (data.victoryReward?.awarded) {
            const champExtra = data.victoryReward.champion?.label
              ? ` | Champion ${data.victoryReward.champion.label}: +500 Coins!`
              : "";
            toast(`VICTORY! +300 Coins to Class ${data.warfare.className}${champExtra}`);
          }
        } else if (sim) {
          if (!data.alreadyRecorded && data.warfare.citadelHp > job.citadelHp) {
            sim.setCitadelHp(sim.citadelHp + (data.warfare.citadelHp - job.citadelHp));
          }
          if (data.warfare.waveNumber > sim.waveNumber) sim.setWave(data.warfare.waveNumber);
        }
        if (data.milestoneBonds) {
          audio.playBondDeposit();
          if (!job.campaignVictory) {
            toast(`Wave ${job.waveNumber} cleared! +${data.milestoneBonds} Class Bonds`);
          }
        }
        applyWarfareData(data, { fromReport: true });
      }
    } catch {
      // Next 15s sync will reconcile
    } finally {
      reporting = false;
      if (reportQueue.length) void processReports();
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Sim events                                                             */
  /* ---------------------------------------------------------------------- */

  function handleEvents(events) {
    let sounds = 0;
    const play = (name, fn) => {
      if (sounds >= 4) return;
      sounds += 1;
      sfx(name, fn);
    };
    for (const ev of events) {
      switch (ev.type) {
        case "wave_cleared":
          reportQueue.push({
            waveNumber: ev.waveNumber,
            outcome: "victory",
            campaignVictory: Boolean(ev.campaignVictory),
            citadelHp: Math.ceil(sim.citadelHp)
          });
          void processReports();
          waveBarFlash = 1.3;
          if (ev.campaignVictory) {
            flash("CAMPAIGN VICTORY!", `+300 Coins for your class (+500 Coins for Top Contributor)!`);
            audio.playVictoryFanfare();
            audio.setBossMode(false);
          } else {
            const bossHint =
              ev.nextWave === MAX_CAMPAIGN_WAVES
                ? ` - FINAL BOSS: ${getMapById(state.warfare?.mapId).finalBossName}!`
                : ev.nextWave % 5 === 0
                  ? " - VANGUARD BOSS INCOMING!"
                  : "!";
            flash(`WAVE ${ev.waveNumber} CLEARED`, `Wave ${ev.nextWave}/${MAX_CAMPAIGN_WAVES} incoming${bossHint}`);
            audio.playWaveCleared();
            audio.setBossMode(ev.nextWave % 5 === 0);
          }
          break;
        case "wave_defeat":
          flash("THE KEEP HAS FALLEN", "Raising scaffolding for a 1-hour rebuild (+5m rally timer)...");
          audio.playAlarmHorn();
          reportQueue.push({ waveNumber: ev.waveNumber, outcome: "defeat", citadelHp: 0 });
          void processReports();
          break;
        case "boss_arrival":
          flash(ev.isFinalBoss ? `FINAL BOSS: ${String(ev.name).toUpperCase()}` : String(ev.name).toUpperCase(), `Wave ${ev.waveNumber}/${MAX_CAMPAIGN_WAVES}`);
          audio.playBossSiren();
          audio.setBossMode(true);
          break;
        case "champion_rally":
          play("champ", () => audio.playChampionRally());
          break;
        case "portcullis_shockwave":
          play("shock", () => audio.playPortcullisShockwave());
          break;
        case "melee_clash":
          if (ev.weapon === "mace" || ev.trample) play("crunch", () => audio.playMaceCrunch());
          else play("clash", () => audio.playSwordClash());
          break;
        case "projectile_fired":
          if (ev.lineId === "hand_cannoneer") play("boom", () => audio.playCannonBoom());
          else if (ev.kind === "arrow" || ev.kind === "javelin" || ev.kind === "stone") play("bow", () => audio.playBowTwang());
          break;
        case "trebuchet_launch":
        case "keep_trebuchet_fire":
          play("treb", () => audio.playTrebuchetLaunch());
          break;
        case "boulder_impact":
          play("thud", () => audio.playBoulderThud());
          break;
        case "ram_thump":
          play("ram", () => audio.playRamThump());
          break;
        case "bot_gear_burst":
          play("gear", () => audio.playGearBurst());
          break;
        case "soldier_parachute":
          play("chute", () => audio.playParachutePop());
          break;
        case "chain_lightning":
        case "starfall":
          play("zap", () => audio.playChainLightning());
          break;
        case "citadel_hit":
          if (ev.ratio <= 0.25) play("alarm", () => audio.playCitadelAlarm());
          break;
        default:
          break;
      }
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Frame loop (pauses whenever document.hidden)                           */
  /* ---------------------------------------------------------------------- */

  function frame(now) {
    if (!mounted) return;
    rafId = requestAnimationFrame(frame);
    if (document.hidden) {
      lastFrame = now;
      return;
    }
    const dt = lastFrame ? Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000)) : 1 / 60;
    lastFrame = now;
    flashT = Math.max(0, flashT - dt);

    if (sim) {
      if (sim.phase !== "rebuilding" && sim.status !== "defeat") {
        const steps = state.speed === 2 ? 2 : 1;
        for (let s = 0; s < steps; s += 1) sim.step(dt);
      }
      const events = sim.consumeEvents();
      if (events.length) {
        world?.processSimEvents(events);
        handleEvents(events);
      }
      world?.syncSimState(sim, dt * state.speed);
      const ratio = sim.phase === "rebuilding" ? 0 : sim.citadelHp / Math.max(1, sim.maxCitadelHp);
      world?.updateCitadelVisuals(ratio);
      const stage = ratio > 0.75 ? 0 : ratio > 0.5 ? 1 : ratio > 0.25 ? 2 : 3;
      if (sim.phase === "active" && stage === 3 && lastStage !== 3) audio.playAlarmHorn();
      lastStage = stage;
    }

    hudAcc += dt;
    if (hudAcc >= 0.1) {
      renderHud(hudAcc);
      hudAcc = 0;
    }
    world?.render(dt);
  }

  function onResize() {
    if (!world || !dom.vp) return;
    const r = dom.vp.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) world.setSize(r.width, r.height);
  }

  function onVisibility() {
    if (document.hidden) audio.stopBgm();
    else if (mounted && !audio.isMuted()) {
      audio.startBgm({ isBoss: Boolean(sim && sim.waveNumber % 5 === 0) });
    }
  }

  function onLiveStatus(e) {
    const d = e?.detail;
    if (mounted && d?.authenticated && d?.role === "student" && d?.active && d?.room?.pin) {
      audio.stopBgm();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  return {
    mount(targetClass = "") {
      if (mounted) {
        if (targetClass && targetClass !== state.activeClass) void loadWarfare(targetClass, true);
        return;
      }
      mounted = true;
      window.addEventListener("live:status", onLiveStatus);
      buildShell();
      if (!audio.isMuted()) audio.startBgm();
      import("./defend-3d-world.js")
        .then(({ Defend3DWorld }) => {
          if (!mounted || !dom.glCanvas) return;
          world = new Defend3DWorld({ canvas: dom.glCanvas });
          onResize();
          if (!rafId) {
            lastFrame = performance.now();
            rafId = requestAnimationFrame(frame);
          }
        })
        .catch(() => {
          onNotify?.("3D Defend view requires a newer Safari/WebGL browser.");
        });
      onResize();
      window.addEventListener("resize", onResize);
      document.addEventListener("visibilitychange", onVisibility);
      lastFrame = performance.now();
      rafId = requestAnimationFrame(frame);
      pollTimer = setInterval(() => {
        if (mounted && !document.hidden) void loadWarfare();
      }, 15000);
      clockTimer = setInterval(() => {
        if (mounted && !document.hidden) {
          renderBanner();
          renderHud(0);
        }
      }, 1000);
      const u = getUser?.();
      const isStaff =
        u?.role === "admin" || u?.role === "teacher" || String(u?.class || "").toLowerCase() === "staff";
      void loadWarfare(targetClass || (isStaff ? "staff" : u?.class || ""));
    },
    unmount() {
      if (!mounted) return;
      mounted = false;
      sim = null;
      reportQueue.length = 0;
      audio.stopBgm();
      if (rafId) cancelAnimationFrame(rafId);
      clearInterval(pollTimer);
      clearInterval(clockTimer);
      rafId = null;
      pollTimer = null;
      clockTimer = null;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("live:status", onLiveStatus);
      document.removeEventListener("visibilitychange", onVisibility);
      world?.dispose();
      world = null;
      state.warfare = null;
      container.innerHTML = "";
    }
  };
}
