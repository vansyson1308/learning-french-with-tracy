"""Build content/pt/_drafts/concepts/OUTPUT.jsonl for pt-vi: concept cards, then paradigm tables whose cells are read
from content/pt/lexicon/derived/morphology.json; also writes the staged source registry entry of the course.
Every number in a card comes from content/pt/lexicon/derived/gender-stats.json. usage: python3 -I pt-concepts.py <repo root>"""
import json, os, sys

ROOT = sys.argv[1]
STAGED = f"{ROOT}/content/pt/_drafts/staged"
OUT = f"{ROOT}/content/pt/_drafts/concepts/OUTPUT.jsonl"
COURSE = {"source": "original-portuguese-course"}
GENDER = {"source": "kaikki-en", "key": "gender-stats"}
MORPHO = {"source": "kaikki-en", "key": "verb-morphology"}
recs, problems = [], []

stats = {e["ending"]: e for e in json.load(open(f"{ROOT}/content/pt/lexicon/derived/gender-stats.json", encoding="utf-8"))["dataDrivenEndings"]}


def share(gender, ending, minus=None):
    """Share of `gender` among the nouns with this ending, optionally without a longer ending (-o without -ão)."""
    a, b = stats[ending], stats[minus] if minus else {"total": 0, "counts": {}}
    return 100 * (a["counts"][gender] - b["counts"].get(gender, 0)) / (a["total"] - b["total"])


def pct(x):
    return f"{x:.1f}".replace(".", ",") + " %", f"{x:.1f}%"


O_M, A_F, CAO_F, DADE_F = pct(share("masculine", "o", "ão")), pct(share("feminine", "a")), pct(share("feminine", "ção")), pct(share("feminine", "ade"))


def ex(target, vi, en, note_vi=None, note_en=None):
    e = {"target": target, "translations": {"vi": vi, "en": en}}
    if note_vi:
        e["note"] = {"vi": note_vi, "en": note_en}
    return e


def concept(cid, title, short, expl, examples, exceptions, hint, objectives, refs=(COURSE,)):
    # The card shows plain text: the *asterisks* mark Portuguese in this source only.
    expl = tuple(t.replace("*", "") for t in expl)
    recs.append({
        "id": f"pt:concept:{cid}",
        "title": {"vi": title[0], "en": title[1]},
        "shortRule": {"vi": short[0], "en": short[1]},
        "explanation": {"vi": expl[0], "en": expl[1]},
        "examples": examples,
        "exceptions": [{"vi": v, "en": e} for v, e in exceptions],
        "memoryHint": {"vi": hint[0], "en": hint[1]},
        "objectives": [f"pt.obj.{o}" for o in objectives],
        "sourceRefs": list(refs),
    })


# ---------------------------------------------------------------- nouns and articles
concept("gender-endings",
        ("Giống của danh từ: nhìn đuôi mà đoán", "Noun gender: guess from the ending"),
        ("-o gần như luôn là giống đực, -a thường là giống cái, -ção và -dade hầu hết là giống cái.",
         "-o is almost always masculine, -a usually feminine, -ção and -dade nearly always feminine."),
        (f"Mỗi danh từ (substantivo) có một giống (gênero): đực hoặc cái. Tiếng Việt không có giống, nên bạn học luôn danh từ cùng mạo từ. Trong dữ liệu từ điển của khóa học, đuôi -o (không kể -ão) là giống đực ở {O_M[0]}. Đuôi -a là giống cái ở {A_F[0]}, đuôi -ção ở {CAO_F[0]} và đuôi -ade ở {DADE_F[0]}. Các đuôi khác không cho biết chắc: *o nome* là giống đực, *a chave* là giống cái.",
         f"Every noun has a gender, masculine or feminine. Vietnamese has none, so learn each noun with its article. In the course's dictionary data -o (without -ão) is masculine {O_M[1]} of the time, -a feminine {A_F[1]}, -ção {CAO_F[1]} and -ade {DADE_F[1]}. Other endings do not tell: o nome is masculine, a chave feminine."),
        [ex("o livro", "quyển sách", "the book", "đuôi -o", "ending -o"),
         ex("a mesa", "cái bàn", "the table", "đuôi -a", "ending -a"),
         ex("a estação", "nhà ga", "the station", "đuôi -ção", "ending -ção"),
         ex("a chave", "chìa khóa", "the key", "đuôi -e: phải nhớ", "ending -e: learn it")],
        [("Hay gặp nhất: o dia, o mapa, o problema là giống đực; a mão, a foto, a moto là giống cái.", "The common ones: o dia, o mapa and o problema are masculine; a mão, a foto and a moto feminine.")],
        ("Học «a mão», đừng học «mão».", "Learn 'a mão', not 'mão'."),
        ["articles.gender"], (COURSE, GENDER))

concept("articles",
        ("Mạo từ: o, a, os, as và um, uma", "Articles: o, a, os, as and um, uma"),
        ("o/a khi người nghe biết là cái nào; um/uma khi nói đến lần đầu hoặc nói \"một\".",
         "o/a when the listener knows which one; um/uma for a first mention or for 'one'."),
        ("Mạo từ (artigo) đứng trước danh từ và theo giống, theo số của nó. Mạo từ xác định là *o, a, os, as*; mạo từ không xác định là *um, uma*. Tiếng Việt nói \"tôi mua bánh mì\", còn ở đây, nói chung chung thì không cần mạo từ: *Eu compro pão*. Một cái là *um pão*, cái đã nhắc tới là *o pão*. Tên nghề nghiệp sau *ser* không cần mạo từ: *Sou professora*.",
         "The article stands before the noun and follows its gender and number: definite o, a, os, as; indefinite um, uma. Vietnamese says 'I buy bread'; in general you need no article here either: Eu compro pão. One is um pão, the one we talked about is o pão. A job after ser takes no article: Sou professora."),
        [ex("O homem come uma maçã.", "Người đàn ông ăn một quả táo.", "The man eats an apple."),
         ex("A menina tem um gato.", "Cô bé có một con mèo.", "The girl has a cat."),
         ex("Os livros estão na mesa.", "Những quyển sách ở trên bàn.", "The books are on the table.")],
        [("Hầu hết tên nước có mạo từ: o Brasil, o Vietnã. Vài nước không có: Portugal, Cuba, Singapura.", "Most country names take one: o Brasil, o Vietnã. A few do not: Portugal, Cuba, Singapura."),
         ("Trước tên người, nhiều vùng ở Brazil nói a Ana, o Pedro; nhiều vùng khác thì không.", "Before a person's name many regions of Brazil say a Ana, o Pedro; others do not.")],
        ("Ai cũng biết cái nào: o, a. Chưa ai biết: um, uma.", "Everyone knows which: o, a. Nobody knows yet: um, uma."),
        ["articles.gender"])

