// Procedural 2.5D Sticky Notes, Card Formats, Fasteners, Cassette Tape Animation & Canvas Icons
// 12+ tactile physical paper/card formats, 2.5D Post-Reveal card flip, animated Compact Cassette player,
// Target Vocab badges, Peer Proofreading Slips, Mastery Seal crest, 3-Sticker Gold Foil Dot Votes,
// and 100% vector-free Canvas icons (including the Add Picture SLR camera glyph).
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

export const NOTE_FORMAT_CATALOG = Object.freeze([
  { id: "classic_sticky", label: "Classic Sticky", defaultW: 262, defaultH: 238 },
  { id: "ruled_index", label: "Ruled Index Card", defaultW: 276, defaultH: 226 },
  { id: "polaroid_frame", label: "Instant Polaroid", defaultW: 260, defaultH: 304 },
  { id: "torn_notebook", label: "Torn Notebook Memo", defaultW: 264, defaultH: 248 },
  { id: "kraft_tag", label: "Kraft Parcel Tag", defaultW: 254, defaultH: 252 },
  { id: "chalk_slate", label: "Chalkboard Slate", defaultW: 268, defaultH: 236 },
  { id: "blueprint_spec", label: "Blueprint Spec Card", defaultW: 274, defaultH: 234 },
  { id: "speech_bubble", label: "Speech Bubble", defaultW: 270, defaultH: 248 },
  { id: "holo_vip", label: "Holographic VIP", defaultW: 274, defaultH: 244 },
  { id: "neon_acrylic", label: "Neon Glow Acrylic", defaultW: 270, defaultH: 240 },
  { id: "ribbon_banner", label: "Ribbon Banner Header", defaultW: 416, defaultH: 142 },
  { id: "botanical_leaf", label: "Botanical Parchment", defaultW: 266, defaultH: 246 }
]);

export const FASTENER_CATALOG = Object.freeze([
  { id: "pin_ruby", label: "Ruby Pin", kind: "pin", color: "#ef4444", hi: "#fecaca", dark: "#991b1b" },
  { id: "pin_brass", label: "Brass Pin", kind: "pin", color: "#f59e0b", hi: "#fef3c7", dark: "#92400e" },
  { id: "pin_emerald", label: "Emerald Pin", kind: "pin", color: "#10b981", hi: "#d1fae5", dark: "#065f46" },
  { id: "pin_cobalt", label: "Cobalt Pin", kind: "pin", color: "#3b82f6", hi: "#dbeafe", dark: "#1e3a8a" },
  { id: "tape_striped", label: "Striped Washi", kind: "tape", color: "#38bdf8" },
  { id: "tape_dots", label: "Polka Washi", kind: "tape", color: "#f472b6" },
  { id: "tape_kraft", label: "Kraft Tape", kind: "tape", color: "#c28e5c" },
  { id: "paperclip", label: "Paperclip", kind: "clip", color: "#cbd5e1" }
]);

export const CARD_COLOR_SWATCHES = Object.freeze([
  { hex: "#fff9c4", label: "Canary" },
  { hex: "#fce7f3", label: "Blossom" },
  { hex: "#e0f2fe", label: "Sky" },
  { hex: "#dcfce7", label: "Mint" },
  { hex: "#ede9fe", label: "Lavender" },
  { hex: "#ffedd5", label: "Apricot" }
]);

export const REACTION_STAMPS = Object.freeze([
  { id: "star", label: "Gold Star", color: "#f59e0b" },
  { id: "applause", label: "Applause", color: "#0ea5e9" },
  { id: "lightbulb", label: "Bright Idea", color: "#eab308" },
  { id: "heart", label: "Kind Heart", color: "#f43f5e" }
]);

const FORMAT_MAP = new Map(NOTE_FORMAT_CATALOG.map((f) => [f.id, f]));
const FASTENER_MAP = new Map(FASTENER_CATALOG.map((f) => [f.id, f]));
const _imageCache = new Map();
let _measureCtx = null;

function getMeasureContext() {
  if (_measureCtx) return _measureCtx;
  if (typeof document === "undefined") return null;
  try {
    const c = document.createElement("canvas");
    _measureCtx = c.getContext("2d");
  } catch {
    _measureCtx = null;
  }
  return _measureCtx;
}

export function getCachedNoteImage(url, onLoadCallback) {
  if (!url) return null;
  let entry = _imageCache.get(url);
  if (entry) return entry.loaded ? entry.img : null;
  if (typeof Image === "undefined") return null;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.referrerPolicy = "no-referrer";
  entry = { img, loaded: false, failed: false };
  _imageCache.set(url, entry);

  img.onload = () => {
    entry.loaded = true;
    if (typeof onLoadCallback === "function") onLoadCallback();
  };
  img.onerror = () => {
    entry.failed = true;
  };
  img.src = url;
  return null;
}

// Strict author tag formatter: [display name] · [class number] or Mr Tai · Staff
export function formatAuthorPlate(post) {
  if (post?.sealed) return "Sealed Note";
  if (typeof post?.author_tag === "string" && post.author_tag.trim()) {
    return post.author_tag.trim();
  }
  const name = String(post?.author_display_name || "").trim() || "Student";
  const role = String(post?.author_role || "").trim().toLowerCase();
  const cls = String(post?.author_class || "").trim().toLowerCase();
  if (role === "admin" || role === "teacher" || cls === "staff") {
    return `${name} \u00b7 Staff`;
  }
  const num = Number(post?.author_class_number);
  if (Number.isInteger(num) && num > 0) {
    return `${name} \u00b7 ${num}`;
  }
  return name;
}

