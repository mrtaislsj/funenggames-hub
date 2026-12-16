// Centralized Hardware-Accelerated 5-Layer 2D/2.5D HTML5 Canvas StageRenderer for Class Pinboard
// Integrates all 9 layout modes (pb-modes.js), 2.5D Post Reveal card-flips, live spinning Cassette playback,
// Freeform directional connectors, 2.5D Illustrated Maps, and High-DPI PNG Poster Export.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { VFXEngine } from "./pb-vfx.js?v=3";
import { PinboardThemeRenderer, getThemeMeta } from "./pb-themes.js?v=2";
import { drawNoteGlow, drawPinboardNote, getNoteDimensions } from "./pb-notes.js?v=3";
import {
  computePinboardModeLayout,
  drawMapTeardropPin,
  drawModeSurfaceChrome,
  normalizeModeId,
  resolveSectionFromDropX
} from "./pb-modes.js?v=4";

export class PinboardStageRenderer {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.callbacks = callbacks;

    this.vfx = new VFXEngine();
    this.themeRenderer = new PinboardThemeRenderer();

    this.themeId = "cork_studio";
    this.modeId = "wall";
    this.board = null;
    this.lastFramedBoardKey = "";
    this.posts = [];
    this.layout = null;
    this.isAdmin = false;
    this.spotlightPostId = 0;

    // Interactive tools & media state
    this.linkToolActive = false;
    this.connectorStyle = "string";
    this.connectorSourceId = 0;
    this.mapPickActive = false;
    this.activeMapPopupPostId = 0;
    this.timelineCursorIdx = 0;

    // Voice cassette playback tracking
    this.playingAudioPostId = 0;
    this.audioProgress = 0;

    this.boardRect = { x: -780, y: -480, w: 1560, h: 960 };

    // Offscreen downsampled bloom buffers (0.32x resolution for 60fps iPad performance)
    this.glowScale = 0.32;
    this.glowCanvas = document.createElement("canvas");
    this.glowCtx = this.glowCanvas.getContext("2d");
    this.blurCanvas = document.createElement("canvas");
    this.blurCtx = this.blurCanvas.getContext("2d");

    this.dpr = 1;
    this.viewW = 1280;
    this.viewH = 800;
    this.time = 0;
    this.running = false;
    this.rafId = 0;
    this.lastTs = 0;

    this.hitCache = new Map();
    this.hoveredPostId = 0;
    this.draggingPostId = 0;

    this.pointers = new Map();
    this.gesture = null;

