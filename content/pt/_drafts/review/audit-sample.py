"""D-10 independent audit for pt-vi (plan/prompts/P-ai-review.md, step 6): a seeded random sample of 10 % of the graded
lines and 10 % of the language lines that NO review pass named (findings/*.jsonl), drawn from the staged pack, plus FIXES
P0/P1 findings marked fixed or partly, whose fix the auditor checks again.
usage: python3 -I -X utf8 content/pt/_drafts/review/audit-sample.py <repo root>     (run after pt-pipeline.sh)
writes content/pt/_drafts/review/audit-sample.jsonl; its first row "_meta" holds seed, populations and strata.
The rules are those of content/ko/_drafts/review/audit-sample.py: one line = one unit a reviewer judges.
"""
import glob, json, math, os, random, re, sys
from collections import Counter

root = sys.argv[1]
SEED, FIXES = 20261222, 30
rng = random.Random(SEED)
RV = f"{root}/content/pt/_drafts/review/"
C = f"{root}/content/pt/_drafts/staged/content/"


def load(p):
    with open(C + p, encoding="utf-8") as f:
        return json.load(f)


def rows(p):
    with open(p, encoding="utf-8") as f:
        return [json.loads(x) for x in f if x.strip()]


findings = {os.path.basename(p): rows(p) for p in sorted(glob.glob(RV + "findings/*.jsonl")) if "audit" not in os.path.basename(p)}
named = set()
for x in (x for xs in findings.values() for x in xs):
    for s in [x["id"], *(x.get("alsoAffects") or [])]:
        named |= {"pt-vi:" + m for m in re.findall(r"\bu[0-9a-z]-l\d+(?:-e\d+)?\b", s)}
        named |= {"pt-vi:" + m for m in re.findall(r"\bunit-[0-9a-z]\b", s)}
        named |= set(re.findall(r"pt\.(?:speak|write|scenario|read|clip|cpi|pli)\.[a-z0-9_]+(?:\.[a-z0-9_]+)?", s))
        named |= set(re.findall(r"pt:(?:w|concept):[a-z0-9-]+", s))

course = load("courses/pt-vi.json")
clips = {c["id"]: c for c in load("pt/reception/listening.json")["clips"]}
readings = {r["id"]: r for r in load("pt/reception/reading.json")["readings"]}
speech = {s["id"]: s for s in load("pt/speech/items.json")["items"]}
writing = {w["id"]: w for w in load("pt/writing/tasks.json")["tasks"]}
scenarios = {s["id"]: s for s in load("pt/interaction/scenarios.json")["scenarios"]}


def clip(i):
    return " / ".join(f"[{s.get('speaker', '')}] {s['text']}" for s in clips[i]["segments"]) if i in clips else f"<{i} missing>"


def reading(i):
    r = readings.get(i)
    return f"{r.get('title')} | " + " | ".join(b["text"] for b in r["blocks"]) if r else f"<{i} missing>"


def context(e):
    out = []
    if e.get("clipId"):
        out.append("CLIP: " + clip(e["clipId"]))
    if e.get("readingId"):
        out.append("READING: " + reading(e["readingId"]))
    for key, table in (("speechItemId", speech), ("writingTaskId", writing)):
        if e.get(key) in table:
            out.append(table[e[key]])
    return out


graded, language, total = {}, {}, Counter()


def grade(cat, i, body, ctx=(), *refs):
    total["graded:" + cat] += 1
    if not {i, *refs} & named:
        graded[i] = (cat, body, list(ctx))


def line(cat, i, text, *refs):
    total["language:" + cat] += 1
    if not {i, *refs} & named:
        language[i] = (cat, text, [])


scenario_clips = {}
for sid, s in scenarios.items():
    for nid, n in s["nodes"].items():
        for k in ("clipId", "rephraseClipId"):
            if n.get(k):
                scenario_clips[n[k]] = sid
        if n["kind"] == "learner" and n.get("scored"):
            before = [p["text"] for p in s["nodes"].values() if p["kind"] == "partner" and p.get("next") == nid]
            grade("scenario", f"{sid}/{nid}", n, [f"GOAL: {s['goal']['vi']}", *("PARTNER: " + t for t in before)], sid)
    line("scenario", sid + ".goal", f"{s['title']['vi']} | {s['goal']['vi']}", sid)

