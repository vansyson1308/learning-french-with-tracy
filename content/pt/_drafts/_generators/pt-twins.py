#!/usr/bin/env python3
"""Items that ask for the same thing with different answer lists: a fix made in one and forgotten in its twin.

    python3 -I pt-twins.py <repo root>

Twins are typed sentences with the same key or the same Vietnamese, and speech items, conversation turns and writing slots
whose instruction differs only in a name, a town, a number, an hour or a day. For every pair the answers of one that the
other lacks (after the same masking) are printed.
"""
import glob, itertools, json, os, re, sys, unicodedata

ROOT = sys.argv[1] + "/content/pt/_drafts/staged/content"
NUM = "um uma dois duas três quatro cinco seis sete oito nove dez onze doze dezesseis vinte trinta quarenta cinquenta sessenta một hai ba bốn năm sáu bảy tám chín mười".split()
NAMES = "lan minh nam mai ana bruno sara carla davi pedro santos curitiba campinas".split()
DAYS = "domingo segunda terça quarta quinta sexta sábado nhật thứ chủ tư".split()


def fold(s):
    return re.sub(r"[^\w\s'-]", " ", unicodedata.normalize("NFC", s).lower()).split()


def mask(s):
    out = []
    for w in fold(s.replace("-feira", "")):
        x = "#" if w in NUM or re.fullmatch(r"\d+", w) else "@" if w in NAMES else "%" if w in DAYS else w
        if not out or out[-1] != x or x not in "#%":
            out.append(x)
    return " ".join(out)


groups = {}


def add(kind, key, ident, answers):
    groups.setdefault((kind, key), {}).setdefault(ident, set()).update(answers)


def walk(x):
    if isinstance(x, dict):
        t = x.get("type")
        if t == "typeAnswer":
            said = {" ".join(fold(a)) for a in [x["answer"], *x.get("acceptedAnswers", x.get("accepted", []))]}
            add("typed", " ".join(fold(x["answer"])), x["id"], said)
        if x.get("id", "").startswith("pt.speak.") and x.get("requiredConcepts"):
            add("say", mask(json.dumps(x["prompt"]["instruction"]["vi"], ensure_ascii=False)), x["id"], {mask(a) for a in x["acceptedVariants"]} | {"concept: " + mask(c) for g in x["requiredConcepts"] for c in g})
        if x.get("kind") == "learner" and "prompt" in x and x.get("scored"):
            e = x["expected"][0]
            add("talk", mask(x["prompt"]["vi"]), f"{walk.scenario}/{x['id']}", {mask(a) for a in e["acceptedVariants"]} | {"concept: " + mask(c) for g in e.get("requiredConcepts", []) for c in g})
        if "requiredSlots" in x:
            for s in x["requiredSlots"]:
                add("slot", mask(s["description"]["vi"] if isinstance(s["description"], dict) else s["description"]), f"{walk.scenario}/{s['id']}", {mask(v) for v in s["variants"]})
        if x.get("id", "").startswith(("pt.scenario.", "pt.write.")):
            walk.scenario = x["id"]
        for v in x.values():
            walk(v)
    elif isinstance(x, list):
        for v in x:
            walk(v)


walk.scenario = "?"
for f in sorted(glob.glob(ROOT + "/pt/**/*.json", recursive=True) + glob.glob(ROOT + "/courses/pt-vi/**/*.json", recursive=True)):
    if "/lexicon/" not in f and "/stories/" not in f:
        with open(f, encoding="utf-8") as fh:
            walk(json.load(fh))
n = 0
for (kind, key), items in sorted(groups.items()):
    if len(items) < 2:
        continue
    every = set.union(*items.values())
    lacks = {i: sorted(every - a) for i, a in items.items() if every - a}
    if lacks:
        n += 1
        print(f"{kind}: {key}")
        for i, l in lacks.items():
            print(f"   {i} lacks {len(l)}: {'; '.join(l[:14])}")
print(n, "groups differ of", sum(len(v) > 1 for v in groups.values()))
