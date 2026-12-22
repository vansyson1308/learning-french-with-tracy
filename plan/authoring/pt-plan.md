# P3d(pt) — variety decision and working notes

## Status (2026-12-22, after session 3)

Everything is staged under `content/pt/_drafts/staged/`; nothing is promoted or compiled, and there is no audio. Rebuild with `bash content/pt/_drafts/_generators/pt-pipeline.sh` (two runs are byte-identical).

| Layer | State | Source |
|---|---|---|
| Lexicon | 1,031 lexemes: A1 864, A2-1 156, Portugal's forms 11; 518 nouns with article, gender and plural. The 308 without pool evidence are listed one by one | `core-*.txt`, `pt-lex.py`; `_drafts/lexicon/REPORT.md` |
| Objectives | 35 (14 required for the estimate), claim policy, attainment, RESEARCH.md | `pt-objectives.py`, `pt-policy.py` |
| Units | 6 sections, 27 units, 108 lessons, guidebooks in Vietnamese; syllabus of 864 A1 lexemes by unit | `pt-units.py` |
| Concept cards | 20 cards, each shown by a lesson; 36 paradigm tables | `pt-concepts.py` |
| Lessons | 108 lessons, 1,307 exercises. All 864 A1 lexemes are taught, with their meaning shown, and met at least twice | `pt_lesson_lib.py`, `pt_text.py`, `pt-lessons-s1…s6.py`; proof and gate: `pt-lessons-check.py` |
| Reception and production | 17 readings, 234 clips, 56 speech items, 33 writing tasks, 18 conversations | `pt-reception-s3.py`, `pt-speech-s4.py`, `pt-writing-s5.py`, `pt-scenarios-s6.py`, `pt-assessment.py` |
| Checkpoints and placement | 6 checkpoints and the capstone, two forms each; 25 placement items in 4 stages | `pt-assessment.py` |
| Answers | 3,205 right and wrong answers of every graded type, run through the app's graders | `_drafts/review/answers/*.jsonl`, `scripts/__tests__/pt-answers.test.ts` |

`course-draft validate --target pt` lists 1,136 errors and only promotion can clear them: 901 clips without audio, 234 generated files that do not exist yet, and no `pt-vi` entry in `release/KNOWN_LIMITATIONS.md`.

**Review (D-10), first pass done.** 311 findings in `content/pt/_drafts/review/findings/` (answer keys of sections 1 to 6 and of the checks; language of the teaching layers and of the lessons), one decision each in `review/decisions/`, the corrected answers in `review/answers/`.

**Next step: a second answers pass**, on what changed most and nobody else has read yet:
- *The rules in `pt_text.py` and what they generate.* Request frames (`_requests`), a question word at the end, *só* before or after the verb, the progressive, time phrases that move, *fim / final de semana*. Read a new sample of about 200 alternatives (`alternatives` of the typed items) for wrong word order and for tense shifts that change the meaning (*O jantar estava ótimo* for *está*).
- *Lists that reach the cap.* The list of an item stops at 200; a right form can fall out of the end. The longest are *Um copo de água*, *A prova é muito fácil*, *Estou com dor no corpo*, *Quero o recibo*.
- *Concepts and refusals of speech items and conversations.* All production items and steps have them now. A transcript has no comma, so *não moro longe* may be yes or no: only *eu não …* is refused. Try polite refusals, answers in two sentences and *não* at the start.
- *Writing slots:* a slot said twice in different words counts as stuffing unless it is `repeatable`; try natural messages of two or three sentences.
- *Portugal's words that mean something else in Brazil* (bilhete, renda, empregado, rapariga, ementa): accepted only for a typed answer against the Brazilian key.

A language reader should look again at the lexicon examples and glosses changed after `l1-teach` and `l1-lessons` (*này* for a definite noun, *tomar café* as *ăn sáng*), and at every `NOT-IN-POOL` row of `_drafts/lexicon/REPORT.md`.

After that:
1. `content/pt/languagetool-allow.json`, a LanguageTool run over the lessons, and a pt-vi line in the CI job `languagetool`.
2. Audio with `pm_alex` and `pf_dora`, and its audit.
3. The stories and the ACESSO track, if the course is to have them at promotion.
4. Promotion: `release/KNOWN_LIMITATIONS.md`, the migration below, goldens.

Known and left open:
- A lesson may use a word in a sentence before the lesson that teaches it (252 lexemes, mostly function words). Only what the learner has to type is checked against what was shown before.
- Final *r*: the IPA writes /(ʁ)/ in infinitives and /ʁ/ elsewhere, and the sounds card says that it is weak. The audio audit has to compare this with what `pm_alex` and `pf_dora` say.
- Section title *Viên gạch nền* is shared by the -vi courses and stays until all are changed together.
- *O frigorífico está vazia* is accepted for *A geladeira está vazia*: the rewriting of Portugal's words fixes the article, not an adjective after the verb (`alignWith` in `src/lib/languages/pt.ts`). One typed item is concerned.
- In speech a comma cannot be heard, so *Não, tenho uma mochila* and *Não tenho uma mochila* are the same transcript; both are accepted where the first is the answer.

