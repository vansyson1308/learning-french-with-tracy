"""The lesson DSL of pt-lessons-s1.py … s6.py (pt-vi). A lesson is a teach list (lexeme slugs) and lines written by hand:

  c gender-endings                          a concept card, before the lines that practise it
  a livro mesa                              articleSelect, one per noun
  t slug: s1 s2 s3 / n slug: … / l slug: …  a word: choose the Vietnamese / the Portuguese / the word heard
  m s1 s2 s3 s4 s5                          a match
  f Eu [como] pão. | vi | w1, w2, w3        fillBlank, the key in brackets
  k falar pre:1s | Eu ___ inglês. | vi      conjugationCloze, the key is the paradigm cell
  w pt | vi | extra tiles | alternatives;   tiles to Portuguese
  v pt | vi | extra tiles | alternatives;   tiles to Vietnamese
  y pt | vi | alternatives;                 typed Portuguese
  x pt | vi | wrong; wrong; wrong           a sentence: choose its Vietnamese
  s vi | pt | wrong; wrong; wrong           a situation or sentence: choose the Portuguese
  h pt | wrong; wrong; wrong                a sentence heard
  an alternative may hold choices: (Me dá/Me dê) (uma/) água, por favor
  pt may be @slug: the example sentence of that lexeme (its Vietnamese comes with it). x @slug needs no distractors
  (it takes the Vietnamese of three other examples of the teach list). {slug,slug} at the end names lexemes the sentence
  holds that the index cannot tell from their form (como, casa …).
  LC / RC / D / SP / WR / IX                the reception and production layers

What the library adds: matches over the whole teach list, and a word item (t / n / l / articleSelect in turn) for every
taught lexeme the lesson does not yet meet twice. So a taught lexeme is always shown with its meaning and met at least
twice; finish() writes the count and pt-lessons-check.py fails the pipeline when an A1 lexeme falls short.

It stops on: an unknown slug, options that share a meaning, a distractor that is a fair rendering of the prompt
(pt_text.variants), a word of Portugal among the options or tiles, a repeated payload, a lesson under five exercises."""
import json, os, re, sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pt_text  # noqa: E402

ROOT = sys.argv[1]
DRAFTS = f"{ROOT}/content/pt/_drafts"
C = "pt-vi"
LEXL, PLURALS, MORPH = pt_text.load(ROOT)
IX = pt_text.Index(LEXL, PLURALS, MORPH)
LEX = IX.lex
# Words that answer the same question although their glosses differ (the repository's list, checked by the validator too).
SYNONYMS = json.load(open(f"{ROOT}/content/synonym-groups.json", encoding="utf-8"))["groups"].get("pt", [])
REGIONAL = {l["lookupForm"].lower() for l in LEXL if l.get("variety")}
RECORDS, PROBLEMS, MET, TAUGHT = [], [], {}, {}


def _jsonl(path):
    return [json.loads(x) for x in open(path, encoding="utf-8") if x.strip()] if os.path.exists(path) else []


EMOJI = {w["target"]: w["emoji"] for u in _jsonl(f"{DRAFTS}/units/OUTPUT.jsonl") for w in u["words"]}
CONCEPTS = {c["id"] for c in _jsonl(f"{DRAFTS}/concepts/OUTPUT.jsonl") if "id" in c}
CELLS = {p["paradigm"]["lemma"]: p["paradigm"]["cells"] for p in _jsonl(f"{DRAFTS}/concepts/OUTPUT.jsonl") if "paradigm" in p}
CLIPS = {c["id"]: c for c in _jsonl(f"{DRAFTS}/listening/OUTPUT.jsonl")}
READINGS = {r["id"]: r for r in _jsonl(f"{DRAFTS}/readings/OUTPUT.jsonl")}
SPEECH = {r["id"]: r for r in _jsonl(f"{DRAFTS}/speech/OUTPUT.jsonl")}
WRITING = {r["id"]: r for r in _jsonl(f"{DRAFTS}/writing/OUTPUT.jsonl")}
SCENARIOS = {r["id"]: r for r in _jsonl(f"{DRAFTS}/scenarios/OUTPUT.jsonl")}
_pos, _seed, _turn = [0], [0], [0]
# The words the earlier sections taught (their .met.json), so a word has one teaching lesson in the whole course.
_ME = int(re.search(r"-s(\d)", os.path.basename(sys.argv[0])).group(1)) if re.search(r"-s(\d)", os.path.basename(sys.argv[0])) else 0
for _k in range(1, _ME):
    TAUGHT.update(json.load(open(f"{DRAFTS}/lessons/parts/s{_k}.met.json", encoding="utf-8"))["taught"])
