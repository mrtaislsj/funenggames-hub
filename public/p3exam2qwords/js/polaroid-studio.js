// Holographic Polaroid Studio, 3D Tilt Foil, PNG Postcard Exporter & Persistent Photo Album
class PolaroidStudio {
  constructor(audioEngine) {
    this.audio = audioEngine;
    this.ALBUM_KEY = "pokesnap_qwords_album_v1";
    this.album = this._loadAlbum();
    this.lastCapture = null;

    this._bindTiltEffect();
    this._bindActions();
  }

  _loadAlbum() {
    try {
      const raw = localStorage.getItem(this.ALBUM_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  _saveAlbum() {
    try {
      localStorage.setItem(this.ALBUM_KEY, JSON.stringify(this.album.slice(0, 24)));
    } catch {
      // Trim oldest if storage quota reached
      this.album = this.album.slice(0, 12);
      try {
        localStorage.setItem(this.ALBUM_KEY, JSON.stringify(this.album));
      } catch {}
    }
  }

  _bindTiltEffect() {
    const card = document.getElementById("polaroid-card");
    if (!card) return;

    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotY = (x - 0.5) * 14;
      const rotX = (0.5 - y) * 12;
      card.style.transform = `rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg)`;
      card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "rotateX(0deg) rotateY(0deg)";
    });
  }

  _bindActions() {
    document.getElementById("btn-save-photo").addEventListener("click", () => {
      if (this.lastCapture) {
        this.downloadPolaroidPNG(this.lastCapture);
      }
    });

    document.getElementById("btn-open-album").addEventListener("click", () => this.openAlbumModal());
    document.getElementById("btn-close-album").addEventListener("click", () => {
      document.getElementById("album-modal").classList.add("hidden");
    });
  }

  presentCapture(capture) {
    this.lastCapture = capture;
    const { entry, isShiny, isNew, biomeKey, accuracy, zoomed, berryUsed, scoreData, grade, dataUrl } = capture;
    const tierInfo = RARITY_TIERS[entry.tier];
    const biomeCfg = BIOME_CONFIG[biomeKey] || BIOME_CONFIG.forest;

    const card = document.getElementById("polaroid-card");
    card.classList.remove("tier-cosmic", "tier-shiny", "tier-legendary", "is-holo");
    card.style.transform = "rotateX(0deg) rotateY(0deg)";

    if (entry.tier === 7) {
      card.classList.add("tier-cosmic", "is-holo");
    } else if (isShiny) {
      card.classList.add("tier-shiny", "is-holo");
    } else if (entry.tier >= 5) {
      card.classList.add("tier-legendary", "is-holo");
    } else if (entry.tier >= 4) {
      card.classList.add("is-holo");
    }

    document.getElementById("reveal-dex-no").textContent = `#${entry.code}`;
    const badge = document.getElementById("reveal-rarity");
    badge.textContent = tierInfo.name;
    badge.className = `rarity-badge tier-${entry.tier}`;

    document.getElementById("reveal-new-tag").classList.toggle("hidden", !isNew);
    document.getElementById("reveal-shiny-tag").classList.toggle("hidden", !isShiny);

    const stamp = document.getElementById("grade-stamp");
    stamp.textContent = grade;
    stamp.classList.toggle("grade-sss", grade === "SSS+" || grade === "SS");

    const focal = zoomed ? "135mm" : "50mm";
    document.getElementById("polaroid-exif").textContent =
      `${focal} • f/2.8 • 1/500s • ${biomeCfg.shortName}${berryUsed ? " • 🍎 BERRY" : ""}`;

    document.getElementById("reveal-name").textContent =
      `${isShiny ? "✨ " : ""}${entry.name.toUpperCase()}`;

    // Smooth animated score count-up!
    this._animateScore(document.getElementById("reveal-score"), scoreData.totalScore);

    document.getElementById("axis-pose").textContent = scoreData.poseScore;
    document.getElementById("axis-timing").textContent = scoreData.timingScore;
    document.getElementById("axis-bonus").textContent = `+${scoreData.bonusScore}`;
    document.getElementById("axis-mult").textContent = `×${scoreData.effectiveMult.toFixed(2)}`;
    document.getElementById("reveal-notes").textContent = entry.notes;

    // Persist snapshot in Album
    this.album.unshift({
      id: `${Date.now()}_${entry.code}`,
      code: entry.code,
      name: entry.name,
      tier: entry.tier,
      isShiny,
      grade,
      score: scoreData.totalScore,
      biome: biomeCfg.shortName,
      focal,
      date: new Date().toLocaleDateString(),
      dataUrl,
      isFallbackThumb: Boolean(capture.isFallbackThumb)
    });
    this.album = this.album.slice(0, 24);
    this._saveAlbum();
    this.updateAlbumBadge();

    document.getElementById("photo-modal").classList.remove("hidden");
  }

  _animateScore(el, target) {
    const start = performance.now();
    const duration = 520;
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${Math.round(target * eased).toLocaleString()} PTS`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  updateAlbumBadge() {
    const el = document.getElementById("hud-album-count");
    if (el) el.textContent = this.album.length;
  }

  // Exports a genuine framed 640x760 Polaroid Postcard PNG!
  downloadPolaroidPNG(item) {
    if (!item.dataUrl || item.isFallbackThumb) {
      if (window.game) {
        window.game.showToast("ℹ️ Open via a web server or GitHub Pages to export PNG postcards!");
      }
      return;
    }
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 640;
      c.height = 740;
      const ctx = c.getContext("2d");

      // Polaroid paper stock
      ctx.fillStyle = item.isShiny ? "#fefce8" : "#f8fafc";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = item.isShiny ? "#f59e0b" : "#cbd5e1";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, c.width - 10, c.height - 10);

      // Photo frame
      ctx.fillStyle = "#090d16";
      ctx.fillRect(36, 42, 568, 370);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 42, 48, 556, 358);

      // Grade Stamp
      ctx.save();
      ctx.translate(530, 368);
      ctx.rotate(-0.12);
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fillRect(-52, -32, 104, 52);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 4;
      ctx.strokeRect(-52, -32, 104, 52);
      ctx.fillStyle = "#fde047";
      ctx.font = "900 32px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(item.grade, 0, 6);
      ctx.restore();

      // Caption typography
      ctx.fillStyle = "#0f172a";
      ctx.font = "900 38px sans-serif";
      ctx.textAlign = "left";
      const title = `${item.isShiny ? "★ SHINY " : ""}${(item.name || item.entry?.name || "POKEMON").toUpperCase()}`;
      ctx.fillText(title, 42, 482);

      ctx.fillStyle = "#0284c7";
      ctx.font = "900 28px monospace";
      ctx.textAlign = "right";
      const sc = item.score || item.scoreData?.totalScore || 0;
      ctx.fillText(`${sc.toLocaleString()} PTS`, 598, 480);

      ctx.fillStyle = "#475569";
      ctx.font = "700 20px monospace";
      ctx.textAlign = "left";
      const biomeTxt = item.biome || BIOME_CONFIG[item.biomeKey]?.shortName || "EXPEDITION";
      ctx.fillText(`POKÉSNAP DX • ${biomeTxt} • ${item.focal || "50mm"} • #${item.code || item.entry?.code}`, 42, 530);

      ctx.fillStyle = "#1e293b";
      ctx.font = "600 19px sans-serif";
      const note = item.entry?.notes || "Captured during the Question Words Grand Wildlife Expedition!";
      this._wrapText(ctx, note, 42, 580, 556, 27);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 16px monospace";
      ctx.fillText(`QUESTION WORDS EXPEDITION • ${item.date || new Date().toLocaleDateString()}`, 42, 706);

      try {
        const link = document.createElement("a");
        const slug = (item.name || item.entry?.name || "pokesnap").toLowerCase().replace(/[^a-z0-9]/g, "");
        link.download = `pokesnap-${item.isShiny ? "shiny-" : ""}${slug}-${item.grade}.png`;
        link.href = c.toDataURL("image/png");
        link.click();
        if (window.game) window.game.showToast("📸 Polaroid postcard downloaded!");
      } catch {
        if (window.game) {
          window.game.showToast("ℹ️ Open via a web server or GitHub Pages to export PNG postcards!");
        }
      }
    };
    img.src = item.dataUrl;
  }

