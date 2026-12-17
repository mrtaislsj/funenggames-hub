// Class Playground - Multi-Level Walk-In Architecture, Automatic Roof Cutaway, Interiors & Interactive Shortcuts
// Supports stacked floors (B1, 1F, 2F, 3F, 4F), hinged doors/portcullises, grand & spiral stairs, ladders,
// cellar trapdoors, secret rotating walls, teleport levers, ziplines, vault fences, and boardable Viking longships.
// Strictly ZERO emojis, ZERO SVG, and ZERO external trademarked game references.

import * as THREE from "three";
import { createFlamePlume, createGroundLightPool, createSteamPlume, getGlowOrbTexture } from "./pg-arena-fx.js";

export function floorLabelFromY(y = 0) {
  if (y < -1.4) return "B1";
  if (y < 2.6) return "1F";
  if (y < 6.6) return "2F";
  if (y < 10.4) return "3F";
  return "4F";
}

/* ========================================================================= */
/* Optical Glass & Stained-Glass Physical Material Helpers                   */
/* ========================================================================= */

const glassMatCache = new Map();
export function getOpticalGlassMaterial(colorHex = "#93c5fd", { stained = false, emissiveIntensity = 0.35 } = {}) {
  const key = `${colorHex}|${stained ? 1 : 0}|${emissiveIntensity}`;
  if (glassMatCache.has(key)) return glassMatCache.get(key);
  const col = new THREE.Color(colorHex);
  const mat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: stained ? emissiveIntensity + 0.3 : emissiveIntensity + 0.12,
    roughness: stained ? 0.16 : 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: stained ? 0.86 : 0.72,
    side: THREE.DoubleSide
  });
  mat.userData.shared = true;
  mat.userData.pgSurfaceKind = stained ? "stained_glass" : "crystal";
  glassMatCache.set(key, mat);
  return mat;
}

/* ========================================================================= */
/* Segmented Wall Builder (with Doorway Gaps, Quoins & Leaded Windows)       */
/* ========================================================================= */

function buildSegmentedWall(b, parent, {
  x0, z0, x1, z1, yBase, height, thickness = 0.55,
  wallMat, trimMat, openings = [], windows = true, windowHex = "#fde68a", stained = false,
  floorLabel = "1F", registerCollider = true
}) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const totalLen = Math.hypot(dx, dz);
  if (totalLen < 0.15) return;
  const alongX = Math.abs(dx) >= Math.abs(dz);
  const dir = alongX ? Math.sign(dx || 1) : Math.sign(dz || 1);
  const startCoord = alongX ? Math.min(x0, x1) : Math.min(z0, z1);
  const fixedCoord = alongX ? (z0 + z1) * 0.5 : (x0 + x1) * 0.5;

  // Sort openings along [0, totalLen]: each opening = { offset, width, height?, arch? }
  const sorted = [...openings]
    .map((o) => ({
      s: Math.max(0.1, o.offset - o.width * 0.5),
      e: Math.min(totalLen - 0.1, o.offset + o.width * 0.5),
      h: o.height || Math.min(height - 0.55, 2.75),
      kind: o.kind || "door"
    }))
    .filter((o) => o.e > o.s + 0.2)
    .sort((a, c) => a.s - c.s);

  const spans = [];
  let cur = 0;
  for (const op of sorted) {
    if (op.s > cur + 0.18) spans.push({ s: cur, e: op.s });
    // Build overhead lintel + carved arch jambs above opening
    const lintelH = height - op.h;
    if (lintelH > 0.18) {
      const mid = startCoord + (op.s + op.e) * 0.5;
      const wSpan = op.e - op.s;
      const lx = alongX ? mid : fixedCoord;
      const lz = alongX ? fixedCoord : mid;
      const geo = b.track(b.makeBeveledBox(alongX ? wSpan + 0.12 : thickness + 0.08, lintelH, alongX ? thickness + 0.08 : wSpan + 0.12, 0.03, 1.5));
      const lintel = new THREE.Mesh(geo, trimMat || wallMat);
      lintel.position.set(lx, yBase + op.h + lintelH * 0.5, lz);
      lintel.castShadow = true;
      lintel.receiveShadow = true;
      parent.add(lintel);

      // Door jamb posts
      for (const side of [op.s, op.e]) {
        const jCoord = startCoord + side;
        const jGeo = b.track(b.makeBeveledBox(alongX ? 0.22 : thickness + 0.14, op.h, alongX ? thickness + 0.14 : 0.22, 0.025, 1.2));
        const jamb = new THREE.Mesh(jGeo, trimMat || wallMat);
        jamb.position.set(alongX ? jCoord : fixedCoord, yBase + op.h * 0.5, alongX ? fixedCoord : jCoord);
        jamb.castShadow = true;
        parent.add(jamb);
      }
    }
    const doorMid = startCoord + (op.s + op.e) * 0.5;
    b.addMinimapMarker(floorLabel, alongX ? doorMid : fixedCoord, alongX ? fixedCoord : doorMid, "door");
    cur = Math.max(cur, op.e);
  }
  if (totalLen > cur + 0.18) spans.push({ s: cur, e: totalLen });

  const glassMat = windows ? getOpticalGlassMaterial(windowHex, { stained }) : null;

  for (const sp of spans) {
    const segLen = sp.e - sp.s;
    const mid = startCoord + (sp.s + sp.e) * 0.5;
    const cx = alongX ? mid : fixedCoord;
    const cz = alongX ? fixedCoord : mid;
    const w = alongX ? segLen : thickness;
    const d = alongX ? thickness : segLen;

    const wallGeo = b.track(b.makeBeveledBox(w, height, d, 0.035, 1.7));
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(cx, yBase + height * 0.5, cz);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    parent.add(wallMesh);

    // Horizontal timber/stone belt-course molding at top of wall
    if (trimMat) {
      const belt = new THREE.Mesh(
        b.track(b.makeBeveledBox(w + 0.1, 0.22, d + 0.1, 0.02, 1.4)),
        trimMat
      );
      belt.position.set(cx, yBase + height - 0.08, cz);
      parent.add(belt);
    }

    // Add mullioned leaded or stained-glass windows along wide spans (only above ground basements)
    if (windows && glassMat && yBase >= -0.2 && segLen >= 3.2 && height >= 2.6) {
      const winCount = Math.min(3, Math.max(1, Math.floor(segLen / 4.2)));
      for (let wi = 0; wi < winCount; wi += 1) {
        const u = (wi + 0.5) / winCount;
        const wCoord = startCoord + sp.s + segLen * u;
        const wx = alongX ? wCoord : fixedCoord;
        const wz = alongX ? fixedCoord : wCoord;
        const winW = stained ? 1.15 : 1.02;
        const winH = stained ? Math.min(height - 0.9, 2.35) : 1.25;
        const pane = new THREE.Mesh(
          b.track(b.makeBeveledBox(alongX ? winW : thickness + 0.1, winH, alongX ? thickness + 0.1 : winW, 0.015, 1.0)),
          glassMat
        );
        pane.position.set(wx, yBase + height * 0.54, wz);
        const sill = new THREE.Mesh(
          b.track(b.makeBeveledBox(alongX ? winW + 0.26 : thickness + 0.22, 0.12, alongX ? thickness + 0.22 : winW + 0.26, 0.02, 1.0)),
          trimMat || wallMat
        );
        sill.position.set(wx, yBase + height * 0.54 - winH * 0.5 - 0.05, wz);
        const mullion = new THREE.Mesh(
          b.track(b.makeBeveledBox(alongX ? 0.08 : thickness + 0.14, winH + 0.04, alongX ? thickness + 0.14 : 0.08, 0.01, 0.8)),
          trimMat || wallMat
        );
        mullion.position.set(wx, yBase + height * 0.54, wz);
        parent.add(pane, sill, mullion);
      }
    }

    if (registerCollider) {
      b.addFloorCollider(cx, cz, w * 0.5, d * 0.5, yBase - 0.1, yBase + height + 0.1, floorLabel);
    }
  }
  return dir;
}

/* ========================================================================= */
/* Roof Builders (Gable + Chimney, Crenellated Ramparts, Dome, Gothic Spire) */
/* ========================================================================= */

