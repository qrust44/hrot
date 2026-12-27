#!/usr/bin/env python3
"""Shared rules for every Hrot project live in tools/rules/shared.md.
  python3 tools/rules/sync.py --check              -> compares the block in each project's CLAUDE.md on GitHub
  python3 tools/rules/sync.py --apply FILE...      -> puts the current block into local CLAUDE.md files
The weekly run of .github/workflows/check.yml does --check."""
import re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BLOCK = (ROOT / "tools/rules/shared.md").read_text(encoding="utf-8").strip()
REPOS = ["sousto", "panev", "hraz", "kujon", "unruled", "tertius"]
PAT = re.compile(r"<!-- společná pravidla: začátek.*?<!-- společná pravidla: konec -->", re.S)


def block_of(text):
    m = PAT.search(text)
    return m.group(0).strip() if m else None


def check():
    bad = 0
    local = block_of((ROOT / "CLAUDE.md").read_text(encoding="utf-8"))
    if local != BLOCK:
        print("hrot: CLAUDE.md does not hold the current block"); bad += 1
    for r in REPOS:
        url = f"https://raw.githubusercontent.com/qrust44/{r}/main/CLAUDE.md"
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "hrot-rules"}), timeout=20) as f:
                b = block_of(f.read().decode("utf-8"))
        except Exception as e:
            print(f"{r}: can't read CLAUDE.md ({e})"); bad += 1; continue
        if b is None:
            print(f"{r}: no shared block"); bad += 1
        elif b != BLOCK:
            print(f"{r}: shared block differs"); bad += 1
        else:
            print(f"{r}: ok")
    sys.exit(1 if bad else 0)


def apply(files):
    for f in files:
        p = Path(f)
        s = p.read_text(encoding="utf-8") if p.exists() else ""
        s = PAT.sub(lambda m: BLOCK, s) if PAT.search(s) else s.rstrip("\n") + ("\n\n" if s.strip() else "") + BLOCK + "\n"
        p.write_text(s, encoding="utf-8")
        print("updated", p)


if __name__ == "__main__":
    if "--apply" in sys.argv:
        apply(sys.argv[sys.argv.index("--apply") + 1:])
    else:
        check()
