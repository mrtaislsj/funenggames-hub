// LIVE Beat 2 Toy Kit — tactile Canvas 2D interaction primitives for iPad Action Toys & Recovery Chores.
// Canvas draws motion only; ALL readable text lives in native-DPR DOM (never inside the canvas).
// DPR capped at 2, RAF paused when document.hidden, full teardown via destroy().
// Strictly ZERO SVG, ZERO Unicode emojis, ZERO pure #000000/#FFFFFF shading. British English copy.

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v) || 0));
}

export function hexToRgb(hex) {
  const s = String(hex || "#3c84f5").replace("#", "");
  const full = s.length === 3 ? s.split("").map((ch) => ch + ch).join("") : s.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba(hex, a = 1) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function shade(hex, amt = 0) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => Math.max(14, Math.min(244, Math.round(amt >= 0 ? v + (244 - v) * amt : v * (1 + amt))));
  return `rgb(${f(r)}, ${f(g)}, ${f(b)})`;
}

export function el(tag, cls = "", text = "") {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}

export function onTap(node, fn) {
  let lastTs = 0;
  const handler = (e) => {
    const t = now();
    if (t - lastTs < 120) return;
    lastTs = t;
    if (e.cancelable && e.type === "pointerdown") e.preventDefault();
    fn(e);
  };
  if (typeof window !== "undefined" && "PointerEvent" in window) {
    node.addEventListener("pointerdown", handler);
  } else {
    node.addEventListener("touchstart", handler, { passive: false });
    node.addEventListener("mousedown", handler);
  }
  return () => {
    node.removeEventListener("pointerdown", handler);
    node.removeEventListener("touchstart", handler);
    node.removeEventListener("mousedown", handler);
  };
}

// Responsive DPR-capped canvas stage with a paused-when-hidden RAF loop.
export function createToyCanvas(host, { aspect = 0.5, draw } = {}) {
  const wrap = el("div", "live-toy-canvas-wrap");
  const canvas = document.createElement("canvas");
  canvas.className = "live-toy-canvas";
  canvas.setAttribute("aria-hidden", "true");
  wrap.appendChild(canvas);
  host.appendChild(wrap);
  const ctx = canvas.getContext("2d");
  const state = { w: 320, h: 160, dpr: 1, raf: 0, t0: now(), last: now(), alive: true, t: 0 };

  function resize() {
    const cssW = Math.max(200, Math.round(wrap.clientWidth || 320));
    const cssH = Math.max(110, Math.round(cssW * aspect));
    const dpr = Math.min(2, (typeof window !== "undefined" && window.devicePixelRatio) || 1);
    state.w = cssW;
    state.h = cssH;
    state.dpr = dpr;
    canvas.style.height = cssH + "px";
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }

  function frame(ts) {
    if (!state.alive) return;
    if (typeof document !== "undefined" && document.hidden) {
      state.raf = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (ts - state.last) / 1000));
    state.last = ts;
    state.t += dt;
    if (ctx) {
      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.clearRect(0, 0, state.w, state.h);
      draw?.(ctx, state.w, state.h, state.t, dt);
    }
    state.raf = requestAnimationFrame(frame);
  }

  const onVis = () => {
    if (state.alive && !document.hidden && !state.raf) {
      state.last = now();
      state.raf = requestAnimationFrame(frame);
    }
  };
  const onResize = () => resize();
  resize();
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVis);
  state.raf = requestAnimationFrame(frame);

  return {
    canvas,
    wrap,
    state,
    toLocal(e) {
      const r = canvas.getBoundingClientRect();
      const pt = e.touches?.[0] || e;
      return { x: (pt.clientX - r.left) * (state.w / Math.max(1, r.width)), y: (pt.clientY - r.top) * (state.h / Math.max(1, r.height)) };
    },
    destroy() {
      state.alive = false;
      if (state.raf) cancelAnimationFrame(state.raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      wrap.remove();
    }
  };
}

