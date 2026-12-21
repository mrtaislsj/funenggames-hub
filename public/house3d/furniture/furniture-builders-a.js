// Dedicated Multi-Part 3D Builders for Household Furniture Items #1 - #28 (furn_plant .. furn_vending)
// Every single item has bespoke multi-part 3D geometry & physical PBR materials (zero plain single boxes).
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { createTiledBoxGeometry, createTurnedPedestalGeometry } from "../../shared3d/geometry/world-uv.js";
import { createStyledPbrMaterial } from "../../shared3d/textures/pbr-bank.js";
import { createHearthFlameMaterial } from "../../shared3d/shaders/atmosphere-shaders.js";

function mat(tex, opts = {}) {
  return createStyledPbrMaterial(tex, opts);
}

function addFourLegs(group, spanX, spanZ, legH, legR, legMat) {
  const geo = new THREE.CylinderGeometry(legR, legR * 0.78, legH, 10);
  for (const sx of [-spanX * 0.5, spanX * 0.5]) {
    for (const sz of [-spanZ * 0.5, spanZ * 0.5]) {
      const leg = new THREE.Mesh(geo, legMat);
      leg.position.set(sx, legH * 0.5, sz);
      leg.castShadow = true;
      group.add(leg);
    }
  }
}

export const FURNITURE_BUILDERS_A = {
  furn_plant: () => {
    const g = new THREE.Group();
    const potMat = mat("terracotta_tile", { color: "#d67a54", roughness: 0.55 });
    const leafMat = mat(null, { color: "#2d8a4e", roughness: 0.48, foliageSway: 0.35 });
    const soilMat = mat("walnut_wood", { color: "#422a1b", roughness: 0.9 });
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.21, 0.42, 16), potMat);
    pot.position.y = 0.21;
    pot.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 20), potMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.42;
    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.26, 16), soilMat);
    soil.rotation.x = -Math.PI * 0.5;
    soil.position.y = 0.4;
    g.add(pot, rim, soil);
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.55, 6), leafMat);
      stem.position.set(Math.cos(a) * 0.08, 0.62, Math.sin(a) * 0.08);
      stem.rotation.z = Math.cos(a) * -0.35;
      stem.rotation.x = Math.sin(a) * 0.35;
      const blade = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), leafMat);
      blade.scale.set(1.25, 0.14, 0.85);
      blade.position.set(Math.cos(a) * 0.26, 0.84 + (i % 3) * 0.08, Math.sin(a) * 0.26);
      blade.rotation.y = -a;
      blade.castShadow = true;
      g.add(stem, blade);
    }
    return g;
  },

  furn_lamp: () => {
    const g = new THREE.Group();
    const brass = mat("brushed_brass", { roughness: 0.25, metalness: 0.85 });
    const shadeMat = new THREE.MeshStandardMaterial({
      color: "#fff3d1",
      emissive: new THREE.Color("#ffb74d"),
      emissiveIntensity: 0.72,
      roughness: 0.55,
      side: THREE.DoubleSide
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.06, 18), brass);
    base.position.y = 0.03;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 1.42, 10), brass);
    pole.position.y = 0.74;
    pole.castShadow = true;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.38, 18, 1, true), shadeMat);
    shade.position.y = 1.48;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), shadeMat);
    bulb.position.y = 1.42;
    g.add(base, pole, shade, bulb);
    return g;
  },

  furn_rug: () => {
    const g = new THREE.Group();
    const rugMat = mat("woven_rug", { sheen: 0.75, roughness: 0.82 });
    const starMat = mat("fabric_velvet", { color: "#fde047", emissive: "#d99b26", emissiveIntensity: 0.25 });
    const pad = new THREE.Mesh(createTiledBoxGeometry(2.4, 0.035, 1.7, 1.2), rugMat);
    pad.position.y = 0.018;
    pad.receiveShadow = true;
    const star = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.042, 5), starMat);
    star.position.y = 0.022;
    g.add(pad, star);
    return g;
  },

  furn_clock: () => {
    const g = new THREE.Group();
    const wood = mat("walnut_wood", { roughness: 0.42 });
    const roofM = mat("terracotta_tile", { roughness: 0.5 });
    const brass = mat("brushed_brass", { metalness: 0.85, roughness: 0.22 });
    const dialMat = mat(null, { color: "#faf5e8", roughness: 0.4 });
    const birdMat = mat(null, { color: "#38bdf8", roughness: 0.4 });
    const stand = new THREE.Mesh(createTurnedPedestalGeometry(0.22, 0.14, 0.95, 12), wood);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.58, 0.26), wood);
    body.position.y = 1.24;
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 4), roofM);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = 1.66;
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 18), dialMat);
    dial.rotation.x = Math.PI * 0.5;
    dial.position.set(0, 1.2, 0.13);
    const bird = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), birdMat);
    bird.scale.set(0.9, 0.9, 1.4);
    bird.position.set(0, 1.44, 0.17);
    const pend = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12), brass);
    pend.rotation.x = Math.PI * 0.5;
    pend.position.set(0, 0.82, 0.12);
    g.add(stand, body, roof, dial, bird, pend);
    return g;
  },

  furn_beanbag: () => {
    const g = new THREE.Group();
    const colors = ["#f43f5e", "#f59e0b", "#34d399", "#38bdf8", "#a78bfa"];
    for (let i = 0; i < 5; i += 1) {
      const sliceMat = mat("fabric_velvet", { color: colors[i], sheen: 0.7 });
      const lobe = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 14, 12, (i / 5) * Math.PI * 2, (Math.PI * 2) / 5 + 0.05),
        sliceMat
      );
      lobe.scale.set(1.08, 0.78, 1.08);
      lobe.position.y = 0.42;
      lobe.castShadow = true;
      g.add(lobe);
    }
    const backPuff = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat("fabric_velvet", { color: "#fcd34d", sheen: 0.7 }));
    backPuff.position.set(0, 0.72, -0.18);
    g.add(backPuff);
    return g;
  },

  furn_bed: () => {
    const g = new THREE.Group();
    const oak = mat("oak_parquet", { roughness: 0.45 });
    const mattressMat = mat("fabric_velvet", { color: "#f8fafc", roughness: 0.72 });
    const quiltMat = mat("fabric_velvet", { color: "#3b82f6", sheen: 0.75 });
    const pillowMat = mat("fabric_velvet", { color: "#fef3c7", sheen: 0.5 });
    addFourLegs(g, 1.32, 1.88, 0.26, 0.055, oak);
    const frame = new THREE.Mesh(createTiledBoxGeometry(1.46, 0.18, 2.04, 1.0), oak);
    frame.position.y = 0.3;
    const headboard = new THREE.Mesh(createTiledBoxGeometry(1.48, 0.96, 0.12, 1.0), oak);
    headboard.position.set(0, 0.72, -0.98);
    headboard.castShadow = true;
    const footboard = new THREE.Mesh(createTiledBoxGeometry(1.48, 0.52, 0.1, 1.0), oak);
    footboard.position.set(0, 0.48, 0.98);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 1.86), mattressMat);
    mattress.position.y = 0.48;
    const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.39, 0.22, 1.34), quiltMat);
    quilt.position.set(0, 0.51, 0.24);
    quilt.castShadow = true;
    for (const px of [-0.34, 0.34]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.34), pillowMat);
      pil.position.set(px, 0.65, -0.66);
      pil.rotation.x = 0.18;
      g.add(pil);
    }
    g.add(frame, headboard, footboard, mattress, quilt);
    return g;
  },

  furn_microwave: () => {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(createTiledBoxGeometry(0.76, 0.68, 0.52, 0.8), mat("oak_parquet"));
    stand.position.y = 0.34;
    stand.castShadow = true;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.42), mat(null, { color: "#f48c72", roughness: 0.28, clearcoat: 0.5 }));
    body.position.y = 0.86;
    body.castShadow = true;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.04), mat(null, { color: "#292524", roughness: 0.15, emissive: "#f59e0b", emissiveIntensity: 0.35 }));
    glass.position.set(-0.08, 0.86, 0.21);
    const dial1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 12), mat("brushed_brass", { metalness: 0.85 }));
    dial1.rotation.x = Math.PI * 0.5;
    dial1.position.set(0.2, 0.91, 0.22);
    const dial2 = dial1.clone();
    dial2.position.y = 0.8;
    g.add(stand, body, glass, dial1, dial2);
    return g;
  },

  furn_desk: () => {
    const g = new THREE.Group();
    const oak = mat("oak_parquet", { roughness: 0.4 });
    const brass = mat("brushed_brass", { metalness: 0.85, roughness: 0.25 });
    addFourLegs(g, 1.24, 0.62, 0.74, 0.045, oak);
    const top = new THREE.Mesh(createTiledBoxGeometry(1.4, 0.08, 0.76, 1.0), oak);
    top.position.y = 0.76;
    top.castShadow = true;
    const drawers = new THREE.Mesh(createTiledBoxGeometry(0.42, 0.52, 0.66, 0.8), oak);
    drawers.position.set(0.42, 0.48, 0);
    // Open storybook + brass task lamp
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.24), mat(null, { color: "#faf5e8" }));
    book.position.set(-0.18, 0.82, 0.06);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 12), brass);
    lampBase.position.set(-0.46, 0.82, -0.18);
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.36, 8), brass);
    lampArm.position.set(-0.46, 0.98, -0.18);
    const lampHood = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 12), mat(null, { color: "#2d6a4f", emissive: "#ffd166", emissiveIntensity: 0.45 }));
    lampHood.position.set(-0.4, 1.14, -0.12);
    g.add(top, drawers, book, lampBase, lampArm, lampHood);
    return g;
  },

  furn_coffee_table: () => {
    const g = new THREE.Group();
    const walnut = mat("walnut_wood", { roughness: 0.42 });
    const glass = mat(null, { color: "#d8f3f8", roughness: 0.08, transmission: 0.72, transparent: true, opacity: 0.62 });
    const porcelain = mat(null, { color: "#fbcfe8", roughness: 0.22, clearcoat: 0.5 });
    addFourLegs(g, 0.95, 0.55, 0.42, 0.038, walnut);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.05, 0.72), glass);
    top.position.y = 0.44;
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), porcelain);
    pot.position.set(-0.1, 0.55, 0);
    const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.07, 10), porcelain);
    cup1.position.set(0.14, 0.5, 0.08);
    const cup2 = cup1.clone();
    cup2.position.set(0.18, 0.5, -0.09);
    g.add(top, pot, cup1, cup2);
    return g;
  },

  furn_table: () => {
    const g = new THREE.Group();
    const oak = mat("oak_parquet", { roughness: 0.42 });
    addFourLegs(g, 1.35, 0.85, 0.74, 0.055, oak);
    const top = new THREE.Mesh(createTiledBoxGeometry(1.56, 0.09, 1.02, 1.1), oak);
    top.position.y = 0.76;
    top.castShadow = true;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.03, 16), mat("white_marble"));
    plate.position.y = 0.82;
    const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 16), mat(null, { color: "#fff1f2", roughness: 0.5 }));
    cake.position.y = 0.9;
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mat(null, { color: "#e11d48" }));
    berry.position.y = 0.99;
    g.add(top, plate, cake, berry);
    return g;
  },

  furn_bookshelf: () => {
    const g = new THREE.Group();
    const oak = mat("oak_parquet", { roughness: 0.46 });
    const back = new THREE.Mesh(createTiledBoxGeometry(1.18, 1.88, 0.06, 1.0), oak);
    back.position.set(0, 0.94, -0.17);
    back.castShadow = true;
    const sideL = new THREE.Mesh(createTiledBoxGeometry(0.07, 1.88, 0.38, 1.0), oak);
    sideL.position.set(-0.56, 0.94, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.56;
    g.add(back, sideL, sideR);

    const bookColors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899"];
    for (let s = 0; s < 4; s += 1) {
      const sy = 0.12 + s * 0.48;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.05, 0.36), oak);
      shelf.position.y = sy;
      g.add(shelf);
      for (let b = 0; b < 7; b += 1) {
        const bh = 0.26 + ((s + b) % 3) * 0.045;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.095, bh, 0.24),
          mat(null, { color: bookColors[(s * 3 + b) % bookColors.length], roughness: 0.55 })
        );
        book.position.set(-0.4 + b * 0.13, sy + 0.025 + bh * 0.5, 0.02);
        g.add(book);
      }
    }
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.42), oak);
    topCap.position.y = 1.88;
    g.add(topCap);
    return g;
  },

  furn_sofa: () => {
    const g = new THREE.Group();
    const velvet = mat("fabric_velvet", { color: "#2a6f97", sheen: 0.85, roughness: 0.72 });
    const pillow = mat("fabric_velvet", { color: "#f6c453", sheen: 0.7 });
    const wood = mat("walnut_wood");
    addFourLegs(g, 1.86, 0.72, 0.16, 0.04, wood);
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.28, 0.86), velvet);
    seatBase.position.y = 0.28;
    seatBase.castShadow = true;
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.58, 0.24), velvet);
    backrest.position.set(0, 0.68, -0.31);
    backrest.castShadow = true;
    for (const ax of [-0.94, 0.94]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.86, 12), velvet);
      arm.rotation.x = Math.PI * 0.5;
      arm.position.set(ax, 0.52, 0);
      g.add(arm);
    }
    for (const px of [-0.66, 0.66]) {
      const throwPil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.12), pillow);
      throwPil.position.set(px, 0.58, -0.14);
      throwPil.rotation.z = px < 0 ? 0.22 : -0.22;
      g.add(throwPil);
    }
    g.add(seatBase, backrest);
    return g;
  },

  furn_globe: () => {
    const g = new THREE.Group();
    const brass = mat("brushed_brass", { metalness: 0.86, roughness: 0.24 });
    const stand = new THREE.Mesh(createTurnedPedestalGeometry(0.22, 0.12, 0.68, 14), mat("walnut_wood"));
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 8, 22, Math.PI * 1.25), brass);
    arc.position.y = 0.98;
    arc.rotation.z = -0.35;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 18, 16),
      mat(null, { color: "#38a3d1", emissive: "#1d6fa3", emissiveIntensity: 0.32, roughness: 0.3 })
    );
    sphere.position.y = 0.98;
    g.add(stand, arc, sphere);
    g.userData.animateItem = (t) => {
      sphere.rotation.y = t * 0.65;
    };
    return g;
  },

  furn_mirror: () => {
    const g = new THREE.Group();
    const wood = mat("oak_parquet", { color: "#f5ebe0" });
    const mirrorGlass = mat(null, { color: "#e2f1f8", roughness: 0.04, metalness: 0.92 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: "#fff8db", emissive: new THREE.Color("#ffd166"), emissiveIntensity: 0.95 });
    addFourLegs(g, 0.92, 0.42, 0.68, 0.036, wood);
    const vanity = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 0.52), wood);
    vanity.position.y = 0.72;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.96, 0.08), wood);
    frame.position.set(0, 1.28, -0.18);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.82, 0.1), mirrorGlass);
    pane.position.set(0, 1.28, -0.17);
    for (let b = 0; b < 8; b += 1) {
      const side = b < 4 ? -0.34 : 0.34;
      const by = 0.92 + (b % 4) * 0.24;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bulbMat);
      bulb.position.set(side, by, -0.12);
      g.add(bulb);
    }
    g.add(vanity, frame, pane);
    return g;
  },

  furn_fridge: () => {
    const g = new THREE.Group();
    const bodyMat = mat(null, { color: "#a7f3d0", roughness: 0.24, clearcoat: 0.55 });
    const chrome = mat("brushed_brass", { color: "#e2e8f0", metalness: 0.88, roughness: 0.18 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.22, 0.66), bodyMat);
    body.position.y = 0.62;
    body.castShadow = true;
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.73, 0.02, 0.67), chrome);
    seam.position.y = 0.88;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.06), chrome);
    handle.position.set(0.26, 0.65, 0.35);
    g.add(body, seam, handle);
    return g;
  },

  furn_washing_machine: () => {
    const g = new THREE.Group();
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.7), mat(null, { color: "#f1f5f9", roughness: 0.26, clearcoat: 0.4 }));
    chassis.position.y = 0.48;
    chassis.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 22), mat(null, { color: "#64748b", metalness: 0.7, roughness: 0.25 }));
    ring.position.set(0, 0.46, 0.36);
    const drum = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), mat(null, { color: "#38bdf8", emissive: "#0284c7", emissiveIntensity: 0.4 }));
    drum.position.set(0, 0.46, 0.355);
    g.add(chassis, ring, drum);
    return g;
  },

  furn_wardrobe: () => {
    const g = new THREE.Group();
    const oak = mat("walnut_wood", { roughness: 0.44 });
    const brass = mat("brushed_brass", { metalness: 0.85 });
    const body = new THREE.Mesh(createTiledBoxGeometry(1.22, 1.96, 0.62, 1.1), oak);
    body.position.y = 0.98;
    body.castShadow = true;
    const crown = new THREE.Mesh(createTiledBoxGeometry(1.32, 0.14, 0.7, 1.0), oak);
    crown.position.y = 2.02;
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.76, 0.64), brass);
    seam.position.y = 0.98;
    for (const kx of [-0.08, 0.08]) {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), brass);
      knob.position.set(kx, 0.98, 0.34);
      g.add(knob);
    }
    g.add(body, crown, seam);
    return g;
  },

  furn_cat_tree: () => {
    const g = new THREE.Group();
    const plush = mat("fabric_velvet", { color: "#e6d5b8", sheen: 0.7 });
    const sisal = mat("tatami_weave", { roughness: 0.85 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.76), plush);
    base.position.y = 0.04;
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.38, 10), sisal);
    post1.position.set(-0.18, 0.72, -0.12);
    post1.castShadow = true;
    const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.86, 10), sisal);
    post2.position.set(0.2, 0.46, 0.14);
    const cubby = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 14), plush);
    cubby.position.set(0.2, 0.96, 0.14);
    const topPerch = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.1, 16), plush);
    topPerch.position.set(-0.18, 1.44, -0.12);
    g.add(base, post1, post2, cubby, topPerch);
    return g;
  },

  furn_bunkbed: () => {
    const g = new THREE.Group();
    const oak = mat("oak_parquet", { roughness: 0.48 });
    const quilt1 = mat("fabric_velvet", { color: "#10b981", sheen: 0.7 });
    const quilt2 = mat("fabric_velvet", { color: "#f59e0b", sheen: 0.7 });
    for (const sx of [-0.66, 0.66]) {
      for (const sz of [-0.96, 0.96]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.88, 0.1), oak);
        post.position.set(sx, 0.94, sz);
        post.castShadow = true;
        g.add(post);
      }
    }
    for (const [by, qMat] of [[0.38, quilt1], [1.28, quilt2]]) {
      const bunk = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.14, 1.96), oak);
      bunk.position.y = by;
      const matt = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.18, 1.84), qMat);
      matt.position.y = by + 0.14;
      g.add(bunk, matt);
    }
    // Side ladder rungs
    for (let r = 0; r < 4; r += 1) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.46), oak);
      rung.position.set(0.7, 0.48 + r * 0.26, 0.52);
      g.add(rung);
    }
    return g;
  },

  furn_tv: () => {
    const g = new THREE.Group();
    const walnut = mat("walnut_wood", { roughness: 0.4 });
    const screenMat = new THREE.MeshStandardMaterial({
      color: "#1e293b",
      emissive: new THREE.Color("#2563eb"),
      emissiveIntensity: 0.45,
      roughness: 0.12
    });
    const consoleBox = new THREE.Mesh(createTiledBoxGeometry(1.76, 0.46, 0.48, 1.0), walnut);
    consoleBox.position.y = 0.25;
    consoleBox.castShadow = true;
    const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.1), mat(null, { color: "#1e293b", metalness: 0.7 }));
    standNeck.position.y = 0.56;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.92, 0.06), screenMat);
    panel.position.y = 1.08;
    panel.castShadow = true;
    g.add(consoleBox, standNeck, panel);
    return g;
  },

  furn_kitchen: () => {
    const g = new THREE.Group();
    const cab = new THREE.Mesh(createTiledBoxGeometry(1.86, 0.86, 0.68, 1.0), mat("walnut_wood"));
    cab.position.y = 0.43;
    cab.castShadow = true;
    const counter = new THREE.Mesh(createTiledBoxGeometry(1.94, 0.07, 0.74, 1.2), mat("white_marble", { clearcoat: 0.5 }));
    counter.position.y = 0.89;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.18, 14), mat("brushed_brass", { color: "#d97706", metalness: 0.8 }));
    pot.position.set(-0.42, 1.01, 0);
    const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 14, Math.PI), mat("brushed_brass", { metalness: 0.88 }));
    faucet.position.set(0.46, 1.05, -0.14);
    g.add(cab, counter, pot, faucet);
    return g;
  },

  furn_bathtub: () => {
    const g = new THREE.Group();
    const porc = mat("white_marble", { roughness: 0.15, clearcoat: 0.6 });
    const brass = mat("brushed_brass", { metalness: 0.88 });
    addFourLegs(g, 1.28, 0.58, 0.16, 0.05, brass);
    const tub = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.92, 10, 16), porc);
    tub.rotation.z = Math.PI * 0.5;
    tub.scale.set(0.75, 1, 0.95);
    tub.position.y = 0.42;
    tub.castShadow = true;
    const foam = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.62), mat(null, { color: "#e0f2fe", roughness: 0.4 }));
    foam.position.y = 0.64;
    const duck = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), mat(null, { color: "#facc15", roughness: 0.3 }));
    duck.position.set(0.32, 0.73, 0.08);
    g.add(tub, foam, duck);
    return g;
  },

  furn_aquarium: () => {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(createTiledBoxGeometry(1.42, 0.72, 0.58, 1.0), mat("walnut_wood"));
    stand.position.y = 0.36;
    stand.castShadow = true;
    const tankGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.72, 0.52),
      mat(null, { color: "#38bdf8", transmission: 0.72, transparent: true, opacity: 0.58, emissive: "#0284c7", emissiveIntensity: 0.32 })
    );
    tankGlass.position.y = 1.08;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.56), mat("walnut_wood"));
    cap.position.y = 1.48;

    const fishList = [];
    const fishMat = mat(null, { color: "#fb923c", emissive: "#f97316", emissiveIntensity: 0.35 });
    for (let f = 0; f < 3; f += 1) {
      const fish = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 8), fishMat);
      fish.rotation.z = -Math.PI * 0.5;
      fish.position.set((f - 1) * 0.32, 0.98 + f * 0.1, 0);
      g.add(fish);
      fishList.push({ mesh: fish, phase: f * 2.1 });
    }
    g.add(stand, tankGlass, cap);
    g.userData.animateItem = (t) => {
      for (const fl of fishList) {
        fl.mesh.position.x = Math.sin(t * 1.4 + fl.phase) * 0.45;
        fl.mesh.position.z = Math.cos(t * 1.4 + fl.phase) * 0.14;
        fl.mesh.rotation.y = Math.cos(t * 1.4 + fl.phase) >= 0 ? 0 : Math.PI;
      }
    };
    return g;
  },

  furn_telescope: () => {
    const g = new THREE.Group();
    const wood = mat("walnut_wood");
    const brass = mat("brushed_brass", { metalness: 0.88, roughness: 0.2 });
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 1.12, 8), wood);
      leg.position.set(Math.cos(a) * 0.22, 0.52, Math.sin(a) * 0.22);
      leg.rotation.z = Math.cos(a) * 0.22;
      leg.rotation.x = -Math.sin(a) * 0.22;
      g.add(leg);
    }
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.052, 0.96, 14), brass);
    tube.position.set(0, 1.18, 0);
    tube.rotation.x = 1.05;
    tube.castShadow = true;
    g.add(tube);
    return g;
  },

  furn_fireplace: () => {
    const g = new THREE.Group();
    const brick = mat("brick_hearth", { roughness: 0.76 });
    const oak = mat("walnut_wood", { roughness: 0.44 });
    const pillarL = new THREE.Mesh(createTiledBoxGeometry(0.46, 1.38, 0.56, 0.8), brick);
    pillarL.position.set(-0.56, 0.69, 0);
    pillarL.castShadow = true;
    const pillarR = pillarL.clone();
    pillarR.position.x = 0.56;
    const backWall = new THREE.Mesh(createTiledBoxGeometry(0.72, 1.38, 0.18, 0.8), brick);
    backWall.position.set(0, 0.69, -0.18);
    const lintel = new THREE.Mesh(createTiledBoxGeometry(0.72, 0.42, 0.54, 0.8), brick);
    lintel.position.set(0, 1.17, 0);
    const mantel = new THREE.Mesh(createTiledBoxGeometry(1.78, 0.12, 0.66, 1.0), oak);
    mantel.position.y = 1.44;
    const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.52, 4, 4), createHearthFlameMaterial());
    flame.position.set(0, 0.34, 0.02);
    g.add(pillarL, pillarR, backWall, lintel, mantel, flame);
    g.userData.vfxEmitterKind = "hearth_embers";
    return g;
  },

  furn_gaming_chair: () => {
    const g = new THREE.Group();
    const dark = mat(null, { color: "#1e293b", roughness: 0.45 });
    const neon = mat(null, { color: "#22d3ee", emissive: "#06b6d4", emissiveIntensity: 0.65 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.06, 5), dark);
    base.position.y = 0.06;
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.38, 10), dark);
    piston.position.y = 0.25;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.56), dark);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.86, 0.1), dark);
    back.position.set(0, 0.92, -0.24);
    back.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.88, 0.04), neon);
    trim.position.set(0, 0.92, -0.27);
    g.add(base, piston, seat, back, trim);
    return g;
  },

  furn_arcade: () => {
    const g = new THREE.Group();
    const cabMat = mat("starlight_deck", { color: "#312e81", roughness: 0.32 });
    const screenMat = new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: new THREE.Color("#0284c7"), emissiveIntensity: 0.85 });
    const marqueeMat = new THREE.MeshStandardMaterial({ color: "#f472b6", emissive: new THREE.Color("#db2777"), emissiveIntensity: 1.0 });
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.96, 0.74), cabMat);
    lower.position.y = 0.48;
    lower.castShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.58), cabMat);
    upper.position.set(0, 1.35, -0.06);
    upper.castShadow = true;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.48), screenMat);
    screen.position.set(0, 1.28, 0.24);
    screen.rotation.x = -0.22;
    const marquee = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 0.08), marqueeMat);
    marquee.position.set(0, 1.66, 0.22);
    g.add(lower, upper, screen, marquee);
    return g;
  },

  furn_vending: () => {
    const g = new THREE.Group();
    const redMat = mat(null, { color: "#dc2626", roughness: 0.26, clearcoat: 0.5 });
    const winMat = new THREE.MeshStandardMaterial({ color: "#e0f2fe", emissive: new THREE.Color("#bae6fd"), emissiveIntensity: 0.55 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.88, 0.72), redMat);
    body.position.y = 0.94;
    body.castShadow = true;
    const display = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.02, 0.06), winMat);
    display.position.set(-0.08, 1.22, 0.35);
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.08), mat(null, { color: "#1e293b" }));
    chute.position.set(-0.08, 0.32, 0.35);
    g.add(body, display, chute);
    return g;
  }
};
