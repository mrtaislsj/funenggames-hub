// LIVE Room Theme Engine - 8 high-craft 2D studio backdrops.
// Layer pipeline per frame:
//   [1] static BACK buffer (sky, far scenery)            - cached on resize / theme change
//   [2] animated MID layer (sun, waterfall, bulbs ...)    - drawn between buffers
//   [3] static FRONT buffer (transparent architecture)    - cached on resize / theme change
//   [4] animated FX layer (light shafts, palms, flames)   + motes, bursts, vignette, grain
// Strictly 2D canvas. Zero emoji, zero vector-markup elements.

const TAU = Math.PI * 2;

function clampDpr() {
  return Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2);
}

function hashRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function makeRng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function a2(v) {
  return Math.max(0, Math.min(1, v)).toFixed(3);
}

function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function rad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, Math.max(0, r0), x, y, Math.max(1, r1));
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function glow(ctx, x, y, r, rgb, a) {
  if (r <= 0 || a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a2(a)})`);
  g.addColorStop(0.35, `rgba(${rgb},${a2(a * 0.45)})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function rr(ctx, x, y, w, h, r) {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

function rrPath(p, x, y, w, h, r) {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  p.moveTo(x + q, y);
  p.arcTo(x + w, y, x + w, y + h, q);
  p.arcTo(x + w, y + h, x, y + h, q);
  p.arcTo(x, y + h, x, y, q);
  p.arcTo(x, y, x + w, y, q);
  p.closePath();
}

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function makeLayer(wCss, hCss, dpr) {
  const cvs = document.createElement("canvas");
  cvs.width = Math.max(1, Math.round(wCss * dpr));
  cvs.height = Math.max(1, Math.round(hCss * dpr));
  const ctx = cvs.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { cvs, ctx, w: wCss, h: hCss };
}

function leafShape(ctx, x, y, len, wid, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const tx = x + c * len;
  const ty = y + s * len;
  const nx = -s * wid;
  const ny = c * wid;
  const mx = x + c * len * 0.45;
  const my = y + s * len * 0.45;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx + nx, my + ny, tx, ty);
  ctx.quadraticCurveTo(mx - nx, my - ny, x, y);
  ctx.closePath();
}

/* -------------------------------------------------------------------------
   Grain / surface micro texture
   ------------------------------------------------------------------------- */

function buildGrainPattern(mainCtx, theme) {
  const gCvs = document.createElement("canvas");
  gCvs.width = 160;
  gCvs.height = 160;
  const g = gCvs.getContext("2d");
  if (theme === "arcade" || theme === "synthwave") {
    for (let y = 0; y < 160; y += 3) {
      g.fillStyle = theme === "arcade" ? "rgba(0,0,0,0.22)" : "rgba(0,0,0,0.12)";
      g.fillRect(0, y, 160, 1);
    }
    if (theme === "arcade") {
      for (let x = 0; x < 160; x += 3) {
        g.fillStyle = "rgba(255,0,60,0.025)";
        g.fillRect(x, 0, 1, 160);
        g.fillStyle = "rgba(0,255,120,0.02)";
        g.fillRect(x + 1, 0, 1, 160);
        g.fillStyle = "rgba(40,120,255,0.025)";
        g.fillRect(x + 2, 0, 1, 160);
      }
    }
  } else {
    const rng = makeRng(theme.length * 97 + 11);
    const n = theme === "classroom" ? 900 : 700;
    for (let i = 0; i < n; i += 1) {
      const light = rng() < 0.5;
      const a = theme === "classroom" ? 0.015 + rng() * 0.04 : 0.015 + rng() * 0.03;
      g.fillStyle = light ? `rgba(255,255,255,${a2(a)})` : `rgba(0,0,0,${a2(a * 1.4)})`;
      g.fillRect(Math.floor(rng() * 160), Math.floor(rng() * 160), 1, 1);
    }
  }
  return mainCtx.createPattern(gCvs, "repeat");
}

/* -------------------------------------------------------------------------
   Shared vegetation: palm trees + fronds + monstera sprites
   ------------------------------------------------------------------------- */

function drawFrond(ctx, x, y, ang, len, droop, u, rim) {
  const N = 18;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const sp = [];
  const ta = [];
  const tb = [];
  for (let i = 0; i <= N; i += 1) {
    const s = i / N;
    const px = x + dx * len * s;
    const py = y + dy * len * s + droop * len * s * s;
    let tx = dx;
    let ty = dy + 2 * droop * s;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const nx = -ty;
    const ny = tx;
    const L = len * 0.27 * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.1 + s * 0.9)), 0.85) * (1 - 0.35 * s);
    sp.push([px, py]);
    ta.push([px + nx * L * 0.8 + tx * L * 0.5, py + ny * L * 0.8 + ty * L * 0.5 + L * 0.6]);
    tb.push([px - nx * L * 0.8 + tx * L * 0.5, py - ny * L * 0.8 + ty * L * 0.5 + L * 0.6]);
  }
  ctx.beginPath();
  ctx.moveTo(sp[0][0], sp[0][1]);
  for (let i = 1; i <= N; i += 1) {
    ctx.lineTo(ta[i][0], ta[i][1]);
    ctx.lineTo(sp[i][0], sp[i][1]);
  }
  for (let i = N; i >= 1; i -= 1) {
    ctx.lineTo(tb[i][0], tb[i][1]);
    ctx.lineTo(sp[i - 1][0], sp[i - 1][1]);
  }
  ctx.closePath();
  ctx.fill();

  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(1.5, 2.6 * u);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.beginPath();
  ctx.moveTo(sp[0][0], sp[0][1]);
  for (let i = 1; i <= N; i += 1) ctx.lineTo(sp[i][0], sp[i][1]);
  ctx.stroke();

  if (rim) {
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(0.8, 1.1 * u);
    ctx.beginPath();
    ctx.moveTo(sp[0][0], sp[0][1] - 1 * u);
    for (let i = 1; i <= N; i += 1) ctx.lineTo(sp[i][0], sp[i][1] - 1 * u);
    ctx.stroke();
  }
}

function drawPalm(ctx, o) {
  const { x, y, height, lean, u, t, seed, fill, rim, sunSide } = o;
  const cx = x + lean * height;
  const cy = y - height;
  const kx = x - lean * height * 0.22;
  const ky = y - height * 0.5;
  const segs = 26;
  const baseW = Math.max(7 * u, height * 0.05);
  const topW = Math.max(3.5 * u, height * 0.022);
  const left = [];
  const right = [];
  for (let i = 0; i <= segs; i += 1) {
    const s = i / segs;
    const is = 1 - s;
    const px = is * is * x + 2 * is * s * kx + s * s * cx;
    const py = is * is * y + 2 * is * s * ky + s * s * cy;
    const tx = 2 * is * (kx - x) + 2 * s * (cx - kx);
    const ty = 2 * is * (ky - y) + 2 * s * (cy - ky);
    const tl = Math.hypot(tx, ty) || 1;
    const nx = -ty / tl;
    const ny = tx / tl;
    const bulge = i % 2 === 0 ? 1.06 : 1;
    const wd = ((baseW + (topW - baseW) * Math.pow(s, 0.7)) / 2) * bulge;
    left.push([px + nx * wd, py + ny * wd]);
    right.push([px - nx * wd, py - ny * wd]);
  }
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (const p of left) ctx.lineTo(p[0], p[1]);
  for (let i = right.length - 1; i >= 0; i -= 1) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fill();

  // Trunk ring notches
  ctx.strokeStyle = rim;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = Math.max(0.8, 1 * u);
  for (let i = 1; i < segs; i += 1) {
    ctx.beginPath();
    ctx.moveTo(left[i][0], left[i][1]);
    ctx.quadraticCurveTo(
      (left[i][0] + right[i][0]) / 2,
      (left[i][1] + right[i][1]) / 2 + 2.5 * u,
      right[i][0],
      right[i][1]
    );
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Rim light on the sun-facing edge
  const edge = sunSide > 0 ? left : right;
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1, 1.6 * u);
  ctx.beginPath();
  ctx.moveTo(edge[0][0], edge[0][1]);
  for (const p of edge) ctx.lineTo(p[0], p[1]);
  ctx.stroke();

  // Fronds (swaying)
  const sway = Math.sin(t * 0.8 + seed * 1.7) * 0.05 + Math.sin(t * 1.9 + seed) * 0.018;
  const fl = height * 0.42;
  const angles = [-3.35, -2.9, -2.45, -2.0, -1.6, -1.2, -0.75, -0.3, 0.2];
  ctx.fillStyle = fill;
  for (let i = 0; i < angles.length; i += 1) {
    const a = angles[i] + sway * (0.7 + (i % 3) * 0.3);
    const len = fl * (0.8 + hashRand(seed * 31 + i) * 0.32);
    const droop = 0.3 + 0.55 * Math.abs(Math.cos(a));
    drawFrond(ctx, cx, cy, a, len, droop, u, rim);
  }

  // Coconut cluster
  const cr = Math.max(3 * u, height * 0.016);
  for (const [ox, oy] of [
    [-cr * 0.9, cr * 0.9],
    [cr * 0.9, cr * 0.8],
    [0, cr * 1.7]
  ]) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, cr, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(0.8, 1 * u);
    ctx.beginPath();
    ctx.arc(cx + ox, cy + oy, cr, Math.PI * 1.1, Math.PI * 1.7);
    ctx.stroke();
  }
}

function makeMonsteraSprite(S, dpr, light, mid, dark, seed) {
  const H = Math.round(S * 1.1);
  const sp = makeLayer(S, H, dpr);
  const c = sp.ctx;
  const bx = S / 2;
  const by = H * 0.97;
  const L = H * 0.92;
  const W = S * 0.47;
  const top = by - L;

  c.beginPath();
  c.moveTo(bx, by - L * 0.08);
  c.bezierCurveTo(bx + W * 0.4, by + L * 0.02, bx + W * 1.08, by - L * 0.25, bx + W * 0.94, by - L * 0.6);
  c.bezierCurveTo(bx + W * 0.78, by - L * 0.92, bx + W * 0.22, by - L, bx, top);
  c.bezierCurveTo(bx - W * 0.22, by - L, bx - W * 0.78, by - L * 0.92, bx - W * 0.94, by - L * 0.6);
  c.bezierCurveTo(bx - W * 1.08, by - L * 0.25, bx - W * 0.4, by + L * 0.02, bx, by - L * 0.08);
  c.closePath();
  c.fillStyle = lin(c, bx - W, top, bx + W, by, [
    [0, light],
    [0.5, mid],
    [1, dark]
  ]);
  c.fill();

  const rng = makeRng(seed);
  // Cut slits and holes
  c.save();
  c.globalCompositeOperation = "destination-out";
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < 6; k += 1) {
      const yy = by - L * (0.2 + k * 0.115) + (rng() - 0.5) * L * 0.02;
      const half = S * (0.012 + rng() * 0.008);
      c.beginPath();
      c.moveTo(bx + side * W * 0.4, yy - L * 0.03);
      c.lineTo(bx + side * W * 1.2, yy - L * 0.1 - half);
      c.lineTo(bx + side * W * 1.2, yy - L * 0.1 + half * 2.4);
      c.closePath();
      c.fill();
      if (k % 2 === 1) {
        c.beginPath();
        c.ellipse(bx + side * W * 0.24, yy - L * 0.02, S * 0.028, S * 0.014, side * 0.4, 0, TAU);
        c.fill();
      }
    }
  }
  c.restore();

  // Veins, midrib and waxy sheen
  c.save();
  c.globalCompositeOperation = "source-atop";
  c.strokeStyle = "rgba(210,255,190,0.2)";
  c.lineWidth = Math.max(1, S * 0.007);
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < 7; k += 1) {
      const yy = by - L * (0.14 + k * 0.115);
      c.beginPath();
      c.moveTo(bx, yy);
      c.quadraticCurveTo(bx + side * W * 0.5, yy - L * 0.03, bx + side * W * 1.05, yy - L * 0.12);
      c.stroke();
    }
  }
  c.strokeStyle = "rgba(220,255,200,0.45)";
  c.lineWidth = Math.max(1.5, S * 0.016);
  c.beginPath();
  c.moveTo(bx, by);
  c.quadraticCurveTo(bx + W * 0.04, by - L * 0.5, bx, top);
  c.stroke();
  c.fillStyle = rad(c, bx - W * 0.35, by - L * 0.7, 0, S * 0.7, [
    [0, "rgba(255,255,255,0.18)"],
    [1, "rgba(255,255,255,0)"]
  ]);
  c.fillRect(0, 0, S, H);
  c.restore();
  return sp;
}

function drawBoulder(ctx, x, y, rx, ry, u) {
  ctx.fillStyle = "rgba(0,20,15,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y + ry * 0.55, rx * 1.12, ry * 0.32, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rad(ctx, x - rx * 0.35, y - ry * 0.55, rx * 0.1, rx * 1.3, [
    [0, "#93a397"],
    [0.45, "#56645b"],
    [1, "#1f2824"]
  ]);
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, Math.PI, 0);
  ctx.lineTo(x + rx, y + ry * 0.45);
  ctx.quadraticCurveTo(x, y + ry * 0.75, x - rx, y + ry * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(96,150,52,0.88)";
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.1, y - ry * 0.72, rx * 0.6, ry * 0.3, -0.1, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(175,215,95,0.5)";
  ctx.beginPath();
  ctx.ellipse(x - rx * 0.22, y - ry * 0.84, rx * 0.3, ry * 0.11, -0.1, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 1.5 * u;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.86, ry * 0.8, 0, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();
}

/* =========================================================================
   THEME 1: STADIUM - Championship Arena
   ========================================================================= */

function drawFloodTower(ctx, x, y, h, u) {
  const mastBot = h * 0.3;
  ctx.strokeStyle = "#3b475c";
  ctx.lineWidth = 2.5 * u;
  ctx.beginPath();
  ctx.moveTo(x - 11 * u, mastBot);
  ctx.lineTo(x - 4 * u, y + 40 * u);
  ctx.moveTo(x + 11 * u, mastBot);
  ctx.lineTo(x + 4 * u, y + 40 * u);
  ctx.stroke();
  ctx.lineWidth = 1.2 * u;
  for (let yy = y + 46 * u; yy < mastBot - 10 * u; yy += 16 * u) {
    const k = (yy - y) / (mastBot - y);
    const hw = 4 * u + 7 * u * k;
    ctx.beginPath();
    ctx.moveTo(x - hw, yy);
    ctx.lineTo(x + hw, yy + 14 * u);
    ctx.moveTo(x + hw, yy);
    ctx.lineTo(x - hw, yy + 14 * u);
    ctx.stroke();
  }
  const pw = 100 * u;
  const ph = 44 * u;
  ctx.fillStyle = lin(ctx, 0, y, 0, y + ph, [
    [0, "#64748b"],
    [1, "#1e293b"]
  ]);
  rr(ctx, x - pw / 2, y, pw, ph, 4 * u);
  ctx.fill();
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1 * u;
  ctx.stroke();
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      const lx = x - pw / 2 + 10 * u + c * ((pw - 20 * u) / 6);
      const ly = y + 9 * u + r * 13 * u;
      ctx.fillStyle = rad(ctx, lx, ly, 0, 5 * u, [
        [0, "#ffffff"],
        [0.5, "#e0f2fe"],
        [1, "#38bdf8"]
      ]);
      ctx.beginPath();
      ctx.arc(lx, ly, 4.6 * u, 0, TAU);
      ctx.fill();
    }
  }
}

