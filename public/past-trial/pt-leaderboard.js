// The SLSJ Past Tense Championship — Three-Tier Leaderboard & Teacher Admin Drawer
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { drawLaurelMedallion } from "./pt-stage.js";

function formatMs(ms) {
  const n = Math.max(0, Number(ms) || 0);
  return `${(n / 1000).toFixed(2)}s`;
}

function formatPrimaryMetric(modeId, row) {
  if (modeId === "sudden_death") return `${row.best_streak} Streak`;
  if (modeId === "sprint_30") return row.best_time_ms > 0 ? formatMs(row.best_time_ms) : "--";
  return `${Number(row.best_score || 0).toLocaleString()} pts`;
}

function formatCupMetric(modeId, avg) {
  if (!avg) return "--";
  if (modeId === "sudden_death") return `${avg} avg streak`;
  if (modeId === "sprint_30") return `${formatMs(avg)} avg`;
  return `${Math.round(avg).toLocaleString()} avg pts`;
}

export class TrialLeaderboardController {
  constructor(rootEl, { onClose = () => {}, audio = null } = {}) {
    this.rootEl = rootEl;
    this.onClose = onClose;
    this.audio = audio;
    this.modeId = "blitz_100";
    this.scope = "class"; // "class" | "p3" | "p4" | "interclass" | "interschool"
    this.adminClassFilter = "";
    this.isAdmin = false;
    this.data = null;
  }

  async open({ modeId = "blitz_100", scope = "class" } = {}) {
    this.modeId = modeId;
    this.scope = scope;
    this.rootEl.hidden = false;
    await this.refresh();
  }

  close() {
    this.rootEl.hidden = true;
    this.onClose();
  }