// Pooled particle bursts confined to the toy canvas.
export function createSparkPool(max = 160) {
  const pool = [];
  return {
    burst(x, y, color, n = 14, speed = 160) {
      for (let i = 0; i < n; i += 1) {
        if (pool.length >= max) pool.shift();
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.8);
        pool.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.5 + Math.random() * 0.35, max: 0.85, color, r: 1.5 + Math.random() * 2.5 });
      }
    },
    step(ctx, dt) {
      for (let i = pool.length - 1; i >= 0; i -= 1) {
        const p = pool[i];
        p.life -= dt;
        if (p.life <= 0) {
          pool.splice(i, 1);
          continue;
        }
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = clamp01(p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };
}

// Procedural glyph per option index (mirrors LiveVisualTokens shape language; zero SVG).
export function drawGlyph(ctx, idx, x, y, r, fill, stroke) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.5, r * 0.14);
  ctx.beginPath();
  const kind = idx % 6;
  if (kind === 0) {
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.92, r * 0.72);
    ctx.lineTo(-r * 0.92, r * 0.72);
  } else if (kind === 1) {
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
  } else if (kind === 2) {
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  } else if (kind === 3) {
    ctx.rect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56);
  } else {
    const pts = kind === 4 ? 5 : 10;
    for (let i = 0; i < pts; i += 1) {
      const a = -Math.PI / 2 + (i / pts) * Math.PI * 2;
      const rr = kind === 5 && i % 2 === 1 ? r * 0.45 : r;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawToyBackdrop(ctx, w, h, palette, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, shade(palette.primary, -0.72));
  g.addColorStop(1, shade(palette.accent, -0.8));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 0.18;
  for (let i = 0; i < 14; i += 1) {
    const x = ((i * 73 + t * 18) % (w + 40)) - 20;
    const y = (i * 37) % h;
    ctx.fillStyle = i % 2 ? palette.accent : palette.primary;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function buttonRow(host, choices, palette, onPick) {
  const row = el("div", "live-toy-choice-row");
  const offs = [];
  const btns = choices.map((ch, idx) => {
    const b = el("button", "live-toy-choice-btn", ch.label);
    b.type = "button";
    b.style.setProperty("--toy-btn-color", idx % 2 ? palette.accent : palette.primary);
    offs.push(onTap(b, () => onPick(ch, idx, b)));
    row.appendChild(b);
    return b;
  });
  host.appendChild(row);
  return { row, btns, destroy: () => offs.forEach((f) => f()) };
}

// --- PRIMITIVE 1: Choice toy (pedestal tiles that pulse; speed = precision) ---
export function mountChoiceToy(host, ctx) {
  const { spec, palette, durationMs, submit } = ctx;
  const choices = spec.toy.choices.length ? spec.toy.choices : [{ id: spec.toy.kind, label: spec.toy.label }];
  const sparks = createSparkPool();
  const started = now();
  let picked = -1;
  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t);
      const n = choices.length;
      for (let i = 0; i < n; i += 1) {
        const cx = (w / (n + 1)) * (i + 1);
        const bob = Math.sin(t * 3 + i) * 4;
        const isPick = picked === i;
        const col = i % 2 ? palette.accent : palette.primary;
        c.fillStyle = rgba(col, 0.22);
        c.beginPath();
        c.ellipse(cx, h * 0.8, Math.min(46, w / (n + 1) * 0.42), 9, 0, 0, Math.PI * 2);
        c.fill();
        drawGlyph(c, i, cx, h * 0.46 + bob, Math.min(30, w / (n + 1) * 0.3) * (isPick ? 1.25 : 1), shade(col, isPick ? 0.25 : 0), shade(col, -0.5));
      }
      sparks.step(c, dt);
    }
  });
  const rowCtl = buttonRow(host, choices, palette, (ch, idx, btn) => {
    if (picked >= 0) return;
    picked = idx;
    btn.classList.add("is-picked");
    const n = choices.length;
    sparks.burst((stage.state.w / (n + 1)) * (idx + 1), stage.state.h * 0.46, shade(palette.accent, 0.3), 22);
    ctx.audio?.play?.("lock_in");
    const precision = clamp01(1 - (now() - started) / Math.max(1000, durationMs)) * 0.7 + 0.3;
    submit({ choice: ch.id, precision });
  });
  return { destroy: () => { rowCtl.destroy(); stage.destroy(); }, timeout: () => picked < 0 && submit({ choice: choices[0].id, precision: 0 }) };
}

// --- PRIMITIVE 2: Timing meter (oscillating marker; centre = perfect) ---
export function mountTimingToy(host, ctx) {
  const { spec, palette, submit } = ctx;
  const choices = spec.toy.choices;
  let chosen = choices.length ? null : { id: spec.toy.kind };
  let fired = false;
  let marker = 0;
  let hitFlash = 0;
  const sparks = createSparkPool();
  const stage = createToyCanvas(host, {
    aspect: 0.34,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t);
      const pad = 18;
      const trackY = h * 0.55;
      const trackW = w - pad * 2;
      if (!fired) marker = 0.5 + 0.5 * Math.sin(t * (chosen ? 3.4 : 1.6));
      c.fillStyle = rgba(palette.primary, 0.35);
      c.fillRect(pad, trackY - 10, trackW, 20);
      const zoneW = trackW * 0.16;
      c.fillStyle = rgba(palette.accent, 0.75 + hitFlash * 0.25);
      c.fillRect(pad + trackW / 2 - zoneW / 2, trackY - 14, zoneW, 28);
      const mx = pad + trackW * marker;
      c.fillStyle = shade(palette.accent, 0.55);
      c.beginPath();
      c.moveTo(mx, trackY - 22);
      c.lineTo(mx + 9, trackY - 36);
      c.lineTo(mx - 9, trackY - 36);
      c.closePath();
      c.fill();
      c.fillRect(mx - 2, trackY - 22, 4, 44);
      hitFlash = Math.max(0, hitFlash - dt * 2);
      sparks.step(c, dt);
    }
  });
  const fireBtn = el("button", "live-toy-fire-btn", choices.length ? "Pick an option first" : `${spec.toy.label}: TAP NOW!`);
  fireBtn.type = "button";
  fireBtn.disabled = Boolean(choices.length);
  let rowCtl = null;
  if (choices.length) {
    rowCtl = buttonRow(host, choices, palette, (ch, _idx, btn) => {
      if (fired) return;
      chosen = ch;
      rowCtl.btns.forEach((b) => b.classList.toggle("is-picked", b === btn));
      fireBtn.disabled = false;
      fireBtn.textContent = `${ch.label}: TAP ON THE GLOW!`;
      ctx.audio?.play?.("lock_in");
    });
  }
  host.appendChild(fireBtn);
  const offFire = onTap(fireBtn, () => {
    if (fired || !chosen) return;
    fired = true;
    hitFlash = 1;
    const precision = clamp01(1 - Math.abs(marker - 0.5) / 0.5);
    sparks.burst(18 + (stage.state.w - 36) * marker, stage.state.h * 0.55, shade(palette.accent, 0.4), 18 + Math.round(precision * 20));
    ctx.audio?.play?.(precision > 0.8 ? "correct_chime" : "lock_in");
    fireBtn.disabled = true;
    submit({ choice: chosen.id, precision });
  });
  return {
    destroy: () => { offFire(); rowCtl?.destroy(); stage.destroy(); },
    timeout: () => !fired && submit({ choice: (chosen || choices[0] || { id: spec.toy.kind }).id, precision: 0 })
  };
}