concept("plurals",
        ("Số nhiều: -s, -es, -ões, -éis", "Plurals: -s, -es, -ões, -éis"),
        ("Sau nguyên âm thêm -s; sau r, z thêm -es; -ão thường thành -ões; -l thành -is.",
         "After a vowel add -s; after r and z add -es; -ão usually becomes -ões; -l becomes -is."),
        ("Tiếng Việt thêm \"những, các\" và giữ nguyên danh từ. Ở đây mạo từ, danh từ và cả tính từ đều đổi: *o carro novo → os carros novos*. Phần lớn từ chỉ thêm *-s*. Từ có đuôi *-m* đổi thành *-ns*: *o homem → os homens*. Từ có đuôi *-l* đổi *l* thành *is*: *o hotel → os hotéis*, *o animal → os animais*; riêng *fácil → fáceis*, *difícil → difíceis*.",
         "Vietnamese adds a word and leaves the noun alone. Here the article, the noun and the adjective all change: o carro novo → os carros novos. Most words just add -s. -m becomes -ns (os homens) and -l becomes -is (os hotéis, os animais); but fácil → fáceis, difícil → difíceis."),
        [ex("as casas", "những ngôi nhà", "the houses", "a casa + s", "a casa + s"),
         ex("as flores", "những bông hoa", "the flowers", "a flor + es", "a flor + es"),
         ex("os aviões", "những chiếc máy bay", "the planes", "o avião", "o avião"),
         ex("os hotéis", "những khách sạn", "the hotels", "o hotel", "o hotel")],
        [("Vài từ -ão đổi khác: o pão → os pães, a mão → as mãos, o irmão → os irmãos.", "Some -ão words differ: o pão → os pães, a mão → as mãos, o irmão → os irmãos."),
         ("Từ có đuôi -s không nhấn giữ nguyên: o ônibus → os ônibus.", "A word in unstressed -s does not change: o ônibus → os ônibus.")],
        ("Nghe tiếng «s» ở mạo từ là biết ngay số nhiều.", "The s of the article already tells you it is plural."),
        ["articles.plurals"])

concept("contractions",
        ("Giới từ dính vào mạo từ: do, na, ao, pelo", "Prepositions join the article: do, na, ao, pelo"),
        ("de + o = do, em + a = na, a + o = ao, por + o = pelo: không viết rời.", "de + o = do, em + a = na, a + o = ao, por + o = pelo: never written apart."),
        ("Bốn giới từ *de, em, a, por* viết liền với mạo từ xác định đứng sau. Chữ cuối vẫn cho biết giống và số: *do, da, dos, das; no, na, nos, nas*. Tiếng Việt nói \"ở trong thành phố\" bằng các từ rời; ở đây hai từ thành một: *na cidade*. *De* và *em* cũng dính vào *ele, este, esse*: *dele* (của anh ấy), *neste* (ở … này).",
         "The prepositions de, em, a and por join a definite article after them. The last letter still shows gender and number: do, da, dos, das; no, na, nos, nas. Vietnamese keeps 'in the city' as separate words; here two words become one: na cidade. De and em also join ele, este, esse: dele, neste."),
        [ex("Sou do Vietnã.", "Tôi là người Việt Nam.", "I am from Vietnam.", "de + o", "de + o"),
         ex("Moro na cidade.", "Tôi sống ở thành phố.", "I live in the city.", "em + a", "em + a"),
         ex("Vou ao mercado.", "Tôi đi chợ.", "I am going to the market.", "a + o", "a + o"),
         ex("O carro dele é azul.", "Xe của anh ấy màu xanh dương.", "His car is blue.", "de + ele", "de + ele")],
        [("Em um và num đều đúng: Moro em um apartamento.", "Em um and num are both right: Moro em um apartamento."),
         ("a + a viết là à: Vou à praia.", "a + a is written à: Vou à praia."),
         ("Khi nói, người Brazil hay dùng vou no mercado; khi viết hãy dùng ao.", "In speech Brazilians often say vou no mercado; in writing use ao.")],
        ("Thấy do, na, ao: tách ra là có mạo từ bên trong.", "See do, na, ao? There is an article inside."),
        ["articles.contractions"])

# ---------------------------------------------------------------- verbs
concept("ser-estar-ter",
        ("Là, đang, có: ser, estar, ter", "To be and to have: ser, estar, ter"),
        ("ser: ai, cái gì, từ đâu; estar: lúc này thế nào, ở đâu; ter: có.", "ser: who, what, where from; estar: how or where right now; ter: to have."),
        ("*Ser* nói điều ít thay đổi: tên, nghề, quê, tính cách. *Estar* nói tình trạng hoặc chỗ ở lúc này: *Estou cansado*. Tiếng Việt nói \"cô ấy mệt\" không cần động từ; ở đây phải có *estar*: *Ela está cansada*. *Ter* nghĩa là có, và ở Brazil *tem* cũng nói một nơi có gì: *Tem um banco aqui*. Với nhà cửa, địa điểm cố định, dùng *ficar* hoặc *ser*: *O banco fica ali*, *O banco é ali*.",
         "Ser tells what hardly changes: name, job, origin, character. Estar tells the state or place of the moment: Estou cansado. Vietnamese says 'she tired' with no verb; here estar is needed: Ela está cansada. Ter means to have, and in Brazil tem also says what a place has: Tem um banco aqui. For a building or another fixed place use ficar or ser: O banco fica ali, O banco é ali."),
        [ex("Eu sou professora.", "Tôi là giáo viên.", "I am a teacher.", "nghề: ser", "job: ser"),
         ex("Ele está em casa.", "Anh ấy đang ở nhà.", "He is at home.", "chỗ ở lúc này: estar", "place now: estar"),
         ex("Nós temos dois filhos.", "Chúng tôi có hai con.", "We have two children."),
         ex("Tem um parque aqui.", "Ở đây có một công viên.", "There is a park here.")],
        [("Tuổi, đói, khát dùng ter hoặc estar com: Tenho vinte anos. Estou com fome.", "Age, hunger and thirst use ter or estar com: Tenho vinte anos. Estou com fome.")],
        ("Mai còn đúng: ser. Mai có thể khác: estar.", "Still true tomorrow: ser. May change: estar."),
        ["verbs.ser_estar_ter_present"], (COURSE, MORPHO))

