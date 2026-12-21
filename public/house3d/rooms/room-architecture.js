// Sculpted Multi-Part 3D Interior Room Architecture for All 6 POH_ROOM_TYPES, 6 Wallpapers & 6 Floors
// Features baseboards, crown molding, paneled wainscoting, arched windows with volumetric sunbeams,
// distant Main Street sky vista outside windows, 3x3 room portal doors, and front exit door to Main Street.
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { createArchFrameGeometry, createTiledBoxGeometry } from "../../shared3d/geometry/world-uv.js";
import { createStyledPbrMaterial } from "../../shared3d/textures/pbr-bank.js";
import { createVolumetricBeamMaterial } from "../../shared3d/shaders/atmosphere-shaders.js";
import { TIME_OF_DAY_PRESETS } from "../../shared3d/compat-3d.js";
import { hotspotToRoom3D } from "../../city3d/city3d-layout.js";

export { hotspotToRoom3D };

export const ROOM_WIDTH = 10.0;
export const ROOM_DEPTH = 10.0;
export const ROOM_HEIGHT = 3.9;

const FLOOR_TEXTURE_MAP = {
  floor_oak_parquet: { tex: "oak_parquet", color: "#ffffff", roughness: 0.34, clearcoat: 0.28, footstep: "hardwood" },
  floor_velvet_rug: { tex: "fabric_velvet", color: "#9e242c", roughness: 0.78, sheen: 0.72, footstep: "rug" },
  floor_marble_white: { tex: "white_marble", color: "#ffffff", roughness: 0.18, clearcoat: 0.45, footstep: "marble" },
  floor_tatami: { tex: "tatami_weave", color: "#ffffff", roughness: 0.72, clearcoat: 0.0, footstep: "rug" },
  floor_garage_checker: { tex: "garage_checker", color: "#ffffff", roughness: 0.24, clearcoat: 0.35, footstep: "marble" },
  floor_starlight_deck: { tex: "starlight_deck", color: "#ffffff", roughness: 0.25, metalness: 0.5, footstep: "marble" }
};

const WALL_STYLE_MAP = {
  wall_mahogany: { upperTex: "limestone_wall", upperCol: "#f4e4c1", lowerTex: "walnut_wood", lowerCol: "#ffffff", trimCol: "#d99b38" },
  wall_bamboo_zen: { upperTex: "limestone_wall", upperCol: "#f3ead8", lowerTex: "oak_parquet", lowerCol: "#b88b58", trimCol: "#4ea870" },
  wall_steel_hangar: { upperTex: "starlight_deck", upperCol: "#64748b", lowerTex: "starlight_deck", lowerCol: "#334155", trimCol: "#38bdf8" },
  wall_cyber_neon: { upperTex: "starlight_deck", upperCol: "#292563", lowerTex: "starlight_deck", lowerCol: "#17203d", trimCol: "#22d3ee" },
  wall_garden_stone: { upperTex: "limestone_wall", upperCol: "#e6edf5", lowerTex: "flagstone", lowerCol: "#94a3b8", trimCol: "#34d399" },
  wall_royal_gold: { upperTex: "fabric_velvet", upperCol: "#6b269c", lowerTex: "walnut_wood", lowerCol: "#4c1d6e", trimCol: "#facc15" }
};