function buildBuildingRoof(b, roofGroup, {
  cx, cz, w, d, yRoof, roofKind = "gable", roofMat, trimMat, wallMat,
  chimney = false, walkable = false, roofOpenings = []
}) {
  if (roofKind === "crenellated") {
    // Walkable castle rooftop battlement deck (with cutout openings for stairs/ladders!)
    if (walkable) {
      const slab = new THREE.Mesh(b.track(b.makeBeveledBox(w + 0.4, 0.34, d + 0.4, 0.04, 1.8)), wallMat);
      slab.position.set(cx, yRoof - 0.17, cz);
      slab.receiveShadow = true;
      slab.castShadow = true;
      roofGroup.add(slab);
      b.addFlatPlatform(cx, cz, w * 0.5, d * 0.5, yRoof, "cobblestone", { holes: roofOpenings });
    }
    const merlonW = 1.05;
    const merlonH = 0.95;
    const merlonGeo = b.track(b.makeBeveledBox(merlonW, merlonH, 0.48, 0.03, 1.3));
    const merlonGeoZ = b.track(b.makeBeveledBox(0.48, merlonH, merlonW, 0.03, 1.3));
    const parapetH = new THREE.Mesh(b.track(b.makeBeveledBox(w + 0.44, 0.44, 0.44, 0.03, 1.6)), wallMat);
    for (const sz of [-1, 1]) {
      const p = parapetH.clone();
      p.position.set(cx, yRoof + 0.22, cz + sz * (d * 0.5));
      roofGroup.add(p);
      for (let ox = -w * 0.5 + 0.8; ox <= w * 0.5 - 0.8; ox += 1.85) {
        const m = new THREE.Mesh(merlonGeo, trimMat || wallMat);
        m.position.set(cx + ox, yRoof + 0.44 + merlonH * 0.5, cz + sz * (d * 0.5));
        m.castShadow = true;
        roofGroup.add(m);
      }
      if (walkable) {
        b.addFloorCollider(cx, cz + sz * (d * 0.5), w * 0.5, 0.28, yRoof, yRoof + 1.35, floorLabelFromY(yRoof));
      }
    }
    const parapetV = new THREE.Mesh(b.track(b.makeBeveledBox(0.44, 0.44, d + 0.44, 0.03, 1.6)), wallMat);
    for (const sx of [-1, 1]) {
      const p = parapetV.clone();
      p.position.set(cx + sx * (w * 0.5), yRoof + 0.22, cz);
      roofGroup.add(p);
      for (let oz = -d * 0.5 + 0.8; oz <= d * 0.5 - 0.8; oz += 1.85) {
        const m = new THREE.Mesh(merlonGeoZ, trimMat || wallMat);
        m.position.set(cx + sx * (w * 0.5), yRoof + 0.44 + merlonH * 0.5, cz + oz);
        m.castShadow = true;
        roofGroup.add(m);
      }
      if (walkable) {
        b.addFloorCollider(cx + sx * (w * 0.5), cz, 0.28, d * 0.5, yRoof, yRoof + 1.35, floorLabelFromY(yRoof));
      }
    }
    return;
  }

  if (roofKind === "dome") {
    const deck = new THREE.Mesh(b.track(b.makeBeveledBox(w + 0.5, 0.36, d + 0.5, 0.04, 1.6)), trimMat || wallMat);
    deck.position.set(cx, yRoof + 0.16, cz);
    deck.castShadow = true;
    const rad = Math.min(w, d) * 0.38;
    const domeGeo = b.track(b.applyUVs(new THREE.SphereGeometry(rad, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), 1.4));
    const dome = new THREE.Mesh(domeGeo, roofMat);
    dome.position.set(cx, yRoof + 0.32, cz);
    dome.castShadow = true;
    const spire = new THREE.Mesh(b.track(new THREE.ConeGeometry(0.18, 1.3, 10)), b.mat("brass"));
    spire.position.set(cx, yRoof + 0.32 + rad + 0.55, cz);
    roofGroup.add(deck, dome, spire);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const minP = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.32, 0.38, 1.65, 10)), wallMat);
        minP.position.set(cx + sx * (w * 0.47), yRoof + 0.95, cz + sz * (d * 0.47));
        const minCap = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.36, 12, 10)), roofMat);
        minCap.position.set(cx + sx * (w * 0.47), yRoof + 1.85, cz + sz * (d * 0.47));
        roofGroup.add(minP, minCap);
      }
    }
    return;
  }

  if (roofKind === "spire") {
    const hSpire = Math.max(3.6, Math.min(w, d) * 0.72);
    const pts = [[0, hSpire], [Math.max(w, d) * 0.56, 0], [0, 0]].map(([x, y]) => new THREE.Vector2(x, y));
    const spireGeo = b.track(b.applyUVs(new THREE.LatheGeometry(pts, 4), 1.5));
    const spire = new THREE.Mesh(spireGeo, roofMat);
    spire.position.set(cx, yRoof, cz);
    spire.rotation.y = Math.PI / 4;
    spire.castShadow = true;
    const finial = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.05, 0.08, 1.15, 8)), b.mat("wroughtIron"));
    finial.position.set(cx, yRoof + hSpire + 0.5, cz);
    roofGroup.add(spire, finial);
    return;
  }

  // Default pitched gable roof with overhanging eaves, gable triangles, ridge beam & optional smoking chimney
  const alongX = w >= d;
  const span = alongX ? d : w;
  const len = (alongX ? w : d) + 0.9;
  const pitchH = Math.min(3.1, Math.max(1.55, span * 0.34));
  const halfSpan = span * 0.5 + 0.48;
  const slopeLen = Math.hypot(halfSpan, pitchH);
  const angle = Math.atan2(pitchH, halfSpan);

  for (const side of [-1, 1]) {
    const slopeGeo = b.track(
      b.makeBeveledBox(alongX ? len : slopeLen, 0.22, alongX ? slopeLen : len, 0.03, 1.5)
    );
    const slope = new THREE.Mesh(slopeGeo, roofMat);
    if (alongX) {
      slope.position.set(cx, yRoof + pitchH * 0.5, cz + side * (halfSpan * 0.48));
      slope.rotation.x = side * angle;
    } else {
      slope.position.set(cx + side * (halfSpan * 0.48), yRoof + pitchH * 0.5, cz);
      slope.rotation.z = -side * angle;
    }
    slope.castShadow = true;
    slope.receiveShadow = true;
    roofGroup.add(slope);
  }

  // Gable end triangles
  const triShape = new THREE.Shape();
  triShape.moveTo(-span * 0.5, 0);
  triShape.lineTo(span * 0.5, 0);
  triShape.lineTo(0, pitchH - 0.05);
  triShape.closePath();
  const triGeo = b.track(b.applyUVs(new THREE.ExtrudeGeometry(triShape, { depth: 0.38, bevelEnabled: false }), 1.5));
  triGeo.translate(0, 0, -0.19);
  for (const end of [-1, 1]) {
    const gMesh = new THREE.Mesh(triGeo, wallMat);
    if (alongX) {
      gMesh.rotation.y = Math.PI / 2;
      gMesh.position.set(cx + end * (w * 0.5 - 0.16), yRoof, cz);
    } else {
      gMesh.position.set(cx, yRoof, cz + end * (d * 0.5 - 0.16));
    }
    gMesh.castShadow = true;
    roofGroup.add(gMesh);
  }

  // Ridge beam
  const ridge = new THREE.Mesh(
    b.track(b.makeBeveledBox(alongX ? len + 0.18 : 0.28, 0.28, alongX ? 0.28 : len + 0.18, 0.03, 1.2)),
    trimMat || roofMat
  );
  ridge.position.set(cx, yRoof + pitchH + 0.04, cz);
  roofGroup.add(ridge);

  if (chimney) {
    const chX = cx + w * 0.26;
    const chZ = cz - d * 0.22;
    const stack = new THREE.Mesh(b.track(b.makeBeveledBox(0.88, pitchH + 1.45, 0.88, 0.04, 1.3)), wallMat);
    stack.position.set(chX, yRoof + (pitchH + 1.45) * 0.5, chZ);
    stack.castShadow = true;
    const pot = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.22, 0.26, 0.42, 10)), b.mat("terracotta"));
    pot.position.set(chX, yRoof + pitchH + 1.62, chZ);
    const smoke = createSteamPlume({
      count: 7,
      height: 3.1,
      spread: 0.35,
      baseSize: 0.42,
      endSize: 1.55,
      colorHex: "#e2e8f0",
      opacity: 0.34,
      speed: 0.38,
      driftX: 0.24,
      track: (o) => b.track(o)
    });
    smoke.group.position.set(chX, yRoof + pitchH + 1.85, chZ);
    b.animators.push(smoke.update);
    roofGroup.add(stack, pot, smoke.group);
  }
}

/* ========================================================================= */
/* Multi-Level Enterable Building Generator (with Roof Cutaway & Culling)    */
/* ========================================================================= */

/**
 * Builds a complete multi-story walk-in building with interior floors,
 * corner quoins, mullioned/stained-glass windows, roof cutaway layers, and floor-scoped colliders.
 *
 * stories: Array of {
 *   floorY: 0, height: 3.9, floorLabel: "1F", surface: "timber",
 *   floorHoles?: [{ minX, maxX, minZ, maxZ }], // cutouts for stairwells / trapdoors / ladders!
 *   doors?: { north?: [{offset, width, hinged?}], south?: [...], east?: [...], west?: [...] },
 *   openSides?: { north?: bool, south?: bool, east?: bool, west?: bool },
 *   stainedGlass?: boolean, windowHex?: string
 * }
 */
