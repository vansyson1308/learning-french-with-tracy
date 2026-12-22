#!/usr/bin/env python3
"""DELF A1 track (P5k): writes the authored source of the track.

Run from the repository root: python3 content/fr/_drafts/_generators/fr-exam-delf.py
It replaces every record whose id starts with the delf_ prefix (clips, readings, writing
tasks, scenarios) and rewrites content/fr/exam/delf-a1.json; all other records stay as they
are. Then: bun run content:compile.

Format: content/fr/exam/FORMAT-SOURCES.md. Every item is original.
"""
import json, re, sys, unicodedata

sys.path.insert(0, "content/fr/_drafts/_generators")
from fr_exam_delf_gloss import GLOSS, NAMES, KNOWN_A1, WORD_OF  # noqa: E402
from fr_exam_delf_speech import *  # noqa: E402,F403
from fr_exam_delf_messages import *  # noqa: E402,F403

TRACK = "delf_a1"
SURF = json.load(open("content/fr/lexemes.json"))
KNOWN = set(json.load(open("src/content/writing/fr-writing.json"))["knownFrench"])
clips, readings, tasks, scenarios, items = [], [], [], [], []
forms = {"a": [], "b": []}

def O(k): return f"fr.obj.{k}"
def fold(s): return "".join(c for c in unicodedata.normalize("NFD", s.lower().replace("œ", "oe").replace("’", "'")) if unicodedata.category(c) != "Mn")
def tokens(s): return re.findall(r"[a-z]+", fold(re.sub(r"\S+@\S+", " ", s)))

# ---------------- lexemes a text leans on ----------------
VERBS = {"etre": "suis es est sommes etes sont etre", "avoir": "ai as a avons avez ont avoir", "aller": "vais vas va allons allez vont aller", "faire": "fais fait faisons faites font faire",
         "parler": "parle parles parlons parlez parler", "aimer": "aime aimes aimez aiment aimer", "habiter": "habite habites habitez habiter", "rester": "reste restez rester", "attendre": "attends attendez attendre",
         "manger": "mange manges mangez manger", "boire": "bois boit buvez boire", "ouvrir": "ouvre ouvrez ouvrir", "fermer": "ferme fermez fermer", "acheter": "achete achetez acheter", "couter": "coute couter",
         "vouloir": "voudrais voulez veux vouloir", "prendre": "prends prend prenez prennent prendre", "payer": "paie payez payer", "travailler": "travaille travaillez travailler"}
BY_WORD = {}
for surface, lid in SURF.items():
    base = fold(re.sub(r"^(le |la |l'|les )", "", surface))
    if " " in base: continue
    for w in (VERBS[base].split() if base in VERBS else [base, base + "s", base + "x"]): BY_WORD.setdefault(w, lid)
BY_WORD.pop("a", None)  # "à" folds to "a"
# Plural and feminine forms of what the course already uses are not new words.
KNOWN |= set(BY_WORD) | {w + e for w in KNOWN if len(w) > 3 for e in ("s", "x")} | {fold(w) for w in ("ouverte", "ouverts", "ouvertes", "fermée", "fermées", "blanche", "belles", "bonnes", "petits", "petites", "grandes", "pommes", "euro")}
KNOWN -= {"livre", "livres", "sans", "avant", "jaune", "jaunes"}  # only in the course's examples and stories: no lesson teaches them
def lex(*texts):
    out = []
    for t in texts:
        for w in tokens(t):
            if w in BY_WORD and BY_WORD[w] not in out: out.append(BY_WORD[w])
    return out

# ---------------- glossary of the words beyond the course ----------------
beyond, unglossed = set(), {}
FOLDED = {fold(k): k for k in GLOSS}
def gloss(text):
    """Every word of `text` outside the course's vocabulary, with its gloss, in text order. A phrase wins over its words."""
    low = re.sub(r"\S+@\S+", " ", text.replace("’", "'"))
    rows, taken = [], []
    def add(start, end, key, surface):
        if any(start < e and s0 < end for s0, e in taken): return
        taken.append((start, end))
        if key not in [r[1] for r in rows]: rows.append((start, key, surface))
        beyond.add(WORD_OF[key])
    for key in sorted((k for k in GLOSS if re.search(r"[ '-]", k)), key=len, reverse=True):
        for m in re.finditer(rf"(?<!\w){re.escape(key)}(?!\w)", low, re.I): add(m.start(), m.end(), key, m.group())
    for m in re.finditer(r"[^\W\d_]+", low):
        w, f = m.group(), fold(m.group())
        if f in KNOWN or w in NAMES or len(f) < 2: continue
        if any(s0 <= m.start() < e for s0, e in taken): continue
        if f not in FOLDED: unglossed.setdefault(w, text[:50])
        else: add(m.start(), m.end(), FOLDED[f], w)
    return [{"surface": surface[0].lower() + surface[1:], "gloss": {"vi": GLOSS[key][0], "en": GLOSS[key][1]}} for _, key, surface in sorted(rows)]

# ---------------- records ----------------
def clip(cid, kind, segs, obj, exam=True, units=3):
    clips.append({"id": cid, "kind": kind, "segments": [{"speaker": s, "text": t} for s, t in segs], "objectiveRefs": [obj], "lexemeRefs": lex(*[t for _, t in segs]), "sourceRef": "original-project",
                  "authoringSpec": {"informationUnits": units, "inferenceDemand": "locate"}, "scoredPlaybackPolicy": {"maxPlays": 2, "rate": 1}, **({"use": "exam"} if exam else {})})
def reading(rid, kind, title, paras, obj, units=5):
    text = "\n".join([title or ""] + paras)
    readings.append({"id": rid, "kind": kind, **({"title": title} if title else {}), "blocks": [{"kind": "paragraph", "text": p} for p in paras], "objectiveRefs": [obj], "lexemeRefs": lex(text),
                     "supportGlossary": [g for g in gloss(text) if g["surface"].lower() in "\n".join(paras).lower()], "sourceRef": "original-project",
                     "authoringSpec": {"informationUnits": units, "inferenceDemand": "locate"}, "use": "exam"})
    return gloss(text)

NUM = {}
def item(form, letter, task, exercise, en, obj, glossary=None):
    sec = {"h": "listening", "l": "reading", "s": "writing", "p": "speaking"}[letter]
    n = NUM[(form, letter, task)] = NUM.get((form, letter, task), 0) + 1
    slug = f"{form}_{letter}{task}_{n:02d}"
    iid = f"fr.exi.{TRACK}.{slug}"
    ex = {"type": exercise.pop("type"), "id": f"fr-exx-{TRACK}-{slug}", **exercise}
    items.append({"id": iid, "itemVersion": 1, "sectionId": sec, "taskId": f"t{task}", "exercise": ex, **({"exerciseNative": {"en": en}} if en else {}), "objectiveTargets": [obj],
                  **({"glossary": glossary} if glossary else {})})
    forms[form].append(iid)

ORDER = {"h": [1, 0, 2, 1, 2, 0], "l": [2, 0, 1, 2, 0, 1, 1]}  # where the right answer stands, in turn (the app reshuffles per sitting)
turn = {"h": 0, "l": 0}
def mcq(form, letter, task, ref, qs, obj, glossary):
    """Each question: (vi, en, right, wrong, wrong); an option is (vi, en) or a plain string for both."""
    for vi, en, *opts in qs:
        opts = [o if isinstance(o, tuple) else (o, o) for o in opts]
        at = ORDER[letter][turn[letter] % len(ORDER[letter])]; turn[letter] += 1
        wrong = opts[1:]; placed = wrong[:at] + [opts[0]] + wrong[at:]
        t = "listeningComprehension" if letter == "h" else "readingComprehension"
        item(form, letter, task, {"type": t, ("clipId" if letter == "h" else "readingId"): ref, "question": vi, "options": [{"text": o[0]} for o in placed], "correct": at},
             {"question": en, **{f"options.{i}.text": o[1] for i, o in enumerate(placed)}}, obj, glossary)

