// Dedicated Multi-Part 3D Builders for Household Furniture Items #29 - #56 (furn_piano .. furn_hologram_table)
// Every single item has bespoke multi-part 3D geometry & physical PBR materials (zero plain single boxes).
// Zero vector markup, zero emojis.

import * as THREE from "three";
import { createTiledBoxGeometry, createTurnedPedestalGeometry } from "../../shared3d/geometry/world-uv.js";
import { createStyledPbrMaterial } from "../../shared3d/textures/pbr-bank.js";
import { createCausticWaterMaterial } from "../../shared3d/shaders/atmosphere-shaders.js";

function mat(tex, opts = {}) {
  return createStyledPbrMaterial(tex, opts);
}

function addLegs(group, spanX, spanZ, legH, legR, legMat) {
  const geo = new THREE.CylinderGeometry(legR, legR * 0.76, legH, 10);
  for (const sx of [-spanX * 0.5, spanX * 0.5]) {
    for (const sz of [-spanZ * 0.5, spanZ * 0.5]) {
      const leg = new THREE.Mesh(geo, legMat);
      leg.position.set(sx, legH * 0.5, sz);
      leg.castShadow = true;
      group.add(leg);
    }
  }
}

export const FURNITURE_BUILDERS_B = {
  furn_piano: () => {
    const g = new THREE.Group();
    const ebony = mat(null, { color: "#171923", roughness: 0.12, clearcoat: 0.85, clearcoatRoughness: 0.1 });
    const brass = mat("brushed_brass", { metalness: 0.88, roughness: 0.22 });
    const keysMat = mat("white_marble", { roughness: 0.2 });
    for (const [lx, lz] of [[-0.68, 0.55], [0.68, 0.55], [0, -0.78]]) {
      const leg = new THREE.Mesh(createTurnedPedestalGeometry(0.06, 0.08, 0.72, 10), ebony);
      leg.position.set(lx, 0, lz);
      leg.castShadow = true;
      g.add(leg);
    }
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 1.18), ebony);
    body.position.set(0, 0.84, 0.1);
    body.castShadow = true;
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.34, 20), ebony);
    tail.position.set(0, 0.84, -0.45);
    const keyBed = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.07, 0.24), keysMat);
    keyBed.position.set(0, 0.78, 0.72);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.04, 1.48), ebony);
    lid.position.set(0.12, 1.32, -0.1);
    lid.rotation.z = 0.38;
    const propStick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.58, 6), brass);
    propStick.position.set(0.68, 1.24, 0.15);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, 0.36), ebony);
    bench.position.set(0, 0.23, 1.12);
    g.add(body, tail, keyBed, lid, propStick, bench);
    return g;
  },

  furn_jukebox: () => {
    const g = new THREE.Group();
    const walnut = mat("walnut_wood", { roughness: 0.35, clearcoat: 0.45 });
    const neonArch = new THREE.MeshStandardMaterial({ color: "#fb7185", emissive: new THREE.Color("#f43f5e"), emissiveIntensity: 1.05 });
    const neonGold = new THREE.MeshStandardMaterial({ color: "#fde047", emissive: new THREE.Color("#eab308"), emissiveIntensity: 0.9 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.12, 0.58), walnut);
    base.position.y = 0.56;
    base.castShadow = true;
    const archTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.58, 18), walnut);
    archTop.rotation.x = Math.PI * 0.5;
    archTop.position.y = 1.12;
    const tube = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.045, 10, 22, Math.PI), neonArch);
    tube.position.set(0, 1.12, 0.3);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.06), neonGold);
    grille.position.set(0, 0.56, 0.28);
    g.add(base, archTop, tube, grille);
    return g;
  },

  furn_pool_table: () => {
    const g = new THREE.Group();
    const mahogany = mat("walnut_wood", { roughness: 0.38 });
    const felt = mat("fabric_velvet", { color: "#059669", sheen: 0.85, roughness: 0.78 });
    addLegs(g, 1.92, 1.02, 0.74, 0.09, mahogany);
    const rails = new THREE.Mesh(createTiledBoxGeometry(2.28, 0.18, 1.32, 1.2), mahogany);
    rails.position.y = 0.78;
    rails.castShadow = true;
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.06, 1.08), felt);
    bed.position.y = 0.86;
    const ballColors = ["#facc15", "#ef4444", "#3b82f6", "#f8fafc"];
    ballColors.forEach((c, i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), mat(null, { color: c, roughness: 0.12, clearcoat: 0.7 }));
      b.position.set(-0.3 + i * 0.18, 0.92, (i % 2 === 0 ? 1 : -1) * 0.15);
      g.add(b);
    });
    g.add(rails, bed);
    return g;
  },

  furn_chandelier: () => {
    const g = new THREE.Group();
    const gold = mat("brushed_brass", { metalness: 0.9, roughness: 0.18 });
    const crystal = new THREE.MeshStandardMaterial({
      color: "#fffbeb",
      emissive: new THREE.Color("#fcd34d"),
      emissiveIntensity: 0.95,
      roughness: 0.1
    });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.08, 16), gold);
    stand.position.y = 0.04;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.05, 10), gold);
    mast.position.y = 1.05;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 10, 24), gold);
    ring1.rotation.x = Math.PI * 0.5;
    ring1.position.y = 1.85;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 10, 20), gold);
    ring2.rotation.x = Math.PI * 0.5;
    ring2.position.y = 1.62;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), crystal);
      gem.position.set(Math.cos(a) * 0.52, 1.92, Math.sin(a) * 0.52);
      g.add(gem);
    }
    g.add(stand, mast, ring1, ring2);
    return g;
  },

  furn_coffee_maker: () => {
    const g = new THREE.Group();
    const cart = new THREE.Mesh(createTiledBoxGeometry(0.68, 0.74, 0.52, 0.8), mat("walnut_wood"));
    cart.position.y = 0.37;
    cart.castShadow = true;
    const steel = mat("brushed_brass", { color: "#cbd5e1", metalness: 0.88, roughness: 0.2 });
    const machine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.36), steel);
    machine.position.y = 0.96;
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.11, 12), mat(null, { color: "#fef3c7" }));
    mug.position.set(0, 0.82, 0.14);
    g.add(cart, machine, mug);
    return g;
  },

  furn_shoe_rack: () => {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.24, 0.42), mat("starlight_deck", { roughness: 0.3 }));
    frame.position.y = 0.62;
    frame.castShadow = true;
    const shoeColors = ["#ef4444", "#38bdf8", "#facc15", "#a855f7", "#34d399", "#fb923c"];
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        const sneaker = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.14, 0.28),
          mat(null, { color: shoeColors[r * 2 + c], emissive: shoeColors[r * 2 + c], emissiveIntensity: 0.22 })
        );
        sneaker.position.set(-0.22 + c * 0.44, 0.24 + r * 0.38, 0.08);
        g.add(sneaker);
      }
    }
    g.add(frame);
    return g;
  },

  furn_rice_cooker: () => {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(createTiledBoxGeometry(0.64, 0.72, 0.52, 0.8), mat("oak_parquet"));
    stand.position.y = 0.36;
    const cooker = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.12, 10, 16), mat(null, { color: "#f8fafc", clearcoat: 0.6, roughness: 0.2 }));
    cooker.position.y = 0.92;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), mat(null, { color: "#38bdf8", emissive: "#0ea5e9", emissiveIntensity: 0.6 }));
    screen.position.set(0, 0.94, 0.2);
    g.add(stand, cooker, screen);
    return g;
  },

  furn_diffuser: () => {
    const g = new THREE.Group();
    const ped = new THREE.Mesh(createTurnedPedestalGeometry(0.24, 0.22, 0.68, 14), mat("walnut_wood"));
    const volcano = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 16), mat(null, { color: "#292524", roughness: 0.7 }));
    volcano.position.y = 0.82;
    const crater = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.03, 8, 16), new THREE.MeshStandardMaterial({ color: "#c084fc", emissive: new THREE.Color("#a855f7"), emissiveIntensity: 1.0 }));
    crater.rotation.x = Math.PI * 0.5;
    crater.position.y = 0.96;
    g.add(ped, volcano, crater);
    return g;
  },

  furn_air_purifier: () => {
    const g = new THREE.Group();
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 1.08, 18), mat(null, { color: "#f1f5f9", roughness: 0.32 }));
    tower.position.y = 0.54;
    tower.castShadow = true;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.028, 10, 22),
      new THREE.MeshStandardMaterial({ color: "#6ee7b7", emissive: new THREE.Color("#10b981"), emissiveIntensity: 1.1 })
    );
    halo.rotation.x = Math.PI * 0.5;
    halo.position.y = 1.08;
    g.add(tower, halo);
    return g;
  },

  furn_air_fryer: () => {
    const g = new THREE.Group();
    const counter = new THREE.Mesh(createTiledBoxGeometry(0.68, 0.74, 0.54, 0.8), mat("oak_parquet"));
    counter.position.y = 0.37;
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.38, 16), mat(null, { color: "#1e293b", clearcoat: 0.7, roughness: 0.18 }));
    pod.position.y = 0.93;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), mat("brushed_brass", { metalness: 0.88 }));
    handle.position.set(0, 0.88, 0.22);
    g.add(counter, pod, handle);
    return g;
  },

  furn_stand_mixer: () => {
    const g = new THREE.Group();
    const counter = new THREE.Mesh(createTiledBoxGeometry(0.7, 0.74, 0.54, 0.8), mat("white_marble"));
    counter.position.y = 0.37;
    const mint = mat(null, { color: "#6ee7b7", clearcoat: 0.65, roughness: 0.2 });
    const steel = mat("brushed_brass", { color: "#e2e8f0", metalness: 0.9, roughness: 0.15 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.38), mint);
    base.position.y = 0.77;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.14), mint);
    neck.position.set(0, 0.94, -0.11);
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.2, 8, 12), mint);
    head.rotation.x = Math.PI * 0.5;
    head.position.set(0, 1.1, -0.02);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.18, 16), steel);
    bowl.position.set(0, 0.88, 0.08);
    g.add(counter, base, neck, head, bowl);
    return g;
  },

  furn_robot_vacuum: () => {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.29, 0.11, 20), mat(null, { color: "#1e293b", clearcoat: 0.5, roughness: 0.25 }));
    disc.position.y = 0.06;
    disc.castShadow = true;
    const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14), mat(null, { color: "#38bdf8", emissive: "#0284c7", emissiveIntensity: 0.85 }));
    lidar.position.y = 0.14;
    g.add(disc, lidar);
    g.userData.animateItem = (t) => {
      disc.rotation.y = Math.sin(t * 0.8) * 0.6;
    };
    return g;
  },

  furn_gachapon: () => {
    const g = new THREE.Group();
    const red = mat(null, { color: "#ef4444", roughness: 0.3 });
    const glass = mat(null, { color: "#e0f2fe", transmission: 0.72, transparent: true, opacity: 0.52 });
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.76, 0.52), red);
    lower.position.y = 0.38;
    lower.castShadow = true;
    const globe = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.48), glass);
    globe.position.y = 1.05;
    const capColors = ["#facc15", "#38bdf8", "#a855f7", "#34d399", "#fb7185"];
    capColors.forEach((c, i) => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), mat(null, { color: c, roughness: 0.25 }));
      cap.position.set(((i % 3) - 1) * 0.12, 0.88 + Math.floor(i / 3) * 0.14, 0);
      g.add(cap);
    });
    const topLid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.52), red);
    topLid.position.y = 1.38;
    g.add(lower, globe, topLid);
    return g;
  },

  furn_dishwasher: () => {
    const g = new THREE.Group();
    const steel = mat("brushed_brass", { color: "#94a3b8", metalness: 0.78, roughness: 0.24 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.68), steel);
    body.position.y = 0.46;
    body.castShadow = true;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.54, 0.05), mat(null, { color: "#38bdf8", emissive: "#0284c7", emissiveIntensity: 0.55 }));
    win.position.set(0, 0.46, 0.34);
    g.add(body, win);
    return g;
  },

  furn_terrarium: () => {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(createTurnedPedestalGeometry(0.28, 0.24, 0.72, 14), mat("walnut_wood"));
    const dome = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      mat(null, { color: "#d1fae5", transmission: 0.7, transparent: true, opacity: 0.55 })
    );
    dome.position.y = 0.98;
    const moss = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat("turf_grass"));
    moss.scale.set(1, 0.45, 1);
    moss.position.y = 0.84;
    const shroom = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 10), new THREE.MeshStandardMaterial({ color: "#67e8f9", emissive: new THREE.Color("#06b6d4"), emissiveIntensity: 1.0 }));
    shroom.position.y = 0.98;
    g.add(stand, dome, moss, shroom);
    return g;
  },

  furn_popcorn_cart: () => {
    const g = new THREE.Group();
    const red = mat(null, { color: "#dc2626", roughness: 0.3 });
    const brass = mat("brushed_brass", { metalness: 0.85 });
    const glass = mat(null, { color: "#fef3c7", transmission: 0.65, transparent: true, opacity: 0.52 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.74, 0.58), red);
    base.position.y = 0.44;
    base.castShadow = true;
    for (const wx of [-0.41, 0.41]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 18), brass);
      wheel.rotation.y = Math.PI * 0.5;
      wheel.position.set(wx, 0.25, 0);
      g.add(wheel);
    }
    const booth = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.68, 0.54), glass);
    booth.position.y = 1.15;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.62), red);
    roof.position.y = 1.54;
    const pile = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(null, { color: "#fde047", roughness: 0.7 }));
    pile.scale.set(1.3, 0.55, 1.0);
    pile.position.y = 0.88;
    g.add(base, booth, roof, pile);
    return g;
  },

  furn_record_player: () => {
    const g = new THREE.Group();
    const walnut = mat("walnut_wood", { roughness: 0.38 });
    const brass = mat("brushed_brass", { metalness: 0.88 });
    addLegs(g, 0.96, 0.44, 0.66, 0.035, walnut);
    const consoleTop = new THREE.Mesh(createTiledBoxGeometry(1.14, 0.16, 0.54, 0.9), walnut);
    consoleTop.position.y = 0.72;
    consoleTop.castShadow = true;
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20), mat(null, { color: "#18181b", roughness: 0.2 }));
    platter.position.y = 0.82;
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.034, 14), mat(null, { color: "#ef4444" }));
    label.position.y = 0.822;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.22), brass);
    arm.position.set(0.18, 0.84, 0);
    arm.rotation.y = -0.35;
    for (const sx of [-0.42, 0.42]) {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.22), walnut);
      spk.position.set(sx, 0.95, -0.05);
      g.add(spk);
    }
    g.add(consoleTop, platter, label, arm);
    g.userData.animateItem = (t) => {
      platter.rotation.y = t * 2.2;
    };
    return g;
  },

  furn_foosball: () => {
    const g = new THREE.Group();
    const oak = mat("oak_parquet", { roughness: 0.44 });
    const pitch = mat("turf_grass", { color: "#16a34a" });
    const chrome = mat("brushed_brass", { color: "#e2e8f0", metalness: 0.9 });
    addLegs(g, 1.32, 0.76, 0.72, 0.055, oak);
    const box = new THREE.Mesh(createTiledBoxGeometry(1.52, 0.26, 0.92, 1.0), oak);
    box.position.y = 0.8;
    box.castShadow = true;
    const field = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 0.78), pitch);
    field.position.y = 0.84;
    for (let r = -2; r <= 2; r += 1) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.24, 8), chrome);
      rod.rotation.x = Math.PI * 0.5;
      rod.position.set(r * 0.24, 0.91, 0);
      g.add(rod);
    }
    g.add(box, field);
    return g;
  },

  furn_double_fridge: () => {
    const g = new THREE.Group();
    const steel = mat("brushed_brass", { color: "#cbd5e1", metalness: 0.82, roughness: 0.22 });
    const screen = new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: new THREE.Color("#0ea5e9"), emissiveIntensity: 0.65 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.96, 0.76), steel);
    body.position.y = 0.98;
    body.castShadow = true;
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.04), screen);
    tablet.position.set(0.28, 1.32, 0.38);
    const ice = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.04), mat(null, { color: "#1e293b" }));
    ice.position.set(-0.28, 1.24, 0.38);
    g.add(body, tablet, ice);
    return g;
  },

  furn_lego_city: () => {
    const g = new THREE.Group();
    const oak = mat("oak_parquet");
    addLegs(g, 1.32, 0.84, 0.66, 0.05, oak);
    const table = new THREE.Mesh(createTiledBoxGeometry(1.52, 0.08, 1.02, 1.0), oak);
    table.position.y = 0.68;
    const colors = ["#ef4444", "#3b82f6", "#facc15", "#10b981", "#a855f7"];
    for (let i = 0; i < 9; i += 1) {
      const h = 0.16 + (i % 4) * 0.11;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.16), mat(null, { color: colors[i % colors.length], roughness: 0.3 }));
      tower.position.set(((i % 3) - 1) * 0.36, 0.72 + h * 0.5, (Math.floor(i / 3) - 1) * 0.24);
      g.add(tower);
    }
    const vitrine = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.62, 0.92),
      mat(null, { color: "#e0f2fe", transmission: 0.72, transparent: true, opacity: 0.38 })
    );
    vitrine.position.y = 1.03;
    g.add(table, vitrine);
    return g;
  },

  furn_boba_bar: () => {
    const g = new THREE.Group();
    const counter = new THREE.Mesh(createTiledBoxGeometry(1.58, 0.88, 0.66, 1.0), mat("oak_parquet"));
    counter.position.y = 0.44;
    counter.castShadow = true;
    const top = new THREE.Mesh(createTiledBoxGeometry(1.66, 0.07, 0.72, 1.0), mat("white_marble"));
    top.position.y = 0.91;
    for (const dx of [-0.42, -0.1]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.38, 14), mat(null, { color: "#d97706", roughness: 0.25 }));
      tank.position.set(dx, 1.13, -0.06);
      g.add(tank);
    }
    const pearlJar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 12), mat(null, { color: "#292524", roughness: 0.2 }));
    pearlJar.position.set(0.26, 1.05, 0.05);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.16, 12), mat(null, { color: "#fde68a" }));
    cup.position.set(0.54, 1.02, 0.08);
    g.add(counter, top, pearlJar, cup);
    return g;
  },

  furn_canopy_bed: () => {
    const g = new THREE.Group();
    const wood = mat("walnut_wood", { roughness: 0.38 });
    const velvet = mat("fabric_velvet", { color: "#6d28d9", sheen: 0.85 });
    const drape = mat("fabric_velvet", { color: "#ede9fe", transparent: true, opacity: 0.62 });
    const base = new THREE.Mesh(createTiledBoxGeometry(1.66, 0.32, 2.12, 1.0), wood);
    base.position.y = 0.22;
    const quilt = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.24, 1.98), velvet);
    quilt.position.y = 0.46;
    quilt.castShadow = true;
    for (const sx of [-0.76, 0.76]) {
      for (const sz of [-0.98, 0.98]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.05, 10), wood);
        post.position.set(sx, 1.05, sz);
        post.castShadow = true;
        const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 1.55, 10), drape);
        curtain.position.set(sx * 0.94, 1.15, sz * 0.94);
        g.add(post, curtain);
      }
    }
    const canopyFrame = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.08, 2.08), wood);
    canopyFrame.position.y = 2.08;
    g.add(base, quilt, canopyFrame);
    return g;
  },

  furn_massage_chair: () => {
    const g = new THREE.Group();
    const podMat = mat(null, { color: "#f8fafc", clearcoat: 0.6, roughness: 0.24 });
    const leather = mat("fabric_velvet", { color: "#334155", sheen: 0.55 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), podMat);
    shell.rotation.x = -1.15;
    shell.position.set(0, 0.68, -0.08);
    shell.castShadow = true;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.22, 0.78), leather);
    seat.position.set(0, 0.44, 0.08);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.76, 0.18), leather);
    back.position.set(0, 0.86, -0.22);
    back.rotation.x = -0.28;
    g.add(shell, seat, back);
    return g;
  },

  furn_home_theater: () => {
    const g = new THREE.Group();
    const dark = mat("starlight_deck", { roughness: 0.35 });
    const screen = new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: new THREE.Color("#1d4ed8"), emissiveIntensity: 0.65 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.56, 1.44, 0.1), dark);
    frame.position.set(0, 1.24, -0.35);
    frame.castShadow = true;
    const canvasPane = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.28), screen);
    canvasPane.position.set(0, 1.24, -0.29);
    for (const sx of [-1.46, 1.46]) {
      const sub = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.08, 0.34), dark);
      sub.position.set(sx, 0.54, -0.25);
      sub.castShadow = true;
      g.add(sub);
    }
    g.add(frame, canvasPane);
    return g;
  },

  furn_jellyfish_tank: () => {
    const g = new THREE.Group();
    const brass = mat("brushed_brass", { metalness: 0.88 });
    const tubeGlass = mat(null, {
      color: "#67e8f9",
      transmission: 0.74,
      transparent: true,
      opacity: 0.55,
      emissive: "#0891b2",
      emissiveIntensity: 0.45
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.22, 20), brass);
    base.position.y = 0.11;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.72, 20), tubeGlass);
    tube.position.y = 1.08;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 20), brass);
    cap.position.y = 2.0;

    const jellies = [];
    const jellyColors = ["#f472b6", "#67e8f9", "#c084fc"];
    for (let j = 0; j < 3; j += 1) {
      const bell = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: jellyColors[j], emissive: new THREE.Color(jellyColors[j]), emissiveIntensity: 1.1 })
      );
      bell.position.set((j - 1) * 0.1, 0.65 + j * 0.42, 0);
      g.add(bell);
      jellies.push({ mesh: bell, baseY: 0.65 + j * 0.42, phase: j * 1.9 });
    }
    g.add(base, tube, cap);
    g.userData.animateItem = (t) => {
      for (const jl of jellies) {
        jl.mesh.position.y = jl.baseY + Math.sin(t * 1.8 + jl.phase) * 0.16;
        const pulse = 0.9 + 0.14 * Math.sin(t * 3.6 + jl.phase);
        jl.mesh.scale.set(pulse, 2 - pulse, pulse);
      }
    };
    return g;
  },

  furn_jacuzzi: () => {
    const g = new THREE.Group();
    const cedar = mat("oak_parquet", { color: "#c2854c", roughness: 0.48 });
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.06, 0.72, 8), cedar);
    tub.position.y = 0.36;
    tub.castShadow = true;
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.98, 16),
      createCausticWaterMaterial({ deepHex: "#0e7490", shallowHex: "#67e8f9", opacity: 0.88 })
    );
    water.rotation.x = -Math.PI * 0.5;
    water.position.y = 0.68;
    const step = new THREE.Mesh(createTiledBoxGeometry(0.76, 0.24, 0.38, 0.8), cedar);
    step.position.set(0, 0.12, 1.16);
    g.add(tub, water, step);
    return g;
  },

  furn_koi_bridge: () => {
    const g = new THREE.Group();
    const stone = mat("flagstone", { roughness: 0.7 });
    const redCedar = mat("walnut_wood", { color: "#b91c1c", roughness: 0.42 });
    const brass = mat("brushed_brass", { metalness: 0.85 });
    const pondRim = new THREE.Mesh(createTiledBoxGeometry(2.4, 0.22, 1.56, 1.2), stone);
    pondRim.position.y = 0.11;
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(2.14, 1.32, 12, 8),
      createCausticWaterMaterial({ deepHex: "#155e75", shallowHex: "#67e8f9", opacity: 0.86 })
    );
    water.rotation.x = -Math.PI * 0.5;
    water.position.y = 0.24;

    // Arched Japanese red cedar footbridge
    for (let s = -3; s <= 3; s += 1) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.88), redCedar);
      const archY = 0.46 - (s * s) * 0.022;
      plank.position.set(s * 0.29, archY, 0);
      plank.castShadow = true;
      g.add(plank);
    }
    for (const rz of [-0.42, 0.42]) {
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8), redCedar);
      postL.position.set(-0.88, 0.44, rz);
      const postC = postL.clone();
      postC.position.set(0, 0.68, rz);
      const postR = postL.clone();
      postR.position.set(0.88, 0.44, rz);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), brass);
      cap.position.set(0, 0.96, rz);
      g.add(postL, postC, postR, cap);
    }
    g.add(pondRim, water);
    return g;
  },

  furn_hologram_table: () => {
    const g = new THREE.Group();
    const titanium = mat("starlight_deck", { roughness: 0.22, metalness: 0.65 });
    const holoMat = new THREE.MeshStandardMaterial({
      color: "#67e8f9",
      emissive: new THREE.Color("#22d3ee"),
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.78,
      wireframe: false
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.96, 0.44, 12), titanium);
    base.position.y = 0.22;
    base.castShadow = true;
    const emitterLens = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 20), holoMat);
    emitterLens.position.y = 0.46;

    const planetRig = new THREE.Group();
    planetRig.position.y = 1.05;
    const planet = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 2), holoMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 28), holoMat);
    ring.rotation.x = 1.15;
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), holoMat);
    moon.position.set(0.58, 0.12, 0);
    planetRig.add(planet, ring, moon);

    g.add(base, emitterLens, planetRig);
    g.userData.animateItem = (t) => {
      planetRig.rotation.y = t * 1.15;
      planetRig.position.y = 1.04 + Math.sin(t * 2.2) * 0.06;
    };
    return g;
  }
};
