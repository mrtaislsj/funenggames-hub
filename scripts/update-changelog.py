#!/usr/bin/env python3
"""
Auto-updates lib/changelog.js with the latest git commit in Hong Kong Time (UTC+8).
Automatically generates a descriptive summary from the commit's actual changed files
and diff whenever the commit subject is brief (e.g. 'hotfix', 'hud fix', 'update').
Invoked automatically by .githooks/post-commit (with CHANGELOG_HOOK_RUNNING guard).
"""
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone, timedelta

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHANGELOG_PATH = os.path.join(REPO_ROOT, "lib", "changelog.js")
HKT = timezone(timedelta(hours=8))


def git(*args):
    return subprocess.check_output(["git", *args], cwd=REPO_ROOT, text=True).strip()


def analyze_commit_diff(commit_ref="HEAD"):
    """Inspect changed files and diff lines to build a descriptive summary & tag."""
    try:
        ns_raw = git("diff-tree", "--no-commit-id", "--name-status", "-r", commit_ref)
    except Exception:
        ns_raw = ""

    added_files = []
    modified_files = []
    for line in ns_raw.splitlines():
        parts = line.split("\t", 1)
        if len(parts) != 2:
            continue
        status, path = parts[0].strip(), parts[1].strip()
        if path == "lib/changelog.js":
            continue
        if status.startswith("A"):
            added_files.append(path)
        elif status.startswith("M"):
            modified_files.append(path)

    all_files = added_files + modified_files

    try:
        diff_raw = git("show", "--format=", "--unified=0", commit_ref, "--", ".", ":!lib/changelog.js")
    except Exception:
        diff_raw = ""

    added_lines = [ln[1:] for ln in diff_raw.splitlines() if ln.startswith("+") and not ln.startswith("+++")]
    added_text = "\n".join(added_lines)

    highlights = []
    tag_candidates = []

    # 1. Detect new games added under public/<game>/index.html
    new_games = sorted({
        p.split("/")[1]
        for p in added_files
        if p.startswith("public/") and p.endswith("/index.html") and p.count("/") == 2
    })
    if new_games:
        highlights.append(f"Added new game stage(s): {', '.join(new_games)}")
        tag_candidates.append("New Game")

    # 2. Detect new API routes in worker.js
    new_routes = sorted(set(re.findall(r'"(/api/[a-zA-Z0-9/_-]+)"\s*:', added_text)))
    if new_routes:
        highlights.append(f"Added API route(s): {', '.join(new_routes[:4])}")

    # 3. Detect new exported functions in lib/
    try:
        lib_diff = git("show", "--format=", "--unified=0", commit_ref, "--", "lib/", ":!lib/changelog.js")
    except Exception:
        lib_diff = ""
    lib_added = "\n".join(ln[1:] for ln in lib_diff.splitlines() if ln.startswith("+") and not ln.startswith("+++"))
    new_funcs = sorted(set(re.findall(r"export\s+(?:async\s+)?function\s+([a-zA-Z0-9_]+)", lib_added)))
    if new_funcs:
        highlights.append(f"Updated backend helpers ({', '.join(new_funcs[:4])})")

    # 4. Detect MIDI / BGM / Synth updates
    new_midis = [os.path.basename(p) for p in added_files if p.endswith(".mid")]
    if new_midis:
        highlights.append(f"Added {len(new_midis)} OSRS MIDI track(s) ({', '.join(new_midis[:4])}{'...' if len(new_midis) > 4 else ''})")
        tag_candidates.append("Audio & MIDI")
    elif "public/hub/rs-midi-player.js" in all_files or "public/hub/hub-bgm.js" in all_files or "public/hub/xmas-midi.js" in all_files:
        highlights.append("Updated OSRS MIDI synthesizer & site-wide BGM playback")
        tag_candidates.append("Audio & MIDI")

    # 5. Detect Shop sprites / items
    new_items = [os.path.basename(p) for p in all_files if p.startswith("public/hub/assets/items/")]
    if new_items:
        highlights.append(f"Upgraded {len(new_items)} Mega Shop sprite asset(s)")
        tag_candidates.append("Mega Shop")
    elif "public/shop-sprites.js" in all_files or "public/hub/sprites.js" in all_files:
        highlights.append("Updated Mega Shop sprite rendering pipeline")
        tag_candidates.append("Mega Shop")

    # 6. Detect Seasonal / Neon HUD updates (ignore 1-line ?v= import bumps)
    if any(p in all_files for p in ("public/hub/bg-canvas.js", "public/hub/neon.css")):
        highlights.append("Updated neon cabinet HUD & seasonal decorations")
        tag_candidates.append("Seasonal HUD")

    # 7. Detect Class Pet / Multi-class updates
    if "lib/pet-catalog.js" in all_files or "public/hub/class-pet.js" in all_files:
        highlights.append("Updated Class Pet Sanctuary & multi-class support")
        tag_candidates.append("Class Pet")

    # 8. Detect Database / Worker updates
    if "lib/db.js" in all_files or "worker.js" in all_files:
        if "CREATE INDEX" in added_text:
            highlights.append("Added D1 database indexes & query optimizations")
        elif "ensureHubTables" in added_text or "WeakMap" in added_text:
            highlights.append("Optimized D1 schema initialization & auth caching")
        elif "worker.js" in all_files and not new_routes:
            highlights.append("Updated Cloudflare Worker request/error handling")
        if not tag_candidates:
            tag_candidates.append("Backend Fix")

    # 9. Detect UI / HTML updates
    if "public/index.html" in all_files or "public/hub/app.js" in all_files:
        if not highlights:
            highlights.append("Updated Hub UI & interactive controls")

    if not highlights and all_files:
        short_names = [os.path.basename(p) for p in all_files[:4]]
        highlights.append(f"Updated {', '.join(short_names)}{' (+more)' if len(all_files) > 4 else ''}")

    return highlights, tag_candidates


