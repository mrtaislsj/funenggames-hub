// 3D Potted Skyline Greenhouse Flora Builder for Home Interiors (All 100 Herbarium Species)
// Wraps gh-flora3d.js buildPlantMesh + sculpted ceramic/terracotta/brass vessels with gentle indoor sway.
// Zero vector markup, zero emojis.

import * as THREE from "three";
import {
  GREENHOUSE_RARITIES,
  parseGreenhousePlantToken,
  SPECIES_BY_ID,
  WING_BY_ID
} from "../../greenhouse/gh-species.js";
import { buildPlantMesh, buildVessel, updatePlant } from "../../greenhouse/gh-flora3d.js";
import { createStyledPbrMaterial } from "../../shared3d/textures/pbr-bank.js";

export function buildGreenhousePottedPlant3D(tokenOrSpeciesId) {
  const sp = typeof tokenOrSpeciesId === "number"
    ? SPECIES_BY_ID[tokenOrSpeciesId]
    : parseGreenhousePlantToken(String(tokenOrSpeciesId || ""));

  const root = new THREE.Group();
  if (!sp) return root;

  root.name = `GreenhousePotted_${sp.id}`;
  const wing = WING_BY_ID[sp.wing] || WING_BY_ID[1];
  const rarityMeta = GREENHOUSE_RARITIES[sp.rarity] || GREENHOUSE_RARITIES.common;

  // Sculpted brass/ceramic saucer coaster underneath the botanical vessel
  const isHighTier = rarityMeta.order >= 3;
  const saucerMat = isHighTier
    ? createStyledPbrMaterial("brushed_brass", { metalness: 0.86, roughness: 0.22 })
    : createStyledPbrMaterial("terracotta_tile", { color: "#c96e4b", roughness: 0.52 });
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.06, 18), saucerMat);
  saucer.position.y = 0.03;
  saucer.castShadow = true;
  saucer.receiveShadow = true;
  root.add(saucer);

  const vesselKind = wing.vessel || "terracotta";
  const vessel = buildVessel(vesselKind, {
    tintHex: wing.glassTint || "#e8f6ff",
    glowHex: sp.secondaryHex || wing.accentHex || "#7cf7ff"
  });
  vessel.scale.setScalar(0.68);
  vessel.position.y = 0.06;
  root.add(vessel);

  const plantGroup = buildPlantMesh(sp, 3, { health: 100, water: 100 });
  plantGroup.scale.setScalar(0.72);
  plantGroup.position.y = 0.32;
  root.add(plantGroup);

  if (rarityMeta.order >= 3) {
    root.userData.vfxEmitterKind = "flora_shimmer";
    root.userData.vfxColorHex = rarityMeta.hex || sp.secondaryHex;
  }

  root.userData.species = sp;
  root.userData.animateItem = (time, dt = 0.016) => {
    updatePlant(plantGroup, time, { health: 100, water: 100, dt, wind: 0.45 });
  };
  return root;
}