_EARLIER = len(TAUGHT)
_here = [""]
_concepts = []  # the concept cards of the lesson in work


def bad(msg):
    PROBLEMS.append(f"{_here[0]}: {msg}")


def lx(slug):
    if slug not in LEX:
        bad(f"no lexeme {slug}")
        return LEX["casa"]
    return LEX[slug]


def surf(slug):
    return lx(slug)["surface"]


def g(slug):
    return lx(slug)["glosses"]["vi"].split(";")[0].strip()


# Words whose glosses differ on paper while a learner may take one for the other: never two options of one item.
NEAR = [set(x.split()) for x in ("achar pensar", "falar dizer", "ver olhar", "ouvir escutar", "bilhete passagem ingresso", "mercado feira supermercado", "terminar acabar", "morar viver",
                                 "trabalho emprego", "bonito lindo", "ligar chamar", "moca menina", "mulher esposa", "estrada caminho rua")]


def senses(slug):
    """The bare meanings of a gloss, to compare two lexemes: 'uống, dùng (bữa)' → {uống, dùng}; and its NEAR group."""
    x = re.sub(r"\([^)]*\)", "", lx(slug)["glosses"]["vi"])
    return {p.strip().lower() for p in re.split(r"[,;/]", x) if p.strip()} | {f"~{i}" for i, group in enumerate(NEAR) if slug in group}


def place(correct, wrong):
    if len(wrong) != 3:
        bad(f"{correct!r}: {len(wrong)} distractors")
    if correct in wrong or len(set(wrong)) != len(wrong):
        bad(f"{correct!r}: a distractor repeats an option {wrong}")
    p = _pos[0] % 4
    _pos[0] += 1
    o = list(wrong)
    o.insert(p, correct)
    return o, p


def _opts(slugs, text):
    em = [EMOJI.get(surf(s)) for s in slugs]
    use = all(em) and len(set(em)) == len(em)
    return [({"text": text(s), "emoji": e} if use else {"text": text(s)}) for s, e in zip(slugs, em)]


def _distinct(slug, wrong):
    for w in wrong:
        if senses(w) & senses(slug):
            bad(f"{slug} and {w} share a meaning")


def word(mode, slug, wrong):
    _distinct(slug, wrong)
    order, p = place(slug, wrong)
    if mode == "t":
        e = {"type": "select", "mode": "targetToNative", "prompt": surf(slug), "audioTarget": surf(slug), "options": _opts(order, g), "correct": p}
    elif mode == "n":
        e = {"type": "select", "mode": "nativeToTarget", "prompt": g(slug), "audioTarget": surf(slug), "options": _opts(order, surf), "correct": p}
    else:
        e = {"type": "select", "mode": "listen", "prompt": "Nghe rồi chọn từ bạn nghe thấy.", "audioTarget": surf(slug), "options": [{"text": surf(s)} for s in order], "correct": p}
    e["_ids"], e["_shown"] = {slug}, mode != "l"
    return e


def article(slug):
    m = re.match(r"(o|a) (.+)$", surf(slug))
    if not m:
        bad(f"{slug} is no noun with o / a")
        return word("t", slug, [])
    return {"type": "articleSelect", "articles": ["o", "a"], "noun": m.group(2), "gloss": g(slug), "correct": 0 if m.group(1) == "o" else 1, "audioTarget": surf(slug), "_ids": {slug}, "_shown": True}


def match(slugs):
    for i, a in enumerate(slugs):
        for b in slugs[i + 1:]:
            if senses(a) & senses(b) or g(a) == g(b):
                bad(f"match: {a} and {b} share a meaning")
    return {"type": "match", "pairs": [{"target": surf(s), "native": g(s)} for s in slugs], "_ids": set(slugs), "_shown": True}


def _tiles(ans, extra):
    toks = ans + extra
    for x in toks:
        if re.search(r"[{}()|@\[\]]", x):
            bad(f"the tile {x!r} holds markup")
    _seed[0] += 1
    order = sorted(range(len(toks)), key=lambda i: ((i * 5 + _seed[0] * 3) % 7, i))
    if order[:len(ans)] == list(range(len(ans))):
        order = order[1:] + order[:1]
    return [toks[i] for i in order]


