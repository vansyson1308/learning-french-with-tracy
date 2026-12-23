"""content/pt/_drafts/objectives/OUTPUT.jsonl: the blueprint's construct families with Portuguese can-do statements.
CEFR alignments, categories and evidence notes keep the shape of the German course (same claim policy);
every can-do is written for Portuguese. usage: python3 -I pt-objectives.py <repo root>"""
import json, os, sys

root = sys.argv[1]
de = json.load(open(f"{root}/content/de/assessment/objectives.json", encoding="utf-8"))["objectives"]
# old id suffix → (new id suffix, title en, title vi, can-do en, can-do vi)
M = {
    "greetings.basic": ("greetings.basic", "Greetings & politeness", "Lời chào & phép lịch sự",
        "I can recognise and write everyday Brazilian Portuguese greetings and polite phrases — oi, bom dia, boa tarde, tchau, por favor, obrigado / obrigada, desculpe — and choose one that suits the moment.",
        "Tôi có thể nhận ra và viết các lời chào, câu lịch sự hằng ngày trong tiếng Bồ Đào Nha — oi, bom dia, boa tarde, tchau, por favor, obrigado / obrigada, desculpe — và chọn câu hợp với hoàn cảnh."),
    "vocab.everyday_basics": ("vocab.everyday_basics", "Everyday words", "Từ dùng hằng ngày",
        "I can understand and name the basic words of the course — people, food, animals, things at home — together with their articles.",
        "Tôi có thể hiểu và gọi tên những từ cơ bản của khóa học — người, đồ ăn, con vật, đồ trong nhà — cùng mạo từ của chúng."),
    "vocab.places_travel": ("vocab.places_travel", "Places & getting around", "Nơi chốn & đi lại",
        "I can understand common words for places and travel in writing — a cidade, a rodoviária, o hotel, a passagem, o ônibus.",
        "Tôi có thể hiểu các từ thường gặp về nơi chốn và đi lại khi đọc — a cidade, a rodoviária, o hotel, a passagem, o ônibus."),
    "vocab.time_calendar": ("vocab.time_calendar", "Time & the calendar", "Thời gian & lịch",
        "I can talk about time with o dia, a hora, a semana, o mês, o ano and the days of the week, such as segunda-feira.",
        "Tôi có thể nói về thời gian với o dia, a hora, a semana, o mês, o ano và các ngày trong tuần như segunda-feira."),
    "numbers.0_100": ("numbers.0_100", "Numbers 0-100", "Số 0-100",
        "I can understand and write the numbers from zero to cem, with e between tens and units — vinte e um — and the feminine forms uma and duas.",
        "Tôi có thể hiểu và viết các số từ zero đến cem, có e giữa hàng chục và hàng đơn vị — vinte e um — và các dạng giống cái uma, duas."),
    "reading.familiar_words": ("reading.familiar_words", "Reading words I know", "Đọc từ đã quen",
        "I can recognise Portuguese words and very short phrases I have learned when I see them written, and connect them with their meaning.",
        "Tôi có thể nhận ra các từ và cụm từ tiếng Bồ Đào Nha rất ngắn đã học khi thấy chúng trên chữ viết, và hiểu nghĩa của chúng."),
    "writing.familiar_words": ("writing.familiar_words", "Writing words I know", "Viết từ đã quen",
        "I can spell familiar Portuguese words and learned forms correctly, with ç, the tilde and the accents — o coração, a irmã, o café, você.",
        "Tôi có thể viết đúng chính tả các từ và dạng đã học, có ç, dấu ngã và các dấu khác — o coração, a irmã, o café, você."),
    "gender.articles_basic": ("articles.gender", "Gender & the articles o, a, um, uma", "Giống & mạo từ o, a, um, uma",
        "I can choose o or a, um or uma for familiar nouns, use the endings as a hint, and learn each new noun with its article.",
        "Tôi có thể chọn o hay a, um hay uma cho các danh từ quen thuộc, dựa vào đuôi từ để đoán giống, và học mỗi danh từ mới cùng mạo từ."),
    "gender.plurals_kein": ("articles.plurals", "Plurals: -s, -es, -ões, -ais", "Số nhiều: -s, -es, -ões, -ais",
        "I can form the main plurals with their article — o livro → os livros, a flor → as flores, o avião → os aviões, o hotel → os hotéis.",
        "Tôi có thể lập các dạng số nhiều chính kèm mạo từ — o livro → os livros, a flor → as flores, o avião → os aviões, o hotel → os hotéis."),
    "cases.accusative": ("articles.contractions", "Prepositions joined to articles", "Giới từ ghép với mạo từ",
        "I can join de, em, a and por to the article — do, da, no, na, ao, pelo — in short sentences about where I live and where I come from.",
        "Tôi có thể ghép de, em, a, por với mạo từ — do, da, no, na, ao, pelo — trong câu ngắn nói mình sống ở đâu và đến từ đâu."),
    "verbs.sein_haben_present": ("verbs.ser_estar_ter_present", "Ser, estar & ter in the present", "Ser, estar & ter ở thì hiện tại",
        "I can use the present of ser, estar and ter to say who I am, how I feel, where things are and what I have — sou, estou, tenho, é, está, tem.",
        "Tôi có thể dùng ser, estar và ter ở thì hiện tại để nói mình là ai, đang thế nào, đồ vật ở đâu và mình có gì — sou, estou, tenho, é, está, tem."),
    "verbs.regular_present": ("verbs.regular_present", "Regular verbs in the present", "Động từ có quy tắc ở thì hiện tại",
        "I can use common -ar, -er and -ir verbs in the present with eu, você, nós and vocês — falo, fala, falamos, falam; como; abro.",
        "Tôi có thể chia các động từ thường dùng đuôi -ar, -er, -ir ở thì hiện tại với eu, você, nós, vocês — falo, fala, falamos, falam; como; abro."),
    "word_order.verb_second": ("syntax.negation_questions", "Não & questions", "Não & câu hỏi",
        "I can put não before the verb — Não falo inglês — and ask questions with my voice or a question word — Você mora aqui? Onde fica o banco?",
        "Tôi có thể đặt não trước động từ — Não falo inglês — và hỏi bằng ngữ điệu hoặc từ để hỏi — Você mora aqui? Onde fica o banco?"),
    "verbs.separable_modal": ("verbs.modals_gostar", "Querer, poder, gostar de & ir + infinitive", "Querer, poder, gostar de & ir + động từ nguyên thể",
        "I can say what I want, can do, like and am going to do — Quero pagar, Posso entrar? Gosto de café, Vou viajar amanhã.",
        "Tôi có thể nói điều mình muốn, có thể làm, thích và sắp làm — Quero pagar, Posso entrar? Gosto de café, Vou viajar amanhã."),
    "verbs.perfekt_recognition": ("verbs.preterite_recognition", "First past forms: pretérito perfeito", "Những dạng quá khứ đầu tiên: pretérito perfeito",
        "I can recognise and use a few very common past forms — falei, comi, fui, fez — where Vietnamese adds “đã”.",
        "Tôi có thể nhận ra và dùng một số dạng quá khứ rất thông dụng — falei, comi, fui, fez — ở chỗ tiếng Việt thêm “đã”."),
    "spelling.capitals_umlaut": ("spelling.accents_cedilla", "Accents, the tilde & ç", "Các dấu, dấu ngã & ç",
        "I can write the marks that change a word — e / é, avô / avó, pão, coração — and know which syllable they make strong.",
        "Tôi có thể viết các dấu làm đổi từ — e / é, avô / avó, pão, coração — và biết âm tiết nào được nhấn."),
    "pronunciation.vowels_ch": ("pronunciation.nasal_sounds", "Nasal vowels & Brazilian sounds", "Nguyên âm mũi & các âm của Brazil",
        "I can tell nasal from plain vowels by ear — mão / mau, sim / si, lã / lá — and I know lh, nh, rr, the te / de sound and the final l.",
        "Tôi có thể nghe phân biệt nguyên âm mũi với nguyên âm thường — mão / mau, sim / si, lã / lá — và biết lh, nh, rr, âm te / de và chữ l cuối từ."),
    "strategy.cognates_compounds": ("strategy.cognates_false_friends", "International words & false friends", "Từ quốc tế & “bạn giả”",
        "I can guess new words from international words — o táxi, a internet, a música — and I watch for traps such as a pasta (folder), puxar (to pull), os parentes (relatives).",
        "Tôi có thể đoán từ mới nhờ các từ quốc tế — o táxi, a internet, a música — và để ý các “bạn giả” như a pasta (cặp tài liệu), puxar (kéo), os parentes (họ hàng)."),
    "speaking.formulaic": ("speaking.formulaic", "Saying everyday phrases", "Nói các câu quen thuộc",
        "I can say everyday greetings and polite phrases aloud — oi, tudo bem?, bom dia, obrigado / obrigada, com licença, tchau.",
        "Tôi có thể nói thành tiếng các lời chào và câu lịch sự hằng ngày — oi, tudo bem?, bom dia, obrigado / obrigada, com licença, tchau."),
    "speaking.self_intro": ("speaking.self_intro", "Introducing myself aloud", "Tự giới thiệu bằng lời nói",
        "I can introduce myself in short sentences — Meu nome é …, Sou do Vietnã, Moro em …, Falo um pouco de português, Gosto de ….",
        "Tôi có thể tự giới thiệu bằng những câu ngắn — Meu nome é …, Sou do Vietnã, Moro em …, Falo um pouco de português, Gosto de …."),
    "writing.form_filling": ("writing.form_filling", "Filling in a simple form", "Điền tờ khai đơn giản",
        "I can fill in a simple form in Portuguese — nome, sobrenome, endereço, telefone, data de nascimento and other plain facts about me.",
        "Tôi có thể điền một tờ khai đơn giản bằng tiếng Bồ Đào Nha — nome, sobrenome, endereço, telefone, data de nascimento và các thông tin khác về mình."),
    "interaction.everyday_conversation": ("interaction.everyday_conversation", "Everyday conversation", "Trò chuyện hằng ngày",
        "I can hold a very short conversation with a patient person — greet, ask and answer simple questions, say goodbye — and ask them to repeat (Pode repetir, por favor?).",
        "Tôi có thể trò chuyện rất ngắn với một người kiên nhẫn — chào, hỏi và trả lời câu đơn giản, tạm biệt — và nhờ họ nói lại (Pode repetir, por favor?)."),
    "interaction.practical_needs": ("interaction.practical_needs", "Getting everyday things done", "Giải quyết việc hằng ngày",
        "I can order, buy, ask the way, and ask the time or the price (Quanto custa?), and understand a short answer.",
        "Tôi có thể gọi món, mua hàng, hỏi đường, hỏi giờ hoặc hỏi giá (Quanto custa?) và hiểu câu trả lời ngắn."),
}
ID = {k: v[0] for k, v in M.items()}
out = []
for o in de:
    suffix = o["id"][len("de.obj."):]
    if suffix in M:
        new, te, tv, ce, cv = M[suffix]
        title, can = {"en": te, "vi": tv}, {"en": ce, "vi": cv}
    else:
        new, title = suffix, o["title"]
        # Language-neutral receptive and productive constructs: only the language name changes.
        can = {k: v.replace("German", "Portuguese").replace("tiếng Đức", "tiếng Bồ Đào Nha") for k, v in o["canDo"].items()}
    r = {**o, "id": f"pt.obj.{new}", "title": title, "canDo": can,
         "prerequisites": [f"pt.obj.{ID.get(p[len('de.obj.'):], p[len('de.obj.'):])}" for p in o["prerequisites"]]}
    if "evidenceNote" in r:
        note = r["evidenceNote"].replace("the German is never shown", "the Portuguese is never shown").replace("de.obj.", "pt.obj.")
        if suffix == "verbs.perfekt_recognition":
            note = "Introduced with a small set of high-frequency forms; the imperfect and the compound tenses are not taught at A1."
        if suffix == "cases.accusative":
            note = "de, em, a, por + article are taught as fixed joined forms; à (a + a) is recognition only at A1."
        r["evidenceNote"] = note
    out.append(r)
for r in out:
    blob = json.dumps(r, ensure_ascii=False)
    for bad in ("de.obj", "Deutsch", "German", "tiếng Đức", "Perfekt", "Umlaut"):
        if bad in blob:
            raise SystemExit(f"{r['id']}: {bad}: {blob}")
    if len(r["canDo"]["vi"]) > 220:
        raise SystemExit(f"{r['id']}: can-do {len(r['canDo']['vi'])} chars")
os.makedirs(f"{root}/content/pt/_drafts/objectives", exist_ok=True)
with open(f"{root}/content/pt/_drafts/objectives/OUTPUT.jsonl", "w", encoding="utf-8", newline="\n") as f:
    for r in out:
        f.write(json.dumps(r, ensure_ascii=False) + "\n")
print(len(out), "objectives:", " ".join(r["id"][len("pt.obj."):] for r in out))
