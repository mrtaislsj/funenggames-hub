// All Nine Pinboard Layout Modes, Section Engines, Animated Freeform Connectors & 2.5D Procedural Maps
// Supports Wall, Columns, Grid, Table, Freeform, Rows, Timeline, Stream, and Map with zero-SVG / zero-emoji Canvas art.

import { formatAuthorPlate, getCachedNoteImage, getNoteDimensions, drawProceduralGlyph } from "./pb-notes.js?v=3";

export const PINBOARD_MODE_CATALOG = Object.freeze([
  { id: "wall", label: "Wall", sectionsRule: "none", desc: "Compact brick masonry without sections" },
  { id: "columns", label: "Columns", sectionsRule: "always", desc: "Vertical shelf columns with sections" },
  { id: "grid", label: "Grid", sectionsRule: "optional", desc: "Neat uniform rows of cards" },
  { id: "table", label: "Table", sectionsRule: "optional", desc: "Structured rows & field columns" },
  { id: "freeform", label: "Freeform", sectionsRule: "none", desc: "Open space with linked connectors" },
  { id: "rows", label: "Rows", sectionsRule: "optional", desc: "Stacked horizontal chronological tracks" },
  { id: "timeline", label: "Timeline", sectionsRule: "optional", desc: "Chronological dotted timeline axis" },
  { id: "stream", label: "Stream", sectionsRule: "optional", desc: "Centered top-to-bottom journal feed" },
  { id: "map", label: "Map", sectionsRule: "optional", desc: "Geographic pins on 2.5D illustrated maps" }
]);

export const MAP_PRESET_CATALOG = Object.freeze([
  { id: "hk_kowloon", label: "Hong Kong & Kowloon" },
  { id: "world_explorer", label: "World Explorer Map" },
  { id: "school_campus", label: "School & Neighborhood" },
  { id: "custom", label: "Custom Uploaded Map" }
]);

const SECTION_COLORS = [
  "#38bdf8",
  "#f59e0b",
  "#34d399",
  "#f472b6",
  "#a78bfa",
  "#fb7185"
];

export function normalizeModeId(rawMode) {
  const m = String(rawMode || "wall").trim().toLowerCase();
  if (m === "split_2") return "columns";
  if (m === "comic_4") return "grid";
  if (PINBOARD_MODE_CATALOG.some((it) => it.id === m)) return m;
  return "wall";
}

export function getEffectiveSections(board) {
  const mode = normalizeModeId(board?.layout_type);
  if (mode === "wall" || mode === "freeform") return [];
  const rawList = Array.isArray(board?.sections) && board.sections.length > 0
    ? board.sections
    : Array.isArray(board?.columns)
      ? board.columns
      : [];
  if (mode === "columns") {
    return rawList.length >= 1 ? rawList : ["What", "Where", "When", "Why"];
  }
  if (Number(board?.sections_enabled) === 1) {
    return rawList.length >= 1 ? rawList : ["Section 1", "Section 2"];
  }
  return [];
}

/**
 * Computes world-space board bounds, per-post target coordinates/scales/rotations,
 * and mode-specific chrome metadata (section headers, timeline nodes, table rows, map pins).
 */