function ledRibbon(ctx, w, y, bh, t, speed, labels, colors, u) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, w, bh);
  ctx.clip();
  const pw = Math.max(170 * u, bh * 10);
  const travel = t * speed * u;
  const base = Math.floor(travel / pw);
  const off = travel - base * pw;
  ctx.font = `800 ${Math.max(8, Math.round(bh * 0.56))}px "Arial Black", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const n = labels.length;
  for (let i = -1; i <= Math.ceil(w / pw) + 1; i += 1) {
    const x = i * pw - off;
    const idx = (((i + base) % n) + n) % n;
    ctx.fillStyle = colors[idx % colors.length];
    ctx.fillRect(x, y, pw - 2 * u, bh);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(x, y, pw - 2 * u, bh * 0.38);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(labels[idx], x + pw / 2, y + bh / 2 + 0.5 * u);
  }
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  for (let yy = y; yy < y + bh; yy += 3 * u) ctx.fillRect(0, yy, w, 1 * u);
  ctx.restore();
}

const stadium = {
  motes: { count: 18, color: "220,240,255", size: 1, rise: -0.004, wind: 0.002, glow: true },
  setup({ w, h, u }) {
    const hy = Math.round(h * 0.58);
    const curve = (x) => Math.pow((x - w / 2) / (w / 2), 2);
    const roofEdge = (x) => h * 0.165 - curve(x) * h * 0.06;
    const flashes = Array.from({ length: 50 }, (_, i) => {
      const upper = i % 2 === 0;
      return {
        x: hashRand(i * 3.1 + 1) * w,
        y: upper ? h * (0.19 + hashRand(i * 5.7) * 0.13) : h * (0.38 + hashRand(i * 5.7) * 0.15),
        ph: hashRand(i * 9.3),
        rate: 0.12 + hashRand(i * 2.2) * 0.3
      };
    });
    return {
      hy,
      roofEdge,
      upperBot: h * 0.335,
      lowerTop: h * 0.362,
      lowerBot: hy - h * 0.038,
      towers: [
        { x: w * 0.075, y: h * 0.045 },
        { x: w * 0.925, y: h * 0.045 }
      ],
      flashes
    };
  },
  back(ctx, { w, h, u, d }) {
    const { hy, roofEdge, upperBot, lowerTop, lowerBot } = d;
    const rng = makeRng(505);
    ctx.fillStyle = lin(ctx, 0, 0, 0, hy, [
      [0, "#02050f"],
      [0.3, "#081631"],
      [0.65, "#11285a"],
      [1, "#1a3a78"]
    ]);
    ctx.fillRect(0, 0, w, hy);
    for (let i = 0; i < 70; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${a2(0.2 + rng() * 0.6)})`;
      ctx.fillRect(rng() * w, rng() * h * 0.12, 1.2 * u, 1.2 * u);
    }

    // Stand base
    ctx.fillStyle = "#0a1122";
    ctx.beginPath();
    ctx.moveTo(0, roofEdge(0));
    for (let x = 0; x <= w; x += w / 48) ctx.lineTo(x, roofEdge(x));
    ctx.lineTo(w, hy);
    ctx.lineTo(0, hy);
    ctx.closePath();
    ctx.fill();

    // Dense crowd mosaic (two tiers)
    const pal = ["#1b2645", "#202c50", "#28355e", "#162039", "#2e3b66", "#34426f"];
    const team = [
      "rgba(239,68,68,0.8)",
      "rgba(56,189,248,0.8)",
      "rgba(250,204,21,0.75)",
      "rgba(241,245,249,0.65)",
      "rgba(168,85,247,0.65)"
    ];
    const cs = Math.max(3, 4.2 * u);
    for (let x = 0; x < w; x += cs) {
      const tiers = [
        [roofEdge(x) + 4 * u, upperBot],
        [lowerTop, lowerBot]
      ];
      for (const [y0, y1] of tiers) {
        let row = 0;
        for (let y = y0; y < y1; y += cs) {
          const depth = (y - y0) / Math.max(1, y1 - y0);
          ctx.globalAlpha = 0.5 + depth * 0.5;
          ctx.fillStyle = rng() < 0.24 ? team[Math.floor(rng() * team.length)] : pal[Math.floor(rng() * pal.length)];
          ctx.fillRect(x + (rng() - 0.5) * u, y + (row % 2) * 0.5 * u, cs * 0.78, cs * 0.78);
          row += 1;
        }
      }
    }
    ctx.globalAlpha = 1;
    // Seat row shading
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    for (let y = lowerTop; y < lowerBot; y += cs * 3) ctx.fillRect(0, y, w, 1 * u);

    // Concourse band
    ctx.fillStyle = lin(ctx, 0, upperBot, 0, lowerTop, [
      [0, "#03060d"],
      [1, "#0c1324"]
    ]);
    ctx.fillRect(0, upperBot, w, lowerTop - upperBot);

    // Roof canopy + trusses + edge lamps
    ctx.fillStyle = lin(ctx, 0, 0, 0, h * 0.17, [
      [0, "#04060c"],
      [1, "#151d2f"]
    ]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w, roofEdge(w));
    for (let x = w; x >= 0; x -= w / 48) ctx.lineTo(x, roofEdge(x));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(130,150,185,0.22)";
    ctx.lineWidth = 1.2 * u;
    for (let x = 0, k = 0; x < w; x += 46 * u, k += 1) {
      ctx.beginPath();
      ctx.moveTo(x, k % 2 ? 0 : roofEdge(x) - 2 * u);
      ctx.lineTo(x + 46 * u, k % 2 ? roofEdge(x + 46 * u) - 2 * u : 0);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(200,220,255,0.45)";
    ctx.lineWidth = 1.5 * u;
    ctx.beginPath();
    for (let x = 0; x <= w; x += w / 48) {
      if (x === 0) ctx.moveTo(x, roofEdge(x));
      else ctx.lineTo(x, roofEdge(x));
    }
    ctx.stroke();
    for (let x = 12 * u; x < w; x += 30 * u) {
      ctx.fillStyle = "rgba(224,242,254,0.9)";
      ctx.fillRect(x, roofEdge(x) - 1.5 * u, 6 * u, 2 * u);
    }

    // Pitch: perspective mow bands
    const N = 14;
    for (let k = 0; k < N; k += 1) {
      const y0 = hy + (h - hy) * Math.pow(k / N, 1.7);
      const y1 = hy + (h - hy) * Math.pow((k + 1) / N, 1.7);
      ctx.fillStyle = k % 2 ? "#1c7539" : "#238a45";
      ctx.fillRect(0, y0, w, y1 - y0 + 1);
    }
    for (let i = 0; i < 3800; i += 1) {
      const y = hy + Math.pow(rng(), 0.8) * (h - hy);
      const p = (y - hy) / (h - hy);
      ctx.fillStyle = rng() < 0.5 ? "rgba(0,40,10,0.22)" : "rgba(170,255,170,0.09)";
      ctx.fillRect(rng() * w, y, (0.8 + p) * u, (1.4 + p * 3.2) * u);
    }
    ctx.fillStyle = rad(ctx, w / 2, hy + (h - hy) * 0.45, 0, w * 0.62, [
      [0, "rgba(220,255,220,0.14)"],
      [1, "rgba(0,0,0,0.38)"]
    ]);
    ctx.fillRect(0, hy, w, h - hy);

    // Pitch markings
    ctx.strokeStyle = "rgba(255,255,255,0.62)";
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.moveTo(0, hy + 6 * u);
    ctx.lineTo(w, hy + 6 * u);
    ctx.moveTo(w / 2, hy + 6 * u);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    const ccy = hy + (h - hy) * 0.42;
    ctx.beginPath();
    ctx.ellipse(w / 2, ccy, w * 0.17, (h - hy) * 0.2, 0, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.ellipse(w / 2, ccy, 4 * u, 2 * u, 0, 0, TAU);
    ctx.fill();
    for (const side of [-1, 1]) {
      const ex = side < 0 ? 0 : w;
      ctx.beginPath();
      ctx.moveTo(ex, hy + (h - hy) * 0.12);
      ctx.lineTo(ex + side * -w * 0.11, hy + (h - hy) * 0.16);
      ctx.lineTo(ex + side * -w * 0.16, h);
      ctx.stroke();
    }

    // Ad-board housing (LED content animates in fx)
    ctx.fillStyle = "#03060d";
    ctx.fillRect(0, lowerBot, w, hy - lowerBot + 6 * u);

    for (const tw of d.towers) drawFloodTower(ctx, tw.x, tw.y, h, u);
  },
  front(ctx, { w, h, u }) {
    const dh = Math.max(24 * u, h * 0.065);
    const y = h - dh;
    ctx.fillStyle = lin(ctx, 0, y - 20 * u, 0, y, [
      [0, "rgba(0,0,0,0)"],
      [1, "rgba(0,0,0,0.5)"]
    ]);
    ctx.fillRect(0, y - 20 * u, w, 20 * u);
    ctx.fillStyle = lin(ctx, 0, y, 0, h, [
      [0, "#f1f5f9"],
      [0.08, "#cbd5e1"],
      [0.35, "#64748b"],
      [0.62, "#334155"],
      [1, "#0f172a"]
    ]);
    ctx.fillRect(0, y, w, dh);
    const rng = makeRng(77);
    for (let i = 0; i < 300; i += 1) {
      ctx.fillStyle = rng() < 0.5 ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)";
      ctx.fillRect(rng() * w, y + rng() * dh, (30 + rng() * 160) * u, 0.8 * u);
    }
    for (let x = (w / 2) % (170 * u); x < w; x += 170 * u) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(x, y + 3 * u, 1.2 * u, dh);
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillRect(x + 1.2 * u, y + 3 * u, 1 * u, dh);
    }
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillRect(0, y, w, 1.2 * u);
  },
  fx(ctx, { w, h, u, t, cad, boost, d }) {
    ledRibbon(
      ctx,
      w,
      d.lowerBot + 1 * u,
      d.hy - d.lowerBot - 2 * u,
      t,
      55 * cad,
      ["FUNENG LIVE", "CHAMPIONSHIP", "QUIZ ARENA", "GO TEAM"],
      ["#1d4ed8", "#b91c1c", "#0f766e", "#7c3aed"],
      u
    );
    ledRibbon(
      ctx,
      w,
      d.upperBot + 2 * u,
      d.lowerTop - d.upperBot - 4 * u,
      t,
      -38 * cad,
      ["LIVE", "SCORE", "STREAK", "BONUS"],
      ["#0b1a3a", "#1e1b4b", "#0b1a3a", "#3b0764"],
      u
    );

    // Camera flashes
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const f of d.flashes) {
      const p = (t * f.rate * cad + f.ph) % 1;
      if (p < 0.05) {
        const a = 1 - p / 0.05;
        glow(ctx, f.x, f.y, 12 * u, "255,255,255", 0.9 * a);
        ctx.fillStyle = `rgba(255,255,255,${a2(a)})`;
        ctx.fillRect(f.x - 7 * u, f.y - 0.5 * u, 14 * u, 1 * u);
        ctx.fillRect(f.x - 0.5 * u, f.y - 7 * u, 1 * u, 14 * u);
      }
    }

    // Floodlight halos + volumetric cones + pitch pools
    d.towers.forEach((tw, i) => {
      const hx = tw.x;
      const hyL = tw.y + 22 * u;
      glow(ctx, hx, hyL, 150 * u, "200,230,255", 0.34 * boost);
      glow(ctx, hx, hyL, 50 * u, "255,255,255", 0.4 * boost);
      const aimX = w * 0.5 + (i ? -1 : 1) * w * 0.06 + Math.sin(t * 0.35 * cad + i * 2) * w * 0.08;
      const aimY = d.hy + (h - d.hy) * 0.5;
      ctx.fillStyle = lin(ctx, hx, hyL, aimX, aimY, [
        [0, `rgba(210,235,255,${a2(0.2 * boost)})`],
        [0.7, `rgba(150,200,255,${a2(0.05 * boost)})`],
        [1, "rgba(150,200,255,0)"]
      ]);
      ctx.beginPath();
      ctx.moveTo(hx - 40 * u, hyL);
      ctx.lineTo(hx + 40 * u, hyL);
      ctx.lineTo(aimX + w * 0.17, aimY + h * 0.08);
      ctx.lineTo(aimX - w * 0.17, aimY + h * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.translate(aimX, aimY);
      ctx.scale(1, ((h - d.hy) * 0.2) / (w * 0.2));
      ctx.fillStyle = rad(ctx, 0, 0, 0, w * 0.2, [
        [0, `rgba(220,255,230,${a2(0.12 * boost)})`],
        [1, "rgba(220,255,230,0)"]
      ]);
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.2, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();

    // Deck LED chase
    const dh = Math.max(24 * u, h * 0.065);
    const ly = h - dh + 6 * u;
    const step = Math.floor(t * 8 * cad);
    for (let x = 10 * u, i = 0; x < w; x += 22 * u, i += 1) {
      const lit = (i + step) % 6 === 0;
      ctx.fillStyle = lit ? "#bae6fd" : "rgba(56,189,248,0.3)";
      ctx.fillRect(x, ly, 12 * u, 2.5 * u);
    }
  }
};

/* =========================================================================
   THEME 2: SYNTHWAVE - 80s Neon Horizon
   ========================================================================= */

const synthwave = {
  motes: null,
  setup({ w, h }) {
    const hy = Math.round(h * 0.6);
    const sunR = Math.min(w * 0.13, h * 0.22);
    return { hy, sunR, sunX: w * 0.5, sunY: hy - sunR * 0.4 };
  },
  back(ctx, { w, h, u, d }) {
    const { hy } = d;
    ctx.fillStyle = lin(ctx, 0, 0, 0, hy, [
      [0, "#060118"],
      [0.3, "#170536"],
      [0.56, "#3d0c5c"],
      [0.78, "#8f1f6e"],
      [0.92, "#e0457a"],
      [1, "#ff8a5c"]
    ]);
    ctx.fillRect(0, 0, w, hy + 2);
    const rng = makeRng(101);
    for (let i = 0; i < 180; i += 1) {
      const y = Math.pow(rng(), 1.6) * hy * 0.6;
      const x = rng() * w;
      const s = (0.5 + rng() * 1.3) * u;
      ctx.fillStyle = `rgba(255,240,255,${a2((1 - y / (hy * 0.6)) * (0.35 + rng() * 0.6))})`;
      ctx.fillRect(x, y, s, s);
    }
    for (let i = 0; i < 5; i += 1) {
      const x = rng() * w;
      const y = rng() * hy * 0.3;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x, y, 7 * u, "255,220,255", 0.6);
      ctx.restore();
    }
  },
  mid(ctx, { u, t, cad, boost, d }) {
    const { sunX, sunY, sunR, hy } = d;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, sunX, sunY, sunR * 2.7, "255,60,140", 0.24 * boost);
    glow(ctx, sunX, sunY, sunR * 1.45, "255,170,90", 0.2 * boost);
    ctx.restore();

    const top = sunY - sunR;
    const bottom = Math.min(sunY + sunR, hy);
    const clip = new Path2D();
    clip.rect(sunX - sunR - 2, top - 2, sunR * 2 + 4, bottom - top + 2);
    const bandStart = sunY - sunR * 0.2;
    const span = bottom - bandStart;
    const n = 7;
    const P = span / n;
    const phase = (((t * 6 * u * cad) % P) + P) % P;
    for (let k = -1; k < n; k += 1) {
      const y = bandStart + k * P + phase;
      if (y < bandStart || y >= bottom) continue;
      const p = (y - bandStart) / span;
      const gh = Math.min(Math.max(1, (1 + p * 8) * u), P * 0.8, bottom - y);
      clip.rect(sunX - sunR - 2, y, sunR * 2 + 4, gh);
    }
    ctx.save();
    ctx.clip(clip, "evenodd");
    ctx.fillStyle = lin(ctx, 0, top, 0, sunY + sunR * 0.55, [
      [0, "#fff6b0"],
      [0.32, "#ffc65c"],
      [0.62, "#ff7a59"],
      [1, "#e9307a"]
    ]);
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, TAU);
    ctx.fill();
    ctx.restore();
  },
  front(ctx, { w, h, u, d }) {
    const { hy, sunX, sunR } = d;
    const rng = makeRng(202);

    // Thin glowing cloud streaks crossing the sky / sun
    for (let i = 0; i < 10; i += 1) {
      const cy = hy * (0.45 + rng() * 0.45);
      const cx = rng() * w;
      const cw = w * (0.1 + rng() * 0.22);
      const ch = (1.5 + rng() * 3.5) * u;
      ctx.fillStyle = `rgba(255,${130 + Math.floor(rng() * 70)},200,${a2(0.08 + rng() * 0.1)})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw / 2, ch, 0, 0, TAU);
      ctx.fill();
    }

    // Far wireframe mountain range (low in the centre so the sun sits in a valley)
    const steps = 48;
    const stepW = w / steps;
    const ridge = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = i * stepW;
      const edge = Math.abs(x - w / 2) / (w / 2);
      const base = h * (0.022 + 0.115 * Math.pow(edge, 1.25));
      const jag = (i % 2 === 0 ? 1 : 0.58) * (0.65 + rng() * 0.55);
      ridge.push([x, hy - base * jag]);
    }
    ctx.beginPath();
    ctx.moveTo(0, hy);
    for (const [x, y] of ridge) ctx.lineTo(x, y);
    ctx.lineTo(w, hy);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, hy - h * 0.14, 0, hy, [
      [0, "#2c0b52"],
      [1, "#100326"]
    ]);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,90,190,0.2)";
    ctx.lineWidth = 1 * u;
    for (let i = 1; i < ridge.length - 1; i += 1) {
      if (ridge[i][1] < ridge[i - 1][1] && ridge[i][1] < ridge[i + 1][1]) {
        ctx.beginPath();
        ctx.moveTo(ridge[i][0], ridge[i][1]);
        ctx.lineTo(ridge[i][0] + (rng() - 0.5) * stepW * 1.6, hy);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = "rgba(255,140,215,0.8)";
    ctx.lineWidth = 1.4 * u;
    ctx.beginPath();
    ridge.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();

    // Citypop skyline clusters left and right of the sun
    const drawCluster = (x0, x1) => {
      let x = x0;
      while (x < x1) {
        const bw = (22 + rng() * 44) * u;
        const centerDist = Math.min(1, Math.abs(x + bw / 2 - w / 2) / (w / 2));
        const bh = h * (0.035 + rng() * 0.07 + 0.2 * Math.pow(centerDist, 1.5));
        const by = hy - bh;
        const bodyW = bw - 2 * u;
        ctx.fillStyle = lin(ctx, 0, by, 0, hy, [
          [0, "#22084a"],
          [1, "#0c0220"]
        ]);
        ctx.fillRect(x, by, bodyW, bh);
        const r = rng();
        if (r < 0.28) {
          ctx.fillRect(x + bodyW * 0.18, by - bh * 0.07, bodyW * 0.55, bh * 0.07);
        } else if (r < 0.48) {
          ctx.fillRect(x + bodyW * 0.48, by - bh * 0.24, 2 * u, bh * 0.24);
          ctx.fillStyle = "#ff4d8d";
          ctx.fillRect(x + bodyW * 0.48 - 1.2 * u, by - bh * 0.24 - 2 * u, 4.4 * u, 3 * u);
        }
        ctx.fillStyle = "rgba(255,120,200,0.5)";
        ctx.fillRect(x, by, bodyW, 1.2 * u);
        const sideLight = x + bw / 2 < w / 2 ? x + bodyW - 1.4 * u : x;
        ctx.fillStyle = "rgba(255,140,170,0.22)";
        ctx.fillRect(sideLight, by, 1.4 * u, bh);
        const cw = 3.6 * u;
        const ch = 4.6 * u;
        for (let wy = by + 6 * u; wy < hy - 6 * u; wy += 8.5 * u) {
          for (let wx = x + 4 * u; wx < x + bodyW - 6 * u; wx += 6.8 * u) {
            const q = rng();
            if (q < 0.36) {
              ctx.fillStyle =
                q < 0.24 ? "rgba(255,210,120,0.88)" : q < 0.31 ? "rgba(255,120,200,0.85)" : "rgba(110,240,255,0.85)";
              ctx.fillRect(wx, wy, cw, ch);
            }
          }
        }
        if (rng() < 0.16) {
          ctx.fillStyle = rng() < 0.5 ? "rgba(34,230,255,0.9)" : "rgba(255,60,170,0.9)";
          ctx.fillRect(x + bodyW * 0.5 - 1.5 * u, by + bh * 0.15, 3 * u, bh * 0.5);
        }
        x += bw;
      }
    };
    drawCluster(-10 * u, w * 0.37);
    drawCluster(w * 0.63, w + 10 * u);

    // Reflective floor
    ctx.fillStyle = lin(ctx, 0, hy, 0, h, [
      [0, "#2b0750"],
      [0.25, "#160333"],
      [1, "#05010e"]
    ]);
    ctx.fillRect(0, hy, w, h - hy);
    for (let i = 0; i < 10; i += 1) {
      const y = hy + 4 * u + i * i * 2.6 * u + i * 5 * u;
      if (y > h) break;
      const ww = sunR * (1.2 - i * 0.1);
      ctx.fillStyle = `rgba(255,${110 + i * 8},150,${a2(0.34 - i * 0.032)})`;
      ctx.fillRect(sunX - ww, y, ww * 2, (2 + i * 0.5) * u);
    }
    ctx.fillStyle = "rgba(255,180,225,0.95)";
    ctx.fillRect(0, hy - 1 * u, w, 1.6 * u);
  },
  fx(ctx, { w, h, u, t, cad, boost, d }) {
    const { hy } = d;
    const vx = w / 2;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = -16; i <= 16; i += 1) {
      const xb = vx + i * w * 0.075;
      const xt = vx + i * w * 0.0085;
      const al = 0.5 - Math.abs(i) * 0.012;
      ctx.strokeStyle = `rgba(255,60,180,${a2(al * 0.35)})`;
      ctx.lineWidth = 4 * u;
      ctx.beginPath();
      ctx.moveTo(xt, hy);
      ctx.lineTo(xb, h);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,110,210,${a2(al)})`;
      ctx.lineWidth = 1.3 * u;
      ctx.stroke();
    }
    const flow = (t * 0.35 * cad) % 1;
    for (let k = 0; k < 16; k += 1) {
      const p = (k + flow) / 16;
      const y = hy + (h - hy) * Math.pow(p, 2.3);
      ctx.strokeStyle = `rgba(80,220,255,${a2(0.06 + p * 0.6)})`;
      ctx.lineWidth = (0.8 + p * 1.8) * u;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.fillStyle = lin(ctx, 0, hy - 30 * u, 0, hy + 40 * u, [
      [0, "rgba(255,80,160,0)"],
      [0.45, `rgba(255,90,170,${a2(0.3 * boost)})`],
      [1, "rgba(80,200,255,0)"]
    ]);
    ctx.fillRect(0, hy - 30 * u, w, 70 * u);
    ctx.restore();
    ctx.fillStyle = lin(ctx, 0, hy, 0, hy + (h - hy) * 0.22, [
      [0, "rgba(30,6,60,0.55)"],
      [1, "rgba(30,6,60,0)"]
    ]);
    ctx.fillRect(0, hy, w, (h - hy) * 0.22);

    const fill = "#0b0216";
    const rim = "rgba(255,105,190,0.6)";
    drawPalm(ctx, { x: w * 0.05, y: h + 8 * u, height: h * 0.66, lean: 0.17, u, t, seed: 1, fill, rim, sunSide: 1 });
    drawPalm(ctx, { x: w * 0.165, y: h + 8 * u, height: h * 0.45, lean: -0.08, u, t, seed: 2, fill, rim, sunSide: 1 });
    drawPalm(ctx, { x: w * 0.955, y: h + 8 * u, height: h * 0.6, lean: -0.18, u, t, seed: 3, fill, rim, sunSide: -1 });
    drawPalm(ctx, { x: w * 0.85, y: h + 8 * u, height: h * 0.38, lean: 0.1, u, t, seed: 4, fill, rim, sunSide: -1 });
  }
};

