// Static checks for public/safari (no browser, no three.js runtime needed).
// 1) node --check syntax on every .js
// 2) every named import from a local ./module.js resolves to a real export
// 3) zero "<svg" and zero Unicode emoji (Extended_Pictographic) in any file
// 4) three/addons imports point at known r170 addon paths
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const dir = "public/safari";
const files = fs.readdirSync(dir);
const failures = [];
const exportsOf = new Map();

for (const f of files.filter((n) => n.endsWith(".js"))) {
  const src = fs.readFileSync(path.join(dir, f), "utf8");
  const names = new Set();
  for (const m of src.matchAll(/export\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z0-9_$]+)/g)) names.add(m[1]);
  for (const m of src.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(",")) {
      const nm = part.trim().split(/\s+as\s+/).pop().trim();
      if (nm) names.add(nm);
    }
  }
  exportsOf.set(f, names);
}

const KNOWN_ADDONS = new Set([
  "three/addons/postprocessing/EffectComposer.js",
  "three/addons/postprocessing/RenderPass.js",
  "three/addons/postprocessing/UnrealBloomPass.js",
  "three/addons/postprocessing/ShaderPass.js",
  "three/addons/postprocessing/OutputPass.js",
  "three/addons/utils/BufferGeometryUtils.js"
]);

for (const f of files) {
  const full = path.join(dir, f);
  const src = fs.readFileSync(full, "utf8");
  if (/<svg/i.test(src)) failures.push(`SVG tag in ${f}`);
  if (/\p{Extended_Pictographic}/u.test(src)) failures.push(`Emoji in ${f}`);
  if (!f.endsWith(".js")) continue;
  try {
    execFileSync(process.execPath, ["--check", full], { stdio: "pipe" });
  } catch (e) {
    failures.push(`Syntax error in ${f}: ${String(e.stderr).split("\n").slice(0, 4).join(" | ")}`);
  }
  for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*["']([^"']+)["']/g)) {
    const spec = m[2];
    if (spec.startsWith("three/addons/")) {
      if (!KNOWN_ADDONS.has(spec)) failures.push(`${f}: unknown addon path ${spec}`);
      continue;
    }
    if (!spec.startsWith("./")) continue;
    const target = spec.slice(2);
    const names = exportsOf.get(target);
    if (!names) {
      failures.push(`${f}: missing module ${spec}`);
      continue;
    }
    for (const part of m[1].split(",")) {
      const nm = part.trim().split(/\s+as\s+/)[0].trim();
      if (nm && !names.has(nm)) failures.push(`${f}: '${nm}' is not exported by ${target}`);
    }
  }
}

if (failures.length) {
  console.log(`SAFARI_STATIC_FAILED (${failures.length})`);
  for (const x of failures) console.log(" - " + x);
  process.exit(1);
}
console.log(`SAFARI_STATIC_OK files=${files.length}`);
