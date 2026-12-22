# fr-vi — duyệt bằng AI mô phỏng người bản ngữ (D-10)

Quyết định D-10 (29/10/2026, `plan/01-TONG-QUAN-VA-QUYET-DINH.md`): dự án không
thuê người duyệt bản ngữ. Nội dung được duyệt theo `plan/prompts/P-ai-review.md`
bởi các agent riêng, ngữ cảnh mới, đóng vai giáo viên bản ngữ. Đây **không phải**
duyệt của người bản ngữ; app ghi trung thực: "Nội dung được AI kiểm duyệt kỹ, chưa
qua giáo viên bản ngữ."

## Phạm vi

- Khoá `fr-vi`: phần tiếng Pháp là bản `fr-en` giữ nguyên từng byte (CLAUDE.md §4);
  chỉ tiếng Việt được duyệt.
- **3.154 chuỗi tiếng Việt** đã đọc: `content/fr/translations/vi.dictionary.json`,
  `content/fr/translations/vi.jsonl` (hướng dẫn, đề bài, đáp án, ô chữ, lựa chọn),
  phần tiếng Việt của mục tiêu, kịch bản và từ vựng.
- Thứ tự: đáp án trước (câu trả lời đúng có bị chấm sai không), rồi tiếng Việt tự
  nhiên, rồi đối chiếu tiếng Việt với tiếng Pháp.

## Kết quả lượt duyệt

| Mức | Số lỗi |
|---|---|
| P0 (đáp án sai, dạy sai) | 23 |
| P1 (chấm sai câu đúng, tiếng Việt rõ ràng không tự nhiên) | 28 |
| P2 (văn phong) | 30 |
| **Tổng** | **81** |

Quyết định cho từng lỗi nằm trong `content/fr/_drafts/review/decisions-fr-vi.json`:
- 77 đã sửa;
- 3 chưa chắc;
- 1 không áp dụng, kèm lý do.

Cách sửa: `content/fr/_drafts/review/apply-fr-vi.py`; `fr-vi` được dựng lại bằng
`bun scripts/translate-native.ts apply --from en --to vi --target fr`.

Lượt duyệt phát hiện ba lỗi có tính hệ thống, sửa ở engine, có test:
- ô chữ (wordBank) nhận thêm câu đúng khác (`alternatives`);
- gõ tiếng Việt không dấu: "đ" được coi như "d";
- chính tả nghe–viết (dictation) bỏ qua dấu câu.

## Audit độc lập 10 %

- Một agent khác, ngữ cảnh mới, chọn mẫu ngẫu nhiên (seed 20261029): 250 mục từ
  điển, 10 bản ghi, 30 bài tập — **290 dòng** chưa được sửa trong lượt duyệt.
- Kết quả: 4 lỗi P1, 0 P0 → **tỉ lệ P0+P1 = 1,4 %**, dưới ngưỡng 2 %. Không cần
  duyệt lại cả khoá.
- Đã sửa cả 4 lỗi P1 ("gọi thêm nước" ×2, "một thông tin" ×2).
- Audit cũng soát lại 10 bản sửa của lượt duyệt và tìm ra 2 chỗ sửa chưa đủ. Cả hai
  đã được bổ sung:
  - ô chữ u0-l1-e6/e7 nhận "Đây là cậu bé" / "Đây là cô bé";
  - "một tách trà" ở các câu anh em.
- 8 lỗi P2 của audit chưa sửa: văn phong, không làm sai nghĩa hay chấm sai. Chi
  tiết trong `content/fr/_drafts/review/fr-vi-audit.json`.

## Chưa chắc (anh quyết định — không chặn việc gì)

1. **fr-66, fr-67:** "nhập cảnh" trên phiếu khách sạn / phiếu đến — đúng hay
   không tuỳ cảnh; Claude để nguyên.
2. **fr-68:** thuật ngữ "nguyên mẫu" (theo `TRANSLATION-STYLE-vi.md`) hay "nguyên
   thể" (theo GLOSSARY): cần một quyết định chung cho cả dự án.
