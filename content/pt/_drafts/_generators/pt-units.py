"""Build content/pt/_drafts/units/OUTPUT.jsonl for pt-vi, and the staged course profile.

Words are (surface, emoji); the Vietnamese gloss is copied from the staged lexicon so it is identical to it,
as the units step requires. The course teaches Brazilian Portuguese (content/pt/VARIETY.md).
usage: python3 -I pt-units.py <repo root>
"""
import json, os, sys

ROOT = sys.argv[1]
STAGED = f"{ROOT}/content/pt/_drafts/staged"
d = json.load(open(f"{STAGED}/content/pt/lexicon/lexemes.json", encoding="utf-8"))
GLOSS = {x["surface"]: x["glosses"]["vi"] for x in d["lexemes"]}
C = "pt-vi"
S = {
    1: "Phần 1: Nhập môn",
    2: "Phần 2: Viên gạch nền",
    3: "Phần 3: Hiểu tiếng Bồ Đào Nha hằng ngày",
    4: "Phần 4: Nói những câu đầu tiên",
    5: "Phần 5: Viết tiếng Bồ Đào Nha hằng ngày",
    6: "Phần 6: Trò chuyện với ai đó",
}
O = lambda *xs: [f"pt.obj.{x}" for x in xs]
UNITS = []


def unit(section, uid, lkey, title, desc, guidebook, words, lessons):
    UNITS.append(dict(section=section, uid=uid, lkey=lkey, title=title, desc=desc, gb=guidebook.strip(), words=words, lessons=lessons))


def numbered(*objs):
    return [(f"Bài {i}", O(*objs)) for i in range(1, 5)]


# ---------------------------------------------------------------- Section 1
unit(1, "unit-1", "u0", "Căn bản 1", "Người, đồ ăn, đồ uống và hai động từ đầu tiên: ăn và uống.", """
## Những từ đầu tiên 🌱

Khóa học này dạy tiếng Bồ Đào Nha của Brazil. Khi ở Bồ Đào Nha người ta nói khác, bạn sẽ thấy một ghi chú nhỏ.

### Mỗi danh từ đi với một mạo từ
Từ nhỏ đứng trước danh từ là mạo từ. Nó cho biết giống của danh từ:
- *o homem* — người đàn ông, *o pão* — bánh mì
- *a mulher* — người phụ nữ, *a maçã* — quả táo

Tiếng Việt không có giống, nên bạn hãy học luôn cả cụm: *a água*, không chỉ *água*.

### Ai làm gì?
- *Eu como pão.* — Tôi ăn bánh mì.
- *Você bebe água.* — Bạn uống nước.
- *A menina bebe leite.* — Cô bé uống sữa.

Động từ đổi đuôi theo người làm: *eu como* nhưng *você come*.

### Một chữ, hai nghĩa
*Eu como* là "tôi ăn". Chữ *como* đứng đầu câu hỏi lại nghĩa là "như thế nào". Hãy nhìn cả câu để phân biệt.
""", [("o homem", "👨"), ("a mulher", "👩"), ("o menino", "👦"), ("a menina", "👧"), ("a maçã", "🍎"), ("o pão", "🍞"), ("a água", "💧"), ("o leite", "🥛"), ("comer", "🍽️"), ("beber", "🥤"), ("eu", "🙋"), ("você", "🫵")],
     numbered("vocab.everyday_basics", "reading.familiar_words"))

unit(1, "unit-2", "u1", "Chào hỏi", "Lời chào theo giờ trong ngày, cảm ơn, xin lỗi và tạm biệt.", """
## Chào hỏi ở Brazil 👋

### Lời chào theo giờ
- *Bom dia* — chào buổi sáng, đến trưa
- *Boa tarde* — chào buổi chiều, đến lúc trời tối
- *Boa noite* — chào buổi tối, và cũng là "chúc ngủ ngon"

Tiếng Việt tách "chào buổi tối" và "chúc ngủ ngon". Ở đây một câu dùng cho cả hai.

### Với bạn bè
- *Oi!* — Chào! Đây là lời chào quen miệng nhất ở Brazil.
- *Tchau!* — Tạm biệt!

### Cảm ơn: ai nói thì theo người đó
- Nam nói *obrigado*, nữ nói *obrigada*.
- Trả lời: *De nada.* — Không có gì.

Bạn chọn theo **chính mình**, không theo người nghe.

### Lịch sự
- *Um café, por favor.* — Làm ơn cho tôi một cà phê.
- *Desculpe.* — Xin lỗi.
- *sim* — vâng, có; *não* — không
""", [("oi", "👋"), ("bom dia", "🌅"), ("boa tarde", "☀️"), ("boa noite", "🌙"), ("tchau", "🖐️"), ("por favor", "🙏"), ("obrigado", "🙂"), ("obrigada", "😊"), ("de nada", "👌"), ("sim", "✅"), ("não", "❌"), ("desculpe", "😅")],
     numbered("greetings.basic", "reading.familiar_words"))

unit(1, "unit-3", "u2", "Đồ ăn", "Bữa ăn của người Brazil và cách gọi món đơn giản.", """
## Bữa ăn ở Brazil 🍛

Cơm và đậu (*arroz e feijão*) có trên bàn ăn của rất nhiều gia đình Brazil. Với người Việt, món cơm này khá quen.

### Gọi món
- *Um café, por favor.* — Làm ơn cho tôi một cà phê.
- *Quero um suco.* — Tôi muốn một cốc nước ép.
- *Uma pizza e uma cerveja.* — Một pizza và một bia.

### um hay uma?
- *um* đi với giống đực: *um ovo*, *um chá*
- *uma* đi với giống cái: *uma fruta*, *uma pizza*

### Ăn gì, uống gì?
- *Eu como arroz e frango.* — Tôi ăn cơm với thịt gà.
- *Você bebe café?* — Bạn có uống cà phê không?

Câu hỏi giữ nguyên trật tự từ. Bạn chỉ cần lên giọng ở cuối câu. Tiếng Việt cần thêm "có… không", còn ở đây thì không.

### Muốn và cảm ơn
- *Quero, obrigado.* — Có, cảm ơn (nam nói).
- *Não, obrigada.* — Không, cảm ơn (nữ nói).
""", [("o café", "☕"), ("o arroz", "🍚"), ("o feijão", "🫘"), ("o ovo", "🥚"), ("o queijo", "🧀"), ("a fruta", "🍇"), ("o suco", "🧃"), ("a carne", "🥩"), ("o frango", "🍗"), ("a pizza", "🍕"), ("o chá", "🍵"), ("a cerveja", "🍺")],
     numbered("vocab.everyday_basics", "reading.familiar_words"))

