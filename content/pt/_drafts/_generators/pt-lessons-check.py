"""Counts, over the lesson records the app will hold, that the lessons teach the whole A1 syllabus of pt-vi, and stops when
they do not. It reads content/pt/_drafts/lessons/OUTPUT.jsonl and the layers, not what the lesson library noted down.

  taught   one lesson has the lexeme in its teach list, and that lesson shows its form with its Vietnamese meaning (a match
           pair, a choose-the-meaning item) before the end of the lesson;
  typed    an answer the learner types holds only words an exercise before it showed, or the lesson itself teaches;
  options  a wrong option is not another fair rendering of the right one, as the rules of pt_text know them;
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
CLIP, READ, TALK = pt_text.layer_texts(rows("listening/OUTPUT.jsonl"), rows("readings/OUTPUT.jsonl"), rows("scenarios/OUTPUT.jsonl"))
SURFACE = {}
for s in A1:
    SURFACE.setdefault(pt_text.words(IX.lex[s]["surface"]) and IX.lex[s]["surface"].lower(), []).append(s)
problems, taught, met, lessons = [], {}, Counter(), rows("lessons/OUTPUT.jsonl")
for k in range(1, 7):
    taught.update(json.load(open(f"{D}/lessons/parts/s{k}.met.json", encoding="utf-8"))["taught"])


shown_and_text = lambda e: pt_text.shown_and_text(e, CLIP, READ, TALK)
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
# A wrong option must be wrong: not another fair rendering of the right one (order, pronoun, em um/num, tu/você).
# A pair that differs by an accent only (avó / avô) is what its exercise asks about.
# pt_lesson_lib refuses the words of Portugal among the options.
for e in (e for r in lessons for e in r["exercises"]):
    if e["type"] == "fillBlank":
        fill, vi = (lambda o, e=e: e["sentence"].replace("___", o)), e["translation"]
    elif e["type"] == "select" and e["mode"] == "nativeToTarget":
        fill, vi = (lambda o: o["text"]), e["prompt"]
    else:
        continue
    right, opts = fill(e["options"][e["correct"]]), e["options"]
    fair = {pt_text.fold(x) for x in [right] + pt_text.variants(vi, right, IX)}
    problems += [f"{e['id']}: the wrong option {o!r} is right too" for i, o in enumerate(opts) if i != e["correct"] and pt_text.fold(fill(o)) in fair - {pt_text.fold(right)}]
types = Counter(e["type"] for r in lessons for e in r["exercises"])
low = Counter(min(met[s], 6) for s in A1)
print(f"{len(lessons)} lessons, {sum(types.values())} exercises, {len(cards)} concept cards shown; A1 syllabus {len(A1)} lexemes: {sum(s in taught for s in A1)} taught, {sum(met[s] >= 2 for s in A1)} met at least twice "
      f"(twice {low[2]}, 3 times {low[3]}, 4 {low[4]}, 5 {low[5]}, more {low[6]})")
print(dict(types.most_common()))
problems += [f"{c['id']}: no lesson shows this card" for c in rows("concepts/OUTPUT.jsonl") if "id" in c and c["id"] not in cards]
if problems:
    sys.exit("\n".join(problems[:40]) + f"\npt-lessons-check: {len(problems)} problem(s)")
