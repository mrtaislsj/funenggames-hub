// Shared 3D Runtime Compatibility, Resident Label Formatter, Quality Presets & Hue-Shifted Palettes
// Compatible with iPadOS 14 / 15 / 16 Safari and Desktop browsers. Zero vector markup, zero emojis.

export const QUALITY_PRESETS = Object.freeze({
  ultra_desktop: {
    id: "ultra_desktop",
    label: "Ultra Desktop",
    maxDpr: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    bloom: true,
    bloomStrength: 0.28,
    maxParticles: 1800,
    maxVisibleChips: 8,
    ambientTraffic: 10,
    reflectionDetail: 1.0
  },
  balanced_ipad: {
    id: "balanced_ipad",
    label: "Balanced iPad",
    maxDpr: 1.65,
    shadows: true,
    shadowMapSize: 1024,
    bloom: true,
    bloomStrength: 0.22,
    maxParticles: 1100,
    maxVisibleChips: 6,
    ambientTraffic: 6,
    reflectionDetail: 0.75
  },
  legacy_ipad: {
    id: "legacy_ipad",
    label: "Legacy iPad",
    maxDpr: 1.25,
    shadows: false,
    shadowMapSize: 512,
    bloom: false,
    bloomStrength: 0.0,
    maxParticles: 560,
    maxVisibleChips: 5,
    ambientTraffic: 4,
    reflectionDetail: 0.5
  }
});

export const TIME_OF_DAY_PRESETS = Object.freeze({
  morning: {
    id: "morning",
    label: "Morning",
    uiTheme: "day",
    skyZenith: "#4c96d7",
    skyHorizon: "#dfeff9",
    sunColor: "#fff2d6",
    sunIntensity: 2.15,
    sunAzimuth: 0.62,
    sunElevation: 0.68,
    hemiSky: "#cfe8ff",
    hemiGround: "#9f876c",
    hemiIntensity: 0.92,
    fogColor: "#dceaf5",
    fogDensity: 0.0042,
    lampGlow: 0.08,
    windowGlow: 0.12,
    exposure: 1.05
  },
  golden: {
    id: "golden",
    label: "Golden Hour",
    uiTheme: "day",
    skyZenith: "#3e6fb8",
    skyHorizon: "#f6c98e",
    sunColor: "#ffcb80",
    sunIntensity: 2.35,
    sunAzimuth: 1.18,
    sunElevation: 0.36,
    hemiSky: "#ffdca8",
    hemiGround: "#7e5d4a",
    hemiIntensity: 0.86,
    fogColor: "#efd0a7",
    fogDensity: 0.0052,
    lampGlow: 0.32,
    windowGlow: 0.38,
    exposure: 1.08
  },
  sunset: {
    id: "sunset",
    label: "Sunset",
    uiTheme: "twilight",
    skyZenith: "#35316c",
    skyHorizon: "#ec8562",
    sunColor: "#ff9468",
    sunIntensity: 1.75,
    sunAzimuth: 1.52,
    sunElevation: 0.19,
    hemiSky: "#c58ab8",
    hemiGround: "#4f3b4d",
    hemiIntensity: 0.72,
    fogColor: "#8e627b",
    fogDensity: 0.0062,
    lampGlow: 0.82,
    windowGlow: 0.78,
    exposure: 1.02
  },
  night: {
    id: "night",
    label: "Night",
    uiTheme: "twilight",
    skyZenith: "#121b38",
    skyHorizon: "#2a3e6c",
    sunColor: "#8fb3ec",
    sunIntensity: 0.58,
    sunAzimuth: -0.85,
    sunElevation: 0.54,
    hemiSky: "#4c69a6",
    hemiGround: "#1e253b",
    hemiIntensity: 0.56,
    fogColor: "#1b2749",
    fogDensity: 0.0072,
    lampGlow: 1.35,
    windowGlow: 1.18,
    exposure: 0.98
  }
});