concept("present-regular",
        ("Ba nhóm động từ ở thì hiện tại", "The three verb groups in the present"),
        ("Bỏ -ar, -er, -ir rồi thêm đuôi: falo, fala; como, come; abro, abre.", "Drop -ar, -er, -ir and add the ending: falo, fala; como, come; abro, abre."),
        ("Tiếng Việt giữ nguyên \"nói\" cho mọi người; ở đây động từ đổi đuôi theo chủ ngữ. Đó là chia động từ (conjugação). Bạn chỉ cần bốn đuôi: *eu falo, você fala, nós falamos, vocês falam*. Nhóm *-er* và *-ir* dùng *-e, -em*: *come, comem; abre, abrem*. Hai nhóm này chỉ khác nhau ở *nós*: *comemos*, *abrimos*.",
         "Vietnamese keeps 'nói' for everyone; here the verb changes its ending with the subject. Four endings are enough: eu falo, você fala, nós falamos, vocês falam. The -er and -ir groups take -e, -em: come, comem; abre, abrem. They differ only with nós: comemos, abrimos."),
        [ex("Eu falo português.", "Tôi nói tiếng Bồ Đào Nha.", "I speak Portuguese."),
         ex("Você mora aqui?", "Bạn sống ở đây à?", "Do you live here?"),
         ex("Nós comemos em casa.", "Chúng tôi ăn ở nhà.", "We eat at home."),
         ex("As lojas abrem às nove.", "Các cửa hàng mở cửa lúc chín giờ.", "The shops open at nine.")],
        [("Vài động từ đổi chữ ở dạng eu: dormir → durmo, preferir → prefiro.", "Some verbs change a letter with eu: dormir → durmo, preferir → prefiro."),
         ("tem và vem là số ít; số nhiều viết têm, vêm.", "tem and vem are singular; the plural is written têm, vêm.")],
        ("Đuôi -o: tôi. Đuôi -mos: chúng tôi. Đuôi -m: nhiều người.", "-o is I, -mos is we, -m is many people."),
        ["verbs.regular_present"], (COURSE, MORPHO))

concept("persons",
        ("Ai nói với ai: eu, você, a gente", "Who speaks to whom: eu, você, a gente"),
        ("você và a gente đi với cùng một dạng động từ như ele, ela.", "você and a gente take the same verb form as ele, ela."),
        ("Tiếng Việt có anh, chị, em, cô, chú; ở Brazil *você* dùng được với hầu hết mọi người. Động từ đi với *você* giống hệt động từ đi với *ele, ela*: *você fala, ela fala*. Khi nói chuyện, người Brazil thường dùng *a gente* thay cho *nós*, và động từ ở số ít: *A gente mora aqui*. Với *eu* và *nós*, bạn có thể bỏ chủ ngữ (sujeito) vì đuôi động từ đã rõ. *Me, te, lhe* nghĩa là tôi, bạn, ông/bà khi nhận hành động; hiện giờ bạn chỉ cần nhận ra chúng.",
         "Vietnamese chooses among many words for 'you'; in Brazil você works with almost everyone. The verb for você is the verb for ele and ela: você fala, ela fala. In conversation Brazilians often say a gente for nós, with a singular verb: A gente mora aqui. With eu and nós you can drop the subject, because the ending shows it. Me, te and lhe are the object forms; for now, just recognise them."),
        [ex("Você trabalha no sábado?", "Bạn có làm việc thứ Bảy không?", "Do you work on Saturday?"),
         ex("A gente come às sete.", "Chúng tôi ăn lúc bảy giờ.", "We eat at seven."),
         ex("Moro em Recife.", "Tôi sống ở Recife.", "I live in Recife.", "bỏ eu", "no eu"),
         ex("Ela me ajuda.", "Cô ấy giúp tôi.", "She helps me.", "me đứng trước động từ", "me before the verb")],
        [("Ở vài vùng của Brazil bạn sẽ nghe tu, thường với động từ như của você: tu fala, tu vai. Dạng tu falas là chuẩn viết và là cách nói ở Bồ Đào Nha.", "In some regions of Brazil you will hear tu, often with the verb form of você: tu fala, tu vai. Tu falas is the written standard and what Portugal says.")],
        ("você = dạng của ela; a gente = chúng tôi, nhưng động từ số ít.", "você = the ela form; a gente = we, with a singular verb."),
        ["verbs.regular_present", "speaking.self_intro"])

concept("key-irregulars",
        ("Muốn, có thể, sắp: querer, poder, ir", "Want, can, going to: querer, poder, ir"),
        ("quero, posso, vou + động từ nguyên thể; động từ thứ hai không chia.", "quero, posso, vou + infinitive; the second verb does not change."),
        ("Bốn động từ này không theo quy tắc và được dùng hằng ngày: *querer: quero, quer; poder: posso, pode; ir: vou, vai; fazer: faço, faz*. Sau *quero, posso, vou*, động từ thứ hai giữ nguyên thể (infinitivo): *Posso entrar?* Tiếng Việt đặt \"sẽ\" trước động từ; ở đây *vou* làm việc đó cho những việc sắp tới: *Vou viajar amanhã*. Không thêm giới từ vào giữa.",
         "These four verbs are irregular and used every day: querer: quero, quer; poder: posso, pode; ir: vou, vai; fazer: faço, faz. After quero, posso, vou the second verb stays in the infinitive: Posso entrar? Vietnamese puts 'sẽ' before the verb; here vou does that for what comes next: Vou viajar amanhã. Nothing goes between them."),
        [ex("Quero comprar pão.", "Tôi muốn mua bánh mì.", "I want to buy bread."),
         ex("Você pode repetir?", "Bạn nhắc lại được không?", "Can you repeat that?"),
         ex("Vamos jantar às oito.", "Chúng ta sẽ ăn tối lúc tám giờ.", "We are going to have dinner at eight."),
         ex("O que você faz?", "Bạn làm nghề gì?", "What do you do?")],
        [("Khi gọi món, eu queria lịch sự hơn eu quero.", "When ordering, eu queria is more polite than eu quero.")],
        ("Động từ đầu chia, động từ sau đứng yên.", "First verb changes, second stands still."),
        ["verbs.modals_gostar", "verbs.regular_present"], (COURSE, MORPHO))

