# pt-vi — duyệt bằng AI mô phỏng người bản ngữ (D-10)

Quyết định D-10 (29/10/2026, `plan/01-TONG-QUAN-VA-QUYET-DINH.md`): dự án không thuê người duyệt bản ngữ. Khoá này được
duyệt theo `plan/prompts/P-ai-review.md` bởi các agent riêng, ngữ cảnh mới, đóng vai giáo viên bản ngữ dạy tiếng Bồ Đào Nha
cho người Việt, độc lập với các phiên viết nội dung. Đây **không phải** duyệt của người bản ngữ; app ghi trung thực:
"Nội dung được AI kiểm duyệt kỹ, chưa qua giáo viên bản ngữ."

Khoá dạy tiếng Bồ Đào Nha của Brazil (`content/pt/VARIETY.md`).

## Phạm vi và kết quả từng lượt

| Lượt (22/12/2026) | Đã đọc | P0 | P1 | P2 | Chưa chắc | Tổng |
|---|---|---|---|---|---|---|
| Đáp án, lượt 1 | mọi mục có chấm điểm của 108 bài học, kiểm tra và xếp lớp (3 người đọc) | 91 | 78 | 54 | 2 | 225 |
| Ngôn ngữ | bài học, sách hướng dẫn, từ vựng, thẻ ngữ pháp (2 người đọc) | 0 | 18 | 67 | 1 | 86 |
| Đáp án, lượt 2 | lại toàn bộ mục có chấm điểm, thử nhiều câu đúng và sai qua bộ chấm của app | 32 | 63 | 24 | 2 | 121 |
| Ngôn ngữ, soát lại | các bản sửa của lượt ngôn ngữ | 0 | 5 | 23 | 0 | 28 |
| **Audit độc lập** | mẫu ngẫu nhiên (hạt giống 20261222): 117 mục có chấm điểm, 151 dòng ngôn ngữ, 30 bản sửa cũ | 0 | 7 | 20 | 0 | 27 |
| Truyện | cả 41 truyện, câu hỏi và liên kết từ | 0 | 29 | 38 | 0 | 67 |
| Luyện đề A1 | cả 2 đề, 50 câu, và mọi lời nói về kỳ thi ACESSO | 6 | 19 | 15 | 0 | 40 |
| Soát lại bản sửa | 284 bản ghi của 294 bản sửa P0/P1, thêm 60 bản sửa khác | 0 | 5 | 32 | 0 | 37 |
| Đọc lại lần cuối, người đọc mới | truyện, đề luyện thi, các bản sửa sau cùng | 6 | 8 | 10 | 0 | 24 |
| **Tổng** | | **135** | **232** | **283** | **5** | **655** |

Ba lượt đầu và lượt soát lại ngôn ngữ cộng lại là 460 lỗi.

| Quyết định | Số lỗi |
|---|---|
| Đã sửa | 638 |
| Sửa một phần, có ghi phần còn lại | 13 |
| Từ chối, có lý do | 4 |

Lỗi gốc: `content/pt/_drafts/review/findings/`. Quyết định cho từng lỗi: `content/pt/_drafts/review/decisions/`.

Phần lớn P0 cùng một dạng: **câu trả lời đúng của người học bị chấm sai**. Vì vậy đa số được sửa bằng quy tắc sinh đáp án
(`content/pt/_drafts/_generators/pt_text.py`) hoặc bằng ý phải có trong câu trả lời, không sửa từng câu.

## Audit độc lập

| Mẫu | Đã đọc | Dòng có P0 hoặc P1 | Tỉ lệ |
|---|---|---|---|
| Mục có chấm điểm | 117 | 2 | 1,7 % |
| Ngôn ngữ | 151 | 1 | 0,7 % |
| **Cộng** | **268** | **3** | **1,1 %** (giới hạn 2 %) |
| Bản sửa cũ | 30 | 4 | **13,3 %** |

Nội dung mới đạt, nhưng **các bản sửa thì không đạt**. Vì vậy cả 294 bản sửa P0/P1 được làm lại theo từng dạng lỗi, rồi một
người đọc khác đọc hết, không lấy mẫu:

