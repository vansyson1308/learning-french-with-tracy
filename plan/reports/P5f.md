# P5f — Trợ giúp bằng AI, không bắt buộc và tắt sẵn

Ngày 2026-12-22 · nhánh `phase-5/tutor` (nằm trên `phase-5/grammar-mistakes`) · prompt `plan/prompts/P5f-constrained-llm.md`.

## Tóm tắt (tiếng Việt)

1. **App phát hành không có phần này.** Công tắc lúc build đang tắt: không có mục cài đặt, không có nút, không có màn hình, không gửi gì. Chính sách quyền riêng tư giữ nguyên.
2. **Loại AI chạy ngay trên điện thoại.** Qwen3-1.7B giải thích 48 lỗi thường gặp: đúng 6, mơ hồ 5, **sai 37**. Ví dụ: "'tired' là động từ". Lần thử này không đưa cho nó phần giải thích quy tắc mà app sẽ đưa, và chưa thử phần gợi ý bài viết.
3. **App đã tự giải thích các lỗi đó**, bằng quy tắc viết sẵn của P5e, miễn phí và không cần mạng.
4. **Đã viết sẵn phần dùng khoá riêng của người học** (OpenAI hoặc Anthropic): "Tại sao?" khi sai một quy tắc, "Gợi ý" cho bài viết. AI không chấm điểm và không đổi kết quả nào.
5. **Chưa thử với AI thật**, vì cần khoá của anh. Bộ 100 câu hỏi, thang chấm và script đã sẵn.
6. **Chưa nhà cung cấp nào phù hợp với app 13+ dùng khoá riêng.** Gemini đã bỏ khỏi mã vì chỉ cho người từ 18 tuổi. Anthropic ghi "không dành cho người tiêu dùng", OpenAI đòi cha mẹ đồng ý với người dưới 18.
7. **Bộ lọc của app chỉ bắt được cách nói thẳng.** Phần lớn lời giải thích sai vẫn lọt qua, nên quy tắc của app luôn đứng phía trên.
8. **Đề xuất: để tắt trong v1.0.** Muốn bật thì phải thoả thuận điều khoản và thêm cổng 18 tuổi trước. Việc của anh nằm ở `plan/OWNER-FINAL-CHECKLIST.md` mục C4.

## The on-device model

Qwen3-1.7B Q4_K_M (Apache-2.0) with a JSON schema at temperature 0, given the learner's sentence and the right one. All 48 answers were read and scored by an AI, with a reason each, in `benchmark/tutor/qwen3-1.7b-scores.json`.

| right | vague | wrong |
|---|---|---|
| 6 | 5 | 37 |

Two answers call the right sentence wrong and one swaps right and wrong. The app's checks refuse those three and let the other 34 false ones through. An answer took 8 to 100 seconds on two threads of a shared server; no phone was measured. So there is no llama.rn and no download manager.

**Limits of this run.** The model did not get the rule text, which the app's prompt includes, and its instructions were shorter. It ran 48 explanations and no hints. With the rule given it might do better; that was not tried (`benchmark/tutor/README.md`).

## What was built

- **Provider** (`src/lib/tutor/remote.ts`): one POST request each for OpenAI (or a compatible service) and Anthropic, built and read by pure functions, sent by an injected function. The vendors' pages and the date are in the file header. 30 seconds, no retry, no log.
- **Tasks** (`tasks.ts`): explain a mistake, and one to three hints on a text. The answer has a fixed shape and goes through word filters. A text over 600 characters is not sent. An example is shown only when the app's own detector finds exactly that mistake in it.
- **Key** (`vault.ts`): the phone's secure store or nothing. Tests look for the key in state, errors, backups and stored data.
- **Screens**: opt-in in Vietnamese and English per provider, with what is sent, to whom, who pays and how to stop; badge with provider and model; eleven failure messages; one button that stops everything and deletes the key, and a second try when the phone refuses.
- **Switch** `EXPO_PUBLIC_TUTOR`: off, the bundler leaves out the client, the screen, the policy text of such a build and every provider's name, and the export check fails a build that contains them.
- **Policy**: today's text is unchanged. A second version (2.0) for a build with the switch on is kept beside it and tested.
- **Documents**: `release/TUTOR.md` (data flow, threat model, steps to turn it on), Data safety, inventory, App Privacy, limits.
- **Benchmark** (`benchmark/tutor/`): 50 prompts per task, `RUBRIC.md`, `run.ts` (key from the environment only; `--dry` sends nothing).

## Decisions that differ from the prompt

- **`expo-secure-store` is not installed.** With the switch off it would be dead weight and would add two fingerprint permissions on Android. The adapter finds the native module by name; without it the help cannot be turned on.
- **No scenario variants.** The lines are authored, reviewed and voiced; a generated one would be none of these and would need a word check in eight languages.
- **No button after speaking or at the end of a conversation.** It would have to send a transcript, which the app promises never to keep or pass on.
- **No `slotsFound` from the model.** The app's rubric already knows it.
- **No Gemini.** Its terms rule out this app's audience.
- **No vendor SDKs.** Two small requests do not need two libraries.

## After the review

A refuter found no way to a request with the switch off, and these faults, all fixed:

- The import test read text and could be passed by a dynamic import, a `require` or a helper. It now follows the syntax tree through every file; those three cases are in the test. The grammar test shared the weakness and uses the same walker.
- A text over 600 characters was cut without a word. It is refused now, and the learner is told.
- `release/TUTOR.md` promised more than the word filters do. They catch more now, and the file says what they miss.
- A key that could not be deleted left no second try and no sign. Both exist now.
- The opt-in text said that no name is sent, while some tasks ask for one.

## Gates

After the review and after merging `phase-5/grammar-mistakes` at `08e7fe45`: `gates.sh quick` (typecheck, lint, i18n, goldens) and `content:check` pass. The four integration suites for the AI help and the grammar rules pass, 27 of 27.

Unit tests with Bun 1.3.11, the version CI uses: 4,180 pass, 10 skipped, **1 failed**. It is the oversized-chapter case of `own-text-import.test.ts` (P5c). It fails each time with Bun 1.3.11, also on the parent branch, and passes with Bun 1.4.5. `phase-5/self-trial` already has the fix (`ba2ed15c`), which reaches this branch with the next merge.

An Android bundle with the switch off: the export check passes, and no provider's name is in it.

Not run: the whole integration suite, the browser gates, a phone or an emulator, and any request to a real provider. A bundle with the switch on was made before the review only.

## Left for the owner

Checklist C4. The proposal is to keep it off in v1.0. Before it is turned on: an agreement on the terms with each provider, an 18+ gate, and a run with a real key (costs money).