/* =========================================================================
   THEME 3: CASTLE - Royal Keep & Rune Hall
   ========================================================================= */

const GLASS = ["#1d4ed8", "#1e40af", "#b91c1c", "#991b1b", "#ca8a04", "#a16207", "#15803d", "#6d28d9", "#0e7490"];

function lancetPath(ctx, cx, top, ww, wh, inset) {
  const x0 = cx - ww / 2 + inset;
  const x1 = cx + ww / 2 - inset;
  const y0 = top + inset;
  const yb = top + wh;
  const sh = (ww - inset * 2) * 0.95;
  ctx.beginPath();
  ctx.moveTo(x0, yb);
  ctx.lineTo(x0, y0 + sh);
  ctx.quadraticCurveTo(x0, y0 + sh * 0.2, cx, y0);
  ctx.quadraticCurveTo(x1, y0 + sh * 0.2, x1, y0 + sh);
  ctx.lineTo(x1, yb);
  ctx.closePath();
}

function drawLancet(ctx, cx, top, ww, wh, u, rng) {
  lancetPath(ctx, cx, top, ww, wh, -12 * u);
  ctx.fillStyle = lin(ctx, cx - ww / 2, 0, cx + ww / 2, 0, [
    [0, "#6a6172"],
    [0.5, "#433b4b"],
    [1, "#6a6172"]
  ]);
  ctx.fill();
  ctx.strokeStyle = "#0d0a12";
  ctx.lineWidth = 2 * u;
  ctx.stroke();
  lancetPath(ctx, cx, top, ww, wh, 0);
  ctx.fillStyle = "#0a080e";
  ctx.fill();

  ctx.save();
  lancetPath(ctx, cx, top, ww, wh, 5 * u);
  ctx.clip();
  ctx.fillStyle = lin(ctx, 0, top, 0, top + wh, [
    [0, "#0d1d44"],
    [1, "#1a2e5a"]
  ]);
  ctx.fillRect(cx - ww, top, ww * 2, wh);
  const cols = 3;
  const rows = 9;
  const pw = (ww - 10 * u) / cols;
  const ph = wh / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = cx - ww / 2 + 5 * u + c * pw;
      const y = top + r * ph;
      ctx.fillStyle = GLASS[Math.floor(rng() * GLASS.length)];
      ctx.globalAlpha = 0.88;
      ctx.fillRect(x, y, pw, ph);
      ctx.globalAlpha = 1;
      glow(ctx, x + pw * 0.45, y + ph * 0.45, pw * 0.6, "255,255,255", 0.2);
    }
  }
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, cx + ww * 0.15, top + wh * 0.22, ww * 1.1, "180,210,255", 0.32);
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = "#07060a";
  ctx.lineWidth = 2.2 * u;
  for (let c = 1; c < cols; c += 1) {
    const x = cx - ww / 2 + 5 * u + c * pw;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + wh);
    ctx.stroke();
  }
  for (let r = 1; r < rows; r += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - ww, top + r * ph);
    ctx.lineTo(cx + ww, top + r * ph);
    ctx.stroke();
  }
  // Diamond quarry leads
  ctx.lineWidth = 1 * u;
  ctx.strokeStyle = "rgba(7,6,10,0.7)";
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = cx - ww / 2 + 5 * u + c * pw;
      const y = top + r * ph;
      ctx.beginPath();
      ctx.moveTo(x + pw / 2, y);
      ctx.lineTo(x + pw, y + ph / 2);
      ctx.lineTo(x + pw / 2, y + ph);
      ctx.lineTo(x, y + ph / 2);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();

  // Stone mullion, transom and trefoil
  ctx.fillStyle = lin(ctx, cx - 4 * u, 0, cx + 4 * u, 0, [
    [0, "#3a3342"],
    [0.5, "#6a6172"],
    [1, "#3a3342"]
  ]);
  ctx.fillRect(cx - 3.5 * u, top + ww * 0.42, 7 * u, wh - ww * 0.42);
  ctx.fillRect(cx - ww / 2, top + wh * 0.56, ww, 6 * u);
  ctx.strokeStyle = "#5a5162";
  ctx.lineWidth = 4 * u;
  ctx.beginPath();
  ctx.arc(cx, top + ww * 0.36, ww * 0.16, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = lin(ctx, 0, top + wh, 0, top + wh + 12 * u, [
    [0, "#7a7082"],
    [1, "#2a2430"]
  ]);
  ctx.fillRect(cx - ww / 2 - 16 * u, top + wh, ww + 32 * u, 12 * u);
}

function drawRose(ctx, cx, cy, R, u) {
  ctx.fillStyle = rad(ctx, cx, cy, R * 0.9, R + 14 * u, [
    [0, "#6a6172"],
    [1, "#2a2430"]
  ]);
  ctx.beginPath();
  ctx.arc(cx, cy, R + 14 * u, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#0a080e";
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 12; i += 1) {
    const a0 = (i * TAU) / 12;
    const a1 = ((i + 1) * TAU) / 12;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.92, a0 + 0.03, a1 - 0.03);
    ctx.arc(cx, cy, R * 0.36, a1 - 0.06, a0 + 0.06, true);
    ctx.closePath();
    ctx.fillStyle = GLASS[i % GLASS.length];
    ctx.fill();
  }
  ctx.fillStyle = "#ca8a04";
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.3, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, cx, cy, R * 1.1, "200,220,255", 0.3);
  ctx.restore();
  ctx.strokeStyle = "#07060a";
  ctx.lineWidth = 2 * u;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.64, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = "#5a5162";
  ctx.lineWidth = 3 * u;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.stroke();
}

function drawBanner(ctx, cx, top, bw, bh, t, u, seed, cad) {
  ctx.fillStyle = lin(ctx, 0, top - 4 * u, 0, top + 4 * u, [
    [0, "#fde68a"],
    [0.5, "#b45309"],
    [1, "#78350f"]
  ]);
  rr(ctx, cx - bw / 2 - 14 * u, top - 4 * u, bw + 28 * u, 8 * u, 4 * u);
  ctx.fill();
  for (const ex of [cx - bw / 2 - 16 * u, cx + bw / 2 + 16 * u]) {
    ctx.fillStyle = rad(ctx, ex - 1.5 * u, top - 1.5 * u, 0, 7 * u, [
      [0, "#fef3c7"],
      [1, "#92400e"]
    ]);
    ctx.beginPath();
    ctx.arc(ex, top, 6 * u, 0, TAU);
    ctx.fill();
  }

  const S = 12;
  const x0 = cx - bw / 2;
  const sw = bw / S;
  const notch = bw * 0.32;
  const bottomOf = (x) => top + bh - notch * (1 - Math.min(1, Math.abs(x - cx) / (bw / 2)));
  const ph = t * 1.4 * cad + seed;
  const wave = (y, x) => {
    const k = (y - top) / bh;
    return Math.sin(ph + (y * 0.018) / u + (x * 0.012) / u) * 7 * u * k;
  };
  const steps = 10;
  for (let i = 0; i < S; i += 1) {
    const xa = x0 + i * sw;
    const xb = xa + sw;
    const slope = Math.cos(ph + ((top + bh * 0.6) * 0.018) / u + ((xa + xb) * 0.006) / u);
    const l = 0.72 + 0.28 * slope;
    ctx.fillStyle = `rgb(${(160 * l) | 0},${(24 * l) | 0},${(36 * l) | 0})`;
    ctx.beginPath();
    for (let s = 0; s <= steps; s += 1) {
      const y = top + ((bottomOf(xa) - top) * s) / steps;
      const px = xa + wave(y, xa);
      if (s === 0) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    for (let s = steps; s >= 0; s -= 1) {
      const y = top + ((bottomOf(xb) - top) * s) / steps;
      ctx.lineTo(xb + 0.7 + wave(y, xb), y);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Gold border
  ctx.strokeStyle = "#d4a017";
  ctx.lineWidth = 3 * u;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let s = 0; s <= steps; s += 1) {
    const y = top + ((bottomOf(x0) - top) * s) / steps;
    if (s === 0) ctx.moveTo(x0 + wave(y, x0) + 2 * u, y);
    else ctx.lineTo(x0 + wave(y, x0) + 2 * u, y);
  }
  for (let i = 0; i <= S; i += 1) {
    const x = x0 + i * sw;
    const y = bottomOf(x) - 2 * u;
    ctx.lineTo(x + wave(y, x), y);
  }
  for (let s = steps; s >= 0; s -= 1) {
    const xe = x0 + bw;
    const y = top + ((bottomOf(xe) - top) * s) / steps;
    ctx.lineTo(xe + wave(y, xe) - 2 * u, y);
  }
  ctx.stroke();

  // Heraldic crest
  const ey = top + bh * 0.4;
  const ex = cx + wave(ey, cx);
  const s = bw * 0.46;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(Math.cos(ph + (ey * 0.018) / u) * 0.05);
  ctx.beginPath();
  ctx.moveTo(-s / 2, -s / 2);
  ctx.lineTo(s / 2, -s / 2);
  ctx.lineTo(s / 2, 0);
  ctx.quadraticCurveTo(s / 2, s * 0.45, 0, s * 0.68);
  ctx.quadraticCurveTo(-s / 2, s * 0.45, -s / 2, 0);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -s / 2, 0, s * 0.7, [
    [0, "#fde68a"],
    [0.5, "#d97706"],
    [1, "#92400e"]
  ]);
  ctx.fill();
  ctx.strokeStyle = "#451a03";
  ctx.lineWidth = 1.5 * u;
  ctx.stroke();
  ctx.fillStyle = "#7f1d1d";
  ctx.beginPath();
  ctx.moveTo(-s * 0.4, s * 0.12);
  ctx.lineTo(0, -s * 0.18);
  ctx.lineTo(s * 0.4, s * 0.12);
  ctx.lineTo(s * 0.4, s * 0.26);
  ctx.lineTo(0, -s * 0.04);
  ctx.lineTo(-s * 0.4, s * 0.26);
  ctx.closePath();
  ctx.fill();
  for (const [dx, dy] of [
    [-s * 0.22, -s * 0.32],
    [s * 0.22, -s * 0.32],
    [0, s * 0.36]
  ]) {
    ctx.beginPath();
    ctx.arc(dx, dy, s * 0.06, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawTorchFlame(ctx, x, y, u, t, seed, boost, cad, embers) {
  const f1 =
    Math.sin(t * 9.1 * cad + seed) * 0.5 + Math.sin(t * 13.7 * cad + seed * 2) * 0.3 + Math.sin(t * 23 * cad + seed * 3) * 0.2;
  const fh = (34 + f1 * 6) * u;
  const fw = 12 * u;
  const lean = Math.sin(t * 3.1 + seed) * 4 * u;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, x, y - fh * 0.4, 180 * u, "255,140,50", (0.26 + f1 * 0.05) * boost);
  glow(ctx, x, y - fh * 0.4, 60 * u, "255,200,120", 0.32 * boost);
  const layer = (sc, col) => {
    const hh = fh * sc;
    const ww = fw * sc;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x - ww, y);
    ctx.bezierCurveTo(x - ww * 1.1, y - hh * 0.45, x - ww * 0.3 + lean * 0.5, y - hh * 0.7, x + lean, y - hh);
    ctx.bezierCurveTo(x + ww * 0.3 + lean * 0.5, y - hh * 0.7, x + ww * 1.1, y - hh * 0.45, x + ww, y);
    ctx.quadraticCurveTo(x, y + ww * 0.7, x - ww, y);
    ctx.fill();
  };
  layer(1.0, "rgba(220,50,20,0.75)");
  layer(0.78, "rgba(255,120,30,0.85)");
  layer(0.55, "rgba(255,200,80,0.9)");
  layer(0.3, "rgba(255,250,220,0.95)");
  for (const e of embers) {
    const p = (t * e.sp * cad + e.ph) % 1;
    const ex = x + Math.sin(t * 2 + e.ph * 10) * 8 * u * p + e.dx * p * 30 * u;
    const ey = y - fh * 0.6 - p * 150 * u;
    ctx.fillStyle = `rgba(255,${(170 - p * 80) | 0},60,${a2(1 - p)})`;
    const s = Math.max(0.6, (2.2 - p * 1.6) * u);
    ctx.fillRect(ex, ey, s, s);
  }
  ctx.restore();
}

const castle = {
  motes: { count: 22, color: "190,210,255", size: 1, rise: -0.003, wind: 0.004, glow: false },
  setup({ w, h, u }) {
    const floorY = Math.round(h * 0.8);
    const ww = Math.max(54 * u, w * 0.085);
    const torches = [0.04, 0.36, 0.64, 0.96].map((fx, i) => ({
      x: w * fx,
      y: h * 0.47,
      seed: i * 3.7,
      embers: Array.from({ length: 9 }, (_, k) => ({
        ph: hashRand(i * 40 + k),
        sp: 0.35 + hashRand(i * 40 + k + 9) * 0.4,
        dx: hashRand(i * 40 + k + 17) - 0.5
      }))
    }));
    return {
      floorY,
      ww,
      wh: h * 0.44,
      wTop: h * 0.14,
      windows: [w * 0.22, w * 0.78],
      rose: { x: w / 2, y: h * 0.14, r: Math.min(w * 0.065, h * 0.1) },
      pillars: [0.04, 0.36, 0.64, 0.96].map((f) => w * f),
      pw: Math.max(40 * u, w * 0.045),
      torches
    };
  },
  back(ctx, { w, h, u, d }) {
    const { floorY } = d;
    const rng = makeRng(606);
    ctx.fillStyle = "#16121b";
    ctx.fillRect(0, 0, w, floorY);
    const bh = 30 * u;
    for (let y = 0; y < floorY; y += bh) {
      let x = -rng() * 80 * u;
      while (x < w) {
        const bw = (58 + rng() * 60) * u;
        const v = rng();
        const r = 74 + v * 24;
        const g = 66 + v * 22;
        const b = 76 + v * 20;
        ctx.fillStyle = lin(ctx, x, y, x + bw * 0.4, y + bh, [
          [0, `rgb(${(r + 14) | 0},${(g + 12) | 0},${(b + 12) | 0})`],
          [1, `rgb(${(r - 16) | 0},${(g - 16) | 0},${(b - 12) | 0})`]
        ]);
        rr(ctx, x + 1.5 * u, y + 1.5 * u, bw - 3 * u, bh - 3 * u, 2.5 * u);
        ctx.fill();
        ctx.fillStyle = "rgba(255,236,210,0.1)";
        ctx.fillRect(x + 3 * u, y + 2 * u, bw - 6 * u, 1.3 * u);
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(x + 3 * u, y + bh - 3 * u, bw - 6 * u, 1.3 * u);
        for (let k = 0; k < 4; k += 1) {
          ctx.fillStyle = `rgba(0,0,0,${a2(0.1 + rng() * 0.2)})`;
          ctx.fillRect(x + rng() * bw, y + rng() * bh, (1 + rng() * 2) * u, (1 + rng() * 2) * u);
        }
        if (y > floorY * 0.7 && rng() < 0.25) {
          ctx.fillStyle = "rgba(60,95,50,0.24)";
          ctx.beginPath();
          ctx.ellipse(x + bw * 0.5, y + bh * 0.8, bw * 0.4, bh * 0.35, 0, 0, TAU);
          ctx.fill();
        }
        x += bw;
      }
    }

    // Ceiling gloom + warm torch light baked on the walls
    ctx.fillStyle = lin(ctx, 0, 0, 0, floorY, [
      [0, "rgba(5,3,10,0.82)"],
      [0.35, "rgba(5,3,10,0.5)"],
      [1, "rgba(5,3,10,0.3)"]
    ]);
    ctx.fillRect(0, 0, w, floorY);
    for (const tc of d.torches) {
      ctx.fillStyle = rad(ctx, tc.x, tc.y - 20 * u, 0, 260 * u, [
        [0, "rgba(255,150,60,0.28)"],
        [1, "rgba(255,150,60,0)"]
      ]);
      ctx.fillRect(tc.x - 260 * u, tc.y - 280 * u, 520 * u, 520 * u);
    }

    for (const wx of d.windows) drawLancet(ctx, wx, d.wTop, d.ww, d.wh, u, rng);
    drawRose(ctx, d.rose.x, d.rose.y, d.rose.r, u);

    // Columns
    const pw = d.pw;
    for (const px of d.pillars) {
      ctx.fillStyle = lin(ctx, px - pw / 2, 0, px + pw / 2, 0, [
        [0, "#1c1722"],
        [0.25, "#5a5160"],
        [0.45, "#7a7080"],
        [0.7, "#3e3645"],
        [1, "#141018"]
      ]);
      ctx.fillRect(px - pw / 2, 0, pw, floorY);
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      for (let k = 1; k < 5; k += 1) ctx.fillRect(px - pw / 2 + (pw * k) / 5, 0, 1.2 * u, floorY);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      for (let y = 60 * u; y < floorY; y += 64 * u) ctx.fillRect(px - pw / 2, y, pw, 1.2 * u);
      for (const [cy, ch] of [
        [h * 0.1, 18 * u],
        [floorY - 22 * u, 22 * u]
      ]) {
        ctx.fillStyle = lin(ctx, px - pw * 0.7, 0, px + pw * 0.7, 0, [
          [0, "#211b27"],
          [0.4, "#8a8090"],
          [1, "#1a151f"]
        ]);
        ctx.fillRect(px - pw * 0.7, cy, pw * 1.4, ch);
        ctx.fillStyle = "rgba(255,240,220,0.15)";
        ctx.fillRect(px - pw * 0.7, cy, pw * 1.4, 1.5 * u);
      }
    }

    // Iron sconces
    for (const tc of d.torches) {
      ctx.fillStyle = "#15151a";
      ctx.fillRect(tc.x - 2.5 * u, tc.y + 2 * u, 5 * u, 34 * u);
      ctx.beginPath();
      ctx.moveTo(tc.x - 12 * u, tc.y);
      ctx.lineTo(tc.x + 12 * u, tc.y);
      ctx.lineTo(tc.x + 7 * u, tc.y + 10 * u);
      ctx.lineTo(tc.x - 7 * u, tc.y + 10 * u);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,190,120,0.35)";
      ctx.fillRect(tc.x - 12 * u, tc.y, 24 * u, 1.2 * u);
    }

    // Flagstone floor in perspective
    ctx.fillStyle = "#17131c";
    ctx.fillRect(0, floorY, w, h - floorY);
    const vpY = floorY - h * 0.35;
    const xAt = (j, y) => w / 2 + j * w * 0.12 * ((y - vpY) / (h - vpY));
    const rows = 7;
    for (let k = 0; k < rows; k += 1) {
      const y0 = floorY + (h - floorY) * Math.pow(k / rows, 1.45);
      const y1 = floorY + (h - floorY) * Math.pow((k + 1) / rows, 1.45);
      const shift = k % 2 ? 0.5 : 0;
      for (let j = -11; j < 11; j += 1) {
        const ja = j + shift;
        const jb = ja + 1;
        const v = rng();
        ctx.fillStyle = `rgb(${(46 + v * 18) | 0},${(40 + v * 15) | 0},${(52 + v * 16) | 0})`;
        ctx.beginPath();
        ctx.moveTo(xAt(ja, y0) + 1 * u, y0 + 1 * u);
        ctx.lineTo(xAt(jb, y0) - 1 * u, y0 + 1 * u);
        ctx.lineTo(xAt(jb, y1) - 1 * u, y1 - 1 * u);
        ctx.lineTo(xAt(ja, y1) + 1 * u, y1 - 1 * u);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(255,230,200,0.06)";
        ctx.fillRect(xAt(ja, y0) + 2 * u, y0 + 1 * u, xAt(jb, y0) - xAt(ja, y0) - 4 * u, 1 * u);
      }
    }
    // Royal carpet runner
    const cA = (y) => xAt(-1.4, y);
    const cB = (y) => xAt(1.4, y);
    ctx.fillStyle = lin(ctx, cA(h), 0, cB(h), 0, [
      [0, "#4a0a12"],
      [0.5, "#931526"],
      [1, "#4a0a12"]
    ]);
    poly(ctx, [
      [cA(floorY), floorY],
      [cB(floorY), floorY],
      [cB(h), h],
      [cA(h), h]
    ]);
    ctx.fill();
    ctx.strokeStyle = "#d4a017";
    ctx.lineWidth = 2.5 * u;
    for (const j of [-1.25, 1.25]) {
      ctx.beginPath();
      ctx.moveTo(xAt(j, floorY), floorY);
      ctx.lineTo(xAt(j, h), h);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(212,160,23,0.35)";
    for (let k = 0; k < 8; k += 1) {
      const y = floorY + (h - floorY) * Math.pow((k + 0.5) / 8, 1.3);
      const s = (4 + ((y - floorY) / (h - floorY)) * 9) * u;
      poly(ctx, [
        [w / 2, y - s],
        [w / 2 + s, y],
        [w / 2, y + s],
        [w / 2 - s, y]
      ]);
      ctx.fill();
    }
    ctx.fillStyle = lin(ctx, 0, floorY, 0, floorY + 30 * u, [
      [0, "rgba(0,0,0,0.6)"],
      [1, "rgba(0,0,0,0)"]
    ]);
    ctx.fillRect(0, floorY, w, 30 * u);
    ctx.fillStyle = "#0e0b12";
    ctx.fillRect(0, floorY - 6 * u, w, 7 * u);
    ctx.fillStyle = "rgba(255,220,180,0.12)";
    ctx.fillRect(0, floorY - 6 * u, w, 1 * u);
  },
  fx(ctx, { w, h, u, t, cad, boost, d }) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const wx of d.windows) {
      const top = d.wTop + d.wh * 0.15;
      const dx = w * 0.07;
      ctx.fillStyle = lin(ctx, wx, top, wx + dx, d.floorY + 40 * u, [
        [0, `rgba(150,180,255,${a2(0.15 * boost)})`],
        [1, "rgba(150,180,255,0)"]
      ]);
      poly(ctx, [
        [wx - d.ww / 2, top],
        [wx + d.ww / 2, top],
        [wx + d.ww * 1.1 + dx, d.floorY + 50 * u],
        [wx - d.ww * 0.4 + dx, d.floorY + 50 * u]
      ]);
      ctx.fill();
      const pools = ["60,90,255", "220,40,60", "230,170,40"];
      pools.forEach((c, i) => {
        ctx.save();
        const px = wx + dx * 0.9 + (i - 1) * d.ww * 0.45;
        const py = d.floorY + 36 * u + i * 6 * u;
        ctx.translate(px, py);
        ctx.scale(1, 0.3);
        glow(ctx, 0, 0, d.ww * 0.55, c, 0.13 * boost);
        ctx.restore();
      });
    }
    const rz = d.rose;
    ctx.fillStyle = lin(ctx, rz.x, rz.y, rz.x, d.floorY, [
      [0, `rgba(200,210,255,${a2(0.1 * boost)})`],
      [1, "rgba(200,210,255,0)"]
    ]);
    poly(ctx, [
      [rz.x - rz.r * 0.6, rz.y],
      [rz.x + rz.r * 0.6, rz.y],
      [rz.x + rz.r * 2, d.floorY],
      [rz.x - rz.r * 2, d.floorY]
    ]);
    ctx.fill();
    ctx.restore();

    drawBanner(ctx, w * 0.12, h * 0.1, Math.max(46 * u, w * 0.062), h * 0.34, t, u, 0.3, cad);
    drawBanner(ctx, w * 0.88, h * 0.1, Math.max(46 * u, w * 0.062), h * 0.34, t, u, 2.1, cad);

    for (const tc of d.torches) drawTorchFlame(ctx, tc.x, tc.y, u, t, tc.seed, boost, cad, tc.embers);
  }
};