export function addEnterableBuilding(b, {
  cx, cz, w, d,
  wallMatName = "limestone",
  trimMatName = "nordicTimber",
  floorMatName = "timberPlank",
  roofMatName = "terracotta",
  roofKind = "gable",
  roofWalkable = false,
  roofOpenings = [],
  chimney = false,
  plinth = true,
  stories = [{ floorY: 0, height: 3.9, floorLabel: "1F", surface: "timber" }]
}) {
  const buildingRoot = new THREE.Group();
  b.group.add(buildingRoot);

  const wallMat = b.mat(wallMatName);
  const trimMat = b.mat(trimMatName);
  const floorMat = b.mat(floorMatName);
  const roofMat = b.mat(roofMatName);

  const minX = cx - w * 0.5;
  const maxX = cx + w * 0.5;
  const minZ = cz - d * 0.5;
  const maxZ = cz + d * 0.5;

  const sortedStories = [...stories].sort((a, c) => a.floorY - c.floorY);
  const lowestAboveGround = sortedStories.find((s) => s.floorY >= -0.3) || sortedStories[0];
  if (plinth && lowestAboveGround && lowestAboveGround.floorY >= -0.1) {
    const topPlinthY = lowestAboveGround.floorY - 0.006;
    const pH = Math.max(0.24, topPlinthY + 0.24);
    const plinthMesh = new THREE.Mesh(b.track(b.makeBeveledBox(w + 0.44, pH, d + 0.44, 0.04, 1.8)), wallMat);
    plinthMesh.position.set(cx, topPlinthY - pH * 0.5, cz);
    plinthMesh.receiveShadow = true;
    buildingRoot.add(plinthMesh);
  }

  const cutawayLayers = [];
  const storyGroups = {};
  const interiorGroups = {};
  let topY = 0;

  for (let idx = 0; idx < sortedStories.length; idx += 1) {
    const st = sortedStories[idx];
    const fLabel = st.floorLabel || floorLabelFromY(st.floorY);
    const sGrp = new THREE.Group();
    const furnGrp = new THREE.Group();
    sGrp.add(furnGrp);

    if (st.floorY < -0.8) {
      b.registerBasementGroup(sGrp, { cx, cz, w, d });
    } else {
      buildingRoot.add(sGrp);
      b.registerCullCluster(furnGrp, cx, st.floorY, cz, Math.max(w, d) + 36);
    }
    storyGroups[fLabel] = sGrp;
    interiorGroups[fLabel] = furnGrp;

    // Walkable floor slab (segmented around floorHoles if stairs/ladders pierce this slab!)
    const holes = st.floorHoles || [];
    const sMat = st.floorMatName ? b.mat(st.floorMatName) : floorMat;
    if (st.floorY > 0.08 || st.floorY < -0.2 || st.buildSlab) {
      if (holes.length === 0) {
        const slab = new THREE.Mesh(b.track(b.makeBeveledBox(w - 0.15, 0.24, d - 0.15, 0.02, 1.8)), sMat);
        slab.position.set(cx, st.floorY - 0.11, cz);
        slab.receiveShadow = true;
        slab.castShadow = st.floorY > 0.2;
        sGrp.add(slab);
      } else {
        // Slice slab into clean rectangles around the first hole (or multiple holes) so stairwells stay visually open!
        let rects = [{ x0: minX + 0.08, x1: maxX - 0.08, z0: minZ + 0.08, z1: maxZ - 0.08 }];
        for (const h of holes) {
          const nextRects = [];
          for (const r of rects) {
            if (h.maxX <= r.x0 || h.minX >= r.x1 || h.maxZ <= r.z0 || h.minZ >= r.z1) {
              nextRects.push(r);
              continue;
            }
            if (h.minX > r.x0 + 0.08) nextRects.push({ x0: r.x0, x1: h.minX, z0: r.z0, z1: r.z1 });
            if (h.maxX < r.x1 - 0.08) nextRects.push({ x0: h.maxX, x1: r.x1, z0: r.z0, z1: r.z1 });
            const ix0 = Math.max(r.x0, h.minX);
            const ix1 = Math.min(r.x1, h.maxX);
            if (ix1 > ix0 + 0.08) {
              if (h.minZ > r.z0 + 0.08) nextRects.push({ x0: ix0, x1: ix1, z0: r.z0, z1: h.minZ });
              if (h.maxZ < r.z1 - 0.08) nextRects.push({ x0: ix0, x1: ix1, z0: h.maxZ, z1: r.z1 });
            }
          }
          rects = nextRects;
        }
        for (const r of rects) {
          const rw = r.x1 - r.x0;
          const rd = r.z1 - r.z0;
          if (rw < 0.12 || rd < 0.12) continue;
          const piece = new THREE.Mesh(b.track(b.makeBeveledBox(rw, 0.24, rd, 0.02, 1.8)), sMat);
          piece.position.set((r.x0 + r.x1) * 0.5, st.floorY - 0.11, (r.z0 + r.z1) * 0.5);
          piece.receiveShadow = true;
          piece.castShadow = st.floorY > 0.2;
          sGrp.add(piece);
        }
      }
    } else {
      // Crisp interior floorboards/tile overlay sitting cleanly above ground & foundation plinth
      const overlay = new THREE.Mesh(b.track(b.makeBeveledBox(w - 0.3, 0.03, d - 0.3, 0.008, 1.8)), sMat);
      overlay.position.set(cx, st.floorY + 0.012, cz);
      overlay.receiveShadow = true;
      sGrp.add(overlay);
    }

    b.addFlatPlatform(cx, cz, w * 0.5 - 0.08, d * 0.5 - 0.08, st.floorY, st.surface || "timber", { holes });

    // Corner ashlar quoins / timber framing pillars
    const quoinGeo = b.track(b.makeBeveledBox(0.54, st.height + 0.04, 0.54, 0.03, 1.3));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const q = new THREE.Mesh(quoinGeo, trimMat);
        q.position.set(cx + sx * (w * 0.5 - 0.16), st.floorY + st.height * 0.5, cz + sz * (d * 0.5 - 0.16));
        q.castShadow = true;
        sGrp.add(q);
      }
    }

    const doors = st.doors || {};
    const openSides = st.openSides || {};
    const wMat = st.wallMatName ? b.mat(st.wallMatName) : wallMat;
    const winOpts = {
      windows: st.windows !== false && st.floorY >= -0.2,
      windowHex: st.windowHex || "#fde68a",
      stained: Boolean(st.stainedGlass),
      floorLabel: fLabel
    };

    if (!openSides.north) {
      buildSegmentedWall(b, sGrp, { x0: minX, z0: minZ, x1: maxX, z1: minZ, yBase: st.floorY, height: st.height, wallMat: wMat, trimMat, openings: doors.north || [], ...winOpts });
    }
    if (!openSides.south) {
      buildSegmentedWall(b, sGrp, { x0: minX, z0: maxZ, x1: maxX, z1: maxZ, yBase: st.floorY, height: st.height, wallMat: wMat, trimMat, openings: doors.south || [], ...winOpts });
    }
    if (!openSides.west) {
      buildSegmentedWall(b, sGrp, { x0: minX, z0: minZ, x1: minX, z1: maxZ, yBase: st.floorY, height: st.height, wallMat: wMat, trimMat, openings: doors.west || [], ...winOpts });
    }
    if (!openSides.east) {
      buildSegmentedWall(b, sGrp, { x0: maxX, z0: minZ, x1: maxX, z1: maxZ, yBase: st.floorY, height: st.height, wallMat: wMat, trimMat, openings: doors.east || [], ...winOpts });
    }

    // Spawn hinged interactive timber doors where requested
    for (const [side, list] of Object.entries(doors)) {
      for (const dSpec of list || []) {
        if (!dSpec.hinged) continue;
        let dx = cx;
        let dz = cz;
        let rotY = 0;
        if (side === "north") { dx = minX + dSpec.offset; dz = minZ; rotY = 0; }
        else if (side === "south") { dx = minX + dSpec.offset; dz = maxZ; rotY = Math.PI; }
        else if (side === "west") { dx = minX; dz = minZ + dSpec.offset; rotY = Math.PI / 2; }
        else if (side === "east") { dx = maxX; dz = minZ + dSpec.offset; rotY = -Math.PI / 2; }
        addHingedDoor(b, sGrp, {
          x: dx,
          y: st.floorY,
          z: dz,
          width: (dSpec.width || 2.1) - 0.14,
          height: (dSpec.height || 2.65) - 0.06,
          rotY,
          ironGate: Boolean(dSpec.portcullis),
          startOpen: Boolean(dSpec.startOpen),
          floorLabel: fLabel
        });
      }
    }

    // Warm interior ambient light pool + wall sconces so interiors feel inviting & readable
    if (st.lit !== false) {
      const pool = createGroundLightPool({
        colorHex: st.lightHex || "#ffbf69",
        radius: Math.min(w, d) * 0.42,
        opacity: 0.24,
        y: st.floorY + 0.042,
        track: (o) => b.track(o)
      });
      pool.mesh.position.set(cx, st.floorY + 0.042, cz);
      furnGrp.add(pool.mesh);
    }

    b.addCover(cx, cz, Math.max(w, d) * 0.52);

    if (st.floorY >= -0.2 && idx > 0) {
      cutawayLayers.push({ floorY: st.floorY, group: sGrp, walkable: true });
    }
    topY = Math.max(topY, st.floorY + st.height);
  }

  // Build sculpted roof & register as top cutaway layer
  const roofGroup = new THREE.Group();
  buildingRoot.add(roofGroup);
  buildBuildingRoof(b, roofGroup, {
    cx,
    cz,
    w,
    d,
    yRoof: topY,
    roofKind,
    roofMat,
    trimMat,
    wallMat,
    chimney,
    walkable: roofWalkable,
    roofOpenings
  });
  cutawayLayers.push({ floorY: topY, group: roofGroup, walkable: roofWalkable });

  b.registerCutawayVolume({
    minX: minX - 0.55,
    maxX: maxX + 0.55,
    minZ: minZ - 0.55,
    maxZ: maxZ + 0.55,
    layers: cutawayLayers
  });

  return { root: buildingRoot, storyGroups, interiorGroups, roofGroup, topY, minX, maxX, minZ, maxZ };
}

/* ========================================================================= */
/* Hinged Doors, Portcullises, Secret Rotating Walls & Cellar Trapdoors      */
/* ========================================================================= */

export function addHingedDoor(b, parent, {
  x, y = 0, z, width = 1.95, height = 2.55, rotY = 0,
  ironGate = false, startOpen = false, floorLabel = "1F"
}) {
  const pivot = new THREE.Group();
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  // Hinge offset on left jamb
  pivot.position.set(x - cos * (width * 0.5), y, z + sin * (width * 0.5));
  pivot.rotation.y = rotY;
  (parent || b.group).add(pivot);

  const wood = b.mat("nordicTimber");
  const iron = b.mat("wroughtIron");
  const brass = b.mat("brass");

  if (ironGate) {
    const barGeo = b.track(new THREE.CylinderGeometry(0.032, 0.032, height, 7));
    for (let bx = 0.16; bx < width - 0.08; bx += 0.26) {
      const bar = new THREE.Mesh(barGeo, iron);
      bar.position.set(bx, height * 0.5, 0);
      bar.castShadow = true;
      pivot.add(bar);
    }
    for (const hy of [0.35, height * 0.5, height - 0.25]) {
      const cross = new THREE.Mesh(b.track(b.makeBeveledBox(width, 0.09, 0.09, 0.01, 1.0)), iron);
      cross.position.set(width * 0.5, hy, 0);
      pivot.add(cross);
    }
  } else {
    const leaf = new THREE.Mesh(b.track(b.makeBeveledBox(width, height, 0.14, 0.02, 1.3)), wood);
    leaf.position.set(width * 0.5, height * 0.5, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);

    for (const hy of [0.42, height - 0.42]) {
      const strap = new THREE.Mesh(b.track(b.makeBeveledBox(width * 0.82, 0.1, 0.17, 0.01, 0.9)), iron);
      strap.position.set(width * 0.44, hy, 0);
      pivot.add(strap);
    }
    const ring = new THREE.Mesh(b.track(new THREE.TorusGeometry(0.09, 0.022, 6, 14)), brass);
    ring.position.set(width - 0.24, height * 0.46, 0.09);
    const ringBack = ring.clone();
    ringBack.position.z = -0.09;
    pivot.add(ring, ringBack);
  }

  const hw = Math.abs(cos) * (width * 0.5) + Math.abs(sin) * 0.22;
  const hd = Math.abs(sin) * (width * 0.5) + Math.abs(cos) * 0.22;
  const col = b.addFloorCollider(x, z, hw, hd, y - 0.05, y + height, floorLabel, { minimap: false });

  let isOpen = Boolean(startOpen);
  let curAngle = isOpen ? 1.48 : 0;
  col.disabled = isOpen;
  pivot.rotation.y = rotY + curAngle;

  let manualHoldUntil = 0;
  b.addInteractable({
    x,
    y: y + 1.0,
    z,
    radius: 2.35,
    kind: "door",
    getLabel: () => (isOpen ? (ironGate ? "Close Gate (E)" : "Close Door (E)") : (ironGate ? "Open Gate (E)" : "Open Door (E)")),
    onTrigger: (_sp, clock) => {
      isOpen = !isOpen;
      col.disabled = isOpen;
      manualHoldUntil = clock + 4.5;
      return { sfx: "door", msg: isOpen ? "Door swung open!" : "Door latched shut!" };
    }
  });

  b.animators.push((dt, t, playerPos) => {
    // Auto-open smoothly when player pushes directly into a closed door unless manually latched shut seconds ago
    if (!isOpen && playerPos && t >= manualHoldUntil) {
      if (Math.abs(playerPos.y - y) < 2.2 && Math.hypot(playerPos.x - x, playerPos.z - z) < 1.35) {
        isOpen = true;
        col.disabled = true;
        b.queueSfx("door");
      }
    }
    const target = rotY + (isOpen ? 1.48 : 0);
    pivot.rotation.y += (target - pivot.rotation.y) * Math.min(1, dt * 9.5);
  });

  return pivot;
}