// --- PRIMITIVE 3: Aim sweep (crosshair glides over slots; tap to lock) ---
export function mountAimToy(host, ctx) {
  const { spec, palette, submit } = ctx;
  const choices = spec.toy.choices;
  const n = Math.max(1, choices.length);
  let fired = false;
  let x01 = 0.5;
  const sparks = createSparkPool();
  const stage = createToyCanvas(host, {
    aspect: 0.46,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t);
      if (!fired) x01 = 0.5 + 0.48 * Math.sin(t * 1.9);
      for (let i = 0; i < n; i += 1) {
        const cx = (w / n) * (i + 0.5);
        c.fillStyle = rgba(i % 2 ? palette.accent : palette.primary, 0.3);
        c.fillRect(cx - w / n / 2 + 4, h * 0.62, w / n - 8, h * 0.3);
        drawGlyph(c, i, cx, h * 0.77, Math.min(16, w / n * 0.22), shade(palette.primary, 0.2), shade(palette.primary, -0.5));
      }
      const ax = x01 * w;
      c.strokeStyle = shade(palette.accent, 0.5);
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(ax, h * 0.3, 16, 0, Math.PI * 2);
      c.moveTo(ax - 24, h * 0.3);
      c.lineTo(ax + 24, h * 0.3);
      c.moveTo(ax, h * 0.3 - 24);
      c.lineTo(ax, h * 0.3 + 24);
      c.stroke();
      c.setLineDash([4, 6]);
      c.beginPath();
      c.moveTo(ax, h * 0.3 + 18);
      c.lineTo(ax, h * 0.62);
      c.stroke();
      c.setLineDash([]);
      sparks.step(c, dt);
    }
  });
  const lockBtn = el("button", "live-toy-fire-btn", `${spec.toy.label}: LOCK & RELEASE!`);
  lockBtn.type = "button";
  host.appendChild(lockBtn);
  const lockAt = (target01) => {
    if (fired) return;
    fired = true;
    x01 = clamp01(target01);
    const slot = Math.min(n - 1, Math.floor(x01 * n));
    const centre = (slot + 0.5) / n;
    const precision = clamp01(1 - Math.abs(x01 - centre) * n * 2);
    sparks.burst(x01 * stage.state.w, stage.state.h * 0.7, shade(palette.accent, 0.4), 24);
    ctx.audio?.play?.("lock_in");
    lockBtn.disabled = true;
    lockBtn.textContent = `${choices[slot]?.label || spec.toy.label} LOCKED`;
    submit({ choice: choices[slot]?.id || spec.toy.kind, precision });
  };
  const offBtn = onTap(lockBtn, () => lockAt(x01));
  const offCanvas = onTap(stage.canvas, (e) => lockAt(stage.toLocal(e).x / Math.max(1, stage.state.w)));
  return { destroy: () => { offBtn(); offCanvas(); stage.destroy(); }, timeout: () => lockAt(x01) };
}