def split(line):
    return [x.strip() for x in line.split("|")]


def semi(x):
    return [y.strip() for y in x.split(";") if y.strip()]


# Accepted sentences one typed item may hold; the hand list comes first, then the rules in turn.
MOST = 200
# A request (cho tôi) crosses the ways of asking with the names of the thing.
ASKED = 400


def renderings(vi, pt, hand, spoken=False):
    """The hand alternatives written out, then what the rules make of the key and of the first plain ones, one each in turn."""
    first = list(dict.fromkeys(x for a in hand for x in pt_text.expand(a)))
    plain = [pt] + [a for a in hand if "(" not in a]
    rows = [pt_text.variants(vi, b, IX, pt_text.CAP if b == pt else 60, spoken) for b in plain] + [pt_text.variants(vi, b, IX, 10) for a in hand if "(" in a for b in pt_text.expand(a)[:8]]
    # Every way of asking also with the other names of the thing: me dá um recibo beside me dá o recibo.
    rows += [r for r in (pt_text._requests(vi, b) for b in first) if r]
    turn = [r[i] for i in range(max(map(len, rows), default=0)) for r in rows if i < len(r)]
    every = list(dict.fromkeys(first + turn))
    return list(dict.fromkeys(every + [y for x in every for y in pt_text.with_or_without_eu(vi, x, IX)]))


def example(ref):
    e = lx(ref[1:])["examples"][0]
    return e["target"], e["translations"]["vi"]


def fair(vi, pt, alts):
    return {pt_text.fold(x) for a in [pt] + alts for x in [a] + pt_text.variants(vi, a, IX)}


