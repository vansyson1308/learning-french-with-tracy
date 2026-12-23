# OWNER FINAL CHECKLIST — việc chỉ anh làm được, làm MỘT LẦN ở cuối

Quyết định của chủ dự án (2026-10-27, `plan/prompts/00-MASTER-PROMPT-v2.md`): không test điện thoại giữa chừng, không dừng chờ.
Mọi việc chỉ người làm được gom vào file này. Claude **thêm mục mới vào đây, không bao giờ dừng chờ**.
Anh làm danh sách này một lần, khi bản **v1.0 candidate** đã sẵn sàng (Claude sẽ ghi rõ ở đầu `plan/STATUS.md`).

Ký hiệu: ☐ chưa làm · ☑ xong · (từ milestone nào)

**Bản v1.0 candidate đã sẵn sàng (23/12/2026). Nên làm theo thứ tự này:**
1. **Dựng và ký bản cài cho điện thoại.** Git Bash: `bash plan/scripts/build-phone-apk.sh`; rồi cmd: `plan\scripts\sign-apk-windows.cmd 6` (gõ mật khẩu keystore). File cài: `out\learning-french-with-tracy-v1.0.0-rc.6.apk`.
2. **Cài và dùng thử trên điện thoại**, 16 bước trong `release/V1_ACCEPTANCE.md`, khoảng 30 phút. Có LỖI nào thì gửi ảnh cho Claude trước khi làm tiếp.
3. **Chọn tên app (D-3, mục E).** Đề xuất: chọn trước lần tải lên Play đầu tiên, vì sau đó mã gói không đổi được nữa.
4. **Duyệt từng khoá (mục B).** Đề xuất: đánh ☑ `fr-vi` trước; các khoá khác để nhãn beta trong đợt thử kín cũng được.
5. **Đối chiếu hai định dạng đề thi (mục B):** QĐ 1481 bản có chữ ký và trang hướng dẫn TOPIK.
6. **Tài khoản Play, ký gói AAB, 12 người thử trong 14 ngày (mục A và F).**

- ☐ **Nghe 4 file mẫu giọng (5 phút) — giọng nào nghe khó chịu/sai thì ghi lại.** Tuỳ chọn, không chặn việc gì. GitHub → Actions → "Voice sampler" → lượt mới nhất → tải artifact `voice-samplers`: `fr.mp3`, `de.mp3`, `pt.mp3`, `en.mp3` (mỗi file khoảng 2 phút: 10 từ, 6 câu, 2 hội thoại, tốc độ thường rồi chậm; file `.txt` cạnh nó ghi câu nào phát lúc nào). (QC 2026-11-03)

## 0. Giữ máy thức khi có run dài
- ☐ Phiên làm việc dừng khi PC ngủ hoặc app tắt, và các lịch tự kiểm tra không chạy nữa (run tiếng Pháp hỏng ngày 31/10 đã nằm yên khoảng 41 giờ). Trong lúc có run dài, anh đặt Windows "Sleep: Never" khi cắm điện và để app mở.

## A. Khoá ký và tài khoản (trước khi build bản v1.0 ký)
- ☐ **Giữ keystore an toàn**: `C:\keys\lft-upload.jks` + hai mật khẩu được sao lưu ngoại tuyến ở hai nơi (không ghi vào file văn bản thường). Đây là khoá đã ký RC3; mọi bản sau phải cùng khoá để cài đè được. (P0)
- ☐ **Gõ mật khẩu keystore một lần** khi Claude báo bản v1.0 candidate đã build: chạy `plan\scripts\sign-apk-windows.cmd 6`, gõ mật khẩu, báo "XONG".
- ☐ **Đẩy tag** sau khi ký và CI xanh (phiên làm việc không đẩy tag được): `git tag -a v1.0.0 <commit> -m "v1.0.0"` rồi `git push origin v1.0.0`. Các tag RC cũ (rc.3, rc.4) không cần nữa. (P0, P3f)
- ☐ **Tài khoản Google Play Console** (cá nhân) và chương trình closed test (12 tester × 14 ngày) — làm sớm theo D-16, các bước ở mục F. (P6, D-16)
- ☐ (Tuỳ chọn, sau v1.0) Apple Developer Program + EAS project nếu muốn bản iOS. (RC2)

