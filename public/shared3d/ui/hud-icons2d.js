// Crisp Native-DPR 2D Canvas Geometric Icon Painter for HUD Buttons, Deeds & Drawers
// Replaces all vector icon tags and Unicode emojis with clean procedural Canvas geometry.

export function paintHudIcon(canvas, kind = "home", strokeHex = "#f8fafc", accentHex = "#fbbf24") {
  if (!canvas || typeof canvas.getContext !== "function") return canvas;
  const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const cssSize = Number(canvas.dataset.iconSize) || canvas.width || 18;
  canvas.width = Math.round(cssSize * dpr);
  canvas.height = Math.round(cssSize * dpr);
  canvas.style.width = `${cssSize}px`;
  canvas.style.height = `${cssSize}px`;

  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.scale((cssSize * dpr) / 24, (cssSize * dpr) / 24);
  ctx.clearRect(0, 0, 24, 24);
  ctx.strokeStyle = strokeHex;
  ctx.fillStyle = accentHex;
  ctx.lineWidth = 2.1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (kind) {
    case "coin": {
      ctx.beginPath();
      ctx.arc(12, 12, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = "#f5b938";
      ctx.fill();
      ctx.strokeStyle = "#fff3c4";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(12, 7.5);
      ctx.lineTo(15, 12);
      ctx.lineTo(12, 16.5);
      ctx.lineTo(9, 12);
      ctx.closePath();
      ctx.fillStyle = "#fff7d6";
      ctx.fill();
      break;
    }
    case "home": {
      ctx.beginPath();
      ctx.moveTo(3.5, 11.2);
      ctx.lineTo(12, 4);
      ctx.lineTo(20.5, 11.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(6, 10.5, 12, 9.5);
      ctx.stroke();
      ctx.fillRect(10.2, 14, 3.6, 6);
      break;
    }
    case "street": {
      ctx.beginPath();
      ctx.moveTo(8, 20);
      ctx.lineTo(10.5, 4);
      ctx.moveTo(16, 20);
      ctx.lineTo(13.5, 4);
      ctx.stroke();
      ctx.strokeStyle = accentHex;
      ctx.beginPath();
      ctx.moveTo(12, 6);
      ctx.lineTo(12, 9);
      ctx.moveTo(12, 13);
      ctx.lineTo(12, 17);
      ctx.stroke();
      break;
    }
    case "walk": {
      ctx.beginPath();
      ctx.arc(12, 5.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(12, 8.5);
      ctx.lineTo(12, 14.5);
      ctx.moveTo(8.5, 11.5);
      ctx.lineTo(15.5, 11.5);
      ctx.moveTo(12, 14.5);
      ctx.lineTo(9, 20);
      ctx.moveTo(12, 14.5);
      ctx.lineTo(15, 20);
      ctx.stroke();
      break;
    }
    case "orbit": {
      ctx.beginPath();
      ctx.ellipse(12, 12, 9, 4.5, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12, 12, 2.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "first_person": {
      ctx.beginPath();
      ctx.moveTo(2.5, 12);
      ctx.quadraticCurveTo(12, 4.5, 21.5, 12);
      ctx.quadraticCurveTo(12, 19.5, 2.5, 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12, 12, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "decorate": {
      ctx.beginPath();
      ctx.rect(4, 4, 7, 7);
      ctx.rect(13, 4, 7, 7);
      ctx.rect(4, 13, 7, 7);
      ctx.stroke();
      ctx.fillStyle = accentHex;
      ctx.fillRect(13, 13, 7, 7);
      break;
    }
    case "rotate": {
      ctx.beginPath();
      ctx.arc(12, 12, 7, 0.35, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(15.5, 4.2);
      ctx.lineTo(19.2, 6.2);
      ctx.lineTo(16.2, 9.2);
      ctx.stroke();
      break;
    }
    case "store": {
      ctx.beginPath();
      ctx.rect(4.5, 8.5, 15, 11);
      ctx.moveTo(3.5, 8.5);
      ctx.lineTo(20.5, 8.5);
      ctx.moveTo(9.5, 12.5);
      ctx.lineTo(14.5, 12.5);
      ctx.stroke();
      break;
    }
    case "sun": {
      ctx.beginPath();
      ctx.arc(12, 12, 4.2, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(12 + Math.cos(a) * 6.5, 12 + Math.sin(a) * 6.5);
        ctx.lineTo(12 + Math.cos(a) * 9.2, 12 + Math.sin(a) * 9.2);
        ctx.stroke();
      }
      break;
    }
    case "moon": {
      ctx.beginPath();
      ctx.arc(12.5, 12, 7, 0.45, Math.PI * 1.68);
      ctx.quadraticCurveTo(10, 12, 15.2, 5.8);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "sound_on": {
      ctx.beginPath();
      ctx.moveTo(4, 9.5);
      ctx.lineTo(8, 9.5);
      ctx.lineTo(13, 5.5);
      ctx.lineTo(13, 18.5);
      ctx.lineTo(8, 14.5);
      ctx.lineTo(4, 14.5);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(14.5, 12, 3.8, -0.7, 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(15.5, 12, 6.8, -0.7, 0.7);
      ctx.stroke();
      break;
    }
    case "sound_off": {
      ctx.beginPath();
      ctx.moveTo(4, 9.5);
      ctx.lineTo(8, 9.5);
      ctx.lineTo(13, 5.5);
      ctx.lineTo(13, 18.5);
      ctx.lineTo(8, 14.5);
      ctx.lineTo(4, 14.5);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = "#f87171";
      ctx.beginPath();
      ctx.moveTo(16, 9);
      ctx.lineTo(21, 15);
      ctx.moveTo(21, 9);
      ctx.lineTo(16, 15);
      ctx.stroke();
      break;
    }
    case "heart": {
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.moveTo(12, 19.5);
      ctx.bezierCurveTo(4, 14, 3.5, 7.5, 7.8, 5.8);
      ctx.bezierCurveTo(10.2, 4.9, 12, 6.8, 12, 8.2);
      ctx.bezierCurveTo(12, 6.8, 13.8, 4.9, 16.2, 5.8);
      ctx.bezierCurveTo(20.5, 7.5, 20, 14, 12, 19.5);
      ctx.fill();
      break;
    }
    case "wave": {
      ctx.beginPath();
      ctx.arc(12, 12, 6.2, -0.4, Math.PI + 0.4);
      ctx.stroke();
      ctx.strokeStyle = accentHex;
      ctx.beginPath();
      ctx.arc(12, 12, 9.2, -0.6, 0.3);
      ctx.stroke();
      break;
    }
    case "crown": {
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(4, 18);
      ctx.lineTo(5.5, 8);
      ctx.lineTo(9.5, 12.5);
      ctx.lineTo(12, 6.5);
      ctx.lineTo(14.5, 12.5);
      ctx.lineTo(18.5, 8);
      ctx.lineTo(20, 18);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.moveTo(12, 4);
      ctx.lineTo(19, 12);
      ctx.lineTo(12, 20);
      ctx.lineTo(5, 12);
      ctx.closePath();
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
  return canvas;
}

export function createHudIconCanvas(kind, size = 16, strokeHex = "#f8fafc", accentHex = "#fbbf24") {
  const c = document.createElement("canvas");
  c.dataset.iconSize = String(size);
  c.className = "ch3d-icon-canvas";
  c.setAttribute("aria-hidden", "true");
  return paintHudIcon(c, kind, strokeHex, accentHex);
}
