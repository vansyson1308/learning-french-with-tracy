# ko-vi — duyệt bằng AI mô phỏng người bản ngữ (D-10)

Quyết định D-10 (29/10/2026, `plan/01-TONG-QUAN-VA-QUYET-DINH.md`): dự án không thuê người duyệt bản ngữ. Khoá này được
duyệt theo `plan/prompts/P-ai-review.md` bởi các agent riêng, ngữ cảnh mới, đóng vai giáo viên tiếng Hàn bản ngữ dạy
người Việt (độc lập với các phiên đã viết nội dung). Đây **không phải** duyệt của người bản ngữ; app ghi trung thực:
"Nội dung được AI kiểm duyệt kỹ, chưa qua giáo viên bản ngữ."

Theo QC 2026-12-22 §1.4, khoá mới nào cũng có hai lượt đáp án đọc trọn, rồi mới đến audit độc lập.

## Phạm vi và kết quả từng lượt

| Lượt | Đã đọc | P0 | P1 | P2 | Tổng | Chưa chắc |
|---|---|---|---|---|---|---|
| Đáp án, lượt 1 (22/12/2026) | mọi mục có chấm điểm: 976 bài tập của 108 bài học (cùng clip và bài đọc chúng dùng), 152 câu kiểm tra của 7 bài kiểm tra, 22 câu xếp lớp, 140 câu TOPIK I (2 đề), 54 bài nói, 40 bài viết, 20 kịch bản, 135 câu hỏi truyện (7 phần, 7 người đọc) | 221 | 62 | 47 | 330 | 8 |
| Ngôn ngữ (tiếng Hàn, tiếng Việt, đối chiếu; 22/12/2026) | 27 sách hướng dẫn đơn vị, 108 bài học, 45 truyện (1.361 câu), 995 từ cùng câu ví dụ, 31 thẻ ngữ pháp, bài nhập môn Hangul, 231 mục Hán-Việt, bài đọc, clip, kịch bản (5 phần, 5 người đọc) | 12 | 119 | 150 | 281 | 5 |
| Đáp án, lượt 2 (22/12/2026) | lại toàn bộ mục có chấm điểm, sau các sửa đổi lượt 1; mỗi câu gõ, ô chữ và bài nói thử ít nhất ba cách nói đúng và một câu sai qua chính bộ chấm của app (4 phần, 4 người đọc) | 92 | 13 | 11 | 116 | 4 |
| Soát quyết định (22/12/2026) | 705 quyết định của các lượt trên, từng cái một, đối chiếu với nội dung đã promote | 12 | 1 | 0 | 13 | 0 |
| **Audit độc lập** | 395 dòng mà các lượt trên không nêu, rút ngẫu nhiên (hạt giống 20261222) trên commit 23da9e21: 100 mục có chấm điểm và 295 dòng ngôn ngữ; thêm 30 bản sửa rút từ 535 bản | 1 | 3 | 15 | 19 | 0 |
| Soát lại mọi bản sửa (22/12/2026) | 504 bản sửa còn lại, từng bản một, thử qua bộ chấm (2 người đọc); rồi hai người đọc nữa, mỗi người soát lần sửa ngay trước đó | 33 | 53 | 18 | 104 | 1 |

Lượt 1 tìm thấy rất nhiều P0, phần lớn cùng một dạng: **câu trả lời đúng của người học bị chấm sai**. Tiếng Hàn đổi trật tự
từ khá tự do, hay bỏ chủ ngữ và trợ từ, viết số bằng chữ hoặc chữ số, và một lời đề nghị tiếng Việt có thể nói bằng nhiều
đuôi câu. Danh sách đáp án viết tay không theo kịp. Vì vậy đa số lỗi được sửa bằng quy tắc sinh đáp án, không sửa từng câu.
Lượt 2 vẫn thấy 92 P0, nên hai lượt đáp án là cần thiết, không thừa.