def build(line, teach):
    """One exercise (or a list) from a DSL line."""
    ids = set()
    m = re.search(r"\{([a-z0-9,-]+)\}\s*$", line)
    if m:
        ids, line = set(m.group(1).split(",")), line[:m.start()].strip()
        for s in ids:
            lx(s)
    op, rest = line.split(" ", 1)
    if op in "tnl" and ":" in rest:
        slug, wrong = rest.split(":")
        return word(op, slug.strip(), wrong.split())
    if op == "a":
        return [article(s) for s in rest.split()]
    if op == "m":
        return match(rest.split())
    f = split(rest)
    if op in "wvyxh" and f[0].startswith("@"):
        ids.add(f[0][1:])
        pt, vi = example(f[0])
        f = [pt] + ([vi] if op != "h" else []) + f[1:]
    if op == "f":
        pt, vi, wrong = f
        key = re.search(r"\[([^\]]+)\]", pt).group(1)
        o, p = place(key, [w.strip() for w in wrong.split(",")])
        full = pt.replace("[", "").replace("]", "")
        ok = fair(vi, full, [])
        for w in o:
            # A key and a distractor that differ only in their marks (é / e, avó / avô) are the point of the item.
            if pt_text.fold(w) != pt_text.fold(key) and pt_text.fold(re.sub(r"\[[^\]]+\]", w, pt)) in ok:
                bad(f"fill: {w!r} is right too in {pt!r}")
        return {"type": "fillBlank", "sentence": re.sub(r"\[[^\]]+\]", "___", pt), "translation": vi, "audioTarget": full, "options": o, "correct": p, "_ids": ids | IX.ids(full)}
    if op == "k":
        lemma, cell = f[0].split()
        ans = CELLS[lemma][cell]
        e = {"type": "conjugationCloze", "sentence": f[1], "translation": f[2], "verb": lemma, "cell": cell, "answer": ans, "alternatives": []}
        slug = next((s for s, l in LEX.items() if l["lookupForm"] == lemma and l["partOfSpeech"] == "verb"), None)
        if f[1].count("___") != 1:
            bad(f"cloze: {f[1]}")
        e["_ids"] = ids | IX.ids(f[1].replace("___", ans)) | ({slug} if slug else set())
        return e
    if op in "wy":
        pt, vi = f[0], f[1]
        alts = semi(f[3] if op == "w" and len(f) > 3 else f[2] if op == "y" and len(f) > 2 else "")
        every = renderings(vi, pt, alts, spoken=op == "y" and "contractions" not in _concepts)
        if op == "y":
            seen, keep = {pt_text.fold(pt)}, []
            for a in every:
                if pt_text.fold(a) not in seen:
                    seen.add(pt_text.fold(a))
                    keep.append(a)
            keep = keep[:ASKED if "cho tôi" in vi.lower() else MOST]
            return {"type": "typeAnswer", "mode": "produceTarget", "prompt": vi, "audioTarget": pt, "answer": pt, "alternatives": keep, "_ids": ids | IX.ids(pt)}
        ans = re.sub(r"[.,!?;:…]", " ", pt).split()
        extra = f[2].split() if len(f) > 2 else []
        for x in extra:
            if pt_text.fold(x) in {pt_text.fold(a) for a in ans}:  # tiles are compared without marks: "as" would pass for "às"
                bad(f"tile {x!r} is also in the answer {pt!r}")
        toks = _tiles(ans, extra)
        pool, got, keep = Counter(pt_text.fold(x) for x in toks), {pt_text.fold(pt)}, []
        # tiles hold no hyphen: ajudar-me is built as ajudar + me
        for a in every + [re.sub(r"-(me|se|te)\b", r" \1", a) for a in every if "-" in a]:
            row = re.sub(r"[.,!?;:…]", " ", a).split()
            if pt_text.fold(a) in got or Counter(pt_text.fold(x) for x in row) - pool:
                continue
            got.add(pt_text.fold(a))
            left, real = list(toks), []
            for x in row:
                t = next(t for t in left if pt_text.fold(t) == pt_text.fold(x))
                left.remove(t)
                real.append(t)
            keep.append(real)
        e = {"type": "wordBank", "direction": "nativeToTarget", "prompt": vi, "audioTarget": pt, "tokens": toks, "answer": ans, "_ids": ids | IX.ids(pt)}
        if keep:
            e["alternatives"] = keep
        return e
    if op == "v":
        ans = re.sub(r"[.,!?;:…]", " ", f[1]).split()
        extra = f[2].split() if len(f) > 2 else []
        for x in extra:
            if x in ans:
                bad(f"tile {x!r} is also in the answer {f[1]!r}")
        toks = _tiles(ans, extra)
        e = {"type": "wordBank", "direction": "targetToNative", "prompt": f[0], "audioTarget": f[0], "tokens": toks, "answer": ans, "_ids": ids | IX.ids(f[0])}
        keep = []
        for a in [x for y in semi(f[3] if len(f) > 3 else "") for x in pt_text.expand(y)]:
            left, real = list(toks), []
            for x in a.split():
                t = next((t for t in left if t.lower() == x.lower()), None)
                if t is None:
                    bad(f"no tile {x!r} for the Vietnamese alternative {a!r}")
                    break
                left.remove(t)
                real.append(t)
            else:
                if real != ans and real not in keep:
                    keep.append(real)
        if keep:
            e["alternatives"] = keep
        return e
    if op == "x":
        if len(f) > 2:
            wrong = semi(f[2])
        else:
            pool = [LEX[s]["examples"][0]["translations"]["vi"] for s in teach if LEX[s]["examples"][0]["target"] != f[0]]
            k = _turn[0]
            _turn[0] += 1
            wrong = [pool[(k + i * 3) % len(pool)] for i in range(3)] if len(pool) > 9 else pool[:3]
            wrong = list(dict.fromkeys(wrong))
        o, p = place(f[1], wrong)
        return {"type": "select", "mode": "targetToNative", "prompt": f[0], "audioTarget": f[0], "options": [{"text": t} for t in o], "correct": p, "_ids": ids | IX.ids(f[0])}
    if op == "s":
        vi, pt, wrong = f[0], f[1], semi(f[2])
        o, p = place(pt, wrong)
        ok = fair(vi, pt, [])
        for w in wrong:
            if pt_text.fold(w) in ok:
                bad(f"choice: {w!r} is right too for {vi!r}")
        return {"type": "select", "mode": "nativeToTarget", "prompt": vi, "audioTarget": pt, "options": [{"text": t} for t in o], "correct": p, "_ids": ids | IX.ids(pt)}
    if op == "h":
        wrong = semi(f[1])
        o, p = place(f[0], wrong)
        if pt_text.fold(f[0]) in {pt_text.fold(w) for w in wrong}:
            bad(f"heard: two options sound the same: {o}")
        q = "Nghe rồi chọn câu bạn nghe thấy." if re.search(r"[.!?]$", f[0]) else "Nghe rồi chọn từ bạn nghe thấy."
        return {"type": "select", "mode": "listen", "prompt": q, "audioTarget": f[0], "options": [{"text": t} for t in o], "correct": p, "_ids": ids | IX.ids(f[0])}
    return layer(op, f, ids)


