# P5g — Phòng luyện tai

Ngày 2026-12-22 · nhánh `phase-5/ear-lab` · prompt `plan/prompts/P5g-ear-lab.md` · phần nguồn giọng: `plan/reports/P5g-source.md`.

## Tóm tắt (tiếng Việt)

1. **Phòng luyện tai mở cho hai khoá: tiếng Anh và tiếng Hàn.** Mỗi thứ tiếng chỉ mở khi đủ đoạn âm thanh qua cổng kiểm tra.
2. **Tiếng Hàn dùng giọng người thật:** 189 đoạn trích từ bộ Zeroth-Korean (CC BY 4.0), 12 người đọc, ba nhóm âm: thường – căng – bật hơi, ㅅ/ㅆ, ㅓ/ㅗ.
3. **Tiếng Anh dùng giọng máy, ghi rõ "Giọng máy":** 334 đoạn, bốn nhóm âm. **Tiếng Trung và tiếng Nhật chưa có:** giọng máy đọc từ đơn không rõ, máy nhận dạng nghe nhầm quá nửa, nên app không đưa vào.
4. **Người học chỉ được mời luyện khi bài kiểm tra ngắn cho thấy họ nghe lẫn** (dưới 85 %). Ai nghe ra rồi thì app nói luôn là không cần.
5. **Kết quả "trước và sau" nói đúng những gì bài kiểm tra đo được,** kể cả "chưa thấy tiến bộ" và "có thể do may rủi".
6. **Không ảnh hưởng gì đến lịch ôn, điểm, thử nghiệm và trình độ ước tính.** Có test chặn việc các phần đó đọc kết quả luyện tai.
7. **Đã sửa sau phản biện:** trước đó bài kiểm tra tiếng Hàn có thể đoán đúng mà không cần nghe, và đoạn giọng máy mà máy nhận dạng không hiểu vẫn được dùng. Xem mục "After the refutation".
8. **Chưa làm được:** chưa ai nghe các đoạn âm thanh, chưa thử trên điện thoại, phần giải thích phát âm chưa được giáo viên hay nhà ngữ âm xem.

## What changed

- **Engine** (`src/lib/ear/`, pure). Diagnostic of 12 without feedback; training in blocks of ten per voice until 80 % of the last 20 are right, then mixed, back to blocks under 60 %; about 60 questions, ten minutes, one session a day; probes before, after six sessions and 30 days later with the same questions; stop at nine sessions or above 90 %. Held-out clips can only reach the probes.
- **Content.** `content/<lang>/ear/contrasts.json` for ko, en, zh and ja: explanations against Vietnamese sounds, and word pairs that differ in the contrast alone (checked by the compiler). A contrast is offered only when its clips pass the gate; `content/reports/ear-lab.json` says what is missing. The capability `ear` follows from it.
- **People's voices.** `scripts/ear-import.ts` reads the artifact of `human-speech-source.yml`: reading list first, then clips, registry entry and attribution. Fails closed on an unread sentence or an unsettled licence.
- **Synthetic voices.** Layer `ear` of `scripts/audio.ts` and `audio.yml`, never part of `all`. Voices and their pins are in `content/<lang>/ear/voices.json`, licence gate passed. Mandarin and Japanese are spoken from the authored pinyin and kana. A clip the recogniser hears as the other word is dropped with its partner.
- **Screens.** `/ear`, `/ear/[id]`, a card in Practice, one line a week in Today. Persist v17 (`ear`), fixture, backup round trip, invariant. Privacy policy 1.5.

## What a probe can say

| | Voices in training | New voices in the probe | Questions with a new voice | Questions with a new word |
|---|---|---|---|---|
| en, zh | 3 women, 3 men | 1 woman, 1 man | 24 of 24 | 16 of 24 (en.th-t: 12) |
| ja | 3 women, 1 man | 1 woman, **no man** | 24 of 24 | 8 of 24 |
| ko, rehearsed on the corpus text | 6 per contrast | 1 woman, 1 man | 17 to 22 of 24 | 21 to 23 of 24 |