    this._onResize = () => this.resize();
    this._onVisibility = () => this._handleVisibilityChange();
    this._bindEvents();
    this.resize();
  }

  _bindEvents() {
    window.addEventListener("resize", this._onResize);
    document.addEventListener("visibilitychange", this._onVisibility);

    this.canvas.addEventListener("pointerdown", (e) => this._onPointerDown(e));
    this.canvas.addEventListener("pointermove", (e) => this._onPointerMove(e));
    this.canvas.addEventListener("pointerup", (e) => this._onPointerUp(e));
    this.canvas.addEventListener("pointercancel", (e) => this._onPointerUp(e));
    this.canvas.addEventListener("wheel", (e) => this._onWheel(e), { passive: false });
  }

  _handleVisibilityChange() {
    if (document.hidden) {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
    } else if (this.running && !this.rafId) {
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame((ts) => this._tick(ts));
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.viewW = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
    this.viewH = Math.max(240, Math.round(rect.height || window.innerHeight || 800));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.viewW * this.dpr);
    this.canvas.height = Math.round(this.viewH * this.dpr);

    const gw = Math.max(120, Math.round(this.viewW * this.glowScale));
    const gh = Math.max(90, Math.round(this.viewH * this.glowScale));
    this.glowCanvas.width = gw;
    this.glowCanvas.height = gh;
    this.blurCanvas.width = Math.max(60, Math.round(gw * 0.5));
    this.blurCanvas.height = Math.max(45, Math.round(gh * 0.5));
  }

  start() {
    if (this.running) return;
    this.running = true;
    if (!document.hidden) {
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame((ts) => this._tick(ts));
    }
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener("resize", this._onResize);
    document.removeEventListener("visibilitychange", this._onVisibility);
  }

  setTheme(themeId) {
    this.themeId = getThemeMeta(themeId).id;
  }

  setPlayingAudioState(postId, progress = 0) {
    this.playingAudioPostId = Number(postId) || 0;
    this.audioProgress = Math.max(0, Math.min(1, Number(progress) || 0));
  }

  setLinkTool(active, style = "string") {
    this.linkToolActive = Boolean(active);
    this.connectorStyle = style || "string";
    if (!this.linkToolActive) this.connectorSourceId = 0;
  }

  setMapPickMode(active) {
    this.mapPickActive = Boolean(active);
    this.canvas.style.cursor = this.mapPickActive ? "crosshair" : "grab";
  }

  syncBoardData({ board, posts = [], isAdmin = false } = {}, { celebrateNewIds = [], celebrateFlipIds = [] } = {}) {
    this.board = board || null;
    this.isAdmin = Boolean(isAdmin);
    if (board?.theme_id) {
      this.themeId = getThemeMeta(board.theme_id).id;
    }
    this.modeId = normalizeModeId(board?.layout_type);
    this.posts = Array.isArray(posts) ? posts : [];

    this.layout = computePinboardModeLayout(this.board, this.posts);
    this.boardRect = this.layout.boardRect;
    this.vfx.camera.setBounds(this.boardRect);

    const frameKey = `${board?.id || 0}:${this.modeId}`;
    if (board?.id && frameKey !== this.lastFramedBoardKey) {
      const isInitial = !this.lastFramedBoardKey;
      this.lastFramedBoardKey = frameKey;
      this.vfx.camera.frameTopOfBoard(this.boardRect, this.viewH, { instant: isInitial });
    }

    const activeIds = new Set();
    for (const p of this.posts) {
      activeIds.add(p.id);
      const t = this.layout.targets.get(p.id) || { x: 0, y: 0, rot: 0, scaleW: 1 };
      const faceDownForBoard = Boolean(p.sealed || (p.face_down && !p.isOwn));
      this.vfx.springs.ensure(p.id, t.x, t.y, t.rot, {
        faceDown: faceDownForBoard,
        scaleW: t.scaleW || 1
      });

      if (celebrateNewIds.includes(p.id)) {
        this.vfx.burstConfetti(t.x, t.y - 25, 56);
      }
      if (celebrateFlipIds.includes(p.id)) {
        this.vfx.burstSpotlightStars(t.x, t.y, 44);
      }
    }

    this.vfx.springs.prune(activeIds);

    const prevSpot = this.spotlightPostId;
    this.spotlightPostId = Number(board?.spotlight_post_id) || 0;
    if (this.spotlightPostId > 0 && this.spotlightPostId !== prevSpot) {
      if (this.modeId === "map") this.activeMapPopupPostId = this.spotlightPostId;
      this.focusOnPost(this.spotlightPostId, { burst: true });
    } else if (this.spotlightPostId === 0 && prevSpot > 0) {
      this.vfx.camera.resetView(this.boardRect, this.viewH);
    }
  }

  focusOnPost(postId, { burst = false } = {}) {
    const sp = this.vfx.springs.map.get(postId);
    if (!sp) return;
    this.vfx.camera.focusOnWorldPoint(sp.targetX, sp.targetY, 1.28);
    if (burst) {
      this.vfx.burstSpotlightStars(sp.targetX, sp.targetY);
    }
  }

  jumpTimeline(direction = "next") {
    if (!this.layout || (this.layout.mode !== "timeline" && this.layout.mode !== "rows")) return;
    const allNodes = [];
    for (const ax of this.layout.timelineAxes || []) {
      for (const nd of ax.nodes) allNodes.push(nd);
    }
    if (allNodes.length === 0) {
      for (const p of this.posts) {
        const t = this.layout.targets.get(p.id);
        if (t) allNodes.push({ x: t.x, axisY: t.y });
      }
    }
    if (allNodes.length === 0) return;
    allNodes.sort((a, b) => a.x - b.x);

    if (direction === "start") this.timelineCursorIdx = 0;
    else if (direction === "end") this.timelineCursorIdx = allNodes.length - 1;
    else if (direction === "prev") this.timelineCursorIdx = Math.max(0, this.timelineCursorIdx - 1);
    else this.timelineCursorIdx = Math.min(allNodes.length - 1, this.timelineCursorIdx + 1);

    const target = allNodes[this.timelineCursorIdx];
    this.vfx.camera.focusOnWorldPoint(target.x, target.axisY || 0, Math.max(0.95, this.vfx.camera.targetZoom));
  }

  getNextOpenSlot() {
    if (this.modeId === "freeform") {
      const idx = this.posts.length;
      const angle = idx * 2.39996;
      const radius = 140 + Math.sqrt(idx + 1) * 140;
      return {
        x: Math.round(Math.cos(angle) * Math.min(820, radius)),
        y: Math.round(Math.sin(angle) * Math.min(500, radius * 0.72))
      };
    }
    return { x: 0, y: 0 };
  }

  // High-DPI PNG Poster Exporter for classroom display / St. John's Gazette
  exportHighDpiPosterDataUrl() {
    const pad = 80;
    const headerH = 110;
    const br = this.boardRect;
    const targetW = 2400;
    const rawW = br.w + pad * 2;
    const scale = Math.min(2, targetW / Math.max(800, rawW));
    const rawH = br.h + pad * 2 + headerH;

    const out = document.createElement("canvas");
    out.width = Math.round(rawW * scale);
    out.height = Math.round(rawH * scale);
    const octx = out.getContext("2d");

    octx.save();
    octx.scale(scale, scale);

    // Backdrop & Board Surface
    this.themeRenderer.drawLayer0(octx, rawW, rawH, this.time, this.themeId);
    octx.save();
    octx.translate(rawW * 0.5, headerH + (rawH - headerH) * 0.5);
    this.themeRenderer.drawLayer2(octx, br, this.time, this.themeId, []);
    drawModeSurfaceChrome(octx, this.layout, this.board, this.vfx.springs, {
      time: this.time,
      darkUi: getThemeMeta(this.themeId).darkUi,
      isAdmin: false,
      playingAudioPostId: 0,
      hideInteractiveAddBtns: true
    });

    if (this.modeId === "map") {
      for (const p of this.posts) {
        const sp = this.vfx.springs.map.get(p.id);
        const t = this.layout?.targets.get(p.id);
        if (sp && t) drawMapTeardropPin(octx, p, sp.x, sp.y, t.pinColor, false, 0);
      }
    } else if (this.modeId !== "table") {
      for (const p of this.posts) {
        const sp = this.vfx.springs.map.get(p.id);
        if (!sp) continue;
        drawPinboardNote(octx, p, sp, {
          time: this.time,
          board: this.board,
          isSpotlighted: this.spotlightPostId === p.id,
          isAdmin: false
        });
      }
    }
    octx.restore();

    // Gazette Poster Title Masthead
    octx.fillStyle = "rgba(10, 15, 28, 0.88)";
    octx.beginPath();
    octx.roundRect(40, 20, rawW - 80, 76, 16);
    octx.fill();
    octx.strokeStyle = "rgba(251, 191, 36, 0.65)";
    octx.lineWidth = 2;
    octx.stroke();

    const title = this.board?.title || "Class Pinboard";
    const cls = this.board?.class_name || "";
    const dateStr = new Date().toISOString().slice(0, 10);
    octx.fillStyle = "#fde68a";
    octx.font = "800 26px system-ui, -apple-system, sans-serif";
    octx.textAlign = "left";
    octx.textBaseline = "middle";
    octx.fillText(`${cls ? "[" + cls + "] " : ""}${title}`, 68, 50);

    if (this.board?.prompt_text) {
      octx.fillStyle = "#cbd5e1";
      octx.font = "600 15px system-ui, -apple-system, sans-serif";
      octx.fillText(String(this.board.prompt_text).slice(0, 110), 68, 76);
    }

    octx.fillStyle = "#38bdf8";
    octx.font = "800 16px system-ui, -apple-system, sans-serif";
    octx.textAlign = "right";
    octx.fillText(`CLASS PINBOARD · ${dateStr}`, rawW - 68, 58);

    octx.restore();
    return out.toDataURL("image/png");
  }

  _tick(ts) {
    if (!this.running) return;
    if (document.hidden) {
      this.rafId = 0;
      return;
    }
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, Number.isFinite(rawDt) ? rawDt : 0.016));
    this.time += dt;

    this.vfx.update(dt, this.viewW, this.viewH);
    this._render();

    this.rafId = requestAnimationFrame((nextTs) => this._tick(nextTs));
  }

  _render() {
    const ctx = this.ctx;
    const viewW = this.viewW;
    const viewH = this.viewH;
    const cam = this.vfx.camera;
    const themeMeta = getThemeMeta(this.themeId);

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // LAYER 0: Deep Atmospheric Backdrop
    this.themeRenderer.drawLayer0(ctx, viewW, viewH, this.time, this.themeId);

    // LAYER 1: Far Parallax & Volumetric God-Rays
    this.themeRenderer.drawLayer1(ctx, viewW, viewH, this.time, cam, this.themeId);

    // WORLD-SPACE CAMERA TRANSFORM FOR LAYERS 2 & 3
    ctx.save();
    cam.applyToContext(ctx, viewW, viewH);

    // LAYER 2: Midground Physical Board Surface + Mode Chrome (Maps, Timeline, Connectors, Table, Columns)
    this.themeRenderer.drawLayer2(ctx, this.boardRect, this.time, this.themeId, []);
    drawModeSurfaceChrome(ctx, this.layout, this.board, this.vfx.springs, {
      time: this.time,
      darkUi: themeMeta.darkUi,
      isAdmin: this.isAdmin,
      playingAudioPostId: this.playingAudioPostId
    });

    if (this.posts.length === 0) {
      this._drawEmptyBoardGuide(ctx, themeMeta);
    }

    // LAYER 3: Active 2.5D Notes, Map Pins + Floating Card Popup, Cassette Reels & World VFX
    this.hitCache.clear();
    if (this.modeId === "map") {
      for (const post of this.posts) {
        const sp = this.vfx.springs.map.get(post.id);
        const t = this.layout?.targets.get(post.id);
        if (!sp || !t) continue;
        const selected = this.activeMapPopupPostId === post.id || this.hoveredPostId === post.id;
        drawMapTeardropPin(ctx, post, sp.x, sp.y, t.pinColor || "#ef4444", selected, this.time);
      }

      // Render floating 2.5D Card Popup above the selected map pin
      const popupId = this.activeMapPopupPostId || this.hoveredPostId;
      if (popupId) {
        const popupPost = this.posts.find((p) => p.id === popupId);
        const pinSp = this.vfx.springs.map.get(popupId);
        if (popupPost && pinSp) {
          const dim = getNoteDimensions(popupPost, 1);
          const popupState = {
            ...pinSp,
            x: pinSp.x,
            y: pinSp.y - dim.h * 0.5 - 58,
            baseRot: 0,
            swingAngle: 0,
            lift: 0.9
          };
          const hitInfo = drawPinboardNote(ctx, popupPost, popupState, {
            time: this.time,
            board: this.board,
            isSpotlighted: this.spotlightPostId === popupPost.id,
            isAdmin: this.isAdmin,
            isHovered: true,
            playingAudioPostId: this.playingAudioPostId,
            audioProgress: this.audioProgress
          });
          this.hitCache.set(popupPost.id, { ...hitInfo, overrideState: popupState });
        }
      }
    } else if (this.modeId !== "table") {
      const ordered = this._getOrderedPosts();
      for (const post of ordered) {
        const sp = this.vfx.springs.map.get(post.id);
        if (!sp) continue;
        const hitInfo = drawPinboardNote(ctx, post, sp, {
          time: this.time,
          board: this.board,
          isSpotlighted: this.spotlightPostId === post.id,
          isAdmin: this.isAdmin,
          isHovered: this.hoveredPostId === post.id,
          isConnectorSource: this.connectorSourceId === post.id,
          playingAudioPostId: this.playingAudioPostId,
          audioProgress: this.audioProgress
        });
        this.hitCache.set(post.id, hitInfo);
      }
    }

    this.vfx.drawWorldParticles(ctx);
    ctx.restore();

    // LAYER 4: Foreground Motes, Petals/Rain/Bubbles, Freeze Frost Rim, Vignette & Real-Time Bloom
    this.vfx.drawAmbientForeground(ctx, viewW, viewH, this.time, themeMeta.moteColor);
    this.themeRenderer.drawLayer4(ctx, viewW, viewH, this.time, cam, this.themeId);

    if (this.board?.is_frozen) {
      ctx.save();
      ctx.strokeStyle = "rgba(125, 211, 252, 0.52)";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, viewW - 8, viewH - 8);
      ctx.restore();
    }

    this._compositeBloom(ctx, viewW, viewH, themeMeta);
    ctx.restore();
  }

  _drawEmptyBoardGuide(ctx, themeMeta) {
    ctx.save();
    const pw = 500;
    const ph = 118;
    ctx.fillStyle = themeMeta.darkUi ? "rgba(15, 23, 42, 0.58)" : "rgba(255, 255, 255, 0.72)";
    ctx.beginPath();
    ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, 16);
    ctx.fill();
    ctx.strokeStyle = themeMeta.darkUi ? "rgba(148, 163, 184, 0.28)" : "rgba(71, 85, 105, 0.22)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = themeMeta.darkUi ? "#f8fafc" : "#0f172a";
    ctx.font = "800 18px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Board Ready for First Classroom Post", 0, -14);

    ctx.fillStyle = themeMeta.darkUi ? "#cbd5e1" : "#475569";
    ctx.font = "600 13.5px system-ui, -apple-system, sans-serif";
    ctx.fillText("Tap the yellow + button below to pin a note to the board.", 0, 18);
    ctx.restore();
  }

  _compositeBloom(mainCtx, viewW, viewH, themeMeta) {
    const gw = this.glowCanvas.width;
    const gh = this.glowCanvas.height;
    const gctx = this.glowCtx;
    const scaleX = gw / viewW;
    const scaleY = gh / viewH;

    gctx.clearRect(0, 0, gw, gh);
    this.themeRenderer.drawThemeGlow(gctx, gw, gh, this.time, this.vfx.camera, this.themeId);

    if (this.modeId !== "table" && this.modeId !== "map") {
      for (const post of this.posts) {
        const sp = this.vfx.springs.map.get(post.id);
        if (!sp) continue;
        drawNoteGlow(
          gctx,
          post,
          sp,
          this.vfx.camera,
          viewW,
          viewH,
          scaleX,
          scaleY,
          this.spotlightPostId === post.id
        );
      }
    }

    this.vfx.drawWorldGlow(gctx, scaleX, scaleY, viewW, viewH);

    const bw = this.blurCanvas.width;
    const bh = this.blurCanvas.height;
    this.blurCtx.clearRect(0, 0, bw, bh);
    this.blurCtx.drawImage(this.glowCanvas, 0, 0, bw, bh);

    mainCtx.save();
    mainCtx.globalCompositeOperation = themeMeta.darkUi ? "lighter" : "screen";
    mainCtx.globalAlpha = themeMeta.darkUi ? 0.82 : 0.45;
    mainCtx.imageSmoothingEnabled = true;
    mainCtx.drawImage(this.blurCanvas, 0, 0, viewW, viewH);
    mainCtx.restore();
  }

  _getOrderedPosts() {
    if (this.posts.length <= 1) return this.posts;
    const normal = [];
    let spot = null;
    let dragged = null;
    for (const p of this.posts) {
      if (p.id === this.draggingPostId) dragged = p;
      else if (p.id === this.spotlightPostId) spot = p;
      else normal.push(p);
    }
    if (spot) normal.push(spot);
    if (dragged) normal.push(dragged);
    return normal;
  }

  _worldToNoteLocal(wx, wy, sp, flipSquashX = 1) {
    const dx = wx - sp.x;
    const dy = wy - sp.y;
    const angle = -((sp.baseRot || 0) + (sp.swingAngle || 0));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;
    return {
      lx: rx / Math.max(0.15, (sp.scaleX || 1) * flipSquashX),
      ly: ry / Math.max(0.15, sp.scaleY || 1)
    };
  }

  _hitTestCardButtons(post, hit, lx, ly) {
    if (hit.revealBtn) {
      const b = hit.revealBtn;
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
        return { kind: "reveal_card", post };
      }
    }
    if (hit.spotlightBtn) {
      const b = hit.spotlightBtn;
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
        return { kind: "spotlight", post };
      }
    }
    if (hit.cassetteBtn) {
      const b = hit.cassetteBtn;
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
        return { kind: "cassette", post };
      }
    }
    if (hit.likeBtn) {
      const b = hit.likeBtn;
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
        return { kind: "like_heart", post };
      }
    }
    if (hit.dotBtn) {
      const b = hit.dotBtn;
      if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
        return { kind: "dot_vote", post };
      }
    }
    if (Array.isArray(hit.stamps)) {
      for (const st of hit.stamps) {
        if (lx >= st.x && lx <= st.x + st.w && ly >= st.y && ly <= st.y + st.h) {
          return { kind: "stamp", post, stampType: st.type };
        }
      }
    }
    return null;
  }

  _hitTestWorld(wx, wy) {
    // 1. Admin "+ Add Section" button & per-column "+" buttons in Columns mode
    if (this.isAdmin && this.layout?.addSectionBtn) {
      const b = this.layout.addSectionBtn;
      if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h) {
        return { kind: "add_section" };
      }
    }
    if (Array.isArray(this.layout?.sectionAddBtns)) {
      for (const b of this.layout.sectionAddBtns) {
        const dist = Math.hypot(wx - b.cx, wy - b.cy);
        if (dist <= b.r + 5) {
          return { kind: "add_to_section", sectionIndex: b.sectionIndex };
        }
      }
    }

    // 2. Table mode rows
    if (this.modeId === "table" && this.layout?.tableRows) {
      for (const row of this.layout.tableRows) {
        if (wx >= row.x && wx <= row.x + row.w && wy >= row.y && wy <= row.y + row.h) {
          if (this.isAdmin && row.post.face_down) {
            return { kind: "reveal_card", post: row.post };
          }
          if (row.post.audio_url && wx >= row.x + 1000 && wx <= row.x + 1185) {
            return { kind: "cassette", post: row.post };
          }
          return { kind: "note", post: row.post, sp: this.vfx.springs.map.get(row.post.id) };
        }
      }
      return null;
    }

    // 3. Map mode floating popup + geographic teardrop pins
    if (this.modeId === "map") {
      if (this.activeMapPopupPostId && this.hitCache.has(this.activeMapPopupPostId)) {
        const hit = this.hitCache.get(this.activeMapPopupPostId);
        const post = this.posts.find((p) => p.id === this.activeMapPopupPostId);
        const sp = hit.overrideState;
        if (post && sp) {
          const { lx, ly } = this._worldToNoteLocal(wx, wy, sp, hit.flipSquashX || 1);
          if (lx >= -hit.w * 0.5 && lx <= hit.w * 0.5 && ly >= -hit.h * 0.5 && ly <= hit.h * 0.5) {
            const btnHit = this._hitTestCardButtons(post, hit, lx, ly);
            if (btnHit) return btnHit;
            return { kind: "note", post, sp };
          }
        }
      }

      for (let i = this.posts.length - 1; i >= 0; i -= 1) {
        const post = this.posts[i];
        const sp = this.vfx.springs.map.get(post.id);
        if (!sp) continue;
        if (wx >= sp.x - 24 && wx <= sp.x + 24 && wy >= sp.y - 54 && wy <= sp.y + 22) {
          return { kind: "map_pin", post, sp };
        }
      }
      return null;
    }

    // 4. Standard 2.5D Cards (Wall, Columns, Grid, Freeform, Rows, Timeline, Stream)
    const ordered = this._getOrderedPosts();
    for (let i = ordered.length - 1; i >= 0; i -= 1) {
      const post = ordered[i];
      const sp = this.vfx.springs.map.get(post.id);
      if (!sp) continue;
      const hit = this.hitCache.get(post.id) || getNoteDimensions(post, sp.widthMult || 1);
      const { lx, ly } = this._worldToNoteLocal(wx, wy, sp, hit.flipSquashX || 1);
      const hw = hit.w * 0.5;
      const hh = hit.h * 0.5;
      if (lx < -hw || lx > hw || ly < -hh || ly > hh) continue;

      const btnHit = this._hitTestCardButtons(post, hit, lx, ly);
      if (btnHit) return btnHit;

      // In Post Reveal mode, clicking anywhere on a face-down card as Teacher flips it!
      if (this.isAdmin && post.face_down) {
        return { kind: "reveal_card", post };
      }

      return { kind: "note", post, sp };
    }
    return null;
  }

  _pointerCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      sx: e.clientX - rect.left,
      sy: e.clientY - rect.top
    };
  }

  _onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    this.canvas.setPointerCapture?.(e.pointerId);
    const pt = this._pointerCoords(e);
    this.pointers.set(e.pointerId, pt);

    if (this.pointers.size === 2) {
      const pts = Array.from(this.pointers.values());
      const dist = Math.hypot(pts[1].sx - pts[0].sx, pts[1].sy - pts[0].sy);
      if (this.draggingPostId) {
        this.vfx.springs.onDrop(this.draggingPostId);
        this.draggingPostId = 0;
      }
      this.gesture = {
        mode: "pinch",
        startDist: Math.max(16, dist),
        startZoom: this.vfx.camera.zoom,
        lastMidX: (pts[0].sx + pts[1].sx) * 0.5,
        lastMidY: (pts[0].sy + pts[1].sy) * 0.5
      };
      return;
    }

    const world = this.vfx.camera.screenToWorld(pt.sx, pt.sy, this.viewW, this.viewH);

    // Map click-to-pick geographic location mode
    if (this.mapPickActive && this.modeId === "map" && this.layout?.mapRect) {
      const mr = this.layout.mapRect;
      if (world.x >= mr.x && world.x <= mr.x + mr.w && world.y >= mr.y && world.y <= mr.y + mr.h) {
        const mapX = Number(((world.x - mr.x) / mr.w).toFixed(4));
        const mapY = Number(((world.y - mr.y) / mr.h).toFixed(4));
        this.setMapPickMode(false);
        this.vfx.spawnShockwave(world.x, world.y, "#38bdf8", 95, 0.4, 3);
        this.callbacks.onMapLocationPicked?.(mapX, mapY);
        return;
      }
    }

    const hit = this._hitTestWorld(world.x, world.y);

    if (
      hit &&
      [
        "stamp",
        "spotlight",
        "like_heart",
        "dot_vote",
        "cassette",
        "reveal_card",
        "add_section",
        "add_to_section",
        "map_pin"
      ].includes(hit.kind)
    ) {
      this.gesture = {
        mode: "button",
        hit,
        startSx: pt.sx,
        startSy: pt.sy
      };
      return;
    }

    if (hit && hit.kind === "note") {
      if (this.linkToolActive && this.modeId === "freeform") {
        this.gesture = { mode: "connector_pick", post: hit.post, startSx: pt.sx, startSy: pt.sy };
        return;
      }

      const draggableMode = this.modeId === "freeform" || this.modeId === "columns";
      const frozenForStudent = !this.isAdmin && Boolean(this.board?.is_frozen);
      const canDrag =
        draggableMode &&
        !frozenForStudent &&
        !hit.post.sealed &&
        (this.isAdmin || (hit.post.isOwn && (!this.board || this.board.status === "open")));

      this.gesture = {
        mode: canDrag ? "note_drag_candidate" : "note_tap_only",
        post: hit.post,
        startSx: pt.sx,
        startSy: pt.sy,
        offsetWorldX: (hit.sp?.x || world.x) - world.x,
        offsetWorldY: (hit.sp?.y || world.y) - world.y,
        lastWorldX: hit.sp?.x || world.x,
        moved: false
      };
      return;
    }

    if (this.modeId === "map") {
      this.activeMapPopupPostId = 0;
    }

    this.gesture = {
      mode: "pan",
      lastSx: pt.sx,
      lastSy: pt.sy
    };
  }

  _onPointerMove(e) {
    const pt = this._pointerCoords(e);
    if (this.pointers.has(e.pointerId)) {
      this.pointers.set(e.pointerId, pt);
    }

    if (!this.gesture) {
      const world = this.vfx.camera.screenToWorld(pt.sx, pt.sy, this.viewW, this.viewH);
      const hit = this._hitTestWorld(world.x, world.y);
      this.hoveredPostId = hit?.post?.id || 0;
      this.canvas.style.cursor = this.mapPickActive ? "crosshair" : hit ? "pointer" : "grab";
      return;
    }

    if (this.gesture.mode === "pinch" && this.pointers.size >= 2) {
      const pts = Array.from(this.pointers.values());
      const dist = Math.max(16, Math.hypot(pts[1].sx - pts[0].sx, pts[1].sy - pts[0].sy));
      const midX = (pts[0].sx + pts[1].sx) * 0.5;
      const midY = (pts[0].sy + pts[1].sy) * 0.5;
      this.vfx.camera.panByScreenDelta(midX - this.gesture.lastMidX, midY - this.gesture.lastMidY);
      const nextZoom = this.gesture.startZoom * (dist / this.gesture.startDist);
      this.vfx.camera.zoomAtScreenPoint(nextZoom, midX, midY, this.viewW, this.viewH);
      this.gesture.lastMidX = midX;
      this.gesture.lastMidY = midY;
      this.callbacks.onZoomChanged?.(this.vfx.camera.zoom);
      return;
    }

    if (this.gesture.mode === "pan") {
      const dx = pt.sx - this.gesture.lastSx;
      const dy = pt.sy - this.gesture.lastSy;
      this.vfx.camera.panByScreenDelta(dx, dy);
      this.gesture.lastSx = pt.sx;
      this.gesture.lastSy = pt.sy;
      this.canvas.style.cursor = "grabbing";
      return;
    }

    if (this.gesture.mode === "note_drag_candidate" || this.gesture.mode === "note_dragging") {
      const dist = Math.hypot(pt.sx - this.gesture.startSx, pt.sy - this.gesture.startSy);
      if (this.gesture.mode === "note_drag_candidate" && dist > 6) {
        this.gesture.mode = "note_dragging";
        this.gesture.moved = true;
        this.draggingPostId = this.gesture.post.id;
        this.vfx.springs.onPickup(this.draggingPostId);
        const meta = getThemeMeta(this.themeId);
        const sp = this.vfx.springs.map.get(this.draggingPostId);
        if (sp) this.vfx.puffDust(sp.x, sp.y, meta.dustColor, 12);
        this.callbacks.onNotePickup?.(this.gesture.post);
      }

      if (this.gesture.mode === "note_dragging") {
        const world = this.vfx.camera.screenToWorld(pt.sx, pt.sy, this.viewW, this.viewH);
        const halfW = this.boardRect.w * 0.5 - 135;
        const halfH = this.boardRect.h * 0.5 - 125;
        const nx = Math.max(-halfW, Math.min(halfW, world.x + this.gesture.offsetWorldX));
        const ny = Math.max(-halfH, Math.min(halfH, world.y + this.gesture.offsetWorldY));
        const deltaX = nx - this.gesture.lastWorldX;
        this.gesture.lastWorldX = nx;
        this.vfx.springs.onDragMove(this.draggingPostId, nx, ny, deltaX);
      }
    }
  }

  _onPointerUp(e) {
    const pt = this._pointerCoords(e);
    this.pointers.delete(e.pointerId);

    if (!this.gesture) return;
    const g = this.gesture;

    if (this.pointers.size === 0) {
      this.gesture = null;
    } else if (g.mode === "pinch" && this.pointers.size === 1) {
      const rem = Array.from(this.pointers.values())[0];
      this.gesture = { mode: "pan", lastSx: rem.sx, lastSy: rem.sy };
      return;
    }

    const dist = Math.hypot(pt.sx - (g.startSx || 0), pt.sy - (g.startSy || 0));

    if (g.mode === "connector_pick" && dist < 14) {
      if (!this.connectorSourceId) {
        this.connectorSourceId = g.post.id;
        this.callbacks.onConnectorSourcePicked?.(g.post);
      } else if (this.connectorSourceId === g.post.id) {
        this.connectorSourceId = 0;
      } else {
        const fromId = this.connectorSourceId;
        this.connectorSourceId = 0;
        this.callbacks.onConnectNotes?.(fromId, g.post.id, this.connectorStyle);
      }
    } else if (g.mode === "button" && dist < 14) {
      const world = this.vfx.camera.screenToWorld(pt.sx, pt.sy, this.viewW, this.viewH);
      const hk = g.hit.kind;
      if (hk === "stamp") {
        this.vfx.springs.triggerStampBounce(g.hit.post.id, g.hit.stampType);
        this.vfx.burstReaction(world.x, world.y, g.hit.stampType);
        this.callbacks.onReact?.(g.hit.post, g.hit.stampType);
      } else if (hk === "like_heart") {
        this.vfx.springs.triggerStampBounce(g.hit.post.id, "like_heart");
        this.vfx.burstReaction(world.x, world.y, "heart");
        this.callbacks.onToggleLike?.(g.hit.post);
      } else if (hk === "dot_vote") {
        this.vfx.springs.triggerStampBounce(g.hit.post.id, "dot_vote");
        this.vfx.burstReaction(world.x, world.y, "star");
        this.callbacks.onToggleDotVote?.(g.hit.post);
      } else if (hk === "cassette") {
        this.callbacks.onToggleAudioPlay?.(g.hit.post);
      } else if (hk === "reveal_card") {
        this.vfx.burstSpotlightStars(world.x, world.y, 44);
        this.callbacks.onRevealCard?.(g.hit.post);
      } else if (hk === "spotlight") {
        this.callbacks.onToggleSpotlight?.(g.hit.post);
      } else if (hk === "add_section") {
        this.callbacks.onAddSection?.();
      } else if (hk === "add_to_section") {
        this.callbacks.onAddNoteToSection?.(g.hit.sectionIndex);
      } else if (hk === "map_pin") {
        if (this.activeMapPopupPostId === g.hit.post.id) {
          this.callbacks.onSelectNote?.(g.hit.post);
        } else {
          this.activeMapPopupPostId = g.hit.post.id;
          this.callbacks.onMapPinSelected?.(g.hit.post);
        }
      }
    } else if (g.mode === "note_dragging") {
      const postId = this.draggingPostId;
      const sp = this.vfx.springs.map.get(postId);
      this.vfx.springs.onDrop(postId);
      this.draggingPostId = 0;
      if (sp) {
        const meta = getThemeMeta(this.themeId);
        this.vfx.puffDust(sp.x, sp.y + 20, meta.dustColor, 20);
        this.vfx.camera.addTrauma(0.08);
        const newSection = resolveSectionFromDropX(sp.x, this.layout);
        this.callbacks.onNoteMoved?.(g.post, Math.round(sp.x), Math.round(sp.y), newSection);
        if (this.modeId === "columns" && newSection !== null) {
          // Snap smoothly back into new column slot
          g.post.section_index = newSection;
          g.post.column_index = newSection;
          this.syncBoardData({ board: this.board, posts: this.posts, isAdmin: this.isAdmin });
        }
      }
    } else if ((g.mode === "note_drag_candidate" || g.mode === "note_tap_only") && dist < 10) {
      if (!g.post.sealed) {
        this.callbacks.onSelectNote?.(g.post);
      }
    }

    this.canvas.style.cursor = this.mapPickActive ? "crosshair" : "grab";
  }

  _onWheel(e) {
    e.preventDefault();
    const pt = this._pointerCoords(e);
    if (e.ctrlKey || e.metaKey) {
      const factor = Math.exp(-e.deltaY * 0.0022);
      const nextZoom = this.vfx.camera.zoom * factor;
      this.vfx.camera.zoomAtScreenPoint(nextZoom, pt.sx, pt.sy, this.viewW, this.viewH);
      this.callbacks.onZoomChanged?.(this.vfx.camera.zoom);
    } else {
      this.vfx.camera.panByScreenDelta(-e.deltaX, -e.deltaY);
    }
  }
}