Chiều ngược lại cũng là P0: vài kịch bản và bài viết nhận câu sai (sai người, phủ định, câu kể thay câu hỏi). Chúng được
siết lại, và mỗi lần sửa kèm cả câu phải được nhận lẫn câu phải bị từ chối.

Lỗi gốc: `content/ko/_drafts/review/findings/`. Quyết định cho từng lỗi: `content/ko/_drafts/review/decisions/`. Một lỗi
có thể có hơn một dòng quyết định khi nó chạm hai lớp nội dung.

| Quyết định | Lượt 1 | Ngôn ngữ | Lượt 2 | Soát quyết định | Audit | Soát bản sửa | Tổng |
|---|---|---|---|---|---|---|---|
| Chấp nhận | 245 | 201 | 114 | 11 | 13 | 96 | 680 |
| Sửa theo cách khác | 92 | 90 | 5 | 2 | 5 | 8 | 202 |
| Từ chối, có lý do | 1 | 2 | 1 | 0 | 1 | 1 | 6 |

## Sửa có hệ thống

Các quy tắc nằm trong `content/ko/_drafts/_generators/ko_text.py` (danh sách đáp án) hoặc trong plugin tiếng Hàn
`src/lib/languages/ko.ts` (bộ chấm). Pipeline dừng nếu một đáp án lặp từ hoặc nếu các quy tắc sinh ra quá 480 đáp án cho một câu.

| Quy tắc | Ví dụ |
|---|---|
| Câu gõ so sánh không phụ thuộc dấu cách, kể cả các dạng rút gọn (sửa trong bộ chấm) | 이게매워요 = 이게 매워요; 이건 = 이거는 = 이것은; 보아요 = 봐요 |
| Số bằng chữ và chữ số, số thuần Hàn và Hán-Hàn đúng chỗ của nó, giờ, ngày, số điện thoại | 여섯 시 = 6시; 오천 원 = 5,000원; 1만 원 = 만 원; 9월 20일 = 9/20 |
| Chủ ngữ "tôi" bỏ hoặc nói bằng 저는 / 나는 / 전; 제 / 저의 / 내 | 학생이에요 = 저는 학생이에요 |
| 은/는 và 이/가 với tính từ và 있다 / 없다; trợ từ tân ngữ có thể bỏ; "là chủ đề" trong câu phủ định | 물 마셔요 = 물을 마셔요; 커피는 안 마셔요 |
| Trật tự các thành phần trước động từ, trong một mệnh đề | 내일 친구를 만나요 = 친구를 내일 만나요 |
| 안 / 못 và -지 않다 / -지 못하다 | 안 가요 = 가지 않아요 |
| 합쇼체 cho mọi đáp án 해요체 (lịch sự hơn, không bao giờ sai với người lạ) | 가요 = 갑니다 |
| Từ chỉ mức độ (아주, 정말, 너무, 진짜 hoặc không có); -고 있어요 khi nói việc đang làm | 재미있어요 = 정말 재미있어요 |
| Câu hỏi bằng -나요 / -(으)ㄴ가요; 네 và 예; lời gọi trước hoặc sau câu | 어디예요? = 어디인가요? |
| Lời đề nghị: "Hãy …" và "Cho tôi …" | 가세요 = 가 주세요; 주세요 = 주시겠어요? = 부탁드려요 |
| 어디예요 = 어디에 있어요 = 어디 있어요; danh từ + 하다 | 공부해요 = 공부를 해요 |
| Bài nói và kịch bản chấm cả câu: câu kể không qua thay câu hỏi, phủ định không qua thay khẳng định, sai người không qua | 은행이 어디입니다 ≠ câu hỏi đường |
| Câu nói về người khác không trả lời câu hỏi về bản thân, trừ khi đề nêu người đó (`src/lib/languages/other-person.ts`) | 제 친구는 남이에요 không qua ở bài "nói tên bạn"; 제 동생이 아파서 약 주세요 vẫn qua |
| Biểu mẫu: một ô được so sánh trọn vẹn | "안산 아니에요 수원" không còn qua thay "안산" |