def _need(table, xid):
    if xid not in table:
        bad(f"unknown {xid}")
        return None
    if table[xid].get("reserved") is True:
        bad(f"{xid} is reserved for assessment")
    return table[xid]


def layer(op, f, ids):
    if op in ("LC", "RC"):
        kind, table, field = ("clip", CLIPS, "clipId") if op == "LC" else ("read", READINGS, "readingId")
        xid = f"pt.{kind}.{f[0]}"
        src = _need(table, xid)
        wrong = semi(f[3])
        o, p = place(f[2], wrong)
        e = {"type": "listeningComprehension" if op == "LC" else "readingComprehension", field: xid, "question": f[1], "options": [{"text": t} for t in o], "correct": p}
        if len(f) > 4 and f[4]:
            e["objectiveTargets"] = [f"pt.obj.{x}" for x in f[4].split()]
        text = " ".join(s["text"] for s in src["segments"]) if op == "LC" and src else " ".join(b["text"] for b in src["blocks"]) if src else ""
        e["_ids"] = ids | IX.ids(text)
        return e
    if op == "D":
        c = _need(CLIPS, f"pt.clip.{f[0]}")
        text = " ".join(s["text"] for s in c["segments"]) if c else "?"
        if re.search(r"\d", text):
            bad(f"dictation {f[0]}: digits have two spellings")
        return {"type": "dictation", "clipId": f"pt.clip.{f[0]}", "answer": text, "alternatives": semi(f[1]) if len(f) > 1 else [], "objectiveTargets": ["pt.obj.listening.familiar_words"], "_ids": ids | IX.ids(text)}
    if op == "SP":
        sid = f"pt.speak.{f[0]}"
        it = _need(SPEECH, sid)
        if it is None:
            return {"type": "speakRepetition", "speechItemId": sid, "_ids": set()}
        objs = it["objectiveRefs"] + ([f"pt.obj.{x}" for x in f[1].split()] if len(f) > 1 else [])
        if it["elicitationType"] == "repetition":
            e = {"type": "speakRepetition", "speechItemId": sid, "modelClipId": it["modelAudioRef"], "target": it["target"], "acceptedVariants": it["acceptedVariants"], "objectiveTargets": objs}
        else:
            pr = it["prompt"]
            e = {"type": "speakProduction", "speechItemId": sid, "instruction": pr["instruction"]["vi"], "target": it["target"], "acceptedVariants": it["acceptedVariants"], "evidenceLexemeRefs": it["evidenceLexemeRefs"],
                 "revealTargetAfterAttempts": it["assistancePolicy"]["revealTargetAfterAttempts"], "allowContextualBias": it["assistancePolicy"]["allowContextualBias"], "modelClipId": it["modelAudioRef"], "allowedAttempts": it["allowedAttempts"], "objectiveTargets": objs}
            if "cueEmoji" in pr:
                e["cueEmoji"] = pr["cueEmoji"]
            if "cueFacts" in pr:
                e["cueFacts"] = [{"label": x["label"]["vi"], "value": x["value"]} for x in pr["cueFacts"]]
        for k in ("requiredConcepts", "refusedConcepts"):
            if it.get(k):
                e[k] = it[k]
        e["_ids"] = ids | IX.ids(it["target"])
        return e
    if op == "WR":
        tid = f"pt.write.{f[0]}"
        t = _need(WRITING, tid)
        if t is None:
            return {"type": "guidedWriting", "writingTaskId": tid, "_ids": set()}
        rub = {**t["rubric"], "requiredSlots": [{**s, "description": s["description"]["vi"]} for s in t["rubric"]["requiredSlots"]]}
        form = t.get("formFields")
        e = {"type": "simpleForm" if form else "guidedWriting", "writingTaskId": tid}
        if not form:
            e["writingMode"] = t["mode"]
        e["instruction"] = t["instruction"]["vi"]
        if t.get("cueFacts"):
            e["cueFacts"] = [{"label": x["label"]["vi"], "value": x["value"]} for x in t["cueFacts"]]
        if form:
            e["fields"] = form
        e.update({"rubric": rub, "modelAnswers": t["modelAnswers"], "objectiveTargets": t["objectiveRefs"], "_ids": ids | IX.ids(" ".join(t["modelAnswers"][:1]))})
        return e
    if op == "IX":
        sid = f"pt.scenario.{f[0]}"
        s = _need(SCENARIOS, sid)
        return {"type": "interactionScenario", "scenarioId": sid, "objectiveTargets": s["objectiveRefs"] if s else [], "_ids": ids | IX.ids(" ".join(n.get("text", "") for n in s["nodes"].values()) if s else "")}
    bad(f"unknown line {op}")
    return {"type": "?", "_ids": set()}