These are the numbers when every clip survives; the screen shows the counts of the clips that shipped.

## After the refutation (2026-12-22)

**1. Korean without sound.** The probe showed the sentence and two spellings. Probe sentences came back in training, a word was almost never both right and wrong, and 21 of 24 ㅅ/ㅆ questions had a wrong option that is no word. Now:

- The buttons carry the letters of the sound (ㅅ / ㅆ, ㅓ / ㅗ, ㄱㄷㅂㅈ / ㄲㄸㅃㅉ), the same for every question of that pair. Not a syllable such as 사 / 싸: 시 is common and 씨 is rare, so a syllable would give the side away again.
- Before the answer a bar shows where in the sentence to listen, reckoned from the syllables. The sentence comes after the answer, in training only.
- Voices, words and sentences of a probe are held out of the training of every Korean contrast. The import decides this again for the whole language, so the run that is under way can be used. Validators check it.
- Synthetic word pairs keep their words on the buttons: each is the right answer as often as the wrong one, and the compiler refuses a list where that is not so.

A learner with the sound off who remembers all feedback, 400 runs on the refuter's Korean data:

| Contrast | Before the fix: after training, "better" | Now, same question remembered | Now, the nearest places on the bar |
|---|---|---|---|
| ko.laryngeal | 15.4 of 24, 25 % | 10.5 of 24, 0.8 % | 9.4 of 24, 0 % |
| ko.s-ss | 13.1 of 24, 13 % | 11.9 of 24, 7.8 % | 9.0 of 24, 0.3 % |
| ko.eo-o | 14.6 of 24, 18 % | 11.5 of 24, 4 % | 15.4 of 24, **19.5 %** |

The last column is a machine that measures the bar and copies the five nearest places. Its result is one fixed draw per contrast (9.4, 9.0, 15.4; chance is 12 ± 2.4), so ㅓ/ㅗ is within luck, but that one probe would favour it. Over 60 made-up contrasts it gets half right (`ear-sound-off.test.ts`). In training such a learner still reaches 87 to 100 %, because a question of training can come back; that opens mixed voices early and changes no verdict.

**2. The recogniser gate failed open.** Decision: a synthetic contrast is offered only when, on each side, at least **half of all clips that were said** are heard as the word asked, and at least **three times as many** as are heard as the other word. A missing transcript counts as not heard; dropped clips count too. Why half: on single words of the courses the same recognisers are wrong for about 14 % (en), 35 % (ja) and 40 % (zh), so a real sound passes and garbage does not. Why three to one: a voice that does not make the difference is heard as either word by turns. The numbers are chosen before any clip was made. If a language misses the gate, listen before changing it.

**3. The guide** said that the checks use voices and words not heard in training. Every question has one of the two, not both; both guides say so now.

**4 to 9.** Each side and each button is right equally often in a probe, so a habit gives the same count twice. 主 and 山 were trained in another contrast and called new: replaced by 拿 / 哪 and 方 / 放, and a validator refuses the like. Damaged `ear` or `trials` data is cleaned on every start, not only by a migration. A suggested day in the future is ignored. The seam test also refuses reading the ear slice through the store. After a mistake the clip, a changing clip of the other sound by the same voice, and the clip again are played, with both sentences. Only before against after may say "better": with the check a month later as a second chance, a guesser heard it in 8.6 % of cases instead of 5 %. Over four contrasts about one guesser in five still hears it once.

**Voice run.** The English run failed because torch 2.16 has no `torch.jit.script`; the pin came in with `fix/kokoro-torch`. All three languages can be dispatched again, one after the other: a third waiting run cancels the second.

## Languages left out

Kokoro and Parler are the allowlisted voices. fr has 2 women and 1 man, de 2 and 1, es 1 and 2, it 1 and 1, pt 1 and 2 (and no course for Vietnamese speakers). The rule was two women and two men.

## Decisions that differ from the prompt