export function computePinboardModeLayout(board, posts = []) {
  const mode = normalizeModeId(board?.layout_type);
  const sections = getEffectiveSections(board);
  const hasSections = sections.length > 0;
  const targets = new Map();
  const sectionHeaders = [];
  const timelineAxes = [];
  const rowTracks = [];
  const tableRows = [];
  let addSectionBtn = null;

  const chronoPosts = [...posts].sort((a, b) => (a.created_ms || 0) - (b.created_ms || 0) || a.id - b.id);

  if (mode === "wall") {
    // 1. WALL: Compact brick-like 4-column staggered masonry layout without sections
    const colCount = 4;
    const colW = 316;
    const totalW = colCount * colW + 180;
    const startX = -totalW * 0.5 + 90 + colW * 0.5;
    const colHeights = new Array(colCount).fill(0);

    posts.forEach((p, idx) => {
      let bestCol = 0;
      for (let c = 1; c < colCount; c += 1) {
        if (colHeights[c] < colHeights[bestCol]) bestCol = c;
      }
      const dim = getNoteDimensions(p);
      const cx = startX + bestCol * colW + (((p.id * 17) % 11) - 5);
      const topY = colHeights[bestCol];
      const cy = topY + dim.h * 0.5;
      colHeights[bestCol] = topY + dim.h + 30;
      const rot = (((p.id * 37) % 45) / 10) - 2.25;
      targets.set(p.id, { x: cx, y: cy, rot, scaleW: 1, visibleAsCard: true, idx });
    });

    const contentH = Math.max(720, Math.max(...colHeights) + 160);
    const boardRect = { x: -totalW * 0.5, y: -contentH * 0.5, w: totalW, h: contentH };
    const shiftY = boardRect.y + 100;
    for (const t of targets.values()) t.y += shiftY;
    return { mode, boardRect, targets, sections, sectionHeaders, timelineAxes, rowTracks, tableRows, addSectionBtn };
  }

  if (mode === "columns") {
    // 2. COLUMNS: Vertical shelf columns with sections ALWAYS enabled + "+ Add Section" button
    const colCount = Math.max(1, sections.length);
    const colW = 345;
    const boardW = Math.max(1480, colCount * colW + 180);
    const actualColW = (boardW - 120) / colCount;
    const buckets = Array.from({ length: colCount }, () => []);
    for (const p of posts) {
      const sIdx = Math.max(0, Math.min(colCount - 1, Number(p.section_index ?? p.column_index) || 0));
      buckets[sIdx].push(p);
    }

    // Use 2 sub-columns per category whenever each category column is wide enough to fit two notes comfortably
    const useTwoSubCols = actualColW >= 588;
    const subColOffset = useTwoSubCols ? Math.min(154, Math.floor((actualColW - 44) / 4)) : 0;

    let maxColH = 680;
    buckets.forEach((list, cIdx) => {
      const colCenterX = -boardW * 0.5 + 60 + (cIdx + 0.5) * actualColW;
      if (useTwoSubCols) {
        const subY = [148, 148];
        for (const p of list) {
          const dim = getNoteDimensions(p);
          if (dim.w > subColOffset * 2 - 16) {
            // Wide note (e.g. Ribbon Banner) spans centered across both sub-columns
            const rowY = Math.max(subY[0], subY[1]);
            targets.set(p.id, {
              x: colCenterX,
              y: rowY + dim.h * 0.5,
              rot: (((p.id * 19) % 25) / 10) - 1.2,
              scaleW: 1,
              visibleAsCard: true,
              sectionIndex: cIdx
            });
            const nextY = rowY + dim.h + 26;
            subY[0] = nextY;
            subY[1] = nextY;
          } else {
            // Place in whichever sub-column is shorter so both columns stay balanced
            const subIdx = subY[1] < subY[0] ? 1 : 0;
            const x = colCenterX + (subIdx === 0 ? -subColOffset : subColOffset);
            targets.set(p.id, {
              x,
              y: subY[subIdx] + dim.h * 0.5,
              rot: (((p.id * 19) % 25) / 10) - 1.2,
              scaleW: 1,
              visibleAsCard: true,
              sectionIndex: cIdx
            });
            subY[subIdx] += dim.h + 26;
          }
        }
        const colEnd = Math.max(subY[0], subY[1]);
        if (colEnd + 110 > maxColH) maxColH = colEnd + 110;
      } else {
        let curY = 148;
        for (const p of list) {
          const dim = getNoteDimensions(p);
          targets.set(p.id, {
            x: colCenterX,
            y: curY + dim.h * 0.5,
            rot: (((p.id * 19) % 25) / 10) - 1.2,
            scaleW: 1,
            visibleAsCard: true,
            sectionIndex: cIdx
          });
          curY += dim.h + 28;
        }
        if (curY + 110 > maxColH) maxColH = curY + 110;
      }
    });

    const boardRect = { x: -boardW * 0.5, y: -maxColH * 0.5, w: boardW, h: maxColH };
    for (const t of targets.values()) t.y += boardRect.y;

    const sectionAddBtns = [];
    sections.forEach((secTitle, cIdx) => {
      const shX = boardRect.x + 60 + cIdx * actualColW + 10;
      const shY = boardRect.y + 24;
      const shW = actualColW - 20;
      const shH = 42;
      const btnCx = shX + shW * 0.5;
      const btnCy = shY + shH + 26;
      const btnR = 16;
      const addPostBtn = {
        sectionIndex: cIdx,
        cx: btnCx,
        cy: btnCy,
        r: btnR,
        x: btnCx - btnR - 4,
        y: btnCy - btnR - 4,
        w: (btnR + 4) * 2,
        h: (btnR + 4) * 2
      };
      sectionAddBtns.push(addPostBtn);
      sectionHeaders.push({
        index: cIdx,
        title: secTitle,
        x: shX,
        y: shY,
        w: shW,
        h: shH,
        dividerX: cIdx > 0 ? boardRect.x + 60 + cIdx * actualColW : null,
        color: SECTION_COLORS[cIdx % SECTION_COLORS.length],
        addPostBtn
      });
    });

    if (sections.length < 6) {
      addSectionBtn = {
        x: boardRect.x + boardRect.w - 156,
        y: boardRect.y + 24,
        w: 132,
        h: 38
      };
    }
    return {
      mode,
      boardRect,
      targets,
      sections,
      sectionHeaders,
      sectionAddBtns,
      timelineAxes,
      rowTracks,
      tableRows,
      addSectionBtn
    };
  }

  if (mode === "grid") {
    // 3. GRID: Neat uniform rows of cards with optional horizontal section dividers
    const cols = 4;
    const cellW = 324;
    const cellH = 306;
    const boardW = cols * cellW + 160;
    const groups = hasSections
      ? sections.map((title, idx) => ({
          title,
          idx,
          items: posts.filter((p) => Math.max(0, Math.min(sections.length - 1, Number(p.section_index ?? p.column_index) || 0)) === idx)
        }))
      : [{ title: "", idx: 0, items: posts }];

    let cursorY = 70;
    const tempHeaders = [];
    for (const g of groups) {
      if (hasSections) {
        tempHeaders.push({
          index: g.idx,
          title: g.title,
          relY: cursorY,
          color: SECTION_COLORS[g.idx % SECTION_COLORS.length]
        });
        cursorY += 62;
      }
      const rows = Math.max(1, Math.ceil(Math.max(1, g.items.length) / cols));
      g.items.forEach((p, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        targets.set(p.id, {
          x: -boardW * 0.5 + 80 + (c + 0.5) * cellW,
          relY: cursorY + (r + 0.5) * cellH,
          y: 0,
          rot: 0,
          scaleW: 1,
          visibleAsCard: true
        });
      });
      cursorY += (g.items.length > 0 ? rows * cellH : 90) + 28;
    }

    const boardH = Math.max(820, cursorY + 60);
    const boardRect = { x: -boardW * 0.5, y: -boardH * 0.5, w: boardW, h: boardH };
    for (const t of targets.values()) t.y = boardRect.y + t.relY;
    for (const h of tempHeaders) {
      sectionHeaders.push({
        index: h.index,
        title: h.title,
        x: boardRect.x + 70,
        y: boardRect.y + h.relY,
        w: boardW - 140,
        h: 40,
        color: h.color
      });
    }
    return { mode, boardRect, targets, sections, sectionHeaders, timelineAxes, rowTracks, tableRows, addSectionBtn };
  }

  if (mode === "table") {
    // 4. TABLE: Structured data table (each post = row, each field = column) with optional sections
    const tableW = 1360;
    const boardW = 1520;
    const rowH = 74;
    const groups = hasSections
      ? sections.map((title, idx) => ({
          title,
          idx,
          items: chronoPosts.filter(
            (p) => Math.max(0, Math.min(sections.length - 1, Number(p.section_index ?? p.column_index) || 0)) === idx
          )
        }))
      : [{ title: "", idx: 0, items: chronoPosts }];

    let cursorY = 112;
    const tempHeaders = [];
    const tempRows = [];
    for (const g of groups) {
      if (hasSections) {
        tempHeaders.push({
          index: g.idx,
          title: g.title,
          relY: cursorY,
          color: SECTION_COLORS[g.idx % SECTION_COLORS.length]
        });
        cursorY += 44;
      }
      for (const p of g.items) {
        tempRows.push({ post: p, relY: cursorY, h: rowH, sectionIndex: g.idx });
        targets.set(p.id, {
          x: 0,
          relY: cursorY + rowH * 0.5,
          y: 0,
          rot: 0,
          scaleW: 1,
          visibleAsCard: false
        });
        cursorY += rowH + 8;
      }
      if (g.items.length === 0) cursorY += 42;
    }

    const boardH = Math.max(760, cursorY + 80);
    const boardRect = { x: -boardW * 0.5, y: -boardH * 0.5, w: boardW, h: boardH };
    const tableX = -tableW * 0.5;
    for (const t of targets.values()) t.y = boardRect.y + t.relY;
    for (const h of tempHeaders) {
      sectionHeaders.push({
        index: h.index,
        title: h.title,
        x: tableX,
        y: boardRect.y + h.relY,
        w: tableW,
        h: 36,
        color: h.color
      });
    }
    for (const r of tempRows) {
      tableRows.push({
        post: r.post,
        x: tableX,
        y: boardRect.y + r.relY,
        w: tableW,
        h: r.h
      });
    }
    return {
      mode,
      boardRect,
      tableHeaderRect: { x: tableX, y: boardRect.y + 52, w: tableW, h: 46 },
      targets,
      sections,
      sectionHeaders,
      timelineAxes,
      rowTracks,
      tableRows,
      addSectionBtn
    };
  }

  if (mode === "freeform") {
    // 5. FREEFORM: Open 2.5D workspace without sections + animated directional connectors
    const boardW = 2200;
    const boardH = 1440;
    const boardRect = { x: -boardW * 0.5, y: -boardH * 0.5, w: boardW, h: boardH };
    posts.forEach((p, idx) => {
      const hasSaved = Math.abs(Number(p.pos_x) || 0) > 0.5 || Math.abs(Number(p.pos_y) || 0) > 0.5;
      let wx = Number(p.pos_x) || 0;
      let wy = Number(p.pos_y) || 0;
      if (!hasSaved) {
        // Golden-angle spiral scatter for unpositioned notes
        const angle = idx * 2.39996;
        const radius = 150 + Math.sqrt(idx + 1) * 145;
        wx = Math.cos(angle) * Math.min(boardW * 0.38, radius);
        wy = Math.sin(angle) * Math.min(boardH * 0.36, radius * 0.72);
      }
      const rot = Number.isFinite(Number(p.rotation)) && Number(p.rotation) !== 0
        ? Number(p.rotation)
        : (((p.id * 31) % 50) / 10) - 2.5;
      targets.set(p.id, { x: wx, y: wy, rot, scaleW: 1, visibleAsCard: true });
    });
    return { mode, boardRect, targets, sections: [], sectionHeaders, timelineAxes, rowTracks, tableRows, addSectionBtn };
  }

  if (mode === "rows") {
    // 6. ROWS: Stacked horizontal chronological tracks (NO dotted timeline line), optional sections
    const cardSpacingX = 322;
    const groups = hasSections
      ? sections.map((title, idx) => ({
          title,
          idx,
          items: chronoPosts.filter(
            (p) => Math.max(0, Math.min(sections.length - 1, Number(p.section_index ?? p.column_index) || 0)) === idx
          )
        }))
      : (() => {
          // Without sections, stack neat horizontal tracks of up to 6 chronological notes per track
          const perRow = 6;
          const count = Math.max(1, Math.ceil(Math.max(1, chronoPosts.length) / perRow));
          return Array.from({ length: count }, (_, rIdx) => ({
            title: `Track ${rIdx + 1}`,
            idx: rIdx,
            items: chronoPosts.slice(rIdx * perRow, (rIdx + 1) * perRow)
          }));
        })();

    const maxItemsInTrack = Math.max(4, ...groups.map((g) => g.items.length));
    const boardW = Math.max(1560, maxItemsInTrack * cardSpacingX + 340);
    const laneH = 334;
    const boardH = Math.max(820, groups.length * laneH + 140);
    const boardRect = { x: -boardW * 0.5, y: -boardH * 0.5, w: boardW, h: boardH };

    groups.forEach((g, gIdx) => {
      const laneTop = boardRect.y + 68 + gIdx * laneH;
      rowTracks.push({
        title: hasSections ? g.title : `Chronological Row ${gIdx + 1}`,
        x: boardRect.x + 46,
        y: laneTop,
        w: boardW - 92,
        h: laneH - 22,
        color: SECTION_COLORS[gIdx % SECTION_COLORS.length]
      });
      g.items.forEach((p, i) => {
        targets.set(p.id, {
          x: boardRect.x + 230 + i * cardSpacingX,
          y: laneTop + 178,
          rot: 0,
          scaleW: 1,
          visibleAsCard: true
        });
      });
    });
    return { mode, boardRect, targets, sections, sectionHeaders, timelineAxes, rowTracks, tableRows, addSectionBtn };
  }

  if (mode === "timeline") {
    // 7. TIMELINE: Horizontal chronological layout along a stylized dotted timeline axis + milestone nodes
    const stepX = 336;
    const groups = hasSections
      ? sections.map((title, idx) => ({
          title,
          idx,
          items: chronoPosts.filter(
            (p) => Math.max(0, Math.min(sections.length - 1, Number(p.section_index ?? p.column_index) || 0)) === idx
          )
        }))
      : [{ title: "Class Timeline", idx: 0, items: chronoPosts }];

    const maxLen = Math.max(4, ...groups.map((g) => g.items.length));
    const boardW = Math.max(1660, maxLen * stepX + 420);
    const bandH = hasSections ? 560 : 760;
    const boardH = Math.max(860, groups.length * bandH + 120);
    const boardRect = { x: -boardW * 0.5, y: -boardH * 0.5, w: boardW, h: boardH };

    groups.forEach((g, gIdx) => {
      const axisY = boardRect.y + 90 + gIdx * bandH + bandH * 0.48;
      const nodes = [];
      g.items.forEach((p, i) => {
        const nx = boardRect.x + 250 + i * stepX;
        const above = i % 2 === 0;
        const offset = hasSections ? 148 : 176;
        const ny = above ? axisY - offset : axisY + offset;
        targets.set(p.id, {
          x: nx,
          y: ny,
          rot: 0,
          scaleW: 1,
          visibleAsCard: true
        });
        nodes.push({
          postId: p.id,
          x: nx,
          axisY,
          cardY: ny,
          label: formatShortTime(p.created_ms, i + 1)
        });
      });
      timelineAxes.push({
        title: hasSections ? g.title : "",
        x1: boardRect.x + 110,
        x2: boardRect.x + boardW - 110,
        y: axisY,
        color: SECTION_COLORS[gIdx % SECTION_COLORS.length],
        nodes
      });
    });
    return { mode, boardRect, targets, sections, sectionHeaders, timelineAxes, rowTracks, tableRows, addSectionBtn };
  }

  if (mode === "stream") {
    // 8. STREAM: Centered top-to-bottom wide journal feed with optional sections
    const boardW = 1140;
    const groups = hasSections
      ? sections.map((title, idx) => ({
          title,
          idx,
          items: posts.filter(
            (p) => Math.max(0, Math.min(sections.length - 1, Number(p.section_index ?? p.column_index) || 0)) === idx
          )
        }))
      : [{ title: "", idx: 0, items: posts }];

    let cursorY = 80;
    const tempHeaders = [];
    for (const g of groups) {
      if (hasSections) {
        tempHeaders.push({
          index: g.idx,
          title: g.title,
          relY: cursorY,
          color: SECTION_COLORS[g.idx % SECTION_COLORS.length]
        });
        cursorY += 58;
      }
      for (const p of g.items) {
        const dim = getNoteDimensions(p);
        targets.set(p.id, {
          x: 0,
          relY: cursorY + dim.h * 0.5,
          y: 0,
          rot: 0,
          scaleW: 1.52,
          visibleAsCard: true
        });
        cursorY += dim.h + 32;
      }
      if (g.items.length === 0) cursorY += 64;
    }

    const boardH = Math.max(860, cursorY + 90);
    const boardRect = { x: -boardW * 0.5, y: -boardH * 0.5, w: boardW, h: boardH };
    for (const t of targets.values()) t.y = boardRect.y + t.relY;
    for (const h of tempHeaders) {
      sectionHeaders.push({
        index: h.index,
        title: h.title,
        x: -240,
        y: boardRect.y + h.relY,
        w: 480,
        h: 40,
        color: h.color
      });
    }
    return { mode, boardRect, targets, sections, sectionHeaders, timelineAxes, rowTracks, tableRows, addSectionBtn };
  }

  // 9. MAP: Geographic pins over illustrated 2.5D procedural Canvas maps
  const boardW = 1580;
  const boardH = 980;
  const boardRect = { x: -boardW * 0.5, y: -boardH * 0.5, w: boardW, h: boardH };
  const mapRect = { x: boardRect.x + 44, y: boardRect.y + 72, w: boardW - 88, h: boardH - 116 };

  posts.forEach((p, idx) => {
    const mx = Number.isFinite(Number(p.map_x)) ? Number(p.map_x) : 0.22 + ((idx * 0.17) % 0.62);
    const my = Number.isFinite(Number(p.map_y)) ? Number(p.map_y) : 0.24 + ((idx * 0.23) % 0.55);
    const wx = mapRect.x + mx * mapRect.w;
    const wy = mapRect.y + my * mapRect.h;
    const secIdx = hasSections
      ? Math.max(0, Math.min(sections.length - 1, Number(p.section_index ?? p.column_index) || 0))
      : 0;
    targets.set(p.id, {
      x: wx,
      y: wy,
      rot: 0,
      scaleW: 1,
      visibleAsCard: false,
      isMapPin: true,
      pinColor: SECTION_COLORS[secIdx % SECTION_COLORS.length],
      sectionIndex: secIdx
    });
  });

  if (hasSections) {
    sections.forEach((secTitle, sIdx) => {
      sectionHeaders.push({
        index: sIdx,
        title: secTitle,
        x: mapRect.x + 14 + sIdx * 168,
        y: boardRect.y + 20,
        w: 158,
        h: 34,
        color: SECTION_COLORS[sIdx % SECTION_COLORS.length]
      });
    });
  }

  return {
    mode,
    boardRect,
    mapRect,
    targets,
    sections,
    sectionHeaders,
    timelineAxes,
    rowTracks,
    tableRows,
    addSectionBtn
  };
}

