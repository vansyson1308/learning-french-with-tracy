# Golden CHANGELOG

Every re-bless of the compile manifest or the runtime snapshots is logged here by
`bun scripts/golden.ts --update --reason "..."` (date, reason, changed goldens).
A refactor must never appear in this file; only deliberate French changes do.

## 2026-10-14 — P1a initial bless: pins French compile artifacts and runtime behaviour before the Phase 1 refactors

- runtime: new      src/lib/__tests__/golden/snapshots/assessment/checkpoint.fr.checkpoint.section-1.json
- runtime: new      src/lib/__tests__/golden/snapshots/assessment/checkpoint.fr.checkpoint.section-3.json
- runtime: new      src/lib/__tests__/golden/snapshots/assessment/estimate.fresh.json
- runtime: new      src/lib/__tests__/golden/snapshots/assessment/estimate.multi-course.json
- runtime: new      src/lib/__tests__/golden/snapshots/assessment/estimate.v0-rich.json
- runtime: new      src/lib/__tests__/golden/snapshots/assessment/placement.stage-1.json
- runtime: new      src/lib/__tests__/golden/snapshots/evidence/fresh.json
- runtime: new      src/lib/__tests__/golden/snapshots/evidence/multi-course.json
- runtime: new      src/lib/__tests__/golden/snapshots/evidence/v0-rich.json
- runtime: new      src/lib/__tests__/golden/snapshots/grading/table.json
- runtime: new      src/lib/__tests__/golden/snapshots/lexicon/index.json
- runtime: new      src/lib/__tests__/golden/snapshots/lexicon/repository.json
- runtime: new      src/lib/__tests__/golden/snapshots/lexicon/search.json
- runtime: new      src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: new      src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: new      src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: new      src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: new      src/lib/__tests__/golden/snapshots/migrations/v0-rich.steps.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/checkpoint-section-3-attempt0.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/checkpoint-section-3-attempt0.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/checkpoint-section-3-attempt1.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/checkpoint-section-3-attempt1.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/conversation.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/conversation.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/mistakes-v0-rich.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/mistakes-v0-rich.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/path-u0-l0-first.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/path-u0-l0-first.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/path-u0-l0-replay.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/path-u0-l0-replay.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/path-ua-l0-flow.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/path-ua-l0-flow.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/placement-stage-1.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/placement-stage-1.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/srs-listening.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/srs-listening.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/srs-speaking.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/srs-speaking.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/srs-synthetic.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/srs-synthetic.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/srs-v0-rich.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/srs-v0-rich.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/writing-practice.definition.json
- runtime: new      src/lib/__tests__/golden/snapshots/session/writing-practice.trace.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/fresh.long.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/fresh.long.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/fresh.regular.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/fresh.regular.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/fresh.short.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/fresh.short.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/multi-course.long.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/multi-course.long.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/multi-course.regular.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/multi-course.regular.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/multi-course.short.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/multi-course.short.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/synthetic-due.long.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/synthetic-due.long.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/synthetic-due.regular.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/synthetic-due.regular.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/synthetic-due.short.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/synthetic-due.short.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v0-rich.long.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v0-rich.long.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v0-rich.regular.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v0-rich.regular.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v0-rich.short.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v0-rich.short.speak.json

## 2026-10-14 — P1b course profiles: the compiler now also emits src/content/course-profiles.json, src/content/ids/*, src/content/artifacts/*, src/content/flags.ts and src/content/lexicon/db-assets.ts (replacing db-asset.ts); every pre-existing French artifact and every runtime snapshot is byte-identical

- compile: new      src/content/artifacts/de-en.ts
- compile: new      src/content/artifacts/es-en.ts
- compile: new      src/content/artifacts/fr-en.ts
- compile: new      src/content/artifacts/index.ts
- compile: new      src/content/artifacts/it-en.ts
- compile: new      src/content/artifacts/ja-en.ts
- compile: new      src/content/artifacts/ko-en.ts
- compile: new      src/content/artifacts/pt-en.ts
- compile: new      src/content/artifacts/zh-en.ts
- compile: new      src/content/course-profiles.json
- compile: new      src/content/flags.ts
- compile: new      src/content/ids/fr.json
- compile: new      src/content/ids/index.ts
- compile: new      src/content/lexicon/db-assets.ts
- compile: missing  src/content/lexicon/db-asset.ts

## 2026-10-14 — P1c schema/compiler generalisation: the lexicon database is now one per target language (assets/lexicon/<lang>-lexicon-v3-<hash>.db, schema v3: examples columns target_text/native_text, FTS tokenizer by script) — the French database's logical dump is identical to v2 except user_version, metadata.schemaVersion/contentHash and the two examples column names (verified), so fr-index.json / fr-web-fallback.json / lexicon-quality.json / course-profiles.json / db-assets.ts and the lexicon/index runtime snapshot change only in contentHash/schemaVersion/db name; src/content/catalog.json is now generated and gains nativeCode; the synthetic test language xx adds src/content/test-only/** and content/reports/xx/*; every other French artifact and every other runtime snapshot is byte-identical

