// DrydockBay.js - View 1: Live 32-Bit Underwater Gantry Showcase + Submersible Upgrade Shop & Dive Launch
// Strict Zero-SVG, Zero-Emoji module

import { UPGRADE_TRACKS, canPurchaseUpgrade, getCaptainRank, normalizeUpgrades } from "../core/SubmersibleMath.js";
import { createPixelIcon } from "../render/AbyssalSpriteAtlas.js";

export class DrydockBay {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render({ dive, profile, onBuyUpgrade, onLaunchDive, onShowcaseReady }) {
    if (!this.rootEl) return;
    this.rootEl.textContent = "";

    const upgrades = normalizeUpgrades(profile.upgrades);
    const credits = Math.max(0, Math.floor(Number(profile.credits) || 0));
    const rank = getCaptainRank(profile.xp || 0);
    const bestGrade = profile.completedDives?.[dive.id] || profile.bestGrade || "--";

    const layout = document.createElement("div");
    layout.className = "drydock-grid";

    // Left Hero Card: Live 32-Bit Bathysphere Drydock Gantry + Mission Capsule Launch
    const heroCard = document.createElement("section");
    heroCard.className = "brass-panel drydock-hero-card";

    const heroTop = document.createElement("div");
    heroTop.className = "panel-header-row";
    const hTitleWrap = document.createElement("div");
    hTitleWrap.className = "icon-title-row";
    hTitleWrap.appendChild(createPixelIcon("hull", 22));
    const hTitle = document.createElement("h2");
    hTitle.className = "panel-title";
    hTitle.textContent = "DRYDOCK GANTRY // DSV NAUTILUS-III";
    hTitleWrap.appendChild(hTitle);

    const rankBadge = document.createElement("span");
    rankBadge.className = "brass-chip";
    rankBadge.textContent = `CAPTAIN RANK: ${rank.title.toUpperCase()}`;
    heroTop.append(hTitleWrap, rankBadge);
    heroCard.appendChild(heroTop);

    const showcaseFrame = document.createElement("div");
    showcaseFrame.className = "drydock-canvas-frame";
    const showcaseCanvas = document.createElement("canvas");
    showcaseCanvas.id = "drydockShowcaseCanvas";
    showcaseCanvas.width = 560;
    showcaseCanvas.height = 240;
    showcaseFrame.appendChild(showcaseCanvas);
    heroCard.appendChild(showcaseFrame);

    // Expedition Mission Brief Card
    const missionBox = document.createElement("div");
    missionBox.className = "mission-brief-box";

    const mMeta = document.createElement("div");
    mMeta.className = "mission-meta-strip";
    const mCode = document.createElement("span");
    mCode.className = "cyan-tag";
    mCode.textContent = `${dive.code} // ${dive.difficulty}`;
    const mBest = document.createElement("span");
    mBest.className = "gold-tag";
    mBest.textContent = `BEST GRADE: ${bestGrade} // DIVES CLEARED: ${profile.divesCleared || 0}`;
    mMeta.append(mCode, mBest);

    const mHeading = document.createElement("h3");
    mHeading.className = "mission-title";
    mHeading.textContent = `Expedition Archive: "${dive.title}"`;

    const mDesc = document.createElement("p");
    mDesc.className = "mission-desc";
    mDesc.textContent = dive.brief;

    const rulesRow = document.createElement("div");
    rulesRow.className = "dive-rules-row";
    const rules = [
      ["lock", "TAP EVIDENCE -> OPEN BRASS LOCKS"],
      ["check", "TRUE/FALSE Qs -> LOCKS AUTO-OPEN"],
      ["warning", "WRONG LINE -> -O2/BAT & 2S STATIC"],
      ["sonar", "3,800M BOSS -> LINK 2 LOG ENTRIES"]
    ];
    for (const [ic, label] of rules) {
      const chip = document.createElement("div");
      chip.className = "rule-pill";
      chip.appendChild(createPixelIcon(ic, 16));
      const sp = document.createElement("span");
      sp.textContent = label;
      chip.appendChild(sp);
      rulesRow.appendChild(chip);
    }

    const launchBtn = document.createElement("button");
    launchBtn.type = "button";
    launchBtn.id = "btnLaunchDive";
    launchBtn.className = "abyssal-btn launch-cta";
    launchBtn.appendChild(createPixelIcon("sonar", 20));
    const launchTxt = document.createElement("span");
    launchTxt.textContent = "PRESSURIZE HATCH & LAUNCH TRENCH DIVE (400M -> 3,800M)";
    launchBtn.appendChild(launchTxt);
    launchBtn.addEventListener("click", () => onLaunchDive());

