// ChronoSpriteAtlas.js - Procedural 32-Bit Pixel-Art Portraits, Crest, Stamp & HUD Icons
// Strictly Pure Canvas 2D - Zero vector markup, Zero pictographs

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function shadeHex(hex, amt) {
  const clean = String(hex || "#888888").replace("#", "");
  const num = parseInt(clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean, 16) || 0;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (num & 255) + amt));
  return `rgb(${r}, ${g}, ${b})`;
}

export function drawBrandCrest(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 48, 48);

  // Obsidian Art Deco plaque with stepped brass frame
  px(ctx, 0, 0, 48, 48, "#080d1a");
  px(ctx, 2, 2, 44, 44, "#14203d");
  px(ctx, 2, 2, 44, 2, "#ffe17d");
  px(ctx, 2, 44, 44, 2, "#9e6d19");
  px(ctx, 2, 2, 2, 44, "#f4c553");
  px(ctx, 44, 2, 2, 44, "#b88224");

  // Stepped Art Deco Winged Hourglass
  // Left & right golden wings
  for (let i = 0; i < 4; i++) {
    px(ctx, 5 + i * 2, 16 + i * 3, 10 - i, 2, i % 2 === 0 ? "#ffe17d" : "#d99f2b");
    px(ctx, 33 - i, 16 + i * 3, 10 - i, 2, i % 2 === 0 ? "#ffe17d" : "#d99f2b");
  }

  // Hourglass top & bottom brass caps
  px(ctx, 15, 9, 18, 3, "#ffe17d");
  px(ctx, 16, 12, 16, 2, "#b88224");
  px(ctx, 16, 34, 16, 2, "#ffe17d");
  px(ctx, 15, 36, 18, 3, "#b88224");

  // Brass pillars
  px(ctx, 16, 14, 2, 20, "#d99f2b");
  px(ctx, 30, 14, 2, 20, "#b88224");

  // Crystalline hourglass bulbs & glowing cyan chronon sand
  px(ctx, 19, 14, 10, 6, "#1f3c66");
  px(ctx, 21, 20, 6, 3, "#1f3c66");
  px(ctx, 23, 23, 2, 3, "#3de8ff");
  px(ctx, 21, 26, 6, 3, "#1f3c66");
  px(ctx, 19, 29, 10, 5, "#1f3c66");

  // Glowing chronon sand
  px(ctx, 20, 17, 8, 3, "#3de8ff");
  px(ctx, 22, 20, 4, 2, "#8cf4ff");
  px(ctx, 23, 25, 2, 5, "#8cf4ff");
  px(ctx, 20, 31, 8, 3, "#3de8ff");
  px(ctx, 21, 30, 6, 1, "#c4fbff");
}

export function createHudIcon(kind) {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 18;
  c.height = 18;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  if (kind === "patience") {
    // Mini 32-bit hourglass
    px(ctx, 4, 2, 10, 2, "#ffe17d");
    px(ctx, 4, 14, 10, 2, "#d49624");
    px(ctx, 5, 4, 8, 3, "#274978");
    px(ctx, 7, 7, 4, 4, "#3de8ff");
    px(ctx, 5, 11, 8, 3, "#2ee59d");
    px(ctx, 6, 5, 6, 2, "#8cf4ff");
  } else if (kind === "combo") {
    // Pixel chronon lightning crest
    px(ctx, 9, 1, 5, 3, "#ffe17d");
    px(ctx, 7, 4, 5, 3, "#3de8ff");
    px(ctx, 5, 7, 8, 3, "#8cf4ff");
    px(ctx, 8, 10, 4, 3, "#3de8ff");
    px(ctx, 6, 13, 4, 4, "#2ee59d");
  } else if (kind === "tips") {
    // Brass tip jar with gold coin stack
    px(ctx, 5, 2, 8, 2, "#f4c553");
    px(ctx, 4, 4, 10, 12, "#1c355c");
    px(ctx, 5, 5, 8, 10, "#10203b");
    px(ctx, 6, 11, 6, 3, "#ffe17d");
    px(ctx, 6, 8, 6, 2, "#d49624");
    px(ctx, 4, 15, 10, 2, "#b88224");
  } else if (kind === "coin") {
    // Gleaming 32-bit Hub Coin
    px(ctx, 5, 2, 8, 14, "#d49624");
    px(ctx, 3, 4, 12, 10, "#f4c553");
    px(ctx, 5, 4, 8, 10, "#ffe17d");
    px(ctx, 8, 6, 2, 6, "#9e6810");
    px(ctx, 6, 5, 2, 2, "#ffffff");
  }
  return c;
}

