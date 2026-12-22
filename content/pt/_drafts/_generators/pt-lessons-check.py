"""Counts, over the lesson records the app will hold, that the lessons teach the whole A1 syllabus of pt-vi, and stops when
they do not. It reads content/pt/_drafts/lessons/OUTPUT.jsonl and the layers, not what the lesson library noted down.

  taught   one lesson has the lexeme in its teach list, and that lesson shows its form with its Vietnamese meaning (a match
           pair, a choose-the-meaning item) before the end of the lesson;
  typed    an answer the learner types holds only words an exercise before it showed, or the lesson itself teaches;
  met      the exercises of the course that hold the lexeme in the prompt, the key, a match, or the text or clip they are
           about. Wrong options and spare tiles do not count. At least two.
usage: python3 -I pt-lessons-check.py <repo root>"""
import json, os, sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pt_text  # noqa: E402

D = f"{sys.argv[1]}/content/pt/_drafts"
rows = lambda p: [json.loads(x) for x in open(f"{D}/{p}", encoding="utf-8") if x.strip()]
IX = pt_text.Index(*pt_text.load(sys.argv[1]))
A1 = [e["lexemeId"][5:] for e in json.load(open(f"{D}/staged/content/pt/lexicon/syllabus.json", encoding="utf-8"))["entries"]]
CLIP = {c["id"]: " ".join(s["text"] for s in c["segments"]) for c in rows("listening/OUTPUT.jsonl")}
READ = {r["id"]: " ".join(b["text"] for b in r["blocks"]) for r in rows("readings/OUTPUT.jsonl")}
TALK = {s["id"]: " ".join(n.get("text", "") for n in s["nodes"].values()) + " " + " ".join(n["expected"][0]["acceptedVariants"][0] for n in s["nodes"].values() if n["kind"] == "learner") for s in rows("scenarios/OUTPUT.jsonl")}
SURFACE = {}
for s in A1:
    SURFACE.setdefault(pt_text.words(IX.lex[s]["surface"]) and IX.lex[s]["surface"].lower(), []).append(s)
problems, taught, met, lessons = [], {}, Counter(), rows("lessons/OUTPUT.jsonl")
for k in range(1, 7):
    taught.update(json.load(open(f"{D}/lessons/parts/s{k}.met.json", encoding="utf-8"))["taught"])


def shown_and_text(e):
    """The word forms the exercise shows with a meaning, and every Portuguese text the learner has to understand or make."""
    t, pairs, text = e["type"], [], []
    if t == "match":
        pairs = [(p["target"], p["native"]) for p in e["pairs"]]
        text = [p["target"] for p in e["pairs"]]
    elif t == "select":
        key = e["options"][e["correct"]]["text"]
        pairs = [(e["prompt"], key)] if e["mode"] == "targetToNative" else [(key, e["prompt"])] if e["mode"] == "nativeToTarget" else []
        text = [e["prompt"] if e["mode"] == "targetToNative" else key]
    elif t == "articleSelect":
        text = [e.get("audioTarget") or e["noun"]]
    elif t in ("fillBlank", "conjugationCloze"):
        text = [e["sentence"].replace("___", e["options"][e["correct"]] if t == "fillBlank" else e["answer"])]
    elif t == "wordBank":
        text = [" ".join(e["answer"]) if e["direction"] == "nativeToTarget" else e["prompt"]]
    elif t in ("typeAnswer", "dictation"):
        text = [e["answer"]]
    elif t in ("speakRepetition", "speakProduction"):
        text = [e["target"]]
    elif t in ("guidedWriting", "simpleForm"):
        text = e["modelAnswers"][:1]
    else:
        text = [CLIP.get(e.get("clipId"), ""), READ.get(e.get("readingId"), ""), TALK.get(e.get("scenarioId"), "")]
    return pairs, " . ".join(text)


where, before = {}, set()
for r in lessons:
    before |= {s for s, l in taught.items() if r["lessonId"].endswith(l)}
    for e in r["exercises"]:
        pairs, text = shown_and_text(e)
        ids = IX.ids(text)
        if e["type"] in ("typeAnswer", "dictation"):
            problems += [f"{e['id']}: types {s!r}, first taught in {taught[s]} and not shown before" for s in sorted(ids & set(taught) - before)]
        before |= ids
        for form, meaning in pairs:
            for s in SURFACE.get(form.lower(), []):
                if any(g.strip() == meaning.strip() or meaning.strip() in g for g in IX.lex[s]["glosses"]["vi"].split(";")):
                    where.setdefault(s, set()).add(r["lessonId"])
                    ids.add(s)
        for s in ids:
            met[s] += 1
for s in A1:
    if s not in taught:
        problems.append(f"{s}: no lesson teaches it")
    elif not any(l.endswith(taught[s]) for l in where.get(s, ())):
        problems.append(f"{s}: its lesson {taught[s]} never shows it with its meaning")
    if met[s] < 2:
        problems.append(f"{s}: met {met[s]} time(s)")
problems += [f"{s}: taught in {l}, not in the A1 syllabus" for s, l in taught.items() if s not in A1]
cards = {x["concept"] for r in lessons for x in r.get("flow", ()) if "concept" in x}
types = Counter(e["type"] for r in lessons for e in r["exercises"])
low = Counter(min(met[s], 6) for s in A1)
print(f"{len(lessons)} lessons, {sum(types.values())} exercises, {len(cards)} concept cards shown; A1 syllabus {len(A1)} lexemes: {sum(s in taught for s in A1)} taught, {sum(met[s] >= 2 for s in A1)} met at least twice "
      f"(twice {low[2]}, 3 times {low[3]}, 4 {low[4]}, 5 {low[5]}, more {low[6]})")
print(dict(types.most_common()))
problems += [f"{c['id']}: no lesson shows this card" for c in rows("concepts/OUTPUT.jsonl") if "id" in c and c["id"] not in cards]
if problems:
    sys.exit("\n".join(problems[:40]) + f"\npt-lessons-check: {len(problems)} problem(s)")