// --- PRIMITIVE 4: Sequence (repeat a shown order) ---
export function mountSequenceToy(host, ctx) {
  const { spec, palette, submit } = ctx;
  const choices = spec.toy.choices;
  const len = Math.min(3, Math.max(2, choices.length - 1));
  const target = Array.from({ length: len }, () => choices[Math.floor(Math.random() * choices.length)].id);
  const entered = [];
  let done = false;
  const sparks = createSparkPool();
  const order = el("div", "live-toy-sequence-strip");
  target.forEach((id, i) => {
    const chip = el("span", "live-toy-seq-chip", `${i + 1}. ${choices.find((x) => x.id === id)?.label || id}`);
    order.appendChild(chip);
  });
  host.appendChild(order);
  const stage = createToyCanvas(host, {
    aspect: 0.3,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t);
      for (let i = 0; i < len; i += 1) {
        const cx = (w / (len + 1)) * (i + 1);
        const filled = i < entered.length;
        const okStep = filled && entered[i] === target[i];
        const idx = Math.max(0, choices.findIndex((x) => x.id === target[i]));
        drawGlyph(c, idx, cx, h / 2 + Math.sin(t * 4 + i) * 2, 18, filled ? (okStep ? shade(palette.accent, 0.3) : "rgb(214, 74, 74)") : rgba(palette.primary, 0.35), shade(palette.primary, -0.5));
      }
      sparks.step(c, dt);
    }
  });
  const finish = () => {
    if (done) return;
    done = true;
    let right = 0;
    target.forEach((id, i) => {
      if (entered[i] === id) right += 1;
    });
    submit({ choice: entered[0] || target[0], sequence: entered.slice(0, len), precision: right / len });
  };
  const rowCtl = buttonRow(host, choices, palette, (ch) => {
    if (done || entered.length >= len) return;
    entered.push(ch.id);
    const i = entered.length - 1;
    sparks.burst((stage.state.w / (len + 1)) * (i + 1), stage.state.h / 2, shade(palette.accent, 0.3), 12);
    ctx.audio?.play?.(entered[i] === target[i] ? "lock_in" : "anti_spam");
    order.children[i]?.classList.add(entered[i] === target[i] ? "is-ok" : "is-miss");
    if (entered.length >= len) finish();
  });
  return { destroy: () => { rowCtl.destroy(); stage.destroy(); }, timeout: finish };
}

// --- PRIMITIVE 5: Rapid tap targets (streaking gems) ---
export function mountRapidToy(host, ctx) {
  const { palette, submit, durationMs } = ctx;
  const gems = [];
  let hits = 0;
  let spawned = 0;
  let done = false;
  let spawnAcc = 0;
  const sparks = createSparkPool();
  const counter = el("div", "live-toy-counter", "GEMS: 0");
  host.appendChild(counter);
  const playMs = Math.max(2500, durationMs - 600);
  const stage = createToyCanvas(host, {
    aspect: 0.5,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t);
      spawnAcc += dt;
      if (!done && spawnAcc > 0.42 && spawned < 12) {
        spawnAcc = 0;
        spawned += 1;
        gems.push({ x: -20, y: 20 + Math.random() * (h - 40), v: 120 + Math.random() * 90, r: 15, alive: true });
      }
      for (const g of gems) {
        if (!g.alive) continue;
        g.x += g.v * dt;
        if (g.x > w + 24) g.alive = false;
        drawGlyph(c, 1, g.x, g.y, g.r, shade(palette.accent, 0.35), shade(palette.accent, -0.45));
      }
      sparks.step(c, dt);
    }
  });
  const offTap = onTap(stage.canvas, (e) => {
    if (done) return;
    const p = stage.toLocal(e);
    for (const g of gems) {
      if (g.alive && Math.hypot(g.x - p.x, g.y - p.y) < g.r + 12) {
        g.alive = false;
        hits += 1;
        counter.textContent = `GEMS: ${hits}`;
        sparks.burst(g.x, g.y, shade(palette.accent, 0.4), 14);
        ctx.audio?.play?.("bubble_pop");
        break;
      }
    }
  });
  const finish = () => {
    if (done) return;
    done = true;
    submit({ choice: "rapid", precision: clamp01(hits / 8) });
  };
  const timer = setTimeout(finish, playMs);
  return { destroy: () => { clearTimeout(timer); offTap(); stage.destroy(); }, timeout: finish };
}

// --- RECOVERY CHORE: tap N glowing targets to clear them ---
export function mountChoreToy(host, ctx) {
  const { spec, palette, submit } = ctx;
  const need = Math.max(1, Number(spec.chore.taps) || 3);
  const targets = [];
  let cleared = 0;
  let sent = false;
  const sparks = createSparkPool();
  const counter = el("div", "live-toy-counter", `${spec.chore.label.toUpperCase()}: 0 / ${need}`);
  host.appendChild(counter);
  const stage = createToyCanvas(host, {
    aspect: 0.44,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t * 0.5);
      if (!targets.length) {
        for (let i = 0; i < need; i += 1) {
          targets.push({ x: (w / (need + 1)) * (i + 1), y: h * (0.35 + 0.3 * ((i * 37) % 7) / 7), r: Math.min(26, w / (need + 2) * 0.4), alive: true, ph: i });
        }
      }
      for (const tg of targets) {
        if (!tg.alive) continue;
        const pulse = 1 + Math.sin(t * 5 + tg.ph) * 0.08;
        c.fillStyle = rgba(palette.accent, 0.22);
        c.beginPath();
        c.arc(tg.x, tg.y, tg.r * 1.5 * pulse, 0, Math.PI * 2);
        c.fill();
        drawGlyph(c, 2 + (tg.ph % 4), tg.x, tg.y, tg.r * pulse, shade(palette.accent, 0.15), shade(palette.accent, -0.5));
      }
      sparks.step(c, dt);
    }
  });
  const offTap = onTap(stage.canvas, (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    let best = null;
    let bestD = Infinity;
    for (const tg of targets) {
      if (!tg.alive) continue;
      const d = Math.hypot(tg.x - p.x, tg.y - p.y);
      if (d < bestD) {
        bestD = d;
        best = tg;
      }
    }
    if (best && bestD < best.r * 2.2) {
      best.alive = false;
      cleared += 1;
      counter.textContent = `${spec.chore.label.toUpperCase()}: ${cleared} / ${need}`;
      sparks.burst(best.x, best.y, shade(palette.accent, 0.35), 16);
      ctx.audio?.play?.("bubble_pop");
      if (cleared >= need) {
        sent = true;
        ctx.audio?.play?.("correct_chime");
        submit({ taps: cleared });
      }
    }
  });
  return { destroy: () => { offTap(); stage.destroy(); }, timeout: () => {} };
}