concept("gostar-de",
        ("Thích: gostar đi với de", "To like: gostar goes with de"),
        ("gosto de + danh từ hoặc động từ: Gosto de café. Gosto de dançar.", "gosto de + noun or verb: Gosto de café. Gosto de dançar."),
        ("Tiếng Việt nói thẳng \"tôi thích cà phê\"; ở đây giữa hai từ phải có *de*: *Gosto de café*. Nếu danh từ có mạo từ, *de* dính vào nó: *Gosto do Brasil*. Trước một động từ, bạn cũng dùng *de*, và động từ giữ nguyên thể: *Gosto de cozinhar*. Khi hỏi, *de* đứng đầu câu: *De que você gosta?*, khi nói thường là *Do que você gosta?* Động từ *adorar* (rất thích) và *amar* (yêu) không cần *de*.",
         "Vietnamese says 'I like coffee' directly; here de must stand between them: Gosto de café. If the noun has an article, de joins it: Gosto do Brasil. Before a verb it is also de, with the infinitive: Gosto de cozinhar. In a question de comes first: De que você gosta?, in speech usually Do que você gosta? Adorar and amar take no de."),
        [ex("Eu gosto de música.", "Tôi thích âm nhạc.", "I like music."),
         ex("Ela gosta de nadar.", "Cô ấy thích bơi.", "She likes swimming."),
         ex("Não gosto do frio.", "Tôi không thích trời lạnh.", "I don't like the cold.", "de + o", "de + o"),
         ex("Eu adoro praia.", "Tôi rất thích biển.", "I love the beach.", "adorar: không có de", "adorar: no de")],
        [("Trả lời ngắn thì không có de: – Você gosta? – Gosto.", "A short answer has no de: – Você gosta? – Gosto.")],
        ("Gosto… de! Hai từ này đi cùng nhau.", "Gosto… de! The two go together."),
        ["verbs.modals_gostar"])

concept("negation-questions",
        ("Nói \"không\" và đặt câu hỏi", "Saying no and asking questions"),
        ("não đứng trước động từ (và trước me, se nếu có); câu hỏi giữ nguyên trật tự và lên giọng.", "não stands before the verb (and before me, se if there is one); a question keeps the word order and rises."),
        ("Để nói \"không\", đặt *não* trước động từ: *Não falo inglês*. Tiếng Việt thêm \"có… không\" để hỏi; ở đây câu hỏi giống hệt câu kể, chỉ lên giọng: *Você fala inglês?* Từ để hỏi đứng đầu câu: *onde* (ở đâu), *quando* (khi nào), *quanto* (bao nhiêu), *quem* (ai), *o que* (cái gì), *como* (thế nào). Thêm *né?* ở cuối là \"phải không?\". Khi trả lời, người Brazil hay nhắc lại động từ: *Quero*, *Falo*.",
         "To say no, put não before the verb: Não falo inglês. Vietnamese frames a question with extra words; here it looks like a statement and only the voice rises: Você fala inglês? Question words come first: onde, quando, quanto, quem, o que, como. Né? at the end means 'right?'. In answers Brazilians often repeat the verb: Quero, Falo."),
        [ex("Eu não como carne.", "Tôi không ăn thịt.", "I don't eat meat."),
         ex("Onde você mora?", "Bạn sống ở đâu?", "Where do you live?"),
         ex("Você é do Vietnã, né?", "Bạn là người Việt Nam, phải không?", "You are from Vietnam, right?"),
         ex("Não, não quero.", "Không, tôi không muốn.", "No, I don't want to.", "não đầu trả lời, não sau phủ định", "first não answers, second negates")],
        [("Khi có nada hoặc nunca đứng sau động từ, vẫn giữ não: Não quero nada.", "With nada or nunca after the verb, keep não: Não quero nada.")],
        ("Não trước động từ, giọng lên ở cuối.", "Não before the verb, voice up at the end."),
        ["syntax.negation_questions"])

concept("preterite",
        ("Việc đã xong: falei, comi, fui", "Finished actions: falei, comi, fui"),
        ("Việc đã xong đổi đuôi động từ: eu falei, você falou; eu comi, você comeu.", "A finished action changes the ending: eu falei, você falou; eu comi, você comeu."),
        ("Tiếng Việt nói \"tôi đã ăn\"; ở đây chính động từ đổi dạng: *como → comi*. Thì này tên là *pretérito perfeito*. Nhóm *-ar*: *falei, falou*. Nhóm *-er*: *comi, comeu*. Nhóm *-ir*: *abri, abriu*. Vài dạng hay gặp phải nhớ riêng: *fui, foi* (đi hoặc là), *fiz, fez* (làm), *tive, teve* (có). Từ như *ontem* (hôm qua) giúp bạn nhận ra quá khứ.",
         "Vietnamese says 'tôi đã ăn'; here the verb itself changes: como → comi. The tense is called pretérito perfeito. -ar: falei, falou; -er: comi, comeu; -ir: abri, abriu. A few common forms must be learned: fui, foi (went, or was), fiz, fez (did), tive, teve (had). A word like ontem helps you spot the past."),
        [ex("Ontem eu trabalhei.", "Hôm qua tôi đã đi làm.", "Yesterday I worked."),
         ex("Ela comprou uma mala.", "Cô ấy đã mua một chiếc va li.", "She bought a suitcase."),
         ex("Eu fui ao médico.", "Tôi đã đi khám bác sĩ.", "I went to the doctor."),
         ex("O que você fez ontem?", "Hôm qua bạn đã làm gì?", "What did you do yesterday?")],
        [("Fui và foi thuộc cả ir (đi) và ser (là); câu cho biết nghĩa nào.", "Fui and foi belong to both ir and ser; the sentence tells which."),
         ("Nós falamos có thể là hiện tại hoặc quá khứ.", "Nós falamos can be present or past.")],
        ("-ei / -ou với -ar; -i / -eu với -er; -i / -iu với -ir.", "-ei / -ou for -ar; -i / -eu for -er; -i / -iu for -ir."),
        ["verbs.preterite_recognition"], (COURSE, MORPHO))

