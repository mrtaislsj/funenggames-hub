// Mode 49: Crowd Stock — Bespoke Beat 2 Four-Ticker "Bet UP" / "Bet DOWN" Trading Floor & Market Bell Rhythm Chore
// Right Answer: Back a team crystal ticker with Bet UP, or Bet DOWN on a rival ticker (kid-friendly P.3/P.4 copy).
// Wrong Answer: Ring the flash market bell right on the pulse to bank a bonus coin (rhythm gesture).
// Ticker names & prices live on native-DPR DOM. ZERO canvas text, ZERO SVG, ZERO emojis, ZERO pure black/white.

import { clamp01, createSparkPool, createToyCanvas, el, mountRhythmChore, onTap } from "../../ui/toy-kit.js?v=3";

const TICKERS = [
  { key: "alpha", name: "Alpha", col: "#f43f5e" },
  { key: "beta", name: "Beta", col: "#38bdf8" },
  { key: "gamma", name: "Gamma", col: "#4ade80" },
  { key: "delta", name: "Delta", col: "#fae27a" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, spec, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const stocks = snapshot?.room?.mode_state?.stocks || { alpha: 100, beta: 100, gamma: 100, delta: 100 };
  const choices = Array.isArray(spec?.toy?.choices) && spec.toy.choices.length ? spec.toy.choices : [];
  const history = TICKERS.map((tk, i) => Array.from({ length: 16 }, (_, k) => (Number(stocks[tk.key]) || 100) + Math.sin(k * 0.8 + i) * 8));
  let pickedTicker = "";
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(
    el("div", "live-toy-counter", TICKERS.map((tk) => `${tk.name.toUpperCase()} ${Math.round(Number(stocks[tk.key]) || 100)}`).join("  |  "))
  );

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0b1220";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(148, 163, 184, 0.15)";
      c.lineWidth = 1;
      for (let y = 10; y < h; y += 18) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      TICKERS.forEach((tk, i) => {
        const pts = history[i];
        c.strokeStyle = tk.col;
        c.lineWidth = pickedTicker === tk.key ? 3.5 : 1.8;
        c.beginPath();
        pts.forEach((v, k) => {
          const x = 10 + (k / (pts.length - 1)) * (w - 20);
          const y = h * 0.5 - (v - 100) * 0.9 + Math.sin(t * 2 + k + i) * 1.5 + (i - 1.5) * 14;
          if (k === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        });
        c.stroke();
      });
      sparks.step(c, dt);
    }
  });

  const trade = (choiceObj) => {
    if (sent) return;
    sent = true;
    const m = /^(buy|short)_(alpha|beta|gamma|delta)$/.exec(choiceObj.id);
    pickedTicker = m ? m[2] : "alpha";
    const up = !m || m[1] === "buy";
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    sparks.burst(stage.state.w * 0.85, stage.state.h * 0.5, up ? "#4ade80" : "#f87171", 22);
    audio?.play?.("ticker_click");
    audio?.play?.(up ? "profit_chime" : "dip_buzz");
    btns.forEach((b) => b.classList.toggle("is-picked", b.dataset.id === choiceObj.id));
    submit({ choice: choiceObj.id, precision: clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6) });
  };

  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = choices.map((ch) => {
    const tk = TICKERS.find((x) => ch.id.endsWith(x.key)) || TICKERS[0];
    const b = el("button", "live-toy-choice-btn", ch.label);
    b.type = "button";
    b.dataset.id = ch.id;
    b.style.setProperty("--toy-btn-color", tk.col);
    offs.push(onTap(b, () => trade(ch)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => trade(choices[0] || { id: "buy_alpha" })
  };
}

export function mountChore(host, ctx) {
  return mountRhythmChore(host, ctx, {
    label: "FLASH MARKET BELL",
    buttonLabel: "RING THE MARKET BELL ON THE PULSE!",
    beatCue: "ticker_bell",
    doneCue: "profit_chime"
  });
}
