// Procedural 2.5D Sticky Notes, Card Formats, Fasteners, Stamp Reactions & Canvas Icons
// 12+ tactile physical paper/card formats, 8 fasteners, 4 procedural reaction stamps,
// and 100% vector-free Canvas icons (including the Add Picture SLR camera glyph).
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

export const NOTE_FORMAT_CATALOG = Object.freeze([
  { id: "classic_sticky", label: "Classic Sticky", defaultW: 256, defaultH: 228 },
  { id: "ruled_index", label: "Ruled Index Card", defaultW: 272, defaultH: 214 },
  { id: "polaroid_frame", label: "Instant Polaroid", defaultW: 254, defaultH: 292 },
  { id: "torn_notebook", label: "Torn Notebook Memo", defaultW: 258, defaultH: 238 },
  { id: "kraft_tag", label: "Kraft Parcel Tag", defaultW: 248, defaultH: 244 },
  { id: "chalk_slate", label: "Chalkboard Slate", defaultW: 264, defaultH: 224 },
  { id: "blueprint_spec", label: "Blueprint Spec Card", defaultW: 270, defaultH: 222 },
  { id: "speech_bubble", label: "Speech Bubble", defaultW: 266, defaultH: 236 },
  { id: "holo_vip", label: "Holographic VIP", defaultW: 270, defaultH: 232 },
  { id: "neon_acrylic", label: "Neon Glow Acrylic", defaultW: 266, defaultH: 228 },
  { id: "ribbon_banner", label: "Ribbon Banner Header", defaultW: 410, defaultH: 136 },
  { id: "botanical_leaf", label: "Botanical Parchment", defaultW: 262, defaultH: 236 }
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

// Image cache for attached photos / Polaroid wells
const _imageCache = new Map();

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
  if (post?.sealed) return "Mystery Note";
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

export function getNoteDimensions(post) {
  const fmtId = post?.image_url && (!post.note_format || post.note_format === "classic_sticky")
    ? "polaroid_frame"
    : post?.note_format || "classic_sticky";
  const meta = FORMAT_MAP.get(fmtId) || FORMAT_MAP.get("classic_sticky");
  const hasImg = Boolean(post?.image_url) && fmtId !== "polaroid_frame" && fmtId !== "ribbon_banner";
  return {
    formatId: meta.id,
    w: meta.defaultW,
    h: meta.defaultH + (hasImg ? 92 : 0)
  };
}

function wrapCanvasLines(ctx, text, maxWidth, maxLines = 6) {
  const raw = String(text || "").trim();
  if (!raw) return [];
  const paragraphs = raw.split(/\n+/);
  const lines = [];

  for (const para of paragraphs) {
    // Support both English space-delimited words and CJK characters cleanly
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

// Renders a single 2.5D note + fastener + photo + author plate + stamp bar, returning hit zones in local coords
export function drawPinboardNote(ctx, post, state, opts = {}) {
  const { time = 0, isSpotlighted = false, isAdmin = false, isHovered = false, onImageLoad = null } = opts;
  const { formatId, w, h } = getNoteDimensions(post);
  const hw = w * 0.5;
  const hh = h * 0.5;
  const lift = state?.lift || 0;

  ctx.save();
  ctx.translate(state.x, state.y);
  ctx.rotate((state.baseRot || 0) + (state.swingAngle || 0));
  ctx.scale(state.scaleX || 1, state.scaleY || 1);

  // 1. Spotlight Golden Halo & Rotating Studio Rays (Layer 3 World Space)
  if (isSpotlighted) {
    ctx.save();
    const pulse = 0.85 + 0.15 * Math.sin(time * 3.4);
    const halo = ctx.createRadialGradient(0, 0, Math.min(hw, hh) * 0.6, 0, 0, Math.max(hw, hh) * 1.65);
    halo.addColorStop(0, `rgba(253, 224, 71, ${(0.42 * pulse).toFixed(2)})`);
    halo.addColorStop(0.6, "rgba(245, 158, 11, 0.16)");
    halo.addColorStop(1, "rgba(245, 158, 11, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(hw, hh) * 1.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-hw - 10, -hh - 10, w + 20, h + 20, 16);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Realistic 2.5D Contact & Lifted Curl Drop Shadow
  const shadowOffX = 4 + lift * 10;
  const shadowOffY = 8 + lift * 18;
  ctx.save();
  ctx.fillStyle = `rgba(8, 12, 22, ${(0.26 - lift * 0.06).toFixed(2)})`;
  if (formatId === "classic_sticky") {
    // Curved corner-peel shadow under bottom-right corner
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

  // 3. Draw Physical Card Body for each of the 12 Styles
  const darkCard =
    formatId === "chalk_slate" ||
    formatId === "blueprint_spec" ||
    formatId === "neon_acrylic";
  drawCardBodyByFormat(ctx, formatId, post.card_color || "#fff9c4", -hw, -hh, w, h, time);

  // Hover rim highlight
  if (isHovered && !isSpotlighted) {
    ctx.strokeStyle = darkCard ? "rgba(125, 211, 252, 0.7)" : "rgba(245, 158, 11, 0.65)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, w, h, 8);
    ctx.stroke();
  }

  // 4. Sealed Mystery Overlay if board is in Mystery Reveal mode for classmates
  if (post.sealed) {
    drawMysteryEnvelopeOverlay(ctx, -hw, -hh, w, h, darkCard);
    drawFastener(ctx, post.fastener_type || "pin_ruby", 0, -hh + 10);
    ctx.restore();
    return { w, h, stamps: [], spotlightBtn: null };
  }

  // 5. Pending Moderation Ribbon (if student viewing own pending post)
  if (post.status === "pending") {
    ctx.fillStyle = "rgba(245, 158, 11, 0.92)";
    ctx.beginPath();
    ctx.roundRect(-hw + 12, -hh + 14, 98, 20, 6);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 10px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("AWAITING CHECK", -hw + 18, -hh + 24);
  }

  // Golden Pin / Vocab Star / Word Wizard diegetic corner ribbon
  if (post.is_golden_pin) {
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.roundRect(-hw + 12, -hh + 14, 84, 20, 6);
    ctx.fill();
    ctx.fillStyle = "#fffbeb";
    ctx.font = "800 10px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("GOLDEN PIN", -hw + 20, -hh + 24);
  }

  // 6. Content Layout: Attached Picture / Polaroid Photo Well + Typography
  let textTop = -hh + 34;
  let textMaxLines = formatId === "ribbon_banner" ? 2 : 6;
  const imgUrl = post.image_thumb_url || post.image_url || "";

  if (formatId === "polaroid_frame") {
    const wellX = -hw + 16;
    const wellY = -hh + 20;
    const wellW = w - 32;
    const wellH = 162;
    drawPhotoWell(ctx, imgUrl, wellX, wellY, wellW, wellH, onImageLoad);
    textTop = wellY + wellH + 14;
    textMaxLines = 3;
  } else if (imgUrl && formatId !== "ribbon_banner") {
    const wellX = -hw + 16;
    const wellY = -hh + 30;
    const wellW = w - 32;
    const wellH = 104;
    drawPhotoWell(ctx, imgUrl, wellX, wellY, wellW, wellH, onImageLoad);
    textTop = wellY + wellH + 12;
    textMaxLines = 4;
  } else if (formatId === "kraft_tag") {
    textTop = -hh + 48;
  } else if (formatId === "ribbon_banner") {
    textTop = -hh + 32;
  }

  // Body Text
  const textColor = darkCard ? "#f8fafc" : "#1e293b";
  ctx.fillStyle = textColor;
  const fontSize = formatId === "ribbon_banner" ? 18 : formatId === "polaroid_frame" ? 13.5 : 14.5;
  const fontWeight = formatId === "ribbon_banner" ? "800" : "600";
  ctx.font = `${fontWeight} ${fontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textAlign = formatId === "ribbon_banner" ? "center" : "left";
  ctx.textBaseline = "top";

  const padX = formatId === "ruled_index" ? 34 : formatId === "torn_notebook" ? 30 : 18;
  const lines = wrapCanvasLines(ctx, post.body_text, w - padX - 18, textMaxLines);
  const lineH = fontSize * 1.36;
  lines.forEach((ln, idx) => {
    const lx = formatId === "ribbon_banner" ? 0 : -hw + padX;
    ctx.fillText(ln, lx, textTop + idx * lineH);
  });

  // 7. Author Plate: [display name] · [class number] (or Mr Tai · Staff)
  const authorText = formatAuthorPlate(post);
  const footerY = hh - (formatId === "ribbon_banner" ? 26 : 52);
  ctx.fillStyle = darkCard ? "rgba(186, 230, 253, 0.88)" : "rgba(51, 65, 85, 0.88)";
  ctx.font = "700 11.5px system-ui, -apple-system, sans-serif";
  ctx.textAlign = formatId === "ribbon_banner" ? "center" : "left";
  ctx.textBaseline = "middle";
  ctx.fillText(authorText, formatId === "ribbon_banner" ? 0 : -hw + 16, footerY);

  // Comment count pill on right of author plate
  const commentCount = Array.isArray(post.comments) ? post.comments.length : 0;
  if (commentCount > 0 && formatId !== "ribbon_banner") {
    ctx.textAlign = "right";
    ctx.fillStyle = darkCard ? "rgba(148, 163, 184, 0.9)" : "rgba(71, 85, 105, 0.85)";
    ctx.font = "700 11px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${commentCount} ${commentCount === 1 ? "reply" : "replies"}`, hw - 16, footerY);
  }

  // 8. Tactile Procedural Stamp Reaction Strip (Gold Star, Applause, Lightbulb, Heart)
  const stampHitZones = [];
  if (formatId !== "ribbon_banner" && post.status === "approved") {
    const stripY = hh - 23;
    const reactions = post.reactions || { star: 0, applause: 0, lightbulb: 0, heart: 0 };
    const mySet = new Set(post.myReactions || []);
    const btnW = (w - 32 - 12) / 4;

    REACTION_STAMPS.forEach((st, idx) => {
      const bx = -hw + 16 + idx * (btnW + 4);
      const by = stripY - 12;
      const bh = 24;
      const count = Number(reactions[st.id] || 0);
      const active = mySet.has(st.id);
      const bounce = state?.stampSprings?.[st.id]?.s || 1;

      ctx.save();
      ctx.translate(bx + btnW * 0.5, by + bh * 0.5);
      ctx.scale(bounce, bounce);

      ctx.fillStyle = active
        ? darkCard
          ? "rgba(250, 204, 21, 0.26)"
          : "rgba(15, 23, 42, 0.13)"
        : darkCard
          ? "rgba(255, 255, 255, 0.08)"
          : "rgba(15, 23, 42, 0.055)";
      ctx.beginPath();
      ctx.roundRect(-btnW * 0.5, -bh * 0.5, btnW, bh, 7);
      ctx.fill();

      if (active) {
        ctx.strokeStyle = st.color;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      drawStampGlyph(ctx, st.id, -btnW * 0.5 + 12, 0, 6.2, st.color);

      ctx.fillStyle = darkCard ? "#f1f5f9" : "#1e293b";
      ctx.font = "800 10.5px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(String(count), -btnW * 0.5 + 22, 0.5);
      ctx.restore();

      stampHitZones.push({
        type: st.id,
        x: bx,
        y: by,
        w: btnW,
        h: bh
      });
    });
  }

  // 9. Teacher Spotlight Note Toggle Button (top-right corner of card)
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

  // 10. Top Physical Fastener (3D Push-Pin, Washi Tape, or Metallic Paperclip)
  if (formatId !== "kraft_tag") {
    drawFastener(ctx, post.fastener_type || "pin_ruby", 0, -hh + 8);
  }

  ctx.restore();
  return { w, h, stamps: stampHitZones, spotlightBtn };
}

// Glow contribution to downsampled offscreen bloom canvas for Neon, Holo VIP & Spotlighted notes
export function drawNoteGlow(glowCtx, post, state, cam, viewW, viewH, scaleX, scaleY, isSpotlighted) {
  const fmt = post.note_format || "classic_sticky";
  if (!isSpotlighted && fmt !== "neon_acrylic" && fmt !== "holo_vip" && !post.is_golden_pin) return;

  const sc = cam.worldToScreen(state.x, state.y, viewW, viewH);
  const { w, h } = getNoteDimensions(post);
  const gw = w * cam.zoom * scaleX;
  const gh = h * cam.zoom * scaleY;

  glowCtx.save();
  glowCtx.translate(sc.x * scaleX, sc.y * scaleY);
  const color = isSpotlighted
    ? "rgba(253, 224, 71, 0.52)"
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

    // Subtle top adhesive strip & bottom corner peel curl fold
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
    // Red top header rule + vertical left margin rule
    ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y + 32);
    ctx.lineTo(x + w, y + 32);
    ctx.moveTo(x + 26, y);
    ctx.lineTo(x + 26, y + h);
    ctx.stroke();
    // Crisp cyan horizontal lines
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1;
    for (let ly = y + 52; ly < y + h - 24; ly += 20) {
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.lineTo(x + w, ly);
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
    // Procedural serrated top perforation edge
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

    // Spiral punch holes along left margin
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

    // Reinforced parcel eyelet & looped twine tie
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
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + h);
      ctx.stroke();
    }
    for (let gy = y + 18; gy < y + h; gy += 18) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
    // Technical corner L-ticks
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
    // Callout tail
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

    // Moving diagonal iridescent foil sheen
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
    // Procedural corner pressed-leaf sprigs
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

function drawPhotoWell(ctx, url, x, y, w, h, onImageLoad) {
  ctx.save();
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.clip();

  const img = getCachedNoteImage(url, onImageLoad);
  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    // Aspect-fill crop inside the sunken photo well
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const wellRatio = w / h;
    let dw = w;
    let dh = h;
    let dx = x;
    let dy = y;
    if (imgRatio > wellRatio) {
      dw = h * imgRatio;
      dx = x - (dw - w) * 0.5;
    } else {
      dh = w / imgRatio;
      dy = y - (dh - h) * 0.5;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    // Developing Polaroid placeholder shimmer (zero emojis, zero SVGs)
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, "#1e293b");
    g.addColorStop(1, "#334155");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    drawProceduralGlyph(ctx, "camera", x + w * 0.5, y + h * 0.5, 18, "rgba(148, 163, 184, 0.55)");
  }

  // Sunken inner shadow + glossy reflection diagonal
  ctx.strokeStyle = "rgba(0, 0, 0, 0.32)";
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  const gloss = ctx.createLinearGradient(x, y, x + w * 0.6, y + h * 0.6);
  gloss.addColorStop(0, "rgba(255, 255, 255, 0.18)");
  gloss.addColorStop(0.45, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = gloss;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawMysteryEnvelopeOverlay(ctx, x, y, w, h, darkCard) {
  ctx.save();
  ctx.strokeStyle = darkCard ? "rgba(125, 211, 252, 0.4)" : "rgba(100, 116, 139, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 16);
  ctx.lineTo(x + w * 0.5, y + h * 0.48);
  ctx.lineTo(x + w - 12, y + 16);
  ctx.stroke();

  // Wax seal medallion
  const cx = x + w * 0.5;
  const cy = y + h * 0.48;
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();
  drawProceduralGlyph(ctx, "lock", cx, cy, 8, "#fef2f2");

  ctx.fillStyle = darkCard ? "#e2e8f0" : "#334155";
  ctx.font = "800 13px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SEALED MYSTERY NOTE", cx, cy + 42);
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
    // Serrated tape ends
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
    // Metallic bent-wire paperclip looped over top card edge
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
    // 3D Glossy Push-Pin with cast shadow & metallic pin point
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.beginPath();
    ctx.ellipse(4, 6, 8.5, 6.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Lower collar
    ctx.fillStyle = spec.dark;
    ctx.beginPath();
    ctx.arc(0, 2, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Upper glossy dome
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

function drawStampGlyph(ctx, type, cx, cy, r, color) {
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
    // Crisp thumbs-up / applause emblem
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

// High-DPI Procedural Icon Painter for DOM <canvas> buttons (Add Picture camera, speaker, spotlight, etc.)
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
    // Tactile SLR Camera glyph for "Add Picture"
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

    // Lens ring + coated glass reflection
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
  } else if (kind === "plus_note") {
    ctx.beginPath();
    ctx.roundRect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8, r * 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.46);
    ctx.lineTo(0, r * 0.46);
    ctx.moveTo(-r * 0.46, 0);
    ctx.lineTo(r * 0.46, 0);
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
      ctx.moveTo(r * 0.32, -r * 0.36);
      ctx.lineTo(r * 0.92, r * 0.36);
      ctx.moveTo(r * 0.92, -r * 0.36);
      ctx.lineTo(r * 0.32, r * 0.36);
      ctx.stroke();
    }
  } else if (kind === "spotlight") {
    // Studio spotlight rays + star core
    drawStampGlyph(ctx, "star", 0, 0, r * 0.95, color);
  } else if (kind === "teacher_sliders") {
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      const y = i * r * 0.58;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, y);
      ctx.lineTo(r * 0.85, y);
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
    ctx.moveTo(0, r * 0.35);
    ctx.lineTo(0, -r * 0.72);
    ctx.moveTo(-r * 0.44, -r * 0.28);
    ctx.lineTo(0, -r * 0.75);
    ctx.lineTo(r * 0.44, -r * 0.28);
    ctx.moveTo(-r * 0.85, r * 0.35);
    ctx.lineTo(-r * 0.85, r * 0.82);
    ctx.lineTo(r * 0.85, r * 0.82);
    ctx.lineTo(r * 0.85, r * 0.35);
    ctx.stroke();
  }
  ctx.restore();
}