# ---------------------------------------------------------------- numbers, agreement
concept("numbers",
        ("Số đếm: chữ e ở giữa", "Numbers: e in the middle"),
        ("Hàng chục + e + hàng đơn vị: trinta e cinco. Số 1 và 2 theo giống.", "Tens + e + units: trinta e cinco. One and two follow the gender."),
        ("Từ 21 trở đi, giữa hàng chục và hàng đơn vị có *e*: *vinte e um, noventa e nove*. Tiếng Việt nói liền \"ba mươi lăm\"; ở đây là \"ba mươi và năm\": *trinta e cinco*. Từ 1 đến 100, chỉ số một và số hai (cả 21, 22…) đổi theo giống: *um livro, uma casa; dois livros, duas casas*. Đúng một trăm là *cem*. Trong số điện thoại, *seis* thường được đọc là *meia*.",
         "From 21 on, e stands between tens and units: vinte e um, noventa e nove. Vietnamese runs them together; here it is 'thirty and five': trinta e cinco. From 1 to 100 only one and two (also in 21, 22…) change with gender: um livro, uma casa; dois livros, duas casas. Exactly one hundred is cem. In phone numbers seis is often read as meia."),
        [ex("vinte e um", "hai mươi mốt", "twenty-one"),
         ex("duas mulheres", "hai người phụ nữ", "two women", "duas: giống cái", "duas: feminine"),
         ex("Tenho trinta e dois anos.", "Tôi ba mươi hai tuổi.", "I am thirty-two."),
         ex("A senha tem seis números.", "Mật khẩu có sáu chữ số.", "The password has six digits.")],
        [("Bạn sẽ thấy cả quatorze và catorze (14): hai cách viết đều đúng.", "You will see both quatorze and catorze (14): both spellings are right."),
         ("Từ 200, hàng trăm cũng đổi theo giống: duzentos, duzentas.", "From 200 the hundreds change too: duzentos, duzentas."),
         ("Ở Brazil tầng sát đất là o térreo; o primeiro andar thường là tầng ngay trên đó, biển ghi 1º. Khóa này dịch tầng theo số trên biển: segundo andar (2º) là tầng hai.", "In Brazil the ground floor is o térreo; o primeiro andar is usually the floor right above it, marked 1º. This course names a floor by the number on the sign: segundo andar (2º).")],
        ("Đọc chữ e như nhịp cầu: vinte – e – três.", "Let e be the bridge: vinte – e – três."),
        ["numbers.0_100"])

concept("time-money",
        ("Giờ, ngày và tiền", "Time, dates and money"),
        ("É uma hora, são duas horas; às oito; no sábado, na segunda; dez reais.", "É uma hora, são duas horas; às oito; no sábado, na segunda; dez reais."),
        ("Nói giờ bằng *são*: *São três horas*. Riêng một giờ, buổi trưa và nửa đêm dùng *é*: *É uma hora*. \"Lúc mấy giờ\" là *às*: *às oito e meia*; riêng *à uma*, *ao meio-dia*, *à meia-noite*. Tiếng Việt nói \"tám giờ kém mười\"; ở Brazil người ta nói *dez para as oito*. Trước tên ngày đặt *no* hoặc *na*: *no domingo, na terça*. Tiền của Brazil là *o real*, số nhiều *reais*: *R$ 5,50* đọc là *cinco reais e cinquenta*.",
         "Tell the time with são: São três horas. Only one o'clock, noon and midnight take é: É uma hora. 'At' is às: às oito e meia; but à uma, ao meio-dia, à meia-noite. Vietnamese says 'eight o'clock less ten'; Brazil says dez para as oito. Before a day put no or na: no domingo, na terça. The currency is o real, plural reais: R$ 5,50 is read cinco reais e cinquenta."),
        [ex("São nove e meia.", "Chín rưỡi.", "It is half past nine."),
         ex("A aula começa às sete.", "Lớp học bắt đầu lúc bảy giờ.", "The class starts at seven."),
         ex("Não trabalho no domingo.", "Tôi không làm việc Chủ nhật.", "I don't work on Sunday."),
         ex("O café custa seis reais.", "Cà phê giá sáu real.", "The coffee costs six reais.")],
        [("Tên tháng không có mạo từ và không viết hoa: em maio.", "Months take no article and no capital: em maio.")],
        ("Một giờ: é. Từ hai giờ: são.", "One o'clock: é. From two on: são."),
        ["vocab.time_calendar", "numbers.0_100", "speaking.give_info"])

concept("adjective-agreement",
        ("Tính từ và từ sở hữu đổi theo danh từ", "Adjectives and possessives follow the noun"),
        ("o carro novo, a casa nova, as casas novas; meu pai, minha mãe.", "o carro novo, a casa nova, as casas novas; meu pai, minha mãe."),
        ("Tính từ (adjetivo) thường đứng sau danh từ, giống tiếng Việt: *uma casa bonita* là \"một ngôi nhà đẹp\". Nhưng nó phải hợp giống và số: *-o* thành *-a* với giống cái, thêm *-s* với số nhiều. Tính từ đuôi *-e* có một dạng cho cả hai giống: *grande*, số nhiều *grandes*. Đuôi phụ âm thường cũng vậy: *feliz, azul*; nhưng *inglês → inglesa*, *trabalhador → trabalhadora*. Từ sở hữu cũng theo **vật**, không theo người: Lan nói *meu carro* và *minha casa*.",
         "Adjectives usually follow the noun, as in Vietnamese: uma casa bonita. But they agree in gender and number: -o becomes -a for the feminine and takes -s in the plural. Adjectives in -e have one form for both genders: grande, plural grandes. Those in a consonant usually too: feliz, azul; but inglês → inglesa, trabalhador → trabalhadora. Possessives also follow the thing owned, not the owner: Lan says meu carro and minha casa."),
        [ex("um quarto pequeno", "một căn phòng nhỏ", "a small room"),
         ex("uma cidade pequena", "một thành phố nhỏ", "a small city"),
         ex("Minhas irmãs são altas.", "Các chị em gái của tôi đều cao.", "My sisters are tall."),
         ex("Seu irmão está cansado?", "Anh trai bạn có mệt không?", "Is your brother tired?")],
        [("Bom hay đứng trước danh từ: um bom amigo. Giống cái của bom là boa, của mau là má.", "Bom often comes first: um bom amigo. The feminine of bom is boa, of mau it is má."),
         ("Seu cũng có thể là \"của anh ấy\"; để rõ, nói o carro dele.", "Seu can also mean 'his'; to be clear say o carro dele.")],
        ("Nhìn đuôi danh từ, rồi chép sang tính từ.", "Look at the noun's ending and copy it to the adjective."),
        ["speaking.describe", "articles.gender"])

