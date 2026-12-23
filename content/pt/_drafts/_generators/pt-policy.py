"""Staged assessment documents of pt-vi beside objectives.json: the claim policy (the shared one, copied from the
Italian course), the attainment denominator and the research note. usage: python3 -I pt-policy.py <repo root>"""
import json, os, sys

ROOT = sys.argv[1]
OUT = f"{ROOT}/content/pt/_drafts/staged/content/pt/assessment"
O = lambda *xs: [f"pt.obj.{x}" for x in xs]


def excluded(oid, reason):
    return [{"objectiveId": f"pt.obj.{oid}", "reason": reason}]


DOMAINS = [
    ("spoken_reception", O("listening.short_info", "listening.announcements", "listening.short_dialogues"), [],
     "Facts in a recording, announcements and short dialogues: the three A1 listening activities the Section 3 checkpoint is to score, in Brazilian voices. Word recognition is direct at Pre-A1 only and is not listed."),
    ("written_reception", O("reading.short_messages", "reading.notices_info", "reading.short_texts"), [],
     "Messages, notices and very short texts: the three A1 reading activities the Section 3 checkpoint is to score."),
    ("spoken_production", O("speaking.formulaic", "speaking.self_intro", "speaking.give_info"),
     excluded("speaking.describe", "Separate short phrases only: the checker credits recognised words, not a connected description. It is practised and reported on its own, and the estimate does not depend on it."),
     "Set phrases, a self-introduction and simple facts, all checked from recognised words in the Section 4 checkpoint."),
    ("written_production", O("writing.personal_info", "writing.phrases_sentences", "writing.short_message"),
     excluded("writing.form_filling", "Discrete labelled fields prove less than guided sentences do. It is practised and reported on its own, and the estimate does not depend on it."),
     "Personal facts, sentences and a short message: the three guided writing activities the Section 5 checkpoint is to score."),
    ("interaction", O("interaction.everyday_conversation", "interaction.practical_needs"), [],
     "An A1 estimate needs both: talking with someone, and getting something done."),
]

objectives = {o["id"]: o for o in json.load(open(f"{ROOT}/content/pt/_drafts/staged/content/pt/assessment/objectives.json", encoding="utf-8"))["objectives"]}
for domain, required, out, _ in DOMAINS:
    direct = {i for i, o in objectives.items() if o["category"] == domain and any(a["relation"] == "direct" and a["level"] == "A1" for a in o["cefrAlignments"])}
    listed = set(required) | {x["objectiveId"] for x in out}
    if direct != listed:
        raise SystemExit(f"{domain}: attainment lists {sorted(listed)}, objectives are direct at A1 for {sorted(direct)}")


