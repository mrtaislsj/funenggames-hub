// Centralized Hardware-Accelerated 5-Layer 2D/2.5D HTML5 Canvas StageRenderer for Class Pinboard
// High-DPI scaling (max 2x), clamped dt <= 0.05, auto-pause on document.hidden,
// offscreen downsampled real-time bloom buffer, and multi-touch pan/zoom/spring-drag physics.
// Strictly ZERO Unicode emojis and ZERO SVG elements anywhere in this module.

import { VFXEngine } from "./pb-vfx.js?v=1";
import { PinboardThemeRenderer, getThemeMeta } from "./pb-themes.js?v=1";
import { drawNoteGlow, drawPinboardNote, getNoteDimensions } from "./pb-notes.js?v=1";

export class PinboardStageRenderer {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.callbacks = callbacks;

    this.vfx = new VFXEngine();
    this.themeRenderer = new PinboardThemeRenderer();

    this.themeId = "cork_studio";
    this.board = null;
    this.posts = [];
    this.columns = [];
    this.isAdmin = false;
    this.spotlightPostId = 0;

    // World-space board bounds
    this.boardRect = { x: -780, y: -480, w: 1560, h: 960 };

    // Offscreen downsampled bloom buffers (0.32x resolution for silky 60fps iPad performance)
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

    // Cached hit geometry per post ID from latest render
    this.hitCache = new Map();
    this.hoveredPostId = 0;
    this.draggingPostId = 0;

    // Active pointer & pinch tracking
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

  setTheme(themeId, { silent = false } = {}) {
    const meta = getThemeMeta(themeId);
    const changed = this.themeId !== meta.id;
    this.themeId = meta.id;
    if (changed && !silent && this.callbacks.onThemeChanged) {
      this.callbacks.onThemeChanged(meta);
    }
  }

  syncBoardData({ board, posts = [], isAdmin = false } = {}, { celebrateNewIds = [] } = {}) {
    this.board = board || null;
    this.isAdmin = Boolean(isAdmin);
    if (board?.theme_id) {
      this.themeId = getThemeMeta(board.theme_id).id;
    }

    const cols =
      board && (board.layout_type === "split_2" || board.layout_type === "columns") && Array.isArray(board.columns)
        ? board.columns
        : [];
    this.columns = cols;

    // Expand board height dynamically when many notes are pinned
    const rowsNeeded = Math.max(2, Math.ceil(Math.max(1, posts.length) / 4));
    const boardW = Math.max(1560, cols.length >= 3 ? cols.length * 420 : 1560);
    const boardH = Math.max(960, rowsNeeded * 310 + 180);
    this.boardRect = {
      x: -boardW * 0.5,
      y: -boardH * 0.5,
      w: boardW,
      h: boardH
    };

    this.posts = Array.isArray(posts) ? posts : [];
    const activeIds = new Set();

    this.posts.forEach((p, idx) => {
      activeIds.add(p.id);
      const pos = this._resolvePostPosition(p, idx);
      const rot = Number.isFinite(Number(p.rotation)) && Number(p.rotation) !== 0
        ? Number(p.rotation)
        : (((p.id * 37) % 61) / 10) - 3;
      this.vfx.springs.ensure(p.id, pos.x, pos.y, rot);

      if (celebrateNewIds.includes(p.id)) {
        this.vfx.burstConfetti(pos.x, pos.y - 30, 58);
      }
    });

    this.vfx.springs.prune(activeIds);

    const prevSpot = this.spotlightPostId;
    this.spotlightPostId = Number(board?.spotlight_post_id) || 0;
    if (this.spotlightPostId > 0 && this.spotlightPostId !== prevSpot) {
      this.focusOnPost(this.spotlightPostId, { burst: true });
    } else if (this.spotlightPostId === 0 && prevSpot > 0) {
      this.vfx.camera.resetView();
    }
  }

  focusOnPost(postId, { burst = false } = {}) {
    const sp = this.vfx.springs.map.get(postId);
    if (!sp) return;
    this.vfx.camera.focusOnWorldPoint(sp.targetX, sp.targetY, 1.32);
    if (burst) {
      this.vfx.burstSpotlightStars(sp.targetX, sp.targetY);
    }
  }

  celebratePinAtWorld(wx, wy) {
    this.vfx.burstConfetti(wx, wy, 60);
    this.vfx.camera.addTrauma(0.14);
  }