# =====================================================================
# 1. Compréhension de l'oral
# =====================================================================
INFO, ANN, DIA, FAM = O("listening.short_info"), O("listening.announcements"), O("listening.short_dialogues"), O("listening.familiar_words")
CO = {
 ("a", 1): ("message", "A", INFO,
  "Bonjour, c'est Claire, votre voisine. Jeudi, j'attends un colis, mais je suis au travail toute la journée. Vous pouvez prendre le colis pour moi, s'il vous plaît ? Le livreur passe entre dix heures et midi. Le soir, je viens chez vous avec un gâteau. Merci beaucoup !",
  [("Ai gọi điện cho bạn?", "Who is calling you?", ("Một người hàng xóm", "A neighbour"), ("Một đồng nghiệp", "A colleague"), ("Một cô giáo", "A teacher")),
   ("Thứ Năm, vì sao Claire không nhận hàng được?", "Why can't Claire take the parcel on Thursday?", ("Cô ấy đi làm", "She is at work"), ("Cô ấy đi nghỉ", "She is on holiday"), ("Cô ấy bị ốm", "She is ill")),
   ("Người giao hàng đến khoảng mấy giờ?", "When does the delivery man come?", ("Từ 10 đến 12 giờ", "Between 10 and 12"), ("Từ 8 đến 10 giờ", "Between 8 and 10"), ("Từ 12 đến 14 giờ", "Between 12 and 2 p.m.")),
   ("Buổi tối, Claire mang gì đến nhà bạn?", "What does Claire bring to your home in the evening?", ("Một cái bánh ngọt", "A cake"), ("Một gói hàng", "A parcel"), ("Một bó hoa", "Flowers"))]),
 ("a", 2): ("announcement", "A", ANN,
  "Mesdames et messieurs, votre magasin ferme dans quinze minutes. Merci de passer aux caisses avec vos achats. Demain, dimanche, nous sommes ouverts de neuf heures à treize heures. Et demain seulement, toutes les chaussures sont à moitié prix ! Merci et bonne soirée.",
  [("15 phút nữa có chuyện gì?", "What happens in 15 minutes?", ("Cửa hàng đóng cửa", "The shop closes"), ("Đợt giảm giá bắt đầu", "The sale starts"), ("Cửa hàng mở thêm một lối ra", "The shop opens another exit")),
   ("Bây giờ khách phải làm gì?", "What must customers do now?", ("Đến quầy thu ngân", "Go to the tills"), ("Đi ra bằng cửa số 15", "Leave by door 15"), ("Chờ ở lối vào", "Wait at the entrance")),
   ("Ngày mai, ở đây mở cửa lúc nào?", "When is it open tomorrow?", ("Từ 9 giờ đến 13 giờ", "From 9 a.m. to 1 p.m."), ("Từ 9 giờ đến 19 giờ", "From 9 a.m. to 7 p.m."), ("Từ 13 giờ đến 19 giờ", "From 1 p.m. to 7 p.m.")),
   ("Ngày mai, thứ gì được giảm giá?", "What is cheaper tomorrow?", ("Giày", "Shoes"), ("Áo khoác", "Coats"), ("Túi xách", "Bags"))]),
 ("a", 3): ("instruction", "A", INFO,
  "Bonjour, c'est Sophie, pour l'appartement de vacances. Demain, vous prenez la clé à la boulangerie, en bas de l'immeuble. Votre porte est bleue. Le code du wi-fi est sur la table de la cuisine. Et attention : ne fumez pas dans l'appartement, s'il vous plaît. Bonnes vacances !",
  [("Bạn lấy chìa khoá ở đâu?", "Where do you get the key?", ("Ở tiệm bánh mì", "At the bakery"), ("Ở nhà Sophie", "At Sophie's home"), ("Ở bưu điện", "At the post office")),
   ("Cửa căn hộ của bạn màu gì?", "What colour is your door?", ("Màu xanh dương", "Blue"), ("Màu trắng", "White"), ("Màu đỏ", "Red")),
   ("Mã wifi ở đâu?", "Where is the wifi code?", ("Trên bàn bếp", "On the kitchen table"), ("Trên cửa ra vào", "On the front door"), ("Trong phòng ngủ", "In the bedroom")),
   ("Trong căn hộ, bạn không được làm gì?", "What must you not do in the flat?", ("Hút thuốc", "Smoke"), ("Mang theo thú cưng", "Bring a pet"), ("Tổ chức tiệc", "Have a party"))]),
 ("b", 1): ("message", "B", INFO,
  "Bonjour, madame Tran. Ici le garage Martin. Votre voiture est prête. Vous pouvez venir aujourd'hui avant dix-huit heures ou lundi matin. Ça fait cent quatre-vingts euros. Vous pouvez payer par carte ou en espèces. Merci, et bonne journée !",
  [("Ai để lại lời nhắn?", "Who left the message?", ("Một xưởng sửa xe", "A garage"), ("Một phòng khám", "A doctor's surgery"), ("Một ngân hàng", "A bank")),
   ("Hôm nay, bà Trần có thể đến lúc nào?", "When can Ms Tran come today?", ("Trước 18 giờ", "Before 6 p.m."), ("Từ 18 đến 20 giờ", "Between 6 and 8 p.m."), ("Sau 20 giờ", "After 8 p.m.")),
   ("Bà Trần phải trả bao nhiêu tiền?", "How much must Ms Tran pay?", "180 €", "80 €", "124 €"),
   ("Bà Trần có thể trả tiền thế nào?", "How can Ms Tran pay?", ("Bằng thẻ hoặc tiền mặt", "By card or in cash"), ("Bằng thẻ hoặc séc", "By card or by cheque"), ("Bằng tiền mặt hoặc séc", "In cash or by cheque"))]),
 ("b", 2): ("announcement", "A", ANN,
  "Votre attention, s'il vous plaît. Le train de quatorze heures dix, à destination de Lille, partira aujourd'hui voie six. Attention : voie six, et pas voie deux. Les voyageurs avec un vélo montent dans la première voiture. Merci, et bon voyage !",
  [("Tàu chạy lúc mấy giờ?", "What time does the train leave?", "14:10", "14:06", "4:10"),
   ("Tàu đi đâu?", "Where does the train go?", "Lille", "Lyon", "Nice"),
   ("Hôm nay, tàu chạy ở đường ray số mấy?", "Which platform does the train leave from today?", ("Số 6", "Platform 6"), ("Số 2", "Platform 2"), ("Số 10", "Platform 10")),
   ("Hành khách có xe đạp lên toa nào?", "Which coach do passengers with a bike take?", ("Toa đầu tiên", "The first coach"), ("Toa số 2", "Coach 2"), ("Toa số 6", "Coach 6"))]),
 ("b", 3): ("instruction", "B", INFO,
  "Salut Linh, c'est Marc, du restaurant. Demain, tu commences à dix heures. Mets un pantalon noir et une chemise blanche. D'abord, tu prépares les tables avec Julie. Et mange avant de venir : la pause est à quinze heures. À demain !",
  [("Ngày mai, Linh bắt đầu làm việc lúc mấy giờ?", "What time does Linh start work tomorrow?", "10:00", "12:00", "15:00"),
   ("Linh phải mặc gì?", "What must Linh wear?", ("Quần đen và áo sơ mi trắng", "Black trousers and a white shirt"), ("Quần trắng và áo sơ mi đen", "White trousers and a black shirt"), ("Váy đen và áo sơ mi trắng", "A black skirt and a white shirt")),
   ("Việc đầu tiên của Linh là gì?", "What is Linh's first task?", ("Chuẩn bị bàn ăn", "Prepare the tables"), ("Rửa bát", "Wash the dishes"), ("Đi chợ với Julie", "Go to the market with Julie")),
   ("Linh phải làm gì trước khi đến?", "What must Linh do before coming?", ("Ăn", "Eat"), ("Gọi điện cho Marc", "Call Marc"), ("Mua một đôi giày", "Buy a pair of shoes"))]),
}
CO4 = {
 "a": ([("Hiệu thuốc", "Pharmacy", "💊"), ("Quán cà phê", "Café", "☕"), ("Nhà ga", "Train station", "🚉"), ("Hiệu sách", "Bookshop", "📚"), ("Tiệm bánh mì", "Bakery", "🥖"), ("Bưu điện", "Post office", "📮")],
  [(2, [("A", "Bonjour, un billet pour Nantes, s'il vous plaît."), ("B", "Pour aujourd'hui ?"), ("A", "Non, pour jeudi matin."), ("B", "Très bien. Ça fait quarante-deux euros.")]),
   (0, [("A", "Bonjour, monsieur. Qu'est-ce que vous avez ?"), ("B", "J'ai mal à la tête depuis hier."), ("A", "Prenez ce médicament, deux fois par jour.")]),
   (5, [("B", "Bonjour, je voudrais envoyer ce paquet au Vietnam."), ("A", "Vous avez écrit l'adresse ?"), ("B", "Oui, elle est sur le paquet."), ("A", "Alors, il arrive dans dix jours.")]),
   (4, [("B", "Bonjour, deux croissants et un grand pain, s'il vous plaît."), ("A", "Voilà. Et avec ça ?"), ("B", "C'est tout, merci.")])]),
 "b": ([("Lớp học", "Classroom", "🏫"), ("Rạp chiếu phim", "Cinema", "🎬"), ("Phòng khám", "Doctor's surgery", "🩺"), ("Khách sạn", "Hotel", "🏨"), ("Chợ hoa quả", "Fruit market", "🍊"), ("Xe taxi", "Taxi", "🚕")],
  [(4, [("A", "Elles sont belles, vos oranges ! C'est combien ?"), ("B", "Trois euros le kilo."), ("A", "Alors, un kilo, s'il vous plaît.")]),
   (5, [("B", "Bonjour ! Où allez-vous ?"), ("A", "À l'aéroport, s'il vous plaît. Mon avion part à midi."), ("B", "Pas de problème, on arrive dans vingt minutes.")]),
   (2, [("A", "Bonjour, monsieur. Où avez-vous mal ?"), ("B", "J'ai mal à la gorge."), ("A", "D'accord. Ouvrez la bouche, s'il vous plaît.")]),
   (1, [("A", "Deux places pour le film de dix-neuf heures, s'il vous plaît."), ("B", "Vous êtes étudiantes ?"), ("A", "Oui, voilà nos cartes."), ("B", "Alors, ça fait quatorze euros.")])]),
}
CO5 = {
 "a": ("B", "Salut, c'est Thomas ! Je suis au travail. Tu peux aller au marché, s'il te plaît ? Pour ce soir, il faut du riz, des tomates et un poulet. Achète aussi du fromage pour demain. Et prends un grand sac ! Merci, à ce soir.",
  [("gạo", "rice", "🍚", 1), ("trứng", "eggs", "🥚", 0), ("cà chua", "tomatoes", "🍅", 1), ("phô mai", "cheese", "🧀", 1), ("sữa", "milk", "🥛", 0)]),
 "b": ("A", "Bonjour, monsieur Pham. Ici l'hôtel du Port. Vous avez oublié des affaires dans votre chambre : un parapluie, un livre et des lunettes. Il y a aussi un téléphone sur la table. Vous pouvez passer à l'hôtel avant dix-neuf heures. Bonne journée !",
  [("chìa khoá", "a key", "🔑", 0), ("cái ô", "an umbrella", "☂️", 1), ("kính", "glasses", "👓", 1), ("túi xách", "a bag", "👜", 0), ("điện thoại", "a phone", "📱", 1)]),
}
for form in "ab":
    for task in (1, 2, 3):
        kind, voice, obj, text, qs = CO[(form, task)]
        cid = f"fr.clip.delf_{form}_h{task}"
        clip(cid, kind, [(voice, text)], obj)
        mcq(form, "h", task, cid, qs, obj, gloss(text))
    pool, dialogues = CO4[form]
    for i, (key, segs) in enumerate(dialogues):
        cid = f"fr.clip.delf_{form}_h4_{i+1:02d}"
        clip(cid, "dialogue", segs, DIA, units=2)
        item(form, "h", 4, {"type": "listeningComprehension", "clipId": cid, "question": "Hội thoại này diễn ra ở đâu?",
              "options": [{"text": f"{'ABCDEF'[j]}. {vi}", "emoji": em} for j, (vi, _, em) in enumerate(pool)], "correct": key},
             {"question": "Where does this conversation take place?", **{f"options.{j}.text": f"{'ABCDEF'[j]}. {en}" for j, (_, en, _) in enumerate(pool)}}, DIA, gloss(" ".join(t for _, t in segs)))
    voice, text, objects = CO5[form]
    cid = f"fr.clip.delf_{form}_h5"
    # Two segments: read in one go, the voice left out the last two sentences.
    cut = text.find(" Pour ce soir, il faut") if form == "a" else -1
    clip(cid, "message", [(voice, text[:cut]), (voice, text[cut + 1:])] if cut > 0 else [(voice, text)], FAM, units=5)
    for vi, en, em, heard in objects:
        item(form, "h", 5, {"type": "listeningComprehension", "clipId": cid, "question": f"{em} Bạn có nghe nói đến {vi} không?", "options": [{"text": "Có (oui)"}, {"text": "Không (non)"}], "correct": 0 if heard else 1},
             {"question": f"{em} Do you hear {en} mentioned?", "options.0.text": "Yes (oui)", "options.1.text": "No (non)"}, FAM, gloss(text))

