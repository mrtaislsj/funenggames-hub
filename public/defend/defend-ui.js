// Pure HTML5 <canvas> HUD, 15-Item Armory, Top Defenders Plaque & Teacher Controls for DEFEND!
// Strictly ZERO Unicode Emojis and ZERO SVG elements anywhere.
// Every 2D icon, Bond crest, Citadel HP meter, Boss meter, Friday 12:30 HKT countdown,
// and Top Defenders Plaque is rendered natively on HTML5 <canvas> (ctx.imageSmoothingEnabled = false).

import { createDefendAudio } from "./defend-audio.js";
import { Defend3DWorld } from "./defend-3d-world.js";
import { getMapById } from "./defend-maps.js";
import { DefendBattleSim } from "./defend-sim.js";
import {
  DEFEND_ITEMS,
  DEFEND_ITEMS_BY_ID,
  DEFENSE_ITEMS,
  formatCampaignCountdown,
  getCampaignWindow,
  getDemolishRefund,
  getItemCost,
  RELIC_ITEMS,
  WARFARE_CLASSES
} from "./defend-units.js";

/* =========================================================================
   1. PURE HTML5 CANVAS 12x12 PIXEL ICON RENDERER (ZERO SVG, ZERO EMOJI)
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
  D: "#991b1b",
  C: "#22d3ee",
  B: "#2563eb",
  P: "#f43f5e",
  V: "#a855f7",
  M: "#92400e",
  T: "#d97706"
};

const PIXEL_ICONS = {
  defend_crest: [
    ".KKKKKKKKKK.",
    "KBBBBYYBBBBK",
    "KBBYYYYYYBBK",
    "KBYWBBBBWYBK",
    "KBYBBWWBBYBK",
    "KBBBBWWBBBBK",
    "KBBYYYYYYBBK",
    ".KBBYYYYBBK.",
    "..KBBBBBBK..",
    "...KBBBBK...",
    "....KKKK....",
    "............"
  ],
  bond: [
    "...KKKKKK...",
    "..KYYYYYYK..",
    ".KYYWWWWYYK.",
    "KYYWYYYYWYYK",
    "KYYYYYYYYYYK",
    "KYYTTTTTTYYK",
    ".KYYTTTTYYK.",
    "..KYYYYYYK..",
    "...KKKKKK...",
    "............",
    "............",
    "............"
  ],
  wave_flag: [
    ".KK.........",
    ".KRKKKKKK...",
    ".KRRRRRRRK..",
    ".KRRYYYYRK..",
    ".KRRRRRRRK..",
    ".KRKKKKKK...",
    ".KK.........",
    ".KK.........",
    ".KK.........",
    "KKKK........",
    "............",
    "............"
  ],
  citadel_hp: [
    "..KK....KK..",
    ".KSSK..KSSK.",
    "KSSSSKKSSSSK",
    "KSSGGGGGGSSK",
    "KSSGGGGGGSSK",
    "KSSGGGGGGSSK",
    "KSSSSSSSSSSK",
    "KSSMMMMMMSSK",
    "KSSMMMMMMSSK",
    "KKKKKKKKKKKK",
    "............",
    "............"
  ],
  clock_hkt: [
    "...KKKKKK...",
    "..KCCCCCCK..",
    ".KCWWWWWWCK.",
    "KCWWWKWWWWCK",
    "KCWWWKWWWWCK",
    "KCWWWKKKWWCK",
    "KCWWWWWWWWCK",
    ".KCWWWWWWCK.",
    "..KCCCCCCK..",
    "...KKKKKK...",
    "............",
    "............"
  ],
  trophy: [
    "KKKKKKKKKKKK",
    "KYYYYYYYYYYK",
    "KYYWYYYYWYYK",
    ".KYYYYYYYYK.",
    "..KYYYYYYK..",
    "...KYYYYK...",
    "....KYYK....",
    "....KYYK....",
    "..KKTTTTKK..",
    ".KKKKKKKKKK.",
    "............",
    "............"
  ],
  audio_on: [
    "....KK..C...",
    "...KWWK..C..",
    ".KKWWWK.C.C.",
    "KWWWWWK.C.C.",
    "KWWWWWK.C.C.",
    ".KKWWWK.C.C.",
    "...KWWK..C..",
    "....KK..C...",
    "............",
    "............",
    "............",
    "............"
  ],
  audio_off: [
    "....KK......",
    "...KWWK.R.R.",
    ".KKWWWK..R..",
    "KWWWWWK.R.R.",
    "KWWWWWK.....",
    ".KKWWWK.....",
    "...KWWK.....",
    "....KK......",
    "............",
    "............",
    "............",
    "............"
  ],
  boss_mech: [
    "..KKKKKKKK..",
    ".KSSSSSSSSK.",
    "KSSRRRRRRSSK",
    "KSSSWWWWSKSK",
    "KSSSSSSSSSSK",
    "KYYSSSSSSYYK",
    "KSSKSSSSKSSK",
    ".KSSSSSSSSK.",
    "..KK....KK..",
    "............",
    "............",
    "............"
  ],
  // 6 Core Defenses
  wall: [
    "KKKKKKKKKKKK",
    "KOOOKOOOKOKO",
    "KKKKKKKKKKKK",
    "KOOKOOOKOOOK",
    "KKKKKKKKKKKK",
    "KOOOKOOOKOKO",
    "KKKKKKKKKKKK",
    "KMMKSSSSKMMK",
    "KKKKKKKKKKKK",
    "............",
    "............",
    "............"
  ],
  bubble: [
    "....KKKK....",
    "...KCCCCK...",
    "..KCWWWWCK..",
    "..KCCCCCCK..",
    "KKKKMMMMKKKK",
    "KTTTTTTTTTTK",
    "KMMYYYYYYMMK",
    "KSSSSSSSSSSK",
    ".KK......KK.",
    "............",
    "............",
    "............"
  ],
  rune: [
    ".....VV.....",
    "....KVVKK...",
    "...KVVWWVK..",
    "..KVVVVVVVK.",
    "...KVVVVVK..",
    "....KVVVK...",
    ".KKKKKKKKKK.",
    "KSSCCCCCCSSK",
    "KSSSSSSSSSSK",
    "KKKKKKKKKKKK",
    "............",
    "............"
  ],
  barracks: [
    "....KKKK....",
    "...KYYYYK...",
    "....KKKK....",
    "..KKBBBBKK..",
    ".KBBBBBBBBK.",
    "KBBBBBBBBBBK",
    "KSSSSSSSSSSK",
    "KSSMMMMMMSSK",
    "KSSMMMMMMSSK",
    "KKKKKKKKKKKK",
    "............",
    "............"
  ],
  catapult: [
    ".......KK...",
    "......KYYK..",
    ".....KYYYK..",
    "....KMMKK...",
    "...KMMK.....",
    ".KKMMKKKK...",
    "KMMMMMMMMKK.",
    "KSSK....KSSK",
    ".KK......KK.",
    "............",
    "............",
    "............"
  ],
  aegis: [
    "...CCCCCC...",
    "..C......C..",
    ".C..KKKK..C.",
    "C..KCCCCK..C",
    "...KCCCCK...",
    "....KTTK....",
    "....KYYK....",
    "...KTTTTK...",
    "..KKKKKKKK..",
    "............",
    "............",
    "............"
  ],
  // 9 SMITE-1 Relics
  thebes: [
    "..KKKKKKKK..",
    ".KYYYYYYYYK.",
    ".KYWYYYYWYK.",
    ".KYYYYYYYYK.",
    ".KTTTTTTTTK.",
    "..KTTTTTTK..",
    "..KYYYYYYK..",
    "..KKKKKKKK..",
    "............",
    "............",
    "............",
    "............"
  ],
  sovereignty: [
    "..KKKKKKKK..",
    "..KYYYYYYK..",
    "..KYWWWWYK..",
    "..KYYYYYYK..",
    "..KTTTTTTK..",
    "...KYYYYK...",
    "....KYYK....",
    "....KYYK....",
    "...KKKKKK...",
    "............",
    "............",
    "............"
  ],
  mystical_mail: [
    "..KK....KK..",
    ".KYYKKKKYYK.",
    "KYYOOOOOOYYK",
    "KYYOYYYYOYYK",
    "KYYOOOOOOYYK",
    ".KYYOOOOYYK.",
    "..KTTTTTTK..",
    ".KOOYYYYOOK.",
    "............",
    "............",
    "............",
    "............"
  ],
  gem_isolation: [
    ".....KK.....",
    "....KCCK....",
    "...KCWWCK...",
    "..KCCCCCCK..",
    ".KCCWWWWCCK.",
    "..KCCCCCCK..",
    "...KCCCCK...",
    "....KCCK....",
    ".....KK.....",
    "............",
    "............",
    "............"
  ],
  odysseus_bow: [
    "....KKKK....",
    "..KKYYYYK...",
    ".KYYK..KYK..",
    "KYYK....KYK.",
    "KYYKWWWWKYK.",
    "KYYK....KYK.",
    ".KYYK..KYK..",
    "..KKYYYYK...",
    "....KKKK....",
    "............",
    "............",
    "............"
  ],
  chronos_pendant: [
    "...KKKKKK...",
    "..KYYYYYYK..",
    ".KYCCCCCCYK.",
    "KYCCCKCCCCYK",
    "KYCCCKKKCCYK",
    ".KYCCCCCCYK.",
    "..KYYYYYYK..",
    "...KKKKKK...",
    "....KYYK....",
    "....KYYK....",
    "............",
    "............"
  ],
  rod_tahuti: [
    "....KVVKK...",
    "...KVVWWVK..",
    "....KVVVK...",
    "....KYYK....",
    "...KYYYYK...",
    "....KYYK....",
    "....KYYK....",
    "....KYYK....",
    "...KKKKKK...",
    "............",
    "............",
    "............"
  ],
  qins_sais: [
    ".KK......KK.",
    ".KGGK..KYYK.",
    "..KGGKKYYK..",
    "...KGGGGK...",
    "...KYYYYK...",
    "..KYYKKGGK..",
    ".KYYK..KGGK.",
    ".KKKKKKKKKK.",
    "..KSSSSSSK..",
    "............",
    "............",
    "............"
  ],
  mantle_discord: [
    ".KKKKKKKKKK.",
    "KSSKPPPPKSSK",
    "KSSKPPPPKSSK",
    "KSSKWWWWKSSK",
    "KSSKPPPPKSSK",
    "KSSKKKKKKSSK",
    "KSS......SSK",
    ".KK......KK.",
    "............",
    "............",
    "............",
    "............"
  ]
};

export function createDefendIconCanvas(name, scale = 2) {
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
      const hex = PAL[ch];
      if (!hex) continue;
      ctx.fillStyle = hex;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return cvs;
}

function drawMeterCanvas(cvs, cur, max, label, fillColor, bgColor = "#0f172a") {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const w = cvs.width;
  const h = cvs.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);
  const ratio = Math.max(0, Math.min(1, max > 0 ? cur / max : 0));
  ctx.fillStyle = fillColor;
  ctx.fillRect(2, 2, Math.round((w - 4) * ratio), h - 4);
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 11px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, w / 2, h / 2 + 0.5);
}

function drawTopDefendersPlaque(cvs, state) {
  const ctx = cvs.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const w = cvs.width;
  const h = cvs.height;
  ctx.clearRect(0, 0, w, h);

  // Dark gold-rimmed wooden plaque background
  ctx.fillStyle = "#0b1326";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  const cls = state.warfare?.className || "4A";
  const bannerCol = state.warfare?.bannerColor || "#38bdf8";

  // Header crest
  ctx.fillStyle = bannerCol;
  ctx.fillRect(16, 16, 44, 34);
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 44, 34);
  ctx.fillStyle = "#081020";
  ctx.font = "900 16px Nunito, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(cls).toUpperCase(), 38, 34);

  ctx.textAlign = "left";
  ctx.fillStyle = "#fef08a";
  ctx.font = "900 15px Nunito, sans-serif";
  ctx.fillText(`TOP DEFENDERS PLAQUE - CLASS ${String(cls).toUpperCase()}`, 72, 26);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 11.5px Nunito, sans-serif";
  const myContrib = state.myBondsContributed || 0;
  ctx.fillText(`Campaign Week Ends Fri 12:30 HKT | Your Contribution: ${myContrib} Bonds`, 72, 44);

  const list = state.topDefenders || [];
  if (list.length === 0) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 13px Nunito, sans-serif";
    ctx.fillText("Finish any English game to deposit +10 to +25 Bonds for your class!", 20, 96);
    return;
  }

  const rankColors = ["#facc15", "#e2e8f0", "#fb923c", "#38bdf8", "#a855f7"];
  for (let i = 0; i < Math.min(5, list.length); i += 1) {
    const row = list[i];
    const y = 64 + i * 32;
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fillRect(16, y, w - 32, 26);
    ctx.fillStyle = rankColors[i] || "#94a3b8";
    ctx.fillRect(16, y, 6, 26);

    ctx.fillStyle = rankColors[i] || "#f8fafc";
    ctx.font = "900 12.5px Nunito, sans-serif";
    ctx.fillText(`#${i + 1}`, 30, y + 14);

    const numPart = row.class_number != null && Number(row.class_number) > 0 ? `No.${row.class_number} ` : "";
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 12.5px Nunito, sans-serif";
    ctx.fillText(`${numPart}${row.display_name || row.login_id}`, 64, y + 14);

    ctx.textAlign = "right";
    ctx.fillStyle = "#4ade80";
    ctx.font = "900 12.5px Nunito, sans-serif";
    ctx.fillText(`${row.bonds_contributed} Bonds`, w - 28, y + 14);
    ctx.textAlign = "left";
  }
}

/* =========================================================================
   2. DEFEND! CONTROLLER
   ========================================================================= */