# ---------------------------------------------------------------- sounds and spelling
concept("nasal-vowels",
        ("Nguyên âm mũi: ã, ão, im, um", "Nasal vowels: ã, ão, im, um"),
        ("Dấu ~ hoặc chữ m, n cuối âm tiết làm nguyên âm ra mũi: mão khác mau.", "A tilde, or m or n closing the syllable, makes the vowel nasal: mão is not mau."),
        ("Nguyên âm mũi (vogal nasal) cho hơi đi ra cả miệng và mũi. Chữ viết báo bằng dấu ~ (*lã, pão*) hoặc *m, n* cuối âm tiết (*sim, mundo*). Dấu ~ trông giống dấu ngã của tiếng Việt, nhưng nó không đổi cao độ của giọng. Khi chữ *m* đứng cuối, môi không khép; bạn chỉ nghe hơi ra mũi. Đổi âm mũi là đổi nghĩa: *a mão* là bàn tay, còn *mau* là xấu.",
         "A nasal vowel lets the air out through both mouth and nose. Spelling shows it with a tilde (lã, pão) or with m, n closing the syllable (sim, mundo). The tilde looks like the Vietnamese ngã tone, but it does not change the pitch. With a final m the lips stay open. Changing it changes the word: a mão is a hand, mau is bad."),
        [ex("a mão", "bàn tay", "the hand", "khác mau (xấu)", "not mau (bad)"),
         ex("a lã", "len", "wool", "khác lá (ở đó, xa)", "not lá (over there)"),
         ex("Sim, tudo bem.", "Vâng, mọi thứ ổn.", "Yes, all is well.", "sim, bem: không khép môi", "sim, bem: lips stay open"),
         ex("O mundo é grande.", "Thế giới này rộng lớn.", "The world is big.", "mudo là câm", "mudo means mute")],
        [],
        ("Bịt mũi lại: nếu âm bị nghẹt, bạn nói đúng.", "Pinch your nose: if the sound is blocked, you have it right."),
        ["pronunciation.nasal_sounds"])

concept("brazilian-sounds",
        ("Các chữ đọc khác tiếng Việt: lh, nh, r, te, l", "Letters that sound different: lh, nh, r, te, l"),
        ("rr và r đầu từ gần giống \"h\"; te, ti gần giống \"chi\"; l cuối gần giống \"u\".", "rr and initial r are close to h; te, ti to 'chi'; final l to u."),
        ("*Nh* gần giống \"nh\" tiếng Việt, đó là một lợi thế: *a galinha*. *Lh* gần giống \"li\" đọc nhanh: *a filha*. Chữ *r* đầu từ và *rr* gần giống \"h\": *a rua, o carro*; *r* giữa hai nguyên âm rung nhẹ: *caro*. Ở phần lớn Brazil, *ti* ở mọi vị trí và *te* cuối từ gần giống \"chi\"; *di* ở mọi vị trí và *de* cuối từ gần giống chữ j trong \"jeans\": *a tia, a noite; o dia, a cidade*. Chữ *l* cuối âm tiết gần giống \"u\": *o Brasil*.",
         "Nh is close to Vietnamese nh, which helps: a galinha. Lh is close to a quick 'li': a filha. Initial r and rr are close to h: a rua, o carro; r between vowels is a light tap: caro. In most of Brazil ti anywhere and final te sound close to 'chi'; di anywhere and final de are close to the j of jeans: a tia, a noite; o dia, a cidade. L closing a syllable is close to u: o Brasil."),
        [ex("o carro caro", "chiếc xe đắt tiền", "the expensive car", "rr như h, r rung nhẹ", "rr like h, r a tap"),
         ex("a filha", "con gái", "the daughter", "a fila là hàng người xếp", "a fila is a queue"),
         ex("Boa noite!", "Chào buổi tối!", "Good evening!", "te gần giống chi", "te close to chi"),
         ex("O hotel fica no Brasil.", "Khách sạn ở Brazil.", "The hotel is in Brazil.", "l cuối gần giống u", "final l close to u")],
        [("Cách đọc r và s khác nhau theo vùng; người nghe vẫn hiểu bạn.", "How r and s sound depends on the region; people will still understand you."),
         ("r cuối từ đọc nhẹ; ở động từ nguyên thể (falar, comer) nhiều người Brazil gần như bỏ hẳn.", "Final r is weak; in infinitives (falar, comer) many Brazilians almost drop it.")],
        ("Một r giữa từ: rung nhẹ. Hai rr: thở ra như h.", "One r inside a word: a tap. Two: breathe out like h."),
        ["pronunciation.nasal_sounds", "listening.familiar_words"])

