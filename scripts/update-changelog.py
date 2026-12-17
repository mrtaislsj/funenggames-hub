#!/usr/bin/env python3
"""Auto-updates lib/changelog.js with recent unrecorded git commits in Hong Kong Time (UTC+8).

Python 3.9+ stdlib fallback/companion to scripts/update-changelog.mjs so automatic
changelog updates work on macOS/Linux machines without Node.js installed.
Invoked automatically by .githooks/post-commit (with CHANGELOG_HOOK_RUNNING guard).
"""

from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import re
import subprocess
import sys

DEFAULT_REPO_ROOT = Path(__file__).resolve().parent.parent
CHANGELOG_REL_PATH = "lib/changelog.js"
HKT_TZ = timezone(timedelta(hours=8))

PREFIX_TAGS = {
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

NON_STAGE_PUBLIC_DIRS = {
    "hub",
    "poh",
    "safari",
    "defend",
    "playground",
    "greenhouse",
    "live",
    "mp",
    "inbox",
    "padlet",
    "pinboard",
    "past-trial",
    "sprites",
}

TOP_ENTRY_RE = re.compile(
    r"(export const STAFF_CHANGELOG = \[\r?\n)"
    r"([ \t]*\{\r?\n"
    r"[ \t]*rev:\s*(\d+),\r?\n"
    r'[ \t]*hash:\s*("(?:[^"\\]|\\.)*"),\r?\n'
    r'[ \t]*date:\s*("(?:[^"\\]|\\.)*"),\r?\n'
    r'[ \t]*time:\s*("(?:[^"\\]|\\.)*"),\r?\n'
    r'[ \t]*tag:\s*("(?:[^"\\]|\\.)*"),\r?\n'
    r'[ \t]*summary:\s*("(?:[^"\\]|\\.)*")\r?\n'
    r"[ \t]*\})(,?\r?\n)"
)


def run_git(args, cwd=DEFAULT_REPO_ROOT):
    proc = subprocess.run(
        ["git", "-c", "core.quotepath=false", *args],
        cwd=str(cwd),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=True,
    )
    return proc.stdout


def format_hkt_date_time(iso_date):
    normalized = iso_date[:-1] + "+00:00" if iso_date.endswith("Z") else iso_date
    dt = datetime.fromisoformat(normalized)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    hkt = dt.astimezone(HKT_TZ)
    return {
        "date": hkt.strftime("%Y-%m-%d"),
        "time": f"{hkt.strftime('%H:%M')} HKT",
    }


def get_diff_added_text(commit_ref, pathspecs, cwd):
    try:
        raw = run_git(["show", "--format=", "--unified=0", commit_ref, "--", *pathspecs], cwd)
    except subprocess.CalledProcessError:
        return ""
    lines = [
        ln[1:]
        for ln in raw.splitlines()
        if ln.startswith("+") and not ln.startswith("+++")
    ]
    return "\n".join(lines)


def analyze_commit_diff(commit_ref="HEAD", cwd=DEFAULT_REPO_ROOT):
    try:
        ns_raw = run_git(
            ["diff-tree", "--root", "--no-commit-id", "--name-status", "-r", commit_ref],
            cwd,
        ).strip()
    except subprocess.CalledProcessError:
        ns_raw = ""

    added_files = []
    modified_files = []
    deleted_files = []

    for line in ns_raw.splitlines():
        if not line:
            continue
        parts = line.split("\t")
        if len(parts) < 2:
            continue
        status = parts[0].strip()
        file_path = (parts[2] if len(parts) >= 3 else parts[1]).strip()
        if file_path == CHANGELOG_REL_PATH:
            continue
        if status.startswith("A"):
            added_files.append(file_path)
        elif status.startswith("D"):
            deleted_files.append(file_path)
        else:
            modified_files.append(file_path)

    all_files = [*added_files, *modified_files]
    all_touched = [*all_files, *deleted_files]
    if not all_touched:
        return {"hasNonChangelogChanges": False, "highlights": [], "tagCandidates": []}

    added_text = get_diff_added_text(commit_ref, [".", f":!{CHANGELOG_REL_PATH}"], cwd)
    highlights = []
    tag_candidates = []
    cwd_path = Path(cwd)

    # 1. Detect new standalone games under public/<game>/index.html
    new_games = sorted({
        p.split("/")[1]
        for p in added_files
        if p.startswith("public/") and p.endswith("/index.html") and len(p.split("/")) == 3
    })
    if new_games:
        highlights.append(f"Added new game stage(s): {', '.join(new_games)}")
        tag_candidates.append("New Game")

    # 1b. Detect updates to existing standalone game stages under public/<game>/index.html
    updated_games = sorted({
        p.split("/")[1]
        for p in all_touched
        if p.startswith("public/")
        and len(p.split("/")) >= 3
        and p.split("/")[1] not in new_games
        and p.split("/")[1] not in NON_STAGE_PUBLIC_DIRS
        and (cwd_path / "public" / p.split("/")[1] / "index.html").exists()
    })
    if updated_games:
        preview = ", ".join(updated_games[:4]) + ("..." if len(updated_games) > 4 else "")
        highlights.append(f"Updated game stage(s): {preview}")
        tag_candidates.append("Stage Update")

    # 2. Detect DEFEND! Class Warfare updates
    defend_added = any(p.startswith("public/defend/") or p == "lib/warfare.js" for p in added_files)
    defend_touched = any(p.startswith("public/defend/") or p == "lib/warfare.js" for p in all_touched)
    if defend_added:
        if "lib/warfare.js" in added_files:
            highlights.append("Launched DEFEND! Class Warfare 3D mode & backend")
            tag_candidates.append("New Game")
        else:
            highlights.append("Updated DEFEND! Class Warfare 3D mode")
            tag_candidates.append("DEFEND!")
    elif defend_touched:
        highlights.append("Updated DEFEND! Class Warfare 3D mode")
        tag_candidates.append("DEFEND!")

    # 3. Detect 3D Safari Park updates
    safari_files = [p for p in all_touched if p == "public/safari.html" or p.startswith("public/safari/")]
    if "public/safari/safari-3d-world.js" in added_files:
        highlights.append("Launched 3D Safari Park zone & capture battles")
        tag_candidates.append("New Game")
    elif safari_files:
        highlights.append("Updated 3D Safari Park zone, terrain & battles")
        tag_candidates.append("Safari")

    # 4. Detect new API routes in worker.js
    worker_added = get_diff_added_text(commit_ref, ["worker.js"], cwd) if "worker.js" in all_touched else ""
    new_routes = sorted(set(re.findall(r'"(/api/[a-zA-Z0-9/_-]+)"\s*:', worker_added)))
    if new_routes:
        highlights.append(f"Added API route(s): {', '.join(new_routes[:4])}")

    # 5. Detect new exported functions in lib/
    lib_added = get_diff_added_text(commit_ref, ["lib/", f":!{CHANGELOG_REL_PATH}"], cwd)
    new_funcs = sorted(set(re.findall(r"export\s+(?:async\s+)?function\s+([a-zA-Z0-9_]+)", lib_added)))
    if new_funcs:
        highlights.append(f"Updated backend helpers ({', '.join(new_funcs[:4])})")

    # 6. Detect MIDI / BGM / Synth updates
    new_midis = [Path(p).name for p in added_files if p.endswith(".mid")]
    if new_midis:
        preview = ", ".join(new_midis[:4]) + ("..." if len(new_midis) > 4 else "")
        highlights.append(f"Added {len(new_midis)} OSRS MIDI track(s) ({preview})")
        tag_candidates.append("Audio & MIDI")
    elif any(p in {"public/hub/rs-midi-player.js", "public/hub/hub-bgm.js", "public/hub/xmas-midi.js"} for p in all_touched):
        highlights.append("Updated OSRS MIDI synthesizer & site-wide BGM playback")
        tag_candidates.append("Audio & MIDI")

    # 7. Detect Mega Shop sprites / items
    new_items = [Path(p).name for p in all_touched if p.startswith("public/hub/assets/items/")]
    if new_items:
        highlights.append(f"Upgraded {len(new_items)} Mega Shop sprite asset(s)")
        tag_candidates.append("Mega Shop")
    elif "public/shop-sprites.js" in all_touched or "public/hub/sprites.js" in all_touched:
        highlights.append("Updated Mega Shop sprite rendering pipeline")
        tag_candidates.append("Mega Shop")

    # 8. Detect Fishing Zone & POH updates
    if "public/hub/fishing-zone.js" in all_touched or "lib/fishing-catalog.js" in all_touched:
        highlights.append("Updated Fishing Zone & catch tables")
        tag_candidates.append("Fishing")
    if any(p.startswith("public/poh/") or p == "lib/poh.js" for p in all_touched):
        highlights.append("Updated Player-Owned House (POH)")
        tag_candidates.append("POH")

    # 8b. Detect Playground, Greenhouse, LIVE, Multiplayer & Profile/Wardrobe updates
    if any(p == "public/playground.html" or p.startswith("public/playground/") or p == "lib/playground.js" for p in all_touched):
        highlights.append("Updated Playground 3D arenas & mini-games")
        tag_candidates.append("Playground")
    if any(p == "public/greenhouse.html" or p.startswith("public/greenhouse/") or p == "lib/greenhouse.js" for p in all_touched):
        highlights.append("Updated Greenhouse 3D botany & planting")
        tag_candidates.append("Greenhouse")
    if any(p == "public/pinboard.html" or p.startswith("public/pinboard/") or p == "lib/padlet.js" for p in all_touched):
        highlights.append("Updated Class Pinboard wall & sessions")
        tag_candidates.append("Pinboard")
    if any(p == "public/past-trial.html" or p.startswith("public/past-trial/") or p == "lib/past-trial.js" for p in all_touched):
        highlights.append("Updated Past-Tense Trial arena")
        tag_candidates.append("Past Trial")
    if any(p == "public/live.html" or p.startswith("public/live/") or p == "lib/live-reports.js" for p in all_touched):
        highlights.append("Updated Whole-Class LIVE stage & reports")
        tag_candidates.append("LIVE")
    if any(p == "public/mp.html" or p.startswith("public/mp/") or p in {"lib/mp.js", "lib/mp-reports.js"} for p in all_touched):
        highlights.append("Updated Multiplayer game room & reports")
        tag_candidates.append("Multiplayer")
    if any(p in {"lib/wardrobe-catalog.js", "public/hub/sprites-student.js", "public/hub/sprites-wardrobe-layers.js"} for p in all_touched):
        highlights.append("Updated Student Profile & 16-bit avatar wardrobe")
        tag_candidates.append("Profile")

    # 9. Detect Seasonal / Neon HUD updates
    if "public/hub/bg-canvas.js" in all_touched or "public/hub/neon.css" in all_touched:
        highlights.append("Updated neon cabinet HUD & seasonal decorations")
        tag_candidates.append("Seasonal HUD")

    # 10. Detect Class Pet updates
    if "lib/pet-catalog.js" in all_touched or "public/hub/class-pet.js" in all_touched:
        highlights.append("Updated Class Pet Sanctuary & multi-class support")
        tag_candidates.append("Class Pet")

    # 11. Detect Database / Migrations / Worker updates
    added_migrations = [p for p in added_files if p.startswith("migrations/")]
    if added_migrations:
        highlights.append(f"Added D1 migration(s): {', '.join(Path(p).name for p in added_migrations)}")
        tag_candidates.append("Backend Fix")
    if "lib/db.js" in all_touched or "worker.js" in all_touched:
        if "CREATE INDEX" in added_text:
            highlights.append("Added D1 database indexes & query optimizations")
        elif "ensureHubTables" in added_text or "WeakMap" in added_text:
            highlights.append("Optimized D1 schema initialization & auth caching")
        elif "worker.js" in all_touched and not new_routes:
            highlights.append("Updated Cloudflare Worker request/error handling")
        if not tag_candidates:
            tag_candidates.append("Backend Fix")

    # 12. Detect UI / HTML updates
    if not highlights and ("public/index.html" in all_touched or "public/hub/app.js" in all_touched):
        highlights.append("Updated Hub UI & interactive controls")

    # 13. Fallback to touched filenames
    if not highlights and all_touched:
        short_names = [Path(p).name for p in all_touched[:4]]
        suffix = " (+more)" if len(all_touched) > 4 else ""
        verb = "Removed" if not all_files else "Updated"
        highlights.append(f"{verb} {', '.join(short_names)}{suffix}")

    return {"hasNonChangelogChanges": True, "highlights": highlights, "tagCandidates": tag_candidates}


def infer_tag(subject, diff_tags=None):
    diff_tags = diff_tags or []
    s = subject.strip()
    m = re.match(r"^([a-zA-Z0-9 _/-]{2,22}):\s*(.+)$", s)
    if m:
        raw_prefix = m.group(1).strip()
        mapped = PREFIX_TAGS.get(raw_prefix.lower())
        if mapped:
            return mapped
        return re.sub(r"\b\w", lambda ch: ch.group(0).upper(), raw_prefix)[:20]
    if diff_tags:
        return diff_tags[0]
    low = s.lower()
    if "hotfix" in low:
        return "Hotfix"
    if "fix" in low or "bug" in low:
        return "Bug Fix"
    return "Update"


def with_single_trailing_period(text):
    return text if text.endswith(".") else f"{text}."


def build_summary(subject, commit_ref="HEAD", cwd=DEFAULT_REPO_ROOT):
    clean_subj = re.sub(
        r"^(feat|fix|hotfix|chore|docs|style|refactor|perf|security)\s*:\s*",
        "",
        subject.strip(),
        flags=re.IGNORECASE,
    )
    info = analyze_commit_diff(commit_ref, cwd)
    tag = infer_tag(subject, info["tagCandidates"])

    if not info["hasNonChangelogChanges"]:
        return {"hasNonChangelogChanges": False, "tag": tag, "summary": clean_subj or subject.strip()}
    if len(clean_subj) >= 48:
        return {"hasNonChangelogChanges": True, "tag": tag, "summary": clean_subj}
    if info["highlights"]:
        joined = "; ".join(info["highlights"])
        summary = (
            with_single_trailing_period(f"{clean_subj} — {joined}")
            if clean_subj
            else with_single_trailing_period(joined)
        )
        return {"hasNonChangelogChanges": True, "tag": tag, "summary": summary}
    return {"hasNonChangelogChanges": True, "tag": tag, "summary": clean_subj or subject.strip()}


def get_commit_added_changelog_revs(commit_ref, cwd):
    added = get_diff_added_text(commit_ref, [CHANGELOG_REL_PATH], cwd)
    return [int(m.group(1)) for m in re.finditer(r"^\s*rev:\s*(\d+)\s*,", added, flags=re.MULTILINE)]


def parse_changelog_metadata(content):
    revs = [int(m.group(1)) for m in re.finditer(r"\brev:\s*(\d+)", content)]
    max_rev = max(revs) if revs else 0
    hashes = {m.group(1) for m in re.finditer(r'\bhash:\s*"([^"]+)"', content)}

    top_entry = None
    top_match = TOP_ENTRY_RE.search(content)
    if top_match:
        block_start = top_match.start() + len(top_match.group(1))
        block_end = block_start + len(top_match.group(2))
        top_entry = {
            "rev": int(top_match.group(3)),
            "hash": json.loads(top_match.group(4)),
            "date": json.loads(top_match.group(5)),
            "time": json.loads(top_match.group(6)),
            "tag": json.loads(top_match.group(7)),
            "summary": json.loads(top_match.group(8)),
            "blockStart": block_start,
            "blockEnd": block_end,
        }
    return {"maxRev": max_rev, "hashes": hashes, "topEntry": top_entry}


def format_entry(entry, eol):
    def js_str(val):
        return json.dumps(val, ensure_ascii=False)

    return eol.join([
        "  {",
        f"    rev: {entry['rev']},",
        f"    hash: {js_str(entry['hash'])},",
        f"    date: {js_str(entry['date'])},",
        f"    time: {js_str(entry['time'])},",
        f"    tag: {js_str(entry['tag'])},",
        f"    summary: {js_str(entry['summary'])}",
        "  }",
    ])


def read_commit_meta(commit_ref, cwd):
    raw = run_git(["log", "-1", "--format=%H%x1f%h%x1f%cI%x1f%aI%x1f%s", commit_ref], cwd).rstrip("\r\n")
    full_hash, short_hash, committer_iso, author_iso, subject = raw.split("\x1f", 4)
    return {
        "fullHash": full_hash,
        "shortHash": short_hash,
        "committerIso": committer_iso,
        "authorIso": author_iso,
        "subject": subject,
    }


def write_utf8_exact(path, text):
    with open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write(text)


def update_changelog(cwd=DEFAULT_REPO_ROOT, changelog_path=None):
    cwd_path = Path(cwd)
    target_path = Path(changelog_path) if changelog_path else cwd_path / CHANGELOG_REL_PATH
    if not target_path.exists():
        raise FileNotFoundError(f"Changelog not found at {target_path}")

    with open(target_path, "r", encoding="utf-8", newline="") as fh:
        content = fh.read()
    marker_match = re.search(r"export const STAFF_CHANGELOG = \[\r?\n", content)
    if not marker_match:
        raise ValueError("Could not find STAFF_CHANGELOG array marker")
    eol = "\r\n" if marker_match.group(0).endswith("\r\n") else "\n"

    meta_info = parse_changelog_metadata(content)
    max_rev = meta_info["maxRev"]
    hashes = meta_info["hashes"]
    top_entry = meta_info["topEntry"]

    head = read_commit_meta("HEAD", cwd_path)
    committer_hkt = format_hkt_date_time(head["committerIso"])
    author_hkt = format_hkt_date_time(head["authorIso"])
    head_added_revs = get_commit_added_changelog_revs("HEAD", cwd_path)

    top_matches_ts = bool(
        top_entry
        and (
            (top_entry["date"] == committer_hkt["date"] and top_entry["time"] == committer_hkt["time"])
            or (top_entry["date"] == author_hkt["date"] and top_entry["time"] == author_hkt["time"])
        )
    )
    if (
        top_entry
        and len(head_added_revs) == 1
        and head_added_revs[0] == top_entry["rev"]
        and (top_entry["hash"] == head["shortHash"] or top_matches_ts)
    ):
        built = build_summary(head["subject"], "HEAD", cwd_path)
        if not built["hasNonChangelogChanges"]:
            return {"changed": False, "added": [], "updatedInPlace": False}
        if top_entry["tag"] == built["tag"] and top_entry["summary"] == built["summary"]:
            return {"changed": False, "added": [], "updatedInPlace": False}
        replacement = format_entry(
            {
                "rev": top_entry["rev"],
                "hash": top_entry["hash"],
                "date": committer_hkt["date"],
                "time": committer_hkt["time"],
                "tag": built["tag"],
                "summary": built["summary"],
            },
            eol,
        )
        updated = content[: top_entry["blockStart"]] + replacement + content[top_entry["blockEnd"] :]
        write_utf8_exact(target_path, updated)
        return {
            "changed": True,
            "added": [],
            "updatedInPlace": True,
            "rev": top_entry["rev"],
            "summary": built["summary"],
        }

    rev_list_raw = run_git(["rev-list", "--first-parent", "--max-count=100", "HEAD"], cwd_path).strip()
    commit_hashes = rev_list_raw.splitlines() if rev_list_raw else []
    pending = []

    for i, commit_hash in enumerate(commit_hashes):
        meta = head if i == 0 else read_commit_meta(commit_hash, cwd_path)
        if meta["shortHash"] in hashes:
            break
        if i > 0 and get_commit_added_changelog_revs(commit_hash, cwd_path):
            break
        pending.append(meta)

    if not pending:
        return {"changed": False, "added": [], "updatedInPlace": False}

    pending.reverse()
    next_rev = max_rev
    newest_first = []
    added_records = []

    for meta in pending:
        built = build_summary(meta["subject"], meta["fullHash"], cwd_path)
        if not built["hasNonChangelogChanges"]:
            continue
        next_rev += 1
        hkt = format_hkt_date_time(meta["committerIso"])
        record = {
            "rev": next_rev,
            "hash": meta["shortHash"],
            "date": hkt["date"],
            "time": hkt["time"],
            "tag": built["tag"],
            "summary": built["summary"],
        }
        added_records.append(record)
        newest_first.insert(0, record)

    if not newest_first:
        return {"changed": False, "added": [], "updatedInPlace": False}

    insert_at = marker_match.end()
    rendered_blocks = "".join(f"{format_entry(entry, eol)},{eol}" for entry in newest_first)
    updated = content[:insert_at] + rendered_blocks + content[insert_at:]
    write_utf8_exact(target_path, updated)
    return {"changed": True, "added": added_records, "updatedInPlace": False}


def main():
    try:
        result = update_changelog()
        if not result["changed"]:
            return 0
        if result["updatedInPlace"]:
            print(f"Updated lib/changelog.js rev {result['rev']} in place: {result['summary']}")
            return 0
        for entry in result["added"]:
            print(
                f"Updated lib/changelog.js with rev {entry['rev']} ({entry['hash']} · {entry['date']} {entry['time']}): {entry['summary']}"
            )
        return 0
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
