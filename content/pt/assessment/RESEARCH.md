# pt-vi assessment research base (clean-room)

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
| `cefr-cv-2020:overall-reading-comprehension` | Overall reading comprehension (incl. Pre-A1 band) |
| `cefr-cv-2020:conversation` | Conversation (spoken interaction) |
| `cefr-cv-2020:sociolinguistic-appropriateness` | Sociolinguistic appropriateness |
| `cefr-cv-2020:vocabulary-range` | Vocabulary range |
| `cefr-cv-2020:grammatical-accuracy` | Grammatical accuracy |
| `cefr-cv-2020:orthographic-control` | Orthographic control |
| `cefr-cv-2020:phonological-control` | Phonological control |
| `cefr-cv-2020:identifying-cues-inferring` | Identifying cues and inferring (reception strategy) |
| `cefr-cv-2020:overall-listening-comprehension` | Overall listening comprehension (incl. Pre-A1 band) |
| `cefr-cv-2020:audio-media-recordings` | Listening to audio media and recordings |
| `cefr-cv-2020:announcements-instructions` | Listening to announcements and instructions |
| `cefr-cv-2020:understanding-conversation` | Understanding conversation between other speakers |
| `cefr-cv-2020:reading-correspondence` | Reading correspondence |
| `cefr-cv-2020:reading-orientation` | Reading for orientation |
| `cefr-cv-2020:overall-oral-production` | Overall oral production (incl. Pre-A1 band) |
| `cefr-cv-2020:sustained-monologue-describing` | Sustained monologue: describing experience |
| `cefr-cv-2020:sustained-monologue-giving-information` | Sustained monologue: giving information |
| `cefr-cv-2020:overall-written-production` | Overall written production |
| `cefr-cv-2020:overall-written-interaction` | Overall written interaction |
| `cefr-cv-2020:notes-messages-forms` | Notes, messages and forms |
| `cefr-cv-2020:correspondence` | Correspondence |
| `cefr-cv-2020:overall-oral-interaction` | Overall oral interaction |
| `cefr-cv-2020:information-exchange` | Information exchange |
| `cefr-cv-2020:obtaining-goods-services` | Obtaining goods and services |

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
