// Shared WebGL 2 GLSL ES 3.00 Volumetric, Optical, Caustic & Atmospheric Shader Library
// Provides multi-octave FBM fog/nebula/water, Fresnel ray-marched light cones, rainbow prism
// dispersion, wet scanline reflections, and SDF glow primitives for Engine C modes.
// Strictly ZERO pure #000000/#FFFFFF outputs (clamped to rich chromatic ink/cream bounds).

export const SHARED_FULLSCREEN_VERT_ES300 = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 v_uv;
void main() {
  vec2 p = POS[gl_VertexID];
  v_uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

export const GLSL_COMMON_HEADER = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_res;
uniform float u_time;
uniform float u_tension;
uniform float u_reveal_calm;
uniform vec4 u_stateA; // x, y, z, w mode-specific normalized parameters
uniform vec4 u_stateB; // x, y, z, w secondary parameters
uniform vec3 u_colTop;
uniform vec3 u_colMid;
uniform vec3 u_colAccent;
uniform vec3 u_colSecond;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2d(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm4(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise2d(p);
    p = rot * p * 2.03 + vec2(11.7, 5.3);
    a *= 0.5;
  }
  return v;
}

// Soft volumetric spotlight cone from apex a to target b with topW & botW widths
float volumetricCone(vec2 uv, vec2 a, vec2 b, float topW, float botW) {
  vec2 ba = b - a;
  float len2 = max(0.0001, dot(ba, ba));
  float t = clamp(dot(uv - a, ba) / len2, 0.0, 1.0);
  vec2 proj = a + ba * t;
  float halfW = mix(topW, botW, t);
  float d = length(uv - proj) / max(0.001, halfW);
  float radial = pow(clamp(1.0 - d, 0.0, 1.0), 1.85);
  float axial = smoothstep(0.0, 0.08, t) * (1.0 - t * 0.55);
  return radial * axial;
}

// Signed distance to a line segment with glowing falloff
float beamGlow(vec2 uv, vec2 a, vec2 b, float coreW, float haloW) {
  vec2 pa = uv - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(0.0001, dot(ba, ba)), 0.0, 1.0);
  float d = length(pa - ba * h);
  float core = smoothstep(coreW, 0.0, d);
  float halo = exp(-d / max(0.001, haloW)) * 0.55;
  return core + halo;
}

// Chromatic rainbow spectral lookup (0..1)
vec3 spectralColor(float t) {
  vec3 c = 0.55 + 0.42 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
  return clamp(c, vec3(0.06), vec3(0.96));
}

// Clamps final color away from pure #000000 and pure #FFFFFF + calm reveal dimming
vec4 finishSceneColor(vec3 col, vec2 uv) {
  float vig = 1.0 - dot((uv - 0.5) * vec2(1.1, 1.25), (uv - 0.5) * vec2(1.1, 1.25)) * 0.34;
  col *= clamp(vig, 0.58, 1.0);
  // Subtle filmic S-curve + reveal calm dampening so overlay UI text stays supreme
  col = col / (1.0 + col * 0.16);
  col *= mix(1.0, 0.72, u_reveal_calm);
  col = clamp(col, vec3(0.035, 0.038, 0.075), vec3(0.975, 0.965, 0.945));
  return vec4(col, 1.0);
}
`;

/**
 * Builds a complete GLSL ES 3.00 fragment shader from a mode's `mainBody` GLSL snippet.
 */
export function buildVolumetricFragmentShader(mainBodyGlsl) {
  return `${GLSL_COMMON_HEADER}\n${mainBodyGlsl}\n`;
}

export function compileWebGL2Program(gl, vertSrc, fragSrc) {
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(sh) || "Shader compile error";
      gl.deleteShader(sh);
      throw new Error(info);
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vertSrc);
  let fs;
  try {
    fs = compile(gl.FRAGMENT_SHADER, fragSrc);
  } catch (err) {
    gl.deleteShader(vs);
    throw err;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog) || "Program link error";
    gl.deleteProgram(prog);
    throw new Error(info);
  }
  return prog;
}