export function buildRoomArchitecture3D({
  roomCell,
  cellIndex = 4,
  layoutGrid = [],
  timeOfDay = "morning"
} = {}) {
  const root = new THREE.Group();
  root.name = `InteriorRoom3D_${cellIndex}`;

  const floorId = roomCell?.floor || "floor_oak_parquet";
  const wallId = roomCell?.wallpaper || "wall_mahogany";
  const floorCfg = FLOOR_TEXTURE_MAP[floorId] || FLOOR_TEXTURE_MAP.floor_oak_parquet;
  const wallCfg = WALL_STYLE_MAP[wallId] || WALL_STYLE_MAP.wall_mahogany;
  const tod = TIME_OF_DAY_PRESETS[timeOfDay] || TIME_OF_DAY_PRESETS.morning;

  const floorMat = createStyledPbrMaterial(floorCfg.tex, {
    color: floorCfg.color,
    roughness: floorCfg.roughness,
    clearcoat: floorCfg.clearcoat || 0,
    sheen: floorCfg.sheen || 0,
    metalness: floorCfg.metalness || 0.04
  });
  const upperWallMat = createStyledPbrMaterial(wallCfg.upperTex, {
    color: wallCfg.upperCol,
    roughness: 0.62
  });
  const wainscotMat = createStyledPbrMaterial(wallCfg.lowerTex, {
    color: wallCfg.lowerCol,
    roughness: 0.44
  });
  const trimMat = createStyledPbrMaterial("brushed_brass", {
    color: wallCfg.trimCol,
    roughness: 0.3,
    metalness: 0.55
  });
  const oakDoorMat = createStyledPbrMaterial("walnut_wood", { roughness: 0.42, clearcoat: 0.28 });

  // 1. Sculpted Architectural Floor Plinth & Surface
  const subPlinth = new THREE.Mesh(createTiledBoxGeometry(ROOM_WIDTH + 0.6, 0.32, ROOM_DEPTH + 0.6, 1.5), wainscotMat);
  subPlinth.position.y = -0.17;
  const floorSlab = new THREE.Mesh(createTiledBoxGeometry(ROOM_WIDTH, 0.08, ROOM_DEPTH, 1.6), floorMat);
  floorSlab.position.y = -0.02;
  floorSlab.receiveShadow = true;
  floorSlab.name = "RoomFloorSurface";
  root.add(subPlinth, floorSlab);

  // 2. Four Cutaway-Ready Perimeter Walls (North -Z, South +Z, West -X, East +X)
  const row = Math.floor(cellIndex / 3);
  const col = cellIndex % 3;
  const neighbors = {
    north: row > 0 && Boolean(layoutGrid[(row - 1) * 3 + col]) ? (row - 1) * 3 + col : null,
    south: row < 2 && Boolean(layoutGrid[(row + 1) * 3 + col]) ? (row + 1) * 3 + col : null,
    west: col > 0 && Boolean(layoutGrid[row * 3 + (col - 1)]) ? row * 3 + (col - 1) : null,
    east: col < 2 && Boolean(layoutGrid[row * 3 + (col + 1)]) ? row * 3 + (col + 1) : null
  };

  const cutawayWalls = {};
  const interactiveDoors = [];
  const sunbeamMeshes = [];
  const beamMat = createVolumetricBeamMaterial(tod.sunColor, timeOfDay === "night" ? 0.06 : 0.15);

  const windowSkyMat = new THREE.MeshBasicMaterial({ color: tod.skyHorizon });
  const glassPaneMat = createStyledPbrMaterial(null, {
    color: "#dff6ff",
    roughness: 0.08,
    transmission: 0.65,
    ior: 1.48,
    transparent: true,
    opacity: 0.46
  });

  const wallSpecs = [
    { dir: "north", x: 0, z: -ROOM_DEPTH * 0.5, rotY: 0, span: ROOM_WIDTH },
    { dir: "south", x: 0, z: ROOM_DEPTH * 0.5, rotY: Math.PI, span: ROOM_WIDTH },
    { dir: "west", x: -ROOM_WIDTH * 0.5, z: 0, rotY: Math.PI * 0.5, span: ROOM_DEPTH },
    { dir: "east", x: ROOM_WIDTH * 0.5, z: 0, rotY: -Math.PI * 0.5, span: ROOM_DEPTH }
  ];

  for (const ws of wallSpecs) {
    const wallPivot = new THREE.Group();
    wallPivot.position.set(ws.x, 0, ws.z);
    wallPivot.rotation.y = ws.rotY;

    // Stationary baseboard (always stays visible even when wall cuts away!)
    const baseboard = new THREE.Mesh(createTiledBoxGeometry(ws.span + 0.24, 0.22, 0.26, 1.2), wainscotMat);
    baseboard.position.y = 0.11;
    wallPivot.add(baseboard);

    // Scalable upper cutaway assembly
    const upperAssembly = new THREE.Group();
    wallPivot.add(upperAssembly);

    const hasNeighborPortal = neighbors[ws.dir] !== null;
    const isFrontExitWall = cellIndex === 4 && ws.dir === "south" && !hasNeighborPortal;
    const hasCenterDoor = hasNeighborPortal || isFrontExitWall;

    if (hasCenterDoor) {
      // Split wall around sculpted center doorway arch
      const sideW = (ws.span - 2.2) * 0.5;
      for (const sx of [-(1.1 + sideW * 0.5), 1.1 + sideW * 0.5]) {
        const wain = new THREE.Mesh(createTiledBoxGeometry(sideW, 1.15, 0.22, 1.2), wainscotMat);
        wain.position.set(sx, 0.68, 0);
        wain.castShadow = true;
        wain.receiveShadow = true;
        const upper = new THREE.Mesh(createTiledBoxGeometry(sideW, ROOM_HEIGHT - 1.25, 0.2, 1.4), upperWallMat);
        upper.position.set(sx, 1.25 + (ROOM_HEIGHT - 1.25) * 0.5, 0);
        upper.castShadow = true;
        upper.receiveShadow = true;
        upperAssembly.add(wain, upper);
      }
      const lintel = new THREE.Mesh(createTiledBoxGeometry(2.2, ROOM_HEIGHT - 2.6, 0.2, 1.2), upperWallMat);
      lintel.position.set(0, 2.6 + (ROOM_HEIGHT - 2.6) * 0.5, 0);
      upperAssembly.add(lintel);

      const archFrame = new THREE.Mesh(createArchFrameGeometry(2.36, 2.68, 0.72, 1.56, 0.34), trimMat);
      archFrame.position.set(0, 0.02, 0.02);
      upperAssembly.add(archFrame);

      if (isFrontExitWall) {
        // Sculpted Front Oak Exit Door leading back to Main Street doorstep
        const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.38, 0.14), oakDoorMat);
        doorSlab.position.set(0, 1.21, 0.02);
        const brassKnob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), trimMat);
        brassKnob.position.set(0.54, 1.12, 0.13);
        doorSlab.userData = { pickKind: "exit_street" };
        interactiveDoors.push(doorSlab);

        // Always-clickable doormat even when south wall is lowered in cutaway
        const matMesh = new THREE.Mesh(
          createTiledBoxGeometry(1.75, 0.04, 0.95, 0.8),
          createStyledPbrMaterial("woven_rug", { roughness: 0.85 })
        );
        matMesh.position.set(0, 0.03, 0.65);
        matMesh.userData = { pickKind: "exit_street" };
        interactiveDoors.push(matMesh);
        wallPivot.add(matMesh);
        upperAssembly.add(doorSlab, brassKnob);
      } else if (hasNeighborPortal) {
        // Glowing room-to-room archway portal
        const portalMat = new THREE.MeshBasicMaterial({
          color: "#7dd3fc",
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide
        });
        const portalPane = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 2.38), portalMat);
        portalPane.position.set(0, 1.21, 0.04);
        portalPane.userData = { pickKind: "room_portal", targetCell: neighbors[ws.dir] };
        interactiveDoors.push(portalPane);

        const stepPad = new THREE.Mesh(createTiledBoxGeometry(1.6, 0.04, 0.72, 0.8), trimMat);
        stepPad.position.set(0, 0.025, 0.45);
        stepPad.userData = { pickKind: "room_portal", targetCell: neighbors[ws.dir] };
        interactiveDoors.push(stepPad);
        wallPivot.add(stepPad);
        upperAssembly.add(portalPane);
      }
    } else {
      // Full wall with wainscoting, crown molding, and recessed arched windows on North / West
      const wain = new THREE.Mesh(createTiledBoxGeometry(ws.span, 1.15, 0.22, 1.2), wainscotMat);
      wain.position.y = 0.68;
      wain.receiveShadow = true;
      const chairRail = new THREE.Mesh(createTiledBoxGeometry(ws.span, 0.09, 0.28, 1.0), trimMat);
      chairRail.position.y = 1.26;
      upperAssembly.add(wain, chairRail);

      if (ws.dir === "north" || ws.dir === "west") {
        // Recessed arched bay windows + Main Street sky backdrop + slanting volumetric sunbeams
        const winOffsets = ws.dir === "north" ? [-2.55, 2.55] : [0];
        const centerSolidW = ws.dir === "north" ? 3.1 : 0;
        if (centerSolidW > 0) {
          const midUpper = new THREE.Mesh(createTiledBoxGeometry(centerSolidW, ROOM_HEIGHT - 1.28, 0.2, 1.3), upperWallMat);
          midUpper.position.set(0, 1.28 + (ROOM_HEIGHT - 1.28) * 0.5, 0);
          upperAssembly.add(midUpper);
        }
        const edgeW = ws.dir === "north" ? 1.45 : 3.5;
        for (const ex of [-(ws.span * 0.5 - edgeW * 0.5), ws.span * 0.5 - edgeW * 0.5]) {
          const edgeUpper = new THREE.Mesh(createTiledBoxGeometry(edgeW, ROOM_HEIGHT - 1.28, 0.2, 1.3), upperWallMat);
          edgeUpper.position.set(ex, 1.28 + (ROOM_HEIGHT - 1.28) * 0.5, 0);
          upperAssembly.add(edgeUpper);
        }

        for (const wx of winOffsets) {
          const winFrame = new THREE.Mesh(createArchFrameGeometry(2.15, 2.35, 0.68, 1.55, 0.3), trimMat);
          winFrame.position.set(wx, 1.26, 0.02);
          const skyBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 2.1), windowSkyMat);
          skyBackdrop.position.set(wx, 2.34, -0.14);
          // Miniature distant hillside & town roof silhouette outside window for 1st-person sightlines
          const hillStrip = new THREE.Mesh(
            new THREE.BoxGeometry(1.64, 0.42, 0.04),
            new THREE.MeshBasicMaterial({ color: "#4d7c68" })
          );
          hillStrip.position.set(wx, 1.58, -0.12);
          const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 2.02), glassPaneMat);
          glass.position.set(wx, 2.32, 0.04);
          const muntinV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, 0.08), trimMat);
          muntinV.position.set(wx, 2.32, 0.05);
          const muntinH = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.05, 0.08), trimMat);
          muntinH.position.set(wx, 2.26, 0.05);

          // Slanting volumetric sunbeam shaft streaming onto room floor
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.35, 3.8, 14, 1, true), beamMat);
          beam.position.set(wx, 1.65, 1.45);
          beam.rotation.x = 0.64;
          sunbeamMeshes.push(beam);

          upperAssembly.add(winFrame, skyBackdrop, hillStrip, glass, muntinV, muntinH, beam);
        }
      } else {
        const solidUpper = new THREE.Mesh(createTiledBoxGeometry(ws.span, ROOM_HEIGHT - 1.28, 0.2, 1.4), upperWallMat);
        solidUpper.position.y = 1.28 + (ROOM_HEIGHT - 1.28) * 0.5;
        solidUpper.receiveShadow = true;
        upperAssembly.add(solidUpper);
      }
    }

    // Crown Molding Cornice along top of wall
    const crown = new THREE.Mesh(createTiledBoxGeometry(ws.span + 0.2, 0.16, 0.3, 1.0), trimMat);
    crown.position.y = ROOM_HEIGHT - 0.08;
    upperAssembly.add(crown);

    cutawayWalls[ws.dir] = upperAssembly;
    root.add(wallPivot);
  }

  // 3. Warm Interior Ceiling Pendant Lamp & Flickering Room Point Light
  const ceilingLight = new THREE.PointLight("#ffdba8", 1.35, 18, 1.4);
  ceilingLight.position.set(0, 3.35, 0);
  root.add(ceilingLight);

  function applyTimeOfDay(presetKey, preset) {
    windowSkyMat.color.set(preset.skyHorizon);
    beamMat.uniforms.uColor.value.set(preset.sunColor);
    beamMat.uniforms.uOpacity.value = presetKey === "night" ? 0.05 : presetKey === "sunset" ? 0.18 : 0.14;
    ceilingLight.intensity = presetKey === "night" ? 1.85 : presetKey === "sunset" ? 1.55 : 1.15;
  }

  return {
    root,
    floorSlab,
    cutawayWalls,
    interactiveDoors,
    footstepSurface: floorCfg.footstep,
    sunbeamEmitter: { kind: "sunbeam_motes", x: 0, y: 0.4, z: -2.0 },
    applyTimeOfDay
  };
}