/* =========================================================================
   THEME 4: ARCADE - 16-Bit Deluxe Cabinet
   ========================================================================= */

const INVADERS = [
  [
    ["00100000100", "00010001000", "00111111100", "01101110110", "11111111111", "10111111101", "10100000101", "00011011000"],
    ["00100000100", "10010001001", "10111111101", "11101110111", "11111111111", "01111111110", "00100000100", "01000000010"]
  ],
  [
    ["00011000", "00111100", "01111110", "11011011", "11111111", "00100100", "01011010", "10100101"],
    ["00011000", "00111100", "01111110", "11011011", "11111111", "01011010", "10000001", "01000010"]
  ],
  [
    ["000011110000", "011111111110", "111111111111", "111001100111", "111111111111", "000110011000", "001101101100", "110000000011"],
    ["000011110000", "011111111110", "111111111111", "111001100111", "111111111111", "001110011100", "011001100110", "001100001100"]
  ]
];

function makePixelSprite(bitmap, px, color, dpr) {
  const cols = bitmap[0].length;
  const rows = bitmap.length;
  const sp = makeLayer(cols * px, rows * px, dpr);
  sp.ctx.fillStyle = color;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (bitmap[r][c] === "1") sp.ctx.fillRect(c * px, r * px, px + 0.3, px + 0.3);
    }
  }
  sp.ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      if (bitmap[r][c] === "1") {
        sp.ctx.fillRect(c * px, r * px, px, px * 0.3);
        break;
      }
    }
  }
  return sp;
}

const arcade = {
  motes: null,
  setup({ w, h, u, dpr }) {
    const b = Math.max(16 * u, Math.min(w, h) * 0.035);
    const hz = h * 0.78;
    const px = Math.max(2, Math.round(3.5 * u));
    const colors = ["#00f0ff", "#ff2a85", "#a3ff12", "#ffd400", "#b388ff"];
    const sprites = [];
    for (let k = 0; k < 5; k += 1) {
      const kind = INVADERS[k % INVADERS.length];
      sprites.push([makePixelSprite(kind[0], px, colors[k], dpr), makePixelSprite(kind[1], px, colors[k], dpr)]);
    }
    const invaders = sprites.map((sp, k) => ({
      sp,
      rgb: ["0,240,255", "255,42,133", "163,255,18", "255,212,0", "179,136,255"][k],
      bx: hashRand(k * 7 + 3),
      by: 0.14 + hashRand(k * 11 + 1) * 0.36,
      speed: 0.012 + hashRand(k * 5) * 0.018,
      amp: 10 + hashRand(k * 3) * 22,
      ph: hashRand(k * 13) * TAU
    }));
    const stars = Array.from({ length: 90 }, (_, i) => ({
      x: hashRand(i * 3 + 1),
      y: 0.03 + hashRand(i * 3 + 2) * 0.58,
      depth: (i % 3) + 1
    }));
    const planet = { x: w * 0.8, y: h * 0.27, r: Math.min(w, h) * 0.09 };
    return { b, hz, invaders, stars, planet, ir: 18 * u };
  },
  back(ctx, { w, h, u, d }) {
    const rng = makeRng(808);
    ctx.fillStyle = lin(ctx, 0, 0, 0, h, [
      [0, "#03021a"],
      [0.6, "#0b0632"],
      [1, "#140a3d"]
    ]);
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const neb = ["255,42,133", "0,240,255", "140,80,255", "255,140,60"];
    for (let i = 0; i < 70; i += 1) {
      const cl = i % 2 === 0 ? [0.28, 0.32] : [0.66, 0.5];
      const x = w * (cl[0] + (rng() - 0.5) * 0.45);
      const y = h * (cl[1] + (rng() - 0.5) * 0.4);
      glow(ctx, x, y, (60 + rng() * 160) * u, neb[i % 4 === 3 ? 3 : i % 3], 0.03 + rng() * 0.05);
    }
    ctx.restore();
    for (let i = 0; i < 280; i += 1) {
      const s = rng() < 0.85 ? 1 * u : 2 * u;
      ctx.fillStyle = `rgba(255,255,255,${a2(0.25 + rng() * 0.7)})`;
      const x = Math.round(rng() * w);
      const y = Math.round(rng() * d.hz * 0.85);
      ctx.fillRect(x, y, s, s);
      if (s > 1.5 * u && rng() < 0.4) {
        ctx.fillRect(x - s, y, s * 3, s * 0.5);
        ctx.fillRect(x + s * 0.25, y - s, s * 0.5, s * 3);
      }
    }

    // Pixel planet with dithered shading and ring
    const { x: pcx, y: pcy, r: R } = d.planet;
    const px = Math.max(2, Math.round(4 * u));
    const bands = ["#f9a8d4", "#f472b6", "#ec4899", "#db2777", "#be185d", "#a21caf", "#7e22ce", "#6b21a8"];
    const n = Math.ceil(R / px);
    for (let j = -n; j <= n; j += 1) {
      for (let i = -n; i <= n; i += 1) {
        const dx = i * px;
        const dy = j * px;
        const dd = (dx * dx + dy * dy) / (R * R);
        if (dd > 1) continue;
        const nz = Math.sqrt(1 - dd);
        const light = (-dx / R) * 0.55 + (-dy / R) * 0.4 + nz * 0.7;
        const band = Math.max(0, Math.min(7, Math.floor((dy / R + 1) * 4 + Math.sin((dx / R) * 3) * 0.6)));
        ctx.fillStyle = bands[band];
        ctx.fillRect(pcx + dx, pcy + dy, px, px);
        const dither = (i + j) & 1;
        let shade = light > 0.78 ? 2 : light > 0.42 ? 1 : light > 0.1 ? 0 : -1;
        if (dither && light > 0.36 && light < 0.48) shade = 0;
        if (dither && light > 0.04 && light < 0.16) shade = -1;
        if (shade === 2) ctx.fillStyle = "rgba(255,255,255,0.28)";
        else if (shade === 0) ctx.fillStyle = "rgba(10,0,40,0.32)";
        else if (shade === -1) ctx.fillStyle = "rgba(10,0,40,0.62)";
        if (shade !== 1) ctx.fillRect(pcx + dx, pcy + dy, px, px);
      }
    }
    ctx.fillStyle = "#67e8f9";
    for (let a = 0; a < TAU; a += 0.02) {
      const ex = Math.cos(a) * R * 1.75;
      const ey = Math.sin(a) * R * 0.32;
      const rx = ex * Math.cos(-0.3) - ey * Math.sin(-0.3);
      const ry = ex * Math.sin(-0.3) + ey * Math.cos(-0.3);
      if (Math.sin(a) < 0 && rx * rx + ry * ry < R * R) continue;
      ctx.fillRect(Math.round((pcx + rx) / px) * px, Math.round((pcy + ry) / px) * px, px, px);
    }

    // Stepped pixel mountains
    const step = 8 * u;
    const layers = [
      { col: "#3b1d6e", hi: "#8b5cf6", amp: h * 0.12, seed: 1.3 },
      { col: "#1f0f45", hi: "#6d28d9", amp: h * 0.07, seed: 4.1 }
    ];
    for (const L of layers) {
      for (let x = 0; x < w; x += step) {
        const v =
          Math.sin(x * 0.004 / u + L.seed) * 0.5 + Math.sin(x * 0.011 / u + L.seed * 2) * 0.3 + Math.sin(x * 0.027 / u + L.seed) * 0.2;
        const hh = Math.round(((v + 1) / 2) * L.amp / (4 * u)) * 4 * u + 6 * u;
        ctx.fillStyle = L.col;
        ctx.fillRect(x, d.hz - hh, step + 0.5, hh);
        ctx.fillStyle = L.hi;
        ctx.fillRect(x, d.hz - hh, step + 0.5, 2 * u);
      }
    }
    ctx.fillStyle = lin(ctx, 0, d.hz, 0, h, [
      [0, "#16063a"],
      [1, "#04010e"]
    ]);
    ctx.fillRect(0, d.hz, w, h - d.hz);
    ctx.fillStyle = "#ff4fd8";
    ctx.fillRect(0, d.hz - 1 * u, w, 2 * u);
  },
  mid(ctx, { w, h, u, t, cad, d }) {
    const { planet: pl } = d;
    for (const s of d.stars) {
      const x = (((s.x * w - t * s.depth * 14 * u * cad) % w) + w) % w;
      const y = s.y * d.hz * 0.9;
      const dx = x - pl.x;
      const dy = y - pl.y;
      if (dx * dx + dy * dy < pl.r * pl.r * 1.05) continue;
      ctx.fillStyle = s.depth === 3 ? "#ffffff" : s.depth === 2 ? "#67e8f9" : "#f0abfc";
      const sz = s.depth * 0.9 * u;
      ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
    }
    // Shooting star
    const sp = (t / 7) % 1;
    if (sp < 0.12) {
      const p = sp / 0.12;
      const x = w * (0.1 + p * 0.5);
      const y = h * (0.08 + p * 0.18);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = lin(ctx, x - 80 * u, y - 30 * u, x, y, [
        [0, "rgba(255,255,255,0)"],
        [1, `rgba(255,255,255,${a2(1 - p)})`]
      ]);
      ctx.lineWidth = 2 * u;
      ctx.beginPath();
      ctx.moveTo(x - 80 * u, y - 30 * u);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.restore();
    }
    const frame = Math.floor(t * 2) % 2;
    for (const inv of d.invaders) {
      const x = ((inv.bx + t * inv.speed * cad) % 1.2) * w - w * 0.1;
      const y = inv.by * h + Math.sin(t * 0.8 + inv.ph) * inv.amp * u;
      const s = inv.sp[frame];
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, x + s.w / 2, y + s.h / 2, s.w * 1.2, inv.rgb, 0.22);
      ctx.restore();
      ctx.drawImage(s.cvs, Math.round(x), Math.round(y), s.w, s.h);
    }
    // Neon perspective floor grid
    const hz = d.hz;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hz + 1 * u, w, h - hz);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 1.4 * u;
    for (let i = -18; i <= 18; i += 1) {
      ctx.strokeStyle = `rgba(255,79,216,${a2(0.55 - Math.abs(i) * 0.015)})`;
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * w * 0.01, hz);
      ctx.lineTo(w / 2 + i * w * 0.09, h);
      ctx.stroke();
    }
    const flow = (t * 0.5 * cad) % 1;
    for (let k = 0; k < 10; k += 1) {
      const p = (k + flow) / 10;
      const y = hz + (h - hz) * Math.pow(p, 2.2);
      ctx.strokeStyle = `rgba(0,240,255,${a2(0.1 + p * 0.6)})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  },
  front(ctx, { w, h, u, d }) {
    const { b, ir } = d;
    const ring = new Path2D();
    ring.rect(0, 0, w, h);
    rrPath(ring, b, b, w - 2 * b, h - 2 * b, ir);
    ctx.save();
    ctx.fillStyle = lin(ctx, 0, 0, 0, h, [
      [0, "#2a2e40"],
      [0.5, "#151826"],
      [1, "#0a0c14"]
    ]);
    ctx.fill(ring, "evenodd");
    ctx.clip(ring, "evenodd");
    const stripes = ["#ff2a85", "#ff8a00", "#ffd400", "#00f0ff"];
    ctx.lineWidth = b * 0.18;
    for (let i = 0; i < 4; i += 1) {
      const off = i * b * 0.24;
      ctx.strokeStyle = stripes[i];
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(-b + off, h * 0.7);
      ctx.lineTo(b * 4 + off, h + b);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w - b * 4 - off, -b);
      ctx.lineTo(w + b - off, h * 0.3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fillRect(0, 0, w, b * 0.45);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, h - b * 0.4, w, b * 0.4);
    ctx.restore();

    rr(ctx, b, b, w - 2 * b, h - 2 * b, ir);
    ctx.strokeStyle = "#04050a";
    ctx.lineWidth = 3 * u;
    ctx.stroke();
    rr(ctx, b - 2.5 * u, b - 2.5 * u, w - 2 * b + 5 * u, h - 2 * b + 5 * u, ir + 2.5 * u);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1 * u;
    ctx.stroke();

    ctx.save();
    rr(ctx, b, b, w - 2 * b, h - 2 * b, ir);
    ctx.clip();
    ctx.fillStyle = rad(ctx, w / 2, h / 2, Math.min(w, h) * 0.38, Math.max(w, h) * 0.74, [
      [0, "rgba(0,0,0,0)"],
      [1, "rgba(0,0,0,0.55)"]
    ]);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = lin(ctx, 0, 0, w * 0.55, h * 0.65, [
      [0, "rgba(255,255,255,0.075)"],
      [0.5, "rgba(255,255,255,0.02)"],
      [0.51, "rgba(255,255,255,0)"],
      [1, "rgba(255,255,255,0)"]
    ]);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const br = b * 0.26;
    for (const [bx, by] of [
      [b / 2, b / 2],
      [w - b / 2, b / 2],
      [b / 2, h - b / 2],
      [w - b / 2, h - b / 2]
    ]) {
      ctx.fillStyle = rad(ctx, bx - br * 0.35, by - br * 0.35, 0, br * 1.2, [
        [0, "#f8fafc"],
        [0.5, "#94a3b8"],
        [1, "#334155"]
      ]);
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = Math.max(1, br * 0.22);
      ctx.beginPath();
      ctx.moveTo(bx - br * 0.6, by + br * 0.3);
      ctx.lineTo(bx + br * 0.6, by - br * 0.3);
      ctx.stroke();
    }
  },
  fx(ctx, { w, h, u, t, state, d }) {
    const { b, ir } = d;
    const urgent = state === "urgent";
    const a = 0.6 + 0.3 * Math.sin(t * (urgent ? 10 : 2.2));
    const col = urgent ? "255,42,133" : Math.sin(t * 0.25) > 0 ? "0,240,255" : "179,136,255";
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    rr(ctx, b + 5 * u, b + 5 * u, w - 2 * b - 10 * u, h - 2 * b - 10 * u, Math.max(2, ir - 4 * u));
    ctx.strokeStyle = `rgba(${col},${a2(a * 0.22)})`;
    ctx.lineWidth = 12 * u;
    ctx.stroke();
    ctx.strokeStyle = `rgba(${col},${a2(a * 0.5)})`;
    ctx.lineWidth = 4 * u;
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${a2(a * 0.7)})`;
    ctx.lineWidth = 1.2 * u;
    ctx.stroke();
    ctx.restore();
    const sy = ((t * 0.12) % 1) * h;
    ctx.fillStyle = lin(ctx, 0, sy - 50 * u, 0, sy + 50 * u, [
      [0, "rgba(255,255,255,0)"],
      [0.5, "rgba(255,255,255,0.035)"],
      [1, "rgba(255,255,255,0)"]
    ]);
    ctx.fillRect(b, sy - 50 * u, w - 2 * b, 100 * u);
  }
};