# =====================================================================
# 2. Compréhension des écrits
# =====================================================================
MSG, NOT, TXT = O("reading.short_messages"), O("reading.notices_info"), O("reading.short_texts")
CE = {
 ("a", 1): ("message", MSG, "Mon chat", [
   "Bonjour Monsieur Tran,",
   "Je ne suis pas là la semaine prochaine. Pouvez-vous donner à manger à mon chat, s'il vous plaît ? Sa nourriture est dans la cuisine, à côté du frigo. Il mange deux fois par jour, le matin et le soir. Les clés sont dans votre boîte aux lettres. Attention : fermez bien la fenêtre, Minou aime sortir !",
   "Je rentre dimanche. Merci beaucoup !",
   "Sylvie Girard, votre voisine"],
  [("Vì sao bà Girard viết cho ông Trần?", "Why does Ms Girard write to Mr Tran?", ("Để nhờ ông cho mèo ăn", "To ask him to feed her cat"), ("Để nhờ ông tìm con mèo bị lạc", "To ask him to look for her lost cat"), ("Để cảm ơn ông đã trông mèo", "To thank him for looking after her cat")),
   ("Thức ăn của mèo ở đâu?", "Where is the cat's food?", ("Cạnh tủ lạnh", "Next to the fridge"), ("Cạnh cửa sổ", "Next to the window"), ("Trong hộp thư", "In the letterbox")),
   ("Mèo ăn khi nào?", "When does the cat eat?", ("Buổi sáng và buổi tối", "In the morning and in the evening"), ("Chỉ buổi sáng", "In the morning only"), ("Chỉ buổi tối", "In the evening only")),
   ("Ông Trần lấy chìa khoá ở đâu?", "Where does Mr Tran find the keys?", ("Trong hộp thư của ông", "In his letterbox"), ("Trong bếp của bà Girard", "In Ms Girard's kitchen"), ("Ở nhà một người hàng xóm khác", "At another neighbour's home")),
   ("Ông Trần phải nhớ làm gì?", "What must Mr Tran remember to do?", ("Đóng cửa sổ", "Close the window"), ("Cho mèo ra ngoài", "Let the cat out"), ("Gọi điện vào Chủ nhật", "Call on Sunday"))]),
 ("a", 2): ("directions", NOT, "Pour venir chez moi", [
   "Salut Minh !",
   "Pour venir chez moi, prends le bus 12 et descends à l'arrêt « Mairie ». Va tout droit dans la rue des Fleurs, jusqu'au parc. Au parc, tourne à gauche. Mon immeuble est en face de l'école, entre la boulangerie et la banque. La porte est verte. Si tu ne trouves pas, appelle-moi !",
   "À samedi, Karim"],
  [("Minh phải đi bằng phương tiện gì?", "How must Minh travel?", ("Xe buýt", "By bus"), ("Tàu điện ngầm", "By metro"), ("Xe đạp", "By bike")),
   ("Minh xuống ở đâu?", "Where does Minh get off?", ("Ở trước toà thị chính", "At the town hall"), ("Ở trước trường học", "At the school"), ("Ở trước công viên", "At the park")),
   ("Đến công viên, Minh phải làm gì?", "What must Minh do at the park?", ("Rẽ trái", "Turn left"), ("Rẽ phải", "Turn right"), ("Đi thẳng", "Go straight on")),
   ("Toà nhà của Karim ở đâu?", "Where is Karim's building?", ("Đối diện trường học", "Opposite the school"), ("Đối diện ngân hàng", "Opposite the bank"), ("Phía sau tiệm bánh mì", "Behind the bakery")),
   ("Nếu không tìm thấy nhà, Minh phải làm gì?", "What must Minh do if he cannot find the place?", ("Gọi điện cho Karim", "Call Karim"), ("Hỏi ở tiệm bánh mì", "Ask at the bakery"), ("Quay lại trạm xe buýt", "Go back to the bus stop"))]),
 ("a", 3): ("notice", NOT, "Fête de la rue des Lilas — samedi 14 juin", [
   "9 h 30 : petit déjeuner dans la cour de l'école. Café et croissants gratuits.",
   "11 h : course à pied pour les enfants. Départ devant la mairie.",
   "12 h 30 : grand repas. Apportez un plat de votre pays !",
   "15 h : match de football, parents contre enfants.",
   "De 17 h à 19 h : vente de livres et de vêtements. Prix : de 1 € à 5 €.",
   "21 h : concert sur la place. S'il pleut, le concert a lieu dans l'école."],
  [("Bữa sáng giá bao nhiêu?", "How much is breakfast?", ("Miễn phí", "It is free"), "1 €", "5 €"),
   ("Bạn mang một món ăn Việt Nam đến lúc mấy giờ?", "What time do you bring a Vietnamese dish?", "12:30", "9:30", "21:00"),
   ("Bạn muốn mua quần áo giá rẻ. Bạn đến lúc nào?", "You want to buy cheap clothes. When do you go?", ("Lúc 18 giờ", "At 6 p.m."), ("Lúc 11 giờ", "At 11 a.m."), ("Lúc 15 giờ", "At 3 p.m.")),
   ("Bạn làm việc đến 20 giờ. Bạn còn dự được hoạt động nào?", "You work until 8 p.m. What can you still go to?", ("Buổi hoà nhạc", "The concert"), ("Trận bóng đá", "The football match"), ("Buổi bán sách", "The book sale")),
   ("Nếu trời mưa thì sao?", "What happens if it rains?", ("Buổi hoà nhạc diễn ra trong trường học", "The concert is in the school"), ("Buổi hoà nhạc bị huỷ", "The concert is cancelled"), ("Buổi hoà nhạc chuyển sang Chủ nhật", "The concert moves to Sunday"))]),
 ("a", 4): ("info", TXT, "Des livres dans un bus", [
   "Près de Vannes, les petits villages n'ont pas de bibliothèque. Mais ils ont un bus jaune, avec deux mille livres ! Le bus passe dans chaque village une fois par semaine.",
   "Les enfants aiment beaucoup les bandes dessinées. Les adultes prennent surtout des romans et des livres de cuisine. C'est gratuit : il faut seulement une carte.",
   "Martine conduit le bus depuis dix ans. « J'aime mon travail, dit-elle. Je connais tout le monde et je bois souvent un café avec les gens. »",
   "En juillet et en août, le bus va aussi à la plage, avec des journaux et des jeux."],
  [("Bài báo nói về điều gì?", "What is the article about?", ("Một thư viện trên xe buýt", "A library on a bus"), ("Một xe buýt bán sách cũ", "A bus that sells old books"), ("Một thư viện mới ở Vannes", "A new library in Vannes")),
   ("Xe buýt đến mỗi làng bao lâu một lần?", "How often does the bus come to each village?", ("Mỗi tuần một lần", "Once a week"), ("Mỗi ngày một lần", "Once a day"), ("Mỗi tháng một lần", "Once a month")),
   ("Người lớn mượn nhiều nhất là gì?", "What do adults borrow most?", ("Tiểu thuyết và sách nấu ăn", "Novels and cookbooks"), ("Truyện tranh", "Comic books"), ("Báo và trò chơi", "Newspapers and games")),
   ("Để mượn sách, cần có gì?", "What do you need to borrow a book?", ("Một tấm thẻ", "A card"), ("Hai euro", "Two euros"), ("Một bức ảnh", "A photo")),
   ("Vào mùa hè, xe buýt còn đi đâu?", "Where else does the bus go in summer?", ("Ra bãi biển", "To the beach"), ("Lên núi", "To the mountains"), ("Đến các trường học", "To the schools"))]),
 ("b", 1): ("message", MSG, "Visite de vendredi", [
   "Bonjour à tous,",
   "Vendredi, nous visitons le musée de la Mer. Nous avons rendez-vous à 8 h 45 devant l'école, pas dans la classe. Le bus part à 9 h : attention à l'heure ! Apportez votre déjeuner et une bouteille d'eau. Dans le musée, on ne peut pas prendre de photos.",
   "Si vous êtes malades, écrivez-moi jeudi soir.",
   "Isabelle Morel, professeure de français"],
  [("Thứ Sáu, lớp học làm gì?", "What does the class do on Friday?", ("Đi thăm bảo tàng", "Visits a museum"), ("Đi thăm một trường khác", "Visits another school"), ("Đi xem phim", "Goes to the cinema")),
   ("Mọi người gặp nhau ở đâu?", "Where does everyone meet?", ("Trước cổng trường", "In front of the school"), ("Trong lớp học", "In the classroom"), ("Ở trạm xe buýt", "At the bus stop")),
   ("Bạn phải mang theo gì?", "What must you bring?", ("Bữa trưa và nước", "Lunch and water"), ("Máy ảnh", "A camera"), ("Tiền mua vé xe buýt", "Money for the bus")),
   ("Ở nơi đến thăm, không được làm gì?", "What is not allowed at the place they visit?", ("Chụp ảnh", "Taking photos"), ("Ăn", "Eating"), ("Chạy", "Running")),
   ("Nếu bị ốm, bạn phải làm gì?", "What must you do if you are ill?", ("Viết cho cô giáo", "Write to the teacher"), ("Gọi điện đến trường", "Call the school"), ("Đến trường lúc 9 giờ", "Come to school at 9"))]),
 ("b", 2): ("directions", NOT, "Parc des Quatre Saisons", [
   "Entrée : avenue de la Gare.",
   "À droite de l'entrée : les toilettes et les vélos à louer (4 € l'heure).",
   "À gauche de l'entrée : les jeux pour les enfants de 2 à 10 ans.",
   "Au centre du parc : le lac. Baignade interdite.",
   "Derrière le lac : le café, ouvert de 10 h à 18 h.",
   "À côté du café : le parc à chiens. Dans les autres parties du parc, les chiens sont interdits."],
  [("Bạn muốn thuê xe đạp. Bạn đi đâu?", "You want to rent a bike. Where do you go?", ("Bên phải lối vào", "To the right of the entrance"), ("Bên trái lối vào", "To the left of the entrance"), ("Phía sau hồ", "Behind the lake")),
   ("Bên trái lối vào có gì?", "What is to the left of the entrance?", ("Khu trò chơi trẻ em", "The children's play area"), ("Nhà vệ sinh", "The toilets"), ("Quán cà phê", "The café")),
   ("Ở hồ, không được làm gì?", "What is not allowed at the lake?", ("Bơi", "Swimming"), ("Câu cá", "Fishing"), ("Chèo thuyền", "Rowing")),
   ("Quán cà phê ở đâu?", "Where is the café?", ("Phía sau hồ", "Behind the lake"), ("Trước hồ", "In front of the lake"), ("Cạnh lối vào", "Next to the entrance")),
   ("Bạn đi dạo với chó. Bạn được vào chỗ nào?", "You are walking your dog. Where can you go?", ("Khu cạnh quán cà phê", "To the area next to the café"), ("Quanh hồ", "Around the lake"), ("Khu trò chơi trẻ em", "To the children's play area"))]),
 ("b", 3): ("notice", NOT, "Rue de la Paix : les magasins en août", [
   "Boulangerie Dupuis : fermée du 1er au 20 août. Réouverture le 21 août à 7 h.",
   "Pharmacie du Centre : du lundi au samedi, de 9 h à 19 h. Le dimanche, de 9 h à midi.",
   "Salon de coiffure Jean : l'après-midi, sans rendez-vous. Fermé le lundi.",
   "La Poste : en août, ouverte seulement le matin.",
   "Marché : le mercredi et le samedi, de 7 h à 13 h, place de l'Église."],
  [("Tiệm bánh mì mở cửa lại ngày nào?", "When does the bakery open again?", ("Ngày 21 tháng 8", "On 21 August"), ("Ngày 20 tháng 8", "On 20 August"), ("Ngày 1 tháng 8", "On 1 August")),
   ("Chủ nhật, hiệu thuốc đóng cửa lúc mấy giờ?", "What time does the pharmacy close on Sunday?", "12:00", "19:00", "9:00"),
   ("Bạn muốn cắt tóc mà không cần hẹn trước. Bạn đến lúc nào?", "You want a haircut without an appointment. When do you go?", ("Chiều thứ Ba", "On Tuesday afternoon"), ("Chiều thứ Hai", "On Monday afternoon"), ("Sáng thứ Ba", "On Tuesday morning")),
   ("Tháng 8, bạn có thể gửi một gói hàng lúc nào?", "When can you send a parcel in August?", ("Buổi sáng", "In the morning"), ("Buổi chiều", "In the afternoon"), ("Buổi tối", "In the evening")),
   ("Chợ họp vào những ngày nào?", "Which days is the market on?", ("Thứ Tư và thứ Bảy", "Wednesday and Saturday"), ("Thứ Ba và thứ Bảy", "Tuesday and Saturday"), ("Thứ Tư và Chủ nhật", "Wednesday and Sunday"))]),
 ("b", 4): ("info", TXT, "Un jardin sur le toit", [
   "À Marseille, vingt familles ont un jardin sur le toit de leur immeuble. Elles ont des tomates, des salades, des fleurs, et même des poules !",
   "Le dimanche matin, tout le monde travaille dans le jardin. Après, on mange ensemble à une grande table.",
   "Monsieur Haddad a 72 ans. Il donne des conseils aux jeunes. « J'habite seul, dit-il, mais ici j'ai beaucoup d'amis. »",
   "Vous voulez voir le jardin ? La visite est possible le premier samedi du mois. Elle coûte trois euros, avec un thé à la menthe."],
  [("Khu vườn ở đâu?", "Where is the garden?", ("Trên mái một toà nhà", "On the roof of a building"), ("Phía sau một toà nhà", "Behind a building"), ("Trong một trường học", "In a school")),
   ("Mọi người làm vườn khi nào?", "When does everyone work in the garden?", ("Sáng Chủ nhật", "On Sunday morning"), ("Sáng thứ Bảy", "On Saturday morning"), ("Mỗi buổi tối", "Every evening")),
   ("Ông Haddad làm gì?", "What does Mr Haddad do?", ("Ông cho người trẻ lời khuyên", "He gives young people advice"), ("Ông bán rau", "He sells vegetables"), ("Ông nấu ăn cho mọi người", "He cooks for everyone")),
   ("Khách có thể đến xem vườn khi nào?", "When can visitors see the garden?", ("Thứ Bảy đầu tiên của tháng", "On the first Saturday of the month"), ("Chủ nhật đầu tiên của tháng", "On the first Sunday of the month"), ("Mọi ngày thứ Bảy", "Every Saturday")),
   ("Giá vé 3 € gồm cả thứ gì?", "What does the 3 € price include?", ("Một tách trà", "A cup of tea"), ("Một bữa trưa", "A lunch"), ("Mấy quả cà chua", "Some tomatoes"))]),
}
for form in "ab":
    for task in (1, 2, 3, 4):
        kind, obj, title, paras, qs = CE[(form, task)]
        rid = f"fr.read.delf_{form}_l{task}"
        mcq(form, "l", task, rid, qs, obj, reading(rid, kind, title, paras, obj))

