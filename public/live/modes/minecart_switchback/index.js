// Mode 10: Minecart Switchback — Crystal Canyon Twilight Cavern (HD-2D 32-Bit Pixel Diorama)
// Primary Engine: ENGINE_D_PIXEL_HD2D
// Readability Surface: dark-frosted
// Strictly ZERO SVGs, ZERO Unicode emojis, and ZERO pure #000000/#FFFFFF shading.

import { Spring1D } from "../../live-vfx.js?v=5";
import {
  BIOME_PALETTES,
  drawBayerBackdrop,
  drawBayerLightCone,
  drawDitheredShadow,
  drawPixelMountainRidge,
  drawPixelSprite,
  fillTiledRect
} from "../../live-pixel-atlas.js?v=4";
import {
  drawDiegeticBar,
  drawForegroundFrame
} from "../../live-stage.js?v=7";

export function createMode() {
  const boostSpring = new Spring1D(0, 130, 16);
  let jumpAnim = 0;

  return {
    id: "minecart_switchback",
    name: "Minecart Switchback",
    engine: "ENGINE_D_PIXEL_HD2D",
    fallbackEngine: "ENGINE_D_PIXEL_HD2D",
    pipeline: "PIXEL_HD2D",
    readabilitySurface: "dark-frosted",
    primary: "#f78e2c",
    accent: "#8cf2ff",

    onEnter() {
      boostSpring.snap(0);
      jumpAnim = 0;
    },
    onEvent(ev, stage) {
      if (ev.type === "minecart_boost_up") {
        stage.audio?.play("minecart_rail");
        stage.vfx.burstSparks(142, 186, 10, { color: "#fff0a6" });
      } else if (ev.type === "minecart_canyon_jump") {
        jumpAnim = 1.4;
        stage.audio?.play("canyon_jump");
        stage.vfx.heavyImpact(288, 134, "#fff0a6", 1.1, 200);
        stage.vfx.spawnCallout(288, 96, "+300 GEMS + RELIC!", { color: "#fff0a6" });
      } else if (ev.type === "minecart_safe_tunnel") {
        stage.audio?.play("minecart_rail");
        stage.vfx.spawnCallout(260, 168, "+100 GEMS", { color: "#8cf2ff" });
      } else if (ev.type === "junction_vote") {
        stage?.audio?.play?.("winch_ratchet");
      } else if (ev.type === "axles_oiled") {
        stage?.audio?.play?.("crystal_shatter");
      }
    },
    step({ modeState, dt, vfx, W, H }) {
      boostSpring.setTarget((Number(modeState.boost_pct) || 0) / 100);
      boostSpring.step(dt);
      if (jumpAnim > 0) jumpAnim = Math.max(0, jumpAnim - dt);
      if (Math.random() < dt * 22) {
        vfx.burstSparks(132, 187, 1, { color: "#f78e2c", speed: 75, angle: Math.PI, spread: 0.6 });
      }
      if (Math.random() < dt * 10) vfx.spawnWeather(W, H, "spores", 1);
    },
    renderLayer0({ ctx, W, H, tension }) {
      drawBayerBackdrop(ctx, W, H, BIOME_PALETTES.crystal_cavern.sky, tension);
    },
    renderLayer1({ ctx, W, time }) {
      drawPixelMountainRidge(ctx, W, 178, 62, 1.9, "#111e38", "#1f3c63", time * 16);
    },
    renderLayer2({ ctx, time }) {
      const scroll = Math.round((time * 42) % 96);
      for (let i = 0; i < 7; i += 1) {
        const cx = i * 96 - scroll;
        fillTiledRect(ctx, "volcanic_basalt", cx, 22, 18, 168, { borderInk: true });
        drawPixelSprite(ctx, i % 2 === 0 ? "crystal_amethyst" : "crystal_emerald", Math.floor(time * 3) + i, cx + 9, 152, 2);
      }
    },
    renderLayer3({ ctx, H }) {
      drawBayerLightCone(ctx, 210, 0, 250, H, 18, 86, "#8cf2ff", 0.12);
    },
    renderLayer4({ ctx, time }) {
      fillTiledRect(ctx, "caustic_water", 302, 46, 16, 190, { frame: Math.floor(time * 8) });
      drawPixelSprite(ctx, "treasure_chest", jumpAnim > 0 ? 1 : 0, 412, 134, 1.8);
    },
    renderLayer5({ ctx, modeState, H }) {
      const rampActive = (Number(modeState.boost_pct) || 0) >= (Number(modeState.target_pct) || 75);
      for (let x = 18; x < 230; x += 36) {
        fillTiledRect(ctx, "dark_timber", x, 190, 8, H - 190, { borderInk: true });
      }
      fillTiledRect(ctx, "riveted_steel", 0, 186, 232, 6, { topTrim: "#fdf6e2", borderInk: true });

      ctx.fillStyle = "#151329";
      ctx.fillRect(222, 178, 10, 8);
      ctx.fillStyle = rampActive ? "#1fb879" : "#f78e2c";
      ctx.fillRect(rampActive ? 228 : 221, 168, 3, 12);

      fillTiledRect(ctx, "riveted_steel", 232, 154, 72, 6, {
        topTrim: rampActive ? "#fff0a6" : "#4a5670",
        borderInk: true
      });
      fillTiledRect(ctx, "mossy_ruins", 364, 144, 116, H - 144, { topTrim: "#fff0a6", borderInk: true });
      fillTiledRect(ctx, "riveted_steel", 232, 192, 248, 6, {
        topTrim: !rampActive ? "#8cf2ff" : "#4a5670",
        borderInk: true
      });
    },
    renderLayer6({ ctx }) {
      drawDitheredShadow(ctx, 144, 186, 22, 3);
    },
    renderLayer7({ ctx, glowCtx, modeState, time }) {
      const u = jumpAnim > 0 ? 1 - jumpAnim / 1.4 : 0;
      const cx = jumpAnim > 0 ? Math.round(144 + u * 246) : 144;
      const cy = jumpAnim > 0 ? Math.round(174 - Math.sin(u * Math.PI) * 68 - u * 42) : 174 + (Math.floor(time * 16) % 2);
      drawPixelSprite(ctx, "minecart", Math.floor(time * 10), cx, cy, 2.2);

      drawDiegeticBar(ctx, glowCtx, {
        x: 76,
        y: 244,
        w: 328,
        h: 13,
        ratio: boostSpring.value,
        colorA: "#f78e2c",
        colorB: boostSpring.value >= 0.75 ? "#1fb879" : "#fff0a6",
        label: `BOOST ${modeState.boost_pct || 0}% (75% RAMP)`,
        valueText: `${modeState.gems || 0}G | ${modeState.relics || 0}R`,
        segments: 4
      });
    },
    renderLayer8({ ctx, W, H, time }) {
      drawForegroundFrame(ctx, W, H, time, "pillars");
    },
    renderLayer9({ setAmbient, addLight }) {
      setAmbient("#0c162b", 0.3);
      addLight(144, 172, 72, "#fff0a6", 0.82, 0.06);
      addLight(412, 134, 58, "#8cf2ff", 0.72, 0.08);
    }
  };
}

export default createMode;
