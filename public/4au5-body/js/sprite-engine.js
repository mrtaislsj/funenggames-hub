// Loads crisp 16-bit Gen V / local sprites + hand-crafted pixel-art Kirby riding a Warp Star
class SpriteEngine {
  constructor() {
    this.sprites = {};      // code -> HTMLCanvasElement
    this.silhouettes = {};  // code -> HTMLCanvasElement
    this.backgrounds = {};  // biomeKey -> HTMLImageElement
    this.bgLoaded = {};
    this._bakeKirbySprite();
    this._preloadAssets();
  }

  _preloadAssets() {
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

    POKEMON_ROSTER.forEach((entry) => {
      if (entry.code === "031") return; // Kirby is pre-baked in pixel art
      this._loadPokemonSprite(entry);
    });
  }

  _loadPokemonSprite(entry) {
    const localUrl = `assets/pokemon/${entry.code}.png`;
    const gen5Url = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/${entry.nationalId}.png`;
    const stdUrl = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${entry.nationalId}.png`;

    const sources = [localUrl, gen5Url, stdUrl];
    const tryIndex = (idx) => {
      if (idx >= sources.length) {
        const fallback = this._makeFallbackMon(entry);
        this.sprites[entry.code] = fallback;
        this.silhouettes[entry.code] = this._makeSilhouette(fallback);
        return;
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const trimmed = this._trimAndBake(img);
        this.sprites[entry.code] = trimmed;
        this.silhouettes[entry.code] = this._makeSilhouette(trimmed);
      };
      img.onerror = () => tryIndex(idx + 1);
      img.src = sources[idx];
    };

    tryIndex(0);
  }

  _trimAndBake(img) {
    const tmp = document.createElement("canvas");
    tmp.width = img.width;
    tmp.height = img.height;
    const tctx = tmp.getContext("2d");
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(img, 0, 0);

    try {
      const { data, width, height } = tctx.getImageData(0, 0, tmp.width, tmp.height);
      let minX = width, minY = height, maxX = 0, maxY = 0, found = false;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (data[(y * width + x) * 4 + 3] > 15) {
            found = true;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (!found) return tmp;

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      const out = document.createElement("canvas");
      out.width = cropW;
      out.height = cropH;
      const octx = out.getContext("2d");
      octx.imageSmoothingEnabled = false;
      octx.drawImage(tmp, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
      return out;
    } catch (err) {
      return tmp;
    }
  }

  _makeSilhouette(sourceCanvas) {
    const sil = document.createElement("canvas");
    sil.width = sourceCanvas.width;
    sil.height = sourceCanvas.height;
    const sctx = sil.getContext("2d");
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(sourceCanvas, 0, 0);
    sctx.globalCompositeOperation = "source-in";
    sctx.fillStyle = "#1e293b";
    sctx.fillRect(0, 0, sil.width, sil.height);
    return sil;
  }

  _makeFallbackMon(entry) {
    const c = document.createElement("canvas");
    c.width = 40;
    c.height = 40;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(20, 22, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = entry.aura;
    ctx.beginPath();
    ctx.arc(20, 22, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(15, 18, 3, 5);
    ctx.fillRect(22, 18, 3, 5);
    return c;
  }

  // Hand-crafted 48x48 16-bit pixel-art Kirby riding a golden Warp Star
  _bakeKirbySprite() {
    const c = document.createElement("canvas");
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext("2d");

    const px = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };

    const starPts = [
      [24, 30], [28, 35], [39, 35], [31, 40], [34, 46],
      [24, 42], [14, 46], [17, 40], [9, 35], [20, 35]
    ];
    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    starPts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    starPts.forEach(([x, y], i) => {
      const ix = 24 + (x - 24) * 0.84;
      const iy = 38 + (y - 38) * 0.84;
      i === 0 ? ctx.moveTo(ix, iy) : ctx.lineTo(ix, iy);
    });
    ctx.closePath();
    ctx.fill();

    px(22, 34, 4, 3, "#fef9c3");
    px(16, 36, 5, 2, "#fde047");

    // Red Shoes
    px(13, 28, 7, 5, "#4c0519");
    px(14, 29, 5, 3, "#e11d48");
    px(15, 29, 2, 1, "#fda4af");
    px(28, 28, 7, 5, "#4c0519");
    px(29, 29, 5, 3, "#e11d48");
    px(30, 29, 2, 1, "#fda4af");

    // Waving Arms
    px(8, 13, 6, 6, "#500724");
    px(9, 14, 5, 4, "#ff85b3");
    px(10, 14, 2, 2, "#fbcfe8");
    px(34, 17, 6, 6, "#500724");
    px(34, 18, 5, 4, "#ff85b3");
    px(35, 18, 2, 2, "#fbcfe8");

    // 4-Tone Shaded Pink Body
    const cx = 24, cy = 20, r = 11.5;
    for (let y = 7; y <= 33; y++) {
      for (let x = 11; x <= 37; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= r + 1.0) {
          if (dist > r - 0.15) {
            ctx.fillStyle = "#500724";
          } else if (dy > 5.5) {
            ctx.fillStyle = "#f43f5e";
          } else if (dx < -3 && dy < -3) {
            ctx.fillStyle = "#fbcfe8";
          } else {
            ctx.fillStyle = "#ff85b3";
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    // Sparkling Blue Eyes
    px(19, 14, 3, 6, "#090d16");
    px(20, 15, 1, 2, "#ffffff");
    px(20, 18, 1, 1, "#38bdf8");
    px(26, 14, 3, 6, "#090d16");
    px(27, 15, 1, 2, "#ffffff");
    px(27, 18, 1, 1, "#38bdf8");

    // Rosy Cheeks & Smile
    px(15, 20, 3, 2, "#e11d48");
    px(30, 20, 3, 2, "#e11d48");
    px(22, 22, 4, 3, "#881337");
    px(23, 23, 2, 2, "#fb7185");

    this.sprites["031"] = c;
    this.silhouettes["031"] = this._makeSilhouette(c);

    const customKirby = new Image();
    customKirby.onload = () => {
      const trimmed = this._trimAndBake(customKirby);
      this.sprites["031"] = trimmed;
      this.silhouettes["031"] = this._makeSilhouette(trimmed);
    };
    customKirby.src = "assets/pokemon/031.png";
  }

  getSprite(code, caught = true) {
    return caught ? this.sprites[code] : this.silhouettes[code];
  }
}