## B. Duyệt nội dung (D-10, 2026-10-29: không thuê người duyệt bản ngữ — AI mô phỏng người bản ngữ duyệt, anh chấp nhận từng khoá)
Mỗi khoá có `content/<ngôn ngữ>/REVIEW-AI.md`: số dòng đã duyệt, lỗi theo mức P0/P1/P2, mẫu audit độc lập 10 % và tỉ lệ lỗi, danh sách **chưa chắc**. Khi anh đánh dấu ☑ một dòng chấp nhận dưới đây (giữ nguyên mã `ai-review:<khoá>`), Claude ghi `review: { kind: "ai-simulated", … }` vào profile của khoá đó. Nhãn "Bản beta" khi ấy đổi thành ghi chú trung thực "Nội dung được AI kiểm duyệt kỹ, chưa qua giáo viên bản ngữ…". Gate biên dịch chỉ nhận `ai-simulated` khi dòng tương ứng đã được đánh ☑.
- ☐ **Chấp nhận duyệt AI** `ai-review:fr-vi` — đọc `content/fr/REVIEW-AI.md` (phần tiếng Pháp giữ nguyên bản fr-en).
- ☐ **Chấp nhận duyệt AI** `ai-review:es-vi` — đọc `content/es/REVIEW-AI.md`.
- ☐ **Chấp nhận duyệt AI** `ai-review:de-vi` — đọc `content/de/REVIEW-AI.md` (sau PR ai-review cho de-vi).
- ☐ **Chấp nhận duyệt AI** `ai-review:it-vi` — đọc `content/it/REVIEW-AI.md`.
- ☐ **Chấp nhận duyệt AI** `ai-review:en-vi` — đọc `content/en/REVIEW-AI.md` (audit độc lập 1,2 % P0+P1; 7 mục chưa chắc ở phần "Chưa chắc" của file đó).
- ☐ **Chấp nhận duyệt AI** `ai-review:ja-vi` — đọc `content/ja/REVIEW-AI.md` (audit độc lập 0,74 % P0+P1, riêng đáp án 2,54 % rồi đã sửa theo dạng lỗi; 1 mục chưa chắc ở phần "Chưa chắc" của file đó). Profile `ja-vi` vẫn `betaUntilReviewed` cho đến khi anh đánh ☑ dòng này.
- ☐ **Chấp nhận duyệt AI** `ai-review:zh-vi` — đọc `content/zh/REVIEW-AI.md` (đã xong cả lượt đáp án thứ hai trên toàn bộ khoá lẫn audit độc lập. Audit đạt: P0+P1 là 0,24 %, riêng đáp án 0,79 %. Lựa chọn 李师傅 nằm ở phần "Chưa chắc" của file đó). Profile `zh-vi` vẫn `betaUntilReviewed` cho đến khi anh đánh ☑ dòng này.
- ☐ **Chấp nhận duyệt AI** `ai-review:ko-vi` — đọc `content/ko/REVIEW-AI.md` (hai lượt đáp án trên toàn bộ khoá, audit độc lập đạt với 0,25 % P0+P1, và mọi bản sửa đều được đọc lại; giới hạn ở phần "Chưa chắc" của file đó). Profile `ko-vi` vẫn `betaUntilReviewed` cho đến khi anh đánh ☑ dòng này. Báo cáo: `plan/reports/P4e-ko-vi.md`.
- ☐ **Chấp nhận duyệt AI** `ai-review:pt-vi` — đọc `content/pt/REVIEW-AI.md` (tiếng Bồ Đào Nha Brazil. Audit độc lập: 1,7 % P0+P1 ở mục có chấm điểm, 0,7 % ở ngôn ngữ. Các bản sửa từng không đạt, đã làm lại và đọc lại hết: còn 1,8 % theo bản ghi, 3,1 % theo mục, rồi sửa tiếp nhưng chưa ai đọc lại lần cuối). Profile `pt-vi` vẫn `betaUntilReviewed` cho đến khi anh đánh ☑ dòng này.
  - ☐ (zh-vi, tuỳ chọn) Nghe 10 clip nghe ngắn của zh-vi mà ASR đánh dấu (`content/reports/zh/audio-quality.json` → `review`, lớp reception: 水, 猫, 鱼, 我在喝茶, 两斤十块…). Phần lớn chỉ là ASR chép nhầm sang từ đồng âm. Báo cáo: `plan/reports/P4d-zh-vi.md`.