export function addSecretRotatingWall(b, parent, {
  x, y = 0, z, width = 2.4, height = 3.4, rotY = 0,
  wallMatName = "manorStone", disguise = "sconce", floorLabel = "1F", label = "Inspect Secret Sconce (E)"
}) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  pivot.rotation.y = rotY;
  (parent || b.group).add(pivot);

  const wallMat = b.mat(wallMatName);
  const woodMat = b.mat("nordicTimber");
  const ironMat = b.mat("wroughtIron");

  const slab = new THREE.Mesh(b.track(b.makeBeveledBox(width, height, 0.52, 0.03, 1.5)), disguise === "bookcase" ? woodMat : wallMat);
  slab.position.y = height * 0.5;
  slab.castShadow = true;
  pivot.add(slab);

  if (disguise === "bookcase") {
    const bookColors = [0x991b1b, 0x1e3a8a, 0x065f46, 0x92400e, 0x581c87];
    for (let row = 0; row < 3; row += 1) {
      const shelf = new THREE.Mesh(b.track(b.makeBeveledBox(width - 0.2, 0.08, 0.62, 0.01, 1.0)), woodMat);
      shelf.position.y = 0.75 + row * 0.85;
      pivot.add(shelf);
      for (let bi = 0; bi < 6; bi += 1) {
        const bMat = b.track(new THREE.MeshStandardMaterial({ color: bookColors[(row + bi) % bookColors.length], roughness: 0.65 }));
        const bk = new THREE.Mesh(b.track(new THREE.BoxGeometry(0.18, 0.52, 0.42)), bMat);
        bk.position.set(-width * 0.36 + bi * ((width * 0.72) / 5), 1.04 + row * 0.85, 0.06);
        pivot.add(bk);
      }
    }
  } else {
    // Unlit wrought-iron candle sconce handle
    const bracket = new THREE.Mesh(b.track(b.makeBeveledBox(0.14, 0.42, 0.34, 0.02, 0.8)), ironMat);
    bracket.position.set(0, 1.55, 0.32);
    const candle = new THREE.Mesh(
      b.track(new THREE.CylinderGeometry(0.045, 0.05, 0.26, 8)),
      b.track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }))
    );
    candle.position.set(0, 1.82, 0.42);
    pivot.add(bracket, candle);
  }

  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  const col = b.addFloorCollider(
    x,
    z,
    cos * (width * 0.5) + sin * 0.28,
    sin * (width * 0.5) + cos * 0.28,
    y - 0.1,
    y + height,
    floorLabel,
    { minimap: false }
  );
  b.addMinimapMarker(floorLabel, x, z, "secret");

  let openUntil = 0;
  b.addInteractable({
    x,
    y: y + 1.2,
    z,
    radius: 2.6,
    kind: "secret",
    getLabel: () => label,
    onTrigger: (_sp, clock) => {
      openUntil = clock > openUntil ? clock + 5.5 : 0;
      return { sfx: "secret", msg: "A hidden mechanism rumbles open!" };
    }
  });

  b.animators.push((dt, t) => {
    const open = t < openUntil;
    col.disabled = open;
    const target = rotY + (open ? Math.PI * 0.48 : 0);
    pivot.rotation.y += (target - pivot.rotation.y) * Math.min(1, dt * 5.2);
  });
}

/* ========================================================================= */
/* Grand Staircases, Spiral Stairs, Ladders, Trapdoors & Crater Ropes        */
/* ========================================================================= */

/**
 * Builds a walkable 3D staircase connecting y0 -> y1 along 'x' or 'z'.
 * axis="z", dir=1 means climbing from minZ (y0) up to maxZ (y1).
 */
export function addGrandStaircase(b, parent, {
  cx, cz, width = 2.6, length = 5.4, y0 = 0, y1 = 3.9,
  axis = "z", dir = 1, matName = "limestone", railMatName = "nordicTimber",
  steps = 12
}) {
  const grp = new THREE.Group();
  const bridgesBasement = (y0 < -1.0) !== (y1 < -1.0);
  (bridgesBasement && b.connectorGroup ? b.connectorGroup : (parent || b.group)).add(grp);
  const stepMat = b.mat(matName);
  const railMat = b.mat(railMatName);

  const alongZ = axis === "z";
  const minX = cx - (alongZ ? width * 0.5 : length * 0.5);
  const maxX = cx + (alongZ ? width * 0.5 : length * 0.5);
  const minZ = cz - (alongZ ? length * 0.5 : width * 0.5);
  const maxZ = cz + (alongZ ? length * 0.5 : width * 0.5);

  const stepRun = length / steps;
  const stepRise = (y1 - y0) / steps;
  const treadGeo = b.track(
    b.makeBeveledBox(alongZ ? width : stepRun + 0.08, stepRise + 0.14, alongZ ? stepRun + 0.08 : width, 0.02, 1.4)
  );
  for (let i = 0; i < steps; i += 1) {
    const u = (i + 0.5) / steps;
    const coord = (u - 0.5) * length * dir;
    const sy = y0 + (i + 0.5) * stepRise;
    const tread = new THREE.Mesh(treadGeo, stepMat);
    tread.position.set(alongZ ? cx : cx + coord, sy, alongZ ? cz + coord : cz);
    tread.castShadow = true;
    tread.receiveShadow = true;
    grp.add(tread);
  }

  // Sloped balustrades
  const slopeLen = Math.hypot(length, y1 - y0);
  const pitch = Math.atan2(y1 - y0, length) * dir;
  const railGeo = b.track(
    b.makeBeveledBox(alongZ ? 0.16 : slopeLen, 0.16, alongZ ? slopeLen : 0.16, 0.02, 1.2)
  );
  const postGeo = b.track(b.makeBeveledBox(0.22, 1.05, 0.22, 0.02, 1.0));
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    if (alongZ) {
      rail.position.set(cx + side * (width * 0.5 - 0.1), (y0 + y1) * 0.5 + 0.88, cz);
      rail.rotation.x = -pitch;
    } else {
      rail.position.set(cx, (y0 + y1) * 0.5 + 0.88, cz + side * (width * 0.5 - 0.1));
      rail.rotation.z = pitch;
    }
    grp.add(rail);
    for (const end of [-0.5, 0.5]) {
      const ey = end * dir < 0 ? y0 : y1;
      const p = new THREE.Mesh(postGeo, railMat);
      p.position.set(
        alongZ ? cx + side * (width * 0.5 - 0.1) : cx + end * length,
        ey + 0.52,
        alongZ ? cz + end * length : cz + side * (width * 0.5 - 0.1)
      );
      grp.add(p);
    }
  }

  const ya = dir > 0 ? y0 : y1;
  const yb = dir > 0 ? y1 : y0;
  b.addRamp(minX, maxX, minZ, maxZ, axis, ya, yb, matName === "timberPlank" ? "timber" : "cobblestone");
  b.addMinimapMarker(floorLabelFromY(y0), cx, cz, "stairs");
  b.addMinimapMarker(floorLabelFromY(y1), cx, cz, "stairs");

  return { group: grp, holeBounds: { minX: minX - 0.15, maxX: maxX + 0.15, minZ: minZ - 0.15, maxZ: maxZ + 0.15 } };
}

export function addClimbableLadder(b, parent, {
  x, z, yBottom = 0, yTop = 3.9, rotY = 0,
  rope = false, trapdoor = false, exitOffset = 1.05, label = ""
}) {
  const grp = new THREE.Group();
  grp.position.set(x, yBottom, z);
  grp.rotation.y = rotY;
  const bridgesBasement = (yBottom < -1.0) !== (yTop < -1.0);
  (bridgesBasement && b.connectorGroup ? b.connectorGroup : (parent || b.group)).add(grp);

  const h = Math.max(1.2, yTop - yBottom);
  const wood = b.mat("timberPlank");
  const darkWood = b.mat("nordicTimber");
  const iron = b.mat("wroughtIron");

  if (rope) {
    const ropeMat = b.track(new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.9 }));
    const strand = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.055, 0.055, h + 0.6, 8)), ropeMat);
    strand.position.y = h * 0.5 + 0.2;
    grp.add(strand);
    const knotGeo = b.track(new THREE.TorusGeometry(0.08, 0.032, 6, 10).rotateX(Math.PI / 2));
    for (let ky = 0.6; ky < h; ky += 0.65) {
      const kn = new THREE.Mesh(knotGeo, ropeMat);
      kn.position.y = ky;
      grp.add(kn);
    }
    const post = new THREE.Mesh(b.track(b.makeBeveledBox(0.24, 1.05, 0.24, 0.02, 1.0)), darkWood);
    post.position.set(0, h + 0.5, -0.38);
    const arm = new THREE.Mesh(b.track(b.makeBeveledBox(0.18, 0.18, 0.62, 0.02, 1.0)), darkWood);
    arm.position.set(0, h + 0.92, -0.15);
    grp.add(post, arm);
  } else {
    const railGeo = b.track(b.makeBeveledBox(0.1, h + 0.55, 0.12, 0.015, 1.2));
    for (const sx of [-0.34, 0.34]) {
      const r = new THREE.Mesh(railGeo, darkWood);
      r.position.set(sx, (h + 0.55) * 0.5, 0);
      r.castShadow = true;
      grp.add(r);
    }
    const rungGeo = b.track(new THREE.CylinderGeometry(0.035, 0.035, 0.68, 8).rotateZ(Math.PI / 2));
    for (let ry = 0.36; ry <= h + 0.1; ry += 0.38) {
      const rung = new THREE.Mesh(rungGeo, wood);
      rung.position.y = ry;
      grp.add(rung);
    }
  }

  let hatchPivot = null;
  if (trapdoor) {
    const frame = new THREE.Mesh(b.track(b.makeBeveledBox(1.55, 0.14, 1.55, 0.02, 1.2)), darkWood);
    frame.position.set(0, h + 0.04, 0);
    hatchPivot = new THREE.Group();
    hatchPivot.position.set(0, h + 0.1, -0.68);
    const lid = new THREE.Mesh(b.track(b.makeBeveledBox(1.32, 0.1, 1.32, 0.02, 1.2)), wood);
    lid.position.set(0, 0.04, 0.66);
    const ring = new THREE.Mesh(b.track(new THREE.TorusGeometry(0.12, 0.026, 6, 14).rotateX(Math.PI / 2)), iron);
    ring.position.set(0, 0.1, 1.05);
    hatchPivot.add(lid, ring);
    hatchPivot.rotation.x = -1.25; // Ajar inviting cellar trapdoor
    grp.add(frame, hatchPivot);
    b.registerTrapdoorBeacon(x, yTop, z);
  }

  const fwdX = Math.sin(rotY);
  const fwdZ = Math.cos(rotY);

  const performClimb = (sp, goingUp) => {
    const destY = goingUp ? yTop : yBottom;
    const d1 = Math.max(exitOffset, 1.48);
    const d2 = d1 + 0.55;
    const sign = goingUp ? -1 : 1;
    const candidates = [
      [x + fwdX * sign * d1, z + fwdZ * sign * d1],
      [x - fwdX * sign * d1, z - fwdZ * sign * d1],
      [x + fwdZ * d1, z - fwdX * d1],
      [x - fwdZ * d1, z + fwdX * d1],
      [x + fwdX * sign * d2, z + fwdZ * sign * d2],
      [x - fwdX * sign * d2, z - fwdZ * sign * d2],
      [x + fwdZ * d2, z - fwdX * d2],
      [x - fwdZ * d2, z + fwdX * d2]
    ];

    const hasFloorAt = (tx, tz) => {
      if (Math.abs(destY) <= 0.55) return true;
      for (const p of b.platforms || []) {
        if (p.topY === undefined || Math.abs(p.topY - destY) > 0.45) continue;
        if (tx < p.minX + 0.25 || tx > p.maxX - 0.25 || tz < p.minZ + 0.25 || tz > p.maxZ - 0.25) continue;
        let inHole = false;
        for (const h of p.holes || []) {
          if (tx >= h.minX - 0.05 && tx <= h.maxX + 0.05 && tz >= h.minZ - 0.05 && tz <= h.maxZ + 0.05) {
            inHole = true;
            break;
          }
        }
        if (!inHole) return true;
      }
      return false;
    };

    let bestX = candidates[0][0];
    let bestZ = candidates[0][1];
    for (const [cxTry, czTry] of candidates) {
      let blocked = false;
      for (const c of b.colliders || []) {
        if (c.disabled) continue;
        if (destY >= c.maxY - 0.15) continue;
        if (c.minY !== undefined && destY + 1.5 <= c.minY) continue;
        if (cxTry >= c.minX - 0.36 && cxTry <= c.maxX + 0.36 && czTry >= c.minZ - 0.36 && czTry <= c.maxZ + 0.36) {
          blocked = true;
          break;
        }
      }
      if (!blocked && hasFloorAt(cxTry, czTry)) {
        bestX = cxTry;
        bestZ = czTry;
        break;
      }
    }
    return {
      climbTo: {
        x: bestX,
        y: destY,
        z: bestZ,
        fromY: sp.y,
        ladderX: x,
        ladderZ: z
      },
      sfx: "ladder",
      msg: goingUp
        ? `Climbed up to ${floorLabelFromY(yTop)}!`
        : `Descended to ${floorLabelFromY(yBottom)}!`
    };
  };

  // Bottom trigger
  b.addInteractable({
    x,
    y: yBottom + 0.9,
    z,
    radius: 2.1,
    kind: rope ? "rope" : trapdoor ? "trapdoor" : "ladder",
    getLabel: () => label || (rope ? `Climb Rope to ${floorLabelFromY(yTop)} (E)` : `Climb Ladder to ${floorLabelFromY(yTop)} (E)`),
    onTrigger: (sp) => performClimb(sp, true)
  });

  // Top trigger
  b.addInteractable({
    x,
    y: yTop + 0.6,
    z,
    radius: 2.2,
    kind: rope ? "rope" : trapdoor ? "trapdoor" : "ladder",
    getLabel: () => label || (trapdoor ? `Enter Trapdoor to ${floorLabelFromY(yBottom)} (E)` : rope ? `Descend Rope to ${floorLabelFromY(yBottom)} (E)` : `Climb Down to ${floorLabelFromY(yBottom)} (E)`),
    onTrigger: (sp) => performClimb(sp, false)
  });

  b.addMinimapMarker(floorLabelFromY(yBottom), x, z, "ladder");
  b.addMinimapMarker(floorLabelFromY(yTop), x, z, "ladder");

  return { group: grp, holeBounds: { minX: x - 0.85, maxX: x + 0.85, minZ: z - 0.85, maxZ: z + 0.85 } };
}

