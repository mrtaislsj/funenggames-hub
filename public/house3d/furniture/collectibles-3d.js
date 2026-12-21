// Multi-Part 3D Showcase Models for All 125 Mega Shop Collectibles & Safari Zone Pokemon
// Archetypes: vehicles (cars/UFOs/trams/ships), pets & Safari Pokemon, plushies, tech rigs, and mythical trophies.
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { createTurnedPedestalGeometry } from "../../shared3d/geometry/world-uv.js";
import { createStyledPbrMaterial } from "../../shared3d/textures/pbr-bank.js";
import { parseSnowmanTrophyToken } from "../../snowman/data/sm-themes.js";

function hashColors(idStr) {
  const pal = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#eab308"];
  let h = 2166136261;
  const s = String(idStr || "item");
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return {
    primary: pal[h % pal.length],
    secondary: pal[(h >> 4) % pal.length]
  };
}

export function buildCollectible3D(itemId, itemMeta = {}) {
  const id = String(itemId || "");
  const g = new THREE.Group();
  g.name = `Collectible3D_${id}`;

  const cols = hashColors(id);
  const category = itemMeta.category || itemMeta.slot || "trophies";
  const isPokemon = id.startsWith("pokemon_");
  const isShiny = id.startsWith("pokemon_shiny_");

  const brassMat = createStyledPbrMaterial("brushed_brass", { metalness: 0.86, roughness: 0.22 });
  const marbleMat = createStyledPbrMaterial("white_marble", { roughness: 0.2, clearcoat: 0.45 });
  const walnutMat = createStyledPbrMaterial("walnut_wood", { roughness: 0.42 });

  const snowmanTheme = parseSnowmanTrophyToken(id);
  if (snowmanTheme) {
    const pedestal = new THREE.Mesh(createTurnedPedestalGeometry(0.3, 0.26, 0.72, 16), marbleMat);
    pedestal.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16), brassMat);
    collar.position.y = 0.74;

    const snowMat = createStyledPbrMaterial(null, { color: "#eef6ff", roughness: 0.34, clearcoat: 0.4 });
    const scarfMat = createStyledPbrMaterial(null, { color: snowmanTheme.scarfPrimary, roughness: 0.5 });
    const hatMat = createStyledPbrMaterial(null, { color: snowmanTheme.hatPrimary, roughness: 0.32 });
    const carrotMat = createStyledPbrMaterial(null, { color: "#f97316", roughness: 0.4 });
    const coalMat = createStyledPbrMaterial(null, { color: "#1c2647", roughness: 0.5 });

    const figure = new THREE.Group();
    figure.position.y = 0.77;
    const baseBall = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), snowMat);
    baseBall.position.y = 0.16;
    const midBall = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), snowMat);
    midBall.position.y = 0.4;
    const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), snowMat);
    headBall.position.y = 0.59;
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.026, 8, 18), scarfMat);
    scarf.rotation.x = Math.PI * 0.5;
    scarf.position.y = 0.5;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 10), carrotMat);
    nose.rotation.x = Math.PI * 0.5;
    nose.position.set(0, 0.59, 0.12);
    for (const sx of [-0.036, 0.036]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), coalMat);
      eye.position.set(sx, 0.615, 0.095);
      figure.add(eye);
    }
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 16), hatMat);
    brim.position.y = 0.68;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.13, 16), hatMat);
    crown.position.y = 0.75;
    const starHalo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 24), brassMat);
    starHalo.position.y = 0.42;

    figure.add(baseBall, midBall, headBall, scarf, nose, brim, crown, starHalo);
    g.add(pedestal, collar, figure);
    g.userData.animateItem = (t) => {
      starHalo.rotation.y = t * 0.9;
      starHalo.rotation.x = Math.sin(t * 0.8) * 0.25;
    };
    return g;
  }

  if (category === "vehicles" || itemMeta.slot === "vehicle") {
    const isUfoOrAir = /ufo|saucer|mothership|hoverboard|yacht|galleon|chariot|planet/i.test(id);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.08, 24), marbleMat);
    pad.position.y = 0.04;
    pad.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.03, 8, 28), brassMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.07;
    g.add(pad, rim);

    const paintMat = createStyledPbrMaterial(null, {
      color: cols.primary,
      roughness: 0.16,
      metalness: 0.45,
      clearcoat: 0.85
    });
    const glassMat = createStyledPbrMaterial(null, {
      color: "#bae6fd",
      roughness: 0.1,
      transmission: 0.55,
      transparent: true,
      opacity: 0.72
    });

    if (isUfoOrAir) {
      const craft = new THREE.Group();
      craft.position.y = 0.68;
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.74, 0.22, 20), paintMat);
      hull.castShadow = true;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), glassMat);
      dome.position.y = 0.08;
      const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.035, 8, 24),
        new THREE.MeshStandardMaterial({ color: "#67e8f9", emissive: new THREE.Color("#06b6d4"), emissiveIntensity: 1.1 })
      );
      glowRing.rotation.x = Math.PI * 0.5;
      glowRing.position.y = -0.08;
      craft.add(hull, dome, glowRing);
      g.add(craft);
      g.userData.animateItem = (t) => {
        craft.position.y = 0.66 + Math.sin(t * 2.3) * 0.08;
        craft.rotation.y = t * 0.7;
      };
    } else {
      // Sculpted Showroom Vehicle (Chassis + Cabin + Headlights + 4 Wheels)
      const car = new THREE.Group();
      car.position.y = 0.08;
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.26, 1.56), paintMat);
      chassis.position.y = 0.26;
      chassis.castShadow = true;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 0.82), glassMat);
      cabin.position.set(0, 0.48, -0.06);
      const wheelMat = createStyledPbrMaterial(null, { color: "#1e293b", roughness: 0.6 });
      for (const wx of [-0.44, 0.44]) {
        for (const wz of [-0.48, 0.48]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14), wheelMat);
          wheel.rotation.z = Math.PI * 0.5;
          wheel.position.set(wx, 0.16, wz);
          car.add(wheel);
        }
      }
      const lampMat = new THREE.MeshStandardMaterial({ color: "#fef9c3", emissive: new THREE.Color("#fde047"), emissiveIntensity: 1.0 });
      for (const hx of [-0.28, 0.28]) {
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), lampMat);
        hl.position.set(hx, 0.28, 0.78);
        car.add(hl);
      }
      car.add(chassis, cabin);
      g.add(car);
    }
    return g;
  }

  if (category === "pets" || itemMeta.slot === "pet" || isPokemon) {
    const cushionMat = createStyledPbrMaterial("fabric_velvet", {
      color: isShiny ? "#f59e0b" : "#3b82f6",
      sheen: 0.8
    });
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.12, 18), cushionMat);
    cushion.position.y = 0.06;
    cushion.receiveShadow = true;
    g.add(cushion);

    const petGroup = new THREE.Group();
    petGroup.position.y = 0.12;
    const bodyMat = createStyledPbrMaterial(null, {
      color: isShiny ? "#fde047" : cols.primary,
      roughness: 0.42,
      emissive: isShiny ? "#d97706" : "#000000",
      emissiveIntensity: isShiny ? 0.38 : 0
    });
    const accentMat = createStyledPbrMaterial(null, { color: cols.secondary, roughness: 0.45 });
    const eyeMat = createStyledPbrMaterial(null, { color: "#18181b", roughness: 0.15 });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), bodyMat);
    torso.scale.set(0.95, 0.9, 1.15);
    torso.position.y = 0.24;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), bodyMat);
    head.position.set(0, 0.48, 0.12);
    head.castShadow = true;

    for (const ex of [-0.11, 0.11]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 8), accentMat);
      ear.position.set(ex, 0.66, 0.12);
      ear.rotation.z = ex < 0 ? 0.24 : -0.24;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
      eye.position.set(ex * 0.65, 0.51, 0.3);
      petGroup.add(ear, eye);
    }
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 8), accentMat);
    tail.position.set(0, 0.3, -0.28);
    tail.rotation.x = -0.8;
    petGroup.add(torso, head, tail);
    g.add(petGroup);

    if (isShiny) {
      g.userData.vfxEmitterKind = "flora_shimmer";
      g.userData.vfxColorHex = "#fde047";
    }
    g.userData.animateItem = (t) => {
      petGroup.position.y = 0.12 + Math.abs(Math.sin(t * 2.6)) * 0.045;
      tail.rotation.z = Math.sin(t * 6.0) * 0.28;
    };
    return g;
  }

  if (category === "plushies") {
    const plushMat = createStyledPbrMaterial("fabric_velvet", { color: cols.primary, sheen: 0.88, roughness: 0.78 });
    const bellyMat = createStyledPbrMaterial("fabric_velvet", { color: "#fef3c7", sheen: 0.7 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), plushMat);
    body.position.y = 0.28;
    body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), bellyMat);
    belly.position.set(0, 0.26, 0.13);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), plushMat);
    head.position.y = 0.64;
    head.castShadow = true;
    for (const sx of [-0.16, 0.16]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), plushMat);
      ear.position.set(sx, 0.84, 0);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), plushMat);
      paw.position.set(sx * 1.2, 0.11, 0.2);
      g.add(ear, paw);
    }
    g.add(body, belly, head);
    return g;
  }

  if (category === "tech") {
    const stand = new THREE.Mesh(createTurnedPedestalGeometry(0.28, 0.26, 0.72, 16), walnutMat);
    const chassisMat = createStyledPbrMaterial("starlight_deck", { roughness: 0.22, metalness: 0.7 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: cols.primary,
      emissive: new THREE.Color(cols.primary),
      emissiveIntensity: 0.85,
      roughness: 0.12
    });
    const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.32), chassisMat);
    baseDeck.position.y = 0.74;
    const display = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.03), screenMat);
    display.position.set(0, 0.89, -0.13);
    display.rotation.x = -0.18;
    g.add(stand, baseDeck, display);
    return g;
  }

  // Default: Museum-Grade Trophy / Relic on Marble & Brass Pedestal
  const pedestal = new THREE.Mesh(createTurnedPedestalGeometry(0.3, 0.26, 0.78, 16), marbleMat);
  pedestal.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 16), brassMat);
  collar.position.y = 0.8;

  const relicGroup = new THREE.Group();
  relicGroup.position.y = 1.08;
  const relicMat = createStyledPbrMaterial("brushed_brass", {
    color: id === "emperor_crown" ? "#fbbf24" : cols.primary,
    metalness: 0.85,
    roughness: 0.16,
    emissive: cols.secondary,
    emissiveIntensity: 0.35
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), relicMat);
  core.castShadow = true;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 8, 24), brassMat);
  relicGroup.add(core, halo);
  g.add(pedestal, collar, relicGroup);

  g.userData.animateItem = (t) => {
    relicGroup.rotation.y = t * 0.95;
    halo.rotation.x = t * 0.65;
  };
  return g;
}
