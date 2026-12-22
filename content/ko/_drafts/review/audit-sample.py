"""D-10 independent audit for ko-vi: a seeded random sample (>= 10 %) of the graded lines and of the language lines that
NO review pass named (content/ko/_drafts/review/findings/{a1,l1,a2}-*.jsonl and check-decisions.jsonl), plus FIXES
accepted P0/P1 decisions drawn across the decision files (30: scenarios and writing tasks were nearly all named by a
pass, so the re-check of fixes is what covers them).
usage: python -I -X utf8 audit-sample.py <repo root> <out dir>
Population and exclusion rules: as content/ko/_drafts/review/audit-sample.py (one line = one unit a reviewer judges);
story lines are named #7 or #s7, story questions /q1, scenario nodes /l0.
"""
import glob, json, math, os, random, re, sys
from collections import Counter

root, out = sys.argv[1], sys.argv[2]
SEED = 20261222
FIXES = 30
rng = random.Random(SEED)
C = f"{root}/content/"
RV = f"{root}/content/ko/_drafts/review/"


def L(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


raw = []
for fn in sorted(glob.glob(RV + "findings/*.jsonl")):
    if os.path.basename(fn).startswith("audit"):
        continue
    with open(fn, encoding="utf-8") as f:
        for ln in f:
            x = json.loads(ln) if ln.strip() else {"id": "_"}
            if not x["id"].startswith("_"):
                raw.append(x["id"])
                raw.extend(x.get("alsoAffects") or [])

N_EX, N_LESSON, N_ITEM, N_LEX, N_LEXS, N_CONCEPT, N_UNIT, N_PRIMER, N_HV = (set() for _ in range(9))
N_STORYLINE, N_STORYQ = set(), set()
for s in raw:
    for m in re.finditer(r"\b(u[0-9a-z]-l\d+)(-e\d+)?\b", s):
        (N_EX.add("ko-vi:" + m.group(1) + m.group(2)) if m.group(2) else N_LESSON.add("ko-vi:" + m.group(1)))
    for m in re.finditer(r"unit-([0-9a-z])\b", s):
        N_UNIT.add("ko-vi:unit-" + m.group(1))
    for m in re.finditer(r"ko\.(?:speak|write|scenario|read|clip|cpi|pli|exi)\.[a-z0-9_]+(?:\.[a-z0-9_]+)?", s):
        N_ITEM.add(m.group(0))
    for m in re.finditer(r"ko:w:[a-z0-9-]+", s):
        N_LEX.add(m.group(0))
    for m in re.finditer(r"ko-vi:([\uac00-\ud7a3]+)", s):
        N_LEXS.add(m.group(1))
    for m in re.finditer(r"\(([\uac00-\ud7a3]+)\)", s):
        N_LEXS.add(m.group(1))
    for m in re.finditer(r"ko:concept:[a-z0-9-]+", s):
        N_CONCEPT.add(m.group(0))
    for m in re.finditer(r"ko\.primer\.(?:script/)?([a-z-]+)", s):
        N_PRIMER.add(m.group(1))
    for m in re.finditer(r"hanviet:ko:(\S+)", s):
        N_HV.add(m.group(1))
    m = re.match(r"(ko\.story\.[a-z0-9_]+)(.*)$", s)
    if m:
        sid, rest = m.group(1), m.group(2)
        rng_m = re.findall(r"#s?(\d+)(?:\s*[-\u2013]\s*#?s?(\d+))?", rest)
        if not rest.strip():
            N_STORYQ.add(sid)
            N_STORYLINE.add(sid + ".blurb")
        for a, b in rng_m:
            for i in range(int(a), int(b or a) + 1):
                N_STORYLINE.add(f"{sid}#{i}")
        if re.search(r"/q\d", rest):
            N_STORYQ.add(sid)
        if "title" in rest or "blurb" in rest:
            N_STORYLINE.add(sid + ".blurb")

course = L(C + "courses/ko-vi.json")
cps = L(C + "ko/assessment/checkpoints.json")["checkpoints"]
plc = L(C + "ko/assessment/placement.json")["stages"]
topik = L(C + "ko/exam/topik-i.json")["items"]
stories = L(C + "ko/stories/stories.json")["stories"]
readings = {r["id"]: r for r in L(C + "ko/reception/reading.json")["readings"]}
clips = {c["id"]: c for c in L(C + "ko/reception/listening.json")["clips"]}
scen = {s["id"]: s for s in L(C + "ko/interaction/scenarios.json")["scenarios"]}
speech = {s["id"]: s for s in L(C + "ko/speech/items.json")["items"]}
writing = {w["id"]: w for w in L(C + "ko/writing/tasks.json")["tasks"]}
lex = L(C + "ko/lexicon/lexemes.json")["lexemes"]
concepts = L(C + "ko/pedagogy/concepts.json")["concepts"]
primer = L(C + "ko/primer/script-primer.json")
hanviet = L(C + "hanviet/ko.json")["entries"]

scen_clips = {}
for sid, s in scen.items():
    for n in s["nodes"].values():
        for k in ("clipId", "rephraseClipId"):
            if n.get(k):
                scen_clips[n[k]] = sid


def J(o):
    return json.dumps(o, ensure_ascii=False)


def clip_text(cid):
    c = clips.get(cid)
    return f"<clip {cid} missing>" if not c else " / ".join(f"[{s.get('speaker', '')}] {s['text']}" for s in c["segments"])


def reading_text(rid):
    r = readings.get(rid)
    if not r:
        return f"<reading {rid} missing>"
    return f"TITLE {r.get('title')} | " + " | ".join(b["text"] for b in r["blocks"]) + (
        " | GLOSS " + J(r["supportGlossary"]) if r.get("supportGlossary") else "")


def ctx(e):
    x = []
    if e.get("clipId"):
        x.append("CLIP: " + clip_text(e["clipId"]))
    if e.get("readingId"):
        x.append("READING: " + reading_text(e["readingId"]))
    if e.get("speechItemId") in speech:
        x.append("SPEECH: " + J(speech[e["speechItemId"]]))
    if e.get("writingTaskId") in writing:
        x.append("WRITING: " + J(writing[e["writingTaskId"]]))
    if e.get("scenarioId"):
        x.append("SCENARIO: (scored in the scenario lines)")
    return x


def ex_named(iid, e, lesson=None):
    refs = {e.get("speechItemId"), e.get("writingTaskId"), e.get("scenarioId")} - {None}
    return iid in N_EX or iid in N_ITEM or e.get("id") in N_EX or lesson in N_LESSON or bool(refs & N_ITEM)


ex_pop, ex_total = {}, Counter()
for sec in course["sections"]:
    for u in sec["units"]:
        for l in u["lessons"]:
            for e in l["exercises"]:
                ex_total["lesson"] += 1
                if not ex_named(e["id"], e, l["id"]):
                    ex_pop[e["id"]] = ("lesson", e, ctx(e))
for cp in cps:
    for it in cp["items"]:
        ex_total["checkpoint"] += 1
        if not ex_named(it["id"], it["exercise"]):
            ex_pop[it["id"]] = ("checkpoint", it["exercise"], ctx(it["exercise"]))
for st in plc:
    for cl in st["clusters"]:
        for it in cl["items"]:
            ex_total["placement"] += 1
            if not ex_named(it["id"], it["exercise"]):
                ex_pop[it["id"]] = ("placement", it["exercise"], ctx(it["exercise"]))
for it in topik:
    ex_total["topik"] += 1
    if not ex_named(it["id"], it["exercise"]):
        ex_pop[it["id"]] = ("topik", it["exercise"], ctx(it["exercise"]))
for sid, s in speech.items():
    ex_total["speech"] += 1
    if sid not in N_ITEM:
        ex_pop[sid] = ("speech", s, [])
for wid, w in writing.items():
    ex_total["writing"] += 1
    if wid not in N_ITEM:
        ex_pop[wid] = ("writing", w, [])
for sid, s in scen.items():
    for nid, n in s["nodes"].items():
        if n["kind"] == "learner" and n.get("scored"):
            ex_total["scenario"] += 1
            if sid not in N_ITEM:
                prev = [p for p in s["nodes"].values() if p.get("next") == nid and p["kind"] == "partner"]
                ex_pop[f"{sid}/{nid}"] = ("scenario", n, [f"GOAL: {s['goal']['vi']}", "PARTNER: " + (prev[0]["text"] if prev else "")])
for s in stories:
    for qi, q in enumerate(s["questions"]):
        ex_total["storyQuestion"] += 1
        if s["id"] not in N_STORYQ:
            text = " ".join(f"{i}[{se['speaker']}]{se['text']}({se['translation']['vi']})" for i, se in enumerate(s["sentences"]))
            ex_pop[f"{s['id']}?q{qi}"] = ("storyQuestion", q, ["STORY: " + text])

lang, lang_total = {}, Counter()


def add(cat, lid, text, excluded):
    lang_total[cat] += 1
    if not excluded:
        lang[lid] = (cat, text)


for s in stories:
    add("story", s["id"] + ".blurb", f"{s['title']} | {s['blurb']['vi']}", s["id"] + ".blurb" in N_STORYLINE)
    for i, se in enumerate(s["sentences"]):
        prev = s["sentences"][i - 1]["text"] if i else ""
        nxt = s["sentences"][i + 1]["text"] if i + 1 < len(s["sentences"]) else ""
        add("story", f"{s['id']}#{i}", f"[{se['speaker']}] {se['text']} || {se['translation']['vi']}    (prev: {prev} | next: {nxt}) band {s['band']}",
            f"{s['id']}#{i}" in N_STORYLINE)
for rid, r in readings.items():
    for i, b in enumerate(r["blocks"]):
        add("reading", f"{rid}#{i}", b["text"] + f"   (title {r.get('title')}; prev: {r['blocks'][i - 1]['text'] if i else ''})", rid in N_ITEM)
for cid, c in clips.items():
    sc = scen_clips.get(cid)
    add("clip", cid, clip_text(cid) + (f"  (scenario {sc})" if sc else ""), cid in N_ITEM or (sc in N_ITEM if sc else False))
for sid, s in scen.items():
    add("scenario", sid + ".goal", f"{s['title']['vi']} | {s['goal']['vi']}", sid in N_ITEM)
for x in lex:
    exs = " ; ".join(f"{e['target']} || {e['translations'].get('vi')}" for e in x.get("examples", []))
    add("lexicon", x["id"], f"{x['surface']} ({x['pronunciation']['value']}) {x['partOfSpeech']} = {x['glosses'].get('vi')} | {exs}",
        x["id"] in N_LEX or x["surface"] in N_LEXS)
for c in concepts:
    cid = c["id"]
    ex = cid in N_CONCEPT
    add("concept", cid + ".rule", f"{c['title']['vi']} | {c['shortRule']['vi']}", ex)
    add("concept", cid + ".explanation", c["explanation"]["vi"], ex)
    for k in ("exceptions", "memoryHint"):
        v = c.get(k)
        if v:
            add("concept", f"{cid}.{k}", J(v), ex)
    for i, e in enumerate(c.get("examples", [])):
        add("concept", f"{cid}.ex#{i}", f"{e['target']} || {e['translations']['vi']}" + (f" ({e['note']['vi']})" if e.get("note") else ""), ex)
for sec in course["sections"]:
    for u in sec["units"]:
        ex = u["id"] in N_UNIT
        add("guidebook", u["id"] + ".desc", f"{u['title']} | {u['description']}", ex)
        add("guidebook", u["id"] + ".words", J(u.get("words")), ex)
        for i, ln in enumerate([ln for ln in (u.get("guidebook") or "").split("\n") if ln.strip()]):
            add("guidebook", f"{u['id']}.gb#{i}", ln, ex)
add("primer", "ko.primer.intro", primer["intro"]["vi"], False)
for s in primer["sections"]:
    ex = s["id"] in N_PRIMER
    add("primer", f"ko.primer.{s['id']}.explanation", s["explanation"]["vi"], ex)
    for k in ("consonants", "vowels", "blocks", "jamo", "rows", "rules"):
        for i, it in enumerate(s.get(k) or []):
            add("primer", f"ko.primer.{s['id']}.{k}#{i}", J(it), ex)
    for i, nt in enumerate(s.get("notes") or []):
        add("primer", f"ko.primer.{s['id']}.notes#{i}", J(nt), ex)
add("primer", "ko.primer.checkpoint.intro", primer["checkpoint"]["intro"]["vi"], False)
for it in primer["checkpoint"]["items"]:
    add("primer", f"ko.primer.checkpoint.{it['id']}", J(it), False)
for e in hanviet:
    add("hanviet", "hanviet:ko:" + e["word"], J(e), e["word"] in N_HV)

ex_ids, lang_ids = sorted(ex_pop), sorted(lang)
n_ex, n_lang = math.ceil(len(ex_ids) * 0.1), math.ceil(len(lang_ids) * 0.1)
s_ex = rng.sample(ex_ids, n_ex)
s_lang = rng.sample(lang_ids, n_lang)
pool = []
for fn in sorted(glob.glob(RV + "decisions/*.jsonl")):
    with open(fn, encoding="utf-8") as f:
        for ln in f:
            d = json.loads(ln) if ln.strip() else {}
            if d.get("severity") in ("P0", "P1") and d.get("decision") in ("accept", "adapt"):
                pool.append(dict(d, _file=os.path.basename(fn)))
pool.sort(key=lambda d: (d["_file"], d["id"], d.get("change", "")))
fixes = rng.sample(pool, FIXES)

with open(f"{out}/audit-exercises.txt", "w", encoding="utf-8", newline="\n") as f:
    for i in sorted(s_ex, key=lambda k: (ex_pop[k][0], k)):
        cat, e, extra = ex_pop[i]
        f.write(f"### {i} [{cat}]\n  " + J(e) + "\n")
        for x in extra:
            f.write("    " + x + "\n")
with open(f"{out}/audit-language.txt", "w", encoding="utf-8", newline="\n") as f:
    for i in sorted(s_lang, key=lambda k: (lang[k][0], k)):
        f.write(f"### {i} [{lang[i][0]}]\n  {lang[i][1]}\n")
with open(f"{out}/audit-fixes.json", "w", encoding="utf-8", newline="\n") as f:
    json.dump(fixes, f, ensure_ascii=False, indent=1)

meta = {
    "seed": SEED,
    "method": "python -I -X utf8 audit-sample.py <repo> <out>; random.Random(seed).sample over sorted ids: graded lines, then language, then the fixes (P0/P1, accept or adapt)",
    "exercises": {"lines": sum(ex_total.values()), "linesByCategory": dict(ex_total), "passed": len(ex_ids), "sample": n_ex,
                  "byCategory": dict(Counter(ex_pop[i][0] for i in s_ex)), "populationByCategory": dict(Counter(v[0] for v in ex_pop.values()))},
    "language": {"lines": sum(lang_total.values()), "linesByCategory": dict(lang_total), "passed": len(lang_ids), "sample": n_lang,
                 "byCategory": dict(Counter(lang[i][0] for i in s_lang)), "populationByCategory": dict(Counter(v[0] for v in lang.values()))},
    "fixPool": len(pool),
    "named": {"exercises": len(N_EX), "lessons": sorted(N_LESSON), "items": len(N_ITEM), "units": sorted(N_UNIT), "lexemes": sorted(N_LEX),
              "lexemeSurfaces": sorted(N_LEXS), "concepts": sorted(N_CONCEPT), "primerSections": sorted(N_PRIMER), "hanviet": sorted(N_HV),
              "storyLines": len(N_STORYLINE), "storyQuestionsOf": sorted(N_STORYQ)},
    "sampledIds": {"exercises": sorted(s_ex), "language": sorted(s_lang)},
    "fixesRechecked": [f"{d['_file']}:{d['id']}" for d in fixes],
}
with open(f"{out}/audit-sample.json", "w", encoding="utf-8", newline="\n") as f:
    json.dump(meta, f, ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in meta.items() if k not in ("sampledIds",)}, ensure_ascii=False, indent=1))
