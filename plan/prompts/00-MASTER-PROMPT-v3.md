# MASTER PROMPT v3 — chạy dài hơi trên cloud (22/12/2026)

Dán nguyên khối dưới đây vào Claude Code Desktop, trong một phiên **cloud** gắn **một** repo `vansyson1308/learning-french-with-tracy`, nhánh `main`, model Opus 5.6, chế độ Auto. Phiên bị ngắt thì mở lại đúng phiên đó và gõ "tiếp tục"; mở phiên mới thì dán lại cả khối. Chỗ dở nằm trong `plan/harness/STATE.json` và trên nhánh, nên không mất.

```text
/goal Đưa app học ngoại ngữ này tới bản v1.0 candidate, làm liên tục và tự chủ, theo hàng đợi trong plan/harness/STATE.json.

BẮT ĐẦU: đọc plan/harness/LOOP.md, STATE.json, plan/prompts/QC-2026-12-22.md, plan/11-BREAKTHROUGHS.md, plan/harness/LEARNINGS.md. Milestone hiện tại là ko-vi trên nhánh phase-4/ko-vi. Hết milestone này sang ngay milestone kế, không dừng để hỏi "làm tiếp không".

CÁCH LÀM: theo đúng vòng lặp trong LOOP.md: dựng, chạy gate, cho agent refuter hoặc native-reviewer mắt mới phản biện, ship, ghi lại, rồi dream. Việc tách được thì dùng workflow hoặc subagent chạy song song. Commit và push thường xuyên vì máy cloud có thể bị thu hồi.

TRÍ TƯỞNG TƯỢNG: sau mỗi milestone chạy skill dream. Nghĩ thật xa, những thứ chưa app học ngoại ngữ nào làm, nhất là những thứ chỉ app cho người Việt, 9 ngôn ngữ, không cần mạng mới làm được. Rồi tự tay giết ý tưởng yếu bằng bằng chứng, dựng thử ý tưởng sống sót. Chất lượng hơn tốc độ; thời gian không phải giới hạn.

RESEARCH: khi có công cụ Undermind, chạy các lượt còn chờ trong plan/research/QUEUE.md bằng skill research, mỗi đợt tối đa 3. Hết lượt miễn phí thì làm việc khác rồi quay lại. Đọc tóm tắt gốc của bài báo trước khi dựa vào nó.

ANH CHO PHÉP, trong repo này: tạo và push nhánh, mở PR, chạy lại hoặc kích hoạt các GitHub Actions workflow có trong repo, thêm workflow dữ liệu mà prompt yêu cầu, và merge PR vào main khi MỌI check xanh (qua scripts/cloud/pr.sh merge). Không cần hỏi lại từng lần.

KHÔNG ĐƯỢC: push thẳng main; nới gate, test hay ngân sách để cho xanh; tiêu tiền, tạo tài khoản, dùng khoá; thêm loại giấy phép mới; nộp store; nói "đã được người bản ngữ duyệt"; hứa với người học điều bằng chứng không cho phép. Gặp việc chỉ anh làm được thì ghi vào plan/OWNER-FINAL-CHECKLIST.md kèm đề xuất rồi làm việc khác.

BÁO CÁO: tiếng Việt, ngắn, ở đầu plan/STATUS.md sau mỗi milestone.

XONG KHI: `bun scripts/cloud/state.ts brief` in ra 0 to do và milestone nào cũng "done", hoặc "blocked" vì việc chỉ chủ dự án làm được, có lý do; mọi PR đã merge; `scripts/cloud/pr.sh brief` cho thấy CI và Device acceptance trên main đều success; release/V1_ACCEPTANCE.md có kết quả từng mục. Hãy in các kết quả đó ra trong tin nhắn cuối. Một phần xong chưa phải là xong.
```
