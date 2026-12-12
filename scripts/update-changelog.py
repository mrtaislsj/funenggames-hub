#!/usr/bin/env python3
"""
Legacy Python entrypoint kept for compatibility; delegates to scripts/update-changelog.mjs.
"""
import os
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MJS_PATH = os.path.join(SCRIPT_DIR, "update-changelog.mjs")


def main():
    return subprocess.call(["node", MJS_PATH, *sys.argv[1:]])


if __name__ == "__main__":
    sys.exit(main())