# =====================================================================
# 3. Production écrite
# =====================================================================
def T(vi, en): return {"vi": vi, "en": en}
def write(form, task, tid, fam, instr, cue, slots, mn, mx, models, obj, fields=None, also=None):
    rubric = {"requiredSlots": [{"id": s[0], "description": T(*s[1]), "variants": s[2], "cueProvided": s[3], **({"repeatable": True} if fields is None else {}), **({"refused": s[4]} if len(s) > 4 and s[4] else {}), **({"sentences": s[5]} if len(s) > 5 else {})} for s in slots], "minTokens": mn, "maxTokens": mx,
              **({"alsoKnown": also} if also else {})}
    rec = {"id": tid, "taskFamily": fam, "mode": "guided", "instruction": T(*instr), **({"cueFacts": [{"label": T(*l), "value": v} for l, v in cue]} if cue else {}),
           **({"formFields": [{"id": i, "label": l, "slotId": i} for i, l in fields]} if fields else {}), "rubric": rubric, "modelAnswers": models, "objectiveRefs": [obj],
           "lexemeRefs": lex(*models), "scoredEligibility": True, "reserved": True, "sourceRef": "original-project"}
    tasks.append(rec)
    en = {"instruction": instr[1], **{f"cueFacts.{i}.label": l[1] for i, (l, _) in enumerate(cue)}, **{f"rubric.requiredSlots.{i}.description": s[1][1] for i, s in enumerate(slots)}}
    vi_rubric = {**rubric, "requiredSlots": [{**s, "description": s["description"]["vi"]} for s in rubric["requiredSlots"]]}
    ex = {"type": "simpleForm" if fields else "guidedWriting", "writingTaskId": tid, **({} if fields else {"writingMode": "guided"}), "instruction": instr[0],
          **({"cueFacts": [{"label": l[0], "value": v} for l, v in cue]} if cue else {}), **({"fields": rec["formFields"]} if fields else {}), "rubric": vi_rubric, "modelAnswers": models}
    item(form, "s", task, ex, en, obj)

OTHER_DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "dimanche"]
def phone(n):
    short = n.replace(" ", "")
    return [n, short, n.replace(" ", "/"), f"06 {short[2:]}", f"+33{short[1:]}", f"+33 {n[1:]}", f"0033 {n[1:]}", f"+33 (0){n[1:]}", f"0033{short[1:]}"]
FORMF, SMSG = O("writing.form_filling"), O("writing.short_message")
C = {"nom": ("Họ", "Surname"), "prenom": ("Tên", "First name"), "ne": ("Ngày sinh", "Born on"), "age": ("Tuổi", "Age"), "adr": ("Địa chỉ", "Address"), "tel": ("Điện thoại", "Phone"), "mail": ("Email", "Email")}
VIETNAMESE = ["vietnamienne", "vietnamien", "vietnamiene", "vietnamyenne", "viet-namienne", "viet-namien", "vietnammienne", "vietnammien"]  # the country earns nothing in the exam; a slip that sounds the same counts
write("a", 1, "fr.write.delf_a_fiche", "simple_form",
  ("Exercice 1 — Bạn muốn học bơi ở bể bơi thành phố và phải điền phiếu đăng ký. Bạn là phụ nữ Việt Nam, làm y tá ở Lyon. Dùng thông tin trong thẻ và điền đủ mười ô bằng tiếng Pháp. Mỗi ô đúng được 1 điểm; hãy xem lại chính tả: ứng dụng so từng chữ, còn giám khảo thật bỏ qua lỗi chính tả nếu vẫn đọc ra từ đó.",
   "Exercise 1 — You want to take swimming lessons at the city pool and must fill in the registration form. You are a Vietnamese woman, and you work as a nurse in Lyon. Use the facts on the card and fill in the ten fields in French. Each right field earns 1 point. Check your spelling: the app compares letter by letter, while a real examiner forgives a slip if the word still sounds right."),
  [(C["nom"], "NGUYEN"), (C["prenom"], "Mai"), (C["ne"], "14/03/1992"), (C["adr"], "25 rue Pasteur, 69007 Lyon"), (C["tel"], "06 39 98 14 25"), (C["mail"], "mai.nguyen@exemple.fr")],
  [("nom", ("họ của bạn", "the surname"), ["Nguyen", "N'Guyen"], True), ("prenom", ("tên của bạn", "the first name"), ["Mai"], True, ["Nguyen Mai", "Mai Nguyen"]),
   ("naissance", ("ngày sinh", "the date of birth"), ["14/03/1992", "14 mars 1992", "14/03/92", "14-03-1992", "14/3/1992", "14-03-92", "14/3/92", "14 mars 92", "14 mar 1992", "14 / 03 / 1992"], True),
   ("nationalite", ("quốc tịch", "the nationality"), VIETNAMESE, False),
   ("profession", ("nghề nghiệp", "the job"), ["infirmière", "infirmier", "infermière", "infermier", "infirmiaire", "infirmère", "infermère", "enfermière", "enfermier"], False),
   ("adresse", ("số nhà và tên đường", "the house number and street"), ["25 rue Pasteur", "25 r Pasteur"], True),
   ("code", ("mã bưu chính", "the postcode"), ["69007", "69 007"], True), ("ville", ("thành phố", "the city"), ["Lyon"], True),
   ("telephone", ("số điện thoại", "the phone number"), phone("06 39 98 14 25"), True),
   ("courriel", ("địa chỉ email", "the email address"), ["mai.nguyen@exemple.fr"], True)],
  10, 60, ["Nguyen | Mai | 14/03/1992 | vietnamienne | infirmière | 25 rue Pasteur | 69007 | Lyon | 06 39 98 14 25 | mai.nguyen@exemple.fr"], FORMF,
  [("nom", "Nom"), ("prenom", "Prénom"), ("naissance", "Date de naissance"), ("nationalite", "Nationalité"), ("profession", "Profession"), ("adresse", "Adresse (numéro et rue)"), ("code", "Code postal"), ("ville", "Ville"), ("telephone", "Téléphone"), ("courriel", "Courriel")])
write("b", 1, "fr.write.delf_b_fiche", "simple_form",
  ("Exercice 1 — Bạn đăng ký một lớp học nấu món Pháp và phải điền phiếu. Bạn là nam giới người Việt Nam, làm giáo viên ở Nantes, và muốn học vào thứ Bảy. Dùng thông tin trong thẻ và điền đủ mười ô bằng tiếng Pháp. Mỗi ô đúng được 1 điểm; hãy xem lại chính tả: ứng dụng so từng chữ, còn giám khảo thật bỏ qua lỗi chính tả nếu vẫn đọc ra từ đó.",
   "Exercise 1 — You are signing up for a French cooking class and must fill in the form. You are a Vietnamese man, you work as a teacher in Nantes, and you want the class on Saturdays. Use the facts on the card and fill in the ten fields in French. Each right field earns 1 point. Check your spelling: the app compares letter by letter, while a real examiner forgives a slip if the word still sounds right."),
  [(C["nom"], "PHAM"), (C["prenom"], "Duc"), (C["age"], "35"), (C["adr"], "8 avenue Mozart, 44000 Nantes"), (C["tel"], "06 39 98 52 70"), (C["mail"], "duc.pham@exemple.fr")],
  [("nom", ("họ của bạn", "the surname"), ["Pham"], True), ("prenom", ("tên của bạn", "the first name"), ["Duc"], True, ["Pham Duc", "Duc Pham"]), ("age", ("tuổi", "the age"), ["35", "35ans"], True),
   ("nationalite", ("quốc tịch", "the nationality"), VIETNAMESE, False),
   ("profession", ("nghề nghiệp", "the job"), ["professeur", "professeure", "prof", "enseignant", "enseignante", "instituteur", "institutrice", "maître d'école", "maître", "proffesseur", "profeseur", "proffeseur"], False),
   ("adresse", ("số nhà và tên đường", "the house number and street"), ["8 avenue Mozart", "8 av Mozart", "8 ave Mozart"], True, [f"{n}8 {a} Mozart" for n in range(1, 10) for a in ("avenue", "av", "ave")]),
   ("ville", ("mã bưu chính và thành phố", "the postcode and city"), ["44000 Nantes", "Nantes 44000", "44 000 Nantes"], True),
   ("telephone", ("số điện thoại", "the phone number"), phone("06 39 98 52 70"), True),
   ("courriel", ("địa chỉ email", "the email address"), ["duc.pham@exemple.fr"], True),
   ("jour", ("ngày học đã chọn", "the chosen day"), ["samedi", "samedis", "samdi", "sammedi"], False, ["sauf samedi", "avant samedi", "après samedi", "pas samedi", "samedi ou", "ou samedi"] + [x for d in OTHER_DAYS for x in (f"samedi et {d}", f"{d} et samedi", f"samedi {d}", f"{d} samedi")])],
  10, 60, ["Pham | Duc | 35 ans | vietnamien | professeur | 8 avenue Mozart | 44000 Nantes | 06 39 98 52 70 | duc.pham@exemple.fr | samedi"], FORMF,
  [("nom", "Nom"), ("prenom", "Prénom"), ("age", "Âge"), ("nationalite", "Nationalité"), ("profession", "Profession"), ("adresse", "Adresse (numéro et rue)"), ("ville", "Code postal et ville"), ("telephone", "Téléphone"), ("courriel", "Courriel"), ("jour", "Jour du cours")])

write("a", 2, "fr.write.delf_a_message", "short_message",
  ("Exercice 2 — Bạn vừa chuyển đến nhà mới. Hãy viết cho một người bạn Pháp là Camille: nói rằng bạn có nhà mới, tả ngôi nhà, và mời Camille đến ăn tối. Có lời chào và lời chào kết. Viết ít nhất 40 từ; dưới 20 từ thì được 0 điểm, như trong kỳ thi thật. Ứng dụng chỉ tìm xem bạn đã nói đủ các ý chưa; nó không biết câu viết đúng hay sai.",
   "Exercise 2 — You have just moved. Write to your French friend Camille: say that you have a new home, describe it, and invite Camille to dinner. Start with a greeting and end with a closing. Write at least 40 words; fewer than 20 words earn 0 points, as in the real exam. The app only looks for these points; it cannot tell whether your French is correct."),
  [],
  [("greeting", ("lời chào", "a greeting"), GREET, False), ("home", ("tin bạn có nhà mới", "the news of your new home"), HOME, False, [], HOME_S), ("describe", ("một câu tả ngôi nhà", "something that describes it"), DESCRIBE, False, [], DESCRIBE_S),
   ("invite", ("lời mời ăn tối", "the invitation to dinner"), INVITE, False, [], INVITE_S), ("closing", ("lời chào kết", "a closing"), CLOSE, False, [], CLOSE_AT_END)],
  40, 120, ["Salut Camille ! Comment vas-tu ? J'ai un nouvel appartement à Lyon. Il est petit mais très calme. Il y a une chambre, une cuisine et un beau balcon. Il est à côté du parc. Tu veux venir dîner chez moi samedi soir ? Je fais un repas vietnamien. À bientôt ! Mai",
            "Chère Camille, je t'écris de ma nouvelle maison ! Elle est grande et elle a un jardin avec des fleurs. J'ai deux chambres et une grande cuisine. Est-ce que tu es libre dimanche ? Je t'invite à dîner à dix-neuf heures. J'habite au 12 rue du Port. Bises, Duc"], SMSG, None, KNOWN_A1)
