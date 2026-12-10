// Cross-Exam Chronicles — Post-Trial Annotated Dossier & Canvas Skill Radar (ZERO SVG, ZERO Line Numbers)

export class DossierReport {
  constructor(overlayEl, onReplay) {
    this.overlayEl = overlayEl;
    this.onReplay = onReplay;
  }

  show({ won, caseData, state, rank, mpRoom = null }) {
    const totalAttempts = Object.values(state.skillStats).reduce((s, b) => s + b.attempts, 0);
    const totalCorrect = Object.values(state.skillStats).reduce((s, b) => s + b.correct, 0);
    const mcAcc = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    const tapAcc = state.totalTaps > 0 ? Math.round((state.validTaps / state.totalTaps) * 100) : 0;

    let podiumHtml = "";
    if (mpRoom && Array.isArray(mpRoom.players) && mpRoom.players.length > 1) {
      const ranked = [...mpRoom.players].sort((a, b) => b.score - a.score);
      const medals = ["1ST", "2ND", "3RD", "4TH"];
      podiumHtml = `
        <div style="background:#10192e; border:2px solid #ffd659; padding:10px 14px; margin-bottom:14px;">
          <div style="font-family:var(--font-pixel); font-size:10px; color:#ffd659; margin-bottom:8px;">
            COURTROOM DUEL STANDINGS (ROOM ${mpRoom.roomCode})
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            ${ranked
              .map(
                (p, i) => `
              <div class="mp-player-chip ${i === 0 ? "active-turn" : ""}" style="flex:1; min-width:160px; justify-content:space-between;">
                <span><strong style="color:#ffd659;">${medals[i] || `#${i + 1}`}</strong> ${p.name}</span>
                <span class="mp-score-num">${p.score} PTS</span>
              </div>`
              )
              .join("")}
          </div>
        </div>
      `;
    }

    this.overlayEl.innerHTML = `
      <div class="modal-card">
        <div class="title-banner" style="margin-bottom:12px;">
          <h1 style="color:${won ? "#ffd659" : "#ff6b6b"}; font-size:20px;">
            ${won ? "VERDICT: CASE SOLVED!" : "MISTRIAL — COURT ADJOURNED"}
          </h1>
          <p>
            ${won ? "Every claim was backed by exact textual proof." : "Judge's Patience was depleted. Review the annotated record and try again!"}
          </p>
          <div style="margin-top:8px; font-family:var(--font-pixel); font-size:9px; color:#fff0a8; line-height:1.8;">
            XP EARNED: +${state.xpEarned} &nbsp;|&nbsp; RANK: ${rank.toUpperCase()} &nbsp;|&nbsp; EVIDENCE ACCURACY: ${tapAcc}% &nbsp;|&nbsp; REBUTTAL ACCURACY: ${mcAcc}% &nbsp;|&nbsp; MAX STREAK: ${state.maxStreak}x
          </div>
        </div>
        ${podiumHtml}

        <div class="dossier-grid">
          <div>
            <div style="font-family:var(--font-pixel); font-size:9px; color:#ffd659; margin-bottom:6px;">
              ANNOTATED EVIDENCE HEATMAP (GREEN = PROVEN EVIDENCE • RED = TRAP HITS)
            </div>
            <div class="dossier-passage" id="dossier-passage-body"></div>
          </div>

          <div class="radar-box">
            <div style="font-family:var(--font-pixel); font-size:9px; color:#ffd659;">
              COMPREHENSION SKILL RADAR
            </div>
            <canvas id="radar-canvas" width="260" height="240"></canvas>
            <div id="radar-legend" style="width:100%; font-size:12px; color:#e2d2b0; line-height:1.6;"></div>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-top:16px;">
          <div style="display:flex; gap:8px;">
            <button id="btn-export-json" class="px-btn">EXPORT JSON</button>
            <button id="btn-export-csv" class="px-btn">EXPORT CSV</button>
          </div>
          <button id="btn-replay-trial" class="px-btn px-btn-gold">RETURN TO LOADOUT / REPLAY</button>
        </div>
      </div>
    `;

    // Render Annotated Passage Heatmap (strictly ZERO line numbers)
    const passageEl = this.overlayEl.querySelector("#dossier-passage-body");
    for (const sec of caseData.sections) {
      const h = document.createElement("h3");
      h.textContent = sec.heading;
      h.style.cssText = "font-size:19px; color:#3b1e0e; border-bottom:1px solid #c4a472; margin:8px 0 6px;";
      passageEl.appendChild(h);

      for (const para of sec.paragraphs) {
        const p = document.createElement("p");
        p.style.marginBottom = "10px";
        para.sentences.forEach((s, idx) => {
          const span = document.createElement("span");
          const qNums = state.evidenceMap[s.id] || [];
          const traps = state.trapHits[s.id] || 0;

          if (qNums.length > 0) {
            span.style.background = "#ffe787";
            span.style.padding = "1px 3px";
            span.style.borderBottom = "2px solid #c98600";
            qNums.forEach((n) => {
              const tag = document.createElement("span");
              tag.className = "q-tag";
              tag.textContent = `Q${n}`;
              span.appendChild(tag);
            });
          } else if (traps > 0) {
            span.style.background = "#ffc4c4";
            span.style.padding = "1px 3px";
          }

          span.appendChild(document.createTextNode(s.text));

          if (traps > 0) {
            const tTag = document.createElement("span");
            tTag.className = "trap-tag";
            tTag.textContent = `TRAP x${traps}`;
            span.appendChild(tTag);
          }

          p.appendChild(span);
          if (idx < para.sentences.length - 1) p.appendChild(document.createTextNode(" "));
        });
        passageEl.appendChild(p);
      }
    }

    // Draw Canvas Skill Radar (ZERO SVG!)
    const metrics = [
      { key: "literal", label: "Literal Recall" },
      { key: "cause_effect", label: "Cause & Effect" },
      { key: "inference", label: "Inference" },
      { key: "true_false", label: "True / False" }
    ].map((m) => {
      const b = state.skillStats[m.key];
      const pct = b.attempts > 0 ? Math.round((b.correct / b.attempts) * 100) : 0;
      return { ...m, pct };
    });

    this._drawRadarCanvas(this.overlayEl.querySelector("#radar-canvas"), metrics);
    const legendEl = this.overlayEl.querySelector("#radar-legend");
    legendEl.innerHTML = metrics
      .map((m) => `<div style="display:flex; justify-content:space-between;"><span>${m.label}</span><strong style="color:#ffd659;">${m.pct}%</strong></div>`)
      .join("");

    // Export handlers
    const reportPayload = {
      caseId: caseData.id,
      caseTitle: caseData.title,
      won,
      xpEarned: state.xpEarned,
      attorneyClass: state.attorneyClass.name,
      evidenceAccuracyPct: tapAcc,
      rebuttalAccuracyPct: mcAcc,
      maxStreak: state.maxStreak,
      hastyWarnings: state.hastyWarnings,
      skills: Object.fromEntries(metrics.map((m) => [m.label, `${m.pct}%`])),
      exportedAt: new Date().toISOString()
    };

    this.overlayEl.querySelector("#btn-export-json").addEventListener("click", () => {
      this._downloadFile("cross-exam-dossier.json", JSON.stringify(reportPayload, null, 2), "application/json");
    });

    this.overlayEl.querySelector("#btn-export-csv").addEventListener("click", () => {
      const headers = ["Case", "Won", "XP", "Class", "EvidenceAcc%", "RebuttalAcc%", "MaxStreak", ...metrics.map((m) => m.label)];
      const row = [caseData.title, won, state.xpEarned, state.attorneyClass.name, tapAcc, mcAcc, state.maxStreak, ...metrics.map((m) => `${m.pct}%`)];
      const csv = `${headers.join(",")}\n${row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")}`;
      this._downloadFile("cross-exam-dossier.csv", csv, "text/csv");
    });

    this.overlayEl.querySelector("#btn-replay-trial").addEventListener("click", () => {
      this.overlayEl.classList.add("hidden");
      this.onReplay();
    });

    this.overlayEl.classList.remove("hidden");
  }