- **The explanation comes before the "before" probe.** So "before and after" measures the listening, not the explanation. The gain shown is the smaller one.
- **Leaving under 20 questions records nothing,** and does not use up the day.
- **The scripted Maestro walk takes the diagnostic only.** It cannot hear, so it always taps the first spelling.
- **Synthetic Korean is refused by the pipeline,** even if somebody dispatches it.

## Steps when the clips can come

Synthetic, for `en`, `zh` and `ja`: dispatch `audio.yml` with `mode=generate`, `lang=<lang>`, `layer=ear`. No recon is needed, the pins are committed. The workflow commits clips, registry, baseline and report itself. Estimated size: 0.5 to 0.8 MB a language.

Korean, after a run of `human-speech-source.yml` with `mode=extract`:

```bash
gh run download <run id> -n human-speech-ko -D <new empty folder>
bun scripts/ear-import.ts sentences --lang ko --from <folder>
# read content/ko/ear/sentences.json and set every "use" to true or false
bun scripts/ear-import.ts apply --lang ko --from <folder>
bun run content:compile && bun run audio:check
bun scripts/golden.ts --update --reason "P5g: Korean clips of the ear lab"
```

## Rehearsals

- Import: a made-up artifact of generated tones, in the tests.
- Synthetic: `qa`, `apply`, `content:compile`, `content:validate`, `audio:check` and the drift check ran in a copy of the repository with 359 generated tones in place of the English clips; eight clips were marked as misheard and left with their partners, and the course showed the capability. The quality check rejected seven tones that were too loud. Nothing of it was committed. The synthesis itself has not run for this layer.

## Gates

Run on the development VM on 2026-12-22, on this branch with `phase-5/grammar-mistakes` at `1e038594` merged, before the refutation:

- typecheck, lint, `content:validate`, `content:check`, `audio:check` (11,174 files), `release:identity`, goldens: passed.
- Unit suite once: 4,129 passed, 1 failed. The failure is a five-second time limit in the review-schedule fit, on a machine busy with other work; alone it passes.
- Integration: `ear` (8), `today`, `trial`, `stories`, `bridge`: 29 passed. The other integration files were not run.
- **Not run:** the web gate, the five time zones, anything on a device or emulator, the Maestro flow, a real synthesis run, the import of real recordings.
- **Language and phonetics pass** (AI-simulated reviewer, no sound): 31 findings in `plan/reports/P5g-findings.jsonl` (1 P0, 8 P1, 18 P2, 4 only listening can settle). The P0 was a false cue: ㅅ does not start low, so pitch does not separate it from ㅆ. All P0 and P1 and most P2 are carried out; six English and Japanese pairs were replaced and the held-out pairs of three contrasts chosen again. Not taken: 생- words and 신 are not in the Korean list of words said otherwise, because they would also drop 생각 and 신문.
- **After the refutation:** `gates.sh quick`, `content:validate`, `content:check`, `audio:check` passed; unit suite 4,142 passed, 0 failed, 10 skipped (one time zone); integration `ear` (10), `today-tab`, `trial`, `bridge-two-courses`: 23 passed. Still not run: the web gate, a device, a synthesis with the pinned torch, the Korean import.

- **Final state, with the Korean import and main merged (22/12/2026):** `gates.sh full` passes; the integration suite is 238 of 238 after one test took over the new wording of the question. The web gate is in the pull request.

## Korean recordings of people (22/12/2026)

**First import, taken out again.** 178 clips of extract run 51067340214 passed every check of the importer. A fresh reviewer (an AI, not a speaker) then found seven clips in which a right answer would have been marked wrong. The bar marked the whole word although only its first syllable is asked: 목적지 holds ㅗ and ㅓ, and 국제 is said [국쩨].

What changed before the second extraction:

- `rivalNear`: a word is refused when the sound of the wrong button is heard in the rest of it, or in the syllable right before or behind the asked one, as pronounced (tense after a stop, aspirated with ㅎ, linked). The compiler refuses such a clip too.
- The mark is the measured time of the asked syllable. It used to be reckoned from the number of syllables. The question now says "âm tiết".
- 50 of the first 176 sentences are refused: religious texts, news about named people and companies, politics and armed forces, generalisations, cut sentences, non-standard Korean. The extraction leaves refused sentences out, and more topics are filtered.
- 사이다 and 세차다 joined the words that are commonly said otherwise than written.
- Six women and six men are asked for instead of four and four, because reading takes sentences out afterwards.

**Second extraction, run 51088526755, imported.** Two independent recognisers heard the asked word in 97 to 98 % of the clips. All 287 sentences were read; 116 are refused. A training clip whose sentence says a held-out word is dropped now, because that word would no longer be new. Then a fresh reviewer (an AI, by text and phonology only) read all 213 clips: no wrong key, four P1. 다른 and 설 are commonly said with the other sound, so their three clips are out and the words are on the list; one ungrammatical sentence is out, and so are eleven weaker ones.

| Contrast | Clips | Words | Voices in training + probe | Probe: questions, with a new voice, with a new word |
|---|---|---|---|---|
| ko.laryngeal | 59 | 38 | 10 + 2 | 18, 7, 16 |
| ko.s-ss | 49 | 37 | 9 + 2 | 20, 6, 18 |
| ko.eo-o | 81 | 60 | 10 + 2 | 24, 13, 24 |

1.75 MB. Not known without listening: whether each speaker made the contrast clearly. The recognisers can guess a word from its sentence, so 98 % is a check of the cut, not of the sound.

**An accidental find, fixed on this branch.** "はい、食べません" and "Yes, but I can't" passed as accepting an invitation, in 26 checkpoint turns of seven languages and in some lessons. The first rule (a refusal anywhere hollows the yes) was wrong: a refuter with 379 answers showed that it refused 142 of 156 right ones, such as "Yes, I can't wait!" and "좋아요. 그런데 매운 거 못 먹어요". The rule that ships looks at the whole answer: only a yes, a "but", a sorry and one listed refusal, and nothing else, count as a refusal (`LanguageRules.agreement`). On the same answers it refuses none of the 156 right ones and catches 144 of 223 refusals, against 28 before. The answers are a permanent test (`agreement-probes.test.ts`). What still passes: a yes with a refusal in words that are not listed.

## Synthetic voices: what the runs gave (22/12/2026)

| Language | Run | Result |
|---|---|---|
| en | 51080403642 | all four contrasts pass. 334 clips, 24 to 32 words each, six voices for training and two for the probe. Applied from the artifact, because the branch had moved. |
| zh | 51080430430 | **no contrast passes, so Mandarin has no ear lab.** The recogniser heard the word asked in 5 and 8 of 48 clips (tones 2 and 3), 20 and 9 (tones 1 and 4), 9 and 9 (zh ch sh, z c s). Half is needed. |
| ja | 51089753059 | **no contrast passes, so Japanese has no ear lab either.** Long vowels: 27 of 48 long words heard as the word, but 11 of 48 short ones. Double consonants: 24 of 48 single ones, but 9 of 48 double ones, and 11 heard as the other word. |

**Why Mandarin fails.** The words are single characters, and the voice says a single character badly: 插 was heard as 然后, 祖 as 读. The comparison is by pinyin with tone, so homophones are no reason. The gate stays, and the clips are not in the repository; the technical report is `content/reports/zh/audio-quality-ear.json`.

**Why Japanese fails.** The two contrasts are about length, and a voice that says one word alone draws it out: おばさん was heard as おばあさん from two of four voices, 根っこ as 猫 from all four, 雪 as 雪け. A learner would be told "short" while hearing a long sound. Same decision: the gate stays, the clips are not in the repository, the report is `content/reports/ja/audio-quality-ear.json`.

**What could bring them back (v1.1).** Recordings of people: for Mandarin AISHELL-3 once its licence is settled (`P5g-source.md`). Or the word said inside a sentence, where the voices keep length and tone better, with the same gate.
