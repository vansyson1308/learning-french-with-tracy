"""The seven checkpoints and the placement check of pt-vi, with the clips, readings, speech items, writing tasks and
conversations kept for them: no lesson may use them (speech, writing and conversations say so with reserved: true; the
lessons are generated before this file adds its clips and readings, so they cannot name one). Items are lines of the lesson DSL
(pt_lesson_lib), so the same guards hold: no option that is also right, no word of Portugal among the options.

It stops when a section's check asks for a word that no lesson up to the end of that section teaches or shows twice, and
when an item repeats a sentence of a lesson. usage: python3 -I pt-assessment.py <repo root>  (after the layer and lesson generators)"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pt_lesson_lib as lib  # noqa: E402
import pt_text  # noqa: E402
from pt_layers import others_have, wrong_cents, ACCEPT, AGE, AN, CITY, CLOSING, COUNTRY, DI, FROM, FROM_NO, FW, GREETING, GREETING_TO, INFO, NAME, CARD, GOODBYE, THANKS, VIETNAM, clock, third, wrong_minutes, clip, forms, gl, put, reading, scenario, slot, speech, writing  # noqa: E402

ROOT = sys.argv[1]
DRAFTS = f"{ROOT}/content/pt/_drafts"
# The section by whose end the lessons have taught a word, or shown it in two exercises.
MET, _times = {}, {}
_texts = pt_text.layer_texts(lib.CLIPS.values(), lib.READINGS.values(), lib.SCENARIOS.values())
for k in range(1, 7):
    for s in json.load(open(f"{DRAFTS}/lessons/parts/s{k}.met.json", encoding="utf-8"))["taught"]:
        MET[s] = min(k, MET.get(s, 9))
    for rec in lib._jsonl(f"{DRAFTS}/lessons/parts/s{k}.jsonl"):
        for e in rec["exercises"]:
            for s in lib.IX.ids(pt_text.shown_and_text(e, *_texts)[1]):
                _times[s] = _times.get(s, 0) + 1
                if _times[s] == 2:
                    MET[s] = min(k, MET.get(s, 9))
SEEN = {json.dumps({k: v for k, v in e.items() if k not in ("id", "objectiveTargets", "audioTarget", "correct", "options", "tokens")}, ensure_ascii=False, sort_keys=True): e["id"]
        for r in lib._jsonl(f"{DRAFTS}/lessons/OUTPUT.jsonl") for e in r["exercises"] if e["type"] not in ("articleSelect", "match")}
problems = []
clips, readings, spoken, tasks, talks = [], [], [], [], []


def c(cid, kind, segs, objs, units=1):
    clips.append(clip(cid, kind, segs, objs, units))


def r(rid, kind, title, blocks, objs, glossary, units):
    readings.append(reading(rid, kind, title, blocks, objs, glossary, units))


def sp(slug, family, obj, kind, instruction, target, variants=(), facts=(), emoji=None, concepts=None, refused=None, vi=None):
    item, _ = speech(slug, family, [obj], kind, instruction, target, variants, facts, emoji, concepts, refused, reserved=True, vi=vi)
    # No model clip and no word evidence: the learner hears nothing before or after a scored attempt.
    item.update(modelAudioRef=None, evidenceLexemeRefs=[])
    spoken.append(item)


def w(*a, **k):
    tasks.append(writing(*a, reserved=True, **k))


def talk(*a, **k):
    s, own = scenario(*a, reserved=True, **k)
    talks.append(s)
    clips.extend(own)


def ready():
    """The DSL reads the layers from the library's tables."""
    for table, rows in ((lib.CLIPS, clips), (lib.READINGS, readings), (lib.SPEECH, spoken), (lib.WRITING, tasks), (lib.SCENARIOS, talks)):
        table.update({x["id"]: {**x, "reserved": False} for x in rows})


def item(slug, objs, line, upto, free=()):
    lib._here[0] = slug
    e = lib.build(line, [])
    e = e[0] if isinstance(e, list) else e
    ids = e.pop("_ids")
    e.pop("_shown", None)
    e.pop("objectiveTargets", None)
    if e["type"] != "select" or e["mode"] == "nativeToTarget":
        e.pop("audioTarget", None)
    if e["type"] == "select" and e["mode"] == "nativeToTarget":
        # A picture on a Portuguese option would answer the Vietnamese prompt without any Portuguese.
        e["options"] = [{k: v for k, v in o.items() if k != "emoji"} if isinstance(o, dict) else o for o in e["options"]]
    late = sorted(s for s in ids if MET.get(s, 0) > upto and s not in free)
    if late:
        problems.append(f"{slug}: {late} new after section {upto}")
    key = json.dumps({k: v for k, v in e.items() if k not in ("options", "correct", "tokens")}, ensure_ascii=False, sort_keys=True)
    if key in SEEN and not re.match(r"a |[tnl] [\w-]+:", line):
        problems.append(f"{slug}: repeats {SEEN[key]}")
    return e, [f"pt.obj.{o}" for o in objs.split()]


OBJ = {o["id"]: o["essential"] for o in lib._jsonl(f"{DRAFTS}/objectives/OUTPUT.jsonl")}


def bank(prefix, upto, text):
    """'slug | objectives || DSL line' per item."""
    out = []
    for line in (x.strip() for x in text.strip().splitlines()):
        if not line:
            continue
        head, dsl = line.split(" || ", 1)
        slug, objs = (x.strip() for x in head.split("|"))
        e, targets = item(f"{prefix}.{slug}", objs, dsl, upto)
        e["id"] = f"pt-cpx-{prefix}-{slug}"
        out.append({"id": f"pt.cpi.{prefix}.{slug}", "itemVersion": 1, "exercise": e, "objectiveTargets": targets, "essential": prefix == "cap" or OBJ[targets[0]]})
    return out


# ---- the inputs of section 3 --------------------------------------------------------------------------------------
c("cp3_estacao", "word_phrase", [("A", "a estação")], [FW])
c("cp3_janela", "word_phrase", [("B", "a janela")], [FW])
c("cp3_ditado_semana", "word_phrase", [("A", "todos os dias")], [FW])
# The second kind of listening task on an A1 objective: without it the claim gate has one family only.
c("cp3_ditado_onibus", "announcement", [("B", "O ônibus sai agora.")], [AN])
c("cp3_preco", "factual", [("B", "O bolo de chocolate custa cinco reais.")], [INFO], 2)
c("cp3_curso", "factual", [("A", "O curso de inglês começa às nove da manhã.")], [INFO], 2)
c("cp3_festa", "factual", [("B", "A festa da escola não é na sexta. É no domingo.")], [INFO], 2)
c("cp3_trem", "announcement", [("A", "Atenção: o ônibus para Santos sai hoje às três horas.")], [AN], 2)
c("cp3_restaurante", "announcement", [("B", "Hoje o restaurante abre às sete da noite.")], [AN], 2)
c("cp3_livro", "instruction", [("A", "Fechem o livro e escrevam seu nome no papel, por favor.")], [AN], 2)
c("cp3_dlg_cha", "dialogue", [("A", "Você quer um café?"), ("B", "Não, obrigada. Eu quero um chá.")], [DI], 2)
c("cp3_dlg_morar", "dialogue", [("B", "Onde você mora?"), ("A", "Moro em Campinas. Minha família mora em Santos.")], [DI], 2)
c("cp3_dlg_cinema", "dialogue", [("A", "Vamos ao cinema na sexta?"), ("B", "Na sexta eu trabalho. No domingo?"), ("A", "Combinado!")], [DI], 3)
MSGS, NOTE, TEXT = ["reading.short_messages"], ["reading.notices_info"], ["reading.short_texts"]
r("cp3_mensagem", "message", None, ["Oi, Mai! No domingo eu vou a Santos de ônibus. O ônibus sai às oito horas. Você quer ir comigo?", "Lucas"], MSGS, [], 3)
r("cp3_livraria", "notice", "Horário", ["Livraria Central", "Segunda a sexta-feira: 9h – 19h", "Sábado: 10h – 14h", "Domingo: fechada"], NOTE, [gl("Central", "Trung Tâm", "central"), gl("Sábado", "thứ Bảy", "Saturday")], 3)
r("cp3_ana", "description", None, ["Meu nome é Ana. Eu tenho trinta anos e moro em Curitiba com meus dois filhos e um gato. Nas férias nós vamos sempre à praia."], TEXT, [], 3)
r("cp3_paulo", "narrative", None, ["Paulo acorda às seis horas. Ele toma um café e vai de ônibus para o hotel. Ele trabalha na recepção. À noite ele estuda inglês."], TEXT, [], 4)

