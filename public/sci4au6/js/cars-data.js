/**
 * AQUA-LINE SUNSET '88 — 1980s Supercar Garage & Rear-View Procedural Renderer
 * 8 iconic 1980s supercars with unique bodywork, spoilers, taillight animations,
 * exhaust flame palettes, Japanese retro plates, and Web Audio engine profiles.
 */

window.AquaLine = window.AquaLine || {};

(function (NS) {
  "use strict";

  const CARS = [
    {
      id: "countach",
      year: "1984",
      name: "Countach LP500S",
      jpTag: "ランボルギーニ・カウンタック",
      subtitle: "White / Giant Rear Wing",
      badge: "V12 WEDGE",
      plate: "品川 33 す 84-12",
      bodyColor: "#f4f6fb",
      bodyShade: "#c7d0e2",
      bodyDeep: "#8a96b2",
      accentColor: "#ff3366",
      flameOuter: "#00f0ff",
      flameInner: "#ffffff",
      engineType: "v12",
      engineBaseHz: 96,
      stats: { speed: 96, style: 100, synth: 94 },
      quip: "巨型尾翼與楔形車身，1980年代超跑海報之王！"
    },
    {
      id: "testarossa",
      year: "1987",
      name: "Testarossa",
      jpTag: "フェラーリ・テスタロッサ",
      subtitle: "Rosso Red / Wide Side-Strake Rear",
      badge: "OUTRUN ICON",
      plate: "港区 33 て 87-01",
      bodyColor: "#e6192e",
      bodyShade: "#a30d1e",
      bodyDeep: "#5e0510",
      accentColor: "#ffbe0b",
      flameOuter: "#ff6b00",
      flameInner: "#fff3b0",
      engineType: "flat12",
      engineBaseHz: 92,
      stats: { speed: 95, style: 99, synth: 100 },
      quip: "招牌側鰓與超寬車尾，最純正的 OutRun 夕陽傳奇！"
    },
    {
      id: "ae86",
      year: "1986",
      name: "AE86 Sprinter Trueno",
      jpTag: "スプリンタートレノ AE86",
      subtitle: "Panda Two-Tone / Pop-up Headlights",
      badge: "DRIFT LEGEND",
      plate: "群馬 55 と 13-95",
      bodyColor: "#f3f5f8",
      bodyShade: "#cfd6e0",
      bodyDeep: "#1b1f29",
      accentColor: "#ff5400",
      flameOuter: "#ff9f1c",
      flameInner: "#ffffff",
      engineType: "inline4",
      engineBaseHz: 112,
      stats: { speed: 88, style: 95, synth: 96 },
      quip: "經典黑白熊貓雙色塗裝，高轉速 4A-GE 灣岸飄移魂！"
    },
    {
      id: "gtr32",
      year: "1989",
      name: "Skyline GT-R (R32)",
      jpTag: "スカイライン GT-R R32",
      subtitle: "Gunmetal / Quad-Ring Taillights",
      badge: "GODZILLA RB26",
      plate: "横浜 33 に 32-89",
      bodyColor: "#5c6778",
      bodyShade: "#3d4655",
      bodyDeep: "#222833",
      accentColor: "#ff1e42",
      flameOuter: "#ff2e97",
      flameInner: "#9efeff",
      engineType: "rb26",
      engineBaseHz: 84,
      stats: { speed: 97, style: 96, synth: 95 },
      quip: "槍灰色戰神與四圓環尾燈，首都高灣岸線的不敗傳說！"
    },
    {
      id: "f40",
      year: "1987",
      name: "Ferrari F40",
      jpTag: "フェラーリ F40",
      subtitle: "Neon Red / Twin-Turbo Center Exhaust",
      badge: "TWIN TURBO",
      plate: "渋谷 33 ふ 40-87",
      bodyColor: "#ff1f3d",
      bodyShade: "#b80d25",
      bodyDeep: "#630512",
      accentColor: "#ffd166",
      flameOuter: "#ff2e97",
      flameInner: "#fff4c2",
      engineType: "v8tt",
      engineBaseHz: 88,
      stats: { speed: 100, style: 98, synth: 97 },
      quip: "中置三出排氣管與雙渦輪增壓，暴力美學的極致巔峰！"
    },
    {
      id: "delorean",
      year: "1981",
      name: "DeLorean DMC-12",
      jpTag: "デロリアン DMC-12",
      subtitle: "Brushed Chrome / Blue Time-Trail Flames",
      badge: "FLUX 88 MPH",
      plate: "未来 88 お 19-85",
      bodyColor: "#cfd8e3",
      bodyShade: "#8f9db0",
      bodyDeep: "#4d596b",
      accentColor: "#00f0ff",
      flameOuter: "#00b4ff",
      flameInner: "#e0fbff",
      engineType: "flux",
      engineBaseHz: 78,
      stats: { speed: 94, style: 100, synth: 100 },
      quip: "拉絲不鏽鋼車身與藍色時光火焰，加速至 88 英里穿越未來！"
    },
    {
      id: "porsche930",
      year: "1988",
      name: "Porsche 930 Turbo",
      jpTag: "ポルシェ 930 ターボ",
      subtitle: "Midnight Black / Whale-Tail Spoiler",
      badge: "BLACKBIRD",
      plate: "東京 33 ほ 93-00",
      bodyColor: "#1d2230",
      bodyShade: "#10131c",
      bodyDeep: "#07090f",
      accentColor: "#ff204e",
      flameOuter: "#ff4d6d",
      flameInner: "#ffe66d",
      engineType: "flat6",
      engineBaseHz: 80,
      stats: { speed: 96, style: 97, synth: 95 },
      quip: "午夜黑鯨魚尾翼與貫穿式紅燈條，暗夜東京灣的極速黑鳥！"
    },
    {
      id: "rx7fc",
      year: "1989",
      name: "RX-7 FC3S",
      jpTag: "サバンナ RX-7 FC3S",
      subtitle: "City-Pop Yellow / Rotary Screamer",
      badge: "13B ROTARY",
      plate: "赤城 55 ま 07-89",
      bodyColor: "#ffd426",
      bodyShade: "#d49a00",
      bodyDeep: "#7d5300",
      accentColor: "#00f5d4",
      flameOuter: "#00f5d4",
      flameInner: "#fff8a6",
      engineType: "rotary",
      engineBaseHz: 118,
      stats: { speed: 92, style: 96, synth: 98 },
      quip: "City Pop 鮮黃車身與高鳴轉子引擎，點亮夕陽下的アクアライン！"
    }
  ];

  function getCarById(id) {
    return CARS.find(function (c) { return c.id === id; }) || CARS[0];
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  /**
   * Draws an exhaust flame plume (used during nitro boost, gear shifts, and showroom revving).
   */
  function drawExhaustFlame(ctx, x, y, intensity, outerColor, innerColor, time, isFlux) {
    if (intensity <= 0.04) return;
    const flicker = 0.84 + Math.sin(time * 52 + x * 0.4) * 0.16;
    const len = (18 + intensity * 44) * flicker;
    const rad = (5 + intensity * 8.5) * flicker;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Ambient exhaust glow halo
    const halo = ctx.createRadialGradient(x, y + 4, 1, x, y + 8, rad * 3.1);
    halo.addColorStop(0, innerColor);
    halo.addColorStop(0.4, outerColor);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y + 6, rad * 3.1, 0, Math.PI * 2);
    ctx.fill();

    // Outer jet flame cone
    const grad = ctx.createLinearGradient(x, y, x, y + len);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.38, outerColor);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - rad, y);
    ctx.quadraticCurveTo(x - rad * 0.45, y + len * 0.72, x, y + len);
    ctx.quadraticCurveTo(x + rad * 0.45, y + len * 0.72, x + rad, y);
    ctx.closePath();
    ctx.fill();

    // Core hot needle
    ctx.fillStyle = innerColor;
    ctx.beginPath();
    ctx.moveTo(x - rad * 0.45, y);
    ctx.lineTo(x, y + len * 0.56);
    ctx.lineTo(x + rad * 0.45, y);
    ctx.closePath();
    ctx.fill();

    // DeLorean special electric time-trail sparks
    if (isFlux && intensity > 0.3) {
      ctx.strokeStyle = "#a8f9ff";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const ang = (time * 18 + i * 2.1) % (Math.PI * 2);
        const sx = x + Math.cos(ang) * rad * 1.4;
        const sy = y + 6 + Math.abs(Math.sin(ang)) * len * 0.75;
        ctx.beginPath();
        ctx.moveTo(x, y + 2);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Draws a Japanese retro license plate cleanly centered on the rear bumper.
   */
  function drawLicensePlate(ctx, text, y, scaleX) {
    const pw = 30 * (scaleX || 1);
    const ph = 13;
    ctx.save();
    roundedRectPath(ctx, -pw / 2, y - ph / 2, pw, ph, 2);
    ctx.fillStyle = "#f2f6ee";
    ctx.fill();
    ctx.strokeStyle = "#2b4d38";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Top tiny kanji/region line & bottom digits
    ctx.fillStyle = "#165c36";
    ctx.font = "bold 5px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const parts = text.split(" ");
    ctx.fillText(parts.slice(0, 2).join(" "), 0, y - 3);
    ctx.font = "bold 6.5px monospace";
    ctx.fillText(parts.slice(2).join(" "), 0, y + 3);
    ctx.restore();
  }

  /**
   * Draws wide 80s rear tires with animated tread lines & wheel well shadows.
   */
  function drawTires(ctx, halfTrack, tireW, tireH, baseY, time, speedNorm) {
    const treadPhase = (time * (8 + speedNorm * 36)) % 1;
    [-1, 1].forEach(function (side) {
      const tx = side * halfTrack - (side < 0 ? tireW : 0);
      const ty = baseY - tireH;
      roundedRectPath(ctx, tx, ty, tireW, tireH, 5);
      ctx.fillStyle = "#11131a";
      ctx.fill();

      // Subtle tire rubber sheen
      const g = ctx.createLinearGradient(tx, ty, tx + tireW, ty);
      g.addColorStop(0, "rgba(255,255,255,0.03)");
      g.addColorStop(0.5, "rgba(255,255,255,0.12)");
      g.addColorStop(1, "rgba(0,0,0,0.25)");
      ctx.fillStyle = g;
      ctx.fill();

      // Rolling tread ribs
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        const yPos = ty + ((i / 4 + treadPhase * 0.25) % 1) * tireH;
        ctx.beginPath();
        ctx.moveTo(tx + 3, yPos);
        ctx.lineTo(tx + tireW - 3, yPos);
        ctx.stroke();
      }
    });
  }

  /**
   * Main rear-view supercar procedural drawing function.
   * Origin (0,0) is bottom-center of the tires on the road surface.
   * Natural width ~190px, height ~90px before `scale`.
   *
   * opts: {
   *   scale: number,
   *   steer: number (-1..1, negative = left, positive = right),
   *   nitro: number (0..1),
   *   braking: boolean,
   *   time: number,
   *   speedNorm: number (0..1),
   *   spinAngle: number (radians, used during 360 crash spin-out),
   *   bounceY: number (px offset),
   *   underglowColor: string | null,
   *   showroom: boolean
   * }
   */
  function drawCar(ctx, car, cx, cy, opts) {
    const o = opts || {};
    const scale = o.scale != null ? o.scale : 1;
    const steer = o.steer || 0;
    const nitro = o.nitro || 0;
    const braking = !!o.braking;
    const time = o.time || 0;
    const speedNorm = o.speedNorm != null ? o.speedNorm : 0.6;
    const spinAngle = o.spinAngle || 0;
    const bounceY = o.bounceY || 0;
    const suspension = Math.sin(time * (14 + speedNorm * 22)) * (o.showroom ? 0.6 : 1.3 + nitro * 1.4);

    ctx.save();
    ctx.translate(cx, cy + bounceY);
    ctx.scale(scale, scale);

    // Contact shadow on asphalt (doesn't rotate vertically when spinning)
    ctx.save();
    const shadowW = 98 + Math.abs(steer) * 8;
    const shadGrad = ctx.createRadialGradient(0, -2, 12, 0, -2, shadowW);
    shadGrad.addColorStop(0, "rgba(2, 4, 14, 0.85)");
    shadGrad.addColorStop(0.7, "rgba(2, 4, 14, 0.45)");
    shadGrad.addColorStop(1, "rgba(2, 4, 14, 0)");
    ctx.fillStyle = shadGrad;
    ctx.beginPath();
    ctx.ellipse(0, -2, shadowW, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Neon / Tunnel / Nitro underglow reflection on road
    if (nitro > 0.08 || o.underglowColor || o.showroom) {
      const glowCol = nitro > 0.08 ? car.flameOuter : (o.underglowColor || car.accentColor);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = nitro > 0.08 ? 0.35 + nitro * 0.4 : (o.showroom ? 0.28 : 0.2);
      const ug = ctx.createRadialGradient(0, -3, 10, 0, -3, 94);
      ug.addColorStop(0, glowCol);
      ug.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = ug;
      ctx.beginPath();
      ctx.ellipse(0, -3, 94, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Apply 360° cartoon spin-out rotation & steering roll
    if (spinAngle !== 0) {
      ctx.translate(0, -40);
      ctx.rotate(spinAngle);
      ctx.translate(0, 40);
    }
    const bodyRoll = steer * 0.055;
    const shiftX = steer * 7;

    // Draw tires anchored slightly below chassis
    drawTires(ctx, 76, 26, 27, 0, time, speedNorm);

    // Chassis body group with suspension bounce & drift lean
    ctx.save();
    ctx.translate(shiftX, suspension);
    ctx.rotate(bodyRoll);

    // Subtle sunset rim light tint for metallic reflections
    const rimHighlight = o.showroom ? "rgba(255, 210, 170, 0.45)" : "rgba(255, 190, 150, 0.38)";
    const tailGlowBoost = braking ? 1.45 : (0.95 + nitro * 0.35 + Math.sin(time * 9) * 0.05);
    const turnSignalLeft = steer < -0.25 && Math.floor(time * 10) % 2 === 0;
    const turnSignalRight = steer > 0.25 && Math.floor(time * 10) % 2 === 0;

    // Delegate to car-specific custom illustrator
    switch (car.id) {
      case "countach":
        drawCountach(ctx, car, time, nitro, tailGlowBoost, turnSignalLeft, turnSignalRight, rimHighlight);
        break;
      case "testarossa":
        drawTestarossa(ctx, car, time, nitro, tailGlowBoost, turnSignalLeft, turnSignalRight, rimHighlight);
        break;
      case "ae86":
        drawAE86(ctx, car, time, nitro, tailGlowBoost, turnSignalLeft, turnSignalRight, rimHighlight);
        break;
      case "gtr32":
        drawGTR32(ctx, car, time, nitro, tailGlowBoost, turnSignalLeft, turnSignalRight, rimHighlight);
        break;
      case "f40":
        drawF40(ctx, car, time, nitro, tailGlowBoost, turnSignalLeft, turnSignalRight, rimHighlight);
        break;
      case "delorean":
        drawDeLorean(ctx, car, time, nitro, tailGlowBoost, turnSignalLeft, turnSignalRight, rimHighlight);
        break;
      case "porsche930":
        drawPorsche930(ctx, car, time, nitro, tailGlowBoost, turnSignalLeft, turnSignalRight, rimHighlight);
        break;
      case "rx7fc":
        drawRX7FC(ctx, car, time, nitro, tailGlowBoost, turnSignalLeft, turnSignalRight, rimHighlight);
        break;
      default:
        drawTestarossa(ctx, car, time, nitro, tailGlowBoost, turnSignalLeft, turnSignalRight, rimHighlight);
    }

    ctx.restore(); // end chassis
    ctx.restore(); // end root
  }

  function paintTaillightGlow(ctx, x, y, r, color, strength) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(0.85, 0.32 * strength);
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ===========================================================================
  // 1. 1984 Lamborghini Countach LP500S (Pearl White / Giant Rear Wing)
  // ===========================================================================
  function drawCountach(ctx, car, time, nitro, glow, sigL, sigR, rim) {
    // Wide low wedge lower body
    ctx.beginPath();
    ctx.moveTo(-84, -15);
    ctx.lineTo(-90, -40);
    ctx.lineTo(-76, -54);
    ctx.lineTo(76, -54);
    ctx.lineTo(90, -40);
    ctx.lineTo(84, -15);
    ctx.closePath();
    const bg = ctx.createLinearGradient(0, -56, 0, -15);
    bg.addColorStop(0, car.bodyColor);
    bg.addColorStop(0.55, car.bodyShade);
    bg.addColorStop(1, car.bodyDeep);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Matte black rear valance & quad exhausts
    roundedRectPath(ctx, -78, -26, 156, 13, 3);
    ctx.fillStyle = "#171a24";
    ctx.fill();

    // Quad exhaust tips
    [-58, -46, 46, 58].forEach(function (ex) {
      ctx.fillStyle = "#8d99ae";
      ctx.beginPath();
      ctx.arc(ex, -19, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0b0d14";
      ctx.beginPath();
      ctx.arc(ex, -19, 2.7, 0, Math.PI * 2);
      ctx.fill();
      drawExhaustFlame(ctx, ex, -17, nitro, car.flameOuter, car.flameInner, time, false);
    });

    // Cabin greenhouse & louvered engine deck
    ctx.beginPath();
    ctx.moveTo(-62, -54);
    ctx.lineTo(-46, -73);
    ctx.lineTo(46, -73);
    ctx.lineTo(62, -54);
    ctx.closePath();
    ctx.fillStyle = "#191e2e";
    ctx.fill();

    // Slatted rear engine deck ribs
    ctx.strokeStyle = "#dce3f2";
    ctx.lineWidth = 2;
    for (let y = -68; y <= -57; y += 3.6) {
      ctx.beginPath();
      ctx.moveTo(-42, y);
      ctx.lineTo(42, y);
      ctx.stroke();
    }

    // Angular black tail fascia
    ctx.beginPath();
    ctx.moveTo(-82, -31);
    ctx.lineTo(-85, -47);
    ctx.lineTo(85, -47);
    ctx.lineTo(82, -31);
    ctx.closePath();
    ctx.fillStyle = "#12151f";
    ctx.fill();

    // Countach iconic angled trapezoid taillights
    [-1, 1].forEach(function (side) {
      const isSig = (side < 0 && sigL) || (side > 0 && sigR);
      ctx.fillStyle = isSig ? "#ffbe0b" : "#ff1e42";
      ctx.beginPath();
      ctx.moveTo(side * 44, -44);
      ctx.lineTo(side * 78, -44);
      ctx.lineTo(side * 74, -34);
      ctx.lineTo(side * 48, -34);
      ctx.closePath();
      ctx.fill();

      // Inner amber signal strip
      ctx.fillStyle = isSig ? "#fff3b0" : "#ff8800";
      ctx.fillRect(side > 0 ? 64 : -75, -43, 11, 5);
      paintTaillightGlow(ctx, side * 62, -39, 26, "#ff1e42", glow);
    });

    // Giant iconic Countach Delta Rear Wing + twin pillars
    ctx.fillStyle = "#d9e1f2";
    ctx.fillRect(-52, -74, 8, 22);
    ctx.fillRect(44, -74, 8, 22);
    // Wing endplates
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-86, -80);
    ctx.lineTo(-82, -67);
    ctx.lineTo(-76, -67);
    ctx.lineTo(-78, -80);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(86, -80);
    ctx.lineTo(82, -67);
    ctx.lineTo(76, -67);
    ctx.lineTo(78, -80);
    ctx.closePath();
    ctx.fill();
    // Main V-wing blade
    ctx.beginPath();
    ctx.moveTo(-85, -78);
    ctx.lineTo(0, -83);
    ctx.lineTo(85, -78);
    ctx.lineTo(83, -72);
    ctx.lineTo(0, -76);
    ctx.lineTo(-83, -72);
    ctx.closePath();
    const wg = ctx.createLinearGradient(0, -83, 0, -72);
    wg.addColorStop(0, "#ffffff");
    wg.addColorStop(1, "#b8c4db");
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    drawLicensePlate(ctx, car.plate, -38, 1);
  }

  // ===========================================================================
  // 2. 1987 Ferrari Testarossa (Rosso Red / Wide Side-Strake Rear)
  // ===========================================================================
  function drawTestarossa(ctx, car, time, nitro, glow, sigL, sigR, rim) {
    // Ultra-wide sculpted Testarossa haunches
    ctx.beginPath();
    ctx.moveTo(-88, -14);
    ctx.lineTo(-96, -34);
    ctx.lineTo(-90, -52);
    ctx.lineTo(-68, -56);
    ctx.lineTo(68, -56);
    ctx.lineTo(90, -52);
    ctx.lineTo(96, -34);
    ctx.lineTo(88, -14);
    ctx.closePath();
    const bg = ctx.createLinearGradient(0, -58, 0, -14);
    bg.addColorStop(0, "#ff3b4f");
    bg.addColorStop(0.45, car.bodyColor);
    bg.addColorStop(1, car.bodyDeep);
    ctx.fillStyle = bg;
    ctx.fill();

    // Iconic side-strake cheese-grater air channels wrapping into rear flares
    ctx.strokeStyle = "#2b050b";
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const sy = -46 + i * 5.2;
      ctx.beginPath();
      ctx.moveTo(-95, sy);
      ctx.lineTo(-82, sy + 1);
      ctx.moveTo(95, sy);
      ctx.lineTo(82, sy + 1);
      ctx.stroke();
    }

    // Sloped greenhouse + iconic twin flying buttresses
    ctx.beginPath();
    ctx.moveTo(-64, -55);
    ctx.lineTo(-44, -74);
    ctx.lineTo(44, -74);
    ctx.lineTo(64, -55);
    ctx.closePath();
    ctx.fillStyle = "#161926";
    ctx.fill();

    // Red buttress ribs + rear louvered deck
    ctx.fillStyle = car.bodyColor;
    ctx.beginPath();
    ctx.moveTo(-66, -55);
    ctx.lineTo(-47, -74);
    ctx.lineTo(-37, -74);
    ctx.lineTo(-50, -55);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(66, -55);
    ctx.lineTo(47, -74);
    ctx.lineTo(37, -74);
    ctx.lineTo(50, -55);
    ctx.closePath();
    ctx.fill();

    // Sunset reflection on roof
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-40, -73);
    ctx.lineTo(40, -73);
    ctx.stroke();

    // Full-width black louvered rear taillight grille (Testarossa signature!)
    roundedRectPath(ctx, -84, -48, 168, 18, 2);
    ctx.fillStyle = "#141117";
    ctx.fill();

    // Glowing taillights peeking behind black slats
    [-1, 1].forEach(function (side) {
      const isSig = (side < 0 && sigL) || (side > 0 && sigR);
      ctx.fillStyle = isSig ? "#ffd166" : "#ff1a35";
      ctx.fillRect(side > 0 ? 46 : -80, -45, 34, 12);
      ctx.fillStyle = "#ff9f1c";
      ctx.fillRect(side > 0 ? 72 : -80, -45, 8, 12);
      paintTaillightGlow(ctx, side * 64, -39, 28, "#ff1e3b", glow);
    });

    // Horizontal black louver slats over the entire rear grille
    ctx.strokeStyle = "#121015";
    ctx.lineWidth = 2.1;
    for (let ly = -46; ly <= -32; ly += 3.5) {
      ctx.beginPath();
      ctx.moveTo(-84, ly);
      ctx.lineTo(84, ly);
      ctx.stroke();
    }

    // Center Cavallino / silver emblem glint
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.arc(0, -39, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Lower diffuser & twin dual exhausts
    roundedRectPath(ctx, -80, -24, 160, 11, 2);
    ctx.fillStyle = "#1a141b";
    ctx.fill();
    [-60, -48, 48, 60].forEach(function (ex) {
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(ex, -18, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#090a10";
      ctx.beginPath();
      ctx.arc(ex, -18, 2.5, 0, Math.PI * 2);
      ctx.fill();
      drawExhaustFlame(ctx, ex, -16, nitro, car.flameOuter, car.flameInner, time, false);
    });

    drawLicensePlate(ctx, car.plate, -22, 0.95);
  }

  // ===========================================================================
  // 3. 1986 Toyota AE86 Sprinter Trueno (Panda Two-Tone)
  // ===========================================================================
  function drawAE86(ctx, car, time, nitro, glow, sigL, sigR, rim) {
    // Classic boxy 3-door hatchback silhouette
    // Lower black panda skirt & bumper
    roundedRectPath(ctx, -76, -34, 152, 20, 4);
    ctx.fillStyle = "#181c26";
    ctx.fill();

    // Upper white body
    ctx.beginPath();
    ctx.moveTo(-76, -33);
    ctx.lineTo(-74, -55);
    ctx.lineTo(74, -55);
    ctx.lineTo(76, -33);
    ctx.closePath();
    const wg = ctx.createLinearGradient(0, -56, 0, -33);
    wg.addColorStop(0, "#ffffff");
    wg.addColorStop(1, "#cfd7e3");
    ctx.fillStyle = wg;
    ctx.fill();

    // Tall bright hatchback glass cabin
    ctx.beginPath();
    ctx.moveTo(-66, -55);
    ctx.lineTo(-54, -81);
    ctx.lineTo(54, -81);
    ctx.lineTo(66, -55);
    ctx.closePath();
    ctx.fillStyle = "#edf2f7";
    ctx.fill();

    // Dark rear hatch glass with defroster lines
    ctx.beginPath();
    ctx.moveTo(-58, -57);
    ctx.lineTo(-48, -77);
    ctx.lineTo(48, -77);
    ctx.lineTo(58, -57);
    ctx.closePath();
    const glass = ctx.createLinearGradient(0, -77, 0, -57);
    glass.addColorStop(0, "#1d2a44");
    glass.addColorStop(0.5, "#33264d");
    glass.addColorStop(1, "#121826");
    ctx.fillStyle = glass;
    ctx.fill();

    // Rear window defroster lines & sunset reflection streak
    ctx.strokeStyle = "rgba(255, 196, 130, 0.28)";
    ctx.lineWidth = 1;
    for (let dy = -73; dy <= -61; dy += 4) {
      ctx.beginPath();
      ctx.moveTo(-45, dy);
      ctx.lineTo(45, dy);
      ctx.stroke();
    }

    // Subtle subtle black rear lip spoiler
    ctx.fillStyle = "#161a24";
    ctx.fillRect(-68, -56, 136, 4);

    // Panda side pinstripe
    ctx.fillStyle = "#181c26";
    ctx.fillRect(-75, -36, 150, 3);

    // Classic AE86 Sprinter Trueno black-bordered red/amber tail clusters
    roundedRectPath(ctx, -70, -51, 140, 14, 2);
    ctx.fillStyle = "#171922";
    ctx.fill();

    [-1, 1].forEach(function (side) {
      const isSig = (side < 0 && sigL) || (side > 0 && sigR);
      const sx = side > 0 ? 22 : -67;
      ctx.fillStyle = "#e6192e";
      ctx.fillRect(sx, -49, 45, 10);
      // Outer amber indicator block
      ctx.fillStyle = isSig ? "#fff3b0" : "#ff9900";
      ctx.fillRect(side > 0 ? 55 : -67, -49, 12, 10);
      // Crisp horizontal Trueno divider line
      ctx.fillStyle = "#14161e";
      ctx.fillRect(sx, -44.5, 45, 1.5);
      paintTaillightGlow(ctx, side * 46, -44, 25, "#ff2a3c", glow);
    });

    // Single left/right sport exhaust pipe (classic right-side single cannon on AE86!)
    ctx.fillStyle = "#d1d9e6";
    ctx.beginPath();
    ctx.arc(52, -16, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b0d14";
    ctx.beginPath();
    ctx.arc(52, -16, 3.2, 0, Math.PI * 2);
    ctx.fill();
    drawExhaustFlame(ctx, 52, -14, nitro, car.flameOuter, car.flameInner, time, false);

    // Roof rim light
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-50, -81);
    ctx.lineTo(50, -81);
    ctx.stroke();

    drawLicensePlate(ctx, car.plate, -27, 1);
  }

  // ===========================================================================
  // 4. 1989 Nissan Skyline GT-R (R32) (Gunmetal / Quad-Ring Taillights)
  // ===========================================================================
  function drawGTR32(ctx, car, time, nitro, glow, sigL, sigR, rim) {
    // Muscular boxy JDM sports coupe body
    ctx.beginPath();
    ctx.moveTo(-80, -14);
    ctx.lineTo(-83, -38);
    ctx.lineTo(-76, -56);
    ctx.lineTo(76, -56);
    ctx.lineTo(83, -38);
    ctx.lineTo(80, -14);
    ctx.closePath();
    const bg = ctx.createLinearGradient(0, -58, 0, -14);
    bg.addColorStop(0, "#7c889c");
    bg.addColorStop(0.5, car.bodyColor);
    bg.addColorStop(1, car.bodyDeep);
    ctx.fillStyle = bg;
    ctx.fill();

    // Greenhouse cabin
    ctx.beginPath();
    ctx.moveTo(-66, -56);
    ctx.lineTo(-50, -79);
    ctx.lineTo(50, -79);
    ctx.lineTo(66, -56);
    ctx.closePath();
    ctx.fillStyle = "#4d5768";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-58, -58);
    ctx.lineTo(-45, -75);
    ctx.lineTo(45, -75);
    ctx.lineTo(58, -58);
    ctx.closePath();
    ctx.fillStyle = "#161d2f";
    ctx.fill();

    // Sculpted R32 GT-R Rear Wing
    ctx.fillStyle = "#3a4352";
    ctx.fillRect(-68, -68, 7, 13);
    ctx.fillRect(61, -68, 7, 13);
    roundedRectPath(ctx, -74, -71, 148, 7, 3);
    const wg = ctx.createLinearGradient(0, -71, 0, -64);
    wg.addColorStop(0, "#9aa6ba");
    wg.addColorStop(1, "#384152");
    ctx.fillStyle = wg;
    ctx.fill();

    // Trunk recess dark panel
    roundedRectPath(ctx, -74, -50, 148, 17, 3);
    ctx.fillStyle = "#2b3240";
    ctx.fill();

    // SIGNATURE R32 QUAD-RING AFTERBURNER TAILLIGHTS!
    const ringPulse = 1 + Math.sin(time * 12) * 0.08 + nitro * 0.2;
    const rings = [
      { x: -58, r: 7.4, outer: true },
      { x: -39, r: 6.4, outer: false },
      { x: 39, r: 6.4, outer: false },
      { x: 58, r: 7.4, outer: true }
    ];
    rings.forEach(function (rg) {
      const isSig = (rg.x < 0 && sigL && rg.outer) || (rg.x > 0 && sigR && rg.outer);
      const col = isSig ? "#ffbe0b" : "#ff1438";
      // Dark housing
      ctx.fillStyle = "#12090e";
      ctx.beginPath();
      ctx.arc(rg.x, -41.5, rg.r + 1.5, 0, Math.PI * 2);
      ctx.fill();
      // Glowing outer ring
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.8 * ringPulse;
      ctx.beginPath();
      ctx.arc(rg.x, -41.5, rg.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      // Inner hot red core
      ctx.fillStyle = isSig ? "#fff5b8" : "#ff6b81";
      ctx.beginPath();
      ctx.arc(rg.x, -41.5, rg.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      paintTaillightGlow(ctx, rg.x, -41.5, 22, col, glow * 1.15);
    });

    // Tiny iconic red "GT-R" badge on right trunk lid
    ctx.fillStyle = "#ff2e4c";
    ctx.fillRect(58, -54, 9, 3.2);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(51, -54, 6.5, 3.2);

    // Big JDM Titanium Exhaust (left-side twin or single big cannon — iconic R32 right/left dual tips)
    [-54, -42].forEach(function (ex) {
      ctx.fillStyle = "#b8c5db";
      ctx.beginPath();
      ctx.arc(ex, -16, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#56ccf2"; // burnt titanium lip
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = "#0a0c12";
      ctx.beginPath();
      ctx.arc(ex, -16, 3.2, 0, Math.PI * 2);
      ctx.fill();
      drawExhaustFlame(ctx, ex, -14, nitro, car.flameOuter, car.flameInner, time, false);
    });

    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-46, -79);
    ctx.lineTo(46, -79);
    ctx.stroke();

    drawLicensePlate(ctx, car.plate, -27, 1);
  }

  // ===========================================================================
  // 5. 1987 Ferrari F40 (Neon Red / Twin-Turbo Center Triple Exhaust)
  // ===========================================================================
  function drawF40(ctx, car, time, nitro, glow, sigL, sigR, rim) {
    // Razor-sharp wide low race-bred body
    ctx.beginPath();
    ctx.moveTo(-88, -14);
    ctx.lineTo(-93, -38);
    ctx.lineTo(-85, -55);
    ctx.lineTo(85, -55);
    ctx.lineTo(93, -38);
    ctx.lineTo(88, -14);
    ctx.closePath();
    const bg = ctx.createLinearGradient(0, -56, 0, -14);
    bg.addColorStop(0, "#ff4d66");
    bg.addColorStop(0.45, car.bodyColor);
    bg.addColorStop(1, car.bodyDeep);
    ctx.fillStyle = bg;
    ctx.fill();

    // Tall integrated F40 wing pillars curving seamlessly out of rear fenders
    ctx.beginPath();
    ctx.moveTo(-86, -54);
    ctx.lineTo(-82, -82);
    ctx.lineTo(82, -82);
    ctx.lineTo(86, -54);
    ctx.lineTo(74, -54);
    ctx.lineTo(71, -74);
    ctx.lineTo(-71, -74);
    ctx.lineTo(-74, -54);
    ctx.closePath();
    ctx.fillStyle = car.bodyColor;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-81, -82);
    ctx.lineTo(81, -82);
    ctx.stroke();

    // Slotted Lexan engine cover revealing glowing twin-turbo V8 bay
    ctx.beginPath();
    ctx.moveTo(-54, -55);
    ctx.lineTo(-42, -73);
    ctx.lineTo(42, -73);
    ctx.lineTo(54, -55);
    ctx.closePath();
    ctx.fillStyle = "#1b141a";
    ctx.fill();
    // Subtle warm V8 turbo glow inside engine deck
    ctx.fillStyle = "rgba(255, 110, 40, " + (0.28 + nitro * 0.45) + ")";
    ctx.fillRect(-26, -68, 52, 10);
    ctx.strokeStyle = "#362a33";
    ctx.lineWidth = 2;
    for (let ly = -70; ly <= -58; ly += 4) {
      ctx.beginPath();
      ctx.moveTo(-40, ly);
      ctx.lineTo(40, ly);
      ctx.stroke();
    }

    // Iconic perforated black mesh rear grille
    roundedRectPath(ctx, -82, -49, 164, 17, 2);
    ctx.fillStyle = "#121015";
    ctx.fill();

    // 4 Round F40 Taillights
    [-66, -46, 46, 66].forEach(function (tx, idx) {
      const isOuter = idx === 0 || idx === 3;
      const isSig = (idx === 0 && sigL) || (idx === 3 && sigR);
      const col = isSig ? "#ffe66d" : (isOuter ? "#ff1f3d" : "#ff8800");
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(tx, -40.5, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(tx, -40.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      paintTaillightGlow(ctx, tx, -40.5, 21, col, glow);
    });

    // Lower diffuser & SIGNATURE F40 CENTER TRIPLE EXHAUST!
    roundedRectPath(ctx, -78, -24, 156, 11, 2);
    ctx.fillStyle = "#17141c";
    ctx.fill();
    [-11, 0, 11].forEach(function (ex, idx) {
      const r = idx === 1 ? 4.6 : 4.0;
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(ex, -17.5, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#090a10";
      ctx.beginPath();
      ctx.arc(ex, -17.5, r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      drawExhaustFlame(ctx, ex, -15, nitro, car.flameOuter, car.flameInner, time, false);
    });

    drawLicensePlate(ctx, car.plate, -40, 0.92);
  }

  // ===========================================================================
  // 6. 1981 DeLorean DMC-12 (Brushed Chrome / Blue Time-Trail Flames)
  // ===========================================================================
  function drawDeLorean(ctx, car, time, nitro, glow, sigL, sigR, rim) {
    // Crisp Giugiaro brushed stainless-steel wedge
    ctx.beginPath();
    ctx.moveTo(-82, -15);
    ctx.lineTo(-86, -42);
    ctx.lineTo(-76, -54);
    ctx.lineTo(76, -54);
    ctx.lineTo(86, -42);
    ctx.lineTo(82, -15);
    ctx.closePath();
    // Brushed metallic stainless chrome reflection gradient
    const metal = ctx.createLinearGradient(-86, -54, 86, -15);
    metal.addColorStop(0, "#8393a8");
    metal.addColorStop(0.22, "#eef4fc");
    metal.addColorStop(0.45, "#9aa8bc");
    metal.addColorStop(0.7, "#ffffff");
    metal.addColorStop(1, "#6f7f96");
    ctx.fillStyle = metal;
    ctx.fill();
    ctx.strokeStyle = "#e8f4ff";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Iconic stepped black rear window louvers
    ctx.beginPath();
    ctx.moveTo(-64, -54);
    ctx.lineTo(-48, -74);
    ctx.lineTo(48, -74);
    ctx.lineTo(64, -54);
    ctx.closePath();
    ctx.fillStyle = "#181d26";
    ctx.fill();

    ctx.strokeStyle = "#4b5568";
    ctx.lineWidth = 2.4;
    for (let ly = -71; ly <= -57; ly += 3.5) {
      const half = 44 + (ly + 71) * 1.05;
      ctx.beginPath();
      ctx.moveTo(-half, ly);
      ctx.lineTo(half, ly);
      ctx.stroke();
    }

    // Twin BTTF Flux Reactor Vents flanking the louvers!
    [-1, 1].forEach(function (side) {
      ctx.fillStyle = "#263042";
      ctx.beginPath();
      ctx.moveTo(side * 44, -54);
      ctx.lineTo(side * 68, -54);
      ctx.lineTo(side * 60, -70);
      ctx.lineTo(side * 42, -70);
      ctx.closePath();
      ctx.fill();

      // Glowing electric blue flux band!
      const fluxPulse = 0.6 + Math.sin(time * 16) * 0.25 + nitro * 0.4;
      ctx.strokeStyle = "rgba(0, 240, 255, " + Math.min(1, fluxPulse) + ")";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 47, -56);
      ctx.lineTo(side * 63, -56);
      ctx.stroke();
      paintTaillightGlow(ctx, side * 55, -60, 18 + nitro * 16, "#00f0ff", 0.65 + nitro * 1.1);
    });

    // Dark rear grille panel + segmented grid taillights
    roundedRectPath(ctx, -80, -48, 160, 18, 2);
    ctx.fillStyle = "#151922";
    ctx.fill();

    [-1, 1].forEach(function (side) {
      const isSig = (side < 0 && sigL) || (side > 0 && sigR);
      const baseX = side > 0 ? 28 : -76;
      // Red/amber grid blocks
      for (let gx = 0; gx < 4; gx++) {
        const bx = baseX + gx * 12;
        const isAmber = (side > 0 && gx === 3) || (side < 0 && gx === 0);
        ctx.fillStyle = (isAmber && isSig) ? "#ffffff" : (isAmber ? "#ff9f1c" : "#ff1e3b");
        ctx.fillRect(bx, -46, 10, 6);
        ctx.fillStyle = gx === 1 || gx === 2 ? "#e2e8f0" : "#ff1e3b";
        ctx.fillRect(bx, -38.5, 10, 6);
      }
      paintTaillightGlow(ctx, side * 54, -40, 24, "#ff2a4b", glow);
    });

    // Black rubber rear bumper + twin blue flux flame ports
    roundedRectPath(ctx, -82, -26, 164, 12, 3);
    ctx.fillStyle = "#1e2430";
    ctx.fill();
    [-54, 54].forEach(function (ex) {
      ctx.fillStyle = "#67e8f9";
      ctx.beginPath();
      ctx.arc(ex, -18, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0a1628";
      ctx.beginPath();
      ctx.arc(ex, -18, 3, 0, Math.PI * 2);
      ctx.fill();
      // Always emits subtle blue flux shimmer even at cruise, huge time-trail on nitro!
      drawExhaustFlame(ctx, ex, -16, Math.max(nitro, 0.14), car.flameOuter, car.flameInner, time, true);
    });

    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-45, -74);
    ctx.lineTo(45, -74);
    ctx.stroke();

    drawLicensePlate(ctx, car.plate, -38, 1);
  }

  // ===========================================================================
  // 7. 1988 Porsche 930 Turbo (Midnight Black / Whale-Tail Spoiler)
  // ===========================================================================
  function drawPorsche930(ctx, car, time, nitro, glow, sigL, sigR, rim) {
    // Curvaceous wide rear turbo hips (iconic 930 silhouette!)
    ctx.beginPath();
    ctx.moveTo(-84, -14);
    ctx.quadraticCurveTo(-96, -34, -84, -52);
    ctx.quadraticCurveTo(-68, -60, -56, -58);
    ctx.lineTo(56, -58);
    ctx.quadraticCurveTo(68, -60, 84, -52);
    ctx.quadraticCurveTo(96, -34, 84, -14);
    ctx.closePath();
    const bg = ctx.createLinearGradient(0, -60, 0, -14);
    bg.addColorStop(0, "#3b435c");
    bg.addColorStop(0.35, car.bodyColor);
    bg.addColorStop(1, car.bodyDeep);
    ctx.fillStyle = bg;
    ctx.fill();

    // Glossy midnight black metallic fender sheen
    ctx.strokeStyle = "rgba(185, 210, 255, 0.35)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-66, -42, 16, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(66, -42, 16, Math.PI * 1.35, Math.PI * 1.9);
    ctx.stroke();

    // Rounded Porsche roof & fastback rear glass
    ctx.beginPath();
    ctx.moveTo(-58, -56);
    ctx.quadraticCurveTo(-48, -82, 0, -83);
    ctx.quadraticCurveTo(48, -82, 58, -56);
    ctx.closePath();
    ctx.fillStyle = "#181d2c";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-48, -58);
    ctx.quadraticCurveTo(-40, -76, 0, -77);
    ctx.quadraticCurveTo(40, -76, 48, -58);
    ctx.closePath();
    const glass = ctx.createLinearGradient(0, -77, 0, -58);
    glass.addColorStop(0, "#243152");
    glass.addColorStop(1, "#0d111d");
    ctx.fillStyle = glass;
    ctx.fill();

    // ICONIC 930 TURBO WHALE-TAIL SPOILER (rubber rim + flat deck!)
    ctx.beginPath();
    ctx.moveTo(-74, -57);
    ctx.lineTo(-78, -66);
    ctx.lineTo(78, -66);
    ctx.lineTo(74, -57);
    ctx.closePath();
    ctx.fillStyle = "#0e1118";
    ctx.fill();
    ctx.fillStyle = "#2b3247";
    ctx.fillRect(-66, -63, 132, 4);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-76, -66);
    ctx.lineTo(76, -66);
    ctx.stroke();

    // FULL-WIDTH GLOWING RED 930 REFLECTOR LIGHTBAR!
    roundedRectPath(ctx, -78, -46, 156, 13, 4);
    const barGrad = ctx.createLinearGradient(-78, -46, 78, -46);
    barGrad.addColorStop(0, sigL ? "#ffbe0b" : "#ff1438");
    barGrad.addColorStop(0.18, "#ff1e42");
    barGrad.addColorStop(0.5, "#d60b2e");
    barGrad.addColorStop(0.82, "#ff1e42");
    barGrad.addColorStop(1, sigR ? "#ffbe0b" : "#ff1438");
    ctx.fillStyle = barGrad;
    ctx.fill();

    // Lightbar glowing highlight line
    ctx.fillStyle = "rgba(255, 220, 225, 0.55)";
    ctx.fillRect(-72, -43, 144, 2.5);
    paintTaillightGlow(ctx, -60, -39.5, 25, "#ff1438", glow);
    paintTaillightGlow(ctx, 0, -39.5, 24, "#ff1438", glow * 0.7);
    paintTaillightGlow(ctx, 60, -39.5, 25, "#ff1438", glow);

    // Classic impact bumper bellows + dual chrome exhausts
    roundedRectPath(ctx, -80, -29, 160, 12, 3);
    ctx.fillStyle = "#0f121b";
    ctx.fill();
    [-50, 50].forEach(function (ex) {
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.arc(ex, -16, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#080a10";
      ctx.beginPath();
      ctx.arc(ex, -16, 2.8, 0, Math.PI * 2);
      ctx.fill();
      drawExhaustFlame(ctx, ex, -14, nitro, car.flameOuter, car.flameInner, time, false);
    });

    drawLicensePlate(ctx, car.plate, -24, 0.96);
  }

  // ===========================================================================
  // 8. 1989 Mazda Savanna RX-7 FC3S (City-Pop Yellow / Rotary Screamer)
  // ===========================================================================
  function drawRX7FC(ctx, car, time, nitro, glow, sigL, sigR, rim) {
    // Sleek low Japanese rotary coupe body
    ctx.beginPath();
    ctx.moveTo(-80, -15);
    ctx.lineTo(-85, -39);
    ctx.lineTo(-76, -55);
    ctx.lineTo(76, -55);
    ctx.lineTo(85, -39);
    ctx.lineTo(80, -15);
    ctx.closePath();
    const bg = ctx.createLinearGradient(0, -56, 0, -15);
    bg.addColorStop(0, "#fff066");
    bg.addColorStop(0.5, car.bodyColor);
    bg.addColorStop(1, car.bodyShade);
    ctx.fillStyle = bg;
    ctx.fill();

    // Wraparound rear hatch glass canopy
    ctx.beginPath();
    ctx.moveTo(-64, -55);
    ctx.lineTo(-47, -77);
    ctx.lineTo(47, -77);
    ctx.lineTo(64, -55);
    ctx.closePath();
    const glass = ctx.createLinearGradient(0, -77, 0, -55);
    glass.addColorStop(0, "#1d2642");
    glass.addColorStop(0.6, "#121728");
    glass.addColorStop(1, "#0b0e18");
    ctx.fillStyle = glass;
    ctx.fill();

    // Yellow body-colored low wing
    ctx.fillStyle = car.bodyShade;
    ctx.fillRect(-64, -64, 7, 10);
    ctx.fillRect(57, -64, 7, 10);
    roundedRectPath(ctx, -74, -67, 148, 6.5, 3);
    ctx.fillStyle = "#ffe44d";
    ctx.fill();

    // Smoked wraparound FC3S taillight housing
    roundedRectPath(ctx, -78, -49, 156, 15, 3);
    ctx.fillStyle = "#161820";
    ctx.fill();

    // Kouki FC3S iconic round/square glowing tail pods inside smoked lens
    [-1, 1].forEach(function (side) {
      const isSig = (side < 0 && sigL) || (side > 0 && sigR);
      const sx = side > 0 ? 32 : -72;
      // Twin glowing red lenses per side
      ctx.fillStyle = "#ff1744";
      roundedRectPath(ctx, sx, -46.5, 18, 10, 2);
      ctx.fill();
      ctx.fillStyle = isSig ? "#fff59d" : "#ff5252";
      roundedRectPath(ctx, sx + 21, -46.5, 18, 10, 2);
      ctx.fill();
      paintTaillightGlow(ctx, side * 52, -41.5, 26, "#ff1744", glow);
    });

    // Black molding trim stripe across bumper
    ctx.fillStyle = "#1a1e29";
    ctx.fillRect(-83, -32, 166, 4);

    // Dual rotary exhausts (13B-T twin cannons!)
    [-54, 54].forEach(function (ex) {
      ctx.fillStyle = "#d9e2ec";
      ctx.beginPath();
      ctx.arc(ex, -16, 4.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0a0c12";
      ctx.beginPath();
      ctx.arc(ex, -16, 3.0, 0, Math.PI * 2);
      ctx.fill();
      drawExhaustFlame(ctx, ex, -14, nitro, car.flameOuter, car.flameInner, time, false);
    });

    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-43, -77);
    ctx.lineTo(43, -77);
    ctx.stroke();

    drawLicensePlate(ctx, car.plate, -25, 0.98);
  }

  NS.CARS = CARS;
  NS.getCarById = getCarById;
  NS.drawCar = drawCar;
})(window.AquaLine);
