// Mode 41: High-Stakes Vault — Bespoke Beat 2 Press-Your-Luck Chest Gamble & Brass Compass Key Crank Chore
// Right Answer: BANK your unbanked chest loot safely, or CRACK the next chest for x2 (x3 in Final 3) jewels
// while risking a Mimic that eats ONLY unbanked loot (earned quiz points are never touched).
// Wrong Answer: Turn the brass compass key in a circle until it gleams (crank gesture).
// Dedicated foley (chest_creak / mimic_snap / coin_cascade / key_click) — zero origami_fold cue reuse.
// ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountCrankChore, onTap } from "../../ui/toy-kit.js?v=3";

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const ms = snapshot?.room?.mode_state || {};
  const myKey = String(snapshot?.my_player?.login_id || "").toLowerCase();
  const loot = Number(ms.unbanked_loot?.[myKey]) || 0;
  const banked = Number(ms.banked_gold?.[myKey]) || 0;
  const swing = Boolean(ms.beats?.swing_active);
  let lidOpen = 0;
  let picked = "";
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(el("div", "live-toy-counter", `UNBANKED LOOT: ${loot} // BANKED GOLD: ${banked}${swing ? " // FINAL 3: x3 JEWELS!" : ""}`));

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#2a1620";
      c.fillRect(0, 0, w, h);
      const glow = c.createRadialGradient(w * 0.5, h * 0.55, 8, w * 0.5, h * 0.55, w * 0.45);
      glow.addColorStop(0, "rgba(250, 210, 120, 0.35)");
      glow.addColorStop(1, "rgba(42, 22, 32, 0)");
      c.fillStyle = glow;
      c.fillRect(0, 0, w, h);

      if (picked) lidOpen = Math.min(1, lidOpen + dt * 3);
      const cx = w * 0.5;
      const by = h * 0.72;
      // Chest base
      c.fillStyle = "#7c3f1d";
      c.fillRect(cx - 60, by - 34, 120, 40);
      c.fillStyle = "#e8b44c";
      c.fillRect(cx - 60, by - 20, 120, 5);
      c.fillRect(cx - 6, by - 30, 12, 14);
      // Lid (rotates open)
      c.save();
      c.translate(cx - 60, by - 34);
      c.rotate(-lidOpen * 1.1);
      c.fillStyle = picked === "mimic" ? "#9f1239" : "#92400e";
      c.fillRect(0, -26, 120, 26);
      c.fillStyle = "#e8b44c";
      c.fillRect(0, -6, 120, 4);
      c.restore();
      // Bobbing coins on the floor
      for (let i = 0; i < 7; i += 1) {
        c.fillStyle = "#fad02c";
        c.beginPath();
        c.ellipse(cx - 100 + i * 33, by + 10 + Math.sin(t * 3 + i) * 1.5, 7, 3.5, 0, 0, Math.PI * 2);
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const choose = (id) => {
    if (sent) return;
    sent = true;
    picked = id === "bank" ? "bank" : "crack";
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    const prec = clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6);
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.5, "#fad02c", 26);
    audio?.play?.(id === "bank" ? "coin_cascade" : "chest_creak");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === id));
    submit({ choice: id, precision: prec });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = [
    { id: "bank", label: `Bank Safe Gold (+${loot + 10})`, col: "#4ade80" },
    { id: "crack", label: `Crack Next Chest (x${swing ? 3 : 2} or Mimic!)`, col: "#f59e0b" }
  ].map((opt) => {
    const b = el("button", "live-toy-choice-btn", opt.label);
    b.type = "button";
    b.dataset.id = opt.id;
    b.style.setProperty("--toy-btn-color", opt.col);
    offs.push(onTap(b, () => choose(opt.id)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => choose("bank")
  };
}

export function mountChore(host, ctx) {
  return mountCrankChore(host, ctx, {
    label: "POLISH COMPASS KEY",
    turns: 1.3,
    wheelColor: "#e8b44c",
    crankCue: "key_click",
    doneCue: "coin_cascade"
  });
}