/* =========================================================================
   THEME 5: SAFARI - Emerald Canopy & Waterfall
   ========================================================================= */

const safari = {
  motes: { count: 34, color: "255,240,150", size: 1.3, rise: -0.004, wind: 0.006, glow: true },
  setup({ w, h, u, dpr }) {
    const hy = Math.round(h * 0.72);
    const wf = { x: w * 0.7, top: h * 0.2, bot: hy + 4 * u, w: Math.max(40 * u, w * 0.062) };
    const leafA = makeMonsteraSprite(Math.round(250 * u), dpr, "#3f9c4c", "#1f6b35", "#0c3a1c", 7);
    const leafB = makeMonsteraSprite(Math.round(190 * u), dpr, "#52b25c", "#2a7a3c", "#124622", 13);
    return { hy, wf, leafA, leafB };
  },
  back(ctx, { w, h, u, d }) {
    const { hy, wf } = d;
    const rng = makeRng(303);
    ctx.fillStyle = rad(ctx, w * 0.4, h * 0.26, 0, Math.max(w, h) * 0.8, [
      [0, "#f6ffd8"],
      [0.16, "#d3efaa"],
      [0.4, "#86c47c"],
      [0.72, "#2f6f4c"],
      [1, "#143a2a"]
    ]);
    ctx.fillRect(0, 0, w, h);

    // Three aerial-perspective jungle layers
    const layers = [
      { base: h * 0.46, amp: h * 0.07, r: [24, 44], col: "#9fcfa6", hi: "rgba(255,255,230,0.2)", trunk: "#8cbf98", haze: 0.18 },
      { base: h * 0.54, amp: h * 0.08, r: [32, 58], col: "#5f9f76", hi: "rgba(230,255,200,0.18)", trunk: "#4f8a64", haze: 0.1 },
      { base: h * 0.62, amp: h * 0.09, r: [40, 72], col: "#3a7955", hi: "rgba(200,255,170,0.15)", trunk: "#2e6546", haze: 0 }
    ];
    for (const L of layers) {
      ctx.fillStyle = L.trunk;
      for (let x = rng() * 80 * u; x < w; x += (60 + rng() * 120) * u) {
        ctx.fillRect(x, L.base - L.amp * 1.3, (3 + rng() * 5) * u, h);
      }
      const blobs = [];
      for (let x = -40 * u; x < w + 60 * u; ) {
        const r = (L.r[0] + rng() * (L.r[1] - L.r[0])) * u;
        blobs.push([x, L.base - rng() * L.amp, r]);
        x += r * 1.05;
      }
      ctx.fillStyle = L.col;
      ctx.beginPath();
      for (const [x, y, r] of blobs) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TAU);
      }
      ctx.fill();
      ctx.fillRect(0, L.base, w, h - L.base);
      ctx.fillStyle = L.hi;
      for (const [x, y, r] of blobs) {
        ctx.beginPath();
        ctx.arc(x - r * 0.12, y - r * 0.12, r * 0.82, Math.PI * 1.05, Math.PI * 1.75);
        ctx.arc(x, y, r * 0.98, Math.PI * 1.75, Math.PI * 1.05, true);
        ctx.closePath();
        ctx.fill();
      }
      if (L.haze) {
        ctx.fillStyle = `rgba(225,248,215,${L.haze})`;
        ctx.fillRect(0, L.base - L.amp * 1.4, w, h);
      }
    }

    // Mossy cliff behind the waterfall
    const x0 = w * 0.55;
    const x1 = w * 0.92;
    const topPts = [];
    for (let x = x0; x <= x1; x += 18 * u) {
      const k = (x - x0) / (x1 - x0);
      topPts.push([x, h * 0.18 + Math.sin(k * 7) * h * 0.012 + (rng() - 0.5) * 8 * u + (k < 0.08 ? h * 0.08 * (1 - k / 0.08) : 0)]);
    }
    const cliff = new Path2D();
    cliff.moveTo(x0 - 40 * u, hy);
    cliff.lineTo(x0 - 6 * u, h * 0.3);
    for (const [x, y] of topPts) cliff.lineTo(x, y);
    cliff.lineTo(w * 0.97, h * 0.28);
    cliff.lineTo(w + 2, h * 0.34);
    cliff.lineTo(w + 2, hy);
    cliff.closePath();
    ctx.fillStyle = lin(ctx, x0, 0, w, 0, [
      [0, "#3d4a43"],
      [0.4, "#5a685f"],
      [0.7, "#48554d"],
      [1, "#29322d"]
    ]);
    ctx.fill(cliff);
    ctx.save();
    ctx.clip(cliff);
    for (let y = h * 0.16; y < hy; ) {
      const rowH = (16 + rng() * 12) * u;
      for (let x = x0 - 50 * u; x < w; ) {
        const bw = (30 + rng() * 70) * u;
        ctx.fillStyle = rng() < 0.5 ? `rgba(0,0,0,${a2(0.08 + rng() * 0.15)})` : `rgba(255,255,240,${a2(0.03 + rng() * 0.06)})`;
        rr(ctx, x + 1 * u, y + 1 * u, bw - 2 * u, rowH - 2 * u, 4 * u);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,230,0.1)";
        ctx.fillRect(x + 3 * u, y + 1 * u, bw - 6 * u, 1.4 * u);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(x + 2 * u, y + rowH - 2.5 * u, bw - 4 * u, 1.5 * u);
        if (rng() < 0.33) {
          ctx.fillStyle = rng() < 0.5 ? "rgba(92,140,48,0.8)" : "rgba(125,175,62,0.65)";
          ctx.beginPath();
          ctx.ellipse(x + bw * 0.5, y + 2 * u, bw * 0.45, 4 * u, 0, 0, TAU);
          ctx.fill();
          for (let k = 0; k < 3; k += 1) ctx.fillRect(x + bw * (0.2 + rng() * 0.6), y + 2 * u, 1.6 * u, (6 + rng() * 14) * u);
        }
        x += bw;
      }
      y += rowH;
    }
    ctx.fillStyle = lin(ctx, wf.x - wf.w, 0, wf.x + wf.w, 0, [
      [0, "rgba(10,30,28,0)"],
      [0.5, "rgba(10,30,28,0.6)"],
      [1, "rgba(10,30,28,0)"]
    ]);
    ctx.fillRect(wf.x - wf.w, 0, wf.w * 2, hy);
    ctx.fillStyle = lin(ctx, 0, hy - h * 0.16, 0, hy, [
      [0, "rgba(5,20,15,0)"],
      [1, "rgba(5,20,15,0.5)"]
    ]);
    ctx.fillRect(0, hy - h * 0.16, w, h * 0.16);
    ctx.restore();
    // Bushes along the cliff top
    for (const [x, y] of topPts) {
      const r = (10 + rng() * 14) * u;
      ctx.fillStyle = "#2f6a3a";
      ctx.beginPath();
      ctx.arc(x, y + 2 * u, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(150,210,110,0.45)";
      ctx.beginPath();
      ctx.arc(x - r * 0.25, y - r * 0.2, r * 0.5, 0, TAU);
      ctx.fill();
    }
  },
  mid(ctx, { u, t, cad, d }) {
    const { wf } = d;
    const H = wf.bot - wf.top;
    const xL = (y) => wf.x - wf.w / 2 - ((y - wf.top) / H) * wf.w * 0.2;
    const xR = (y) => wf.x + wf.w / 2 + ((y - wf.top) / H) * wf.w * 0.2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(xL(wf.top), wf.top);
    ctx.quadraticCurveTo(wf.x, wf.top - 7 * u, xR(wf.top), wf.top);
    ctx.lineTo(xR(wf.bot), wf.bot);
    ctx.lineTo(xL(wf.bot), wf.bot);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, wf.top, 0, wf.bot, [
      [0, "rgba(225,248,255,0.96)"],
      [0.12, "rgba(160,215,235,0.86)"],
      [0.7, "rgba(140,205,230,0.84)"],
      [1, "rgba(240,252,255,0.96)"]
    ]);
    ctx.fill();
    ctx.clip();
    const cols = 16;
    for (let i = 0; i < cols; i += 1) {
      const fx = i / (cols - 1);
      const sp = 0.55 + hashRand(i * 7.1) * 0.5;
      for (let k = 0; k < 3; k += 1) {
        const p = (t * sp * 0.6 * cad + hashRand(i * 13 + k * 5)) % 1;
        const y = wf.top + p * (H + 80 * u) - 60 * u;
        const x = xL(y) + fx * (xR(y) - xL(y));
        const len = (40 + hashRand(i * 3 + k) * 70) * u;
        ctx.fillStyle = lin(ctx, 0, y, 0, y + len, [
          [0, "rgba(255,255,255,0)"],
          [0.5, `rgba(255,255,255,${a2(0.45 + hashRand(i + k) * 0.45)})`],
          [1, "rgba(255,255,255,0)"]
        ]);
        ctx.fillRect(x - 1.2 * u, y, (1.8 + hashRand(i * 5 + k) * 2.4) * u, len);
      }
    }
    for (let i = 0; i < 4; i += 1) {
      const p = (t * 0.25 * cad + i / 4) % 1;
      const y = wf.top + p * H;
      ctx.fillStyle = "rgba(80,150,180,0.18)";
      ctx.fillRect(xL(y), y, xR(y) - xL(y), 10 * u);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 2.5 * u;
    ctx.beginPath();
    ctx.moveTo(xL(wf.top), wf.top);
    ctx.quadraticCurveTo(wf.x, wf.top - 7 * u, xR(wf.top), wf.top);
    ctx.stroke();
  },
  front(ctx, { w, h, u, d }) {
    const { hy, wf } = d;
    const rng = makeRng(404);
    ctx.fillStyle = lin(ctx, 0, hy, 0, h, [
      [0, "#3aa69a"],
      [0.15, "#1f7d75"],
      [0.6, "#0f514c"],
      [1, "#083531"]
    ]);
    ctx.fillRect(0, hy, w, h - hy);
    ctx.fillStyle = "rgba(220,255,230,0.2)";
    ctx.fillRect(0, hy, w, 3 * u);
    ctx.fillStyle = lin(ctx, 0, hy, 0, hy + h * 0.16, [
      [0, "rgba(230,250,255,0.42)"],
      [1, "rgba(230,250,255,0)"]
    ]);
    ctx.fillRect(wf.x - wf.w * 0.75, hy, wf.w * 1.5, h * 0.16);

    // Left grassy bank
    const b0 = [0, hy - h * 0.05];
    const b1 = [w * 0.15, hy - h * 0.075];
    const b2 = [w * 0.3, hy - h * 0.02];
    const b3 = [w * 0.44, hy + h * 0.02];
    ctx.beginPath();
    ctx.moveTo(b0[0], b0[1]);
    ctx.bezierCurveTo(b1[0], b1[1], b2[0], b2[1], b3[0], b3[1]);
    ctx.bezierCurveTo(w * 0.36, hy + h * 0.12, w * 0.2, h * 0.92, 0, h * 0.95);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, hy - h * 0.08, 0, h, [
      [0, "#4a8a3e"],
      [0.3, "#2a5e2e"],
      [1, "#14361d"]
    ]);
    ctx.fill();
    ctx.lineCap = "round";
    for (let i = 0; i < 260; i += 1) {
      const s = rng();
      const is = 1 - s;
      const gx = is * is * is * b0[0] + 3 * is * is * s * b1[0] + 3 * is * s * s * b2[0] + s * s * s * b3[0];
      const gy = is * is * is * b0[1] + 3 * is * is * s * b1[1] + 3 * is * s * s * b2[1] + s * s * s * b3[1];
      const gh = (6 + rng() * 14) * u;
      ctx.strokeStyle = rng() < 0.5 ? "#5fa548" : "#2f6d31";
      ctx.lineWidth = (1 + rng()) * u;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 4 * u);
      ctx.quadraticCurveTo(gx + (rng() - 0.5) * 6 * u, gy - gh * 0.5, gx + (rng() - 0.5) * 10 * u, gy - gh);
      ctx.stroke();
    }

    for (const [bx, by, rx, ry] of [
      [wf.x - wf.w * 1.3, hy + 4 * u, 46 * u, 26 * u],
      [wf.x + wf.w * 1.25, hy + 2 * u, 58 * u, 30 * u],
      [wf.x + wf.w * 2.5, hy + 10 * u, 36 * u, 20 * u],
      [wf.x - wf.w * 2.7, hy + 14 * u, 30 * u, 16 * u],
      [w * 0.97, hy - 4 * u, 72 * u, 42 * u]
    ]) {
      drawBoulder(ctx, bx, by, rx, ry, u);
    }

    // Huge foreground tree trunk on the left
    const tw = Math.max(70 * u, w * 0.085);
    const tx0 = -w * 0.01;
    const trunk = new Path2D();
    trunk.moveTo(tx0, -10);
    trunk.lineTo(tx0 + tw, -10);
    trunk.bezierCurveTo(tx0 + tw * 0.9, h * 0.4, tx0 + tw * 0.95, h * 0.78, tx0 + tw * 1.6, h + 5);
    trunk.lineTo(tx0 - 10, h + 5);
    trunk.closePath();
    ctx.fillStyle = lin(ctx, tx0, 0, tx0 + tw * 1.2, 0, [
      [0, "#1a120b"],
      [0.45, "#4f3824"],
      [0.75, "#3a281a"],
      [1, "#1e150d"]
    ]);
    ctx.fill(trunk);
    ctx.save();
    ctx.clip(trunk);
    for (let i = 0; i < 22; i += 1) {
      const x = tx0 + rng() * tw * 1.1;
      ctx.strokeStyle = rng() < 0.6 ? "rgba(0,0,0,0.35)" : "rgba(255,220,170,0.09)";
      ctx.lineWidth = (1 + rng() * 2.5) * u;
      ctx.beginPath();
      ctx.moveTo(x, -10);
      for (let y = 0; y <= h; y += 40 * u) ctx.lineTo(x + Math.sin(y * 0.02 / u + i) * 4 * u + (y / h) * tw * 0.3, y);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i += 1) {
      ctx.fillStyle = "rgba(90,140,50,0.5)";
      ctx.beginPath();
      ctx.ellipse(tx0 + tw * (0.55 + rng() * 0.4), rng() * h, (8 + rng() * 14) * u, (14 + rng() * 26) * u, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Canopy overhang along the top edge
    const leafCols = ["#0c3620", "#124a29", "#1a6034", "#23753e", "#2f8a49"];
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < 170; i += 1) {
        const x = rng() * w;
        const depth = h * (0.05 + 0.07 * Math.pow(Math.sin((x / w) * Math.PI * 2.5 + 0.8), 2));
        const y = -10 * u + rng() * depth * (pass ? 1.15 : 0.8);
        const len = (pass ? 22 + rng() * 26 : 34 + rng() * 36) * u;
        const ang = Math.PI / 2 + (rng() - 0.5) * 2.2;
        ctx.fillStyle = leafCols[Math.min(4, Math.floor(rng() * 3) + pass * 2)];
        leafShape(ctx, x, y, len, len * 0.32, ang);
        ctx.fill();
        ctx.strokeStyle = "rgba(200,255,170,0.18)";
        ctx.lineWidth = 0.8 * u;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len * 0.9, y + Math.sin(ang) * len * 0.9);
        ctx.stroke();
      }
    }
  },
  fx(ctx, { w, h, u, t, cad, boost, d }) {
    const { hy, wf, leafA, leafB } = d;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 4; i += 1) {
      const x0 = w * (0.2 + i * 0.1);
      const breath = 0.6 + 0.4 * Math.sin(t * 0.5 + i * 1.7);
      ctx.fillStyle = lin(ctx, x0, 0, x0 + w * 0.25, h * 0.9, [
        [0, `rgba(255,245,180,${a2(0.11 * boost * breath)})`],
        [1, "rgba(255,245,180,0)"]
      ]);
      const bw = (30 + i * 14) * u;
      poly(ctx, [
        [x0, 0],
        [x0 + bw, 0],
        [x0 + bw * 2.4 + w * 0.22, h * 0.9],
        [x0 + w * 0.22, h * 0.9]
      ]);
      ctx.fill();
    }
    for (let m = 0; m < 9; m += 1) {
      const p = (t * 0.22 * cad + m / 9) % 1;
      const mx = wf.x + Math.sin(t * 0.7 + m * 2.3) * wf.w * 0.9;
      const my = hy + 6 * u - p * 64 * u;
      glow(ctx, mx, my, (24 + p * 52) * u, "240,255,250", 0.22 * (1 - p));
    }
    ctx.restore();

    ctx.lineWidth = 1.4 * u;
    for (let k = 0; k < 4; k += 1) {
      const p = (t * 0.4 + k / 4) % 1;
      ctx.strokeStyle = `rgba(230,255,250,${a2(0.42 * (1 - p))})`;
      ctx.beginPath();
      ctx.ellipse(wf.x, hy + 10 * u, wf.w * (0.6 + p * 1.8), (5 + p * 14) * u, 0, 0, Math.PI);
      ctx.stroke();
    }
    for (let i = 0; i < 18; i += 1) {
      const sy = hy + 10 * u + hashRand(i * 5) * (h - hy) * 0.8;
      const depth = 0.5 + (sy - hy) / (h - hy);
      const sx = (hashRand(i * 3) * w + t * 12 * u * (0.5 + hashRand(i))) % w;
      ctx.fillStyle = `rgba(220,255,245,${a2(0.14 + 0.14 * Math.sin(t * 2 + i))})`;
      ctx.fillRect(sx, sy, (10 + hashRand(i * 7) * 30) * u * depth, 1.4 * u);
    }

    // Hanging vines
    for (let i = 0; i < 6; i += 1) {
      const vx = w * (0.14 + i * 0.15 + hashRand(i) * 0.04);
      const len = h * (0.16 + hashRand(i * 9) * 0.2);
      const sway = Math.sin(t * 0.9 + i * 1.3) * 12 * u;
      ctx.strokeStyle = "#1d4a24";
      ctx.lineWidth = 2.2 * u;
      ctx.beginPath();
      ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + sway * 0.4, len * 0.5, vx + sway, len);
      ctx.stroke();
      ctx.fillStyle = "#2c7a3a";
      for (let k = 1; k <= 7; k += 1) {
        const s = k / 7.5;
        const px = vx + 0.8 * s * (1 - s) * sway + s * s * sway;
        const py = s * len;
        leafShape(ctx, px, py, 14 * u, 5 * u, k % 2 ? 0.7 : Math.PI - 0.7);
        ctx.fill();
      }
    }

    // Foreground ferns and swaying monstera leaves
    ctx.fillStyle = "#1c5229";
    for (const [fx0, ang, len] of [
      [w * 0.02, -1.1, h * 0.3],
      [w * 0.08, -0.7, h * 0.26],
      [w * 0.98, -2.05, h * 0.3],
      [w * 0.92, -2.4, h * 0.25]
    ]) {
      drawFrond(ctx, fx0, h + 6 * u, ang + Math.sin(t * 1.1 + fx0) * 0.03, len, 0.5, u, "rgba(170,235,130,0.3)");
    }
    const drawLeaf = (sp, x, y, ang, scale) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.strokeStyle = "#173f1f";
      ctx.lineWidth = 5 * u * scale;
      ctx.beginPath();
      ctx.moveTo(0, -sp.h * scale * 0.05);
      ctx.lineTo(0, 400 * u);
      ctx.stroke();
      ctx.drawImage(sp.cvs, (-sp.w * scale) / 2, -sp.h * scale * 0.97, sp.w * scale, sp.h * scale);
      ctx.restore();
    };
    const sw = (k) => Math.sin(t * 0.9 + k) * 0.04;
    drawLeaf(leafA, w * 0.045, h * 1.0, 0.55 + sw(1), 1);
    drawLeaf(leafB, w * 0.13, h + 24 * u, 0.12 + sw(2), 1);
    drawLeaf(leafA, w * 0.955, h * 1.0, -0.6 + sw(3), 1);
    drawLeaf(leafB, w * 0.875, h + 30 * u, -0.18 + sw(4), 1);
  }
};