export function getNoteDimensions(post, widthMult = 1) {
  const hasImg = Boolean(post?.image_thumb_url || post?.image_url);
  const hasAudio = Boolean(post?.audio_url) || post?.media_type === "voice";
  const fmtId =
    hasImg && (!post?.note_format || post.note_format === "classic_sticky") && post?.media_type !== "sketch"
      ? "polaroid_frame"
      : post?.note_format || "classic_sticky";
  const meta = FORMAT_MAP.get(fmtId) || FORMAT_MAP.get("classic_sticky");
  const w = Math.round(meta.defaultW * widthMult);

  // Keep sealed / face-down cards at a neat compact height for the wax seal
  if (post?.sealed || (post?.face_down && !post?.isOwn)) {
    const sealedH = fmtId === "ribbon_banner" ? 132 : fmtId === "polaroid_frame" ? 260 : 186;
    return { formatId: meta.id, w, h: sealedH };
  }

  let topH = 36;
  let textMaxLines = fmtId === "ribbon_banner" ? 2 : 6;
  if (fmtId === "polaroid_frame") {
    topH = 190;
    textMaxLines = 3;
  } else if (hasImg && fmtId !== "ribbon_banner") {
    topH = 144;
    textMaxLines = 3;
  } else if (fmtId === "kraft_tag") {
    topH = 48;
  } else if (fmtId === "ribbon_banner") {
    topH = 30;
  }

  let titleH = 0;
  if (post?.title_text && fmtId !== "ribbon_banner") {
    titleH = 18;
    textMaxLines = Math.max(2, textMaxLines - 1);
  }

  const padX = fmtId === "ruled_index" ? 34 : fmtId === "torn_notebook" ? 30 : 18;
  const fontSize = fmtId === "ribbon_banner" ? 18 : fmtId === "polaroid_frame" ? 13 : 14;
  const fontWeight = fmtId === "ribbon_banner" ? "800" : "600";
  const lineH = fontSize * 1.35;
  const maxTextW = Math.max(80, w - padX - 18);

  let lineCount = 0;
  const rawBody = String(post?.body_text || "").trim();
  if (rawBody) {
    const mctx = getMeasureContext();
    if (mctx) {
      mctx.font = `${fontWeight} ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      lineCount = wrapCanvasLines(mctx, rawBody, maxTextW, textMaxLines).length;
    } else {
      const approxCharsPerLine = Math.max(10, Math.floor(maxTextW / (fontSize * 0.62)));
      lineCount = Math.min(textMaxLines, Math.max(1, Math.ceil(rawBody.length / approxCharsPerLine)));
    }
  }
  const bodyH = lineCount > 0 ? Math.ceil(lineCount * lineH + 8) : 0;

  const matchedVocab = Array.isArray(post?.matched_vocab) ? post.matched_vocab : [];
  const vocabH = matchedVocab.length > 0 && fmtId !== "ribbon_banner" ? 22 : 0;
  const audioH = hasAudio && fmtId !== "ribbon_banner" ? 76 : 0;
  const footerH = fmtId === "ribbon_banner" ? 36 : fmtId === "speech_bubble" ? 78 : 68;

  const minH =
    fmtId === "ribbon_banner"
      ? 104
      : fmtId === "polaroid_frame"
        ? 256
        : fmtId === "kraft_tag"
          ? 142
          : fmtId === "speech_bubble"
            ? 140
            : 122;

  const h = Math.max(minH, Math.ceil(topH + titleH + bodyH + vocabH + audioH + footerH));
  return {
    formatId: meta.id,
    w,
    h
  };
}

function wrapCanvasLines(ctx, text, maxWidth, maxLines = 5) {
  const raw = String(text || "").trim();
  if (!raw) return [];
  const paragraphs = raw.split(/\n+/);
  const lines = [];

  for (const para of paragraphs) {
    const tokens = para.match(/[\u4e00-\u9fff\u3400-\u4dbf]|[^\s\u4e00-\u9fff\u3400-\u4dbf]+|\s+/g) || [para];
    let current = "";
    for (const tok of tokens) {
      const candidate = current + tok;
      if (ctx.measureText(candidate).width > maxWidth && current.trim().length > 0) {
        lines.push(current.trimEnd());
        current = tok.trimStart();
        if (lines.length >= maxLines) break;
      } else {
        current = candidate;
      }
    }
    if (lines.length >= maxLines) break;
    if (current.trim().length > 0) {
      lines.push(current.trimEnd());
    }
    if (lines.length >= maxLines) break;
  }

  if (lines.length > maxLines) lines.length = maxLines;
  return lines;
}

/**
 * Reusable 2.5D Animated Compact Cassette Tape Renderer
 * Used both at full studio size inside the Add Voice Recorder Modal AND in miniature on Voice Sticky Notes!
 */
export function drawAnimatedCassetteTape(ctx, {
  x,
  y,
  w,
  h,
  reelAngle = 0,
  progress = 0,
  mode = "idle", // "recording" | "playing" | "ready" | "idle"
  peaks = [],
  labelTitle = "VOICE MEMO",
  timeText = "00.0s / 08.0s",
  compact = false
} = {}) {
  ctx.save();
  const r = compact ? 7 : 14;
  const clampedProg = Math.max(0, Math.min(1, Number(progress) || 0));

  // 1. Smoked-slate 2.5D outer cassette housing with top bevel
  const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
  bodyGrad.addColorStop(0, "#1e293b");
  bodyGrad.addColorStop(0.5, "#0f172a");
  bodyGrad.addColorStop(1, "#090d18");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();

  ctx.strokeStyle = mode === "recording" ? "#fb7185" : mode === "playing" ? "#34d399" : "rgba(148, 163, 184, 0.42)";
  ctx.lineWidth = compact ? 1.4 : 2.2;
  ctx.stroke();

  // Corner Philips screw heads
  const screwInset = compact ? 5.5 : 11;
  const screwR = compact ? 1.8 : 3.4;
  const screws = [
    [x + screwInset, y + screwInset],
    [x + w - screwInset, y + screwInset],
    [x + screwInset, y + h - screwInset],
    [x + w - screwInset, y + h - screwInset]
  ];
  for (const [sx, sy] of screws) {
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.arc(sx, sy, screwR, 0, Math.PI * 2);
    ctx.fill();
    if (!compact) {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - 2, sy); ctx.lineTo(sx + 2, sy);
      ctx.moveTo(sx, sy - 2); ctx.lineTo(sx, sy + 2);
      ctx.stroke();
    }
  }

  // 2. Retro striped studio paper label across upper cassette face
  const lblX = x + w * 0.08;
  const lblY = y + h * 0.10;
  const lblW = w * 0.84;
  const lblH = h * 0.62;
  ctx.fillStyle = "#fef3c7";
  ctx.beginPath();
  ctx.roundRect(lblX, lblY, lblW, lblH, compact ? 4 : 8);
  ctx.fill();

  // Retro coral & amber stripe header band
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(lblX, lblY, lblW, lblH, compact ? 4 : 8);
  ctx.clip();
  ctx.fillStyle = "#ea580c";
  ctx.fillRect(lblX, lblY, lblW, lblH * 0.23);
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(lblX, lblY + lblH * 0.23, lblW, lblH * 0.08);
  ctx.restore();

  // Header label text + glowing REC / PLAY LED
  const ledX = lblX + (compact ? 9 : 16);
  const ledY = lblY + lblH * 0.125;
  const ledColor =
    mode === "recording" ? "#ef4444" : mode === "playing" ? "#10b981" : mode === "ready" ? "#38bdf8" : "#94a3b8";
  ctx.fillStyle = ledColor;
  ctx.beginPath();
  ctx.arc(ledX, ledY, compact ? 2.6 : 4.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fffbeb";
  ctx.font = `800 ${compact ? 8.5 : 11.5}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(labelTitle, ledX + (compact ? 6 : 10), ledY + 0.5);

  ctx.textAlign = "right";
  ctx.fillText(timeText, lblX + lblW - (compact ? 6 : 12), ledY + 0.5);

  // 3. Smoked transparent center reel & waveform window
  const winX = lblX + lblW * 0.07;
  const winY = lblY + lblH * 0.35;
  const winW = lblW * 0.86;
  const winH = lblH * 0.56;
  ctx.fillStyle = "#090f1d";
  ctx.beginPath();
  ctx.roundRect(winX, winY, winW, winH, compact ? 4 : 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const reelY = winY + winH * 0.5;
  const leftReelX = winX + winW * 0.21;
  const rightReelX = winX + winW * 0.79;
  const hubR = Math.min(winH * 0.36, winW * 0.11);
  const maxPackR = Math.min(winH * 0.47, winW * 0.19);

  // Dynamic magnetic-oxide brown tape pack transfer from Left Supply Spool -> Right Take-up Spool
  const leftPackR = hubR + (maxPackR - hubR) * (1 - clampedProg * 0.72);
  const rightPackR = hubR + (maxPackR - hubR) * (0.28 + clampedProg * 0.72);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(winX + 1, winY + 1, winW - 2, winH - 2, compact ? 3 : 7);
  ctx.clip();

  for (const [rx, packR] of [
    [leftReelX, leftPackR],
    [rightReelX, rightPackR]
  ]) {
    ctx.fillStyle = "#3f2212";
    ctx.beginPath();
    ctx.arc(rx, reelY, packR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5c331c";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Dual spinning 6-tooth white splined drive hubs
  drawSpinningCassetteHub(ctx, leftReelX, reelY, hubR, reelAngle, compact);
  drawSpinningCassetteHub(ctx, rightReelX, reelY, hubR, reelAngle * 0.92, compact);

  // Live Dancing Canvas Waveform Equalizer Bars inside center window between the two spools
  const waveLeft = winX + winW * 0.35;
  const waveRight = winX + winW * 0.65;
  const waveW = waveRight - waveLeft;
  const barCount = compact ? 12 : 20;
  const step = waveW / barCount;
  const barW = Math.max(1.6, step * 0.62);

  for (let i = 0; i < barCount; i += 1) {
    const pIdx = peaks.length > 0 ? Math.min(peaks.length - 1, Math.floor((i / barCount) * peaks.length)) : -1;
    let amp = pIdx >= 0 ? Number(peaks[pIdx]) || 0.22 : 0.2 + 0.12 * Math.sin(i * 0.9);
    if (mode === "playing" && peaks.length === 0) {
      amp = 0.25 + 0.65 * Math.abs(Math.sin(reelAngle * 2.2 + i * 0.65));
    } else if (mode === "playing") {
      amp = Math.min(1, amp * (0.78 + 0.34 * Math.abs(Math.sin(reelAngle * 2.8 + i * 0.5))));
    }
    const bh = Math.max(3, amp * winH * 0.76);
    const bx = waveLeft + i * step + (step - barW) * 0.5;
    const by = reelY - bh * 0.5;
    const frac = i / barCount;
    const lit =
      mode === "recording"
        ? true
        : mode === "playing" || mode === "ready"
          ? frac <= clampedProg + 0.04
          : false;
    ctx.fillStyle =
      mode === "recording"
        ? "#fb7185"
        : lit
          ? "#34d399"
          : "rgba(148, 163, 184, 0.42)";
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, bh, 1.5);
    ctx.fill();
  }
  ctx.restore();

  // 4. Bottom trapezoid magnetic tape head bridge & capstan guide ports
  const trapTopY = y + h * 0.77;
  const trapBotY = y + h - (compact ? 2 : 3);
  ctx.fillStyle = "#162033";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.32)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.22, trapTopY);
  ctx.lineTo(x + w * 0.78, trapTopY);
  ctx.lineTo(x + w * 0.84, trapBotY);
  ctx.lineTo(x + w * 0.16, trapBotY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Capstan & alignment pin holes + stretched magnetic tape ribbon
  ctx.strokeStyle = "#5c331c";
  ctx.lineWidth = compact ? 1.4 : 2.2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.30, (trapTopY + trapBotY) * 0.5);
  ctx.lineTo(x + w * 0.70, (trapTopY + trapBotY) * 0.5);
  ctx.stroke();

  for (const nx of [0.28, 0.38, 0.62, 0.72]) {
    ctx.fillStyle = "#060913";
    ctx.beginPath();
    ctx.arc(x + w * nx, (trapTopY + trapBotY) * 0.52, compact ? 2.1 : 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSpinningCassetteHub(ctx, cx, cy, r, angle, compact) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Outer white hub ring
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Dark hollow spindle core
  ctx.fillStyle = "#090f1d";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
  ctx.fill();

  // 6 inward drive splines so reel rotation is unmistakably crisp at 60 FPS
  const teeth = 6;
  ctx.fillStyle = "#f8fafc";
  for (let i = 0; i < teeth; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / teeth);
    const tw = compact ? 1.6 : 2.6;
    const th = r * 0.32;
    ctx.fillRect(-tw * 0.5, -r * 0.68, tw, th);
    ctx.restore();
  }
  ctx.restore();
}

// Renders a single 2.5D note + 2.5D Post Reveal Flip + Cassette + Slips + Seals + Fastener
export function drawPinboardNote(ctx, post, state, opts = {}) {
  const {
    time = 0,
    board = null,
    isSpotlighted = false,
    isAdmin = false,
    isHovered = false,
    isConnectorSource = false,
    playingAudioPostId = 0,
    audioProgress = 0,
    onImageLoad = null
  } = opts;

  const widthMult = state?.widthMult || 1;
  const { formatId, w, h } = getNoteDimensions(post, widthMult);
  const hw = w * 0.5;
  const hh = h * 0.5;
  const lift = state?.lift || 0;

  // 2.5D Post-Reveal horizontal card-flip angle (flip: 0 = face-down back, 1 = face-up front)
  const flipVal = state?.flip !== undefined ? state.flip : post.face_down ? 0 : 1;
  const cosFlip = Math.cos((1 - Math.max(0, Math.min(1, flipVal))) * Math.PI);
  const showCardBack = cosFlip < 0 || post.sealed;
  const flipSquashX = Math.max(0.06, Math.abs(cosFlip));

  ctx.save();
  ctx.translate(state.x, state.y);
  ctx.rotate((state.baseRot || 0) + (state.swingAngle || 0));
  ctx.scale((state.scaleX || 1) * flipSquashX, state.scaleY || 1);

  // 1. Spotlight / Mastery Seal / Connector Source Outer Halo
  if (isSpotlighted || isConnectorSource) {
    ctx.save();
    const pulse = 0.85 + 0.15 * Math.sin(time * 3.6);
    const haloColor = isConnectorSource ? "rgba(56, 189, 248, 0.45)" : `rgba(253, 224, 71, ${(0.44 * pulse).toFixed(2)})`;
    const halo = ctx.createRadialGradient(0, 0, Math.min(hw, hh) * 0.55, 0, 0, Math.max(hw, hh) * 1.6);
    halo.addColorStop(0, haloColor);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(hw, hh) * 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isConnectorSource ? "#38bdf8" : "#fde047";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-hw - 9, -hh - 9, w + 18, h + 18, 15);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Realistic 2.5D Contact & Lifted Curl Drop Shadow
  const shadowOffX = 4 + lift * 10;
  const shadowOffY = 8 + lift * 18;
  ctx.save();
  ctx.fillStyle = `rgba(8, 12, 22, ${(0.27 - lift * 0.06).toFixed(2)})`;
  if (formatId === "classic_sticky" && !showCardBack) {
    ctx.beginPath();
    ctx.moveTo(-hw + 6, -hh + 8);
    ctx.lineTo(hw - 4, -hh + 8);
    ctx.lineTo(hw + shadowOffX + 4, hh + shadowOffY + 3);
    ctx.quadraticCurveTo(0, hh + 6, -hw + 6, hh + shadowOffY * 0.65);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.roundRect(-hw + shadowOffX * 0.6, -hh + shadowOffY, w, h, 10);
    ctx.fill();
  }
  ctx.restore();

  // 3. FACE-DOWN WAX-SEALED CARD BACK (Post Reveal Mode)
  if (showCardBack) {
    // Undo mirror flip so text on back reads forward!
    if (cosFlip < 0) ctx.scale(-1, 1);
    const revealBtn = drawFaceDownCardBack(ctx, -hw, -hh, w, h, isAdmin, post);
    drawFastener(ctx, post.fastener_type || "pin_ruby", 0, -hh + 8);
    ctx.restore();
    return {
      w,
      h,
      flipSquashX,
      stamps: [],
      likeBtn: null,
      dotBtn: null,
      cassetteBtn: null,
      revealBtn,
      spotlightBtn: null
    };
  }

  // 4. Face-Up Card Body (12 Tactile Formats)
  const darkCard =
    formatId === "chalk_slate" ||
    formatId === "blueprint_spec" ||
    formatId === "neon_acrylic";
  drawCardBodyByFormat(ctx, formatId, post.card_color || "#fff9c4", -hw, -hh, w, h, time);

  if (isHovered && !isSpotlighted) {
    ctx.strokeStyle = darkCard ? "rgba(125, 211, 252, 0.72)" : "rgba(245, 158, 11, 0.68)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, w, h, 8);
    ctx.stroke();
  }

  // 5. Status & Achievement Ribbons (Awaiting Teacher Approval / Face-Down to Class / Golden Pin)
  let badgeX = -hw + 12;
  if (post.status === "pending") {
    ctx.fillStyle = "rgba(245, 158, 11, 0.94)";
    ctx.beginPath();
    ctx.roundRect(badgeX, -hh + 13, 146, 19, 6);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 9.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("AWAITING TEACHER APPROVAL", badgeX + 7, -hh + 22.5);
  } else if (post.face_down && post.isOwn) {
    ctx.fillStyle = "rgba(56, 189, 248, 0.92)";
    ctx.beginPath();
    ctx.roundRect(badgeX, -hh + 13, 116, 19, 6);
    ctx.fill();
    ctx.fillStyle = "#04101d";
    ctx.font = "800 9.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("SEALED TO CLASS", badgeX + 8, -hh + 22.5);
  } else if (post.is_golden_pin) {
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.roundRect(badgeX, -hh + 13, 84, 19, 6);
    ctx.fill();
    ctx.fillStyle = "#fffbeb";
    ctx.font = "800 9.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("GOLDEN PIN", badgeX + 8, -hh + 22.5);
  }

  // 6. Content Layout: Photo / Sketch Well + Animated Cassette Tape + Title & Sentence
  let cursorY = -hh + 36;
  let textMaxLines = formatId === "ribbon_banner" ? 2 : 6;
  const imgUrl = post.image_thumb_url || post.image_url || "";
  const hasAudio = Boolean(post.audio_url) || post.media_type === "voice";
  let cassetteBtn = null;

  if (formatId === "polaroid_frame") {
    const wellX = -hw + 16;
    const wellY = -hh + 20;
    const wellW = w - 32;
    const wellH = 158;
    drawPhotoWell(ctx, imgUrl, wellX, wellY, wellW, wellH, post.media_type === "sketch", onImageLoad);
    cursorY = wellY + wellH + 12;
    textMaxLines = 3;
  } else if (imgUrl && formatId !== "ribbon_banner") {
    const wellX = -hw + 16;
    const wellY = -hh + 34;
    const wellW = w - 32;
    const wellH = 100;
    drawPhotoWell(ctx, imgUrl, wellX, wellY, wellW, wellH, post.media_type === "sketch", onImageLoad);
    cursorY = wellY + wellH + 10;
    textMaxLines = 3;
  } else if (formatId === "kraft_tag") {
    cursorY = -hh + 48;
  } else if (formatId === "ribbon_banner") {
    cursorY = -hh + 30;
  }

  // Optional Note Title
  const padX = formatId === "ruled_index" ? 34 : formatId === "torn_notebook" ? 30 : 18;
  if (post.title_text && formatId !== "ribbon_banner") {
    ctx.fillStyle = darkCard ? "#fde68a" : "#0f172a";
    ctx.font = "800 13.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(String(post.title_text).slice(0, 34), -hw + padX, cursorY);
    cursorY += 18;
    textMaxLines = Math.max(2, textMaxLines - 1);
  }

  // Body Text with Target Vocabulary Underline Highlight
  const textColor = darkCard ? "#f8fafc" : "#1e293b";
  ctx.fillStyle = textColor;
  const fontSize = formatId === "ribbon_banner" ? 18 : formatId === "polaroid_frame" ? 13 : 14;
  const fontWeight = formatId === "ribbon_banner" ? "800" : "600";
  ctx.font = `${fontWeight} ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = formatId === "ribbon_banner" ? "center" : "left";
  ctx.textBaseline = "top";

  const lines = wrapCanvasLines(ctx, post.body_text, w - padX - 18, textMaxLines);
  const lineH = fontSize * 1.35;
  lines.forEach((ln, idx) => {
    const lx = formatId === "ribbon_banner" ? 0 : -hw + padX;
    ctx.fillText(ln, lx, cursorY + idx * lineH);
  });
  cursorY += lines.length * lineH + 6;

  // Target Vocabulary Matched Gold Pill
  const matchedVocab = Array.isArray(post.matched_vocab) ? post.matched_vocab : [];
  if (matchedVocab.length > 0 && formatId !== "ribbon_banner") {
    const vocabTxt = `VOCAB: ${matchedVocab.slice(0, 3).join(", ")}`.slice(0, 34);
    ctx.font = "800 9.5px system-ui, -apple-system, sans-serif";
    const pillW = Math.min(w - 32, ctx.measureText(vocabTxt).width + 14);
    ctx.fillStyle = darkCard ? "rgba(245, 158, 11, 0.28)" : "rgba(245, 158, 11, 0.22)";
    ctx.beginPath();
    ctx.roundRect(-hw + padX, cursorY, pillW, 17, 5);
    ctx.fill();
    ctx.fillStyle = darkCard ? "#fde68a" : "#92400e";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(vocabTxt, -hw + padX + 7, cursorY + 8.5);
    cursorY += 21;
  }

  // Miniature 2.5D Animated Cassette Tape Widget for Voice Notes!
  if (hasAudio && formatId !== "ribbon_banner") {
    const isPlaying = playingAudioPostId === post.id;
    const casW = w - 32;
    const casH = 68;
    const casX = -hw + 16;
    const casY = Math.min(hh - 58 - casH, Math.max(cursorY, hh - 60 - casH));
    drawAnimatedCassetteTape(ctx, {
      x: casX,
      y: casY,
      w: casW,
      h: casH,
      reelAngle: isPlaying ? time * 4.4 : 0.4,
      progress: isPlaying ? audioProgress : 0,
      mode: isPlaying ? "playing" : "ready",
      peaks: Array.isArray(post.audio_peaks) ? post.audio_peaks : [],
      labelTitle: isPlaying ? "PLAYING VOICE" : "TAP CASSETTE",
      timeText: "8s TAPE",
      compact: true
    });
    cassetteBtn = { x: casX, y: casY, w: casW, h: casH };
  }

  // 7. Author Plate: [display name] · [class number] or Mr Tai · Staff
  const authorText = formatAuthorPlate(post);
  const footerY = hh - (formatId === "ribbon_banner" ? 26 : 50);
  ctx.fillStyle = darkCard ? "rgba(186, 230, 253, 0.90)" : "rgba(51, 65, 85, 0.90)";
  ctx.font = "700 11.5px system-ui, -apple-system, sans-serif";
  ctx.textAlign = formatId === "ribbon_banner" ? "center" : "left";
  ctx.textBaseline = "middle";
  ctx.fillText(authorText, formatId === "ribbon_banner" ? 0 : -hw + 16, footerY);

  // Comment count pill on right of author plate
  const commentCount = Array.isArray(post.comments) ? post.comments.length : 0;
  if (commentCount > 0 && formatId !== "ribbon_banner") {
    ctx.textAlign = "right";
    ctx.fillStyle = darkCard ? "rgba(148, 163, 184, 0.92)" : "rgba(71, 85, 105, 0.88)";
    ctx.font = "700 10.5px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${commentCount} ${commentCount === 1 ? "reply" : "replies"}`, hw - 16, footerY);
  }

  // 8. Bottom Interaction Strip: Heart/Like Pulse + 3-Sticker Dot Vote + Stamp Reactions
  let likeBtn = null;
  let dotBtn = null;
  const stampHitZones = [];
  if (formatId !== "ribbon_banner" && post.status === "approved") {
    const stripY = hh - 23;
    const allowLikes = !board || Number(board.allow_likes) !== 0;
    const dotVotingOn = Boolean(board && Number(board.dot_voting_enabled) === 1);

    let leftCursor = -hw + 14;
    if (allowLikes) {
      const lw = 54;
      const lh = 24;
      const ly = stripY - 12;
      const hScale = state?.heartPulse?.s || 1;
      ctx.save();
      ctx.translate(leftCursor + lw * 0.5, ly + lh * 0.5);
      ctx.scale(hScale, hScale);
      ctx.fillStyle = post.likedByMe
        ? "rgba(244, 63, 94, 0.24)"
        : darkCard ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.06)";
      ctx.beginPath();
      ctx.roundRect(-lw * 0.5, -lh * 0.5, lw, lh, 7);
      ctx.fill();
      if (post.likedByMe) {
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      drawStampGlyph(ctx, "heart", -lw * 0.5 + 13, 0, 6.2, post.likedByMe ? "#f43f5e" : "#94a3b8");
      ctx.fillStyle = darkCard ? "#f8fafc" : "#1e293b";
      ctx.font = "800 10.5px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(String(post.likes_count || 0), -lw * 0.5 + 24, 0.5);
      ctx.restore();

      likeBtn = { x: leftCursor, y: ly, w: lw, h: lh };
      leftCursor += lw + 5;
    }

    if (dotVotingOn) {
      const dw = 60;
      const dh = 24;
      const dy = stripY - 12;
      const dScale = state?.dotPulse?.s || 1;
      const hasMyDot = Number(post.my_dot_votes) > 0;
      ctx.save();
      ctx.translate(leftCursor + dw * 0.5, dy + dh * 0.5);
      ctx.scale(dScale, dScale);
      ctx.fillStyle = hasMyDot
        ? "rgba(245, 158, 11, 0.28)"
        : darkCard ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.06)";
      ctx.beginPath();
      ctx.roundRect(-dw * 0.5, -dh * 0.5, dw, dh, 7);
      ctx.fill();
      if (hasMyDot) {
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      // 3D Gold Foil Sticker medallion
      const fg = ctx.createRadialGradient(-dw * 0.5 + 12, -2, 1, -dw * 0.5 + 13, 0, 7);
      fg.addColorStop(0, "#fef9c3");
      fg.addColorStop(0.5, "#f59e0b");
      fg.addColorStop(1, "#92400e");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(-dw * 0.5 + 13, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = darkCard ? "#fde68a" : "#78350f";
      ctx.font = "800 10.5px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`${post.dot_votes_count || 0} DOT`, -dw * 0.5 + 23, 0.5);
      ctx.restore();

      dotBtn = { x: leftCursor, y: dy, w: dw, h: dh };
      leftCursor += dw + 5;
    }

    // Remaining width holds tactile quick-stamp badges (Star, Applause, Lightbulb)
    const stampsToShow = REACTION_STAMPS.slice(0, dotVotingOn ? 2 : 3);
    const remW = hw - 14 - leftCursor;
    if (remW >= 72) {
      const btnW = (remW - (stampsToShow.length - 1) * 4) / stampsToShow.length;
      const reactions = post.reactions || {};
      const mySet = new Set(post.myReactions || []);
      stampsToShow.forEach((st, idx) => {
        const bx = leftCursor + idx * (btnW + 4);
        const by = stripY - 12;
        const bh = 24;
        const count = Number(reactions[st.id] || 0);
        const active = mySet.has(st.id);
        const bounce = state?.stampSprings?.[st.id]?.s || 1;

        ctx.save();
        ctx.translate(bx + btnW * 0.5, by + bh * 0.5);
        ctx.scale(bounce, bounce);
        ctx.fillStyle = active
          ? darkCard ? "rgba(250, 204, 21, 0.26)" : "rgba(15, 23, 42, 0.13)"
          : darkCard ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.055)";
        ctx.beginPath();
        ctx.roundRect(-btnW * 0.5, -bh * 0.5, btnW, bh, 7);
        ctx.fill();
        if (active) {
          ctx.strokeStyle = st.color;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
        drawStampGlyph(ctx, st.id, -btnW * 0.5 + 11, 0, 5.6, st.color);
        ctx.fillStyle = darkCard ? "#f1f5f9" : "#1e293b";
        ctx.font = "800 10px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(String(count), -btnW * 0.5 + 20, 0.5);
        ctx.restore();

        stampHitZones.push({ type: st.id, x: bx, y: by, w: btnW, h: bh });
      });
    }
  }

  // 9. Diegetic Peer Proofreading Slip Tab & Green Check Stamp
  const openSlips = Array.isArray(post.slips) ? post.slips.filter((s) => s.status === "open") : [];
  if (openSlips.length > 0) {
    ctx.save();
    ctx.translate(hw - 6, -hh + 58);
    ctx.rotate(0.06);
    ctx.fillStyle = "rgba(186, 230, 253, 0.92)";
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-48, -11, 62, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#0c4a6e";
    ctx.font = "800 9.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${openSlips.length} SLIP${openSlips.length > 1 ? "S" : ""}`, -17, 0);
    ctx.restore();
  }

  if (Number(post.proofread_accepted_count) > 0) {
    // Crisp procedural Green Check Stamp
    ctx.save();
    ctx.translate(hw - 36, hh - 74);
    ctx.rotate(-0.14);
    ctx.strokeStyle = "#16a34a";
    ctx.fillStyle = "rgba(22, 163, 74, 0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawProceduralGlyph(ctx, "check_stamp", 0, 0, 8, "#16a34a");
    ctx.restore();
  }

  // 10. Embossed Royal-Gold Mastery Seal Rosette (+10 Coins + Greenhouse Seed)
  if (post.is_mastery_seal) {
    drawMasterySealRosette(ctx, -hw + 22, -hh + 22, 18, time);
  }

  // 11. Teacher Spotlight Toggle Button (top-right corner)
  let spotlightBtn = null;
  if (isAdmin) {
    const sbx = hw - 34;
    const sby = -hh + 10;
    ctx.save();
    ctx.fillStyle = isSpotlighted ? "#fde047" : darkCard ? "rgba(255,255,255,0.16)" : "rgba(15,23,42,0.10)";
    ctx.beginPath();
    ctx.roundRect(sbx, sby, 24, 24, 7);
    ctx.fill();
    drawProceduralGlyph(ctx, "spotlight", sbx + 12, sby + 12, 7.5, isSpotlighted ? "#0f172a" : darkCard ? "#f8fafc" : "#334155");
    ctx.restore();
    spotlightBtn = { x: sbx, y: sby, w: 24, h: 24 };
  }

  // 12. Top Physical Fastener
  if (formatId !== "kraft_tag") {
    drawFastener(ctx, post.fastener_type || "pin_ruby", 0, -hh + 8);
  }

  ctx.restore();
  return {
    w,
    h,
    flipSquashX,
    stamps: stampHitZones,
    likeBtn,
    dotBtn,
    cassetteBtn,
    revealBtn: null,
    spotlightBtn
  };
}

function drawFaceDownCardBack(ctx, x, y, w, h, isAdmin, post) {
  ctx.save();
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, "#1e293b");
  bg.addColorStop(1, "#0f172a");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();

  // Ornate gold double-rule card back frame
  ctx.strokeStyle = "rgba(245, 158, 11, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 10, y + 10, w - 20, h - 20, 7);
  ctx.stroke();

  // Cross-hatch diamond pattern
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 14, y + 14, w - 28, h - 28, 5);
  ctx.clip();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.10)";
  ctx.lineWidth = 1;
  for (let d = -h; d < w + h; d += 18) {
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d - h, y + h);
    ctx.moveTo(x + d, y + h);
    ctx.lineTo(x + d - h, y);
    ctx.stroke();
  }
  ctx.restore();

  // Central crimson wax seal crest
  const cx = x + w * 0.5;
  const cy = y + h * 0.43;
  const wg = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 24);
  wg.addColorStop(0, "#f87171");
  wg.addColorStop(0.5, "#dc2626");
  wg.addColorStop(1, "#7f1d1d");
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();
  drawProceduralGlyph(ctx, "lock", cx, cy, 9.5, "#fef2f2");

  ctx.fillStyle = "#fde68a";
  ctx.font = "800 12.5px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SEALED POST REVEAL", cx, cy + 38);

  let revealBtn = null;
  if (isAdmin) {
    const authorPreview = formatAuthorPlate(post).slice(0, 24);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 11px system-ui, -apple-system, sans-serif";
    ctx.fillText(authorPreview, cx, cy + 56);

    const bw = 148;
    const bh = 30;
    const bx = cx - bw * 0.5;
    const by = y + h - 46;
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 11.5px system-ui, -apple-system, sans-serif";
    ctx.fillText("CLICK TO FLIP CARD", cx, by + bh * 0.5);
    revealBtn = { x: bx, y: by, w: bw, h: bh };
  }
  ctx.restore();
  return revealBtn;
}

