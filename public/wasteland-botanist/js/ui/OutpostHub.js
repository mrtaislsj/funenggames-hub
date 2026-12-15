// OutpostHub.js - View 1: Greenhouse Outpost Hub, Heirloom Seed Vault & Upgrade Workbench
// Strict Zero-SVG, Zero-Emoji module

import { BIOME_PLOTS, HEIRLOOM_CATALOG, MAY_ALICE_EXPEDITION } from "../../data/passage_may_alice.js";
import { getBotanistRank, UPGRADE_TRACKS } from "../core/BotanistMath.js";
import { createIconCanvas } from "../render/BotanistSpriteAtlas.js";

export class OutpostHub {
  constructor({ containerEl, onLaunch, onBuyUpgrade }) {
    this.containerEl = containerEl;
    this.onLaunch = onLaunch || (() => {});
    this.onBuyUpgrade = onBuyUpgrade || (() => {});
  }

  render(profile) {
    if (!this.containerEl || !profile) return;
    this.containerEl.innerHTML = "";

    const unlockedSet = new Set(profile.unlockedHeirlooms || []);
    const restoredCount = (profile.restoredBiomeIds || []).length;
    const rank = getBotanistRank(profile.xp);

    // Left Column: Expedition Briefing & Launch Console
    const leftCol = document.createElement("div");
    leftCol.className = "hub-hero-card";

    const heroCard = document.createElement("section");
    heroCard.className = "copper-panel hub-card-pad";

    const kicker = document.createElement("div");
    kicker.className = "hub-kicker";
    kicker.textContent = `${MAY_ALICE_EXPEDITION.code} // ${MAY_ALICE_EXPEDITION.difficulty}`;

    const h2 = document.createElement("h2");
    h2.className = "hub-headline";
    h2.textContent = `GREENHOUSE OUTPOST DEMETER: "${MAY_ALICE_EXPEDITION.title}"`;

    const brief = document.createElement("p");
    brief.className = "hub-brief";
    brief.textContent = MAY_ALICE_EXPEDITION.brief;

    const callouts = document.createElement("div");
    callouts.className = "mechanic-callout-grid";
    const tiles = [
      {
        title: "1. EVIDENCE-TAP -> UNLOCK",
        body: "Tap proving diary sentences to retract Seed-Vault Latches. True/False statement stages auto-unlock!"
      },
      {
        title: "2. FRESHWATER ANTI-SPAM",
        body: "Careless taps waste Freshwater Rations and trigger a 2.0s Soil Contamination Warning lockout."
      },
      {
        title: "3. BIOMES & HEIRLOOM SEEDS",
        body: "Grow 10 interactive Canvas biomes and unlock rare Heirloom Seeds for passive inference hints."
      }
    ];
    for (const t of tiles) {
      const tile = document.createElement("div");
      tile.className = "mechanic-tile";
      const st = document.createElement("strong");
      st.textContent = t.title;
      const sp = document.createElement("span");
      sp.textContent = t.body;
      tile.append(st, sp);
      callouts.appendChild(tile);
    }

    const launchRow = document.createElement("div");
    launchRow.className = "hub-launch-row";

    const statsText = document.createElement("div");
    statsText.style.fontSize = "0.82rem";
    statsText.style.color = "var(--text-secondary)";
    statsText.textContent = `RANK: ${rank}  |  BIOMES GROWN: ${restoredCount}/${BIOME_PLOTS.length}  |  BEST GRADE: ${profile.bestGrade || "--"}`;

    const launchBtn = document.createElement("button");
    launchBtn.type = "button";
    launchBtn.id = "btnLaunchExpedition";
    launchBtn.className = "botanist-btn launch-cta";
    launchBtn.textContent = "UNSEAL ARCHIVE & BEGIN CULTIVATION";
    launchBtn.addEventListener("click", () => this.onLaunch());

    launchRow.append(statsText, launchBtn);
    heroCard.append(kicker, h2, brief, callouts, launchRow);

    // Heirloom Seed Vault Card
    const vaultCard = document.createElement("section");
    vaultCard.className = "copper-panel hub-card-pad";
    const vTitle = document.createElement("div");
    vTitle.className = "vault-stage-tag";
    vTitle.textContent = `RARE HEIRLOOM SEED VAULT (${unlockedSet.size}/${HEIRLOOM_CATALOG.length} UNLOCKED)`;

    const vGrid = document.createElement("div");
    vGrid.className = "heirloom-vault-grid";

    for (const seed of HEIRLOOM_CATALOG) {
      const isOpen = unlockedSet.has(seed.id);
      const card = document.createElement("div");
      card.className = `heirloom-card${isOpen ? "" : " locked"}`;

      const icon = createIconCanvas(
        "heirloom",
        28,
        isOpen ? seed.palette : ["#475569", "#94a3b8"]
      );
      if (icon) card.appendChild(icon);

      const meta = document.createElement("div");
      const nameEl = document.createElement("div");
      nameEl.className = "heirloom-card-title";
      nameEl.textContent = isOpen ? seed.name : `LOCKED // STAGE ${seed.unlockedAtQuestion}`;
      const perkEl = document.createElement("div");
      perkEl.className = "heirloom-card-perk";
      perkEl.textContent = isOpen
        ? seed.perk
        : `Solve Seed Vault 0${seed.unlockedAtQuestion} to cultivate this heirloom seed.`;
      meta.append(nameEl, perkEl);
      card.appendChild(meta);
      vGrid.appendChild(card);
    }

    vaultCard.append(vTitle, vGrid);
    leftCol.append(heroCard, vaultCard);

    // Right Column: Outpost Upgrade Workbench
    const rightCol = document.createElement("div");
    rightCol.className = "hub-side-stack";

    const upgCard = document.createElement("section");
    upgCard.className = "copper-panel hub-card-pad";
    const uHead = document.createElement("div");
    uHead.className = "vault-stage-tag";
    uHead.textContent = `GREENHOUSE ENGINEERING WORKBENCH // ${profile.credits || 0} SEED CREDITS`;

    const uList = document.createElement("div");
    uList.className = "upgrade-list";

    for (const track of Object.values(UPGRADE_TRACKS)) {
      const curLvl = profile.upgrades?.[track.id] || 1;
      const curTier = track.levels[curLvl - 1];
      const nextTier = track.levels[curLvl] || null;

      const row = document.createElement("div");
      row.className = "upgrade-row";

      const info = document.createElement("div");
      const tEl = document.createElement("div");
      tEl.className = "upgrade-title";
      tEl.textContent = `${track.name} [LV.${curLvl}/3 -- ${curTier.title}]`;

      const dEl = document.createElement("div");
      dEl.className = "upgrade-desc";
      dEl.textContent = nextTier ? `NEXT (${nextTier.title}): ${nextTier.desc}` : `MAX TIER: ${curTier.desc}`;
      info.append(tEl, dEl);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "botanist-btn";
      if (!nextTier) {
        btn.disabled = true;
        btn.textContent = "MAXED";
      } else {
        btn.disabled = (profile.credits || 0) < nextTier.cost;
        btn.textContent = `UPGRADE (${nextTier.cost})`;
        btn.addEventListener("click", () => this.onBuyUpgrade(track.id));
      }

      row.append(info, btn);
      uList.appendChild(row);
    }

    upgCard.append(uHead, uList);
    rightCol.appendChild(upgCard);

    this.containerEl.append(leftCol, rightCol);
  }
}