/**
 * Draws a rich 32-bit shaded pixel-art eccentric time-traveler portrait
 * Logical grid: 44x52 pixels scaled by `scale` (e.g. scale=3 -> 132x156 px)
 */
export function drawTravelerPortrait(ctx, originX, originY, scale, client, mood = "neutral", timeSec = 0) {
  if (!client) return;
  const pal = client.palette || {
    coat: "#3b4f7d",
    trim: "#f4c553",
    hat: "#222b45",
    skin: "#f2c6a0",
    accent: "#3de8ff"
  };

  const bob = Math.round(Math.sin(timeSec * 3.4) * 1);
  const blink = (Math.floor(timeSec * 2.3 + (client.id || 0)) % 9) === 0;

  const p = (gx, gy, gw, gh, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(originX + gx * scale),
      Math.round(originY + (gy + bob) * scale),
      Math.round(gw * scale),
      Math.round(gh * scale)
    );
  };

  const skinDark = shadeHex(pal.skin, -26);
  const skinLight = shadeHex(pal.skin, 18);
  const coatDark = shadeHex(pal.coat, -32);
  const coatLight = shadeHex(pal.coat, 24);
  const hatDark = shadeHex(pal.hat, -28);
  const hatLight = shadeHex(pal.hat, 22);

  // Drop silhouette shadow
  p(7, 11, 30, 40, "rgba(4, 7, 16, 0.55)");

  // Shoulders & Period Coat
  p(6, 35, 32, 17, coatDark);
  p(8, 34, 28, 18, pal.coat);
  p(9, 34, 6, 16, coatLight);

  // Ornate lapels, cravat & brass buttons
  p(18, 34, 8, 18, "#f5efe0");
  p(20, 36, 4, 12, pal.accent);
  p(15, 35, 3, 15, pal.trim);
  p(26, 35, 3, 15, pal.trim);
  p(13, 41, 2, 2, "#ffe17d");
  p(13, 46, 2, 2, "#ffe17d");
  p(29, 41, 2, 2, "#ffe17d");
  p(29, 46, 2, 2, "#ffe17d");

  // Neck & Head with 32-bit multi-tone shading
  p(18, 30, 8, 5, skinDark);
  p(12, 16, 20, 16, skinDark);
  p(13, 15, 18, 16, pal.skin);
  p(14, 16, 5, 12, skinLight);
  // Ears
  p(10, 21, 2, 5, skinDark);
  p(32, 21, 2, 5, skinDark);

  // Hair / Sideburns framing face
  p(12, 15, 3, 7, hatDark);
  p(29, 15, 3, 7, hatDark);

  // Facial expression (Eyes, Brows, Mouth)
  if (mood === "happy") {
    // Arched cheerful brows & smiling eyes
    p(15, 19, 5, 1, "#241911");
    p(24, 19, 5, 1, "#241911");
    p(16, 21, 3, 2, "#141824");
    p(25, 21, 3, 2, "#141824");
    p(16, 21, 1, 1, "#ffffff");
    p(25, 21, 1, 1, "#ffffff");
    // Rosy cheeks & broad grin
    p(14, 24, 3, 2, "#f08c8c");
    p(27, 24, 3, 2, "#f08c8c");
    p(18, 26, 8, 3, "#6b2028");
    p(19, 26, 6, 1, "#ffffff");
  } else if (mood === "worried" || mood === "hurried") {
    // Furrowed worried brows
    p(15, 20, 2, 1, "#241911");
    p(17, 19, 3, 1, "#241911");
    p(24, 19, 3, 1, "#241911");
    p(27, 20, 2, 1, "#241911");
    // Wide anxious eyes
    p(15, 21, 4, 3, "#ffffff");
    p(25, 21, 4, 3, "#ffffff");
    p(17, 22, 2, 2, "#141824");
    p(26, 22, 2, 2, "#141824");
    // Wavy / open worried mouth
    p(19, 27, 6, 2, "#591b24");
    // Pixel sweat drop when hurried/worried
    const dropY = 18 + Math.floor((timeSec * 6) % 4);
    p(31, dropY, 2, 3, "#6bf0ff");
  } else {
    // Expectant neutral concierge client
    p(15, 19, 4, 1, "#241911");
    p(25, 19, 4, 1, "#241911");
    if (blink) {
      p(15, 22, 4, 1, "#241911");
      p(25, 22, 4, 1, "#241911");
    } else {
      p(15, 21, 4, 3, "#ffffff");
      p(25, 21, 4, 3, "#ffffff");
      p(16, 21, 2, 3, "#141c30");
      p(26, 21, 2, 3, "#141c30");
      p(16, 21, 1, 1, "#ffffff");
      p(26, 21, 1, 1, "#ffffff");
    }
    p(19, 27, 6, 1, "#6e3d34");
  }

  // Nose shadow
  p(21, 22, 2, 3, skinDark);

  // Archetype-Specific 32-Bit Historical / Sci-Fi Headgear & Props
  const arch = client.archetype || "clockmaker";
  if (arch === "clockmaker") {
    // Tall Victorian Top Hat + Brass Gear Band + Glowing Monocle
    p(9, 13, 26, 3, hatDark);
    p(13, 3, 18, 11, pal.hat);
    p(14, 3, 5, 10, hatLight);
    p(13, 11, 18, 2, pal.trim);
    p(20, 10, 4, 3, "#ffe17d");
    // Brass monocle over right eye
    p(24, 20, 6, 1, "#ffe17d");
    p(24, 24, 6, 1, "#ffe17d");
    p(24, 20, 1, 5, "#ffe17d");
    p(29, 20, 1, 8, "#d49624");
  } else if (arch === "explorer") {
    // Expedition Pith / Fedora + Brass Chrono-Goggles on Brim
    p(7, 13, 30, 3, hatDark);
    p(11, 7, 22, 7, pal.hat);
    p(13, 7, 7, 6, hatLight);
    p(12, 10, 20, 3, "#4a3319");
    // Goggle lenses on hat
    p(14, 9, 6, 4, "#ffe17d");
    p(24, 9, 6, 4, "#ffe17d");
    p(15, 10, 4, 2, pal.accent);
    p(25, 10, 4, 2, pal.accent);
  } else if (arch === "scholar") {
    // Imperial Scholar Cap + Jade Hairpin
    p(11, 9, 22, 7, pal.hat);
    p(15, 5, 14, 5, hatDark);
    p(8, 11, 4, 2, pal.trim);
    p(32, 11, 4, 2, pal.trim);
    p(20, 7, 4, 4, pal.accent);
    p(12, 14, 20, 2, pal.trim);
  } else if (arch === "aviator") {
    // Steampunk Leather Flight Cap + Earflaps + Sky Goggles
    p(11, 8, 22, 8, pal.hat);
    p(10, 15, 3, 11, hatDark);
    p(31, 15, 3, 11, hatDark);
    p(13, 10, 7, 5, "#d49624");
    p(24, 10, 7, 5, "#d49624");
    p(14, 11, 5, 3, "#4ce4ff");
    p(25, 11, 5, 3, "#4ce4ff");
  } else if (arch === "noble") {
    // Velvet Coronet / Plumed Tricorn + Jewel Crest
    p(8, 11, 28, 5, pal.hat);
    p(12, 7, 20, 5, hatLight);
    p(10, 14, 24, 2, pal.trim);
    // Feather plume
    p(28, 3, 6, 6, "#fff5db");
    p(30, 5, 5, 5, pal.accent);
    p(20, 11, 4, 4, "#ffe17d");
  } else if (arch === "chef") {
    // Tall Pleated Toque Blanche + Golden Trim
    p(12, 12, 20, 4, "#dcd6c8");
    p(10, 4, 24, 9, pal.hat);
    p(13, 3, 18, 3, "#ffffff");
    p(16, 6, 1, 6, "#cfc7b4");
    p(22, 6, 1, 6, "#cfc7b4");
    p(27, 6, 1, 6, "#cfc7b4");
    p(12, 14, 20, 2, pal.trim);
  } else if (arch === "musician") {
    // 1920s Harlem Trilby + Gold Ribbon + Mustache
    p(8, 13, 28, 2, hatDark);
    p(12, 7, 20, 7, pal.hat);
    p(14, 7, 6, 5, hatLight);
    p(12, 11, 20, 2, pal.trim);
    p(18, 25, 8, 1, "#1e1612");
  } else if (arch === "diver") {
    // Brass Aqua-Dome Crest & Porthole Beacon
    p(10, 7, 24, 9, pal.hat);
    p(12, 8, 20, 6, hatLight);
    p(18, 8, 8, 5, "#ffe17d");
    p(19, 9, 6, 3, pal.accent);
    p(8, 32, 28, 4, "#d49624");
  } else if (arch === "futurist") {
    // Cyber-Chrono Holo Visor & Twin Antennae
    p(11, 8, 22, 7, pal.hat);
    p(8, 12, 2, 11, pal.trim);
    p(34, 12, 2, 11, pal.trim);
    p(8, 7, 2, 6, pal.accent);
    p(34, 7, 2, 6, pal.accent);
    // Translucent cyan holo-visor across eyes
    ctx.fillStyle = "rgba(61, 232, 255, 0.42)";
    ctx.fillRect(
      Math.round(originX + 13 * scale),
      Math.round(originY + (20 + bob) * scale),
      Math.round(18 * scale),
      Math.round(4 * scale)
    );
    p(13, 20, 18, 1, "#8cf4ff");
  }
}