unit(1, "unit-4", "u3", "Gia đình", "Bố mẹ, anh chị em, ông bà, và chú chó trong nhà.", """
## Gia đình tôi 👨‍👩‍👧

### Của tôi: meu hay minha?
- *meu pai* — bố tôi, *meu irmão* — anh (em) trai tôi
- *minha mãe* — mẹ tôi, *minha irmã* — chị (em) gái tôi

*Meu* đi với giống đực, *minha* đi với giống cái. Từ này theo người được nói đến, không theo bạn.

### Anh hay em?
Tiếng Việt phân biệt anh, chị, em. Tiếng Bồ Đào Nha chỉ có *o irmão* và *a irmã*, dù lớn hay nhỏ tuổi hơn bạn.

### Một dấu, hai người
- *o avô* — ông: *ô* đọc khép miệng, gần giống "ô"
- *a avó* — bà: *ó* đọc mở miệng, gần giống "o"

### Giới thiệu gia đình
- *Esta é minha mãe.* — Đây là mẹ tôi.
- *Eu tenho um filho e uma filha.* — Tôi có một con trai và một con gái.
- *O cachorro é do meu irmão.* — Con chó là của em trai tôi.
""", [("a família", "👪"), ("o pai", "👨‍🦱"), ("a mãe", "👩‍🦱"), ("o irmão", "🧒"), ("a irmã", "👱‍♀️"), ("o filho", "👶"), ("a filha", "🎀"), ("o avô", "👴"), ("a avó", "👵"), ("o marido", "🤵"), ("a esposa", "👰"), ("o cachorro", "🐕")],
     numbered("vocab.everyday_basics", "reading.familiar_words"))

unit(1, "unit-5", "u4", "Đi lại", "Thành phố, xe buýt, sân bay, khách sạn và tấm vé của bạn.", """
## Đi lại trong thành phố 🚌

### Hỏi đường
- *Onde fica o hotel?* — Khách sạn ở đâu?
- *Onde fica a estação?* — Nhà ga ở đâu?

*Onde fica…?* là câu bạn dùng cho mọi nơi không di chuyển: nhà, phố, ga.

### Đi bằng gì?
- *Eu vou de ônibus.* — Tôi đi bằng xe buýt.
- *Você vai de metrô?* — Bạn đi bằng tàu điện ngầm à?

Đặt *de* trước tên phương tiện, không cần mạo từ.

### Vé và hành lý
- *Uma passagem para São Paulo, por favor.* — Cho tôi một vé đi São Paulo.
- *A mala é grande.* — Chiếc va li to.

### Hai nước, hai tên gọi
Ở Bồ Đào Nha, xe buýt và tàu hỏa có tên khác. Bạn sẽ thấy tên đó trong ghi chú của từng từ. Khi bạn gõ tên dùng ở Bồ Đào Nha, ứng dụng vẫn chấp nhận.
""", [("a cidade", "🏙️"), ("a rua", "🛣️"), ("o ônibus", "🚌"), ("o metrô", "🚇"), ("o trem", "🚆"), ("a estação", "🚉"), ("o aeroporto", "🛫"), ("o avião", "✈️"), ("o hotel", "🏨"), ("a passagem", "🎫"), ("a mala", "🧳"), ("a viagem", "🌍")],
     numbered("vocab.places_travel", "reading.familiar_words"))

# ---------------------------------------------------------------- Section 2
unit(2, "unit-a", "ua", "Giống & Mạo từ", "o, a, um, uma; số nhiều; và do, na, ao, pelo.", """
## Giống và mạo từ 🔑

### Nhìn đuôi từ để đoán giống
- Đuôi *-o* gần như luôn là giống đực: *o livro* (sách)
- Đuôi *-a* thường là giống cái: *a mesa* (cái bàn)
- Đuôi *-ção* hầu hết là giống cái: *a estação* (nhà ga)
- Các đuôi khác phải học từng từ: *o nome* nhưng *a chave*

Vài từ hay gặp không theo quy tắc: *o dia* (ngày), *o problema* (vấn đề), *a mão* (bàn tay).

### Số nhiều
- *o livro → os livros*, *a casa → as casas*: thêm *-s*
- *a flor → as flores*: thêm *-es* sau *r, z* và *s* có trọng âm
- *o avião → os aviões*: *-ão* thường thành *-ões*
- *o hotel → os hotéis*: *-el* thành *-éis*

### Giới từ dính vào mạo từ
- *de + o = do*, *de + a = da*: *a chave da casa* — chìa khóa nhà
- *em + o = no*, *em + a = na*: *na mesa* — trên bàn
- *a + o = ao*, *por + o = pelo*

Tiếng Việt giữ các từ này tách rời. Ở đây chúng viết liền.
""", [("o livro", "📖"), ("a casa", "🏠"), ("a mesa", "🪑"), ("a cadeira", "💺"), ("a porta", "🚪"), ("a janela", "🪟"), ("o amigo", "🧑‍🤝‍🧑"), ("a amiga", "👭"), ("o nome", "📛"), ("a chave", "🔑"), ("a flor", "🌸"), ("o dia", "📆"), ("o problema", "⚠️"), ("o quarto", "🛏️")],
     [("o hay a?", O("articles.gender")), ("Số nhiều", O("articles.plurals", "articles.gender")), ("do, na, ao, pelo", O("articles.contractions")), ("Ôn: mạo từ", O("articles.gender", "articles.contractions", "articles.plurals"))])