write("b", 2, "fr.write.delf_b_message", "short_message",
  ("Exercice 2 — Hôm nay bạn bị ốm. Hãy viết cho Julien, bạn cùng lớp tiếng Pháp: nói rằng bạn không đến lớp được, tả bạn thấy trong người thế nào, và hỏi bài tập về nhà. Có lời chào và lời chào kết. Viết ít nhất 40 từ; dưới 20 từ thì được 0 điểm, như trong kỳ thi thật. Ứng dụng chỉ tìm xem bạn đã nói đủ các ý chưa; nó không biết câu viết đúng hay sai.",
   "Exercise 2 — You are ill today. Write to Julien, who is in your French class: say that you cannot come to class, describe how you feel, and ask what the homework is. Start with a greeting and end with a closing. Write at least 40 words; fewer than 20 words earn 0 points, as in the real exam. The app only looks for these points; it cannot tell whether your French is correct."),
  [],
  [("greeting", ("lời chào", "a greeting"), GREET, False), ("absent", ("tin bạn không đến lớp", "that you are not coming to class"), ABSENT, False, [], ABSENT_S), ("health", ("bạn thấy trong người thế nào", "how you feel"), HEALTH, False, NOT_ME, HEALTH_S),
   ("homework", ("câu hỏi về bài tập", "the question about the homework"), HOMEWORK, False, NOT_ASKED, HOMEWORK_S), ("closing", ("lời chào kết", "a closing"), CLOSE, False, [], CLOSE_AT_END)],
  40, 120, ["Bonjour Julien ! Aujourd'hui, je ne peux pas venir au cours de français. Je suis malade : j'ai mal à la tête et j'ai de la fièvre. Je reste au lit et je bois du thé. Qu'est-ce que nous avons comme devoirs ? Merci beaucoup et à lundi ! Mai",
            "Salut Julien, ça va ? Moi, ça ne va pas bien. J'ai un gros rhume et j'ai mal à la gorge. Je ne vais pas en classe ce soir, je reste à la maison. Tu peux m'envoyer les exercices, s'il te plaît ? J'espère revenir mardi. Bonne soirée, Duc"], SMSG, None, KNOWN_A1)

# =====================================================================
# 4. Production orale
# =====================================================================
CONV, PRAC = O("interaction.everyday_conversation"), O("interaction.practical_needs")
MISS_EXAM = "Ce n'est pas grave. On s'arrête là. Merci !"
MISS_SHOP = "Désolé, je ne comprends pas. Bonne journée !"
def scenario(form, task, slug, fam, obj, title, goal, voice, steps, end, miss):
    base, sid = f"fr.clip.ix_delf_{form}_{slug}", f"fr.scenario.delf_{form}_{slug}"
    def pclip(cid, text):
        if not any(c["id"] == cid for c in clips): clip(cid, "message", [(voice, text)], obj, exam=False, units=1)
        return cid
    miss_id = pclip("fr.clip.ix_delf_miss_exam" if miss == MISS_EXAM else f"{base}_miss", miss)
    nodes = {"t_miss": {"kind": "terminal", "id": "t_miss", "outcome": "goal_not_met", "text": miss, "clipId": miss_id}}
    spoken = []
    for i, st in enumerate(steps):
        nxt = f"p{i+1}" if i + 1 < len(steps) else "t_ok"
        spoken += [st["say"], st["again"]]
        nodes[f"p{i}"] = {"kind": "partner", "id": f"p{i}", "text": st["say"], "clipId": pclip(f"{base}_{i}", st["say"]), "rephraseText": st["again"], "rephraseClipId": pclip(f"{base}_{i}_s", st["again"]), "next": f"l{i}"}
        exp = [{"intent": st["intent"], "acceptedVariants": st["ok"], "requiredConcepts": st["need"], **({"refusedConcepts": st["not"]} if "not" in st else {}), "next": nxt}]
        # A second, looser way to say the same, which refuses what answers another question.
        exp += [{"intent": f"{st['intent']}_{k + 2}", "acceptedVariants": [say], "requiredConcepts": need, "refusedConcepts": no, "next": nxt} for k, (say, need, no) in enumerate(st.get("also", []))]
        # Not understood twice: the examiner goes on, so one turn never costs the rest.
        lost = f"p{i+1}" if i + 1 < len(steps) else "t_miss"
        nodes[f"l{i}"] = {"kind": "learner", "id": f"l{i}", "prompt": T(*st["do"]), "expected": exp, "noMatchNext": f"r{i}", "scored": True}
        nodes[f"r{i}"] = {"kind": "partner", "id": f"r{i}", "text": st["again"], "clipId": f"{base}_{i}_s", "next": f"l{i}b"}
        nodes[f"l{i}b"] = {"kind": "learner", "id": f"l{i}b", "prompt": T(*st["do"]), "expected": [{**e, "acceptedVariants": e["acceptedVariants"] + (st.get("okb", []) if k == 0 else [])} for k, e in enumerate(exp)], "noMatchNext": lost, "scored": False}
    nodes["t_ok"] = {"kind": "terminal", "id": "t_ok", "outcome": "goal_met", "text": end, "clipId": pclip(f"{base}_end", end)}
    scenarios.append({"id": sid, "title": T(*title), "goal": T(*goal), "taskFamily": fam, "objectiveRefs": [obj], "startNodeId": "p0", "nodes": nodes,
                      "support": {"allowRepeat": True, "allowRephrase": True}, "reserved": True, "sourceRef": "original-project"})
    item(form, "p", task, {"type": "interactionScenario", "scenarioId": sid}, None, obj, gloss(" ".join(spoken + [end])))

EXAMINER = ("Giám khảo hỏi bạn bốn câu về bản thân. Hãy trả lời về chính bạn, bằng câu ngắn.", "The examiner asks you four questions about yourself. Answer about yourself, in short sentences.")
CARDS = ("Bạn muốn biết về giám khảo. Với mỗi thẻ từ, hãy đặt một câu hỏi (dùng vous). Ở đây có bốn thẻ; kỳ thi thật có sáu.", "You want to get to know the examiner. Ask one question for each word card (use vous). There are four cards here; the real exam has six.")
POLITE = (" Nhớ nói lịch sự (bonjour, s'il vous plaît, merci): ứng dụng không chấm điều này, nhưng giám khảo thật có chấm.", " Be polite (bonjour, s'il vous plaît, merci): the app does not mark it, but a real examiner does.")
NEXT_PART = "Très bien, merci. On passe à la deuxième partie."
NOT_WEEKEND = ["je ne sais pas", "je travaille dans", "je travaille au", "je travaille à", "je suis cuisinier", "je suis cuisinière", "je suis professeur", "j'habite", "je m'appelle", "je n'aime pas", "mon travail"]
scenario("a", 1, "entretien", "conversation", CONV, ("Phần 1 — Phỏng vấn (entretien dirigé)", "Part 1 — Guided interview (entretien dirigé)"), EXAMINER, "A",
  [{"say": "Bonjour ! Asseyez-vous. Comment vous appelez-vous ?", "again": "Quel est votre nom, s'il vous plaît ?", "do": ("Hãy nói tên bạn.", "Say your name."), "intent": "give_name",
    "ok": ["Je m'appelle Mai.", "Bonjour, je m'appelle Mai Nguyen.", "Je suis Mai.", "Moi, c'est Mai.", "Mon nom est Nguyen.", "Mon prénom est Mai.", "Mon nom de famille est Nguyen.", "On m'appelle Lan.", "Mai Nguyen."],
    "need": [NAME_FRAMES], "not": ["comment"],
    "also": [("C'est Mai.", [SURNAMES + GIVEN + WEST], OTHERS + ["né", "née", "en mai", "j'habite", "au", "comment"]),
             ("Je suis Camille.", [["je suis"]], NATIONS + JOBS + STATES)]},
   {"say": "Et quelle est votre nationalité ?", "again": "Vous venez de quel pays ?", "do": ("Hãy nói quốc tịch của bạn, hoặc nói bạn đến từ nước nào.", "Say your nationality, or the country you come from."), "intent": "give_nationality",
    "ok": ["Je suis vietnamienne.", "Je suis vietnamien.", "Je viens du Vietnam.", "Ma nationalité est vietnamienne.", "Je suis de nationalité vietnamienne.", "J'ai la nationalité vietnamienne.", "Le Vietnam.", "Mon pays, c'est le Vietnam."],
    "need": [["je suis", "nationalité", "je viens", "mon pays", "d'origine", "né", "née", "nous sommes"], NATIONS + COUNTRIES + TOWNS], "not": NOT_COMING + ["restaurant", "cuisine"],
    "also": [("Vietnamienne.", [NATIONS + COUNTRIES + TOWNS], OTHERS + ["je parle", "j'aime", "j'adore", "j'apprends", "je comprends", "cuisine", "restaurant", "plat", "j'habite", "je travaille", "je vais", "je viens", "pizza", "je mange"]),
             ("Je viens d'un petit pays.", [["je viens du", "je viens de", "je viens des", "je viens d'", "mon pays", "je suis de", "je suis d'origine"]], NOT_COMING + ["fatigué", "travail"])]},
   {"say": "Qu'est-ce que vous faites dans la vie ?", "again": "Vous travaillez ? Vous faites des études ?", "do": ("Hãy nói nghề nghiệp hoặc việc học của bạn.", "Say what your job is, or what you study."), "intent": "give_job",
    "ok": ["Je suis infirmière.", "Je suis étudiant.", "Je suis étudiante.", "Je travaille dans un restaurant.", "Je suis professeur.", "Je ne travaille pas.", "Je suis retraité.", "J'étudie le français.", "Informaticien.", "Je n'ai pas de travail."],
    "need": [JOB_FRAMES],
    "also": [("Je suis serveuse.", [["je suis"], JOBS], ["marié avec", "mariée avec"]), ("Coiffeuse.", [JOBS], OTHERS + ["marié avec", "mariée avec", "j'aime", "je voudrais", "je cherche un"]),
             ("Je suis fleuriste.", [["je suis"]], NATIONS + STATES + GIVEN + SURNAMES + WEST),
             ("Dans un restaurant.", [IN, WORKPLACES], OTHERS + ["je voudrais", "j'aime", "je vais", "je mange", "je dîne", "je cherche", "j'habite", "le week-end", "vous"])]},
   {"say": "Et le week-end, qu'est-ce que vous aimez faire ?", "again": "Que faites-vous le samedi et le dimanche ?", "do": ("Hãy nói bạn thích làm gì vào cuối tuần.", "Say what you like doing at the weekend."), "intent": "give_leisure",
    "ok": ["J'aime lire et écouter de la musique.", "Le week-end, je vais au parc.", "Je fais du sport.", "J'aime cuisiner.", "Je me promène avec mes enfants.", "Je regarde des films.", "Je dors !", "Du sport.", "Voir des amis."],
    "need": [LEISURE], "not": NOT_WEEKEND + THIRD_DOES,
    "also": [("Mon mari regarde la télé et je lis.", [LEISURE, ["je", "j'", "on", "nous"]], NOT_WEEKEND),
             ("Je rends visite à ma sœur.", [["je", "j'", "on", "nous"]], NOT_LEISURE + ["mon travail", "nous sommes", "on est", "vous"])]}],
  NEXT_PART, MISS_EXAM)