export function resolveSectionFromDropX(worldX, layout) {
  if (!layout || layout.mode !== "columns" || !layout.sections?.length) return null;
  const { boardRect, sections } = layout;
  const actualColW = (boardRect.w - 120) / sections.length;
  const rel = worldX - (boardRect.x + 60);
  const idx = Math.floor(rel / actualColW);
  return Math.max(0, Math.min(sections.length - 1, idx));
}

function formatShortTime(ms, fallbackIdx) {
  if (!ms) return `#${fallbackIdx}`;
  try {
    const d = new Date(ms);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  } catch {
    return `#${fallbackIdx}`;
  }
}

/**
 * Draws Layer 2.5 mode chrome on top of the board surface (Section shelves, Rows tracks,
 * Timeline dotted axes & milestone nodes, Freeform connectors, Table grid, or 2.5D Illustrated Maps).
 */
export function drawModeSurfaceChrome(ctx, layout, board, springs, opts = {}) {
  const {
    time = 0,
    darkUi = false,
    isAdmin = false,
    playingAudioPostId = 0,
    onImageLoad = null,
    hideInteractiveAddBtns = false
  } = opts;
  if (!layout) return;

  ctx.save();

  // 1. Map Backdrop if in Map mode
  if (layout.mode === "map" && layout.mapRect) {
    drawIllustratedMapCanvas(ctx, layout.mapRect, board?.map_preset || "hk_kowloon", board?.map_image_url || "", time, onImageLoad);
  }

  // 2. Columns vertical dividers & Section headers
  for (const sh of layout.sectionHeaders || []) {
    if (sh.dividerX !== null && sh.dividerX !== undefined) {
      ctx.save();
      ctx.setLineDash([9, 8]);
      ctx.strokeStyle = darkUi ? "rgba(255, 255, 255, 0.20)" : "rgba(15, 23, 42, 0.20)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sh.dividerX, layout.boardRect.y + 24);
      ctx.lineTo(sh.dividerX, layout.boardRect.y + layout.boardRect.h - 24);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = darkUi ? "rgba(15, 23, 42, 0.84)" : "rgba(255, 255, 255, 0.90)";
    ctx.beginPath();
    ctx.roundRect(sh.x, sh.y, sh.w, sh.h, 11);
    ctx.fill();

    // Left color accent bar
    ctx.fillStyle = sh.color || "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(sh.x + 5, sh.y + 6, 6, sh.h - 12, 3);
    ctx.fill();

    ctx.fillStyle = darkUi ? "#f8fafc" : "#0f172a";
    ctx.font = "800 14.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(String(sh.title || ""), sh.x + 20, sh.y + sh.h * 0.5);

    // Little yellow circle plus button under each section title in Columns mode
    if (!hideInteractiveAddBtns && sh.addPostBtn) {
      const btn = sh.addPostBtn;
      ctx.save();
      ctx.shadowColor = "rgba(2, 6, 23, 0.36)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;

      const grad = ctx.createLinearGradient(btn.cx, btn.cy - btn.r, btn.cx, btn.cy + btn.r);
      grad.addColorStop(0, "#fde047");
      grad.addColorStop(1, "#f59e0b");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(btn.cx, btn.cy, btn.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = "transparent";
      ctx.strokeStyle = "rgba(254, 249, 195, 0.88)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Crisp centered plus sign
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(btn.cx - 6.5, btn.cy);
      ctx.lineTo(btn.cx + 6.5, btn.cy);
      ctx.moveTo(btn.cx, btn.cy - 6.5);
      ctx.lineTo(btn.cx, btn.cy + 6.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Teacher "+ Add Section" button in Columns mode
  if (isAdmin && layout.addSectionBtn) {
    const b = layout.addSectionBtn;
    ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = darkUi ? "#e0f2fe" : "#0c4a6e";
    ctx.font = "800 12.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+ Add Section", b.x + b.w * 0.5, b.y + b.h * 0.5);
  }

  // 3. Rows mode horizontal tracks (clean tracks WITHOUT dotted timeline line)
  for (const tr of layout.rowTracks || []) {
    ctx.fillStyle = darkUi ? "rgba(15, 23, 42, 0.34)" : "rgba(255, 255, 255, 0.36)";
    ctx.strokeStyle = darkUi ? "rgba(148, 163, 184, 0.22)" : "rgba(71, 85, 105, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(tr.x, tr.y, tr.w, tr.h, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = tr.color;
    ctx.beginPath();
    ctx.roundRect(tr.x + 16, tr.y + 14, 150, 26, 8);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(String(tr.title || "").slice(0, 20), tr.x + 26, tr.y + 27);
  }

  // 4. Timeline mode stylized dotted timeline axis + glowing milestone nodes + connector stems
  for (const ax of layout.timelineAxes || []) {
    if (ax.title) {
      ctx.fillStyle = darkUi ? "rgba(15, 23, 42, 0.85)" : "rgba(255, 255, 255, 0.90)";
      ctx.beginPath();
      ctx.roundRect(ax.x1, ax.y - 26, 170, 28, 8);
      ctx.fill();
      ctx.fillStyle = ax.color;
      ctx.font = "800 12.5px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(ax.title, ax.x1 + 12, ax.y - 12);
    }

    // Stylized dotted timeline line
    ctx.save();
    ctx.strokeStyle = ax.color;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.setLineDash([2, 14]);
    ctx.beginPath();
    ctx.moveTo(ax.x1, ax.y);
    ctx.lineTo(ax.x2, ax.y);
    ctx.stroke();
    ctx.restore();

    // End arrow chevron on timeline axis
    ctx.strokeStyle = ax.color;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(ax.x2 - 14, ax.y - 10);
    ctx.lineTo(ax.x2 + 2, ax.y);
    ctx.lineTo(ax.x2 - 14, ax.y + 10);
    ctx.stroke();

    // Milestone nodes & stems
    for (const nd of ax.nodes) {
      const sp = springs.map.get(nd.postId);
      const cardY = sp ? sp.y : nd.cardY;
      ctx.strokeStyle = ax.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(nd.x, ax.y);
      ctx.lineTo(nd.x, cardY);
      ctx.stroke();

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(nd.x, ax.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ax.color;
      ctx.beginPath();
      ctx.arc(nd.x, ax.y, 6.5, 0, Math.PI * 2);
      ctx.fill();

      // Time badge pill on node
      ctx.fillStyle = darkUi ? "rgba(15, 23, 42, 0.9)" : "rgba(255, 255, 255, 0.94)";
      ctx.beginPath();
      ctx.roundRect(nd.x - 26, ax.y + (cardY < ax.y ? 14 : -34), 52, 20, 6);
      ctx.fill();
      ctx.fillStyle = darkUi ? "#bae6fd" : "#0f172a";
      ctx.font = "800 10.5px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(nd.label, nd.x, ax.y + (cardY < ax.y ? 24 : -24));
    }
  }

  // 5. Freeform animated directional connectors
  if (layout.mode === "freeform" && Array.isArray(board?.connectors)) {
    for (const conn of board.connectors) {
      const a = springs.map.get(conn.fromId);
      const b = springs.map.get(conn.toId);
      if (!a || !b) continue;
      drawAnimatedConnector(ctx, a.x, a.y, b.x, b.y, conn.style || "string", conn.label || "", time);
    }
  }

  // 6. Table structured rows & column headers
  if (layout.mode === "table" && layout.tableHeaderRect) {
    drawStructuredTable(ctx, layout, darkUi, time, playingAudioPostId, isAdmin);
  }

  ctx.restore();
}

function drawAnimatedConnector(ctx, x1, y1, x2, y2, style, label, time) {
  ctx.save();
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const midX = (x1 + x2) * 0.5;
  const sag = style === "string" ? Math.min(75, dist * 0.16) : -Math.min(45, dist * 0.08);
  const ctrlX = midX;
  const ctrlY = (y1 + y2) * 0.5 + sag;

  // Drop shadow
  ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x1, y1 + 6);
  ctx.quadraticCurveTo(ctrlX, ctrlY + 6, x2, y2 + 6);
  ctx.stroke();

  if (style === "ink") {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -time * 36;
  } else if (style === "brass") {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, "#b45309");
    g.addColorStop(0.5, "#fde047");
    g.addColorStop(1, "#d97706");
    ctx.strokeStyle = g;
    ctx.lineWidth = 3.8;
  } else {
    // Glowing red-gold yarn string
    ctx.strokeStyle = "#fb7185";
    ctx.lineWidth = 3.2;
  }

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Directional arrowhead at 65% along quadratic curve so it stays visible outside card edges
  const t = 0.62;
  const inv = 1 - t;
  const ax = inv * inv * x1 + 2 * inv * t * ctrlX + t * t * x2;
  const ay = inv * inv * y1 + 2 * inv * t * ctrlY + t * t * y2;
  const tx = 2 * inv * (ctrlX - x1) + 2 * t * (x2 - ctrlX);
  const ty = 2 * inv * (ctrlY - y1) + 2 * t * (y2 - ctrlY);
  const angle = Math.atan2(ty, tx);

  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = style === "ink" ? "#38bdf8" : style === "brass" ? "#fde047" : "#fb7185";
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-7, -7);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-7, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (label) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.beginPath();
    ctx.roundRect(ax - 48, ay - 28, 96, 20, 6);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, ax, ay - 18);
  }

  ctx.restore();
}