unit(2, "unit-b", "ub", "Những động từ dùng nhiều nhất", "ser, estar, ter; ba nhóm động từ; muốn, có thể, thích; và quá khứ.", """
## Những động từ dùng nhiều nhất ⚙️

### ser và estar
- *ser*: bạn là ai, từ đâu đến. *Eu sou do Vietnã.* — Tôi là người Việt Nam.
- *estar*: lúc này bạn thế nào, ở đâu. *Eu estou cansado.* — Tôi mệt.

Câu "tôi mệt" không có động từ; ở đây phải có *estar*.

### Có: ter
- *Eu tenho um irmão.* — Tôi có một anh trai.
- *Tem café?* — Có cà phê không?

### Ba nhóm: -ar, -er, -ir
- *falar*: eu falo, você fala, nós falamos, vocês falam
- *comer*: eu como, você come, nós comemos, vocês comem
- *abrir*: eu abro, você abre, nós abrimos, vocês abrem

*Você* và *vocês* dùng chung đuôi với "anh ấy" và "họ", nên bạn chỉ cần nhớ bốn dạng.

### Muốn, có thể, thích, sắp
- *Quero pagar.* — Tôi muốn trả tiền.
- *Posso entrar?* — Tôi vào được không?
- *Gosto de música.* — Tôi thích âm nhạc. Đừng quên *de*!
- *Vou viajar amanhã.* — Ngày mai tôi sẽ đi du lịch.

### Đã
Tiếng Việt thêm "đã". Tiếng Bồ Đào Nha đổi chính động từ: *falo* → *falei*, *como* → *comi*, *vou* → *fui*.
""", [("ser", "🪪"), ("estar", "📍"), ("ter", "🤲"), ("falar", "🗣️"), ("morar", "🏘️"), ("trabalhar", "💼"), ("estudar", "📚"), ("abrir", "📂"), ("ir", "🚶"), ("querer", "💭"), ("poder", "💪"), ("gostar", "❤️")],
     [("ser, estar và ter", O("verbs.ser_estar_ter_present")), ("Ba nhóm động từ", O("verbs.regular_present", "syntax.negation_questions")), ("Muốn, có thể, thích, sắp", O("verbs.modals_gostar")), ("Đã làm gì? falei, comi, fui", O("verbs.preterite_recognition"))])

unit(2, "unit-c", "uc", "Từ quốc tế & Bạn giả", "Từ bạn đã biết sẵn, và những từ trông quen nhưng nghĩa khác.", """
## Từ quen và từ bẫy 🕵️

### Bạn đã biết nhiều hơn bạn nghĩ
*O táxi*, *a internet*, *o bar*, *a foto*, *a música*: nhìn là đoán được nghĩa. Hãy đoán trước, rồi mới tra từ điển.

### Mẹo đoán
- Từ tiếng Anh đuôi *-tion* thường có bạn ở đây với đuôi *-ção*: *a informação*.
- Đuôi *-ty* thường thành *-dade*: *a universidade*, *a cidade*.

### Những "bạn giả" hay gặp
Một số từ trông giống tiếng Anh nhưng nghĩa khác:
- *puxar* — kéo. Trên cửa ghi *PUXE* thì bạn kéo, đừng đẩy!
- *a livraria* — hiệu sách. Thư viện là *a biblioteca*.
- *o parente* — họ hàng. Bố mẹ là *os pais*.
- *a pasta* — cặp hoặc tập tài liệu, không phải mì.
- *legal* — hay, tuyệt. Chỉ trong văn bản luật nó mới là "hợp pháp".

### Mạo từ của từ mượn
Từ mượn cũng có giống. Nhiều từ là giống đực: *o site*, *o bar*. Nhưng ta nói *a internet* và *a pizza*. Hãy học cả cụm.
""", [("o táxi", "🚕"), ("a internet", "🌐"), ("o computador", "💻"), ("a música", "🎵"), ("o cinema", "🎬"), ("o restaurante", "🍴"), ("o bar", "🍹"), ("o telefone", "☎️"), ("a foto", "📷"), ("a livraria", "🏪"), ("o parente", "🧑‍🧑‍🧒"), ("puxar", "🪢")],
     [("Từ quốc tế", O("strategy.cognates_false_friends", "vocab.everyday_basics")), ("Bạn giả", O("strategy.cognates_false_friends")), ("Giống của từ mượn", O("articles.gender", "strategy.cognates_false_friends")), ("Ôn: đoán nghĩa", O("strategy.cognates_false_friends", "vocab.everyday_basics"))])

unit(2, "unit-d", "ud", "Số từ 0 đến 100", "Đếm, tuổi, giá tiền bằng real, giờ và ngày.", """
## Số từ 0 đến 100 🔢

### Từ 0 đến 20
*zero, um, dois, três, quatro, cinco, seis, sete, oito, nove, dez, onze, doze, treze, quatorze, quinze, dezesseis, dezessete, dezoito, dezenove, vinte*

### Từ 21 trở đi: thêm e
- 21 — *vinte e um*
- 35 — *trinta e cinco*
- 100 — *cem*

Tiếng Việt nói liền "hai mươi mốt". Ở đây có *e* (và) ở giữa.

### Số 1 và số 2 có hai giống
- *um livro*, *uma casa*
- *dois livros*, *duas casas*

### Tuổi và tiền
- *Tenho vinte anos.* — Tôi hai mươi tuổi. Người Brazil "có" tuổi.
- *São cinco reais.* — Năm real.

### Giờ
- *É uma hora.* — Một giờ. *São duas horas.* — Hai giờ.
- *São três e meia.* — Ba rưỡi.
- *É meio-dia.* — Mười hai giờ trưa.
""", [("zero", "0️⃣"), ("dois", "2️⃣"), ("três", "3️⃣"), ("quatro", "4️⃣"), ("cinco", "5️⃣"), ("seis", "6️⃣"), ("sete", "7️⃣"), ("oito", "8️⃣"), ("nove", "9️⃣"), ("dez", "🔟"), ("a hora", "🕐"), ("o real", "💵")],
     [("Đếm đến 20", O("numbers.0_100")), ("Hàng chục và chữ e", O("numbers.0_100", "writing.familiar_words")), ("Tuổi và giá tiền", O("numbers.0_100", "vocab.time_calendar")), ("Giờ và ngày", O("vocab.time_calendar", "numbers.0_100"))])

unit(2, "unit-e", "ue", "Âm & Chữ viết", "Nguyên âm mũi, lh, nh, r và rr, te và de, các dấu và chữ ç.", """
## Âm và chữ viết 👂

### Nguyên âm mũi
Dấu *~* cho biết hơi đi ra cả mũi. Nó không phải thanh ngã của tiếng Việt.
- *a mão* (bàn tay) khác *mau* (xấu)
- *a lã* (len) khác *lá* (ở đó, xa)

Chữ *m* hoặc *n* cuối âm tiết cũng làm nguyên âm ra mũi: *sim*, *um*, *o mundo*. Bạn không khép môi để đọc rõ chữ *m*.

### Các chữ cần để ý
- *nh* gần giống "nh" tiếng Việt: *a galinha*
- *lh* gần giống "li" đọc thật nhanh: *o filho*
- *r* đầu từ và *rr* gần giống "h": *a rua*, *o carro*
- *r* giữa hai nguyên âm rung nhẹ: *caro* (đắt)

### te, de và chữ l cuối từ
Ở phần lớn Brazil, *ti* ở mọi vị trí và *te* cuối từ đọc gần giống "chi": *a tia*, *a noite*. *Di* và *de* cuối từ gần giống j trong "jeans": *o dia*, *a cidade*. Chữ *l* cuối âm tiết đọc gần giống "u": *o Brasil*.

### Các dấu
- *´* và *^* chỉ âm tiết được nhấn: *o café*, *você*
- *ç* đọc như "x": *o coração*
""", [("a mão", "✋"), ("mau", "😈"), ("a lã", "🧶"), ("lá", "👉"), ("o carro", "🚗"), ("caro", "💎"), ("o mundo", "🗺️"), ("o coração", "🫀")],
     [("Nguyên âm mũi", O("pronunciation.nasal_sounds")), ("lh, nh, r và rr", O("pronunciation.nasal_sounds", "spelling.accents_cedilla")), ("te, de và l cuối từ", O("pronunciation.nasal_sounds")), ("Các dấu và chữ ç", O("spelling.accents_cedilla", "pronunciation.nasal_sounds"))])

