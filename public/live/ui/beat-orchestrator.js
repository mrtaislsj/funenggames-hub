// LIVE 4-Beat Orchestrator UI — shared by Host Projector & Student iPad.
// Beat 1: pre-choice stakes bar + warm-up demo cue. Beat 2: bespoke per-mode toy (or kit primitive) /
// recovery chore with explanation. Beat 3: simultaneous climax plaque. Beat 4: swing twist banner.
// All readable text is native-DPR DOM above canvases. ZERO SVG, ZERO Unicode emojis. British English.

import { TOY_PRIMITIVES, el, mountChoreByGesture, onTap } from "./toy-kit.js?v=3";

// Modes that ship a bespoke `public/live/modes/<id>/toy.js` — ALL 50 LIVE modes (17 Core + 20 Batch A + 13 Batch B).
// Listed explicitly so missing files never trigger 404 probes on school Wi-Fi.
export const BESPOKE_TOY_MODES = new Set([
  "classic",
  "tug_of_war",
  "trebuchet_siege",
  "dragon_boat",
  "gravity_pegboard",
  "reactor_overload",
  "mecha_hangar",
  "potion_cauldron",
  "boss_raid",
  "minecart_switchback",
  "lava_shaft",
  "ufo_tractor_snap",
  "orbital_meteor",
  "ramen_rush",
  "laser_floor",
  "crown_island",
  "sky_dock_balloon",
  "prism_relay",
  "neon_domino",
  "cyber_sumo",
  "sandcastle_tide",
  "torch_relay",
  "origami_fold",
  "shadowbox_puppet",
  "scrap_magnet",
  "grand_seesaw",
  "kite_duel",
  "clockwork_vault",
  "lighthouse_fog",
  "blackout_skyline",
  "abyssal_flare",
  "midnight_orchestra",
  "ant_picnic",
  "chameleon_stealth",
  "mega_claw",
  "pinball_fever",
  "spin_top_royale",
  "neon_turf",
  "signal_breach",
  "skyline_stack",
  "high_stakes_vault",
  "meteor_rush",
  "pixel_mosaic",
  "double_agent",
  "hivemind_outlier",
  "bluff_bounty",
  "hot_potato",
  "blind_auction",
  "crowd_stock",
  "kitchen_relay"
]);

const toyModuleCache = new Map();

export async function loadModeToyModule(modeId) {
  const id = String(modeId || "");
  if (!BESPOKE_TOY_MODES.has(id)) return null;
  if (toyModuleCache.has(id)) return toyModuleCache.get(id);
  const p = import(`/live/modes/${id}/toy.js?v=2`).then((m) => m?.default || m).catch(() => null);
  toyModuleCache.set(id, p);
  return p;
}

const PRECHOICE_META = Object.freeze({
  safe: { label: "Safe 1x", sub: "Steady points" },
  bold: { label: "Bold 2x", sub: "Double or lose 25%" },
  shield: { label: "Freeze Shield", sub: "Keep streak if wrong" }
});

function getBeats(snapshot) {
  return snapshot?.room?.mode_state?.beats || null;
}

export function getPacingWindowMs(beats, branch) {
  const calm = beats?.config?.pacing === "calm_guided";
  const custom = Number(beats?.spec?.toy?.toyMs?.[calm ? "calm_guided" : "fast_arcade"]) || 0;
  if (branch === "toy") return custom > 0 ? custom : calm ? 8000 : 4500;
  return calm ? 10000 : 6000;
}

function countdownBar(host, ms) {
  const track = el("div", "live-beat-countdown");
  const fill = el("div", "live-beat-countdown-fill");
  track.appendChild(fill);
  host.appendChild(track);
  fill.style.transitionDuration = `${Math.max(500, ms)}ms`;
  requestAnimationFrame(() => requestAnimationFrame(() => fill.classList.add("is-running")));
  return track;
}