- ☐ **Mục chưa chắc** (không chặn việc gì): xem phần "Chưa chắc" trong từng `REVIEW-AI.md` và quyết định giữ hay sửa; báo Claude.
- ☐ **Anh tự kiểm tra (tuỳ chọn)**: anh đọc tiếng Việt bản ngữ, tiếng Pháp trình độ đại học, tiếng Anh C1 — có thể đọc lướt `content/fr/REVIEW-vi.md` (tiếng Việt của fr-vi), mọi văn bản tiếng Việt trong `REVIEW-TIER1-vi.md` của es/de/it, và phần tiếng Anh của en-vi khi có.
- ☐ **đối chiếu QĐ 1481 bản có chữ ký** (en-vi, QC 2026-11-01): phiên làm việc chưa mở được bản chính thức. Bản của Đề án Ngoại ngữ Quốc gia ở `https://ngoainguquocgia.moet.gov.vn/Portals/Legals/636638900335548835-QD%201481%20DD%20bac%202%20nguoi%20lon%20(10.5.2016).pdf` trả lỗi 502 ngày 2/11/2026 (chứng chỉ của máy chủ đã hết hạn), và chưa biết có phải bản quét có chữ ký không. Đối chiếu với bảng trong `content/en/exam/FORMAT-SOURCES.md`: Nghe khoảng 25 phút gồm 5 phút chuyển đáp án, 5 phần, 25 câu (15 trắc nghiệm, 10 điền từ); Đọc 40 phút, 4 phần, 30 câu (15 trắc nghiệm, 8 ghép, 7 trả lời), 700–750 từ; Viết 35 phút, 3 phần; Nói 10 phút gồm 2 phút chuẩn bị, 4 phần; mỗi kỹ năng 0–25; đạt khi có đủ 4 kỹ năng và tổng từ 6,5/10; người ký Nguyễn Vinh Hiển. Khớp thì báo Claude đặt `checkedAgainstOfficialGuide: true`; khác thì báo chỗ khác.
- ☐ **Đối chiếu số câu JLPT N5** (ja-vi, P4c phiên 5): thời gian (20/40/30 phút), các dạng câu hỏi, số lựa chọn và điểm sàn (38/120, 19/60, tổng 80/180) đã được đọc trên jlpt.jp ngày 3/11/2026 (`content/ja/exam/FORMAT-SOURCES.md`). Trang chính thức **không** nêu số câu của từng dạng: khoá học chọn 7/5/6/3 (chữ và từ vựng), 9/4/4/2/2/1 (ngữ pháp và đọc), 7/6/5/6 (nghe). Nếu anh có 公式問題集 bản mới, đối chiếu và báo Claude chỗ khác; cũng xem lại trang `https://www.jlpt.jp/guideline/testsections.html` trước khi phát hành vì giờ thi có thể đổi.
- ☐ **Đối chiếu thang điểm HSK 3.0** (zh-vi, P4d phiên 4): cấu trúc HSK 1 (Nghe 20 câu ~12 phút, Đọc 20 câu 20 phút) và HSK 2 (Nghe 25 câu ~17 phút, Đọc 25 câu 25 phút, Viết chữ Hán 10 câu 10 phút) đã được đọc trong đề mẫu chính thức HSK 3.0 (gói "Sample Questions" trên chinesetest.cn) ngày 4/11/2026; HSK 3.0 thi từ 13/12/2026 (`content/zh/exam/FORMAT-SOURCES.md`). Tài liệu đã đọc **không** nêu thang điểm, điểm đạt và số lần nghe của HSK 3.0: khoá học tạm dùng 100 điểm mỗi phần, ngưỡng tham khảo 60 % (120/200, 180/300, theo quy định HSK hiện hành) và nghe hai lần. Trước khi phát hành, xem lại chinesetest.cn (trang HSK, thông báo, đề mẫu mới); có quy định chính thức thì báo Claude sửa `passRule` và lời mô tả.
- ☐ **Mở trang hướng dẫn thi TOPIK** (ko-vi): `https://www.topik.go.kr/TWGUIDE/TWGUIDE0010.do` chỉ hiện trong trình duyệt thật, máy cloud không đọc được. Đối chiếu với `content/ko/exam/FORMAT-SOURCES.md`: TOPIK I bản giấy, Nghe 30 câu 40 phút, Đọc 40 câu 60 phút, 1급 từ 80, 2급 từ 140 trên 200. Xem thêm điểm mỗi câu và số lần nghe (khoá học tự chọn 2 lần). Khớp thì báo Claude đặt `checkedAgainstOfficialGuide: true`. Đề xuất: làm trước khi phát hành, không chặn việc gì.
- ☐ **Nghe thử khoá tiếng Hàn trên một điện thoại có giọng Hàn** (ko-vi không có audio đóng gói): các câu có số viết bằng chữ số trước 번 / 호선 ("3번", "2호선", "10번 출구") và số điện thoại. Mỗi giọng đọc của máy có thể đọc khác nhau. Sai thì báo Claude, sẽ đổi sang viết bằng chữ Hàn (삼 번, 이 호선).
- ☐ Mỗi khoá mới (it, pt, ja, zh, ko, en) có bước duyệt AI tích hợp sẵn trong P3d; Claude thêm dòng `ai-review:<khoá>` vào đây khi khoá đó xong.
- ☐ Nếu anh chấp nhận phát hành v1.0 khi một khoá **vẫn còn nhãn beta** (chưa đánh ☑ dòng chấp nhận), ghi rõ ở đây khoá nào.