# ---------------------------------------------------------------- Section 3
unit(3, "unit-f", "uf", "Escute!", "Nghe từ và cụm từ đã quen, được nói rõ và chậm.", """
## Bắt đầu nghe 🎧

Trong phần này bạn nghe trước, đọc sau. Mỗi đoạn rất ngắn và nói chậm.

### Khi nghe
1. Nghe một lần, chưa cần hiểu hết.
2. Tìm từ bạn đã biết.
3. Nghe lại rồi mới chọn câu trả lời.

### Lời nhắc bạn hay gặp
- *Escute.* — Hãy nghe.
- *Repita, por favor.* — Làm ơn nhắc lại.
- *Olhe aqui.* — Nhìn đây.

### Tai bạn sẽ gặp gì?
- Mạo từ *o* và *a* rất ngắn. Hãy nghe cả cụm: *o pão*, *a mão*.
- Âm cuối *-o* không nhấn đọc gần giống "u": *o gato*.
- Âm cuối *-e* không nhấn đọc gần giống "i": *o leite*.

### Chưa hiểu thì sao?
Khi vừa nghe mà không kịp hiểu, người Brazil nói *Não entendi*. *Não entendo* là "tôi không hiểu" nói chung. Ngoài đời, bạn nói thêm *Mais devagar, por favor* để người ta nói chậm lại.
""", [("escutar", "🎧"), ("ouvir", "👂"), ("ver", "👀"), ("olhar", "🔎"), ("repetir", "🔁"), ("a palavra", "🔤")],
     [("Từ và cụm từ", O("listening.familiar_words", "vocab.everyday_basics")), ("Người và đồ vật", O("listening.familiar_words", "reading.familiar_words")), ("Câu ngắn", O("listening.familiar_words")), ("Ôn: nghe và đọc", O("listening.familiar_words", "reading.familiar_words"))])

unit(3, "unit-g", "ug", "Mensagens e placas", "Đọc tin nhắn, biển báo và giờ mở cửa.", """
## Tin nhắn và biển báo 🪧

### Biển ở cửa
- *ABERTO* — mở cửa, *FECHADO* — đóng cửa
- *ENTRADA* — lối vào, *SAÍDA* — lối ra
- *PUXE* — kéo, *EMPURRE* — đẩy

### Giờ mở cửa
*Horário: segunda a sexta, das 9h às 18h.*
Nghĩa là: thứ Hai đến thứ Sáu, từ 9 giờ đến 18 giờ. Chữ *h* là viết tắt của *hora*.

### Tin nhắn của bạn bè
*Oi, Lan! Estou na loja. Você quer pão?*
Người viết đang ở cửa hàng và hỏi Lan có muốn mua bánh mì không.

### Cách đọc nhanh
- Tìm số trước: giờ, giá tiền, số nhà.
- Tìm tên người và tên nơi.
- Bỏ qua từ lạ, trừ khi câu hỏi hỏi về nó.

Tên các ngày làm việc có số ở trong: *segunda* (thứ Hai) nghĩa gốc là "thứ nhì". Người Việt cũng gọi ngày theo số, nên bạn sẽ nhớ nhanh.
""", [("aberto", "🔓"), ("fechado", "🔒"), ("a entrada", "➡️"), ("a saída", "🏃"), ("o horário", "🗓️"), ("a mensagem", "💬"), ("a loja", "🏬")],
     [("Tin nhắn ngắn", O("reading.short_messages", "reading.familiar_words")), ("Biển báo", O("reading.notices_info")), ("Giờ mở cửa", O("reading.notices_info", "numbers.0_100")), ("Ôn: tìm thông tin", O("reading.notices_info", "reading.short_messages"))])

unit(3, "unit-h", "uh", "Avisos e instruções", "Thông báo ở bến xe, trong cửa hàng và lời dặn trong lớp.", """
## Nghe thông báo 📢

### Ở bến xe
- *O ônibus para o Rio sai às dez horas.* — Xe đi Rio chạy lúc mười giờ.
- *O ônibus está atrasado.* — Xe bị muộn.

Hãy chờ nghe hai thứ: đi đâu và mấy giờ.

### Trong cửa hàng
- *Atenção, clientes!* — Quý khách chú ý!
- *A loja fecha em dez minutos.* — Mười phút nữa cửa hàng đóng cửa.
- *Próximo, por favor!* — Mời người tiếp theo!

### Trong lớp học
- *Abram o livro na página vinte.* — Các bạn mở sách trang hai mươi.
- *Escreva a resposta.* — Hãy viết câu trả lời.
- *Leia a pergunta.* — Hãy đọc câu hỏi.

### Nghe số
*Seis* (6) và *três* (3) dễ nghe nhầm qua điện thoại. Vì vậy người Brazil hay nói *meia* thay cho *seis* khi đọc số điện thoại.
""", [("o ponto de ônibus", "🚏"), ("atrasado", "⏰"), ("o caixa", "🧾"), ("a página", "📄"), ("a pergunta", "❓"), ("a resposta", "💡")],
     [("Ở bến xe", O("listening.announcements", "listening.short_info")), ("Trong cửa hàng", O("listening.announcements")), ("Trong lớp", O("listening.announcements", "listening.familiar_words")), ("Ôn: giờ và số", O("listening.short_info", "numbers.0_100"))])

