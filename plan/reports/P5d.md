# P5d — Nói theo (bản rút gọn, không chấm phát âm)

Ngày 2026-12-22 · nhánh `phase-5/shadowing` (trên `phase-5/self-trial`) · prompt gốc `plan/prompts/P5d-pronunciation-coach.md`.

## Tóm tắt (tiếng Việt)

1. **App không chấm phát âm từng âm.** Đã đo trên 1.126 câu tiếng Anh của 209 người Trung Quốc. Để được hiện lên, lời chấm phải đúng ít nhất 75 % số lần. Chỉ âm S và F đạt mức đó một cách ổn định; phần lớn âm chỉ đúng 10–67 %.
2. **Thay vào đó là phần "Nói theo" trong tab Luyện tập.** Người học nghe câu mẫu, nói theo, rồi nghe lại câu mẫu và giọng mình. Người học tự so: không điểm, không màu, không phần trăm.
3. **Mỗi ngày tối đa tám câu đã học,** từ các chương đã xong và các truyện đã đọc hết, câu ngắn trước. Hai ngày liền không bao giờ có cùng một bộ câu.
4. **Không có nhận dạng giọng nói ở đây.** Máy chỉ ghi âm. Mỗi lúc có một bản ghi, bị xóa khi nói lại, sang câu khác, đóng màn hình, và chậm nhất là lần mở app kế tiếp.
5. **Không tính là bằng chứng:** không XP, không đổi lịch ôn, không ảnh hưởng ước tính trình độ, không lưu gì.
6. **App không hứa kết quả.** Nghiên cứu cho thấy nói theo giúp nói trôi chảy và có nhịp hơn, nhưng thiết kế nghiên cứu còn yếu.
7. **Chưa làm được:** chưa thử trên điện thoại; flow Maestro chưa chạy trên emulator.

## The measurement that decided this

`benchmark/pronunciation/` holds the two scripts, the result and how to run them; no recordings are committed. The corpus is speechocean762 (CC BY 4.0).

- 21,165 sounds were compared with the judges' scores. The correlation is 0.408; the target was 0.5.
- 4.5 % of the sounds count as wrong. 31 of 39 sounds have at least ten wrong examples.
- The score was set to find half of the wrong sounds. Over 20 groupings of the speakers, at least 75 % right verdicts came out in 19 for S, 18 for F, 11 for HH and at most 6 for any other sound.
- The first script grouped the speakers by the first four digits of their number, which merged up to ten speakers. It now uses all five. The verdict is the same; which sounds pass on one grouping changed.
- The model file is 1.26 GB. Smaller models were not measured.
- A second try needs recordings of Vietnamese speakers with a judgement for every sound.

## What changed

- `src/lib/shadowing/sentences.ts`: the learner's sentences and those of the day.
- `src/lib/shadowing/use-voice-recorder.ts`, `use-turns.ts`: one recording at a time; the model and the own voice through one player.
- Screen `/shadowing`, card in Practice (courses with a review schedule).
- `src/lib/speech/speech-cache.ts`: the sweep also covers the recorder's folder and now runs at every start of the app. This also removes a recogniser recording that a killed app left behind.
- Privacy policy 1.6 (en, vi), inventory, data safety, both guides, known limitations, owner checklist.
- A Maestro flow that finishes the first Spanish unit and then says one sentence.

## Decisions

- **The plain recorder (expo-audio), not the recogniser.** A recogniser may use the network, stops at the first pause, needs a language pack and gives recordings only on newer Android versions. The learner compares by ear, so its text is not needed.
- **No "I heard …".** Beside a model sentence it would read as a verdict, and the recogniser corrects towards likely sentences.
- **Permission at the first tap on the microphone,** never before. Without it, or when the device cannot record, the screen says so and the model still plays.
- **The day chooses, nothing is stored.** Each sentence belongs to even or odd days by a hash of its text, so two days in a row share none once there are enough. The practice opens at six sentences.
- **Only sentences the learner has met.** Units skipped by the placement do not count, sentences among the mistakes wait, and a story counts when it was read to its end and all its linked words have a card.
- **What to listen for** is the rhythm, the pauses or the melody of the sentence, never a sound.
- **French** changes only by the new card and screen. No content file changed.

## Known weaknesses

- French has 38 sentences with a clip, all in units 1–5; later ones come from stories.
- The model voices are computer voices, in Korean the voice of the device.
- It is listening and then repeating, not speaking along.

## Gates

Run on this branch on 2026-12-22, one after the other:

- `scripts/cloud/gates.sh quick`: types, lint, i18n, goldens green.
- `bun run test`: 4,054 passed, 10 skipped. `bunx jest`: 197 passed in 28 suites, 11 of them for this screen.
- `content:check` up to date; `audio:check` passed.
- Web export in Chromium with a fake microphone (es-vi, ja-vi): model, recording, model and own recording in turn, next sentence. This is a browser with a test tone, not a phone.
- Not run: `gates.sh web`, the Maestro flow, a CI run, any phone.
