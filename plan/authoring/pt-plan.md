# P3d(pt) — variety decision and working notes

## Status (2026-12-22, after session 5)

Everything is staged under `content/pt/_drafts/staged/`; nothing is promoted or compiled, and there is no audio. Rebuild with `bash content/pt/_drafts/_generators/pt-pipeline.sh` (two runs are byte-identical).

| Layer | State | Source |
|---|---|---|
| Lexicon | 1,031 lexemes: A1 864, A2-1 156, Portugal's forms 11; 518 nouns with article, gender and plural. The 308 without pool evidence are listed one by one | `core-*.txt`, `pt-lex.py`; `_drafts/lexicon/REPORT.md` |
| Objectives | 35 (14 required for the estimate), claim policy, attainment, RESEARCH.md | `pt-objectives.py`, `pt-policy.py` |
| Units | 6 sections, 27 units, 108 lessons, guidebooks in Vietnamese; syllabus of 864 A1 lexemes by unit | `pt-units.py` |
| Concept cards | 20 cards, each shown by a lesson; 36 paradigm tables | `pt-concepts.py` |
| Lessons | 108 lessons, 1,307 exercises. All 864 A1 lexemes are taught, with their meaning shown, and met at least twice | `pt_lesson_lib.py`, `pt_text.py`, `pt-lessons-s1…s6.py`; proof and gate: `pt-lessons-check.py` |
| Reception and production | 29 readings, 288 clips, 56 speech items, 37 writing tasks, 22 conversations (exam included) | `pt-reception-s3.py`, `pt-speech-s4.py`, `pt-writing-s5.py`, `pt-scenarios-s6.py`, `pt-assessment.py`, `pt-exam-a1.py` |
| Checkpoints and placement | 6 checkpoints and the capstone, two forms each; 25 placement items in 4 stages | `pt-assessment.py` |
| Stories | 41 original stories, 615 sentences: 6 micro, 6 A1-1, 15 A1-2, 14 A2-1; at least 95 % known words in each | `stories-*.txt`, `pt-stories.py` |
| Exam track | `pt.exam.a1_brasil`, "Luyện đề A1 (tiếng Bồ Đào Nha Brazil)": the structure of ACESSO, two forms of 25 items that share nothing, `formatFidelity: "partial"` | `pt-exam-a1.py`, `_drafts/exam/FORMAT-SOURCES.md` |
| Answers | 6,301 right and wrong answers of every graded type, run through the app's graders | `_drafts/review/answers/*.jsonl`, `scripts/__tests__/pt-answers.test.ts` |

`course-draft validate --target pt` lists only what promotion and the audio run clear: clips without audio and generated files that do not exist yet.

**Session 5: the independent audit and what followed.** The audit (`review/findings/audit.jsonl`, 27 findings) found 1.7 % P0+P1 in the graded items, 0.7 % in the language, and 13.3 % among 30 earlier fixes. All 27 are fixed, and their classes swept: writing slots that refused a second wording, *tô/tá*, *beber/tomar*, times in figures, generated word orders and progressives, the tagger on *São* and *como*.
- `pt-nonsense.py`, a step of the pipeline, reads every accepted sentence of the course (6,796) and stops at one that looks like nonsense and is not in `review/flagged-read.txt` (255, all read by the author).
- LanguageTool 6.6 ran on all 10,396 strings. It found one generated nonsense (*estou de férias de férias*, removed); every other match is a named allowance (116).
- `review/fixes-all.jsonl` holds all 294 fixes of P0/P1 findings of every round (id, before, after; `bun content/pt/_drafts/review/fixes-all.ts` rebuilds it).

**Next step: a fresh reader reads `review/fixes-all.jsonl` whole.** Then `content/pt/REVIEW-AI.md`, which does not exist yet. The stories and the exam track were written after the audit: nobody but their author and the checkers has read them.

## Audio: voices, layers, dispatch

Voices: `kokoro-pm_alex` (A) and `kokoro-pf_dora` (B), selected in `content/audio/voice-casts.json` by the canary of 2026-10-21 (mean WER 0.14 and 0.19); `content/audio/pack-audio-manifest.json` names them for `pt-vi`. `fix/kokoro-torch` is merged here; without its torch pin no Kokoro voice can be made. No new canary is needed.

The workflow reads promoted content, so promote first. Rehearsed on 2026-12-22 in a throw-away clone:

```bash
bun scripts/author.ts promote --target pt --native vi --allow-missing-audio   # moves 28 files; its own compile then stops at the missing audio
LFT_AUDIO_PENDING=pt bun run content:compile                                  # rc 0
bun scripts/golden.ts --update --reason "pt-vi promoted"
# commit and push the branch, then:
bun scripts/audio.ts plan --lang pt --layer all --courses pt-vi --mode generate --dry-run   # 2,871 clips, 2,002 files
gh workflow run audio.yml --ref phase-4/pt-vi -f mode=generate -f lang=pt -f layer=all -f courses=pt-vi
```