### B2. Giọng đọc (QC 2026-11-05 §2; D-11 giữ nguyên: không dùng giọng có nguồn gốc không rõ)
- ☐ **Duyệt dùng Google Cloud TTS cho tiếng Hàn (và pt-PT nếu cần) — chi phí vài USD, cần tạo API key.** Đã chuẩn bị sẵn và đang TẮT: `scripts/lib/tts/google-cloud.ts`, mục `google-cloud-tts` trong `content/audio/engines.json` (`enabled: false`), nguồn `google-cloud-tts` ở danh sách `pendingApproval` của `content/sources/registry.json` (loại giấy phép `commercial-tts-output`, chưa nằm trong allowlist nên không lượt nào dùng được). Điều khoản (đọc ngày 5/11/2026, `https://docs.cloud.google.com/text-to-speech/docs/basics`): được dùng file âm thanh tạo ra "to power your applications", theo Điều khoản Google Cloud. Giọng: `ko-KR-Neural2-A` (nữ) và `ko-KR-Neural2-C` (nam). Khi anh đánh ☑: (1) báo Claude thêm `commercial-tts-output` vào allowlist; (2) anh tạo API key trong Google Cloud Console (bật Cloud Text-to-Speech API, giới hạn key chỉ cho API này) và lưu thành secret `GOOGLE_CLOUD_TTS_API_KEY` của repo trên GitHub (Settings → Secrets and variables → Actions). Không bao giờ gửi key qua chat hay ghi vào file. (P4e)
- ☐ (Tuỳ chọn, không chặn việc gì) Giọng pt-PT thứ hai (D-12): nếu anh duyệt dòng trên, cùng đường Google Cloud TTS dùng được cho pt-PT; thư cho logus2k ở mục C vẫn là tuỳ chọn, không ai chờ thư trả lời.
- ☐ (Tuỳ chọn, không ai chờ việc này) **Hỏi giấy phép AISHELL-3** cho giọng người thật tiếng Trung ở phòng luyện tai: gửi email tới bd@aishelldata.com (trang của họ nói chỉ nhận email trường hoặc công ty, có thể từ chối Gmail). Bản nháp: "OpenSLR (openslr.org/93) lists AISHELL-3 under the Apache License 2.0. May we cut short clips from it and ship them, with attribution, in a language-learning app published in app stores, commercial use included?" Có thư đồng ý thì gửi Claude; chưa có thì tiếng Trung dùng giọng tổng hợp. (P5g)
- Ghi chú: trong lúc chờ, ko-vi dùng **giọng đọc của máy** (Android/iOS): câu nghe được chấm khi máy có giọng tiếng Hàn, nếu không thì hiện "chưa có giọng đọc trên máy" và được bỏ qua (không tính sai). Tự huấn luyện giọng trên dữ liệu CC BY 4.0 chỉ được ghi lại như một lựa chọn trong `release/AUDIO_PROVENANCE_FINAL.md`, không chi tiền GPU.

