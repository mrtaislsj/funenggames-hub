// Pure HTML5 <canvas> HUD, AoE2 x OSRS Armory, Pad Inspector, Top Defenders Plaque & Teacher Controls for DEFEND!
// Strictly ZERO Unicode Emojis and ZERO SVG elements anywhere.
// Every icon, metal crest, weapon badge, weekly banner, wave bar, and meter is drawn on HTML5 canvas
// with ctx.imageSmoothingEnabled = false.

import { createDefendAudio } from "./defend-audio.js";
import { Defend3DWorld } from "./defend-3d-world.js";
import { getMapById } from "./defend-maps.js";
import { DefendBattleSim } from "./defend-sim.js";
import {
  AOE2_BUILDINGS,
  AOE2_BUILDINGS_BY_ID,
  AOE2_UNIT_LINES,
  CITADEL_REPAIR_COST,
  CLASS_BANNER_COLORS,
  computeUnitStats,
  formatCampaignCountdown,
  getBuildingRefund,
  getMetal,
  getMetalUpgradeCost,
  getUnitDisplayName,
  getWeeklyMapWindow,
  LOADOUT_SWAP_COST,
  MAX_METAL_TIER,
  OSRS_METALS,
  OSRS_WEAPONS,
  OSRS_WEAPONS_BY_ID,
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
  wave_flag: [".KK.........", ".KRKKKKKK...", ".KRRRRRRRK..", ".KRRYYYYRK..", ".KRRRRRRRK..", ".KRKKKKKK...", ".KK.........", ".KK.........", ".KK.........", "KKKK........", "............", "............"],
  citadel_hp: ["K.K.KKKK.K.K", "KSKKSSSSKKSK", "KSSSSSSSSSSK", "KSSGGGGGGSSK", "KSSGGGGGGSSK", "KSSSSKKSSSSK", "KSSSKMMKSSSK", "KSSSKMMKSSSK", "KSSSKMMKSSSK", "KKKKKKKKKKKK", "............", "............"],
  clock_hkt: ["...KKKKKK...", "..KCCCCCCK..", ".KCWWWWWWCK.", "KCWWWKWWWWCK", "KCWWWKWWWWCK", "KCWWWKKKWWCK", "KCWWWWWWWWCK", ".KCWWWWWWCK.", "..KCCCCCCK..", "...KKKKKK...", "............", "............"],
  trophy: ["KKKKKKKKKKKK", "KYYYYYYYYYYK", "KYYWYYYYWYYK", ".KYYYYYYYYK.", "..KYYYYYYK..", "...KYYYYK...", "....KYYK....", "....KYYK....", "..KKTTTTKK..", ".KKKKKKKKKK.", "............", "............"],
  audio_on: ["....KK..C...", "...KWWK..C..", ".KKWWWK.C.C.", "KWWWWWK.C.C.", "KWWWWWK.C.C.", ".KKWWWK.C.C.", "...KWWK..C..", "....KK..C...", "............", "............", "............", "............"],
  audio_off: ["....KK......", "...KWWK.R.R.", ".KKWWWK..R..", "KWWWWWK.R.R.", "KWWWWWK.....", ".KKWWWK.....", "...KWWK.....", "....KK......", "............", "............", "............", "............"],
  boss_mech: ["..KKKKKKKK..", ".KSSSSSSSSK.", "KSSRRRRRRSSK", "KSSSWWWWSKSK", "KSSSSSSSSSSK", "KYYSSSSSSYYK", "KSSKSSSSKSSK", ".KSSSSSSSSK.", "..KK....KK..", "............", "............", "............"],
  repair_hammer: ["..KKKKKK....", ".KSSSSSSK...", ".KSSSSSSK...", "..KKKMKK....", "....KMK.....", "....KMK..Y..", "....KMK.YYY.", "....KMK..Y..", "....KMK.....", "....KKK.....", "............", "............"],
  zoom_in: ["...KKKK.....", "..KWWWWK....", ".KWWKKWWK...", ".KWKKKKWK...", ".KWWKKWWK...", "..KWWWWK....", "...KKKKKK...", ".......KMK..", "........KMK.", ".........KK.", "............", "............"],
  zoom_out: ["...KKKK.....", "..KWWWWK....", ".KWWWWWWK...", ".KWKKKKWK...", ".KWWWWWWK...", "..KWWWWK....", "...KKKKKK...", ".......KMK..", "........KMK.", ".........KK.", "............", "............"],
  overview: ["KKKKKKKKKKKK", "KGGGGEGGGGGK", "KGGEEEGGTTGK", "KGGGEGGGTTGK", "KMMMMMMMMMMK", "KGGGGGGEGGGK", "KGCCGGGEEGGK", "KGCCGGGGGGGK", "KKKKKKKKKKKK", "............", "............", "............"],
  keep_focus: ["..K..KK..K..", "..KKKSSKKK..", "..KSSSSSSK..", "..KSSKKSSK..", "..KSSKKSSK..", ".KKKKKKKKKK.", ".KSSSSSSSSK.", ".KSSSMMSSSK.", ".KSSSMMSSSK.", ".KKKKKKKKKK.", "............", "............"],
  // 4 AoE2 buildings
  barracks: [".....KK.....", "...KKRRKK...", "..KRRRRRRK..", ".KRRRRRRRRK.", "KKKKKKKKKKKK", ".KTTTTTTTTK.", ".KTXKTTKXTK.", ".KTXKMMKXTK.", ".KTTKMMKTTK.", "KKKKKKKKKKKK", "............", "............"],
  stable: ["....KKKKKK..", "...KMMMMMMK.", "..KMMMMMMMMK", ".KKKKKKKKKKK", ".KTTTTTTTTK.", "KTKTKTMMTTK.", "KTKTKTMMTTK.", "KKKKKKKKKKK.", "..YY..YY....", "............", "............", "............"],
  archery_range: ["KK.......KK.", "KMKKKKKKKMK.", "KMEEEEEEEMK.", "KM.......MK.", "KM..KWWK.MK.", "KM.KWRRWKMK.", "KM.KWRYWKMK.", "KM..KWWK.MK.", "KKKKKKKKKKK.", "............", "............", "............"],
  siege_workshop: ["......KKK...", ".....KMMK...", "..KKKKMK....", ".KNNNNNNK...", "KNNNNNNNNK..", "KNKXXKNNNK..", "KNKXXKNKKKK.", "KNNNNNNKXXK.", "KKKKKKKKXXK.", ".......KKKK.", "............", "............"],
  // OSRS metal shield
  metal_shield: [".KKKKKKKKKK.", "KXXXXXXXXXXK", "KXWWXXXXXXXK", "KXWXXXXXXXXK", "KXXXXXXXXXXK", "KXXXXXXXXXXK", ".KXXXXXXXXK.", "..KXXXXXXK..", "...KXXXXK...", "....KKKK....", "............", "............"],
  // 5 OSRS weapons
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

function drawWeeklyBanner(cvs, mapName, bannerColor, win) {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const { width: w, height: h } = cvs;
  ctx.clearRect(0, 0, w, h);
  // Ribbon banner with notched ends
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
  ctx.font = "900 12px Nunito, sans-serif";
  ctx.fillText(`WEEKLY BATTLEFIELD: ${String(mapName).toUpperCase()}`, w / 2, 16);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "800 11px Nunito, sans-serif";
  ctx.fillText(`Same map for every class | Rotates Mon 00:00 HKT in ${formatCampaignCountdown(win.remainingMs)}`, w / 2, 32);
}

function drawWaveBar(cvs, prog, flash) {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const { width: w, height: h } = cvs;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(8, 15, 36, 0.9)";
  ctx.fillRect(0, 0, w, h);
  const ratio = prog.quota > 0 ? prog.defeated / prog.quota : 0;
  const boss = prog.waveNumber % 5 === 0;
  ctx.fillStyle = boss ? "#f43f5e" : "#38bdf8";
  ctx.fillRect(2, 2, Math.round((w - 4) * ratio), h - 4);
  if (flash > 0) {
    ctx.fillStyle = `rgba(250, 204, 21, ${flash * 0.55})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.strokeStyle = boss ? "#f43f5e" : "#facc15";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 11px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${boss ? "BOSS " : ""}WAVE ${prog.waveNumber}: ${prog.defeated}/${prog.quota} ENEMIES DEFEATED`, w / 2, h / 2 + 0.5);
}

function drawWaveFlash(cvs, text, sub, alpha) {
  const ctx = cvs.getContext("2d");
  const { width: w, height: h } = cvs;
  ctx.clearRect(0, 0, w, h);
  if (alpha <= 0) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = "rgba(8, 15, 36, 0.85)";
  ctx.fillRect(0, 10, w, h - 20);
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 10, w, 4);
  ctx.fillRect(0, h - 14, w, 4);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fef08a";
  ctx.font = "900 30px Nunito, sans-serif";
  ctx.fillText(text, w / 2, h / 2 - 8);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "800 14px Nunito, sans-serif";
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
  ctx.font = "900 15px Nunito, sans-serif";
  ctx.fillText(`TOP DEFENDERS - CLASS ${String(cls).toUpperCase()}`, 78, 26);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 11.5px Nunito, sans-serif";
  ctx.fillText(`This week (resets Mon 00:00 HKT) | Your Bonds: ${state.myBondsContributed || 0}`, 78, 44);
  const list = state.topDefenders || [];
  if (!list.length) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 13px Nunito, sans-serif";
    ctx.fillText("Finish any English game to deposit +10 to +25 Bonds for your class!", 20, 96);
    return;
  }
  const rankColors = ["#facc15", "#e2e8f0", "#fb923c", "#38bdf8", "#a855f7"];
  list.slice(0, 5).forEach((row, i) => {
    const y = 64 + i * 32;
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(16, y, w - 32, 26);
    ctx.fillStyle = rankColors[i];
    ctx.fillRect(16, y, 6, 26);
    ctx.font = "900 12.5px Nunito, sans-serif";
    ctx.fillText(`#${i + 1}`, 30, y + 14);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 12.5px Nunito, sans-serif";
    const num = Number(row.class_number) > 0 ? `No.${row.class_number} ` : "";
    ctx.fillText(`${num}${row.display_name || row.login_id}`, 64, y + 14);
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
  let defeatPause = 0;
  const sfxLast = {};
  const reportQueue = [];
  let reporting = false;
  let lastStage = 0;
  let lastRotationFetch = 0;

  const state = {
    warfare: null,
    logs: [],
    topDefenders: [],
    myBondsContributed: 0,
    isAdmin: false,
    activeClass: "",
    selectedSlotId: null,
    buildIntent: "barracks",
    speed: 1
  };
  let dom = {};

  function toast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.remove("hidden");
    clearTimeout(dom.toastTimer);
    dom.toastTimer = setTimeout(() => dom.toast?.classList.add("hidden"), 3200);
  }

  function flash(text, sub) {
    flashText = text;
    flashSub = sub;
    flashT = 2.4;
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
    hpMeter.width = 150;
    hpMeter.height = 18;
    hpPill.appendChild(hpMeter);
    const repairBtn = btn(`Repair (-${CITADEL_REPAIR_COST})`, "", createDefendIconCanvas("repair_hammer", 2));
    hpPill.appendChild(repairBtn);
    hudLeft.append(bondsPill, hpPill);

    const bannerCanvas = el("canvas", "defend-pixel-canvas defend-week-banner");
    bannerCanvas.width = 430;
    bannerCanvas.height = 42;
    const waveCanvas = el("canvas", "defend-pixel-canvas defend-wave-bar");
    waveCanvas.width = 360;
    waveCanvas.height = 20;
    hudCenter.append(bannerCanvas, waveCanvas);

    const speedBtn = btn("1x Speed");
    const muteIcon = el("b", "defend-mute-icon");
    muteIcon.appendChild(createDefendIconCanvas("audio_on", 2));
    const muteBtn = btn("Sound");
    muteBtn.prepend(muteIcon);
    const earnBtn = btn("+ Earn Bonds");
    hudRight.append(speedBtn, muteBtn, earnBtn);
    hudTop.append(hudLeft, hudCenter, hudRight);
    vp.appendChild(hudTop);

    const bossWrap = el("div", "defend-boss-bar-wrap hidden");
    bossWrap.appendChild(createDefendIconCanvas("boss_mech", 2));
    const bossMeter = el("canvas", "defend-pixel-canvas");
    bossMeter.width = 240;
    bossMeter.height = 20;
    bossWrap.appendChild(bossMeter);
    vp.appendChild(bossWrap);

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

    const inspector = el("div", "defend-inspector-dock hidden");
    vp.appendChild(inspector);
    const toastEl = el("div", "defend-toast hidden");
    vp.appendChild(toastEl);

    const armory = el("div", "defend-armory-panel");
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

    shell.append(staffBar, strip, vp, armory, social);
    container.appendChild(shell);

    dom = {
      vp, glCanvas, staffBar, stripLeft, stripRight, bondsTxt, hpMeter, repairBtn, bannerCanvas, waveCanvas,
      speedBtn, muteBtn, muteIcon, earnBtn, bossWrap, bossMeter, flashCanvas, inspector, toast: toastEl,
      armory, plaqueCanvas, tickerList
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
    repairBtn.addEventListener("click", () => sendBuild({ action: "repair_citadel", citadelHp: sim ? Math.ceil(sim.citadelHp) : undefined }));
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
    dom.stripLeft.innerHTML = "";
    dom.stripRight.innerHTML = "";
    const clsPill = el("span", "defend-hud-pill", `Class ${String(wf.className).toUpperCase()} Keep`);
    clsPill.style.borderColor = CLASS_BANNER_COLORS[wf.className] || "#38bdf8";
    const mod = el("span", "defend-hud-pill", wf.modifier?.title || "Tactical Arena");
    mod.title = wf.modifier?.desc || "";
    dom.stripLeft.append(clsPill, mod);
    const rec = el("span", "defend-hud-pill", `Best Wave ${wf.highestWave} | Wins ${wf.winsCount} | Falls ${wf.lossesCount}`);
    rec.prepend(createDefendIconCanvas("trophy", 2));
    dom.stripRight.appendChild(rec);
  }

  function renderBanner() {
    if (!state.warfare || !dom.bannerCanvas) return;
    const win = getWeeklyMapWindow(Date.now());
    drawWeeklyBanner(dom.bannerCanvas, state.warfare.mapName, getMapById(state.warfare.mapId).bannerColor, win);
    if (win.mapId !== state.warfare.mapId && mounted && Date.now() - lastRotationFetch > 30000) {
      lastRotationFetch = Date.now();
      void loadWarfare();
    }
  }

  function renderHud(dt = 0) {
    if (!state.warfare) return;
    dom.bondsTxt.textContent = `${state.warfare.bondPool} Bonds`;
    const hp = sim ? Math.ceil(sim.citadelHp) : state.warfare.citadelHp;
    const max = sim ? sim.maxCitadelHp : state.warfare.maxCitadelHp;
    const r = hp / Math.max(1, max);
    const pulse = r <= 0.25 ? 0.5 + 0.5 * Math.sin(performance.now() / 160) : 0;
    const stageName = r > 0.75 ? "Pristine" : r > 0.5 ? "Cracked" : r > 0.25 ? "Crumbling" : "BURNING";
    drawMeter(dom.hpMeter, hp, max, `KEEP ${hp}/${max} ${stageName}`, r > 0.5 ? "#22c55e" : r > 0.25 ? "#f59e0b" : "#ef4444", pulse);
    dom.repairBtn.disabled = state.warfare.bondPool < CITADEL_REPAIR_COST || hp >= max;
    if (sim) {
      waveBarFlash = Math.max(0, waveBarFlash - dt);
      drawWaveBar(dom.waveCanvas, sim.getWaveProgress(), waveBarFlash);
      const boss = sim.invaders.find((i) => i.isBoss);
      dom.bossWrap.classList.toggle("hidden", !boss);
      if (boss) drawMeter(dom.bossMeter, Math.ceil(boss.hp), boss.maxHp, `MEGABOT ${Math.ceil(boss.hp)}/${boss.maxHp}`, "#f43f5e");
    }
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
    const add = (text, fn) => {
      const b = btn(text);
      b.addEventListener("click", fn);
      dom.staffBar.appendChild(b);
    };
    add("+100 Bonds", () => sendAdmin("grant_bonds", { delta: 100 }));
    add("Boss Wave", () => sendAdmin("set_wave", { waveNumber: Math.ceil(((sim?.waveNumber || 1) + 1) / 5) * 5 }));
    add("Restore Keep", () => sendAdmin("restore_citadel"));
    add("Damage Keep -30% (Test)", () => {
      if (sim) sim.setCitadelHp(Math.max(1, sim.citadelHp - sim.maxCitadelHp * 0.3));
    });
    add("Clear Buildings", () => sendAdmin("clear_grid"));
    add("Reset Week", () => sendAdmin("rotate_map"));
  }

  function inspectorRow(label) {
    const row = el("div", "defend-inspector-row");
    if (label) row.appendChild(el("span", "defend-inspector-label", label));
    return row;
  }

  function renderInspector() {
    const slotId = state.selectedSlotId;
    if (!slotId || !state.warfare) {
      dom.inspector.classList.add("hidden");
      return;
    }
    const wf = state.warfare;
    const map = getMapById(wf.mapId);
    const pad = map.padsById[slotId];
    if (!pad) {
      dom.inspector.classList.add("hidden");
      return;
    }
    dom.inspector.classList.remove("hidden");
    dom.inspector.innerHTML = "";
    const head = el("div", "defend-inspector-info");
    const textWrap = el("div");
    const title = el("div", "defend-inspector-title");
    const sub = el("div", "defend-inspector-sub");
    textWrap.append(title, sub);
    const close = btn("Close");
    close.addEventListener("click", () => {
      state.selectedSlotId = null;
      world?.selectSlot(null);
      renderInspector();
    });
    const padTag = pad.highGround ? " [Cliff: +25% archer range]" : pad.rear ? " [Rear siege pad]" : "";
    const entry = (wf.grid || []).find((g) => g.padId === slotId);

    if (!entry) {
      head.appendChild(createDefendIconCanvas(state.buildIntent, 3));
      title.textContent = `Empty Build Pad ${slotId.replace("pad_", "#")}${padTag}`;
      sub.textContent = "Construct an AoE2 production building. It starts at Bronze and auto-trains troops.";
      head.appendChild(textWrap);
      const row = inspectorRow();
      for (const b of AOE2_BUILDINGS) {
        const bb = btn(`${b.name} (${b.cost})`, b.id === state.buildIntent ? "primary" : "", createDefendIconCanvas(b.id, 2));
        bb.disabled = wf.bondPool < b.cost;
        bb.addEventListener("click", () => sendBuild({ action: "build", padId: slotId, buildingType: b.id, unitLine: b.lines[0], weaponType: "scimitar" }));
        row.appendChild(bb);
      }
      row.appendChild(close);
      dom.inspector.append(head, row);
      return;
    }

    const def = AOE2_BUILDINGS_BY_ID[entry.buildingType];
    const metal = getMetal(entry.metalTier || 1);
    const stats = computeUnitStats(entry.unitLine, metal.tier, entry.weaponType || "scimitar");
    head.appendChild(createDefendIconCanvas(def.id, 3));
    head.appendChild(createDefendIconCanvas("metal_shield", 3, metal.hex));
    title.textContent = `${def.name} - ${metal.name} (Tier ${metal.tier}/${MAX_METAL_TIER})${padTag}`;
    sub.textContent = `Training ${stats.name}: HP ${stats.hp} | DMG ${stats.dmg} | Armor ${stats.armor} | Range ${stats.range.toFixed(1)}${stats.weaponId ? ` | ${OSRS_WEAPONS_BY_ID[stats.weaponId].name}` : ""}`;
    head.appendChild(textWrap);

    const row1 = inspectorRow();
    if (metal.tier < MAX_METAL_TIER) {
      const next = getMetal(metal.tier + 1);
      const cost = getMetalUpgradeCost(next.tier);
      const fb = btn(`Forge ${next.name} (-${cost})`, "primary", createDefendIconCanvas("metal_shield", 2, next.hex));
      fb.disabled = wf.bondPool < cost;
      fb.addEventListener("click", () => sendBuild({ action: "upgrade_metal", padId: slotId }));
      row1.appendChild(fb);
    } else {
      row1.appendChild(el("span", "defend-hud-pill bonds-pill", "MAX: Dragon metal forged"));
    }
    const refund = getBuildingRefund(entry);
    const db = btn(`Demolish (+${refund})`);
    db.addEventListener("click", () => sendBuild({ action: "demolish", padId: slotId }));
    row1.append(db, close);

    const row2 = inspectorRow(`Troop line (${LOADOUT_SWAP_COST} to switch):`);
    for (const lineId of def.lines) {
      const lb = btn(getUnitDisplayName(lineId, metal.tier), lineId === entry.unitLine ? "active" : "");
      lb.title = AOE2_UNIT_LINES[lineId].desc;
      lb.disabled = lineId !== entry.unitLine && wf.bondPool < LOADOUT_SWAP_COST;
      lb.addEventListener("click", () => {
        if (lineId !== entry.unitLine) sendBuild({ action: "set_loadout", padId: slotId, unitLine: lineId });
      });
      row2.appendChild(lb);
    }
    dom.inspector.append(head, row1, row2);

    if (AOE2_UNIT_LINES[entry.unitLine]?.usesWeapon) {
      const row3 = inspectorRow(`OSRS weapon (${LOADOUT_SWAP_COST} to switch):`);
      for (const wpn of OSRS_WEAPONS) {
        const current = (entry.weaponType || "scimitar") === wpn.id;
        const wb = btn(wpn.name, current ? "active" : "", createDefendIconCanvas(wpn.id, 2, metal.hex));
        wb.title = wpn.desc;
        wb.disabled = !current && wf.bondPool < LOADOUT_SWAP_COST;
        wb.addEventListener("click", () => {
          if (!current) sendBuild({ action: "set_loadout", padId: slotId, weaponType: wpn.id });
        });
        row3.appendChild(wb);
      }
      dom.inspector.appendChild(row3);
    }
  }

  function renderArmory() {
    if (!state.warfare) return;
    dom.armory.innerHTML = "";
    const head = el("div", "defend-armory-head");
    head.append(el("div", "defend-armory-title", "AoE2 x OSRS ARMORY"), el("span", "defend-armory-hint", "Tap a glowing pad on the battlefield (or a building card) to construct. Forge metals to promote troops: Age I (Bronze-Iron), Age II (Steel-Adamant), Age III (Rune-Dragon)."));
    dom.armory.appendChild(head);

    const grid = el("div", "defend-armory-grid");
    for (const b of AOE2_BUILDINGS) {
      const card = el("button", `defend-item-card ${state.buildIntent === b.id ? "selected" : ""}`);
      card.type = "button";
      const top = el("div", "defend-item-card-top");
      top.appendChild(createDefendIconCanvas(b.id, 3));
      const meta = el("div");
      meta.append(el("div", "defend-item-name", b.name), el("div", "defend-item-cost", `${b.cost} Bonds`));
      top.appendChild(meta);
      card.append(top, el("div", "defend-item-desc", b.desc), el("div", "defend-item-lines", b.lines.map((l) => AOE2_UNIT_LINES[l].names[0]).join(" / ")));
      card.addEventListener("click", () => {
        state.buildIntent = b.id;
        const used = new Set((state.warfare.grid || []).map((g) => g.padId));
        const map = getMapById(state.warfare.mapId);
        const prefer = b.id === "siege_workshop" ? map.pads.filter((p) => p.rear) : b.id === "archery_range" ? map.pads.filter((p) => p.highGround) : [];
        const free = [...prefer, ...map.pads].find((p) => !used.has(p.id));
        if (free) {
          state.selectedSlotId = free.id;
          world?.selectSlot(free.id);
        }
        renderArmory();
        renderInspector();
      });
      grid.appendChild(card);
    }
    dom.armory.appendChild(grid);

    const metalStrip = el("div", "defend-metal-strip");
    for (const m of OSRS_METALS) {
      const chip = el("div", "defend-metal-chip");
      chip.appendChild(createDefendIconCanvas("metal_shield", 2, m.hex));
      chip.appendChild(el("span", "", `${m.tier}. ${m.name}${m.upgradeCost ? ` (${m.upgradeCost})` : ""}`));
      chip.style.borderColor = m.hex;
      metalStrip.appendChild(chip);
    }
    dom.armory.appendChild(metalStrip);

    const weaponStrip = el("div", "defend-metal-strip");
    for (const w of OSRS_WEAPONS) {
      const chip = el("div", "defend-metal-chip");
      chip.title = w.desc;
      chip.appendChild(createDefendIconCanvas(w.id, 2, "#38b6d8"));
      chip.appendChild(el("span", "", w.name));
      weaponStrip.appendChild(chip);
    }
    dom.armory.appendChild(weaponStrip);
  }

  function renderTicker() {
    dom.tickerList.innerHTML = "";
    const logs = state.logs || [];
    if (!logs.length) {
      dom.tickerList.appendChild(el("div", "defend-ticker-row", "No actions yet. Build an AoE2 building or clear English games to earn Bonds!"));
      return;
    }
    for (const log of logs) {
      const row = el("div", "defend-ticker-row");
      row.appendChild(el("span", "", log.detail_text));
      if (log.bonds_delta) {
        row.appendChild(el("span", `defend-ticker-delta ${log.bonds_delta > 0 ? "pos" : "neg"}`, `${log.bonds_delta > 0 ? "+" : ""}${log.bonds_delta}`));
      }
      dom.tickerList.appendChild(row);
    }
  }

  function renderAll() {
    renderStaffBar();
    renderStrip();
    renderBanner();
    renderHud();
    renderArmory();
    renderInspector();
    drawTopDefendersPlaque(dom.plaqueCanvas, state);
    renderTicker();
  }

  /* ---------------------------------------------------------------------- */
  /* Data sync                                                              */
  /* ---------------------------------------------------------------------- */

  function startSim(wf) {
    sim = new DefendBattleSim({
      mapId: wf.mapId,
      waveNumber: wf.waveNumber,
      grid: wf.grid,
      citadelHp: wf.citadelHp,
      maxCitadelHp: wf.maxCitadelHp
    });
    world?.clearSimEntities();
    if (!audio.isMuted()) audio.startBgm({ isBoss: wf.waveNumber % 5 === 0 });
  }

  function applyWarfareData(data, { forceRebuild = false, fromReport = false } = {}) {
    if (!data?.warfare) return;
    const prev = state.warfare;
    const wf = data.warfare;
    state.warfare = wf;
    state.logs = data.logs || state.logs;
    state.topDefenders = data.topDefenders || state.topDefenders;
    if (typeof data.myBondsContributed === "number") state.myBondsContributed = data.myBondsContributed;
    if (typeof data.isAdmin === "boolean") state.isAdmin = data.isAdmin;
    state.activeClass = wf.className;

    const mapChanged = !prev || prev.mapId !== wf.mapId || prev.className !== wf.className || forceRebuild;
    if (world && mapChanged) {
      world.loadMap(wf.mapId, wf.className, CLASS_BANNER_COLORS[wf.className] || "#38bdf8");
      startSim(wf);
      state.selectedSlotId = null;
    } else if (sim) {
      sim.syncLoadout(wf.grid);
      if (!fromReport && reportQueue.length === 0 && !reporting && wf.waveNumber !== sim.waveNumber && sim.status === "running") {
        sim.setWave(wf.waveNumber, wf.citadelHp);
      }
    }
    world?.syncBuildings(wf.grid);
    renderAll();
  }

  async function loadWarfare(requestedClass = "", forceRebuild = false) {
    const cls = requestedClass || state.activeClass;
    try {
      const res = await fetch(`/api/warfare${cls ? `?class=${encodeURIComponent(cls)}` : ""}`, { credentials: "same-origin", cache: "no-store" });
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

  async function sendBuild(payload) {
    audio.unlock();
    try {
      const { res, data } = await postJson("/api/warfare/build", payload);
      if (!res.ok || !data?.ok) {
        toast(data?.error || "Unable to complete that order.");
        if (res.status === 409) void loadWarfare();
        return;
      }
      if (payload.action === "upgrade_metal") {
        const e = data.warfare.grid.find((g) => g.padId === payload.padId);
        audio.playForgeClang(e?.metalTier || 2);
      } else if (payload.action === "repair_citadel") {
        audio.playRepairHammer();
        world?.triggerRepair();
        sim?.setCitadelHp(data.warfare.citadelHp, data.warfare.maxCitadelHp);
      } else if (payload.action === "demolish") {
        audio.playRamThump();
      } else {
        audio.playBuild();
      }
      applyWarfareData(data);
      if (data.actionMessage) toast(data.actionMessage);
    } catch {
      toast("Network error while sending orders.");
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
      if (sim && (action === "set_wave" || action === "rotate_map" || action === "restore_citadel")) {
        sim.setWave(data.warfare.waveNumber, data.warfare.citadelHp);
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
          sim?.resetAfterDefeat(data.warfare.waveNumber, data.warfare.citadelHp);
          world?.triggerRepair();
        } else if (sim) {
          if (!data.alreadyRecorded && data.warfare.citadelHp > job.citadelHp) {
            sim.setCitadelHp(sim.citadelHp + (data.warfare.citadelHp - job.citadelHp));
          }
          if (data.warfare.waveNumber > sim.waveNumber) sim.setWave(data.warfare.waveNumber);
        }
        if (data.milestoneBonds) {
          audio.playBondDeposit();
          toast(`Wave ${job.waveNumber} cleared! +${data.milestoneBonds} class Bonds`);
        }
        applyWarfareData(data, { fromReport: true });
      }
    } catch {
      // Retry on the next poll sync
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
          reportQueue.push({ waveNumber: ev.waveNumber, outcome: "victory", citadelHp: Math.ceil(sim.citadelHp) });
          void processReports();
          waveBarFlash = 1.2;
          flash(`WAVE ${ev.waveNumber} CLEARED`, `Wave ${ev.nextWave} incoming${ev.nextWave % 5 === 0 ? " - MOTHERSHIP MEGABOT!" : "!"}`);
          audio.playWaveCleared();
          audio.setBossMode(ev.nextWave % 5 === 0);
          break;
        case "wave_defeat":
          defeatPause = 3;
          flash("THE KEEP HAS FALLEN", "Rebuilding the Castle and falling back one wave...");
          audio.playAlarmHorn();
          reportQueue.push({ waveNumber: ev.waveNumber, outcome: "defeat", citadelHp: 0 });
          void processReports();
          break;
        case "boss_arrival":
          audio.playBossSiren();
          audio.setBossMode(true);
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
      if (defeatPause > 0) {
        defeatPause -= dt;
      } else if (sim.status === "defeat" && !reporting && reportQueue.length === 0) {
        sim.resetAfterDefeat(Math.max(1, sim.waveNumber - 1), sim.maxCitadelHp);
      } else if (sim.status === "running") {
        const steps = state.speed === 2 ? 2 : 1;
        for (let s = 0; s < steps; s += 1) sim.step(dt);
      }
      const events = sim.consumeEvents();
      if (events.length) {
        world?.processSimEvents(events);
        handleEvents(events);
      }
      world?.syncSimState(sim, dt * state.speed);
      const ratio = sim.citadelHp / Math.max(1, sim.maxCitadelHp);
      world?.updateCitadelVisuals(ratio);
      const stage = ratio > 0.75 ? 0 : ratio > 0.5 ? 1 : ratio > 0.25 ? 2 : 3;
      if (stage === 3 && lastStage !== 3) audio.playAlarmHorn();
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
    else if (mounted && sim && !audio.isMuted()) audio.startBgm({ isBoss: sim.waveNumber % 5 === 0 });
  }

  return {
    mount(targetClass = "") {
      if (mounted) {
        if (targetClass && targetClass !== state.activeClass) void loadWarfare(targetClass, true);
        return;
      }
      mounted = true;
      buildShell();
      world = new Defend3DWorld({
        canvas: dom.glCanvas,
        onSelectSlot: (slotId) => {
          state.selectedSlotId = slotId;
          world?.selectSlot(slotId);
          renderInspector();
        }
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
        if (mounted && !document.hidden) renderBanner();
      }, 1000);
      const u = getUser?.();
      const isStaff = u?.role === "admin" || u?.role === "teacher" || String(u?.class || "").toLowerCase() === "staff";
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
      document.removeEventListener("visibilitychange", onVisibility);
      world?.dispose();
      world = null;
      state.warfare = null;
      container.innerHTML = "";
    }
  };
}