function drawMasterySealRosette(ctx, cx, cy, r, time) {
  ctx.save();
  ctx.translate(cx, cy);
  // Serrated gold ribbon rosette
  const teeth = 16;
  ctx.fillStyle = "#d97706";
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.82;
    const a = (i * Math.PI) / teeth + time * 0.25;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const g = ctx.createRadialGradient(-3, -3, 1, 0, 0, r * 0.78);
  g.addColorStop(0, "#fef9c3");
  g.addColorStop(0.55, "#fbbf24");
  g.addColorStop(1, "#b45309");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();

  drawStampGlyph(ctx, "star", 0, 0, r * 0.42, "#78350f");
  ctx.restore();
}

export function drawNoteGlow(glowCtx, post, state, cam, viewW, viewH, scaleX, scaleY, isSpotlighted) {
  const fmt = post.note_format || "classic_sticky";
  if (!isSpotlighted && fmt !== "neon_acrylic" && fmt !== "holo_vip" && !post.is_golden_pin && !post.is_mastery_seal) {
    return;
  }

  const sc = cam.worldToScreen(state.x, state.y, viewW, viewH);
  const { w, h } = getNoteDimensions(post, state.widthMult || 1);
  const gw = w * cam.zoom * scaleX;
  const gh = h * cam.zoom * scaleY;

  glowCtx.save();
  glowCtx.translate(sc.x * scaleX, sc.y * scaleY);
  const color = isSpotlighted || post.is_mastery_seal
    ? "rgba(253, 224, 71, 0.54)"
    : fmt === "neon_acrylic"
      ? "rgba(34, 211, 238, 0.48)"
      : "rgba(232, 121, 249, 0.36)";
  const g = glowCtx.createRadialGradient(0, 0, Math.min(gw, gh) * 0.15, 0, 0, Math.max(gw, gh) * 0.9);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  glowCtx.fillStyle = g;
  glowCtx.beginPath();
  glowCtx.arc(0, 0, Math.max(gw, gh) * 0.9, 0, Math.PI * 2);
  glowCtx.fill();
  glowCtx.restore();
}