// 64 Hue-Shifted Calibrated Palette Swatches across the 5 Art Directions (zero pure black or pure white)
export const ART_STYLE_PALETTES = Object.freeze({
  storybook_pbr: {
    id: "storybook_pbr",
    label: "Storybook Architectural",
    shaderMode: 0,
    rimColor: "#fff1cf",
    rimStrength: 0.24,
    shadowTint: "#435377",
    bounceTint: "#e7c39a",
    ramp: [
      "#f5ecdc", "#eadbc2", "#d8c2a1", "#bfa37e", "#9d7f5c", "#785d41", "#543e2b", "#37271c",
      "#e28b6b", "#cc6b4d", "#ae5036", "#893a26", "#6b8f67", "#4f744e", "#38573a", "#263d29"
    ]
  },
  cel_toon: {
    id: "cel_toon",
    label: "Cel-Toon Villa",
    shaderMode: 1,
    rimColor: "#fff5d6",
    rimStrength: 0.44,
    shadowTint: "#3c4e82",
    bounceTint: "#f2c99b",
    ramp: [
      "#faf1e1", "#f2dcba", "#e2be8f", "#c59867", "#6ec7e8", "#46a3cc", "#2e7ba6", "#205377",
      "#f48c72", "#da6450", "#82cf8e", "#54ab68", "#377f4b", "#514578", "#392f5c", "#261f42"
    ]
  },
  retro_arcade: {
    id: "retro_arcade",
    label: "Brushed Brass & Arcade",
    shaderMode: 2,
    rimColor: "#8ef4ff",
    rimStrength: 0.38,
    shadowTint: "#28224a",
    bounceTint: "#e6a856",
    ramp: [
      "#f3d98b", "#d9ad4e", "#b5852d", "#845d1e", "#6d422a", "#4d2d1d", "#331d14", "#1f182e",
      "#3ce4f2", "#22b2cf", "#f25ca2", "#c4367b", "#9b6dff", "#6640c9", "#372a61", "#1b1636"
    ]
  },
  botanical_sunroom: {
    id: "botanical_sunroom",
    label: "Woodcraft & Sunroom",
    shaderMode: 3,
    rimColor: "#e6ffd4",
    rimStrength: 0.34,
    shadowTint: "#2f544d",
    bounceTint: "#d9e6a8",
    ramp: [
      "#eff5e6", "#d7e7c8", "#b4d19e", "#86b36e", "#5b8e49", "#3f6b34", "#2b4b25", "#1d331a",
      "#d89f6c", "#b87c4b", "#945e34", "#6e4425", "#7bd6c4", "#4eb09f", "#337f74", "#23544e"
    ]
  },
  twilight_glow: {
    id: "twilight_glow",
    label: "Nocturnal Lantern",
    shaderMode: 4,
    rimColor: "#ffc978",
    rimStrength: 0.36,
    shadowTint: "#1e2c54",
    bounceTint: "#f2a65a",
    ramp: [
      "#182242", "#22315c", "#30457a", "#46629e", "#6a87bf", "#96afd9", "#ffdfb0", "#ffc170",
      "#f09549", "#c96d2e", "#94491e", "#5e2f17", "#6fe3d6", "#42b3ab", "#7f63b8", "#4d397d"
    ]
  }
});

export function isIPadOrTouchDevice() {
  if (typeof navigator === "undefined") return false;
  const ua = String(navigator.userAgent || "");
  const touchPts = Number(navigator.maxTouchPoints || 0);
  return /iPad|iPhone|iPod|Android/i.test(ua) || (touchPts > 1 && /Macintosh/i.test(ua));
}

export function isOlderSafari() {
  if (typeof navigator === "undefined") return false;
  const ua = String(navigator.userAgent || "");
  if (!/Safari/i.test(ua) || /Chrome|CriOS|FxiOS/i.test(ua)) return false;
  const m = ua.match(/Version\/(\d+)\./);
  if (!m) return false;
  const major = Number(m[1]);
  return Number.isFinite(major) && major <= 16;
}