    missionBox.append(mMeta, mHeading, mDesc, rulesRow, launchBtn);
    heroCard.appendChild(missionBox);

    // Right Column: Submersible Engineering Upgrade Bay (Hull, Floodlights, Sonar Array)
    const shopCard = document.createElement("section");
    shopCard.className = "brass-panel drydock-shop-card";

    const shopTop = document.createElement("div");
    shopTop.className = "panel-header-row";
    const sTitleWrap = document.createElement("div");
    sTitleWrap.className = "icon-title-row";
    sTitleWrap.appendChild(createPixelIcon("credit", 22));
    const sTitle = document.createElement("h2");
    sTitle.className = "panel-title";
    sTitle.textContent = "SUBMERSIBLE ENGINEERING BAY";
    sTitleWrap.appendChild(sTitle);

    const creditPill = document.createElement("div");
    creditPill.className = "credit-balance-pill";
    creditPill.appendChild(createPixelIcon("credit", 18));
    const crTxt = document.createElement("span");
    crTxt.textContent = `${credits} SALVAGE CR`;
    creditPill.appendChild(crTxt);
    shopTop.append(sTitleWrap, creditPill);
    shopCard.appendChild(shopTop);

    const shopHint = document.createElement("p");
    shopHint.className = "shop-sub-hint";
    shopHint.textContent =
      "Complete dives to earn Salvage Credits (CR). Upgrading Hull, Floodlights, and Sonar permanently enhances DSV Nautilus-III across dives.";
    shopCard.appendChild(shopHint);

    const trackList = document.createElement("div");
    trackList.className = "upgrade-track-list";

    for (const track of Object.values(UPGRADE_TRACKS)) {
      const lvl = upgrades[track.id] || 1;
      const curTier = track.tiers[lvl - 1];
      const nextTier = track.tiers[lvl] || null;
      const check = canPurchaseUpgrade(upgrades, credits, track.id);

      const card = document.createElement("div");
      card.className = `upgrade-card tier-${lvl}`;

      const head = document.createElement("div");
      head.className = "upgrade-card-head";
      const left = document.createElement("div");
      left.className = "icon-title-row";
      left.appendChild(createPixelIcon(track.iconId, 20));
      const nameWrap = document.createElement("div");
      const nm = document.createElement("div");
      nm.className = "upgrade-name";
      nm.textContent = `${track.name} // MK-${lvl}`;
      const tag = document.createElement("div");
      tag.className = "upgrade-tagline";
      tag.textContent = curTier.title;
      nameWrap.append(nm, tag);
      left.appendChild(nameWrap);

      // 3-pip level meter
      const pips = document.createElement("div");
      pips.className = "tier-pips";
      for (let i = 1; i <= 3; i += 1) {
        const pip = document.createElement("span");
        pip.className = `tier-pip${i <= lvl ? " filled" : ""}`;
        pips.appendChild(pip);
      }
      head.append(left, pips);

      const curDesc = document.createElement("div");
      curDesc.className = "upgrade-desc";
      curDesc.textContent = `ACTIVE: ${curTier.desc}`;
      card.append(head, curDesc);

      if (nextTier) {
        const nextDesc = document.createElement("div");
        nextDesc.className = "upgrade-next-desc";
        nextDesc.textContent = `NEXT (MK-${nextTier.level}): ${nextTier.desc}`;
        card.appendChild(nextDesc);

        const buyBtn = document.createElement("button");
        buyBtn.type = "button";
        buyBtn.className = `abyssal-btn upgrade-buy-btn${check.ok ? " affordable" : ""}`;
        buyBtn.disabled = !check.ok;
        buyBtn.appendChild(createPixelIcon("credit", 16));
        const bTxt = document.createElement("span");
        bTxt.textContent = check.ok
          ? `INSTALL MK-${nextTier.level} (${nextTier.cost} CR)`
          : `NEED ${nextTier.cost} CR TO UPGRADE`;
        buyBtn.appendChild(bTxt);
        buyBtn.addEventListener("click", () => onBuyUpgrade(track.id));
        card.appendChild(buyBtn);
      } else {
        const maxBadge = document.createElement("div");
        maxBadge.className = "upgrade-max-badge";
        maxBadge.appendChild(createPixelIcon("check", 16));
        const mTxt = document.createElement("span");
        mTxt.textContent = "MAXIMUM ABYSSAL GRADE INSTALLED";
        maxBadge.appendChild(mTxt);
        card.appendChild(maxBadge);
      }

      trackList.appendChild(card);
    }

    shopCard.appendChild(trackList);
    layout.append(heroCard, shopCard);
    this.rootEl.appendChild(layout);

    if (typeof onShowcaseReady === "function") {
      onShowcaseReady(showcaseCanvas);
    }
  }
}
