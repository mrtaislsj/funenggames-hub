// Multi-Frame Authentic Gen V Animated Sprite Sheet Engine (Normal + Shiny + Animated Kirby)
class SpriteEngine {
  constructor() {
    this.statics = {};      // code -> HTMLImageElement | HTMLCanvasElement
    this.shinyStatics = {}; // code -> HTMLImageElement | HTMLCanvasElement
    this.sheets = {};       // code -> HTMLImageElement | HTMLCanvasElement
    this.shinySheets = {};  // code -> HTMLImageElement | HTMLCanvasElement
    this.silhouettes = {};  // code -> HTMLCanvasElement
    this.backgrounds = {};  // biomeKey -> HTMLImageElement
    this.bgLoaded = {};
    this.meta = typeof SPRITE_SHEET_META !== "undefined" ? SPRITE_SHEET_META : {};

    this._bakeAnimatedKirby();
    this._preloadBiomes();
    this._preloadStaticThumbnails();
  }

  _preloadBiomes() {
    Object.entries(BIOME_CONFIG).forEach(([key, cfg]) => {
      const img = new Image();
      img.onload = () => {
        this.backgrounds[key] = img;
        this.bgLoaded[key] = true;
      };
      img.onerror = () => {
        this.bgLoaded[key] = false;
      };
      img.src = cfg.bgFile;
    });
  }

