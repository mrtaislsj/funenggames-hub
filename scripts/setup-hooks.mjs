#!/usr/bin/env node
/**
 * Configures Git to use the tracked .githooks directory and installs a fallback
 * post-commit hook in .git/hooks so automatic changelog updates work on every machine.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.dirname(__dirname);

function ensureLfAndExecutable(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, "utf8");
  const normalized = raw.replace(/\r\n/g, "\n");
  if (normalized !== raw) {
    fs.writeFileSync(filePath, normalized, "utf8");
  }
  try {
    fs.chmodSync(filePath, 0o755);
  } catch {
    // Ignore chmod failures on filesystems that do not support POSIX modes.
  }
}

function main() {
  let gitDir = "";
  try {
    gitDir = execFileSync("git", ["rev-parse", "--git-dir"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
  } catch {
    return 0;
  }

  if (!gitDir) return 0;

  let configuredHooksPath = false;
  try {
    execFileSync("git", ["config", "core.hooksPath", ".githooks"], {
      cwd: REPO_ROOT,
      stdio: "ignore"
    });
    configuredHooksPath = true;
  } catch {
    // May be blocked in read-only/.git-restricted sandboxes.
  }

  const hookFile = path.join(REPO_ROOT, ".githooks", "post-commit");
  try {
    ensureLfAndExecutable(hookFile);
  } catch {
    // Ignore if workspace is read-only.
  }

  const resolvedGitDir = path.isAbsolute(gitDir) ? gitDir : path.join(REPO_ROOT, gitDir);
  const fallbackHooksDir = path.join(resolvedGitDir, "hooks");
  let installedFallbackHook = false;
  if (fs.existsSync(fallbackHooksDir)) {
    const fallbackPostCommit = path.join(fallbackHooksDir, "post-commit");
    const wrapper = [
      "#!/bin/sh",
      'REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"',
      'exec "$REPO_ROOT/.githooks/post-commit" "$@"',
      ""
    ].join("\n");
    try {
      fs.writeFileSync(fallbackPostCommit, wrapper, "utf8");
      try {
        fs.chmodSync(fallbackPostCommit, 0o755);
      } catch {
        // Ignore on Windows.
      }
      installedFallbackHook = true;
    } catch {
      // Ignore if .git/hooks is protected by sandbox/permissions.
    }
  }

  if (!configuredHooksPath && !installedFallbackHook) {
    console.warn("Note: could not write .git/config or .git/hooks; run `git config core.hooksPath .githooks` outside restricted sandboxes.");
  }

  return 0;
}

process.exitCode = main();
