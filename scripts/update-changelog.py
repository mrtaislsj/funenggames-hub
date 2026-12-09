#!/usr/bin/env python3
"""
Auto-updates lib/changelog.js with the latest git commit in Hong Kong Time (UTC+8).
Invoked automatically by .git/hooks/post-commit (with CHANGELOG_HOOK_RUNNING guard).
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


def infer_tag(subject: str) -> str:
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
    low = s.lower()
    if "hotfix" in low:
        return "Hotfix"
    if "fix" in low or "bug" in low:
        return "Bug Fix"
    if "xmas" in low or "christmas" in low or "lny" in low or "neon" in low:
        return "Seasonal HUD"
    if "shop" in low or "sprite" in low:
        return "Mega Shop"
    if "teacher" in low or "admin" in low:
        return "Teacher Console"
    if "pet" in low:
        return "Class Pet"
    return "Update"


def clean_summary(subject: str) -> str:
    s = subject.strip()
    s = re.sub(r"^(feat|fix|hotfix|chore|docs|style|refactor|perf|security)\s*:\s*", "", s, flags=re.I)
    return s or subject.strip()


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

    # Find highest rev number
    revs = [int(n) for n in re.findall(r"\brev:\s*(\d+)", content)]
    next_rev = (max(revs) + 1) if revs else 1

    dt = datetime.fromisoformat(iso_date).astimezone(HKT)
    date_str = dt.strftime("%Y-%m-%d")
    time_str = dt.strftime("%H:%M HKT")
    tag = infer_tag(subject)
    summary = clean_summary(subject)

    entry = (
        "  {\n"
        f"    rev: {next_rev},\n"
        f"    hash: {json.dumps(short_hash)},\n"
        f"    date: {json.dumps(date_str)},\n"
        f"    time: {json.dumps(time_str)},\n"
        f"    tag: {json.dumps(tag)},\n"
        f"    summary: {json.dumps(summary)}\n"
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

    print(f"Updated lib/changelog.js with rev {next_rev} ({short_hash} · {date_str} {time_str})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