# ---- section 4: speaking ------------------------------------------------------------------------------------------
F, SI, IG, DE = "formulaic_exchange", "self_introduction", "information_giving", "description"
FORMAL, SELF, GIVE, DESC = "speaking.formulaic", "speaking.self_intro", "speaking.give_info", "speaking.describe"
S, I, P = "situation_prompt", "information_prompt", "picture_prompt"
sp("cp4_evening", F, FORMAL, S, ("Bạn bước vào nhà hàng lúc tám giờ tối. Hãy chào người phục vụ.", "You walk into a restaurant at eight in the evening. Greet the waiter."), "Boa noite!", ["Oi, boa noite", "Olá, boa noite", "Boa noite, tudo bem", "Oi, tudo bem", "Boa noite, senhor", "Boa noite, senhora", "Olá", "Oi"], concepts=[["boa noite", "oi", "olá", "opa"]], refused=["bom dia", "boa tarde", "tchau", "até"])
sp("cp4_thanks", F, FORMAL, S, ("Một người lạ giữ cửa cho bạn. Hãy cảm ơn.", "A stranger holds the door for you. Say thank you."), "Obrigado!", ["Obrigada", "Muito obrigado", "Muito obrigada", "Obrigado, senhor", "Obrigada, senhora", "Valeu", "Obrigado, você é muito gentil"], concepts=[THANKS], refused=["não obrigado", "não obrigada"])
sp("cp4_water", F, FORMAL, S, ("Trong quán, hãy lịch sự xin một cốc nước.", "In a café, politely ask for a glass of water."), "Um copo de água, por favor.", ["Um copo d'água, por favor", "Uma água, por favor", "Água, por favor", "Quero um copo de água, por favor", "Eu quero um copo de água, por favor", "Eu gostaria de um copo de água, por favor", "Por favor, um copo de água", "Só água, por favor, não quero gelo", "Não, só uma água, por favor", "Por favor, só água, não quero gelo", "Você pode me dar um copo de água, por favor", "Me dá um copo de água, por favor"], concepts=[["água", "d'água"], ["por favor", "por gentileza", "gostaria", "queria", "poderia", "pode me", "pode trazer", "pode dar", "pode ser", "se faz favor", "se puder", "você me traz", "você me dá", "me traz", "dá pra", "dá para", "será que", "posso tomar", "posso beber", "obrigado", "obrigada"]], refused=["não quero água", "não quero um copo", "água não", "não obrigado", "não obrigada", "sem água"])
sp("cp4_name", SI, SELF, I, ("Bạn là Lan. Hãy nói tên của bạn.", "You are Lan. Say your name."), "Meu nome é Lan.", ["Me chamo Lan", "Eu me chamo Lan", "Eu sou a Lan", "Eu sou o Lan", "Sou a Lan", "Sou o Lan", "Eu sou Lan", "Sou Lan", "O meu nome é Lan", "Chamo-me Lan", "É Lan"], [("Tên", "Name", "Lan")], concepts=[["me chamo", "nome é", "eu sou", "sou a", "sou o", "chamo-me"], ["Lan"]])
sp("cp4_live", SI, SELF, I, ("Hãy nói bạn đang sống ở thành phố nào.", "Say which city you live in."), "Eu moro em Santos.", ["Moro em Santos", "Eu vivo em Santos", "Vivo em Santos", "Em Santos", "Estou morando em Santos", "Agora moro em Santos", "Moro na cidade de Santos"], [("Thành phố", "City", "Santos")], concepts=[["moro", "vivo", "morando"], ["Santos"]], refused=["não moro em Santos", "não vivo em Santos"])
sp("cp4_job", SI, SELF, I, ("Hãy nói nghề của bạn.", "Say what your job is."), "Eu sou professora.", ["Sou professora", "Eu sou professor", "Sou professor", "Professora", "Professor", "Trabalho como professora", "Trabalho como professor", "Eu trabalho como professora", "Eu trabalho como professor", "Eu sou uma professora", "Eu sou um professor", "Dou aula", "Eu dou aulas", "Dou aula numa escola", "Eu dou aula numa escola", "Eu ensino português"], [("Nghề", "Job", "giáo viên")], concepts=[["sou", "trabalho como", "trabalho de", "profissão é"], ["professora", "professor"]], refused=["não sou professora", "não sou professor", "aluna da", "aluna do", "aluno da", "aluno do"])
sp("cp4_time", IG, GIVE, I, ("Có người hỏi giờ. Hãy nói giờ.", "Somebody asks the time. Say it."), "São nove horas.", ["São nove", "Nove horas", "Nove", "São nove em ponto", "Agora são nove horas", "São nove da manhã", "São nove da noite", "São nove horas da manhã", "São nove horas da noite"], [("Giờ", "Time", "9:00")], **clock("nove", "vinte e uma"))
sp("cp4_price", IG, GIVE, I, ("Khách hỏi giá cái áo. Hãy trả lời.", "A customer asks the price of the shirt. Answer."), "Custa sessenta reais.", ["Sessenta reais", "São sessenta reais", "É sessenta reais", "Ela custa sessenta reais", "A camisa custa sessenta reais", "A camisa é sessenta reais", "A camiseta custa sessenta reais", "A blusa custa sessenta reais", "Sessenta", "São sessenta", "Custa sessenta", "Ela custa sessenta", "É sessenta"], [("Giá", "Price", "R$ 60,00")], concepts=[["sessenta reais"]], refused=["e sessenta reais", "não custa sessenta"] + wrong_cents("sessenta"))
sp("cp4_family", IG, GIVE, I, ("Hãy nói bạn có mấy anh em trai.", "Say how many brothers you have."), "Eu tenho três irmãos.", ["Tenho três irmãos", "Três irmãos", "Três", "Tenho três", "São três irmãos"], [("Anh em trai", "Brothers", "3")], concepts=[["três irmãos"]], refused=["não tenho três"] + others_have("três"))
sp("cp4_dog", DE, DESC, P, ("Hãy nói con chó trong hình màu nâu và rất nhỏ.", "Say that the dog in the picture is brown and very small."), "O cachorro é marrom e muito pequeno.", ["O cachorro é muito pequeno e marrom", "É um cachorro marrom e muito pequeno", "É um cachorro marrom muito pequeno", "O cão é marrom e muito pequeno", "O cachorro marrom é muito pequeno", "O cachorrinho é marrom e muito pequeno", "Esse cachorro é marrom e muito pequeno", "Este cachorro é marrom e muito pequeno", "Ele é marrom e muito pequeno"], emoji="🐕", concepts=[["marrom", "castanho", "marronzinho"], ["muito pequeno", "bem pequeno", "pequenininho", "pequenino", "muito pequenininho", "pequeno demais", "cachorrinho", "cãozinho"]], refused=["não é marrom", "não é pequeno", "não é muito pequeno", "gato", "gatinho"])
sp("cp4_city", DE, DESC, P, ("Hãy nói thành phố trong hình to và đẹp.", "Say that the city in the picture is big and beautiful."), "A cidade é grande e bonita.", ["É uma cidade grande e bonita", "A cidade é bonita e grande", "É uma cidade bonita e grande", "Esta cidade é grande e bonita", "Essa cidade é grande e bonita", "A cidade é grande e linda", "Ela é grande e bonita"], emoji="🏙️", concepts=[["grande", "enorme"], ["bonita", "linda", "bela"]], refused=["não é grande", "não é bonita"])
sp("cp4_tree", DE, DESC, P, ("Hãy nói cái cây trong hình cao và có màu xanh lá.", "Say that the tree in the picture is tall and green."), "A árvore é alta e verde.", ["É uma árvore alta e verde", "A árvore é verde e alta", "Esta árvore é alta e verde", "Essa árvore é alta e verde", "A árvore é muito alta e verde", "Ela é alta e verde"], emoji="🌳", concepts=[["alta", "altíssima", "grande"], ["verde", "verdinha", "folhas verdes"]], refused=["não é alta", "não é verde"])

# ---- section 5: writing -------------------------------------------------------------------------------------------
OWN, SENT, MSG, FORM = ["writing.personal_info"], ["writing.phrases_sentences"], ["writing.short_message"], ["writing.form_filling"]
w("cp5_lan", "personal_profile", OWN, ("Bạn là Lan. Hãy viết ba câu về bạn: tên, tuổi và thành phố bạn sống.", "You are Lan. Write three sentences: name, age and city."),
  [NAME("lan"), AGE(26), CITY("recife", "o")],
  "Meu nome é Lan. Tenho 26 anos. Moro em Recife.", [("Tên", "Name", "Lan"), ("Tuổi", "Age", "26"), ("Thành phố", "City", "Recife")], (7, 45))
w("cp5_tuan", "personal_profile", OWN, ("Bạn là Nam. Hãy viết về bạn: tên, nước và nghề của bạn.", "You are Nam. Write your name, country and job."),
  [NAME("nam"), {**COUNTRY, "variants": COUNTRY["variants"] + ["nam do vietnã", "nam do vietnam", "engenheiro do vietnã", "engenheiro do vietnam", "engenheira do vietnã"]}, slot("job", "nghề của bạn", "your job", forms("sou|sou um|trabalho como|eu sou|e", "engenheiro") + ["sou engenheira", "trabalho como engenheira", "trabalho de engenheiro", "trabalho de engenheira", "engenheiro do vietnã", "engenheiro vietnamita", "minha profissão é engenheiro"], repeatable=True)],
  "Meu nome é Nam. Sou do Vietnã. Eu sou engenheiro.", [("Tên", "Name", "Nam"), ("Nước", "Country", "Việt Nam"), ("Nghề", "Job", "kỹ sư")], (5, 45))
w("cp5_mai", "personal_profile", OWN, ("Bạn là Mai. Hãy viết tên của bạn và những tiếng bạn nói.", "You are Mai. Write your name and the languages you speak."),
  [NAME("mai"), slot("vi", "tiếng Việt", "Vietnamese", ["falo vietnamita", "vietnamita"], repeatable=True), slot("pt", "tiếng Bồ Đào Nha", "Portuguese", ["português"], repeatable=True)],
  "Eu me chamo Mai. Falo vietnamita e português.", [("Tên", "Name", "Mai"), ("Ngôn ngữ", "Languages", "Việt, Bồ Đào Nha")], (5, 35), ["falo", "sei", "aprendo", "estudo", "falar", "são", "é"])