  getNextOpenSlot(columnIndex = 0) {
    const idx = this.posts.length;
    return this._computeGridPosition(idx, columnIndex);
  }

  _resolvePostPosition(post, index) {
    const px = Number(post.pos_x) || 0;
    const py = Number(post.pos_y) || 0;
    if (Math.abs(px) > 0.5 || Math.abs(py) > 0.5) {
      return { x: px, y: py };
    }
    return this._computeGridPosition(index, Number(post.column_index) || 0, post.id);
  }

  _computeGridPosition(index, columnIndex = 0, jitterSeed = index + 1) {
    const { x, y, w } = this.boardRect;
    const topOffset = this.columns.length >= 2 ? 175 : 145;
    if (this.columns.length >= 2) {
      const colCount = this.columns.length;
      const col = Math.max(0, Math.min(colCount - 1, columnIndex));
      const colW = w / colCount;
      const subCols = colW >= 540 ? 2 : 1;
      const localIdx = Math.floor(index / colCount);
      const sc = localIdx % subCols;
      const sr = Math.floor(localIdx / subCols);
      const cellW = colW / subCols;
      const jx = (((jitterSeed * 53) % 19) - 9);
      const jy = (((jitterSeed * 29) % 15) - 7);
      return {
        x: x + col * colW + (sc + 0.5) * cellW + jx,
        y: y + topOffset + sr * 298 + jy
      };
    }

    const cols = 4;
    const col = index % cols;
    const row = Math.floor(index / cols);
    const padX = 185;
    const usableW = w - padX * 2;
    const stepX = usableW / Math.max(1, cols - 1);
    const jx = (((jitterSeed * 47) % 23) - 11);
    const jy = (((jitterSeed * 31) % 19) - 9);
    return {
      x: x + padX + col * stepX + jx,
      y: y + topOffset + row * 298 + jy
    };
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

    // LAYER 1: Far Parallax & God-Rays
    this.themeRenderer.drawLayer1(ctx, viewW, viewH, this.time, cam, this.themeId);

    // WORLD-SPACE CAMERA TRANSFORM FOR LAYERS 2 & 3
    ctx.save();
    cam.applyToContext(ctx, viewW, viewH);

    // LAYER 2: Midground Physical Board Surface & Frame
    this.themeRenderer.drawLayer2(ctx, this.boardRect, this.time, this.themeId, this.columns);

    if (this.posts.length === 0) {
      this._drawEmptyBoardGuide(ctx, themeMeta);
    }

    // LAYER 3: Active 2.5D Notes, Polaroid Pictures, Fasteners, Author Plates & World Particles
    const ordered = this._getOrderedPosts();
    for (const post of ordered) {
      const sp = this.vfx.springs.map.get(post.id);
      if (!sp) continue;
      const isSpot = this.spotlightPostId === post.id;
      const hitInfo = drawPinboardNote(ctx, post, sp, {
        time: this.time,
        isSpotlighted: isSpot,
        isAdmin: this.isAdmin,
        isHovered: this.hoveredPostId === post.id,
        onImageLoad: () => {}
      });
      this.hitCache.set(post.id, hitInfo);
    }

    // Spotlight Dimming Veil around non-spotlighted area + World VFX Particles
    this.vfx.drawWorldParticles(ctx);
    ctx.restore();

    // LAYER 4: Foreground Motes, Rain/Petals/Bubbles, Vignette & Real-Time Offscreen Bloom
    this.vfx.drawAmbientForeground(ctx, viewW, viewH, this.time, themeMeta.moteColor);
    this.themeRenderer.drawLayer4(ctx, viewW, viewH, this.time, cam, this.themeId);
    this._compositeBloom(ctx, viewW, viewH, themeMeta);

    ctx.restore();
  }

