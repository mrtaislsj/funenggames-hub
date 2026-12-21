// Mode 4: Dragon Boat Sprint — Bespoke Beat 2 Drum Sync + Smart Coxswain Steer Toy & Bail Water Chore
// Right Answer: Strike the Festival Taiko Drum on the beat ring and steer Port/Starboard around harbour logs.
// If the rotating Coxswain missed, steering automatically hands off to the fastest correct teammate / majority vote.
// Wrong Answer: Rhythm bilge-water bailer pulse.
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountRhythmChore, onTap, shade } from "../../ui/toy-kit.js?v=2";

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const myTeam = snapshot?.my_player?.team_id || "A";
  const lane = snapshot?.room?.mode_state?.lanes?.[myTeam] || {};
  let steer = "steer_left";
  let drumHits = 0;
  let accSum = 0;
  let ringPhase = 0;
  let sent = false;
  const sparks = createSparkPool();

  if (lane.coxswain_wrong) {
    host.appendChild(
      el("div", "live-beat-demo-pill", "COXSWAIN HANDOFF ACTIVE: fastest teammate & squad vote steer the boat!")
    );
  }

  const counter = el("div", "live-toy-counter", "DRUM PULSE: 0 / 2 BEATS — THEN STEER!");
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      // Victoria Harbour emerald-teal water
      const sea = c.createLinearGradient(0, 0, 0, h);
      sea.addColorStop(0, "#0b2b36");
      sea.addColorStop(1, "#114b52");
      c.fillStyle = sea;
      c.fillRect(0, 0, w, h);

      // Caustic harbour ripples & floating log obstacle
      c.strokeStyle = "rgba(140, 242, 255, 0.2)";
      c.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const y = ((i * 28 + t * 38) % h);
        c.beginPath();
        c.moveTo(16, y);
        c.lineTo(w * 0.52, y);
        c.stroke();
      }
      const logX = steer === "steer_left" ? w * 0.36 : w * 0.16;
      c.fillStyle = "#7a4e2d";
      c.fillRect(logX - 18, h * 0.28, 36, 12);

      // Dragon prow steering left or right
      const boatX = steer === "steer_left" ? w * 0.18 : w * 0.36;
      c.fillStyle = "#d9264e";
      c.beginPath();
      c.moveTo(boatX, h * 0.46);
      c.lineTo(boatX + 16, h * 0.88);
      c.lineTo(boatX - 16, h * 0.88);
      c.closePath();
      c.fill();
      c.strokeStyle = "#f7c631";
      c.lineWidth = 2.5;
      c.stroke();

      // Right side: Festival Taiko Drum & converging golden ring
      ringPhase = (t * 1.15) % 1;
      const dx = w * 0.74;
      const dy = h * 0.52;
      const dr = Math.min(w, h) * 0.26;
      c.fillStyle = "#8f2436";
      c.beginPath();
      c.arc(dx, dy, dr + 7, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#efe2c4";
      c.beginPath();
      c.arc(dx, dy, dr, 0, Math.PI * 2);
      c.fill();

      const ringR = dr * (1.85 - ringPhase * 1.15);
      c.strokeStyle = Math.abs(ringR - dr) < dr * 0.26 ? "#f7c631" : "rgba(247, 198, 49, 0.45)";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(dx, dy, Math.max(8, ringR), 0, Math.PI * 2);
      c.stroke();
      sparks.step(c, dt);
    }
  });

  const strikeDrum = () => {
    if (sent) return;
    const acc = clamp01(1 - Math.abs((1.85 - ringPhase * 1.15) - 1) * 1.8);
    drumHits += 1;
    accSum += Math.max(0.45, acc);
    sparks.burst(stage.state.w * 0.74, stage.state.h * 0.52, "#f7c631", 18);
    audio?.play?.("drum_sync");
    counter.textContent = `DRUM PULSE: ${Math.min(2, drumHits)} / 2 — PICK STEER LANE`;
    if (drumHits >= 2) {
      finish(steer);
    }
  };

  const finish = (dir) => {
    if (sent) return;
    sent = true;
    steer = dir;
    const prec = drumHits > 0 ? clamp01(accSum / drumHits) : 0.6;
    audio?.play?.("oar_splash");
    submit({ choice: dir, precision: prec });
  };

  const offDrum = onTap(stage.canvas, strikeDrum);
  const row = el("div", "live-toy-choice-row");
  const portBtn = el("button", "live-toy-choice-btn is-picked", "Steer Port (Left)");
  portBtn.type = "button";
  portBtn.style.setProperty("--toy-btn-color", "#1fb879");
  const starBtn = el("button", "live-toy-choice-btn", "Steer Starboard (Right)");
  starBtn.type = "button";
  starBtn.style.setProperty("--toy-btn-color", "#f7c631");
  const drumBtn = el("button", "live-toy-fire-btn", "BEAT TAIKO DRUM!");
  drumBtn.type = "button";

  const offPort = onTap(portBtn, () => {
    steer = "steer_left";
    portBtn.classList.add("is-picked");
    starBtn.classList.remove("is-picked");
    if (drumHits >= 1) finish("steer_left");
  });
  const offStar = onTap(starBtn, () => {
    steer = "steer_right";
    starBtn.classList.add("is-picked");
    portBtn.classList.remove("is-picked");
    if (drumHits >= 1) finish("steer_right");
  });
  const offDrumBtn = onTap(drumBtn, strikeDrum);
  row.append(portBtn, starBtn);
  host.append(row, drumBtn);

  return {
    destroy: () => { offDrum(); offPort(); offStar(); offDrumBtn(); stage.destroy(); },
    timeout: () => finish(steer)
  };
}

export function mountChore(host, ctx) {
  return mountRhythmChore(host, ctx, {
    label: "BAIL BILGE WATER",
    buttonLabel: "SCOOP & SPLASH ON THE RING!",
    beatCue: "oar_splash"
  });
}