/* ========================================================================= */
/* Tactical Mobility Props (Vault Fences, Crumbling Walls, Levers, Ziplines) */
/* ========================================================================= */

export function addVaultShortcut(b, {
  x, y = 0, z, rotY = 0, kind = "fence", width = 2.8, label = ""
}) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  b.group.add(grp);

  if (kind === "crumbling_wall") {
    const stone = b.mat("whiteLimestone");
    for (const sx of [-1.1, 1.1]) {
      const pier = new THREE.Mesh(b.track(b.makeBeveledBox(0.75, 1.85, 0.95, 0.04, 1.4)), stone);
      pier.position.set(sx, 0.92, 0);
      pier.castShadow = true;
      grp.add(pier);
    }
    const lowNotch = new THREE.Mesh(b.track(b.makeBeveledBox(1.55, 0.72, 0.86, 0.04, 1.4)), stone);
    lowNotch.position.set(0, 0.36, 0);
    grp.add(lowNotch);
  } else {
    const wood = b.mat("timberPlank");
    const postGeo = b.track(b.makeBeveledBox(0.18, 1.05, 0.18, 0.02, 1.0));
    for (const sx of [-width * 0.46, width * 0.46]) {
      const p = new THREE.Mesh(postGeo, wood);
      p.position.set(sx, 0.52, 0);
      p.castShadow = true;
      grp.add(p);
    }
    for (const ry of [0.42, 0.82]) {
      const rail = new THREE.Mesh(b.track(b.makeBeveledBox(width, 0.12, 0.1, 0.015, 1.2)), wood);
      rail.position.set(0, ry, 0);
      rail.castShadow = true;
      grp.add(rail);
    }
  }

  // Subtle golden agility chevron decal on either side
  const chevMat = b.track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.2 }));
  const chevGeo = b.track(new THREE.RingGeometry(0.22, 0.38, 3).rotateX(-Math.PI / 2));
  for (const sz of [-0.95, 0.95]) {
    const c = new THREE.Mesh(chevGeo, chevMat);
    c.position.set(0, 0.03, sz);
    c.rotation.y = sz > 0 ? Math.PI : 0;
    grp.add(c);
  }

  const cosV = Math.abs(Math.cos(rotY));
  const sinV = Math.abs(Math.sin(rotY));
  b.addFloorCollider(
    x,
    z,
    cosV * (width * 0.48) + sinV * 0.2,
    sinV * (width * 0.48) + cosV * 0.2,
    y,
    y + 0.92,
    floorLabelFromY(y),
    { minimap: false }
  );

  const fwdX = Math.sin(rotY);
  const fwdZ = Math.cos(rotY);
  b.addInteractable({
    x,
    y: y + 0.6,
    z,
    radius: 2.1,
    kind: "vault",
    getLabel: () => label || (kind === "crumbling_wall" ? "Squeeze Crumbling Wall (E)" : "Vault Low Fence (E)"),
    onTrigger: (sp) => {
      // Push player across to the opposite side with a crisp hop + speed boost!
      const side = (sp.x - x) * fwdX + (sp.z - z) * fwdZ >= 0 ? -1 : 1;
      return {
        vaultTo: {
          x: x + fwdX * side * 1.65,
          y,
          z: z + fwdZ * side * 1.65,
          jumpVel: 5.2
        },
        boostMult: 1.38,
        boostDur: 1.8,
        sfx: "vault",
        msg: kind === "crumbling_wall" ? "Agility shortcut vaulted!" : "Fence vaulted!"
      };
    }
  });
  b.addMinimapMarker(floorLabelFromY(y), x, z, "shortcut");
}

export function addTeleportLever(b, {
  x, y = 0, z, destX, destY = 0, destZ, rotY = 0,
  cooldownSec = 4.0, label = "Pull Teleport Lever (E)"
}) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  (y < -1.2 && b.basementRoot ? b.basementRoot : b.group).add(grp);

  const stone = b.mat("limestone");
  const iron = b.mat("wroughtIron");
  const brass = b.mat("brass");
  const redMat = b.track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.75, roughness: 0.3 }));

  const plinth = new THREE.Mesh(b.track(b.makeBeveledBox(0.76, 0.72, 0.56, 0.03, 1.0)), stone);
  plinth.position.y = 0.36;
  plinth.castShadow = true;
  const housing = new THREE.Mesh(b.track(b.makeBeveledBox(0.32, 0.22, 0.38, 0.02, 0.8)), iron);
  housing.position.y = 0.78;
  const armPivot = new THREE.Group();
  armPivot.position.y = 0.82;
  armPivot.rotation.x = -0.52;
  const rod = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.032, 0.038, 0.68, 8)), brass);
  rod.position.y = 0.32;
  const knob = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.085, 10, 8)), redMat);
  knob.position.y = 0.68;
  armPivot.add(rod, knob);
  grp.add(plinth, housing, armPivot);

  let readyAt = 0;
  let pulledUntil = 0;
  b.addInteractable({
    x,
    y: y + 0.8,
    z,
    radius: 2.2,
    kind: "lever",
    getLabel: (clock) => (clock < readyAt ? `Lever Recharging (${Math.ceil(readyAt - clock)}s)` : label),
    onTrigger: (_sp, clock) => {
      if (clock < readyAt) return { msg: `Lever recharging (${(readyAt - clock).toFixed(1)}s)` };
      readyAt = clock + cooldownSec;
      pulledUntil = clock + 1.4;
      return {
        teleportTo: { x: destX, y: destY, z: destZ },
        sfx: "lever",
        msg: "Lever pulled — warped across passage!"
      };
    }
  });
  b.animators.push((dt, t) => {
    const target = t < pulledUntil ? 0.55 : -0.52;
    armPivot.rotation.x += (target - armPivot.rotation.x) * Math.min(1, dt * 10);
  });
  b.addMinimapMarker(floorLabelFromY(y), x, z, "lever");
}

export function addZiplineShortcut(b, {
  x0, y0 = 0, z0, x1, y1 = 0, z1, label = "Ride Zipline (E)"
}) {
  const darkWood = b.mat("nordicTimber");
  const iron = b.mat("wroughtIron");
  const brass = b.mat("brass");

  for (const [px, py, pz] of [[x0, y0, z0], [x1, y1, z1]]) {
    const post = new THREE.Mesh(b.track(b.makeBeveledBox(0.36, 3.4, 0.36, 0.03, 1.2)), darkWood);
    post.position.set(px, py + 1.7, pz);
    post.castShadow = true;
    const wheel = new THREE.Mesh(b.track(new THREE.TorusGeometry(0.22, 0.045, 6, 14)), brass);
    wheel.position.set(px, py + 3.25, pz);
    b.group.add(post, wheel);
  }

  const midX = (x0 + x1) * 0.5;
  const midY = (y0 + y1) * 0.5 + 2.85;
  const midZ = (z0 + z1) * 0.5;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x0, y0 + 3.2, z0),
    new THREE.Vector3(midX, midY, midZ),
    new THREE.Vector3(x1, y1 + 3.0, z1)
  ]);
  const cable = new THREE.Mesh(b.track(new THREE.TubeGeometry(curve, 18, 0.03, 6, false)), iron);
  b.group.add(cable);

  let readyAt = 0;
  b.addInteractable({
    x: x0,
    y: y0 + 1.1,
    z: z0,
    radius: 2.5,
    kind: "zipline",
    getLabel: (clock) => (clock < readyAt ? `Zipline Resetting (${Math.ceil(readyAt - clock)}s)` : label),
    onTrigger: (_sp, clock) => {
      if (clock < readyAt) return { msg: "Zipline pulley returning..." };
      readyAt = clock + 4.0;
      return {
        ziplineTo: { x0, y0, z0, x1, y1, z1, duration: 1.15 },
        sfx: "zipline",
        msg: "Zipline launch!"
      };
    }
  });
  b.addMinimapMarker(floorLabelFromY(y0), x0, z0, "shortcut");
}