w("cp5_music", "simple_description", SENT, ("Hãy viết một câu nói rằng bạn thích âm nhạc.", "Write one sentence saying that you like music."),
  [slot("like", "bạn thích âm nhạc", "you like music", forms("gosto|gosto muito|gosto bastante", "de música|da música|de músicas|de ouvir música|de escutar música|de ouvir músicas|de escutar músicas|de todo tipo de música|de todos os tipos de música") + forms("curto|curto muito", "música|ouvir música|escutar música|a música") + forms("sou apaixonado|sou apaixonada", "por música") + forms("adoro|amo", "música|a música|músicas|ouvir música|escutar música|ouvir músicas") + ["música é minha paixão", "música é a minha paixão", "paixão é a música", "paixão é música"])],
  "Eu gosto de música.", (), (2, 20))
w("cp5_sister", "simple_description", SENT, ("Hãy viết một câu: chị của bạn làm việc ở một ngân hàng.", "Write one sentence: your sister works in a bank."),
  [slot("who", "chị của bạn", "your sister", ["minha irmã", "uma irmã"], repeatable=True), slot("work", "làm việc ở ngân hàng", "works in a bank", [*forms("trabalha|está trabalhando", "num|em um|no|em|para um|para o", "banco"), "ela trabalha num banco"] + forms("funcionária|gerente|caixa|tem um trabalho|tem um emprego", "num|em um|no|de um|do|de", "banco") + ["é bancária"], refused=forms("ele", "trabalha|está trabalhando", "num|em um|no|em|para um|para o", "banco"))],
  "Minha irmã trabalha num banco.", (), (3, 20))
w("cp5_today", "simple_description", SENT, ("Hãy viết một hoặc hai câu: hôm nay bạn không làm việc và bạn đang ở nhà.", "Write one or two sentences: today you are not working and you are at home."),
  [slot("work", "bạn không làm việc", "you are not working", ["não trabalho", "não vou trabalhar", "não fui trabalhar", "não fui ao trabalho", "não estou trabalhando", "não trabalho hoje", "não tenho trabalho", "não tenho que trabalhar", "não vou ao trabalho", "não vou para o trabalho", "não vou pro trabalho", "não estou no trabalho", "não tem trabalho", "estou de folga", "é minha folga", "é meu dia de folga"]), slot("home", "bạn ở nhà", "you are at home", forms("estou|fico|vou ficar", "em casa|na minha casa|aqui em casa") + ["estou hoje em casa", "descansando em casa", "ficando em casa"])],
  "Hoje eu não trabalho. Estou em casa.", (), (5, 30))
w("cp5_note_train", "short_message", MSG, ("Hãy nhắn cho Pedro: chào, và báo rằng tàu chạy lúc chín giờ.", "Write to Pedro: greet him and tell him the train leaves at nine."),
  [GREETING_TO("pedro"), slot("train", "tàu", "the train", ["trem", "comboio"], repeatable=True), slot("leaves", "tàu chạy", "it leaves", ["sai", "parte", "vai sair", "vai partir", "é", "sairá", "saindo", "começa a viagem"], repeatable=True), slot("time", "lúc chín giờ", "at nine", ["às nove", "às 9h", "às vinte e uma"], cue=True, refused=wrong_minutes("nove"))],
  "Oi, Pedro! O trem sai às nove horas.", [("Gửi", "To", "Pedro"), ("Giờ", "Time", "9:00")], (5, 35))
w("cp5_note_dinner", "short_message", MSG, ("Hãy nhắn cho Ana: chào, mời bạn ấy đến nhà hàng vào Chủ nhật, rồi viết lời chào cuối tin nhắn.", "Write to Ana: greet her, invite her to a restaurant on Sunday and say goodbye."),
  [GREETING_TO("ana"), slot("place", "nhà hàng", "the restaurant", ["restaurante"]), slot("day", "Chủ nhật", "Sunday", ["domingo"], cue=True, repeatable=True), CLOSING],
  "Oi, Ana! Vamos ao restaurante no domingo? Até domingo!", [("Gửi", "To", "Ana"), ("Ngày", "Day", "Chủ nhật")], (6, 40), ["vamos", "vai", "quer", "quero", "vem", "pode", "podemos", "ir", "jantar", "almoçar", "comer", "convidar", "convido", "gostaria", "vou", "venha", "venham", "que tal", "está", "topa"])
w("cp5_note_shop", "short_message", MSG, ("Hãy nhắn cho Bruno: chào, nói bạn đang ở cửa hàng và bạn về nhà lúc năm giờ.", "Write to Bruno: greet him, say you are at the shop and will be home at five."),
  [GREETING_TO("bruno"), slot("shop", "bạn ở cửa hàng", "you are at the shop", ["na loja", "numa loja", "em uma loja", "no shopping", "num shopping", "nas lojas"], refused=forms("vou|fui|eu vou|passo", "na loja|numa loja|no shopping")), slot("time", "về nhà lúc năm giờ", "home at five", ["às cinco", "às 5h", "às 17h", "às dezessete"], cue=True, refused=wrong_minutes("cinco") + wrong_minutes("dezessete"))],
  "Oi, Bruno! Estou na loja. Volto para casa às cinco.", [("Gửi", "To", "Bruno"), ("Về nhà", "Home at", "5:00")], (7, 45), ["volto", "chego", "vou", "voltar", "chegar", "estou"])
w("cp5_form_library", "simple_form", FORM, ("Hãy điền tờ khai của thư viện với thông tin trên thẻ.", "Fill in the library form with the details on the card."),
  [slot("name", "tên", "first name", ["hoa"], cue=True), slot("surname", "họ của bạn", "family name", ["mai"], cue=True), slot("age", "tuổi", "age", ["22", "22 anos", "tenho 22 anos"], cue=True), slot("city", "thành phố", "city", ["santos"], cue=True)],
  "Hoa | Mai | 22 | Santos", [("Tên", "First name", "Hoa"), ("Họ", "Family name", "Mai"), ("Tuổi", "Age", "22"), ("Thành phố", "City", "Santos")], (4, 20),
  fields=[("nome", "Nome", "name"), ("sobrenome", "Sobrenome", "surname"), ("idade", "Idade", "age"), ("cidade", "Cidade", "city")])
w("cp5_form_hotel", "simple_form", FORM, ("Ở quầy lễ tân, hãy điền phiếu đặt phòng với thông tin trên thẻ.", "At the reception desk, fill in the booking form with the details on the card."),
  [slot("name", "tên", "name", ["minh cao", "cao minh"], cue=True), slot("country", "nước", "country", ["vietnã", "vietnam", "vietname", "viet nam", "o vietnã", "do vietnã"], cue=True), slot("people", "số người", "how many people", ["2", "2 pessoas", "duas", "duas pessoas"], cue=True, refused=["2 noites", "duas noites", "2 dias", "dois dias", "2 quartos", "dois quartos"]), slot("phone", "số điện thoại", "phone number", ["11 98765 4321", "11987654321", "11 987654321"], cue=True)],
  "Minh Cao | Vietnã | 2 | 11 98765 4321", [("Tên", "Name", "Minh Cao"), ("Nước", "Country", "Việt Nam"), ("Số người", "People", "2"), ("Điện thoại", "Phone", "11 98765 4321")], (4, 20),
  fields=[("nome", "Nome completo", "name"), ("pais", "País", "country"), ("pessoas", "Número de pessoas", "people"), ("telefone", "Telefone", "phone")])