function drawStructuredTable(ctx, layout, darkUi, time, playingAudioPostId, isAdmin) {
  const hr = layout.tableHeaderRect;
  const cols = [
    { label: "AUTHOR", x: hr.x + 16, w: 200 },
    { label: "POST / SENTENCE", x: hr.x + 224, w: 540 },
    { label: "TARGET VOCAB", x: hr.x + 776, w: 220 },
    { label: "PICTURE / SKETCH / VOICE", x: hr.x + 1006, w: 175 },
    { label: "SEALS & LIKES", x: hr.x + 1190, w: 155 }
  ];

  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.beginPath();
  ctx.roundRect(hr.x, hr.y, hr.w, hr.h, 12);
  ctx.fill();

  ctx.fillStyle = "#38bdf8";
  ctx.font = "800 12px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (const c of cols) {
    ctx.fillText(c.label, c.x, hr.y + hr.h * 0.5);
  }

  layout.tableRows.forEach((row, idx) => {
    const p = row.post;
    ctx.fillStyle = idx % 2 === 0
      ? darkUi ? "rgba(15, 23, 42, 0.78)" : "rgba(255, 255, 255, 0.92)"
      : darkUi ? "rgba(30, 41, 59, 0.78)" : "rgba(248, 250, 252, 0.92)";
    ctx.strokeStyle = p.is_mastery_seal
      ? "#f59e0b"
      : darkUi ? "rgba(148, 163, 184, 0.2)" : "rgba(15, 23, 42, 0.1)";
    ctx.lineWidth = p.is_mastery_seal ? 2.2 : 1;
    ctx.beginPath();
    ctx.roundRect(row.x, row.y, row.w, row.h, 11);
    ctx.fill();
    ctx.stroke();

    const midY = row.y + row.h * 0.5;
    if (p.sealed || (p.face_down && !isAdmin && !p.isOwn)) {
      ctx.fillStyle = "#f59e0b";
      ctx.font = "800 13px system-ui, -apple-system, sans-serif";
      ctx.fillText("FACE-DOWN SEALED NOTE (Waiting for Teacher Reveal)", cols[1].x, midY);
      return;
    }

    // Author
    ctx.fillStyle = darkUi ? "#bae6fd" : "#0f172a";
    ctx.font = "800 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(formatAuthorPlate(p).slice(0, 24), cols[0].x, midY);

    // Sentence
    const textPreview = `${p.title_text ? p.title_text + ": " : ""}${p.body_text || ""}`.replace(/\s+/g, " ");
    ctx.fillStyle = darkUi ? "#f8fafc" : "#1e293b";
    ctx.font = "600 13.5px system-ui, -apple-system, sans-serif";
    ctx.fillText(textPreview.length > 68 ? `${textPreview.slice(0, 66)}...` : textPreview, cols[1].x, midY);

    // Target Vocab
    const matched = Array.isArray(p.matched_vocab) ? p.matched_vocab : [];
    if (matched.length > 0) {
      ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
      ctx.beginPath();
      ctx.roundRect(cols[2].x, midY - 13, Math.min(205, 24 + matched.join(", ").length * 7.2), 26, 7);
      ctx.fill();
      ctx.fillStyle = darkUi ? "#fde68a" : "#92400e";
      ctx.font = "800 11.5px system-ui, -apple-system, sans-serif";
      ctx.fillText(matched.slice(0, 3).join(", "), cols[2].x + 10, midY);
    } else {
      ctx.fillStyle = "rgba(148, 163, 184, 0.65)";
      ctx.font = "600 12px system-ui, -apple-system, sans-serif";
      ctx.fillText("--", cols[2].x + 6, midY);
    }

    // Rich Media badge
    const mediaLabel =
      p.audio_url || p.media_type === "voice"
        ? playingAudioPostId === p.id
          ? "CASSETTE [PLAYING]"
          : "CASSETTE VOICE"
        : p.media_type === "sketch"
          ? "SKETCH PAD ART"
          : p.image_url
            ? "POLAROID PHOTO"
            : "TEXT NOTE";
    ctx.fillStyle = p.audio_url ? "#38bdf8" : p.image_url ? "#34d399" : "rgba(148, 163, 184, 0.8)";
    ctx.font = "800 11.5px system-ui, -apple-system, sans-serif";
    ctx.fillText(mediaLabel, cols[3].x, midY);

    // Seals & Likes
    const parts = [];
    if (p.is_mastery_seal) parts.push("SEAL");
    if (p.dot_votes_count > 0) parts.push(`${p.dot_votes_count} DOT`);
    parts.push(`${p.likes_count || 0} LIKE`);
    ctx.fillStyle = p.is_mastery_seal ? "#fbbf24" : darkUi ? "#e2e8f0" : "#334155";
    ctx.font = "800 11.5px system-ui, -apple-system, sans-serif";
    ctx.fillText(parts.join(" · "), cols[4].x, midY);
  });
}