5.369 câu trả lời mà người duyệt và người sửa đã thử (đúng và sai) nằm trong `content/ko/_drafts/review/answers/`.
`scripts/__tests__/ko-review-answers.test.ts` chấm lại tất cả bằng bộ chấm thật ở mỗi lần chạy CI, nên một lần sửa sau này
không thể âm thầm làm hỏng chúng. `scripts/__tests__/ko-spacing.test.ts` thử mọi đáp án gõ khi thiếu dấu cách.

## Audit độc lập
Ba người đọc khác, ngữ cảnh mới, chỉ đọc. Mẫu bài tập và ngôn ngữ rút từ các dòng **chưa lượt nào nêu tên**.

| Mẫu | Đã đọc | Dòng có P0 hoặc P1 | Tỉ lệ |
|---|---|---|---|
| Mục có chấm điểm | 100/100 | 0 | 0 % |
| Ngôn ngữ | 295/295 | 1 (P1) | 0,34 % |
| **Cộng** | **395/395** | **1** | **0,25 %** (giới hạn 2 %) |

**Đạt.** Tỉ lệ này nói về phần chưa ai nêu lỗi. Phần **đã sửa** thì yếu hơn: trong 30 bản sửa rút ngẫu nhiên có 3 bản còn P0
hoặc P1 (10 %). Vì vậy 504 bản sửa còn lại được hai người khác đọc lại **hết**, không lấy mẫu; họ thấy thêm 30 P0 và 19 P1.
Phần lớn vẫn là một cách nói đúng chưa được nhận, nhưng có hai bản sửa đã làm app nhận câu sai (저는 제 나이는…, 한 명하고 친구 만나요).
Tất cả đã sửa, và mỗi câu ví dụ của họ nằm trong bộ câu trả lời mà CI chấm lại. Một người đọc thứ ba thử chính các sửa đổi
đó: 2 P0, 21 P1, 8 P2, đã sửa. Người thứ tư thử lần sửa ấy: 1 P0, 13 P1, 2 P2, đã sửa. Lần sửa cuối cùng chỉ được giữ bằng các câu thử, chưa có
người đọc thêm. Mỗi lượt vẫn còn thấy cách nói đúng mà app chưa nhận, nên sau khi phát hành chắc chắn sẽ còn.

Ba lỗi gốc lộ ra ở bước này, sửa cho cả khoá:

- 응에안 (Nghệ An), 안산 và "침대 안에" có tiếng 안, và bộ chấm từng coi đó là từ phủ định nên bỏ qua việc kiểm phủ định của cả mục. Nay 안 chỉ là phủ định khi đứng riêng.
- Trả lời "아니요…" cho một câu mà đáp án là "네" không còn qua.
- Số điện thoại có +82 được đọc như số bắt đầu bằng 0.

## Chưa chắc và giới hạn đã biết

- Trợ từ hoặc hệ từ sai một chút trong bài viết vẫn có thể qua (마이이에요), vì bài viết được chấm theo ý, không theo chính tả.
- Khi nói, một cụm đúng rồi phủ nhận một việc khác vẫn có thể qua (비빔밥 두 개 안 먹어요). Vài cách nói đúng nhưng hiếm còn bị từ chối (카드로 계산하면 안 돼요?).
- Chưa ai nghe khoá này trên điện thoại thật: mọi câu nghe đọc bằng giọng tiếng Hàn của máy, kể cả số viết bằng chữ số (3번, 2호선).
- Một từ chỉ có một mục từ điển: 개, 이, 네, 일, 말, 눈, 안 (quyết định ngày 05/11/2026). Chạm vào 새 trong nghĩa "mới" hiện "con chim".
- Ghi chú "từ giả bạn" Hán-Việt (공부 không phải "công phu") mới có trong dữ liệu, giao diện chưa cảnh báo riêng: việc của P5h.
- TOPIK I là `partial`: xem `content/ko/exam/FORMAT-SOURCES.md`.
