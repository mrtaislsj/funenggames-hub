// Mode 50: Kitchen Relay — Bespoke Beat 2 Bright Daytime HK Diner 2-Step Sushi-Belt Command Queue & Prep Tray Scrub Chore
// Right Answer (2-step with gentler window): queue two diner steps (Chop / Sear / Plate / Ring Service Bell) in order
// as they ride the sunny conveyor belt (distinct from ramen_rush's rainy-night yatai flick-to-bowl).
// Wrong Answer: Scrub the soapy sponge across the prep tray to speed up the belt (scrub gesture).
// Dedicated foley (chop_thud / pan_sear / plate_slide / service_bell) — zero ramen_rush cue reuse.
// Step labels live on native-DPR DOM. ZERO canvas text, ZERO SVG, ZERO emojis, ZERO pure black/white.

import { clamp01, createSparkPool, createToyCanvas, el, mountScrubChore, onTap } from "../../ui/toy-kit.js?v=3";

const STEPS = [
  { id: "chop", label: "Chop", col: "#4ade80", cue: "chop_thud" },
  { id: "sear", label: "Sear", col: "#f97316", cue: "pan_sear" },
  { id: "plate", label: "Plate", col: "#38bdf8", cue: "plate_slide" },
  { id: "pass", label: "Ring Service Bell", col: "#fad02c", cue: "service_bell" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const myTeam = snapshot?.my_player?.team_id || "A";
  const curStep = Math.max(0, Math.min(3, Number(snapshot?.room?.mode_state?.step_by_team?.[myTeam]) || 0));
  const ideal = [STEPS[curStep].id, STEPS[(curStep + 1) % 4].id];
  const queue = [];
  let sent = false;
  const sparks = createSparkPool();

  const strip = el("div", "live-toy-sequence-strip");
  const chips = [0, 1].map((i) => {
    const ch = el("span", "live-toy-seq-chip", `Step ${i + 1}: ${STEPS.find((s) => s.id === ideal[i]).label}`);
    strip.appendChild(ch);
    return ch;
  });
  host.appendChild(strip);

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      // Sunny diner tilework (cream & jade)
      for (let y = 0; y < h * 0.6; y += 14) {
        for (let x = 0; x < w; x += 14) {
          c.fillStyle = (x / 14 + y / 14) % 2 === 0 ? "#fdf3dc" : "#cdebd8";
          c.fillRect(x, y, 14, 14);
        }
      }
      // Sushi-style conveyor belt
      c.fillStyle = "#94a3b8";
      c.fillRect(0, h * 0.6, w, h * 0.22);
      c.fillStyle = "#64748b";
      const off = (t * 60) % 24;
      for (let x = -24 + off; x < w; x += 24) c.fillRect(x, h * 0.6, 3, h * 0.22);
      // Plates riding the belt; queued steps glow in colour
      for (let i = 0; i < 5; i += 1) {
        const px = ((i * 90 + t * 60) % (w + 80)) - 40;
        const step = queue[i % Math.max(1, queue.length)];
        const col = queue.length ? (STEPS.find((s) => s.id === step) || STEPS[0]).col : "#f8fafc";
        c.fillStyle = "#f8fafc";
        c.beginPath();
        c.ellipse(px, h * 0.68, 22, 7, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = col;
        c.beginPath();
        c.arc(px, h * 0.65, 8, 0, Math.PI * 2);
        c.fill();
      }
      sparks.step(c, dt);
    }
  });

  const finish = (fromTimeout = false) => {
    if (sent) return;
    sent = true;
    const seq = queue.length ? queue.slice(0, 2) : fromTimeout ? [ideal[0]] : [];
    const exact = seq.filter((s, i) => s === ideal[i]).length;
    audio?.play?.(exact >= 2 ? "service_bell" : "plate_slide");
    submit({ choice: seq[0] || ideal[0], sequence: seq, precision: clamp01(0.4 + exact * 0.3) });
  };

  const press = (st) => {
    if (sent || queue.length >= 2) return;
    const i = queue.length;
    queue.push(st.id);
    chips[i].textContent = `Step ${i + 1}: ${st.label}`;
    chips[i].classList.add(st.id === ideal[i] ? "is-ok" : "is-miss");
    sparks.burst(stage.state.w * (0.3 + i * 0.4), stage.state.h * 0.62, st.col, 16);
    audio?.play?.(st.cue);
    if (queue.length >= 2) finish(false);
  };

  const row = el("div", "live-toy-choice-row");
  const offs = STEPS.map((st) => {
    const b = el("button", "live-toy-choice-btn", st.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", st.col);
    row.appendChild(b);
    return onTap(b, () => press(st));
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => finish(true)
  };
}

export function mountChore(host, ctx) {
  return mountScrubChore(host, ctx, {
    label: "SCRUB PREP TRAY",
    patchColor: "rgba(186, 230, 253, 0.45)",
    scrubCue: "plate_slide",
    doneCue: "service_bell"
  });
}
