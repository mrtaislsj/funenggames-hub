#!/usr/bin/env node
/**
 * Auto-updates lib/changelog.js with recent unrecorded git commits in Hong Kong Time (UTC+8).
 * Generates a descriptive summary from each commit's changed files and diff when the subject is brief.
 * Invoked automatically by .githooks/post-commit (with CHANGELOG_HOOK_RUNNING guard).
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_REPO_ROOT = path.dirname(__dirname);

const HKT_OFFSET_MS = 8 * 60 * 60 * 1000;
const GIT_MAX_BUFFER = 64 * 1024 * 1024;
const CHANGELOG_REL_PATH = "lib/changelog.js";

const PREFIX_TAGS = {
  feat: "Feature",
  fix: "Bug Fix",
  hotfix: "Hotfix",
  chore: "Maintenance",
  docs: "Docs",
  style: "UI / Art",
  refactor: "Refactor",
  perf: "Performance",
  security: "Security"
};

function runGit(args, cwd = DEFAULT_REPO_ROOT) {
  return execFileSync("git", ["-c", "core.quotepath=false", ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: GIT_MAX_BUFFER,
    stdio: ["ignore", "pipe", "pipe"]
  });
}

export function formatHktDateTime(isoDate) {
  const ms = Date.parse(isoDate);
  if (Number.isNaN(ms)) {
    throw new Error(`Invalid ISO timestamp: ${isoDate}`);
  }
  const hkt = new Date(ms + HKT_OFFSET_MS);
  const yyyy = hkt.getUTCFullYear();
  const mm = String(hkt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(hkt.getUTCDate()).padStart(2, "0");
  const hh = String(hkt.getUTCHours()).padStart(2, "0");
  const min = String(hkt.getUTCMinutes()).padStart(2, "0");
  return {
    date: `${yyyy}-${mm}-${dd}`,
    time: `${hh}:${min} HKT`
  };
}

function getDiffAddedText(commitRef, pathspecs, cwd) {
  try {
    const raw = runGit(["show", "--format=", "--unified=0", commitRef, "--", ...pathspecs], cwd);
    return raw
      .split(/\r?\n/)
      .filter((ln) => ln.startsWith("+") && !ln.startsWith("+++"))
      .map((ln) => ln.slice(1))
      .join("\n");
  } catch {
    return "";
  }
}

export function analyzeCommitDiff(commitRef = "HEAD", cwd = DEFAULT_REPO_ROOT) {
  let nsRaw = "";
  try {
    nsRaw = runGit(["diff-tree", "--root", "--no-commit-id", "--name-status", "-r", commitRef], cwd).trim();
  } catch {
    nsRaw = "";
  }

  const addedFiles = [];
  const modifiedFiles = [];
  const deletedFiles = [];

  for (const line of nsRaw.split(/\r?\n/)) {
    if (!line) continue;
    const parts = line.split("\t");
    if (parts.length < 2) continue;
    const status = parts[0].trim();
    const filePath = (parts.length >= 3 ? parts[2] : parts[1]).trim();
    if (filePath === CHANGELOG_REL_PATH) continue;
    if (status.startsWith("A")) {
      addedFiles.push(filePath);
    } else if (status.startsWith("D")) {
      deletedFiles.push(filePath);
    } else {
      modifiedFiles.push(filePath);
    }
  }

  const allFiles = [...addedFiles, ...modifiedFiles];
  const allTouchedFiles = [...allFiles, ...deletedFiles];
  if (allTouchedFiles.length === 0) {
    return { hasNonChangelogChanges: false, highlights: [], tagCandidates: [] };
  }

  const addedText = getDiffAddedText(commitRef, [".", `:!${CHANGELOG_REL_PATH}`], cwd);
  const highlights = [];
  const tagCandidates = [];

  // 1. Detect new standalone games under public/<game>/index.html
  const newGames = [...new Set(
    addedFiles
      .filter((p) => p.startsWith("public/") && p.endsWith("/index.html") && p.split("/").length === 3)
      .map((p) => p.split("/")[1])
  )].sort();
  if (newGames.length > 0) {
    highlights.push(`Added new game stage(s): ${newGames.join(", ")}`);
    tagCandidates.push("New Game");
  }

  // 1b. Detect updates to existing standalone game stages under public/<game>/index.html
  const updatedGames = [...new Set(
    allTouchedFiles
      .filter((p) => p.startsWith("public/") && p.split("/").length >= 3)
      .map((p) => p.split("/")[1])
      .filter((dir) =>
        !newGames.includes(dir) &&
        !["hub", "poh", "safari", "defend", "playground", "greenhouse", "live", "mp", "inbox", "padlet", "pinboard", "past-trial", "sprites"].includes(dir) &&
        fs.existsSync(path.join(cwd, "public", dir, "index.html"))
      )
  )].sort();
  if (updatedGames.length > 0) {
    const preview = updatedGames.slice(0, 4).join(", ") + (updatedGames.length > 4 ? "..." : "");
    highlights.push(`Updated game stage(s): ${preview}`);
    tagCandidates.push("Stage Update");
  }

  // 2. Detect DEFEND! Class Warfare updates
  const defendAdded = addedFiles.some((p) => p.startsWith("public/defend/") || p === "lib/warfare.js");
  const defendTouched = allTouchedFiles.some((p) => p.startsWith("public/defend/") || p === "lib/warfare.js");
  if (defendAdded) {
    if (addedFiles.includes("lib/warfare.js")) {
      highlights.push("Launched DEFEND! Class Warfare 3D mode & backend");
      tagCandidates.push("New Game");
    } else {
      highlights.push("Updated DEFEND! Class Warfare 3D mode");
      tagCandidates.push("DEFEND!");
    }
  } else if (defendTouched) {
    highlights.push("Updated DEFEND! Class Warfare 3D mode");
    tagCandidates.push("DEFEND!");
  }

  // 3. Detect 3D Safari Park updates
  const safariFiles = allTouchedFiles.filter((p) => p === "public/safari.html" || p.startsWith("public/safari/"));
  if (addedFiles.includes("public/safari/safari-3d-world.js")) {
    highlights.push("Launched 3D Safari Park zone & capture battles");
    tagCandidates.push("New Game");
  } else if (safariFiles.length > 0) {
    highlights.push("Updated 3D Safari Park zone, terrain & battles");
    tagCandidates.push("Safari");
  }

  // 4. Detect new API routes in worker.js
  const workerAdded = allTouchedFiles.includes("worker.js")
    ? getDiffAddedText(commitRef, ["worker.js"], cwd)
    : "";
  const newRoutes = [...new Set(
    [...workerAdded.matchAll(/"(\/api\/[a-zA-Z0-9/_-]+)"\s*:/g)].map((m) => m[1])
  )].sort();
  if (newRoutes.length > 0) {
    highlights.push(`Added API route(s): ${newRoutes.slice(0, 4).join(", ")}`);
  }

  // 5. Detect new exported functions in lib/
  const libAdded = getDiffAddedText(commitRef, ["lib/", `:!${CHANGELOG_REL_PATH}`], cwd);
  const newFuncs = [...new Set(
    [...libAdded.matchAll(/export\s+(?:async\s+)?function\s+([a-zA-Z0-9_]+)/g)].map((m) => m[1])
  )].sort();
  if (newFuncs.length > 0) {
    highlights.push(`Updated backend helpers (${newFuncs.slice(0, 4).join(", ")})`);
  }

  // 6. Detect MIDI / BGM / Synth updates
  const newMidis = addedFiles.filter((p) => p.endsWith(".mid")).map((p) => path.posix.basename(p));
  if (newMidis.length > 0) {
    const preview = newMidis.slice(0, 4).join(", ") + (newMidis.length > 4 ? "..." : "");
    highlights.push(`Added ${newMidis.length} OSRS MIDI track(s) (${preview})`);
    tagCandidates.push("Audio & MIDI");
  } else if (
    allTouchedFiles.some((p) =>
      ["public/hub/rs-midi-player.js", "public/hub/hub-bgm.js", "public/hub/xmas-midi.js"].includes(p)
    )
  ) {
    highlights.push("Updated OSRS MIDI synthesizer & site-wide BGM playback");
    tagCandidates.push("Audio & MIDI");
  }

  // 7. Detect Mega Shop sprites / items
  const newItems = allTouchedFiles
    .filter((p) => p.startsWith("public/hub/assets/items/"))
    .map((p) => path.posix.basename(p));
  if (newItems.length > 0) {
    highlights.push(`Upgraded ${newItems.length} Mega Shop sprite asset(s)`);
    tagCandidates.push("Mega Shop");
  } else if (allTouchedFiles.includes("public/shop-sprites.js") || allTouchedFiles.includes("public/hub/sprites.js")) {
    highlights.push("Updated Mega Shop sprite rendering pipeline");
    tagCandidates.push("Mega Shop");
  }

  // 8. Detect Fishing Zone & POH updates
  if (allTouchedFiles.includes("public/hub/fishing-zone.js") || allTouchedFiles.includes("lib/fishing-catalog.js")) {
    highlights.push("Updated Fishing Zone & catch tables");
    tagCandidates.push("Fishing");
  }
  if (allTouchedFiles.some((p) => p.startsWith("public/poh/") || p === "lib/poh.js")) {
    highlights.push("Updated Player-Owned House (POH)");
    tagCandidates.push("POH");
  }

  // 8b. Detect Playground, Greenhouse, LIVE, Multiplayer & Profile/Wardrobe updates
  if (allTouchedFiles.some((p) => p === "public/playground.html" || p.startsWith("public/playground/") || p === "lib/playground.js")) {
    highlights.push("Updated Playground 3D arenas & mini-games");
    tagCandidates.push("Playground");
  }
  if (allTouchedFiles.some((p) => p === "public/greenhouse.html" || p.startsWith("public/greenhouse/") || p === "lib/greenhouse.js")) {
    highlights.push("Updated Greenhouse 3D botany & planting");
    tagCandidates.push("Greenhouse");
  }
  if (allTouchedFiles.some((p) => p === "public/pinboard.html" || p.startsWith("public/pinboard/") || p === "lib/padlet.js")) {
    highlights.push("Updated Class Pinboard wall & sessions");
    tagCandidates.push("Pinboard");
  }
  if (allTouchedFiles.some((p) => p === "public/past-trial.html" || p.startsWith("public/past-trial/") || p === "lib/past-trial.js")) {
    highlights.push("Updated Past-Tense Trial arena");
    tagCandidates.push("Past Trial");
  }
  if (allTouchedFiles.some((p) => p === "public/live.html" || p.startsWith("public/live/") || p === "lib/live-reports.js")) {
    highlights.push("Updated Whole-Class LIVE stage & reports");
    tagCandidates.push("LIVE");
  }
  if (allTouchedFiles.some((p) => p === "public/mp.html" || p.startsWith("public/mp/") || p === "lib/mp.js" || p === "lib/mp-reports.js")) {
    highlights.push("Updated Multiplayer game room & reports");
    tagCandidates.push("Multiplayer");
  }
  if (allTouchedFiles.some((p) => p === "lib/wardrobe-catalog.js" || p === "public/hub/sprites-student.js" || p === "public/hub/sprites-wardrobe-layers.js")) {
    highlights.push("Updated Student Profile & 16-bit avatar wardrobe");
    tagCandidates.push("Profile");
  }

  // 9. Detect Seasonal / Neon HUD updates
  if (allTouchedFiles.includes("public/hub/bg-canvas.js") || allTouchedFiles.includes("public/hub/neon.css")) {
    highlights.push("Updated neon cabinet HUD & seasonal decorations");
    tagCandidates.push("Seasonal HUD");
  }

  // 10. Detect Class Pet updates
  if (allTouchedFiles.includes("lib/pet-catalog.js") || allTouchedFiles.includes("public/hub/class-pet.js")) {
    highlights.push("Updated Class Pet Sanctuary & multi-class support");
    tagCandidates.push("Class Pet");
  }

  // 11. Detect Database / Migrations / Worker updates
  const addedMigrations = addedFiles.filter((p) => p.startsWith("migrations/"));
  if (addedMigrations.length > 0) {
    highlights.push(`Added D1 migration(s): ${addedMigrations.map((p) => path.posix.basename(p)).join(", ")}`);
    tagCandidates.push("Backend Fix");
  }
  if (allTouchedFiles.includes("lib/db.js") || allTouchedFiles.includes("worker.js")) {
    if (addedText.includes("CREATE INDEX")) {
      highlights.push("Added D1 database indexes & query optimizations");
    } else if (addedText.includes("ensureHubTables") || addedText.includes("WeakMap")) {
      highlights.push("Optimized D1 schema initialization & auth caching");
    } else if (allTouchedFiles.includes("worker.js") && newRoutes.length === 0) {
      highlights.push("Updated Cloudflare Worker request/error handling");
    }
    if (tagCandidates.length === 0) {
      tagCandidates.push("Backend Fix");
    }
  }

  // 12. Detect UI / HTML updates
  if (
    highlights.length === 0 &&
    (allTouchedFiles.includes("public/index.html") || allTouchedFiles.includes("public/hub/app.js"))
  ) {
    highlights.push("Updated Hub UI & interactive controls");
  }

  // 13. Fallback to touched filenames
  if (highlights.length === 0 && allTouchedFiles.length > 0) {
    const shortNames = allTouchedFiles.slice(0, 4).map((p) => path.posix.basename(p));
    const suffix = allTouchedFiles.length > 4 ? " (+more)" : "";
    const verb = allFiles.length === 0 ? "Removed" : "Updated";
    highlights.push(`${verb} ${shortNames.join(", ")}${suffix}`);
  }

  return { hasNonChangelogChanges: true, highlights, tagCandidates };
}

export function inferTag(subject, diffTags = []) {
  const s = subject.trim();
  const match = s.match(/^([a-zA-Z0-9 _/-]{2,22}):\s*(.+)$/);
  if (match) {
    const rawPrefix = match[1].trim();
    const mapped = PREFIX_TAGS[rawPrefix.toLowerCase()];
    if (mapped) return mapped;
    return rawPrefix
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .slice(0, 20);
  }
  if (diffTags.length > 0) {
    return diffTags[0];
  }
  const low = s.toLowerCase();
  if (low.includes("hotfix")) return "Hotfix";
  if (low.includes("fix") || low.includes("bug")) return "Bug Fix";
  return "Update";
}

function withSingleTrailingPeriod(text) {
  return text.endsWith(".") ? text : `${text}.`;
}

export function buildSummary(subject, commitRef = "HEAD", cwd = DEFAULT_REPO_ROOT) {
  const cleanSubj = subject
    .trim()
    .replace(/^(feat|fix|hotfix|chore|docs|style|refactor|perf|security)\s*:\s*/i, "");
  const { hasNonChangelogChanges, highlights, tagCandidates } = analyzeCommitDiff(commitRef, cwd);
  const tag = inferTag(subject, tagCandidates);

  if (!hasNonChangelogChanges) {
    return { hasNonChangelogChanges: false, tag, summary: cleanSubj || subject.trim() };
  }

  if (cleanSubj.length >= 48) {
    return { hasNonChangelogChanges: true, tag, summary: cleanSubj };
  }

  if (highlights.length > 0) {
    const joined = highlights.join("; ");
    const summary = cleanSubj ? withSingleTrailingPeriod(`${cleanSubj} — ${joined}`) : withSingleTrailingPeriod(joined);
    return { hasNonChangelogChanges: true, tag, summary };
  }

  return { hasNonChangelogChanges: true, tag, summary: cleanSubj || subject.trim() };
}