concept("stress-accents",
        ("Trọng âm và các dấu", "Stress and the accents"),
        ("Thường nhấn âm tiết gần cuối; có dấu ´, ^ thì nhấn ngay chỗ đó.", "Usually stress the last but one syllable; with ´ or ^ stress that syllable."),
        ("Mỗi từ có một âm tiết (sílaba) được nói mạnh hơn. Từ đuôi *-a, -e, -o* không dấu thường nhấn âm tiết gần cuối: *casa* nhấn ở *ca*. Từ đuôi *-r, -l, -z, -i, -u* thường nhấn âm tiết cuối: *falar* nhấn ở *lar*. Có dấu ´ hoặc ^ thì nhấn ở đó: *café, você*. Dấu ở tiếng Việt là thanh; ở đây *´* cho âm mở, *^* cho âm khép: *a avó* là bà, *o avô* là ông. Chữ *ç* đọc như \"x\".",
         "One syllable of every word is said louder. Words in -a, -e, -o without a mark usually stress the last but one: casa, livro. Words in -r, -l, -z, -i, -u usually stress the last: falar, hotel. A mark shows the stress: café, você. In Vietnamese marks are tones; here ´ opens the vowel and ^ closes it: a avó is grandmother, o avô grandfather. Ç is an s sound."),
        [ex("a avó e o avô", "bà và ông", "grandmother and grandfather", "ó mở, ô khép", "ó open, ô closed"),
         ex("Ele é médico.", "Anh ấy là bác sĩ.", "He is a doctor.", "é là \"là\", e là \"và\"", "é is 'is', e is 'and'"),
         ex("o coração", "trái tim", "the heart", "ç đọc như x", "ç sounds like s"),
         ex("Você está aqui?", "Bạn ở đây à?", "Are you here?", "esta không dấu là \"này\"", "esta without a mark is 'this'")],
        [("Từ có đuôi ã, ão không có dấu khác thường nhấn ở cuối: a irmã, a estação.", "Words in ã, ão without another mark are stressed at the end: a irmã, a estação.")],
        ("Không dấu: gần cuối. Có dấu: đúng chỗ dấu.", "No mark: last but one. A mark: right there."),
        ["spelling.accents_cedilla", "writing.familiar_words"])

# ---------------------------------------------------------------- people and varieties
concept("politeness",
        ("Lịch sự: obrigado, obrigada và o senhor", "Politeness: obrigado, obrigada and o senhor"),
        ("Nam nói obrigado, nữ nói obrigada. Với người lớn tuổi: o senhor, a senhora.", "Men say obrigado, women obrigada. To an older person: o senhor, a senhora."),
        ("Lời cảm ơn theo giống của **người nói**: bạn là nữ thì nói *obrigada*. Tiếng Việt chọn anh, chị, cô, chú theo tuổi; ở Brazil chỉ có hai bậc: *você* cho hầu hết mọi người, *o senhor* và *a senhora* cho người lớn tuổi hoặc nơi trang trọng. Động từ không đổi: *você quer, o senhor quer*. Muốn đi qua hoặc hỏi một câu, nói *com licença*; làm phiền hay có lỗi thì nói *desculpe*.",
         "Thanks follow the speaker's gender: a woman says obrigada. Vietnamese picks a word for 'you' by age; Brazil has two levels: você for almost everyone, o senhor and a senhora for older people or formal places. The verb stays the same: você quer, o senhor quer. To pass or to ask something, say com licença; to apologise, desculpe."),
        [ex("Muito obrigada!", "Cảm ơn nhiều! (nữ nói)", "Thank you very much! (a woman speaks)"),
         ex("O senhor quer um café?", "Bác dùng cà phê không ạ?", "Would you like a coffee, sir?"),
         ex("Com licença, por favor.", "Xin phép cho tôi qua ạ.", "Excuse me, please."),
         ex("Desculpe, estou atrasado.", "Xin lỗi, tôi đến muộn.", "Sorry, I am late.")],
        [("Bạn bè hay nói desculpa hoặc valeu (cảm ơn, thân mật).", "Friends often say desculpa or valeu (informal thanks).")],
        ("Cảm ơn: nhìn vào chính mình. Xưng hô: nhìn người đối diện.", "Thanks: look at yourself. Address: look at the other person."),
        ["greetings.basic", "speaking.formulaic"])

concept("brazil-portugal",
        ("Brazil và Bồ Đào Nha khác nhau thế nào?", "How do Brazil and Portugal differ?"),
        ("Một ngôn ngữ, vài từ và cách đọc khác nhau; khóa học dạy cách nói của Brazil.", "One language, some different words and sounds; the course teaches Brazil's."),
        ("Người hai nước hiểu nhau, giống như người Hà Nội và người Sài Gòn. Ở Brazil bạn nghe *você fala*; ở Bồ Đào Nha, bạn bè thường nói *tu falas*. Vài đồ vật có tên khác: xe buýt là *ônibus* ở Brazil và *autocarro* ở Bồ Đào Nha. Bồ Đào Nha đọc nguyên âm yếu rất ngắn, nên lúc đầu khó nghe hơn. Khóa học dạy và phát âm theo Brazil. Từ của Bồ Đào Nha hiện trong ghi chú, và bạn gõ từ đó thì vẫn được chấp nhận.",
         "People of the two countries understand each other, like people from Hanoi and Saigon. In Brazil you hear você fala; in Portugal friends usually say tu falas. Some things have other names: a bus is ônibus in Brazil and autocarro in Portugal. Portugal swallows weak vowels, so it is harder to follow at first. The course teaches and speaks Brazilian. Portugal's words appear in notes and count when you type them."),
        [ex("Você pega o ônibus?", "Bạn đi xe buýt à?", "Do you take the bus?", "cách nói của Brazil", "Brazil"),
         ex("Estou comendo.", "Tôi đang ăn.", "I am eating.", "Bồ Đào Nha: Estou a comer.", "Portugal: Estou a comer."),
         ex("Me chamo Lan.", "Tôi tên là Lan.", "My name is Lan.", "Bồ Đào Nha: Chamo-me Lan.", "Portugal: Chamo-me Lan.")],
        [("Kỳ thi ACESSO (A1) dùng tiếng Bồ Đào Nha của châu Âu. Nếu định thi, bạn hãy nghe thêm giọng Bồ Đào Nha.", "The ACESSO exam (A1) uses European Portuguese. If you plan to take it, listen to voices from Portugal as well.")],
        ("Khác giọng, khác vài từ, vẫn một ngôn ngữ.", "Another accent, a few other words, one language."),
        ["strategy.cognates_false_friends", "vocab.places_travel"])