/* =========================================================================
   THEME 6: SPACE - Orbital Command Bridge
   ========================================================================= */

const space = {
  motes: null,
  setup({ w, h, u }) {
    const R = Math.max(w, h) * 0.62;
    const win = [
      [w * 0.07, h * 0.1],
      [w * 0.93, h * 0.1],
      [w * 0.985, h * 0.26],
      [w * 0.985, h * 0.74],
      [w * 0.93, h * 0.84],
      [w * 0.07, h * 0.84],
      [w * 0.015, h * 0.74],
      [w * 0.015, h * 0.26]
    ];
    const screens = Array.from({ length: 5 }, (_, i) => ({
      x: w * (0.1 + i * 0.172),
      y: h * 0.885,
      w: w * 0.12,
      h: Math.max(26 * u, h * 0.07)
    }));
    const twinkles = Array.from({ length: 26 }, (_, i) => ({
      x: hashRand(i * 7 + 2) * w,
      y: h * (0.12 + hashRand(i * 7 + 5) * 0.4),
      ph: hashRand(i * 3) * TAU
    }));
    return { planet: { x: w * 0.64, y: h * 0.5 + R, r: R }, win, screens, twinkles };
  },
  back(ctx, { w, h, u, d }) {
    const rng = makeRng(909);
    ctx.fillStyle = lin(ctx, 0, 0, 0, h, [
      [0, "#010208"],
      [1, "#050b1f"]
    ]);
    ctx.fillRect(0, 0, w, h);

    // Milky way band
    const gauss = () => (rng() + rng() + rng() - 1.5) / 1.5;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const nb = ["120,90,200", "80,120,220", "200,110,180", "90,160,220"];
    for (let i = 0; i < 90; i += 1) {
      const s = rng();
      glow(ctx, s * w, h * 0.85 - s * h * 0.8 + gauss() * h * 0.12, (40 + rng() * 90) * u, nb[i % 4], 0.035);
    }
    ctx.restore();
    for (let i = 0; i < 26; i += 1) {
      const s = rng();
      glow(ctx, s * w, h * 0.85 - s * h * 0.8 + gauss() * h * 0.03, (20 + rng() * 40) * u, "0,0,8", 0.3);
    }
    for (let i = 0; i < 900; i += 1) {
      const s = rng();
      ctx.fillStyle = `rgba(230,235,255,${a2(0.25 + rng() * 0.6)})`;
      const sz = (0.6 + rng() * 0.7) * u;
      ctx.fillRect(s * w, h * 0.85 - s * h * 0.8 + gauss() * h * 0.14, sz, sz);
    }
    const temps = ["255,255,255", "200,220,255", "255,240,210", "255,210,180"];
    for (let i = 0; i < 260; i += 1) {
      const sz = (0.8 + rng() * 1.4) * u;
      ctx.fillStyle = `rgba(${temps[i % 4]},${a2(0.35 + rng() * 0.6)})`;
      ctx.beginPath();
      ctx.arc(rng() * w, rng() * h, sz * 0.6, 0, TAU);
      ctx.fill();
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 14; i += 1) {
      const x = rng() * w;
      const y = rng() * h * 0.6;
      glow(ctx, x, y, 9 * u, temps[i % 4], 0.8);
      ctx.fillStyle = `rgba(${temps[i % 4]},0.55)`;
      ctx.fillRect(x - 12 * u, y - 0.4 * u, 24 * u, 0.8 * u);
      ctx.fillRect(x - 0.4 * u, y - 12 * u, 0.8 * u, 24 * u);
    }
    ctx.restore();

    // Moon
    const mx = w * 0.17;
    const my = h * 0.24;
    const mr = Math.min(w, h) * 0.045;
    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, TAU);
    ctx.clip();
    ctx.fillStyle = rad(ctx, mx - mr * 0.3, my - mr * 0.3, 0, mr * 1.2, [
      [0, "#e7e5e4"],
      [1, "#78716c"]
    ]);
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    for (let i = 0; i < 9; i += 1) {
      const cx = mx + (rng() - 0.5) * mr * 1.6;
      const cy = my + (rng() - 0.5) * mr * 1.6;
      const cr = mr * (0.08 + rng() * 0.16);
      ctx.fillStyle = "rgba(60,55,50,0.35)";
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 0.8 * u;
      ctx.beginPath();
      ctx.arc(cx, cy, cr, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    }
    ctx.fillStyle = rad(ctx, mx - mr * 0.45, my - mr * 0.45, mr * 0.4, mr * 1.9, [
      [0, "rgba(0,0,10,0)"],
      [1, "rgba(0,0,10,0.85)"]
    ]);
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    ctx.restore();

    // Planet
    const { x: cx, y: cy, r: R } = d.planet;
    const visTop = cy - R;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.clip();
    ctx.fillStyle = rad(ctx, cx - R * 0.3, visTop + R * 0.1, R * 0.05, R * 1.1, [
      [0, "#4fa3e0"],
      [0.35, "#1f5fa8"],
      [0.7, "#0b2a5c"],
      [1, "#04112a"]
    ]);
    ctx.fillRect(cx - R, visTop, R * 2, h - visTop + 10);
    for (let i = 0; i < 22; i += 1) {
      const bx = cx + (rng() - 0.5) * R * 1.5;
      const by = visTop + rng() * h * 0.45;
      const fore = Math.min(1, 0.25 + (by - visTop) / (h * 0.4));
      ctx.fillStyle = rng() < 0.6 ? "rgba(70,115,62,0.85)" : "rgba(145,125,82,0.75)";
      for (let k = 0; k < 6; k += 1) {
        ctx.beginPath();
        ctx.ellipse(bx + (rng() - 0.5) * 120 * u, by + (rng() - 0.5) * 30 * u * fore, (30 + rng() * 70) * u, (10 + rng() * 24) * u * fore, 0, 0, TAU);
        ctx.fill();
      }
    }
    for (let i = 0; i < 70; i += 1) {
      const bx = cx + (rng() - 0.5) * R * 1.6;
      const by = visTop + rng() * h * 0.45;
      const fore = Math.min(1, 0.25 + (by - visTop) / (h * 0.4));
      ctx.fillStyle = `rgba(255,255,255,${a2(0.12 + rng() * 0.25)})`;
      ctx.beginPath();
      ctx.ellipse(bx, by, (40 + rng() * 120) * u, (3 + rng() * 9) * u * fore, (rng() - 0.5) * 0.15, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = lin(ctx, cx - R * 0.35, visTop, cx + R * 0.55, visTop + R * 0.35, [
      [0, "rgba(0,0,15,0)"],
      [0.5, "rgba(0,0,15,0.3)"],
      [1, "rgba(0,0,15,0.88)"]
    ]);
    ctx.fillRect(cx - R, visTop, R * 2, h - visTop + 10);
    for (let i = 0; i < 260; i += 1) {
      const x = cx + R * (0.2 + rng() * 0.7);
      const y = visTop + rng() * h * 0.45;
      ctx.fillStyle = `rgba(255,200,120,${a2(0.3 + rng() * 0.5)})`;
      ctx.fillRect(x, y, 1.2 * u, 1.2 * u);
    }
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = rad(ctx, cx, cy, R * 0.985, R * 1.07, [
      [0, "rgba(120,200,255,0)"],
      [0.22, "rgba(120,200,255,0.55)"],
      [1, "rgba(80,160,255,0)"]
    ]);
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.07, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(210,240,255,0.75)";
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.arc(cx, cy, R, Math.PI * 1.22, Math.PI * 1.62);
    ctx.stroke();
    ctx.restore();
  },
  mid(ctx, { w, h, u, t, cad, d }) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const s of d.twinkles) {
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.6 + s.ph));
      glow(ctx, s.x, s.y, 5 * u, "220,235,255", tw * 0.7);
    }
    ctx.restore();
    // Drifting satellite
    const p = (t / 90) % 1;
    const sx = -w * 0.1 + p * w * 1.2;
    const sy = h * 0.22 + Math.sin(p * Math.PI) * h * 0.06;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(t * 0.05);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-6 * u, -4 * u, 12 * u, 8 * u);
    ctx.fillStyle = "#1e3a8a";
    ctx.fillRect(-28 * u, -3 * u, 18 * u, 6 * u);
    ctx.fillRect(10 * u, -3 * u, 18 * u, 6 * u);
    ctx.strokeStyle = "rgba(147,197,253,0.6)";
    ctx.lineWidth = 0.6 * u;
    for (let k = 1; k < 4; k += 1) {
      ctx.beginPath();
      ctx.moveTo(-28 * u + k * 4.5 * u, -3 * u);
      ctx.lineTo(-28 * u + k * 4.5 * u, 3 * u);
      ctx.moveTo(10 * u + k * 4.5 * u, -3 * u);
      ctx.lineTo(10 * u + k * 4.5 * u, 3 * u);
      ctx.stroke();
    }
    ctx.fillStyle = Math.sin(t * 4) > 0.6 ? "#ef4444" : "#7f1d1d";
    ctx.fillRect(-1 * u, -7 * u, 2 * u, 2 * u);
    ctx.restore();
    const sp = (t / 11 + 0.3) % 1;
    if (sp < 0.08) {
      const q = sp / 0.08;
      const x = w * (0.75 - q * 0.4);
      const y = h * (0.12 + q * 0.14);
      ctx.strokeStyle = `rgba(255,255,255,${a2((1 - q) * 0.9)})`;
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 70 * u, y - 24 * u);
      ctx.stroke();
    }
  },
  front(ctx, { w, h, u, d }) {
    const W = d.win;
    const frame = new Path2D();
    frame.rect(0, 0, w, h);
    frame.moveTo(W[0][0], W[0][1]);
    for (let i = 1; i < W.length; i += 1) frame.lineTo(W[i][0], W[i][1]);
    frame.closePath();
    ctx.save();
    ctx.fillStyle = lin(ctx, 0, 0, 0, h, [
      [0, "#3a4456"],
      [0.12, "#1c2230"],
      [0.85, "#151a26"],
      [1, "#0b0e16"]
    ]);
    ctx.fill(frame, "evenodd");
    ctx.clip(frame, "evenodd");
    const rng = makeRng(919);
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 1.2 * u;
    for (let x = 0; x < w; x += 120 * u) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h * 0.1);
      ctx.moveTo(x + 60 * u, h * 0.84);
      ctx.lineTo(x + 60 * u, h);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    for (let x = 1.5 * u; x < w; x += 120 * u) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h * 0.1);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(180,220,255,0.55)";
    rr(ctx, w * 0.2, h * 0.035, w * 0.6, 5 * u, 2.5 * u);
    ctx.fill();
    ctx.restore();

    // Window bevel: dark inner edge + cyan glow line + rivets
    ctx.save();
    poly(ctx, W);
    ctx.strokeStyle = "#05070c";
    ctx.lineWidth = 7 * u;
    ctx.stroke();
    ctx.strokeStyle = "rgba(56,189,248,0.45)";
    ctx.lineWidth = 1.5 * u;
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < W.length; i += 1) {
      const [ax, ay] = W[i];
      const [bx, by] = W[(i + 1) % W.length];
      const len = Math.hypot(bx - ax, by - ay);
      const nx = (by - ay) / len;
      const ny = -(bx - ax) / len;
      for (let s = 20 * u; s < len - 10 * u; s += 44 * u) {
        const px = ax + ((bx - ax) * s) / len - nx * 12 * u;
        const py = ay + ((by - ay) * s) / len - ny * 12 * u;
        ctx.fillStyle = rad(ctx, px - 0.6 * u, py - 0.6 * u, 0, 2.6 * u, [
          [0, "#cbd5e1"],
          [1, "#334155"]
        ]);
        ctx.beginPath();
        ctx.arc(px, py, 2.2 * u, 0, TAU);
        ctx.fill();
      }
    }

    // Vertical struts
    for (const sx of [w * 0.34, w * 0.66]) {
      const sw = 16 * u;
      ctx.fillStyle = lin(ctx, sx - sw / 2, 0, sx + sw / 2, 0, [
        [0, "#0e121b"],
        [0.3, "#4a5568"],
        [0.55, "#64748b"],
        [1, "#111723"]
      ]);
      ctx.fillRect(sx - sw / 2, h * 0.1, sw, h * 0.74);
      ctx.fillStyle = "rgba(56,189,248,0.35)";
      ctx.fillRect(sx - 0.5 * u, h * 0.12, 1 * u, h * 0.7);
    }

    // Holographic grid on the glass
    ctx.save();
    poly(ctx, W);
    ctx.clip();
    ctx.strokeStyle = "rgba(56,189,248,0.06)";
    ctx.lineWidth = 1 * u;
    for (let x = 0; x < w; x += 64 * u) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 64 * u) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.fillStyle = lin(ctx, 0, 0, w * 0.6, h, [
      [0, "rgba(255,255,255,0.05)"],
      [0.35, "rgba(255,255,255,0)"],
      [1, "rgba(255,255,255,0)"]
    ]);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Console deck
    ctx.fillStyle = lin(ctx, 0, h * 0.86, 0, h, [
      [0, "#334155"],
      [0.08, "#1e2736"],
      [1, "#0b0f18"]
    ]);
    poly(ctx, [
      [0, h * 0.875],
      [w, h * 0.875],
      [w, h],
      [0, h]
    ]);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(0, h * 0.875, w, 1 * u);
    for (const s of d.screens) {
      rr(ctx, s.x - 3 * u, s.y - 3 * u, s.w + 6 * u, s.h + 6 * u, 5 * u);
      ctx.fillStyle = "#0a0e16";
      ctx.fill();
      rr(ctx, s.x, s.y, s.w, s.h, 3 * u);
      ctx.fillStyle = "#031420";
      ctx.fill();
      ctx.strokeStyle = "rgba(56,189,248,0.6)";
      ctx.lineWidth = 1 * u;
      ctx.stroke();
    }
    for (let i = 0; i < 40; i += 1) {
      const bx = rng() * w;
      const by = h * (0.965 + rng() * 0.02);
      ctx.fillStyle = ["#ef4444", "#22c55e", "#eab308", "#38bdf8"][i % 4];
      ctx.globalAlpha = 0.4;
      rr(ctx, bx, by, 8 * u, 4 * u, 1 * u);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  fx(ctx, { w, h, u, t, cad, d }) {
    for (const [i, s] of d.screens.entries()) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(s.x, s.y, s.w, s.h);
      ctx.clip();
      if (i % 2 === 0) {
        ctx.strokeStyle = i === 2 ? "#facc15" : "#22d3ee";
        ctx.lineWidth = 1.4 * u;
        ctx.beginPath();
        for (let x = 0; x <= s.w; x += 3 * u) {
          const y = s.y + s.h / 2 + Math.sin(x * 0.08 / u + t * 3 * cad + i) * s.h * 0.28 * Math.sin(x * 0.015 / u + t);
          if (x === 0) ctx.moveTo(s.x + x, y);
          else ctx.lineTo(s.x + x, y);
        }
        ctx.stroke();
      } else {
        const n = 10;
        for (let k = 0; k < n; k += 1) {
          const v = 0.2 + 0.8 * Math.abs(Math.sin(t * 1.7 * cad + k * 0.9 + i));
          ctx.fillStyle = k % 3 === 0 ? "#818cf8" : "#38bdf8";
          const bw = s.w / n;
          ctx.fillRect(s.x + k * bw + 1 * u, s.y + s.h * (1 - v * 0.85), bw - 2 * u, s.h * v * 0.85);
        }
      }
      ctx.restore();
    }
    const cols = ["#38bdf8", "#818cf8", "#22d3ee", "#facc15"];
    const step = Math.floor(t * 5 * cad);
    for (let x = 20 * u, i = 0; x < w - 20 * u; x += 30 * u, i += 1) {
      const idx = (i + step) % cols.length;
      ctx.fillStyle = cols[idx];
      ctx.globalAlpha = idx === 0 ? 0.95 : 0.25;
      ctx.fillRect(x, h * 0.875 + 4 * u, 16 * u, 3 * u);
    }
    ctx.globalAlpha = 1;
    const p = (t / 6) % 1;
    ctx.save();
    poly(ctx, d.win);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    const sy = h * 0.1 + p * h * 0.74;
    ctx.fillStyle = lin(ctx, 0, sy - 30 * u, 0, sy + 4 * u, [
      [0, "rgba(56,189,248,0)"],
      [1, "rgba(56,189,248,0.12)"]
    ]);
    ctx.fillRect(0, sy - 30 * u, w, 34 * u);
    ctx.fillStyle = "rgba(125,211,252,0.3)";
    ctx.fillRect(0, sy + 3 * u, w, 1 * u);
    ctx.restore();
  }
};

/* =========================================================================
   THEME 7: GAMESHOW - Prime-Time TV Studio
   ========================================================================= */

function renderCurtainCanvas(cw, ch, mirror) {
  const W = Math.max(2, Math.round(cw));
  const H = Math.max(2, Math.round(ch));
  const cvs = document.createElement("canvas");
  cvs.width = W;
  cvs.height = H;
  const c = cvs.getContext("2d");
  const img = c.createImageData(W, H);
  const data = img.data;
  const pleats = 7;
  const tieY = H * 0.6;
  const tieS = H * 0.15;
  for (let y = 0; y < H; y += 1) {
    const g = Math.exp(-Math.pow((y - tieY) / tieS, 2));
    const edge = W * (1 - 0.46 * g);
    let vs = 0.6 + 0.4 * Math.min(1, y / (H * 0.22));
    if (y > H * 0.86) vs *= 1 - 0.3 * ((y - H * 0.86) / (H * 0.14));
    for (let x = 0; x < W; x += 1) {
      const xx = mirror ? W - 1 - x : x;
      const i = (y * W + x) * 4;
      if (xx > edge + 1) {
        data[i + 3] = 0;
        continue;
      }
      const uu = xx / edge;
      const ph = uu * pleats * TAU;
      let s = 0.5 + 0.5 * Math.sin(ph);
      s = Math.pow(s, 1.5) * 0.86 + 0.14 * (0.5 + 0.5 * Math.sin(ph * 2.7 + y * 0.004));
      let l = (0.22 + 0.78 * s) * vs * (1 - 0.3 * g * (1 - s));
      if (edge - xx < 5) l *= 0.55 + 0.09 * (edge - xx);
      const spec = s > 0.9 ? (s - 0.9) * 10 : 0;
      const n = (hashRand(x * 0.37 + y * 1.13) - 0.5) * 8;
      data[i] = Math.min(255, 38 + 196 * l + spec * 40 + n);
      data[i + 1] = Math.min(255, 4 + 28 * l + spec * 30 + n * 0.4);
      data[i + 2] = Math.min(255, 12 + 44 * l + spec * 36 + n * 0.5);
      data[i + 3] = xx > edge ? Math.round((1 - (xx - edge)) * 255) : 255;
    }
  }
  c.putImageData(img, 0, 0);
  return { cvs, tieY, edgeAtTie: W * 0.54 };
}

