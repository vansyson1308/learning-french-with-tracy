"""Portuguese lexicon for pt-vi from the curated lists core-*.txt (hand-chosen, hand-glossed in Vietnamese and English).

usage: python -I pt-lex.py <repo root>          write every output below (byte-deterministic)
       python -I pt-lex.py <repo root> split    after `course-draft.ts syllabus --target pt`: move the core-a2 words out of
                                                the staged syllabus.json into the staged syllabus-a2-1.json

Every output is STAGED (content/pt/_drafts/staged/<repo path>) until `author.ts promote`: lexemes.json, the frozen
surface -> id map (an id, once written, never changes), noun-plurals.json, topic-units.json and REVIEW.md.

Row format (core-*.txt):  kind|lemma|gender|vi|en|topic|example|example en|example vi[|plural]
kind: N noun, V verb, A adjective, D adverb, P pronoun, T determiner (articles, numerals), R preposition and its
contractions, C conjunction, I interjection, E expression. core-pt.txt adds the taught Brazilian surface as column 11.

The script stops when a row contradicts the derived evidence (content/pt/lexicon/derived/, from kaikki and
FrequencyWords): a noun whose gender or plural disagrees, an example that does not use its word, a verb example whose
form is not in the verb's table, a pt-en pack word with another English gloss.
"""
import json, os, re, sys, unicodedata

sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = sys.argv[1]
MODE = sys.argv[2] if len(sys.argv) > 2 else "all"
CORE = ["core-0.txt", "core-1.txt", "core-2.txt", "core-3.txt", "core-4.txt", "core-5.txt", "core-6.txt"]
LATER, REGIONAL = "core-a2.txt", "core-pt.txt"
STAGED = "content/pt/_drafts/staged"
POS = {"N": "noun", "V": "verb", "A": "adjective", "D": "adverb", "P": "pronoun", "T": "determiner", "R": "preposition", "C": "conjunction", "I": "interjection", "E": "expression"}
GENDER = {"m": "masculine", "f": "feminine"}
TOPICS = {"people", "greetings", "food", "animals", "travel", "everyday", "places", "shopping", "time", "family", "home", "body", "clothing", "colors", "numbers", "weather", "nature", "work", "school", "feelings", "leisure", "technology"}
PLURAL_ONLY = {"pais", "férias", "costas", "óculos"}
MONTHS = {"janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"}
# Months and Portugal are used without an article ("em maio", "Portugal fica na Europa").
NO_ARTICLE = MONTHS | {"Portugal"}
PROPER = {"Brasil", "Portugal", "Vietnã"}
# pool gender differs from the course's for a stated reason
GENDER_NOTES = {
    "guia": "both in Wiktionary: o guia is a man or the book, a guia a woman",
    "turista": "both: the article follows the person", "colega": "both: the article follows the person", "piloto": "both: the article follows the person",
    "cliente": "both: the article follows the person", "motorista": "both: the article follows the person",
    "estudante": "both: the article follows the person", "dentista": "both: the article follows the person", "chefe": "both: the article follows the person",
    "caixa": "o caixa is the checkout (and the cashier); a caixa is a box", "mapa": "the pool entry merges two genders; o mapa is the standard one",
    "sanduíche": "both: o sanduíche in Brazil, a sanduíche in Portugal", "bebê": "both: Brazil says o bebê of any baby",
}
ID_OVERRIDES = {"o avô": "pt:w:avo-m", "a avó": "pt:w:avo", "os pais": "pt:w:pais-m", "o país": "pt:w:pais"}
PLURAL_ERRORS = []
UNIT_ORDER = ["1", "2", "3", "4", "5"] + list("abcdefghijklmnopqrstuv")
# Where a lexeme no unit's word list teaches first unlocks in the daily words. Keys: topic, or topic:partOfSpeech.
TOPIC_UNITS = {
    "greetings": "2", "people": "1", "people:pronoun": "b", "people:determiner": "a", "people:preposition": "a", "people:adjective": "n", "people:verb": "s", "people:expression": "l",
    "family": "4", "food": "3", "food:verb": "3", "food:adjective": "n", "food:expression": "t", "animals": "4", "travel": "5", "travel:verb": "u", "travel:adjective": "h", "travel:expression": "u",
    "everyday": "c", "everyday:determiner": "a", "everyday:preposition": "a", "everyday:pronoun": "b", "everyday:conjunction": "p", "everyday:verb": "b", "everyday:adjective": "n", "everyday:adverb": "p", "everyday:expression": "s", "everyday:noun": "c",
    "places": "5", "places:preposition": "a", "places:adverb": "u", "places:expression": "u", "places:verb": "u", "places:noun": "u", "places:adjective": "n",
    "shopping": "t", "shopping:verb": "t", "shopping:adjective": "t", "shopping:determiner": "m", "shopping:expression": "t",
    "time": "d", "time:adverb": "j", "time:preposition": "d", "time:adjective": "v", "time:conjunction": "p", "time:verb": "g", "time:expression": "j",
    "home": "n", "home:verb": "j", "body": "u", "body:verb": "u", "body:expression": "u", "clothing": "t", "clothing:adjective": "t", "clothing:verb": "t", "family:verb": "p", "colors": "n", "numbers": "d", "numbers:noun": "m",
    "weather": "j", "weather:verb": "j", "weather:expression": "i", "nature": "j", "work": "v", "work:verb": "b", "school": "h", "school:verb": "b", "feelings": "l", "feelings:verb": "l", "feelings:adjective": "i", "feelings:adverb": "v",
    "leisure": "v", "leisure:verb": "l", "technology": "q", "technology:verb": "q", "technology:expression": "v",
}
DERIVATION = "members: lexemes taught by the primary course + course-authored lexemes (source original-lexicon-etl only) + lexemes the course added through lexicon-add + frequency bands very-common/common; unit: first unit teaching the lexeme, else the authored topic map (topic-units.json, topic:pos before topic), else first unit teaching its topic, else the first unit; order: unit, then frequency rank; the words of content/pt/_drafts/_generators/core-a2.txt are band A2-1 (syllabus-a2-1.json); the regional forms of core-pt.txt are in no syllabus"