// ---------- BEAT 1: pre-choice stakes ----------
export function mountPrechoiceBar({ host, snapshot, sendAction, audio }) {
  const beats = getBeats(snapshot);
  const opts = beats?.spec?.prechoice || [];
  if (!host || !opts.length) return null;
  const bar = el("div", "live-beat-prechoice");
  bar.appendChild(el("span", "live-beat-prechoice-label", "Pick your stakes:"));
  let current = beats.my_prechoice || "safe";
  const shieldsLeft = Number(beats.my_shields_left ?? 2);
  const offs = [];
  const btns = opts.map((id) => {
    const meta = PRECHOICE_META[id] || { label: id, sub: "" };
    const b = el("button", `live-beat-prechoice-btn ${current === id ? "is-active" : ""}`);
    b.type = "button";
    b.dataset.choice = id;
    b.append(el("strong", "", meta.label), el("small", "", id === "shield" ? `${shieldsLeft} left` : meta.sub));
    if (id === "shield" && shieldsLeft <= 0) b.disabled = true;
    offs.push(
      onTap(b, async () => {
        if (b.disabled || current === id) return;
        const prev = current;
        current = id;
        btns.forEach((x) => x.classList.toggle("is-active", x.dataset.choice === id));
        audio?.play?.("lock_in");
        const res = await sendAction({ action: "prechoice", mode_payload: { choice: id } });
        if (!res) {
          current = prev;
          btns.forEach((x) => x.classList.toggle("is-active", x.dataset.choice === prev));
        }
      })
    );
    bar.appendChild(b);
    return b;
  });
  host.appendChild(bar);
  return { el: bar, destroy: () => { offs.forEach((f) => f()); bar.remove(); } };
}

// ---------- BEAT 1 / 4: swing banner + demo cue ----------
export function mountBeatCues({ host, snapshot, compact = false }) {
  const beats = getBeats(snapshot);
  if (!host || !beats) return null;
  const wrap = el("div", `live-beat-cues ${compact ? "is-compact" : ""}`);
  if (beats.swing_active && beats.swing_label) {
    wrap.appendChild(el("div", "live-beat-swing-pill", `SWING TWIST // ${beats.swing_label}`));
  }
  if (beats.demo_round && beats.spec?.toy) {
    wrap.appendChild(el("div", "live-beat-demo-pill", `WARM-UP DEMO: answer correctly to unlock ${beats.spec.toy.label}. ${beats.spec.toy.prompt}`));
  }
  if (!wrap.childElementCount) return null;
  host.appendChild(wrap);
  return { el: wrap, destroy: () => wrap.remove() };
}