- compile: initial manifest (format compile-golden/2 — `lexiconDbs` keyed by language replaces `lexiconDb`; the format-1 manifest could not be diffed by the CLI, so the file-level diff below is taken from git against the P1b bless)
- compile: changed  src/content/catalog.json (now generated: every course row gains `nativeCode`; counts unchanged)
- compile: changed  src/content/course-profiles.json (fr-en `artifacts.lexiconDb` → assets/lexicon/fr-lexicon-v3-4fd93ff6c545b579.db)
- compile: changed  src/content/lexicon/db-assets.ts (same database rename)
- compile: changed  src/content/lexicon/fr-index.json (`contentHash` only: 07337cd4a8d13484 → 4fd93ff6c545b579)
- compile: changed  src/content/lexicon/fr-web-fallback.json (`contentHash` + `schemaVersion` 2 → 3 only)
- compile: changed  content/reports/lexicon-quality.json (`contentHash` only)
- compile: renamed  assets/lexicon/fr-lexicon-v2-07337cd4a8d13484.db → fr-lexicon-v3-4fd93ff6c545b579.db (logical dump identical except `user_version`, `metadata.schemaVersion`/`contentHash`, and `examples.fr`/`en` → `target_text`/`native_text`; verified row-for-row before the bless)
- compile: new      assets/lexicon/xx-lexicon-v3-c228fce0a96c54c4.db, src/content/test-only/** (23 files), content/reports/xx/*.json (8 files) — the synthetic test language, never bundled
- compile: unchanged every other French artifact (packs, concepts, assessment, reception, speech, writing, interaction, every other report, ATTRIBUTIONS.md, attributions.json) — byte-identical
- runtime: changed  src/lib/__tests__/golden/snapshots/lexicon/index.json (`contentHash` only); the other 53 runtime snapshots are byte-identical

## 2026-10-14 — P1d: persist v4 (per-course assessment, uiLanguage), backup envelope v2 (blob + learner store halves), new v3-assessed persona; cards/review log leave the blob

- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.steps.json
- runtime: new      src/lib/__tests__/golden/snapshots/assessment/estimate.v3-assessed.json
- runtime: new      src/lib/__tests__/golden/snapshots/evidence/v3-assessed.json
- runtime: new      src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v3-assessed.long.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v3-assessed.long.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v3-assessed.regular.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v3-assessed.regular.speak.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v3-assessed.short.silent.json
- runtime: new      src/lib/__tests__/golden/snapshots/today/v3-assessed.short.speak.json
- runtime: unchanged every French behaviour snapshot (today, evidence, assessment, session, grading, lexicon) for the existing personas — byte-identical; the migration diffs are only `persistVersion` 3→4, `assessment` → `assessmentByCourse`, `uiLanguage`, envelope v2 (`learner` half + manifest counts)
- compile: unchanged — no content artifact changed

## 2026-10-14 — P2b: fr-vi (Vietnamese-native French) course — new fr-vi compile artifacts + fr-vi lexicon DB pin; runtime migration goldens now end at persist v5 (assessment keyed by target language, D-4); French fr-en artifacts remain byte-identical (same lexicon hash 4fd93ff6c545b579)

- compile: changed  content/reports/cefr-claim-gate.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/flags.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/index.ts
- compile: new      src/content/artifacts/fr-vi.ts
- compile: new      src/content/assessment/fr-vi-checkpoints.json
- compile: new      src/content/assessment/fr-vi-objectives.json
- compile: new      src/content/assessment/fr-vi-placement.json
- compile: new      src/content/concepts/fr-vi-concepts.json
- compile: new      src/content/interaction/fr-vi-scenarios.json
- compile: new      src/content/lexicon/fr-vi-index.json
- compile: new      src/content/lexicon/fr-vi-web-fallback.json
- compile: new      src/content/packs/fr-vi.json
- compile: new      src/content/reception/fr-vi-reading.json
- compile: new      src/content/speech/fr-vi-speech-items.json
- compile: new      src/content/writing/fr-vi-writing.json
- compile: new      lexicon-db:fr-vi:fr-vi-lexicon-v3-b49c69da4dd7df8b.db
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.steps.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-10-14 — P3a: Spanish lexicon (800 lexemes) compiled from the ETL v2 evidence — new es artifacts (ids registry, lexicon index/fallback/DB pin, reports), es-en pack gains gradeTargets from the registry, db-assets/course-profiles/attributions list the new language and sources; French artifacts and every runtime snapshot byte-identical

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/es-en.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/index.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/es-en.json
- compile: new      content/reports/es/lexicon-quality.json
- compile: new      content/reports/es/lexicon-source-audit.json
- compile: new      src/content/ids/es.json
- compile: new      src/content/lexicon/es-index.json
- compile: new      src/content/lexicon/es-web-fallback.json
- compile: new      lexicon-db:es:es-lexicon-v3-e06659b53a31c566.db

## 2026-10-14 — P3b: registry gains the Kokoro-82M and MeloTTS engine entries (build-time only) — ATTRIBUTIONS.md / attributions.json regenerated; no content artifact changed, French byte-identical

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json

## 2026-10-21 — audio canary de/it/vi from data workflow (commits 758395ca, ea78252a, 92abc46d)

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: new      content/reports/de/audio-canary.json
- compile: new      content/reports/de/audio-recon.json
- compile: new      content/reports/it/audio-canary.json
- compile: new      content/reports/it/audio-recon.json
- compile: new      content/reports/vi/audio-canary.json
- compile: new      content/reports/vi/audio-recon.json

## 2026-10-21 — de voice cast B: thorsten-medium (same reader as A) replaced by kerstin-low under the different-speaker cast rule (QC 2026-10-21)

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json

## 2026-10-21 — register original-spanish-course (es-vi authored content source, P3d) — attributions only

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json

## 2026-10-21 — audio.yml es canary (all) run 39639505968

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: new      content/reports/es/audio-canary.json
- compile: new      content/reports/es/audio-recon.json

## 2026-10-21 — audio.yml pt canary (all) run 39641421297

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: new      content/reports/pt/audio-canary.json
- compile: new      content/reports/pt/audio-recon.json

## 2026-10-21 — audio.yml zh canary (all) run 39642847235

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: new      content/reports/zh/audio-canary.json
- compile: new      content/reports/zh/audio-recon.json

## 2026-10-21 — audio.yml en canary (all) run 39644566161

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: new      content/reports/en/audio-canary.json
- compile: new      content/reports/en/audio-recon.json

## 2026-10-21 — audio.yml ko canary (all) run 39647522722

- compile: new      content/reports/ko/audio-canary.json
- compile: new      content/reports/ko/audio-recon.json

## 2026-10-21 — audio.yml de canary (all) run 39648961207

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/de/audio-canary.json

## 2026-10-21 — merge main into phase-3/es-vi: audio canary bot commits (es, pt, zh, en, ko, de) and the original-spanish-course registry entry

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json

## 2026-10-21 — P3d es-vi: Vietnamese-first Spanish course promoted as the es primary (course roles); es-en standalone with its own English lexicon; French unchanged

- compile: changed  content/reports/es/lexicon-quality.json
- compile: changed  content/reports/es/lexicon-source-audit.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/es-en.ts
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/flags.ts
- compile: changed  src/content/ids/es.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/es-index.json
- compile: changed  src/content/lexicon/es-web-fallback.json
- compile: changed  src/content/packs/es-en.json
- compile: changed  src/content/packs/index.ts
- compile: new      content/reports/es/cefr-alignment.json
- compile: new      content/reports/es/cefr-claim-gate.json
- compile: new      content/reports/es/checkpoint-coverage.json
- compile: new      content/reports/es/course-objective-coverage.json
- compile: new      content/reports/es/placement-coverage.json
- compile: new      content/reports/es/reception-audio-census.json
- compile: new      src/content/artifacts/es-vi.ts
- compile: new      src/content/assessment/es-attainment.json
- compile: new      src/content/assessment/es-checkpoints.json
- compile: new      src/content/assessment/es-claim.json
- compile: new      src/content/assessment/es-objectives.json
- compile: new      src/content/assessment/es-placement.json
- compile: new      src/content/concepts/es-concepts.json
- compile: new      src/content/interaction/es-scenarios.json
- compile: new      src/content/lexicon/es-en-index.json
- compile: new      src/content/lexicon/es-en-web-fallback.json
- compile: new      src/content/packs/es-vi.json
- compile: new      src/content/reception/es-clip-assets.ts
- compile: new      src/content/reception/es-listening.json
- compile: new      src/content/reception/es-reading.json
- compile: new      src/content/speech/es-speech-items.json
- compile: new      src/content/writing/es-writing.json
- compile: new      lexicon-db:es-en:es-en-lexicon-v3-fd4864239463ab05.db
- compile: new      lexicon-db:es:es-lexicon-v3-10a77b6cc2091cc9.db
- compile: missing  lexicon-db:es:es-lexicon-v3-e06659b53a31c566.db

## 2026-10-21 — P3d: es-en lessons back to their original bytes (standalone course needs no objectives); default-course tie-break by exercise count keeps fr-en

- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/packs/es-en.json

## 2026-10-21 — P3d DELE A1 exam track for es-vi (content/es/exam/dele-a1.json, 2 parallel forms, 112 items) + exam readings/clips/speech/writing/scenarios; course-profiles gain es-vi exam capability and es-en standalone role; French artifacts unchanged

- compile: changed  content/reports/es/reception-audio-census.json
- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/interaction/es-scenarios.json
- compile: changed  src/content/reception/es-listening.json
- compile: changed  src/content/reception/es-reading.json
- compile: new      src/content/exam/es-exam-tracks.json

## 2026-10-21 — P3d: es-vi simpleForm exercises (lessons, checkpoints, exam) carry their task's cue card (optional simpleForm.cueFacts); French unchanged

- compile: changed  src/content/assessment/es-checkpoints.json
- compile: changed  src/content/exam/es-exam-tracks.json
- compile: changed  src/content/packs/es-vi.json
## 2026-10-21 — audio.yml ko canary (all) run 39651544358

- compile: changed  content/reports/ko/audio-canary.json

## 2026-10-21 — audio.yml zh canary (all) run 39652509384

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/zh/audio-canary.json
- compile: changed  src/content/attributions.json

## 2026-10-21 — audio.yml vi canary (all) run 39654112115

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/vi/audio-canary.json
- compile: changed  src/content/attributions.json

## 2026-10-21 — audio.yml ja canary (all) run 39654605445

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: new      content/reports/ja/audio-canary.json
- compile: new      content/reports/ja/audio-recon.json

## 2026-10-21 — merge origin/main into phase-3/es-vi: audio canary casts for ko/zh/vi/ja (bot commits 9fe89d1, 1b94313, 830cfad, 69b7900)

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/ko/audio-canary.json
- compile: changed  content/reports/vi/audio-canary.json
- compile: changed  content/reports/zh/audio-canary.json
- compile: changed  src/content/attributions.json
- compile: new      content/reports/ja/audio-canary.json
- compile: new      content/reports/ja/audio-recon.json

## 2026-10-22 — P3e §1: DELE A1 track re-authored to the 2020 model (reading 5/6/6/8, listening 25 min 5/5/8/7 played twice, writing 15-25 + 30-40 words, speaking 10+10 min 3 tasks; group pass rule 30/50 each; picture and pool formats); French unchanged

- compile: changed  content/reports/es/reception-audio-census.json
- compile: changed  src/content/exam/es-exam-tracks.json
- compile: changed  src/content/interaction/es-scenarios.json
- compile: changed  src/content/reception/es-listening.json
- compile: changed  src/content/reception/es-reading.json

## 2026-10-22 — P3e §2: daily new-words stream — TODAY plan gains dailyCount (0 without the stream; French composer output otherwise unchanged), persist v6 (dailyNewWords) in the migration snapshots, new <lang>-daily.json artifacts (es syllabus 623 A1 lexemes, fr derived from its existing lexicon); French content unchanged

- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/test-only/artifacts/xx-en.ts
- compile: changed  src/content/test-only/course-profiles.json
- compile: new      src/content/lexicon/es-daily.json
- compile: new      src/content/lexicon/fr-daily.json
- compile: new      src/content/test-only/lexicon/xx-daily.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/fresh.long.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/fresh.long.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/fresh.regular.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/fresh.regular.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/fresh.short.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/fresh.short.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/multi-course.long.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/multi-course.long.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/multi-course.regular.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/multi-course.regular.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/multi-course.short.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/multi-course.short.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/synthetic-due.long.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/synthetic-due.long.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/synthetic-due.regular.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/synthetic-due.regular.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/synthetic-due.short.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/synthetic-due.short.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v0-rich.long.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v0-rich.long.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v0-rich.regular.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v0-rich.regular.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v0-rich.short.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v0-rich.short.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v3-assessed.long.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v3-assessed.long.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v3-assessed.regular.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v3-assessed.regular.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v3-assessed.short.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/v3-assessed.short.speak.json

## 2026-10-22 — P3e §3: es-vi thin lessons filled to >= 5 exercises (126 new), 7 single scenario/form lessons declared via lessonKind, 3 duplicate payloads replaced (2 new dictation clips), 12 distractor-POS fixes, unit-b title de-calqued; French unchanged (legacyLessonShapes)

- compile: changed  content/reports/es/course-objective-coverage.json
- compile: changed  content/reports/es/reception-audio-census.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/reception/es-listening.json

## 2026-10-22 — P3e §3: default-course tie-break follows the course pickers' order (units, language name, id) instead of exercise counts — still fr-en; es-vi gradeTargets 248 after the lesson fill

- compile: changed  src/content/course-profiles.json

## 2026-10-22 — P3e §4: Peninsular Spanish as the production model (billete/zumo/coche/ordenador/móvil; Latin-American forms accepted and noted, 4 regional lexemes, 3 new lexemes), vosotros in concept cards, grammar-note person labels per language (French text identical); syllabus re-derived (622)

- compile: changed  content/reports/es/lexicon-quality.json
- compile: changed  content/reports/es/lexicon-source-audit.json
- compile: changed  src/content/concepts/es-concepts.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/es.json
- compile: changed  src/content/interaction/es-scenarios.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/es-daily.json
- compile: changed  src/content/lexicon/es-en-index.json
- compile: changed  src/content/lexicon/es-en-web-fallback.json
- compile: changed  src/content/lexicon/es-index.json
- compile: changed  src/content/lexicon/es-web-fallback.json
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/reception/es-listening.json
- compile: changed  src/content/reception/es-reading.json
- compile: changed  src/content/speech/es-speech-items.json
- compile: changed  src/content/writing/es-writing.json
- compile: new      lexicon-db:es-en:es-en-lexicon-v3-071b89e8ff44670c.db
- compile: new      lexicon-db:es:es-lexicon-v3-59447ed22ef7518e.db
- compile: missing  lexicon-db:es-en:es-en-lexicon-v3-fd4864239463ab05.db
- compile: missing  lexicon-db:es:es-lexicon-v3-10a77b6cc2091cc9.db

## 2026-10-22 — audio.yml ko canary (all) run 39705705422

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/ko/audio-canary.json
- compile: changed  src/content/attributions.json
## 2026-10-22 — fr simpleForm info card (bug fix approved 2026-10-22)

- compile: changed  src/content/assessment/fr-checkpoints.json
- compile: changed  src/content/assessment/fr-vi-checkpoints.json
- compile: changed  src/content/packs/fr-en.json
- compile: changed  src/content/packs/fr-vi.json

## 2026-10-22 — audio.yml zh canary (all) run 39707526129

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/zh/audio-canary.json

## 2026-10-22 — audio.yml vi canary (all) run 39708615496

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/vi/audio-canary.json
## 2026-10-22 — course-profiles.json gains defaultCourseByNative (P3e §7 locale default course); French content unchanged

- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/test-only/course-profiles.json

## 2026-10-22 — audio.yml ja canary (all) run 39710084983

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/ja/audio-canary.json
- compile: changed  src/content/attributions.json
## 2026-10-22 — es lexicon repaired by the LanguageTool gate (P3e §8): el alma/área/habla/haya, la TV, teclear, la amistad; 32 failing examples dropped; French unchanged

- compile: changed  content/reports/es/lexicon-quality.json
- compile: changed  content/reports/es/lexicon-source-audit.json
- compile: changed  src/content/assessment/es-checkpoints.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/es.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/es-daily.json
- compile: changed  src/content/lexicon/es-en-index.json
- compile: changed  src/content/lexicon/es-en-web-fallback.json
- compile: changed  src/content/lexicon/es-index.json
- compile: changed  src/content/lexicon/es-web-fallback.json
- compile: changed  src/content/writing/es-writing.json
- compile: new      lexicon-db:es-en:es-en-lexicon-v3-5f6495e69030db86.db
- compile: new      lexicon-db:es:es-lexicon-v3-f5b1152eba28c75a.db
- compile: missing  lexicon-db:es-en:es-en-lexicon-v3-071b89e8ff44670c.db
- compile: missing  lexicon-db:es:es-lexicon-v3-59447ed22ef7518e.db

## 2026-10-22 — es-vi beta label in course-profiles.json and three guidebook fixes (P3e §8); French unchanged

- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/packs/es-vi.json

## 2026-10-22 — es lexicon back-translation pass (P3e §8): homograph frequencies dropped, adjective/adverb surfaces, English glosses, Vietnamese translations; syllabus adds course-authored A1 lexemes; French unchanged

- compile: changed  content/reports/es/lexicon-quality.json
- compile: changed  content/reports/es/lexicon-source-audit.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/es.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/es-daily.json
- compile: changed  src/content/lexicon/es-en-index.json
- compile: changed  src/content/lexicon/es-en-web-fallback.json
- compile: changed  src/content/lexicon/es-index.json
- compile: changed  src/content/lexicon/es-web-fallback.json
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/writing/es-writing.json
- compile: new      lexicon-db:es-en:es-en-lexicon-v3-331e4292c6bb6e25.db
- compile: new      lexicon-db:es:es-lexicon-v3-c6fc82b48c7f025c.db
- compile: missing  lexicon-db:es-en:es-en-lexicon-v3-5f6495e69030db86.db
- compile: missing  lexicon-db:es:es-lexicon-v3-f5b1152eba28c75a.db

## 2026-10-22 — audio.yml es generate (all) run 39716862754

- compile: changed  src/content/audio-manifest.ts
- compile: new      content/reports/es/audio-census.json
- compile: new      content/reports/es/audio-quality.json

## 2026-10-22 — audio-manifest.ts: one entry per key (P3f A1 — pack/lexicon duplicate keys removed, TS1117)

- compile: changed  src/content/audio-manifest.ts

## 2026-10-22 — content/reports/audio-size.json added (P3f B3 audio size budget); French unchanged

- compile: new      content/reports/audio-size.json

## 2026-10-22 — P3f C: es-vi vosotros lesson + concept, topic→unit syllabus map, DELE format checked (checkedBy/checkedAt), catalog lesson count; French unchanged

- compile: changed  content/reports/es/course-objective-coverage.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/catalog.json
- compile: changed  src/content/concepts/es-concepts.json
- compile: changed  src/content/exam/es-exam-tracks.json
- compile: changed  src/content/lexicon/es-daily.json
- compile: changed  src/content/packs/es-vi.json

## 2026-10-22 — es reception assets keyed by the voice manifest's pipelineVersion 3 (P3f); French unchanged

- compile: changed  content/reports/es/reception-audio-census.json
- compile: changed  src/content/reception/es-listening.json

## 2026-10-22 — audio.yml es generate (all) run 39761607493

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/es/audio-census.json
- compile: changed  content/reports/es/audio-quality.json
- compile: changed  content/reports/es/reception-audio-census.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/reception/es-clip-assets.ts

## 2026-10-27 — P3g B: per-course bundles (src/content/courses/*, audio/*, course-loaders.ts, course-bundles.ts) loaded on demand; French content unchanged

- compile: new      src/content/audio/de-en.ts
- compile: new      src/content/audio/es-en.ts
- compile: new      src/content/audio/es-vi.ts
- compile: new      src/content/audio/fr-en.ts
- compile: new      src/content/audio/pt-en.ts
- compile: new      src/content/course-bundles.ts
- compile: new      src/content/course-loaders.ts
- compile: new      src/content/courses/de-en.ts
- compile: new      src/content/courses/es-en.ts
- compile: new      src/content/courses/es-vi.ts
- compile: new      src/content/courses/fr-en.ts
- compile: new      src/content/courses/fr-vi.ts
- compile: new      src/content/courses/it-en.ts
- compile: new      src/content/courses/ja-en.ts
- compile: new      src/content/courses/ko-en.ts
- compile: new      src/content/courses/pt-en.ts
- compile: new      src/content/courses/zh-en.ts
- compile: new      src/content/test-only/course-bundles.ts
- compile: new      src/content/test-only/course-loaders.ts
- compile: new      src/content/test-only/courses/xx-en.ts

## 2026-10-27 — P4a: inherited basic packs de/es/it/ja/ko/pt/zh-en repaired (real cloze fillBlanks, Korean spacing, Italian apostrophes, English typeAnswer alternatives instead of romanizations, German word-order note, words deduped across units); es-en profile gains hiddenFromOnboarding; persist v7 adds readingAid to the migration/backup snapshots. French artifacts unchanged.

- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/packs/de-en.json
- compile: changed  src/content/packs/es-en.json
- compile: changed  src/content/packs/it-en.json
- compile: changed  src/content/packs/ja-en.json
- compile: changed  src/content/packs/ko-en.json
- compile: changed  src/content/packs/pt-en.json
- compile: changed  src/content/packs/zh-en.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-10-28 — de lexicon reviewed (800 lexemes) now compiles into the de-en artifacts and de lexicon db; registry gains original-german-course — no French output changed

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/de-en.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/index.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/de-en.json
- compile: new      content/reports/de/lexicon-quality.json
- compile: new      content/reports/de/lexicon-source-audit.json
- compile: new      src/content/ids/de.json
- compile: new      src/content/lexicon/de-daily.json
- compile: new      src/content/lexicon/de-index.json
- compile: new      src/content/lexicon/de-web-fallback.json
- compile: new      lexicon-db:de:de-lexicon-v3-4db6dfb5515f3f46.db

## 2026-10-28 — de-en keeps the legacy scheduler (content/courses/de-en.profile.json enabled fsrs/dailySession false) now that the German lexicon compiles; no French output changed

- compile: changed  src/content/course-profiles.json
## 2026-10-28 — P5b graded stories: new artifacts src/content/stories/* (es, fr, fr-vi + sentence-audio modules) and content/reports/{,es/}stories-coverage.json; course profiles and artifact modules of es-vi, fr-en, fr-vi gain the stories capability and imports. Existing French artifacts unchanged.

- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/course-profiles.json
- compile: new      content/reports/es/stories-coverage.json
- compile: new      content/reports/stories-coverage.json
- compile: new      src/content/stories/es-stories.json
- compile: new      src/content/stories/es-story-assets.ts
- compile: new      src/content/stories/fr-stories.json
- compile: new      src/content/stories/fr-story-assets.ts
- compile: new      src/content/stories/fr-vi-stories.json

## 2026-10-28 — P5b graded stories: new artifacts src/content/stories/* (es, fr, fr-vi + sentence-audio modules) and content/reports/{,es/}stories-coverage.json; course profiles and artifact modules of es-vi, fr-en, fr-vi gain the stories capability and imports; Spanish story sentences keyed with storyPipelineVersion 4 (24 kbps). Existing French artifacts unchanged.

- compile: changed  src/content/stories/es-stories.json

## 2026-10-28 — audio.yml es generate (reception) run 40642656469

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/es/audio-census.json
- compile: changed  content/reports/es/audio-quality.json
- compile: changed  src/content/stories/es-stories.json
- compile: changed  src/content/stories/es-story-assets.ts

## 2026-10-28 — audio.yml fr generate (reception) run 40662829846

- compile: changed  content/reports/audio-size.json
- compile: changed  src/content/stories/fr-stories.json
- compile: changed  src/content/stories/fr-story-assets.ts
- compile: changed  src/content/stories/fr-vi-stories.json
- compile: new      content/reports/audio-census.json
- compile: new      content/reports/audio-quality.json
## 2026-10-28 — migration v8 (legacy re-key, P-unstick 2026-10-28): es-en wordStats/srs re-keyed surface -> es:w: ids in multi-course and v0-flat-legacy; toVersion 7 -> 8 in every persona; fr-en and every other course unchanged (verified by diff)

- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-10-28 — migration v9 (P3d(de)): German gains its id registry; persist 8 -> 9 in every persona (toVersion/persistVersion only — no fixture carries de-en progress); everything else unchanged

- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-10-28 — P3d(de) re-authored German lexicon (894 lexemes): ETL root fixes (de-noun head gender, adjectival nouns, function homographs) + reviewed Vietnamese re-applied; German artifacts only, French unchanged

- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  content/reports/de/lexicon-source-audit.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/de.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-daily.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: new      lexicon-db:de:de-lexicon-v3-5194c2b492a7089b.db
- compile: missing  lexicon-db:de:de-lexicon-v3-4db6dfb5515f3f46.db

## 2026-10-28 — merge of main (P5b stories) into phase-4/de-vi: manifest recombined (stories artifacts from main + German lexicon from this branch); no content change beyond the two sides

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/es/audio-census.json
- compile: changed  content/reports/es/audio-quality.json
- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/course-profiles.json
- compile: new      content/reports/audio-census.json
- compile: new      content/reports/audio-quality.json
- compile: new      content/reports/es/stories-coverage.json
- compile: new      content/reports/stories-coverage.json
- compile: new      src/content/stories/es-stories.json
- compile: new      src/content/stories/es-story-assets.ts
- compile: new      src/content/stories/fr-stories.json
- compile: new      src/content/stories/fr-story-assets.ts
- compile: new      src/content/stories/fr-vi-stories.json

## 2026-10-28 — QC 2026-10-28 §1: no migration v9 (persist back to 8; German joins the v8 re-key); German lexicon: legacySurfaces (de-en Freund/Name → der Freund/der Name), article forms die Eltern/der See/das Knie/das Virus, greetings as interjections, number words added; de registry gains legacySurfaces; es/fr registries and French byte-identical

- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  content/reports/de/lexicon-source-audit.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/de.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-daily.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: new      lexicon-db:de:de-lexicon-v3-048ee5240d5a727c.db
- compile: missing  lexicon-db:de:de-lexicon-v3-5194c2b492a7089b.db
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-10-28 — QC 2026-10-28 §4: new context-coverage reports (fr/es/de) from scripts/lib/context-coverage.ts; no existing artifact changes

- compile: new      content/reports/context-coverage.json
- compile: new      content/reports/de/context-coverage.json
- compile: new      content/reports/es/context-coverage.json
- compile: new      content/reports/xx/context-coverage.json

## 2026-10-28 — P3d(de): German lexicon 927 (core adverbs nicht/hier/auch/wo/wann/heute/morgen/gestern/aber frozen-in, number words); German artifacts only

- compile: changed  content/reports/de/context-coverage.json
- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  content/reports/de/lexicon-source-audit.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/de.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-daily.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: new      lexicon-db:de:de-lexicon-v3-0916999f215379e0.db
- compile: missing  lexicon-db:de:de-lexicon-v3-048ee5240d5a727c.db

## 2026-10-28 — P3d(de): lexicon-add das Zimmer (room; lexicon-add now accepts neuter nouns); German artifacts only

- compile: changed  content/reports/de/context-coverage.json
- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  content/reports/de/lexicon-source-audit.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/de.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-daily.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: new      lexicon-db:de:de-lexicon-v3-18d767decf144b2f.db
- compile: missing  lexicon-db:de:de-lexicon-v3-0916999f215379e0.db

## 2026-10-28 — P3d(de): lexicon-add 291 core A1 words found missing by a coverage check against the Goethe A1 word list (gehen, heissen, noch, ...); German artifacts only

- compile: changed  content/reports/de/context-coverage.json
- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  content/reports/de/lexicon-source-audit.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/de.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-daily.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: new      lexicon-db:de:de-lexicon-v3-e0ad6b654481b005.db
- compile: missing  lexicon-db:de:de-lexicon-v3-18d767decf144b2f.db

## 2026-10-28 — P3d(de): lexicon-add 360 core A1 words found missing by a coverage check against the Goethe A1 word list (gehen, heissen, noch, Suppe, months ...); German artifacts only

- compile: changed  content/reports/de/context-coverage.json
- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  content/reports/de/lexicon-source-audit.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/ids/de.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-daily.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: new      lexicon-db:de:de-lexicon-v3-2fe2e4397c15784c.db
- compile: missing  lexicon-db:de:de-lexicon-v3-e0ad6b654481b005.db

## 2026-10-28 — P3d(de): lexicon-add 360 core A1 words (Goethe A1 coverage check); syllabus derivation counts lexicon-add entries as course-selected (de +117, es syllabus re-derived +14: rojo, la playa, el martes ...); German and Spanish artifacts

- compile: changed  content/reports/de/context-coverage.json
- compile: changed  content/reports/es/context-coverage.json
- compile: changed  src/content/lexicon/de-daily.json
- compile: changed  src/content/lexicon/es-daily.json

## 2026-10-28 — audio.yml de generate (all) run 40744269854

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/context-coverage.json
- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/de-en.ts
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/de-en.ts
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-bundles.ts
- compile: changed  src/content/course-loaders.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/flags.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-daily.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: changed  src/content/packs/index.ts
- compile: new      content/reports/de/audio-census.json
- compile: new      content/reports/de/audio-quality.json
- compile: new      content/reports/de/cefr-alignment.json
- compile: new      content/reports/de/cefr-claim-gate.json
- compile: new      content/reports/de/checkpoint-coverage.json
- compile: new      content/reports/de/course-objective-coverage.json
- compile: new      content/reports/de/placement-coverage.json
- compile: new      content/reports/de/reception-audio-census.json
- compile: new      content/reports/de/stories-coverage.json
- compile: new      src/content/artifacts/de-vi.ts
- compile: new      src/content/assessment/de-attainment.json
- compile: new      src/content/assessment/de-checkpoints.json
- compile: new      src/content/assessment/de-claim.json
- compile: new      src/content/assessment/de-objectives.json
- compile: new      src/content/assessment/de-placement.json
- compile: new      src/content/audio/de-vi.ts
- compile: new      src/content/concepts/de-concepts.json
- compile: new      src/content/courses/de-vi.ts
- compile: new      src/content/exam/de-exam-tracks.json
- compile: new      src/content/interaction/de-scenarios.json
- compile: new      src/content/lexicon/de-en-index.json
- compile: new      src/content/lexicon/de-en-web-fallback.json
- compile: new      src/content/packs/de-vi.json
- compile: new      src/content/reception/de-clip-assets.ts
- compile: new      src/content/reception/de-listening.json
- compile: new      src/content/reception/de-reading.json
- compile: new      src/content/speech/de-speech-items.json
- compile: new      src/content/stories/de-stories.json
- compile: new      src/content/stories/de-story-assets.ts
- compile: new      src/content/writing/de-writing.json
- compile: new      lexicon-db:de-en:de-en-lexicon-v3-2fe2e4397c15784c.db
- compile: new      lexicon-db:de:de-lexicon-v3-28c29eadf27ceaa2.db
- compile: missing  lexicon-db:de:de-lexicon-v3-2fe2e4397c15784c.db

## 2026-10-29 — audio.yml de generate (all) run 40815633778

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/audio-census.json
- compile: changed  content/reports/de/audio-quality.json
- compile: changed  content/reports/de/context-coverage.json
- compile: changed  content/reports/de/reception-audio-census.json
- compile: changed  content/reports/de/stories-coverage.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/de-vi.ts
- compile: changed  src/content/exam/de-exam-tracks.json
- compile: changed  src/content/lexicon/de-daily.json
- compile: changed  src/content/reception/de-clip-assets.ts
- compile: changed  src/content/reception/de-listening.json
- compile: changed  src/content/stories/de-stories.json

## 2026-10-29 — languagetool de-vi triage: German lexicon example fixes and letter closings (de, de-en lexicon outputs and de-vi pack/writing/exam/reading; French unchanged)

- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/exam/de-exam-tracks.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-en-index.json
- compile: changed  src/content/lexicon/de-en-web-fallback.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: changed  src/content/packs/de-vi.json
- compile: changed  src/content/reception/de-reading.json
- compile: changed  src/content/writing/de-writing.json
- compile: new      lexicon-db:de-en:de-en-lexicon-v3-c8515df28bdf3c65.db
- compile: new      lexicon-db:de:de-lexicon-v3-1151654113acceb4.db
- compile: missing  lexicon-db:de-en:de-en-lexicon-v3-2fe2e4397c15784c.db
- compile: missing  lexicon-db:de:de-lexicon-v3-28c29eadf27ceaa2.db

## 2026-10-29 — exam-engine-v2: simulatedIndividually on the DELE and Goethe speaking sections (QC 2026-10-29 §2; French unchanged)
- compile: changed  src/content/exam/de-exam-tracks.json
- compile: changed  src/content/exam/es-exam-tracks.json

## 2026-10-29 — audio.yml es generate (all) run 40896689096

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/reception-audio-census.json
- compile: changed  content/reports/de/stories-coverage.json
- compile: changed  content/reports/es/audio-census.json
- compile: changed  content/reports/es/audio-quality.json
- compile: changed  content/reports/es/context-coverage.json
- compile: changed  content/reports/es/lexicon-quality.json
- compile: changed  content/reports/es/reception-audio-census.json
- compile: changed  content/reports/es/stories-coverage.json
- compile: changed  src/content/assessment/de-checkpoints.json
- compile: changed  src/content/assessment/es-checkpoints.json
- compile: changed  src/content/assessment/es-placement.json
- compile: changed  src/content/assessment/fr-vi-checkpoints.json
- compile: changed  src/content/assessment/fr-vi-objectives.json
- compile: changed  src/content/assessment/fr-vi-placement.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/es-vi.ts
- compile: changed  src/content/concepts/de-concepts.json
- compile: changed  src/content/concepts/es-concepts.json
- compile: changed  src/content/concepts/fr-vi-concepts.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/exam/de-exam-tracks.json
- compile: changed  src/content/exam/es-exam-tracks.json
- compile: changed  src/content/interaction/de-scenarios.json
- compile: changed  src/content/interaction/es-scenarios.json
- compile: changed  src/content/interaction/fr-vi-scenarios.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/es-index.json
- compile: changed  src/content/lexicon/es-web-fallback.json
- compile: changed  src/content/lexicon/fr-vi-index.json
- compile: changed  src/content/lexicon/fr-vi-web-fallback.json
- compile: changed  src/content/packs/de-vi.json
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/packs/fr-vi.json
- compile: changed  src/content/reception/de-clip-assets.ts
- compile: changed  src/content/reception/de-listening.json
- compile: changed  src/content/reception/de-reading.json
- compile: changed  src/content/reception/es-clip-assets.ts
- compile: changed  src/content/reception/es-listening.json
- compile: changed  src/content/reception/es-reading.json
- compile: changed  src/content/speech/de-speech-items.json
- compile: changed  src/content/speech/es-speech-items.json
- compile: changed  src/content/speech/fr-vi-speech-items.json
- compile: changed  src/content/stories/de-stories.json
- compile: changed  src/content/stories/es-stories.json
- compile: changed  src/content/stories/es-story-assets.ts
- compile: changed  src/content/stories/fr-stories.json
- compile: changed  src/content/stories/fr-vi-stories.json
- compile: changed  src/content/writing/de-writing.json
- compile: changed  src/content/writing/es-writing.json
- compile: new      lexicon-db:es:es-lexicon-v3-5fde8895e73ea664.db
- compile: new      lexicon-db:fr-vi:fr-vi-lexicon-v3-677e62c810756413.db
- compile: missing  lexicon-db:es:es-lexicon-v3-c6fc82b48c7f025c.db
- compile: missing  lexicon-db:fr-vi:fr-vi-lexicon-v3-b49c69da4dd7df8b.db

## 2026-10-29 — audio.yml de generate (all) run 40918763308

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/audio-census.json
- compile: changed  content/reports/de/audio-quality.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/de-en.ts
- compile: changed  src/content/audio/de-vi.ts
- compile: changed  src/content/reception/de-clip-assets.ts
- compile: changed  src/content/stories/de-stories.json
- compile: changed  src/content/stories/de-story-assets.ts

## 2026-10-29 — QC 2026-10-30 §2: choice questions whose options shared a picture are text-only (39 exercises in 10 packs, incl. 6 fr-en + 6 fr-vi); six A1-0 micro-stories each for es, de, fr; bare numbers are never story word tokens (Windows ICU parity, no change to the Linux output)

- compile: changed  content/reports/context-coverage.json
- compile: changed  content/reports/de/context-coverage.json
- compile: changed  content/reports/de/stories-coverage.json
- compile: changed  content/reports/es/context-coverage.json
- compile: changed  content/reports/es/stories-coverage.json
- compile: changed  content/reports/stories-coverage.json
- compile: changed  src/content/packs/de-en.json
- compile: changed  src/content/packs/de-vi.json
- compile: changed  src/content/packs/es-en.json
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/packs/fr-en.json
- compile: changed  src/content/packs/fr-vi.json
- compile: changed  src/content/packs/ja-en.json
- compile: changed  src/content/packs/ko-en.json
- compile: changed  src/content/packs/pt-en.json
- compile: changed  src/content/packs/zh-en.json
- compile: changed  src/content/stories/de-stories.json
- compile: changed  src/content/stories/es-stories.json
- compile: changed  src/content/stories/fr-stories.json
- compile: changed  src/content/stories/fr-vi-stories.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/multi-course.long.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/multi-course.long.speak.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/synthetic-due.regular.silent.json
- runtime: changed  src/lib/__tests__/golden/snapshots/today/synthetic-due.regular.speak.json

## 2026-10-30 — One right answer per choice question: seven zh-en, ja-en and pt-en distractors that also answered the question are replaced (no French change)

- compile: changed  src/content/packs/ja-en.json
- compile: changed  src/content/packs/pt-en.json
- compile: changed  src/content/packs/zh-en.json
## 2026-10-30 — audio.yml es generate (all) run 41002365173

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/context-coverage.json
- compile: changed  content/reports/de/context-coverage.json
- compile: changed  content/reports/de/reception-audio-census.json
- compile: changed  content/reports/de/stories-coverage.json
- compile: changed  content/reports/es/audio-census.json
- compile: changed  content/reports/es/audio-quality.json
- compile: changed  content/reports/es/context-coverage.json
- compile: changed  content/reports/es/stories-coverage.json
- compile: changed  content/reports/xx/context-coverage.json
- compile: changed  src/content/stories/de-stories.json
- compile: changed  src/content/stories/de-story-assets.ts
- compile: changed  src/content/stories/es-stories.json
- compile: changed  src/content/stories/es-story-assets.ts

## 2026-10-30 — audio.yml de generate (all) run 41005780237

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/audio-census.json
- compile: changed  content/reports/de/audio-quality.json
- compile: changed  content/reports/de/reception-audio-census.json
- compile: changed  src/content/stories/de-stories.json
- compile: changed  src/content/stories/de-story-assets.ts

## 2026-10-30 — audio.yml de recon (pack) run 41139331911

- compile: changed  content/reports/de/audio-recon.json

## 2026-10-30 — audio.yml de canary (pack) run 41139850849

- compile: changed  content/reports/de/audio-canary.json

## 2026-10-30 — audio.yml fr recon (pack) run 41141864687

- compile: new      content/reports/audio-recon.json

## 2026-10-30 — audio.yml fr canary (pack) run 41142564235

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: new      content/reports/audio-canary.json
## 2026-10-30 — audio.yml it generate (all) run 41117377680

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/artifacts/it-en.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-bundles.ts
- compile: changed  src/content/course-loaders.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/courses/it-en.ts
- compile: changed  src/content/flags.ts
- compile: changed  src/content/ids/index.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/index.ts
- compile: changed  src/content/packs/it-en.json
- compile: changed  src/content/stories/de-story-assets.ts
- compile: changed  src/content/stories/es-story-assets.ts
- compile: new      content/reports/it/audio-census.json
- compile: new      content/reports/it/audio-quality.json
- compile: new      content/reports/it/cefr-alignment.json
- compile: new      content/reports/it/cefr-claim-gate.json
- compile: new      content/reports/it/checkpoint-coverage.json
- compile: new      content/reports/it/context-coverage.json
- compile: new      content/reports/it/course-objective-coverage.json
- compile: new      content/reports/it/lexicon-quality.json
- compile: new      content/reports/it/lexicon-source-audit.json
- compile: new      content/reports/it/placement-coverage.json
- compile: new      content/reports/it/reception-audio-census.json
- compile: new      content/reports/it/stories-coverage.json
- compile: new      src/content/artifacts/it-vi.ts
- compile: new      src/content/assessment/it-attainment.json
- compile: new      src/content/assessment/it-checkpoints.json
- compile: new      src/content/assessment/it-claim.json
- compile: new      src/content/assessment/it-objectives.json
- compile: new      src/content/assessment/it-placement.json
- compile: new      src/content/audio/it-en.ts
- compile: new      src/content/audio/it-vi.ts
- compile: new      src/content/concepts/it-concepts.json
- compile: new      src/content/courses/it-vi.ts
- compile: new      src/content/exam/it-exam-tracks.json
- compile: new      src/content/ids/it.json
- compile: new      src/content/interaction/it-scenarios.json
- compile: new      src/content/lexicon/it-daily.json
- compile: new      src/content/lexicon/it-en-index.json
- compile: new      src/content/lexicon/it-en-web-fallback.json
- compile: new      src/content/lexicon/it-index.json
- compile: new      src/content/lexicon/it-web-fallback.json
- compile: new      src/content/packs/it-vi.json
- compile: new      src/content/reception/it-clip-assets.ts
- compile: new      src/content/reception/it-listening.json
- compile: new      src/content/reception/it-reading.json
- compile: new      src/content/speech/it-speech-items.json
- compile: new      src/content/stories/it-stories.json
- compile: new      src/content/stories/it-story-assets.ts
- compile: new      src/content/writing/it-writing.json
- compile: new      lexicon-db:it-en:it-en-lexicon-v3-a0f634dbabe0cb2c.db
- compile: new      lexicon-db:it:it-lexicon-v3-039b57df3447c90f.db

## 2026-10-30 — audio.yml it generate (all) run 41126080727

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/it/audio-census.json
- compile: changed  content/reports/it/audio-quality.json
- compile: changed  content/reports/it/reception-audio-census.json
- compile: changed  src/content/packs/it-vi.json
- compile: changed  src/content/reception/it-clip-assets.ts
- compile: changed  src/content/reception/it-listening.json
- compile: changed  src/content/stories/it-stories.json
- compile: changed  src/content/stories/it-story-assets.ts

## 2026-10-30 — merge main (it-vi, PR #56) into audio/voice-lineage: D-11 recon and canary manifests

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/de/audio-canary.json
- compile: changed  content/reports/de/audio-recon.json
- compile: changed  src/content/attributions.json
- compile: new      content/reports/audio-canary.json
- compile: new      content/reports/audio-recon.json

## 2026-10-30 — audio.yml de recon (pack) run 41146745656

- compile: changed  content/reports/de/audio-recon.json

## 2026-10-31 — audio.yml de canary (pack) run 41148825482

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/de/audio-canary.json
- compile: changed  src/content/attributions.json

## 2026-10-31 — audio.yml fr recon (pack) run 41153190179

- compile: changed  content/reports/audio-recon.json

## 2026-10-31 — audio.yml fr canary (pack) run 41153923121

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-canary.json

## 2026-10-31 — audio.yml de canary (pack) run 41156630437

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/de/audio-canary.json
- compile: changed  src/content/attributions.json

## 2026-10-31 — audio.yml fr canary (pack) run 41159613788

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-canary.json
- compile: changed  src/content/attributions.json

## 2026-11-01 — audio.yml fr generate (all) run 41333693701

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-census.json
- compile: changed  content/reports/audio-quality.json
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/reception-audio-census.json
- compile: changed  src/content/attributions.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/fr-en.ts
- compile: changed  src/content/reception/fr-clip-assets.ts
- compile: changed  src/content/reception/fr-listening.json
- compile: changed  src/content/stories/fr-stories.json
- compile: changed  src/content/stories/fr-story-assets.ts
- compile: changed  src/content/stories/fr-vi-stories.json

## 2026-11-01 — audio.yml de generate (pack) run 41344051942

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/audio-census.json
- compile: changed  content/reports/de/audio-quality.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/de-en.ts
- compile: changed  src/content/audio/de-vi.ts
- compile: changed  src/content/stories/de-stories.json

## 2026-11-02 — audio.yml de generate (all) run 41397563989

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/audio-census.json
- compile: changed  content/reports/de/audio-quality.json
- compile: changed  content/reports/de/reception-audio-census.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/de-vi.ts
- compile: changed  src/content/reception/de-clip-assets.ts
- compile: changed  src/content/reception/de-listening.json
- compile: changed  src/content/stories/de-stories.json
- compile: changed  src/content/stories/de-story-assets.ts

## 2026-11-02 — audio.yml pt generate (pack) run 41415900815

- compile: changed  content/reports/audio-size.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/pt-en.ts
- compile: new      content/reports/pt/audio-census.json
- compile: new      content/reports/pt/audio-quality.json

## 2026-11-02 — D-11 voice lineage

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json

## 2026-11-02 — audio.yml en generate (all) run 41503268148

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-bundles.ts
- compile: changed  src/content/course-loaders.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/flags.ts
- compile: changed  src/content/ids/index.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/index.ts
- compile: new      content/reports/en/audio-census.json
- compile: new      content/reports/en/audio-quality.json
- compile: new      content/reports/en/cefr-alignment.json
- compile: new      content/reports/en/cefr-claim-gate.json
- compile: new      content/reports/en/checkpoint-coverage.json
- compile: new      content/reports/en/context-coverage.json
- compile: new      content/reports/en/course-objective-coverage.json
- compile: new      content/reports/en/lexicon-quality.json
- compile: new      content/reports/en/lexicon-source-audit.json
- compile: new      content/reports/en/placement-coverage.json
- compile: new      content/reports/en/reception-audio-census.json
- compile: new      content/reports/en/stories-coverage.json
- compile: new      src/content/artifacts/en-vi.ts
- compile: new      src/content/assessment/en-attainment.json
- compile: new      src/content/assessment/en-checkpoints.json
- compile: new      src/content/assessment/en-claim.json
- compile: new      src/content/assessment/en-objectives.json
- compile: new      src/content/assessment/en-placement.json
- compile: new      src/content/audio/en-vi.ts
- compile: new      src/content/concepts/en-concepts.json
- compile: new      src/content/courses/en-vi.ts
- compile: new      src/content/exam/en-exam-tracks.json
- compile: new      src/content/ids/en.json
- compile: new      src/content/interaction/en-scenarios.json
- compile: new      src/content/lexicon/en-daily.json
- compile: new      src/content/lexicon/en-index.json
- compile: new      src/content/lexicon/en-web-fallback.json
- compile: new      src/content/packs/en-vi.json
- compile: new      src/content/reception/en-clip-assets.ts
- compile: new      src/content/reception/en-listening.json
- compile: new      src/content/reception/en-reading.json
- compile: new      src/content/speech/en-speech-items.json
- compile: new      src/content/stories/en-stories.json
- compile: new      src/content/stories/en-story-assets.ts
- compile: new      src/content/writing/en-writing.json
- compile: new      lexicon-db:en:en-lexicon-v3-bd5b9205e7ceace3.db

## 2026-11-02 — P4b Unihan attribution

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: new      content/hanviet/REVIEW.md
- compile: new      src/content/hanviet/ja.json
- compile: new      src/content/hanviet/ko.json
- compile: new      src/content/hanviet/zh.json

## 2026-11-03 — P4b CJK readings

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: changed  src/content/test-only/artifacts/index.ts
- compile: changed  src/content/test-only/course-bundles.ts
- compile: changed  src/content/test-only/course-loaders.ts
- compile: changed  src/content/test-only/course-profiles.json
- compile: changed  src/content/test-only/flags.ts
- compile: changed  src/content/test-only/ids/index.ts
- compile: changed  src/content/test-only/lexicon/db-assets.ts
- compile: changed  src/content/test-only/packs/index.ts
- compile: new      content/reports/xc/context-coverage.json
- compile: new      content/reports/xc/lexicon-quality.json
- compile: new      content/reports/xc/lexicon-source-audit.json
- compile: new      src/content/test-only/artifacts/xc-en.ts
- compile: new      src/content/test-only/courses/xc-en.ts
- compile: new      src/content/test-only/ids/xc.json
- compile: new      src/content/test-only/lexicon/xc-daily.json
- compile: new      src/content/test-only/lexicon/xc-index.json
- compile: new      src/content/test-only/lexicon/xc-web-fallback.json
- compile: new      src/content/test-only/packs/xc-en.json
- compile: new      lexicon-db:xc:xc-lexicon-v3-7d3e6ca9534c6cc0.db

## 2026-11-03 — P4b renderers and primers

- compile: changed  content/reports/xc/lexicon-quality.json
- compile: changed  src/content/test-only/course-profiles.json
- compile: changed  src/content/test-only/lexicon/db-assets.ts
- compile: changed  src/content/test-only/lexicon/xc-index.json
- compile: changed  src/content/test-only/lexicon/xc-web-fallback.json
- compile: new      content/ja/primer/REVIEW.md
- compile: new      content/ko/primer/REVIEW.md
- compile: new      content/zh/primer/REVIEW.md
- compile: new      src/content/primer/ja.json
- compile: new      src/content/primer/ko.json
- compile: new      src/content/primer/zh.json
- compile: new      lexicon-db:xc:xc-lexicon-v3-c01fdeb190986778.db
- compile: missing  lexicon-db:xc:xc-lexicon-v3-7d3e6ca9534c6cc0.db

## 2026-11-03 — P4c persist v9 (primerPassed): the migration runtime goldens only

Persisted-shape change next to its numbered migration (src/lib/persistence/migrations.ts v8 → v9): every persona's
migrated state gains `"primerPassed": {}`, the envelope's persistVersion and the golden's toVersion become 9. Nothing
else in the five files moved; no French learner value changed. Written with GOLDEN_UPDATE=1 on
migrations.golden.test.ts alone — the compile manifest was not re-blessed (the ja drift waits for the ja-vi promote).

- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-11-03 — audio.yml ja generate (all) run 41705404069

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/hanviet/REVIEW.md
- compile: changed  content/ja/primer/REVIEW.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/artifacts/ja-en.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-bundles.ts
- compile: changed  src/content/course-loaders.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/courses/ja-en.ts
- compile: changed  src/content/flags.ts
- compile: changed  src/content/hanviet/ja.json
- compile: changed  src/content/ids/index.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/index.ts
- compile: changed  src/content/packs/ja-en.json
- compile: changed  src/content/primer/ja.json
- compile: new      content/reports/ja/audio-census.json
- compile: new      content/reports/ja/audio-quality.json
- compile: new      content/reports/ja/cefr-alignment.json
- compile: new      content/reports/ja/cefr-claim-gate.json
- compile: new      content/reports/ja/checkpoint-coverage.json
- compile: new      content/reports/ja/context-coverage.json
- compile: new      content/reports/ja/course-objective-coverage.json
- compile: new      content/reports/ja/lexicon-quality.json
- compile: new      content/reports/ja/lexicon-source-audit.json
- compile: new      content/reports/ja/placement-coverage.json
- compile: new      content/reports/ja/reception-audio-census.json
- compile: new      content/reports/ja/stories-coverage.json
- compile: new      src/content/artifacts/ja-vi.ts
- compile: new      src/content/assessment/ja-attainment.json
- compile: new      src/content/assessment/ja-checkpoints.json
- compile: new      src/content/assessment/ja-claim.json
- compile: new      src/content/assessment/ja-objectives.json
- compile: new      src/content/assessment/ja-placement.json
- compile: new      src/content/audio/ja-en.ts
- compile: new      src/content/audio/ja-vi.ts
- compile: new      src/content/concepts/ja-concepts.json
- compile: new      src/content/courses/ja-vi.ts
- compile: new      src/content/exam/ja-exam-tracks.json
- compile: new      src/content/ids/ja.json
- compile: new      src/content/interaction/ja-scenarios.json
- compile: new      src/content/lexicon/ja-daily.json
- compile: new      src/content/lexicon/ja-en-index.json
- compile: new      src/content/lexicon/ja-en-web-fallback.json
- compile: new      src/content/lexicon/ja-index.json
- compile: new      src/content/lexicon/ja-web-fallback.json
- compile: new      src/content/packs/ja-vi.json
- compile: new      src/content/reception/ja-clip-assets.ts
- compile: new      src/content/reception/ja-listening.json
- compile: new      src/content/reception/ja-reading.json
- compile: new      src/content/speech/ja-speech-items.json
- compile: new      src/content/stories/ja-stories.json
- compile: new      src/content/stories/ja-story-assets.ts
- compile: new      src/content/writing/ja-writing.json
- compile: new      lexicon-db:ja-en:ja-en-lexicon-v3-c8772f8b3442a06f.db
- compile: new      lexicon-db:ja:ja-lexicon-v3-479f6878499612e0.db
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json

## 2026-11-03 — P4c: the Hán-Việt and ja primer D-10 review sheets regenerated after the review fixes

- no golden changed (manifest and snapshots identical)

## 2026-11-04 — audio.yml zh generate (all) run 41928304254

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/hanviet/REVIEW.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  content/zh/primer/REVIEW.md
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/artifacts/zh-en.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-bundles.ts
- compile: changed  src/content/course-loaders.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/flags.ts
- compile: changed  src/content/hanviet/zh.json
- compile: changed  src/content/ids/index.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/index.ts
- compile: changed  src/content/packs/zh-en.json
- compile: changed  src/content/primer/zh.json
- compile: new      content/reports/zh/audio-census.json
- compile: new      content/reports/zh/audio-quality.json
- compile: new      content/reports/zh/cefr-alignment.json
- compile: new      content/reports/zh/cefr-claim-gate.json
- compile: new      content/reports/zh/checkpoint-coverage.json
- compile: new      content/reports/zh/context-coverage.json
- compile: new      content/reports/zh/course-objective-coverage.json
- compile: new      content/reports/zh/lexicon-quality.json
- compile: new      content/reports/zh/lexicon-source-audit.json
- compile: new      content/reports/zh/placement-coverage.json
- compile: new      content/reports/zh/reception-audio-census.json
- compile: new      content/reports/zh/stories-coverage.json
- compile: new      src/content/artifacts/zh-vi.ts
- compile: new      src/content/assessment/zh-attainment.json
- compile: new      src/content/assessment/zh-checkpoints.json
- compile: new      src/content/assessment/zh-claim.json
- compile: new      src/content/assessment/zh-objectives.json
- compile: new      src/content/assessment/zh-placement.json
- compile: new      src/content/audio/zh-vi.ts
- compile: new      src/content/concepts/zh-concepts.json
- compile: new      src/content/courses/zh-vi.ts
- compile: new      src/content/exam/zh-exam-tracks.json
- compile: new      src/content/ids/zh.json
- compile: new      src/content/interaction/zh-scenarios.json
- compile: new      src/content/lexicon/zh-daily.json
- compile: new      src/content/lexicon/zh-en-index.json
- compile: new      src/content/lexicon/zh-en-web-fallback.json
- compile: new      src/content/lexicon/zh-index.json
- compile: new      src/content/lexicon/zh-web-fallback.json
- compile: new      src/content/packs/zh-vi.json
- compile: new      src/content/reception/zh-clip-assets.ts
- compile: new      src/content/reception/zh-listening.json
- compile: new      src/content/reception/zh-reading.json
- compile: new      src/content/speech/zh-speech-items.json
- compile: new      src/content/stories/zh-stories.json
- compile: new      src/content/stories/zh-story-assets.ts
- compile: new      src/content/writing/zh-writing.json
- compile: new      lexicon-db:zh-en:zh-en-lexicon-v3-ca3f6322a7ed8dfd.db
- compile: new      lexicon-db:zh:zh-lexicon-v3-246be96fba151e7d.db

## 2026-11-05 — audio key order without ICU: ja/zh manifest keys now in code-point order (Windows bun ICU ordered 累/红 differently from the Linux runner); fr/en and every Latin-script slice unchanged

- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/ja-en.ts
- compile: changed  src/content/audio/ja-vi.ts
- compile: changed  src/content/audio/zh-vi.ts

## 2026-12-22 — P4e: ko-vi promoted and compiled (ko-en standalone); progress v10 re-keys ko and zh

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/hanviet/REVIEW.md
- compile: changed  content/ko/primer/REVIEW.md
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/artifacts/ko-en.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-bundles.ts
- compile: changed  src/content/course-loaders.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/flags.ts
- compile: changed  src/content/hanviet/ko.json
- compile: changed  src/content/ids/index.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/index.ts
- compile: changed  src/content/packs/ko-en.json
- compile: changed  src/content/primer/ko.json
- compile: new      content/reports/ko/cefr-alignment.json
- compile: new      content/reports/ko/cefr-claim-gate.json
- compile: new      content/reports/ko/checkpoint-coverage.json
- compile: new      content/reports/ko/context-coverage.json
- compile: new      content/reports/ko/course-objective-coverage.json
- compile: new      content/reports/ko/lexicon-quality.json
- compile: new      content/reports/ko/lexicon-source-audit.json
- compile: new      content/reports/ko/placement-coverage.json
- compile: new      content/reports/ko/reception-audio-census.json
- compile: new      content/reports/ko/stories-coverage.json
- compile: new      src/content/artifacts/ko-vi.ts
- compile: new      src/content/assessment/ko-attainment.json
- compile: new      src/content/assessment/ko-checkpoints.json
- compile: new      src/content/assessment/ko-claim.json
- compile: new      src/content/assessment/ko-objectives.json
- compile: new      src/content/assessment/ko-placement.json
- compile: new      src/content/concepts/ko-concepts.json
- compile: new      src/content/courses/ko-vi.ts
- compile: new      src/content/exam/ko-exam-tracks.json
- compile: new      src/content/ids/ko.json
- compile: new      src/content/interaction/ko-scenarios.json
- compile: new      src/content/lexicon/ko-daily.json
- compile: new      src/content/lexicon/ko-en-index.json
- compile: new      src/content/lexicon/ko-en-web-fallback.json
- compile: new      src/content/lexicon/ko-index.json
- compile: new      src/content/lexicon/ko-web-fallback.json
- compile: new      src/content/packs/ko-vi.json
- compile: new      src/content/reception/ko-clip-assets.ts
- compile: new      src/content/reception/ko-listening.json
- compile: new      src/content/reception/ko-reading.json
- compile: new      src/content/speech/ko-speech-items.json
- compile: new      src/content/stories/ko-stories.json
- compile: new      src/content/stories/ko-story-assets.ts
- compile: new      src/content/writing/ko-writing.json
- compile: new      lexicon-db:ko-en:ko-en-lexicon-v3-b583f092bc93f588.db
- compile: new      lexicon-db:ko:ko-lexicon-v3-c6707f097d5bd0f1.db
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-12-22 — P4e ko-vi: D-10 pass 1 fixes to lessons, stories, checkpoints and exam; one announcement dictation in checkpoint 3

- compile: changed  content/hanviet/REVIEW.md
- compile: changed  content/ko/primer/REVIEW.md
- compile: changed  content/reports/ko/cefr-claim-gate.json
- compile: changed  content/reports/ko/checkpoint-coverage.json
- compile: changed  content/reports/ko/context-coverage.json
- compile: changed  content/reports/ko/course-objective-coverage.json
- compile: changed  content/reports/ko/lexicon-quality.json
- compile: changed  content/reports/ko/lexicon-source-audit.json
- compile: changed  content/reports/ko/placement-coverage.json
- compile: changed  content/reports/ko/reception-audio-census.json
- compile: changed  content/reports/ko/stories-coverage.json
- compile: changed  src/content/assessment/ko-checkpoints.json
- compile: changed  src/content/assessment/ko-objectives.json
- compile: changed  src/content/assessment/ko-placement.json
- compile: changed  src/content/concepts/ko-concepts.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/exam/ko-exam-tracks.json
- compile: changed  src/content/ids/ko.json
- compile: changed  src/content/interaction/ko-scenarios.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/ko-daily.json
- compile: changed  src/content/lexicon/ko-en-index.json
- compile: changed  src/content/lexicon/ko-en-web-fallback.json
- compile: changed  src/content/lexicon/ko-index.json
- compile: changed  src/content/lexicon/ko-web-fallback.json
- compile: changed  src/content/packs/ko-vi.json
- compile: changed  src/content/primer/ko.json
- compile: changed  src/content/reception/ko-listening.json
- compile: changed  src/content/reception/ko-reading.json
- compile: changed  src/content/speech/ko-speech-items.json
- compile: changed  src/content/stories/ko-stories.json
- compile: changed  src/content/writing/ko-writing.json
- compile: new      lexicon-db:ko-en:ko-en-lexicon-v3-35f4fac7dbfb88d0.db
- compile: new      lexicon-db:ko:ko-lexicon-v3-3070525450929ed0.db
- compile: missing  lexicon-db:ko-en:ko-en-lexicon-v3-b583f092bc93f588.db
- compile: missing  lexicon-db:ko:ko-lexicon-v3-c6707f097d5bd0f1.db

## 2026-12-22 — ko-vi review pass 2: accepted-answer rules, writing rubrics, speech concepts and scenario slots; story names; no other course touched

- compile: changed  content/reports/ko/context-coverage.json
- compile: changed  content/reports/ko/lexicon-quality.json
- compile: changed  content/reports/ko/reception-audio-census.json
- compile: changed  content/reports/ko/stories-coverage.json
- compile: changed  src/content/assessment/ko-checkpoints.json
- compile: changed  src/content/assessment/ko-placement.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/interaction/ko-scenarios.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/ko-index.json
- compile: changed  src/content/lexicon/ko-web-fallback.json
- compile: changed  src/content/packs/ko-vi.json
- compile: changed  src/content/reception/ko-listening.json
- compile: changed  src/content/reception/ko-reading.json
- compile: changed  src/content/speech/ko-speech-items.json
- compile: changed  src/content/stories/ko-stories.json
- compile: changed  src/content/writing/ko-writing.json
- compile: new      lexicon-db:ko:ko-lexicon-v3-bfee78548e9183f0.db
- compile: missing  lexicon-db:ko:ko-lexicon-v3-3070525450929ed0.db

## 2026-12-22 — P4e ko-vi: 1만/1천 and unspaced answers fold alike, more negations, unfinished review decisions in ko lessons

- compile: changed  src/content/packs/ko-vi.json

## 2026-12-22 — P4e ko-vi: writing tasks after the second review pass

- compile: changed  src/content/assessment/ko-checkpoints.json
- compile: changed  src/content/packs/ko-vi.json
- compile: changed  src/content/writing/ko-writing.json

## 2026-12-22 — P5h: findings of the two link reviewers (93), one word's reading in the Japanese table, three Spanish and German example sentences

- compile: changed  content/hanviet/REVIEW.md
- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  content/reports/es/lexicon-quality.json
- compile: changed  src/content/artifacts/de-vi.ts
- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/artifacts/it-vi.ts
- compile: changed  src/content/artifacts/ja-vi.ts
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/artifacts/zh-vi.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/hanviet/ja.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-en-index.json
- compile: changed  src/content/lexicon/de-en-web-fallback.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: changed  src/content/lexicon/es-en-index.json
- compile: changed  src/content/lexicon/es-en-web-fallback.json
- compile: changed  src/content/lexicon/es-index.json
- compile: changed  src/content/lexicon/es-web-fallback.json
- compile: changed  src/content/writing/de-writing.json
- compile: new      src/content/bridge/de.json
- compile: new      src/content/bridge/es.json
- compile: new      src/content/bridge/fr.json
- compile: new      src/content/bridge/it.json
- compile: new      src/content/bridge/ja.json
- compile: new      src/content/bridge/ko.json
- compile: new      src/content/bridge/zh.json
- compile: new      lexicon-db:de-en:de-en-lexicon-v3-89e422f5d0e35462.db
- compile: new      lexicon-db:de:de-lexicon-v3-e6005bd47764396d.db
- compile: new      lexicon-db:es-en:es-en-lexicon-v3-022d50e94512d6fd.db
- compile: new      lexicon-db:es:es-lexicon-v3-a971e19f3e6cb31c.db
- compile: missing  lexicon-db:de-en:de-en-lexicon-v3-c8515df28bdf3c65.db
- compile: missing  lexicon-db:de:de-lexicon-v3-1151654113acceb4.db
- compile: missing  lexicon-db:es-en:es-en-lexicon-v3-331e4292c6bb6e25.db
- compile: missing  lexicon-db:es:es-lexicon-v3-5fde8895e73ea664.db
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-12-22 — P5a: persist v12 adds memoryFits (the fitted review schedule per language); scheduling outputs with the default weights are unchanged

- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json
## 2026-12-22 — P5h: the independent audit of the word links (12 findings)

- compile: changed  src/content/bridge/de.json
- compile: changed  src/content/bridge/es.json
- compile: changed  src/content/bridge/fr.json
- compile: changed  src/content/bridge/it.json
- compile: changed  src/content/bridge/ja.json
- compile: changed  src/content/bridge/ko.json
- compile: changed  src/content/bridge/zh.json

## 2026-12-22 — P5i: persist v13 adds encounters and storyRecall; no other field moves

- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json
## 2026-12-22 — P4e ko-vi: speech items and scenarios after the second review pass

- compile: changed  src/content/assessment/ko-checkpoints.json
- compile: changed  src/content/assessment/ko-placement.json
- compile: changed  src/content/interaction/ko-scenarios.json
- compile: changed  src/content/packs/ko-vi.json
- compile: changed  src/content/reception/ko-listening.json
- compile: changed  src/content/speech/ko-speech-items.json

## 2026-12-22 — ko-vi independent audit: fixes of its findings

- compile: changed  content/reports/ko/lexicon-quality.json
- compile: changed  content/reports/ko/stories-coverage.json
- compile: changed  src/content/assessment/ko-checkpoints.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/exam/ko-exam-tracks.json
- compile: changed  src/content/interaction/ko-scenarios.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/ko-en-index.json
- compile: changed  src/content/lexicon/ko-en-web-fallback.json
- compile: changed  src/content/lexicon/ko-index.json
- compile: changed  src/content/lexicon/ko-web-fallback.json
- compile: changed  src/content/packs/ko-vi.json
- compile: changed  src/content/speech/ko-speech-items.json
- compile: changed  src/content/stories/ko-stories.json
- compile: changed  src/content/writing/ko-writing.json
- compile: new      lexicon-db:ko-en:ko-en-lexicon-v3-02ef3066750d9ea1.db
- compile: new      lexicon-db:ko:ko-lexicon-v3-a57be6c9dc92ce0d.db
- compile: missing  lexicon-db:ko-en:ko-en-lexicon-v3-35f4fac7dbfb88d0.db
- compile: missing  lexicon-db:ko:ko-lexicon-v3-bfee78548e9183f0.db

## 2026-12-22 — ko: recheck of fixes, list B

- compile: changed  content/reports/ko/stories-coverage.json
- compile: changed  src/content/assessment/ko-checkpoints.json
- compile: changed  src/content/interaction/ko-scenarios.json
- compile: changed  src/content/packs/ko-vi.json
- compile: changed  src/content/stories/ko-stories.json

## 2026-12-22 — ko-vi: the 38 findings of the recheck of fix list A (spoken concepts as runs, colleagues in the other-person filter, refusedConcepts)

- compile: changed  content/hanviet/REVIEW.md
- compile: changed  src/content/assessment/ko-checkpoints.json
- compile: changed  src/content/assessment/ko-placement.json
- compile: changed  src/content/hanviet/ko.json
- compile: changed  src/content/interaction/ko-scenarios.json
- compile: changed  src/content/packs/ko-vi.json
- compile: changed  src/content/speech/ko-speech-items.json
- compile: changed  src/content/writing/ko-writing.json

## 2026-12-22 — ko-vi: recheck of fix list A

- compile: changed  src/content/interaction/ko-scenarios.json

## 2026-12-22 — ko-vi second recheck (refix-c): 31 findings on spoken, scenario and writing answers; WritingSlot.refused

- compile: changed  src/content/assessment/ko-checkpoints.json
- compile: changed  src/content/assessment/ko-placement.json
- compile: changed  src/content/interaction/ko-scenarios.json
- compile: changed  src/content/packs/ko-vi.json
- compile: changed  src/content/speech/ko-speech-items.json
- compile: changed  src/content/writing/ko-writing.json

## 2026-12-22 — ko: second-to-last answer-key recheck (refix-d), 16 findings

- compile: changed  src/content/assessment/ko-checkpoints.json
- compile: changed  src/content/interaction/ko-scenarios.json
- compile: changed  src/content/packs/ko-vi.json
- compile: changed  src/content/speech/ko-speech-items.json
- compile: changed  src/content/writing/ko-writing.json

## 2026-12-22 — ko: answer-key recheck refix-d, the two interview answers kept apart

- no golden changed (manifest and snapshots identical)

## 2026-12-22 — ko: answer-key recheck refix-d, the two interview answers kept apart

- compile: changed  src/content/interaction/ko-scenarios.json

## 2026-12-22 — bridge: merge of the final ko-vi course

- compile: changed  content/hanviet/REVIEW.md
- compile: changed  content/reports/de/lexicon-quality.json
- compile: changed  content/reports/es/lexicon-quality.json
- compile: changed  src/content/artifacts/de-vi.ts
- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/artifacts/it-vi.ts
- compile: changed  src/content/artifacts/ja-vi.ts
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/artifacts/zh-vi.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/hanviet/ja.json
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/lexicon/de-en-index.json
- compile: changed  src/content/lexicon/de-en-web-fallback.json
- compile: changed  src/content/lexicon/de-index.json
- compile: changed  src/content/lexicon/de-web-fallback.json
- compile: changed  src/content/lexicon/es-en-index.json
- compile: changed  src/content/lexicon/es-en-web-fallback.json
- compile: changed  src/content/lexicon/es-index.json
- compile: changed  src/content/lexicon/es-web-fallback.json
- compile: changed  src/content/writing/de-writing.json
- compile: new      src/content/bridge/de.json
- compile: new      src/content/bridge/es.json
- compile: new      src/content/bridge/fr.json
- compile: new      src/content/bridge/it.json
- compile: new      src/content/bridge/ja.json
- compile: new      src/content/bridge/ko.json
- compile: new      src/content/bridge/zh.json
- compile: new      lexicon-db:de-en:de-en-lexicon-v3-89e422f5d0e35462.db
- compile: new      lexicon-db:de:de-lexicon-v3-e6005bd47764396d.db
- compile: new      lexicon-db:es-en:es-en-lexicon-v3-022d50e94512d6fd.db
- compile: new      lexicon-db:es:es-lexicon-v3-a971e19f3e6cb31c.db
- compile: missing  lexicon-db:de-en:de-en-lexicon-v3-c8515df28bdf3c65.db
- compile: missing  lexicon-db:de:de-lexicon-v3-1151654113acceb4.db
- compile: missing  lexicon-db:es-en:es-en-lexicon-v3-331e4292c6bb6e25.db
- compile: missing  lexicon-db:es:es-lexicon-v3-5fde8895e73ea664.db

## 2026-12-22 — memory: merge of ko-vi and the bridge; default scheduling unchanged

- no golden changed (manifest and snapshots identical)
## 2026-12-22 — bridge: refuter findings (tone rules state their condition, near pairs need one part of speech, source registered)

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: changed  src/content/bridge/de.json
- compile: changed  src/content/bridge/es.json
- compile: changed  src/content/bridge/fr.json
- compile: changed  src/content/bridge/it.json
- compile: changed  src/content/bridge/ja.json
- compile: changed  src/content/bridge/zh.json

## 2026-12-22 — P5k: DELF A1 track for fr-en and fr-vi, additions only (75 clips, 8 readings, 6 conversations, exam track; audio pending)

- compile: changed  content/reports/context-coverage.json
- compile: changed  content/reports/reception-audio-census.json
- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/interaction/fr-scenarios.json
- compile: changed  src/content/interaction/fr-vi-scenarios.json
- compile: changed  src/content/reception/fr-clip-assets.ts
- compile: changed  src/content/reception/fr-listening.json
- compile: changed  src/content/reception/fr-reading.json
- compile: changed  src/content/reception/fr-vi-reading.json
- compile: new      src/content/exam/fr-exam-tracks.json
- compile: new      src/content/exam/fr-vi-exam-tracks.json
## 2026-12-22 — memory: merge of the bridge after its review

- no golden changed (manifest and snapshots identical)

## 2026-12-22 — stories: merge of the memory and bridge branches

- no golden changed (manifest and snapshots identical)

## 2026-12-22 — P5k: DELF A1 texts after the two reviews (four tasks replaced, wider answers, points by turns); fr-en gains records only

- compile: changed  content/reports/context-coverage.json
- compile: changed  content/reports/reception-audio-census.json
- compile: changed  src/content/exam/fr-exam-tracks.json
- compile: changed  src/content/exam/fr-vi-exam-tracks.json
- compile: changed  src/content/interaction/fr-scenarios.json
- compile: changed  src/content/interaction/fr-vi-scenarios.json
- compile: changed  src/content/reception/fr-clip-assets.ts
- compile: changed  src/content/reception/fr-listening.json
- compile: changed  src/content/reception/fr-reading.json
- compile: changed  src/content/reception/fr-vi-reading.json

## 2026-12-22 — P5k: each way to answer in the DELF A1 conversations has a sample of its own

- compile: changed  src/content/interaction/fr-scenarios.json
- compile: changed  src/content/interaction/fr-vi-scenarios.json

## 2026-12-22 — P5k: DELF A1 after the second reading (four recordings, answers, message points)

- compile: changed  src/content/exam/fr-exam-tracks.json
- compile: changed  src/content/exam/fr-vi-exam-tracks.json
- compile: changed  src/content/interaction/fr-scenarios.json
- compile: changed  src/content/interaction/fr-vi-scenarios.json
- compile: changed  src/content/reception/fr-listening.json
## 2026-12-22 — P5c: new files src/content/forms/* (written forms of the lexicon words for reading own texts); every earlier output, French included, is byte-identical

- compile: new      src/content/forms/de.json
- compile: new      src/content/forms/en.json
- compile: new      src/content/forms/es.json
- compile: new      src/content/forms/fr.json
- compile: new      src/content/forms/it.json
- compile: new      src/content/forms/ja.json
- compile: new      src/content/forms/ko.json
- compile: new      src/content/forms/loaders.ts
- compile: new      src/content/forms/zh.json

## 2026-12-22 — P5j: persist v15 adds trials; the simulation report of the decision rule; no French output moves

- compile: new      content/reports/self-trial-simulation.json
## 2026-12-22 — P5c: src/content/forms de, es, it gain plurals, feminines and joined pronouns; every other output, French included, is byte-identical; migration snapshots: persist version 14, no data changed

- compile: changed  src/content/forms/de.json
- compile: changed  src/content/forms/es.json
- compile: changed  src/content/forms/it.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-12-22 — P5g: ear lab contrasts and report (no clips yet, so no course offers it); one more attribution

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/attributions.json
- compile: new      content/reports/ear-lab.json

## 2026-12-22 — P5g: three new recon reports for the ear lab voices of en, ja and zh (audio-recon-ear.json); no existing output changes

- compile: new      content/reports/en/audio-recon-ear.json
- compile: new      content/reports/ja/audio-recon-ear.json
- compile: new      content/reports/zh/audio-recon-ear.json
## 2026-12-22 — P5e: grammar rule files for eight languages; French gets new files src/content/grammar/{fr,fr-vi}.json and one line in its artifact modules and profiles; no existing French text changes

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/artifacts/de-vi.ts
- compile: changed  src/content/artifacts/en-vi.ts
- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/artifacts/it-vi.ts
- compile: changed  src/content/artifacts/ja-vi.ts
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/artifacts/zh-vi.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: new      src/content/grammar/de.json
- compile: new      src/content/grammar/en.json
- compile: new      src/content/grammar/es.json
- compile: new      src/content/grammar/fr-vi.json
- compile: new      src/content/grammar/fr.json
- compile: new      src/content/grammar/it.json
- compile: new      src/content/grammar/ja.json
- compile: new      src/content/grammar/ko.json
- compile: new      src/content/grammar/zh.json

## 2026-12-22 — P5e: persist v16 adds the grammar notes (empty for every existing learner); the ja, ko and zh grammar examples carry tiles

- compile: changed  src/content/grammar/ja.json
- compile: changed  src/content/grammar/ko.json
- compile: changed  src/content/grammar/zh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-12-22 — merge of phase-5/grammar-mistakes into phase-5/ear-lab: the manifest holds the outputs of both, nothing else changes

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/artifacts/de-vi.ts
- compile: changed  src/content/artifacts/en-vi.ts
- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/artifacts/it-vi.ts
- compile: changed  src/content/artifacts/ja-vi.ts
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/artifacts/zh-vi.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: new      src/content/grammar/de.json
- compile: new      src/content/grammar/en.json
- compile: new      src/content/grammar/es.json
- compile: new      src/content/grammar/fr-vi.json
- compile: new      src/content/grammar/fr.json
- compile: new      src/content/grammar/it.json
- compile: new      src/content/grammar/ja.json
- compile: new      src/content/grammar/ko.json
- compile: new      src/content/grammar/zh.json

## 2026-12-22 — P5g: persist v17 adds the field ear (results of the ear lab, empty for every existing learner); no French output changes

- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-12-22 — merge of main (P5h language bridge) into the ear lab branch: both sides' outputs, no French change of its own

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/artifacts/de-vi.ts
- compile: changed  src/content/artifacts/en-vi.ts
- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/artifacts/it-vi.ts
- compile: changed  src/content/artifacts/ja-vi.ts
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/artifacts/zh-vi.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: new      content/reports/ear-lab.json
- compile: new      content/reports/en/audio-recon-ear.json
- compile: new      content/reports/ja/audio-recon-ear.json
- compile: new      content/reports/self-trial-simulation.json
- compile: new      content/reports/zh/audio-recon-ear.json
- compile: new      src/content/forms/de.json
- compile: new      src/content/forms/en.json
- compile: new      src/content/forms/es.json
- compile: new      src/content/forms/fr.json
- compile: new      src/content/forms/it.json
- compile: new      src/content/forms/ja.json
- compile: new      src/content/forms/ko.json
- compile: new      src/content/forms/loaders.ts
- compile: new      src/content/forms/zh.json
- compile: new      src/content/grammar/de.json
- compile: new      src/content/grammar/en.json
- compile: new      src/content/grammar/es.json
- compile: new      src/content/grammar/fr-vi.json
- compile: new      src/content/grammar/fr.json
- compile: new      src/content/grammar/it.json
- compile: new      src/content/grammar/ja.json
- compile: new      src/content/grammar/ko.json
- compile: new      src/content/grammar/zh.json

## 2026-12-22 — ear lab: the report counts what the recogniser heard per contrast and side, and why a contrast is not offered

- compile: changed  content/reports/ear-lab.json
## 2026-12-22 — P5j: the simulation report also gives the power with the words of one course; no French output moves

- compile: changed  content/reports/self-trial-simulation.json

## 2026-12-22 — P5e review: grammar rule files reworded and detectors narrowed after three reviews (all languages; French rule files are P5e's own, French course packs unchanged); en-vi, es-vi, it-vi accept five more right answers; a zh concept card no longer says never

- compile: changed  src/content/concepts/zh-concepts.json
- compile: changed  src/content/grammar/de.json
- compile: changed  src/content/grammar/en.json
- compile: changed  src/content/grammar/es.json
- compile: changed  src/content/grammar/fr-vi.json
- compile: changed  src/content/grammar/fr.json
- compile: changed  src/content/grammar/it.json
- compile: changed  src/content/grammar/ja.json
- compile: changed  src/content/grammar/ko.json
- compile: changed  src/content/grammar/zh.json
- compile: changed  src/content/packs/en-vi.json
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/packs/it-vi.json

## 2026-12-22 — P5e review: two sentences of the German and English rule texts reworded

- compile: changed  src/content/grammar/de.json
- compile: changed  src/content/grammar/en.json
## 2026-12-22 — P5c review: Japanese words that are no verbs lose their made-up verb forms; 子ども and 友だち added

- compile: changed  src/content/forms/ja.json
## 2026-12-22 — German stories: the capital letter chooses between a noun and another word of the same form (macht is machen, 45 links); two Korean example glosses; no French output moves

- compile: changed  content/reports/de/stories-coverage.json
- compile: changed  src/content/concepts/ko-concepts.json
- compile: changed  src/content/stories/de-stories.json

## 2026-12-22 — ko: 나이 is a noun, not 나 + 이; 14 wrong accepted answers removed

- compile: changed  src/content/packs/ko-vi.json

## 2026-12-22 — pt-vi promoted; pt-en keyed by the pt registry; progress v16

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/grade-targets.json
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/artifacts/pt-en.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-bundles.ts
- compile: changed  src/content/course-loaders.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/flags.ts
- compile: changed  src/content/forms/loaders.ts
- compile: changed  src/content/ids/index.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/index.ts
- compile: changed  src/content/packs/pt-en.json
- compile: new      content/reports/pt/cefr-alignment.json
- compile: new      content/reports/pt/cefr-claim-gate.json
- compile: new      content/reports/pt/checkpoint-coverage.json
- compile: new      content/reports/pt/context-coverage.json
- compile: new      content/reports/pt/course-objective-coverage.json
- compile: new      content/reports/pt/lexicon-quality.json
- compile: new      content/reports/pt/lexicon-source-audit.json
- compile: new      content/reports/pt/placement-coverage.json
- compile: new      content/reports/pt/reception-audio-census.json
- compile: new      content/reports/pt/stories-coverage.json
- compile: new      src/content/artifacts/pt-vi.ts
- compile: new      src/content/assessment/pt-attainment.json
- compile: new      src/content/assessment/pt-checkpoints.json
- compile: new      src/content/assessment/pt-claim.json
- compile: new      src/content/assessment/pt-objectives.json
- compile: new      src/content/assessment/pt-placement.json
- compile: new      src/content/concepts/pt-concepts.json
- compile: new      src/content/courses/pt-vi.ts
- compile: new      src/content/exam/pt-exam-tracks.json
- compile: new      src/content/forms/pt.json
- compile: new      src/content/ids/pt.json
- compile: new      src/content/interaction/pt-scenarios.json
- compile: new      src/content/lexicon/pt-daily.json
- compile: new      src/content/lexicon/pt-en-index.json
- compile: new      src/content/lexicon/pt-en-web-fallback.json
- compile: new      src/content/lexicon/pt-index.json
- compile: new      src/content/lexicon/pt-web-fallback.json
- compile: new      src/content/packs/pt-vi.json
- compile: new      src/content/reception/pt-clip-assets.ts
- compile: new      src/content/reception/pt-listening.json
- compile: new      src/content/reception/pt-reading.json
- compile: new      src/content/speech/pt-speech-items.json
- compile: new      src/content/stories/pt-stories.json
- compile: new      src/content/stories/pt-story-assets.ts
- compile: new      src/content/writing/pt-writing.json
- compile: new      lexicon-db:pt-en:pt-en-lexicon-v3-e6f39b04955621f6.db
- compile: new      lexicon-db:pt:pt-lexicon-v3-7c86b8023581fc75.db
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-12-22 — pt-vi: no pronoun after the verb behind sempre in accepted answers

- compile: changed  src/content/packs/pt-vi.json
## 2026-12-22 — audio.yml de generate (all) run 51160615610

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/audio-quality.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/de-vi.ts
- compile: changed  src/content/reception/de-clip-assets.ts
- compile: changed  src/content/reception/de-listening.json
- compile: changed  src/content/stories/de-stories.json
- compile: changed  src/content/stories/de-story-assets.ts
## 2026-12-22 — P5k: DELF A1 after the blind measurement (four answer classes)

- compile: changed  src/content/exam/fr-exam-tracks.json
- compile: changed  src/content/exam/fr-vi-exam-tracks.json
- compile: changed  src/content/interaction/fr-scenarios.json
- compile: changed  src/content/interaction/fr-vi-scenarios.json

## 2026-12-22 — audio.yml fr generate (reception) run 51098028470

- compile: changed  content/reports/audio-census.json
- compile: changed  content/reports/audio-quality.json
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/reception-audio-census.json
- compile: changed  src/content/interaction/fr-scenarios.json
- compile: changed  src/content/interaction/fr-vi-scenarios.json
- compile: changed  src/content/reception/fr-clip-assets.ts
- compile: changed  src/content/reception/fr-listening.json

## 2026-12-22 — audio.yml fr generate (reception) run 51102486114

- compile: changed  content/reports/audio-quality.json
- compile: changed  content/reports/audio-size.json
- compile: changed  src/content/reception/fr-clip-assets.ts
- compile: changed  src/content/reception/fr-listening.json
## 2026-12-22 — merge of phase-5/self-trial into phase-5/ear-lab: the ear lab (P5g) and the German story links and Korean answer fix of the other branch, both blessed there
## 2026-12-22 — merge of phase-5/self-trial into phase-5/grammar-mistakes: the grammar rules (P5e) and the German story links and Korean answer fix of the other branch, both blessed there

- compile: changed  ATTRIBUTIONS.md
- compile: changed  src/content/artifacts/de-vi.ts
- compile: changed  src/content/artifacts/en-vi.ts
- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/artifacts/it-vi.ts
- compile: changed  src/content/artifacts/ja-vi.ts
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/artifacts/zh-vi.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: new      content/reports/ear-lab.json
- compile: new      content/reports/en/audio-recon-ear.json
- compile: new      content/reports/ja/audio-recon-ear.json
- compile: new      content/reports/zh/audio-recon-ear.json
- compile: changed  src/content/concepts/zh-concepts.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/packs/en-vi.json
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/packs/it-vi.json
- compile: new      src/content/grammar/de.json
- compile: new      src/content/grammar/en.json
- compile: new      src/content/grammar/es.json
- compile: new      src/content/grammar/fr-vi.json
- compile: new      src/content/grammar/fr.json
- compile: new      src/content/grammar/it.json
- compile: new      src/content/grammar/ja.json
- compile: new      src/content/grammar/ko.json
- compile: new      src/content/grammar/zh.json

## 2026-12-22 — ko ear lab: 178 recordings of people for three contrasts (extract run 51067340214)

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/ear-lab.json
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: new      content/reports/ear-source.json
- compile: new      src/content/ear/ko-ear-assets.ts
- compile: new      src/content/ear/ko-ear.json

## 2026-12-22 — ko ear lab waits for a new extraction with measured marks
## 2026-12-22 — audio.yml zh generate (ear) run 51080430430

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/ear-lab.json
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: missing  content/reports/ear-source.json
- compile: missing  src/content/ear/ko-ear-assets.ts
- compile: missing  src/content/ear/ko-ear.json

## 2026-12-22 — ko ear lab waits for a new extraction with measured marks

- no golden changed (manifest and snapshots identical)

## 2026-12-22 — audio.yml en generate (ear) run 51080403642, applied from its artifact because the branch had moved

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/ear-lab.json
- compile: changed  src/content/artifacts/en-vi.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: new      content/reports/en/audio-quality-ear.json
- compile: new      src/content/ear/en-ear-assets.ts
- compile: new      src/content/ear/en-ear.json
## 2026-12-22 — P5e recheck: grammar detectors narrowed to closed lists; es-vi and it-vi accept their right answers with the subject pronoun too

- compile: changed  src/content/assessment/it-checkpoints.json
- compile: changed  src/content/grammar/de.json
- compile: changed  src/content/grammar/en.json
- compile: changed  src/content/grammar/es.json
- compile: changed  src/content/grammar/fr-vi.json
- compile: changed  src/content/grammar/fr.json
- compile: changed  src/content/grammar/it.json
- compile: changed  src/content/grammar/ja.json
- compile: changed  src/content/grammar/ko.json
- compile: changed  src/content/grammar/zh.json
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/packs/it-vi.json
- compile: changed  src/content/speech/it-speech-items.json

## 2026-12-22 — P5e recheck: grammar detectors narrowed to closed lists; es-vi and it-vi accept their right answers with the subject pronoun too

- compile: changed  src/content/grammar/de.json

## 2026-12-22 — es gustar detectors stay silent on the past tense gustó

- compile: changed  src/content/grammar/es.json

## 2026-12-22 — P5k: DELF A1 with the merge of P5e, P5d and P5f

- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/course-profiles.json
## 2026-12-22 — merge of the practice pack into the ear lab

- no golden changed (manifest and snapshots identical)
- compile: changed  src/content/attributions.json
- compile: new      content/reports/zh/audio-quality-ear.json

## 2026-12-22 — audio.yml zh generate (ear) run 51080430430, merged

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/ear-lab.json
- compile: changed  src/content/attributions.json
- compile: new      content/reports/zh/audio-quality-ear.json

## 2026-12-22 — Mandarin ear clips left out: they fail the recogniser gate

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/ear-lab.json
- compile: changed  src/content/attributions.json

## 2026-12-22 — zh: no claim that a tonal mother tongue makes Mandarin tones easy (E7); ja ear report; French unchanged

- compile: changed  content/zh/primer/REVIEW.md
- compile: changed  src/content/concepts/zh-concepts.json
- compile: changed  src/content/primer/zh.json
- compile: new      content/reports/ja/audio-quality-ear.json

## 2026-12-22 — P5g: 213 recorded Korean sentences for the ear lab; a yes with a refusal answers nothing

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/ear-lab.json
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/course-profiles.json
- compile: new      content/reports/ear-source.json
- compile: new      src/content/ear/ko-ear-assets.ts
- compile: new      src/content/ear/ko-ear.json

## 2026-12-22 — P5g: 189 recorded Korean sentences for the ear lab

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/ear-lab.json
- compile: changed  src/content/ear/ko-ear-assets.ts
- compile: changed  src/content/ear/ko-ear.json

## 2026-12-22 — P5k: DELF A1 on top of the ear lab

- compile: changed  content/reports/audio-size.json
- compile: changed  src/content/course-profiles.json

## 2026-12-22 — P5k: audio sizes with the ear lab

- compile: changed  content/reports/audio-size.json

## 2026-12-22 — P5k: audit of the DELF A1 track, graders and glosses

- compile: changed  src/content/exam/fr-exam-tracks.json
- compile: changed  src/content/exam/fr-vi-exam-tracks.json
- compile: changed  src/content/interaction/fr-scenarios.json
- compile: changed  src/content/interaction/fr-vi-scenarios.json
- compile: changed  src/content/reception/fr-listening.json
- compile: changed  src/content/reception/fr-reading.json
- compile: changed  src/content/reception/fr-vi-reading.json

## 2026-12-22 — German numbers said as words, unheard German words made again (run 51160615610); merge of main

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-census.json
- compile: changed  content/reports/audio-quality.json
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/context-coverage.json
- compile: changed  content/reports/reception-audio-census.json
- compile: changed  content/zh/primer/REVIEW.md
- compile: changed  src/content/artifacts/de-vi.ts
- compile: changed  src/content/artifacts/en-vi.ts
- compile: changed  src/content/artifacts/es-vi.ts
- compile: changed  src/content/artifacts/fr-en.ts
- compile: changed  src/content/artifacts/fr-vi.ts
- compile: changed  src/content/artifacts/it-vi.ts
- compile: changed  src/content/artifacts/ja-vi.ts
- compile: changed  src/content/artifacts/ko-vi.ts
- compile: changed  src/content/artifacts/zh-vi.ts
- compile: changed  src/content/assessment/it-checkpoints.json
- compile: changed  src/content/attributions.json
- compile: changed  src/content/concepts/zh-concepts.json
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/interaction/fr-scenarios.json
- compile: changed  src/content/interaction/fr-vi-scenarios.json
- compile: changed  src/content/packs/en-vi.json
- compile: changed  src/content/packs/es-vi.json
- compile: changed  src/content/packs/it-vi.json
- compile: changed  src/content/primer/zh.json
- compile: changed  src/content/reception/fr-clip-assets.ts
- compile: changed  src/content/reception/fr-listening.json
- compile: changed  src/content/reception/fr-reading.json
- compile: changed  src/content/reception/fr-vi-reading.json
- compile: changed  src/content/speech/it-speech-items.json
- compile: new      content/reports/ear-lab.json
- compile: new      content/reports/ear-source.json
- compile: new      content/reports/en/audio-quality-ear.json
- compile: new      content/reports/en/audio-recon-ear.json
- compile: new      content/reports/ja/audio-quality-ear.json
- compile: new      content/reports/ja/audio-recon-ear.json
- compile: new      content/reports/zh/audio-quality-ear.json
- compile: new      content/reports/zh/audio-recon-ear.json
- compile: new      src/content/ear/en-ear-assets.ts
- compile: new      src/content/ear/en-ear.json
- compile: new      src/content/ear/ko-ear-assets.ts
- compile: new      src/content/ear/ko-ear.json
- compile: new      src/content/exam/fr-exam-tracks.json
- compile: new      src/content/exam/fr-vi-exam-tracks.json
- compile: new      src/content/grammar/de.json
- compile: new      src/content/grammar/en.json
- compile: new      src/content/grammar/es.json
- compile: new      src/content/grammar/fr-vi.json
- compile: new      src/content/grammar/fr.json
- compile: new      src/content/grammar/it.json
- compile: new      src/content/grammar/ja.json
- compile: new      src/content/grammar/ko.json
- compile: new      src/content/grammar/zh.json

## 2026-12-22 — pt-vi: the whole course with sound (voice run 51139818292), content of phase-4/pt-merge

- compile: changed  ATTRIBUTIONS.md
- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/cefr-claim-gate.json
- compile: changed  content/reports/en/cefr-claim-gate.json
- compile: changed  content/reports/es/cefr-claim-gate.json
- compile: changed  content/reports/grade-targets.json
- compile: changed  content/reports/it/cefr-claim-gate.json
- compile: changed  content/reports/ja/cefr-claim-gate.json
- compile: changed  content/reports/ko/cefr-claim-gate.json
- compile: changed  content/reports/pt/audio-census.json
- compile: changed  content/reports/pt/audio-quality.json
- compile: changed  content/reports/zh/cefr-claim-gate.json
- compile: changed  src/content/artifacts/index.ts
- compile: changed  src/content/artifacts/pt-en.ts
- compile: changed  src/content/attributions.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/pt-en.ts
- compile: changed  src/content/bridge/de.json
- compile: changed  src/content/bridge/es.json
- compile: changed  src/content/bridge/fr.json
- compile: changed  src/content/bridge/it.json
- compile: changed  src/content/catalog.json
- compile: changed  src/content/course-bundles.ts
- compile: changed  src/content/course-loaders.ts
- compile: changed  src/content/course-profiles.json
- compile: changed  src/content/flags.ts
- compile: changed  src/content/forms/loaders.ts
- compile: changed  src/content/ids/index.ts
- compile: changed  src/content/lexicon/db-assets.ts
- compile: changed  src/content/packs/index.ts
- compile: changed  src/content/packs/pt-en.json
- compile: new      content/reports/pt/cefr-alignment.json
- compile: new      content/reports/pt/cefr-claim-gate.json
- compile: new      content/reports/pt/checkpoint-coverage.json
- compile: new      content/reports/pt/context-coverage.json
- compile: new      content/reports/pt/course-objective-coverage.json
- compile: new      content/reports/pt/lexicon-quality.json
- compile: new      content/reports/pt/lexicon-source-audit.json
- compile: new      content/reports/pt/placement-coverage.json
- compile: new      content/reports/pt/reception-audio-census.json
- compile: new      content/reports/pt/stories-coverage.json
- compile: new      src/content/artifacts/pt-vi.ts
- compile: new      src/content/assessment/pt-attainment.json
- compile: new      src/content/assessment/pt-checkpoints.json
- compile: new      src/content/assessment/pt-claim.json
- compile: new      src/content/assessment/pt-objectives.json
- compile: new      src/content/assessment/pt-placement.json
- compile: new      src/content/audio/pt-vi.ts
- compile: new      src/content/bridge/pt.json
- compile: new      src/content/concepts/pt-concepts.json
- compile: new      src/content/courses/pt-vi.ts
- compile: new      src/content/exam/pt-exam-tracks.json
- compile: new      src/content/forms/pt.json
- compile: new      src/content/grammar/pt.json
- compile: new      src/content/ids/pt.json
- compile: new      src/content/interaction/pt-scenarios.json
- compile: new      src/content/lexicon/pt-daily.json
- compile: new      src/content/lexicon/pt-en-index.json
- compile: new      src/content/lexicon/pt-en-web-fallback.json
- compile: new      src/content/lexicon/pt-index.json
- compile: new      src/content/lexicon/pt-web-fallback.json
- compile: new      src/content/packs/pt-vi.json
- compile: new      src/content/reception/pt-clip-assets.ts
- compile: new      src/content/reception/pt-listening.json
- compile: new      src/content/reception/pt-reading.json
- compile: new      src/content/speech/pt-speech-items.json
- compile: new      src/content/stories/pt-stories.json
- compile: new      src/content/stories/pt-story-assets.ts
- compile: new      src/content/writing/pt-writing.json
- compile: new      lexicon-db:pt-en:pt-en-lexicon-v3-e6f39b04955621f6.db
- compile: new      lexicon-db:pt:pt-lexicon-v3-6fb3019c4817ee96.db
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/fresh.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/multi-course.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-flat-legacy.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v0-rich.json
- runtime: changed  src/lib/__tests__/golden/snapshots/migrations/v3-assessed.json

## 2026-12-22 — v1.0 candidate: all nine courses

- no golden changed (manifest and snapshots identical)
## 2026-12-22 — P3d-pt: answers without a comma (en, zh, pt conversations)

- compile: changed  src/content/interaction/en-scenarios.json
- compile: changed  src/content/interaction/pt-scenarios.json
- compile: changed  src/content/interaction/zh-scenarios.json
## 2026-12-22 — audio.yml de generate (all) run 51185211074

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/audio-quality.json
- compile: changed  content/reports/de/reception-audio-census.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/de-vi.ts
- compile: changed  src/content/reception/de-clip-assets.ts
- compile: changed  src/content/reception/de-listening.json
- compile: changed  src/content/stories/de-stories.json
- compile: changed  src/content/stories/de-story-assets.ts

## 2026-12-22 — audio.yml de generate (all) run 51193200535

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/audio-quality.json
- compile: changed  src/content/stories/de-stories.json

## 2026-12-22 — German clips made again (runs 51185211074, 51193200535)

- compile: changed  content/reports/audio-size.json
- compile: changed  content/reports/de/audio-quality.json
- compile: changed  content/reports/de/reception-audio-census.json
- compile: changed  src/content/audio-manifest.ts
- compile: changed  src/content/audio/de-vi.ts
- compile: changed  src/content/reception/de-clip-assets.ts
- compile: changed  src/content/reception/de-listening.json
- compile: changed  src/content/stories/de-stories.json
- compile: changed  src/content/stories/de-story-assets.ts

## 2026-12-23 — v1.0 candidate with the final German and Portuguese clips

- no golden changed (manifest and snapshots identical)
