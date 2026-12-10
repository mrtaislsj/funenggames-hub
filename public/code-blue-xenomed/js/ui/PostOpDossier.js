// PostOpDossier.js — Post-Op Medical Audit Dossier, Canvas Skill Radar & CSV/JSON Scorecard Export
export class PostOpDossier {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(report, ward, { onReturnLobby, onReplay }) {
    this.rootEl.textContent = "";

    const grid = document.createElement("div");
    grid.className = "dossier-grid";

    // Left: Annotated Color-Coded Heatmap of the Passage
    const left = document.createElement("div");
    left.className = "panel-box";
    const lh = document.createElement("h2");
    lh.className = "panel-heading";
    lh.textContent = "POST-OP ANNOTATED CHART HEATMAP";
    left.appendChild(lh);

    const heatScroll = document.createElement("div");
    heatScroll.className = "chart-scroll-body";
    heatScroll.style.maxHeight = "56vh";

    const trapped = new Set(report.trappedSentenceIds || []);
    for (const sec of ward.sections || []) {
      const blk = document.createElement("div");
      blk.className = "chart-section-block";
      const t = document.createElement("div");
      t.className = "chart-section-title";
      t.textContent = sec.title;
      blk.appendChild(t);

      for (const para of sec.paragraphs) {
        const p = document.createElement("p");
        p.className = "chart-paragraph";
        for (const s of para.sentences) {
          const sp = document.createElement("span");
          sp.className = "sentence";
          sp.textContent = s.text;
          const qNum = report.clearedSentenceMap?.[s.id];
          if (qNum) {
            sp.classList.add("biomarker-locked");
            const tag = document.createElement("strong");
            tag.style.fontFamily = "var(--font-mono)";
            tag.style.fontSize = "0.72rem";
            tag.style.marginRight = "4px";
            tag.style.color = "#fde047";
            tag.textContent = `[Q${qNum}]`;
            sp.prepend(tag);
          } else if (trapped.has(s.id)) {
            sp.classList.add("wrong-tap");
          }
          p.appendChild(sp);
          p.appendChild(document.createTextNode(" "));
        }
        blk.appendChild(p);
      }
      heatScroll.appendChild(blk);
    }
    left.appendChild(heatScroll);

    // Right: Grade, Canvas Comprehension Skill Radar & Export Controls
    const right = document.createElement("div");
    right.className = "panel-box";
    const rh = document.createElement("h2");
    rh.className = "panel-heading";
    rh.textContent = `POST-OP AUDIT DOSSIER · GRADE ${report.grade}`;
    right.appendChild(rh);

    const statsLine = document.createElement("div");
    statsLine.style.fontFamily = "var(--font-mono)";
    statsLine.style.fontSize = "0.84rem";
    statsLine.style.color = "#a7f3d0";
    statsLine.style.marginBottom = "12px";
    statsLine.textContent = `ACCURACY ${report.accuracy}% · XP +${report.xpEarned} · COINS +${report.coinsEarned} · MAX STREAK ${report.maxStreak} · FINAL STABILITY ${report.finalStability}%`;
    right.appendChild(statsLine);

    const radarWrap = document.createElement("div");
    radarWrap.className = "radar-wrap";
    const canvas = document.createElement("canvas");
    canvas.id = "skillRadarCanvas";
    canvas.width = 280;
    canvas.height = 280;
    radarWrap.appendChild(canvas);
    right.appendChild(radarWrap);
    this._drawRadar(canvas, report.skillStats);

    // Export & Navigation Buttons
    const btnRow = document.createElement("div");
    btnRow.style.display = "flex";
    btnRow.style.flexWrap = "wrap";
    btnRow.style.gap = "8px";
    btnRow.style.marginTop = "16px";

    const jsonBtn = document.createElement("button");
    jsonBtn.type = "button";
    jsonBtn.className = "clinical-btn primary";
    jsonBtn.textContent = "EXPORT JSON SCORECARD";
    jsonBtn.addEventListener("click", () => this._download(`${report.wardId}_audit.json`, JSON.stringify(report, null, 2), "application/json"));

    const csvBtn = document.createElement("button");
    csvBtn.type = "button";
    csvBtn.className = "clinical-btn gold";
    csvBtn.textContent = "EXPORT CSV GRADEBOOK";
    csvBtn.addEventListener("click", () => {
      const header = "Question,Skill,FirstTryMC,WrongTaps,XP\n";
      const rows = report.logs.map((l) => `${l.qNum},"${l.skill}",${l.firstTryMc},${l.wrongTaps},${l.xp}`).join("\n");
      this._download(`${report.wardId}_scorecard.csv`, header + rows, "text/csv");
    });

    const replayBtn = document.createElement("button");
    replayBtn.type = "button";
    replayBtn.className = "clinical-btn emerald";
    replayBtn.textContent = "REPLAY WARD";
    replayBtn.addEventListener("click", onReplay);

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "clinical-btn";
    backBtn.textContent = "RETURN TO SHIFT LOBBY";
    backBtn.addEventListener("click", onReturnLobby);

    btnRow.append(jsonBtn, csvBtn, replayBtn, backBtn);
    right.appendChild(btnRow);

    grid.append(left, right);
    this.rootEl.appendChild(grid);
  }

  _drawRadar(canvas, skillStats) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2, r = 92;
    ctx.clearRect(0, 0, w, h);

    const keys = Object.keys(skillStats || {});
    const axes = keys.length >= 3 ? keys : ["Literal Recall", "Inference", "Vocabulary", "Verification"];
    const values = axes.map((k) => {
      const st = skillStats?.[k];
      return st && st.total > 0 ? st.correct / st.total : 1;
    });

    // Grid rings
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    for (let ring = 1; ring <= 4; ring++) {
      ctx.beginPath();
      axes.forEach((_, i) => {
        const a = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
        const px = cx + Math.cos(a) * ((r * ring) / 4);
        const py = cy + Math.sin(a) * ((r * ring) / 4);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
    }

    // Data polygon
    ctx.fillStyle = "rgba(34, 211, 238, 0.28)";
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2;
    ctx.beginPath();
    values.forEach((v, i) => {
      const a = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
      const px = cx + Math.cos(a) * (r * Math.max(0.15, v));
      const py = cy + Math.sin(a) * (r * Math.max(0.15, v));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    axes.forEach((k, i) => {
      const a = -Math.PI / 2 + (i / axes.length) * Math.PI * 2;
      const lx = cx + Math.cos(a) * (r + 22);
      const ly = cy + Math.sin(a) * (r + 16);
      ctx.fillText(`${k.slice(0, 12)} ${Math.round(values[i] * 100)}%`, lx, ly);
    });
  }

  _download(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