- `layer` must be `all`: the plan refuses `pack` or `lexicon` alone for pt, because each would delete the other half.
- `reception` is 584 of these clips: listening, model answers, conversations, the exam and 18 bundled stories (the 6 of A1-1 and the first 12 of A1-2). The other stories use the device voice.
- `pt-en` keeps its 96 files with `courses=pt-vi`.
- After a failed QA run again with `-f reuse_run=<run id>`: only the failed clips are made again.
- **One audio run at a time.** `audio.yml` has the single concurrency group `audio`: one run works and one waits; a third dispatch cancels the one that waits. Look at `gh run list --workflow audio.yml` first.
- Expect a run in the order of the Spanish one (2,590 clips, more than 4 hours on the runner).

**Review (D-10): two answers passes and a language recheck done.** 460 findings in `content/pt/_drafts/review/findings/`, one decision each in `review/decisions/`. A script checked every decision marked fixed against the staged pack; the ones that had claimed too much carry a "correction".

What the second answers pass settled:
- *Tense.* Vietnamese marks none, so the prompt does (*thường, sẽ, đang, đã*). An unmarked prompt is present; the past is accepted only for one thing just experienced (*O jantar foi ótimo*).
- *Negation without commas.* A transcript has none; `NegationRules.clauseStarts` (set only in `src/lib/languages/pt.ts`) opens a new clause at a finite verb, a question word or a polite word.
- *Figures.* `figuresToWords` counts *1 maçã*, *R$ 10*, *às 9h* for the words of the key, except where the key is only a number.
- *Floors.* A floor is named by the number on the sign: *segundo andar* (2º) = *tầng hai*.

*Regression cases.* `review/answers/a2-answers.jsonl` holds the reviewer's tried answers that are not in another file (2,614, 632 of them wrong), with the 13 wrong answers that were accepted. Left out are about 280 "right" ones that stay refused: another word or meaning (*mochila, blusa, tênis* for *bolsa, camiseta, sapato*), an article on a mass noun (*bebo o leite*), a missing or added detail (*muito* where the prompt says *lắm*, *de manhã* where it does not), forms a teacher would correct (*é quase nove horas*), and rows whose label looks wrong (*não tenho três irmãos*). The past tense for a prompt now marked *sẽ* or *thường* is kept as a wrong answer.

**Before and at promotion:**
1. The CI job `languagetool` needs one step: `bun scripts/languagetool.ts --course pt-vi --server http://localhost:8081`. It cannot be added before, because the script reads `content/courses/pt-vi.json`. It costs about 13 minutes on two threads; the job has 30 for all courses, so raise its timeout or give pt its own job.
2. Audio, as above, and its audit.
3. The migration below, goldens, `plan/STATUS.md`, the user guide.
   In the rehearsal the promoted tree gave 3,932 passes and 19 failures in 11 test files. Two are the compile golden, one asks for the migration, one is the list of courses hidden from onboarding (now also `pt-en`). The other 15 mostly use `pt-en` as "a course without a registry or without authored pedagogy", and after `pt-vi` no such course is left. They need a made-up course: `inherited-fsrs-throwaway` (4), `pedagogy` (2), `pipeline` (2), `word-progress` (2), `course-profile` (2), `article-select-rules`, `ids-registry`, `evidence-routing`. `0e8eab89` did the same work for ko.
4. The owner's acceptance `ai-review:pt-vi` in `plan/OWNER-FINAL-CHECKLIST.md`. The entry in `release/KNOWN_LIMITATIONS.md` is written.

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

## ACESSO format
Read again on the board's own pages on 2026-12-22. Documents, facts and what the app makes of them: `content/pt/_drafts/exam/FORMAT-SOURCES.md` (promoted to `content/pt/exam/`). In short: four parts with published minutes and weights, a scale that starts at 55 %, no published item counts, kinds of question or sample paper.

## Sources
- [CAPLE (Wikipedia)](https://en.wikipedia.org/wiki/CAPLE), [IPOR CAPLE 2019 calendar](https://ipor.mo/wp-content/uploads/2019/01/calendario_2019_EN_final.pdf): ACESSO is the A1 certificate.
- [Celpe-Bras certificates](https://antishkola.com/pt/portugues/guia-celpe-bras/): lowest level Intermediário. Secondary; confirm with Inep before it is quoted to learners.
- [`pt_PT-tugão-medium` model files](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_PT/tug%C3%A3o/medium).
