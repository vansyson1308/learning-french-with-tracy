# P5f — Trợ giúp bằng AI, không bắt buộc và tắt sẵn

Ngày 2026-12-22 · nhánh `phase-5/tutor` (nằm trên `phase-5/grammar-mistakes`) · prompt `plan/prompts/P5f-constrained-llm.md`.

## Tóm tắt (tiếng Việt)

1. **App phát hành không có phần này.** Công tắc lúc build đang tắt: không có mục cài đặt, không có nút, không có màn hình, không gửi gì. Chính sách quyền riêng tư giữ nguyên.
2. **Loại AI chạy ngay trên điện thoại.** Qwen3-1.7B giải thích 48 lỗi thường gặp: đúng 6, mơ hồ 5, **sai 37**. Ví dụ: "'tired' là động từ".
3. **App đã tự giải thích các lỗi đó**, bằng quy tắc viết sẵn của P5e, miễn phí và không cần mạng.
4. **Đã viết sẵn phần dùng khoá riêng của người học** (OpenAI, Gemini, Anthropic): "Tại sao?" khi sai một quy tắc, "Gợi ý" cho bài viết. AI không chấm điểm và không đổi kết quả nào.
5. **Chưa thử với AI thật**, vì cần khoá của anh. Bộ 100 câu hỏi, thang chấm và script đã sẵn.
6. **Gemini có vấn đề điều khoản:** Google đòi người dùng từ 18 tuổi, app mình ghi 13+. Nếu bật, nên bỏ Gemini.
7. **Đề xuất: chưa bật trong v1.0.** Việc của anh nằm ở `plan/OWNER-FINAL-CHECKLIST.md` mục C4.

## The on-device model

Qwen3-1.7B Q4_K_M (Apache-2.0) with a JSON schema at temperature 0, given the learner's sentence and the right one. All 48 answers were read and scored by an AI, with a reason each, in `benchmark/tutor/qwen3-1.7b-scores.json`.

| right | vague | wrong |
|---|---|---|
| 6 | 5 | 37 |

Two answers call the right sentence wrong and one swaps right and wrong. The app's checks refuse those three and let the other 34 false ones through: a check sees form, not truth. An answer took 8 to 100 seconds on two threads of a shared server; no phone was measured. So there is no llama.rn and no download manager.

## What was built

- **Provider** (`src/lib/tutor/remote.ts`): one POST request each for the three vendors, built and read by pure functions, sent by an injected function. The vendors' pages and the date are in the file header. 30 seconds, no retry, no log.
- **Tasks** (`tasks.ts`): explain a mistake, and one to three hints on a text. The answer has a fixed shape and is checked again. An example is shown only when the app's own detector finds exactly that mistake in it.
- **Key** (`vault.ts`): the phone's secure store or nothing. Tests look for the key in state, errors, backups and stored data.
- **Screens**: opt-in in Vietnamese and English per provider, with what is sent, to whom, who pays and how to stop; badge with provider and model; ten failure messages; one button that stops everything and deletes the key.
- **Switch** `EXPO_PUBLIC_TUTOR`: off, the bundler leaves out the client and the screen, and the export check fails a build that contains them.
- **Policy**: today's text is unchanged. A second version (2.0) for a build with the switch on is kept beside it and tested.
- **Documents**: `release/TUTOR.md` (data flow, threat model, steps to turn it on), Data safety, inventory, App Privacy, limits.
- **Benchmark** (`benchmark/tutor/`): 50 prompts per task, `RUBRIC.md`, `run.ts` (key from the environment only; `--dry` sends nothing).

## Decisions that differ from the prompt

- **`expo-secure-store` is not installed.** With the switch off it would be dead weight and would add two fingerprint permissions on Android. The adapter finds the native module by name; without it the help cannot be turned on.
- **No scenario variants.** The lines are authored, reviewed and voiced; a generated one would be none of these and would need a word check in eight languages.
- **No button after speaking or at the end of a conversation.** It would have to send a transcript, which the app promises never to keep or pass on.
- **No `slotsFound` from the model.** The app's rubric already knows it.
- **No vendor SDKs.** Three small requests do not need three libraries.

## Gates

After merging `phase-5/grammar-mistakes` (`dd92f761`): `gates.sh quick` (typecheck, lint, i18n, goldens) and `content:check` pass; unit 4,083 pass, 10 skipped, 0 failed; integration, the four suites for the AI help and the grammar rules only, 25 of 25.

An Android bundle was made both ways, before that merge. Off: no provider's address, no screen, no button in it, and the export check passes. On: they are there, and the check refuses the bundle unless the switch is set for the check too.

Not run: the whole integration suite, the browser gates, a phone or an emulator, and any request to a real provider.

## Left for the owner

Checklist C4: a run with a real key (costs money), then whether to turn it on, and Gemini's age rule.