  _drawRadarCanvas(canvas, metrics) {
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2 + 4;
    const r = 74;

    ctx.clearRect(0, 0, w, h);

    // Concentric diamond web rings
    for (let ring = 1; ring <= 4; ring++) {
      const rr = (r * ring) / 4;
      ctx.beginPath();
      metrics.forEach((_, i) => {
        const ang = -Math.PI / 2 + (Math.PI * 2 * i) / metrics.length;
        const x = cx + Math.cos(ang) * rr;
        const y = cy + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.strokeStyle = ring === 4 ? "#8c5e12" : "#3d2616";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Axes & Labels
    ctx.font = "bold 9px 'Atkinson Hyperlegible', sans-serif";
    ctx.fillStyle = "#e8d5b7";
    ctx.textAlign = "center";
    metrics.forEach((m, i) => {
      const ang = -Math.PI / 2 + (Math.PI * 2 * i) / metrics.length;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      ctx.strokeStyle = "#4d311d";
      ctx.stroke();

      const lx = cx + Math.cos(ang) * (r + 22);
      const ly = cy + Math.sin(ang) * (r + 16);
      ctx.fillText(m.label, lx, ly);
    });

    // Filled Skill Polygon
    ctx.beginPath();
    metrics.forEach((m, i) => {
      const ang = -Math.PI / 2 + (Math.PI * 2 * i) / metrics.length;
      const valR = Math.max(8, (m.pct / 100) * r);
      const x = cx + Math.cos(ang) * valR;
      const y = cy + Math.sin(ang) * valR;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 214, 89, 0.32)";
    ctx.fill();
    ctx.strokeStyle = "#ffd659";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  _downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}
