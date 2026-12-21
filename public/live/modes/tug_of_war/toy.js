// Mode 2: Tug-of-War Arena — Bespoke Beat 2 iPad Toy & Chalk Hands Scrub Chore
// Right Answer: Pull on the molten sweet-spot gauge OR lock Brace Stance to counter-snap reckless pullers.
// Wrong Answer: Scrub across the gymnastic chalk block to dust your palms (scrub gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap, rgba, shade } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const myTeam = snapshot?.my_player?.team_id || "A";
  const teamCol = myTeam === "B" ? "#3c84f5" : "#d9264e";
  let marker = 0.5;
  let braced = false;
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#1c1121");
      bg.addColorStop(1, "#381824");
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);

      // Molten chasm glow at centre
      const pit = c.createRadialGradient(w * 0.5, h, 8, w * 0.5, h, w * 0.34);
      pit.addColorStop(0, "rgba(247, 142, 44, 0.55)");
      pit.addColorStop(1, "rgba(247, 142, 44, 0)");
      c.fillStyle = pit;
      c.fillRect(0, 0, w, h);

      if (!sent) marker = 0.5 + 0.46 * Math.sin(t * 3.5);

      // Plasma rope across foundry
      const ry = h * 0.46;
      c.strokeStyle = "#5c3b28";
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(16, ry);
      c.lineTo(w - 16, ry);
      c.stroke();

      c.strokeStyle = braced ? "#7fd1be" : teamCol;
      c.lineWidth = 4;
      c.setLineDash([8, 6]);
      c.beginPath();
      c.moveTo(16, ry);
      c.lineTo(w - 16, ry);
      c.stroke();
      c.setLineDash([]);

      // Sweet-spot yank meter track
      const pad = 26;
      const tw = w - pad * 2;
      const my = h * 0.78;
      c.fillStyle = "rgba(20, 26, 44, 0.82)";
      c.fillRect(pad, my - 10, tw, 20);
      c.fillStyle = "rgba(250, 226, 122, 0.78)";
      c.fillRect(pad + tw * 0.41, my - 13, tw * 0.18, 26);

      const mx = pad + tw * marker;
      c.fillStyle = "#fae27a";
      c.fillRect(mx - 3, my - 18, 6, 36);
      sparks.step(c, dt);
    }
  });

  const row = el("div", "live-toy-choice-row");
  const pullBtn = el("button", "live-toy-fire-btn", "TIMED PULL (HIT GOLD ZONE!)");
  pullBtn.type = "button";
  const braceBtn = el("button", "live-toy-choice-btn", "LOCK BRACE STANCE (COUNTER-SNAP)");
  braceBtn.type = "button";
  braceBtn.style.setProperty("--toy-btn-color", "#38bdf8");
  row.append(pullBtn, braceBtn);
  host.appendChild(row);

  const firePull = () => {
    if (sent) return;
    sent = true;
    const prec = clamp01(1 - Math.abs(marker - 0.5) * 2.1);
    sparks.burst(26 + (stage.state.w - 52) * marker, stage.state.h * 0.46, "#fae27a", 24);
    audio?.play?.(prec > 0.68 ? "mega_yank_snap" : "rope_strain");
    pullBtn.disabled = true;
    braceBtn.disabled = true;
    submit({ choice: "pull", precision: prec });
  };

  const fireBrace = () => {
    if (sent) return;
    sent = true;
    braced = true;
    braceBtn.classList.add("is-picked");
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.46, "#7fd1be", 22);
    audio?.play?.("shield_block");
    pullBtn.disabled = true;
    braceBtn.disabled = true;
    submit({ choice: "brace", precision: 0.92 });
  };

  const offPull = onTap(pullBtn, firePull);
  const offBrace = onTap(braceBtn, fireBrace);
  return {
    destroy: () => { offPull(); offBrace(); stage.destroy(); },
    timeout: () => { if (!sent) firePull(); }
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "CHALK HANDS",
    patchColor: "rgba(236, 240, 248, 0.52)",
    scrubCue: "wet_sand",
    drawUnder(c, w, h) {
      c.fillStyle = rgba("#d98b5f", 0.35);
      c.beginPath();
      c.ellipse(w * 0.36, h * 0.54, 34, 42, -0.15, 0, Math.PI * 2);
      c.ellipse(w * 0.64, h * 0.54, 34, 42, 0.15, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = shade("#fae27a", -0.2);
      c.strokeRect(w * 0.5 - 26, h * 0.5 - 16, 52, 32);
    }
  });
}
