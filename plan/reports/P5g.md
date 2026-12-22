# P5g — Phòng luyện tai

Ngày 2026-12-22 · nhánh `phase-5/ear-lab` · prompt `plan/prompts/P5g-ear-lab.md` · phần nguồn giọng: `plan/reports/P5g-source.md`.

## Tóm tắt (tiếng Việt)

1. **Phòng luyện tai đã xong phần máy, màn hình và dữ liệu, nhưng chưa khoá nào hiện ra.** Mỗi thứ tiếng chỉ mở khi có đủ đoạn âm thanh. Chưa có đoạn nào trong kho.
2. **Tiếng Hàn chờ giọng người thật.** Ba nhóm âm: thường – căng – bật hơi, ㅅ/ㅆ, ㅓ/ㅗ. Có sẵn lệnh nhập đoạn thu từ workflow.
3. **Tiếng Anh, Trung và Nhật dùng giọng máy, ghi rõ "Giọng máy" trên màn hình.** Chạy workflow `audio.yml` một lần cho mỗi thứ tiếng là có.
4. **Người học chỉ được mời luyện khi bài kiểm tra ngắn cho thấy họ nghe lẫn** (dưới 85 %). Ai nghe ra rồi thì app nói luôn là không cần.
5. **Kết quả "trước và sau" nói đúng những gì bài kiểm tra đo được,** kể cả "chưa thấy tiến bộ" và "có thể do may rủi".
6. **Không ảnh hưởng gì đến lịch ôn, điểm, thử nghiệm và trình độ ước tính.** Có test chặn việc các phần đó đọc kết quả luyện tai.
7. **Chưa làm được:** chưa ai nghe các đoạn giọng máy, chưa thử trên điện thoại, phần giải thích phát âm chưa được giáo viên hay nhà ngữ âm xem.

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
| ko | from the run | from the run | counted by the compiler | counted by the compiler |

These are the numbers when every clip survives; the screen shows the counts of the clips that shipped.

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

Run on the development VM on 2026-12-22, on this branch with `phase-5/grammar-mistakes` at `1e038594` merged:

- typecheck, lint, `content:validate`, `content:check`, `audio:check` (11,174 files), `release:identity`, goldens: passed.
- Unit suite once: 4,129 passed, 1 failed. The failure is a five-second time limit in the review-schedule fit, on a machine busy with other work; alone it passes.
- Integration: `ear` (8), `today`, `trial`, `stories`, `bridge`: 29 passed. The other integration files were not run.
- **Not run:** the web gate, the five time zones, anything on a device or emulator, the Maestro flow, a real synthesis run, the import of real recordings.
- **Language and phonetics pass** (AI-simulated reviewer, no sound): 31 findings in `plan/reports/P5g-findings.jsonl` (1 P0, 8 P1, 18 P2, 4 only listening can settle). The P0 was a false cue: ㅅ does not start low, so pitch does not separate it from ㅆ. All P0 and P1 and most P2 are carried out; six English and Japanese pairs were replaced and the held-out pairs of three contrasts chosen again. Not taken: 생- words and 신 are not in the Korean list of words said otherwise, because they would also drop 생각 and 신문.
- **Not done:** refutation of the engine; the Korean words, which come with the import.