unit(3, "unit-i", "ui", "Pequenos diálogos", "Nghe hiểu những cuộc trò chuyện rất ngắn giữa hai người.", """
## Hai người nói chuyện 💬

### Hỏi thăm
- — *Oi, tudo bem?* — Chào, khỏe không?
- — *Tudo bem! E você?* — Khỏe! Còn bạn?

*Tudo bem* vừa là câu hỏi vừa là câu trả lời. Chỉ giọng điệu thay đổi.

### Đồng ý
- *Claro que sim!* — Tất nhiên rồi!
- *Está bem.* — Được thôi. Trong lời nói hằng ngày, người Brazil hay dùng *Tá bom*.

### Trả lời bằng động từ
- — *Você quer café?* — Bạn muốn cà phê không?
- — *Quero, obrigada.* — Có, cảm ơn.

Người Brazil hay nhắc lại động từ thay cho *sim*. Tiếng Việt cũng vậy: "Muốn không?" – "Muốn."

### você hay o senhor?
- *você* dùng với hầu hết mọi người.
- *o senhor*, *a senhora* dùng với người lớn tuổi hoặc khi cần trang trọng.

Khi nghe hai người nói chuyện, hãy hỏi mình: họ quen nhau hay mới gặp?
""", [("tudo bem", "👍"), ("como vai", "🤝"), ("claro que sim", "💯"), ("está bem", "🆗"), ("então", "⏭️"), ("e você", "↩️")],
     [("Làm quen", O("listening.short_dialogues", "greetings.basic")), ("Ở quán cà phê", O("listening.short_dialogues", "listening.short_info")), ("Đi đâu?", O("listening.short_dialogues", "reading.short_messages")), ("Ôn: você và o senhor", O("listening.short_dialogues", "listening.short_info"))])

unit(3, "unit-j", "uj", "Pequenas histórias", "Đọc và nghe chuyện nhỏ về một ngày, một gia đình.", """
## Chuyện nhỏ 📖

Mỗi câu chuyện chỉ có vài câu. Bạn đọc để biết ai, ở đâu, khi nào.

### Các buổi trong ngày
- *de manhã* — vào buổi sáng (*a manhã*)
- *à tarde* — vào buổi chiều (*a tarde*)
- *à noite* — vào buổi tối (*a noite*)

### Từ nối các việc
- *depois* — sau đó: *Eu tomo café e depois trabalho.*
- *sempre* — luôn luôn, *todos os dias* — hằng ngày

### tomar café
Vào buổi sáng, *tomar café* thường là ăn sáng (*tomar café da manhã*). Còn *tomar um café* là uống một cốc cà phê.

### Mùa ở Brazil
Brazil ở nam bán cầu nên mùa ngược với Việt Nam.
- *o verão* — mùa hè, từ tháng Mười Hai đến tháng Ba
- *o inverno* — mùa đông, từ tháng Sáu đến tháng Chín

### Một ngày mẫu
*De manhã, Ana toma café. Depois, ela vai de ônibus para o trabalho. À noite, ela lê um livro.*

Sáng dậy, Ana ăn sáng. Sau đó cô đi làm bằng xe buýt. Buổi tối cô đọc sách.

### Mẹo đọc
- Tên người ở câu đầu, sau đó thường chỉ còn *ele* (anh ấy) hoặc *ela* (cô ấy).
- Đọc câu hỏi trước, rồi quay lại đoạn văn tìm câu trả lời.
""", [("a manhã", "🌄"), ("a tarde", "🌇"), ("a noite", "🌃"), ("depois", "⏩"), ("sempre", "♾️"), ("todos os dias", "📅")],
     [("Một ngày bình thường", O("reading.short_texts", "listening.short_info")), ("Gia đình của Ana", O("reading.short_texts", "reading.familiar_words")), ("Thông tin và con số", O("reading.short_texts", "numbers.0_100")), ("Ôn: đọc hiểu", O("reading.short_texts", "reading.notices_info"))])

# ---------------------------------------------------------------- Section 4
unit(4, "unit-k", "uk", "Diga oi!", "Nói thành tiếng lời chào, cảm ơn, xin lỗi và tạm biệt.", """
## Mở miệng nói 🎤

Bạn nói vào micro, ứng dụng cho biết nó nghe được những từ nào. Nó không chấm giọng của bạn.

### Gặp nhau
- *Oi!* / *Olá!* — Chào!
- *Bom dia, tudo bem?* — Chào buổi sáng, bạn khỏe không?
- *Bem-vindo!* — Chào mừng! (nói với nữ: *Bem-vinda!*)

### Tạm biệt
- *Tchau!* — Tạm biệt!
- *Até logo!* — Hẹn gặp lại!

### Hai kiểu "xin lỗi"
- *Com licença.* — Xin lỗi, cho tôi qua (hoặc: cho tôi hỏi).
- *Desculpe.* — Xin lỗi, tôi có lỗi.

Tiếng Việt dùng "xin lỗi" cho cả hai. Ở đây bạn cần chọn.

### Mẹo nói
- Mỗi từ có một âm tiết được nhấn: *obrigado* nhấn ở *ga*.
- Đọc nối liền, không dừng sau từng chữ.
- Nếu ứng dụng nghe nhầm, hãy nói chậm hơn một chút.
""", [("olá", "🙌"), ("até logo", "🔜"), ("com licença", "🙇"), ("bem-vindo", "🎊")],
     [("Chào hỏi", O("speaking.formulaic")), ("Cảm ơn và xin lỗi", O("speaking.formulaic")), ("Theo tình huống", O("speaking.formulaic", "greetings.basic")), ("Ôn: nói", O("speaking.formulaic"))])

unit(4, "unit-l", "ul", "Eu me apresento", "Nói về mình từng câu ngắn: tên, quê, nơi sống, sở thích.", """
## Giới thiệu bản thân 🙋

### Tên
- *Meu nome é Lan.* — Tên tôi là Lan.
- *Eu sou a Lan.* — Tôi là Lan. Nhiều vùng ở Brazil đặt mạo từ trước tên người.

### Quê
- *Sou do Vietnã.* — Tôi là người Việt Nam.
- *Sou vietnamita.* — Tôi là người Việt Nam. Từ này dùng cho cả nam và nữ.

Nam nói *Sou brasileiro*, nữ nói *Sou brasileira*. Từ chỉ quốc tịch không viết hoa.

### Nơi sống và tuổi
- *Moro em Hanói.* — Tôi sống ở Hà Nội.
- *Tenho trinta anos.* — Tôi ba mươi tuổi.

### Tiếng nói và sở thích
- *Falo um pouco de português.* — Tôi nói được một chút tiếng Bồ Đào Nha.
- *Gosto de futebol.* — Tôi thích bóng đá.
- *Tenho saudade da minha família.* — Tôi nhớ gia đình. Người ta cũng nói *saudades*, *estou com saudade*.

Bạn có thể bỏ *eu*, vì đuôi *-o* đã cho biết người nói là "tôi".
""", [("meu nome é", "🏷️"), ("o Vietnã", "🇻🇳"), ("o Brasil", "🇧🇷"), ("vietnamita", "🌏"), ("o português", "📘")],
     [("Tên và quê", O("speaking.self_intro")), ("Nơi sống và tuổi", O("speaking.self_intro")), ("Công việc và sở thích", O("speaking.self_intro")), ("Ôn: tự giới thiệu", O("speaking.self_intro", "speaking.formulaic"))])