def _others(slug, teach):
    """Three distractors for a word item: same part of speech, other meaning, from the lesson first."""
    pos = lx(slug)["partOfSpeech"]
    near = [s for s in teach if s != slug]
    unit = [s for s in TAUGHT if s != slug and s not in near][::-1]
    same = [s for s in near + unit if LEX[s]["partOfSpeech"] == pos]
    rest = [s for s in near if LEX[s]["partOfSpeech"] != pos] + [s for s in unit if LEX[s]["topic"] == LEX[slug]["topic"]] + [s for s, l in LEX.items() if l["partOfSpeech"] == pos and not l.get("variety")]
    k = _turn[0]
    _turn[0] += 1
    if len(same) > 5:
        same = same[k % 3:] + same[:k % 3]
    out, taken, looks = [], set(senses(slug)), {pt_text.fold(surf(slug))}
    for group in SYNONYMS:
        if surf(slug).lower() in group:
            looks |= {pt_text.fold(x) for x in group}
    for s in same + rest:
        if s == slug or senses(s) & taken or pt_text.fold(surf(s)) in looks or s in out:
            continue
        out.append(s)
        taken |= senses(s)
        looks.add(pt_text.fold(surf(s)))
        if len(out) == 3:
            return out
    return out


def _auto(slug, teach, k):
    l = lx(slug)
    noun = re.match(r"(o|a) ", l["surface"]) and l["partOfSpeech"] == "noun" and l["gender"] in ("masculine", "feminine")
    mode = ["t", "n", "a" if noun and l["surface"][2:3] != "x" else "t", "l", "n"][k % 5]
    return article(slug) if mode == "a" else word(mode, slug, _others(slug, teach))