  _preloadStaticThumbnails() {
    POKEMON_ROSTER.forEach((entry) => {
      if (entry.code === "060") return; // Kirby already baked
      const img = new Image();
      img.onload = () => {
        this.statics[entry.code] = img;
        this.silhouettes[entry.code] = this._makeSilhouette(img);
      };
      img.onerror = () => {
        // Fallback remote Gen V PNG if local missing
        const fallback = new Image();
        fallback.crossOrigin = "anonymous";
        fallback.onload = () => {
          this.statics[entry.code] = fallback;
          this.silhouettes[entry.code] = this._makeSilhouette(fallback);
        };
        fallback.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/${entry.nationalId}.png`;
      };
      img.src = `assets/pokemon/${entry.code}.png`;

      const simg = new Image();
      simg.onload = () => {
        this.shinyStatics[entry.code] = simg;
      };
      simg.src = `assets/pokemon/${entry.code}_shiny.png`;
    });
  }

  // Loads animated horizontal sprite sheet on demand & caches it
  ensureSheetLoaded(code, isShiny = false) {
    if (code === "060") return;
    const cache = isShiny ? this.shinySheets : this.sheets;
    if (cache[code]) return;

    const img = new Image();
    img.dataset.loading = "1";
    cache[code] = img;
    img.onload = () => {
      img.dataset.loaded = "1";
    };
    img.src = isShiny
      ? `assets/pokemon/${code}_shiny_sheet.png`
      : `assets/pokemon/${code}_sheet.png`;
  }

  // Returns { image, sx, sy, sw, sh } for the exact authentic frame at timeSec
  getAnimatedFrame(code, isShiny = false, timeSec = 0) {
    this.ensureSheetLoaded(code, isShiny);

    if (code === "060") {
      const sheet = isShiny ? this.shinySheets["060"] : this.sheets["060"];
      const fw = 56, fh = 56, frames = 4;
      const idx = Math.floor(timeSec * 6.5) % frames;
      return { image: sheet, sx: idx * fw, sy: 0, sw: fw, sh: fh };
    }

    const sheet = isShiny ? this.shinySheets[code] : this.sheets[code];
    const entryMeta = this.meta[code] ? (isShiny ? this.meta[code].shiny : this.meta[code].normal) : null;

    if (sheet && sheet.dataset.loaded === "1" && entryMeta && entryMeta.frames > 0) {
      const durs = entryMeta.durations;
      let totalMs = entryMeta._totalMs;
      if (!totalMs) {
        totalMs = durs.reduce((a, b) => a + b, 0) || 1000;
        entryMeta._totalMs = totalMs;
      }
      const tMs = (timeSec * 1000) % totalMs;
      let acc = 0;
      let frameIdx = 0;
      for (let i = 0; i < durs.length; i++) {
        acc += durs[i];
        if (tMs < acc) {
          frameIdx = i;
          break;
        }
      }
      return {
        image: sheet,
        sx: frameIdx * entryMeta.fw,
        sy: 0,
        sw: entryMeta.fw,
        sh: entryMeta.fh
      };
    }

    // Fallback to static thumbnail while sheet streams in
    const st = isShiny ? (this.shinyStatics[code] || this.statics[code]) : this.statics[code];
    if (st && (st.naturalWidth > 0 || st.width > 0)) {
      const w = st.naturalWidth || st.width;
      const h = st.naturalHeight || st.height;
      return { image: st, sx: 0, sy: 0, sw: w, sh: h };
    }
    return null;
  }

  getStaticSprite(code, caught = true, isShiny = false) {
    if (!caught) return this.silhouettes[code] || null;
    if (isShiny && this.shinyStatics[code]) return this.shinyStatics[code];
    return this.statics[code] || null;
  }

  _makeSilhouette(sourceImg) {
    const w = sourceImg.naturalWidth || sourceImg.width || 48;
    const h = sourceImg.naturalHeight || sourceImg.height || 48;
    const sil = document.createElement("canvas");
    sil.width = w;
    sil.height = h;
    const sctx = sil.getContext("2d");
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(sourceImg, 0, 0);
    sctx.globalCompositeOperation = "source-in";
    sctx.fillStyle = "#1d2e4d";
    sctx.fillRect(0, 0, w, h);
    return sil;
  }

  // Hand-crafted 4-frame 56x56 pixel-art Kirby riding a shimmering Warp Star (Normal + Shiny!)
  _bakeAnimatedKirby() {
    const buildSheet = (shiny) => {
      const fw = 56, fh = 56, frames = 4;
      const c = document.createElement("canvas");
      c.width = fw * frames;
      c.height = fh;
      const ctx = c.getContext("2d");

      const bodyMain = shiny ? "#38bdf8" : "#ff85b3";
      const bodyHi   = shiny ? "#bae6fd" : "#fbcfe8";
      const bodyShad = shiny ? "#0284c7" : "#f43f5e";
      const outline  = shiny ? "#082f49" : "#500724";
      const shoeMain = shiny ? "#f59e0b" : "#e11d48";
      const shoeHi   = shiny ? "#fef08a" : "#fda4af";
      const cheek    = shiny ? "#0369a1" : "#e11d48";
      const starCol  = shiny ? "#fef08a" : "#fbbf24";

      for (let f = 0; f < frames; f++) {
        const ox = f * fw;
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(ox + x, y, w, h);
        };
        const armWave = f === 1 ? -2 : f === 3 ? 1 : 0;
        const starBob = f % 2 === 0 ? 0 : 1;

        // Warp Star
        const starPts = [
          [28, 34 + starBob], [32, 39 + starBob], [44, 39 + starBob], [35, 44 + starBob], [38, 51 + starBob],
          [28, 47 + starBob], [18, 51 + starBob], [21, 44 + starBob], [12, 39 + starBob], [24, 39 + starBob]
        ];
        ctx.fillStyle = "#78350f";
        ctx.beginPath();
        starPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(ox + x, y) : ctx.lineTo(ox + x, y)));
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = starCol;
        ctx.beginPath();
        starPts.forEach(([x, y], i) => {
          const ix = 28 + (x - 28) * 0.84;
          const iy = 42 + starBob + (y - (42 + starBob)) * 0.84;
          i === 0 ? ctx.moveTo(ox + ix, iy) : ctx.lineTo(ox + ix, iy);
        });
        ctx.closePath();
        ctx.fill();

        px(25, 38 + starBob, 5, 3, "#fef9c3");
        px(19, 41 + starBob, 5, 2, "#fde047");

        // Sparkle stars around Warp Star
        if (f % 2 === 0) {
          px(6, 32, 3, 1, "#fef08a"); px(7, 31, 1, 3, "#fef08a");
          px(46, 28, 3, 1, "#ffffff"); px(47, 27, 1, 3, "#ffffff");
        } else {
          px(9, 26, 3, 1, "#ffffff"); px(10, 25, 1, 3, "#ffffff");
          px(44, 35, 3, 1, "#fef08a"); px(45, 34, 1, 3, "#fef08a");
        }

        // Shoes
        px(16, 32, 8, 5, "#4c0519");
        px(17, 33, 6, 3, shoeMain);
        px(18, 33, 2, 1, shoeHi);
        px(32, 32, 8, 5, "#4c0519");
        px(33, 33, 6, 3, shoeMain);
        px(34, 33, 2, 1, shoeHi);

        // Waving Arms
        px(10, 15 + armWave, 7, 6, outline);
        px(11, 16 + armWave, 5, 4, bodyMain);
        px(12, 16 + armWave, 2, 2, bodyHi);
        px(39, 19 - armWave, 7, 6, outline);
        px(39, 20 - armWave, 5, 4, bodyMain);
        px(40, 20 - armWave, 2, 2, bodyHi);

        // 4-Tone Shaded Round Body
        const cx = 28, cy = 23, r = 12.2;
        for (let y = 9; y <= 37; y++) {
          for (let x = 14; x <= 42; x++) {
            const dx = x - cx;
            const dy = y - cy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= r + 1.0) {
              if (dist > r - 0.15) ctx.fillStyle = outline;
              else if (dy > 5.8) ctx.fillStyle = bodyShad;
              else if (dx < -3 && dy < -3) ctx.fillStyle = bodyHi;
              else ctx.fillStyle = bodyMain;
              ctx.fillRect(ox + x, y, 1, 1);
            }
          }
        }

        // Sparkling Eyes (blink on frame 2!)
        if (f === 2) {
          px(22, 20, 4, 2, "#090d16");
          px(30, 20, 4, 2, "#090d16");
        } else {
          px(23, 17, 3, 6, "#090d16");
          px(24, 18, 1, 2, "#ffffff");
          px(24, 21, 1, 1, "#38bdf8");
          px(30, 17, 3, 6, "#090d16");
          px(31, 18, 1, 2, "#ffffff");
          px(31, 21, 1, 1, "#38bdf8");
        }

        // Rosy Cheeks & Happy Mouth
        px(18, 23, 3, 2, cheek);
        px(35, 23, 3, 2, cheek);
        px(26, 25, 4, 3, "#881337");
        px(27, 26, 2, 2, "#fb7185");
      }
      return c;
    };

    const normSheet = buildSheet(false);
    const shinySheet = buildSheet(true);
    this.sheets["060"] = normSheet;
    this.shinySheets["060"] = shinySheet;

    // Extract frame 0 as static thumbnail
    const extractFirst = (sheet) => {
      const thumb = document.createElement("canvas");
      thumb.width = 56;
      thumb.height = 56;
      thumb.getContext("2d").drawImage(sheet, 0, 0, 56, 56, 0, 0, 56, 56);
      return thumb;
    };
    this.statics["060"] = extractFirst(normSheet);
    this.shinyStatics["060"] = extractFirst(shinySheet);
    this.silhouettes["060"] = this._makeSilhouette(this.statics["060"]);
  }
}
