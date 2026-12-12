#!/usr/bin/env python3
"""Regenerate web/data.json.gz.b64 from glosses.jsonl in the repo root.

Keeps lowercase single word entries of any length. Proper names, phrases
and proverbs are left out. For words longer than 12 letters, meanings that
only describe an inflected form are also left out, so long compounds show
their base form meaning. Up to three meanings per entry are kept.
"""
import base64
import gzip
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(__file__).resolve().parent / "data.json.gz.b64"

KEEP_POS = {
    "noun", "verb", "adj", "adv", "intj", "postp", "pron", "num",
    "conj", "contraction", "prep", "det", "particle",
}

INFLECTED = re.compile(
    r"(\b(singular|plural) of\b|possessive form|alternative form of|"
    r"inflection of|participle of|infinitive of|connegative of|"
    r"^(first|second|third)-person\b|form of [a-zåäö])",
    re.IGNORECASE,
)


def main():
    entries = []
    seen = set()
    with open(ROOT / "glosses.jsonl", encoding="utf-8") as f:
        for line in f:
            row = json.loads(line)
            word = row["word"]
            if word != word.lower() or " " in word:
                continue
            if row["pos"] not in KEEP_POS:
                continue
            if len(word) <= 12:
                # Keep the original short word coverage as it was.
                meanings = [
                    m for m in row["meanings"]
                    if not re.search(r"\b(singular|plural) of\b", m, re.I)
                ][:3]
                if not meanings:
                    continue
            else:
                meanings = [m for m in row["meanings"] if not INFLECTED.search(m)][:3]
                if not meanings:
                    continue
            key = (word, row["pos"])
            if key in seen:
                continue
            seen.add(key)
            entries.append([word, row["pos"], meanings])

    entries.sort(key=lambda e: e[0])
    raw = json.dumps(entries, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    encoded = base64.encodebytes(gzip.compress(raw, 9)).decode("ascii")
    OUT.write_text(encoded, encoding="ascii")
    longest = max(len(e[0]) for e in entries)
    print(f"entries: {len(entries)}")
    print(f"longest word: {longest} letters")
    print(f"json bytes: {len(raw)}")
    print(f"encoded bytes: {len(encoded)}")


if __name__ == "__main__":
    main()
