// Skyline Greenhouse - Ecology event actors (one active event per class at a time).
// Each actor builds its own geometries/materials into a disposal bag; all are freed on clear().
// Strictly ZERO emojis and ZERO SVG.

import * as THREE from "three";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

let glowDot = null;
function dotTex() {
  if (glowDot) return glowDot;
  const c = makeCanvas(64, 64);
  const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  glowDot = new THREE.CanvasTexture(c);
  glowDot.colorSpace = THREE.SRGBColorSpace;
  return glowDot;
}

class Bag {
  constructor() {
    this.items = [];
  }
  g(geo) {
    this.items.push(geo);
    return geo;
  }
  m(mat) {
    this.items.push(mat);
    return mat;
  }
  t(tex) {
    this.items.push(tex);
    return tex;
  }
  dispose() {
    for (const it of this.items) {
      try {
        it.dispose();
      } catch (_) {}
    }
    this.items.length = 0;
  }
}

function stripeTexture(bag, colors, bands = 6) {
  const c = makeCanvas(64, 64);
  const x = c.getContext("2d");
  for (let i = 0; i < bands; i += 1) {
    x.fillStyle = colors[i % colors.length];
    x.fillRect(0, (i * 64) / bands, 64, 64 / bands + 1);
  }
  const t = bag.t(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function wingTexture(bag, kind) {
  const c = makeCanvas(128, 128);
  const x = c.getContext("2d");
  x.clearRect(0, 0, 128, 128);
  if (kind === "swallowtail") {
    x.fillStyle = "#fde047";
    x.beginPath();
    x.moveTo(4, 120);
    x.quadraticCurveTo(10, 10, 124, 8);
    x.quadraticCurveTo(110, 70, 60, 92);
    x.quadraticCurveTo(40, 128, 4, 120);
    x.fill();
    x.strokeStyle = "#111827";
    x.lineWidth = 7;
    x.stroke();
    x.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      x.beginPath();
      x.moveTo(8, 116);
      x.lineTo(40 + i * 24, 14 + i * 14);
      x.stroke();
    }
    x.fillStyle = "#3b82f6";
    for (let i = 0; i < 4; i += 1) {
      x.beginPath();
      x.arc(30 + i * 12, 100 - i * 4, 4, 0, Math.PI * 2);
      x.fill();
    }
  } else if (kind === "bee") {
    x.fillStyle = "rgba(230,245,255,0.55)";
    x.beginPath();
    x.ellipse(64, 64, 58, 26, -0.3, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "rgba(120,140,160,0.7)";
    x.lineWidth = 2;
    x.stroke();
  } else {
    x.fillStyle = "#111318";
    x.beginPath();
    x.moveTo(4, 64);
    for (let i = 0; i < 6; i += 1) x.lineTo(30 + i * 16, 40 + (i % 2) * 14);
    x.lineTo(124, 70);
    x.lineTo(4, 80);
    x.closePath();
    x.fill();
  }
  const t = bag.t(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function rainbowTexture(bag) {
  const c = makeCanvas(8, 128);
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 128);
  ["#ff3b3b", "#ff9f1c", "#ffee32", "#3ddc84", "#3b82f6", "#6d28d9", "#ff3b3b"].forEach((h, i) => g.addColorStop(i / 6, h));
  x.fillStyle = g;
  x.fillRect(0, 0, 8, 128);
  const t = bag.t(new THREE.CanvasTexture(c));
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const EVENT_TAP_ACTION = { bee: "tap", butterfly: "tap", crow: "shoo", drone: "collect", aphids: "clear", blight: "clear", mantis: "tap", rainbow: "tap", fireflies: "tap" };
export function actionForEvent(type) {
  return EVENT_TAP_ACTION[type] || "tap";
}

export class GreenhouseEvents {
  constructor({ world, audio = null, nowMs = () => Date.now() } = {}) {
    this.world = world;
    this.audio = audio;
    this.nowMs = nowMs;
    this.event = null;
    this.actor = null;
    this.sfxTimer = 0;
    this._upd = (dt, t) => this._update(dt, t);
    world.addUpdater(this._upd);
  }

  get activeEventId() {
    return this.event ? this.event.eventId : null;
  }

  setEvent(ev) {
    if (!ev || !ev.type) {
      this.clear();
      return;
    }
    if (this.event && this.event.eventId === ev.eventId) {
      this.event = ev;
      return;
    }
    this.clear();
    this.event = ev;
    try {
      this.actor = this._build(ev);
    } catch (err) {
      console.error("[greenhouse] event build failed", err);
      this.actor = null;
    }
  }

  clear() {
    if (this.actor) {
      const a = this.actor;
      try {
        if (a.pickRoot) this.world.unregisterPickable(a.pickRoot);
        if (a.extraPicks) a.extraPicks.forEach((p) => this.world.unregisterPickable(p));
        this.world.scene.remove(a.group);
        a.bag.dispose();
      } catch (_) {}
    }
    this.world.eventLight.intensity = 0;
    this.actor = null;
    this.event = null;
  }

  /** Brief departure flourish before clearing (e.g. after a successful interaction). */
  resolve(kind = "good") {
    if (!this.actor) {
      this.clear();
      return;
    }
    const pos = new THREE.Vector3();
    this.actor.group.getWorldPosition(pos);
    if (this.actor.focus) pos.copy(this.actor.focus);
    this.world.burst(pos, { count: 50, color: kind === "good" ? 0xffe08a : 0xcbd5e1, speed: 1.8, up: 1.6, gravity: 1, life: 1.2, size: 0.14 });
    this.clear();
  }

  _targetPlot(ev) {
    const t = Number(ev.targetPlotIndex);
    if (Number.isFinite(t) && t >= 0 && t <= 47) return t;
    const w = Math.max(1, Math.min(4, Number(ev.wingId) || 1));
    return (w - 1) * 12 + 5;
  }

  _camDist(p) {
    return this.world.camera.position.distanceTo(p);
  }

  _build(ev) {
    const bag = new Bag();
    const group = new THREE.Group();
    this.world.scene.add(group);
    const info = { kind: "event", eventId: ev.eventId, type: ev.type };
    const actor = { bag, group, update: () => {}, pickRoot: group, focus: null };
    const builder = this[`_build_${ev.type}`];
    if (builder) builder.call(this, ev, actor, bag, group);
    this.world.registerPickable(group, info);
    return actor;
  }

  _hitSphere(bag, group, r = 0.6) {
    const hit = new THREE.Mesh(bag.g(new THREE.SphereGeometry(r, 8, 6)), bag.m(new THREE.MeshBasicMaterial({ visible: false })));
    group.add(hit);
    return hit;
  }

  /* ---------------- Bee ---------------- */
  _makeBee(bag) {
    const bee = new THREE.Group();
    const body = new THREE.Mesh(bag.g(new THREE.SphereGeometry(0.07, 12, 10)), bag.m(new THREE.MeshStandardMaterial({ map: stripeTexture(bag, ["#facc15", "#1f1300"], 6), roughness: 0.6 })));
    body.scale.set(1, 1, 1.5);
    body.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(bag.g(new THREE.SphereGeometry(0.045, 10, 8)), bag.m(new THREE.MeshStandardMaterial({ color: 0x1f1300 })));
    head.position.z = 0.12;
    const wm = bag.m(new THREE.MeshBasicMaterial({ map: wingTexture(bag, "bee"), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    const wg = bag.g(new THREE.PlaneGeometry(0.16, 0.08).translate(0.08, 0, 0));
    const wl = new THREE.Mesh(wg, wm);
    const wr = new THREE.Mesh(wg, wm);
    wl.position.set(0.02, 0.06, 0);
    wr.position.set(-0.02, 0.06, 0);
    wr.rotation.y = Math.PI;
    bee.add(body, head, wl, wr);
    bee.userData.wings = [wl, wr];
    return bee;
  }

  _build_bee(ev, actor, bag, group) {
    const plot = this._targetPlot(ev);
    const top = this.world.getPlotTopPosition(plot);
    const bee = this._makeBee(bag);
    group.add(bee);
    this._hitSphere(bag, bee, 0.45);
    const r = 0.7;
    const pts = [];
    for (let i = 0; i < 12; i += 1) {
      const u = i / 12;
      pts.push(new THREE.Vector3(top.x + Math.sin(u * Math.PI * 2) * r, top.y + 0.45 + Math.sin(u * Math.PI * 4) * 0.12, top.z + Math.sin(u * Math.PI * 4) * r * 0.5));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    actor.focus = top;
    let u = 0;
    let dip = 0;
    const next = new THREE.Vector3();
    actor.update = (dt, t, near) => {
      dip = (t % 7) > 5.5 ? Math.min(1, dip + dt * 2) : Math.max(0, dip - dt * 2);
      u = (u + dt * 0.12) % 1;
      const p = curve.getPointAt(u);
      p.lerp(top.clone().add(new THREE.Vector3(0, 0.08, 0)), dip * 0.85);
      bee.position.copy(p);
      curve.getPointAt((u + 0.01) % 1, next);
      bee.lookAt(next.x, bee.position.y, next.z);
      if (near) {
        const f = Math.sin(t * 70) * 0.9;
        bee.userData.wings[0].rotation.z = f;
        bee.userData.wings[1].rotation.z = -f;
      }
    };
    actor.sfx = () => this.audio && this.audio.beeBuzz();
  }

  /* ---------------- Aphids / caterpillars ---------------- */
  _build_aphids(ev, actor, bag, group) {
    const plot = this._targetPlot(ev);
    const base = this.world.getPlotWorldPosition(plot);
    const top = this.world.getPlotTopPosition(plot);
    const geo = bag.g(new THREE.SphereGeometry(0.025, 6, 5));
    const mat = bag.m(new THREE.MeshStandardMaterial({ color: 0x9ae63c, emissive: 0x1e4a00, emissiveIntensity: 0.4 }));
    const bugs = [];
    for (let i = 0; i < 20; i += 1) {
      const m = new THREE.Mesh(geo, mat);
      m.userData.a = Math.random() * 6.28;
      m.userData.h = Math.random();
      m.scale.set(1, 0.8, 1.4);
      group.add(m);
      bugs.push(m);
    }
    // Two caterpillars (segmented)
    const segGeo = bag.g(new THREE.SphereGeometry(0.03, 8, 6));
    const segMat = bag.m(new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.5 }));
    const cats = [];
    for (let c = 0; c < 2; c += 1) {
      const cat = new THREE.Group();
      for (let s = 0; s < 6; s += 1) {
        const seg = new THREE.Mesh(segGeo, segMat);
        seg.position.x = s * 0.04;
        cat.add(seg);
      }
      group.add(cat);
      cats.push(cat);
    }
    const ring = new THREE.Mesh(bag.g(new THREE.TorusGeometry(0.6, 0.03, 6, 32).rotateX(Math.PI / 2)), bag.m(new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    ring.position.set(base.x, base.y + 0.04, base.z);
    group.add(ring);
    this._hitSphere(bag, group, 0.01);
    const hit = new THREE.Mesh(bag.g(new THREE.CylinderGeometry(0.6, 0.6, 1.4, 8)), bag.m(new THREE.MeshBasicMaterial({ visible: false })));
    hit.position.set(base.x, base.y + 0.7, base.z);
    group.add(hit);
    actor.focus = top;
    actor.update = (dt, t) => {
      const h0 = base.y + 0.3;
      const span = Math.max(0.15, top.y - h0);
      bugs.forEach((b, i) => {
        const a = b.userData.a + Math.sin(t * 0.8 + i) * 0.2;
        b.position.set(base.x + Math.cos(a) * 0.035, h0 + b.userData.h * span + Math.sin(t * 2 + i) * 0.005, base.z + Math.sin(a) * 0.035);
      });
      cats.forEach((cat, c) => {
        const a = t * 0.4 + c * Math.PI;
        cat.position.set(base.x + Math.cos(a) * 0.22, base.y + 0.42 + c * 0.05, base.z + Math.sin(a) * 0.22);
        cat.rotation.y = -a;
        cat.children.forEach((s, i) => (s.position.y = Math.max(0, Math.sin(t * 6 - i * 0.9)) * 0.02));
      });
      ring.material.opacity = 0.5 + Math.sin(t * 4) * 0.35;
    };
    actor.sfx = () => this.audio && this.audio.pestRustle();
  }

  /* ---------------- Butterfly ---------------- */
  _build_butterfly(ev, actor, bag, group) {
    const wingId = Math.max(1, Number(ev.wingId) || 1);
    const bf = new THREE.Group();
    const body = new THREE.Mesh(bag.g(new THREE.CapsuleGeometry(0.015, 0.12, 3, 6)), bag.m(new THREE.MeshStandardMaterial({ color: 0x111827 })));
    body.rotation.x = Math.PI / 2;
    const tex = wingTexture(bag, "swallowtail");
    const wm = bag.m(new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.2, emissive: 0x332200, emissiveIntensity: 0.3 }));
    const wg = bag.g(new THREE.PlaneGeometry(0.28, 0.28).rotateX(-Math.PI / 2).translate(0.14, 0, 0));
    const wl = new THREE.Mesh(wg, wm);
    const wr = new THREE.Mesh(wg, wm);
    wr.scale.x = -1;
    bf.add(body, wl, wr);
    bf.scale.setScalar(1.4);
    group.add(bf);
    this._hitSphere(bag, bf, 0.4);
    // Shimmering trail
    const N = 40;
    const pos = new Float32Array(N * 3);
    const tg = bag.g(new THREE.BufferGeometry());
    tg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const trail = new THREE.Points(tg, bag.m(new THREE.PointsMaterial({ map: dotTex(), color: 0xfff3a0, size: 0.1, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })));
    trail.frustumCulled = false;
    group.add(trail);
    let head = 0;
    const center = this.world.wingPoint(wingId, 0, 21, 2.1);
    for (let i = 0; i < N; i += 1) pos.set([center.x, center.y, center.z], i * 3);
    const prev = new THREE.Vector3().copy(center);
    actor.focus = center;
    let trailT = 0;
    actor.update = (dt, t, near) => {
      const p = this.world.wingPoint(wingId, Math.sin(t * 0.37) * 1.8, 21 + Math.sin(t * 0.21) * 8, 1.8 + Math.sin(t * 1.3) * 0.4);
      prev.copy(bf.position);
      bf.position.copy(p);
      bf.lookAt(p.x + (p.x - prev.x) * 10, p.y, p.z + (p.z - prev.z) * 10);
      if (near) {
        const f = Math.sin(t * 14) * 1.1;
        wl.rotation.z = f;
        wr.rotation.z = -f;
      }
      trailT += dt;
      if (trailT > 0.04) {
        trailT = 0;
        pos.set([p.x + (Math.random() - 0.5) * 0.08, p.y, p.z + (Math.random() - 0.5) * 0.08], head * 3);
        head = (head + 1) % N;
        tg.attributes.position.needsUpdate = true;
      }
      actor.focus = p;
    };
    actor.sfx = () => this.audio && this.audio.butterflyChime();
  }

  /* ---------------- Crow / magpie ---------------- */
  _build_crow(ev, actor, bag, group) {
    const plot = this._targetPlot(ev);
    const base = this.world.getPlotWorldPosition(plot);
    const top = this.world.getPlotTopPosition(plot);
    const crow = new THREE.Group();
    const black = bag.m(new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.5, metalness: 0.2 }));
    const body = new THREE.Mesh(bag.g(new THREE.SphereGeometry(0.16, 12, 10)), black);
    body.scale.set(0.8, 0.8, 1.4);
    const head = new THREE.Mesh(bag.g(new THREE.SphereGeometry(0.09, 10, 8)), black);
    head.position.set(0, 0.1, 0.22);
    const beak = new THREE.Mesh(bag.g(new THREE.ConeGeometry(0.03, 0.12, 6).rotateX(Math.PI / 2)), bag.m(new THREE.MeshStandardMaterial({ color: 0x3f3f46 })));
    beak.position.set(0, 0.09, 0.33);
    const eyeM = bag.m(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    const eyeG = bag.g(new THREE.SphereGeometry(0.014, 6, 5));
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(eyeG, eyeM);
      eye.position.set(s * 0.06, 0.13, 0.28);
      crow.add(eye);
    }
    const tail = new THREE.Mesh(bag.g(new THREE.ConeGeometry(0.08, 0.25, 4).rotateX(-Math.PI / 2)), black);
    tail.position.z = -0.3;
    // Magpie white belly patch
    const belly = new THREE.Mesh(bag.g(new THREE.SphereGeometry(0.1, 10, 8)), bag.m(new THREE.MeshStandardMaterial({ color: 0xf1f5f9 })));
    belly.position.set(0, -0.05, 0.05);
    belly.scale.set(0.9, 0.7, 1.1);
    const wm = bag.m(new THREE.MeshStandardMaterial({ map: wingTexture(bag, "crow"), transparent: true, alphaTest: 0.1, side: THREE.DoubleSide }));
    const wg = bag.g(new THREE.PlaneGeometry(0.5, 0.3).rotateX(-Math.PI / 2).translate(0.25, 0, 0));
    const wl = new THREE.Mesh(wg, wm);
    const wr = new THREE.Mesh(wg, wm);
    wr.scale.x = -1;
    wl.position.y = wr.position.y = 0.05;
    crow.add(body, head, beak, tail, belly, wl, wr);
    group.add(crow);
    this._hitSphere(bag, crow, 0.6);
    // Countdown ring (canvas sprite)
    const rc = makeCanvas(128, 128);
    const rtex = bag.t(new THREE.CanvasTexture(rc));
    rtex.colorSpace = THREE.SRGBColorSpace;
    const ringSprite = new THREE.Sprite(bag.m(new THREE.SpriteMaterial({ map: rtex, transparent: true, depthWrite: false, depthTest: false })));
    ringSprite.scale.set(0.8, 0.8, 1);
    ringSprite.position.set(top.x, top.y + 1.0, top.z);
    ringSprite.renderOrder = 20;
    group.add(ringSprite);
    const start = new THREE.Vector3(base.x + 6, base.y + 7, base.z + 4);
    const perch = new THREE.Vector3(top.x, top.y + 0.1, top.z);
    const ctrl = new THREE.Vector3((start.x + perch.x) / 2, perch.y + 0.5, (start.z + perch.z) / 2);
    const startedMs = Number(ev.startedMs) || this.nowMs();
    let lastSec = -1;
    actor.focus = perch;
    actor.update = (dt, t, near) => {
      const el = (this.nowMs() - startedMs) / 1000;
      const k = Math.min(1, Math.max(0, el / 2.2));
      const ik = 1 - k;
      crow.position.set(
        ik * ik * start.x + 2 * ik * k * ctrl.x + k * k * perch.x,
        ik * ik * start.y + 2 * ik * k * ctrl.y + k * k * perch.y,
        ik * ik * start.z + 2 * ik * k * ctrl.z + k * k * perch.z
      );
      if (k < 1) {
        crow.lookAt(perch.x, crow.position.y, perch.z);
        if (near) {
          const f = Math.sin(t * 9) * 0.9;
          wl.rotation.z = f;
          wr.rotation.z = -f;
        }
      } else {
        wl.rotation.z = 0.15;
        wr.rotation.z = -0.15;
        head.rotation.x = Math.max(0, Math.sin(t * 5)) * 0.5;
        beak.position.y = 0.09 - Math.max(0, Math.sin(t * 5)) * 0.04;
      }
      const remain = Math.max(0, 15 - el);
      const sec = Math.ceil(remain * 4) / 4;
      if (sec !== lastSec) {
        lastSec = sec;
        const x = rc.getContext("2d");
        x.clearRect(0, 0, 128, 128);
        x.lineWidth = 12;
        x.strokeStyle = "rgba(15,23,42,0.75)";
        x.beginPath();
        x.arc(64, 64, 50, 0, Math.PI * 2);
        x.stroke();
        x.strokeStyle = remain > 5 ? "#facc15" : "#ef4444";
        x.beginPath();
        x.arc(64, 64, 50, -Math.PI / 2, -Math.PI / 2 + (remain / 15) * Math.PI * 2);
        x.stroke();
        x.fillStyle = "#fff";
        x.font = "900 40px system-ui, sans-serif";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.fillText(String(Math.ceil(remain)), 64, 66);
        rtex.needsUpdate = true;
      }
      ringSprite.visible = remain > 0;
    };
    actor.sfx = () => this.audio && this.audio.crowCaw();
  }

  /* ---------------- Mantis + ladybug patrol ---------------- */
  _build_mantis(ev, actor, bag, group) {
    const wingId = Math.max(1, Number(ev.wingId) || 1);
    const green = bag.m(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.5 }));
    const mantis = new THREE.Group();
    const thorax = new THREE.Mesh(bag.g(new THREE.CapsuleGeometry(0.03, 0.3, 3, 6)), green);
    thorax.rotation.x = -1.0;
    thorax.position.set(0, 0.3, 0.05);
    const abdomen = new THREE.Mesh(bag.g(new THREE.CapsuleGeometry(0.05, 0.25, 3, 8)), green);
    abdomen.rotation.x = Math.PI / 2;
    abdomen.position.set(0, 0.18, -0.18);
    const head = new THREE.Mesh(bag.g(new THREE.ConeGeometry(0.06, 0.08, 3).rotateX(Math.PI)), green);
    head.position.set(0, 0.46, 0.15);
    const legG = bag.g(new THREE.CylinderGeometry(0.008, 0.008, 0.25, 4));
    const arms = [];
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(bag.g(new THREE.CapsuleGeometry(0.014, 0.14, 3, 4)), green);
      arm.position.set(s * 0.04, 0.36, 0.2);
      arm.rotation.x = 0.8;
      mantis.add(arm);
      arms.push(arm);
      for (let i = 0; i < 2; i += 1) {
        const leg = new THREE.Mesh(legG, green);
        leg.position.set(s * 0.1, 0.1, -0.05 - i * 0.15);
        leg.rotation.z = s * 0.9;
        mantis.add(leg);
      }
    }
    mantis.add(thorax, abdomen, head);
    mantis.scale.setScalar(1.5);
    group.add(mantis);
    this._hitSphere(bag, mantis, 0.5);
    // Ladybugs crawling along the benches
    const lbTex = (() => {
      const c = makeCanvas(64, 64);
      const x = c.getContext("2d");
      x.fillStyle = "#dc2626";
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = "#111";
      x.fillRect(31, 0, 2, 64);
      for (const [px, py] of [[16, 20], [46, 22], [20, 44], [44, 46], [32, 8]]) {
        x.beginPath();
        x.arc(px, py, 6, 0, Math.PI * 2);
        x.fill();
      }
      const t = bag.t(new THREE.CanvasTexture(c));
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const lbGeo = bag.g(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2));
    const lbMat = bag.m(new THREE.MeshStandardMaterial({ map: lbTex, roughness: 0.25, metalness: 0.1 }));
    const bugs = [];
    for (let i = 0; i < 4; i += 1) {
      const lb = new THREE.Mesh(lbGeo, lbMat);
      lb.userData.side = i % 2 ? 1 : -1;
      lb.userData.off = i * 5;
      group.add(lb);
      bugs.push(lb);
    }
    const baseY = { 1: 0.82, 2: 0.72, 3: 0.88, 4: 0.52 }[wingId] || 0.8;
    actor.update = (dt, t, near) => {
      const along = 21 + Math.sin(t * 0.15) * 9;
      const p = this.world.wingPoint(wingId, Math.sin(t * 0.4) * 0.6, along, 0);
      const ahead = this.world.wingPoint(wingId, Math.sin((t + 0.1) * 0.4) * 0.6, 21 + Math.sin((t + 0.1) * 0.15) * 9, 0);
      mantis.position.copy(p);
      mantis.lookAt(ahead.x, 0, ahead.z);
      if (near) arms.forEach((a, i) => (a.rotation.x = 0.8 + Math.sin(t * 3 + i) * 0.2));
      bugs.forEach((lb) => {
        const al = 12 + ((t * 0.5 + lb.userData.off) % 18);
        const q = this.world.wingPoint(wingId, lb.userData.side * 2.55, al, baseY);
        lb.position.copy(q);
        lb.rotation.y = t;
      });
      actor.focus = p;
    };
  }

  /* ---------------- Fungal blight ---------------- */
  _build_blight(ev, actor, bag, group) {
    const plot = this._targetPlot(ev);
    const base = this.world.getPlotWorldPosition(plot);
    const N = 70;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const seeds = [];
    for (let i = 0; i < N; i += 1) {
      seeds.push({ a: Math.random() * 6.28, r: 0.1 + Math.random() * 0.45, h: Math.random(), s: 0.3 + Math.random() * 0.6 });
      const c = new THREE.Color(Math.random() < 0.5 ? 0xb08b4f : 0x8a8f99);
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = bag.g(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, bag.m(new THREE.PointsMaterial({ map: dotTex(), size: 0.16, vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false })));
    pts.frustumCulled = false;
    group.add(pts);
    const hit = new THREE.Mesh(bag.g(new THREE.CylinderGeometry(0.65, 0.65, 1.6, 8)), bag.m(new THREE.MeshBasicMaterial({ visible: false })));
    hit.position.set(base.x, base.y + 0.8, base.z);
    group.add(hit);
    const L = this.world.eventLight;
    L.color.set(0xd29b4a);
    L.position.set(base.x, base.y + 1.2, base.z);
    actor.focus = base.clone().add(new THREE.Vector3(0, 0.6, 0));
    actor.update = (dt, t) => {
      for (let i = 0; i < N; i += 1) {
        const s = seeds[i];
        const a = s.a + t * s.s;
        const h = (s.h + t * 0.08 * s.s) % 1;
        pos[i * 3] = base.x + Math.cos(a) * s.r * (0.6 + h);
        pos[i * 3 + 1] = base.y + 0.3 + h * 1.3;
        pos[i * 3 + 2] = base.z + Math.sin(a) * s.r * (0.6 + h);
      }
      geo.attributes.position.needsUpdate = true;
      L.intensity = 1.6 + Math.sin(t * 2) * 0.5;
    };
    actor.sfx = () => this.audio && this.audio.pestRustle();
  }

  /* ---------------- Rainbow sun-shower ---------------- */
  _build_rainbow(ev, actor, bag, group) {
    const wingId = Math.max(1, Number(ev.wingId) || 1);
    const c = this.world.wingPoint(wingId, 0, 21, 0);
    const yaw = { 1: Math.PI, 2: Math.PI / 2, 3: 0, 4: -Math.PI / 2 }[wingId];
    const arcMat = bag.m(new THREE.MeshBasicMaterial({ map: rainbowTexture(bag), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const arc = new THREE.Mesh(bag.g(new THREE.TorusGeometry(3.6, 0.35, 8, 48, Math.PI)), arcMat);
    arc.position.set(c.x, 1.2, c.z);
    arc.rotation.y = yaw + Math.PI / 2;
    group.add(arc);
    // Sun-shower streaks
    const N = 220;
    const pos = new Float32Array(N * 6);
    const drops = [];
    for (let i = 0; i < N; i += 1) drops.push({ lat: (Math.random() - 0.5) * 9, along: 9 + Math.random() * 24, y: Math.random() * 7, v: 5 + Math.random() * 3 });
    const geo = bag.g(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(geo, bag.m(new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45 })));
    lines.frustumCulled = false;
    group.add(lines);
    this._hitSphere(bag, arc, 1.2);
    actor.focus = new THREE.Vector3(c.x, 2.5, c.z);
    actor.update = (dt, t) => {
      arcMat.opacity = Math.min(0.55, arcMat.opacity + dt * 0.2);
      for (let i = 0; i < N; i += 1) {
        const d = drops[i];
        d.y -= d.v * dt;
        if (d.y < 0) d.y = 7;
        const p = this.world.wingPoint(wingId, d.lat, d.along, d.y);
        pos.set([p.x, p.y, p.z, p.x, p.y + 0.3, p.z], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
    };
  }

  /* ---------------- Firefly swarm ---------------- */
  _build_fireflies(ev, actor, bag, group) {
    const N = 70;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const seeds = [];
    for (let i = 0; i < N; i += 1) seeds.push({ plot: 36 + (i % 12), a: Math.random() * 6.28, r: 0.4 + Math.random() * 0.5, h: 0.4 + Math.random() * 1.2, s: 0.5 + Math.random(), blink: Math.random() * 6.28 });
    const geo = bag.g(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, bag.m(new THREE.PointsMaterial({ map: dotTex(), size: 0.2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    pts.frustumCulled = false;
    group.add(pts);
    const anchors = [];
    for (let p = 36; p < 48; p += 1) anchors.push(this.world.getPlotWorldPosition(p));
    const L = this.world.eventLight;
    L.color.set(0xd9f99d);
    const center = this.world.wingPoint(4, 0, 21, 1.6);
    const hit = new THREE.Mesh(bag.g(new THREE.SphereGeometry(1.6, 8, 6)), bag.m(new THREE.MeshBasicMaterial({ visible: false })));
    group.add(hit);
    actor.focus = center;
    let chimed = 0;
    actor.update = (dt, t) => {
      for (let i = 0; i < N; i += 1) {
        const s = seeds[i];
        const b = anchors[s.plot - 36];
        const a = s.a + t * s.s;
        pos[i * 3] = b.x + Math.cos(a) * s.r;
        pos[i * 3 + 1] = b.y + s.h + Math.sin(t * 1.7 + s.blink) * 0.15;
        pos[i * 3 + 2] = b.z + Math.sin(a) * s.r;
        const k = Math.max(0, Math.sin(t * 2.5 + s.blink)) ** 3;
        col[i * 3] = 0.75 * k + 0.05;
        col[i * 3 + 1] = 1.0 * k + 0.08;
        col[i * 3 + 2] = 0.3 * k;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      const wander = Math.floor(t / 4) % 12;
      const target = anchors[wander];
      L.position.lerp(new THREE.Vector3(target.x, target.y + 1.2, target.z), Math.min(1, dt));
      L.intensity = 2.2;
      hit.position.copy(L.position);
      chimed += dt;
    };
    actor.sfx = () => this.audio && this.audio.fireflyArpeggio();
  }

  /* ---------------- Clockwork botanist drone ---------------- */
  _build_drone(ev, actor, bag, group) {
    const brass = bag.m(new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.95, roughness: 0.28 }));
    const glass = bag.m(new THREE.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.4, roughness: 0.05, metalness: 0.2 }));
    const drone = new THREE.Group();
    const body = new THREE.Mesh(bag.g(new THREE.SphereGeometry(0.28, 16, 12)), brass);
    body.scale.y = 0.7;
    const dome = new THREE.Mesh(bag.g(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), glass);
    dome.position.y = 0.12;
    const gear = new THREE.Mesh(bag.g(new THREE.TorusGeometry(0.32, 0.03, 4, 12)), brass);
    gear.rotation.x = Math.PI / 2;
    const eye = new THREE.Mesh(bag.g(new THREE.SphereGeometry(0.06, 10, 8)), bag.m(new THREE.MeshBasicMaterial({ color: 0x67e8f9 })));
    eye.position.set(0, 0, 0.26);
    drone.add(body, dome, gear, eye);
    const rotors = [];
    const bladeG = bag.g(new THREE.BoxGeometry(0.5, 0.01, 0.05));
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(bag.g(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6).rotateZ(Math.PI / 2)), brass);
      arm.position.set(s * 0.38, 0.05, 0);
      const rotor = new THREE.Group();
      rotor.position.set(s * 0.55, 0.12, 0);
      rotor.add(new THREE.Mesh(bladeG, brass));
      drone.add(arm, rotor);
      rotors.push(rotor);
    }
    const packetMat = bag.m(new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xffb020, emissiveIntensity: 1.5, roughness: 0.3 }));
    const packet = new THREE.Mesh(bag.g(new THREE.BoxGeometry(0.22, 0.28, 0.05)), packetMat);
    packet.position.y = -0.35;
    drone.add(packet);
    const halo = new THREE.Sprite(bag.m(new THREE.SpriteMaterial({ map: dotTex(), color: 0xffd36b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    halo.scale.set(1.1, 1.1, 1);
    packet.add(halo);
    group.add(drone);
    this._hitSphere(bag, drone, 0.7);
    const L = this.world.eventLight;
    L.color.set(0xffd36b);
    let dropped = false;
    let age = 0;
    const dropAt = new THREE.Vector3();
    actor.update = (dt, t, near) => {
      age += dt;
      const a = t * 0.25;
      drone.position.set(Math.sin(a) * 4.2, 3.2 + Math.sin(t * 1.4) * 0.25, Math.cos(a) * 4.2);
      drone.rotation.y = a + Math.PI / 2;
      gear.rotation.z += dt * 2;
      if (near) rotors.forEach((r) => (r.rotation.y += dt * 30));
      if (!dropped && age > 4) {
        dropped = true;
        drone.remove(packet);
        group.add(packet);
        dropAt.set(drone.position.x * 0.7, 0, drone.position.z * 0.7);
        packet.position.copy(drone.position);
        packet.userData.vy = 0;
      }
      if (dropped) {
        if (packet.position.y > 0.35) {
          packet.userData.vy -= 9 * dt;
          packet.position.y = Math.max(0.35, packet.position.y + packet.userData.vy * dt);
          packet.position.x += (dropAt.x - packet.position.x) * Math.min(1, dt * 2);
          packet.position.z += (dropAt.z - packet.position.z) * Math.min(1, dt * 2);
        } else {
          packet.position.y = 0.35 + Math.sin(t * 2.5) * 0.08;
        }
        packet.rotation.y += dt * 1.5;
        L.position.copy(packet.position).add(new THREE.Vector3(0, 0.4, 0));
        actor.focus = packet.position;
      } else {
        L.position.copy(drone.position);
        actor.focus = drone.position;
      }
      L.intensity = 3;
    };
    // Packet stays tappable after the drop (it is a child of the event group)
  }

  /* ---------------- Per-frame ---------------- */
  _update(dt, t) {
    const a = this.actor;
    if (!a) return;
    const focus = a.focus || this.world.camera.position;
    const d = this._camDist(focus);
    const near = d < 22;
    // Throttle distant creature animation to every 3rd frame
    if (!near && this.world.frame % 3 !== 0) return;
    try {
      a.update(near ? dt : dt * 3, t, near);
    } catch (_) {}
    if (a.sfx && this.audio) {
      this.sfxTimer -= dt;
      if (this.sfxTimer <= 0) {
        this.sfxTimer = 4 + Math.random() * 4;
        if (d < 12) a.sfx();
      }
    }
  }

  dispose() {
    this.clear();
    this.world.removeUpdater(this._upd);
  }
}
