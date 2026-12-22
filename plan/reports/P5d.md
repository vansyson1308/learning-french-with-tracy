# P5d — Nói theo (bản rút gọn, không chấm phát âm)

Ngày 2026-12-22 · nhánh `phase-5/shadowing` (trên `phase-5/self-trial`) · prompt gốc `plan/prompts/P5d-pronunciation-coach.md`.

## Tóm tắt (tiếng Việt)

1. **App không chấm phát âm từng âm.** Đã đo trên 1.126 câu tiếng Anh của 209 người Trung Quốc. Để được hiện lên, lời chấm phải đúng ít nhất 75 % số lần. Chỉ âm S và F đạt mức đó một cách ổn định; phần lớn âm chỉ đúng 10–67 %.
2. **Thay vào đó là phần "Nói theo" trong tab Luyện tập.** Người học nghe câu mẫu, nói theo, rồi nghe lại câu mẫu và giọng mình. Người học tự so: không điểm, không màu, không phần trăm.
3. **Mỗi ngày tối đa tám câu đã học,** từ các chương đã xong hoặc được xếp qua, và các truyện đã đọc hết, câu ngắn trước. Hai ngày liền không bao giờ có cùng một bộ câu.
4. **Không có nhận dạng giọng nói ở đây.** Máy chỉ ghi âm. Mỗi lúc có một bản ghi, bị xóa khi nói lại, sang câu khác, đóng màn hình, rời app, và chậm nhất là lần mở app kế tiếp.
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
- A Maestro flow that says one sentence on the French progress of the RC3 backup, at the end of the `backup-upgrade` shard, with its own limit of four minutes.

## Decisions

- **The plain recorder (expo-audio), not the recogniser.** A recogniser may use the network, stops at the first pause, needs a language pack and gives recordings only on newer Android versions. The learner compares by ear, so its text is not needed.
- **No "I heard …".** Beside a model sentence it would read as a verdict, and the recogniser corrects towards likely sentences.
- **Permission at the first tap on the microphone,** never before. Without it, or when the device cannot record, the screen says so and the model still plays.
- **The day chooses, nothing is stored.** Each sentence belongs to even or odd days by a hash of its text, so two days in a row share none once there are enough. The practice opens at six sentences.
- **Only sentences the learner should understand.** Units they finished, and units the placement cleared, which the course does not teach again either. Sentences among the mistakes wait, unless fewer than six would remain, and a story counts when it was read to its end and all its linked words have a card.
- **What to listen for** is the rhythm, the pauses or the melody of the sentence, never a sound.
- **French** changes only by the new card and screen. No content file changed.

## What the refuter found, and what changed

- **In a browser the microphone stayed on after leaving during a recording,** because releasing the recorder does nothing there. The recorder is now stopped on leaving on every platform, before it is released, and also when the screen closes while the microphone is still being opened. In Chromium the track is "ended" in both cases.
- **A learner placed at unit 6 of French never got the practice,** and others waited up to eight units. Placed units now count, and later French units use the device's voice. A test goes through every course and every possible starting lesson: two finished units always open it, also without a device voice. The card says "một hoặc hai chương".
- A finished recording now also goes when the app goes to the background; the inventory said so before it was true.
- The recording clock is no longer a live region, so a screen reader does not speak into the recording.
- The guard against writing to the store takes its list from the store itself; the old list named actions that do not exist.
- The device flow took three lessons and had a limit of 20 minutes; see above.
- `release/PLAY_STORE_LISTING.md` said all audio goes to the recogniser.

## Known weaknesses

- French has 38 sentences with a clip, all in units 1–5. Units 6, 7, 8 and 10 give sentences for the device's voice; later new ones come from stories.
- The model voices are computer voices, in Korean and part of French the voice of the device.
- It is listening and then repeating, not speaking along.

## Gates

Run on this branch on 2026-12-22, after the fixes and the merge of `phase-5/self-trial`, on commit `03c7f53f`:

- `scripts/cloud/gates.sh full` with the Bun version of CI: all green (types, lint, i18n, goldens, unit, integration, content, audio, identity).
- `scripts/cloud/gates.sh web`: all green (export, diagnostics, entry budget, both browser walks).
- The exported app in Chromium with a fake microphone: French placed at unit 6 opens with eight sentences; closing the screen during a recording ends the microphone track. This is a browser with a test tone, not a phone.
- Not run: the Maestro flow, a CI run, any phone.