- **theo bản ghi:** 5 trên 284 bản ghi có P1, tức 1,8 %;
- **theo mục:** 9 trên 294 mục, tức 3,1 %, vì một lỗi có thể nằm ở nhiều mục giống nhau;
- không có P0. Có 24 P2 trong số đó và 8 P2 trong mẫu 60 bản sửa khác.

Theo cách tính thứ hai, tỉ lệ vẫn cao hơn giới hạn 2 %. 37 lỗi này đã sửa (2 lỗi chỉ sửa một phần), và một phép kiểm mới
(`pt-twins.py`) tìm những mục cùng câu đích mà danh sách đáp án khác nhau. Lần sửa này đã được một người đọc mới (cũng là AI) xem lại: xem dòng "Đọc lại lần cuối".

Truyện và phần luyện đề được viết sau audit. Sau khi sửa, một người đọc mới đọc lại cả hai và tìm thêm 24 lỗi, trong đó 6 P0 là câu đúng bị từ chối trong đề luyện thi. Cả 24 đã sửa. 76 câu thử của lượt này nằm trong `answers/reread.jsonl` và chạy ở mỗi lần kiểm thử. **24 bản sửa này chưa có ai đọc lại.**

## Luyện đề A1: thử bộ chấm

Người đọc thử 23 tin nhắn tự nhiên và thấy app từ chối 12; app cũng nhận 9 trong 23 tin nhắn sai và 38 trong 126 câu nói sai.
Bộ chấm được viết lại theo nhóm ý. Sau đó người viết khoá tự soạn câu thử mới, viết xong mới chạy, và sửa sau mỗi lần đo:

| Lần đo | Nói và biểu mẫu: câu đúng bị từ chối | Tin nhắn đúng bị từ chối | Câu sai được nhận |
|---|---|---|---|
| 1 (viết trước khi viết danh sách, nên thuận lợi) | 0/75 | 3/25 | 0/79 |
| 2 | 8/68 (12 %) | 5/16 (31 %) | 5/63 (8 %) |
| 3 | 3/71 (4 %) | 5/25 (20 %) | 2/71 (3 %) |
| 4 (chỉ tin nhắn) | | 2/20 (10 %) | 1/10 |

Người soạn câu thử cũng là người viết danh sách, nên con số thật ở người học có thể cao hơn. Trong kỳ thử, một lỗi chỉ làm
mất phần điểm của lượt nói hoặc của ô đó, không mất cả bài.

## Kiểm bằng máy

- 7.073 câu trả lời đúng và sai trong `content/pt/_drafts/review/answers/`, chấm lại bằng bộ chấm thật ở mỗi lần chạy CI
  (`scripts/__tests__/pt-answers.test.ts`).
- LanguageTool 6.6 đọc mọi chuỗi tiếng Bồ Đào Nha; trường hợp được phép nằm trong `content/pt/languagetool-allow.json`, mỗi
  trường hợp có lý do.
- `pt-nonsense.py` đọc mọi câu mà quy tắc sinh ra (7.166 câu) và dừng khi gặp câu đáng ngờ chưa có ai đọc.

## Chưa chắc và giới hạn đã biết

- Audio chưa có và chưa ai nghe. Âm *r* cuối từ của hai giọng Kokoro phải so với phiên âm.
- App nhận "O frigorífico está vazia" (sai giống) thay cho "A geladeira está vazia" ở một mục.
- Khi nói, app không nghe được dấu phẩy: "Não, tenho uma mochila" và "Não tenho uma mochila" là một.
- Nói một cái tên hay một thành phố trơ trọi (chỉ "Santos") không qua ở bài nói, vì từ đó in sẵn trên thẻ; trong hội thoại thì qua.
- Bài viết được chấm theo ý. Danh sách từ rời rạc có thể vẫn qua nếu nó chứa đủ cụm đúng.
- Vài mục có cách nói đúng nhưng hiếm còn bị từ chối, và sau khi phát hành chắc chắn sẽ còn.
- ACESSO dùng tiếng Bồ Đào Nha châu Âu. Phần luyện đề nói rõ điều đó và không nói người học đã sẵn sàng. CAPLE không cho biết
  dạng Brazil được chấm thế nào (`content/pt/exam/FORMAT-SOURCES.md`).