## C. Nguồn dữ liệu chỉ tải tay được (tuỳ chọn, không chặn công việc)
- ☐ Danh sách từ học tiếng Hàn NIKL 한국어 학습용 어휘 목록 (KOGL Type 1) — korean.go.kr từ chối tải tự động; đặt file vào `sources/ko/nikl-learner-list.tsv` hoặc gửi Claude. Không có thì neo từ vựng tiếng Hàn theo tần suất. (P3a)
- ☐ (Tuỳ chọn) Duyệt giấy phép CC BY-SA 2.0 KR của Urimalsaem (từ điển tiếng Hàn) — chưa nằm trong allowlist. (P4e)
- ☐ **Thư cần gửi dưới tên anh (tuỳ chọn):** logus2k (`kokoro_tts_eu_pt`, hỏi tên và giấy phép của corpus, cho giọng pt-PT thứ hai, D-12); caple@letras.ulisboa.pt (đề mẫu và số câu của ACESSO).
- ☐ (Tuỳ chọn) Nghe thử các bản canary giọng ja/zh/ko trong artifact của workflow audio trước khi sinh audio đầy đủ. (P3b)
- ☐ (Tuỳ chọn) **Câu nhận dạng giọng nói thật cho ja/zh/ko**: trên điện thoại, mỗi thứ tiếng đọc khoảng 20 câu ngắn vào ô nhập bằng giọng nói (bàn phím Google, đặt ngôn ngữ ja-JP / zh-CN / ko-KR) và chép lại **đúng chữ máy viết ra** — chỉ chữ, không ghi âm, không gửi audio — vào `src/lib/__fixtures__/speech/owner-recognizer-transcripts.json` (mỗi dòng: câu đã đọc, chữ máy nghe ra) hoặc gửi Claude; test chấm điểm nói sẽ chạy trên đó. (P4b)

### C1. Nghe thử các câu audio máy chấm "đáng ngờ" (QC 2026-10-29b §3.4)
Anh không cần biết ngôn ngữ đó: chỉ nghe xem âm thanh có bị **méo/rè** (vỡ tiếng, rè, nuốt chữ, lặp âm) hay không. Câu nào bị nhận dạng giọng nói (ASR) chấm lệch được sinh lại một lần; câu nào **vẫn bị chấm lệch sau lần sinh lại** được Claude chép vào đây (`bun scripts/audio.ts owner-checklist --lang <mã> --report <báo cáo>`), mỗi dòng có đường dẫn file. Nghe được thì đánh ☑; méo/rè thì ghi "LỖI" bên cạnh, Claude sẽ thay câu hoặc đổi giọng.

**Tiếng Pháp, tiếng Đức, tiếng Bồ Đào Nha (D-11, 02/11/2026):** toàn bộ audio đã sinh lại bằng giọng có nguồn gốc sạch (lượt fr 41333693701, de 41397563989, pt 41415900815). Không còn câu nào bị chấm lệch sau lần sinh lại, nên không có dòng nào cần anh nghe; các dòng tiếng Đức cũ đã bỏ vì file của chúng không còn.

- [ ] it: nghe xem có bị méo/rè không — `it-vi:Abito a Milano.` «Abito a Milano.» (`assets/audio/it/76f978a44bced7014f43.mp3`) — máy nghe thành «abitua Milan».
- [ ] it: nghe xem có bị méo/rè không — `it-vi:Ho due figli.` «Ho due figli.» (`assets/audio/it/1d531a0849995538fe2b.mp3`) — máy nghe thành «Oduo e fede».
- [ ] it: nghe xem có bị méo/rè không — `it-vi:Ho un libro.` «Ho un libro.» (`assets/audio/it/52d4d23da276c8f1b19e.mp3`) — máy nghe thành «Own Libref».
- [ ] it: nghe xem có bị méo/rè không — `it-vi:Anna è arrivata ieri.` «Anna è arrivata ieri.» (`assets/audio/it/1845a8ff71e195bb1167.mp3`) — máy nghe thành «Anna è arrivata agli seri».
- [ ] it: nghe xem có bị méo/rè không — `it.story.la_nave_di_nonno#24` «Sì, nonno. Grazie!» (`assets/audio/it-reception/831890f15630b93d15e4.mp3`) — máy nghe thành «Sino no, grazie».
- [ ] it: nghe xem có bị méo/rè không — `it.clip.ix_cp_festa_1` «Bene! Hai una domanda?» (`assets/audio/it-reception/96fcfd091a95e4fcb647.mp3`) — máy nghe thành «Venezia una domanda».