def slug(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def read_rows(name, band):
    out = []
    with open(os.path.join(HERE, name), encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            p = line.split("|")
            if len(p) < 9 or p[0] not in POS or p[5] not in TOPICS or not all(p[:9]) or (p[0] == "N") != (p[2] in GENDER):
                raise SystemExit(f"{name}:{n}: bad row: {line}")
            r = {"kind": p[0], "lemma": p[1], "gender": p[2], "vi": p[3], "en": p[4], "topic": p[5], "example": (p[6], p[7], p[8]), "plural": p[9] if len(p) > 9 and p[9] else None, "taught": p[10] if len(p) > 10 else None, "band": band, "at": f"{name}:{n}"}
            r["surface"] = surface(r)
            out.append(r)
    return out


def surface(r):
    if r["kind"] != "N" or r["lemma"] in NO_ARTICLE:
        return r["lemma"]
    art = {"m": "o", "f": "a"}[r["gender"]] + ("s" if r["lemma"] in PLURAL_ONLY else "")
    return f"{art} {r['lemma']}"


def regular_plural(noun):
    """The productive plural; anything else must be written in the row (other -ão words, compounds, invariable nouns)."""
    if re.search(r"[çs]ão$", noun):
        return noun[:-2] + "ões"
    if noun.endswith("ão") or " " in noun or "-" in noun:
        return None
    if re.search(r"[aeiouãáéêíóôú]$", noun):
        return noun + "s"
    if noun.endswith("m"):
        return noun[:-1] + "ns"
    if re.search(r"[rz]$", noun):
        return noun + "es"
    if noun.endswith("al"):
        return noun[:-1] + "is"
    return None


def plural_of(r):
    if r["plural"]:
        return r["plural"]
    if r["lemma"] in PLURAL_ONLY or r["lemma"] in NO_ARTICLE:
        return "—"
    form = regular_plural(r["lemma"])
    if form is None:
        PLURAL_ERRORS.append(f"{r['at']}: {r['lemma']} needs its plural in the row")
        return "—"
    return f"{ {'m': 'os', 'f': 'as'}[r['gender']] } {form}"


def forms_of(r, verbs):
    lemma = r["lemma"].lower()
    k = r["kind"]
    if k == "N":
        pl = plural_of(r)
        return {lemma} | ({pl.split(" ", 1)[1].lower()} if pl != "—" and " " in pl else set())
    if k == "V" and lemma not in verbs:  # no derived table: the regular present and past of its class, reported below
        s, c = lemma[:-2], lemma[-2:]
        return {lemma} | {s + e for e in {"ar": "o a amos am e ei ou".split(), "er": "o e emos em a i eu".split(), "ir": "o e imos em a i iu".split()}[c]}
    if k == "V":
        return {lemma} | {x["mot"].lower() for x in verbs.get(lemma, []) if x["mot"] != "-"}
    if k in "AT":
        out = {lemma, lemma + "s"}
        if lemma.endswith("o"):
            out |= {lemma[:-1] + "a", lemma[:-1] + "as"}
        if re.search(r"[al]l$", lemma):
            out.add(lemma[:-1] + "is")
        if lemma.endswith("il"):
            out.add(lemma[:-2] + "eis")
        out |= {"bom": {"boa", "bons", "boas"}, "mau": {"má"}, "marrom": {"marrons"}}.get(lemma, set())
        return out
    return {lemma}


def word_in(form, text):
    return re.search(rf"(?<![\w-]){re.escape(form)}(?![\w-])", text.lower()) is not None


def write_json(rel, doc):
    path = f"{ROOT}/{rel}"
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
        f.write("\n")


def derived(name):
    return json.load(open(f"{ROOT}/content/pt/lexicon/derived/{name}.json", encoding="utf-8"))


def evidence_index():
    by_key, by_lemma = {}, {}
    for e in derived("candidate-pool")["entries"]:
        by_key.setdefault((e["lemma"], e["partOfSpeech"]), e)
        by_lemma.setdefault(e["lemma"], []).append(e)
    return by_key, by_lemma


def build():
    a1 = [r for name in CORE for r in read_rows(name, "A1")]
    a2, pt = read_rows(LATER, "A2-1"), read_rows(REGIONAL, "regional")
    rows = a1 + a2 + pt
    by_key, _ = evidence_index()
    verbs = {v["lemma"]: v["rows"] for v in derived("morphology")["verbs"]}
    errors, seen, no_table = [], {}, []
    for r in rows:
        s = r["surface"]
        if s in seen:
            errors.append(f"{r['at']}: duplicate surface {s} ({seen[s]})")
        seen[s] = r["at"]
        ex, ex_en, ex_vi = r["example"]
        if not all(re.search(r"[.?!]$", x) for x in (ex, ex_en, ex_vi)):
            errors.append(f"{r['at']}: {s}: a sentence lacks final punctuation")
        if len(ex.split()) > 12:
            errors.append(f"{r['at']}: {s}: example over 12 words")
        if "/" in r["vi"]:
            errors.append(f"{r['at']}: {s}: '/' in the Vietnamese gloss")
        if not any(word_in(f, ex) for f in forms_of(r, verbs)):
            errors.append(f"{r['at']}: {s}: example does not use the word: {ex}")
        ev = by_key.get((r["lemma"], POS[r["kind"]])) if r["kind"] != "E" else None
        r["ev"] = ev
        if r["kind"] == "V" and r["lemma"] not in verbs:
            no_table.append(r["lemma"])
        if r["kind"] == "N" and ev and ev.get("gender") and ev["gender"] != GENDER[r["gender"]] and r["lemma"] not in GENDER_NOTES:
            errors.append(f"{r['at']}: {s}: Wiktionary gender is {ev['gender']}")
    for r in pt:
        if r["taught"] not in seen:
            errors.append(f"{r['at']}: taught surface {r['taught']} is no lexeme")
    errors += sorted(set(PLURAL_ERRORS))
    if errors:
        for e in errors:
            print("ERROR", e)
        raise SystemExit(f"{len(errors)} error(s)")
    if no_table:
        print("verbs without a derived table:", " ".join(no_table))
    return a1, a2, pt


def assign_ids(rows):
    path = f"{ROOT}/{STAGED}/content/pt/lexemes.json"
    frozen = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
    used, ids = set(frozen.values()) | set(ID_OVERRIDES.values()), {}
    for r in rows:
        s = r["surface"]
        if s in frozen:
            ids[s] = frozen[s]
            continue
        cand = ID_OVERRIDES.get(s)
        if cand is None:
            base = f"pt:w:{slug(r['lemma'])}"
            cand = base if base not in used else f"{base}-{POS[r['kind']]}"
            n = 2
            while cand in used:
                cand = f"{base}-{n}"
                n += 1
        used.add(cand)
        ids[s] = cand
    return ids


# One notation for the course (review a1 l1-teach 4, 30, 32-35): Brazilian s before a consonant, final r /(ʁ)/ only in infinitives
# and the nouns made from them, the glide of -aixa, -io as /ju/, no raised vowel in por and porque.
IPA = {"estacionar": "is.ta.sjoˈna(ʁ)", "caixa": "ˈkaj.ʃɐ", "óleo": "ˈɔ.lju", "quanto": "ˈkwɐ̃.tu", "nervoso": "neʁˈvo.zu",
       "por": "poʁ", "porque": "poʁˈke", "qualquer": "ˌkwawˈkɛʁ", "devagar": "de.vaˈɡaʁ"}


def lexemes_of(rows, ids):
    out = []
    for r in rows:
        ev, ex = r["ev"], r["example"]
        refs = []
        if ev:
            refs.append({"source": "kaikki-en", "key": f"{ev['lemma']}|{ev['sourcePos']}"})
            if ev.get("frequency"):
                refs.append({"source": "frequencywords", "key": ev["lemma"]})
        refs.append({"source": "original-lexicon-etl"})
        lex = {"id": ids[r["surface"]], "surface": r["surface"], "lemma": r["lemma"], "lookupForm": r["lemma"], "partOfSpeech": POS[r["kind"]]}
        if r["kind"] == "N":
            lex["gender"] = GENDER[r["gender"]]
        if r["lemma"] in PROPER:
            lex["proper"] = True
        lex["glosses"] = {"en": r["en"], "vi": r["vi"]}
        if r["lemma"] in IPA:
            lex["pronunciation"] = {"value": IPA[r["lemma"]], "notation": "ipa", "source": "original-lexicon-etl"}
        elif ev and ev.get("ipa"):
            lex["pronunciation"] = {"value": ev["ipa"], "notation": "ipa", "source": "kaikki-en"}
        if ev and ev.get("frequency"):
            f = ev["frequency"]
            lex["frequency"] = {"source": "frequencywords", "rawValue": f["perMillion"], "rank": f["rank"], "band": f["band"]}
        lex["topic"] = r["topic"]
        lex["examples"] = [{"target": ex[0], "translations": {"en": ex[1], "vi": ex[2]}, "source": "original-lexicon-etl", "key": "add"}]
        if r["taught"]:
            lex["variety"] = {"region": "portugal", "equivalent": ids[r["taught"]]}
        lex["sourceRefs"] = refs
        r["id"] = lex["id"]
        out.append(lex)
    return out


def pt_en_check(rows):
    pack = json.load(open(f"{ROOT}/content/courses/pt-en.json", encoding="utf-8"))
    by_surface, errors, n = {r["surface"]: r for r in rows}, [], 0
    for s in pack["sections"]:
        for u in s["units"]:
            for w in u["words"]:
                n += 1
                r = by_surface.get(w["target"])
                if r is None:
                    errors.append(f"pt-en word {w['target']} has no lexeme")
                elif r["en"] != w["native"]:
                    errors.append(f"pt-en word {w['target']}: gloss '{r['en']}' must equal the pack's '{w['native']}'")
    if errors:
        raise SystemExit("\n".join(errors))
    return n


def anchor(rows):
    """The 400 most frequent content entries of the pool against the course's lemmas (any part of speech)."""
    pool = [e for e in derived("candidate-pool")["entries"] if e["kind"] == "content" and e.get("frequency")]
    top = sorted(pool, key=lambda e: e["frequency"]["rank"])[:400]
    have = {r["lemma"] for r in rows}
    left = [e for e in top if e["lemma"] not in have]
    return len(top), left


def review(a1, a2, pt, lexemes, pack_words):
    rows = a1 + a2 + pt
    count = lambda key, xs: ", ".join(f"{k} {v}" for k, v in sorted({k: sum(1 for r in xs if key(r) == k) for k in {key(r) for r in xs}}.items()))
    n_top, left = anchor(rows)
    in_pool = sum(1 for r in rows if r["ev"])
    ipa = sum(1 for x in lexemes if "pronunciation" in x)
    freq = sum(1 for x in lexemes if "frequency" in x)
    gender_ok = sum(1 for r in rows if r["kind"] == "N" and r["ev"] and r["ev"].get("gender") == GENDER[r["gender"]])
    nouns = sum(1 for r in rows if r["kind"] == "N")
    out = [
        "# pt lexicon — authoring review sheet (generated by content/pt/_drafts/_generators/pt-lex.py)", "",
        f"Hand-chosen lexicon for pt-vi, Brazilian Portuguese: {len(a1)} A1 words, {len(a2)} A2-1 words (core-a2.txt) and {len(pt)} forms of Portugal (core-pt.txt: accepted answers and notes, in no syllabus). It replaces the pool-only sheet of `scripts/lexicon-author.ts`; do not re-run that script over it. Staged until promote.", "",
        "A human still has to check:", "",
        "- **Vietnamese text.** Every gloss and example translation was written by an AI agent and awaits the D-10 review. There are no `TODO:vi` markers.",
        "- **Portuguese examples.** Original A1 sentences, checked by pt-lex.py for length, for using the word and, for verbs, for a form in the derived conjugation table. A Brazilian reader should read every one.",
        "- **IPA.** It comes from Wiktionary through kaikki; raising an unstressed o or e (cozinhar, domingo) is optional in Brazil and kept as Wiktionary gives it. Final r is (ʁ) in infinitives and the nouns made from them, ʁ elsewhere. Nine values are normalised by hand (IPA in pt-lex.py).", "",
        "## Counts", "",
        f"- A1 by part of speech: {count(lambda r: POS[r['kind']], a1)}",
        f"- Topics (A1 + A2-1): {count(lambda r: r['topic'], a1 + a2)}",
        f"- Pool evidence: {in_pool} of {len(rows)} lexemes match a pool lemma with the same part of speech (kaikki-en refs); {freq} carry a FrequencyWords frequency; {ipa} an IPA value.",
        f"- Gender: {gender_ok} of {nouns} nouns have the gender Wiktionary gives; the rest are not in the pool, or are the exceptions below. The script stops on any other disagreement.",
        f"- Examples: {len(rows)}, all original (`original-lexicon-etl`, key `add`); no Tatoeba sentence is used.",
        f"- pt-en (basic pack, never edited): all {pack_words} words are lexemes under the pack's own surface and English gloss, so `legacySurfaces` and `legacy-unmapped.json` are not needed.", "",
        "## Gender exceptions", "",
        *[f"- {k}: {v}" for k, v in GENDER_NOTES.items() if v], "",
        "## Frequency anchor", "",
        f"Of the {n_top} most frequent content entries of the pool, {n_top - len(left)} are course lemmas. The pool counts film subtitles, so what is left out is mostly crime and war vocabulary, vulgar words, inflected forms counted as rare homographs (*pelar*, *podar*, *apenar*), and words above A1:", "",
        " ".join(f"{e['lemma']}/{e['partOfSpeech']}" for e in left), "",
    ]
    return "\n".join(out)


def report_pool(rows):
    """REPORT.md, below the hand-written part: every lexeme the open data does not confirm, all of them for the reviewer."""
    out = [r for r in rows if not r["ev"]]
    part = {}
    for r in out:
        part.setdefault(POS[r["kind"]], []).append(r)
    head = "<!-- generated by pt-lex.py: not in the evidence pool -->"
    lines = [head, "## NOT-IN-POOL: read all of them, not a sample", "",
             f"{len(out)} lexemes have no entry of the same part of speech in the evidence pool: form, gender and meaning rest on the author alone. The native-reviewer pass reads every row; `{len(out)}` is the number of rows it must report on.", ""]
    for k, xs in part.items():
        lines += [f"### {k} ({len(xs)})", "", "| flag | id | Portuguese | Vietnamese | English | example | example in Vietnamese |", "|---|---|---|---|---|---|---|"]
        lines += [f"| NOT-IN-POOL | `{r['id']}` | {r['surface']} | {r['vi']} | {r['en']} | {r['example'][0]} | {r['example'][2]} |" for r in xs] + [""]
    path = f"{ROOT}/content/pt/_drafts/lexicon/REPORT.md"
    hand = open(path, encoding="utf-8").read().split(head)[0].rstrip()
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(hand + "\n\n" + "\n".join(lines).rstrip() + "\n")


def main():
    a1, a2, pt = build()
    rows = a1 + a2 + pt
    n_pack = pt_en_check(rows)
    ids = assign_ids(rows)
    lexemes = lexemes_of(rows, ids)
    if MODE == "split":
        rel = f"{STAGED}/content/pt/lexicon/syllabus.json"
        syl = json.load(open(f"{ROOT}/{rel}", encoding="utf-8"))
        later_ids, regional = {r["id"] for r in a2}, {r["id"] for r in pt}
        later = [e for e in syl["entries"] if e["lexemeId"] in later_ids]
        syl["entries"] = [e for e in syl["entries"] if e["lexemeId"] not in later_ids | regional]
        syl["derivation"] = DERIVATION
        write_json(rel, syl)
        write_json(f"{STAGED}/content/pt/lexicon/syllabus-a2-1.json", {"version": 1, "language": "pt", "level": "A2-1", "minLexemes": 0, "derivation": "words of the graded stories and the next stage (core-a2.txt)", "entries": later})
        print("A1", len(syl["entries"]), "A2-1", len(later))
        return
    write_json(f"{STAGED}/content/pt/lexicon/lexemes.json", {"version": 1, "language": "pt", "lexemes": lexemes})
    write_json(f"{STAGED}/content/pt/lexemes.json", {r["surface"]: r["id"] for r in rows})
    write_json(f"{STAGED}/content/pt/lexicon/noun-plurals.json", {"version": 1, "language": "pt", "note": "Plural with article of every noun in the Portuguese lexicon, authored with the curated lists in content/pt/_drafts/_generators; — = no plural in everyday use.", "plurals": dict(sorted((r["id"], plural_of(r)) for r in rows if r["kind"] == "N"))})
    keys = {(r["topic"], POS[r["kind"]]) for r in rows}
    units = {k: f"pt-vi:unit-{v}" for k, v in TOPIC_UNITS.items() if any(t == k.split(":")[0] and (":" not in k or p == k.split(":")[1]) for t, p in keys)}
    write_json(f"{STAGED}/content/pt/lexicon/topic-units.json", {"version": 1, "language": "pt", "courseId": "pt-vi", "note": "Authored topic → unit map of the pt-vi syllabus: where a lexeme no lesson teaches first belongs. Keys are topic:partOfSpeech before topic.", "units": units})
    with open(f"{ROOT}/{STAGED}/content/pt/lexicon/REVIEW.md", "w", encoding="utf-8", newline="\n") as f:
        f.write(review(a1, a2, pt, lexemes, n_pack))
    report_pool(rows)
    print("A1", len(a1), "A2-1", len(a2), "regional", len(pt), "pt-en", n_pack, "in pool", sum(1 for r in rows if r["ev"]))


main()