export const TOY_PRIMITIVES = Object.freeze({
  choice: mountChoiceToy,
  timing: mountTimingToy,
  aim: mountAimToy,
  sequence: mountSequenceToy,
  rapid: mountRapidToy
});


// Pointer + touch/mouse drag helper safe on iPadOS 14/15/16 Safari.
export function bindDrag(node, { onStart, onMove, onEnd } = {}) {
  let active = false;
  let capturedId = null;
  const hasPtr = typeof window !== "undefined" && "PointerEvent" in window;
  node.classList?.add?.("live-toy-gesture-surface");

  const onCtxMenu = (e) => {
    if (e.cancelable) e.preventDefault();
  };

  const down = (e) => {
    if (e.cancelable) e.preventDefault();
    active = true;
    if (hasPtr && typeof node.setPointerCapture === "function" && e.pointerId !== undefined) {
      try {
        node.setPointerCapture(e.pointerId);
        capturedId = e.pointerId;
      } catch {
        capturedId = null;
      }
    }
    onStart?.(e);
  };
  const move = (e) => {
    if (!active) return;
    if (e.cancelable) e.preventDefault();
    onMove?.(e);
  };
  const up = (e) => {
    if (!active) return;
    active = false;
    if (hasPtr && capturedId !== null && typeof node.releasePointerCapture === "function") {
      try {
        node.releasePointerCapture(capturedId);
      } catch {
        // Ignore if pointer capture was already lost
      }
    }
    capturedId = null;
    onEnd?.(e);
  };

  node.addEventListener("contextmenu", onCtxMenu);

  if (hasPtr) {
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
    node.addEventListener("lostpointercapture", up);
    return () => {
      node.classList?.remove?.("live-toy-gesture-surface");
      node.removeEventListener("contextmenu", onCtxMenu);
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
      node.removeEventListener("lostpointercapture", up);
    };
  }
  node.addEventListener("touchstart", down, { passive: false });
  node.addEventListener("touchmove", move, { passive: false });
  node.addEventListener("touchend", up);
  node.addEventListener("touchcancel", up);
  node.addEventListener("mousedown", down);
  window.addEventListener("mousemove", move);
  window.addEventListener("mouseup", up);
  return () => {
    node.classList?.remove?.("live-toy-gesture-surface");
    node.removeEventListener("contextmenu", onCtxMenu);
    node.removeEventListener("touchstart", down);
    node.removeEventListener("touchmove", move);
    node.removeEventListener("touchend", up);
    node.removeEventListener("touchcancel", up);
    node.removeEventListener("mousedown", down);
    window.removeEventListener("mousemove", move);
    window.removeEventListener("mouseup", up);
  };
}