for sec in course["sections"]:
    for u in sec["units"]:
        line("guidebook", u["id"] + ".desc", f"{u['title']} | {u['description']}", u["id"])
        for i, x in enumerate(x for x in u["guidebook"].split("\n") if x.strip()):
            line("guidebook", f"{u['id']}.gb#{i}", x, u["id"])
        for l in u["lessons"]:
            for e in l["exercises"]:
                refs = [e.get(k) for k in ("speechItemId", "writingTaskId", "scenarioId", "clipId", "readingId") if e.get(k)]
                grade("lesson", e["id"], e, context(e), l["id"], *refs)
for cp in load("pt/assessment/checkpoints.json")["checkpoints"]:
    for it in cp["items"]:
        e = it["exercise"]
        grade("checkpoint", it["id"], e, context(e), *[e[k] for k in ("id", "speechItemId", "writingTaskId", "scenarioId") if e.get(k)])
for st in load("pt/assessment/placement.json")["stages"]:
    for cl in st["clusters"]:
        for it in cl["items"]:
            grade("placement", it["id"], it["exercise"], context(it["exercise"]))
for i, s in speech.items():
    grade("speech", i, s)
for i, w in writing.items():
    grade("writing", i, w)

for i, r in readings.items():
    for n, b in enumerate(r["blocks"]):
        line("reading", f"{i}#{n}", f"{b['text']}   (title {r.get('title')})", i)
for i in clips:
    line("clip", i, clip(i), *([scenario_clips[i]] if i in scenario_clips else []))
for x in load("pt/lexicon/lexemes.json")["lexemes"]:
    ex = " ; ".join(f"{e['target']} || {e['translations'].get('vi')}" for e in x.get("examples", []))
    line("lexicon", x["id"], f"{x['surface']} /{(x.get('pronunciation') or {}).get('value', '')}/ {x['partOfSpeech']} = {x['glosses'].get('vi')} | {ex}")
for c in load("pt/pedagogy/concepts.json")["concepts"]:
    i = c["id"]
    line("concept", i + ".rule", f"{c['title']['vi']} | {c['shortRule']['vi']}", i)
    line("concept", i + ".explanation", c["explanation"]["vi"], i)
    for k in ("exceptions", "memoryHint"):
        if c.get(k):
            line("concept", f"{i}.{k}", json.dumps(c[k], ensure_ascii=False), i)
    for n, e in enumerate(c.get("examples", [])):
        line("concept", f"{i}.ex#{n}", f"{e['target']} || {e['translations']['vi']}", i)

pool = []
for f, xs in findings.items():
    for d in rows(RV + "decisions/" + f):
        x = xs[d["finding"] - 1]
        if x["severity"] in ("P0", "P1") and d["decision"] != "rejected":
            pool.append({"file": f, "finding": d["finding"], **{k: x[k] for k in ("id", "severity", "problem", "fix")}, "how": d["how"]})

pick = lambda table: rng.sample(sorted(table), math.ceil(len(table) * 0.1))
g, l = pick(graded), pick(language)
fixes = rng.sample(pool, FIXES)
count = lambda ids, table: dict(sorted(Counter(table[i][0] for i in ids).items()))
meta = {"id": "_meta", "seed": SEED, "method": "random.Random(seed).sample over sorted ids: graded lines, then language lines, then fixes",
        "lines": dict(total), "graded": {"notNamed": len(graded), "sample": len(g), "strata": count(g, graded), "population": count(graded, graded)},
        "language": {"notNamed": len(language), "sample": len(l), "strata": count(l, language), "population": count(language, language)},
        "fixes": {"pool": len(pool), "sample": FIXES}}
with open(RV + "audit-sample.jsonl", "w", encoding="utf-8", newline="\n") as f:
    out = [meta]
    for kind, ids, table in (("graded", g, graded), ("language", l, language)):
        out += [{"id": i, "kind": kind, "category": table[i][0], "line": table[i][1], **({"context": table[i][2]} if table[i][2] else {})}
                for i in sorted(ids, key=lambda k: (table[k][0], k))]
    out += [{**x, "kind": "fix"} for x in fixes]
    f.writelines(json.dumps(x, ensure_ascii=False) + "\n" for x in out)
print(json.dumps(meta, ensure_ascii=False, indent=1))