  async refresh() {
    this.rootEl.innerHTML = `<div class="pt-lb-card"><div class="pt-lb-loading">Loading Colosseum Standings...</div></div>`;
    try {
      const qs = new URLSearchParams({ mode_id: this.modeId, scope: this.scope });
      if (this.scope === "class" && this.adminClassFilter) {
        qs.set("class", this.adminClassFilter);
      }
      const res = await fetch(`/api/past-trial/leaderboard?${qs.toString()}`, {
        credentials: "same-origin",
        cache: "no-store"
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to load leaderboard.");
      }
      this.data = json;
      this.isAdmin = Boolean(json.is_admin);
      this.render();
    } catch (err) {
      this.rootEl.innerHTML = `
        <div class="pt-lb-card">
          <div class="pt-lb-header">
            <h2>Colosseum Standings</h2>
            <button type="button" class="pt-btn pt-btn-ghost" id="ptLbCloseBtn">Close</button>
          </div>
          <div class="pt-lb-empty">${String(err?.message || "Unable to load standings.")}</div>
        </div>`;
      this.rootEl.querySelector("#ptLbCloseBtn")?.addEventListener("click", () => this.close());
    }
  }

  render() {
    const d = this.data;
    if (!d) return;

    const card = document.createElement("div");
    card.className = "pt-lb-card";

    // Header
    const header = document.createElement("div");
    header.className = "pt-lb-header";
    header.innerHTML = `
      <div>
        <div class="pt-lb-kicker">${d.campaign?.title || "Campaign I: Greek Olympic Trial"} \u00b7 ${d.campaign?.endsLabel || "Ends 11 Jan 2027"}</div>
        <h2 class="pt-lb-title">Championship Leaderboards</h2>
      </div>
      <div class="pt-lb-header-actions">
        ${this.isAdmin ? `<button type="button" class="pt-btn pt-btn-bronze" id="ptLbExportCsvBtn">Export CSV</button>` : ""}
        <button type="button" class="pt-btn pt-btn-ghost" id="ptLbCloseBtn">Close</button>
      </div>
    `;
    card.appendChild(header);

    // Mode tabs
    const modeTabs = document.createElement("div");
    modeTabs.className = "pt-lb-tabs";
    [
      ["blitz_100", "100-Second Blitz"],
      ["sudden_death", "Sudden Death"],
      ["sprint_30", "30Q Sprint"]
    ].forEach(([id, label]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pt-tab-btn${this.modeId === id ? " active" : ""}`;
      btn.textContent = label;
      btn.addEventListener("click", () => {
        this.audio?.playMarbleClick(1.05);
        this.modeId = id;
        this.refresh();
      });
      modeTabs.appendChild(btn);
    });
    card.appendChild(modeTabs);

    // Scope tabs (3 tiers + P.3 / P.4 sub-divisions)
    const scopeTabs = document.createElement("div");
    scopeTabs.className = "pt-lb-tabs pt-lb-scope-tabs";
    [
      ["class", "My Class Campaign"],
      ["p3", "P.3 Division (3A-3C)"],
      ["p4", "P.4 Division (4A-4C)"],
      ["interclass", "All-Class & Cup"],
      ["interschool", "Inter-School"]
    ].forEach(([sc, label]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pt-tab-btn pt-scope-btn${this.scope === sc ? " active" : ""}`;
      btn.textContent = label;
      btn.addEventListener("click", () => {
        this.audio?.playMarbleClick(1.1);
        this.scope = sc;
        this.refresh();
      });
      scopeTabs.appendChild(btn);
    });
    card.appendChild(scopeTabs);

    // Admin class selector when viewing Class Campaign
    if (this.isAdmin && this.scope === "class") {
      const bar = document.createElement("div");
      bar.className = "pt-admin-class-bar";
      const lbl = document.createElement("span");
      lbl.textContent = "Inspect Class:";
      bar.appendChild(lbl);
      ["3A", "3B", "3C", "4A", "4B", "4C", "4D"].forEach((cls) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = `pt-mini-pill${d.target_class === cls ? " active" : ""}`;
        b.textContent = cls;
        b.addEventListener("click", () => {
          this.adminClassFilter = cls;
          this.refresh();
        });
        bar.appendChild(b);
      });
      card.appendChild(bar);
    }

    const body = document.createElement("div");
    body.className = "pt-lb-body";

    // Tier 1: Class Campaign Milestone Meter
    if (this.scope === "class" && d.class_campaign) {
      const cc = d.class_campaign;
      const panel = document.createElement("div");
      panel.className = "pt-campaign-meter-card";
      panel.innerHTML = `
        <div class="pt-campaign-head">
          <strong>Class ${d.target_class} Cooperative Campaign</strong>
          <span>${cc.total_runs} / ${cc.next_milestone.runs} Total Runs</span>
        </div>
        <div class="pt-meter-track">
          <div class="pt-meter-fill" style="width:${cc.progress_pct}%"></div>
        </div>
        <div class="pt-campaign-sub">
          Next Banner: <strong>${cc.next_milestone.title}</strong>
          ${cc.unlocked_banners.length > 0 ? ` \u00b7 Unlocked: ${cc.unlocked_banners.map((b) => b.title).join(", ")}` : " \u00b7 Complete runs together to unlock laurel banners"}
        </div>
      `;
      body.appendChild(panel);
    }

    // Tier 2: Class Cup Standings (Top-15 average)
    if ((this.scope === "p3" || this.scope === "p4" || this.scope === "interclass") && Array.isArray(d.class_cup)) {
      const cupWrap = document.createElement("div");
      cupWrap.className = "pt-cup-section";
      cupWrap.innerHTML = `<h3 class="pt-subhead">Class Cup Standings (Top-15 Student Average)</h3>`;
      const grid = document.createElement("div");
      grid.className = "pt-cup-grid";
      d.class_cup.forEach((c) => {
        const item = document.createElement("div");
        item.className = "pt-cup-card";
        const cvs = document.createElement("canvas");
        cvs.className = "pt-medal-canvas";
        cvs.width = 34;
        cvs.height = 34;
        item.appendChild(cvs);
        const info = document.createElement("div");
        info.innerHTML = `
          <div class="pt-cup-name">Class ${c.class_name}</div>
          <div class="pt-cup-stat">${formatCupMetric(this.modeId, c.avg_metric)}</div>
          <div class="pt-cup-sub">${c.participants} challengers</div>
        `;
        item.appendChild(info);
        grid.appendChild(item);
        const tier = c.rank === 1 ? "gold" : c.rank === 2 ? "silver" : "bronze";
        drawLaurelMedallion(cvs, tier, String(c.rank));
      });
      cupWrap.appendChild(grid);
      body.appendChild(cupWrap);
    }

    // Tier 3: School Cup Standings + Teacher Admin Partner School Manager
    if (this.scope === "interschool" && Array.isArray(d.school_cup)) {
      const cupWrap = document.createElement("div");
      cupWrap.className = "pt-cup-section";
      cupWrap.innerHTML = `<h3 class="pt-subhead">Inter-School Cup Standings</h3>`;
      const grid = document.createElement("div");
      grid.className = "pt-cup-grid";
      d.school_cup.forEach((s) => {
        const item = document.createElement("div");
        item.className = `pt-cup-card${s.is_home_school ? " home-school" : ""}`;
        const cvs = document.createElement("canvas");
        cvs.className = "pt-medal-canvas";
        cvs.width = 34;
        cvs.height = 34;
        item.appendChild(cvs);
        const info = document.createElement("div");
        info.innerHTML = `
          <div class="pt-cup-name">${s.school_name}${s.short_code ? ` (${s.short_code})` : ""}</div>
          <div class="pt-cup-stat">${formatCupMetric(this.modeId, s.avg_metric)}</div>
          <div class="pt-cup-sub">${s.participants} participants</div>
        `;
        item.appendChild(info);
        if (this.isAdmin && !s.is_home_school) {
          const del = document.createElement("button");
          del.type = "button";
          del.className = "pt-mini-del";
          del.textContent = "Remove";
          del.addEventListener("click", () => this._deleteSchool(s.id));
          item.appendChild(del);
        }
        grid.appendChild(item);
        const tier = s.rank === 1 ? "gold" : s.rank === 2 ? "silver" : "bronze";
        drawLaurelMedallion(cvs, tier, String(s.rank));
      });
      cupWrap.appendChild(grid);

      if (this.isAdmin) {
        const form = document.createElement("form");
        form.className = "pt-admin-school-form";
        form.innerHTML = `
          <div class="pt-subhead">Teacher Admin: Add / Update Partner School</div>
          <div class="pt-school-inputs">
            <input type="text" name="school_name" placeholder="School Name" required />
            <input type="text" name="short_code" placeholder="Code (e.g. ABC)" maxlength="12" />
            <input type="number" name="blitz_avg" placeholder="Blitz Avg" min="0" />
            <input type="number" name="sudden_death_avg" placeholder="Streak Avg" min="0" step="0.1" />
            <input type="number" name="sprint_avg_ms" placeholder="Sprint Avg (ms)" min="0" />
            <input type="number" name="participants" placeholder="Students" min="0" />
            <button type="submit" class="pt-btn pt-btn-gold">Save School</button>
          </div>
        `;
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          this._saveSchool(new FormData(form));
        });
        cupWrap.appendChild(form);
      }
      body.appendChild(cupWrap);
    }

    // Individual Personal Best Table
    const tableWrap = document.createElement("div");
    tableWrap.className = "pt-table-wrap";
    if (!d.entries || d.entries.length === 0) {
      tableWrap.innerHTML = `<div class="pt-lb-empty">No Championship runs recorded in this tier yet. Be the first to claim the laurel wreath!</div>`;
    } else {
      const table = document.createElement("table");
      table.className = "pt-lb-table";
      table.innerHTML = `
        <thead>
          <tr>
            <th>Rank</th>
            <th>Challenger</th>
            <th>Class</th>
            <th>Record</th>
            <th>Accuracy</th>
            <th>Runs</th>
          </tr>
        </thead>
        <tbody></tbody>
      `;
      const tbody = table.querySelector("tbody");
      d.entries.forEach((row) => {
        const tr = document.createElement("tr");
        const rankTd = document.createElement("td");
        if (row.rank <= 3) {
          const cvs = document.createElement("canvas");
          cvs.className = "pt-rank-canvas";
          cvs.width = 28;
          cvs.height = 28;
          rankTd.appendChild(cvs);
          drawLaurelMedallion(cvs, row.rank === 1 ? "gold" : row.rank === 2 ? "silver" : "bronze", String(row.rank));
        } else {
          rankTd.textContent = `#${row.rank}`;
        }
        tr.appendChild(rankTd);

        const nameTd = document.createElement("td");
        nameTd.className = "pt-lb-name";
        nameTd.textContent = row.nameplate;
        tr.appendChild(nameTd);

        const clsTd = document.createElement("td");
        clsTd.textContent = row.class_name;
        tr.appendChild(clsTd);

        const recTd = document.createElement("td");
        recTd.className = "pt-lb-metric";
        recTd.textContent = formatPrimaryMetric(this.modeId, row);
        tr.appendChild(recTd);

        const accTd = document.createElement("td");
        accTd.textContent = `${Number(row.best_accuracy || 0).toFixed(1)}%`;
        tr.appendChild(accTd);

        const runsTd = document.createElement("td");
        runsTd.textContent = String(row.runs_count || 1);
        tr.appendChild(runsTd);

        tbody.appendChild(tr);
      });
      tableWrap.appendChild(table);
    }
    body.appendChild(tableWrap);
    card.appendChild(body);

    this.rootEl.innerHTML = "";
    this.rootEl.appendChild(card);

    card.querySelector("#ptLbCloseBtn")?.addEventListener("click", () => {
      this.audio?.playMarbleClick(0.95);
      this.close();
    });
    card.querySelector("#ptLbExportCsvBtn")?.addEventListener("click", () => {
      window.location.href = `/api/past-trial/export?mode_id=${encodeURIComponent(this.modeId)}`;
    });
  }

  async _saveSchool(formData) {
    const payload = {
      school_name: formData.get("school_name"),
      short_code: formData.get("short_code"),
      blitz_avg: Number(formData.get("blitz_avg")) || 0,
      sudden_death_avg: Number(formData.get("sudden_death_avg")) || 0,
      sprint_avg_ms: Number(formData.get("sprint_avg_ms")) || 0,
      participants: Number(formData.get("participants")) || 0
    };
    const res = await fetch("/api/past-trial/schools", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      await this.refresh();
    }
  }

  async _deleteSchool(id) {
    const res = await fetch(`/api/past-trial/schools?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "same-origin"
    });
    if (res.ok) {
      await this.refresh();
    }
  }
}
