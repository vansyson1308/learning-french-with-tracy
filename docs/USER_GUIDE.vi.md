# Hướng dẫn sử dụng

Mọi điều trong hướng dẫn này mô tả ứng dụng đúng như cách nó hoạt động ở bản phát hành hiện tại; mỗi mục được kiểm tra trên bản phát hành trước khi hướng dẫn được xem là hoàn chỉnh (xem hồ sơ kiểm chứng trong kho mã nguồn, `docs/USER_GUIDE_VALIDATION.md`). Đây là bản dịch trung thành của `docs/USER_GUIDE.md`; các nhãn trong ứng dụng ở đây là nhãn tiếng Việt (Hồ sơ → **Ngôn ngữ hiển thị**). Nội dung khóa học (nghĩa từ, câu hỏi, sổ tay) vẫn bằng tiếng Anh cho đến khi khóa tiếng Pháp dành cho người Việt ra mắt; những mục đánh dấu *(chưa kiểm chứng bằng tiếng Việt)* mới chỉ được kiểm tra với giao diện tiếng Anh trên điện thoại.

## 1. Ứng dụng này là gì

Learning French with Tracy là một khóa tiếng Pháp miễn phí. Ứng dụng chạy hoàn toàn trên điện thoại của bạn: một lộ trình học gồm sáu phần, một phiên học hằng ngày tự quyết định cần ôn gì, nghe, đọc, nói, viết và các hội thoại ngắn, các bài kiểm tra, bài kiểm tra điểm bắt đầu và bài kiểm tra A1 tổng kết. Không có tài khoản, không quảng cáo và không phân tích dữ liệu. Bảy khóa ngôn ngữ khác thừa hưởng từ mã nguồn mở gốc (Tây Ban Nha, Đức, Ý, Bồ Đào Nha, Nhật, Hàn, Trung) cũng có mặt ở dạng gốc, đơn giản hơn.

## 2. Cài đặt

- **iPhone:** từ App Store, hoặc qua lời mời TestFlight trong giai đoạn thử nghiệm. iOS 16.4 trở lên.
- **Android:** từ Google Play, hoặc qua liên kết thử nghiệm kín; có thể cài trực tiếp tệp `.apk` từ GitHub Releases trong giai đoạn thử nghiệm (Android sẽ cảnh báo “ứng dụng không xác định” với tệp không đến từ cửa hàng). Android 7.0 trở lên.

Ứng dụng cần khoảng 150 MB dung lượng và không cần quyền nào để cài. Các quyền duy nhất nó từng hỏi là micrô và nhận dạng giọng nói, và chỉ khi bạn bắt đầu một bài tập nói.

## 3. Lần mở đầu tiên

Màn hình đầu tiên hỏi bạn muốn học khóa nào. Tiếng Pháp là khóa mà ứng dụng được xây dựng xoay quanh và có hai bản: một bản giải thích bằng tiếng Việt (`fr-vi`) và một bản giải thích bằng tiếng Anh (`fr-en`) — cùng từ vựng, âm thanh, bài học và bài kiểm tra tiếng Pháp, chỉ khác ngôn ngữ giải thích; mỗi thẻ ghi rõ ("Giải thích bằng …"). Khi ứng dụng hiển thị tiếng Việt, bản tiếng Việt đứng đầu và được chọn sẵn; giữ nguyên (hoặc chạm vào khóa khác). Sau đó chọn **Mục tiêu XP mỗi ngày** — 10, 20, 30 hoặc 50 XP (một bài học được 15 XP, 20 nếu hoàn hảo) — rồi chạm **Học Tiếng Pháp** (nút ghi tên khóa bạn đã chọn). Bạn sẽ vào tab **Học**. Có thể đổi khóa sau tại Hồ sơ → Đang học → **Đổi**.

## 4. Chọn tiếng Pháp

Tiếng Pháp và tám khóa khác cho người Việt, gồm tiếng Tây Ban Nha (`es-vi`), tiếng Đức (`de-vi`), tiếng Ý (`it-vi`), tiếng Bồ Đào Nha (`pt-vi`), tiếng Nhật (`ja-vi`), tiếng Trung (`zh-vi`), tiếng Hàn (`ko-vi`) và tiếng Anh (`en-vi`), là các khóa có đầy đủ tính năng: phiên Hôm nay, nghe, nói, viết, hội thoại, bài kiểm tra, bài kiểm tra điểm bắt đầu và bài kiểm tra A1 tổng kết. Cả hai bản tiếng Pháp đều có đủ. Trí nhớ tiếng Pháp của bạn dùng chung cho hai bản: một từ bạn ôn ở bản này cũng chính là thẻ ghi nhớ ở bản kia, kết quả bài kiểm tra điểm bắt đầu và bài kiểm tra cũng được giữ chung — chỉ số bài đã hoàn thành và XP được tính riêng theo từng bản. Phần giải thích tiếng Việt của bản `fr-vi` đang chờ người bản ngữ duyệt (xem `release/KNOWN_LIMITATIONS.md`); phần tiếng Pháp, âm thanh và cách chấm giống hệt bản tiếng Anh. Các khóa khác có lộ trình học, luyện lại lỗi sai và ôn từ.

### Luyện thi DELF A1 (`fr-vi` và `fr-en`)