// ---------- BEAT 2: Action Toy / Recovery Chore ----------
export function mountBeat2Panel({ host, snapshot, sendAction, audio, palette, myAnswerOverride = null }) {
  const beats = getBeats(snapshot);
  const myAnswer = myAnswerOverride || snapshot?.my_answer || {};
  if (!host || !beats?.spec) return null;
  const pending = beats.my_pending || null;
  const branch = myAnswer.beat2_branch || pending?.branch || "toy";
  const isToy = branch === "toy";
  const spec = beats.spec;
  const pal = palette || { primary: "#3c84f5", accent: "#f7c631" };
  const windowMs = Number(pending?.window_ms) || getPacingWindowMs(beats, branch);

  const panel = el("section", `live-beat2-panel ${isToy ? "is-toy" : "is-recovery"}`);
  const head = el("div", "live-beat2-head");
  const pts = Number(myAnswer.points_awarded) || 0;
  head.appendChild(
    el(
      "h2",
      "live-beat2-title",
      isToy
        ? myAnswer.is_correct === false
          ? "RESPONSE IN!"
          : `CORRECT! +${pts} PTS`
        : "NOT QUITE - KEEP GOING!"
    )
  );
  head.appendChild(el("div", "live-beat2-verb", isToy ? `${spec.toy.label.toUpperCase()} UNLOCKED` : `${spec.chore.label.toUpperCase()} (+27% MOMENTUM)`));
  panel.appendChild(head);

  if (beats.swing_active && beats.swing_label) {
    panel.appendChild(el("div", "live-beat-swing-pill", `SWING TWIST // ${beats.swing_label}${isToy ? " // 2x ACTION BONUS" : ""}`));
  }

  if (!isToy) {
    const tip = el("div", "live-beat2-explain");
    tip.appendChild(el("strong", "", myAnswer.explanation ? "Quick tip" : "Keep going"));
    tip.appendChild(
      el(
        "p",
        "",
        myAnswer.explanation ||
          "Good try! The full explanation unlocks on the big screen at Reveal. Finish the chore below to keep your momentum!"
      )
    );
    panel.appendChild(tip);
  }

  const prompt = el("p", "live-beat2-prompt", isToy ? spec.toy.prompt : spec.chore.prompt);
  panel.appendChild(prompt);
  const toyArea = el("div", "live-beat2-toy-area");
  panel.appendChild(toyArea);
  const status = el("div", "live-beat2-status", "");
  panel.appendChild(status);
  host.appendChild(panel);

  let toyCtl = null;
  let timer = null;
  let finished = false;

  function showDone(text) {
    finished = true;
    if (timer) clearTimeout(timer);
    toyCtl?.destroy?.();
    toyCtl = null;
    toyArea.innerHTML = "";
    const done = el("div", "live-beat2-done");
    done.appendChild(el("strong", "", text));
    done.appendChild(el("span", "", "Eyes on the projector for the climax!"));
    toyArea.appendChild(done);
    prompt.textContent = "";
    status.textContent = "";
  }

  if (pending?.done) {
    showDone("Action sent!");
    return { el: panel, destroy: () => panel.remove() };
  }

  async function submit(payload) {
    if (finished) return;
    status.textContent = "Sending...";
    const res = await sendAction({ action: isToy ? "beat2_toy" : "recovery_chore", mode_payload: payload });
    if (res && res.ok) {
      const delta = Number(res.score_delta) || 0;
      audio?.play?.(isToy ? "confetti_burst" : "correct_chime");
      showDone(delta > 0 ? `+${delta} BONUS PTS!` : "Action sent!");
    } else if (!finished) {
      status.textContent = "Could not send - try again!";
      remount();
    }
  }

  async function remount() {
    toyCtl?.destroy?.();
    toyArea.innerHTML = "";
    const ctx = { spec, palette: pal, durationMs: windowMs, audio, submit, snapshot, pacing: beats.config?.pacing };
    const bespoke = await loadModeToyModule(snapshot?.room?.game_mode);
    if (finished) return;
    if (isToy) {
      const mountFn = bespoke?.mountToy || TOY_PRIMITIVES[spec.toy.kind] || TOY_PRIMITIVES.choice;
      toyCtl = mountFn(toyArea, ctx);
    } else {
      const mountFn = bespoke?.mountChore || mountChoreByGesture;
      toyCtl = mountFn(toyArea, ctx);
    }
  }

  countdownBar(panel, windowMs);
  remount();
  timer = setTimeout(() => {
    if (finished) return;
    if (isToy && typeof toyCtl?.timeout === "function") {
      toyCtl.timeout();
    } else if (!isToy) {
      status.textContent = "Time's up - you can still finish the chore before the reveal!";
    }
  }, windowMs);

  return {
    el: panel,
    destroy() {
      finished = true;
      if (timer) clearTimeout(timer);
      toyCtl?.destroy?.();
      panel.remove();
    }
  };
}

// ---------- BEAT 3: simultaneous projector climax plaque ----------
export function findClimaxEvent(snapshot) {
  const ms = snapshot?.room?.mode_state;
  const idx = Number(snapshot?.room?.current_index) || 0;
  const evs = Array.isArray(ms?.events) ? ms.events : [];
  for (let i = evs.length - 1; i >= 0; i -= 1) {
    if (evs[i].type === "beat3_climax" && Number(evs[i].round_index) === idx) return evs[i];
  }
  return null;
}

export function mountClimaxPlaque({ host, snapshot }) {
  const ev = findClimaxEvent(snapshot);
  const beats = getBeats(snapshot);
  if (!host || !ev || !beats?.spec) return null;
  const plaque = el("div", `live-beat3-plaque ${ev.swing ? "is-swing" : ""}`);
  plaque.appendChild(el("div", "live-beat3-kicker", `BEAT 3 CLIMAX // ${beats.spec.verb.toUpperCase()}`));
  plaque.appendChild(el("div", "live-beat3-headline", ev.headline || "Climax!"));
  const chips = el("div", "live-beat3-chips");
  const labels = Object.fromEntries((beats.spec.toy.choices || []).map((x) => [x.id, x.label]));
  for (const [cid, n] of Object.entries(ev.toy_counts || {})) {
    chips.appendChild(el("span", "live-beat3-chip", `${labels[cid] || beats.spec.toy.label} x${n}`));
  }
  if (ev.chores) chips.appendChild(el("span", "live-beat3-chip is-recovery", `${beats.spec.chore.label} x${ev.chores}`));
  if (chips.childElementCount) plaque.appendChild(chips);
  host.appendChild(plaque);
  return { el: plaque, destroy: () => plaque.remove() };
}