unit(4, "unit-m", "um", "Números em voz alta", "Nói số, giá tiền và giờ thành tiếng.", """
## Nói số thành tiếng 🔊

### Số điện thoại
Người Brazil đọc từng số một: *nove, oito, sete…* Số 6 thường được đọc là *meia*.

### Giá tiền
- *Quanto custa?* — Giá bao nhiêu?
- *Custa dez reais.* — Giá mười real.
- *R$ 5,50* đọc là *cinco reais e cinquenta* (*centavos*).

Dấu phẩy ngăn phần lẻ, giống cách viết ở Việt Nam.

### Giờ
- *Que horas são?* — Mấy giờ rồi?
- *São oito e meia.* — Tám rưỡi.
- *São nove e quinze.* — Chín giờ mười lăm.
- *É uma e dez.* — Một giờ mười.

Dùng *é* với một giờ, buổi trưa và nửa đêm. Các giờ khác dùng *são*.

### meio và meia
- *meio quilo* — nửa cân (giống đực)
- *meia hora* — nửa giờ (giống cái)
""", [("o número", "🔢"), ("custar", "🏷"), ("quanto", "💲"), ("meio", "🌓")],
     [("Số đếm", O("speaking.give_info", "numbers.0_100")), ("Giá tiền", O("speaking.give_info")), ("Giờ", O("speaking.give_info", "vocab.time_calendar")), ("Ôn: nói thông tin", O("speaking.give_info"))])

unit(4, "unit-n", "un", "Descreva!", "Tả người, đồ vật và nơi chốn bằng câu ngắn.", """
## Mô tả 🖼️

### Tính từ theo danh từ
- *o carro novo* — chiếc xe mới, *a casa nova* — ngôi nhà mới
- *os carros novos*, *as casas novas* — nhiều xe mới, nhiều nhà mới

Tính từ thường đứng **sau** danh từ, giống tiếng Việt. Nhưng nó đổi đuôi theo giống và số.

### Tính từ chỉ có một đuôi
*Grande* và *feliz* không đổi theo giống: *um homem grande*, *uma cidade grande*.

### Tả người
- *Minha irmã é alta.* — Chị tôi cao.
- *Ele tem cabelo preto.* — Anh ấy có tóc đen.

### Tả nơi chốn
- *A praia é bonita.* — Bãi biển đẹp.
- *Tem um parque aqui.* — Ở đây có một công viên.

### Thêm mức độ
*muito bonito* — rất đẹp, *um pouco caro* — hơi đắt. Hai từ này đứng trước tính từ và không đổi đuôi.
""", [("grande", "🐘"), ("pequeno", "🐜"), ("bonito", "🌺"), ("novo", "✨")],
     [("Người", O("speaking.describe")), ("Đồ vật", O("speaking.describe", "vocab.everyday_basics")), ("Nơi chốn", O("speaking.describe")), ("Ôn: mô tả", O("speaking.describe", "speaking.self_intro"))])

# ---------------------------------------------------------------- Section 5
unit(5, "unit-o", "uo", "Escreva sobre você", "Viết tên, tuổi, quê, nơi ở và gia đình của bạn.", """
## Viết về mình ✍️

### Tên và họ
- *o nome* — tên, *o sobrenome* — họ
- *Meu nome é Lan. Meu sobrenome é Nguyen.*

Ở Brazil, tên viết trước, họ viết sau. Nhiều người có hai họ: một từ mẹ, một từ bố.

### Tuổi, quê, nơi ở
- *Tenho vinte e cinco anos.* — Tôi hai mươi lăm tuổi.
- *Sou de Huế, no Vietnã.* — Tôi quê ở Huế, Việt Nam.
- *Moro em São Paulo.* — Tôi sống ở São Paulo.

### Gia đình
- *Sou casado.* (nam) / *Sou casada.* (nữ) — Tôi đã kết hôn.
- *Tenho dois filhos.* — Tôi có hai con.

*Filhos* có thể là con trai, hoặc con cả trai lẫn gái.

### Kiểm tra trước khi gửi
- Đầu câu viết hoa, cuối câu có dấu chấm.
- Các dấu: *você*, *não*, *irmã*.
- Mỗi câu có một động từ.
""", [("o sobrenome", "📇"), ("a idade", "🎂"), ("o endereço", "📮"), ("o celular", "📱")],
     [("Tên và tuổi", O("writing.personal_info")), ("Quê và nơi ở", O("writing.personal_info")), ("Gia đình của tôi", O("writing.personal_info", "writing.phrases_sentences")), ("Ôn: viết về mình", O("writing.personal_info"))])

unit(5, "unit-p", "up", "Frases simples", "Viết câu ngắn: ai làm gì, ở đâu, vì sao, thích gì.", """
## Viết câu đơn 🧱

### Trật tự quen thuộc
Ai + làm gì + ở đâu: *Minha mãe trabalha no hospital.* Trật tự này giống tiếng Việt.

### Nói "không"
Đặt *não* trước động từ (và trước *me*, *se* nếu có):
- *Eu não como carne.* — Tôi không ăn thịt.
- *Ela não mora aqui.* — Cô ấy không sống ở đây.

### Nối hai ý
- *mas* — nhưng: *É caro, mas é bom.*
- *porque* — vì: *Estudo português porque gosto do Brasil.*
- *também* — cũng: *Eu também falo inglês.*

*Porque* viết liền khi trả lời. Khi hỏi, bạn viết rời: *Por que você estuda?*

### Viết về điều mình thích
- *Gosto de dançar.* — Tôi thích nhảy.
- *Gosto do Brasil.* — Tôi thích Brazil. Ở đây *de + o* thành *do*.

Đừng dịch từng chữ "tôi thích cà phê". Sau *gostar* phải có *de*.
""", [("mas", "⚖️"), ("porque", "🤔"), ("também", "➕")],
     [("Ai làm gì?", O("writing.phrases_sentences")), ("Phủ định và câu hỏi", O("writing.phrases_sentences", "syntax.negation_questions")), ("Tôi thích", O("writing.phrases_sentences", "verbs.modals_gostar")), ("Ôn: viết câu", O("writing.phrases_sentences"))])