def _matches(todo, teach):
    groups = [[] for _ in range(-(-len(todo) // 5))]
    for s in todo:
        home = next((x for x in sorted(groups, key=len) if len(x) < 5 and not any(senses(s) & senses(o) for o in x)), None)
        if home is None:
            home = []
            groups.append(home)
        home.append(s)
    for x in groups:
        for s in teach + list(TAUGHT)[::-1]:
            if len(x) >= 4:
                break
            if s not in x and not any(senses(s) & senses(o) for o in x):
                x.append(s)
    return [match(x) for x in groups if x]


def lesson(lid, teach, text, auto=True, whole=False):
    """teach: the slugs the lesson teaches; text: DSL lines; whole: the lesson is one conversation or form (lessonKind of its stub)."""
    _here[0] = lid
    teach = teach.split()
    if len(set(teach)) != len(teach):
        bad(f"teach list repeats {[s for s, n in Counter(teach).items() if n > 1]}")
    for s in teach:
        lx(s)
        if s in TAUGHT:
            bad(f"{s} is already taught in {TAUGHT[s]}")
    _concepts[:] = re.findall(r"^\s*c (\S+)", text, re.M)
    hand = []
    for line in (x.strip() for x in text.strip().splitlines()):
        if not line or line.startswith("#"):
            continue
        if line.startswith("c "):
            cid = f"pt:concept:{line[2:].strip()}"
            if cid not in CONCEPTS:
                bad(f"unknown concept {cid}")
            hand.append({"concept": cid})
            continue
        got = build(line, teach)
        hand += got if isinstance(got, list) else [got]
    steps = hand
    if auto and teach:
        shown = Counter(i for e in hand if e.get("_shown") for i in e["_ids"])
        # Matches of up to five over every taught lexeme the lines do not match already; no two of one meaning together.
        in_match = {i for e in hand if e.get("type") == "match" for i in e["_ids"]}
        ms = _matches([s for s in teach if s not in in_match], teach)
        met = Counter(i for e in hand + ms for i in e.get("_ids", ()))
        # The lesson opens with two new words shown and heard with their meaning, never with a match of unseen words.
        first = [s for s in teach if met[s] < 2][:2]
        first += [s for s in teach if s not in first][:2 - len(first)]
        sel = [word("t", s, _others(s, teach)) for s in first]
        # A long teach list would make a long lesson: past 15 exercises the second meeting is one more match, in another mix.
        once = [s for s in teach if s not in first and met[s] < 2]
        room = max(2, 15 - len(hand) - len(ms) - len(first))
        if len(once) > room:
            room = max(2, room - 1)
            ms += _matches(once[room:][::2] + once[room:][1::2], teach)
        for k, s in enumerate(once[:room]):
            sel.append(_auto(s, teach, k + len(RECORDS)))
        lead = 0
        half = len(hand) // 2
        while half < len(hand) and half > 0 and "concept" in hand[half - 1]:
            half += 1
        head = []
        while hand and "concept" in hand[0] and not head:
            head.append(hand.pop(0))
            half = max(0, half - 1)
        cut = max(2, -(-len(sel) // 2))
        steps = sel[:cut] + ms[:1] + head + hand[:half] + sel[cut:] + ms[1:2] + hand[half:] + ms[2:]
        # Two matches never follow each other at the end.
        if len(ms) > 3 and len(hand) - half > 2:
            steps = sel[:cut] + ms[:1] + head + hand[:half] + ms[1:2] + sel[cut:] + hand[half:-2] + ms[2:3] + hand[-2:-1] + ms[3:4] + hand[-1:] + ms[4:]
    ex, flow, seen_c = [], [], False
    full = f"{C}:{lid}"
    for st in steps:
        if "concept" in st:
            flow.append(st)
            seen_c = True
            continue
        ids = st.pop("_ids", set())
        st.pop("_shown", None)
        e = {"type": st.pop("type"), "id": f"{full}-e{len(ex)}", **st}
        for i in ids:
            MET.setdefault(i, []).append(e["id"])
        shown_pt = [o["text"] for o in e.get("options", []) if isinstance(o, dict)] if e.get("mode") in ("nativeToTarget", "listen") else e.get("options", []) if e["type"] == "fillBlank" else e.get("tokens", [])
        for x in shown_pt:
            if any(re.search(rf"\b{re.escape(r)}\b", x.lower()) for r in REGIONAL):
                bad(f"{e['id']}: a word of Portugal among the choices: {x}")
        ex.append(e)
        flow.append({"exercise": e["id"]})
    for s in teach:
        TAUGHT[s] = lid
    if len(ex) < 5 and not whole:
        bad(f"{len(ex)} exercises")
    rec = {"lessonId": full, "exercises": ex}
    if seen_c:
        rec["flow"] = flow
    RECORDS.append(rec)


def finish(part):
    seen = {}
    for r in RECORDS:
        for e in r["exercises"]:
            key = json.dumps({k: v for k, v in e.items() if k != "id"}, ensure_ascii=False, sort_keys=True)
            if key in seen:
                PROBLEMS.append(f"{e['id']} repeats {seen[key]}")
            seen[key] = e["id"]
    if PROBLEMS:
        sys.exit("\n".join(PROBLEMS) + f"\n{part}: {len(PROBLEMS)} problem(s)")
    os.makedirs(f"{DRAFTS}/lessons/parts", exist_ok=True)
    with open(f"{DRAFTS}/lessons/parts/{part}.jsonl", "w", encoding="utf-8", newline="\n") as f:
        f.writelines(json.dumps(r, ensure_ascii=False) + "\n" for r in RECORDS)
    with open(f"{DRAFTS}/lessons/parts/{part}.met.json", "w", encoding="utf-8", newline="\n") as f:
        json.dump({"taught": dict(list(TAUGHT.items())[_EARLIER:]), "met": {k: MET[k] for k in sorted(MET)}}, f, ensure_ascii=False, indent=0)
        f.write("\n")
    mix = Counter(e["type"] for r in RECORDS for e in r["exercises"])
    sizes = [len(r["exercises"]) for r in RECORDS]
    print(part, len(RECORDS), "lessons,", sum(sizes), f"exercises ({min(sizes)}-{max(sizes)} a lesson),", len(TAUGHT) - _EARLIER, "lexemes taught,", dict(sorted(mix.items())))
