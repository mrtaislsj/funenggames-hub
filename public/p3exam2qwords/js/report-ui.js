// Question Words Field Guide Modal & Expedition Complete Grand Report Modal
class ReportUI {
  constructor(audioEngine) {
    this.audio = audioEngine;
    this._renderGuideCards();
    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById("btn-open-guide").addEventListener("click", () => {
      document.getElementById("guide-modal").classList.remove("hidden");
    });
    document.getElementById("btn-close-guide").addEventListener("click", () => {
      document.getElementById("guide-modal").classList.add("hidden");
    });
    document.getElementById("btn-close-report").addEventListener("click", () => {
      document.getElementById("report-modal").classList.add("hidden");
    });
  }

  _renderGuideCards() {
    const grid = document.getElementById("guide-grid");
    if (!grid) return;
    grid.innerHTML = "";
    QUESTION_WORD_GUIDE.forEach((item) => {
      const card = document.createElement("div");
      card.className = "guide-card";
      card.innerHTML = `
        <div class="guide-card-head">
          <span class="guide-word">${item.word}</span>
          <span class="guide-asks">${item.asks}</span>
        </div>
        <div class="guide-clue">Clues: ${item.clue}</div>
        <div class="guide-example">${item.example}</div>
      `;
      grid.appendChild(card);
    });
  }

  openExpeditionReport(summary, callbacks) {
    this.audio.playVictoryFanfare();

    const pct = Math.round((summary.correctCount / summary.totalQuestions) * 100);
    let medal = "🥉", rankTitle = "BRONZE FIELD SCOUT";
    if (pct >= 96) { medal = "👑"; rankTitle = "GRAND MASTER PHOTOGRAPHER"; }
    else if (pct >= 84) { medal = "🥇"; rankTitle = "GOLD WILDLIFE RANGER"; }
    else if (pct >= 68) { medal = "🥈"; rankTitle = "SILVER EXPEDITION EXPLORER"; }

    document.getElementById("report-medal").textContent = medal;
    document.getElementById("report-rank").textContent = rankTitle;
    document.getElementById("report-sub").textContent =
      pct === 100
        ? "Flawless 25/25 Question Words Expedition across all 6 biomes!"
        : `Completed all ${summary.totalQuestions} spots from Viridian Meadow to Starlight Summit!`;

    document.getElementById("rep-accuracy").textContent = `${summary.correctCount}/${summary.totalQuestions} (${pct}%)`;
    document.getElementById("rep-score").textContent = summary.runScore.toLocaleString();
    document.getElementById("rep-streak").textContent = `x${summary.bestStreak}`;
    document.getElementById("rep-new").textContent = `+${summary.newEntriesCount}`;

    // Question-Word Skill Mastery Breakdown
    const masteryWrap = document.getElementById("report-mastery");
    masteryWrap.innerHTML = "";
    Object.entries(summary.skillStats).forEach(([skill, st]) => {
      const chip = document.createElement("div");
      const allRight = st.correct === st.total;
      chip.className = `mastery-chip ${allRight ? "perfect" : "needs-work"}`;
      chip.innerHTML = `<span>${skill}</span><strong>${st.correct}/${st.total}</strong>`;
      masteryWrap.appendChild(chip);
    });

    // Top 3 Polaroid Highlights from this Expedition
    const hiWrap = document.getElementById("report-highlights");
    hiWrap.innerHTML = "";
    const topShots = [...summary.runCaptures]
      .sort((a, b) => b.scoreData.totalScore - a.scoreData.totalScore)
      .slice(0, 3);

    if (topShots.length === 0) {
      hiWrap.innerHTML = `<p style="color:#94a3b8;grid-column:1/-1;text-align:center;">No photos captured on this run yet — try Retry Missed or Endless Safari!</p>`;
    } else {
      topShots.forEach((shot) => {
        const card = document.createElement("div");
        card.className = `album-card ${shot.isShiny ? "shiny-card" : ""}`;
        const imgStyle = shot.isFallbackThumb
          ? `style="object-fit:contain;padding:10px;background:radial-gradient(circle,#1e335c 0%,#091020 100%);"`
          : "";
        card.innerHTML = `
          <img src="${shot.dataUrl}" alt="${shot.entry.name}" ${imgStyle} />
          <div class="album-card-meta">
            <span>${shot.isShiny ? "✨ " : ""}${shot.entry.name}</span>
            <span>${shot.grade}</span>
          </div>
          <div class="album-card-sub">
            <span>${shot.scoreData.totalScore.toLocaleString()} PTS</span>
            <span>${BIOME_CONFIG[shot.biomeKey].shortName}</span>
          </div>
        `;
        hiWrap.appendChild(card);
      });
    }

    // Wire action buttons
    const retryBtn = document.getElementById("btn-report-retry");
    if (summary.missedIndices.length > 0) {
      retryBtn.classList.remove("hidden");
      retryBtn.textContent = `🔁 RETRY MISSED (${summary.missedIndices.length})`;
      retryBtn.onclick = () => {
        document.getElementById("report-modal").classList.add("hidden");
        callbacks.onRetryMissed();
      };
    } else {
      retryBtn.classList.add("hidden");
    }

    document.getElementById("btn-report-safari").onclick = () => {
      document.getElementById("report-modal").classList.add("hidden");
      callbacks.onStartSafari();
    };

    document.getElementById("btn-report-restart").onclick = () => {
      document.getElementById("report-modal").classList.add("hidden");
      callbacks.onRestartExpedition();
    };

    document.getElementById("report-modal").classList.remove("hidden");
  }
}