unit(5, "unit-q", "uq", "Mensagens curtas", "Viết tin nhắn ngắn: chào, báo tin, rủ đi chơi, kết thư.", """
## Viết tin nhắn 📲

### Ba phần
1. Chào: *Oi, Bia!*
2. Nội dung: *Estou atrasado. Chego às oito.*
3. Kết: *Até amanhã!*

### Rủ bạn
- *Você está livre no sábado?* — Thứ Bảy bạn rảnh không?
- *Vamos ao cinema?* — Mình đi xem phim nhé?
- *Vamos!* — Đi! / *Desculpe, não posso.* — Xin lỗi, tôi không đi được.

### Vào ngày nào?
Đặt *no* hoặc *na* trước tên ngày:
- *no sábado*, *no domingo*
- *na segunda-feira* — khi nhắn tin, người ta viết gọn *na segunda*

### Lời kết
- *Um abraço* — ôm bạn, dùng với bạn bè
- *Obrigado* / *Obrigada* — cảm ơn

Trong tin nhắn, người Brazil hay viết tắt *vc* (*você*) và *tb* (*também*). Bạn chỉ cần nhận ra; hãy viết đủ chữ trước đã.
""", [("até amanhã", "🌤️"), ("o sábado", "🛋️"), ("livre", "🕊️")],
     [("Tin nhắn cho bạn", O("writing.short_message")), ("Hẹn gặp", O("writing.short_message", "vocab.time_calendar")), ("Tin nhắn lịch sự", O("writing.short_message")), ("Ôn: tin nhắn", O("writing.short_message"))])

unit(5, "unit-r", "ur", "Formulários", "Điền tờ khai ở khách sạn, trường học, phòng khám.", """
## Điền tờ khai 📝

### Những ô hay gặp
- *Nome completo* — họ và tên đầy đủ
- *Data de nascimento* — ngày sinh
- *Endereço* — địa chỉ
- *Telefone / Celular* — số điện thoại
- *Nacionalidade* — quốc tịch: *vietnamita*
- *Profissão* — nghề nghiệp

### Ngày tháng
Brazil viết ngày trước, tháng sau, giống Việt Nam: *25/12/2026*.

### CPF là gì?
*CPF* là mã số cá nhân ở Brazil. Nhiều cửa hàng và trang web hỏi số này. Người mới đến có thể chưa có.

### Ở khách sạn
- *Preencha o formulário, por favor.* — Xin điền tờ khai này.
- *Assine aqui.* — Ký vào đây.
- *Tenho uma reserva.* — Tôi có đặt phòng.

Trong tờ khai, bạn chỉ ghi thông tin, không cần viết cả câu: *Cidade: Da Nang*.
""", [("o formulário", "📋"), ("preencher", "🖊️"), ("o e-mail", "📧")],
     [("Điền tờ khai", O("writing.form_filling", "writing.personal_info")), ("Ở khách sạn", O("writing.form_filling")), ("Viết lời nhắn", O("writing.phrases_sentences", "writing.form_filling")), ("Ôn: viết", O("writing.form_filling", "writing.short_message"))])

# ---------------------------------------------------------------- Section 6
unit(6, "unit-s", "us", "Primeiras conversas", "Làm quen, hỏi thăm và nhờ người kia nói lại.", """
## Trò chuyện lần đầu 🗨️

### Làm quen
- *Como você se chama?* — Bạn tên gì?
- *Muito prazer!* — Rất vui được gặp bạn!
- *De onde você é?* — Bạn từ đâu đến?

### Hỏi lại
- *E você?* — Còn bạn?
- *Você mora aqui perto?* — Bạn sống gần đây không?

### Khi không hiểu
- *Não entendi.* — Tôi chưa hiểu (câu vừa nghe).
- *Não entendo.* — Tôi không hiểu.
- *Pode repetir, por favor?* — Bạn nhắc lại được không?
- *Mais devagar, por favor.* — Làm ơn nói chậm hơn.

Nhờ nhắc lại không làm bạn mất điểm. Ai học tiếng mới cũng cần những câu này.

### Hai cách đều đúng
*Casar* hoặc *casar-se* đều là kết hôn: *Eles casam em junho*, *Eles se casam em junho*.

### Xưng hô
Tiếng Việt phải chọn anh, chị, em, cô, chú. Ở đây *você* đủ dùng với hầu hết mọi người. Với người lớn tuổi, bạn nói *o senhor* hoặc *a senhora*.

*O senhor mora aqui?* — Bác sống ở đây ạ?
""", [("muito prazer", "🥰"), ("o vizinho", "🏡"), ("a pessoa", "🧍"), ("a língua", "👅")],
     [("Làm quen", O("interaction.everyday_conversation")), ("Hỏi thăm", O("interaction.everyday_conversation")), ("Hội thoại: ở lớp học", O("interaction.everyday_conversation")), ("Hội thoại: hàng xóm", O("interaction.everyday_conversation"))])

unit(6, "unit-t", "ut", "Na padaria e na loja", "Gọi món ở tiệm bánh, mua hàng, hỏi giá và trả tiền.", """
## Mua và trả tiền 🥐

### Ở tiệm bánh
*A padaria* ở Brazil không chỉ bán bánh. Người ta vào đó uống cà phê và ăn sáng.
- *Um pão de queijo e um café, por favor.* — Cho tôi một bánh phô mai và một cà phê.
- *Mais alguma coisa?* — Còn gì nữa không?
- *Só isso, obrigado.* — Chỉ thế thôi, cảm ơn.

### Quán ăn tính theo cân
Ở quán *por quilo*, bạn tự lấy đồ ăn rồi cân đĩa. Giá tính theo cân nặng.

### Hỏi giá
- *Quanto custa a camiseta?* — Áo phông này giá bao nhiêu?
- *Está caro.* — Đắt quá.
- *Tem outro tamanho?* — Có cỡ khác không?

### Trả tiền
- *A conta, por favor.* — Cho tôi tính tiền.
- *Posso pagar com cartão?* — Tôi trả bằng thẻ được không?

Người Bồ Đào Nha cũng nói *Quanto custa?*, nên câu này dùng được ở cả hai nước.
""", [("a conta", "🧮"), ("o cartão", "💳"), ("o preço", "💰"), ("a padaria", "🥐")],
     [("Ở tiệm bánh", O("interaction.practical_needs")), ("Hội thoại: gọi món", O("interaction.practical_needs")), ("Ở cửa hàng", O("interaction.practical_needs")), ("Hội thoại: ở chợ", O("interaction.practical_needs"))])