const gameshow = {
  motes: { count: 26, color: "255,225,150", size: 1.2, rise: 0.003, wind: 0.002, glow: true },
  setup({ w, h, u }) {
    const floorY = Math.round(h * 0.72);
    const ring = { x: w / 2, y: h * 0.4, r: Math.min(w * 0.3, h * 0.3) };
    const riser = { x: w / 2, y: floorY + (h - floorY) * 0.42, rx: w * 0.34, ry: (h - floorY) * 0.24 };
    const pars = [0.2, 0.35, 0.5, 0.65, 0.8].map((f) => w * f);
    return { floorY, ring, riser, pars, trussY: h * 0.05 };
  },
  back(ctx, { w, h, u, d }) {
    const { floorY, ring, riser } = d;
    ctx.fillStyle = lin(ctx, 0, 0, 0, floorY, [
      [0, "#0b0820"],
      [1, "#05040f"]
    ]);
    ctx.fillRect(0, 0, w, floorY);
    ctx.save();
    ctx.translate(ring.x, ring.y);
    const n = 28;
    const big = Math.max(w, h) * 1.2;
    for (let i = 0; i < n; i += 1) {
      const a0 = (i * TAU) / n;
      const a1 = ((i + 1) * TAU) / n;
      ctx.fillStyle = i % 2 ? "rgba(45,70,180,0.6)" : "rgba(18,28,90,0.6)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, big, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = rad(ctx, ring.x, ring.y, ring.r * 0.6, Math.max(w, h) * 0.75, [
      [0, "rgba(5,4,15,0)"],
      [1, "rgba(5,4,15,0.92)"]
    ]);
    ctx.fillRect(0, 0, w, floorY);
    ctx.fillStyle = rad(ctx, ring.x, ring.y - ring.r * 0.3, 0, ring.r, [
      [0, "#2c4fc9"],
      [0.6, "#16288a"],
      [1, "#0b1446"]
    ]);
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = lin(ctx, 0, ring.y - ring.r, 0, ring.y + ring.r, [
      [0, "#fef3c7"],
      [0.3, "#f59e0b"],
      [0.55, "#92400e"],
      [0.8, "#fbbf24"],
      [1, "#78350f"]
    ]);
    ctx.lineWidth = 20 * u;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,250,220,0.5)";
    ctx.lineWidth = 1.5 * u;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r + 10 * u, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.strokeStyle = "rgba(60,25,0,0.7)";
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r - 10 * u, 0, TAU);
    ctx.stroke();

    // Lighting truss + par cans
    const ty = d.trussY;
    ctx.strokeStyle = lin(ctx, 0, ty, 0, ty + 24 * u, [
      [0, "#e2e8f0"],
      [1, "#475569"]
    ]);
    ctx.lineWidth = 4 * u;
    ctx.beginPath();
    ctx.moveTo(0, ty);
    ctx.lineTo(w, ty);
    ctx.moveTo(0, ty + 22 * u);
    ctx.lineTo(w, ty + 22 * u);
    ctx.stroke();
    ctx.lineWidth = 1.6 * u;
    ctx.strokeStyle = "#94a3b8";
    ctx.beginPath();
    for (let x = 0, k = 0; x < w; x += 22 * u, k += 1) {
      ctx.moveTo(x, k % 2 ? ty : ty + 22 * u);
      ctx.lineTo(x + 22 * u, k % 2 ? ty + 22 * u : ty);
    }
    ctx.stroke();
    for (const px of d.pars) {
      ctx.fillStyle = "#111827";
      rr(ctx, px - 10 * u, ty + 24 * u, 20 * u, 28 * u, 4 * u);
      ctx.fill();
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.ellipse(px, ty + 52 * u, 8 * u, 3.5 * u, 0, 0, TAU);
      ctx.fill();
    }

    // Glossy stage floor + reflections
    ctx.fillStyle = lin(ctx, 0, floorY, 0, h, [
      [0, "#120d26"],
      [1, "#020106"]
    ]);
    ctx.fillRect(0, floorY, w, h - floorY);
    for (const [x0, x1, c] of [
      [0, w * 0.18, "200,30,50"],
      [w * 0.82, w, "200,30,50"]
    ]) {
      ctx.fillStyle = lin(ctx, 0, floorY, 0, floorY + h * 0.22, [
        [0, `rgba(${c},0.3)`],
        [1, `rgba(${c},0)`]
      ]);
      ctx.fillRect(x0, floorY, x1 - x0, h * 0.22);
    }
    ctx.save();
    ctx.translate(ring.x, floorY + 6 * u);
    ctx.scale(1, 0.25);
    glow(ctx, 0, 0, ring.r * 1.2, "60,90,220", 0.3);
    glow(ctx, 0, 0, ring.r * 0.9, "251,191,36", 0.12);
    ctx.restore();
    ctx.fillStyle = "rgba(251,191,36,0.55)";
    ctx.fillRect(0, floorY, w, 2 * u);

    // Circular riser
    ctx.fillStyle = "#0a0f2a";
    ctx.beginPath();
    ctx.ellipse(riser.x, riser.y + 14 * u, riser.rx, riser.ry, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(riser.x - riser.rx, riser.y, riser.rx * 2, 14 * u);
    ctx.fillStyle = rad(ctx, riser.x, riser.y - riser.ry * 0.4, 0, riser.rx, [
      [0, "#2b3a8f"],
      [1, "#0a1030"]
    ]);
    ctx.beginPath();
    ctx.ellipse(riser.x, riser.y, riser.rx, riser.ry, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1 * u;
    for (let k = 1; k < 4; k += 1) {
      ctx.beginPath();
      ctx.ellipse(riser.x, riser.y, riser.rx * (k / 4), riser.ry * (k / 4), 0, 0, TAU);
      ctx.stroke();
    }
    ctx.strokeStyle = lin(ctx, riser.x - riser.rx, 0, riser.x + riser.rx, 0, [
      [0, "#92400e"],
      [0.5, "#fde68a"],
      [1, "#92400e"]
    ]);
    ctx.lineWidth = 4 * u;
    ctx.beginPath();
    ctx.ellipse(riser.x, riser.y, riser.rx, riser.ry, 0, 0, TAU);
    ctx.stroke();
  },
  mid(ctx, { u, t, cad, state, d }) {
    const { ring, riser } = d;
    const n = 48;
    const step = Math.floor(t * 9 * cad);
    const party = state === "reveal" || state === "podium";
    ctx.save();
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      const x = ring.x + Math.cos(a) * ring.r;
      const y = ring.y + Math.sin(a) * ring.r;
      const lit = party ? (i + step) % 2 === 0 : (i + step) % 4 === 0 || (n - i + step) % 12 === 0;
      if (lit) {
        ctx.globalCompositeOperation = "lighter";
        glow(ctx, x, y, 14 * u, "255,220,140", 0.7);
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "#fffbeb";
      } else {
        ctx.fillStyle = "#7c3a0a";
      }
      ctx.beginPath();
      ctx.arc(x, y, 4.2 * u, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.arc(x - 1.2 * u, y - 1.2 * u, 1.2 * u, 0, TAU);
      ctx.fill();
    }
    const m = 34;
    for (let i = 0; i < m; i += 1) {
      const a = (i / (m - 1)) * Math.PI;
      const x = riser.x + Math.cos(a) * riser.rx * 0.98;
      const y = riser.y + 8 * u + Math.sin(a) * riser.ry;
      const lit = (i + step) % 5 === 0;
      ctx.fillStyle = lit ? "#67e8f9" : "rgba(56,189,248,0.25)";
      ctx.fillRect(x - 2.5 * u, y - 1.2 * u, 5 * u, 2.4 * u);
    }
    ctx.restore();
  },
  front(ctx, { w, h, u, d }) {
    const { floorY } = d;
    const cw = w * 0.18;
    const ch = floorY + 14 * u;
    ctx.fillStyle = lin(ctx, cw, 0, cw + 40 * u, 0, [
      [0, "rgba(0,0,0,0.5)"],
      [1, "rgba(0,0,0,0)"]
    ]);
    ctx.fillRect(cw * 0.5, 0, cw * 0.5 + 40 * u, ch);
    ctx.fillStyle = lin(ctx, w - cw, 0, w - cw - 40 * u, 0, [
      [0, "rgba(0,0,0,0.5)"],
      [1, "rgba(0,0,0,0)"]
    ]);
    ctx.fillRect(w - cw - 40 * u, 0, cw * 0.5 + 40 * u, ch);
    const L = renderCurtainCanvas(cw, ch, false);
    const Rt = renderCurtainCanvas(cw, ch, true);
    ctx.drawImage(L.cvs, 0, 0, cw, ch);
    ctx.drawImage(Rt.cvs, w - cw, 0, cw, ch);

    // Gold tie-back ropes + tassels
    for (const side of [-1, 1]) {
      const ex = side < 0 ? cw * 0.54 : w - cw * 0.54;
      const x0 = side < 0 ? 0 : w;
      const ty = L.tieY;
      ctx.strokeStyle = lin(ctx, 0, ty - 6 * u, 0, ty + 6 * u, [
        [0, "#fef3c7"],
        [0.5, "#d97706"],
        [1, "#78350f"]
      ]);
      ctx.lineWidth = 7 * u;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x0, ty - 10 * u);
      ctx.quadraticCurveTo((x0 + ex) / 2, ty + 18 * u, ex, ty);
      ctx.stroke();
      ctx.fillStyle = "#d97706";
      ctx.beginPath();
      ctx.ellipse(ex, ty + 12 * u, 7 * u, 10 * u, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 1.2 * u;
      for (let k = -3; k <= 3; k += 1) {
        ctx.beginPath();
        ctx.moveTo(ex + k * 1.8 * u, ty + 18 * u);
        ctx.lineTo(ex + k * 2.4 * u, ty + 40 * u);
        ctx.stroke();
      }
    }

    // Swagged valance with gold fringe
    const vh = h * 0.11;
    ctx.fillStyle = lin(ctx, 0, 0, 0, vh * 0.5, [
      [0, "#2a0308"],
      [1, "#6e0c18"]
    ]);
    ctx.fillRect(0, 0, w, vh * 0.45);
    const n = Math.max(4, Math.round(w / (260 * u)));
    const sw = w / n;
    for (let i = 0; i < n; i += 1) {
      const x0 = i * sw;
      ctx.beginPath();
      ctx.moveTo(x0, vh * 0.3);
      ctx.quadraticCurveTo(x0 + sw / 2, vh * 1.3, x0 + sw, vh * 0.3);
      ctx.lineTo(x0 + sw, 0);
      ctx.lineTo(x0, 0);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, 0, 0, vh * 0.85, [
        [0, "#4a0610"],
        [0.55, "#b4182c"],
        [1, "#5a0812"]
      ]);
      ctx.fill();
      for (let k = 1; k <= 3; k += 1) {
        ctx.strokeStyle = k % 2 ? "rgba(0,0,0,0.35)" : "rgba(255,150,160,0.2)";
        ctx.lineWidth = 2 * u;
        ctx.beginPath();
        ctx.moveTo(x0 + 6 * u, vh * (0.3 - k * 0.06));
        ctx.quadraticCurveTo(x0 + sw / 2, vh * (1.3 - k * 0.22), x0 + sw - 6 * u, vh * (0.3 - k * 0.06));
        ctx.stroke();
      }
      ctx.strokeStyle = "#d4a017";
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.moveTo(x0, vh * 0.3);
      ctx.quadraticCurveTo(x0 + sw / 2, vh * 1.3, x0 + sw, vh * 0.3);
      ctx.stroke();
      ctx.strokeStyle = "rgba(251,191,36,0.9)";
      ctx.lineWidth = 1 * u;
      for (let s = 0; s <= 1; s += 0.02) {
        const is = 1 - s;
        const fx = is * is * x0 + 2 * is * s * (x0 + sw / 2) + s * s * (x0 + sw);
        const fy = is * is * vh * 0.3 + 2 * is * s * vh * 1.3 + s * s * vh * 0.3;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy + 8 * u);
        ctx.stroke();
      }
    }
    for (let i = 0; i <= n; i += 1) {
      const x = i * sw;
      ctx.fillStyle = lin(ctx, x - 14 * u, 0, x + 14 * u, 0, [
        [0, "#4a0610"],
        [0.5, "#a3172a"],
        [1, "#4a0610"]
      ]);
      poly(ctx, [
        [x - 14 * u, 0],
        [x + 14 * u, 0],
        [x + 10 * u, vh * 1.05],
        [x, vh * 0.9],
        [x - 10 * u, vh * 1.05]
      ]);
      ctx.fill();
      ctx.strokeStyle = "#d4a017";
      ctx.lineWidth = 1.5 * u;
      ctx.stroke();
    }

    // Audience silhouettes
    const rng = makeRng(707);
    for (let row = 0; row < 2; row += 1) {
      const by = h + (row ? 4 : 18) * u;
      for (let x = (row ? 20 : 0) * u; x < w + 30 * u; x += (38 + rng() * 8) * u) {
        const r = (15 + rng() * 6) * u;
        const hx = x + (rng() - 0.5) * 6 * u;
        const hy = by - r * (row ? 2.4 : 1.9) - rng() * 4 * u;
        ctx.fillStyle = row ? "#05030a" : "#0a0612";
        ctx.beginPath();
        ctx.ellipse(hx, by, r * 1.6, r * 1.1, 0, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(hx, hy, r, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,200,130,0.18)";
        ctx.lineWidth = 1.2 * u;
        ctx.beginPath();
        ctx.arc(hx, hy, r, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }
  },
  fx(ctx, { w, h, u, t, cad, boost, d }) {
    const { riser, ring } = d;
    const lights = [
      { x: d.pars[0], c: "255,245,220", sp: 0.7, ph: 0 },
      { x: d.pars[2], c: "255,120,220", sp: 0.5, ph: 2 },
      { x: d.pars[4], c: "120,220,255", sp: 0.62, ph: 4 }
    ];
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const L of lights) {
      const sy = d.trussY + 52 * u;
      const tx = riser.x + Math.sin(t * L.sp * cad + L.ph) * riser.rx * 0.9;
      const ty = riser.y + Math.cos(t * L.sp * 0.8 * cad + L.ph) * riser.ry * 0.5;
      const spread = riser.rx * 0.34;
      ctx.fillStyle = lin(ctx, L.x, sy, tx, ty, [
        [0, `rgba(${L.c},${a2(0.26 * boost)})`],
        [0.75, `rgba(${L.c},${a2(0.07 * boost)})`],
        [1, `rgba(${L.c},0)`]
      ]);
      poly(ctx, [
        [L.x - 7 * u, sy],
        [L.x + 7 * u, sy],
        [tx + spread, ty],
        [tx - spread, ty]
      ]);
      ctx.fill();
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(1, riser.ry / riser.rx);
      glow(ctx, 0, 0, spread * 1.15, L.c, 0.26 * boost);
      ctx.restore();
      glow(ctx, L.x, sy, 22 * u, L.c, 0.7);
    }
    for (let i = 0; i < 7; i += 1) {
      const a = hashRand(i * 9 + Math.floor(t * 0.7 + i * 0.3)) * TAU;
      const tw = Math.max(0, Math.sin(t * 2.6 + i * 1.7));
      if (tw < 0.2) continue;
      const x = ring.x + Math.cos(a) * ring.r;
      const y = ring.y + Math.sin(a) * ring.r;
      ctx.fillStyle = `rgba(255,250,220,${a2(tw)})`;
      ctx.fillRect(x - 9 * u * tw, y - 0.6 * u, 18 * u * tw, 1.2 * u);
      ctx.fillRect(x - 0.6 * u, y - 9 * u * tw, 1.2 * u, 18 * u * tw);
    }
    ctx.restore();
  }
};

/* =========================================================================
   THEME 8: CLASSROOM - Artisan Slate & Oak Studio
   ========================================================================= */