// --- RECOVERY GESTURE 1: Hold-to-Charge (press & hold valve/capacitor/vent) ---
export function mountHoldChore(host, ctx, opts = {}) {
  const { spec, palette, submit } = ctx;
  const need = Math.max(1, Number(spec.chore.taps) || 3);
  const holdSec = opts.holdSec || 1.35;
  let holding = false;
  let charge = 0;
  let sent = false;
  let tickStep = 0;
  const sparks = createSparkPool();
  const label = (opts.label || spec.chore.label || "CHARGE").toUpperCase();
  const counter = el("div", "live-toy-counter", `${label}: 0% (PRESS & HOLD)`);
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.38,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t * 0.55);
      if (!sent) {
        charge = clamp01(charge + (holding ? dt / holdSec : -dt * 0.22));
        const pct = Math.round(charge * 100);
        counter.textContent = sent ? `${label}: 100% READY` : `${label}: ${pct}% (${holding ? "CHARGING..." : "PRESS & HOLD"})`;
        const nextStep = Math.floor(charge * 5);
        if (holding && nextStep > tickStep) {
          tickStep = nextStep;
          sparks.burst(w * (0.14 + 0.72 * charge), h * 0.5, shade(palette.accent, 0.35), 10);
          ctx.audio?.play?.(opts.tickCue || "steam_hiss");
        }
        if (charge >= 1 && !sent) {
          sent = true;
          sparks.burst(w * 0.5, h * 0.5, shade(palette.accent, 0.45), 26);
          ctx.audio?.play?.(opts.doneCue || "correct_chime");
          submit({ taps: need, completed: true, progress: 1, gesture: "hold" });
        }
      }
      if (typeof opts.drawScene === "function") {
        opts.drawScene(c, w, h, t, charge, holding);
      } else {
        const pad = 24;
        const barW = w - pad * 2;
        const barY = h * 0.5 - 18;
        c.fillStyle = rgba(palette.primary, 0.25);
        c.fillRect(pad, barY, barW, 36);
        const fillGrad = c.createLinearGradient(pad, 0, pad + barW, 0);
        fillGrad.addColorStop(0, shade(palette.primary, 0.15));
        fillGrad.addColorStop(1, shade(palette.accent, 0.35));
        c.fillStyle = fillGrad;
        c.fillRect(pad + 3, barY + 3, Math.max(0, (barW - 6) * charge), 30);
        c.strokeStyle = shade(palette.accent, holding ? 0.5 : -0.1);
        c.lineWidth = 2.5;
        c.strokeRect(pad, barY, barW, 36);
      }
      sparks.step(c, dt);
    }
  });

  const holdBtn = el("button", "live-toy-fire-btn", opts.buttonLabel || `HOLD: ${spec.chore.label.toUpperCase()}`);
  holdBtn.type = "button";
  host.appendChild(holdBtn);

  const offBtn = bindDrag(holdBtn, {
    onStart: () => { if (!sent) holding = true; },
    onEnd: () => { holding = false; }
  });
  const offCvs = bindDrag(stage.canvas, {
    onStart: () => { if (!sent) holding = true; },
    onEnd: () => { holding = false; }
  });

  return { destroy: () => { offBtn(); offCvs(); stage.destroy(); }, timeout: () => {} };
}

// --- RECOVERY GESTURE 2: Drag / Scrub Swipe (wipe steam/chalk/static patches) ---
export function mountScrubChore(host, ctx, opts = {}) {
  const { spec, palette, submit } = ctx;
  const need = Math.max(1, Number(spec.chore.taps) || 3);
  const cols = 7;
  const rows = 3;
  const cells = [];
  for (let r = 0; r < rows; r += 1) {
    for (let cl = 0; cl < cols; cl += 1) {
      cells.push({ r, cl, dirty: true, ph: r * cols + cl });
    }
  }
  let cleaned = 0;
  const goal = Math.ceil(cells.length * 0.72);
  let sent = false;
  let brush = { x: -80, y: -80, active: false };
  const sparks = createSparkPool();
  const label = (opts.label || spec.chore.label || "SCRUB").toUpperCase();
  const counter = el("div", "live-toy-counter", `${label}: 0% (DRAG BACK & FORTH)`);
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.42,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t * 0.45);
      if (typeof opts.drawUnder === "function") opts.drawUnder(c, w, h, t);
      const padX = 22;
      const padY = 18;
      const cw = (w - padX * 2) / cols;
      const ch = (h - padY * 2) / rows;
      for (const cell of cells) {
        if (!cell.dirty) continue;
        const cx = padX + (cell.cl + 0.5) * cw;
        const cy = padY + (cell.r + 0.5) * ch;
        const drift = Math.sin(t * 2.4 + cell.ph) * 2.5;
        c.fillStyle = opts.patchColor || rgba(palette.accent, 0.34);
        c.beginPath();
        c.ellipse(cx + drift, cy, cw * 0.56, ch * 0.54, 0, 0, Math.PI * 2);
        c.fill();
      }
      if (brush.active) {
        c.strokeStyle = shade(palette.accent, 0.45);
        c.lineWidth = 3;
        c.beginPath();
        c.arc(brush.x, brush.y, 22, 0, Math.PI * 2);
        c.stroke();
      }
      sparks.step(c, dt);
    }
  });

  const wipeAt = (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    brush = { x: p.x, y: p.y, active: true };
    const w = stage.state.w;
    const h = stage.state.h;
    const cw = (w - 44) / cols;
    const ch = (h - 36) / rows;
    let hitAny = false;
    for (const cell of cells) {
      if (!cell.dirty) continue;
      const cx = 22 + (cell.cl + 0.5) * cw;
      const cy = 18 + (cell.r + 0.5) * ch;
      if (Math.hypot(cx - p.x, cy - p.y) < Math.max(cw, ch) * 0.78) {
        cell.dirty = false;
        cleaned += 1;
        hitAny = true;
        sparks.burst(cx, cy, shade(palette.accent, 0.4), 6, 95);
      }
    }
    if (hitAny) {
      const pct = Math.min(100, Math.round((cleaned / goal) * 100));
      counter.textContent = `${label}: ${pct}%`;
      if (cleaned % 4 === 1) ctx.audio?.play?.(opts.scrubCue || "broth_sizzle");
      if (cleaned >= goal && !sent) {
        sent = true;
        ctx.audio?.play?.(opts.doneCue || "correct_chime");
        submit({ taps: need, completed: true, progress: 1, gesture: "scrub" });
      }
    }
  };

  const offDrag = bindDrag(stage.canvas, {
    onStart: wipeAt,
    onMove: wipeAt,
    onEnd: () => { brush.active = false; }
  });

  return { destroy: () => { offDrag(); stage.destroy(); }, timeout: () => {} };
}