concept("false-friends",
        ("Từ quốc tế và \"bạn giả\"", "International words and false friends"),
        ("Từ giống tiếng Anh giúp đoán nghĩa, nhưng puxar là kéo, livraria là hiệu sách.", "English look-alikes help you guess, but puxar is to pull and livraria a bookshop."),
        ("Tiếng Việt có \"tắc xi\", \"cà phê\"; tiếng Bồ Đào Nha có *o táxi, o café*, nên bạn đoán được nhiều từ. Từ tiếng Anh đuôi *-tion* thường có đuôi *-ção* ở đây: *a informação*. Hãy đoán trước rồi kiểm tra bằng cả câu. \"Bạn giả\" (falso cognato) là từ trông quen nhưng nghĩa khác: *puxar* là kéo, *a livraria* là hiệu sách, *o parente* là họ hàng, *a pasta* là cặp tài liệu.",
         "Vietnamese borrowed 'taxi' and 'coffee' too, so you can guess many words: o táxi, o café. English -tion is often -ção: a informação. Guess first, then check against the whole sentence. A false friend looks familiar but means something else: puxar is to pull, a livraria a bookshop, o parente a relative, a pasta a folder."),
        [ex("Puxe a porta.", "Hãy kéo cửa.", "Pull the door.", "không phải đẩy", "not push"),
         ex("Meus parentes moram em Huế.", "Họ hàng của tôi sống ở Huế.", "My relatives live in Huế.", "bố mẹ là os pais", "parents are os pais"),
         ex("Estudo na biblioteca.", "Tôi học ở thư viện.", "I study at the library.", "livraria là hiệu sách", "livraria is a bookshop")],
        [("legal nghĩa là hay, tuyệt khi nói chuyện; trong văn bản luật mới là hợp pháp.", "legal means cool, nice in conversation; only in legal texts does it mean lawful.")],
        ("Câu nghe vô lý? Có thể bạn vừa gặp một \"bạn giả\".", "The sentence makes no sense? You may have met a false friend."),
        ["strategy.cognates_false_friends"])

# ---------------------------------------------------------------- paradigms (cells from morphology.json)
morph = {v["lemma"]: v["rows"] for v in json.load(open(f"{ROOT}/content/pt/lexicon/derived/morphology.json", encoding="utf-8"))["verbs"]}
ATOMS = {"inf": "inf", "pre:1s": "ind:pre:1,sg", "pre:2s": "ind:pre:2,sg", "pre:3s": "ind:pre:3,sg", "pre:1p": "ind:pre:1,pl",
         "pre:3p": "ind:pre:3,pl", "pas:1s": "ind:pas:1,sg", "pas:3s": "ind:pas:3,sg", "ger": "ger"}
IRREGULAR, REGULAR = "irregular", None
LEMMAS = [(l, IRREGULAR) for l in "ser estar ter ir fazer poder querer vir dizer dar ver saber dormir preferir sair pôr".split()] + \
         [(l, REGULAR) for l in ("falar morar trabalhar estudar gostar comprar pagar ficar chegar começar tomar precisar "
                                 "comer beber vender aprender conhecer viver abrir partir").split()]
lex = {x["lemma"]: x for x in json.load(open(f"{STAGED}/content/pt/lexicon/lexemes.json", encoding="utf-8"))["lexemes"] if x["partOfSpeech"] == "verb"}
GROUP = {"ar": "ar-regular", "er": "er-regular", "ir": "ir-regular"}
GLOSS = {"pôr": ("đặt, để", "to put"), "partir": ("khởi hành", "to depart")}
tables = 0
for lemma, group in LEMMAS:
    if lemma not in morph:
        problems.append(f"{lemma}: no morphology rows")
        continue
    cells = {}
    for cell, atom in ATOMS.items():
        # The rows list the standard form first; a colloquial or older spelling may follow (tou, vêem).
        forms = [r["mot"] for r in morph[lemma] if r["infoVer"] == atom]
        if not forms:
            problems.append(f"{lemma}: no {atom} row")
            continue
        cells[cell] = forms[0]
    if lemma in lex:
        gloss = lex[lemma]["glosses"]
        vi, en = gloss["vi"], gloss["en"]
    elif lemma in GLOSS:
        vi, en = GLOSS[lemma]
    else:
        problems.append(f"{lemma}: not in the lexicon and no gloss")
        continue
    recs.append({"paradigm": {"lemma": lemma, "gloss": {"vi": vi, "en": en}, "group": group or GROUP[lemma[-2:]], "cells": cells, "evidence": {"source": "kaikki-en"}}})
    tables += 1

# ---------------------------------------------------------------- the source registry entry (staged)
REGISTRY_ENTRY = {
    "id": "original-portuguese-course",
    "name": "Learning French with Tracy — authored pt-vi course (Brazilian Portuguese for Vietnamese speakers)",
    "kind": "authored teaching content (course pack, guidebooks, concept explanations, readings, listening scripts, speech and writing tasks, scenarios, assessment, exam-track items)",
    "license": "MIT",
    "url": "https://github.com/vansyson1308/learning-french-with-tracy",
    "attribution": "Portuguese course content for Vietnamese speakers by the Learning French with Tracy project.",
    "retrievedAt": "2026-12-22",
    "covers": ["content/courses/pt-vi.json", "content/pt/pedagogy/", "content/pt/reception/reading.json", "content/pt/reception/listening.json", "content/pt/speech/",
               "content/pt/writing/", "content/pt/interaction/", "content/pt/assessment/", "content/pt/exam/"],
    "notes": "P3d-pt: clean-room authored; Vietnamese learner-facing text pending the D-10 review. The hand-chosen lexicon is recorded under original-lexicon-etl. Ships under the repository's MIT grant like the other course packs.",
}


def write_registry():
    reg = json.load(open(f"{ROOT}/content/sources/registry.json", encoding="utf-8"))
    sources = [s for s in reg["sources"] if s["id"] != REGISTRY_ENTRY["id"]]
    at = next((i + 1 for i, s in enumerate(sources) if s["id"] == "original-korean-course"), len(sources))
    sources.insert(at, REGISTRY_ENTRY)
    reg["sources"] = sources
    path = f"{STAGED}/content/sources/registry.json"
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(reg, f, ensure_ascii=False, indent=2)
        f.write("\n")


for r in recs:
    if "id" not in r:
        continue
    for limit, field in ((700, "explanation"), (140, "shortRule")):
        if len(r[field]["vi"]) > limit:
            problems.append(f"{r['id']}: {field} {len(r[field]['vi'])} > {limit}")
    for e in r["examples"]:
        if len(e["target"].split()) > 12:
            problems.append(f"{r['id']}: example too long: {e['target']}")
if problems:
    sys.exit("\n".join(problems))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(json.dumps(r, ensure_ascii=False) for r in recs) + "\n")
write_registry()
print("concepts:", len(recs) - tables, "cards,", tables, "paradigm tables")