const classroom = {
  motes: { count: 30, color: "255,250,230", size: 1.1, rise: -0.002, wind: 0.005, glow: false },
  setup({ w, h, u }) {
    const f = Math.max(18 * u, Math.min(w, h) * 0.032);
    return { f, trayH: f * 0.75 };
  },
  back(ctx, { w, h, u, d }) {
    const rng = makeRng(1001);
    ctx.fillStyle = rad(ctx, w * 0.45, h * 0.42, 0, Math.max(w, h) * 0.75, [
      [0, "#304539"],
      [0.55, "#24352d"],
      [1, "#17221d"]
    ]);
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i += 1) {
      ctx.fillStyle = rng() < 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.05)";
      ctx.fillRect(rng() * w, rng() * h, 1 * u, 1 * u);
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 18; i += 1) {
      const cx = rng() * w;
      const cy = rng() * h;
      const r = (60 + rng() * 160) * u;
      const a0 = rng() * TAU;
      ctx.strokeStyle = `rgba(255,255,255,${a2(0.02 + rng() * 0.025)})`;
      ctx.lineWidth = (30 + rng() * 60) * u;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a0 + 1.4 + rng() * 1.8);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i += 1) {
      const y = rng() * h;
      const x = rng() * w * 0.6;
      const len = (200 + rng() * 400) * u;
      ctx.strokeStyle = `rgba(255,255,255,${a2(0.018 + rng() * 0.02)})`;
      ctx.lineWidth = (20 + rng() * 30) * u;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + len * 0.3, y - 14 * u, x + len * 0.7, y + 14 * u, x + len, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.045)";
    ctx.lineWidth = 1 * u;
    for (let y = h * 0.2; y < h * 0.85; y += 56 * u) {
      ctx.beginPath();
      ctx.moveTo(d.f + 24 * u, y);
      ctx.lineTo(w - d.f - 24 * u, y);
      ctx.stroke();
    }
    const font = (px) => `${Math.round(px * u)}px "Chalkboard SE", "Segoe Print", "Comic Sans MS", cursive`;
    const ghosts = ["3 x 7 = 21", "ran  ate  swam  flew", "Spelling Test", "12 + 9 = 21", "happy - happier - happiest", "a, e, i, o, u", "Homework p. 42", "1/2 + 1/4 = 3/4"];
    ctx.textBaseline = "middle";
    for (let i = 0; i < ghosts.length; i += 1) {
      ctx.save();
      ctx.translate(w * (0.08 + rng() * 0.7), h * (0.15 + rng() * 0.7));
      ctx.rotate((rng() - 0.5) * 0.08);
      ctx.font = font(24 + rng() * 14);
      ctx.fillStyle = `rgba(255,255,255,${a2(0.045 + rng() * 0.035)})`;
      ctx.fillText(ghosts[i], 0, 0);
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.085)";
    ctx.lineWidth = 2.5 * u;
    const sx = w * 0.11;
    const sy = h * 0.2;
    ctx.beginPath();
    ctx.arc(sx, sy, 22 * u, 0, TAU);
    ctx.stroke();
    for (let k = 0; k < 10; k += 1) {
      const a = (k / 10) * TAU;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * 30 * u, sy + Math.sin(a) * 30 * u);
      ctx.lineTo(sx + Math.cos(a) * 42 * u, sy + Math.sin(a) * 42 * u);
      ctx.stroke();
    }
    const stx = w * 0.88;
    const sty = h * 0.22;
    ctx.beginPath();
    for (let k = 0; k <= 10; k += 1) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 ? 14 * u : 34 * u;
      const px = stx + Math.cos(a) * r;
      const py = sty + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.font = font(30);
    ctx.textAlign = "right";
    for (let k = 0; k < 3; k += 1) {
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillText("Good luck, class!", w - d.f - 36 * u + (rng() - 0.5) * 1.5 * u, h - d.f - d.trayH - 40 * u + (rng() - 0.5) * 1.5 * u);
    }
    ctx.textAlign = "left";
    ctx.fillStyle = lin(ctx, 0, h - d.f - d.trayH - 70 * u, 0, h - d.f - d.trayH, [
      [0, "rgba(255,255,255,0)"],
      [1, "rgba(255,255,255,0.07)"]
    ]);
    ctx.fillRect(0, h - d.f - d.trayH - 70 * u, w, 70 * u);
  },
  front(ctx, { w, h, u, d }) {
    const { f, trayH } = d;
    const rng = makeRng(1101);
    ctx.fillStyle = lin(ctx, 0, f, 0, f + 16 * u, [
      [0, "rgba(0,0,0,0.5)"],
      [1, "rgba(0,0,0,0)"]
    ]);
    ctx.fillRect(f, f, w - 2 * f, 16 * u);
    ctx.fillStyle = lin(ctx, f, 0, f + 14 * u, 0, [
      [0, "rgba(0,0,0,0.4)"],
      [1, "rgba(0,0,0,0)"]
    ]);
    ctx.fillRect(f, f, 14 * u, h - 2 * f);
    ctx.fillStyle = lin(ctx, w - f, 0, w - f - 10 * u, 0, [
      [0, "rgba(0,0,0,0.3)"],
      [1, "rgba(0,0,0,0)"]
    ]);
    ctx.fillRect(w - f - 10 * u, f, 10 * u, h - 2 * f);

    const sides = [
      { pts: [[0, 0], [w, 0], [w - f, f], [f, f]], horiz: true, a: 0, b: f },
      { pts: [[0, h], [w, h], [w - f, h - f], [f, h - f]], horiz: true, a: h, b: h - f },
      { pts: [[0, 0], [f, f], [f, h - f], [0, h]], horiz: false, a: 0, b: f },
      { pts: [[w, 0], [w - f, f], [w - f, h - f], [w, h]], horiz: false, a: w, b: w - f }
    ];
    for (const s of sides) {
      poly(ctx, s.pts);
      ctx.fillStyle = s.horiz
        ? lin(ctx, 0, s.a, 0, s.b, [
            [0, "#8a5420"],
            [0.35, "#d99a4a"],
            [0.7, "#b9772f"],
            [1, "#7a4618"]
          ])
        : lin(ctx, s.a, 0, s.b, 0, [
            [0, "#8a5420"],
            [0.35, "#d99a4a"],
            [0.7, "#b9772f"],
            [1, "#7a4618"]
          ]);
      ctx.fill();
      ctx.save();
      poly(ctx, s.pts);
      ctx.clip();
      for (let k = 0; k < 26; k += 1) {
        const off = rng() * f;
        const amp = (0.6 + rng() * 1.8) * u;
        const fr = (0.004 + rng() * 0.01) / u;
        const ph = rng() * TAU;
        ctx.strokeStyle = `rgba(90,50,15,${a2(0.18 + rng() * 0.3)})`;
        ctx.lineWidth = (0.5 + rng() * 1.1) * u;
        ctx.beginPath();
        const L = s.horiz ? w : h;
        for (let p = 0; p <= L; p += 12 * u) {
          const q = Math.sin(p * fr + ph) * amp;
          const x = s.horiz ? p : Math.min(s.a, s.b) + off + q;
          const y = s.horiz ? Math.min(s.a, s.b) + off + q : p;
          if (p === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let k = 0; k < 2; k += 1) {
        const p = rng() * (s.horiz ? w : h);
        const o = Math.min(s.a, s.b) + f * (0.3 + rng() * 0.4);
        const kx = s.horiz ? p : o;
        const ky = s.horiz ? o : p;
        for (let r = 1; r <= 3; r += 1) {
          ctx.strokeStyle = "rgba(80,40,10,0.35)";
          ctx.lineWidth = 0.8 * u;
          ctx.beginPath();
          ctx.ellipse(kx, ky, (s.horiz ? 6 : 2.5) * r * u, (s.horiz ? 2.5 : 6) * r * u, 0, 0, TAU);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.strokeStyle = "rgba(255,230,180,0.4)";
    ctx.lineWidth = 1.2 * u;
    ctx.strokeRect(0.6 * u, 0.6 * u, w - 1.2 * u, h - 1.2 * u);
    ctx.strokeStyle = "rgba(40,20,5,0.7)";
    ctx.lineWidth = 2 * u;
    ctx.strokeRect(f, f, w - 2 * f, h - 2 * f);
    ctx.strokeStyle = "rgba(40,20,5,0.4)";
    ctx.lineWidth = 1 * u;
    for (const [ax, ay, bx, by] of [
      [0, 0, f, f],
      [w, 0, w - f, f],
      [0, h, f, h - f],
      [w, h, w - f, h - f]
    ]) {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    // Chalk tray
    const ty = h - f - trayH;
    ctx.fillStyle = lin(ctx, 0, ty - 10 * u, 0, ty, [
      [0, "rgba(0,0,0,0)"],
      [1, "rgba(0,0,0,0.45)"]
    ]);
    ctx.fillRect(f, ty - 10 * u, w - 2 * f, 10 * u);
    ctx.fillStyle = lin(ctx, 0, ty, 0, ty + trayH, [
      [0, "#f0b866"],
      [0.25, "#c98a3d"],
      [1, "#7a4618"]
    ]);
    ctx.fillRect(f, ty, w - 2 * f, trayH);
    ctx.fillStyle = "rgba(255,240,210,0.5)";
    ctx.fillRect(f, ty, w - 2 * f, 1.2 * u);
    for (let i = 0; i < 160; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${a2(0.1 + rng() * 0.3)})`;
      ctx.fillRect(f + rng() * (w - 2 * f), ty + rng() * trayH * 0.4, 1.2 * u, 1 * u);
    }
    const sticks = [
      ["#f8fafc", "#cbd5e1", 0.22, 46],
      ["#fef08a", "#eab308", 0.27, 38],
      ["#fbcfe8", "#ec4899", 0.31, 30],
      ["#bfdbfe", "#3b82f6", 0.35, 44]
    ];
    const sh = Math.min(9 * u, trayH * 0.5);
    for (const [c1, c2, fx, len] of sticks) {
      const sx = w * fx;
      const sy = ty - sh + 2 * u;
      ctx.fillStyle = lin(ctx, 0, sy, 0, sy + sh, [
        [0, c1],
        [1, c2]
      ]);
      rr(ctx, sx, sy, len * u, sh, sh / 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.fillRect(sx + 3 * u, sy + 1.2 * u, len * u - 6 * u, 1.2 * u);
    }
    const ex = w * 0.68;
    const eh = Math.min(22 * u, trayH * 1.2);
    ctx.fillStyle = lin(ctx, 0, ty - eh, 0, ty - eh * 0.45, [
      [0, "#a16207"],
      [1, "#713f12"]
    ]);
    rr(ctx, ex, ty - eh, 96 * u, eh * 0.55, 3 * u);
    ctx.fill();
    ctx.fillStyle = "#6b7280";
    ctx.fillRect(ex + 2 * u, ty - eh * 0.45, 92 * u, eh * 0.45);
    for (let i = 0; i < 70; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${a2(0.1 + rng() * 0.35)})`;
      ctx.fillRect(ex + 2 * u + rng() * 92 * u, ty - eh * 0.45 + rng() * eh * 0.45, 1.2 * u, 1.2 * u);
    }

    // Brass corner brackets
    const L = f * 2.6;
    const T = f * 0.92;
    for (const [cx, cy, sx, sy] of [
      [0, 0, 1, 1],
      [w, 0, -1, 1],
      [0, h, 1, -1],
      [w, h, -1, -1]
    ]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      poly(ctx, [
        [0, 0],
        [L, 0],
        [L, T * 0.55],
        [T, T],
        [T * 0.55, L],
        [0, L]
      ]);
      ctx.fillStyle = lin(ctx, 0, 0, L, L, [
        [0, "#fef3c7"],
        [0.35, "#f59e0b"],
        [0.75, "#b45309"],
        [1, "#78350f"]
      ]);
      ctx.fill();
      ctx.strokeStyle = "rgba(70,30,0,0.6)";
      ctx.lineWidth = 1 * u;
      ctx.stroke();
      for (const [bx, by] of [
        [T * 0.45, T * 0.45],
        [L * 0.78, T * 0.3],
        [T * 0.3, L * 0.78]
      ]) {
        ctx.fillStyle = rad(ctx, bx - 0.8 * u, by - 0.8 * u, 0, 3.5 * u, [
          [0, "#fffbeb"],
          [1, "#92400e"]
        ]);
        ctx.beginPath();
        ctx.arc(bx, by, 3 * u, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 0.8 * u;
        ctx.beginPath();
        ctx.moveTo(bx - 2 * u, by);
        ctx.lineTo(bx + 2 * u, by);
        ctx.stroke();
      }
      ctx.restore();
    }
  },
  fx(ctx, { w, h, u, t, boost }) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const breath = 0.75 + 0.25 * Math.sin(t * 0.35);
    for (let i = 0; i < 3; i += 1) {
      const x0 = -w * 0.05 + i * w * 0.09;
      const bw = w * 0.065;
      ctx.fillStyle = lin(ctx, x0, 0, x0 + w * 0.5, h, [
        [0, `rgba(255,248,215,${a2(0.1 * boost * breath)})`],
        [1, "rgba(255,248,215,0)"]
      ]);
      poly(ctx, [
        [x0, 0],
        [x0 + bw, 0],
        [x0 + bw + w * 0.5, h],
        [x0 + w * 0.5, h]
      ]);
      ctx.fill();
    }
    ctx.restore();
  }
};

const THEMES = { stadium, synthwave, castle, arcade, safari, space, gameshow, classroom };

const BURST_PALETTES = {
  stadium: ["#fde047", "#38bdf8", "#4ade80", "#ffffff"],
  synthwave: ["#f43f5e", "#22d3ee", "#fde047", "#e879f9"],
  castle: ["#fbbf24", "#f97316", "#fde047", "#ef4444"],
  arcade: ["#00f0ff", "#ff2a85", "#fde047", "#4ade80"],
  safari: ["#fde047", "#84cc16", "#34d399", "#fb923c"],
  space: ["#38bdf8", "#a78bfa", "#e0f2fe", "#fde047"],
  gameshow: ["#fde047", "#fbbf24", "#fb7185", "#e5e7eb"],
  classroom: ["#fef08a", "#86efac", "#93c5fd", "#fdba74"]
};

/* =========================================================================
   Engine
   ========================================================================= */

export function mountLiveThemeBackdrop(canvas, getVisualState) {
  if (!canvas) {
    const noop = () => {};
    noop.destroy = noop;
    noop.triggerBurst = noop;
    return noop;
  }

  const ctx = canvas.getContext("2d");
  const backBuf = document.createElement("canvas");
  const backCtx = backBuf.getContext("2d");
  const frontBuf = document.createElement("canvas");
  const frontCtx = frontBuf.getContext("2d");

  let grainPattern = null;
  let rafId = 0;
  let running = true;
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let unit = 1;
  let cachedKey = "";
  let lastTs = 0;
  let theme = THEMES.stadium;
  let themeData = {};
  let hasFront = false;
  let warned = false;

  const motes = Array.from({ length: 40 }, (_, i) => ({
    x: hashRand(i * 13 + 1),
    y: hashRand(i * 13 + 2),
    r: 0.7 + hashRand(i * 13 + 3) * 1.8,
    vx: (hashRand(i * 13 + 4) - 0.5) * 0.02,
    vy: (hashRand(i * 13 + 5) - 0.5) * 0.02,
    ph: hashRand(i * 13 + 6) * TAU
  }));
  const bursts = [];

  function resolveState() {
    const raw = typeof getVisualState === "function" ? getVisualState() : getVisualState;
    if (raw && typeof raw === "object") {
      return { themeId: String(raw.themeId || "stadium"), sceneState: String(raw.sceneState || "lobby") };
    }
    return { themeId: String(raw || "stadium"), sceneState: "lobby" };
  }

  function triggerBurst(kind = "reveal") {
    if (!cssW || !cssH) return;
    const { themeId } = resolveState();
    const cols = BURST_PALETTES[themeId] || BURST_PALETTES.stadium;
    const count = kind === "podium" ? 70 : 42;
    for (let i = 0; i < count; i += 1) {
      const fromLeft = i % 2 === 0;
      const ox = kind === "podium" ? cssW * (0.2 + Math.random() * 0.6) : fromLeft ? cssW * 0.14 : cssW * 0.86;
      const oy = kind === "podium" ? cssH * 0.35 : cssH * 0.62;
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const spd = 140 + Math.random() * 260;
      bursts.push({
        x: ox,
        y: oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        spin: Math.random() * TAU,
        vSpin: (Math.random() - 0.5) * 9,
        life: 1,
        decay: 0.42 + Math.random() * 0.35,
        color: cols[i % cols.length]
      });
    }
    if (bursts.length > 160) bursts.splice(0, bursts.length - 160);
  }

  function safeCall(fn, c, env) {
    try {
      c.save();
      fn(c, env);
    } catch (err) {
      if (!warned) {
        warned = true;
        console.warn("[live-themes] render error", err);
      }
    } finally {
      c.restore();
    }
  }

  function ensureBuffers(themeId) {
    const nextDpr = clampDpr();
    const w = Math.max(320, Math.floor(window.innerWidth));
    const h = Math.max(240, Math.floor(window.innerHeight));
    const key = `${w}x${h}@${nextDpr}:${themeId}`;
    if (key === cachedKey) return;
    cachedKey = key;
    dpr = nextDpr;
    cssW = w;
    cssH = h;
    unit = Math.max(0.55, Math.min(w, h) / 800);
    theme = THEMES[themeId] || THEMES.stadium;
    hasFront = typeof theme.front === "function";

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    backBuf.width = Math.round(w * dpr);
    backBuf.height = Math.round(h * dpr);
    frontBuf.width = hasFront ? Math.round(w * dpr) : 1;
    frontBuf.height = hasFront ? Math.round(h * dpr) : 1;

    const env = { w, h, u: unit, dpr, d: {} };
    try {
      themeData = theme.setup ? theme.setup(env) || {} : {};
    } catch (err) {
      themeData = {};
      console.warn("[live-themes] setup error", err);
    }
    env.d = themeData;

    backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    backCtx.imageSmoothingEnabled = true;
    backCtx.clearRect(0, 0, w, h);
    safeCall(theme.back, backCtx, env);

    if (hasFront) {
      frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frontCtx.imageSmoothingEnabled = true;
      frontCtx.clearRect(0, 0, w, h);
      safeCall(theme.front, frontCtx, env);
    }
    grainPattern = buildGrainPattern(ctx, themeId);
  }

  function onResize() {
    cachedKey = "";
  }

  function onVisibility() {
    if (!running) return;
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else if (!rafId) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(drawFrame);
    }
  }

  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisibility);

  function drawCommon(env) {
    const { w, h, u, t, dt, cad, state } = env;
    const m = theme.motes;
    if (m) {
      ctx.save();
      if (m.glow) ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < Math.min(m.count, motes.length); i += 1) {
        const p = motes[i];
        p.x = (((p.x + (p.vx + m.wind) * dt * cad) % 1) + 1) % 1;
        p.y = (((p.y + (p.vy * 0.5 + m.rise) * dt * cad) % 1) + 1) % 1;
        const px = p.x * w + Math.sin(t * 0.9 + p.ph) * 10 * u;
        const py = p.y * h + Math.cos(t * 0.7 + p.ph) * 6 * u;
        const tw = 0.45 + 0.55 * Math.sin(t * 2 + p.ph * 3);
        const r = p.r * m.size * u;
        if (m.glow) {
          glow(ctx, px, py, r * 4, m.color, 0.35 * tw);
        }
        ctx.fillStyle = `rgba(${m.color},${a2(0.55 * tw)})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    for (let i = bursts.length - 1; i >= 0; i -= 1) {
      const b = bursts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 320 * dt;
      b.vx *= 0.985;
      b.spin += b.vSpin * dt;
      b.life -= b.decay * dt;
      if (b.life <= 0 || b.y > h + 30) {
        bursts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, b.life));
      ctx.translate(b.x, b.y);
      ctx.rotate(b.spin * 0.35);
      const flip = Math.cos(b.spin);
      ctx.fillStyle = b.color;
      const tw = Math.max(1.5, Math.abs(flip) * b.w);
      ctx.fillRect(-tw / 2, -b.h / 2, tw, b.h);
      if (flip > 0.7) {
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(-tw / 2, -b.h / 2, tw, b.h * 0.35);
      }
      ctx.restore();
    }

    if (state === "question" || state === "urgent") {
      ctx.fillStyle = rad(ctx, w / 2, h / 2, Math.min(w, h) * 0.3, Math.max(w, h) * 0.75, [
        [0, "rgba(0,0,0,0)"],
        [1, "rgba(2,6,23,0.4)"]
      ]);
      ctx.fillRect(0, 0, w, h);
    }
    if (state === "urgent") {
      const pulseA = 0.16 + 0.16 * Math.sin(t * 9);
      ctx.strokeStyle = `rgba(239,68,68,${a2(pulseA)})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, w, h);
    }
    if (grainPattern) {
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function drawFrame(ts) {
    if (!running) return;
    if (document.hidden) {
      rafId = 0;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) * 0.001) : 0.016;
    lastTs = ts;
    const t = ts * 0.001;
    const { themeId, sceneState } = resolveState();
    if (document.body) {
      if (document.body.getAttribute("data-live-theme") !== themeId) document.body.setAttribute("data-live-theme", themeId);
      if (document.body.getAttribute("data-live-scene") !== sceneState) document.body.setAttribute("data-live-scene", sceneState);
    }
    ensureBuffers(themeId);

    const cad = sceneState === "urgent" ? 1.85 : sceneState === "reveal" || sceneState === "podium" ? 1.35 : 1;
    const boost = sceneState === "reveal" || sceneState === "podium" ? 1.45 : sceneState === "urgent" ? 1.2 : 1;
    const env = { w: cssW, h: cssH, u: unit, t, dt, cad, boost, state: sceneState, d: themeData };

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(backBuf, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (theme.mid) safeCall(theme.mid, ctx, env);
    if (hasFront) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(frontBuf, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (theme.fx) safeCall(theme.fx, ctx, env);
    safeCall(() => drawCommon(env), ctx, env);

    rafId = requestAnimationFrame(drawFrame);
  }

  lastTs = performance.now();
  if (!document.hidden) rafId = requestAnimationFrame(drawFrame);

  const cleanup = () => {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
  };
  cleanup.destroy = cleanup;
  cleanup.triggerBurst = triggerBurst;
  return cleanup;
}

export const __LIVE_THEMES_FOR_TEST = THEMES;