function getCommitAddedChangelogRevs(commitRef, cwd) {
  const added = getDiffAddedText(commitRef, [CHANGELOG_REL_PATH], cwd);
  const revs = [];
  for (const m of added.matchAll(/^\s*rev:\s*(\d+)\s*,/gm)) {
    revs.push(Number.parseInt(m[1], 10));
  }
  return revs;
}

function parseChangelogMetadata(content) {
  const revs = [...content.matchAll(/\brev:\s*(\d+)/g)].map((m) => Number.parseInt(m[1], 10));
  const maxRev = revs.length > 0 ? Math.max(...revs) : 0;
  const hashes = new Set([...content.matchAll(/\bhash:\s*"([^"]+)"/g)].map((m) => m[1]));

  const topMatch = content.match(
    /(export const STAFF_CHANGELOG = \[\r?\n)([ \t]*\{\r?\n[ \t]*rev:\s*(\d+),\r?\n[ \t]*hash:\s*("(?:[^"\\]|\\.)*"),\r?\n[ \t]*date:\s*("(?:[^"\\]|\\.)*"),\r?\n[ \t]*time:\s*("(?:[^"\\]|\\.)*"),\r?\n[ \t]*tag:\s*("(?:[^"\\]|\\.)*"),\r?\n[ \t]*summary:\s*("(?:[^"\\]|\\.)*")\r?\n[ \t]*\})(,?\r?\n)/
  );

  let topEntry = null;
  if (topMatch) {
    topEntry = {
      rev: Number.parseInt(topMatch[3], 10),
      hash: JSON.parse(topMatch[4]),
      date: JSON.parse(topMatch[5]),
      time: JSON.parse(topMatch[6]),
      tag: JSON.parse(topMatch[7]),
      summary: JSON.parse(topMatch[8]),
      fullBlock: topMatch[2],
      blockStart: topMatch.index + topMatch[1].length,
      blockEnd: topMatch.index + topMatch[1].length + topMatch[2].length
    };
  }

  return { maxRev, hashes, topEntry };
}

function formatEntry({ rev, hash, date, time, tag, summary }, eol) {
  return [
    "  {",
    `    rev: ${rev},`,
    `    hash: ${JSON.stringify(hash)},`,
    `    date: ${JSON.stringify(date)},`,
    `    time: ${JSON.stringify(time)},`,
    `    tag: ${JSON.stringify(tag)},`,
    `    summary: ${JSON.stringify(summary)}`,
    "  }"
  ].join(eol);
}

function readCommitMeta(commitRef, cwd) {
  const raw = runGit(["log", "-1", "--format=%H%x1f%h%x1f%cI%x1f%aI%x1f%s", commitRef], cwd).replace(/\r?\n$/, "");
  const [fullHash, shortHash, committerIso, authorIso, subject] = raw.split("\x1f");
  return { fullHash, shortHash, committerIso, authorIso, subject };
}

export function updateChangelog({ cwd = DEFAULT_REPO_ROOT, changelogPath = path.join(cwd, CHANGELOG_REL_PATH) } = {}) {
  if (!fs.existsSync(changelogPath)) {
    throw new Error(`Changelog not found at ${changelogPath}`);
  }

  const content = fs.readFileSync(changelogPath, "utf8");
  const markerMatch = content.match(/export const STAFF_CHANGELOG = \[\r?\n/);
  if (!markerMatch) {
    throw new Error("Could not find STAFF_CHANGELOG array marker");
  }
  const eol = markerMatch[0].endsWith("\r\n") ? "\r\n" : "\n";

  const { maxRev, hashes, topEntry } = parseChangelogMetadata(content);
  const head = readCommitMeta("HEAD", cwd);
  const committerHkt = formatHktDateTime(head.committerIso);
  const authorHkt = formatHktDateTime(head.authorIso);
  const headAddedRevs = getCommitAddedChangelogRevs("HEAD", cwd);

  // If HEAD itself already added topEntry (e.g. manual re-run or user ran `git commit --amend`),
  // update that entry in place if needed instead of creating a duplicate rev.
  const topMatchesHeadTimestamp =
    topEntry &&
    ((topEntry.date === committerHkt.date && topEntry.time === committerHkt.time) ||
      (topEntry.date === authorHkt.date && topEntry.time === authorHkt.time));
  if (
    topEntry &&
    headAddedRevs.length === 1 &&
    headAddedRevs[0] === topEntry.rev &&
    (topEntry.hash === head.shortHash || topMatchesHeadTimestamp)
  ) {
    const built = buildSummary(head.subject, "HEAD", cwd);
    if (!built.hasNonChangelogChanges) {
      return { changed: false, added: [], updatedInPlace: false };
    }
    if (topEntry.tag === built.tag && topEntry.summary === built.summary) {
      return { changed: false, added: [], updatedInPlace: false };
    }
    const replacement = formatEntry(
      {
        rev: topEntry.rev,
        hash: topEntry.hash,
        date: committerHkt.date,
        time: committerHkt.time,
        tag: built.tag,
        summary: built.summary
      },
      eol
    );
    const updated = content.slice(0, topEntry.blockStart) + replacement + content.slice(topEntry.blockEnd);
    fs.writeFileSync(changelogPath, updated, "utf8");
    return {
      changed: true,
      added: [],
      updatedInPlace: true,
      rev: topEntry.rev,
      summary: built.summary
    };
  }

  // Collect recent unrecorded commits along first-parent history (catches up missed commits too).
  const revListRaw = runGit(["rev-list", "--first-parent", "--max-count=100", "HEAD"], cwd).trim();
  const commitHashes = revListRaw ? revListRaw.split(/\r?\n/) : [];
  const pending = [];

  for (let i = 0; i < commitHashes.length; i += 1) {
    const commitHash = commitHashes[i];
    const meta = i === 0 ? head : readCommitMeta(commitHash, cwd);
    if (hashes.has(meta.shortHash)) {
      break;
    }
    // For ancestors of HEAD, stop once we reach a commit that already added a changelog entry.
    if (i > 0 && getCommitAddedChangelogRevs(commitHash, cwd).length > 0) {
      break;
    }
    pending.push(meta);
  }

  if (pending.length === 0) {
    return { changed: false, added: [], updatedInPlace: false };
  }

  // Chronological oldest -> newest so rev numbers ascend with time
  pending.reverse();

  let nextRev = maxRev;
  const newEntriesNewestFirst = [];
  const addedRecords = [];

  for (const meta of pending) {
    const built = buildSummary(meta.subject, meta.fullHash, cwd);
    if (!built.hasNonChangelogChanges) {
      continue;
    }
    nextRev += 1;
    const hkt = formatHktDateTime(meta.committerIso);
    const record = {
      rev: nextRev,
      hash: meta.shortHash,
      date: hkt.date,
      time: hkt.time,
      tag: built.tag,
      summary: built.summary
    };
    addedRecords.push(record);
    newEntriesNewestFirst.unshift(record);
  }

  if (newEntriesNewestFirst.length === 0) {
    return { changed: false, added: [], updatedInPlace: false };
  }

  const insertAt = markerMatch.index + markerMatch[0].length;
  const renderedBlocks = newEntriesNewestFirst.map((entry) => `${formatEntry(entry, eol)},${eol}`).join("");
  const updated = content.slice(0, insertAt) + renderedBlocks + content.slice(insertAt);
  fs.writeFileSync(changelogPath, updated, "utf8");

  return {
    changed: true,
    added: addedRecords,
    updatedInPlace: false
  };
}

function main() {
  try {
    const result = updateChangelog();
    if (!result.changed) {
      return 0;
    }
    if (result.updatedInPlace) {
      console.log(`Updated lib/changelog.js rev ${result.rev} in place: ${result.summary}`);
      return 0;
    }
    for (const entry of result.added) {
      console.log(
        `Updated lib/changelog.js with rev ${entry.rev} (${entry.hash} · ${entry.date} ${entry.time}): ${entry.summary}`
      );
    }
    return 0;
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 1;
  }
}

const isEntrypoint = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isEntrypoint) {
  process.exitCode = main();
}