# ---- section 6: conversations -------------------------------------------------------------------------------------
C, T, TALK, NEED = "conversation", "transaction", ["interaction.everyday_conversation"], ["interaction.practical_needs"]
NAMED = lambda n: [f"Meu nome é {n}", f"Me chamo {n}", f"Eu sou o {n}", f"Eu sou a {n}", f"Oi, eu sou {n}", f"Muito prazer, eu sou {n}", n]
IS = ["me chamo", "nome é", "sou o", "sou a", "eu sou", "sou"]
talk("cp_festa", C, TALK, ("Ở bữa tiệc", "At a party"), ("Làm quen với một người ở bữa tiệc.", "Get to know somebody at a party."), [
    ("Oi! Eu sou a Rafaela. E você?", "Oi! Como você se chama?", ("Bạn là Lan. Hãy nói tên của bạn.", "You are Lan. Say your name."), "name", NAMED("Lan"), [IS, ["Lan"]]),
    ("Muito prazer! O que você faz?", "Você trabalha ou estuda?", ("Hãy nói bạn là sinh viên.", "Say you are a student."), "job", ["Eu sou estudante", "Sou estudante", "Eu estudo", "Eu estudo na universidade", "Sou aluna", "Sou aluno"], [["estudante", "estudo", "aluna", "aluno", "universidade", "faculdade", "universitário", "universitária", "estudando", "faço faculdade", "faço universidade", "faço um curso", "faço curso", "faço medicina", "faço engenharia", "faço direito", "faço administração", "faço letras"]], ["não sou estudante", "não sou aluno", "não sou aluna", "não estudo"]),
    ("Que legal! Você quer uma bebida?", "Quer um suco?", ("Hãy nhận lời và cảm ơn.", "Accept and say thank you."), "drink", ["Quero, sim, obrigado", "Quero, obrigada", "Sim, obrigado", "Sim, obrigada", "Sim, por favor", "Quero, por favor", "Claro, obrigado", "Obrigada", "Obrigado", "Por que não? Obrigado", "Por que não? Obrigada"], [ACCEPT + ["um suco", "uma água", "uma cerveja", "um refrigerante", "um guaraná", "uma bebida", "um café", "um chá"], THANKS + ["por favor"]], ["obrigado não quero", "obrigada não quero", "não quero não", "não quero nada", "não quero beber", "não quero uma bebida", "não quero obrigado", "não quero obrigada", "não obrigado", "não obrigada"], [("Não bebo álcool, um suco, por favor", [["não bebo"], ["um suco", "uma água", "um refrigerante", "um guaraná"], THANKS + ["por favor"]], ["não quero", "não bebo suco", "não bebo refrigerante"])]),
], "Ótimo! Eu também quero.", "Tudo bem. Até logo!")
talk("cp_colega", C, TALK, ("Đồng nghiệp mới", "A new colleague"), ("Trò chuyện với đồng nghiệp trong ngày đầu đi làm.", "Chat with a colleague on your first day at work."), [
    ("Bom dia! Você é de que país?", "De onde você é?", ("Hãy nói bạn đến từ Việt Nam.", "Say you are from Vietnam."), "from", ["Eu sou do Vietnã", "Sou do Vietnã", "Do Vietnã", "Sou vietnamita", "Eu venho do Vietnã"] + VIETNAM, FROM, ["não sou do Vietnã", "não sou vietnamita"] + FROM_NO),
    ("Que bom! Você mora perto do trabalho?", "Sua casa é perto daqui?", ("Hãy nói không, bạn sống xa.", "Say no, you live far away."), "far", ["Não, moro longe", "Não, eu moro longe", "Moro longe", "Não, é longe", "Não, minha casa é longe", "Não, moro muito longe", "Não, fica longe", "Não, não moro", "Não, não moro perto"], [["longe", "não moro perto", "não é perto", "não fica perto", "outra cidade", "outro bairro"]], ["eu não moro longe", "não não moro longe", "moro perto", "moro bem perto", "é perto", "fica perto"]),
], "Eu também! Vamos tomar um café?", "Desculpe, eu tenho uma reunião agora.", voice="A")
talk("cp_sabado", C, TALK, ("Hẹn đi chơi", "Making plans"), ("Hẹn gặp một người bạn vào cuối tuần.", "Arrange to meet a friend at the weekend."), [
    ("Oi! Vamos à praia no domingo?", "Você quer ir à praia no domingo?", ("Hãy nói Chủ nhật bạn không thể đi.", "Say you cannot go on Sunday."), "no", ["Desculpe, no domingo não posso", "Não posso no domingo", "No domingo eu não posso", "Domingo não posso", "Não, no domingo eu trabalho", "Não posso", "No domingo não dá", "Não, desculpe", "Infelizmente não", "No domingo não", "Domingo não", "No domingo não, desculpe"], [["não posso", "não dá", "não vai dar", "não vou poder", "não consigo", "trabalho", "tenho que trabalhar", "ocupado", "ocupada", "não estou livre", "não tenho tempo", "compromisso", "vou trabalhar", "domingo não", "infelizmente não"]], ["não trabalho", "não estou ocupado", "não estou ocupada", "não tenho compromisso nenhum", "não tenho nenhum compromisso", "vamos sim", "posso sim", "quero sim"]),
    ("Que pena! E no sábado?", "Você pode no sábado?", ("Hãy nói thứ Bảy thì được.", "Say Saturday is fine."), "yes", ["Sim, no sábado eu posso", "No domingo não posso, mas no sábado posso", "Domingo não posso, mas sábado posso", "No domingo não posso, mas no sábado eu posso", "No domingo não dá, mas no sábado posso", "Não posso no domingo, mas posso no sábado", "Sim, posso", "No sábado eu posso", "Sábado pode", "Ok", "Sábado é melhor", "Posso, sim", "Sim, no sábado está bom", "Sim, está bem"], [ACCEPT + ["livre", "é bom", "é melhor", "dá", "tenho tempo", "não trabalho", "não tenho nada", "sábado pode"]], ["sábado não posso", "sábado eu não posso", "não posso sábado", "não posso no sábado", "sábado também não", "não posso", "não dá", "outro dia", "não quero", "não estou", "não tenho tempo", "tenho que", "tenho compromisso", "ocupado", "ocupada", "sábado eu trabalho", "sábado trabalho", "trabalho no sábado", "trabalho sábado", "sim trabalho", "sábado não vai dar", "sábado não dá", "sábado não vou", "sábado vou trabalhar", "sábado eu vou trabalhar", "sábado estou ocupado", "sábado estou ocupada"], [("No domingo não, mas no sábado eu posso", [["domingo"], ["sábado eu posso", "sábado posso", "posso no sábado", "posso sábado", "sábado sim", "sábado dá", "sábado pode ser", "sábado estou livre", "sábado eu estou livre", "sábado tenho tempo", "sábado eu tenho tempo", "sábado está bom", "sábado está bem"]], ["sábado não", "sábado eu não", "sábado também não", "não posso no sábado", "não posso sábado", "domingo posso", "domingo eu posso"])]),
    ("Ótimo! A que horas?", "Que horário é bom para você?", ("Hãy đề nghị chín giờ sáng.", "Suggest nine in the morning."), "time", ["Às nove da manhã", "Às nove", "Às nove horas", "Às nove horas da manhã", "Pode ser às nove", "Vamos às nove da manhã"], [["nove"]], ["não às nove", "da noite", "da tarde"] + wrong_minutes("nove")),
], "Perfeito! Até sábado!", "Tudo bem, outro dia. Tchau!")
talk("cp_loja", T, NEED, ("Mua áo", "Buying a shirt"), ("Mua một chiếc áo phông trong cửa hàng.", "Buy a T-shirt in a shop."), [
    ("Boa tarde! Posso ajudar?", "Oi, o que você procura?", ("Hãy nói bạn muốn mua một chiếc áo phông.", "Say you want a T-shirt."), "shirt", ["Eu quero uma camiseta", "Quero uma camiseta, por favor", "Eu gostaria de uma camiseta", "Eu procuro uma camiseta", "Estou procurando uma camiseta", "Eu quero comprar uma camiseta", "Uma camiseta, por favor"], [["camiseta", "camisetas"]], ["não quero uma camiseta", "não quero camiseta"]),
    ("Que cor você quer?", "Azul ou preta?", ("Hãy chọn màu xanh dương.", "Choose blue."), "colour", ["Azul, por favor", "Azul", "Quero azul", "A azul", "Azul, não muito escuro", "Azul, não gosto de preto", "Azul, não preta", "Azul, a preta não", "Azul, não quero preta", "Azul, não quero a preta", "Quero azul, não quero preta", "Quero a azul, não quero a preta", "Quero a azul, não a preta", "Quero azul, não preta", "A azul, não a preta", "Eu quero uma azul", "Eu prefiro azul"], [["azul"]], ["não quero azul", "azul não", "menos azul", "menos a azul"]),
    ("Temos esta. Custa quarenta reais.", "São quarenta reais.", ("Hãy nói bạn trả bằng thẻ.", "Say you are paying by card."), "card", ["Vou pagar com cartão", "Eu pago com cartão", "Com cartão, por favor", "Cartão, por favor", "Posso pagar com cartão?", "No cartão, por favor", "No débito, por favor", "No crédito, por favor"], [CARD], ["não tenho cartão", "sem cartão"]),
], "Obrigado! Aqui está sua sacola.", "Desculpe, não entendi. Volte sempre!", voice="A")
talk("cp_hotel", T, NEED, ("Ở khách sạn", "At the hotel"), ("Nhận phòng ở khách sạn.", "Check in at a hotel."), [
    ("Boa noite! Bem-vindo! O senhor tem uma reserva?", "O senhor reservou um quarto?", ("Hãy nói có, bạn có đặt chỗ.", "Say yes, you have a booking."), "booking", ["Sim, eu tenho uma reserva", "Sim, tenho uma reserva", "Tenho uma reserva", "Tenho, sim", "Sim, tenho", "Boa noite, tenho uma reserva", "Sim", "Sim, fiz uma reserva"], [["tenho", "sim", "reservei", "fiz uma reserva", "fiz reserva", "fiz a reserva", "está no nome de"]], ["não tenho", "não reservei", "não fiz"]),
    ("Qual é o seu nome, por favor?", "Seu nome, por favor?", ("Bạn là Minh. Hãy nói tên của bạn.", "You are Minh. Say your name."), "name", NAMED("Minh"), [["Minh"]]),
    ("O quarto é no segundo andar. Mais alguma coisa?", "O senhor precisa de alguma coisa?", ("Hãy hỏi bữa sáng lúc mấy giờ.", "Ask what time breakfast is."), "breakfast", ["A que horas é o café da manhã?", "Que horas é o café da manhã?", "Quando é o café da manhã?", "O café da manhã é a que horas?", "A que horas começa o café da manhã?", "A que horas é o café?"], [["café", "pequeno-almoço"], ["que horas", "que hora", "a hora", "quando", "horário"]], ["fecha", "termina", "quero um café"]),
], "Das seis às dez. Boa noite!", "Desculpe, não entendi. Um momento, por favor.", voice="A")
talk("cp_estacao", T, NEED, ("Mua vé xe buýt", "Buying a bus ticket"), ("Mua vé xe buýt đi Santos.", "Buy a bus ticket to Santos."), [
    ("Bom dia! Para onde você vai?", "Para que cidade?", ("Hãy nói bạn muốn một vé đi Santos.", "Say you want a ticket to Santos."), "ticket", ["Eu quero uma passagem para Santos", "Uma passagem para Santos, por favor", "Quero um bilhete para Santos", "Um bilhete para Santos, por favor", "Vou para Santos", "Eu gostaria de uma passagem para Santos", "Para Santos, por favor"], [["Santos"]], ["não vou para Santos", "não vou a Santos"]),
    ("Só ida ou ida e volta?", "Você quer só a ida, ou a ida e a volta?", ("Hãy nói bạn muốn vé khứ hồi.", "Say you want a return ticket."), "return", ["Ida e volta, por favor", "Ida e volta", "Quero ida e volta", "De ida e volta", "Sim, ida e volta", "Sim, quero a volta também", "Os dois, por favor"], [["ida e volta", "de ida e de volta", "a ida e a volta", "quero a volta", "os dois", "a volta também", "volta também", "também a volta", "as duas", "com volta", "com a volta", "voltar também", "vou e volto"]], ["não quero ida e volta"]),
    ("São trinta reais.", "Custa trinta reais.", ("Hãy hỏi xe buýt chạy lúc mấy giờ.", "Ask what time the bus leaves."), "time", ["A que horas sai o ônibus?", "Que horas sai o ônibus?", "Quando sai o ônibus?", "O ônibus sai a que horas?", "A que horas parte o ônibus?"], [["que horas", "quando", "horário", "hora da saída", "hora da partida"], ["ônibus", "sai", "parte", "autocarro", "saída", "partida", "horário"]], ["chega"]),
], "O ônibus sai às dez e meia. Boa viagem!", "Desculpe, não entendi. O próximo, por favor!")

