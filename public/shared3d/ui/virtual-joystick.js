// Translucent 2D Canvas Virtual Thumbstick (iPad/Touch) + Desktop WASD/Arrow Input Controller
// Zero vector markup, zero emojis.

export class VirtualJoystickController {
  constructor(mountParent) {
    this.parent = mountParent;
    this.dx = 0;
    this.dy = 0;
    this.enabled = true;
    this._keys = new Set();
    this._pointerId = null;
    this._originX = 62;
    this._originY = 62;
    this._knobX = 62;
    this._knobY = 62;
    this._maxRadius = 38;

    this.canvas = document.createElement("canvas");
    this.canvas.className = "ch3d-joystick-canvas";
    this.canvas.setAttribute("aria-label", "Walk joystick");
    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    this._dpr = dpr;
    this.canvas.width = Math.round(124 * dpr);
    this.canvas.height = Math.round(124 * dpr);
    this.canvas.style.width = "124px";
    this.canvas.style.height = "124px";

    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = () => this._keys.clear();

    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("pointermove", this._onPointerMove, { passive: true });
    window.addEventListener("pointerup", this._onPointerUp, { passive: true });
    window.addEventListener("pointercancel", this._onPointerUp, { passive: true });
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);

    if (this.parent) this.parent.appendChild(this.canvas);
    this._paint();
  }

  setVisible(visible) {
    this.enabled = Boolean(visible);
    this.canvas.style.display = this.enabled ? "block" : "none";
    if (!this.enabled) {
      this._pointerId = null;
      this.dx = 0;
      this.dy = 0;
      this._knobX = this._originX;
      this._knobY = this._originY;
      this._keys.clear();
    }
  }

  _handlePointerDown(e) {
    if (!this.enabled || this._pointerId !== null) return;
    e.stopPropagation();
    this._pointerId = e.pointerId;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch (_) {
      // ignore on older Safari
    }
    this._updateKnobFromEvent(e);
  }

  _handlePointerMove(e) {
    if (this._pointerId === null || e.pointerId !== this._pointerId) return;
    this._updateKnobFromEvent(e);
  }

  _handlePointerUp(e) {
    if (this._pointerId === null || e.pointerId !== this._pointerId) return;
    this._pointerId = null;
    this.dx = 0;
    this.dy = 0;
    this._knobX = this._originX;
    this._knobY = this._originY;
    this._paint();
  }

  _updateKnobFromEvent(e) {
    const rect = this.canvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    let vx = lx - this._originX;
    let vy = ly - this._originY;
    const dist = Math.hypot(vx, vy);
    if (dist > this._maxRadius) {
      vx = (vx / dist) * this._maxRadius;
      vy = (vy / dist) * this._maxRadius;
    }
    this._knobX = this._originX + vx;
    this._knobY = this._originY + vy;
    this.dx = vx / this._maxRadius;
    this.dy = vy / this._maxRadius;
    this._paint();
  }

  _isTypingInField(target) {
    if (!target || !target.tagName) return false;
    const tag = String(target.tagName).toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(target.isContentEditable);
  }

  _handleKeyDown(e) {
    if (!this.enabled || this._isTypingInField(e.target)) return;
    const k = String(e.key || "").toLowerCase();
    if (k === "w" || k === "a" || k === "s" || k === "d" || k.startsWith("arrow")) {
      this._keys.add(k);
    }
  }

  _handleKeyUp(e) {
    const k = String(e.key || "").toLowerCase();
    this._keys.delete(k);
  }

  getInputVector() {
    if (!this.enabled) return { x: 0, y: 0, active: false };
    let kx = 0;
    let ky = 0;
    if (this._keys.has("a") || this._keys.has("arrowleft")) kx -= 1;
    if (this._keys.has("d") || this._keys.has("arrowright")) kx += 1;
    if (this._keys.has("w") || this._keys.has("arrowup")) ky -= 1;
    if (this._keys.has("s") || this._keys.has("arrowdown")) ky += 1;
    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky) || 1;
      return { x: kx / len, y: ky / len, active: true };
    }
    const mag = Math.hypot(this.dx, this.dy);
    if (mag > 0.08) {
      return { x: this.dx, y: this.dy, active: true };
    }
    return { x: 0, y: 0, active: false };
  }

  _paint() {
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;
    const dpr = this._dpr;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, 124, 124);

    // High-contrast frosted outer bezel
    ctx.beginPath();
    ctx.arc(62, 62, 52, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(12, 17, 31, 0.72)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(148, 184, 232, 0.45)";
    ctx.stroke();

    // Cardinal direction chevrons
    ctx.fillStyle = "rgba(226, 236, 250, 0.52)";
    const chevrons = [
      [62, 17, 0],
      [107, 62, Math.PI * 0.5],
      [62, 107, Math.PI],
      [17, 62, -Math.PI * 0.5]
    ];
    for (let i = 0; i < chevrons.length; i += 1) {
      const [cx, cy, rot] = chevrons[i];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(4.5, 3);
      ctx.lineTo(-4.5, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Tactile thumb knob
    const active = this._pointerId !== null;
    ctx.beginPath();
    ctx.arc(this._knobX, this._knobY, 21, 0, Math.PI * 2);
    ctx.fillStyle = active ? "rgba(250, 198, 78, 0.94)" : "rgba(236, 242, 252, 0.88)";
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = active ? "#fff6d6" : "rgba(28, 38, 62, 0.75)";
    ctx.stroke();

    ctx.restore();
  }

  dispose() {
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    window.removeEventListener("pointermove", this._onPointerMove);
    window.removeEventListener("pointerup", this._onPointerUp);
    window.removeEventListener("pointercancel", this._onPointerUp);
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  }
}
