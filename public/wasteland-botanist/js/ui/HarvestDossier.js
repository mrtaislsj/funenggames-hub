// HarvestDossier.js - View 3: Post-Expedition Ecological Restoration Audit & Hub Sync Dossier
// Strict Zero-SVG, Zero-Emoji module

import { createIconCanvas } from "../render/BotanistSpriteAtlas.js";

export class HarvestDossier {
  constructor({ containerEl, onReplay, onReturnOutpost }) {
    this.containerEl = containerEl;
    this.onReplay = onReplay || (() => {});
    this.onReturnOutpost = onReturnOutpost || (() => {});
  }

  render(summary, syncStatus = { synced: false }) {
    if (!this.containerEl || !summary) return;
    this.containerEl.innerHTML = "";

    const card = document.createElement("section");
    card.className = "copper-panel";

    // Hero Header
    const hero = document.createElement("div");
    hero.className = "dossier-hero";

    const leftCluster = document.createElement("div");
    leftCluster.style.display = "flex";
    leftCluster.style.alignItems = "center";
    leftCluster.style.gap = "16px";

    const badge = document.createElement("div");
    badge.className = "grade-crest-badge";
    badge.textContent = summary.grade;

    const titleWrap = document.createElement("div");
    const kicker = document.createElement("div");
    kicker.className = "hub-kicker";
    kicker.textContent = syncStatus?.synced
      ? `HUB SYNC COMPLETE // +${summary.coinsEarned} HUB POINTS AWARDED`
      : `LOCAL GREENHOUSE LOG SAVED // +${summary.creditsEarned} SEED CREDITS`;

    const h2 = document.createElement("h2");
    h2.className = "hub-headline";
    h2.style.margin = "4px 0";
    h2.textContent = summary.gradeLabel;

    const sub = document.createElement("div");
    sub.style.fontSize = "0.86rem";
    sub.style.color = "var(--text-secondary)";
    sub.textContent = `Archive "May and Alice" Verified -- ${summary.biomesRestored.length} of ${summary.totalQuestions} Wasteland Biomes Restored!`;

    titleWrap.append(kicker, h2, sub);
    leftCluster.append(badge, titleWrap);

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.flexWrap = "wrap";
    actions.style.gap = "10px";

    const replayBtn = document.createElement("button");
    replayBtn.type = "button";
    replayBtn.className = "botanist-btn launch-cta";
    replayBtn.textContent = "CULTIVATE AGAIN";
    replayBtn.addEventListener("click", () => this.onReplay());

    const hubBtn = document.createElement("button");
    hubBtn.type = "button";
    hubBtn.className = "botanist-btn";
    hubBtn.textContent = "GREENHOUSE OUTPOST";
    hubBtn.addEventListener("click", () => this.onReturnOutpost());

    actions.append(replayBtn, hubBtn);
    hero.append(leftCluster, actions);
    card.appendChild(hero);

    // Metrics Grid
    const metricsGrid = document.createElement("div");
    metricsGrid.className = "dossier-metrics-grid";
    const metrics = [
      { label: "FIRST-TRY HARVEST", value: `${summary.firstTryCount} / ${summary.totalQuestions}` },
      { label: "BIOSPHERE RESTORED", value: `${summary.restorationPct}%` },
      { label: "FRESHWATER SAVED", value: `${summary.freshwaterRemaining}%` },
      { label: "MAX STREAK", value: `${summary.maxStreak}X` },
      { label: "SEED CREDITS", value: `+${summary.creditsEarned}` },
      { label: "HEIRLOOMS UNLOCKED", value: `${summary.unlockedHeirlooms.length} / 5` }
    ];
    for (const m of metrics) {
      const box = document.createElement("div");
      box.className = "metric-box";
      const l = document.createElement("div");
      l.className = "metric-label";
      l.textContent = m.label;
      const v = document.createElement("div");
      v.className = "metric-value";
      v.textContent = m.value;
      box.append(l, v);
      metricsGrid.appendChild(box);
    }
    card.appendChild(metricsGrid);

    // Heirloom Seeds Showcase Strip
    if (summary.unlockedHeirlooms.length > 0) {
      const strip = document.createElement("div");
      strip.style.padding = "0 20px 14px";
      strip.style.display = "flex";
      strip.style.flexWrap = "wrap";
      strip.style.gap = "8px";
      for (const seed of summary.unlockedHeirlooms) {
        const chip = document.createElement("span");
        chip.className = "seed-chip";
        const icon = createIconCanvas("heirloom", 16, seed.palette);
        if (icon) chip.appendChild(icon);
        const txt = document.createElement("span");
        txt.textContent = `${seed.name} (${seed.rarity})`;
        chip.appendChild(txt);
        strip.appendChild(chip);
      }
      card.appendChild(strip);
    }

    // Per-Question Close-Reading Audit Log
    const auditWrap = document.createElement("div");
    auditWrap.className = "audit-log-list";
    const auditHeader = document.createElement("div");
    auditHeader.className = "vault-stage-tag";
    auditHeader.textContent = "BOTANICAL FIELD LOG // 10-STAGE CLOSE-READING VERIFICATION";
    auditWrap.appendChild(auditHeader);

    for (const item of summary.questionLogs) {
      const row = document.createElement("div");
      row.className = "audit-row";

      const top = document.createElement("div");
      top.style.fontWeight = "800";
      top.style.color = "var(--brass-highlight)";
      top.textContent = `PLOT ${String(item.number).padStart(2, "0")} [${item.biomeName}] -- ${item.prompt}`;

      const ans = document.createElement("div");
      ans.style.fontSize = "0.86rem";
      ans.style.color = "var(--emerald-bright)";
      ans.style.marginTop = "3px";
      ans.textContent = `VERIFIED ANSWER: ${item.chosenOption}  (${item.firstTryMc ? "First-Try Clean Graft" : "Recovered Graft"})`;

      const exp = document.createElement("div");
      exp.style.fontSize = "0.81rem";
      exp.style.color = "var(--text-muted)";
      exp.style.marginTop = "4px";
      exp.textContent = item.explanation;

      row.append(top, ans, exp);
      auditWrap.appendChild(row);
    }

    card.appendChild(auditWrap);
    this.containerEl.appendChild(card);
  }
}