// Procedural 2.5D Illustrated Maps (Hong Kong & Kowloon, World Explorer, School & Neighborhood, Custom)
function drawIllustratedMapCanvas(ctx, rect, preset, customUrl, time, onImageLoad) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.clip();

  if (preset === "custom" && customUrl) {
    const img = getCachedNoteImage(customUrl, onImageLoad);
    if (img && img.naturalWidth > 0) {
      ctx.drawImage(img, x, y, w, h);
    } else {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(x, y, w, h);
    }
  } else if (preset === "world_explorer") {
    // Ocean atlas backdrop
    const og = ctx.createLinearGradient(x, y, x, y + h);
    og.addColorStop(0, "#0c4a6e");
    og.addColorStop(0.5, "#0284c7");
    og.addColorStop(1, "#075985");
    ctx.fillStyle = og;
    ctx.fillRect(x, y, w, h);

    // Stylized continents
    ctx.fillStyle = "#d9c39e";
    ctx.strokeStyle = "#854d0e";
    ctx.lineWidth = 2;
    const blobs = [
      // North & South America
      [[0.14, 0.22], [0.26, 0.20], [0.28, 0.38], [0.22, 0.46], [0.15, 0.35]],
      [[0.24, 0.50], [0.32, 0.54], [0.30, 0.78], [0.24, 0.72]],
      // Eurasia & Africa
      [[0.44, 0.18], [0.78, 0.17], [0.84, 0.36], [0.72, 0.46], [0.58, 0.42], [0.44, 0.32]],
      [[0.46, 0.40], [0.58, 0.42], [0.57, 0.72], [0.48, 0.68]],
      // Australia
      [[0.75, 0.62], [0.86, 0.62], [0.85, 0.76], [0.75, 0.74]]
    ];
    for (const poly of blobs) {
      ctx.beginPath();
      poly.forEach(([nx, ny], i) => {
        const px = x + nx * w;
        const py = y + ny * h;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    drawMapLabels(ctx, x, y, w, h, [
      ["NORTH AMERICA", 0.21, 0.31],
      ["SOUTH AMERICA", 0.28, 0.63],
      ["EUROPE", 0.51, 0.27],
      ["AFRICA", 0.52, 0.55],
      ["ASIA & HONG KONG", 0.71, 0.31],
      ["OCEANIA", 0.80, 0.69]
    ]);
  } else if (preset === "school_campus") {
    // Warm architectural campus & neighborhood map
    ctx.fillStyle = "#dcfce7";
    ctx.fillRect(x, y, w, h);

    // Roads
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(x, y + h * 0.62, w, 54);
    ctx.fillRect(x + w * 0.48, y, 52, h);

    // Pedestrian zebra stripes
    ctx.fillStyle = "#f8fafc";
    for (let s = 0; s < 5; s += 1) {
      ctx.fillRect(x + w * 0.48 + 8 + s * 8, y + h * 0.62 - 22, 5, 18);
    }

    // Buildings & zones
    const zones = [
      { label: "SCHOOL MAIN HALL", nx: 0.10, ny: 0.14, nw: 0.32, nh: 0.22, fill: "#fde68a", rim: "#d97706" },
      { label: "LIBRARY & ENGLISH WING", nx: 0.12, ny: 0.40, nw: 0.28, nh: 0.17, fill: "#bae6fd", rim: "#0284c7" },
      { label: "SPORTS PITCH & COURT", nx: 0.57, ny: 0.13, nw: 0.33, nh: 0.42, fill: "#86efac", rim: "#15803d" },
      { label: "MTR STATION PLAZA", nx: 0.12, ny: 0.74, nw: 0.30, nh: 0.17, fill: "#fecdd3", rim: "#e11d48" },
      { label: "NEIGHBORHOOD PARK", nx: 0.58, ny: 0.73, nw: 0.32, nh: 0.19, fill: "#bbf7d0", rim: "#16a34a" }
    ];
    for (const z of zones) {
      ctx.fillStyle = z.fill;
      ctx.strokeStyle = z.rim;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x + z.nx * w, y + z.ny * h, z.nw * w, z.nh * h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.font = "800 13px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(z.label, x + (z.nx + z.nw * 0.5) * w, y + (z.ny + z.nh * 0.5) * h);
    }
  } else {
    // Default: HONG KONG & KOWLOON 2.5D Victoria Harbour Map
    const sea = ctx.createLinearGradient(x, y, x, y + h);
    sea.addColorStop(0, "#0e7490");
    sea.addColorStop(0.52, "#0284c7");
    sea.addColorStop(1, "#0369a1");
    ctx.fillStyle = sea;
    ctx.fillRect(x, y, w, h);

    // Animated harbour shimmer ripples
    ctx.strokeStyle = "rgba(186, 230, 253, 0.22)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 16; i += 1) {
      const rx = x + ((i * 110 + time * 18) % (w - 80)) + 40;
      const ry = y + h * 0.52 + ((i % 5) - 2) * 26;
      ctx.beginPath();
      ctx.moveTo(rx - 22, ry);
      ctx.quadraticCurveTo(rx, ry - 4, rx + 22, ry);
      ctx.stroke();
    }

    ctx.fillStyle = "#d9ead3";
    ctx.strokeStyle = "#15803d";
    ctx.lineWidth = 2.5;

    // New Territories & Kowloon Peninsula (North)
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h * 0.36);
    ctx.lineTo(x + w * 0.74, y + h * 0.44);
    ctx.lineTo(x + w * 0.54, y + h * 0.49); // Tsim Sha Tsui tip
    ctx.lineTo(x + w * 0.40, y + h * 0.38);
    ctx.lineTo(x + w * 0.22, y + h * 0.34);
    ctx.lineTo(x, y + h * 0.28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hong Kong Island (South-East)
    ctx.beginPath();
    ctx.moveTo(x + w * 0.38, y + h * 0.66);
    ctx.lineTo(x + w * 0.52, y + h * 0.60); // Central / Wan Chai
    ctx.lineTo(x + w * 0.72, y + h * 0.61); // Causeway Bay / North Point
    ctx.lineTo(x + w * 0.84, y + h * 0.74);
    ctx.lineTo(x + w * 0.76, y + h * 0.88);
    ctx.lineTo(x + w * 0.55, y + h * 0.84);
    ctx.lineTo(x + w * 0.41, y + h * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lantau Island (South-West)
    ctx.beginPath();
    ctx.moveTo(x + w * 0.04, y + h * 0.64);
    ctx.lineTo(x + w * 0.24, y + h * 0.54);
    ctx.lineTo(x + w * 0.28, y + h * 0.72);
    ctx.lineTo(x + w * 0.10, y + h * 0.84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Star Ferry dashed harbour route
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.54, y + h * 0.49);
    ctx.lineTo(x + w * 0.52, y + h * 0.60);
    ctx.stroke();
    ctx.restore();

    drawMapLabels(ctx, x, y, w, h, [
      ["NEW TERRITORIES", 0.50, 0.14],
      ["MONG KOK", 0.51, 0.32],
      ["TSIM SHA TSUI", 0.54, 0.44],
      ["KAI TAK", 0.69, 0.35],
      ["VICTORIA HARBOUR", 0.55, 0.545],
      ["CENTRAL & THE PEAK", 0.49, 0.69],
      ["CAUSEWAY BAY", 0.69, 0.68],
      ["LANTAU ISLAND", 0.16, 0.69]
    ]);
  }

  // Cartography coordinate grid & ornate compass rose
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 1;
  for (let gx = x + 120; gx < x + w; gx += 140) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y + 110; gy < y + h; gy += 130) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  drawCompassRose(ctx, x + w - 64, y + 64, 34);

  ctx.strokeStyle = "rgba(253, 224, 71, 0.55)";
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  ctx.restore();
}

function drawMapLabels(ctx, ox, oy, w, h, list) {
  ctx.save();
  ctx.font = "800 12px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [txt, nx, ny] of list) {
    const px = ox + nx * w;
    const py = oy + ny * h;
    ctx.fillStyle = "rgba(15, 23, 42, 0.68)";
    const tw = ctx.measureText(txt).width + 16;
    ctx.beginPath();
    ctx.roundRect(px - tw * 0.5, py - 11, tw, 22, 6);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(txt, px, py);
  }
  ctx.restore();
}