### C2. Tiếng Pháp: nói "xin nhắc lại" trong hội thoại
- ☐ Bảy khoá kia đã coi câu "xin nói lại", "nói chậm thôi", "tôi không hiểu" (nói bằng ngôn ngữ đang học) là nhờ giúp, giống nút **Nghe lại**: không chấm, không mất lượt đầu. Khoá tiếng Pháp chưa đổi vì quy tắc giữ tiếng Pháp nguyên vẹn. Đề xuất: áp dụng luôn, vì `content/fr/interaction/RESEARCH.md` §29 đã nói nhờ nhắc lại là một phần của kỹ năng A1. Đánh ☑ để Claude làm (một danh sách câu và một lượt đọc duyệt).

### C3. Đề xuất: trang "Câu khẩn cấp" (từ lần dream 22/12/2026)
- ☐ **Anh quyết: có thêm vào v1.1 không.** Kiểm tra ba khoá đức, hàn, nhật: không khoá nào dạy "tôi bị dị ứng với …", và khoá tiếng Đức chưa có câu gọi cấp cứu hay "tôi bị lạc". Đề xuất: mỗi khoá một trang khoảng 12 câu có âm thanh (dị ứng chọn từ danh sách có sẵn, cấp cứu, lạc đường, mất giấy tờ, xin gọi giúp công an), qua đúng quy trình duyệt như bài học. Không chặn bản v1.0.

### C4. Trợ giúp bằng AI (P5f): không chặn v1.0, app phát hành không có phần này
- ☐ **Anh quyết. Đề xuất: để tắt trong v1.0.** App đã tự giải thích lỗi, miễn phí và không cần mạng. Nếu sau này muốn bật thì làm hai việc dưới đây trước, rồi mới theo các bước ở `release/TUTOR.md`.
- ☐ **Trước khi bật: thoả thuận điều khoản với nhà cung cấp, và thêm cổng 18 tuổi.** App ghi 13+, người học dùng khoá riêng, nên chưa nhà cung cấp nào phù hợp. Gemini đã bỏ khỏi mã (chỉ cho người từ 18 tuổi). Anthropic ghi dịch vụ API "không dành cho người tiêu dùng" và có yêu cầu riêng cho app có trẻ vị thành niên. OpenAI đòi cha mẹ đồng ý với người dưới 18 tuổi. Cần hỏi họ và có câu trả lời bằng văn bản; đây là Claude đọc điều khoản, không phải tư vấn pháp lý.
- ☐ **Trước khi bật: chấm thử với AI thật.** Cần khoá API của anh, có tốn tiền (100 câu hỏi ngắn). Tự chạy trên máy anh, đừng gửi khoá vào chat: `TUTOR_KEY=… TUTOR_VENDOR=anthropic bun --preload ./src/lib/__tests__/setup.ts benchmark/tutor/run.ts` (hoặc `openai`). Rồi báo Claude, Claude chấm lượt đầu theo `benchmark/tutor/RUBRIC.md`.

### C5. Tiếng Pháp: vốn từ mỏng nhất
- ☐ Khoá tiếng Pháp có đủ 108 bài nhưng chỉ dạy 126 từ có thẻ ôn, trong khi tám khoá kia có hơn 600. Lý do: quy tắc giữ tiếng Pháp nguyên từng byte. Hệ quả: từ mới mỗi ngày hết sớm, và truyện hay bài tự nhập có nhiều từ app không tra được. **Đề xuất cho v1.1:** cho phép thêm (không sửa) khoảng 550 từ A1 tiếng Pháp theo đúng cách đã làm với tiếng Ý, giữ nguyên mọi mã `fr:w:*` đang có.

