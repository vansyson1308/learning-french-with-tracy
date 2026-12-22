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

TRACK = "delf_a1"
SURF = json.load(open("content/fr/lexemes.json"))
KNOWN = set(json.load(open("src/content/writing/fr-writing.json"))["knownFrench"])
clips, readings, tasks, scenarios, items = [], [], [], [], []
forms = {"a": [], "b": []}

def O(k): return f"fr.obj.{k}"
def fold(s): return "".join(c for c in unicodedata.normalize("NFD", s.lower().replace("œ", "oe").replace("’", "'")) if unicodedata.category(c) != "Mn")
def words(s): return re.findall(r"[a-z]+", fold(re.sub(r"\S+@\S+", " ", s)))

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
def lex(*texts):
    out = []
    for t in texts:
        for w in words(t):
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
  "Bonjour, c'est Claire, votre voisine. Samedi soir, nous faisons une petite fête dans le jardin de l'immeuble. Ça commence à dix-neuf heures trente. Nous avons déjà les boissons. Vous pouvez apporter un dessert ? Répondez-moi avant vendredi, s'il vous plaît. À bientôt !",
  [("Ai gọi điện cho bạn?", "Who is calling you?", ("Một người hàng xóm", "A neighbour"), ("Một đồng nghiệp", "A colleague"), ("Một cô giáo", "A teacher")),
   ("Bữa tiệc diễn ra ở đâu?", "Where is the party?", ("Trong vườn của toà nhà", "In the garden of the building"), ("Trong căn hộ của Claire", "In Claire's flat"), ("Trong một nhà hàng", "In a restaurant")),
   ("Bữa tiệc bắt đầu lúc mấy giờ?", "What time does the party start?", "19:30", "17:30", "19:13"),
   ("Claire nhờ bạn mang gì?", "What does Claire ask you to bring?", ("Món tráng miệng", "A dessert"), ("Đồ uống", "Drinks"), ("Hoa", "Flowers"))]),
 ("a", 2): ("announcement", "A", ANN,
  "Mesdames et messieurs, votre magasin ferme dans quinze minutes. Allez aux caisses avec vos achats, s'il vous plaît. Demain, dimanche, nous sommes ouverts de neuf heures à treize heures. Et demain seulement, toutes les chaussures sont à moitié prix ! Merci et bonne soirée.",
  [("Bạn nghe thông báo này ở đâu?", "Where do you hear this announcement?", ("Trong một cửa hàng", "In a shop"), ("Trong nhà ga", "In a station"), ("Trong bảo tàng", "In a museum")),
   ("Bây giờ khách phải làm gì?", "What must customers do now?", ("Đến quầy thu ngân", "Go to the tills"), ("Đi ra bằng cửa số 15", "Leave by door 15"), ("Chờ ở lối vào", "Wait at the entrance")),
   ("Ngày mai, ở đây mở cửa lúc nào?", "When is it open tomorrow?", ("Từ 9 giờ đến 13 giờ", "From 9 a.m. to 1 p.m."), ("Từ 9 giờ đến 19 giờ", "From 9 a.m. to 7 p.m."), ("Từ 13 giờ đến 19 giờ", "From 1 p.m. to 7 p.m.")),
   ("Ngày mai, thứ gì được giảm giá?", "What is cheaper tomorrow?", ("Giày", "Shoes"), ("Áo khoác", "Coats"), ("Túi xách", "Bags"))]),
 ("a", 3): ("instruction", "A", INFO,
  "Bonjour, c'est Sophie, pour l'appartement de vacances. Demain, vous prenez la clé à la boulangerie, en bas de l'immeuble. Votre porte est bleue. Le code du wifi est sur la table de la cuisine. Et attention : ne fumez pas dans l'appartement, s'il vous plaît. Bonnes vacances !",
  [("Bạn lấy chìa khoá ở đâu?", "Where do you get the key?", ("Ở tiệm bánh mì", "At the bakery"), ("Ở nhà Sophie", "At Sophie's home"), ("Ở bưu điện", "At the post office")),
   ("Cửa căn hộ của bạn màu gì?", "What colour is your door?", ("Màu xanh dương", "Blue"), ("Màu trắng", "White"), ("Màu đỏ", "Red")),
   ("Mã wifi ở đâu?", "Where is the wifi code?", ("Trên bàn bếp", "On the kitchen table"), ("Trên cửa ra vào", "On the front door"), ("Trong phòng ngủ", "In the bedroom")),
   ("Trong căn hộ, bạn không được làm gì?", "What must you not do in the flat?", ("Hút thuốc", "Smoke"), ("Nghe nhạc", "Listen to music"), ("Nấu ăn", "Cook"))]),
 ("b", 1): ("message", "B", INFO,
  "Bonjour, madame Tran. Ici le garage Martin. Votre voiture est prête. Vous pouvez venir aujourd'hui avant dix-huit heures ou lundi matin. Ça coûte cent quatre-vingts euros. Vous pouvez payer par carte ou en espèces. Merci, et bonne journée !",
  [("Ai để lại lời nhắn?", "Who left the message?", ("Một xưởng sửa xe", "A garage"), ("Một phòng khám", "A doctor's surgery"), ("Một ngân hàng", "A bank")),
   ("Hôm nay, bà Trần có thể đến lúc nào?", "When can Ms Tran come today?", ("Trước 18 giờ", "Before 6 p.m."), ("Sau 18 giờ", "After 6 p.m."), ("Trước 10 giờ", "Before 10 a.m.")),
   ("Bà Trần phải trả bao nhiêu tiền?", "How much must Ms Tran pay?", "180 €", "80 €", "124 €"),
   ("Bà Trần có thể trả tiền thế nào?", "How can Ms Tran pay?", ("Bằng thẻ hoặc tiền mặt", "By card or in cash"), ("Chỉ bằng thẻ", "By card only"), ("Chỉ bằng tiền mặt", "In cash only"))]),
 ("b", 2): ("announcement", "A", ANN,
  "Votre attention, s'il vous plaît. Le train de quatorze heures dix pour Lille part aujourd'hui voie six. Attention : voie six, et pas voie deux. Il n'y a pas de bar dans ce train, mais vous pouvez acheter des sandwichs dans la gare. Bon voyage !",
  [("Tàu chạy lúc mấy giờ?", "What time does the train leave?", "14:10", "14:06", "4:10"),
   ("Tàu đi đâu?", "Where does the train go?", "Lille", "Lyon", "Nice"),
   ("Hôm nay, tàu chạy ở đường ray số mấy?", "Which platform does the train leave from today?", ("Số 6", "Platform 6"), ("Số 2", "Platform 2"), ("Số 10", "Platform 10")),
   ("Nếu muốn ăn, hành khách làm gì?", "What can passengers do if they want to eat?", ("Mua bánh sandwich trong nhà ga", "Buy sandwiches in the station"), ("Đến quầy bán đồ ăn trên tàu", "Go to the bar on the train"), ("Chờ đến ga Lille", "Wait until Lille"))]),
 ("b", 3): ("instruction", "B", INFO,
  "Salut Hoa, c'est Marc, du restaurant. Demain, tu commences à dix heures. Mets un pantalon noir et une chemise blanche. D'abord, tu prépares les tables avec Julie. Et mange avant de venir : la pause est à quinze heures. À demain !",
  [("Ngày mai, Hoa bắt đầu làm việc lúc mấy giờ?", "What time does Hoa start work tomorrow?", "10:00", "12:00", "15:00"),
   ("Hoa phải mặc gì?", "What must Hoa wear?", ("Quần đen và áo sơ mi trắng", "Black trousers and a white shirt"), ("Quần trắng và áo sơ mi đen", "White trousers and a black shirt"), ("Váy đen và áo sơ mi trắng", "A black skirt and a white shirt")),
   ("Việc đầu tiên của Hoa là gì?", "What is Hoa's first task?", ("Chuẩn bị bàn ăn", "Prepare the tables"), ("Rửa bát", "Wash the dishes"), ("Đi chợ với Julie", "Go to the market with Julie")),
   ("Hoa phải làm gì trước khi đến?", "What must Hoa do before coming?", ("Ăn", "Eat"), ("Gọi điện cho Marc", "Call Marc"), ("Mua một đôi giày", "Buy a pair of shoes"))]),
}
CO4 = {
 "a": ([("Hiệu thuốc", "Pharmacy", "💊"), ("Quán cà phê", "Café", "☕"), ("Nhà ga", "Train station", "🚉"), ("Hiệu sách", "Bookshop", "📚"), ("Tiệm bánh mì", "Bakery", "🥖"), ("Bưu điện", "Post office", "📮")],
  [(2, [("A", "Bonjour, un billet pour Nantes, s'il vous plaît."), ("B", "Pour aujourd'hui ?"), ("A", "Non, pour jeudi matin."), ("B", "Très bien. Ça fait quarante-deux euros.")]),
   (0, [("A", "Bonjour, monsieur. Qu'est-ce que vous avez ?"), ("B", "J'ai mal à la tête depuis hier."), ("A", "Prenez ce médicament, deux fois par jour.")]),
   (5, [("B", "Bonjour, je voudrais envoyer ce paquet au Vietnam."), ("A", "Vous avez écrit l'adresse ?"), ("B", "Oui, elle est sur le paquet."), ("A", "Alors, il arrive dans dix jours.")]),
   (4, [("B", "Bonjour, deux baguettes et une tarte aux pommes, s'il vous plaît."), ("A", "Voilà. Et avec ça ?"), ("B", "C'est tout, merci.")])]),
 "b": ([("Lớp học", "Classroom", "🏫"), ("Rạp chiếu phim", "Cinema", "🎬"), ("Phòng khám", "Doctor's surgery", "🩺"), ("Khách sạn", "Hotel", "🏨"), ("Chợ trái cây", "Fruit market", "🍊"), ("Xe taxi", "Taxi", "🚕")],
  [(4, [("A", "Elles sont belles, vos oranges ! C'est combien ?"), ("B", "Trois euros le kilo."), ("A", "Alors, un kilo, s'il vous plaît.")]),
   (5, [("B", "Bonjour ! Où allez-vous ?"), ("A", "À l'aéroport, s'il vous plaît. Mon avion part à midi."), ("B", "Pas de problème, on arrive dans vingt minutes.")]),
   (2, [("A", "Bonjour, monsieur. Où avez-vous mal ?"), ("B", "J'ai mal à la gorge."), ("A", "D'accord. Ouvrez la bouche, s'il vous plaît.")]),
   (1, [("A", "Deux places pour le film de vingt heures, s'il vous plaît."), ("B", "Vous êtes étudiantes ?"), ("A", "Oui, voilà nos cartes."), ("B", "Alors, ça fait quatorze euros.")])]),
}
CO5 = {
 "a": ("B", "Salut, c'est Thomas ! Je suis au travail. Tu peux aller au marché, s'il te plaît ? Pour ce soir, il faut du riz, des tomates et un poulet. Achète aussi du fromage pour demain. Et prends un grand sac ! Merci, à ce soir.",
  [("gạo", "rice", "🍚", 1), ("trứng", "eggs", "🥚", 0), ("cà chua", "tomatoes", "🍅", 1), ("phô mai", "cheese", "🧀", 1), ("sữa", "milk", "🥛", 0)]),
 "b": ("A", "Bonjour, monsieur Pham. Ici l'hôtel du Port. Vous avez oublié des choses dans votre chambre : un parapluie, un livre et des lunettes. Il y a aussi un téléphone sur la table. Vous pouvez passer à l'hôtel avant vingt heures. Bonne journée !",
  [("chìa khoá", "a key", "🔑", 0), ("ô", "an umbrella", "☂️", 1), ("kính", "glasses", "👓", 1), ("túi xách", "a bag", "👜", 0), ("điện thoại", "a phone", "📱", 1)]),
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
    clip(cid, "message", [(voice, text)], FAM, units=5)
    for vi, en, em, heard in objects:
        item(form, "h", 5, {"type": "listeningComprehension", "clipId": cid, "question": f"{em} Bạn có nghe nói đến {vi} không?", "options": [{"text": "Có (oui)"}, {"text": "Không (non)"}], "correct": 0 if heard else 1},
             {"question": f"{em} Do you hear {en} mentioned?", "options.0.text": "Yes (oui)", "options.1.text": "No (non)"}, FAM, gloss(text))

# =====================================================================
# 2. Compréhension des écrits
# =====================================================================
MSG, NOT, TXT = O("reading.short_messages"), O("reading.notices_info"), O("reading.short_texts")
CE = {
 ("a", 1): ("message", MSG, "Mon chat", [
   "Bonjour Monsieur Le,",
   "Je ne suis pas là la semaine prochaine. Pouvez-vous donner à manger à mon chat, s'il vous plaît ? Sa nourriture est dans la cuisine, à côté du frigo. Il mange deux fois par jour, le matin et le soir. Les clés sont dans votre boîte aux lettres. Attention : fermez bien la fenêtre, Minou aime sortir !",
   "Je rentre dimanche. Merci beaucoup !",
   "Madame Girard, votre voisine"],
  [("Vì sao bà Girard viết cho ông Lê?", "Why does Ms Girard write to Mr Le?", ("Để nhờ ông cho mèo ăn", "To ask him to feed her cat"), ("Để báo là bà bị lạc mèo", "To say that her cat is lost"), ("Để mời ông đến ăn tối", "To invite him to dinner")),
   ("Thức ăn của mèo ở đâu?", "Where is the cat's food?", ("Cạnh tủ lạnh", "Next to the fridge"), ("Cạnh cửa sổ", "Next to the window"), ("Trong hộp thư", "In the letterbox")),
   ("Mèo ăn khi nào?", "When does the cat eat?", ("Buổi sáng và buổi tối", "In the morning and in the evening"), ("Chỉ buổi sáng", "In the morning only"), ("Chỉ buổi tối", "In the evening only")),
   ("Ông Lê lấy chìa khoá ở đâu?", "Where does Mr Le find the keys?", ("Trong hộp thư của ông", "In his letterbox"), ("Trong bếp của bà Girard", "In Ms Girard's kitchen"), ("Ở nhà một người hàng xóm khác", "At another neighbour's home")),
   ("Ông Lê phải nhớ làm gì?", "What must Mr Le remember to do?", ("Đóng cửa sổ", "Close the window"), ("Cho mèo ra ngoài", "Let the cat out"), ("Gọi điện vào Chủ nhật", "Call on Sunday"))]),
 ("a", 2): ("directions", NOT, "Pour venir chez moi", [
   "Salut Minh !",
   "Pour venir chez moi, prends le bus 12 et descends à l'arrêt « Mairie ». Va tout droit dans la rue des Fleurs, jusqu'au parc. Au parc, tourne à gauche. Mon immeuble est en face de l'école, entre la boulangerie et la banque. La porte est verte. Si tu ne trouves pas, appelle-moi !",
   "À samedi, Karim"],
  [("Minh phải đi bằng phương tiện gì?", "How must Minh travel?", ("Xe buýt", "By bus"), ("Tàu điện ngầm", "By metro"), ("Xe đạp", "By bike")),
   ("Minh xuống ở đâu?", "Where does Minh get off?", ("Ở trước toà thị chính", "At the town hall"), ("Ở trước trường học", "At the school"), ("Ở trước công viên", "At the park")),
   ("Đến công viên, Minh phải làm gì?", "What must Minh do at the park?", ("Rẽ trái", "Turn left"), ("Rẽ phải", "Turn right"), ("Đi thẳng", "Go straight on")),
   ("Toà nhà của Karim ở đâu?", "Where is Karim's building?", ("Đối diện trường học", "Opposite the school"), ("Đối diện ngân hàng", "Opposite the bank"), ("Phía sau tiệm bánh mì", "Behind the bakery")),
   ("Nếu không tìm thấy nhà, Minh phải làm gì?", "What must Minh do if he cannot find the place?", ("Gọi điện cho Karim", "Call Karim"), ("Hỏi ở tiệm bánh mì", "Ask at the bakery"), ("Quay lại bến xe buýt", "Go back to the bus stop"))]),
 ("a", 3): ("notice", NOT, "Fête de la rue des Lilas — samedi 14 juin", [
   "9 h 30 : petit déjeuner dans la cour de l'école. Café et croissants gratuits.",
   "11 h : course à pied pour les enfants. Départ devant la mairie.",
   "12 h 30 : grand repas. Apportez un plat de votre pays !",
   "15 h : match de football, parents contre enfants.",
   "De 17 h à 19 h : vente de livres et de vêtements. Prix : de 1 € à 5 €.",
   "21 h : concert sur la place. S'il pleut, le concert est dans l'école."],
  [("Bữa sáng giá bao nhiêu?", "How much is breakfast?", ("Miễn phí", "It is free"), "1 €", "5 €"),
   ("Bạn mang một món ăn Việt Nam đến lúc mấy giờ?", "What time do you bring a Vietnamese dish?", "12:30", "9:30", "21:00"),
   ("Bạn muốn mua áo giá rẻ. Bạn đến lúc nào?", "You want to buy cheap clothes. When do you go?", ("Lúc 18 giờ", "At 6 p.m."), ("Lúc 11 giờ", "At 11 a.m."), ("Lúc 15 giờ", "At 3 p.m.")),
   ("Bạn làm việc đến 20 giờ. Bạn còn dự được hoạt động nào?", "You work until 8 p.m. What can you still go to?", ("Buổi hoà nhạc", "The concert"), ("Trận bóng đá", "The football match"), ("Buổi bán sách", "The book sale")),
   ("Nếu trời mưa thì sao?", "What happens if it rains?", ("Buổi hoà nhạc diễn ra trong trường học", "The concert is in the school"), ("Buổi hoà nhạc bị huỷ", "The concert is cancelled"), ("Buổi hoà nhạc chuyển sang Chủ nhật", "The concert moves to Sunday"))]),
 ("a", 4): ("info", TXT, "Des livres dans un bus", [
   "Près de Vannes, les petits villages n'ont pas de bibliothèque. Mais ils ont un bus jaune, avec deux mille livres ! Le bus passe dans chaque village une fois par semaine.",
   "Les enfants aiment beaucoup les bandes dessinées. Les adultes prennent surtout des romans et des livres de cuisine. C'est gratuit : il faut seulement une carte.",
   "Martine conduit le bus depuis dix ans. « J'aime mon travail, dit-elle. Je connais tout le monde et je bois souvent un café avec les gens. »",
   "En juillet et en août, le bus va aussi à la plage, avec des journaux et des jeux."],
  [("Bài báo nói về điều gì?", "What is the article about?", ("Một thư viện trên xe buýt", "A library in a bus"), ("Một tuyến xe buýt mới", "A new bus line"), ("Một hiệu sách ở Vannes", "A bookshop in Vannes")),
   ("Xe buýt đến mỗi làng bao lâu một lần?", "How often does the bus come to each village?", ("Mỗi tuần một lần", "Once a week"), ("Mỗi ngày một lần", "Once a day"), ("Mỗi tháng một lần", "Once a month")),
   ("Người lớn mượn nhiều nhất là gì?", "What do adults borrow most?", ("Tiểu thuyết và sách nấu ăn", "Novels and cookbooks"), ("Truyện tranh", "Comic books"), ("Báo và trò chơi", "Newspapers and games")),
   ("Để mượn sách, cần có gì?", "What do you need to borrow a book?", ("Một tấm thẻ", "A card"), ("Hai euro", "Two euros"), ("Một bức ảnh", "A photo")),
   ("Vào mùa hè, xe buýt còn đi đâu?", "Where else does the bus go in summer?", ("Ra bãi biển", "To the beach"), ("Lên núi", "To the mountains"), ("Đến các trường học", "To the schools"))]),
 ("b", 1): ("message", MSG, "Visite de vendredi", [
   "Bonjour à tous,",
   "Vendredi, nous visitons le musée de la Mer. Nous avons rendez-vous à 8 h 45 devant l'école, pas dans la classe. Le bus part à 9 h : attention à l'heure ! Apportez votre déjeuner et une bouteille d'eau. Dans le musée, on ne peut pas prendre de photos.",
   "Si vous êtes malade, écrivez-moi jeudi soir.",
   "Isabelle Morel, professeure de français"],
  [("Thứ Sáu, lớp học làm gì?", "What does the class do on Friday?", ("Đi thăm bảo tàng", "Visits a museum"), ("Đi tắm biển", "Goes to the seaside"), ("Làm bài thi", "Takes a test")),
   ("Mọi người gặp nhau ở đâu?", "Where does everyone meet?", ("Trước cổng trường", "In front of the school"), ("Trong lớp học", "In the classroom"), ("Trước bảo tàng", "In front of the museum")),
   ("Bạn phải mang theo gì?", "What must you bring?", ("Bữa trưa và nước", "Lunch and water"), ("Máy ảnh", "A camera"), ("Tiền mua vé xe buýt", "Money for the bus")),
   ("Trong bảo tàng, không được làm gì?", "What is not allowed in the museum?", ("Chụp ảnh", "Taking photos"), ("Nói chuyện", "Talking"), ("Uống nước", "Drinking water")),
   ("Nếu bị ốm, bạn phải làm gì?", "What must you do if you are ill?", ("Viết cho cô giáo", "Write to the teacher"), ("Gọi điện đến bảo tàng", "Call the museum"), ("Đến trường lúc 9 giờ", "Come to school at 9"))]),
 ("b", 2): ("directions", NOT, "Parc des Quatre Saisons", [
   "Entrée : avenue de la Gare.",
   "À droite de l'entrée : les toilettes et les vélos à louer (4 € l'heure).",
   "À gauche de l'entrée : les jeux pour les enfants de 2 à 10 ans.",
   "Au centre du parc : le lac. Il est interdit de nager.",
   "Derrière le lac : le café, ouvert de 10 h à 18 h.",
   "À côté du café : le jardin des chiens. Dans les autres jardins, les chiens sont interdits."],
  [("Bạn muốn thuê xe đạp. Bạn đi đâu?", "You want to rent a bike. Where do you go?", ("Bên phải lối vào", "To the right of the entrance"), ("Bên trái lối vào", "To the left of the entrance"), ("Phía sau hồ", "Behind the lake")),
   ("Bên trái lối vào có gì?", "What is to the left of the entrance?", ("Khu trò chơi trẻ em", "The children's play area"), ("Nhà vệ sinh", "The toilets"), ("Quán cà phê", "The café")),
   ("Ở hồ, không được làm gì?", "What is not allowed at the lake?", ("Bơi", "Swimming"), ("Đi xe đạp", "Riding a bike"), ("Uống cà phê", "Drinking coffee")),
   ("Quán cà phê ở đâu?", "Where is the café?", ("Phía sau hồ", "Behind the lake"), ("Trước hồ", "In front of the lake"), ("Cạnh lối vào", "Next to the entrance")),
   ("Bạn đi dạo với chó. Bạn được vào chỗ nào?", "You are walking your dog. Where can you go?", ("Khu vườn cạnh quán cà phê", "To the garden next to the café"), ("Mọi khu vườn", "To every garden"), ("Khu trò chơi trẻ em", "To the children's play area"))]),
 ("b", 3): ("notice", NOT, "Rue de la Paix : les magasins en août", [
   "Boulangerie Dupuis : fermée du 1er au 20 août. Ouverte le 21 août à 7 h.",
   "Pharmacie du Centre : du lundi au samedi, de 9 h à 19 h. Le dimanche, de 9 h à midi.",
   "Coiffeur Jean : l'après-midi, sans rendez-vous. Fermé le lundi.",
   "Poste : en août, ouverte seulement le matin.",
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
   ("Ông Haddad làm gì?", "What does Mr Haddad do?", ("Ông chỉ dẫn cho người trẻ", "He gives young people advice"), ("Ông bán rau", "He sells vegetables"), ("Ông nấu ăn cho mọi người", "He cooks for everyone")),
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
    rubric = {"requiredSlots": [{"id": s[0], "description": T(*s[1]), "variants": s[2], "cueProvided": s[3], **({"repeatable": True} if fields is None else {})} for s in slots], "minTokens": mn, "maxTokens": mx,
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

FORMF, SMSG = O("writing.form_filling"), O("writing.short_message")
C = {"nom": ("Họ", "Surname"), "prenom": ("Tên", "First name"), "ne": ("Ngày sinh", "Born on"), "age": ("Tuổi", "Age"), "adr": ("Địa chỉ", "Address"), "tel": ("Điện thoại", "Phone"), "mail": ("Email", "Email")}
VIETNAMESE = ["vietnamienne", "vietnamien", "vietnam", "viet nam"]
write("a", 1, "fr.write.delf_a_fiche", "simple_form",
  ("Exercice 1 — Bạn muốn học bơi ở bể bơi thành phố và phải điền phiếu đăng ký. Bạn là phụ nữ Việt, làm y tá ở Lyon. Dùng thông tin trong thẻ và điền đủ mười ô bằng tiếng Pháp. Mỗi ô đúng được 1 điểm; hãy xem lại chính tả, vì ứng dụng so từng chữ.",
   "Exercise 1 — You want to take swimming lessons at the city pool and must fill in the registration form. You are a woman from Hanoi, and you work as a nurse in Lyon. Use the facts on the card and fill in the ten fields in French. Each right field earns 1 point. Check your spelling: the app compares letter by letter."),
  [(C["nom"], "NGUYEN"), (C["prenom"], "Mai"), (C["ne"], "14/03/1992"), (C["adr"], "25 rue Pasteur, 69007 Lyon"), (C["tel"], "06 39 98 14 25"), (C["mail"], "mai.nguyen@exemple.fr")],
  [("nom", ("họ của bạn", "the surname"), ["Nguyen"], True), ("prenom", ("tên của bạn", "the first name"), ["Mai"], True),
   ("naissance", ("ngày sinh", "the date of birth"), ["14/03/1992", "14 mars 1992", "14/03/92", "14-03-1992", "14/3/1992", "14-03-92"], True),
   ("nationalite", ("quốc tịch", "the nationality"), VIETNAMESE, False),
   ("profession", ("nghề nghiệp", "the job"), ["infirmière", "infirmier"], False),
   ("adresse", ("số nhà và tên đường", "the house number and street"), ["25 rue Pasteur"], True),
   ("code", ("mã bưu chính", "the postcode"), ["69007"], True), ("ville", ("thành phố", "the city"), ["Lyon"], True),
   ("telephone", ("số điện thoại", "the phone number"), ["06 39 98 14 25", "0639981425", "06 39981425"], True),
   ("courriel", ("địa chỉ email", "the email address"), ["mai.nguyen@exemple.fr"], True)],
  10, 60, ["Nguyen | Mai | 14/03/1992 | vietnamienne | infirmière | 25 rue Pasteur | 69007 | Lyon | 06 39 98 14 25 | mai.nguyen@exemple.fr"], FORMF,
  [("nom", "Nom"), ("prenom", "Prénom"), ("naissance", "Date de naissance"), ("nationalite", "Nationalité"), ("profession", "Profession"), ("adresse", "Adresse (numéro et rue)"), ("code", "Code postal"), ("ville", "Ville"), ("telephone", "Téléphone"), ("courriel", "Courriel")])
write("b", 1, "fr.write.delf_b_fiche", "simple_form",
  ("Exercice 1 — Bạn đăng ký một lớp học nấu món Pháp và phải điền phiếu. Bạn là đàn ông Việt, làm giáo viên ở Nantes, và muốn học vào thứ Bảy. Dùng thông tin trong thẻ và điền đủ mười ô bằng tiếng Pháp. Mỗi ô đúng được 1 điểm; hãy xem lại chính tả, vì ứng dụng so từng chữ.",
   "Exercise 1 — You are signing up for a French cooking class and must fill in the form. You are a man from Hanoi, you work as a teacher in Nantes, and you want the class on Saturdays. Use the facts on the card and fill in the ten fields in French. Each right field earns 1 point. Check your spelling: the app compares letter by letter."),
  [(C["nom"], "PHAM"), (C["prenom"], "Duc"), (C["age"], "35"), (C["adr"], "8 avenue Mozart, 44000 Nantes"), (C["tel"], "06 39 98 52 70"), (C["mail"], "duc.pham@exemple.fr")],
  [("nom", ("họ của bạn", "the surname"), ["Pham"], True), ("prenom", ("tên của bạn", "the first name"), ["Duc"], True), ("age", ("tuổi", "the age"), ["35"], True),
   ("nationalite", ("quốc tịch", "the nationality"), VIETNAMESE, False),
   ("profession", ("nghề nghiệp", "the job"), ["professeur", "professeure", "prof", "enseignant", "enseignante", "instituteur", "institutrice"], False),
   ("adresse", ("số nhà và tên đường", "the house number and street"), ["8 avenue Mozart", "8 av Mozart"], True),
   ("ville", ("mã bưu chính và thành phố", "the postcode and city"), ["44000 Nantes", "Nantes 44000"], True),
   ("telephone", ("số điện thoại", "the phone number"), ["06 39 98 52 70", "0639985270", "06 39985270"], True),
   ("courriel", ("địa chỉ email", "the email address"), ["duc.pham@exemple.fr"], True),
   ("jour", ("ngày học đã chọn", "the chosen day"), ["samedi", "samedis"], False)],
  10, 60, ["Pham | Duc | 35 ans | vietnamien | professeur | 8 avenue Mozart | 44000 Nantes | 06 39 98 52 70 | duc.pham@exemple.fr | samedi"], FORMF,
  [("nom", "Nom"), ("prenom", "Prénom"), ("age", "Âge"), ("nationalite", "Nationalité"), ("profession", "Profession"), ("adresse", "Adresse (numéro et rue)"), ("ville", "Code postal et ville"), ("telephone", "Téléphone"), ("courriel", "Courriel"), ("jour", "Jour du cours")])

GREET = ["bonjour", "bonsoir", "salut", "coucou", "cher", "chère", "hello", "chers", "chères"]
CLOSE = ["à bientôt", "à très bientôt", "à samedi", "à plus", "à plus tard", "à tout à l'heure", "à la semaine prochaine", "à lundi", "à dimanche", "à demain", "bises", "grosses bises", "bisous", "gros bisous", "je t'embrasse", "je vous embrasse", "amitiés", "amicalement",
         "cordialement", "bien cordialement", "bien à toi", "bien à vous", "au revoir", "bonne journée", "bonne soirée", "bonne semaine", "passe une bonne", "merci d'avance", "ton ami", "ton amie", "votre ami", "votre amie", "j'attends ta réponse", "j'attends votre réponse", "à très vite", "à vite", "salutations"]
write("a", 2, "fr.write.delf_a_message", "short_message",
  ("Exercice 2 — Bạn vừa chuyển đến nhà mới. Hãy viết cho một người bạn Pháp là Camille: nói rằng bạn có nhà mới, tả ngôi nhà, và mời Camille đến ăn tối. Có lời chào và lời chào kết. Viết ít nhất 40 từ.",
   "Exercise 2 — You have just moved. Write to your French friend Camille: say that you have a new home, describe it, and invite Camille to dinner. Start with a greeting and end with a closing. Write at least 40 words."),
  [],
  [("greeting", ("lời chào", "a greeting"), GREET, False),
   ("home", ("tin bạn có nhà mới", "the news of your new home"), ["nouvel appartement", "nouvelle maison", "nouvel appart", "nouveau logement", "nouveau studio", "nouvelle adresse", "nouveau chez moi", "nouvelle chambre", "nouveau quartier", "je déménage", "j'ai déménagé", "nous avons déménagé", "on a déménagé", "je viens de déménager", "j'habite maintenant", "maintenant j'habite", "j'habite dans un", "j'habite dans une", "appartement est nouveau", "maison est nouvelle", "appartement nouveau", "maison nouvelle", "je change de maison", "je change d'appartement", "j'ai changé d'appartement", "j'ai changé de maison"], False),
   ("describe", ("một câu tả ngôi nhà", "something that describes it"), ["il est", "elle est", "c'est", "il y a", "il a", "elle a", "est grand", "est grande", "est petit", "est petite", "est beau", "est belle", "est calme", "est joli", "est jolie", "j'ai une", "j'ai un grand", "j'ai deux", "j'ai trois", "avec une", "avec un", "avec deux", "avec trois", "près de", "près du", "à côté de", "à côté du", "pièces", "chambres", "balcon", "jardin", "au centre", "l'appartement est", "la maison est", "mon appartement est", "ma maison est", "il n'est pas", "elle n'est pas", "ce n'est pas", "il n'y a pas"], False),
   ("invite", ("lời mời ăn tối", "the invitation to dinner"), ["je t'invite", "je vous invite", "je voudrais t'inviter", "je voudrais vous inviter", "je veux t'inviter", "t'inviter", "vous inviter", "nous t'invitons", "tu es invité", "tu es invitée", "on t'invite", "viens dîner", "viens manger", "venir dîner", "venir manger", "viens chez moi", "venir chez moi", "venez dîner", "venez manger", "venez chez moi", "venez chez nous", "viens chez nous", "venir chez nous", "viens à la maison", "venir à la maison", "venir à mon", "tu peux venir", "vous pouvez venir", "peux tu venir", "pouvez vous venir", "tu veux venir", "veux tu venir", "vous voulez venir", "voulez vous venir", "tu viens", "viens tu", "est ce que tu viens", "dîner avec moi", "manger avec moi", "dîner chez moi", "manger chez moi", "dîner avec nous", "manger avec nous", "dînons ensemble", "dîner ensemble", "manger ensemble", "viens samedi", "viens dimanche", "viens vendredi", "viens visiter", "viens voir", "venir voir", "venir visiter"], False),
   ("closing", ("lời chào kết", "a closing"), CLOSE, False)],
  40, 120, ["Salut Camille ! Comment vas-tu ? J'ai un nouvel appartement à Lyon. Il est petit mais très calme. Il y a une chambre, une cuisine et un beau balcon. Il est à côté du parc. Tu veux venir dîner chez moi samedi soir ? Je fais un repas vietnamien. À bientôt ! Mai",
            "Chère Camille, je t'écris de ma nouvelle maison ! Elle est grande et elle a un jardin avec des fleurs. J'ai deux chambres et une grande cuisine. Est-ce que tu es libre dimanche ? Je t'invite à dîner à sept heures. Mon adresse est 12 rue du Port. Bises, Duc"], SMSG, None, KNOWN_A1)
write("b", 2, "fr.write.delf_b_message", "short_message",
  ("Exercice 2 — Bạn đang đi nghỉ. Hãy viết cho một đồng nghiệp Pháp là Julien: nói bạn đang ở đâu, thời tiết thế nào, bạn làm gì mỗi ngày, và khi nào bạn về. Có lời chào và lời chào kết. Viết ít nhất 40 từ.",
   "Exercise 2 — You are on holiday. Write to your French colleague Julien: say where you are, what the weather is like, what you do every day, and when you come back. Start with a greeting and end with a closing. Write at least 40 words."),
  [],
  [("greeting", ("lời chào", "a greeting"), GREET, False),
   ("place", ("nơi bạn đang ở", "where you are"), ["je suis à", "je suis au", "je suis en", "je suis dans", "je suis chez", "nous sommes à", "nous sommes au", "nous sommes en", "nous sommes dans", "nous sommes chez", "on est à", "on est au", "on est en", "je suis maintenant à", "je suis en vacances", "je passe mes vacances", "je passe des vacances", "je passe une semaine", "nous passons", "je reste à", "je reste au", "en vacances à", "en vacances au", "en vacances en", "vacances à", "vacances au", "vacances en", "je t'écris de", "je t'écris du", "je vous écris de", "je suis avec"], False),
   ("weather", ("thời tiết", "the weather"), ["il fait", "il ne fait pas", "il pleut", "il ne pleut pas", "il neige", "il y a du soleil", "il y a du vent", "il y a des nuages", "le soleil", "du soleil", "le temps est", "la météo est", "le ciel est", "un temps", "beau temps", "mauvais temps", "chaud", "froid", "degrés"], False),
   ("activity", ("việc bạn làm", "what you do"), ["je vais à la", "je vais au", "je vais dans", "je vais nager", "je vais manger", "nous allons à la", "nous allons au", "on va à la", "on va au", "je mange", "nous mangeons", "on mange", "je nage", "nous nageons", "on nage", "je me promène", "nous nous promenons", "on se promène", "je marche", "nous marchons", "on marche", "je visite", "nous visitons", "on visite", "je fais du", "je fais de la", "je fais de", "je fais des", "nous faisons", "on fait", "je lis", "je dors", "je joue", "nous jouons", "on joue", "je bois", "je prends", "nous prenons", "je regarde", "j'achète", "j'écoute", "je cuisine", "je danse", "je sors", "nous sortons", "je vois", "je me repose", "je me baigne", "je découvre", "je bronze", "je travaille", "je ne travaille pas"], False),
   ("return", ("ngày bạn về", "when you come back"), ["je rentre", "je reviens", "je retourne", "nous rentrons", "nous revenons", "nous retournons", "on rentre", "on revient", "je vais rentrer", "je vais revenir", "je serai", "je rentrerai", "je reviendrai", "je suis de retour", "de retour", "mon retour", "mon avion", "mon train", "je finis mes vacances", "mes vacances finissent", "je pars d'ici"], False),
   ("closing", ("lời chào kết", "a closing"), CLOSE, False)],
  40, 120, ["Bonjour Julien ! Je suis à Da Nang, au Vietnam, avec ma famille. Il fait très chaud et il y a du soleil. Le matin, je vais à la plage et je nage. Le soir, nous mangeons du poisson au restaurant. Je rentre à Paris dimanche. À lundi, au bureau ! Mai",
            "Cher Julien, je passe mes vacances à Nice. Il ne fait pas froid, mais il pleut un peu. Je visite les musées et je fais du vélo avec mes enfants. L'après-midi, je bois un café devant la mer. Je reviens samedi prochain. Comment ça va au travail ? Amicalement, Duc"], SMSG, None, KNOWN_A1)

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
        nodes[f"l{i}"] = {"kind": "learner", "id": f"l{i}", "prompt": T(*st["do"]), "expected": exp, "noMatchNext": f"r{i}", "scored": True}
        nodes[f"r{i}"] = {"kind": "partner", "id": f"r{i}", "text": st["again"], "clipId": f"{base}_{i}_s", "next": f"l{i}b"}
        nodes[f"l{i}b"] = {"kind": "learner", "id": f"l{i}b", "prompt": T(*st["do"]), "expected": exp, "noMatchNext": "t_miss", "scored": False}
    nodes["t_ok"] = {"kind": "terminal", "id": "t_ok", "outcome": "goal_met", "text": end, "clipId": pclip(f"{base}_end", end)}
    scenarios.append({"id": sid, "title": T(*title), "goal": T(*goal), "taskFamily": fam, "objectiveRefs": [obj], "startNodeId": "p0", "nodes": nodes,
                      "support": {"allowRepeat": True, "allowRephrase": True}, "reserved": True, "sourceRef": "original-project"})
    item(form, "p", task, {"type": "interactionScenario", "scenarioId": sid}, None, obj, gloss(" ".join(spoken + [end])))

def both(*pairs): return [w for p in pairs for w in p.split("/")]
NATIONS = both("vietnamien/vietnamienne", "français/française", "anglais/anglaise", "américain/américaine", "canadien/canadienne", "australien/australienne", "chinois/chinoise", "japonais/japonaise", "coréen/coréenne", "thaïlandais/thaïlandaise",
               "allemand/allemande", "espagnol/espagnole", "italien/italienne", "portugais/portugaise", "indien/indienne", "irlandais/irlandaise", "écossais/écossaise", "britannique/britanniques", "brésilien/brésilienne", "mexicain/mexicaine",
               "russe/russes", "belge/belges", "suisse/suisses", "néerlandais/néerlandaise", "polonais/polonaise", "philippin/philippine", "indonésien/indonésienne", "singapourien/singapourienne", "marocain/marocaine", "algérien/algérienne")
scenario("a", 1, "entretien", "conversation", CONV, ("Phần 1 — Phỏng vấn (entretien dirigé)", "Part 1 — Guided interview (entretien dirigé)"),
  ("Giám khảo hỏi bạn bốn câu về bản thân. Hãy trả lời về chính bạn, bằng câu ngắn.", "The examiner asks you four questions about yourself. Answer about yourself, in short sentences."), "A",
  [{"say": "Bonjour ! Asseyez-vous. Comment vous appelez-vous ?", "again": "Quel est votre nom, s'il vous plaît ?", "do": ("Hãy nói tên bạn.", "Say your name."), "intent": "give_name",
    "ok": ["Je m'appelle Mai.", "Bonjour, je m'appelle Mai Nguyen.", "Je suis Mai.", "Moi, c'est Mai.", "Mon nom est Nguyen.", "Mon prénom est Mai."],
    "need": [["je m'appelle", "moi c'est", "mon nom est", "mon nom c'est", "mon prénom est", "mon prénom c'est", "je me nomme", "je suis"]]},
   {"say": "Et quelle est votre nationalité ?", "again": "Vous venez de quel pays ?", "do": ("Hãy nói quốc tịch của bạn, hoặc nước bạn đến từ đó.", "Say your nationality, or the country you come from."), "intent": "give_nationality",
    "ok": ["Je suis vietnamienne.", "Je suis vietnamien.", "Je viens du Vietnam.", "Ma nationalité est vietnamienne.", "Je suis de nationalité vietnamienne.", "J'ai la nationalité vietnamienne."],
    "need": [NATIONS + ["je viens du", "je viens de", "je viens des", "je viens d'", "du vietnam", "au vietnam", "né en", "née en", "né au", "née au"]]},
   {"say": "Qu'est-ce que vous faites dans la vie ?", "again": "Quel est votre travail ? Vous êtes étudiant ?", "do": ("Hãy nói nghề nghiệp hoặc việc học của bạn.", "Say what your job is, or what you study."), "intent": "give_job",
    "ok": ["Je suis infirmière.", "Je suis étudiant.", "Je suis étudiante.", "Je travaille dans un restaurant.", "Je suis professeur.", "Je ne travaille pas.", "Je suis retraité.", "J'étudie le français."],
    "need": [["je suis", "je travaille", "j'étudie", "étudiant", "étudiante", "je fais des études", "je cherche", "ma profession", "mon métier", "mon travail", "je ne travaille pas", "j'ai un restaurant", "j'ai un magasin", "je vends", "je m'occupe", "à la maison", "à la retraite", "professeur", "infirmière", "infirmier", "ingénieur", "cuisinier", "cuisinière", "serveur", "serveuse", "vendeur", "vendeuse", "comptable", "médecin", "employé", "employée"]]},
   {"say": "Et le week-end, qu'est-ce que vous aimez faire ?", "again": "Que faites-vous le samedi et le dimanche ?", "do": ("Hãy nói bạn thích làm gì vào cuối tuần.", "Say what you like doing at the weekend."), "intent": "give_leisure",
    "ok": ["J'aime lire et écouter de la musique.", "Le week-end, je vais au parc.", "Je fais du sport.", "J'aime cuisiner.", "Je me promène avec mes enfants.", "Je regarde des films.", "Je dors !"],
    "need": [["j'aime", "j'adore", "je préfère", "je vais", "je fais", "je joue", "je lis", "j'écoute", "je regarde", "je me promène", "je cuisine", "je dors", "je reste", "je sors", "je vois", "je visite", "je travaille", "je nage", "je mange", "je voyage", "je danse", "je chante", "je me repose", "je cours", "je marche", "nous allons", "nous faisons", "nous regardons", "nous jouons", "on va", "on fait", "on regarde", "on joue", "lire", "dormir", "cuisiner", "voyager", "danser", "chanter", "nager", "courir", "marcher", "me promener", "voir mes amis", "faire du", "faire de la", "jouer", "regarder", "écouter", "aller au", "aller à la"]]}],
  "Très bien, merci. On passe à la partie deux.", MISS_EXAM)
LANGS = ["vietnamien", "français", "anglais", "chinois", "japonais", "coréen", "espagnol", "allemand", "italien", "russe", "portugais", "thaï", "arabe", "hindi", "néerlandais", "polonais"]
scenario("b", 1, "entretien", "conversation", CONV, ("Phần 1 — Phỏng vấn (entretien dirigé)", "Part 1 — Guided interview (entretien dirigé)"),
  ("Giám khảo hỏi bạn bốn câu về bản thân. Hãy trả lời về chính bạn, bằng câu ngắn.", "The examiner asks you four questions about yourself. Answer about yourself, in short sentences."), "A",
  [{"say": "Bonjour ! On commence. Vous avez quel âge ?", "again": "Quel âge avez-vous ?", "do": ("Hãy nói tuổi của bạn.", "Say how old you are."), "intent": "give_age",
    "ok": ["J'ai trente-deux ans.", "J'ai vingt-cinq ans.", "Trente-deux ans.", "J'ai 45 ans.", "J'ai soixante ans."], "need": [["ans"]], "not": [f"je suis {n}" for n in ("dix", "vingt", "trente", "quarante", "cinquante", "soixante", "quatre-vingt")]},
   {"say": "Vous habitez où ?", "again": "Dans quelle ville habitez-vous ?", "do": ("Hãy nói bạn sống ở đâu.", "Say where you live."), "intent": "give_home",
    "ok": ["J'habite à Lyon.", "J'habite à Hanoï, au Vietnam.", "Je vis à Paris.", "J'habite dans un petit village.", "J'habite près de Nantes.", "À Hanoï."],
    "need": [["j'habite", "je vis", "nous habitons", "nous vivons", "on habite", "on vit", "ma maison est", "mon appartement est", "à hanoï", "à hanoi", "à paris", "à lyon", "à saïgon", "à marseille", "à toulouse", "au vietnam", "en france", "à hô chi minh ville", "à ho chi minh ville", "à da nang"]]},
   {"say": "Parlez-moi de votre famille.", "again": "Vous avez des enfants, des frères ou des sœurs ?", "do": ("Hãy nói một câu về gia đình bạn.", "Say something about your family."), "intent": "give_family",
    "ok": ["J'ai deux enfants.", "J'ai un frère et une sœur.", "Je suis mariée et j'ai un fils.", "Je n'ai pas d'enfants.", "Ma famille est au Vietnam.", "Nous sommes cinq.", "J'habite avec mes parents.", "Je suis célibataire."],
    "need": [["frère", "frères", "sœur", "sœurs", "enfant", "enfants", "fils", "fille", "filles", "garçon", "garçons", "mari", "femme", "parents", "mère", "père", "maman", "papa", "famille", "célibataire", "marié", "mariée", "divorcé", "divorcée", "nous sommes", "on est", "grand-mère", "grand-père", "grands-parents", "petit-fils", "petite-fille", "cousin", "cousine", "cousins", "oncle", "tante", "bébé", "copain", "copine", "fiancé", "fiancée", "seul", "seule", "personnes"]]},
   {"say": "Quelles langues parlez-vous ?", "again": "Vous parlez vietnamien ? Anglais ?", "do": ("Hãy nói bạn nói được những thứ tiếng nào.", "Say which languages you speak."), "intent": "give_languages",
    "ok": ["Je parle vietnamien et un peu français.", "Je parle vietnamien.", "Vietnamien et anglais.", "Je parle anglais et j'apprends le français."], "need": [LANGS]}],
  "Très bien, merci. On passe à la partie deux.", MISS_EXAM)

ASK = ["vous", "votre", "vos", "quel", "quelle", "quels", "quelles", "est-ce que", "qu'est-ce que", "tu", "ton", "ta", "tes", "combien", "où", "comment", "quand", "à quelle heure", "qui"]
def card(vi, en): return (f"Thẻ từ: « {vi[0]} » ({vi[1]}). Hãy hỏi giám khảo một câu về chủ đề này.", f"Word card: \"{vi[0]}\" ({en}). Ask the examiner a question about it.")
scenario("a", 2, "echange", "information_exchange", CONV, ("Phần 2 — Trao đổi thông tin (échange d'informations)", "Part 2 — Exchange of information (échange d'informations)"),
  ("Bạn muốn biết về giám khảo. Với mỗi thẻ từ, hãy đặt một câu hỏi (dùng vous). Ở đây có bốn thẻ; kỳ thi thật có sáu.", "You want to get to know the examiner. Ask one question for each word card (use vous). There are four cards here; the real exam has six."), "A",
  [{"say": "Maintenant, vous me posez des questions. Première carte : enfants.", "again": "Posez-moi une question avec le mot enfants.", "do": card(("enfants", "con cái"), "children"), "intent": "ask_children",
    "ok": ["Vous avez des enfants ?", "Est-ce que vous avez des enfants ?", "Avez-vous des enfants ?", "Combien d'enfants avez-vous ?", "Vous avez combien d'enfants ?", "Comment s'appellent vos enfants ?"], "need": [["enfant", "enfants", "fils", "fille", "filles", "garçon"], ASK]},
   {"say": "J'ai deux enfants, un garçon et une fille. Deuxième carte : sport.", "again": "Et une question avec le mot sport ?", "do": card(("sport", "thể thao"), "sport"), "intent": "ask_sport",
    "ok": ["Vous faites du sport ?", "Est-ce que vous aimez le sport ?", "Quel sport faites-vous ?", "Quel est votre sport préféré ?", "Vous jouez au football ?", "Vous aimez nager ?"], "need": [["sport", "sports", "football", "foot", "tennis", "vélo", "nager", "natation", "courir", "yoga", "badminton", "basket", "volley", "jouez", "gym"], ASK]},
   {"say": "Je fais du vélo le dimanche. Troisième carte : voiture.", "again": "Et une question avec le mot voiture ?", "do": card(("voiture", "ô tô"), "car"), "intent": "ask_car",
    "ok": ["Vous avez une voiture ?", "Est-ce que vous avez une voiture ?", "Avez-vous une voiture ?", "De quelle couleur est votre voiture ?", "Vous venez au travail en voiture ?"], "need": [["voiture", "voitures", "conduisez", "conduire"], ASK]},
   {"say": "Je n'ai pas de voiture, je prends le bus. Dernière carte : petit déjeuner.", "again": "Et une question avec les mots petit déjeuner ?", "do": card(("petit déjeuner", "bữa sáng"), "breakfast"), "intent": "ask_breakfast",
    "ok": ["Qu'est-ce que vous mangez au petit déjeuner ?", "Vous prenez un petit déjeuner ?", "À quelle heure prenez-vous le petit déjeuner ?", "Que mangez-vous le matin ?", "Vous buvez du café le matin ?"], "need": [["petit déjeuner", "le matin", "déjeunez", "mangez-vous", "vous mangez", "vous buvez", "buvez-vous"], ASK]}],
  "Le matin, je prends un café et du pain. Merci pour vos questions !", MISS_EXAM)
scenario("b", 2, "echange", "information_exchange", CONV, ("Phần 2 — Trao đổi thông tin (échange d'informations)", "Part 2 — Exchange of information (échange d'informations)"),
  ("Bạn muốn biết về giám khảo. Với mỗi thẻ từ, hãy đặt một câu hỏi (dùng vous). Ở đây có bốn thẻ; kỳ thi thật có sáu.", "You want to get to know the examiner. Ask one question for each word card (use vous). There are four cards here; the real exam has six."), "A",
  [{"say": "Maintenant, vous me posez des questions. Première carte : musique.", "again": "Posez-moi une question avec le mot musique.", "do": card(("musique", "âm nhạc"), "music"), "intent": "ask_music",
    "ok": ["Vous aimez la musique ?", "Est-ce que vous écoutez de la musique ?", "Quelle musique aimez-vous ?", "Quelle est votre musique préférée ?", "Vous jouez de la guitare ?", "Vous aimez chanter ?"], "need": [["musique", "musiques", "chanson", "chansons", "chanteur", "chanteuse", "chanter", "chantez", "guitare", "piano", "concert", "concerts"], ASK]},
   {"say": "J'écoute de la musique tous les soirs. Deuxième carte : animal.", "again": "Et une question avec le mot animal ?", "do": card(("animal", "con vật"), "animal"), "intent": "ask_pet",
    "ok": ["Vous avez un animal ?", "Est-ce que vous avez un chat ?", "Vous aimez les animaux ?", "Quel est votre animal préféré ?", "Avez-vous un chien ?"], "need": [["animal", "animaux", "chat", "chats", "chien", "chiens", "oiseau", "poisson", "lapin"], ASK]},
   {"say": "J'ai un vieux chat, il s'appelle Félix. Troisième carte : restaurant.", "again": "Et une question avec le mot restaurant ?", "do": card(("restaurant", "nhà hàng"), "restaurant"), "intent": "ask_restaurant",
    "ok": ["Vous allez souvent au restaurant ?", "Quel est votre restaurant préféré ?", "Est-ce que vous aimez les restaurants vietnamiens ?", "Vous aimez manger au restaurant ?", "Quel plat aimez-vous ?"], "need": [["restaurant", "restaurants", "resto", "plat", "plats", "cuisine", "manger", "mangez"], ASK]},
   {"say": "Je vais au restaurant le samedi avec mon mari. Dernière carte : vacances.", "again": "Et une question avec le mot vacances ?", "do": card(("vacances", "kỳ nghỉ"), "holidays"), "intent": "ask_holidays",
    "ok": ["Où allez-vous en vacances ?", "Vous partez en vacances cet été ?", "Quand est-ce que vous partez en vacances ?", "Vous aimez les vacances à la mer ?", "Avec qui partez-vous en vacances ?"], "need": [["vacances", "voyage", "voyages", "voyager", "voyagez"], ASK]}],
  "En août, je vais à la mer. Merci pour vos questions !", MISS_EXAM)

HOWMUCH = ["combien", "l'addition", "quel est le prix", "quel prix", "le prix", "je vous dois"]
scenario("a", 3, "cafe", "transaction", PRAC, ("Phần 3 — Đóng vai: ở quán cà phê (dialogue simulé)", "Part 3 — Role play: at the café (dialogue simulé)"),
  ("Bạn ở quán cà phê. Hãy gọi một cà phê và một bánh sandwich, ăn tại quán, hỏi giá và trả tiền. Nhớ nói lịch sự (bonjour, s'il vous plaît, merci).", "You are in a café. Order a coffee and a sandwich, eat there, ask the price and pay. Be polite (bonjour, s'il vous plaît, merci)."), "B",
  [{"say": "Bonjour ! Qu'est-ce que vous prenez ?", "again": "Vous désirez ?", "do": ("☕🥪 Hãy chào và gọi một cà phê và một bánh sandwich.", "☕🥪 Say hello and order a coffee and a sandwich."), "intent": "order",
    "ok": ["Bonjour, un café et un sandwich, s'il vous plaît.", "Je voudrais un café et un sandwich, s'il vous plaît.", "Je vais prendre un sandwich et un café.", "Un sandwich au fromage et un café."], "need": [["café", "cafés", "expresso", "espresso"], ["sandwich", "sandwichs", "sandwiches"]]},
   {"say": "Très bien. C'est sur place ou à emporter ?", "again": "Vous mangez ici ?", "do": ("🪑 Hãy nói bạn ăn tại quán.", "🪑 Say that you are eating here."), "intent": "eat_in",
    "ok": ["Sur place, s'il vous plaît.", "C'est sur place.", "Je mange ici.", "Ici, merci.", "Oui, ici."], "need": [["sur place", "ici", "à table", "je reste"]], "not": ["à emporter"]},
   {"say": "Voilà votre café et votre sandwich. Et avec ça ?", "again": "Vous voulez autre chose ?", "do": ("💶 Hãy nói thế là đủ, và hỏi giá tiền.", "💶 Say that is all, and ask how much it is."), "intent": "ask_price",
    "ok": ["C'est tout, merci. Ça fait combien ?", "Non merci. C'est combien ?", "Combien ça coûte ?", "Je vous dois combien ?", "L'addition, s'il vous plaît."], "need": [HOWMUCH]},
   {"say": "Ça fait neuf euros.", "again": "Neuf euros, s'il vous plaît.", "do": ("💶 Đưa tờ 10 € và nói một câu phù hợp.", "💶 Hand over a 10 € note and say something suitable."), "intent": "pay",
    "ok": ["Voilà dix euros.", "Voilà.", "Voici.", "Tenez.", "Tenez, dix euros.", "Dix euros, voilà. Merci."], "need": [["voilà", "voici", "tenez", "dix euros", "10 euros", "un billet", "gardez la monnaie"]]}],
  "Merci ! Et voilà un euro. Bon appétit !", MISS_SHOP)
scenario("b", 3, "gare", "transaction", PRAC, ("Phần 3 — Đóng vai: ở quầy vé nhà ga (dialogue simulé)", "Part 3 — Role play: at the station ticket office (dialogue simulé)"),
  ("Bạn ở quầy vé. Hãy mua một vé khứ hồi đi Lyon cho ngày mai, chọn buổi sáng, hỏi giá và trả bằng thẻ. Nhớ nói lịch sự (bonjour, s'il vous plaît, merci).", "You are at the ticket office. Buy a return ticket to Lyon for tomorrow, choose the morning, ask the price and pay by card. Be polite (bonjour, s'il vous plaît, merci)."), "B",
  [{"say": "Bonjour, je vous écoute.", "again": "Vous voulez un billet pour quelle ville ?", "do": ("🎫 Hãy chào và xin mua một vé đi Lyon cho ngày mai.", "🎫 Say hello and ask for a ticket to Lyon for tomorrow."), "intent": "ask_ticket",
    "ok": ["Bonjour, je voudrais un billet pour Lyon, pour demain, s'il vous plaît.", "Un billet pour Lyon demain, s'il vous plaît.", "Demain, je vais à Lyon. Je voudrais un billet.", "Bonjour, je veux aller à Lyon demain."], "need": [["lyon", "lion"], ["demain"]]},
   {"say": "Très bien. Aller simple ou aller-retour ?", "again": "Vous rentrez en train aussi ?", "do": ("🔁 Hãy nói bạn muốn vé khứ hồi.", "🔁 Say that you want a return ticket."), "intent": "return_ticket",
    "ok": ["Aller-retour, s'il vous plaît.", "Un aller-retour.", "Je voudrais un aller et retour.", "Oui, je rentre en train."], "need": [["aller-retour", "aller et retour", "retour", "je rentre", "je reviens"]], "not": ["aller simple"]},
   {"say": "Vous partez le matin ou l'après-midi ?", "again": "À quelle heure voulez-vous partir ?", "do": ("🌅 Hãy nói bạn muốn đi buổi sáng.", "🌅 Say that you want to leave in the morning."), "intent": "choose_time",
    "ok": ["Le matin, s'il vous plaît.", "Je pars le matin.", "Je préfère le matin.", "Je voudrais partir le matin.", "À huit heures du matin."], "need": [["matin"]], "not": ["l'après-midi"]},
   {"say": "Il y a un train à huit heures. Ça va ?", "again": "Le train est à huit heures. D'accord ?", "do": ("💶 Hãy đồng ý và hỏi giá vé.", "💶 Agree and ask how much the ticket is."), "intent": "ask_price",
    "ok": ["Oui, c'est parfait. C'est combien ?", "D'accord. Combien ça coûte ?", "Oui, très bien. Quel est le prix ?", "Ça va. Ça fait combien ?"], "need": [HOWMUCH + ["coûte"]]},
   {"say": "Ça fait soixante-quatre euros.", "again": "Soixante-quatre euros. Vous payez comment ?", "do": ("💳 Hãy nói bạn trả bằng thẻ.", "💳 Say that you are paying by card."), "intent": "pay_card",
    "ok": ["Je paie par carte, s'il vous plaît.", "Par carte.", "Voilà ma carte.", "Je peux payer par carte ?", "Avec ma carte, merci."], "need": [["carte", "carte bancaire", "carte bleue"]]}],
  "Merci, voilà vos billets. Bon voyage !", MISS_SHOP)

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
  "Luyện theo định dạng công khai của kỳ thi DELF A1 tout public (France Éducation international): Nghe, Đọc, Viết và Nói, với số bài, thời gian và cách tính điểm của kỳ thi. Kỳ thi có hai dạng đề đang dùng song song; ở đây là dạng mà mọi câu nghe và đọc đều là câu chọn đáp án. Câu hỏi hiện bằng ngôn ngữ của bạn, còn trong kỳ thi thật là tiếng Pháp. Phần Viết: ứng dụng so từng ô của phiếu, và xem tin nhắn có đủ ý, lời chào, lời kết và độ dài không; ứng dụng không chấm được ngữ pháp. Phần Nói: ứng dụng đóng vai giám khảo và tìm những từ cần có trong câu trả lời; ứng dụng không chấm phát âm hay ngữ pháp. Khoá chỉ dạy 126 từ, nên bài thi có nhiều từ ngoài khoá; nghĩa của chúng hiện ra sau khi bạn trả lời. Mọi câu hỏi do khoá học tự soạn, không phải đề thi thật.",
  "Practise the public format of the DELF A1 tout public (France Éducation international): listening, reading, writing and speaking, with the exam's exercises, timing and scoring. Two paper formats are in use; this is the one where every listening and reading answer is ticked. The questions are in your language; in the real exam they are in French. Writing: the app compares each field of the form, and checks that the message has its points, a greeting, a closing and the length; it cannot mark grammar. Speaking: the app plays the examiner and looks for the words an answer needs; it does not mark pronunciation or grammar. The course teaches 126 words, so the papers use many words beyond it; their meaning appears after you answer. Every question is original to this course, never a real exam item."),
 "formatSource": {"publisher": "France Éducation international", "references": [
   ref("/diplome/delf-tout-public/niveau-a1", "DELF tout public, niveau A1"), ref("/document/manuel-candidat-delf-a1", "Manuel du candidat DELF A1 (juillet 2026)"),
   ref("/document/delfa1toutpubliccandidatexemple2", "Exemple de sujet DELF A1 tout public, épreuves collectives (exemple 2)"), ref("/document/delf-dalf-a1-tp-candidat-ind-sujet-demo", "Exemple de sujet DELF A1 tout public, épreuve individuelle"),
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
    task(2, ("Exercice 2 — Viết một tin nhắn", "Exercise 2 — Write a message"), ("Viết tin nhắn ít nhất 40 từ. Điểm ở đây là ước tính: ứng dụng xem đủ ý, lời chào, lời kết và độ dài, không chấm ngữ pháp.", "Write a message of at least 40 words. The points are an estimate: the app checks the points of the task, the greeting, the closing and the length, not the grammar."), "short_text", 1, answerWords={"min": 40, "max": 110}, points=15)]},
  {"id": "speaking", "skill": "speaking", "title": T("Production orale — Nói", "Production orale — Speaking"), "minutes": 7, "preparationMinutes": 10, "maxPoints": 25, "simulatedIndividually": True, "tasks": [
    task(1, ("Partie 1 — Phỏng vấn", "Part 1 — Guided interview"), ("Trả lời câu hỏi của giám khảo về bản thân. Phần này không có thời gian chuẩn bị.", "Answer the examiner's questions about yourself. There is no preparation for this part."), "conversation", 1, speakingMinutes={"min": 1, "max": 1.5}),
    task(2, ("Partie 2 — Trao đổi thông tin", "Part 2 — Exchange of information"), ("Đặt câu hỏi cho giám khảo với các thẻ từ.", "Ask the examiner questions with the word cards."), "conversation", 1, speakingMinutes={"min": 1.5, "max": 2}),
    task(3, ("Partie 3 — Đóng vai", "Part 3 — Role play"), ("Mua hoặc gọi thứ gì đó, hỏi giá và trả tiền. (Trong kỳ thi thật bạn chọn một trong hai tình huống.)", "Buy or order something, ask the price and pay. (In the real exam you choose one of two situations.)"), "conversation", 1, speakingMinutes={"min": 1.5, "max": 2})]}],
 "passRule": {"sectionMinimums": [{"section": s, "min": 5} for s in ("listening", "reading", "writing", "speaking")], "total": {"title": T("Tổng điểm — cả bốn phần", "Total — all four parts"), "min": 50}, "everySectionTaken": True},
 "scoring": {"perItem": "share_of_section_points", "negativeMarking": False},
 "readiness": {"bands": [
   {"id": "ready_estimate", "minGroupShare": 0.6, "label": T("Mức sẵn sàng ước tính: tốt", "Estimated readiness: good"),
    "message": T("Ở lần thi thử này, mỗi phần đều được ít nhất 15 trên 25 điểm, cao hơn mức của định dạng thi một khoảng an toàn. Đây là mức sẵn sàng ước tính từ bài luyện của khoá học, không phải điểm thi thật.",
                 "In this mock every part has at least 15 of 25 points, comfortably above the format's thresholds. This is an estimated readiness from the course's practice, not a real exam score.")},
   {"id": "getting_close", "minGroupShare": 0.5, "label": T("Mức sẵn sàng ước tính: gần đạt", "Estimated readiness: getting close"),
    "message": T("Mỗi phần và tổng điểm đều được ít nhất một nửa số điểm, nhưng chưa có khoảng an toàn. Hãy luyện thêm các phần yếu bên dưới.", "Every part and the total have at least half the points, without a safety margin yet. Practise the weak areas below.")},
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