function drawCompassRose(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.beginPath();
  ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#fde047";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = i === 0 ? "#ef4444" : "#fde047";
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(6, -5);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = i === 0 ? "#991b1b" : "#b45309";
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(-6, -5);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", 0, -r + 9);
  ctx.restore();
}

// Interactive 3D Teardrop Map Pin renderer for Map mode
export function drawMapTeardropPin(ctx, post, x, y, color = "#ef4444", isSelected = false, time = 0) {
  ctx.save();
  ctx.translate(x, y);
  const bob = isSelected ? Math.sin(time * 5) * 3 : 0;

  // Ground contact shadow ellipse
  ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
  ctx.beginPath();
  ctx.ellipse(0, 2, isSelected ? 13 : 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);
  const scale = isSelected ? 1.2 : 1;
  ctx.scale(scale, scale);

  // Teardrop body
  ctx.fillStyle = color;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-14, -16, -18, -28, -18, -34);
  ctx.arc(0, -34, 18, Math.PI, 0, false);
  ctx.bezierCurveTo(18, -28, 14, -16, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner medallion
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(0, -34, 9.5, 0, Math.PI * 2);
  ctx.fill();

  if (post.audio_url) {
    drawProceduralGlyph(ctx, "mic_cassette", 0, -34, 6, "#fde047");
  } else if (post.image_url) {
    drawProceduralGlyph(ctx, "camera", 0, -34, 5.5, "#38bdf8");
  } else {
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(0, -34, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Label tag under pin
  const tag = post.sealed ? "Mystery Pin" : (post.map_label || formatAuthorPlate(post)).slice(0, 20);
  ctx.font = "800 11px system-ui, -apple-system, sans-serif";
  const tw = ctx.measureText(tag).width + 14;
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.beginPath();
  ctx.roundRect(-tw * 0.5, 6, tw, 20, 6);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tag, 0, 16);

  ctx.restore();
}