export function resolveQualityPreset(requestedId = "auto") {
  if (requestedId && requestedId !== "auto" && QUALITY_PRESETS[requestedId]) {
    return QUALITY_PRESETS[requestedId];
  }
  if (isOlderSafari()) return QUALITY_PRESETS.legacy_ipad;
  if (isIPadOrTouchDevice()) return QUALITY_PRESETS.balanced_ipad;
  return QUALITY_PRESETS.ultra_desktop;
}

/**
 * Formats plot owner signposts and visitor headers strictly as:
 *   "[display name] · [class number]" (without "No.")
 *   "Mr Tai · Staff" (for teacher/admin/staff)
 */
export function formatResidentLabel(person) {
  if (!person) return "Resident";
  const rawName = String(person.display_name || person.name || "Resident").trim() || "Resident";
  const rawRole = String(person.role || "").trim().toLowerCase();
  const rawClass = String(person.class || "").trim();
  const num = person.class_number;
  const isStaff =
    rawRole === "admin" ||
    rawRole === "teacher" ||
    rawRole === "staff" ||
    rawClass.toUpperCase() === "STAFF" ||
    Number(num) === 99 ||
    /^mr\.?\s*tai$/i.test(rawName);

  if (isStaff) {
    const cleanStaffName = /^mr\.?\s*tai$/i.test(rawName) ? "Mr Tai" : rawName;
    return `${cleanStaffName} \u00B7 Staff`;
  }
  if (num !== null && num !== undefined && String(num).trim() !== "") {
    return `${rawName} \u00B7 ${String(num).trim()}`;
  }
  if (rawClass) {
    return `${rawName} \u00B7 ${rawClass}`;
  }
  return rawName;
}

/**
 * iPadOS 14/15/16 safe JSON fetch helper:
 * - Uses classic AbortController + setTimeout (never modern signal timeout helpers)
 * - Always passes credentials: 'same-origin' and cache: 'no-store'
 */
export async function safeFetchJson(url, { method = "GET", body = undefined, timeoutMs = 12000 } = {}) {
  const HasAbort = typeof AbortController === "function";
  const ctrl = HasAbort ? new AbortController() : null;
  let timerId = null;
  if (ctrl && timeoutMs > 0) {
    timerId = setTimeout(() => {
      try {
        ctrl.abort();
      } catch (_) {
        // ignore
      }
    }, timeoutMs);
  }
  try {
    const headers = body !== undefined ? { "Content-Type": "application/json" } : undefined;
    const res = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl ? ctrl.signal : undefined
    });
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      data = { ok: false, error: `HTTP ${res.status}` };
    }
    return { status: res.status, ok: res.ok && data?.ok !== false, data };
  } catch (err) {
    const isAbort = err && (err.name === "AbortError" || /abort/i.test(String(err.message || "")));
    return {
      status: 0,
      ok: false,
      data: { ok: false, error: isAbort ? "Request timed out. Please try again." : "Network connection error." }
    };
  } finally {
    if (timerId !== null) clearTimeout(timerId);
  }
}

export function subscribeViewportResize(onResize) {
  if (typeof window === "undefined" || typeof onResize !== "function") return () => {};
  const handler = () => onResize();
  window.addEventListener("resize", handler, { passive: true });
  window.addEventListener("orientationchange", handler, { passive: true });
  const vv = window.visualViewport;
  if (vv && typeof vv.addEventListener === "function") {
    vv.addEventListener("resize", handler, { passive: true });
  }
  return () => {
    window.removeEventListener("resize", handler);
    window.removeEventListener("orientationchange", handler);
    if (vv && typeof vv.removeEventListener === "function") {
      vv.removeEventListener("resize", handler);
    }
  };
}

export function deepClonePlain(value, fallback = null) {
  if (value === undefined) return fallback;
  try {
    return JSON.parse(JSON.stringify(value));
  } catch (_) {
    return fallback;
  }
}
