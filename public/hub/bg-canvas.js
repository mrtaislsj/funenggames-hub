// Minimal, smooth 60fps HTML5 Cyber-Neon Arcade Background Canvas
export function initNeonBackground(canvasId = "neonBgCanvas") {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return { setEnabled() {}, isEnabled: () => false };

  const ctx = canvas.getContext("2d");
  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  let enabled = localStorage.getItem("arcade_fx") !== "0" && !prefersReduced;
  let width = 0;
  let height = 0;
  let rafId = null;
  let gridOffset = 0;

  const COLORS = ["#00f0ff", "#ff2a85", "#fbbf24", "#a855f7", "#38bdf8"];
  const particles = [];
  const PARTICLE_COUNT = 44;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function makeParticle(randomY = false) {
    const shapes = ["diamond", "pixel", "cross"];
    return {
      x: Math.random() * (width || 1200),
      y: randomY ? Math.random() * (height || 800) : (height || 800) + 12,
      vy: 0.22 + Math.random() * 0.48,
      vx: (Math.random() - 0.5) * 0.2,
      size: 2 + Math.random() * 3.2,
      alpha: 0.16 + Math.random() * 0.42,
      pulseSpeed: 0.015 + Math.random() * 0.03,
      phase: Math.random() * Math.PI * 2,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)]
    };
  }

  function seedParticles() {
    particles.length = 0;
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      particles.push(makeParticle(true));
    }
  }

  function drawPerspectiveGrid() {
    const horizonY = height * 0.68;
    const bottomY = height;
    const centerX = width * 0.5;

    // Soft horizon neon bloom
    const glow = ctx.createLinearGradient(0, horizonY - 50, 0, bottomY);
    glow.addColorStop(0, "rgba(0, 240, 255, 0)");
    glow.addColorStop(0.2, "rgba(255, 42, 133, 0.08)");
    glow.addColorStop(1, "rgba(0, 240, 255, 0.07)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, horizonY - 50, width, bottomY - horizonY + 50);

    // Horizon line
    ctx.strokeStyle = "rgba(255, 42, 133, 0.28)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(width, horizonY);
    ctx.stroke();

    // Perspective vertical rays
    ctx.strokeStyle = "rgba(0, 240, 255, 0.12)";
    ctx.lineWidth = 1;
    const numRays = 15;
    const span = Math.max(width * 1.5, 1400);
    for (let i = -numRays; i <= numRays; i += 1) {
      const topX = centerX + i * (span / (numRays * 5.2));
      const botX = centerX + i * (span / numRays);
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(botX, bottomY);
      ctx.stroke();
    }

    // Moving horizontal perspective lines
    const rows = 9;
    const fieldH = bottomY - horizonY;
    for (let r = 0; r < rows; r += 1) {
      const t = ((r + gridOffset) / rows) % 1;
      const eased = t * t;
      const y = horizonY + eased * fieldH;
      const alpha = 0.04 + eased * 0.18;
      ctx.strokeStyle = `rgba(0, 240, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  function drawParticles() {
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.y -= p.vy;
      p.x += p.vx;
      p.phase += p.pulseSpeed;

      if (p.y < -15) {
        particles[i] = makeParticle(false);
        continue;
      }

      const flicker = 0.65 + 0.35 * Math.sin(p.phase);
      ctx.save();
      ctx.globalAlpha = p.alpha * flicker;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;

      if (p.shape === "diamond") {
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
      } else if (p.shape === "cross") {
        const s = p.size;
        ctx.fillRect(p.x - s, p.y - 0.8, s * 2, 1.6);
        ctx.fillRect(p.x - 0.8, p.y - s, 1.6, s * 2);
      } else {
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.restore();
    }
  }

  function renderStaticFrame() {
    ctx.clearRect(0, 0, width, height);
    drawPerspectiveGrid();
  }

  function tick() {
    if (!enabled || document.hidden) {
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, width, height);
    gridOffset = (gridOffset + 0.0065) % 1;
    drawPerspectiveGrid();
    drawParticles();
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (!enabled) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      renderStaticFrame();
      return;
    }
    if (!rafId && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    }
  }

  resize();
  seedParticles();
  startLoop();

  window.addEventListener("resize", () => {
    resize();
    if (!enabled) renderStaticFrame();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    } else {
      startLoop();
    }
  });

  return {
    isEnabled: () => enabled,
    setEnabled(next) {
      enabled = Boolean(next);
      localStorage.setItem("arcade_fx", enabled ? "1" : "0");
      startLoop();
    }
  };
}