export function createDefendController({ container, getUser, onNotify = () => {}, onGoHomeGames = () => {} }) {
  const audio = createDefendAudio();
  let world = null;
  let sim = null;
  let mounted = false;
  let rafId = null;
  let lastFrameMs = 0;
  let pollTimer = null;
  let clockTimer = null;

  let state = {
    warfare: null,
    logs: [],
    topDefenders: [],
    lastSeason: null,
    myBondsContributed: 0,
    isAdmin: false,
    canSwitchClass: false,
    activeClass: "",
    selectedSlotId: null,
    armoryTab: "defense", // defense | relic
    selectedCatalogItemId: "bubble",
    battleActive: false,
    battleDryRun: false,
    battleSpeed: 1,
    dismissedSeasonKey: ""
  };

  let dom = {};

  function showToast(msg) {
    if (!dom.toast) return;
    dom.toast.textContent = msg;
    dom.toast.classList.remove("hidden");
    clearTimeout(dom.toastTimer);
    dom.toastTimer = setTimeout(() => {
      dom.toast?.classList.add("hidden");
    }, 3200);
  }

  function buildShell() {
    container.innerHTML = "";
    const shell = document.createElement("div");
    shell.className = "defend-shell";

    // Weekly Verdict Banner (shown when a Friday 12:30 HKT season concluded)
    const verdict = document.createElement("div");
    verdict.className = "defend-verdict-banner hidden";
    shell.appendChild(verdict);

    // Staff Command Bar (admin/teacher only)
    const staffBar = document.createElement("div");
    staffBar.className = "defend-staff-bar hidden";
    shell.appendChild(staffBar);

    // Campaign Countdown & Terrain Modifier Strip
    const strip = document.createElement("div");
    strip.className = "defend-campaign-strip";
    const stripLeft = document.createElement("div");
    stripLeft.className = "defend-campaign-meta";
    const stripRight = document.createElement("div");
    stripRight.className = "defend-campaign-meta";
    strip.append(stripLeft, stripRight);
    shell.appendChild(strip);

    // 3D Viewport Card
    const vp = document.createElement("div");
    vp.className = "defend-viewport-card";
    const glCanvas = document.createElement("canvas");
    glCanvas.className = "defend-webgl-canvas";
    vp.appendChild(glCanvas);

    // Top HUD Overlay
    const hudTop = document.createElement("div");
    hudTop.className = "defend-hud-top";
    const hudLeft = document.createElement("div");
    hudLeft.className = "defend-hud-cluster";
    const hudRight = document.createElement("div");
    hudRight.className = "defend-hud-cluster";

    const bondsPill = document.createElement("div");
    bondsPill.className = "defend-hud-pill bonds-pill";
    bondsPill.appendChild(createDefendIconCanvas("bond", 2));
    const bondsTxt = document.createElement("span");
    bondsTxt.textContent = "0 Bonds";
    bondsPill.appendChild(bondsTxt);

    const wavePill = document.createElement("div");
    wavePill.className = "defend-hud-pill";
    wavePill.appendChild(createDefendIconCanvas("wave_flag", 2));
    const waveTxt = document.createElement("span");
    waveTxt.textContent = "Wave 1";
    wavePill.appendChild(waveTxt);

    const hpPill = document.createElement("div");
    hpPill.className = "defend-hud-pill";
    hpPill.appendChild(createDefendIconCanvas("citadel_hp", 2));
    const hpMeter = document.createElement("canvas");
    hpMeter.width = 132;
    hpMeter.height = 18;
    hpMeter.className = "defend-pixel-canvas";
    hpPill.appendChild(hpMeter);

    hudLeft.append(bondsPill, wavePill, hpPill);

    const launchBtn = document.createElement("button");
    launchBtn.type = "button";
    launchBtn.className = "defend-hud-btn primary";
    launchBtn.textContent = "Launch Wave";

    const speedBtn = document.createElement("button");
    speedBtn.type = "button";
    speedBtn.className = "defend-hud-btn";
    speedBtn.textContent = "1x Speed";

    const muteBtn = document.createElement("button");
    muteBtn.type = "button";
    muteBtn.className = "defend-hud-btn";
    const muteIconWrap = document.createElement("span");
    muteIconWrap.appendChild(createDefendIconCanvas("audio_on", 2));
    const muteTxt = document.createElement("span");
    muteTxt.textContent = "Sound";
    muteBtn.append(muteIconWrap, muteTxt);

    const earnBtn = document.createElement("button");
    earnBtn.type = "button";
    earnBtn.className = "defend-hud-btn";
    earnBtn.textContent = "+ Earn Bonds";

    hudRight.append(launchBtn, speedBtn, muteBtn, earnBtn);
    hudTop.append(hudLeft, hudRight);
    vp.appendChild(hudTop);

    // Boss HP Bar
    const bossWrap = document.createElement("div");
    bossWrap.className = "defend-boss-bar-wrap hidden";
    bossWrap.appendChild(createDefendIconCanvas("boss_mech", 2));
    const bossMeter = document.createElement("canvas");
    bossMeter.width = 220;
    bossMeter.height = 20;
    bossMeter.className = "defend-pixel-canvas";
    bossWrap.appendChild(bossMeter);
    vp.appendChild(bossWrap);

    // Inspector Dock (when a 3D pad or relic pedestal is clicked)
    const inspector = document.createElement("div");
    inspector.className = "defend-inspector-dock hidden";
    vp.appendChild(inspector);

    // Toast
    const toast = document.createElement("div");
    toast.className = "defend-toast hidden";
    vp.appendChild(toast);

    shell.appendChild(vp);

    // 15-Item Armory Panel
    const armory = document.createElement("div");
    armory.className = "defend-armory-panel";
    shell.appendChild(armory);

    // Social Grid: Top Defenders Canvas Plaque + Live Battle Activity Ticker
    const social = document.createElement("div");
    social.className = "defend-social-grid";
    const plaqueBox = document.createElement("div");
    plaqueBox.className = "defend-panel-box";
    const plaqueCanvas = document.createElement("canvas");
    plaqueCanvas.width = 560;
    plaqueCanvas.height = 236;
    plaqueCanvas.className = "defend-plaque-canvas";
    plaqueBox.appendChild(plaqueCanvas);

    const tickerBox = document.createElement("div");
    tickerBox.className = "defend-panel-box";
    const tickerHead = document.createElement("div");
    tickerHead.style.cssText = "font-weight:900; font-size:13px; color:#38bdf8;";
    tickerHead.textContent = "LIVE CLASS WARFARE TICKER";
    const tickerList = document.createElement("div");
    tickerList.className = "defend-ticker-list";
    tickerBox.append(tickerHead, tickerList);

    social.append(plaqueBox, tickerBox);
    shell.appendChild(social);
    container.appendChild(shell);

    dom = {
      shell,
      vp,
      glCanvas,
      verdict,
      staffBar,
      stripLeft,
      stripRight,
      bondsTxt,
      waveTxt,
      hpMeter,
      launchBtn,
      speedBtn,
      muteBtn,
      muteIconWrap,
      muteTxt,
      earnBtn,
      bossWrap,
      bossMeter,
      inspector,
      toast,
      armory,
      plaqueCanvas,
      tickerList
    };

    launchBtn.addEventListener("click", () => startWaveBattle(false));
    speedBtn.addEventListener("click", () => {
      state.battleSpeed = state.battleSpeed === 1 ? 2 : 1;
      speedBtn.textContent = `${state.battleSpeed}x Speed`;
      speedBtn.classList.toggle("active", state.battleSpeed === 2);
    });
    muteBtn.addEventListener("click", () => {
      audio.unlock();
      const next = !audio.isMuted();
      audio.setMuted(next);
      muteIconWrap.innerHTML = "";
      muteIconWrap.appendChild(createDefendIconCanvas(next ? "audio_off" : "audio_on", 2));
      muteTxt.textContent = next ? "Muted" : "Sound";
    });
    earnBtn.addEventListener("click", () => {
      onGoHomeGames();
    });
  }

  function renderCampaignStrip() {
    if (!dom.stripLeft || !state.warfare) return;
    const wf = state.warfare;
    const win = getCampaignWindow(Date.now());
    dom.stripLeft.innerHTML = "";
    dom.stripRight.innerHTML = "";

    const mapBadge = document.createElement("span");
    mapBadge.className = "defend-hud-pill";
    mapBadge.style.borderColor = wf.bannerColor || "#38bdf8";
    mapBadge.textContent = `${String(wf.className).toUpperCase()} - ${wf.mapName}`;

    const modBadge = document.createElement("span");
    modBadge.className = "defend-hud-pill";
    modBadge.title = wf.modifier?.desc || "";
    modBadge.textContent = wf.modifier?.title || "Tactical Arena";

    dom.stripLeft.append(mapBadge, modBadge);

    const clockBadge = document.createElement("span");
    clockBadge.className = `defend-hud-pill ${win.isFinalStand ? "final-stand" : ""}`;
    clockBadge.appendChild(createDefendIconCanvas("clock_hkt", 2));
    const txt = document.createElement("span");
    txt.textContent = win.isFinalStand
      ? `FINAL STAND (+25% Bonds) - Ends Fri 12:30 HKT (${formatCampaignCountdown(win.remainingMs)})`
      : `Day ${win.dayNumber}/7 - Concludes Fri 12:30 HKT (${formatCampaignCountdown(win.remainingMs)})`;
    clockBadge.appendChild(txt);
    dom.stripRight.appendChild(clockBadge);
  }

  function renderVerdictBanner() {
    if (!dom.verdict) return;
    const s = state.lastSeason;
    if (!s || state.dismissedSeasonKey === s.campaignKey) {
      dom.verdict.classList.add("hidden");
      return;
    }
    dom.verdict.classList.remove("hidden");
    dom.verdict.innerHTML = "";
    const left = document.createElement("div");
    left.style.cssText = "display:flex; align-items:center; gap:8px;";
    left.appendChild(createDefendIconCanvas("trophy", 2));
    const span = document.createElement("span");
    const top1 = s.topDefenders?.[0] ? `Top Defender: ${s.topDefenders[0].display_name} (${s.topDefenders[0].bonds_contributed} Bonds)` : "";
    span.textContent = `Week ${s.campaignKey} Verdict: ${s.rankTier} (Best Wave ${s.highestWave}) ${top1}`;
    left.appendChild(span);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "defend-hud-btn";
    btn.textContent = "Dismiss";
    btn.addEventListener("click", () => {
      state.dismissedSeasonKey = s.campaignKey;
      renderVerdictBanner();
    });
    dom.verdict.append(left, btn);
  }

  function renderStaffBar() {
    if (!dom.staffBar) return;
    if (!state.isAdmin) {
      dom.staffBar.classList.add("hidden");
      return;
    }
    dom.staffBar.classList.remove("hidden");
    dom.staffBar.innerHTML = "";

    const lbl = document.createElement("span");
    lbl.style.cssText = "font-size:12px; font-weight:900; color:#fda4af;";
    lbl.textContent = "TEACHER COMMAND:";
    dom.staffBar.appendChild(lbl);

    const sel = document.createElement("select");
    sel.style.cssText = "background:#0f172a; color:#f8fafc; border:1px solid #f43f5e; border-radius:8px; padding:4px 8px; font-weight:800;";
    for (const cls of WARFARE_CLASSES) {
      const opt = document.createElement("option");
      opt.value = cls;
      opt.textContent = cls === "staff" ? "staff (Courtyard)" : `Class ${cls}`;
      if ((state.warfare?.className || "staff") === cls) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener("change", () => loadWarfare(sel.value));
    dom.staffBar.appendChild(sel);

    const addBtn = (text, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "defend-hud-btn";
      b.textContent = text;
      b.addEventListener("click", fn);
      dom.staffBar.appendChild(b);
    };

    addBtn("+100 Bonds", () => sendAdminAction("grant_bonds", { delta: 100 }));
    addBtn("Test Wave", () => startWaveBattle(true));
    addBtn("Test Boss Wave (W5)", () => startWaveBattle(true, 5));
    addBtn("Restore Citadel", () => sendAdminAction("restore_citadel"));
    addBtn("Conclude Week", () => sendAdminAction("rollover_campaign"));
  }

  function renderHudMeters() {
    if (!state.warfare) return;
    const wf = state.warfare;
    dom.bondsTxt.textContent = `${wf.bondPool} Bonds`;
    const snap = sim ? sim.getSnapshot() : null;
    const curHp = snap ? snap.citadelHp : wf.citadelHp;
    const maxHp = snap ? snap.maxCitadelHp : wf.maxCitadelHp;
    const curWave = snap ? snap.waveNumber : wf.waveNumber;
    dom.waveTxt.textContent = `Wave ${curWave} (Best ${wf.highestWave})${curWave % 5 === 0 ? " [BOSS]" : ""}`;

    const hpColor = curHp / Math.max(1, maxHp) > 0.5 ? "#22c55e" : curHp / Math.max(1, maxHp) > 0.25 ? "#f59e0b" : "#ef4444";
    drawMeterCanvas(dom.hpMeter, curHp, maxHp, `HP ${curHp}/${maxHp}`, hpColor);

    if (snap && snap.boss) {
      dom.bossWrap.classList.remove("hidden");
      drawMeterCanvas(
        dom.bossMeter,
        Math.ceil(snap.boss.hp),
        snap.boss.maxHp,
        `MEGABOT ${Math.ceil(snap.boss.hp)}/${snap.boss.maxHp}`,
        "#f43f5e"
      );
    } else {
      dom.bossWrap.classList.add("hidden");
    }

    dom.launchBtn.disabled = state.battleActive;
    dom.launchBtn.textContent = state.battleActive ? "Battle Live..." : `Launch Wave ${wf.waveNumber}`;
  }

  function renderInspector() {
    if (!dom.inspector || !state.warfare) return;
    const slotId = state.selectedSlotId;
    if (!slotId) {
      dom.inspector.classList.add("hidden");
      return;
    }

    const wf = state.warfare;
    const map = getMapById(wf.mapId);
    const pad = map.padsById[slotId];
    const ped = map.pedestalsById[slotId];
    if (!pad && !ped) {
      dom.inspector.classList.add("hidden");
      return;
    }

    dom.inspector.classList.remove("hidden");
    dom.inspector.innerHTML = "";

    const info = document.createElement("div");
    info.className = "defend-inspector-info";
    const textWrap = document.createElement("div");
    const titleEl = document.createElement("div");
    titleEl.className = "defend-inspector-title";
    const subEl = document.createElement("div");
    subEl.className = "defend-inspector-sub";

    const actions = document.createElement("div");
    actions.className = "defend-inspector-actions";

    const existing = ped
      ? (wf.relics || []).find((r) => r.pedestalId === slotId)
      : (wf.grid || []).find((g) => g.padId === slotId);

    if (existing) {
      const itemId = existing.itemId || existing.towerType;
      const item = DEFEND_ITEMS_BY_ID[itemId];
      info.appendChild(createDefendIconCanvas(itemId, 3));
      const lv = existing.level || 1;
      titleEl.textContent = `${item?.name || itemId} (Lv.${lv}/3)`;
      subEl.textContent =
        itemId === "thebes"
          ? `${item.desc} [Stacks: ${existing.stacks || 0}/10]`
          : item?.desc || "";

      if (lv < 3) {
        const upCost = getItemCost(itemId, lv + 1);
        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "defend-hud-btn primary";
        upBtn.textContent = `Upgrade Lv.${lv + 1} (-${upCost} Bonds)`;
        upBtn.disabled = wf.bondPool < upCost;
        upBtn.addEventListener("click", () => sendBuildAction({ action: "upgrade", padId: slotId }));
        actions.appendChild(upBtn);
      }

      const refund = getDemolishRefund(itemId, lv);
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "defend-hud-btn";
      delBtn.textContent = `Dismantle (+${refund} Bonds)`;
      delBtn.addEventListener("click", () => sendBuildAction({ action: "demolish", padId: slotId }));
      actions.appendChild(delBtn);
    } else if (ped) {
      // Empty Relic Pedestal -> pick SMITE-1 relic
      const forgedIds = new Set((wf.relics || []).map((r) => r.itemId));
      const chosen = DEFEND_ITEMS_BY_ID[state.selectedCatalogItemId];
      const activeRelic =
        chosen && chosen.category === "relic" && !forgedIds.has(chosen.id)
          ? chosen
          : RELIC_ITEMS.find((r) => !forgedIds.has(r.id));

      info.appendChild(createDefendIconCanvas(activeRelic ? activeRelic.id : "thebes", 3));
      titleEl.textContent = `${ped.label} (SMITE-1 Relic Socket)`;
      subEl.textContent = activeRelic
        ? `Ready to forge: ${activeRelic.name} (${activeRelic.cost} Bonds) - ${activeRelic.desc}`
        : "All 9 SMITE-1 Citadel Relics are already forged!";

      if (activeRelic) {
        const forgeBtn = document.createElement("button");
        forgeBtn.type = "button";
        forgeBtn.className = "defend-hud-btn primary";
        forgeBtn.textContent = `Forge ${activeRelic.shortName} (-${activeRelic.cost} Bonds)`;
        forgeBtn.disabled = wf.bondPool < activeRelic.cost;
        forgeBtn.addEventListener("click", () =>
          sendBuildAction({ action: "build", padId: slotId, itemId: activeRelic.id })
        );
        actions.appendChild(forgeBtn);
      }
    } else if (pad.kind === "road") {
      const wall = DEFEND_ITEMS_BY_ID.wall;
      info.appendChild(createDefendIconCanvas("wall", 3));
      titleEl.textContent = `Road Choke Pad (${slotId})`;
      subEl.textContent = wall.desc;
      const bBtn = document.createElement("button");
      bBtn.type = "button";
      bBtn.className = "defend-hud-btn primary";
      bBtn.textContent = `Build Brick Wall (-${wall.cost} Bonds)`;
      bBtn.disabled = wf.bondPool < wall.cost;
      bBtn.addEventListener("click", () => sendBuildAction({ action: "build", padId: slotId, towerType: "wall" }));
      actions.appendChild(bBtn);
    } else {
      // Tower pad -> quick build selected tower or choose from the 5 tower types
      const towerChoices = DEFENSE_ITEMS.filter((it) => it.slotKind === "tower");
      const selItem =
        DEFEND_ITEMS_BY_ID[state.selectedCatalogItemId]?.slotKind === "tower"
          ? DEFEND_ITEMS_BY_ID[state.selectedCatalogItemId]
          : towerChoices[0];
      info.appendChild(createDefendIconCanvas(selItem.id, 3));
      titleEl.textContent = `Tower Pad (${slotId})${pad.highGround ? " [High Ground]" : ""}`;
      subEl.textContent = "Pick a defense below to construct on this pad:";
      for (const tc of towerChoices) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `defend-hud-btn ${tc.id === selItem.id ? "primary" : ""}`;
        b.textContent = `${tc.shortName} (${tc.cost})`;
        b.disabled = wf.bondPool < tc.cost;
        b.addEventListener("click", () => sendBuildAction({ action: "build", padId: slotId, towerType: tc.id }));
        actions.appendChild(b);
      }
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "defend-hud-btn";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", () => {
      state.selectedSlotId = null;
      world?.selectSlot(null);
      renderInspector();
    });
    actions.appendChild(closeBtn);

    textWrap.append(titleEl, subEl);
    info.appendChild(textWrap);
    dom.inspector.append(info, actions);
  }

  function renderArmory() {
    if (!dom.armory || !state.warfare) return;
    const wf = state.warfare;
    const forgedIds = new Set((wf.relics || []).map((r) => r.itemId));
    dom.armory.innerHTML = "";

    const head = document.createElement("div");
    head.className = "defend-armory-head";
    const tabs = document.createElement("div");
    tabs.className = "defend-armory-tabs";

    const defTab = document.createElement("button");
    defTab.type = "button";
    defTab.className = `defend-hud-btn ${state.armoryTab === "defense" ? "active" : ""}`;
    defTab.textContent = "6 Battlefield Defenses";
    defTab.addEventListener("click", () => {
      state.armoryTab = "defense";
      renderArmory();
    });

    const relTab = document.createElement("button");
    relTab.type = "button";
    relTab.className = `defend-hud-btn ${state.armoryTab === "relic" ? "active" : ""}`;
    relTab.textContent = `9 SMITE-1 Citadel Relics (${forgedIds.size}/9)`;
    relTab.addEventListener("click", () => {
      state.armoryTab = "relic";
      renderArmory();
    });

    tabs.append(defTab, relTab);

    const hint = document.createElement("span");
    hint.style.cssText = "font-size:12px; color:#94a3b8; font-weight:700;";
    hint.textContent = "Click any 3D pad or Citadel pedestal on the diorama, or choose an item below to quick-place.";

    head.append(tabs, hint);
    dom.armory.appendChild(head);

    const grid = document.createElement("div");
    grid.className = "defend-armory-grid";
    const items = state.armoryTab === "defense" ? DEFENSE_ITEMS : RELIC_ITEMS;

    for (const it of items) {
      const card = document.createElement("button");
      card.type = "button";
      const isForged = forgedIds.has(it.id);
      card.className = `defend-item-card ${state.selectedCatalogItemId === it.id ? "selected" : ""} ${isForged ? "forged" : ""}`;

      const top = document.createElement("div");
      top.className = "defend-item-card-top";
      top.appendChild(createDefendIconCanvas(it.id, 3));
      const meta = document.createElement("div");
      const nm = document.createElement("div");
      nm.className = "defend-item-name";
      nm.textContent = it.name;
      const cs = document.createElement("div");
      cs.className = "defend-item-cost";
      cs.textContent = isForged ? "FORGED ON CITADEL" : `${it.cost} Bonds`;
      meta.append(nm, cs);
      top.appendChild(meta);

      const desc = document.createElement("div");
      desc.className = "defend-item-desc";
      desc.textContent = it.desc;

      card.append(top, desc);
      card.addEventListener("click", () => {
        state.selectedCatalogItemId = it.id;
        autoSelectCompatibleSlot(it);
        renderArmory();
        renderInspector();
      });
      grid.appendChild(card);
    }

    dom.armory.appendChild(grid);
  }

  function autoSelectCompatibleSlot(item) {
    if (!state.warfare) return;
    const wf = state.warfare;
    const map = getMapById(wf.mapId);
    if (item.category === "relic") {
      const existing = (wf.relics || []).find((r) => r.itemId === item.id);
      if (existing) {
        state.selectedSlotId = existing.pedestalId;
      } else {
        const usedPeds = new Set((wf.relics || []).map((r) => r.pedestalId));
        const freePed = map.relicPedestals.find((p) => !usedPeds.has(p.id));
        if (freePed) state.selectedSlotId = freePed.id;
      }
    } else {
      const usedPads = new Set((wf.grid || []).map((g) => g.padId));
      const freePad = map.pads.find((p) => p.kind === item.slotKind && !usedPads.has(p.id));
      if (freePad) state.selectedSlotId = freePad.id;
    }
    world?.selectSlot(state.selectedSlotId);
  }

  function renderTicker() {
    if (!dom.tickerList) return;
    dom.tickerList.innerHTML = "";
    const logs = state.logs || [];
    if (logs.length === 0) {
      const empty = document.createElement("div");
      empty.className = "defend-ticker-row";
      empty.textContent = "No recent actions yet. Build defenses or clear English games to earn Bonds!";
      dom.tickerList.appendChild(empty);
      return;
    }
    for (const log of logs) {
      const row = document.createElement("div");
      row.className = "defend-ticker-row";
      const txt = document.createElement("span");
      txt.textContent = log.detail_text;
      row.appendChild(txt);
      if (log.bonds_delta) {
        const d = document.createElement("span");
        d.className = `defend-ticker-delta ${log.bonds_delta > 0 ? "pos" : "neg"}`;
        d.textContent = `${log.bonds_delta > 0 ? "+" : ""}${log.bonds_delta}`;
        row.appendChild(d);
      }
      dom.tickerList.appendChild(row);
    }
  }

  function renderAll() {
    renderVerdictBanner();
    renderStaffBar();
    renderCampaignStrip();
    renderHudMeters();
    renderArmory();
    renderInspector();
    if (dom.plaqueCanvas) drawTopDefendersPlaque(dom.plaqueCanvas, state);
    renderTicker();
  }

  function applyWarfareData(data, rebuildMap = false) {
    if (!data || !data.warfare) return;
    const prevMapId = state.warfare?.mapId;
    state.warfare = data.warfare;
    state.logs = data.logs || [];
    state.topDefenders = data.topDefenders || [];
    state.lastSeason = data.lastSeason || null;
    if (typeof data.myBondsContributed === "number") {
      state.myBondsContributed = data.myBondsContributed;
    }
    if (typeof data.isAdmin === "boolean") state.isAdmin = data.isAdmin;
    if (typeof data.canSwitchClass === "boolean") state.canSwitchClass = data.canSwitchClass;
    state.activeClass = data.warfare.className;

    if (world && (rebuildMap || prevMapId !== data.warfare.mapId)) {
      world.loadMap(data.warfare.mapId, data.warfare.className);
    }
    world?.syncStructures(data.warfare.grid, data.warfare.relics);
    if (sim) {
      sim.syncLoadout(data.warfare.grid, data.warfare.relics);
    }
    renderAll();
  }

  async function loadWarfare(requestedClass = "") {
    const clsParam = requestedClass || state.activeClass;
    const qs = clsParam ? `?class=${encodeURIComponent(clsParam)}` : "";
    try {
      const res = await fetch(`/api/warfare${qs}`, { credentials: "same-origin", cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (data?.error) onNotify(data.error);
        return;
      }
      applyWarfareData(data, !state.warfare);
    } catch {
      showToast("Connection hiccup while syncing battlefield.");
    }
  }

  async function sendBuildAction(payload) {
    audio.unlock();
    try {
      const res = await fetch("/api/warfare/build", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          className: state.warfare?.className,
          ...payload
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        showToast(data?.error || "Unable to complete build.");
        if (res.status === 409) void loadWarfare();
        return;
      }
      if (payload.action === "upgrade") audio.playUpgrade();
      else if (payload.itemId) audio.playRelicForge();
      else audio.playBuild();
      applyWarfareData(data, false);
      if (data.actionMessage) showToast(data.actionMessage);
    } catch {
      showToast("Network error during construction.");
    }
  }

  async function sendAdminAction(action, extra = {}) {
    audio.unlock();
    try {
      const res = await fetch("/api/warfare/admin", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          className: state.warfare?.className,
          action,
          ...extra
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        showToast(data?.error || "Admin command failed.");
        return;
      }
      audio.playBondDeposit();
      applyWarfareData(data, false);
      showToast(`Admin action '${action}' applied.`);
    } catch {
      showToast("Network error running admin command.");
    }
  }

  function startWaveBattle(dryRun = false, overrideWave = null) {
    if (!state.warfare || state.battleActive) return;
    audio.unlock();
    const wf = state.warfare;
    const waveNum = overrideWave || wf.waveNumber;
    sim = new DefendBattleSim({
      mapId: wf.mapId,
      waveNumber: waveNum,
      grid: wf.grid,
      relics: wf.relics,
      citadelHp: wf.citadelHp,
      maxCitadelHp: wf.maxCitadelHp
    });
    state.battleActive = true;
    state.battleDryRun = Boolean(dryRun);
    const isBoss = waveNum % 5 === 0;
    audio.startBgm({ isBoss });
    showToast(`${isBoss ? "WARNING: MOTHERSHIP MEGABOT WAVE" : "Wave"} ${waveNum} Launched!`);
    renderHudMeters();
  }

  async function finalizeWaveBattle(outcome) {
    const waveNumber = sim?.waveNumber || state.warfare?.waveNumber || 1;
    const dryRun = state.battleDryRun;
    state.battleActive = false;
    state.battleDryRun = false;
    audio.stopBgm();

    if (outcome === "victory") {
      audio.playVictoryFanfare();
    } else {
      audio.playCitadelAlarm();
    }

    if (dryRun) {
      showToast(`Test Wave ${waveNumber} ${outcome === "victory" ? "Cleared" : "Ended"} (Dry Run)`);
      sim = null;
      world?.syncSimState({ towers: [], invaders: [], knights: [], projectiles: [] }, 0);
      renderHudMeters();
      return;
    }

    try {
      const res = await fetch("/api/warfare/wave-result", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          className: state.warfare?.className,
          waveNumber,
          outcome
        })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        applyWarfareData(data, false);
        showToast(data.message || (outcome === "victory" ? "Wave Cleared!" : "Citadel Rebuilt!"));
      }
    } catch {
      showToast("Could not report wave result; retrying on next sync.");
    } finally {
      sim = null;
      world?.syncSimState({ towers: [], invaders: [], knights: [], projectiles: [] }, 0);
      renderHudMeters();
    }
  }

  function playEventsAudio(events) {
    for (const ev of events) {
      if (ev.type === "bubble_pop") audio.playBubblePop();
      else if (ev.type === "rune_zap") audio.playRuneZap();
      else if (ev.type === "chain_lightning") audio.playChainLightning();
      else if (ev.type === "acorn_blast") audio.playCatapultLaunch();
      else if (ev.type === "knight_clash") audio.playKnightClash();
      else if (ev.type === "knight_parachute") audio.playParachutePop();
      else if (ev.type === "aegis_pulse") audio.playAegisHum();
      else if (ev.type === "discord_stun") audio.playDiscordBell();
      else if (ev.type === "bot_gear_burst") audio.playGearBurst();
      else if (ev.type === "boss_arrival") {
        audio.playBossSiren();
        audio.setBossMode(true);
      } else if (ev.type === "citadel_hit") audio.playCitadelAlarm();
    }
  }

  function frameLoop(now) {
    if (!mounted) return;
    rafId = requestAnimationFrame(frameLoop);

    // Pause simulation & 3D rendering whenever tab is hidden (60 FPS iPad & battery rule)
    if (document.hidden) {
      lastFrameMs = now;
      return;
    }

    const rawDt = lastFrameMs ? Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000)) : 1 / 60;
    lastFrameMs = now;

    if (sim && state.battleActive) {
      const simDt = rawDt * state.battleSpeed;
      const steps = state.battleSpeed === 2 ? 2 : 1;
      for (let s = 0; s < steps; s += 1) {
        if (sim.status === "running") {
          sim.step(simDt / steps);
        }
      }
      const events = sim.consumeEvents();
      if (events.length > 0) {
        world?.processSimEvents(events);
        playEventsAudio(events);
      }
      world?.syncSimState(sim, simDt);
      renderHudMeters();

      if (sim.status === "victory" || sim.status === "defeat") {
        void finalizeWaveBattle(sim.status);
      }
    }

    world?.render(rawDt);
  }

  function handleResize() {
    if (!world || !dom.vp) return;
    const rect = dom.vp.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      world.setSize(rect.width, rect.height);
    }
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      audio.stopBgm();
    } else if (mounted && state.battleActive) {
      const isBoss = (sim?.waveNumber || 1) % 5 === 0;
      audio.startBgm({ isBoss });
    }
  }

  return {
    mount(targetClass = "") {
      if (mounted) {
        if (targetClass && targetClass !== state.activeClass) {
          void loadWarfare(targetClass);
        }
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
      handleResize();
      window.addEventListener("resize", handleResize);
      document.addEventListener("visibilitychange", handleVisibilityChange);

      lastFrameMs = performance.now();
      rafId = requestAnimationFrame(frameLoop);

      // Visibility-gated 15s background polling
      pollTimer = setInterval(() => {
        if (mounted && !document.hidden && !state.battleActive) {
          void loadWarfare();
        }
      }, 15000);

      clockTimer = setInterval(() => {
        if (mounted && !document.hidden) {
          renderCampaignStrip();
        }
      }, 1000);

      const u = getUser?.();
      const initCls = targetClass || (u?.role === "admin" || u?.role === "teacher" ? "staff" : u?.class || "");
      void loadWarfare(initCls);
    },

    unmount() {
      if (!mounted) return;
      mounted = false;
      state.battleActive = false;
      sim = null;
      audio.stopBgm();
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
      if (clockTimer) clearInterval(clockTimer);
      clockTimer = null;
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      world?.dispose();
      world = null;
      container.innerHTML = "";
    }
  };
}
