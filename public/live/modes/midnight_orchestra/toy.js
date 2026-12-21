// Mode 32: Midnight Orchestra Rescue — Bespoke Beat 2 6-Stem Downbeat Section Cue & Metronome Rhythm Chore
// Right Answer: Wake one of the 6 orchestra sections right on the golden baton downbeat!
// Keeps full 6-stem loop quiet on student iPads by default so 25 iPads never clash with the Host Projector.
// Wrong Answer: Tap the golden metronome downbeat to steady hall harmony (rhythm gesture).
// Strictly ZERO canvas text, ZERO SVG, ZERO Unicode emojis, ZERO pure black/white hex literals.

import { clamp01, createSparkPool, createToyCanvas, el, mountRhythmChore, onTap } from "../../ui/toy-kit.js?v=3";

const STEMS = [
  { id: "percussion", label: "Percussion", col: "#f26b83" },
  { id: "bass", label: "Bass", col: "#f79438" },
  { id: "woodwinds", label: "Winds", col: "#5be0a6" },
  { id: "strings", label: "Strings", col: "#5ec8f8" },
  { id: "brass", label: "Brass", col: "#fae69e" },
  { id: "lead", label: "Lead", col: "#cfa8f8" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot } = ctx;
  const woken = snapshot?.room?.mode_state?.woken_stems || {};
  let beatPhase = 0;
  let cuedId = "";
  let sent = false;
  const sparks = createSparkPool();

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#120f24";
      c.fillRect(0, 0, w, h);

      // 114 BPM conductor downbeat pendulum
      beatPhase = (t * (114 / 60)) % 1;
      const onBeat = beatPhase < 0.2 || beatPhase > 0.84;

      // 6 semicircle orchestra podium lights
      for (let i = 0; i < 6; i += 1) {
        const st = STEMS[i];
        const sx = (w / 7) * (i + 1);
        const sy = h * 0.68;
        const lit = Boolean(woken[st.id]) || cuedId === st.id;
        c.fillStyle = lit ? st.col : "rgba(148, 163, 184, 0.22)";
        c.beginPath();
        c.arc(sx, sy, lit ? 14 : 10, 0, Math.PI * 2);
        c.fill();
      }

      // Swinging golden conductor baton & downbeat halo
      const cx = w * 0.5;
      const cy = h * 0.28;
      c.strokeStyle = onBeat ? "#fae69e" : "rgba(207, 168, 248, 0.45)";
      c.lineWidth = onBeat ? 4 : 2;
      c.beginPath();
      c.arc(cx, cy, 20, 0, Math.PI * 2);
      c.stroke();

      const swingA = Math.sin(beatPhase * Math.PI * 2) * 0.65;
      c.strokeStyle = "#fae69e";
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(cx, cy + 16);
      c.lineTo(cx + Math.sin(swingA) * 34, cy - Math.cos(swingA) * 26);
      c.stroke();

      sparks.step(c, dt);
    }
  });

  const cueStem = (st) => {
    if (sent) return;
    sent = true;
    cuedId = st.id;
    const distToDownbeat = Math.min(beatPhase, 1 - beatPhase);
    const beatPrec = clamp01(1 - distToDownbeat * 1.6);
    const freshBonus = woken[st.id] ? 0 : 0.18;
    const idx = STEMS.indexOf(st);
    sparks.burst((stage.state.w / 7) * (idx + 1), stage.state.h * 0.68, st.col, 24);
    // One-shot hall cue only (respects student mute control without starting a competing 6-stem loop)
    audio?.play?.(distToDownbeat < 0.22 ? "glass_harp" : "wood_clack");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === st.id));
    submit({ choice: st.id, precision: clamp01(beatPrec * 0.82 + freshBonus) });
  };

  const offCvs = onTap(stage.canvas, (e) => {
    const p = stage.toLocal(e);
    const idx = Math.max(0, Math.min(5, Math.floor((p.x / Math.max(1, stage.state.w)) * 6)));
    cueStem(STEMS[idx]);
  });

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = STEMS.map((st) => {
    const b = el("button", "live-toy-choice-btn", woken[st.id] ? `${st.label} (Awake)` : st.label);
    b.type = "button";
    b.dataset.id = st.id;
    b.style.setProperty("--toy-btn-color", st.col);
    offs.push(onTap(b, () => cueStem(st)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offCvs();
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => {
      const sleeping = STEMS.find((s) => !woken[s.id]) || STEMS[0];
      cueStem(sleeping);
    }
  };
}

export function mountChore(host, ctx) {
  return mountRhythmChore(host, ctx, {
    label: "METRONOME DOWNBEAT",
    buttonLabel: "TAP ON GOLDEN DOWNBEAT!",
    beatCue: "wood_clack",
    doneCue: "glass_harp"
  });
}
