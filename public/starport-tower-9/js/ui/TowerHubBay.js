// TowerHubBay.js - Starport Tower 9 Hangar, Promotion Stripes & Systems Upgrade Deck
// Strict Zero-SVG, Zero-Emoji module

import { UPGRADE_CATALOG, getPromotionRank } from "../core/PromotionMath.js";
import { drawPromotionStripes, drawSpacecraft32, px } from "../render/StarportSpriteAtlas.js";

export class TowerHubBay {
  constructor({ container, onLaunchShift, onBuyUpgrade }) {
    this.container = container;
    this.onLaunchShift = onLaunchShift;
    this.onBuyUpgrade = onBuyUpgrade;
  }

  render(profile, mission) {
    if (!this.container) return;
    const rank = getPromotionRank(profile.xp);
    const missionRec = profile.completedMissions?.[mission.id] || null;

    this.container.innerHTML = "";

    const heroGrid = document.createElement("div");
    heroGrid.className = "hub-hero-grid";

    // Left Card: Mission Briefing + Massive 32-Bit Fleet Hangar Preview Canvas
    const briefCard = document.createElement("section");
    briefCard.className = "orbital-panel hub-briefing-card";

    const kicker = document.createElement("div");
    kicker.className = "hub-kicker";
    kicker.textContent = `${mission.gradeTag.toUpperCase()} // ${mission.sectorCode}`;
    briefCard.appendChild(kicker);

    const headline = document.createElement("h2");
    headline.className = "hub-headline";
    headline.textContent = `FLIGHT SHIFT: "${mission.title}"`;
    briefCard.appendChild(headline);

    const previewWrap = document.createElement("div");
    previewWrap.className = "hangar-preview-wrap";
    const previewCanvas = document.createElement("canvas");
    previewCanvas.width = 620;
    previewCanvas.height = 156;
    previewCanvas.className = "hangar-preview-canvas";
    previewCanvas.setAttribute("aria-hidden", "true");
    previewWrap.appendChild(previewCanvas);
    briefCard.appendChild(previewWrap);
    this._paintHangarPreview(previewCanvas, rank.stripes);

    const lead = document.createElement("p");
    lead.className = "hub-lead";
    lead.textContent =
      "Run orbital dispatch at Starport Tower 9! Cross-check pilot flight logs and cargo manifests to unlock your Comms Switch, clear friendly shuttles, quarantine false claims, and conquer the Simultaneous Multi-Bay Rush Hour.";
    briefCard.appendChild(lead);

    const rulesGrid = document.createElement("div");
    rulesGrid.className = "rules-chip-grid";
    const rules = [
      ["EVIDENCE -> UNLOCK", "Tap the exact proof line in the ship's manifest to flip open the Comms Switch."],
      ["TRUE / FALSE DIRECT", "True / False statement waves auto-unlock Comms immediately -- no tap needed!"],
      ["ANTI-SPAM SQUELCH", "Wrong line taps spike Congestion and lock radio for 2.0s; wrong MC diverts the ship."]
    ];
    for (const [rTitle, rBody] of rules) {
      const chip = document.createElement("div");
      chip.className = "rule-chip";
      const st = document.createElement("strong");
      st.textContent = rTitle;
      chip.appendChild(st);
      chip.appendChild(document.createTextNode(rBody));
      rulesGrid.appendChild(chip);
    }
    briefCard.appendChild(rulesGrid);

    const ctaRow = document.createElement("div");
    ctaRow.style.display = "flex";
    ctaRow.style.flexWrap = "wrap";
    ctaRow.style.alignItems = "center";
    ctaRow.style.gap = "12px";

    const launchBtn = document.createElement("button");
    launchBtn.type = "button";
    launchBtn.id = "btnLaunchShift";
    launchBtn.className = "tower-btn launch-cta";
    launchBtn.textContent = "LAUNCH DISPATCH SHIFT // 10 WAVES + MULTI-BAY RUSH HOUR";
    launchBtn.addEventListener("click", () => {
      if (typeof this.onLaunchShift === "function") this.onLaunchShift();
    });
    ctaRow.appendChild(launchBtn);

    if (missionRec) {
      const recBadge = document.createElement("span");
      recBadge.className = "bridge-pill";
      recBadge.textContent = `BEST GRADE: ${missionRec.grade} // SAFETY ${missionRec.safetyRating}%`;
      ctaRow.appendChild(recBadge);
    }
    briefCard.appendChild(ctaRow);

    // Right Card: Controller Career & Promotion Stripes
    const promoCard = document.createElement("section");
    promoCard.className = "orbital-panel hub-promotion-card";

    const pKick = document.createElement("div");
    pKick.className = "hub-kicker";
    pKick.textContent = "CONTROLLER SERVICE DOSSIER // PROMOTION STRIPES";
    promoCard.appendChild(pKick);

    const stripeRow = document.createElement("div");
    stripeRow.style.display = "flex";
    stripeRow.style.alignItems = "center";
    stripeRow.style.justifyContent = "space-between";
    stripeRow.style.gap = "12px";

    const rankTitle = document.createElement("h3");
    rankTitle.style.margin = "0";
    rankTitle.style.fontSize = "1.28rem";
    rankTitle.style.color = "#fbbf24";
    rankTitle.textContent = `${rank.title} (${rank.stripes}/5 STRIPES)`;

    const stripeCanvas = document.createElement("canvas");
    stripeCanvas.width = 86;
    stripeCanvas.height = 28;
    stripeCanvas.className = "pixel-icon";
    drawPromotionStripes(stripeCanvas, rank.stripes);

    stripeRow.appendChild(rankTitle);
    stripeRow.appendChild(stripeCanvas);
    promoCard.appendChild(stripeRow);

    const tierTag = document.createElement("div");
    tierTag.className = "bridge-pill";
    tierTag.textContent = `RUSH HOUR CLEARANCE: ${rank.rushTier}`;
    promoCard.appendChild(tierTag);

    const xpTrack = document.createElement("div");
    xpTrack.className = "xp-bar-track";
    const xpFill = document.createElement("div");
    xpFill.className = "xp-bar-fill";
    xpFill.style.width = `${rank.progressPct}%`;
    xpTrack.appendChild(xpFill);
    promoCard.appendChild(xpTrack);

    const xpCaption = document.createElement("div");
    xpCaption.style.fontFamily = "var(--font-mono)";
    xpCaption.style.fontSize = "0.76rem";
    xpCaption.style.color = "var(--text-muted)";
    xpCaption.textContent = rank.nextRank
      ? `CAREER XP: ${rank.xp} / ${rank.nextRank.minXp} XP TO ${rank.nextRank.title}`
      : `CAREER XP: ${rank.xp} XP // MAXIMUM ADMIRAL STRIPES ACHIEVED`;
    promoCard.appendChild(xpCaption);

    const statsBox = document.createElement("div");
    statsBox.className = "audit-summary-grid";
    for (const [lbl, val] of [
      ["DISPATCH CREDITS", `${profile.credits} CR`],
      ["SHIFTS CLEARED", String(profile.shiftsCleared || 0)],
      ["BEST RATING", profile.bestGrade || "--"]
    ]) {
      const sb = document.createElement("div");
      sb.className = "audit-stat-box";
      const lEl = document.createElement("div");
      lEl.className = "audit-stat-label";
      lEl.textContent = lbl;
      const vEl = document.createElement("div");
      vEl.className = "audit-stat-val";
      vEl.style.fontSize = "1.1rem";
      vEl.textContent = val;
      sb.appendChild(lEl);
      sb.appendChild(vEl);
      statsBox.appendChild(sb);
    }
    promoCard.appendChild(statsBox);

    heroGrid.appendChild(briefCard);
    heroGrid.appendChild(promoCard);
    this.container.appendChild(heroGrid);

    // Upgrade Bay Grid
    const upGrid = document.createElement("section");
    upGrid.className = "upgrade-bay-grid";
    upGrid.setAttribute("aria-label", "Tower Systems Upgrade Bay");

    for (const trackId of ["squelch", "radar", "clamps"]) {
      const spec = UPGRADE_CATALOG[trackId];
      const curLv = profile.upgrades?.[trackId] || 1;
      const isMax = curLv >= spec.maxLevel;
      const nextCost = isMax ? 0 : spec.costs[curLv];

      const card = document.createElement("div");
      card.className = "orbital-panel upgrade-card";

      const top = document.createElement("div");
      const head = document.createElement("div");
      head.className = "upgrade-header";
      const tSpan = document.createElement("span");
      tSpan.className = "upgrade-title";
      tSpan.textContent = spec.name;
      const lvSpan = document.createElement("span");
      lvSpan.className = "upgrade-lv-badge";
      lvSpan.textContent = `LV.${curLv}/${spec.maxLevel}`;
      head.appendChild(tSpan);
      head.appendChild(lvSpan);
      top.appendChild(head);

      const desc = document.createElement("p");
      desc.className = "upgrade-desc";
      desc.style.marginTop = "8px";
      desc.textContent = spec.descriptions[curLv - 1];
      top.appendChild(desc);

      if (!isMax) {
        const nextDesc = document.createElement("p");
        nextDesc.className = "upgrade-desc";
        nextDesc.style.marginTop = "6px";
        nextDesc.style.color = "var(--text-amber)";
        nextDesc.textContent = `Next: ${spec.descriptions[curLv]}`;
        top.appendChild(nextDesc);
      }

      card.appendChild(top);

      const buyBtn = document.createElement("button");
      buyBtn.type = "button";
      buyBtn.className = "tower-btn";
      if (isMax) {
        buyBtn.disabled = true;
        buyBtn.textContent = "MAX LEVEL INSTALLED";
      } else {
        buyBtn.disabled = (profile.credits || 0) < nextCost;
        buyBtn.textContent = `UPGRADE TO LV.${curLv + 1} (${nextCost} CR)`;
        buyBtn.addEventListener("click", () => {
          if (typeof this.onBuyUpgrade === "function") this.onBuyUpgrade(trackId);
        });
      }
      card.appendChild(buyBtn);
      upGrid.appendChild(card);
    }

    this.container.appendChild(upGrid);
  }

  _paintHangarPreview(canvas, stripes) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#030712");
    grad.addColorStop(0.55, "#0c1e3c");
    grad.addColorStop(1, "#172554");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Stars
    for (let i = 0; i < 45; i++) {
      px(ctx, (i * 41) % w, (i * 23) % (h - 44), i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, "#bae6fd");
    }

    // Hangar Landing Deck
    px(ctx, 0, h - 38, w, 38, "#091326");
    px(ctx, 0, h - 38, w, 4, "#22d3ee");
    for (let rx = 24; rx < w; rx += 56) {
      px(ctx, rx, h - 22, 26, 4, "#fbbf24");
    }

    // Showcase Fleet Ships in Hangar Formation
    drawSpacecraft32(ctx, 130, 74, { shipClass: "HAULER", scale: 2, thrustPhase: 1.2, highlightOpen: true });
    drawSpacecraft32(ctx, 315, 58, { shipClass: "SHUTTLE", scale: 2, thrustPhase: 2.5, highlightOpen: stripes >= 2 });
    drawSpacecraft32(ctx, 495, 78, { shipClass: "CORVETTE", scale: 2, thrustPhase: 0.7, quarantined: stripes >= 3 });
  }
}