Thẻ **Luyện thi DELF A1** ở tab Luyện tập theo định dạng công khai của kỳ thi DELF A1 tout public (France Éducation international):
- Nghe (Compréhension de l'oral): khoảng 20 phút, 5 bài; mỗi bài nghe được phát hai lần;
- Đọc (Compréhension des écrits): 30 phút, 4 bài;
- Viết (Production écrite): 30 phút, gồm một phiếu mười ô và một tin nhắn ít nhất 40 từ;
- Nói (Production orale): khoảng 7 phút sau 10 phút chuẩn bị, 3 phần.

Thẻ này dùng giống thẻ DELE: **Luyện từng phần** hoặc **Thi thử có giờ** với hai đề song song. Mỗi phần 25 điểm. Định dạng thi cần ít nhất 50 trên 100 điểm và ít nhất 5 điểm ở mỗi phần. Kết quả hiện **mức sẵn sàng ước tính**.

Những điều nên biết:
- Kỳ thi có hai dạng đề đang dùng song song. Ứng dụng làm theo dạng mà mọi câu nghe và đọc đều là câu chọn đáp án.
- Câu hỏi hiện bằng tiếng Việt; trong kỳ thi thật, câu hỏi bằng tiếng Pháp.
- Khoá chỉ dạy 126 từ, nên đề có nhiều từ ngoài khoá. Nghĩa của chúng hiện ra sau khi bạn trả lời.
- Phiếu được chấm từng ô, mỗi ô 1 điểm. Với tin nhắn, ứng dụng chỉ tìm xem có đủ ý, lời chào, lời kết và độ dài không; nó không biết câu viết đúng hay sai. Tin nhắn dưới 20 từ được 0 điểm, như trong kỳ thi thật. Tin nhắn lạc đề gần như không có điểm.
- Ở phần Nói, ứng dụng đóng vai giám khảo và tìm những từ cần có trong câu trả lời. Điểm mỗi phần chia đều cho các lượt: lượt nào bạn trả lời được ngay lần đầu thì có điểm; nếu ứng dụng không hiểu bạn hai lần, giám khảo hỏi tiếp câu sau. Ứng dụng không chấm phát âm hay ngữ pháp. Phần 2 có bốn thẻ từ, kỳ thi thật có sáu.

Đây không phải điểm thi thật, không do France Éducation international cấp và không dự đoán kết quả. Mọi câu hỏi đều do khóa học tự soạn.

### Tiếng Tây Ban Nha cho người Việt (`es-vi`) và luyện thi DELE A1

Khóa `es-vi` dạy tiếng Tây Ban Nha chuẩn Tây Ban Nha đến trình độ A1 — các từ Mỹ Latinh thông dụng (boleto, jugo, carro…) luôn được chấp nhận và hiện thành ghi chú — với cùng cấu trúc sáu phần như tiếng Pháp; mọi lời giải thích, câu hỏi và phản hồi đều bằng tiếng Việt. Khóa cũ `es-en` (giải thích bằng tiếng Anh) vẫn còn trong **Khoá khác** ở màn hình chọn khóa để tiến độ cũ không mất, nhưng không còn hiện khi bắt đầu lần đầu. Trong lúc phần tiếng Việt của khóa còn đang được duyệt, tab Học hiện nhãn **Bản beta — nội dung đang được duyệt**; nhãn tự tắt khi bản duyệt được ký.

Thẻ **Luyện thi DELE A1** ở tab Luyện tập mở phần luyện thi theo định dạng công khai năm 2020 của kỳ thi DELE A1 (Instituto Cervantes): Đọc (45 phút, 4 bài), Nghe (25 phút, 4 bài), Viết (25 phút, một biểu mẫu và một đoạn ngắn) và Nói (khoảng 10 phút, 3 bài). Một số bài ghép nhiều câu hỏi với một danh sách văn bản hoặc đáp án đánh chữ (A–I), giống kỳ thi thật. Bạn có thể **Luyện từng phần** (không tính giờ, có đáp án sau mỗi câu) hoặc **Thi thử có giờ** với hai đề song song A và B — làm lại sẽ nhận đề còn lại. Hết giờ một phần thì phần đó kết thúc, câu chưa làm được tính là chưa trả lời. Kết quả hiện điểm từng phần, hai nhóm điểm (Đọc + Viết, Nghe + Nói), mỗi nhóm cần 30 trên 50 điểm, và **mức sẵn sàng ước tính**. Đây không phải điểm thi thật, không do Instituto Cervantes cấp và không dự đoán kết quả kỳ thi. Mọi câu hỏi đều do khóa học tự soạn. Nút **Luyện từ vựng của các câu này** mở một phiên ôn từ bình thường (có ghi vào trí nhớ) với các từ trong những câu bạn làm sai. Nếu thiết bị không ghi âm được, phần Nói được bỏ qua và kết quả chỉ ghi "chưa đủ dữ liệu để ước tính". Âm thanh của các bài nghe tiếng Tây Ban Nha sẽ có sau khi quy trình tạo âm thanh chạy xong; trước đó các câu nghe hiện nút bỏ qua khi thiếu âm thanh.

### Tiếng Đức cho người Việt (`de-vi`) và luyện thi Goethe A1

Khóa `de-vi` dạy tiếng Đức chuẩn (Đức) đến trình độ A1 với cùng cấu trúc sáu phần; các dạng của Áo và Thụy Sĩ chỉ hiện thành ghi chú. Mọi lời giải thích, câu hỏi và phản hồi đều bằng tiếng Việt. Danh từ luôn được dạy kèm mạo từ và số nhiều (der Tisch, die Tische). Khóa dạy rõ cách 1 (Nominativ) và cách 4 (Akkusativ); trước Phần 4, cách 3 (Dativ) chỉ xuất hiện trong các cụm cố định như *mit dem Bus*, *in der Schule*. Khóa cũ `de-en` vẫn còn trong **Khoá khác** để tiến độ cũ không mất, nhưng không còn hiện khi bắt đầu lần đầu. Trong lúc khóa còn đang được duyệt, tab Học hiện nhãn **Bản beta — nội dung đang được duyệt**.

Thẻ **Luyện thi Goethe A1** ở tab Luyện tập theo định dạng chính thức của kỳ thi Goethe-Zertifikat A1: Start Deutsch 1:
- Nghe (Hören): khoảng 20 phút, 3 phần, 15 câu;
- Đọc (Lesen): 25 phút, 3 phần, 15 câu;
- Viết (Schreiben): 20 phút, gồm một biểu mẫu và một tin nhắn ngắn;
- Nói (Sprechen): khoảng 15 phút, 3 phần.

Thẻ này dùng giống thẻ DELE: **Luyện từng phần** hoặc **Thi thử có giờ** với hai đề song song. Điểm từng phần được quy ra tổng 100 như kỳ thi thật; kỳ thi thật cần 60 điểm. Kết quả hiện **mức sẵn sàng ước tính**.

Có hai chỗ khác với kỳ thi thật:
- phần Nói thật là thi theo nhóm, còn ứng dụng chỉ mô phỏng một người với giám khảo;
- Phần 1 bỏ phần đánh vần và nhắc lại số.

Giống kỳ thi thật, Hören Phần 1 và Phần 3 cho nghe mỗi bài hai lần, Phần 2 chỉ một lần.

Đây không phải điểm thi thật, không do Goethe-Institut cấp và không dự đoán kết quả. Mọi câu hỏi đều do khóa học tự soạn.

### Tiếng Ý cho người Việt (`it-vi`) và luyện thi CILS A1

Khóa `it-vi` dạy tiếng Ý chuẩn đến trình độ A1 với cùng cấu trúc sáu phần. Mọi lời giải thích, câu hỏi và phản hồi đều bằng tiếng Việt. Danh từ được dạy kèm mạo từ và số nhiều (il libro, i libri); khóa luyện kỹ phần nối âm (elision), cách chọn *essere* hay *avere* và sự hợp giống số, tu và Lei, và phụ âm đôi (*sete / sette*). Khóa cũ `it-en` vẫn còn trong **Khoá khác** để tiến độ cũ không mất, nhưng không còn hiện khi bắt đầu lần đầu. Trong lúc khóa còn đang được duyệt, tab Học hiện nhãn **Bản beta — nội dung đang được duyệt**.

Thẻ **Luyện thi CILS A1** ở tab Luyện tập mô phỏng định dạng phần thi CILS A1 chuẩn của Đại học Ngoại ngữ Siena (Università per Stranieri di Siena). Phần Nói rút gọn thành các câu hỏi có hướng dẫn, ứng dụng đóng vai giám khảo. Đây không phải điểm thi thật, không do trường cấp và không dự đoán kết quả. Mọi câu hỏi đều do khóa học tự soạn.

### Tiếng Bồ Đào Nha, tiếng Nhật, tiếng Trung và tiếng Hàn cho người Việt

Các khóa `pt-vi`, `ja-vi`, `zh-vi` và `ko-vi` dạy đến trình độ A1 với cùng cấu trúc sáu phần, mọi lời giải thích đều bằng tiếng Việt. Mỗi khóa có đề luyện riêng ở tab Luyện tập: đề A1 tiếng Bồ Đào Nha Brazil phỏng theo cấu trúc ACESSO, JLPT N5, HSK 1 và HSK 2, TOPIK I. Mọi câu hỏi đều do khóa học tự soạn. Đây không phải đề thi chính thức và không dự đoán kết quả thi; thẻ của mỗi đề ghi rõ chỗ khác với đề thật. Các cấp JLPT, HSK và TOPIK không phải bậc của khung CEFR. Khóa tiếng Hàn chưa có âm thanh thu sẵn: máy đọc bằng giọng tiếng Hàn cài trên điện thoại, và nếu máy chưa có giọng đó thì các phần nghe được bỏ qua. Trong lúc khóa còn đang được duyệt, tab Học hiện nhãn **Bản beta — nội dung đang được duyệt**.

### Tiếng Anh cho người Việt (`en-vi`) và luyện đề bậc 2

Khóa `en-vi` dạy tiếng Anh Mỹ đến trình độ A1 với cùng cấu trúc sáu phần. Mọi lời giải thích, câu hỏi và phản hồi đều bằng tiếng Việt. Chính tả, phát âm và từ vựng theo kiểu Mỹ, giọng đọc cũng là giọng Mỹ, nhưng viết kiểu Anh không bị coi là sai: *colour*, *centre* và *a flat* (thay cho *an apartment*) đều được tính khi bạn gõ. Khóa luyện kỹ những chỗ người Việt hay thiếu: âm cuối, -s và -ed, mạo từ, do và does trong câu hỏi. Trong lúc khóa còn đang được duyệt, tab Học hiện nhãn **Bản beta — nội dung đang được duyệt**.

Thẻ **Luyện đề đánh giá năng lực tiếng Anh bậc 2** ở tab Luyện tập mô phỏng định dạng mà Quyết định 1481/QĐ-BGDĐT của Bộ Giáo dục và Đào tạo đặt ra cho bậc 2 (A2), dành cho người lớn: nghe, đọc, viết và nói. Định dạng này cao hơn những gì khóa A1 dạy, nên phần này chỉ để làm quen với dạng đề: học xong khóa chưa đủ cho định dạng này. Những từ ngoài A1 có nghĩa tiếng Việt khi bạn chạm vào. Đây không phải VSTEP, vì VSTEP dành cho bậc 3 đến bậc 5. Đây không phải điểm thi thật, không do Bộ cấp và không dự đoán kết quả. Mọi câu hỏi đều do khóa học tự soạn; quyết định không kèm đề mẫu nên các dạng câu hỏi trong từng phần do khóa học tự thiết kế.

## 5. Bài kiểm tra điểm bắt đầu (xếp lớp)

Nếu bạn từng học tiếng Pháp, tab Học hiển thị **Đã từng học Tiếng Pháp? Tìm điểm bắt đầu của bạn**. Bài kiểm tra ngắn (vài phút), thích ứng theo câu trả lời của bạn, và luôn có **Tôi không biết** ở mọi câu — cứ dùng; không bao giờ bị phạt hai lần. Cuối bài, bạn thấy vị trí trong khóa mà ứng dụng gợi ý, với **Bắt đầu từ đây** hoặc **Bắt đầu từ đầu**. Các bài trước điểm bắt đầu được đánh dấu *Đã được bỏ qua nhờ bài kiểm tra đầu vào. Ôn lại bất cứ lúc nào.* Bạn có thể làm lại hoặc đặt lại bài kiểm tra tại Hồ sơ → **Mục tiêu Tiếng Pháp của bạn**.

## 6. Học (lộ trình)

Tab Học hiển thị lộ trình: các phần, chương và nút bài học. Bài hiện tại là bài bạn có thể chạm; các bài trước có thể học lại; các bài sau đang khóa. Trình đọc màn hình đọc trạng thái của từng nút (*Đã hoàn thành. Luyện lại.*, *Đang khóa. Hãy hoàn thành các bài trước.*, *Đã được bỏ qua nhờ bài kiểm tra đầu vào. Ôn lại bất cứ lúc nào.*). Mỗi chương có một sổ tay (biểu tượng quyển sách, nhãn *Sổ tay <chương>*) giải thích ngữ pháp bằng lời dễ hiểu.

## 7. Các phần và chương

1. **Section 1: Beginner** — chương *Basics 1*, *Greetings*, *Food*, *Animals*, *Travel*.
2. **Section 2: Building blocks** — *Gender & Articles*, *High-Yield Verbs*, *Cognates & False Friends*, *Numbers 0–100*, *Connected French* (nối âm và lược âm).
3. **Section 3: Understand everyday French** — *Écoute !*, *Messages & panneaux*, *Annonces & consignes*, *Petits dialogues*, *Petites histoires* (nghe và đọc).
4. **Section 4: Speak your first French** — *Dis bonjour !*, *Je me présente*, *Les chiffres à voix haute*, *Décris-le !*.
5. **Section 5: Write everyday French** — *Écris qui tu es*, *Des phrases simples*, *Petits messages*, *Formulaires et messages*.
6. **Section 6: Talk with someone** — *Premiers échanges*, *Au café, au magasin*, *Trouver son chemin*, *Faire des projets* (hội thoại với giọng của bạn đồng hành).

Tên phần và chương là nội dung khóa học (tiếng Anh/Pháp) cho đến khi có khóa tiếng Pháp dành cho người Việt. Mỗi phần kết thúc bằng một **bài kiểm tra** (phần 6 dẫn tới bài kiểm tra A1 tổng kết).

## 8. Các dạng bài tập trong bài học

- **Chọn** nghĩa (chạm một trong bốn lựa chọn; nút loa phát tiếng Pháp).
- **Sắp xếp từ** thành câu từ ngân hàng từ.
- **Ghép** các cặp từ.
- **Gõ** bản dịch (dấu được chấp nhận có hoặc không có dấu phụ; lỗi gõ ở từ ngắn sẽ được đánh dấu).
- **Điền vào chỗ trống** trong câu.
- Riêng tiếng Pháp: **chọn mạo từ** (le/la/l'/les), **chia** động từ trong câu khuyết, bài **số đếm**, và thẻ khái niệm giải thích quy tắc trước khi bạn luyện.
- Bài nghe và đọc (phần 3), nói (phần 4), viết (phần 5) và hội thoại (phần 6) — mô tả bên dưới.

Chạm **Kiểm tra** để chấm câu trả lời, **Tiếp tục** để đi tiếp. Các đáp án trắc nghiệm xuất hiện theo thứ tự khác nhau mỗi lần bạn học bài (cùng thứ tự nếu mở lại trong cùng ngày), nên vị trí không bao giờ là gợi ý. Câu trả lời sai sẽ quay lại sau trong cùng bài cho đến khi bạn làm đúng. **Tôi không biết** chỉ xuất hiện trong bài kiểm tra điểm bắt đầu và ở các bước cần âm thanh hoặc micrô (**Bỏ qua bước này**); bài tập thông thường luôn phải trả lời. Cuối bài có phần tóm tắt: lượt ôn, từ mới, chuỗi ngày và XP.

## 9. Từ vựng

Luyện tập → **Mở từ vựng** (cũng ở đầu tab Học) mở trình duyệt từ vựng. Lọc theo **Tất cả / Đã học / Chưa học / Danh từ / Động từ / Cụm từ**, sắp xếp **Theo khóa học**, hoặc tìm bằng tiếng Pháp hay tiếng Anh. Mỗi từ hiển thị nghĩa, mạo từ và giống, cách phát âm, một câu ví dụ, và thanh độ nhớ.

## 10. Từ điển phong phú

Mỗi từ tiếng Pháp trong khóa có một mục: từ loại, giống, cách phát âm (từ cơ sở dữ liệu từ vựng Lexique), câu ví dụ kèm bản dịch, và các từ dễ nhầm cần phân biệt. Chạm một từ trong bài đọc để mở mục của nó.

## 11. Trí nhớ: ôn tập hoạt động thế nào

Ứng dụng lập lịch ôn bằng thuật toán ôn tập ngắt quãng (FSRS). Mỗi từ, âm và cụm từ bạn gặp có một thẻ nhớ; mỗi lần bạn trả lời, ngày ôn tiếp theo của thẻ dịch chuyển — sớm hơn khi bạn gặp khó, muộn hơn khi bạn đã nhớ. Bạn không bao giờ phải tự chấm; câu trả lời của bạn là bằng chứng. Thanh độ nhớ trên một từ cho biết khả năng bạn nhớ nó ngay lúc này.

**Xem lịch ôn.** Tab Luyện tập cho biết mỗi ngày trong bảy ngày tới có bao nhiêu từ đến hạn, và app ước tính ngay lúc này bạn nhớ khoảng bao nhiêu phần trăm số từ đã ôn. Nếu có nhiều từ đang chờ, app chia ra những ngày tới, mỗi ngày khoảng mười từ. Sau mỗi câu trả lời, dòng **Vì sao hỏi lúc này** cho biết lần ôn trước cách đây bao lâu, ước tính khả năng bạn còn nhớ, và khi nào từ trở lại. Trang chi tiết của từ cho biết lần ôn gần nhất và cùng ước tính đó. Hồ sơ → **Trí nhớ từ vựng** xếp các từ theo thời gian còn dễ nhớ lại: dưới 7 ngày, dưới 30, dưới 90 và lâu hơn. Các con số này là ước tính của lịch ôn, không nói lên trình độ của bạn.

**Lịch ôn theo trí nhớ của bạn.** Lịch mặc định được tính từ lịch sử ôn của rất nhiều người. Khi bạn có đủ 400 lượt ôn cách lượt trước ít nhất một ngày, nút Hồ sơ → **Chỉnh theo trí nhớ của tôi** tính một lịch từ chính lịch sử của bạn, ngay trên máy, trong khoảng hai giây. App chỉ dùng lịch đó nếu nó đoán đúng hơn rõ rệt so với lịch mặc định trên những lượt ôn gần nhất được để riêng ra kiểm tra, và lịch riêng không bao giờ lệch xa lịch mặc định. Các lượt ôn đã xếp vẫn giữ ngày. Nếu app giữ lịch mặc định, bạn có thể thử lại sau khi ôn thêm. **Dùng lại lịch mặc định** để bỏ lịch riêng: từ nào lịch mặc định hỏi sớm hơn thì được dời lên ngày sớm hơn đó. Mỗi ngôn ngữ có một lịch.

**Câu ví dụ khác.** Từ đang học vẫn đi với câu bạn đã học cùng nó. Khi app ước tính bạn nhớ được từ đó ba tuần trở lên, phần giải thích sau câu trả lời sẽ đổi sang câu khác lấy từ truyện, và chỉ lấy câu mà bạn đã biết mọi từ khác có trong danh sách từ của khoá. Tên riêng và vài từ nhỏ ngoài danh sách vẫn có thể xuất hiện.

**Hai từ hay nhầm.** Nếu bạn hai lần chọn cùng một từ sai và hai từ viết gần giống nhau (tiếng Đức *Wein* và *Bein*), phiên Hôm nay có thêm một câu đặt hai từ cạnh nhau. Đây là câu luyện tập, không đổi ngày ôn.

## 12. Hôm nay

Tab **Hôm nay** xây một phiên từ những gì trí nhớ của bạn cần: các lượt ôn đến hạn trước (dễ quên nhất trước), rồi nội dung mới từ chương hiện tại, rồi luyện tập hỗn hợp, rồi một màn ghép từ ngắn để kết thúc. Chọn **Độ dài phiên học** — 5, 10 hoặc 15 phút — và chạm **Bắt đầu phiên hôm nay**. Trên thiết bị ghi âm được, công tắc **Lúc này không nói được** xuất hiện phía trên nút: bật lên thì các lượt ôn nói được để ngoài phiên đó và vẫn đến hạn.

**Khi quay lại sau một thời gian nghỉ.** Nếu bạn nghỉ hơn ba ngày và có từ năm từ đang chờ, tab Hôm nay mở đầu bằng một phiên nhỏ (độ dài 5 phút): khoảng năm phút, hỏi trước những từ có lẽ bạn vẫn còn nhớ, không có từ mới. Các từ còn lại được chia ra những ngày tới. Trong một tuần, app không đếm số từ đã chờ.

Với tiếng Pháp, `es-vi`, `de-vi`, `it-vi`, `pt-vi`, `ja-vi`, `zh-vi`, `ko-vi` và `en-vi`, phiên Hôm nay còn thêm **từ mới mỗi ngày** từ danh sách từ của khóa — chỉ lấy từ những chương bạn đã học tới, theo thứ tự khóa dạy. Chọn số từ ở Hồ sơ → Đang học → **Từ mới mỗi ngày** (0–15, mặc định 5; chọn 0 để tắt).

**Tiếng Bồ Đào Nha nào?** Khoá tiếng Bồ Đào Nha cho người Việt dạy tiếng Bồ Đào Nha của Brazil, cả chữ lẫn âm thanh. Từ dùng ở Bồ Đào Nha hiện trong ghi chú và vẫn được tính đúng khi bạn gõ. Đề luyện A1 của khoá mượn cấu trúc của ACESSO, nhưng kỳ thi ACESSO dùng tiếng Bồ Đào Nha châu Âu: nếu định thi, bạn hãy luyện nghe thêm giọng Bồ Đào Nha.

**Đoán trước khi học từ mới.** Trong các khoá cho người Việt, có từ mới giống một từ bạn đã biết: qua Hán-Việt ở tiếng Hàn, tiếng Nhật và tiếng Trung, hoặc qua tiếng Anh ở tiếng Đức, Tây Ban Nha, Ý, Pháp và Bồ Đào Nha. Trước khi dạy từ đó, tab Hôm nay có thể cho bạn xem từ trong một câu và hỏi bạn đoán nghĩa. Sau đó thẻ cho biết hai từ cùng nghĩa, chỉ gần nghĩa, hay là bẫy. Lần đoán này không tính điểm và không được ghi nhớ; từ vẫn được dạy như thường. Chọn **Chưa biết** cũng không sao.

**Khi học thêm ngôn ngữ thứ hai.** Từ bạn đã nhớ ở khoá cũ có thể giúp khoá mới. Nếu khoá mới có từ sáu từ trở lên trông giống và cùng nghĩa với từ bạn đã nhớ, tab Hôm nay hiện **từ bạn gần như đã biết**: bạn xem danh sách rồi thử tối đa sáu từ. Từ nào trả lời đúng ngay được tính là đã biết và sẽ được ôn; các từ còn lại sẽ được dạy như từ mới. Nếu ngôn ngữ kia có từ đến hạn, tab Hôm nay còn gợi ý **Giữ ấm**: ôn tối đa năm từ, bỏ qua từ nào trùng nghĩa với từ mới hôm nay. Tắt ở Hồ sơ → **Giữ ấm ngôn ngữ kia**. Nếu bạn đóng app giữa lúc ôn, lần sau app mở ở khoá kia; hãy đổi lại ở phần chọn khoá.

**Từ đã tra trong truyện.** Nếu trong truyện bạn tra một từ vốn đã nhớ lâu, từ ngày hôm sau phiên Hôm nay hỏi từ đó trước, nhiều nhất ba từ như vậy. Tra nghĩa không bị tính là sai.

**Thử nghiệm của bạn.** Trong Hồ sơ, bạn có thể so hai cách học trên chính các từ của mình: đoán trước khi học, ôn từ ngay trong truyện, hoặc gặp từ trong câu mới. App chỉ mời những so sánh mà khoá có đủ từ. Khi bạn bấm bắt đầu, app chia ngẫu nhiên các từ thành hai nhóm; mỗi nhóm học một cách, và cả hai cách đều tốt. Một từ chỉ được tính khi bạn trả lời lại nó sau ít nhất 7 ngày, nên thường cần vài tháng, dài nhất là một năm. App chỉ thấy được chênh lệch lớn, nên nhiều khi không kết luận được gì. Kết quả nằm trên máy; nếu bạn chia sẻ, tệp chỉ có số lượng. Bạn có thể dừng bất cứ lúc nào.

## 13. Ôn tập

Luyện tập → **Ôn từ vựng**, **Ôn nghe** và **Ôn nói** mỗi mục mở một phiên ôn cho kỹ năng đó. Trong phiên ôn, bạn có thể chạm **Hoàn tác lượt ôn này** ngay sau khi trả lời nếu lỡ chạm nhầm. Các lượt ôn nói bị bỏ qua vẫn đến hạn.

**Lỗi thường gặp của bạn.** Khi một câu trả lời sai phạm một trong các quy tắc ngữ pháp mà app nhận ra, app cho xem quy tắc đó. Nếu quy tắc nói về một câu đúng khác, gần với câu của bạn hơn đáp án đang hiện, app cho xem cả câu đó. Nếu lỗi do quen nói kiểu tiếng Việt, app đặt cách nói tiếng Việt cạnh cách nói của ngôn ngữ kia. Sau đó bạn tự làm lại câu ngay. Việc này không đổi kết quả của bạn. Khi bạn sai cùng một quy tắc ở hai câu khác nhau, quy tắc đó hiện ở Luyện tập → **Lỗi thường gặp của bạn**, và từ ngày hôm sau có thể ôn lần đầu. Mục Hôm nay đưa quy tắc mới vào từng cái một, nên khi có nhiều quy tắc, lượt ôn có thể đến muộn hơn vài ngày. Ở Luyện tập bạn đọc được từng quy tắc kèm ví dụ và bấm để luyện bất cứ lúc nào. Quy tắc mới được luyện riêng; khi có ba quy tắc đã ôn hai lần, chúng xen lẫn nhau. Như vậy khó hơn, vì bạn phải tự nhận ra câu nào cần quy tắc nào. App chỉ lưu bạn sai quy tắc nào và lúc nào, không lưu câu bạn viết.

## 14. Luyện nghe

Bài nghe phát một đoạn ghi âm (**Phát âm thanh**, rồi **Phát lại**). Chạm **Chậm** để nghe lại chậm hơn. Khi luyện tập bạn có thể nghe lại bao nhiêu lần tùy ý; trong bài kiểm tra có chấm điểm, số lượt nghe bị giới hạn và được hiển thị. Trả lời câu hỏi hiểu, rồi **Kiểm tra**.

**Phòng luyện tai.** Một số khoá có những âm rất dễ nghe lẫn. Khi app có đủ đoạn ghi âm cho các âm đó, mục Luyện tập có thẻ **Phòng luyện tai**; khoá chưa có thì không có thẻ này. Phần này cần nghe được tiếng, đeo tai nghe thì dễ nghe hơn. Với mỗi nhóm âm:

1. **Kiểm tra ngắn** 12 câu: bạn nghe một từ hoặc một câu rồi chọn cách viết khớp với âm vừa nghe. Nếu là câu, một thanh ngang chỉ chỗ cần chú ý; chỉ khi luyện, và sau khi bạn trả lời, app mới hiện câu đó. App không báo đúng hay sai. Nếu bạn đúng từ 85 % trở lên thì không cần luyện, và app nói rõ như vậy.
2. **Cách phân biệt các âm**: lưỡi và hơi ở đâu, so với những âm bạn đã biết.
3. **Kiểm tra trước khi luyện**, dài hơn, rồi đến các **buổi luyện** khoảng 60 câu, nhiều nhất 10 phút, mỗi ngày một buổi. Lúc đầu bạn nghe từng giọng một; khi đã quen, app trộn các giọng. Chọn sai thì app phát lại đoạn vừa nghe, một đoạn có âm kia, rồi đoạn vừa nghe lần nữa. Buổi dưới 20 câu không được tính.
4. Sau sáu buổi, bạn làm **lại đúng bài kiểm tra đó**, và thêm một lần nữa sau 30 ngày. App so sánh trước và sau, và nói thẳng khi chưa thấy tiến bộ hoặc khi chênh lệch có thể do may rủi. Lần cuối chỉ là thêm một con số để bạn tham khảo, không có nhận xét.

Trong bài kiểm tra trước và sau khi luyện, câu nào cũng có giọng mới hoặc từ mới, tức là không dùng khi luyện. Không phải lúc nào cũng có cả hai: nhiều câu dùng từ bạn đã luyện, nhưng do một giọng mới đọc. Kết quả cho biết bao nhiêu câu có giọng mới và bao nhiêu câu có từ mới. Bài kiểm tra ngắn lúc đầu thì dùng các đoạn của phần luyện. Nhãn **Giọng máy** nghĩa là đoạn đó không phải người thật đọc. Nghe tốt hơn chưa chắc đã phát âm tốt hơn. Phần này không làm thay đổi lịch ôn, điểm hay trình độ ước tính của bạn. Nếu bài kiểm tra cho thấy bạn còn nghe lẫn, mục Hôm nay có thể nhắc bạn, nhiều nhất mỗi tuần một lần.

## 15. Luyện nói

Bài nói có hai dạng: **nhắc lại theo mẫu** (bạn nghe một đoạn mẫu và nói lại) và **tự nói** (bạn nhận một tình huống và các dữ kiện, rồi tạo câu). Chạm **Ghi âm câu trả lời**, nói, chạm **Dừng ghi âm**. Ứng dụng hiển thị *Mình nghe được: …* với những gì bộ nhận dạng của thiết bị hiểu, và *Nghe đúng rồi — chạm Kiểm tra để tiếp tục!* hoặc *Chưa đúng lắm. Thử lại, hoặc kiểm tra những gì bạn có.* Bạn có thể **Phát lại bản ghi của tôi** trước khi quyết định. Bạn có hai lượt thử; sau đó đáp án mẫu được hiển thị.

### Nói theo

Luyện tập → **Nói theo** là chỗ nói lại câu theo mẫu, bao nhiêu lần tùy bạn. Phần này mở ra khi bạn học xong một hoặc hai chương, ở các khóa có lịch ôn; nếu bài kiểm tra điểm bắt đầu xếp bạn vào chương sau, phần này mở ngay hoặc sau khi học thêm chừng đó.

1. Chạm **Nghe câu mẫu**. Dòng chữ ngắn phía trên câu gợi ý nên để ý điều gì: nhịp, chỗ ngắt hay giọng lên xuống của cả câu.
2. Chạm nút micrô, nói câu đó, rồi chạm lần nữa để dừng. Ứng dụng phát câu mẫu rồi đến bản ghi của bạn. **Nghe lại cả hai** để so thêm lần nữa.
3. Nói lại, hoặc sang **Câu tiếp theo**. Bạn tự quyết.

Phần này không chấm điểm. Chúng tôi đã đo thử xem ứng dụng có chấm được từng âm không: nó sẽ sai quá thường xuyên, nên ứng dụng không chấm. Phần này không cho XP, không làm thay đổi lịch ôn hay ước tính trình độ của bạn.

Mỗi lượt có nhiều nhất tám câu bạn đã gặp: từ các chương đã học xong hoặc được xếp qua, và các truyện đã đọc hết. Ngày mai là một bộ câu khác. Ở khóa tiếng Hàn, câu mẫu do giọng của thiết bị đọc. Ở tiếng Pháp, giọng của thiết bị đọc các câu từ chương 6 trở đi, nếu máy có giọng tiếng Pháp ngoại tuyến; nếu không, bạn chỉ gặp các câu có sẵn âm thanh.

Ở đây không có nhận dạng giọng nói. Bản ghi chỉ ở trên thiết bị và bị xóa khi bạn nói lại, sang câu khác, đóng màn hình hoặc rời ứng dụng. Nếu bạn không cho dùng micrô, hoặc thiết bị không ghi âm được, bạn vẫn nghe câu mẫu và nói theo được, chỉ không nghe lại được giọng mình.

## 16. Quyền micrô

Bài nói đầu tiên xin quyền **micrô** và **nhận dạng giọng nói**; phần Nói theo chỉ xin quyền micrô, khi bạn chạm nút micrô lần đầu. Nếu bạn từ chối, bài tập hiển thị **Cho phép micrô**, hoặc **Mở Cài đặt** khi hệ thống không hỏi lại nữa; mọi bước nói đều có **Bỏ qua bước này**. *(chưa kiểm chứng bằng tiếng Việt)*

- iPhone: Cài đặt → Quyền riêng tư & Bảo mật → Micrô, và Cài đặt → Quyền riêng tư & Bảo mật → Nhận dạng giọng nói.
- Android: Cài đặt → Ứng dụng → Learning French with Tracy → Quyền → Micrô.

## 17. Hành vi nhận dạng giọng nói của thiết bị và mạng

Việc nhận dạng do dịch vụ hệ thống của thiết bị thực hiện, không phải ứng dụng. Trước lượt thử đầu tiên, ứng dụng kiểm tra xem thiết bị có gói tiếng Pháp ngoại tuyến hay không. Nếu không, bạn thấy thông báo: *Nhận dạng giọng nói do dịch vụ hệ thống của thiết bị cung cấp. Nếu không có gói Tiếng Pháp ngoại tuyến, dịch vụ này có thể dùng Internet để nhận dạng lời bạn nói. Bản thân ứng dụng không bao giờ tải lên hay lưu bản ghi âm của bạn — và bạn luôn có thể bỏ qua phần nói.* Chạm **Đã hiểu** để tiếp tục hoặc bỏ qua. Ứng dụng xóa bản ghi tạm của mỗi lượt thử khi bước kết thúc và không giữ bản ghi lời nói nào. *(chưa kiểm chứng bằng tiếng Việt)*

## 18. Luyện viết

Luyện tập → **Luyện viết** (và các bài phần 5) cho các bài viết có hướng dẫn: một yêu cầu ngắn cùng các dữ kiện cần dùng (ví dụ tên, thành phố, giờ). Gõ tiếng Pháp của bạn vào **Câu trả lời Tiếng Pháp của bạn** và chạm **Kiểm tra**. Nhận xét nêu chính xác điều còn thiếu (“Bạn đã nêu lời chào, nhưng chưa có giờ”) hoặc điều cần đổi; không bao giờ chấm ngữ pháp mà nó không kiểm tra được. Bài biểu mẫu có các ô được gắn nhãn (Prénom, Âge, Ville…) — chỉ viết dữ kiện vào từng ô. Bài viết tự do (*Viết tự do bằng Tiếng Pháp*) chấp nhận mọi câu tiếng Pháp về chủ đề đó.

## 19. Luyện hội thoại

Luyện tập → **Trò chuyện** bắt đầu một cuộc trao đổi nói ngắn với giọng của bạn đồng hành: chào hỏi, gọi món, hỏi đường, mua vé. Mỗi lượt của bạn được ghi âm như bài nói; bạn đồng hành đáp lại những gì bạn nói. Nếu bạn chưa hiểu, chạm **Nghe lại**, hoặc nói thẳng bằng ngôn ngữ đang học ("Can you say that again, please?"): đó là nhờ giúp, không phải câu trả lời, nên không mất gì. Riêng khoá tiếng Pháp tạm thời chỉ có nút. Nếu bạn đồng hành không hiểu, họ nói lại cách khác một lần; **Bỏ qua bước này** để đi tiếp. Bản ghi cuộc trao đổi ở lại trên màn hình để bạn đọc lại.

## 20. Đọc

Bài đọc (phần 3) là các thông báo, tin nhắn và văn bản ngắn. Chạm bất kỳ từ nào để xem nghĩa. Trả lời câu hỏi hiểu; trong bài kiểm tra, đoạn văn vẫn hiển thị khi bạn trả lời.

### Đọc & nghe (truyện phân cấp)

Tiếng Pháp, `es-vi`, `de-vi`, `it-vi`, `pt-vi`, `ja-vi`, `zh-vi`, `ko-vi` và `en-vi` có các truyện ngắn (150–400 từ) viết gần như hoàn toàn bằng những từ khóa học dạy. Mỗi khoá còn có 6 truyện siêu ngắn (50–100 từ) chỉ dùng từ của 3 unit đầu, dành cho những ngày đầu; các truyện này đọc bằng giọng của máy. Thẻ **Truyện hôm nay** chỉ gợi ý truyện có tối đa 10 từ mới với bạn; nếu chưa có truyện như vậy, thẻ cho biết bạn cần học thêm bao nhiêu từ. Mở truyện từ Luyện tập → **Đọc & nghe**, hoặc từ **Truyện hôm nay** ở thẻ Hôm nay. Danh sách đưa lên đầu truyện có **3–6 từ mới với bạn**, tính từ những từ bạn đã học; mỗi truyện ghi cấp (1–4) và số từ mới với bạn.

Trong màn hình đọc:
- **Nghe** phát truyện từng câu một và tô sáng câu đang đọc; nút loa ở một dòng phát từ câu đó.
- Truyện chưa có âm thanh đi kèm được đọc bằng giọng của chính điện thoại, có ghi **Giọng đọc của máy**. Giọng này chạy ngoại tuyến; chất lượng tùy điện thoại. Nếu điện thoại chưa có giọng đọc ngoại tuyến cho ngôn ngữ đó, bạn chỉ thấy văn bản, kèm một dòng gợi ý: cài giọng đọc ngoại tuyến của ngôn ngữ đó trong Cài đặt Android (*Đầu ra chuyển văn bản thành giọng nói*), rồi mở lại truyện. Ứng dụng không tự tải gì.
- **Chạm một từ** để xem nghĩa; các từ mới của truyện được gạch chân. **Học từ này** thêm bất kỳ từ nào khác vào phần kiểm tra từ ở cuối.
- **Chạm số thứ tự của câu** để xem bản dịch.
- **Mình đọc xong rồi** mở ba câu hỏi về truyện (chỉ có phản hồi, không chấm điểm và không lưu).
- **Kiểm tra từ mới** chạy một bài kiểm tra ngắn: mỗi từ mới được giới thiệu một lần rồi hỏi một lần. Bài kiểm tra này và các câu hỏi ngay trong truyện (xem dưới) cập nhật lịch ôn của bạn; đọc, nghe và tra nghĩa thì không bao giờ.

**Câu hỏi ngay trong truyện.** Nếu một từ trong truyện đến hạn ôn và có lẽ bạn còn nhớ, một thẻ nhỏ sau câu đó hỏi từ ấy nghĩa là gì. Câu trả lời được tính là một lần ôn từ đó. Bạn có thể bỏ qua thẻ và đọc tiếp; khi đó app không ghi gì. Giọng đọc dừng ở cuối câu đó, không bao giờ dừng giữa câu; chạm **Nghe tiếp** để nghe tiếp. Cứ tám câu có nhiều nhất một câu hỏi, cả truyện nhiều nhất năm; lần đầu đọc một truyện khó thì không có câu hỏi nào, và app không hỏi từ mà bạn vừa mở nghĩa. Từ đến hạn mà có lẽ bạn đã quên thì không bị hỏi: nghĩa của từ hiện ngay dưới câu, và từ vẫn đến hạn ôn. **Không hỏi trong truyện nữa** trên thẻ, hoặc Hồ sơ → **Hỏi từ trong truyện**, tắt cả hai.

Trong các truyện vừa sức, truyện dễ hơn được đưa lên trước; cùng độ khó thì truyện có nhiều từ đến hạn ôn hơn đứng trước. Truyện bạn đọc trong bảy ngày qua xếp sau các truyện khác.

### Bài đọc của bạn

Luyện tập → **Đọc & nghe** → **Đọc bài của riêng bạn** mở những bài do chính bạn đưa vào, trong mọi khóa có truyện. Bạn dán văn bản, hoặc mở tệp `.txt`, `.srt`, `.vtt` hay `.epub`. Sách hoặc văn bản rất dài được thêm từng chương hay từng phần. Sách có khóa bản quyền (DRM) thì không mở được.

- **Bạn biết bao nhiêu:** một dòng như *Bạn biết khoảng 82% số từ trong bài.* Con số này đếm những từ đã có trong lịch ôn của bạn, không tính số và các từ ngữ pháp nhỏ. Tên riêng và từ ngoài khóa có thể làm con số thấp hơn. Đây là ước tính cho bài này, không phải trình độ của bạn.
- **Chạm vào một từ** để xem nghĩa. Từ gạch chân là từ chưa học; từ nền xám là từ đang học. Nếu một dạng có thể thuộc về hai từ, bạn thấy cả hai. Đọc và chạm không bao giờ thêm từ vào lịch ôn.
- **App tìm từ theo mặt chữ nên có thể nhận nhầm.** Khi câu cho thấy có thể là từ khác (*la comida* là món ăn, không phải một dạng của *comer*), app báo là chưa chắc và bạn có thể tự ghi nghĩa.
- **Từ chưa học** liệt kê các từ bạn chưa biết, từ gặp nhiều nhất trong bài đứng trước. Chọn tối đa tám từ rồi chạm **Học**: mỗi từ được giới thiệu một lần, hỏi một lần, sau đó trở lại trong các lần ôn.
- **Từ app không có:** bạn tự ghi nghĩa rồi lưu. Các từ này được ôn ở **Bài đọc của bạn** → **Từ bạn tự thêm**. Chúng không tính vào số từ của khóa học hay phần ước lượng trình độ.
- **Nghe** dùng giọng đọc ngoại tuyến của điện thoại, như với truyện chưa có âm thanh đi kèm.
- **Trang sau** đánh dấu là đã đọc trang đó và giữ chỗ cho bạn. Biểu tượng thùng rác xóa một bài hoặc một từ; những từ của khóa học mà bạn đã học từ bài vẫn còn.

Bài đọc nằm trên thiết bị của bạn và có trong các bản sao lưu bạn tạo. Giới hạn: 50 bài, mỗi bài 200.000 ký tự, tệp tối đa 5 MB, sách tối đa 30 MB. Nếu tệp có vài ký tự bị hỏng, app báo cho bạn biết và hiện � ở chỗ đó. Nếu chữ hiện sai, hãy lưu lại tệp ở dạng UTF-8.

## 21. Bài kiểm tra

Mỗi phần kết thúc bằng một bài kiểm tra (tab Học, sau bài cuối; *Hoàn thành các bài của phần này để mở khóa*). Bài kiểm tra có chấm điểm: thứ tự đáp án xáo mỗi lần, đoạn nghe có số lượt giới hạn, và bài kiểm tra nói cần micrô (**Đã hiểu — bắt đầu kiểm tra** sau thông báo quyền). Kết quả cho biết mục tiêu nào bạn đã thể hiện; bạn có thể làm lại bài kiểm tra sau thời gian chờ hiển thị trên màn hình kết quả.

## 22. Bài kiểm tra A1 tổng kết

Sau phần 6, **bài kiểm tra A1** (Hồ sơ → Mục tiêu Tiếng Pháp của bạn → **Làm bài kiểm tra A1**) kết hợp các mục nghe, đọc, nói, viết và hội thoại. Bài này cần nhận dạng giọng nói; trên thiết bị hoặc nền tảng không có, màn hình tổng kết sẽ nói rõ trước khi bạn bắt đầu.

## 23. Ước tính A1 theo khung CEFR

Hồ sơ → **Mục tiêu Tiếng Pháp của bạn** hiển thị năm kỹ năng — nghe, đọc, nói, viết, hội thoại — với số mục tiêu bắt buộc bạn đã thể hiện trong các bài kiểm tra (ví dụ *Nghe 1/3*), và một dòng tổng: *Đã thể hiện ở cả năm kỹ năng* hoặc *Chưa hoàn tất*. Một mục tiêu chỉ được tính khi một bài kiểm tra có chấm điểm cho thấy; riêng bài tổng kết không bao giờ hoàn tất một kỹ năng.

## 24. Vì sao đây không phải chứng chỉ chính thức

Ước tính là những gì các bài kiểm tra của chính khóa này quan sát được. Đây không phải kỳ thi CEFR chính thức, không phải chứng chỉ và không được cơ quan nào công nhận; trình độ chính thức chỉ có được qua một kỳ thi được công nhận. Màn hình Mục tiêu nói điều này bằng lời của chính nó ở **Ước tính này là gì và không phải là gì**.

## 25. Màn hình Mục tiêu

Ngoài ước tính, màn hình Mục tiêu cho bạn **Tìm điểm bắt đầu của bạn** / **Làm lại bài kiểm tra**. Khi điểm bắt đầu của bạn ở sau đầu lộ trình, màn hình còn có **Đặt lại điểm bắt đầu** (kèm xác nhận: *Giữ nguyên* hoặc *Đặt lại*); nếu không, nó ghi *Bắt đầu từ đầu.* Đặt lại điểm bắt đầu không bao giờ xóa bài đã hoàn thành hay lịch sử ôn tập.

## 26. XP, chuỗi ngày và hoạt động

Hồ sơ hiển thị **Chuỗi ngày**, **XP khóa học**, **XP hôm nay**, **Cần xem lại**, **Bài đã học** và **Từ đã học**, cùng dải hoạt động bảy ngày. Một ngày được tính vào chuỗi khi bạn hoàn thành một bài học hoặc một phiên Hôm nay (theo ngày lịch địa phương). Mỗi tuần nghỉ hai ngày thì chuỗi vẫn giữ. Nghỉ lâu hơn thì **chuỗi đang nghỉ**: app vẫn ghi chuỗi gần nhất, và một chuỗi mới bắt đầu khi bạn học tiếp. App không gửi thông báo. Hồ sơ còn cho biết trong 30 ngày qua bạn học bao nhiêu ngày, và bạn đã thể hiện bao nhiêu mục tiêu trong các bài kiểm tra. Phiên luyện tập cho một lượng XP cố định nhỏ hơn và không bao giờ tính là bài đã hoàn thành.

## 27. Xuất bản sao lưu

Hồ sơ → Dữ liệu → **Xuất tiến độ** (*Lưu một tệp sao lưu toàn bộ dữ liệu.*) tạo một tệp sao lưu và mở bảng chia sẻ của hệ thống — lưu vào Tệp/Drive hoặc gửi cho chính bạn. Tệp chứa tiến độ của mọi khóa, gồm hai phần — cài đặt, điểm và kết quả kiểm tra của bạn, và các thẻ ôn tập ngắt quãng cùng lịch sử ôn; không chứa bản ghi âm, bản ghi lời nói hay định danh cá nhân. Lịch sử ôn chưa lưu của phiên bạn đang dở được ghi ra trước, nên tệp luôn đầy đủ. *(chưa kiểm chứng bằng tiếng Việt)*

## 28. Nhập / khôi phục bản sao lưu

Hồ sơ → Dữ liệu → **Nhập tiến độ** (*Khôi phục từ tệp sao lưu.*) → chọn tệp → xác nhận **Nhập**. Ứng dụng kiểm tra toàn bộ tệp trước khi chạm vào tiến độ hiện tại; nếu có gì sai, nó nói rõ lý do và tiến độ hiện tại không thay đổi. Bản sao lưu tạo bởi phiên bản ứng dụng mới hơn bị từ chối thay vì đoán. Bản sao lưu từ các phiên bản cũ (trước cơ sở dữ liệu cục bộ) nhập bình thường. Trước khi thay thế bất cứ điều gì, ứng dụng lưu một bản sao tiến độ hiện tại dưới tên `progress-before-import-<ngày>.json` trong thư mục tài liệu riêng của nó; nếu sau đó không xác minh được dữ liệu vừa nhập, tiến độ trước đó được tự động khôi phục và màn hình sẽ báo. *(chưa kiểm chứng bằng tiếng Việt)*

## 29. Dữ liệu và quyền riêng tư

Mọi thứ nằm trên thiết bị của bạn: một cơ sở dữ liệu cục bộ giữ thẻ và lịch sử ôn, một kho cài đặt giữ mọi thứ còn lại. Lần đầu một phiên bản có cơ sở dữ liệu cục bộ khởi động trên tiến độ cũ, nó chuyển lịch sử của bạn sang một lần và giữ bản sao tiến độ cũ là `progress-before-v4-<ngày>.json` trong thư mục tài liệu của ứng dụng. Ứng dụng không tự gửi yêu cầu mạng nào, không có tài khoản, không phân tích dữ liệu và không quảng cáo. Phần nói dùng bộ nhận dạng hệ thống của thiết bị (xem mục 17). Xóa ứng dụng sẽ xóa toàn bộ dữ liệu của nó. Chính sách đầy đủ ở Hồ sơ → **Quyền riêng tư** và trên trang web.

## 30. Trợ năng

Mọi điều khiển đều có nhãn và trạng thái cho trình đọc màn hình; câu trả lời đúng và sai được đánh dấu bằng ký hiệu và chữ, không chỉ bằng màu; cỡ chữ theo hệ thống (bài đọc tới 200%); chế độ tối theo hệ thống hoặc lựa chọn của bạn ở Hồ sơ → **Giao diện** (*Theo thiết bị / Sáng / Tối*). Các bước nói luôn có thể bỏ qua. Xem tuyên bố trợ năng trên trang web để biết trạng thái hiện tại theo từng tính năng.

Ngôn ngữ của chính ứng dụng — mọi màn hình, nút, gợi ý và thông báo — là tiếng Việt hoặc tiếng Anh: Hồ sơ → **Ngôn ngữ hiển thị** (*Theo thiết bị / Tiếng Việt / English*). *Theo thiết bị* dùng ngôn ngữ của điện thoại (tiếng Việt trên máy đặt tiếng Việt, còn lại là tiếng Anh). Nội dung khóa học (nghĩa từ, câu hỏi, sổ tay) giữ ngôn ngữ mà khóa được viết; khóa tiếng Pháp được chú nghĩa bằng tiếng Anh cho đến khi khóa tiếng Pháp dành cho người Việt ra mắt.

## 31. Dùng ngoại tuyến

Bài học, Hôm nay, từ vựng, đoạn nghe, đọc, viết và bài kiểm tra hoạt động mà không cần kết nối nào.

## 32. Những gì vẫn có thể cần mạng

- Nhận dạng giọng nói trên thiết bị không có gói tiếng Pháp ngoại tuyến (mục 17).
- Tải giọng đọc ngoại tuyến trong Cài đặt Android, nếu bạn muốn nghe các truyện chưa có âm thanh đi kèm (mục 20). Ứng dụng không bao giờ tự tải giọng này.
- Cài đặt và cập nhật ứng dụng từ cửa hàng.
- Mở các liên kết trang web (Quyền riêng tư, Hỗ trợ) từ màn hình Hồ sơ.

## 33. Khắc phục sự cố

- **Không có tiếng:** kiểm tra công tắc im lặng và âm lượng; đảm bảo âm thanh Bluetooth đi đúng nơi bạn muốn; chạm **Phát lại**.
- **Micrô không khả dụng:** cho phép micrô và nhận dạng giọng nói trong Cài đặt (mục 16); mở lại bài tập.
- **Nhận dạng giọng nói không khả dụng:** nền tảng không có bộ nhận dạng (ví dụ bản web). Dùng **Bỏ qua bước này**; các lượt ôn nói vẫn đến hạn.
- **Nhận dạng giọng nói cần Internet:** ứng dụng đã báo thiết bị của bạn không có gói tiếng Pháp ngoại tuyến. Hãy kết nối mạng, hoặc bỏ qua phần nói.
- **Nhận dạng sai:** nói chậm hơn và gần micrô hơn, ở nơi yên tĩnh; chỉ nói câu tiếng Pháp; xem *Mình nghe được: …* và thử lại.
- **Lúc này không nói được:** ở Hôm nay, chạm **Lúc này không nói được** trước khi bắt đầu; các lượt ôn nói được để lại sau.
- **Không có lượt ôn đến hạn:** học một bài mới trên lộ trình; Hôm nay sẽ có nội dung vào ngày mai.
- **Đặt lại điểm bắt đầu:** Hồ sơ → Mục tiêu Tiếng Pháp của bạn → Đặt lại điểm bắt đầu.
- **Nhập bản sao lưu thất bại:** dùng tệp do Xuất tiến độ tạo; không chỉnh sửa tệp; tệp bị cắt hoặc từ phiên bản mới hơn sẽ bị từ chối và không có gì thay đổi.
- **Chữ to hoặc lỗi bố cục:** mọi màn hình đều cuộn được; nếu một điều khiển không với tới ở cỡ chữ của bạn, hãy báo bằng mẫu trợ năng.
- **Cảnh báo cài ngoài cửa hàng trên Android:** bình thường với tệp không cài từ Google Play.
- **Câu hỏi về quyền riêng tư:** Hồ sơ → Quyền riêng tư, hoặc trang Hỗ trợ.

## 34. Đặt lại và hành vi xếp lớp

Đặt lại điểm bắt đầu chỉ xóa kết quả xếp lớp (các dấu “đã được bỏ qua” trên lộ trình); bài đã hoàn thành, XP, chuỗi ngày và thẻ ôn vẫn giữ. Để bắt đầu hoàn toàn mới, hãy xóa và cài lại ứng dụng (xuất bản sao lưu trước nếu bạn có thể muốn lấy lại).

## 35. Giấy phép và ghi công

Hồ sơ → **Giấy phép & ghi công** (*Thông báo phần mềm và nguồn dữ liệu.*) liệt kê mọi nguồn của bên thứ ba: nền tảng Lingo Lessons (MIT), dữ liệu từ vựng Lexique 4 (CC BY-SA 4.0), bộ lập lịch FSRS (ts-fsrs, MIT), và — ở mục **Âm thanh** — Piper (MIT) cùng từng giọng đọc được dùng để tổng hợp âm thanh đi kèm và giấy phép của nó. Danh sách tương tự có trên trang web.

## 36. Hỗ trợ và liên hệ

Trang Hỗ trợ trên trang web có FAQ và các kênh liên hệ; báo lỗi gửi tới GitHub Issues với các mẫu cho lỗi, vấn đề âm thanh hoặc giọng nói, vấn đề trợ năng và sửa tiếng Pháp. Email hỗ trợ là duymank250997@gmail.com (có thể thay đổi ở phiên bản sau; trang Hỗ trợ luôn hiển thị địa chỉ hiện tại). Không bao giờ gửi bản ghi âm giọng nói.