export function addCobbleBoostLane(b, {
  x0, z0, x1, z1, y = 0, width = 3.2, matName = "cobble", label = "COBBLESTONE EXPRESS LANE"
}) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const yaw = Math.atan2(dx, dz);

  const grp = new THREE.Group();
  grp.position.set(cx, y, cz);
  grp.rotation.y = yaw;
  const pathMesh = new THREE.Mesh(b.track(b.makeBeveledBox(width, 0.07, len, 0.02, 1.9)), b.mat(matName));
  pathMesh.position.y = 0.025;
  pathMesh.receiveShadow = true;
  grp.add(pathMesh);

  // Subtle inlaid brass wayfinder chevrons every 8m
  const chevMat = b.track(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.65, metalness: 0.85, roughness: 0.25 }));
  const chevGeo = b.track(new THREE.RingGeometry(0.28, 0.44, 3).rotateX(-Math.PI / 2));
  for (let s = -len * 0.42; s <= len * 0.42; s += 8.5) {
    const c = new THREE.Mesh(chevGeo, chevMat);
    c.position.set(0, 0.068, s);
    grp.add(c);
  }
  b.group.add(grp);

  const cos = Math.cos(-yaw);
  const sin = Math.sin(-yaw);
  b.addEffectZone((px, py, pz) => {
    if (Math.abs(py - y) > 0.6) return null;
    const rx = px - cx;
    const rz = pz - cz;
    const lx = rx * cos - rz * sin;
    const lz = rx * sin + rz * cos;
    if (Math.abs(lx) <= width * 0.5 && Math.abs(lz) <= len * 0.5) {
      return { speedMult: 1.24, label, kind: "boost" };
    }
    return null;
  });
}

export function addBouncyMushroomPad(b, {
  x, y = 0, z, scale = 1.35, jumpVel = 9.2, capHex = "#ef4444", spotHex = "#fef9c3", glowHex = "#fb7185",
  label = "GIANT MUSHROOM BOUNCE!"
}) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const stemMat = b.track(new THREE.MeshStandardMaterial({ color: 0xf5ebd6, roughness: 0.72 }));
  const capMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(capHex),
    emissive: new THREE.Color(glowHex),
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.06
  });
  capMat.userData.pgSurfaceKind = "crystal";
  b.track(capMat);
  const spotMat = b.track(new THREE.MeshStandardMaterial({ color: new THREE.Color(spotHex), emissive: new THREE.Color(spotHex), emissiveIntensity: 0.35, roughness: 0.4 }));

  const stem = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.32 * scale, 0.46 * scale, 0.95 * scale, 14)), stemMat);
  stem.position.y = 0.47 * scale;
  stem.castShadow = true;

  const capHead = new THREE.Group();
  capHead.position.y = 0.92 * scale;
  const cap = new THREE.Mesh(b.track(new THREE.SphereGeometry(1.15 * scale, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)), capMat);
  cap.scale.y = 0.62;
  cap.castShadow = true;
  capHead.add(cap);

  const spotGeo = b.track(new THREE.SphereGeometry(0.14 * scale, 8, 6));
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const r = (0.48 + (i % 2) * 0.3) * scale;
    const sp = new THREE.Mesh(spotGeo, spotMat);
    sp.scale.y = 0.4;
    sp.position.set(Math.cos(a) * r, 0.42 * scale - (i % 2) * 0.14 * scale, Math.sin(a) * r);
    capHead.add(sp);
  }
  grp.add(stem, capHead);
  b.group.add(grp);

  let bouncePulseAt = -10;
  b.animators.push((_dt, t) => {
    const elapsed = t - bouncePulseAt;
    if (elapsed >= 0 && elapsed < 0.55) {
      const sq = Math.sin(elapsed * Math.PI * 3.6) * Math.exp(-elapsed * 5.0) * 0.28;
      capHead.scale.set(1 + sq, 1 - sq * 0.85, 1 + sq);
    } else {
      const idle = Math.sin(t * 2.2 + x) * 0.025;
      capHead.scale.set(1 + idle, 1 - idle, 1 + idle);
    }
  });

  b.addEffectZone((px, py, pz, t) => {
    if (Math.hypot(px - x, pz - z) <= 1.25 * scale && Math.abs(py - y) < 1.35 * scale) {
      bouncePulseAt = t || 0;
      return {
        triggerBoost: true,
        boostMult: 1.48,
        boostDur: 2.5,
        triggerHop: true,
        triggerBounce: true,
        jumpVel,
        label,
        kind: "boost"
      };
    }
    return null;
  });
  b.addMinimapMarker(floorLabelFromY(y), x, z, "shortcut");
}

/* ========================================================================= */
/* Boardable Full-Scale Viking Longship (with Gangplank & Mast Crow's Nest)  */
/* ========================================================================= */

export function addBoardableVikingLongship(b, {
  cx, cz, deckY = 1.15, rotY = 0, pierX, pierZ, pierY = 0.85, sailStripe = "stripedWarm"
}) {
  const ship = new THREE.Group();
  ship.position.set(cx, 0, cz);
  ship.rotation.y = rotY;
  b.group.add(ship);

  const darkWood = b.mat("nordicTimber");
  const plankWood = b.mat("timberPlank");
  const brass = b.mat("brass");
  const iron = b.mat("wroughtIron");
  const sailMat = b.mat(sailStripe, { side: THREE.DoubleSide });

  const shipW = 4.6;
  const shipL = 16.4;

  // Sculpted clinker hull + walkable oak deck
  const hull = new THREE.Mesh(b.track(b.makeBeveledBox(shipW, 1.35, shipL, 0.22, 1.8)), darkWood);
  hull.position.y = deckY - 0.55;
  hull.castShadow = true;
  const deck = new THREE.Mesh(b.track(b.makeBeveledBox(shipW - 0.36, 0.18, shipL - 1.2, 0.03, 1.6)), plankWood);
  deck.position.y = deckY - 0.06;
  deck.receiveShadow = true;
  ship.add(hull, deck);

  // Tapered carved dragon prow & curved sternpost
  for (const end of [-1, 1]) {
    const stem = new THREE.Mesh(b.track(b.makeBeveledBox(0.42, 2.85, 1.15, 0.08, 1.2)), darkWood);
    stem.position.set(0, deckY + 1.1, end * (shipL * 0.5 + 0.2));
    stem.rotation.x = end * 0.28;
    ship.add(stem);
  }
  const dragonHead = new THREE.Mesh(b.track(new THREE.ConeGeometry(0.38, 1.15, 6).rotateX(-Math.PI * 0.42)), brass);
  dragonHead.position.set(0, deckY + 2.55, -shipL * 0.5 - 0.62);
  ship.add(dragonHead);

  // Gunwale rails + 12 overlapping painted Viking round shields!
  const shieldColors = [0xdc2626, 0xf59e0b, 0x0284c7, 0xf8fafc];
  const shieldGeo = b.track(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 16).rotateZ(Math.PI / 2));
  const bossGeo = b.track(new THREE.SphereGeometry(0.11, 10, 8));
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(b.track(b.makeBeveledBox(0.24, 0.72, shipL - 1.4, 0.03, 1.4)), darkWood);
    rail.position.set(sx * (shipW * 0.5 - 0.12), deckY + 0.36, 0);
    ship.add(rail);
    for (let si = 0; si < 6; si += 1) {
      const sz = -5.5 + si * 2.2;
      const sMat = b.track(new THREE.MeshStandardMaterial({ color: shieldColors[(si + (sx > 0 ? 1 : 0)) % 4], roughness: 0.55 }));
      const sh = new THREE.Mesh(shieldGeo, sMat);
      sh.position.set(sx * (shipW * 0.5 + 0.05), deckY + 0.38, sz);
      const boss = new THREE.Mesh(bossGeo, brass);
      boss.position.set(sx * (shipW * 0.5 + 0.1), deckY + 0.38, sz);
      ship.add(sh, boss);
    }
  }

  // Central mast, yardarm, billowing square sail & elevated 2F Crow's Nest platform!
  const mastH = 7.4;
  const mast = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.18, 0.26, mastH, 12)), darkWood);
  mast.position.set(0, deckY + mastH * 0.5, 0);
  mast.castShadow = true;
  const yard = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.1, 0.1, 6.2, 10).rotateZ(Math.PI / 2)), darkWood);
  yard.position.set(0, deckY + 5.2, 0.15);
  const sailGeo = b.track(b.applyUVs(new THREE.PlaneGeometry(5.6, 3.3, 10, 6), 1.6));
  const sp = sailGeo.attributes.position;
  for (let i = 0; i < sp.count; i += 1) {
    const u = sp.getX(i) / 2.8;
    const v = sp.getY(i) / 1.65;
    sp.setZ(i, (1 - u * u * 0.45) * (1 - v * v * 0.35) * 0.65);
  }
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeo, sailMat);
  sail.position.set(0, deckY + 3.55, -0.2);

  // Crow's Nest at y = deckY + 5.5
  const nestY = deckY + 5.5;
  const nestFloor = new THREE.Mesh(b.track(new THREE.CylinderGeometry(1.35, 1.05, 0.24, 14)), plankWood);
  nestFloor.position.set(0, nestY - 0.1, 0);
  const nestRim = new THREE.Mesh(b.track(new THREE.CylinderGeometry(1.38, 1.32, 0.72, 14, 1, true)), darkWood);
  nestRim.position.set(0, nestY + 0.36, 0);
  const cargoA = new THREE.Mesh(b.track(b.makeBeveledBox(1.1, 0.85, 1.1, 0.03, 1.1)), plankWood);
  cargoA.position.set(-1.1, deckY + 0.42, -3.4);
  const cargoB = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.42, 0.46, 0.92, 12)), iron);
  cargoB.position.set(1.15, deckY + 0.46, 3.2);
  ship.add(mast, yard, sail, nestFloor, nestRim, cargoA, cargoB);

  // Register walkable ship deck + crow's nest + mast ladder + gangplank from pier!
  const cos = Math.abs(Math.cos(rotY));
  const sin = Math.abs(Math.sin(rotY));
  const hw = cos * (shipW * 0.46) + sin * (shipL * 0.45);
  const hd = sin * (shipW * 0.46) + cos * (shipL * 0.45);
  b.addFlatPlatform(cx, cz, hw, hd, deckY, "timber");
  b.addFlatPlatform(cx, cz, 1.25, 1.25, nestY, "timber");
  b.addCover(cx, cz, 3.6);

  addClimbableLadder(b, b.group, {
    x: cx,
    z: cz + 0.45,
    yBottom: deckY,
    yTop: nestY,
    rotY,
    exitOffset: 0.65,
    label: "Climb Mast to Crow's Nest (E)"
  });

  // Gangplank connecting pier (pierX, pierZ, pierY) -> ship deck (cx, cz, deckY)
  if (pierX !== undefined && pierZ !== undefined) {
    const gDx = cx - pierX;
    const gDz = cz - pierZ;
    const gLen = Math.max(2.2, Math.hypot(gDx, gDz) - 1.5);
    const gMidX = (pierX + cx) * 0.5;
    const gMidZ = (pierZ + cz) * 0.5;
    const gYaw = Math.atan2(gDx, gDz);
    const plank = new THREE.Mesh(b.track(b.makeBeveledBox(1.85, 0.16, gLen + 0.8, 0.02, 1.4)), plankWood);
    plank.position.set(gMidX, (pierY + deckY) * 0.5, gMidZ);
    plank.rotation.y = gYaw;
    plank.castShadow = true;
    b.group.add(plank);
    const alongZ = Math.abs(gDz) >= Math.abs(gDx);
    const rMinX = gMidX - (alongZ ? 1.0 : gLen * 0.5 + 0.4);
    const rMaxX = gMidX + (alongZ ? 1.0 : gLen * 0.5 + 0.4);
    const rMinZ = gMidZ - (alongZ ? gLen * 0.5 + 0.4 : 1.0);
    const rMaxZ = gMidZ + (alongZ ? gLen * 0.5 + 0.4 : 1.0);
    const dirPos = alongZ ? gDz > 0 : gDx > 0;
    b.addRamp(rMinX, rMaxX, rMinZ, rMaxZ, alongZ ? "z" : "x", dirPos ? pierY : deckY, dirPos ? deckY : pierY, "timber");
  }

  // Gentle Nordic harbor swell bobbing
  b.animators.push((_dt, t) => {
    ship.rotation.z = Math.sin(t * 1.15 + cx) * 0.022;
    ship.rotation.x = Math.cos(t * 0.85 + cz) * 0.014;
  });
}