# ---- the A1 capstone ----------------------------------------------------------------------------------------------
c("cap_museu", "factual", [("A", "O museu abre às dez da manhã e fecha às cinco da tarde.")], [INFO], 2)
c("cap_onibus", "factual", [("B", "O ônibus para o centro é o número doze.")], [INFO], 2)
c("cap_farmacia", "factual", [("A", "A farmácia fica na esquina, em frente ao banco.")], [INFO], 2)
c("cap_preco", "factual", [("B", "Hoje um quilo de tomate custa nove reais.")], [INFO], 2)
r("cap_pai", "message", None, ["Oi, Lia! Estou no supermercado. Volto para casa às seis horas. O almoço está na geladeira.", "Pai"], MSGS, [], 3)
r("cap_convite", "message", None, ["Oi, Mai! Sábado é meu aniversário. Vai ter uma festa na minha casa às sete horas. Você pode trazer o violão?", "Luísa"], MSGS, [], 4)
sp("cap_time", IG, GIVE, I, ("Có người hỏi giờ. Hãy nói giờ.", "Somebody asks the time. Say it."), "São dez horas.", ["São dez", "Dez horas", "Dez", "São dez em ponto", "Agora são dez horas", "São dez da manhã", "São dez da noite", "São dez horas da manhã", "São dez horas da noite"], [("Giờ", "Time", "10:00")], **clock("dez", "vinte e duas"))
sp("cap_price", IG, GIVE, I, ("Khách hỏi giá cuốn sách. Hãy trả lời.", "A customer asks the price of the book. Answer."), "O livro custa quarenta reais.", ["Custa quarenta reais", "Quarenta reais", "São quarenta reais", "É quarenta reais", "Ele custa quarenta reais", "O livro é quarenta reais", "Quarenta", "São quarenta", "Custa quarenta", "Ele custa quarenta", "É quarenta"], [("Giá", "Price", "R$ 40,00")], concepts=[["quarenta reais"]], refused=["e quarenta reais", "não custa quarenta"] + wrong_cents("quarenta"))
sp("cap_sisters", IG, GIVE, I, ("Hãy nói bạn có mấy chị em gái.", "Say how many sisters you have."), "Eu tenho duas irmãs.", ["Tenho duas irmãs", "Duas irmãs", "Duas", "Tenho duas", "São duas irmãs", "Eu tenho 2 irmãs", "Tenho 2 irmãs", "2 irmãs"], [("Chị em gái", "Sisters", "2")], concepts=[["duas irmãs", "uma irmã mais velha e uma irmã mais nova", "uma irmã mais velha e uma mais nova"]], refused=["não tenho duas"] + others_have("duas", "2"))
sp("cap_day", IG, GIVE, I, ("Hãy nói hôm nay là thứ mấy.", "Say what day it is today."), "Hoje é quinta-feira.", ["Quinta-feira", "É quinta-feira", "Hoje é quinta", "Quinta", "É quinta"], [("Hôm nay", "Today", "thứ Năm")], concepts=[["quinta", "quinta-feira"]], refused=["não é quinta", "amanhã", "ontem", "quinta vez"])
w("cap_note_bus", "short_message", MSG, ("Hãy nhắn cho Paulo: chào, và báo rằng xe buýt chạy lúc bảy giờ.", "Write to Paulo: greet him and tell him the bus leaves at seven."),
  [GREETING_TO("paulo"), slot("bus", "xe buýt", "the bus", ["ônibus", "autocarro"], repeatable=True), slot("leaves", "xe buýt chạy", "it leaves", ["sai", "parte", "vai sair", "vai partir", "passa", "é", "sairá", "saindo"], repeatable=True), slot("time", "lúc bảy giờ", "at seven", ["às sete", "às 7h", "às dezenove"], cue=True, refused=wrong_minutes("sete"))],
  "Oi, Paulo! O ônibus sai às sete horas.", [("Gửi", "To", "Paulo"), ("Giờ", "Time", "7:00")], (5, 35))
w("cap_note_market", "short_message", MSG, ("Hãy nhắn cho Lia: chào, nói bạn đang ở siêu thị và hỏi bạn ấy cần gì.", "Write to Lia: greet her, say you are at the supermarket and ask what she needs."),
  [GREETING_TO("lia"), slot("place", "bạn ở siêu thị", "you are at the supermarket", ["no supermercado", "num supermercado", "em um supermercado", "no mercado", "num mercado"], refused=forms("vou|fui|passo|eu vou", "no supermercado|num supermercado|no mercado")), slot("ask", "hỏi cần gì", "ask what she needs", forms("o que|que|do que|de que", "você precisa|você quer|precisa|quer|precisamos|falta|precisa comprar|eu compro|eu posso comprar|posso comprar|eu levo|levo|compro") + forms("você precisa|precisa|você quer|quer", "de alguma coisa|alguma coisa|de algo|algo|do que|de que|o que") + ["está precisando de", "está precisando", "devo comprar", "eu devo comprar", "quer que eu compre", "quer que eu leve", "está faltando", "falta alguma coisa"], repeatable=True)],
  "Oi, Lia! Estou no supermercado. Você precisa de alguma coisa?", [("Gửi", "To", "Lia")], (6, 40))
w("cap_note_cafe", "short_message", MSG, ("Hãy nhắn cho Davi: hẹn gặp ở quán bar vào thứ Sáu, rồi viết lời chào cuối tin nhắn.", "Write to Davi: arrange to meet at the bar on Friday, then say goodbye."),
  [slot("place", "quán bar", "the bar", ["no bar", "num bar", "em um bar", "ao bar", "para o bar", "pro bar", "o bar", "um bar", "no barzinho", "ao barzinho", "num barzinho"]), slot("day", "thứ Sáu", "Friday", ["sexta", "sexta feira"], cue=True, repeatable=True), CLOSING],
  "Oi, Davi! Vamos ao bar na sexta-feira? Até sexta!", [("Gửi", "To", "Davi"), ("Ngày", "Day", "thứ Sáu")], (6, 40), ["vamos", "vai", "quer", "vem", "pode", "podemos", "ir", "encontrar", "encontramos", "encontra", "vejo", "vemos", "encontro", "espero", "vou", "venha", "que tal", "tudo bem", "vê", "topa", "bora", "partiu"])
w("cap_note_ill", "short_message", MSG, ("Hãy nhắn cho sếp: chào, nói hôm nay bạn không đi làm được vì bạn bị sốt.", "Write to your boss: greet, say you cannot come to work today because you have a fever."),
  [GREETING, slot("absent", "bạn không đi làm được", "you cannot come to work", forms("não posso|não vou|não vou poder|não consigo|não vou conseguir", "trabalhar|ir trabalhar|ir ao trabalho|hoje trabalhar|ir hoje|trabalhar hoje|ir|ir para o trabalho|ir para o escritório|ir ao escritório") + forms("não posso ir|não vou|não vou poder ir|não consigo ir", "à empresa|à loja|para a empresa|pro trabalho") + ["não vou ao trabalho", "não vou para o trabalho", "não trabalho hoje", "hoje não trabalho", "hoje eu não trabalho", "não trabalho", "não vou poder trabalhar", "vou faltar", "vou faltar ao trabalho", "preciso faltar", "fico em casa", "vou ficar em casa", "preciso ficar em casa", "tenho que ficar em casa"]),
   slot("fever", "bị sốt", "a fever", ["febre"])],
  "Bom dia! Hoje não posso trabalhar porque estou com febre.", [("Gửi", "To", "chefe")], (7, 45))