3. **fr-81:** "thứ Bảy" viết thường giữa câu là đúng tiếng Việt, nhưng danh sách
   lựa chọn đang lẫn chữ hoa và chữ thường.

## Chấp nhận

Profile `fr-vi` chỉ được ghi `review: { kind: "ai-simulated", … }` sau khi anh
đánh ☑ dòng `ai-review:fr-vi` trong `plan/OWNER-FINAL-CHECKLIST.md` B. Gate biên
dịch kiểm tra điều đó (`reviewGateErrors`).

## DELF A1 (P5k, 22/12/2026): AI đã duyệt bốn lượt, chưa có người bản ngữ đọc

Kết quả ở trên không gồm phần luyện thi DELF A1. Phần này do agent viết nội dung soạn. Bốn agent khác đã đọc trong ngữ cảnh mới, cả tiếng Pháp lẫn tiếng Việt và tiếng Anh:

- Lượt đáp án: 67 phát hiện (35 P0, 14 P1, 18 P2). Cả 82 đáp án nghe và đọc đều khớp. Mọi P0 là câu trả lời đúng mà ứng dụng từ chối, ở phần Nói và Viết.
- Lượt ngôn ngữ: 45 phát hiện (9 P1, 35 P2, 1 chưa chắc). Bốn bài quá gần đề mẫu chính thức đã được thay bằng bài mới.
- Lượt đọc lại sau khi sửa, gồm cả bốn bài mới: 53 phát hiện (24 P0, 20 P1, 8 P2, 1 chưa chắc), sửa 52. Bốn đoạn nghe được viết lại vì máy đọc sai "dix", "wifi" và "vingt heures". Các ý của tin nhắn nay được nhận theo nhóm nghĩa trong cùng một câu.
- Đo mù: một agent khác tự viết 491 câu trả lời mà không xem bộ chấm. Ứng dụng từ chối 1 trên 271 câu đúng (0,4 %) và nhận 3 trên 220 câu sai (1,4 %). Phần Nói: 1/125 và 2/100; các ô của phiếu: 0/96 và 0/80; các ý của tin nhắn: 0/50 và 1/40. Bốn loại lỗi còn lại đã được sửa sau khi đo. Ba câu gây tranh cãi trong phiếu (tên kèm họ, "Vietnam" ở ô quốc tịch, email có dấu cách) không tính vào tỉ lệ và vẫn bị từ chối.
- Phát hiện, quyết định từng dòng và 3.493 câu thử lại nằm trong `content/fr/_drafts/review/{findings,decisions,answers}/`. Câu thử chạy trong `scripts/__tests__/fr-review-answers.test.ts`.
- **Những câu sửa sau lượt đọc lại chưa có agent khác đọc.** Đoạn ghi âm cũ `fr.clip.a1cap_cinema` ("vingt heures") nằm ngoài phần này và cần nghe lại. Chưa chạy lượt audit mẫu ngẫu nhiên.

Nội dung nằm ở:

| Cần đọc | File |
|---|---|
| 92 câu, đáp án, nghĩa từ | `content/fr/exam/delf-a1.json` |
| 16 đoạn nghe `fr.clip.delf_*`, 59 lời thoại `fr.clip.ix_delf_*` | `content/fr/reception/listening.json` |
| 8 bài đọc `fr.read.delf_*` | `content/fr/reception/reading.json` |
| 4 bài viết `fr.write.delf_*` | `content/fr/writing/tasks.json` |
| 6 hội thoại `fr.scenario.delf_*` | `content/fr/interaction/scenarios.json` |

Tất cả sinh từ `content/fr/_drafts/_generators/fr-exam-delf.py` cùng ba file `fr_exam_delf_{gloss,speech,messages}.py`: sửa ở đó, chạy lại, rồi `content:compile`. Thử một câu trả lời bằng `bun scripts/grade-answers.ts fr-vi <id> "<câu trả lời>"`.