scenario("b", 1, "entretien", "conversation", CONV, ("Phần 1 — Phỏng vấn (entretien dirigé)", "Part 1 — Guided interview (entretien dirigé)"), EXAMINER, "A",
  [{"say": "Bonjour ! On commence. Vous avez quel âge ?", "again": "Quel âge avez-vous ?", "do": ("Hãy nói tuổi của bạn.", "Say how old you are."), "intent": "give_age",
    "ok": ["J'ai trente-deux ans.", "J'ai vingt-cinq ans.", "Trente-deux ans.", "J'ai 45 ans.", "J'ai soixante ans."] + BARE_AGES, "need": [AGES], "not": NOT_AGE,
    "also": [("Bientôt quarante ans.", [YEARS], OTHERS + NOT_AGE + [f"je suis {n}" for n in ("dix", "vingt", "trente", "quarante", "cinquante", "soixante", "quatre-vingt")] + ["depuis", "il a", "elle a", "il y a", "pendant", "un fils", "une fille", "un enfant", "deux enfants", "j'habite", "dans"])]},
   {"say": "Vous habitez où ?", "again": "Dans quelle ville habitez-vous ?", "do": ("Hãy nói bạn sống ở đâu.", "Say where you live."), "intent": "give_home",
    "ok": ["J'habite à Lyon.", "J'habite à Hanoï, au Vietnam.", "Je vis à Paris.", "J'habite dans un petit village.", "J'habite près de Nantes.", "À Hanoï.", "Bordeaux."],
    "need": [["j'habite", "je vis", "nous habitons", "nous vivons", "on habite", "on vit", "ma maison est", "mon appartement est", "notre maison est", "je loge"], PLACE], "not": ["à la maison"],
    "also": [("Chez mes parents.", [["chez mes parents", "chez ma", "chez mon", "chez un ami", "chez une amie", "chez des amis", "chez mes beaux-parents"]], ["je vais", "je suis", "je mange", "hier", "vous", "il habite", "elle habite"]),
             ("À Colmar.", [TOWNS + REGIONS + ["dans un petit village", "dans une grande ville", "dans la ville", "foyer", "résidence", "cité universitaire", "village", "à la campagne", "à la montagne", "rue", "arrondissement", "au vietnam", "en france", "vietnam", "en ville", "au centre", "centre-ville", "dans le centre", "en banlieue", "banlieue", "à", "près de", "près du", "près d'", "à côté de", "à côté du", "dans le nord", "dans le sud", "dans un village", "dans une petite ville", "dans une ville", "dans le quartier"]],
              OTHERS_LIVE + ["à la maison", "je travaille", "je vais", "j'étudie", "je suis né", "je suis née", "je viens", "j'aime", "heure", "heures", "pied", "vélo", "midi", "bientôt", "demain", "samedi", "dimanche", "lundi", "il habite", "elle habite", "vous", "je pars", "ans"])]},
   {"say": "Parlez-moi de votre famille.", "again": "Vous avez des enfants, des frères ou des sœurs ?", "do": ("Hãy nói một câu về gia đình bạn.", "Say something about your family."), "intent": "give_family",
    "ok": ["J'ai deux enfants.", "J'ai un frère et une sœur.", "Je suis mariée et j'ai un fils.", "Je n'ai pas d'enfants.", "Ma famille est au Vietnam.", "Nous sommes cinq.", "J'habite avec mes parents.", "Je suis célibataire.", "Je n'ai pas de famille en France.", "Je n'ai pas de frère.", "Je n'ai pas de sœur.", "Je n'ai pas de frères et sœurs.", "Je ne suis pas marié.", "Je ne suis pas mariée.",
           "Oui, un.", "Oui, une.", "Oui, deux.", "Oui, trois.", "Oui, quatre.", "Oui, j'en ai deux.", "Oui, j'en ai un.", "J'en ai deux.", "Non, je n'en ai pas.", "Non, pas d'enfants.", "Non, pas encore.", "Pas encore."],
    "okb": ["Oui.", "Non."],
    "need": [FAMILY]},
   {"say": "Quelles langues parlez-vous ?", "again": "Vous parlez vietnamien ? Anglais ?", "do": ("Hãy nói bạn nói được những thứ tiếng nào.", "Say which languages you speak."), "intent": "give_languages",
    "ok": ["Je parle vietnamien et un peu français.", "Je parle vietnamien.", "Vietnamien et anglais.", "Je parle anglais et j'apprends le français.",
           "Oui, les deux.", "Les deux.", "Oui, je parle les deux.", "Oui, un peu.", "Un peu."],
    "need": [["je parle", "on parle", "nous parlons", "je comprends", "j'apprends", "j'étudie", "je connais", "ma langue", "langue maternelle", "je sais parler"], LANGS],
    "also": [("Vietnamien, bien sûr.", [LANGS], OTHERS + ["je suis", "j'aime", "j'adore", "je mange", "cuisine", "restaurant", "plat", "livre", "livres", "film", "films", "voiture", "chanson"]),
             ("Je parle trois langues.", [["je parle", "on parle", "nous parlons", "je connais"], ["2 langues", "3 langues", "4 langues", "5 langues", "plusieurs langues"]], OTHERS)]}],
  NEXT_PART, MISS_EXAM)

def card(vi, en): return (f"Thẻ từ: « {vi[0]} » ({vi[1]}). Hãy hỏi giám khảo một câu về chủ đề này.", f"Word card: \"{vi[0]}\" ({en}). Ask the examiner a question about it.")
def about(topic, never=()):
    """A question about the card: a form only a question has, or any question word when the sentence is not about the speaker."""
    return {"need": [topic, STRONG], **({"not": list(never)} if never else {}), "also": [(None, [topic, ASK], STATEMENT + list(never))]}
def question(say, again, vi, en, intent, ok, vous, topic, never=(), extra=()):
    st = {"say": say, "again": again, "do": card(vi, en), "intent": intent, "ok": ok, **about(topic, never)}
    st["also"] = [(vous, need, no) for _, need, no in st["also"]] + list(extra)
    return st
scenario("a", 2, "echange", "information_exchange", CONV, ("Phần 2 — Trao đổi thông tin (échange d'informations)", "Part 2 — Exchange of information (échange d'informations)"), CARDS, "A",
  [question("Maintenant, vous me posez des questions. Première carte : enfants.", "Posez-moi une question avec le mot enfants.", ("enfants", "con cái"), "children", "ask_children",
     ["Vous avez des enfants ?", "Est-ce que vous avez des enfants ?", "Avez-vous des enfants ?", "Combien d'enfants avez-vous ?", "Vous avez combien d'enfants ?", "Comment s'appellent vos enfants ?", "Combien d'enfants ?"], "Vous adorez les enfants ?", CHILDREN),
   question("J'ai deux enfants : Léo et Emma. Deuxième carte : sport.", "Et une question avec le mot sport ?", ("sport", "thể thao"), "sport", "ask_sport",
     ["Vous faites du sport ?", "Est-ce que vous aimez le sport ?", "Quel sport faites-vous ?", "Quel est votre sport préféré ?", "Vous jouez au football ?", "Vous aimez nager ?"], "Vous adorez le sport ?", SPORT),
   question("Je fais du vélo le dimanche. Troisième carte : maison.", "Et une question avec le mot maison ?", ("maison", "ngôi nhà"), "house", "ask_house",
     ["Vous avez une maison ?", "Est-ce que vous habitez dans une maison ?", "Votre maison est grande ?", "Où est votre maison ?", "Il y a combien de pièces dans votre maison ?", "La maison est grande ?", "Il y a un jardin ?"], "Vous cherchez une maison ?", HOUSE),
   question("J'habite dans une petite maison avec un jardin. Dernière carte : petit déjeuner.", "Et une question avec les mots petit déjeuner ?", ("petit déjeuner", "bữa sáng"), "breakfast", "ask_breakfast",
     ["Qu'est-ce que vous mangez au petit déjeuner ?", "Vous prenez un petit déjeuner ?", "À quelle heure prenez-vous le petit déjeuner ?", "Que mangez-vous le matin ?", "Vous buvez du café le matin ?", "Au petit déjeuner, thé ou café ?"], "Vous préparez le petit déjeuner ?", BREAKFAST,
     extra=[("Que buvez-vous le matin ?", [["matin"], EATING, ASK], STATEMENT + ["le soir", "à midi", "travaillez"]), ("Le matin, thé ou café ?", [["matin"], ["thé ou café", "café ou thé", "thé ou du café", "café ou du thé"]], STATEMENT + ["le soir"]),
            ("Vous mangez du pain ?", [["vous mangez", "mangez-vous", "vous buvez", "buvez-vous", "vous prenez", "prenez-vous", "vous aimez", "aimez-vous", "vous préférez", "préférez-vous"], BREAKFAST_FOOD], STATEMENT + ["le soir", "à midi", "au dîner"])])],
  "Le matin, je prends un café et du pain. Merci pour vos questions !", MISS_EXAM)
scenario("b", 2, "echange", "information_exchange", CONV, ("Phần 2 — Trao đổi thông tin (échange d'informations)", "Part 2 — Exchange of information (échange d'informations)"), CARDS, "A",
  [question("Maintenant, vous me posez des questions. Première carte : musique.", "Posez-moi une question avec le mot musique.", ("musique", "âm nhạc"), "music", "ask_music",
     ["Vous aimez la musique ?", "Est-ce que vous écoutez de la musique ?", "Quelle musique aimez-vous ?", "Quelle est votre musique préférée ?", "Vous jouez de la guitare ?", "Vous aimez chanter ?"], "Vous adorez la musique ?", MUSIC),
   question("J'écoute de la musique tous les soirs. Deuxième carte : animal.", "Et une question avec le mot animal ?", ("animal", "con vật"), "animal", "ask_pet",
     ["Vous avez un animal ?", "Est-ce que vous avez un chat ?", "Vous aimez les animaux ?", "Quel est votre animal préféré ?", "Avez-vous un chien ?"], "Vous adorez les animaux ?", PETS, never=("mangez", "manger", "vous êtes un")),
   question("J'ai un vieux chat, il s'appelle Félix. Troisième carte : cuisine.", "Et une question avec le mot cuisine ?", ("cuisine", "nấu ăn, món ăn"), "cooking, food", "ask_cooking",
     ["Vous aimez la cuisine vietnamienne ?", "Est-ce que vous faites la cuisine ?", "Vous cuisinez souvent ?", "Quel est votre plat préféré ?", "Qui fait la cuisine chez vous ?", "Quel plat aimez-vous ?", "La cuisine française est difficile ?"], "Vous adorez la cuisine ?", COOKING),
   question("J'aime la cuisine vietnamienne et je prépare souvent une soupe. Dernière carte : vacances.", "Et une question avec le mot vacances ?", ("vacances", "kỳ nghỉ"), "holidays", "ask_holidays",
     ["Où allez-vous en vacances ?", "Vous partez en vacances cet été ?", "Quand est-ce que vous partez en vacances ?", "Vous aimez les vacances à la mer ?", "Avec qui partez-vous en vacances ?", "On part en vacances ?"], "Vous adorez les vacances ?", HOLIDAYS)],
  "En août, je vais à la mer. Merci pour vos questions !", MISS_EXAM)

