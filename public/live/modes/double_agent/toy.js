// Mode 44: Double Agent — Bespoke Beat 2 Secret Mole Tribunal Console & Security Badge Tap Chore
// Right Answer: Fix Core, Scan Room, or File Report (then pick a suspect for the tribunal spotlight).
// Small-room safeguard: with < 4 active players, clearly labelled BOT ALPHA / BOT BETA suspects join the vote.
// Wrong Answer: Tap the 3 security badges to stamp them and clear suspicion (tap physical-repair gesture).
// Suspect names live on native-DPR DOM. ZERO canvas text, ZERO SVG, ZERO emojis, ZERO pure black/white.

import { clamp01, createSparkPool, createToyCanvas, el, mountChoreToy, onTap } from "../../ui/toy-kit.js?v=3";

const MOVES = [
  { id: "fix_core", label: "Fix Core", col: "#4ade80" },
  { id: "scan", label: "Scan Room", col: "#38bdf8" },
  { id: "report", label: "File Report", col: "#f43f5e" }
];

export function mountToy(host, ctx) {
  const { submit, audio, snapshot, durationMs } = ctx;
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const ms = snapshot?.room?.mode_state || {};
  const myName = String(snapshot?.my_player?.display_name || "");
  const bots = Array.isArray(ms.bot_suspects) ? ms.bot_suspects : [];
  const classmates = (Array.isArray(snapshot?.players) ? snapshot.players : [])
    .map((p) => String(p.display_name || "").slice(0, 24))
    .filter((n) => n && n !== myName)
    .slice(0, 4);
  const suspects = [...bots, ...classmates].slice(0, 6);
  let mode = "";
  let sent = false;
  const sparks = createSparkPool();

  host.appendChild(
    el(
      "div",
      "live-toy-counter",
      ms.is_my_mole
        ? "SECRET: YOU ARE THE MOLE. BLEND IN!"
        : bots.length
          ? "SMALL ROOM: BOT ALPHA & BOT BETA ARE ALSO SUSPECTS!"
          : `REACTOR STABILITY: ${Math.round(Number(ms.reactor_stability) || 75)}%`
    )
  );

  const stage = createToyCanvas(host, {
    aspect: 0.36,
    draw(c, w, h, t, dt) {
      c.fillStyle = "#0a0f1f";
      c.fillRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.5;
      // Reactor core pulse
      const r = 22 + Math.sin(t * 4) * 3;
      const g = c.createRadialGradient(cx, cy, 2, cx, cy, r * 2.2);
      g.addColorStop(0, "#9ef2ff");
      g.addColorStop(1, "rgba(14, 165, 233, 0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
      c.fill();
      // Sweeping tribunal spotlight
      const sx = cx + Math.sin(t * 1.3) * w * 0.35;
      c.fillStyle = mode === "report" ? "rgba(244, 63, 94, 0.28)" : "rgba(250, 226, 122, 0.2)";
      c.beginPath();
      c.moveTo(cx, 0);
      c.lineTo(sx - 30, h);
      c.lineTo(sx + 30, h);
      c.closePath();
      c.fill();
      // Suspect silhouettes (bots drawn as square heads)
      for (let i = 0; i < suspects.length; i += 1) {
        const px = ((i + 1) / (suspects.length + 1)) * w;
        const isBot = i < bots.length;
        c.fillStyle = isBot ? "#94a3b8" : "#475569";
        if (isBot) c.fillRect(px - 7, h - 34, 14, 14);
        else {
          c.beginPath();
          c.arc(px, h - 27, 7, 0, Math.PI * 2);
          c.fill();
        }
        c.fillRect(px - 9, h - 18, 18, 14);
      }
      sparks.step(c, dt);
    }
  });

  const send = (choice, suspect = "") => {
    if (sent) return;
    sent = true;
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.5, choice === "report" ? "#f43f5e" : "#4ade80", 22);
    audio?.play?.(choice === "scan" ? "scanner_ping" : choice === "report" ? "tribunal_gong" : "badge_stamp");
    submit({ choice, target_suspect: suspect, precision: clamp01(1 - (elapsed / Math.max(1400, durationMs)) * 0.6) });
  };

  const row = el("div", "live-toy-choice-row");
  const suspectRow = el("div", "live-toy-choice-row");
  suspectRow.style.display = "none";
  const offs = [];
  MOVES.forEach((mv) => {
    const b = el("button", "live-toy-choice-btn", mv.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", mv.col);
    offs.push(
      onTap(b, () => {
        if (sent) return;
        mode = mv.id;
        row.querySelectorAll?.(".live-toy-choice-btn")?.forEach?.((x) => x.classList.toggle("is-picked", x === b));
        if (mv.id === "report" && suspects.length) {
          suspectRow.style.display = "";
          audio?.play?.("scanner_ping");
        } else {
          send(mv.id);
        }
      })
    );
    row.appendChild(b);
  });
  suspects.forEach((name) => {
    const b = el("button", "live-toy-choice-btn", bots.includes(name) ? `${name} (Bot Suspect)` : name);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", bots.includes(name) ? "#94a3b8" : "#f43f5e");
    offs.push(onTap(b, () => send("report", name)));
    suspectRow.appendChild(b);
  });
  host.append(row, suspectRow);

  return {
    destroy: () => {
      offs.forEach((f) => f());
      stage.destroy();
    },
    timeout: () => (mode === "report" ? send("report", suspects[0] || "") : send(mode || "fix_core"))
  };
}

export function mountChore(host, ctx) {
  return mountChoreToy(host, ctx);
}