## Decision (2026-12-22, D-12 applied): `pt-vi` teaches Brazilian Portuguese; Portugal's forms are notes and accepted answers

D-12 (`plan/prompts/QC-2026-10-31.md`) makes pt-PT the text model only if two clean pt-PT speakers pass QA. Today there is at most one, and it cannot run in this repository. So text and audio are pt-BR (Kokoro-82M `pm_alex` and `pf_dora`, Apache-2.0, already chosen by the pt audition in `content/pt/reception/`), and `content/pt/VARIETY.md` says how Portugal's forms are treated. The ACESSO track stays `formatFidelity: "partial"` and says in Vietnamese that the exam itself is European Portuguese.

### Evidence, read on 2026-12-22 from the primary pages

| Candidate | What its own page says | Verdict |
|---|---|---|
| Piper `pt_PT-tugão-medium`, file on `main` (retrained 2026-11-13, commit `6b9cfaacb4`) | Dataset CC0 (OHF-Voice/voice-datasets); finetuned from `hifi_tts_92`, whose card says Hi-Fi TTS, CC BY 4.0, trained from scratch | Lineage is now clean: **one** pt-PT speaker. But its card says "Requires Piper 1.5 or higher", which is `piper1-gpl`; this repository pins `piper-tts` 1.2.0 and never uses the GPL successor (`engines.json`). Not run through QA. |
| the same voice at tag `v1.0.0` (the one this repo's tools can run) | finetuned from `lessac` | out (D-11) |
| Parler-TTS Mini Multilingual v1.1, "Sophia" | Portuguese data from CML-TTS and MLS (CC BY 4.0). Matching utterance ids: LibriVox reader 2961 "Leni" (13,814 + 20,341 of 34,182 utterances) | accent not stated anywhere; see the test below. Not a proven pt-PT speaker |
| Parler-TTS Mini Multilingual v1.1, "Nicholas" | the same, reader 4367 "Vicente Costa Filho" (4,396 of 4,411) | Brazilian by the evidence we have: a Brazilian-style surname, a Brazilian blog, and a catalogue of Brazilian authors |
| `logus2k/kokoro_tts_eu_pt` (repackaged as `styletts2-pt_pt_x_lisbon-tuga_kokoro-tugaphone`) | pt-PT, Apache-2.0 weights, "a single-speaker corpus" that it does not name, no listener evaluation | out until the corpus and its licence are named |
| OpenVoiceOS `pipertts_pt-PT_miro` / `_dii`, TigreGotico phoonnx `dii` | CC BY-NC-ND | out |
| kyutai pocket-tts Portuguese | weights CC BY 4.0; one Portuguese voice, whose clip licence is "not stated by Kyutai"; training data not declared | out |
| gradium phonon-40m-pt | CC BY-NC | out |
| facebook/mms-tts-por | CC BY-NC | out |

**The accent test on the Parler speakers did not settle it.** `wav2vec2-lv-60-espeak-cv-ft` transcribed nine MLS clips per reader, chosen for many *ti / di / te / de* syllables. Brazilian speech of the southeast turns these into [tʃ] and [dʒ]; Portugal's does not. Share heard as affricates: reader 2961 5 %, reader 4367 0 %, two other LibriVox readers of the same corpus 16 % and 25 %. The recogniser under-reports the feature (the pt-BR sample of `faber` gave 2 in about 13), and part of the Brazilian northeast has no affrication either, so the numbers do not tell Portugal from Recife. Reader 2961 may be Portuguese. Even then there would be one pt-PT speaker we can run, not two.

**What would reopen this:** two pt-PT speakers whose whole lineage is on the allowlist and who run on an allowed engine. The lexicon already carries Portugal's forms, so a later switch is a change of model text, not a new course.

**Migration, to do at promote time, not now.** `pt-en` progress is keyed by surfaces. Every one of its 56 words is a `pt:w:*` lexeme with the pack's own surface, so no `legacySurfaces` entry is needed and no `legacy-unmapped.json` either. The re-key needs a persistence step that names `pt` (see the comment at `V10_REKEYED_TARGETS` in `src/lib/persistence/migrations.ts`: the v10 list if no device build has v10 yet, otherwise the next version), with an RC3-style `pt-en` fixture.

## Superseded decision (2026-10-30): pt-PT as the production model

Kept for the record; the decision above replaces it.

**Why pt-PT:**
- **The A1 exam exists only on the European side.** CAPLE (Universidade de Lisboa) has an A1 exam, ACESSO, followed by CIPLE at A2. Celpe-Bras, the Brazilian exam, has no A1: its lowest certificate is Intermediário. A course whose promise is "A1 aligned, with exam practice" can only model ACESSO, and that exam is European Portuguese.
- **A clean voice exists.** `pt_PT-tugão-medium` (Piper): language pt_PT, one speaker, dataset licence CC0, per its `MODEL_CARD` read on 2026-10-30. CC0 is on the allowlist. It still needs its registry entry and the audio canary.

**How pt-BR is handled:**
- `content/pt/VARIETY.md` lists the differences that matter at A1, as notes: `você` and `tu` use, `autocarro`/`ônibus`, `comboio`/`trem`, `pequeno-almoço`/`café da manhã`, `estou a comer`/`estou comendo`, `telemóvel`/`celular`.
- Regional forms are recognised as variants, never taught as the model (the same rule as the German course, `plan/reports/P3d-de.md`).

**`pt-en` stays as it is.** That basic pack is pt-BR (`tchau`, `ônibus`, `trem`, `cachorro`, with `pt_BR` voices), and it keeps its bytes, like `de-en`. It stays `standalone`, so the app has two Portuguese courses of different varieties. The course list must say which is which.

## Risks listed on 2026-10-30 (1, 2 and 4 are closed by the decision above; 3 is answered under "Migration")
1. **One pt-PT voice only.** The validator requires two distinct voices for dialogue (voiceCast A ≠ B), and tugão has one speaker. No second allowlisted pt-PT voice has been found. Options, in order:
   - search again for a clean pt-PT voice;
   - a second voice derived deterministically from tugão (pitch and formant shift), if the ASR audit and listening prove it intelligible; it must be labelled as derived in the registry;
   - if neither works, the owner decides whether dialogue may use one voice, which means changing a gate. Never relax that gate silently.
2. **The pt lexicon evidence is mixed.** `content/pt/lexicon/derived/` and the canary were prepared for pt-BR (the canary tests `ti/di` palatalisation). The pool needs a variety pass: Kaikki tags and the pt-PT frequency list, with BR-only entries moved to variants. The canary must be rewritten for pt-PT (reduced vowels, final `s` as /ʃ/, `lh`/`nh`).
3. **The learner migration question.** `pt:w:*` ids must not collide with stored `pt-en` progress. Check `legacySurfaces` as in `de-vi`.

4. **Voice lineage and the second voice (research 2026-10-31).** `pt_PT-tugão-medium` is finetuned from Piper `lessac`, whose Blizzard 2013 dataset is under a research licence, so its CC0 dataset does not settle the voice. The owner decides this with the same question for siwis, thorsten and kerstin (`OWNER-FINAL-CHECKLIST.md` B1). Second-voice candidates read from primary cards:
   - `logus2k/kokoro_tts_eu_pt`: pt-PT, Apache-2.0 weights, corpus unnamed, so not adoptable until its licence is stated;
   - OpenVoiceOS `pipertts_pt-PT_dii` and `_miro`: CC-BY-NC-ND, fail;
   - `pipertts_pt-PT_voice3` and `_voice4`: no licence stated, fail;
   - Kokoro-82M is pt-BR only; MeloTTS has no Portuguese.
   No second voice is adopted yet.

## ACESSO format, as read on 2026-10-31 (the page's text, read directly)
[CAPLE's ACESSO page](https://caple.letras.ulisboa.pt/exame/1/acesso):
- Reading 20 min, 20 %; Writing 20 min, 15 %; Listening 25 min, 35 %; Speaking 8–10 min per pair, 30 % (its timetable says 10–15).
- Bands: Muito Bom 85–100, Bom 70–84, Suficiente 55–69. The page's details box gives the scale as 55–100 % and the total as about 1 h 35 plus a 15-minute break.
- Reading and Writing share one 40-minute slot in the timetable. Speaking is with two candidates where possible, and video-recorded.

Not published where we looked: item counts, task types, whether a component has its own minimum, and a sample paper. The page states no pass rule in words; 55 % comes from its scale. CAPLE reserves all rights in its papers, so items must be original. Until the format is known, the track cannot claim the exam's item structure.

## Before authoring items
Read the official ACESSO documents on the CAPLE site (`caple.letras.ulisboa.pt`) and record them in `content/pt/exam/FORMAT-SOURCES.md`: document, URL, version/date, read yes/no, parts, scoring, pass rule. Nothing about the format is modelled from secondary sources. A 2018 IPOR timetable (reading + writing 40 min, listening 25, speaking 10–15) is a lead only.

## Sources
- [CAPLE (Wikipedia)](https://en.wikipedia.org/wiki/CAPLE), [IPOR CAPLE 2019 calendar](https://ipor.mo/wp-content/uploads/2019/01/calendario_2019_EN_final.pdf): ACESSO is the A1 certificate.
- [Celpe-Bras certificates](https://antishkola.com/pt/portugues/guia-celpe-bras/): lowest level Intermediário. Secondary; confirm with Inep before it is quoted to learners.
- [`pt_PT-tugão-medium` model files](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_PT/tug%C3%A3o/medium).