PRICE_NOT = ["combien êtes-vous", "vous êtes combien", "combien de temps", "combien de fleurs", "combien de vélos", "combien de jours", "combien d'heures", *[f"combien de {n}" for n in ("roses", "bouquets", "tulipes", "couleurs", "personnes", "minutes", "places", "vélo", "magasins", "kilomètres")], "le prix est"]
scenario("a", 3, "fleurs", "transaction", PRAC, ("Phần 3 — Đóng vai: ở tiệm hoa (dialogue simulé)", "Part 3 — Role play: at the flower shop (dialogue simulé)"),
  ("Bạn ở tiệm hoa. Hãy mua một bó hoa màu vàng, hỏi giá và trả bằng thẻ." + POLITE[0], "You are in a flower shop. Buy a yellow bouquet, ask the price and pay by card." + POLITE[1]), "B",
  [{"say": "Bonjour ! Je vous écoute.", "again": "Qu'est-ce que vous voulez acheter ?", "do": ("💐 Hãy chào và nói bạn muốn mua một bó hoa.", "💐 Say hello and say that you want to buy a bunch of flowers."), "intent": "ask_flowers",
    "ok": ["Bonjour, je voudrais un bouquet, s'il vous plaît.", "Je voudrais des fleurs, s'il vous plaît.", "Un bouquet de fleurs, s'il vous plaît.", "Je cherche des fleurs pour une amie."], "need": [FLOWERS], "not": MINE,
    "also": [("Je voudrais un bouquet pas trop cher.", [CHEAP], MINE)]},
   {"say": "Nous avons des fleurs rouges et des fleurs jaunes. Vous préférez quelle couleur ?", "again": "Quelle couleur ? Rouge ou jaune ?", "do": ("🟡 Hãy nói bạn muốn hoa màu vàng.", "🟡 Say that you want the yellow ones."), "intent": "choose_colour",
    "ok": ["Jaune, s'il vous plaît.", "Je préfère les jaunes.", "Les fleurs jaunes, s'il vous plaît.", "Je voudrais des fleurs jaunes.", "Le jaune.", "Je préfère les jaunes aux rouges."], "need": [["jaune", "jaunes"]], "not": ["rouge", "rouges", "jaune non", "jaunes non", "moche", "moches", "je déteste", "ne sont pas", "n'est pas", "je n'aime pas"],
    "also": [("Les jaunes sont plus belles que les rouges.", [["jaune", "jaunes"], ["plus belles", "plus beaux", "plus jolies", "plus beau", "plus joli", "mieux", "mais les jaunes", "mais le jaune", "mais jaune", "mais je prends les jaunes", "mais je préfère les jaunes", "mais je préfère le jaune", "mais je voudrais les jaunes", "rouge non", "rouges non", "non jaune", "pas rouge", "pas les rouges", "pas le rouge", "pas de rouges", "pas de rouge"]],
              ["que les jaunes", "que le jaune", "aux jaunes", "au jaune", "mais les rouges", "mais le rouge", "mais rouge", "mais je prends les rouges", "mais je préfère les rouges", "mais je préfère le rouge", "mais je voudrais les rouges", "les deux", "je déteste"])]},
   {"say": "Voilà un beau bouquet. Vous voulez autre chose ?", "again": "Vous voulez autre chose ?", "do": ("💶 Hãy nói thế là đủ, và hỏi giá tiền.", "💶 Say that is all, and ask how much it is."), "intent": "ask_price",
    "ok": ["C'est tout, merci. Ça fait combien ?", "Non merci. C'est combien ?", "Combien ça coûte ?", "Je vous dois combien ?", "Quel est le prix du bouquet ?", "Le prix est de combien ?", "Je voudrais payer, s'il vous plaît."], "need": [HOWMUCH], "not": PRICE_NOT},
   {"say": "Ça fait dix-huit euros. Vous payez comment ?", "again": "Dix-huit euros. Par carte ou en espèces ?", "do": ("💳 Hãy nói bạn trả bằng thẻ.", "💳 Say that you are paying by card."), "intent": "pay_card",
    "ok": ["Je paie par carte, s'il vous plaît.", "Par carte.", "Voilà ma carte.", "Je peux payer par carte ?", "Avec ma carte, merci.", "Carte bancaire."], "need": [CARD], "not": NO_CARD}],
  "Merci ! Bonne journée, au revoir !", MISS_SHOP)
NOT_SATURDAY = ["samedi je ne peux pas", "samedi je peux pas", "samedi non", "samedi c'est impossible", "samedi impossible", "samedi ce n'est pas possible", "samedi je suis occupé", "samedi je suis occupée", "samedi je ne suis pas", "samedi je ne viens pas", "je travaille samedi", "je travaille le samedi", "après samedi", "avant samedi", "sauf samedi", "fermé", "fermés",
    # a date or a habit, not the day of the hire
    "aujourd'hui c'est samedi", "c'est samedi aujourd'hui", "aujourd'hui samedi", "on est samedi", "nous sommes samedi", "c'était samedi", "était samedi", "samedi dernier",
    *[f"{d} {w}" for d in ("le samedi",) for w in ("je dors", "je fais", "je mange", "je reste", "je me repose", "je me promène", "je regarde", "je vais au", "je vais à", "je joue", "je cuisine", "je lis", "j'aime", "je sors", "je suis", "on mange", "on fait", "nous faisons")]]
scenario("b", 3, "velos", "transaction", PRAC, ("Phần 3 — Đóng vai: thuê xe đạp (dialogue simulé)", "Part 3 — Role play: hiring bikes (dialogue simulé)"),
  ("Bạn ở cửa hàng cho thuê xe đạp. Hãy thuê hai xe đạp cho cả ngày thứ Bảy, hỏi giá và trả bằng tiền mặt." + POLITE[0], "You are at a bike hire shop. Hire two bikes for the whole day on Saturday, ask the price and pay in cash." + POLITE[1]), "B",
  [{"say": "Bonjour ! Je peux vous aider ?", "again": "Qu'est-ce que vous voulez louer ?", "do": ("🚲🚲 Hãy chào và nói bạn muốn thuê hai chiếc xe đạp.", "🚲🚲 Say hello and say that you want to hire two bikes."), "intent": "ask_bikes",
    "ok": ["Bonjour, je voudrais louer deux vélos, s'il vous plaît.", "Je voudrais deux vélos, s'il vous plaît.", "Deux vélos, s'il vous plaît."], "need": [BIKES, ["deux"]], "not": NOT_HIRE,
    "also": [("Un vélo pour moi et un vélo pour ma femme.", [[f"{b} pour" for b in BIKES], ["et un vélo pour", "et un pour", "et un autre pour", "et une bicyclette pour", "et une pour", "et un autre vélo pour"]], NOT_HIRE)]},
   {"say": "Très bien. C'est pour une heure ou pour la journée ?", "again": "Vous voulez les vélos une heure ou toute la journée ?", "do": ("☀️ Hãy nói bạn thuê cả ngày.", "☀️ Say that it is for the whole day."), "intent": "whole_day",
    "ok": ["Pour la journée, s'il vous plaît.", "Toute la journée.", "Une journée.", "Pour un jour.", "Je voudrais les vélos toute la journée."], "need": [WHOLE_DAY], "not": ["demi-journée", "une heure", "bonne journée", "journée non", "c'est trop"],
    "also": [("De neuf heures à dix-huit heures.", [EARLY, LATE], ["une heure", "bonne journée", "ou"])]},
   {"say": "D'accord. Vous venez quel jour ?", "again": "Les vélos sont pour quel jour ?", "do": ("📅 Hãy nói bạn đến vào thứ Bảy.", "📅 Say that you are coming on Saturday."), "intent": "choose_day",
    "ok": ["Samedi, s'il vous plaît.", "Ce samedi.", "Je viens samedi matin.", "Pour samedi."], "need": [["samedi"]], "not": OTHER_DAYS + NOT_SATURDAY,
    "also": [("Je viens samedi, je ne peux pas dimanche.", [["samedi"], [f"{no} {le}{d}" for no in ("je ne peux pas", "je peux pas", "je ne viens pas", "je suis occupé", "je suis occupée") for le in ("", "le ") for d in ("vendredi", "dimanche", "jeudi", "lundi")]], ["pas samedi", "samedi non"]),
             ("Samedi, parce que je travaille vendredi.", [["samedi"], ["parce que", "car", "je travaille", "nous travaillons"]], ["travaille samedi", "travaille le samedi", "travaillons samedi", "travaillons le samedi"] + NOT_SATURDAY)]},
   {"say": "Le samedi, nous ouvrons à neuf heures. Ça vous va ?", "again": "D'accord pour neuf heures ? Vous avez une question ?", "do": ("💶 Hãy đồng ý và hỏi giá tiền.", "💶 Agree and ask how much it is."), "intent": "ask_price",
    "ok": ["Oui, c'est parfait. C'est combien ?", "D'accord. Combien ça coûte ?", "Oui, très bien. Quel est le prix ?", "Ça va. Ça fait combien ?", "Le prix est de combien ?", "Oui. C'est cher ?", "D'accord. C'est cher ?", "Oui, d'accord. C'est cher ?", "Très bien. C'est cher ?"], "need": [HOWMUCH], "not": PRICE_NOT},
   {"say": "Ça fait trente euros pour les deux vélos. Vous payez comment ?", "again": "Trente euros. Par carte ou en espèces ?", "do": ("💵 Hãy nói bạn trả bằng tiền mặt.", "💵 Say that you are paying in cash."), "intent": "pay_cash",
    "ok": ["En espèces, s'il vous plaît.", "Je paie en espèces.", "Je paie en liquide.", "Voilà trente euros.", "J'ai trente euros."] + HERE + ["Trente euros, voilà.", "Voilà les trente euros."], "need": [CASH], "not": ["carte", "chèque"]}],
  "Merci ! À samedi, et bonne promenade !", MISS_SHOP)