function drawCardBodyByFormat(ctx, formatId, cardColor, x, y, w, h, time) {
  ctx.save();
  if (formatId === "classic_sticky") {
    const g = ctx.createLinearGradient(x, y, x + w * 0.85, y + h);
    g.addColorStop(0, cardColor);
    g.addColorStop(0.88, cardColor);
    g.addColorStop(1, "#f3e89b");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - 18);
    ctx.quadraticCurveTo(x + w - 4, y + h - 4, x + w - 20, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(0, 0, 0, 0.035)";
    ctx.fillRect(x, y, w, 18);
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.moveTo(x + w, y + h - 18);
    ctx.lineTo(x + w - 18, y + h - 16);
    ctx.lineTo(x + w - 20, y + h);
    ctx.closePath();
    ctx.fill();
  } else if (formatId === "ruled_index") {
    ctx.fillStyle = "#fdfbf5";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.clip();
    ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y + 32); ctx.lineTo(x + w, y + 32);
    ctx.moveTo(x + 26, y); ctx.lineTo(x + 26, y + h);
    ctx.stroke();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1;
    for (let ly = y + 52; ly < y + h - 24; ly += 20) {
      ctx.beginPath();
      ctx.moveTo(x, ly); ctx.lineTo(x + w, ly);
      ctx.stroke();
    }
    ctx.restore();
  } else if (formatId === "polaroid_frame") {
    ctx.fillStyle = "#fafaf9";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(15, 23, 42, 0.10)";
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (formatId === "torn_notebook") {
    ctx.fillStyle = cardColor || "#fefce8";
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    const teeth = 18;
    const step = w / teeth;
    for (let i = 0; i < teeth; i += 1) {
      ctx.lineTo(x + i * step + step * 0.5, y);
      ctx.lineTo(x + (i + 1) * step, y + 8);
    }
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    for (let hy = y + 28; hy < y + h - 24; hy += 28) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
      ctx.beginPath();
      ctx.arc(x + 13, hy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (formatId === "kraft_tag") {
    const chamfer = 24;
    ctx.fillStyle = "#c69463";
    ctx.beginPath();
    ctx.moveTo(x + chamfer, y);
    ctx.lineTo(x + w - chamfer, y);
    ctx.lineTo(x + w, y + chamfer);
    ctx.lineTo(x + w, y + h - 8);
    ctx.quadraticCurveTo(x + w, y + h, x + w - 8, y + h);
    ctx.lineTo(x + 8, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - 8);
    ctx.lineTo(x, y + chamfer);
    ctx.closePath();
    ctx.fill();

    const ex = x + w * 0.5;
    const ey = y + 20;
    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    ctx.arc(ex, ey, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#291709";
    ctx.beginPath();
    ctx.arc(ex, ey, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e7cba9";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ex, ey - 3);
    ctx.bezierCurveTo(ex - 16, ey - 32, ex + 18, ey - 32, ex, ey - 3);
    ctx.stroke();
  } else if (formatId === "chalk_slate") {
    ctx.fillStyle = "#1c2e26";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(241, 245, 249, 0.42)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 5);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (formatId === "blueprint_spec") {
    ctx.fillStyle = "#0b315e";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.16)";
    ctx.lineWidth = 1;
    for (let gx = x + 18; gx < x + w; gx += 18) {
      ctx.beginPath();
      ctx.moveTo(gx, y); ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let gy = y + 18; gy < y + h; gy += 18) {
      ctx.beginPath();
      ctx.moveTo(x, gy); ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 2;
    const t = 12;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 6 + t); ctx.lineTo(x + 6, y + 6); ctx.lineTo(x + 6 + t, y + 6);
    ctx.moveTo(x + w - 6 - t, y + 6); ctx.lineTo(x + w - 6, y + 6); ctx.lineTo(x + w - 6, y + 6 + t);
    ctx.moveTo(x + 6, y + h - 6 - t); ctx.lineTo(x + 6, y + h - 6); ctx.lineTo(x + 6 + t, y + h - 6);
    ctx.moveTo(x + w - 6 - t, y + h - 6); ctx.lineTo(x + w - 6, y + h - 6); ctx.lineTo(x + w - 6, y + h - 6 - t);
    ctx.stroke();
  } else if (formatId === "speech_bubble") {
    ctx.fillStyle = cardColor || "#ffffff";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2.6;
    const bh = h - 14;
    ctx.beginPath();
    ctx.roundRect(x, y, w, bh, 18);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 38, y + bh - 2);
    ctx.lineTo(x + 26, y + h + 6);
    ctx.lineTo(x + 62, y + bh - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (formatId === "holo_vip") {
    const shift = (Math.sin(time * 1.8) + 1) * 0.5;
    const hg = ctx.createLinearGradient(x, y, x + w, y + h);
    hg.addColorStop(0, "#fef3c7");
    hg.addColorStop(Math.max(0.15, Math.min(0.45, shift * 0.6)), "#fbcfe8");
    hg.addColorStop(0.65, "#bae6fd");
    hg.addColorStop(1, "#ddd6fe");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();

    const sheenPos = ((time * 0.35) % 1.6) - 0.3;
    const sg = ctx.createLinearGradient(x + w * (sheenPos - 0.2), y, x + w * (sheenPos + 0.2), y + h);
    sg.addColorStop(0, "rgba(255,255,255,0)");
    sg.addColorStop(0.5, "rgba(255,255,255,0.48)");
    sg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();

    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2.4;
    ctx.stroke();
  } else if (formatId === "neon_acrylic") {
    ctx.fillStyle = "rgba(12, 18, 38, 0.86)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    const ng = ctx.createLinearGradient(x, y, x + w, y + h);
    ng.addColorStop(0, "#22d3ee");
    ng.addColorStop(0.5, "#818cf8");
    ng.addColorStop(1, "#e879f9");
    ctx.strokeStyle = ng;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  } else if (formatId === "ribbon_banner") {
    const notch = 18;
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, "#fef3c7");
    bg.addColorStop(1, "#fde68a");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - notch, y + h * 0.5);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + notch, y + h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (formatId === "botanical_leaf") {
    ctx.fillStyle = "#f7f2e4";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
    ctx.strokeStyle = "rgba(101, 128, 74, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x + 9, y + 9, w - 18, h - 18, 6);
    ctx.stroke();
    drawLeafSprig(ctx, x + 14, y + 14, 1, 1);
    drawLeafSprig(ctx, x + w - 14, y + 14, -1, 1);
  }
  ctx.restore();
}

function drawLeafSprig(ctx, ox, oy, sx, sy) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sx, sy);
  ctx.strokeStyle = "#4d7c0f";
  ctx.fillStyle = "rgba(101, 163, 13, 0.55)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(14, 4, 24, 18);
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.translate(7 + i * 6, 4 + i * 5);
    ctx.rotate(0.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawPhotoWell(ctx, url, x, y, w, h, isSketch, onImageLoad) {
  ctx.save();
  ctx.fillStyle = isSketch ? "#fcfaf2" : "#0f172a";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.clip();

  const img = getCachedNoteImage(url, onImageLoad);
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const wellRatio = w / h;
    let dw = w;
    let dh = h;
    let dx = x;
    let dy = y;
    if (isSketch) {
      // Fit entire student sketch cleanly without cropping strokes
      if (imgRatio > wellRatio) {
        dh = w / imgRatio;
        dy = y + (h - dh) * 0.5;
      } else {
        dw = h * imgRatio;
        dx = x + (w - dw) * 0.5;
      }
    } else if (imgRatio > wellRatio) {
      dw = h * imgRatio;
      dx = x - (dw - w) * 0.5;
    } else {
      dh = w / imgRatio;
      dy = y - (dh - h) * 0.5;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, "#1e293b");
    g.addColorStop(1, "#334155");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    drawProceduralGlyph(ctx, isSketch ? "sketch_brush" : "camera", x + w * 0.5, y + h * 0.5, 18, "rgba(148, 163, 184, 0.55)");
  }

  ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);

  if (!isSketch) {
    const gloss = ctx.createLinearGradient(x, y, x + w * 0.6, y + h * 0.6);
    gloss.addColorStop(0, "rgba(255, 255, 255, 0.18)");
    gloss.addColorStop(0.45, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gloss;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

export function drawFastener(ctx, fastenerId, cx, cy) {
  const spec = FASTENER_MAP.get(fastenerId) || FASTENER_MAP.get("pin_ruby");
  ctx.save();
  ctx.translate(cx, cy);

  if (spec.kind === "tape") {
    ctx.rotate(-0.06);
    const tw = 74;
    const th = 20;
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.moveTo(-tw * 0.5, -th * 0.5);
    ctx.lineTo(tw * 0.5, -th * 0.5);
    for (let y = -th * 0.5; y < th * 0.5; y += 5) {
      ctx.lineTo(tw * 0.5 - 3, y + 2.5);
      ctx.lineTo(tw * 0.5, y + 5);
    }
    ctx.lineTo(-tw * 0.5, th * 0.5);
    for (let y = th * 0.5; y > -th * 0.5; y -= 5) {
      ctx.lineTo(-tw * 0.5 + 3, y - 2.5);
      ctx.lineTo(-tw * 0.5, y - 5);
    }
    ctx.closePath();
    ctx.fill();

    if (fastenerId === "tape_striped") {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 4;
      for (let sx = -tw; sx < tw; sx += 12) {
        ctx.beginPath();
        ctx.moveTo(sx, -th);
        ctx.lineTo(sx + 16, th);
        ctx.stroke();
      }
      ctx.restore();
    } else if (fastenerId === "tape_dots") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      for (let dx = -24; dx <= 24; dx += 12) {
        ctx.beginPath();
        ctx.arc(dx, (dx / 12) % 2 === 0 ? -3 : 3, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (spec.kind === "clip") {
    ctx.translate(0, -4);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
    ctx.lineWidth = 3.2;
    drawPaperclipPath(ctx, 1.5, 2);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2.8;
    drawPaperclipPath(ctx, 0, 0);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.1;
    drawPaperclipPath(ctx, -0.5, -0.5);
  } else {
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.beginPath();
    ctx.ellipse(4, 6, 8.5, 6.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = spec.dark;
    ctx.beginPath();
    ctx.arc(0, 2, 8.5, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createRadialGradient(-3, -4, 1, 0, -1, 9);
    g.addColorStop(0, spec.hi);
    g.addColorStop(0.38, spec.color);
    g.addColorStop(1, spec.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -1.5, 7.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPaperclipPath(ctx, ox, oy) {
  ctx.beginPath();
  ctx.moveTo(ox - 5, oy - 8);
  ctx.lineTo(ox - 5, oy + 12);
  ctx.arc(ox, oy + 12, 5, Math.PI, 0, true);
  ctx.lineTo(ox + 5, oy - 10);
  ctx.arc(ox + 0.5, oy - 10, 4.5, 0, Math.PI, true);
  ctx.lineTo(ox - 4, oy + 8);
  ctx.stroke();
}

export function drawStampGlyph(ctx, type, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (type === "star") {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const rad = i % 2 === 0 ? r : r * 0.44;
      const a = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (type === "heart") {
    const s = r * 0.95;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.85);
    ctx.bezierCurveTo(-s * 1.25, s * 0.1, -s * 1.05, -s * 0.95, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 1.05, -s * 0.95, s * 1.25, s * 0.1, 0, s * 0.85);
    ctx.fill();
  } else if (type === "lightbulb") {
    ctx.beginPath();
    ctx.arc(0, -r * 0.2, r * 0.68, Math.PI * 0.8, Math.PI * 0.2, false);
    ctx.lineTo(r * 0.32, r * 0.55);
    ctx.lineTo(-r * 0.32, r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#475569";
    ctx.fillRect(-r * 0.28, r * 0.62, r * 0.56, r * 0.28);
  } else if (type === "applause") {
    ctx.fillRect(-r * 0.78, -r * 0.08, r * 0.38, r * 0.82);
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.08);
    ctx.lineTo(-r * 0.05, -r * 0.82);
    ctx.quadraticCurveTo(r * 0.24, -r * 0.82, r * 0.2, -r * 0.25);
    ctx.lineTo(r * 0.76, -r * 0.25);
    ctx.quadraticCurveTo(r * 0.88, r * 0.25, r * 0.58, r * 0.72);
    ctx.lineTo(-r * 0.3, r * 0.72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function paintPinboardIcon(canvas, kind, color = "#f8fafc", accent = "#38bdf8") {
  if (!canvas || typeof canvas.getContext !== "function") return canvas;
  const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 2);
  const cssW = Number(canvas.dataset.cssSize || canvas.getAttribute("width") || 20);
  canvas.dataset.cssSize = String(cssW);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssW * dpr);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssW}px`;

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssW);
  drawProceduralGlyph(ctx, kind, cssW * 0.5, cssW * 0.5, cssW * 0.38, color, accent);
  return canvas;
}

export function drawProceduralGlyph(ctx, kind, cx, cy, r, color = "#f8fafc", accent = "#38bdf8") {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (kind === "camera") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.52);
    ctx.lineTo(-r * 0.24, -r * 0.8);
    ctx.lineTo(r * 0.24, -r * 0.8);
    ctx.lineTo(r * 0.42, -r * 0.52);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(-r * 1.02, -r * 0.54, r * 2.04, r * 1.42, r * 0.28);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(0, r * 0.16, r * 0.52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, r * 0.16, r * 0.34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-r * 0.12, r * 0.04, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "sketch_brush") {
    // Diagonal artist pencil / brush nib
    ctx.save();
    ctx.rotate(-0.65);
    ctx.beginPath();
    ctx.roundRect(-r * 0.26, -r * 0.85, r * 0.52, r * 1.35, r * 0.12);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-r * 0.26, r * 0.5);
    ctx.lineTo(r * 0.26, r * 0.5);
    ctx.lineTo(0, r * 0.98);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (kind === "mic_cassette") {
    // Crisp miniature cassette tape icon
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-r * 1.0, -r * 0.68, r * 2.0, r * 1.36, r * 0.24);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-r * 0.44, -r * 0.05, r * 0.28, 0, Math.PI * 2);
    ctx.arc(r * 0.44, -r * 0.05, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.66);
    ctx.lineTo(-r * 0.38, r * 0.38);
    ctx.lineTo(r * 0.38, r * 0.38);
    ctx.lineTo(r * 0.55, r * 0.66);
    ctx.stroke();
  } else if (kind === "connector_link") {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-r * 0.58, r * 0.45, r * 0.28, 0, Math.PI * 2);
    ctx.arc(r * 0.58, -r * 0.45, r * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, r * 0.28);
    ctx.quadraticCurveTo(0, -r * 0.35, r * 0.35, -r * 0.28);
    ctx.stroke();
  } else if (kind === "plus_note") {
    ctx.beginPath();
    ctx.roundRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8, r * 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.46); ctx.lineTo(0, r * 0.46);
    ctx.moveTo(-r * 0.46, 0); ctx.lineTo(r * 0.46, 0);
    ctx.stroke();
  } else if (kind === "speaker_on" || kind === "speaker_off") {
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.32);
    ctx.lineTo(-r * 0.42, -r * 0.32);
    ctx.lineTo(r * 0.08, -r * 0.78);
    ctx.lineTo(r * 0.08, r * 0.78);
    ctx.lineTo(-r * 0.42, r * 0.32);
    ctx.lineTo(-r * 0.85, r * 0.32);
    ctx.closePath();
    ctx.fill();

    ctx.lineWidth = 2;
    if (kind === "speaker_on") {
      ctx.beginPath();
      ctx.arc(r * 0.2, 0, r * 0.42, -0.75, 0.75);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.2, 0, r * 0.75, -0.8, 0.8);
      ctx.stroke();
    } else {
      ctx.strokeStyle = "#fb7185";
      ctx.beginPath();
      ctx.moveTo(r * 0.32, -r * 0.36); ctx.lineTo(r * 0.92, r * 0.36);
      ctx.moveTo(r * 0.92, -r * 0.36); ctx.lineTo(r * 0.32, r * 0.36);
      ctx.stroke();
    }
  } else if (kind === "spotlight") {
    drawStampGlyph(ctx, "star", 0, 0, r * 0.95, color);
  } else if (kind === "teacher_sliders") {
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      const y = i * r * 0.58;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, y); ctx.lineTo(r * 0.85, y);
      ctx.stroke();
      const kx = i === 0 ? r * 0.35 : -r * 0.28;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(kx, y, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "broadcast_beacon") {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
  } else if (kind === "reset_compass") {
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(0, -r * 0.42);
    ctx.moveTo(0, r * 0.42); ctx.lineTo(0, r);
    ctx.moveTo(-r, 0); ctx.lineTo(-r * 0.42, 0);
    ctx.moveTo(r * 0.42, 0); ctx.lineTo(r, 0);
    ctx.stroke();
  } else if (kind === "lock") {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -r * 0.22, r * 0.44, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-r * 0.65, -r * 0.18, r * 1.3, r * 1.0, r * 0.2);
    ctx.fill();
  } else if (kind === "upload_tray") {
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.35); ctx.lineTo(0, -r * 0.72);
    ctx.moveTo(-r * 0.44, -r * 0.28); ctx.lineTo(0, -r * 0.75); ctx.lineTo(r * 0.44, -r * 0.28);
    ctx.moveTo(-r * 0.85, r * 0.35); ctx.lineTo(-r * 0.85, r * 0.82);
    ctx.lineTo(r * 0.85, r * 0.82); ctx.lineTo(r * 0.85, r * 0.35);
    ctx.stroke();
  } else if (kind === "check_stamp") {
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, r * 0.05);
    ctx.lineTo(-r * 0.15, r * 0.55);
    ctx.lineTo(r * 0.72, -r * 0.48);
    ctx.stroke();
  } else if (kind === "eye_reveal") {
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, 0);
    ctx.quadraticCurveTo(0, -r * 0.78, r * 0.95, 0);
    ctx.quadraticCurveTo(0, r * 0.78, -r * 0.95, 0);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "download_poster") {
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.75); ctx.lineTo(0, r * 0.38);
    ctx.moveTo(-r * 0.44, -r * 0.05); ctx.lineTo(0, r * 0.42); ctx.lineTo(r * 0.44, -r * 0.05);
    ctx.moveTo(-r * 0.85, r * 0.78); ctx.lineTo(r * 0.85, r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}