talk("cap_vizinho", C, TALK, ("Người hàng xóm mới", "A new neighbour"), ("Làm quen với người hàng xóm mới.", "Get to know a new neighbour."), [
    ("Bom dia! Eu moro no primeiro andar. Qual é o seu nome?", "Como você se chama?", ("Bạn là Minh. Hãy nói tên của bạn.", "You are Minh. Say your name."), "name", NAMED("Minh"), [["Minh"]]),
    ("Muito prazer! Onde você trabalha?", "Qual é o seu trabalho?", ("Hãy nói bạn làm việc ở bệnh viện.", "Say you work in a hospital."), "job", ["Eu trabalho num hospital", "Trabalho no hospital", "Eu trabalho em um hospital", "No hospital", "Num hospital", "Sou médico no hospital"], [["hospital"]], ["não trabalho num hospital", "não trabalho no hospital", "não trabalho em um hospital", "perto do hospital", "ao lado do hospital"]),
], "Que interessante! Até logo!", "Tudo bem. Tchau!", voice="A")
talk("cap_telefone", C, TALK, ("Gọi cho bạn", "Calling a friend"), ("Gọi điện cho Sara và hẹn gặp ngày mai.", "Call Sara and arrange to meet tomorrow."), [
    ("Alô! Quem fala?", "Alô! Quem é?", ("Bạn là Lan. Hãy nói tên của bạn.", "You are Lan. Say who is calling."), "name", ["Oi, aqui é a Lan", "É a Lan", "Aqui é a Lan", "Oi, Sara, é a Lan"] + NAMED("Lan"), [["Lan"]]),
    ("Oi, Lan! Você tem tempo amanhã?", "Você está livre amanhã?", ("Hãy nói có, ngày mai bạn rảnh.", "Say yes, you are free tomorrow."), "free", ["Sim, amanhã eu tenho tempo", "Sim, tenho tempo", "Tenho, sim", "Sim, estou livre", "Sim, amanhã estou livre", "Sim", "Tenho", "Estou", "Amanhã tenho", "Amanhã estou", "Hoje não posso, mas amanhã estou livre", "Hoje não posso, mas amanhã posso", "Hoje não, mas amanhã estou livre", "Hoje não posso, mas amanhã tenho tempo", "Hoje não, mas amanhã posso"], [["sim", "tenho tempo", "tenho sim", "estou livre", "livre", "claro", "posso", "com certeza", "de folga", "não trabalho", "não tenho nada"]], ["não tenho tempo", "não tenho não", "não estou", "não posso", "amanhã também não", "hoje sim amanhã não", "não consigo", "não vou poder", "outro dia", "depois de amanhã", "tenho que", "tenho compromisso"], [("Hoje não, mas amanhã eu posso", [["hoje não", "hoje eu não"], ["amanhã eu posso", "amanhã posso", "posso amanhã", "amanhã sim", "amanhã dá", "amanhã estou livre", "amanhã eu estou livre", "amanhã tenho tempo", "amanhã eu tenho tempo"]], ["amanhã não", "amanhã eu não", "amanhã também não", "depois de amanhã"])]),
], "Ótimo! Até amanhã!", "Tudo bem. Tchau!")
talk("cap_parque", C, TALK, ("Ở công viên", "In the park"), ("Nói chuyện ngắn về sở thích.", "Chat briefly about what you like."), [
    ("O que você gosta de fazer no fim de semana?", "O que você faz no domingo?", ("Hãy nói bạn thích đọc sách.", "Say you like reading."), "hobby", ["Eu gosto de ler", "Gosto de ler", "Gosto muito de ler", "Eu leio", "Eu adoro ler", "Gosto de ler livros", "Eu leio um livro", "Ler"], [["ler", "leio", "lendo", "leitura", "livros"]], ["não gosto de ler", "não gosto muito de ler", "não gosto de livros", "não leio"]),
    ("Eu também! Vamos tomar um suco?", "Você quer um suco?", ("Hãy nhận lời.", "Accept."), "yes", ["Sim, vamos", "Vamos", "Sim, claro", "Quero, sim", "Claro", "Sim, com prazer", "Sim, obrigado", "Sim, obrigada", "Bora", "Por que não"], [ACCEPT], ["não quero", "não posso", "não vamos"]),
], "Então vamos!", "Tudo bem, outro dia!", voice="A")
talk("cap_aula", C, TALK, ("Trước giờ học", "Before class"), ("Nói chuyện với bạn cùng lớp.", "Talk to a classmate."), [
    ("Oi! Tudo bem?", "Oi! Como vai?", ("Hãy trả lời là bạn khỏe rồi hỏi lại.", "Say you are fine and ask back."), "fine", ["Tudo bem, e você?", "Tudo bem, e com você?", "Estou bem, e você?", "Tudo bom, e você?", "Tudo, e você?", "Bem, e você?", "Oi, tudo bem, e você?", "Vou bem, e você?"], [["bem", "bom", "tudo", "ótimo", "ótima"], ["e você", "e com você", "e contigo", "e tu", "e aí", "e o senhor", "e a senhora", "e a Júlia", "você está bem", "como você está", "como vai", "como está"]], ["não estou bem", "tudo mal"]),
    ("Tudo bem! Você fala inglês?", "Você sabe falar inglês?", ("Hãy nói bạn nói được một ít tiếng Anh.", "Say you speak a little English."), "english", ["Falo um pouco", "Eu falo um pouco de inglês", "Falo um pouco de inglês", "Sim, um pouco", "Um pouco", "Só um pouco", "Falo pouco", "Mais ou menos", "Não muito, um pouco"], [["pouco", "pouquinho", "mais ou menos"]], ["não falo inglês", "não falo nada", "nem um pouco", "não falo nem um pouco", "não falo nem um pouquinho"]),
], "Eu também. Vamos entrar!", "A aula já vai começar!")