def infer_tag(subject: str, diff_tags: list[str]) -> str:
    s = subject.strip()
    m = re.match(r"^([a-zA-Z0-9 _/-]{2,22}):\s*(.+)$", s)
    if m:
        prefix = m.group(1).strip().lower()
        mapping = {
            "feat": "Feature",
            "fix": "Bug Fix",
            "hotfix": "Hotfix",
            "chore": "Maintenance",
            "docs": "Docs",
            "style": "UI / Art",
            "refactor": "Refactor",
            "perf": "Performance",
            "security": "Security",
        }
        return mapping.get(prefix, m.group(1).strip().title()[:20])
    if diff_tags:
        return diff_tags[0]
    low = s.lower()
    if "hotfix" in low:
        return "Hotfix"
    if "fix" in low or "bug" in low:
        return "Bug Fix"
    return "Update"


def build_summary(subject: str, commit_ref="HEAD") -> tuple[str, str]:
    clean_subj = re.sub(r"^(feat|fix|hotfix|chore|docs|style|refactor|perf|security)\s*:\s*", "", subject.strip(), flags=re.I)
    highlights, diff_tags = analyze_commit_diff(commit_ref)
    tag = infer_tag(subject, diff_tags)

    # If the commit message is already detailed (>= 48 chars), keep it as-is
    if len(clean_subj) >= 48:
        return tag, clean_subj

    # Otherwise combine the short commit title with the auto-generated diff summary
    if highlights:
        joined = "; ".join(highlights)
        if clean_subj:
            return tag, f"{clean_subj} — {joined}."
        return tag, f"{joined}."
    return tag, clean_subj or subject.strip()


def main():
    if not os.path.exists(CHANGELOG_PATH):
        print(f"Changelog not found at {CHANGELOG_PATH}", file=sys.stderr)
        return 1

    raw = git("log", "-1", "--format=%h%x1f%cI%x1f%s")
    short_hash, iso_date, subject = raw.split("\x1f", 2)

    with open(CHANGELOG_PATH, "r", encoding="utf-8") as f:
        content = f.read()

    # Skip if this commit hash is already recorded
    if f'hash: "{short_hash}"' in content:
        return 0

    revs = [int(n) for n in re.findall(r"\brev:\s*(\d+)", content)]
    next_rev = (max(revs) + 1) if revs else 1

    dt = datetime.fromisoformat(iso_date).astimezone(HKT)
    date_str = dt.strftime("%Y-%m-%d")
    time_str = dt.strftime("%H:%M HKT")
    tag, summary = build_summary(subject, "HEAD")

    entry = (
        "  {\n"
        f"    rev: {next_rev},\n"
        f"    hash: {json.dumps(short_hash, ensure_ascii=False)},\n"
        f"    date: {json.dumps(date_str, ensure_ascii=False)},\n"
        f"    time: {json.dumps(time_str, ensure_ascii=False)},\n"
        f"    tag: {json.dumps(tag, ensure_ascii=False)},\n"
        f"    summary: {json.dumps(summary, ensure_ascii=False)}\n"
        "  },\n"
    )

    marker = "export const STAFF_CHANGELOG = [\n"
    idx = content.find(marker)
    if idx == -1:
        print("Could not find STAFF_CHANGELOG array marker", file=sys.stderr)
        return 1

    insert_at = idx + len(marker)
    updated = content[:insert_at] + entry + content[insert_at:]

    with open(CHANGELOG_PATH, "w", encoding="utf-8") as f:
        f.write(updated)

    print(f"Updated lib/changelog.js with rev {next_rev} ({short_hash} · {date_str} {time_str}): {summary}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