unit(6, "unit-u", "uu", "Onde fica…?", "Hỏi đường, đi xe buýt, đến hiệu thuốc.", """
## Tìm đường 🧭

### Hỏi
- *Com licença, onde fica a farmácia?* — Xin lỗi, hiệu thuốc ở đâu ạ?
- *É longe?* — Có xa không?

### Hiểu câu trả lời
- *Siga em frente.* — Đi thẳng.
- *Vire à direita.* — Rẽ phải.
- *Vire à esquerda.* — Rẽ trái.
- *Fica ao lado do banco.* — Nó ở cạnh ngân hàng.

Hãy nhắc lại để chắc chắn: *À direita?*

### Trên xe buýt
- *Este ônibus vai para o centro?* — Xe này đi vào trung tâm không?
- *Vou descer aqui.* — Tôi xuống đây.

### Ở hiệu thuốc
- *Estou com dor de cabeça.* — Tôi bị đau đầu.
- *Tem um remédio para dor?* — Có thuốc giảm đau không?

Người Brazil nói "ở với cơn đau": *estou com* + dor, fome (đói), sede (khát). Tiếng Việt chỉ nói "tôi đói".
""", [("à direita", "👉🏽"), ("à esquerda", "👈"), ("siga em frente", "⬆️"), ("a farmácia", "💊")],
     [("Đường đi", O("interaction.practical_needs")), ("Hội thoại: hỏi đường", O("interaction.practical_needs")), ("Ở bến xe", O("interaction.practical_needs", "listening.short_info")), ("Hội thoại: hiệu thuốc", O("interaction.practical_needs"))])

unit(6, "unit-v", "uv", "Encontros e planos", "Hẹn ngày giờ, đặt lịch khám và nói về công việc.", """
## Hẹn và lên kế hoạch 📆

### Hẹn gặp
- *Vamos tomar um café amanhã?* — Mai mình đi uống cà phê nhé?
- *A que horas?* — Mấy giờ?
- *Às três da tarde.* — Ba giờ chiều.
- *Combinado!* — Chốt nhé!

### Đặt lịch khám
- *Eu queria marcar uma consulta.* — Tôi muốn đặt lịch khám.
- *Segunda às dez, pode ser?* — Thứ Hai lúc mười giờ được không?

*Eu queria* lịch sự hơn *eu quero*. Bạn học nó như một cụm cố định.

### Gọi điện
Người Brazil nhấc máy và nói *Alô?* Bạn đáp: *Oi, aqui é a Lan.*

### Công việc
- *Tenho uma reunião às nove.* — Tôi có cuộc họp lúc chín giờ.
- *Hoje não posso trabalhar: estou doente.* — Hôm nay tôi không đi làm được: tôi bị ốm.

### Sắp làm gì?
*Vou* + động từ nguyên thể: *Vou ligar para o chefe.* — Tôi sẽ gọi cho sếp.
""", [("a consulta", "🩺"), ("a reunião", "👥"), ("o chefe", "👔")],
     [("Ngày nào? Mấy giờ?", O("interaction.everyday_conversation")), ("Hội thoại: lên kế hoạch", O("interaction.everyday_conversation")), ("Đặt lịch khám", O("interaction.practical_needs")), ("Hội thoại: gọi điện xin nghỉ", O("interaction.everyday_conversation"))])

# ---------------------------------------------------------------- emit
problems, lines, seen, emojis = [], [], {}, {}
for u in UNITS:
    words = []
    for surface, emoji in u["words"]:
        if surface not in GLOSS:
            problems.append(f"{u['uid']}: {surface} is not in the lexicon")
            continue
        if surface in seen:
            problems.append(f"{surface} in {seen[surface]} and {u['uid']}")
        seen[surface] = u["uid"]
        if emoji in emojis:
            problems.append(f"emoji {emoji} on {surface} and {emojis[emoji]}")
        emojis[emoji] = surface
        words.append({"target": surface, "native": GLOSS[surface], "emoji": emoji})
    rec = {
        "sectionId": f"{C}:section-{u['section']}",
        "id": f"{C}:{u['uid']}",
        "title": u["title"],
        "description": u["desc"],
        "guidebook": u["gb"],
        "words": words,
        "lessons": [{"id": f"{C}:{u['lkey']}-l{i}", "title": t, "objectives": objs} for i, (t, objs) in enumerate(u["lessons"])],
    }
    if u["uid"] in ("unit-1", "unit-a", "unit-f", "unit-k", "unit-o", "unit-s"):
        rec["sectionTitle"] = S[u["section"]]
    lines.append(json.dumps(rec, ensure_ascii=False))
    n = len(u["gb"])
    if not 600 <= n <= 2000:
        problems.append(f"{u['uid']}: guidebook {n} chars")
    if len(u["desc"]) > 90:
        problems.append(f"{u['uid']}: description {len(u['desc'])} chars")
    if len(u["lessons"]) != 4:
        problems.append(f"{u['uid']}: {len(u['lessons'])} lessons")
    # STYLE-vi: at most 25 words in a sentence.
    for line in u["gb"].split("\n"):
        for sentence in line.replace("!", ".").replace("?", ".").split(". "):
            if len(sentence.split()) > 25 and "zero, um" not in sentence:
                problems.append(f"{u['uid']}: long sentence: {sentence}")
if len(UNITS) != 27:
    problems.append(f"{len(UNITS)} units, the blueprint has 27")
if problems:
    for p in problems:
        print(p)
    raise SystemExit(f"{len(problems)} problem(s)")

os.makedirs(f"{ROOT}/content/pt/_drafts/units", exist_ok=True)
with open(f"{ROOT}/content/pt/_drafts/units/OUTPUT.jsonl", "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(lines) + "\n")
profile = f"{STAGED}/content/courses/{C}.profile.json"
os.makedirs(os.path.dirname(profile), exist_ok=True)
with open(profile, "w", encoding="utf-8", newline="\n") as f:
    json.dump({"role": "primary", "allowUnreviewed": True, "betaUntilReviewed": True}, f, indent=2)
    f.write("\n")
# The inherited pt-en basic pack is never edited; once pt-vi is the primary course it stands alone, like it-en and
# ko-en: its own lessons, no shared daily words or FSRS stream (the syllabus and its units belong to pt-vi).
with open(f"{STAGED}/content/courses/pt-en.profile.json", "w", encoding="utf-8", newline="\n") as f:
    json.dump({"basicPack": True, "role": "standalone", "enabled": {"fsrs": False, "dailySession": False}}, f, indent=2)
    f.write("\n")
print(len(lines), "units,", sum(len(u["words"]) for u in UNITS), "words,", sum(len(u["lessons"]) for u in UNITS), "lessons")