// --- RECOVERY GESTURE 3: Circular Crank / Reel (spin wheel 1.4 turns) ---
export function mountCrankChore(host, ctx, opts = {}) {
  const { spec, palette, submit } = ctx;
  const need = Math.max(1, Number(spec.chore.taps) || 3);
  const goalRad = (opts.turns || 1.35) * Math.PI * 2;
  let totalRad = 0;
  let wheelAngle = 0;
  let prevAngle = null;
  let ratchetTick = 0;
  let sent = false;
  const sparks = createSparkPool();
  const label = (opts.label || spec.chore.label || "CRANK").toUpperCase();
  const counter = el("div", "live-toy-counter", `${label}: 0% (SPIN WHEEL IN A CIRCLE)`);
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.48,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t * 0.4);
      const cx = w * 0.5;
      const cy = h * 0.52;
      const r = Math.min(Math.max(54, w - 72), h) * 0.33;
      const prog = clamp01(totalRad / goalRad);

      // Outer progress arc
      c.strokeStyle = rgba(palette.primary, 0.3);
      c.lineWidth = 8;
      c.beginPath();
      c.arc(cx, cy, r + 14, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = shade(palette.accent, 0.35);
      c.beginPath();
      c.arc(cx, cy, r + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
      c.stroke();

      // Wheel body & spokes
      c.save();
      c.translate(cx, cy);
      c.rotate(wheelAngle);
      c.strokeStyle = opts.wheelColor || shade(palette.accent, 0.15);
      c.lineWidth = 6;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        c.stroke();
      }
      // Handle knob
      c.fillStyle = shade(palette.accent, 0.5);
      c.beginPath();
      c.arc(r, 0, 10, 0, Math.PI * 2);
      c.fill();
      c.restore();

      c.fillStyle = shade(palette.primary, -0.25);
      c.beginPath();
      c.arc(cx, cy, 11, 0, Math.PI * 2);
      c.fill();
      sparks.step(c, dt);
    }
  });

  const stepAngle = (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    const cx = stage.state.w * 0.5;
    const cy = stage.state.h * 0.52;
    const ang = Math.atan2(p.y - cy, p.x - cx);
    if (prevAngle !== null) {
      let delta = ang - prevAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      if (Math.abs(delta) < 1.3) {
        wheelAngle += delta;
        totalRad += Math.abs(delta);
        const pct = Math.min(100, Math.round((totalRad / goalRad) * 100));
        counter.textContent = `${label}: ${pct}%`;
        const nextTick = Math.floor(totalRad / 0.85);
        if (nextTick > ratchetTick) {
          ratchetTick = nextTick;
          sparks.burst(cx + Math.cos(wheelAngle) * 44, cy + Math.sin(wheelAngle) * 44, shade(palette.accent, 0.35), 8);
          ctx.audio?.play?.(opts.crankCue || "winch_ratchet");
        }
        if (totalRad >= goalRad && !sent) {
          sent = true;
          ctx.audio?.play?.(opts.doneCue || "correct_chime");
          submit({ taps: need, completed: true, progress: 1, gesture: "crank" });
        }
      }
    }
    prevAngle = ang;
  };

  const offDrag = bindDrag(stage.canvas, {
    onStart: (e) => { prevAngle = null; stepAngle(e); },
    onMove: stepAngle,
    onEnd: () => { prevAngle = null; }
  });

  return { destroy: () => { offDrag(); stage.destroy(); }, timeout: () => {} };
}