/* ========================================================================= */
/* Rich Walk-In Interior Furniture & Prop Kit                                */
/* ========================================================================= */

export function furnishInterior(b, parent, items = []) {
  const wood = b.mat("timberPlank");
  const darkWood = b.mat("nordicTimber");
  const stone = b.mat("limestone");
  const darkStone = b.mat("manorStone");
  const iron = b.mat("wroughtIron");
  const brass = b.mat("brass");
  const carpet = b.mat("bazaarCarpet");
  const marble = b.mat("marble");

  for (const it of items) {
    const x = it.x || 0;
    const y = it.y || 0;
    const z = it.z || 0;
    const rotY = it.rotY || 0;
    const fLabel = floorLabelFromY(y);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    parent.add(g);

    if (it.kind === "rug") {
      const rw = it.w || 4.2;
      const rd = it.d || 3.0;
      const rug = new THREE.Mesh(b.track(b.makeBeveledBox(rw, 0.036, rd, 0.01, 2.2)), carpet);
      rug.position.y = 0.044;
      rug.receiveShadow = true;
      g.add(rug);
      b.addSurfaceZone(x, z, rw * 0.5, rd * 0.5, "rug", y);
    } else if (it.kind === "hearth") {
      const surround = new THREE.Mesh(b.track(b.makeBeveledBox(2.5, 2.35, 1.05, 0.04, 1.4)), stone);
      surround.position.y = 1.18;
      surround.castShadow = true;
      const firebox = new THREE.Mesh(
        b.track(new THREE.BoxGeometry(1.45, 1.15, 0.65)),
        b.track(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.95 }))
      );
      firebox.position.set(0, 0.65, 0.24);
      const mantel = new THREE.Mesh(b.track(b.makeBeveledBox(2.85, 0.2, 1.25, 0.03, 1.2)), darkWood);
      mantel.position.y = 2.38;
      const flame = createFlamePlume({ width: 0.85, height: 1.1, seed: x * 1.3 + z, track: (o) => b.track(o) });
      flame.position.set(0, 0.22, 0.26);
      const glow = createGroundLightPool({ colorHex: "#ff8c2b", radius: 3.4, opacity: 0.38, y: 0.03, track: (o) => b.track(o) });
      glow.mesh.position.set(0, 0.03, 1.35);
      g.add(surround, firebox, mantel, flame, glow.mesh);
      b.addFloorCollider(x, z, 1.28, 0.56, y, y + 2.4, fLabel);
      b.addCover(x, z, 1.9);
    } else if (it.kind === "table" || it.kind === "feast_table") {
      const tw = it.kind === "feast_table" ? (it.w || 5.4) : (it.w || 2.4);
      const td = it.d || 1.25;
      const top = new THREE.Mesh(b.track(b.makeBeveledBox(tw, 0.12, td, 0.02, 1.4)), wood);
      top.position.y = 0.84;
      top.castShadow = true;
      g.add(top);
      const legGeo = b.track(b.makeBeveledBox(0.14, 0.82, 0.14, 0.015, 1.0));
      for (const lx of [-tw * 0.42, tw * 0.42]) {
        for (const lz of [-td * 0.38, td * 0.38]) {
          const leg = new THREE.Mesh(legGeo, darkWood);
          leg.position.set(lx, 0.41, lz);
          g.add(leg);
        }
      }
      // Side benches + golden goblets
      const bench = new THREE.Mesh(b.track(b.makeBeveledBox(tw * 0.88, 0.44, 0.38, 0.02, 1.2)), darkWood);
      for (const bz of [-td * 0.72, td * 0.72]) {
        const bn = bench.clone();
        bn.position.set(0, 0.22, bz);
        g.add(bn);
      }
      const cupGeo = b.track(new THREE.CylinderGeometry(0.065, 0.05, 0.14, 8));
      for (let gx = -tw * 0.32; gx <= tw * 0.32; gx += 1.25) {
        const cup = new THREE.Mesh(cupGeo, brass);
        cup.position.set(gx, 0.97, 0);
        g.add(cup);
      }
      const cos = Math.abs(Math.cos(rotY));
      const sin = Math.abs(Math.sin(rotY));
      b.addFloorCollider(x, z, cos * tw * 0.5 + sin * td * 0.5, sin * tw * 0.5 + cos * td * 0.5, y, y + 0.95, fLabel);
      b.addCover(x, z, Math.max(tw, td) * 0.5 + 1.0);
    } else if (it.kind === "bank_booth" || it.kind === "shop_counter") {
      const cw = it.w || 3.4;
      const base = new THREE.Mesh(b.track(b.makeBeveledBox(cw, 1.04, 0.92, 0.03, 1.4)), darkWood);
      base.position.y = 0.52;
      base.castShadow = true;
      const top = new THREE.Mesh(b.track(b.makeBeveledBox(cw + 0.18, 0.1, 1.08, 0.02, 1.4)), it.kind === "bank_booth" ? marble : wood);
      top.position.y = 1.08;
      g.add(base, top);
      if (it.kind === "bank_booth") {
        // Brass teller grille bars
        const barGeo = b.track(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 6));
        for (let bx = -cw * 0.42; bx <= cw * 0.42; bx += 0.28) {
          if (Math.abs(bx) < 0.35) continue;
          const bar = new THREE.Mesh(barGeo, brass);
          bar.position.set(bx, 1.54, 0.36);
          g.add(bar);
        }
        const arch = new THREE.Mesh(b.track(b.makeBeveledBox(cw + 0.12, 0.14, 0.16, 0.02, 1.2)), brass);
        arch.position.set(0, 1.98, 0.36);
        g.add(arch);
      } else if (it.wares === "staves") {
        const staffGeo = b.track(new THREE.CylinderGeometry(0.03, 0.035, 1.75, 8));
        const orbCols = [0x38bdf8, 0xef4444, 0x4ade80, 0xa855f7];
        for (let i = 0; i < 4; i += 1) {
          const st = new THREE.Mesh(staffGeo, wood);
          st.position.set(-0.9 + i * 0.6, 1.35, -0.32);
          st.rotation.z = 0.08;
          const orb = new THREE.Mesh(
            b.track(new THREE.SphereGeometry(0.11, 10, 8)),
            getOpticalGlassMaterial(`#${orbCols[i].toString(16).padStart(6, "0")}`, { emissiveIntensity: 0.9 })
          );
          orb.position.set(-0.97 + i * 0.6, 2.22, -0.32);
          g.add(st, orb);
        }
      }
      const cos = Math.abs(Math.cos(rotY));
      const sin = Math.abs(Math.sin(rotY));
      b.addFloorCollider(x, z, cos * cw * 0.5 + sin * 0.5, sin * cw * 0.5 + cos * 0.5, y, y + 1.2, fLabel);
      b.addCover(x, z, cw * 0.5 + 1.0);
    } else if (it.kind === "spinning_wheel") {
      const frame = new THREE.Mesh(b.track(b.makeBeveledBox(1.1, 0.72, 0.52, 0.02, 1.0)), wood);
      frame.position.y = 0.36;
      const wheelGrp = new THREE.Group();
      wheelGrp.position.set(0.24, 0.98, 0);
      const rim = new THREE.Mesh(b.track(new THREE.TorusGeometry(0.46, 0.04, 6, 18)), darkWood);
      wheelGrp.add(rim);
      const spokeGeo = b.track(new THREE.CylinderGeometry(0.018, 0.018, 0.88, 6));
      for (let i = 0; i < 4; i += 1) {
        const sp = new THREE.Mesh(spokeGeo, wood);
        sp.rotation.z = (i / 4) * Math.PI;
        wheelGrp.add(sp);
      }
      g.add(frame, wheelGrp);
      b.animators.push((_dt, t) => {
        wheelGrp.rotation.z = t * 2.4;
      });
      b.addFloorCollider(x, z, 0.6, 0.4, y, y + 1.4, fLabel);
    } else if (it.kind === "bookshelf") {
      const bw = it.w || 2.2;
      const frame = new THREE.Mesh(b.track(b.makeBeveledBox(bw, 2.55, 0.58, 0.03, 1.3)), darkWood);
      frame.position.y = 1.28;
      frame.castShadow = true;
      g.add(frame);
      const bookCols = [0x991b1b, 0x1e40af, 0x065f46, 0xb45309, 0x6b21a8];
      for (let r = 0; r < 3; r += 1) {
        for (let k = 0; k < 5; k += 1) {
          const bm = b.track(new THREE.MeshStandardMaterial({ color: bookCols[(r + k) % 5], roughness: 0.6 }));
          const bk = new THREE.Mesh(b.track(new THREE.BoxGeometry((bw - 0.4) / 6, 0.52, 0.46)), bm);
          bk.position.set(-bw * 0.34 + k * ((bw * 0.68) / 4), 0.72 + r * 0.74, 0.08);
          g.add(bk);
        }
      }
      const cos = Math.abs(Math.cos(rotY));
      const sin = Math.abs(Math.sin(rotY));
      b.addFloorCollider(x, z, cos * bw * 0.5 + sin * 0.32, sin * bw * 0.5 + cos * 0.32, y, y + 2.6, fLabel);
      b.addCover(x, z, bw * 0.5 + 0.9);
    } else if (it.kind === "throne") {
      const dais = new THREE.Mesh(b.track(b.makeBeveledBox(2.6, 0.28, 2.2, 0.03, 1.4)), marble);
      dais.position.y = 0.14;
      const seat = new THREE.Mesh(b.track(b.makeBeveledBox(1.15, 0.56, 1.05, 0.03, 1.0)), brass);
      seat.position.y = 0.56;
      const back = new THREE.Mesh(b.track(b.makeBeveledBox(1.18, 1.95, 0.22, 0.03, 1.0)), brass);
      back.position.set(0, 1.25, -0.44);
      const cushion = new THREE.Mesh(
        b.track(b.makeBeveledBox(0.96, 1.45, 0.26, 0.03, 1.0)),
        b.track(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 }))
      );
      cushion.position.set(0, 1.18, -0.34);
      g.add(dais, seat, back, cushion);
      b.addFloorCollider(x, z, 0.85, 0.75, y, y + 2.2, fLabel);
    } else if (it.kind === "altar" || it.kind === "sarcophagus") {
      const isSarc = it.kind === "sarcophagus";
      const base = new THREE.Mesh(b.track(b.makeBeveledBox(2.3, 1.02, 1.15, 0.04, 1.3)), isSarc ? darkStone : marble);
      base.position.y = 0.51;
      base.castShadow = true;
      const lid = new THREE.Mesh(b.track(b.makeBeveledBox(2.42, 0.22, 1.26, 0.04, 1.3)), isSarc ? darkStone : brass);
      lid.position.set(isSarc ? 0.14 : 0, 1.1, isSarc ? 0.08 : 0);
      if (isSarc) lid.rotation.y = 0.08;
      g.add(base, lid);
      if (!isSarc) {
        for (const cxOff of [-0.78, 0.78]) {
          const stick = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.04, 0.07, 0.42, 8)), brass);
          stick.position.set(cxOff, 1.42, 0);
          const orb = new THREE.Mesh(
            b.track(new THREE.SphereGeometry(0.065, 8, 6)),
            b.track(new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xff9e2c, emissiveIntensity: 1.8 }))
          );
          orb.position.set(cxOff, 1.66, 0);
          g.add(stick, orb);
        }
      }
      const cos = Math.abs(Math.cos(rotY));
      const sin = Math.abs(Math.sin(rotY));
      b.addFloorCollider(x, z, cos * 1.2 + sin * 0.65, sin * 1.2 + cos * 0.65, y, y + 1.3, fLabel);
      b.addCover(x, z, 1.8);
    } else if (it.kind === "pew") {
      const pw = it.w || 2.8;
      const seat = new THREE.Mesh(b.track(b.makeBeveledBox(pw, 0.46, 0.58, 0.02, 1.2)), wood);
      seat.position.y = 0.23;
      const back = new THREE.Mesh(b.track(b.makeBeveledBox(pw, 0.64, 0.12, 0.02, 1.2)), darkWood);
      back.position.set(0, 0.68, -0.24);
      g.add(seat, back);
      const cos = Math.abs(Math.cos(rotY));
      const sin = Math.abs(Math.sin(rotY));
      b.addFloorCollider(x, z, cos * pw * 0.5 + sin * 0.34, sin * pw * 0.5 + cos * 0.34, y, y + 1.05, fLabel);
      b.addCover(x, z, pw * 0.5 + 0.8);
    } else if (it.kind === "armor_rack") {
      const steel = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.9, roughness: 0.22 });
      steel.userData.pgSurfaceKind = "metal";
      b.track(steel);
      const stand = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.06, 0.28, 1.85, 8)), darkWood);
      stand.position.y = 0.92;
      const chest = new THREE.Mesh(b.track(new THREE.CapsuleGeometry(0.24, 0.36, 5, 12)), steel);
      chest.position.y = 1.28;
      const helm = new THREE.Mesh(b.track(new THREE.SphereGeometry(0.18, 12, 10)), steel);
      helm.position.y = 1.78;
      const plume = new THREE.Mesh(
        b.track(new THREE.ConeGeometry(0.08, 0.28, 6)),
        b.track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 }))
      );
      plume.position.set(0, 2.02, -0.05);
      g.add(stand, chest, helm, plume);
      b.addFloorCollider(x, z, 0.42, 0.42, y, y + 2.0, fLabel);
    } else if (it.kind === "bed") {
      const frame = new THREE.Mesh(b.track(b.makeBeveledBox(1.5, 0.52, 2.35, 0.03, 1.3)), darkWood);
      frame.position.y = 0.26;
      const headboard = new THREE.Mesh(b.track(b.makeBeveledBox(1.54, 1.22, 0.16, 0.02, 1.2)), darkWood);
      headboard.position.set(0, 0.62, -1.12);
      const quilt = new THREE.Mesh(
        b.track(b.makeBeveledBox(1.38, 0.18, 1.85, 0.03, 1.2)),
        b.track(new THREE.MeshStandardMaterial({ color: it.color || 0x1d4ed8, roughness: 0.78 }))
      );
      quilt.position.set(0, 0.56, 0.15);
      const pillow = new THREE.Mesh(
        b.track(b.makeBeveledBox(1.08, 0.16, 0.42, 0.03, 1.0)),
        b.track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }))
      );
      pillow.position.set(0, 0.62, -0.82);
      g.add(frame, headboard, quilt, pillow);
      const cos = Math.abs(Math.cos(rotY));
      const sin = Math.abs(Math.sin(rotY));
      b.addFloorCollider(x, z, cos * 0.78 + sin * 1.2, sin * 0.78 + cos * 1.2, y, y + 1.2, fLabel);
      b.addCover(x, z, 1.6);
    } else if (it.kind === "alchemical_lab") {
      // Crackling brass coils & optical glass flasks for Willow Manor's 3F Scientist's Attic!
      const table = new THREE.Mesh(b.track(b.makeBeveledBox(2.8, 0.92, 1.15, 0.03, 1.3)), darkWood);
      table.position.y = 0.46;
      g.add(table);
      const coilRings = [];
      for (const sx of [-0.85, 0.85]) {
        const pylon = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.14, 0.22, 1.45, 12)), brass);
        pylon.position.set(sx, 1.62, 0);
        const torus = new THREE.Mesh(b.track(new THREE.TorusGeometry(0.28, 0.045, 8, 18).rotateX(Math.PI / 2)), brass);
        torus.position.set(sx, 2.28, 0);
        const spark = new THREE.Mesh(
          b.track(new THREE.OctahedronGeometry(0.16, 1)),
          b.track(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 2.2 }))
        );
        spark.position.set(sx, 2.52, 0);
        coilRings.push(spark);
        g.add(pylon, torus, spark);
      }
      for (let fi = -1; fi <= 1; fi += 1) {
        const flask = new THREE.Mesh(
          b.track(new THREE.SphereGeometry(0.16, 12, 10)),
          getOpticalGlassMaterial(fi === 0 ? "#4ade80" : "#c084fc", { emissiveIntensity: 0.75 })
        );
        flask.position.set(fi * 0.34, 1.08, 0.15);
        g.add(flask);
      }
      b.animators.push((_dt, t) => {
        coilRings.forEach((sp, idx) => {
          sp.rotation.y = t * 4.5 + idx;
          sp.scale.setScalar(0.85 + Math.sin(t * 14 + idx * 2) * 0.25);
        });
      });
      b.addFloorCollider(x, z, 1.45, 0.62, y, y + 2.4, fLabel);
    } else if (it.kind === "stained_shaft") {
      // Slanting colored stained-glass light beam + illuminated floor projection pool
      const hex = it.colorHex || "#60a5fa";
      const beamMat = b.track(
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(hex),
          transparent: true,
          opacity: 0.14,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      const cone = new THREE.Mesh(b.track(new THREE.ConeGeometry(1.45, 3.6, 12, 1, true)), beamMat);
      cone.position.set(0, 1.8, 0);
      cone.rotation.x = 0.28;
      const floorPool = createGroundLightPool({ colorHex: hex, radius: 1.85, opacity: 0.32, y: 0.03, track: (o) => b.track(o) });
      floorPool.mesh.position.set(0, 0.03, 0.45);
      g.add(cone, floorPool.mesh);
    } else if (it.kind === "treasure_chest") {
      const body = new THREE.Mesh(b.track(b.makeBeveledBox(1.15, 0.62, 0.78, 0.03, 1.0)), darkWood);
      body.position.y = 0.31;
      const lid = new THREE.Mesh(b.track(new THREE.CylinderGeometry(0.39, 0.39, 1.15, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2)), darkWood);
      lid.position.y = 0.62;
      const band = new THREE.Mesh(b.track(b.makeBeveledBox(0.14, 0.72, 0.84, 0.015, 0.8)), brass);
      band.position.y = 0.36;
      const coins = new THREE.Mesh(
        b.track(new THREE.SphereGeometry(0.32, 10, 8)),
        b.track(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.7, metalness: 0.9, roughness: 0.2 }))
      );
      coins.scale.y = 0.35;
      coins.position.set(0.65, 0.08, 0.25);
      g.add(body, lid, band, coins);
      b.addFloorCollider(x, z, 0.62, 0.45, y, y + 1.0, fLabel);
    } else if (it.kind === "wall_sconce") {
      const bracket = new THREE.Mesh(b.track(b.makeBeveledBox(0.12, 0.36, 0.28, 0.015, 0.8)), iron);
      bracket.position.y = 2.05;
      const bulb = new THREE.Mesh(
        b.track(new THREE.SphereGeometry(0.09, 8, 6)),
        b.track(new THREE.MeshStandardMaterial({ color: 0xffe8a3, emissive: 0xff9800, emissiveIntensity: 1.85 }))
      );
      bulb.position.set(0, 2.24, 0.16);
      const halo = new THREE.Sprite(
        b.track(
          new THREE.SpriteMaterial({
            map: getGlowOrbTexture(),
            color: 0xffb347,
            transparent: true,
            opacity: 0.42,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        )
      );
      halo.position.set(0, 2.24, 0.18);
      halo.scale.set(0.75, 0.75, 1);
      g.add(bracket, bulb, halo);
    }
  }
}