  _wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(" ");
    let line = "";
    let cy = y;
    for (let i = 0; i < words.length; i++) {
      const test = line + words[i] + " ";
      if (ctx.measureText(test).width > maxWidth && i > 0) {
        ctx.fillText(line.trim(), x, cy);
        line = words[i] + " ";
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    if (line.trim()) ctx.fillText(line.trim(), x, cy);
  }

  openAlbumModal() {
    const grid = document.getElementById("album-grid");
    grid.innerHTML = "";
    document.getElementById("album-modal-count").textContent = this.album.length;

    if (this.album.length === 0) {
      grid.innerHTML = `<div class="album-empty">📷 Your Expedition Photo Album is empty!<br/>Answer Question Words prompts and snap wildlife photos to fill your gallery.</div>`;
    } else {
      this.album.forEach((item, idx) => {
        const card = document.createElement("div");
        card.className = `album-card ${item.isShiny ? "shiny-card" : ""}`;

        const img = document.createElement("img");
        img.src = item.dataUrl;
        img.alt = item.name;
        if (item.isFallbackThumb) {
          img.style.objectFit = "contain";
          img.style.padding = "10px";
          img.style.background = "radial-gradient(circle, #1e335c 0%, #091020 100%)";
        }

        const meta = document.createElement("div");
        meta.className = "album-card-meta";
        meta.innerHTML = `<span>${item.isShiny ? "✨ " : ""}${item.name}</span><span>${item.grade}</span>`;

        const sub = document.createElement("div");
        sub.className = "album-card-sub";
        sub.innerHTML = `<span>${item.score.toLocaleString()} PTS</span><span>${item.biome}</span>`;

        const actions = document.createElement("div");
        actions.className = "album-card-actions";

        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.className = "album-mini-btn dl";
        dlBtn.textContent = "💾 SAVE";
        dlBtn.addEventListener("click", () => this.downloadPolaroidPNG(item));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "album-mini-btn";
        delBtn.textContent = "🗑";
        delBtn.title = "Remove from Album";
        delBtn.addEventListener("click", () => {
          this.album.splice(idx, 1);
          this._saveAlbum();
          this.updateAlbumBadge();
          this.openAlbumModal();
        });

        actions.append(dlBtn, delBtn);
        card.append(img, meta, sub, actions);
        grid.appendChild(card);
      });
    }

    document.getElementById("album-modal").classList.remove("hidden");
  }
}