## D. Một lượt nghiệm thu duy nhất trên điện thoại (bản v1.0 candidate)
Thay cho mọi lượt test lẻ trước đây (gói P0 RC3, smoke P1d, kiểm chữ P2a, đi một vòng fr-vi P2b, đi một vòng es-vi P3e, checklist RC4 — RC4 đã gác lại, không test). Bản đi thử 16 bước (khoảng 30 phút) nằm ở cuối `release/V1_ACCEPTANCE.md`; các mục dưới đây là chi tiết thêm:
- ☐ **Cài đè lên RC3** (không gỡ): tiến độ RC3 (streak, XP, bài đã học, thẻ cần ôn, điểm bắt đầu) còn nguyên.
- ☐ Thời gian mở app; **chế độ máy bay** suốt lượt test (app phải chạy hoàn toàn ngoại tuyến).
- ☐ Giao diện tiếng Việt từ đầu đến cuối, không chữ bị cắt; chuyển qua English cũng ổn.
- ☐ Mỗi khoá: một bài học có âm thanh (cả chế độ nghe chậm), từ mới mỗi ngày, một truyện ngắn có chạm-để-tra-nghĩa.
- ☐ Nói: máy có bộ nhận dạng cho ngôn ngữ đó không? Nếu không, app phải hiện bảng "không khả dụng" + Bỏ qua, không lỗi.
- ☐ Một bài thi thử (một phần có giờ, phần nghe phát hai lần, một bài nói).
- ☐ Sao lưu: xuất → xoá dữ liệu app → nhập → mọi thứ trở lại.
- ☐ Dung lượng app trong Cài đặt → Ứng dụng.
- ☐ Mở một khoá tiếng Nhật/Hàn/Trung (gói cơ bản): phiên âm hiện dưới lựa chọn; Hồ sơ → "Hiện phiên âm" tắt được (P4a).
- ☐ Để ý app có tự thoát lúc mở không (L13 trong `release/KNOWN_LIMITATIONS.md`: chỉ thấy một lần trên emulator x86_64; điện thoại arm64 chưa ai thử). Các mục trên đã chạy tự động trên emulator API 34/30 (P3h, `plan/reports/P3h.md`), nên lượt này chỉ để xác nhận trên máy thật.
- ☐ Báo Claude kết quả (ĐẠT / LỖI + ảnh chụp). Lỗi P0/P1 → Claude sửa → candidate tiếp theo (cùng khoá).
- ☐ **Nhắc học theo giờ người học tự đặt (P5a): có làm không?** Hiện app không gửi thông báo nào. Muốn có, app cần thêm thư viện `expo-notifications` và quyền thông báo của Android, nên phải sửa phần khai báo quyền trên cửa hàng. Đề xuất: chưa làm trong v1.0; nếu tester đóng thử nghiệm hỏi thì làm ở bản sau, tắt sẵn, mỗi ngày tối đa một lần, chỉ theo giờ người học đặt.
- ☐ Xem lịch ôn trên điện thoại thật: Luyện tập (bảng 7 ngày), Hồ sơ → "Trí nhớ từ vựng", dòng "Vì sao hỏi lúc này" sau một câu trả lời; cỡ chữ lớn nhất không bị cắt (P5a).
- ☐ **Bài đọc của bạn (P5c)** trên điện thoại thật: Luyện tập → Đọc & nghe → "Đọc bài của riêng bạn". Dán một bài báo; mở một tệp `.srt` và một sách `.epub` (từ Tệp và từ Drive); chạm vài từ; học 3 từ; tự ghi nghĩa một từ app không có (bàn phím không được che ô nhập); nghe bằng giọng của máy; xóa bài. Bài dài mở có bị giật không? (P5c)
- ☐ **Nói theo (P5d)** trên điện thoại thật: học xong chương 1 của một khóa → Luyện tập → Nói theo. Nghe câu mẫu; chạm micrô (hộp hỏi quyền chỉ được hiện lúc này, và app phải ghi âm tiếp sau khi bạn cho phép); nói; nghe câu mẫu rồi đến giọng mình. Giọng mình có đủ to so với câu mẫu không? Có mất chữ đầu hay chữ cuối không? Thử lại khi từ chối quyền, khi có cuộc gọi đến lúc đang ghi, với tai nghe Bluetooth, khóa tiếng Hàn và tiếng Pháp từ chương 6 (giọng của máy). Đóng màn hình lúc đang ghi: chấm báo micrô của máy phải tắt ngay.
- Để anh biết: **chấm phát âm từng âm (P5d) đã đo và bị loại.** Trên 1.126 câu tiếng Anh của 209 người Trung Quốc, chỉ âm S và F đạt mức đúng ≥ 75 % một cách ổn định; phần lớn âm chỉ đúng 10–67 %. Vì vậy app chỉ cho luyện nói theo mẫu, không chấm. Muốn thử lại cần bộ thu âm người Việt có người chấm từng âm (`benchmark/pronunciation/README.md`).