# =====================================================================
# Track
# =====================================================================
FEI = "https://www.france-education-international.fr"
def ref(path, title): return {"url": FEI + path, "title": f"France Éducation international — {title}", "retrieved": "2026-12-22"}
def task(n, title, instr, fmt, k, **kw): return {"id": f"t{n}", "title": T(*title), "instruction": T(*instr), "format": fmt, "itemsPerForm": k, **kw}
TICK = ("chọn a, b hoặc c", "choose a, b or c")
track = {
 "version": 1, "language": "fr", "exerciseNativeCode": "vi", "id": f"fr.exam.{TRACK}", "trackVersion": 1, "name": "DELF A1", "level": "A1", "glossaryAfterAnswer": True,
 "title": T("Luyện thi DELF A1", "DELF A1 practice"),
 "description": T(
  "Luyện theo định dạng công khai của kỳ thi DELF A1 tout public (France Éducation international): Nghe, Đọc, Viết và Nói, với số bài, thời gian và số điểm mỗi phần của kỳ thi; cách chấm phần Viết và Nói thì khác. Kỳ thi có hai dạng đề đang dùng song song; ở đây là dạng mà mọi câu nghe và đọc đều là câu chọn đáp án. Câu hỏi hiện bằng ngôn ngữ của bạn, còn trong kỳ thi thật là tiếng Pháp. Phần Viết: ứng dụng so từng ô của phiếu, và xem tin nhắn có đủ ý, lời chào, lời kết và độ dài không; tin nhắn dưới 20 từ được 0 điểm như trong kỳ thi thật; ứng dụng không chấm được ngữ pháp. Phần Nói: ứng dụng đóng vai giám khảo và tìm những từ cần có trong câu trả lời; ba bài nói bằng điểm nhau, điểm mỗi bài chia đều cho các lượt, lượt nào bạn trả lời được ngay lần đầu thì được điểm; ứng dụng không chấm phát âm hay ngữ pháp, còn giám khảo thật có chấm. Khoá chỉ dạy 126 từ, nên bài thi có nhiều từ ngoài khoá; nghĩa của chúng hiện ra sau khi bạn trả lời. Mọi câu hỏi do khoá học tự soạn, không phải đề thi thật.",
  "Practise the public format of the DELF A1 tout public (France Éducation international): listening, reading, writing and speaking, with the exam's exercises, timing and points per part; Writing and Speaking are marked differently. Two paper formats are in use; this is the one where every listening and reading answer is ticked. The questions are in your language; in the real exam they are in French. Writing: the app compares each field of the form, and checks that the message has its points, a greeting, a closing and the length; a message of fewer than 20 words earns 0, as in the real exam; it cannot mark grammar. Speaking: the app plays the examiner and looks for the words an answer needs; the three parts weigh the same, and the points of each are split equally over its turns, and a turn you answer at the first try earns its share; it does not mark pronunciation or grammar, and a real examiner does. The course teaches 126 words, so the papers use many words beyond it; their meaning appears after you answer. Every question is original to this course, never a real exam item."),
 "formatSource": {"publisher": "France Éducation international", "references": [
   ref("/diplome/delf-tout-public/niveau-a1", "DELF tout public, niveau A1"), ref("/document/manuel-candidat-delf-a1", "Manuel du candidat DELF A1 (juillet 2026)"),
   ref("/document/delfa1toutpubliccandidatexemple2", "Exemple de sujet DELF A1 tout public, épreuves collectives (exemple 2)"), ref("/document/delf-dalf-a1-tp-candidat-ind-sujet-demo", "Exemple de sujet DELF A1 tout public, épreuve individuelle"),
   ref("/document/delf-dalf-a1-tp-surveillant-sujet-demo", "Exemple de sujet DELF A1 tout public (exemple 1), document du surveillant"), ref("/document/delf-dalf-a1-tp-correcteur-sujet-demo", "Exemple de sujet DELF A1 tout public (exemple 1), document du correcteur"),
   ref("/document/grille-pe-a1", "Grille d'évaluation, production écrite A1"), ref("/document/grille-po-a1", "Grille d'évaluation, production orale A1")],
  "checkedAgainstOfficialGuide": True, "checkedBy": "coding agent (owner-delegated)", "checkedAt": "2026-12-22",
  "note": T("Định dạng theo trang DELF A1, sổ tay thí sinh (tháng 7 năm 2026) và đề mẫu của France Éducation international, đọc trực tiếp ngày 2026-12-22. Mỗi phần 25 điểm; cần ít nhất 50 trên 100 điểm và ít nhất 5 điểm ở mỗi phần.",
            "Format per the DELF A1 page, the candidate's manual (July 2026) and the sample papers of France Éducation international, read directly on 2026-12-22. Each part carries 25 points; the format asks for at least 50 of 100 in total and at least 5 in every part.")},
 "sections": [
  {"id": "listening", "skill": "listening", "title": T("Compréhension de l'oral — Nghe", "Compréhension de l'oral — Listening"), "minutes": 20, "maxPoints": 25, "playsPerRecording": 2, "tasks": [
    task(1, ("Exercice 1 — Lời nhắn trên điện thoại", "Exercise 1 — A phone message"), (f"Nghe lời nhắn hai lần và {TICK[0]}.", f"Listen to the message twice and {TICK[1]}."), "mcq3", 4, points=4),
    task(2, ("Exercice 2 — Thông báo nơi công cộng", "Exercise 2 — A public announcement"), (f"Nghe thông báo hai lần và {TICK[0]}.", f"Listen to the announcement twice and {TICK[1]}."), "mcq3", 4, points=4),
    task(3, ("Exercice 3 — Lời chỉ dẫn đơn giản", "Exercise 3 — Simple instructions"), (f"Nghe lời chỉ dẫn hai lần và {TICK[0]}.", f"Listen to the instructions twice and {TICK[1]}."), "mcq3", 4, points=4),
    task(4, ("Exercice 4 — Bốn hội thoại và sáu hình", "Exercise 4 — Four conversations and six pictures"), ("Nghe mỗi hội thoại hai lần và chọn hình đúng. Có hai hình thừa.", "Listen to each conversation twice and choose its picture. Two pictures are not used."), "matchToPool", 4, poolSize=6, points=8),
    task(5, ("Exercice 5 — Năm đồ vật", "Exercise 5 — Five objects"), ("Nghe lời nhắn hai lần. Bạn có nghe nói đến đồ vật này không? Chọn oui hoặc non.", "Listen to the message twice. Is the object mentioned? Choose oui or non."), "mcq2", 5, points=5)]},
  {"id": "reading", "skill": "reading", "title": T("Compréhension des écrits — Đọc", "Compréhension des écrits — Reading"), "minutes": 30, "maxPoints": 25, "tasks": [
    task(1, ("Exercice 1 — Một tin nhắn có chỉ dẫn", "Exercise 1 — A message with instructions"), (f"Đọc tin nhắn và {TICK[0]}.", f"Read the message and {TICK[1]}."), "mcq3", 5, points=6),
    task(2, ("Exercice 2 — Tìm đường, tìm chỗ", "Exercise 2 — Finding your way"), (f"Đọc văn bản và {TICK[0]}.", f"Read the text and {TICK[1]}."), "mcq3", 5, points=6),
    task(3, ("Exercice 3 — Ngày và giờ", "Exercise 3 — Days and times"), (f"Đọc thông báo và {TICK[0]}.", f"Read the notice and {TICK[1]}."), "mcq3", 5, points=6),
    task(4, ("Exercice 4 — Một bài báo ngắn", "Exercise 4 — A short article"), (f"Đọc bài báo và {TICK[0]}.", f"Read the article and {TICK[1]}."), "mcq3", 5, points=7)]},
  {"id": "writing", "skill": "writing", "title": T("Production écrite — Viết", "Production écrite — Writing"), "minutes": 30, "maxPoints": 25, "tasks": [
    task(1, ("Exercice 1 — Điền phiếu", "Exercise 1 — Fill in a form"), ("Điền mười ô của phiếu. Mỗi ô đúng được 1 điểm.", "Fill in the ten fields of the form. Each right field earns 1 point."), "form", 1, points=10, pointsPerField=True),
    task(2, ("Exercice 2 — Viết một tin nhắn", "Exercise 2 — Write a message"), ("Viết tin nhắn ít nhất 40 từ; dưới 20 từ thì được 0 điểm. Điểm ở đây là ước tính: ứng dụng chỉ tìm xem có đủ ý, lời chào, lời kết và độ dài không; nó không biết câu viết đúng hay sai. Tin nhắn lạc đề, không có ý nào của bài, gần như không có điểm.", "Write a message of at least 40 words; fewer than 20 words earn 0. The points are an estimate: the app only looks for the points of the task, the greeting, the closing and the length; it cannot tell whether your French is correct. A message off the subject, with none of the points, earns almost nothing."), "short_text", 1, answerWords={"min": 40, "max": 110}, points=15, noPointsBelowWords=20, offSubjectRule=True)]},
  {"id": "speaking", "skill": "speaking", "title": T("Production orale — Nói", "Production orale — Speaking"), "minutes": 7, "preparationMinutes": 10, "maxPoints": 25, "simulatedIndividually": True, "tasks": [
    task(1, ("Partie 1 — Phỏng vấn", "Part 1 — Guided interview"), ("Trả lời câu hỏi của giám khảo về bản thân. Phần này không có thời gian chuẩn bị.", "Answer the examiner's questions about yourself. There is no preparation for this part."), "conversation", 1, pointsPerTurn=True, speakingMinutes={"min": 1, "max": 1.5}),
    task(2, ("Partie 2 — Trao đổi thông tin", "Part 2 — Exchange of information"), ("Đặt câu hỏi cho giám khảo với các thẻ từ.", "Ask the examiner questions with the word cards."), "conversation", 1, pointsPerTurn=True, speakingMinutes={"min": 1.5, "max": 2}),
    task(3, ("Partie 3 — Đóng vai", "Part 3 — Role play"), ("Mua hoặc thuê thứ gì đó, hỏi giá và trả tiền. (Trong kỳ thi thật bạn chọn một trong hai tình huống.)", "Buy or hire something, ask the price and pay. (In the real exam you choose one of two situations.)"), "conversation", 1, pointsPerTurn=True, speakingMinutes={"min": 1.5, "max": 2})]}],
 "passRule": {"sectionMinimums": [{"section": s, "min": 5} for s in ("listening", "reading", "writing", "speaking")], "total": {"title": T("Tổng điểm — cả bốn phần", "Total — all four parts"), "min": 50}, "everySectionTaken": True},
 "scoring": {"perItem": "share_of_section_points", "negativeMarking": False},
 "readiness": {"bands": [
   {"id": "ready_estimate", "minGroupShare": 0.6, "label": T("Mức sẵn sàng ước tính: tốt", "Estimated readiness: good"),
    "message": T("Ở lần thi thử này, mỗi phần đều được ít nhất 15 trên 25 điểm, cao hơn mức tối thiểu của kỳ thi. Đây là mức sẵn sàng ước tính từ bài luyện của khoá học, không phải điểm thi thật.",
                 "In this mock every part has at least 15 of 25 points, above the exam's minimum. This is an estimated readiness from the course's practice, not a real exam score.")},
   {"id": "getting_close", "minGroupShare": 0.5, "label": T("Mức sẵn sàng ước tính: gần đạt", "Estimated readiness: getting close"),
    "message": T("Mỗi phần và tổng điểm đều được ít nhất một nửa số điểm, nhưng vẫn còn sát mức đó. Hãy luyện thêm các phần yếu bên dưới.", "Every part and the total have at least half the points, without a safety margin yet. Practise the weak areas below.")},
   {"id": "not_yet", "minGroupShare": 0, "label": T("Mức sẵn sàng ước tính: cần luyện thêm", "Estimated readiness: more practice needed"),
    "message": T("Có phần được dưới một nửa số điểm. Định dạng thi cần ít nhất 5 điểm ở mỗi phần và 50 điểm trong tổng số 100. Hãy luyện các phần yếu bên dưới rồi thử lại với đề còn lại.",
                 "A part has less than half its points. The exam format asks for at least 5 points in every part and 50 of 100 in total. Practise the weak areas below, then try the other form.")}],
  "incomplete": T("Chưa đủ dữ liệu để ước tính: cần làm đủ cả bốn phần, và phần Nói cần micro cùng nhận dạng giọng nói trên thiết bị. Các phần khác vẫn được tính điểm.",
                  "Not enough data for an estimate: all four parts are needed, and Speaking needs a microphone and on-device speech recognition. The other parts are still scored."),
  "disclaimer": T("Mức sẵn sàng ước tính dựa trên bài thi thử của khoá học: không phải kỳ thi DELF, không do France Éducation international cấp và không dự đoán kết quả thi thật. Phần Viết và Nói được chấm bằng quy tắc tự động đơn giản: ứng dụng không chấm được ngữ pháp, phát âm hay cách nói tự nhiên, nên điểm của hai phần này chỉ là gần đúng.",
                  "Estimated readiness from this course's mock: not the DELF exam, not issued by France Éducation international, and no prediction of a real result. Writing and Speaking are graded by simple automatic rules: the app cannot mark grammar, pronunciation or natural style, so the points of these two parts are approximate.")},
 "items": items, "forms": [{"formId": f, "itemIds": forms[f]} for f in "ab"]}

if unglossed:
    print("words without a gloss:", ", ".join(sorted(unglossed))); sys.exit(1)
unused = [k for k in GLOSS if WORD_OF[k] not in beyond]
if unused: print("unused glosses:", ", ".join(unused))
print(f"{len(items)} items, {len(clips)} clips, {len(readings)} readings; beyond the course vocabulary: {len(beyond)}")

def dump(rel, doc, indent): open(rel, "w").write(json.dumps(doc, ensure_ascii=False, indent=indent) + "\n")
def put(rel, key, recs, indent):
    doc = json.load(open(rel))
    doc[key] = [r for r in doc[key] if ".delf_" not in r["id"] and "_delf_" not in r["id"]] + recs
    dump(rel, doc, indent)
put("content/fr/reception/listening.json", "clips", clips, 2)
put("content/fr/reception/reading.json", "readings", readings, 1)
put("content/fr/writing/tasks.json", "tasks", tasks, 1)
put("content/fr/interaction/scenarios.json", "scenarios", scenarios, 1)
dump("content/fr/exam/delf-a1.json", track, 1)