def write(name, text):
    os.makedirs(OUT, exist_ok=True)
    with open(f"{OUT}/{name}", "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def as_json(doc):
    return json.dumps(doc, ensure_ascii=False, indent=2) + "\n"


it = f"{ROOT}/content/it/assessment"
write("claim-policy.json", open(f"{it}/claim-policy.json", encoding="utf-8").read())
principle = json.load(open(f"{it}/attainment.json", encoding="utf-8"))["principle"]  # the shared rule of every course
write("attainment.json", as_json({"version": 1, "language": "pt", "level": "A1", "principle": principle,
                                  "domains": [{"domain": d, "requiredObjectiveIds": r, "excludedObjectiveIds": x, "rationale": why} for d, r, x, why in DOMAINS]}))

SCALES = [
    ("overall-reading-comprehension", "Overall reading comprehension (incl. Pre-A1 band)"), ("conversation", "Conversation (spoken interaction)"),
    ("sociolinguistic-appropriateness", "Sociolinguistic appropriateness"), ("vocabulary-range", "Vocabulary range"),
    ("grammatical-accuracy", "Grammatical accuracy"), ("orthographic-control", "Orthographic control"), ("phonological-control", "Phonological control"),
    ("identifying-cues-inferring", "Identifying cues and inferring (reception strategy)"), ("overall-listening-comprehension", "Overall listening comprehension (incl. Pre-A1 band)"),
    ("audio-media-recordings", "Listening to audio media and recordings"), ("announcements-instructions", "Listening to announcements and instructions"),
    ("understanding-conversation", "Understanding conversation between other speakers"), ("reading-correspondence", "Reading correspondence"),
    ("reading-orientation", "Reading for orientation"), ("overall-oral-production", "Overall oral production (incl. Pre-A1 band)"),
    ("sustained-monologue-describing", "Sustained monologue: describing experience"), ("sustained-monologue-giving-information", "Sustained monologue: giving information"),
    ("overall-written-production", "Overall written production"), ("overall-written-interaction", "Overall written interaction"),
    ("notes-messages-forms", "Notes, messages and forms"), ("correspondence", "Correspondence"), ("overall-oral-interaction", "Overall oral interaction"),
    ("information-exchange", "Information exchange"), ("obtaining-goods-services", "Obtaining goods and services"),
]
used = {a["sourceRef"].split(":")[1] for o in objectives.values() for a in o["cefrAlignments"]}
if used != {k for k, _ in SCALES}:
    raise SystemExit(f"sourceRef register differs from the objectives: {sorted(used ^ {k for k, _ in SCALES})}")
REGISTER = "\n".join(f"| `cefr-cv-2020:{k}` | {name} |" for k, name in SCALES)

write("RESEARCH.md", f"""# pt-vi assessment research base (clean-room)

Authored for this project (P3d-pt, 2026-12-22). It is the provenance register for the `sourceRef` keys used in
`objectives.json` and records how the Portuguese objectives were derived. **No CEFR descriptor text is reproduced
anywhere in this repository.** What `content/fr/assessment/RESEARCH.md` says about the framework model, the claim gate
and parallel forms applies unchanged and is not repeated here.

## Primary sources

- **Council of Europe — CEFR Companion Volume (2020)**: *Common European Framework of Reference for Languages:
  Learning, teaching, assessment — Companion Volume*, Council of Europe Publishing, Strasbourg, 2020.
  https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4
- **Council of Europe — CEFR descriptors page**:
  https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors
- **CAPLE, Universidade de Lisboa — ACESSO (A1)**: https://caple.letras.ulisboa.pt/exame/1/acesso, the public format
  as read on 2026-10-31 (`plan/authoring/pt-plan.md`, "ACESSO format").

Nothing here quotes official descriptor wording, so no verbatim accuracy is claimed or needed.

## How the Portuguese objectives were derived

The objectives keep the construct families of the other courses (`plan/authoring/BLUEPRINT.md` §8): the same nine
categories, the same essential objectives and the same CEFR scale alignments, because the scales describe communicative
activities independently of the language. Every `title`, `canDo` and `evidenceNote` that names language facts was written
for Brazilian Portuguese and for Vietnamese adults (`plan/authoring/briefs/pt-vi.md`). The grammar and sound families
were chosen from what a Vietnamese speaker has to learn new:

| Objective | Why it exists |
|---|---|
| `pt.obj.articles.gender` | every noun has a gender and an article; Vietnamese nouns have neither (brief §3.1-2) |
| `pt.obj.articles.plurals` | -s, -es, -ões, -éis with the plural article; Vietnamese marks plural with a separate word (brief §3.3) |
| `pt.obj.articles.contractions` | do, na, ao, pelo are obligatory and hide the article from a beginner's ear and eye (brief §3.4) |
| `pt.obj.verbs.ser_estar_ter_present` | two verbs for "là / ở / đang", and ter for having and for existing (brief §3.5) |
| `pt.obj.verbs.regular_present` | endings carry the person; você and vocês take the third person (brief §3.6) |
| `pt.obj.syntax.negation_questions` | não before the verb; a question changes only the voice (brief §3.8) |
| `pt.obj.verbs.modals_gostar` | querer, poder + infinitive, gostar **de**, ir + infinitive (brief §3.9) |
| `pt.obj.verbs.preterite_recognition` | the verb itself changes where Vietnamese adds "đã" (brief §3.10); kept at A2 *supports* |
| `pt.obj.spelling.accents_cedilla` | the marks change words (avô / avó, e / é) and show the stress; ç (brief §3.14, §3.17) |
| `pt.obj.pronunciation.nasal_sounds` | nasal vowels, lh / nh, r / rr, te / de, final l (brief §3.14-15) |
| `pt.obj.strategy.cognates_false_friends` | international words, and false friends for people who know English (brief §2) |

The brief says that -ma is masculine and that Brazilians always put an article before a person's name. Neither is taught
as a rule: in `content/pt/lexicon/derived/gender-stats.json` 64 nouns in -ma are masculine and 53 feminine, and the
article before a name depends on the region.

The speaking objectives cue meaning in **Vietnamese**; the Portuguese target is never shown before the attempt.

## Variety

The course models Brazilian Portuguese and accepts Portugal's words in typed answers (`content/pt/VARIETY.md`). The CEFR
scales are the same for both; an objective is never failed for a form that is correct in Portugal and listed there.

## sourceRef register

Every `cefrAlignments[].sourceRef` in `objectives.json` uses a key below. Keys name the CEFR scale consulted; they are
references, not quotations.

| key | CEFR scale (Companion Volume 2020) |
|---|---|
{REGISTER}

## Descriptor paraphrase policy

- Learner-facing `canDo` text is original wording written for this course's actual content, in Vietnamese, with an
  English version for the build tools. It never copies Companion Volume descriptor sentences.
- Alignments record only level, scale name, relation and `sourceRef`.

## direct vs supports

Same rule as the other courses: `direct` only where the course genuinely assesses the communicative ability at that level
within its stated scope (evidence notes say what is NOT assessed); everything else is `supports`. Doubt resolves to
`supports`.

## Published inventories: the boundary

The *QuaREPE* framework (Portugal) and the *Referencial Camões PLE* describe Portuguese per level. They are copyrighted
publications. This project uses their existence as context only and copies no inventory, table, item list or exercise.

## Exam-track boundary (structure of CAPLE ACESSO)

The A1 practice in Brazilian Portuguese borrows the *public structure* of ACESSO with original items only. No official item, sample
paper or model answer is copied. The exam is **European Portuguese** and the course is Brazilian, so the track is marked
`formatFidelity: "partial"` and says this in Vietnamese before the learner starts. Results are worded as an estimated
readiness ("mức sẵn sàng ước tính"), never as a prediction of passing. Celpe-Bras has no A1 certificate; no track is
built for it.

## Assessment limitations

As for the other courses: synthesized bundled audio only (Brazilian voices), recognised words only for speech (never a
pronunciation-quality score), rubric slots for writing, deterministic scenarios for interaction. The A1 estimate is a
CEFR-aligned estimate, not an official examination or certification.
""")
print("claim-policy, attainment, RESEARCH.md:", len(objectives), "objectives,", sum(len(r) for _, r, _, _ in DOMAINS), "required for the estimate")