## E. Thông tin cửa hàng (P6a)
- ☐ **Chọn tên app (D-3).** Tên hiện tại nói về tiếng Pháp trong khi app dạy chín thứ tiếng. Có tên mới thì báo Claude; phần đổi tên đã có script (`scripts/apply-identity.ts migrate`). Phải xong trước lần tải lên Play đầu tiên.
- ☐ Xác nhận email hỗ trợ (`release/support-contact.json` hiện là `duymank250997@gmail.com`, tạm thời) và tên nhà phát triển hiển thị trên cửa hàng.
- ☐ Duyệt nội dung trang cửa hàng tiếng Việt + tiếng Anh và ảnh chụp màn hình Claude chuẩn bị.

## F. Google Play closed test (D-16 — làm sớm, không chờ v1.0; chỉ closed test, không production)
Hướng dẫn chi tiết: `out\play-signing.md` (= `release/PLAY_SIGNING.md`); trang cửa hàng: `release/PLAY_STORE_LISTING.md` (câu trả lời trong Console) và `release/PLAY_STORE_LISTING_V1.md` (lời giới thiệu cho v1.0, chín khoá).
- ☐ Tạo tài khoản Play Console **cá nhân** tại play.google.com/console/signup, trả phí **25 USD** một lần (bật xác minh 2 bước cho tài khoản Google trước). (D-16)
- ☐ **Xác minh danh tính**: tải giấy tờ tuỳ thân, hồ sơ thanh toán cùng tên thật, chờ email xác nhận (có thể vài ngày). (D-16)
- ☐ **Tạo app**: tên "Learning French with Tracy" (hoặc tên mới nếu đã chốt D-3), App, Miễn phí; điền mục "Thiết lập ứng dụng" theo `release/PLAY_STORE_LISTING.md` (quảng cáo: Không; đối tượng 13+; An toàn dữ liệu: không thu thập; URL chính sách quyền riêng tư). (D-16)
- ☐ **Build AAB** từ `main` mới nhất khi CI xanh: Git Bash → `bash plan/scripts/build-play-aab.sh`. (D-16)
- ☐ **Ký AAB**: cmd → `plan\scripts\sign-aab-windows.cmd`, gõ mật khẩu keystore; script phải báo vân tay `D2:80:D1:DE…31:82`. (D-16)
- ☐ **Bật Play App Signing** ở lần tải đầu: giữ mặc định "Google tạo khoá ký ứng dụng"; khoá upload = `C:\keys\lft-upload.jks`. (D-16)
- ☐ **Tải AAB lên** Kiểm thử kín (track `v1-closed`), thêm danh sách email tester, bấm triển khai, chép đường liên kết tham gia. (D-16)
- ☐ **Mời tester**: 15 người (tối thiểu 12), gửi link + `docs/PLAY_TESTER_GUIDE_VI.md`; ghi biệt danh (không ghi email) vào `release/PLAY_CLOSED_TEST_TRACKER.md`. (D-16)
- ☐ **Giữ ≥ 12 tester trong 14 ngày liên tục**: mỗi ngày xem số tester trong Console, đánh dấu vào tracker, nhắc ngày 3/7/11. (D-16)
- ☐ **Sau mỗi lần merge một khoá**: Claude tăng versionCode (`bun run release:bump`) → anh build, ký, tải lên cùng track (không mất ngày đã tính). (D-16)