  _drawEmptyBoardGuide(ctx, themeMeta) {
    ctx.save();
    const pw = 460;
    const ph = 118;
    ctx.fillStyle = themeMeta.darkUi ? "rgba(15, 23, 42, 0.56)" : "rgba(255, 255, 255, 0.68)";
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
    ctx.fillText("Board Ready for First Sticky Note", 0, -14);

    ctx.fillStyle = themeMeta.darkUi ? "#cbd5e1" : "#475569";
    ctx.font = "600 13.5px system-ui, -apple-system, sans-serif";
    ctx.fillText("Tap + New Note or Add Picture below to pin your idea to the wall.", 0, 18);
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

    this.vfx.drawWorldGlow(gctx, scaleX, scaleY, viewW, viewH);

    // Multi-pass downsample -> upsample soft blur (works identically on iPad Safari & desktop Chrome)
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

  _worldToNoteLocal(wx, wy, sp) {
    const dx = wx - sp.x;
    const dy = wy - sp.y;
    const angle = -((sp.baseRot || 0) + (sp.swingAngle || 0));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rx = dx * cos - dy * sin;
    const ry = dx * sin + dy * cos;
    return {
      lx: rx / Math.max(0.2, sp.scaleX || 1),
      ly: ry / Math.max(0.2, sp.scaleY || 1)
    };
  }

  _hitTestWorld(wx, wy) {
    const ordered = this._getOrderedPosts();
    for (let i = ordered.length - 1; i >= 0; i -= 1) {
      const post = ordered[i];
      const sp = this.vfx.springs.map.get(post.id);
      if (!sp) continue;
      const hit = this.hitCache.get(post.id) || getNoteDimensions(post);
      const { lx, ly } = this._worldToNoteLocal(wx, wy, sp);
      const hw = hit.w * 0.5;
      const hh = hit.h * 0.5;
      if (lx < -hw || lx > hw || ly < -hh || ly > hh) continue;

      if (hit.spotlightBtn) {
        const b = hit.spotlightBtn;
        if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
          return { kind: "spotlight", post };
        }
      }
      if (Array.isArray(hit.stamps)) {
        for (const st of hit.stamps) {
          if (lx >= st.x && lx <= st.x + st.w && ly >= st.y && ly <= st.y + st.h) {
            return { kind: "stamp", post, stampType: st.type };
          }
        }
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
    const hit = this._hitTestWorld(world.x, world.y);

    if (hit && (hit.kind === "stamp" || hit.kind === "spotlight")) {
      this.gesture = {
        mode: "button",
        hit,
        startSx: pt.sx,
        startSy: pt.sy
      };
      return;
    }

    if (hit && hit.kind === "note") {
      const canDrag =
        !hit.post.sealed &&
        (this.isAdmin || (hit.post.isOwn && (!this.board || this.board.status === "open")));
      this.gesture = {
        mode: canDrag ? "note_drag_candidate" : "note_tap_only",
        post: hit.post,
        startSx: pt.sx,
        startSy: pt.sy,
        offsetWorldX: hit.sp.x - world.x,
        offsetWorldY: hit.sp.y - world.y,
        lastWorldX: hit.sp.x,
        moved: false
      };
      return;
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
      this.canvas.style.cursor = hit ? "pointer" : "grab";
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

    if (g.mode === "button") {
      const dist = Math.hypot(pt.sx - g.startSx, pt.sy - g.startSy);
      if (dist < 14) {
        const world = this.vfx.camera.screenToWorld(pt.sx, pt.sy, this.viewW, this.viewH);
        if (g.hit.kind === "stamp") {
          this.vfx.springs.triggerStampBounce(g.hit.post.id, g.hit.stampType);
          this.vfx.burstReaction(world.x, world.y, g.hit.stampType);
          this.callbacks.onReact?.(g.hit.post, g.hit.stampType);
        } else if (g.hit.kind === "spotlight") {
          this.callbacks.onToggleSpotlight?.(g.hit.post);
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
        this.callbacks.onNoteMoved?.(g.post, Math.round(sp.x), Math.round(sp.y));
      }
    } else if (g.mode === "note_drag_candidate" || g.mode === "note_tap_only") {
      const dist = Math.hypot(pt.sx - g.startSx, pt.sy - g.startSy);
      if (dist < 10 && !g.post.sealed) {
        this.callbacks.onSelectNote?.(g.post);
      }
    }

    this.canvas.style.cursor = "grab";
  }

  _onWheel(e) {
    e.preventDefault();
    const pt = this._pointerCoords(e);
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
      const factor = Math.exp(-e.deltaY * 0.0014);
      const nextZoom = this.vfx.camera.zoom * factor;
      this.vfx.camera.zoomAtScreenPoint(nextZoom, pt.sx, pt.sy, this.viewW, this.viewH);
      this.callbacks.onZoomChanged?.(this.vfx.camera.zoom);
    } else {
      this.vfx.camera.panByScreenDelta(-e.deltaX, -e.deltaY);
    }
  }
}