/**
 * Draws the physical 32-bit Mahogany & Brass Concierge Stamp slamming down
 */
export function drawBrassStampTool(ctx, centerX, targetY, slamT) {
  if (slamT <= 0 || slamT >= 1) return;
  // slamT: 0..0.38 fast slam down, 0.38..0.62 hold on ticket, 0.62..1.0 retract up
  let lift = 0;
  let squash = 1;
  if (slamT < 0.35) {
    const k = slamT / 0.35;
    lift = (1 - k * k) * 145;
  } else if (slamT < 0.58) {
    lift = 0;
    squash = 0.92;
  } else {
    const k = (slamT - 0.58) / 0.42;
    lift = k * k * 155;
  }

  const y = Math.round(targetY - lift);
  const x = Math.round(centerX);

  ctx.save();
  // Contact shadow on boarding pass
  const shadowAlpha = Math.max(0.08, 0.45 * (1 - lift / 160));
  ctx.fillStyle = `rgba(10, 8, 4, ${shadowAlpha.toFixed(2)})`;
  ctx.fillRect(x - 48, targetY + 6, 96, 14);

  // Brass stamp base plate
  const plateH = Math.round(14 * squash);
  px(ctx, x - 46, y - plateH, 92, plateH, "#b88224");
  px(ctx, x - 44, y - plateH, 88, 4, "#ffe17d");
  px(ctx, x - 48, y - 4, 96, 4, "#5c3d0c");

  // Brass collar neck
  px(ctx, x - 18, y - plateH - 16, 36, 16, "#d49624");
  px(ctx, x - 14, y - plateH - 16, 10, 16, "#ffe17d");

  // Polished mahogany handle knob
  px(ctx, x - 22, y - plateH - 54, 44, 38, "#4d1e16");
  px(ctx, x - 18, y - plateH - 58, 36, 42, "#6e2c20");
  px(ctx, x - 12, y - plateH - 54, 10, 32, "#9c4434");
  ctx.restore();
}
