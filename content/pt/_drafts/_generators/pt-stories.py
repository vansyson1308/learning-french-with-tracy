"""pt-vi graded stories: stories-*.txt -> content/pt/_drafts/stories/OUTPUT.jsonl, the staged stories.json and the voice manifest
of the reception and story audio (Kokoro-82M pm_alex and pf_dora, the pins of content/audio/pack-audio-manifest.json).
usage: python3 -I pt-stories.py <repo root>

A story in the text files:
  @ slug | band | title | blurb vi | blurb en
  + new lexemes (slugs)
  = names: Lan, Bruno ; map: word=slug, word=function
  N|A|B sentence | vi | en          A is a man (pm_alex, he also tells the story), B a woman (pf_dora)
  ? question vi | en | right vi / en | wrong vi / en | wrong vi / en        !: the question asks for an inference
"""
import glob, json, os, re, sys

root = sys.argv[1]
G = os.path.dirname(os.path.abspath(__file__))
STAGED = f"{root}/content/pt/_drafts/staged/content/pt"
VOICES = {"A": "kokoro-pm_alex", "B": "kokoro-pf_dora"}
# Bundled audio: the first stories of the reading order after the micro-stories (release/ASSET_DELIVERY.md); the others use the device voice.
BUNDLED = 18

with open(f"{STAGED}/lexicon/lexemes.json", encoding="utf-8") as f:
    SLUGS = {l["id"].split(":")[2] for l in json.load(f)["lexemes"]}

# Contractions and forms that are no lexeme of their own.
FUNCTION = ("deste desta destes destas desse dessa desses dessas disso disto daquele daquela daqueles daquelas neste nesta nestes nestas nesse nessa nesses nessas "
            "nisso nisto naquele naquela naqueles naquelas aos às pelos pelas uns umas dum duma nuns numas lo la los las si consigo conosco àquele àquela "
            "nele nela neles nelas quê dona duzentos duzentas daqui dali trezentos novecentos deles delas ai ah oh ei opa uau ué").split()
MAP = {"meses": "pt:w:mes", "ponto": "pt:w:ponto-de-onibus", "ajuda": "pt:w:ajudar", "compra": "pt:w:comprar", "convidados": "pt:w:convidado", "foi": "pt:w:ser", "vira": "pt:w:virar"}
MICRO = {w: "function" for w in "é são sou está estão estou tem têm tenho temos".split()}

# "tem" (there is) and "quero" are words of the second half; in the first half they are forms of ter and querer.
VERBS = {"tem": "ter", "quero": "querer"}

errors, stories = [], []


def ref(w, where):
    if w in ("function", "name"):
        return w
    if w not in SLUGS:
        errors.append(f"{where}: no lexeme {w}")
    return f"pt:w:{w}"


def both(cell):
    vi, en = [x.strip() for x in cell.split(" / ")]
    return {"vi": vi, "en": en}


for path in sorted(glob.glob(f"{G}/stories-*.txt")):
    for n, line in enumerate(open(path, encoding="utf-8"), 1):
        line = line.rstrip("\n")
        where = f"{os.path.basename(path)}:{n}"
        if not line.strip() or line.startswith("#"):
            continue
        op, rest = line[0], [c.strip() for c in line[1:].split("|")]
        if op == "@":
            slug, band, title, vi, en = rest
            s = {"id": f"pt.story.{slug}", "band": band, "title": title, "blurb": {"vi": vi, "en": en}, "newLexemes": [], "sentences": [], "questions": [], "sourceRef": "original-project"}
            s["tokenMap"] = dict(MICRO) if band == "A1-0" else {k: ref(v, where) for k, v in VERBS.items()} if band == "A1-1" else {}
            stories.append(s)
        elif op == "+":
            s["newLexemes"] = [ref(w, where) for w in rest[0].split()]
        elif op == "=":
            for part in rest[0].split(";"):
                key, _, value = part.strip().partition(": ")
                for w in [x.strip() for x in value.split(",") if x.strip()]:
                    a, _, b = w.partition("=")
                    if key == "names":
                        s["tokenMap"][a.lower()] = "name"
                    else:
                        s["tokenMap"][a.lower()] = ref(b, where)
        elif op in "NAB":
            if len(rest) != 3:
                errors.append(f"{where}: a sentence has three cells")
                continue
            s["sentences"].append({"speaker": op, "text": rest[0], "translation": {"vi": rest[1], "en": rest[2]}})
        elif op in "?!":
            vi, en, *opts = rest
            at = (len(stories) + len(s["questions"])) % 3
            opts = [both(o) for o in opts]
            opts = opts[1:at + 1] + opts[:1] + opts[at + 1:]
            s["questions"].append({"kind": "infer" if op == "!" else "locate", "prompt": {"vi": vi, "en": en}, "options": opts, "answer": at})
        else:
            errors.append(f"{where}: unknown line {line[:30]!r}")
for s in stories:
    if not s["tokenMap"]:
        del s["tokenMap"]
if errors:
    print("\n".join(errors), file=sys.stderr)
    sys.exit(1)

cast = {"N": VOICES["A"], "A": VOICES["A"], "B": VOICES["B"]}
doc = {"version": 1, "language": "pt", "voiceCast": {k: {"voiceId": v, "speaker": None} for k, v in cast.items()}, "functionWords": sorted(FUNCTION), "tokenMap": MAP, "stories": stories}


def put(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(data)


put(f"{STAGED}/stories/stories.json", json.dumps(doc, ensure_ascii=False, indent=2) + "\n")

# The voices of the clips and of the bundled stories, with the pins of the pack manifest.
with open(f"{root}/content/audio/pack-audio-manifest.json", encoding="utf-8") as f:
    voices = {v["id"]: v for v in json.load(f)["voices"]}
bands = ["A1-0", "A1-1", "A1-2", "A2-1"]
order = [s["id"] for b in bands[1:] for s in stories if s["band"] == b][:BUNDLED]
roles = {"A": "speaker A: male voice for the narrator, announcements, monologues and dialogue turns", "B": "speaker B: female voice for the second speaker of dialogues"}
manifest = {
    "version": 2,
    "pipelineVersion": 3,
    "storyPipelineVersion": 4,
    "storyAudio": {"bundled": "band-1", "stories": order, "reason": f"QC 2026-10-29b §2.3 + Opus: the first {len(order)} stories of the reading order after the A1-0 micro-stories bundle sentence audio as Opus 16 kbps; every other story is read with the device voice, labelled \"Giọng đọc của máy\" (release/ASSET_DELIVERY.md)."},
    "note": "Pinned TTS sources for the Brazilian Portuguese reception and story audio (P3d-pt, D-12): the two Kokoro-82M voices of content/audio/voice-casts.json, with the same pins as the pack manifest; verified fail-closed on every run. Engines, licence gate and encoding live in content/audio/engines.json. Model weights are never committed.",
    "engines": "content/audio/engines.json",
    "voices": [{**voices[VOICES[k]], "role": roles[k], "multiSpeaker": False} for k in "AB"],
    "excludedVoices": [],
}
put(f"{STAGED}/reception/audio-source-manifest.json", json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
print(len(stories), "stories", {b: sum(s["band"] == b for s in stories) for b in bands}, sum(len(s["sentences"]) for s in stories), "sentences")
