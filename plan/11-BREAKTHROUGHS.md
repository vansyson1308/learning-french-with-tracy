# 11 — Bốn đột phá có bằng chứng (D-18, 22/12/2026)

Mục tiêu: thứ chỉ app này làm được, vì nó dành cho **người Việt**, có **9 ngôn ngữ trong một máy**, **không cần mạng** và **không thu dữ liệu**. Mỗi đột phá dựa trên `plan/research/EVIDENCE.md`; chỗ nào bằng chứng yếu thì ghi rõ là yếu.

## 1. Phòng luyện tai — tai nghe được thì mới nói được (P5g)
Người học nghe **nhiều người thật** đọc cùng một cặp âm khó và chọn âm vừa nghe; sai thì nghe lại cả hai. Mỗi ngày một lượt ngắn, bắt đầu từng giọng một, quen tai rồi mới trộn.
- **Điểm mới:** giọng người thật từ kho có giấy phép mở thay cho giọng máy. Zeroth-Korean (CC BY 4.0) có 105 người đọc 22.263 lượt từ 3.000 câu, tức trung bình mỗi câu khoảng 7 người đọc. AISHELL-3 (Apache-2.0) có 218 người nói tiếng Trung. MLS (CC BY 4.0) có en, de, es, fr, it, pt.
- **Vì sao đáng làm:** bằng chứng mạnh nhất trong cả ba lượt research (E1), và có một nghiên cứu đúng trên người Việt học tiếng Hàn (E6).
- **Lợi ích kèm theo:** có thể gỡ vướng mắc giọng tiếng Hàn (B2) mà không tốn tiền.
- **Không hứa:** nghe tốt lên không có nghĩa là phát âm tốt lên (E3).

## 2. Cầu ngôn ngữ — học ngôn ngữ thứ hai không phải bắt đầu lại (P5h)
Người Việt mang sẵn kho Hán-Việt. App cho đoán nghĩa 図書館 từ "đồ thư quán" **trước khi dạy**, rồi mới xác nhận. Khi mở khoá thứ hai, app chỉ ra những từ gần như đã biết và kiểm tra lại, không tự cho điểm.
- **Điểm mới:** một bản đồ chung cho Trung, Nhật, Hàn và Việt, có quy luật âm kèm danh sách ngoại lệ, và cờ "bạn giả" (丈夫 là *chồng*, không phải *trượng phu*). Cùng cơ chế cho Anh → Pháp, Đức, Tây Ban Nha, Ý, Bồ Đào Nha.
- **Hiện có trên `main`:** 159 mục Hán-Việt cho ja, 199 cho zh, 37 cho ko; 18 âm đọc có mặt ở cả ba. Khoá zh có 598 từ từ hai chữ trở lên, mới 193 từ có mục.
- **Bằng chứng:** vừa phải và gián tiếp (E11–E16). Chưa thấy thí nghiệm nào trên người Việt trưởng thành, nên đây cũng là chỗ app tự đo.

## 3. Truyện là ôn tập (P5i)
Đọc truyện đến từ đang tới hạn ôn, app dừng nhẹ để người học tự nhớ ra; trả lời xong mới tính là một lần ôn. Đọc lướt qua thì không tính.
- **Điểm mới:** đọc truyện và ôn thẻ thành một việc, bớt thẻ rời, mà sổ ôn tập vẫn trung thực.
- **Bằng chứng (E20, E21):** gặp lại từ trong truyện có ích. Nhưng phải tự nhớ ra **không** tốt hơn đọc một câu giàu gợi ý, và còn kém hơn khi hay trả lời sai. Vì vậy app chỉ hỏi khi người học nhiều khả năng nhớ được, và không hứa "nhớ lâu hơn".

## 4. App tự chứng minh (P5j)
Người học bật một thí nghiệm nhỏ trên chính mình: nửa số từ học kiểu A, nửa học kiểu B, vài tuần sau app cho xem kiểu nào giúp mình nhớ hơn, kèm mức chắc chắn. Mọi thứ nằm trong máy.
- **Điểm mới:** app không có server nên không thể A/B test người dùng; thay vào đó, từng người tự có câu trả lời cho mình.
- **Phải nói thật:** muốn phân biệt 60 % với 70 % cần khoảng 350 từ mỗi nhóm (độ tin cậy 95 %, power 80 %). Phần lớn thời gian câu trả lời đúng là "chưa đủ dữ liệu".

## Đã loại vì không có bằng chứng
Thay FSRS bằng bộ lập lịch theo đồ thị nghĩa; tính đọc truyện là ôn đúng; bài giảng "nhận biết từ cùng gốc"; giả định người Việt giỏi thanh điệu sẵn.

## Thứ tự
P4e (ko) → P5g → P5h → pt → P5a → P5i → P5c → P5e → P5j → P5f → P5d → P6a → v1.0. Bộ chấm phát âm (P5d) để gần cuối vì khó nhất, cần mô hình riêng và máy thật để kiểm chứng.
