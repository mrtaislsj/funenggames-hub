// DiagnosticBar.js — 0-4 Diagnostic Charges & 4 Active Triage Skills
import { createPixelIcon } from "../sprites/ui-icons.js";

const SKILLS = [
  { id: "stat_labs", name: "Order Stat Labs", cost: 1, icon: "lab", desc: "Dim irrelevant sections" },
  { id: "rule_out", name: "Rule Out Differential", cost: 2, icon: "shield", desc: "Eliminate 2 wrong MCs" },
  { id: "epinephrine", name: "Epinephrine Push", cost: 3, icon: "heart", desc: "+35% Stability & reset lock" },
  { id: "miracle", name: "Miracle Synthesis", cost: 4, icon: "bolt", desc: "Next tap auto-solves (3x)" }
];

export class DiagnosticBar {
  constructor(rootEl) {
    this.rootEl = rootEl;
  }

  render(snapshot, { onUseSkill }) {
    this.rootEl.textContent = "";

    const top = document.createElement("div");
    top.style.display = "flex";
    top.style.alignItems = "center";
    top.style.justifyContent = "space-between";
    top.style.gap = "8px";

    const label = document.createElement("span");
    label.style.fontFamily = "var(--font-mono)";
    label.style.fontSize = "0.76rem";
    label.style.fontWeight = "800";
    label.style.color = "var(--bio-cyan)";
    label.textContent = `DIAGNOSTIC CHARGES (${snapshot.charges}/4)`;

    const pips = document.createElement("div");
    pips.className = "charge-pips";
    for (let i = 0; i < 4; i++) {
      const pip = document.createElement("span");
      pip.className = `charge-pip${i < snapshot.charges ? " filled" : ""}`;
      pips.appendChild(pip);
    }
    top.append(label, pips);
    this.rootEl.appendChild(top);

    const grid = document.createElement("div");
    grid.className = "skill-buttons-grid";
    for (const sk of SKILLS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "clinical-btn skill-btn";
      btn.disabled = snapshot.charges < sk.cost;
      btn.appendChild(createPixelIcon(sk.icon, 16));

      const txt = document.createElement("span");
      txt.innerHTML = `<strong>${sk.name}</strong> [${sk.cost}]<br><small style="color:var(--ink-muted)">${sk.desc}</small>`;
      btn.appendChild(txt);
      btn.addEventListener("click", () => onUseSkill(sk.id));
      grid.appendChild(btn);
    }
    this.rootEl.appendChild(grid);
  }
}
