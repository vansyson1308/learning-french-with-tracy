# P5k: luyện thi DELF A1 cho khoá tiếng Pháp

Branch `phase-5/fr-delf`. Track `content/fr/exam/delf-a1.json`, written by `content/fr/_drafts/_generators/fr-exam-delf.py`. Format and sources: `content/fr/exam/FORMAT-SOURCES.md`.

## State
| Step | State |
|---|---|
| Official format read (2026-12-22) | done |
| Track, two forms, practice bank | done |
| Engine additions, tests, guides | done |
| Audio: 75 new recordings | **not run** |
| Review (two answer passes, one language pass, audit) | **not done**: nobody but the author has read the content |
| Pull request | not opened |

## What a learner gets
A DELF A1 card on the Practice tab of `fr-vi` and `fr-en`: practice by part, and a timed mock with two parallel forms.

| Part | Items per form | Points | Time |
|---|---|---|---|
| Listening | 21: three recordings with 4 questions, 4 dialogues with 6 pictures, 5 objects | 4 + 4 + 4 + 8 + 5 | 20 min |
| Reading | 20: four texts with 5 questions | 6 + 6 + 6 + 7 | 30 min |
| Writing | 2: a form with ten fields, a message of at least 40 words | 10 + 15 | 30 min |
| Speaking | 3: interview, exchange of information, role play | 25 in three equal parts | 7 min, after 10 min of preparation |

46 items a form, 92 in the bank (Goethe A1 has 70). A pass in the format needs 50 of 100 points and 5 in every part.

## Vocabulary
The course teaches 126 words. The listening and reading texts and the examiner's lines use 215 words beyond them (inflected forms counted once; numbers, names and the words of the course's own examples not counted). Each has a Vietnamese and an English gloss, shown only after the answer. The list is `fr_exam_delf_gloss.py`.

## Engine (all opt-in; no other track changes)
- `pointsPerField`: a form earns one share per right field, as the DELF marks it. Goethe and DELE forms stay right or wrong as a whole.
- `glossaryAfterAnswer`: the glosses of a track appear once the item is answered. With it, the validator allows a gloss that contains the answer.
- `rubric.alsoKnown`: French words that count as known in one task. Without it a natural 40-word message fell under the vocabulary floor, because the course lexicon is small. It fills no point of the task.

## What `fr-en` gains, and nothing else
A script compared every changed JSON file with `main`: records are added, none is changed or removed.
- `course-profiles.json`: capability `exam` and artifact `examTracks`, for `fr-en` and `fr-vi`.
- New files `fr-exam-tracks.json` and `fr-vi-exam-tracks.json`, and their import in `artifacts/fr-en.ts` and `fr-vi.ts`.
- 75 clips, 8 readings, 6 conversations at the end of the French artifacts. The 4 writing tasks are reserved and stay out of the writing artifact.
- `fr:w:*` ids, lessons, checkpoints, placement and the lexicon databases are the same.

## Checks of the answers
`scripts/__tests__/fr-exam-track.test.ts` grades answers a learner would give: 8 whole messages (tu and vous, no accents, different orders), 22 form values, and right and wrong answers for all 25 spoken turns. It also keeps what the app cannot see on record: a message with wrong grammar earns full points.

## Limits
`release/KNOWN_LIMITATIONS.md`, entry "DELF A1 practice".

## Gates (local, before the audio run)
- `gates.sh quick`: all green. Integration tests: 155 of 155. `content:validate`: passes with `LFT_AUDIO_PENDING=fr`, which defers 74 missing-audio errors.
- Unit tests: 3,879 pass, 1 fails. `reception.test.ts` counts the recordings on disk; it turns green when the audio is committed. `content:check` and `audio:check` need the audio too and were not run.
- `e2e/exam-web.mjs` on a Vietnamese web export: 18 of 18. It now covers the DELF writing part (the model answers earn 25/25), the meanings after the answer, and the start of the mock (listening clock at 20:00). It does not sit a whole mock.
- Not run: a device, or the LanguageTool check of the new French text (the French gate covers stories only).
