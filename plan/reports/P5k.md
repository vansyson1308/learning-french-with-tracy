# P5k: luyện thi DELF A1 cho khoá tiếng Pháp

Branch `phase-5/fr-delf`. Track `content/fr/exam/delf-a1.json`, written by `content/fr/_drafts/_generators/fr-exam-delf.py`. Format and sources: `content/fr/exam/FORMAT-SOURCES.md`.

## State
| Step | State |
|---|---|
| Official format read (2026-12-22) | done |
| Track, two forms, practice bank | done |
| Engine additions, tests, guides | done |
| Audio: 75 new recordings | in, by runs 51084502476, 51098028470 and 51102486114. The recogniser's text of every new clip was read: three clips went on with made-up words and one lost its last two sentences; all four were made again and are right. No person has listened |
| Review | four passes and an independent audit by other agents (AI): 191 findings, 185 carried out, 6 declined. The audit read all 92 items: every one of the 82 keys is right. No native speaker has read it |
| Pull request | opened 2026-12-22 |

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
The course teaches 126 words. The listening and reading texts and the examiner's lines use 229 words beyond them (inflected forms counted once; numbers, names and the words of the course's own examples not counted). Each has a Vietnamese and an English gloss, shown only after the answer. The list is `fr_exam_delf_gloss.py`.

## Engine (all opt-in; no other track changes)
- `pointsPerField`: a form earns one share per right field, as the DELF marks it. Goethe and DELE forms stay right or wrong as a whole.
- `glossaryAfterAnswer`: the glosses of a track appear once the item is answered. With it, the validator allows a gloss that contains the answer.
- `rubric.alsoKnown`: French words that count as known in one task. Without it a natural 40-word message fell under the vocabulary floor, because the course lexicon is small. It fills no point of the task.

- `pointsPerTurn`: a conversation earns a share for every turn answered at the first try. One turn that was not understood used to cost the whole role play, 8.3 of 25 points. After two misses the examiner goes on to the next question. The other tracks keep right or wrong as a whole.
- `noPointsBelowWords`: a message of fewer words, counted between spaces, earns 0 (19 or fewer in the DELF).
- `sentences` on a writing slot: a point is there when one sentence holds a word of every meaning group (a kind of home and a word of moving in). It is negation-aware, with `none`, `negated` and `last`. Slots without the field grade as before.
- `offSubjectRule`: a message with none of the task's points earns nothing for greeting, closing and length.

## After the review (22/12/2026)
- 35 P0, all of them natural answers that the app refused. They were widened by class (names, towns, jobs, nationalities, short replies, three ways to ask a question), and answers to another question are refused.
- Four tasks were replaced because they came too close to official papers: the phone message of form a, the message of form b, and both role plays (now a flower shop and a bike hire). Two word cards were swapped.
- Findings, decisions and the answers kept as a regression test: `content/fr/_drafts/review/`, `scripts/__tests__/fr-review-answers.test.ts`.

## After the second reading (22/12/2026)
- Four recordings were reworded because voice A read them wrong: "dix pour" (/di/), "wifi" (English), "vingt heures" twice (no liaison). All 75 texts were run through the same phoneme front end again; no other case of these classes.
- `fr.clip.a1cap_cinema`, an existing course recording, also says "vingt heures". Nobody has listened to it.
- New answers, each measured before the grader was changed for it. The writer of the answers also wrote the grader, so real rates may be higher.

| Set | Speaking: refused / wrong accepted | Fields | Message points |
|---|---|---|---|
| 200 natural, 122 wrong, on `2115998c` | 3.3 % / 6.8 % | 3.4 % / 0 % | 18 % / 21 % |
| 133 natural, 44 wrong, after the findings were fixed | 4.7 % / 0 % | 0 % / 0 % | 9.8 % / 0 % |
| 19 wrong message sentences aimed at the new patterns | | | 53 % wrong accepted |
| 38 natural, 38 wrong sentences | | | 16 % / 0 % |
| Last set: 99 natural, 57 wrong | 1.7 % / 0 % | | 7.5 % / 6.7 % |
| All of them now, with the reviewer's 1,450 | 0 % / 0 % | 0 % / 0 % | 0 % / 0 % |

### Blind measurement
Another agent wrote 491 answers without seeing the grader: 1 of 271 natural answers refused (0.4 %), 3 of 220 wrong ones accepted (1.4 %). Speaking 1/125 and 2/100, fields 0/96 and 0/80, message points 0/50 and 1/40. Its four classes were fixed afterwards: "dix-neuf an", somebody else's likes, today's date for the day of the hire, an invitation to another place. Three debatable form values stay refused and are not counted. The answers are in `answers/delf-pass3.jsonl`.

### The audit (22/12/2026)
A fifth agent, new to the track, found no wrong key and no second right option. It found 3 P0, 5 P1 and 11 P2, all but one in the graders or the glosses: closings such as "On se voit bientôt !" and questions such as "Quelle est votre spécialité ?" were refused, and "Samedi, je ne peux pas" passed. Before the fixes 3.2 % of its 280 natural spoken answers were refused and 2 of 114 wrong ones accepted. 18 are fixed, one is declined; 52 of its answers are a test (`answers/delf-audit.jsonl`). A first name still slips through: "Paul a un nouvel appartement" counts as the writer's news.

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

The older recording `fr.clip.a1cap_cinema` has "vingt heures" said without liaison by the same voice. It is understood as 20 heures and was left; make it again with the next change of French audio.

## Gates (local, before the audio run)
- `gates.sh quick`: all green. Integration tests: 169 of 169. `content:validate`: passes with `LFT_AUDIO_PENDING=fr`, which defers 74 missing-audio errors.
- Unit tests: 4,025 pass, 1 fails (22/12/2026, after the review). `reception.test.ts` counts the recordings on disk; it turns green when the audio is committed. `content:check` and `audio:check` need the audio too and were not run.
- `e2e/exam-web.mjs` on a Vietnamese web export: 18 of 18. It now covers the DELF writing part (the model answers earn 25/25), the meanings after the answer, and the start of the mock (listening clock at 20:00). It does not sit a whole mock.
- Not run: a device, or the LanguageTool check of the new French text (the French gate covers stories only).