ready()
WF, NUM = "writing.familiar_words", "numbers.0_100"
S1 = bank("s1", 1, """
greet_evening | greetings.basic || s Bạn đến nhà hàng lúc tám giờ tối. Bạn nói gì? | Boa noite! | Bom dia!; Tchau!; Obrigado!
greet_sorry | greetings.basic || s Bạn giẫm vào chân một người lạ trên xe buýt. Bạn nói gì? | Desculpe! | De nada!; Parabéns!; Bom dia!
greet_reply | greetings.basic || s Có người nói với bạn: "Obrigada!" Bạn trả lời thế nào? | De nada! | Por favor!; Tchau!; Boa noite!
vocab_cheese | vocab.everyday_basics || n queijo: pao leite ovo
vocab_daughter | vocab.everyday_basics || t filha: filho mae irma
vocab_juice | vocab.everyday_basics || n suco: cha cerveja refrigerante
read_boy | reading.familiar_words || x O menino bebe leite. | Cậu bé uống sữa. | Cô bé uống sữa.; Cậu bé ăn bánh mì.; Cậu bé uống nước.
read_cat | reading.familiar_words || x O gato come peixe. | Con mèo ăn cá. | Con chó ăn cá.; Con mèo uống sữa.; Con mèo ăn thịt.
read_mother | reading.familiar_words || x A mãe prepara o almoço. | Người mẹ chuẩn bị bữa trưa. | Người bố chuẩn bị bữa trưa.; Người mẹ chuẩn bị bữa tối.; Người mẹ ăn bữa trưa.
place_airport | vocab.places_travel || n aeroporto: estacao hotel rua
place_suitcase | vocab.places_travel || t mala: passagem bicicleta mapa
place_tourist | vocab.places_travel || x O turista tem um mapa da cidade. | Du khách có một tấm bản đồ thành phố. | Du khách có một chiếc xe đạp.; Tài xế có một tấm bản đồ thành phố.; Du khách có một tấm vé tàu.
""")
S2 = bank("s2", 2, f"""
art_trip | articles.gender || a viagem
art_map | articles.gender || a mapa
art_city | articles.gender || a cidade
plural_brothers | articles.plurals || f Eu tenho três [irmãos]. | Tôi có ba anh em trai. | irmão, irmãs, irmã
plural_hotels | articles.plurals || f Os [hotéis] têm internet. | Các khách sạn có internet. | hotel, hotels, hotéus
join_cinema | articles.contractions || f Nós vamos [ao] cinema. | Chúng tôi đi xem phim. | à, da, pela
join_house | articles.contractions || f Minha mãe trabalha [num] restaurante. | Mẹ tôi làm việc ở một nhà hàng. | numa, na, ao
ser_nos | verbs.ser_estar_ter_present {WF} || k ser pre:1p | Nós ___ amigos. | Chúng tôi là bạn bè.
estar_eu | verbs.ser_estar_ter_present {WF} || k estar pre:1s | Eu ___ no cinema. | Tôi đang ở rạp chiếu phim.
ter_ana | verbs.ser_estar_ter_present {WF} || k ter pre:3s | Ana ___ um gato. | Ana có một con mèo.
morar_ele | verbs.regular_present {WF} || k morar pre:3s | Ele ___ em Santos. | Anh ấy sống ở Santos.
falar_voces | verbs.regular_present {WF} || k falar pre:3p | Vocês ___ inglês. | Các bạn nói tiếng Anh.
comer_nos | verbs.regular_present {WF} || k comer pre:1p | Nós ___ arroz. | Chúng tôi ăn cơm.
can_open | verbs.modals_gostar || f Você [pode] abrir a porta? | Bạn mở cửa được không? | posso, gosta, tem
like_music | verbs.modals_gostar || f Eu gosto [de] música. | Tôi thích âm nhạc. | com, em, para
past_fish | verbs.preterite_recognition || x Eu comi peixe. | Tôi đã ăn cá. | Tôi đang ăn cá.; Tôi sẽ ăn cá.; Tôi muốn ăn cá.
past_talk | verbs.preterite_recognition || x Ela falou com minha mãe. | Cô ấy đã nói chuyện với mẹ tôi. | Cô ấy sẽ nói chuyện với mẹ tôi.; Cô ấy đang nói chuyện với mẹ tôi.; Tôi đã nói chuyện với mẹ cô ấy.
not_english | syntax.negation_questions || f Nós [não] bebemos cerveja. | Chúng tôi không uống bia. | sem, nada, nenhum
ask_english | syntax.negation_questions || s Bạn muốn hỏi một người có nói tiếng Anh không. Bạn nói gì? | Você fala inglês? | Eu falo inglês.; Você não fala inglês.; Quem fala inglês?
num_16 | {NUM} {WF} || y dezesseis | 16 | dezasseis
num_34 | {NUM} {WF} || y trinta e quatro | 34
num_90 | {NUM} {WF} || y noventa | 90
sugar | spelling.accents_cedilla || f Eu tomo café sem [açúcar]. | Tôi uống cà phê không đường. | acúcar, açucár, assúcar
heart | spelling.accents_cedilla || f Meu [coração] é seu. | Trái tim tôi là của bạn. | coracão, coraçao, corasão
hear_bread | pronunciation.nasal_sounds || h pão | pá; pai; pé
hear_hand | pronunciation.nasal_sounds || h mão | mau; mãe; me
pull_door | strategy.cognates_false_friends || x Eu puxo a porta. | Tôi kéo cửa. | Tôi đẩy cửa.; Tôi mở cửa.; Tôi đóng cửa.
relatives | strategy.cognates_false_friends || x Meus parentes moram em Hanói. | Họ hàng của tôi sống ở Hà Nội. | Bố mẹ tôi sống ở Hà Nội.; Các con tôi sống ở Hà Nội.; Bạn bè tôi sống ở Hà Nội.
wednesday | vocab.time_calendar || n quarta-feira: quinta-feira terca-feira sexta-feira
one_oclock | vocab.time_calendar || s Bây giờ là một giờ. Bạn nói gì? | É uma hora. | São uma hora.; É um hora.; São um minuto.
""")
S3 = bank("s3", 3, f"""
word_station | {FW} || LC cp3_estacao | Bạn nghe thấy gì? | nhà ga | sân bay; khách sạn; bến xe
word_window | {FW} || LC cp3_janela | Bạn nghe thấy gì? | cửa sổ | cái bàn; cửa ra vào; chìa khóa
word_everyday | {FW} || D cp3_ditado_semana
info_price | {INFO} || LC cp3_preco | Bánh sô-cô-la giá bao nhiêu? | 5 real | 2 real; 15 real; 50 real
info_course | {INFO} || LC cp3_curso | Khóa học tiếng Anh bắt đầu lúc mấy giờ? | 9 giờ sáng | 9 giờ tối; 10 giờ sáng; 7 giờ sáng
info_party | {INFO} || LC cp3_festa | Bữa tiệc của trường vào ngày nào? | Chủ nhật | thứ Sáu; thứ Bảy; thứ Hai
ann_train | {AN} || LC cp3_trem | Xe buýt đi Santos chạy lúc mấy giờ? | 3 giờ | 2 giờ; 6 giờ; 13 giờ
ann_restaurant | {AN} || LC cp3_restaurante | Hôm nay nhà hàng mở cửa khi nào? | 7 giờ tối | 7 giờ sáng; 6 giờ tối; 9 giờ tối
ann_book | {AN} || LC cp3_livro | Bạn phải làm gì? | Đóng sách và viết tên | Mở sách và đọc; Đóng sách và ra về; Viết tên vào sách
ann_dictation | {AN} || D cp3_ditado_onibus
talk_tea | {DI} || LC cp3_dlg_cha | Người thứ hai muốn uống gì? | trà | cà phê; nước; sữa
talk_home | {DI} || LC cp3_dlg_morar | Người thứ hai sống ở đâu? | Campinas | Santos; Hà Nội; Curitiba
talk_cinema | {DI} || LC cp3_dlg_cinema | Họ đi xem phim vào ngày nào? | Chủ nhật | thứ Sáu; thứ Bảy; hôm nay
msg_where | reading.short_messages || RC cp3_mensagem | Chủ nhật Lucas làm gì? | Đi Santos bằng xe buýt | Đi Santos bằng ô tô; Đến nhà Mai; Đi làm
msg_time | reading.short_messages || RC cp3_mensagem | Xe buýt chạy lúc mấy giờ? | 8 giờ | 6 giờ; 10 giờ; 18 giờ
msg_shop | reading.short_messages || x Hoje a loja está fechada. Amanhã ela abre às nove. | Hôm nay cửa hàng đóng cửa. Ngày mai mở cửa lúc chín giờ. | Hôm nay cửa hàng mở cửa lúc chín giờ. Ngày mai đóng cửa.; Hôm nay cửa hàng đóng cửa lúc chín giờ.; Ngày mai cửa hàng đóng cửa cả ngày.
note_saturday | reading.notices_info || RC cp3_livraria | Thứ Bảy hiệu sách mở cửa lúc nào? | Từ 10 đến 14 giờ | Từ 9 đến 19 giờ; Từ 10 đến 19 giờ; Đóng cửa cả ngày
note_closed | reading.notices_info || RC cp3_livraria | Ngày nào hiệu sách đóng cửa? | Chủ nhật | thứ Hai; thứ Bảy; thứ Sáu
note_door | reading.notices_info || x Por favor, não abra a janela. | Xin đừng mở cửa sổ. | Xin hãy mở cửa sổ.; Xin đừng đóng cửa sổ.; Xin đừng mở cửa ra vào.
text_ana_city | reading.short_texts || RC cp3_ana | Ana sống ở đâu? | Curitiba | Santos; Campinas; São Paulo
text_ana_kids | reading.short_texts || RC cp3_ana | Ana có mấy người con? | 2 | 1; 3; 0
text_paulo | reading.short_texts || RC cp3_paulo | Paulo đi làm bằng gì? | xe buýt | tàu hỏa; xe đạp; ô tô
""")
S4 = bank("s4", 4, "\n".join(f"{k} | {o} || SP cp4_{k}" for o, ks in ((FORMAL, "evening thanks water"), (SELF, "name live job"), (GIVE, "time price family"), (DESC, "dog city tree")) for k in ks.split()))
S5 = bank("s5", 5, "\n".join(f"{k} | {o} || WR cp5_{k}" for o, ks in ((OWN[0], "lan tuan mai"), (SENT[0], "music sister today"), (MSG[0], "note_train note_dinner note_shop"), (FORM[0], "form_library form_hotel")) for k in ks.split()))
S6 = bank("s6", 6, "\n".join(f"talk_{k} | {o} || IX cp_{k}" for o, ks in ((TALK[0], "festa colega sabado"), (NEED[0], "loja hotel estacao")) for k in ks.split()))
CAP = bank("cap", 6, f"""
listen_museum | {INFO} || LC cap_museu | Bảo tàng đóng cửa lúc mấy giờ? | 5 giờ chiều | 10 giờ sáng; 2 giờ chiều; 6 giờ chiều
listen_bus | {INFO} || LC cap_onibus | Xe buýt số mấy đi vào trung tâm? | số 12 | số 2; số 10; số 20
listen_pharmacy | {INFO} || LC cap_farmacia | Hiệu thuốc ở đâu? | Ở góc phố, đối diện ngân hàng | Ở góc phố, đối diện nhà ga; Bên cạnh ngân hàng; Đối diện bệnh viện
listen_price | {INFO} || LC cap_preco | Một cân cà chua hôm nay giá bao nhiêu? | 9 real | 6 real; 19 real; 90 real
read_father_where | reading.short_messages || RC cap_pai | Bố đang ở đâu? | Ở siêu thị | Ở nhà; Ở chỗ làm; Ở nhà ga
read_father_time | reading.short_messages || RC cap_pai | Mấy giờ bố về nhà? | 6 giờ | 7 giờ; 3 giờ; 16 giờ
read_party_why | reading.short_messages || RC cap_convite | Vì sao Luísa làm tiệc? | Vì là sinh nhật Luísa | Vì Mai đến chơi; Vì là ngày lễ; Vì có nhà mới
read_party_bring | reading.short_messages || RC cap_convite | Luísa nhờ Mai mang gì đến? | đàn ghi-ta | bánh; hoa; đồ uống
speak_time | {GIVE} || SP cap_time
speak_price | {GIVE} || SP cap_price
speak_sisters | {GIVE} || SP cap_sisters
speak_day | {GIVE} || SP cap_day
write_bus | writing.short_message || WR cap_note_bus
write_market | writing.short_message || WR cap_note_market
write_bar | writing.short_message || WR cap_note_cafe
write_ill | writing.short_message || WR cap_note_ill
talk_neighbour | {TALK[0]} || IX cap_vizinho
talk_phone | {TALK[0]} || IX cap_telefone
talk_park | {TALK[0]} || IX cap_parque
talk_class | {TALK[0]} || IX cap_aula
""")
FORMS = [{"formId": f, "itemIds": [x["id"] for i, x in enumerate(CAP) if (i // 2) % 2 == k]} for k, f in enumerate("ab")]


def cp(n, title, desc, items, crit=2, extra=None, slug=None):
    return {"id": f"pt.checkpoint.{slug or f'section-{n}'}", "checkpointVersion": 1, "formVersion": 1, "sectionId": f"pt-vi:section-{n}", "title": {"vi": title[0], "en": title[1]},
            "description": {"vi": desc[0], "en": desc[1]}, "items": items, **(extra or {}), "criteria": {"minItemsPerObjective": crit, "demonstratedShare": 0.66}}


CPS = [
    cp(1, ("Kiểm tra Phần 1", "Section 1 check"), ("Xem bạn đã nắm được gì: lời chào, từ hằng ngày, và đọc những câu ngắn quen thuộc.", "See what you can do: greetings, everyday words, and short familiar sentences."), S1),
    cp(2, ("Kiểm tra Phần 2", "Section 2 check"), ("Những viên gạch nền: giống của danh từ, ser, estar và ter, đuôi động từ, số đếm và chính tả.", "The building blocks: noun gender, ser, estar and ter, verb endings, numbers and spelling."), S2),
    cp(3, ("Kiểm tra Phần 3", "Section 3 check"), ("Nghe và đọc: từ quen thuộc, thông báo, hội thoại ngắn, tin nhắn, biển báo và đoạn văn ngắn.", "Listening and reading: familiar words, announcements, short dialogues, messages, notices and short texts."), S3),
    cp(4, ("Kiểm tra Phần 4", "Section 4 check"), ("Nói thành tiếng: chào hỏi, giới thiệu bản thân, cho biết thông tin và tả đồ vật.", "Speaking: greetings, introducing yourself, giving information and describing things."), S4),
    cp(5, ("Kiểm tra Phần 5", "Section 5 check"), ("Viết: giới thiệu bản thân, câu ngắn, tin nhắn và tờ khai.", "Writing: about yourself, short sentences, messages and forms."), S5),
    cp(6, ("Kiểm tra Phần 6", "Section 6 check"), ("Hội thoại: trò chuyện hằng ngày và lo những việc cần thiết bằng tiếng Bồ Đào Nha.", "Conversation: everyday talk and getting things done in Portuguese."), S6, crit=3),
    cp(6, ("Bài tổng kết A1", "A1 capstone"), ("Nghe, đọc, nói, viết và hội thoại, mỗi kỹ năng một phần nhỏ. Kết quả là ước tính theo khung CEFR, không phải chứng chỉ.", "Listening, reading, speaking, writing and conversation, a little of each. The result is a CEFR-aligned estimate, not a certificate."), CAP, extra={"forms": FORMS}, slug="a1-capstone"),
]

# ---- placement ----------------------------------------------------------------------------------------------------
c("pl_leite", "word_phrase", [("A", "o leite")], [FW])
c("pl_trem", "announcement", [("B", "O ônibus para Campinas sai às dez horas.")], [AN], 2)
c("pl_loja", "announcement", [("A", "A loja fecha hoje às seis da tarde.")], [AN], 2)
r("pl_padaria", "notice", "Horário", ["Padaria Central", "Segunda a sábado: 6h – 20h", "Domingo: fechada"], NOTE, [gl("Padaria", "tiệm bánh mì", "bakery"), gl("Central", "Trung Tâm", "central"), gl("sábado", "thứ Bảy", "Saturday")], 2)
r("pl_jantar", "message", None, ["Oi, Lucas! Amanhã à noite nós vamos jantar num restaurante. Você quer ir com a gente?", "Lena"], MSGS, [], 2)
sp("pl_shop", F, FORMAL, S, ("Buổi chiều, bạn bước vào một cửa hàng nhỏ. Hãy chào người bán.", "In the afternoon you walk into a small shop. Greet the seller."), "Boa tarde!", ["Oi, boa tarde", "Olá, boa tarde", "Boa tarde, tudo bem", "Oi, tudo bem", "Olá", "Oi"], concepts=[["boa tarde", "oi", "olá", "opa"]], refused=["bom dia", "boa noite", "tchau", "até"])
sp("pl_bye", F, FORMAL, S, ("Bạn rời văn phòng. Hãy chào tạm biệt đồng nghiệp.", "You are leaving the office. Say goodbye to your colleagues."), "Tchau!", ["Tchau, até amanhã", "Até amanhã", "Até logo", "Tchau, até logo", "Até mais", "Tchau, gente", "Boa noite", "Tchau, pessoal"], concepts=[GOODBYE + ["até", "boa noite", "bom fim de semana", "bom final de semana", "bom descanso"]], refused=["oi", "olá"])
sp("pl_apples", IG, GIVE, I, ("Hãy nói có bao nhiêu quả táo.", "Say how many apples there are."), "Tem três maçãs.", ["Três maçãs", "Há três maçãs", "São três maçãs", "Três", "Tem três", "Eu tenho três maçãs", "Aqui tem três maçãs"], [("Táo", "Apples", "3")], emoji="🍎", concepts=[["três maçãs"]], refused=["e três maçãs"])
sp("pl_time", IG, GIVE, I, ("Có người hỏi giờ. Hãy nói giờ.", "Somebody asks the time. Say it."), "São quatro horas.", ["São quatro", "Quatro horas", "Quatro", "São quatro em ponto", "Agora são quatro horas", "São quatro da tarde", "São quatro horas da tarde", "São quatro da manhã"], [("Giờ", "Time", "4:00")], **clock("quatro", "dezesseis"))
ready()


def cluster(cid, obj, anchor, upto, text):
    out = []
    for line in (x.strip() for x in text.strip().splitlines()):
        slug, dsl = line.split(" || ", 1)
        e, targets = item(f"pl.{slug}", obj, dsl, upto)
        e["id"] = f"pt-plx-{cid.replace('_', '-')}-{slug.strip()}"
        out.append({"id": f"pt.pli.{cid}.{slug.strip()}", "itemVersion": 1, "exercise": e, "objectiveTargets": targets})
    return {"id": f"pt.pcluster.{cid}", "objectiveId": f"pt.obj.{obj}", "anchorLessonId": f"pt-vi:{anchor}", "items": out}


def stage(sid, vi, en, *clusters):
    return {"id": f"pt.pstage.{sid}", "title": {"vi": vi, "en": en}, "clusters": list(clusters)}


STAGES = [
    stage("foundations", "Nền tảng", "Foundations",
          cluster("everyday", "vocab.everyday_basics", "u0-l0", 1, "bread || n pao: agua maca leite\nwoman || t mulher: homem menina crianca"),
          cluster("greetings", "greetings.basic", "u1-l0", 1, "morning || s Buổi sáng, bạn bước vào quán cà phê. Bạn nói gì? | Bom dia! | Boa noite!; Tchau!; De nada!\nthanks || s Có người giúp bạn. Bạn nói gì? | Obrigado! | Desculpe!; Tchau!; Por favor!"),
          cluster("reading", "reading.familiar_words", "u2-l0", 1, "girl || x A menina come uma maçã. | Cô bé ăn một quả táo. | Cậu bé ăn một quả táo.; Cô bé uống nước.; Cô bé ăn bánh mì.\nfather || x O pai bebe café. | Người bố uống cà phê. | Người mẹ uống cà phê.; Người bố uống trà.; Người bố ăn bánh."),
          cluster("places", "vocab.places_travel", "u4-l0", 1, "station || n estacao: aeroporto hotel rua")),
    stage("building_blocks", "Viên gạch nền", "Building blocks",
          cluster("articles", "articles.gender", "ua-l0", 2, "house || a casa\nproblem || a problema"),
          cluster("ser_estar_ter", "verbs.ser_estar_ter_present", "ub-l0", 2, "students || s Chúng tôi là bạn. | Nós somos amigos. | Nós estamos amigos.; Nós temos amigos.; Vocês são amigos.\nhas || k ter pre:1s | Eu ___ um cachorro. | Tôi có một con chó."),
          cluster("regular", "verbs.regular_present", "ub-l1", 2, "live || k morar pre:3p | Meus pais ___ em Hanói. | Bố mẹ tôi sống ở Hà Nội."),
          cluster("numbers", NUM, "ud-l0", 2, "n21 || y vinte e um | 21\nn13 || y treze | 13"),
          cluster("spelling", "spelling.accents_cedilla", "ue-l1", 2, "bread || f O menino come [pão]. | Cậu bé ăn bánh mì. | pao, páo, pâo")),
    stage("reception", "Hiểu tiếng Bồ Đào Nha", "Understanding Portuguese",
          cluster("listen_words", FW, "uf-l0", 3, "milk || LC pl_leite | Bạn nghe thấy gì? | sữa | nước; bánh mì; trà"),
          cluster("read_messages", "reading.short_messages", "ug-l0", 3, "dinner || RC pl_jantar | Họ đi nhà hàng khi nào? | Tối mai | Tối nay; Sáng mai; Trưa mai"),
          cluster("read_notices", "reading.notices_info", "ug-l1", 3, "days || RC pl_padaria | Tiệm bánh mở cửa những ngày nào? | Thứ Hai đến thứ Bảy | Tất cả các ngày trong tuần; Thứ Bảy và Chủ nhật; Thứ Hai đến thứ Sáu\nsunday || RC pl_padaria | Chủ nhật tiệm bánh thế nào? | Đóng cửa | Mở từ 6 giờ; Mở cả ngày; Mở đến 20 giờ"),
          cluster("listen_announcements", AN, "uh-l0", 3, "train || LC pl_trem | Xe buýt đi Campinas chạy lúc mấy giờ? | 10 giờ | 2 giờ; 12 giờ; 11 giờ\nshop || LC pl_loja | Hôm nay cửa hàng đóng cửa lúc mấy giờ? | 6 giờ chiều | 3 giờ chiều; 7 giờ tối; 6 giờ sáng")),
    stage("production", "Nói tiếng Bồ Đào Nha", "Speaking Portuguese",
          cluster("speak_formulaic", FORMAL, "uk-l0", 4, "shop || SP pl_shop\nbye || SP pl_bye"),
          cluster("speak_info", GIVE, "um-l0", 4, "apples || SP pl_apples\ntime || SP pl_time")),
]
if problems or lib.PROBLEMS:
    sys.exit("\n".join(problems + lib.PROBLEMS) + f"\nassessment: {len(problems) + len(lib.PROBLEMS)} problem(s)")
for step, rows in (("listening", clips), ("readings", readings), ("speech", spoken), ("writing", tasks), ("scenarios", talks), ("checkpoints", CPS), ("placement", STAGES)):
    put(step, rows)
print(len(clips), "clips", len(readings), "readings", len(spoken), "speech items", len(tasks), "writing tasks", len(talks), "conversations; checkpoints", [len(x["items"]) for x in CPS],
      "placement", sum(len(x["items"]) for s in STAGES for x in s["clusters"]), "items")