// --- RECOVERY GESTURE 4: Rhythm Beat Pulse (tap converging beat ring) ---
export function mountRhythmChore(host, ctx, opts = {}) {
  const { spec, palette, submit } = ctx;
  const need = Math.max(1, Number(spec.chore.taps) || 2);
  let charge = 0;
  let beatsHit = 0;
  let phase01 = 0;
  let sent = false;
  const sparks = createSparkPool();
  const label = (opts.label || spec.chore.label || "RHYTHM").toUpperCase();
  const counter = el("div", "live-toy-counter", `${label}: TAP ON THE PULSE RING!`);
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.4,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t * 0.5);
      phase01 = (t * (opts.hz || 0.95)) % 1;
      const cx = w * 0.5;
      const cy = h * 0.52;
      const targetR = Math.min(w, h) * 0.24;
      const pulseR = targetR * (2.1 - phase01 * 1.45);
      const inSweet = Math.abs(pulseR - targetR) < targetR * 0.34;

      c.strokeStyle = inSweet ? shade(palette.accent, 0.5) : rgba(palette.primary, 0.5);
      c.lineWidth = inSweet ? 5 : 3;
      c.beginPath();
      c.arc(cx, cy, targetR, 0, Math.PI * 2);
      c.stroke();

      c.strokeStyle = shade(palette.accent, 0.25);
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(cx, cy, Math.max(8, pulseR), 0, Math.PI * 2);
      c.stroke();

      c.fillStyle = rgba(palette.accent, 0.2 + charge * 0.45);
      c.beginPath();
      c.arc(cx, cy, targetR * clamp01(charge), 0, Math.PI * 2);
      c.fill();
      sparks.step(c, dt);
    }
  });

  const beatBtn = el("button", "live-toy-fire-btn", opts.buttonLabel || `BEAT: ${spec.chore.label.toUpperCase()}`);
  beatBtn.type = "button";
  host.appendChild(beatBtn);

  const strike = () => {
    if (sent) return;
    // Target ring aligns around phase01 ~= 0.76; keep P.3/P.4 forgiving (minimum +0.36 per tap).
    const sweet = 1 - Math.min(1, Math.abs(phase01 - 0.76) * 2.4);
    const gain = sweet > 0.45 ? 0.55 : 0.36;
    charge = clamp01(charge + gain);
    beatsHit += 1;
    sparks.burst(stage.state.w * 0.5, stage.state.h * 0.52, shade(palette.accent, 0.4), sweet > 0.45 ? 20 : 10);
    ctx.audio?.play?.(opts.beatCue || (sweet > 0.45 ? "drum_sync" : "wood_clack"));
    counter.textContent = `${label}: ${Math.round(charge * 100)}%`;
    if (charge >= 1 && !sent) {
      sent = true;
      beatBtn.disabled = true;
      ctx.audio?.play?.(opts.doneCue || "correct_chime");
      submit({ taps: Math.max(need, beatsHit), completed: true, progress: 1, gesture: "rhythm" });
    }
  };

  const offBtn = onTap(beatBtn, strike);
  const offCvs = onTap(stage.canvas, strike);
  return { destroy: () => { offBtn(); offCvs(); stage.destroy(); }, timeout: () => {} };
}

// --- RECOVERY GESTURE 5: Slider / Dial Align (drag fader into target band) ---
export function mountSliderChore(host, ctx, opts = {}) {
  const { spec, palette, submit } = ctx;
  const need = Math.max(1, Number(spec.chore.taps) || 3);
  const target01 = opts.target01 !== undefined ? opts.target01 : 0.74;
  let val01 = 0.18;
  let dwell = 0;
  let sent = false;
  const sparks = createSparkPool();
  const label = (opts.label || spec.chore.label || "ALIGN").toUpperCase();
  const counter = el("div", "live-toy-counter", `${label}: SLIDE HANDLE INTO THE GLOW BAND`);
  host.appendChild(counter);

  const stage = createToyCanvas(host, {
    aspect: 0.36,
    draw(c, w, h, t, dt) {
      drawToyBackdrop(c, w, h, palette, t * 0.45);
      const pad = 36;
      const trackW = w - pad * 2;
      const cy = h * 0.52;
      const inZone = Math.abs(val01 - target01) <= 0.1;
      if (!sent && inZone) {
        dwell += dt;
        if (dwell >= 0.28) {
          sent = true;
          sparks.burst(pad + trackW * val01, cy, shade(palette.accent, 0.45), 24);
          ctx.audio?.play?.(opts.doneCue || "correct_chime");
          counter.textContent = `${label}: LOCKED IN!`;
          submit({ taps: need, completed: true, progress: 1, gesture: "slider" });
        }
      } else if (!inZone) {
        dwell = Math.max(0, dwell - dt * 2);
      }

      c.fillStyle = rgba(palette.primary, 0.3);
      c.fillRect(pad, cy - 8, trackW, 16);

      // Glowing target notch
      const zx = pad + trackW * target01;
      const zw = trackW * 0.18;
      c.fillStyle = rgba(palette.accent, 0.65 + Math.sin(t * 6) * 0.18);
      c.fillRect(zx - zw * 0.5, cy - 16, zw, 32);

      // Draggable fader thumb
      const hx = pad + trackW * val01;
      c.fillStyle = inZone ? shade(palette.accent, 0.5) : shade(palette.primary, 0.3);
      c.beginPath();
      c.arc(hx, cy, 18, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = shade(palette.accent, -0.35);
      c.lineWidth = 2.5;
      c.stroke();
      sparks.step(c, dt);
    }
  });

  const moveAt = (e) => {
    if (sent) return;
    const p = stage.toLocal(e);
    const pad = 36;
    const trackW = Math.max(40, stage.state.w - pad * 2);
    val01 = clamp01((p.x - pad) / trackW);
  };
  const offDrag = bindDrag(stage.canvas, { onStart: moveAt, onMove: moveAt });
  return { destroy: () => { offDrag(); stage.destroy(); }, timeout: () => {} };
}

export function mountChoreByGesture(host, ctx, opts = {}) {
  const g = String(ctx?.spec?.chore?.gesture || "tap").toLowerCase();
  if (g === "hold") return mountHoldChore(host, ctx, opts);
  if (g === "scrub") return mountScrubChore(host, ctx, opts);
  if (g === "crank") return mountCrankChore(host, ctx, opts);
  if (g === "rhythm") return mountRhythmChore(host, ctx, opts);
  if (g === "slider") return mountSliderChore(host, ctx, opts);
  return mountChoreToy(host, ctx);
}
