"""Build data/algomaster/{dsa,lld,system-design}.yaml from the raw scrape plus our bank and lesson table.

Usage: python -I tools/algomaster/build.py <raw-dir> [repo-root]

Stores only titles, section names, order, difficulty and URLs. Prints counts and the unmatched items.
"""
import datetime
import json
import re
import sys
from pathlib import Path

import yaml

FETCHED = datetime.date(2026, 12, 11)
AM = "https://algomaster.io"
DSA_FALLBACK = AM + "/practice/dsa-patterns"
LLD_PAGE = AM + "/learn/lld"
SD_PAGE = AM + "/learn/system-design"
LEETCODE = "https://leetcode.com/problems/"


def kebab(text):
    text = re.sub(r"['\u2019]", "", text.lower())
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def norm(text):
    """Exact-match key: case, punctuation, '&' vs 'and', parentheticals and the articles a/an/the are ignored."""
    text = re.sub(r"\([^)]*\)", " ", text.lower()).replace("&", " and ")
    return re.sub(r"[^a-z0-9]", "", re.sub(r"\b(a|an|the)\b", " ", text))


def load_bank(root):
    by_leetcode, by_title = {}, {}
    for path in sorted((root / "data/questions").rglob("*.yaml")):
        q = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        entry = {"slug": q.get("slug") or path.stem, "academy": [str(a) for a in (q.get("academy") or [])]}
        if q.get("leetcode"):
            by_leetcode.setdefault(str(q["leetcode"]), entry)
        by_title.setdefault(norm(str(q.get("title", ""))), entry)
    return by_leetcode, by_title


def match_question(bank, leetcode_slug, title):
    by_leetcode, by_title = bank
    return (by_leetcode.get(leetcode_slug) if leetcode_slug else None) or by_title.get(norm(title))


def attach(item, question, section, table, stats, unmatched, track):
    if question:
        item["question"] = question["slug"]
        stats["questions"] += 1
    else:
        unmatched.append((track, item["title"]))
    lessons = table["items"][item["id"]] if item["id"] in table["items"] else table["sections"].get(section["id"])
    if lessons is None and question and question["academy"]:
        lessons = question["academy"]
        print(f"  bank-academy fallback [{track}] {item['title']} ({section['title']}): {lessons}")
    if lessons:
        item["lessons"] = list(lessons)
        stats["lessons"] += 1


def dump(path, doc):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(yaml.safe_dump(doc, sort_keys=False, allow_unicode=True, width=130), encoding="utf-8")


def build_dsa(raw, bank, table, out):
    stats, unmatched = {"items": 0, "questions": 0, "lessons": 0, "in150": 0}, []
    in150 = {p["leetcode"].rstrip("/").rsplit("/", 1)[1] for p in json.loads((raw / "dsa150.json").read_text("utf-8"))
             if p["t"] == "problem"}
    sections, seen = [], set()
    for row in json.loads((raw / "dsa300.json").read_text("utf-8")):
        if row["t"] == "section":
            sections.append({"id": kebab(row["title"]), "title": row["title"], "items": []})
            continue
        slug = row["leetcode"].rstrip("/").rsplit("/", 1)[1]
        if slug in seen:
            continue
        seen.add(slug)
        item = {"id": slug, "title": row["title"], "kind": "problem"}
        if row["difficulty"]:
            item["difficulty"] = row["difficulty"]
        if slug in in150:
            item["in150"] = True
            stats["in150"] += 1
        item["algomaster"] = AM + row["href"] if row["href"] else DSA_FALLBACK
        item["leetcode"] = LEETCODE + slug + "/"
        attach(item, match_question(bank, slug, row["title"]), sections[-1], table, stats, unmatched, "dsa")
        sections[-1]["items"].append(item)
        stats["items"] += 1
    if len(in150) != 150:
        sys.exit(f"dsa150.json has {len(in150)} distinct problems, expected exactly 150; re-run scrape.py")
    missing = in150 - seen
    print("dsa: in150 slugs not in the 300 list:", sorted(missing))
    dump(out / "dsa.yaml", {"track": "dsa", "title": "DSA (AlgoMaster 300)", "source": DSA_FALLBACK, "fetched": FETCHED,
                            "sections": [s for s in sections if s["items"]]})
    return stats, unmatched


def build_lld(raw, bank, table, out):
    stats, unmatched = {"items": 0, "questions": 0, "lessons": 0}, []
    sections, ids = [], set()
    for row in json.loads((raw / "lld.json").read_text("utf-8")):
        if row["t"] == "section":
            if row["title"] not in ("Filters", "Progress"):
                sections.append({"id": kebab(row["title"]), "title": row["title"], "items": []})
            continue
        section = sections[-1]
        problem = "Interview Questions" in section["title"]
        item_id = kebab(row["title"])
        assert item_id not in ids, item_id
        ids.add(item_id)
        item = {"id": item_id, "title": row["title"], "kind": "problem" if problem else "lesson"}
        for level in ("Easy", "Medium", "Hard"):
            if section["title"].endswith("- " + level):
                item["difficulty"] = level.lower()
        own = [u for u in row["links"] if u.startswith(AM + "/")]
        github = [u for u in row["links"] if u.startswith("https://github.com/")]
        item["algomaster"] = own[0] if own else LLD_PAGE
        if github:
            item["github"] = github[0]
        attach(item, match_question(bank, None, row["title"]), section, table, stats, unmatched, "lld")
        section["items"].append(item)
        stats["items"] += 1
    dump(out / "lld.yaml", {"track": "lld", "title": "Low-Level Design (AlgoMaster)", "source": LLD_PAGE, "fetched": FETCHED,
                            "sections": [s for s in sections if s["items"]]})
    return stats, unmatched


def build_sd(raw, bank, table, out):
    stats, unmatched = {"items": 0, "questions": 0, "lessons": 0}, []
    sections = []
    for row in json.loads((raw / "system-design.json").read_text("utf-8")):
        if row["t"] == "chapter":
            sections.append({"id": kebab(row["title"]), "title": row["title"], "items": []})
        elif row["t"] == "item":
            title = re.sub(r"New$", "", row["title"]).strip()
            item = {"id": row["href"].rsplit("/", 1)[1], "title": title, "kind": "lesson", "algomaster": AM + row["href"]}
            attach(item, match_question(bank, None, title), sections[-1], table, stats, unmatched, "system-design")
            sections[-1]["items"].append(item)
            stats["items"] += 1
    dump(out / "system-design.yaml", {"track": "system-design", "title": "System Design (AlgoMaster)", "source": SD_PAGE,
                                      "fetched": FETCHED, "sections": [s for s in sections if s["items"]]})
    return stats, unmatched


def main(raw_dir, root_dir="."):
    raw, root = Path(raw_dir), Path(root_dir)
    bank = load_bank(root)
    table = yaml.safe_load((root / "tools/algomaster/lessons.yaml").read_text(encoding="utf-8"))
    out = root / "data/algomaster"
    for name in ("dsa", "lld", "system-design"):
        if name not in table:
            sys.exit(f"tools/algomaster/lessons.yaml has no '{name}' track")
    for name, fn in (("dsa", build_dsa), ("lld", build_lld), ("system-design", build_sd)):
        stats, unmatched = fn(raw, bank, table[name], out)
        print(name, stats, "unmatched questions:", len(unmatched))
        if name != "system-design":
            print("  unmatched:", "; ".join(t for _, t in unmatched))


if __name__ == "__main__":
    main(*sys.argv[1:])
