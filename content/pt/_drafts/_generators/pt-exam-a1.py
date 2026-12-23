"""The A1 exam practice of pt-vi, in Brazilian Portuguese. Its structure is that of ACESSO, the A1 certificate of CAPLE
(Universidade de Lisboa); Celpe-Bras has no A1. Its id says what it is: a1_brasil.
CAPLE publishes the four parts, their minutes, their weights and the scale, and no sample paper for ACESSO; the kinds of
question are the course's own, in the manner of the A2 sample of the same board (FORMAT-SOURCES.md, kept beside OUTPUT.jsonl and copied to the staged pack).
Two forms that share nothing. Every text and question is original. The texts are Brazilian Portuguese like the course
(D-12); the card, the first sentence of the description and the results say that ACESSO is held in European Portuguese.
Appends its inputs to the layer files and writes content/pt/_drafts/exam/OUTPUT.jsonl.
usage: python3 -I pt-exam-a1.py <repo root>  (after pt-assessment.py)"""
import json, os, shutil, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_layers import ACCEPT, AN, CARD, CITIZEN, CLOSING, DI, FROM, FROM_NO, GREET, INFO, clip, forms, gl, pattern, put, reading, scenario, slot, wrong_minutes, writing  # noqa: E402

ROOT = sys.argv[1]
READ_ON = "2026-12-22"
clips, readings, tasks, talks, items = [], [], [], [], []
at = [0]


def item(form, letter, section, task, n, exercise, obj):
    slug = f"{form}_{letter}{task[1:]}_{n:02d}"
    items.append({"id": f"pt.exi.a1_brasil.{slug}", "itemVersion": 1, "sectionId": section, "taskId": task, "exercise": {**exercise, "id": f"pt-exx-a1_brasil-{slug}"}, "objectiveTargets": [f"pt.obj.{obj}"]})


def options(right, wrong):
    at[0] += 1
    k = at[0] % (len(wrong) + 1)
    return {"options": [{"text": t} for t in wrong[:k] + [right] + wrong[k:]], "correct": k}


def listen(form, n, kind, segs, obj, question, right, *wrong):
    cid = f"simulado_{form}_a1_{n:02d}"
    clips.append({**clip(cid, kind, segs, [obj], 2), "use": "exam"})
    item(form, "a", "listening", "p1", n, {"type": "listeningComprehension", "clipId": f"pt.clip.{cid}", "question": question, **options(right, list(wrong))}, obj)


def places(form, pool, lines):
    """Part 2: five sentences, seven places. The pool stands in the same order in every item."""
    for n, (speaker, text, place) in enumerate(lines, 1):
        cid = f"simulado_{form}_a2_{n:02d}"
        clips.append({**clip(cid, "message", [(speaker, text)], [INFO], 1), "use": "exam"})
        item(form, "a", "listening", "p2", n, {"type": "listeningComprehension", "clipId": f"pt.clip.{cid}", "question": "Người ta nói câu này ở đâu?", "options": [{"text": p} for p in pool], "correct": pool.index(place)}, INFO)


def notice(form, n, kind, title, blocks, glossary, question, right, *wrong):
    rid = f"simulado_{form}_l1_{n:02d}"
    obj = "reading.short_messages" if kind == "message" else "reading.notices_info"
    readings.append({**reading(rid, kind, title, blocks, [obj], glossary, 3), "use": "exam"})
    item(form, "l", "reading", "p1", n, {"type": "readingComprehension", "readingId": f"pt.read.{rid}", "question": question, **options(right, list(wrong))}, obj)


def text(form, blocks, glossary, *questions):
    rid = f"simulado_{form}_l2"
    readings.append({**reading(rid, "message", None, blocks, ["reading.short_texts"], glossary, 6), "use": "exam"})
    for n, (question, right, *wrong) in enumerate(questions, 1):
        item(form, "l", "reading", "p2", n, {"type": "readingComprehension", "readingId": f"pt.read.{rid}", "question": question, **options(right, wrong)}, "reading.short_texts")


def write(form, task, t):
    tasks.append(t)
    # An exam item carries the whole task, in Vietnamese (the validator compares it with the task).
    e = {"type": "simpleForm" if "formFields" in t else "guidedWriting", "writingTaskId": t["id"], "instruction": t["instruction"]["vi"], "cueFacts": [{"label": c["label"]["vi"], "value": c["value"]} for c in t["cueFacts"]],
         "rubric": {**t["rubric"], "requiredSlots": [{**x, "description": x["description"]["vi"]} for x in t["rubric"]["requiredSlots"]]}, "modelAnswers": t["modelAnswers"]}
    e.update({"fields": t["formFields"]} if "formFields" in t else {"writingMode": t["mode"]})
    item(form, "s", "writing", task, 1, e, t["objectiveRefs"][0].removeprefix("pt.obj."))


def speak(form, task, *a, **k):
    s, own = scenario(f"simulado_{form}_{task}", *a, reserved=True, goes_on=True, **k)
    talks.append(s)
    clips.extend({**c, "use": "exam"} for c in own)
    item(form, "o", "speaking", task, 1, {"type": "interactionScenario", "scenarioId": s["id"]}, s["objectiveRefs"][0].removeprefix("pt.obj."))


# ---- form a: listening --------------------------------------------------------------------------------------------
listen("a", 1, "dialogue", [("A", "Bom dia! Um café e dois pães de queijo, por favor."), ("B", "Para comer aqui?"), ("A", "Não, para levar.")], DI, "Người đàn ông mua gì?", "Một cốc cà phê và hai bánh mì phô mai", "Hai cốc cà phê và một bánh mì phô mai", "Một cốc cà phê và một cái bánh ngọt")
listen("a", 2, "dialogue", [("B", "Onde fica o banheiro, por favor?"), ("A", "No segundo andar, ao lado do elevador.")], DI, "Nhà vệ sinh ở đâu?", "Tầng hai, cạnh thang máy", "Tầng một, cạnh cầu thang", "Tầng năm, cạnh thang máy")
listen("a", 3, "announcement", [("B", "Atenção: hoje a biblioteca fecha às quatro da tarde. Amanhã abre às nove da manhã.")], AN, "Hôm nay thư viện đóng cửa lúc mấy giờ?", "4 giờ chiều", "9 giờ tối", "2 giờ chiều")
listen("a", 4, "dialogue", [("A", "Você vem de ônibus ou de carro?"), ("B", "Nem de ônibus nem de carro. Moro perto e venho a pé.")], DI, "Người phụ nữ đến bằng cách nào?", "Đi bộ", "Đi xe buýt", "Đi ô tô")
listen("a", 5, "message", [("A", "Oi, Paula! Aqui é o Rui. Não posso jantar com você hoje, porque meu filho está doente. Pode ser na sexta?")], INFO, "Vì sao Rui không đi ăn tối được?", "Con trai anh bị ốm", "Anh bị ốm", "Anh phải đi làm")
listen("a", 6, "dialogue", [("B", "Quanto custa esta camisa?"), ("A", "Sessenta reais. Mas hoje, com desconto, custa cinquenta.")], DI, "Hôm nay cái áo giá bao nhiêu?", "50 real", "60 real", "70 real")
places("a", ["Nhà hàng", "Bệnh viện", "Khách sạn", "Trường học", "Sân bay", "Hiệu quần áo", "Rạp chiếu phim"], [
    ("B", "Abram o livro na página vinte e façam o exercício.", "Trường học"),
    ("A", "Aqui está a chave. O quarto é o cento e cinco.", "Khách sạn"),
    ("B", "Vocês já querem ver o cardápio?", "Nhà hàng"),
    ("A", "Este casaco está pequeno. Tem um maior?", "Hiệu quần áo"),
    ("B", "O médico chega em dez minutos. O senhor está com febre?", "Bệnh viện"),
])
# ---- form b: listening
listen("b", 1, "dialogue", [("B", "O que vamos comprar para o jantar?"), ("A", "Peixe e tomate. Arroz nós já temos.")], DI, "Họ sẽ mua gì?", "Cá và cà chua", "Cá và gạo", "Gạo và cà chua")
listen("b", 2, "dialogue", [("A", "Com licença, onde fica o correio?"), ("B", "Siga em frente e vire à esquerda depois do banco.")], DI, "Phải rẽ ở đâu?", "Rẽ trái, sau ngân hàng", "Rẽ phải, sau ngân hàng", "Rẽ trái, trước ngân hàng")
listen("b", 3, "announcement", [("A", "Atenção: o trem para Campinas sai às dez e vinte, não às dez horas.")], AN, "Tàu đi Campinas chạy lúc mấy giờ?", "10:20", "10:00", "10:40")
listen("b", 4, "dialogue", [("B", "Como é o seu irmão? Ele é alto?"), ("A", "Não, ele é baixo e tem o cabelo preto.")], DI, "Anh (em) trai của người đàn ông trông thế nào?", "Thấp, tóc đen", "Cao, tóc đen", "Thấp, tóc trắng")
listen("b", 5, "message", [("B", "Oi, Davi! É a Lúcia. A aula de violão não é na terça, é na quarta, às seis. Até lá!")], INFO, "Buổi học đàn ghi-ta vào ngày nào?", "Thứ Tư", "Thứ Ba", "Thứ Sáu")
listen("b", 6, "dialogue", [("A", "Você trabalha no sábado?"), ("B", "Só de manhã. À tarde eu vou à praia com meus filhos.")], DI, "Chiều thứ Bảy người phụ nữ làm gì?", "Đi biển với các con", "Đi làm", "Ở nhà")
places("b", ["Ngân hàng", "Siêu thị", "Trong taxi", "Hiệu thuốc", "Bảo tàng", "Quán cà phê", "Bể bơi"], [
    ("A", "Tome este remédio depois do almoço e do jantar.", "Hiệu thuốc"),
    ("B", "Para o aeroporto, por favor. O meu voo é às oito.", "Trong taxi"),
    ("A", "As batatas e as cebolas ficam perto da entrada, ao lado da carne.", "Siêu thị"),
    ("B", "Um suco de laranja e um chá com limão, por favor.", "Quán cà phê"),
    ("A", "Nesta sala vocês podem ver quadros muito antigos. Não tirem fotos, por favor.", "Bảo tàng"),
])

# ---- form a: reading ----------------------------------------------------------------------------------------------
notice("a", 1, "message", None, ["Oi, Bia! O ônibus está atrasado. Espere por mim na estação, por favor. Caio"], [], "Caio nhờ Bia làm gì?", "Đợi anh ở nhà ga", "Đi xe buýt một mình", "Gọi taxi cho anh")
notice("a", 2, "notice", "Padaria Sol", ["Segunda a sábado: 6h – 20h", "Domingo: só de manhã, 7h – 12h"], [], "Chủ nhật tiệm bánh thế nào?", "Chỉ mở buổi sáng", "Đóng cửa cả ngày", "Mở đến 20 giờ")
notice("a", 3, "notice", "Quarto para estudantes", ["Quarto grande, perto da universidade, com banheiro e internet.", "Preço: 800 reais por mês. Não aceitamos animais."], [], "Câu nào đúng về căn phòng?", "Ở gần trường đại học", "Được nuôi mèo", "Không có internet")
notice("a", 4, "notice", None, ["O elevador não está funcionando hoje.", "Use a escada ao lado da recepção."], [], "Hôm nay phải làm gì?", "Đi cầu thang", "Chờ thang máy", "Gọi điện cho lễ tân")
notice("a", 5, "notice", "Loja Moda", ["Só hoje: compre três camisetas e pague duas!", "Uma camiseta: 30 reais"], [], "Hôm nay mua ba áo phông thì trả bao nhiêu?", "60 real", "90 real", "30 real")
text("a", ["Querida Ana,", "Estou em Salvador há uma semana. O hotel é pequeno, mas fica perto da praia. De manhã eu nado no mar e à tarde visito a cidade com meu marido.", "Ontem nós comemos peixe com arroz num restaurante muito bom, e não foi caro. Hoje está chovendo, então fico no quarto e escrevo para você.", "Volto na sexta-feira à noite. Vamos almoçar juntas no sábado?", "Um abraço, Rita"],
     [gl("Querida", "Thân mến (gửi bạn nữ)", "dear")],
     ("Rita ở Salvador bao lâu rồi?", "Một tuần", "Một ngày", "Một tháng"),
     ("Khách sạn thế nào?", "Nhỏ và gần biển", "Lớn và gần biển", "Nhỏ và xa biển"),
     ("Buổi sáng Rita làm gì?", "Bơi ở biển", "Thăm thành phố", "Viết thư"),
     ("Hôm nay vì sao cô ở trong phòng?", "Vì trời mưa", "Vì cô bị ốm", "Vì cô phải làm việc"),
     ("Rita muốn gặp Ana khi nào?", "Trưa thứ Bảy", "Tối thứ Sáu", "Trưa Chủ nhật"))
# ---- form b: reading
notice("b", 1, "message", None, ["Mãe, já comi. O arroz e o frango estão na geladeira. Vou estudar na casa da Lia e volto às nove. Beto"], [], "Beto định làm gì?", "Học bài ở nhà Lia", "Ăn cơm ở nhà", "Nấu cơm cho mẹ")
notice("b", 2, "notice", "Museu da Cidade", ["Aberto de terça a domingo, das 10h às 17h.", "Crianças não pagam."], [], "Ngày nào bảo tàng đóng cửa?", "Thứ Hai", "Thứ Ba", "Chủ nhật")
notice("b", 3, "notice", None, ["Vendo bicicleta azul, quase nova. 200 reais.", "Ligue à noite, depois das 18h. Falar com Jorge."], [gl("Vendo", "tôi bán", "I am selling"), gl("Ligue", "hãy gọi điện", "call")], "Phải gọi cho Jorge khi nào?", "Buổi tối", "Buổi sáng", "Buổi trưa")
notice("b", 4, "notice", "Aula de português", ["A aula de hoje é na sala 12, não na sala 8.", "A professora chega às 19h15."], [], "Hôm nay học ở phòng nào?", "Phòng 12", "Phòng 8", "Phòng 15")
notice("b", 5, "message", None, ["Oi, gente! O jogo de sábado não é no parque, é na escola. Tragam água e uma camiseta branca. Duda"], [gl("Tragam", "các bạn hãy mang theo", "bring")], "Phải mang theo những gì?", "Nước và áo phông trắng", "Nước và một quả bóng", "Quả bóng và áo phông trắng")
text("b", ["Oi, Felipe!", "Agora eu moro em Curitiba. Meu apartamento fica no centro, no quarto andar. Tem um quarto, uma sala pequena e uma cozinha azul. Eu gosto muito dele, mas o prédio não tem elevador!", "Trabalho num banco, das nove às cinco. Vou de bicicleta, porque é barato e rápido. À noite faço um curso de inglês.", "Aqui faz frio, e eu preciso de um casaco novo. Você pode me visitar nas férias de julho?", "Até logo! Marcos"],
     [],
     ("Căn hộ của Marcos có gì?", "Một phòng ngủ và một phòng khách nhỏ", "Hai phòng ngủ", "Một phòng khách lớn"),
     ("Marcos không thích điều gì ở tòa nhà?", "Không có thang máy", "Ở xa trung tâm", "Rất ồn"),
     ("Marcos đi làm bằng gì?", "Xe đạp", "Xe buýt", "Ô tô"),
     ("Buổi tối Marcos làm gì?", "Học tiếng Anh", "Làm ở ngân hàng", "Đi mua sắm"),
     ("Marcos rủ Felipe đến khi nào?", "Tháng Bảy", "Tháng Sáu", "Cuối tuần này"))

# ---- writing ------------------------------------------------------------------------------------------------------
HELLO = slot("greeting", "lời chào", "a greeting", GREET + ["tudo bem", "tudo bom", "como vai", "como você está", "como está", "como estás", "joão", "lia"], cue=True, repeatable=True)
LUNCH = ["almoça", "almoçam", "almoçando", "pizza", "peixe", "frango", "prato", "sopa", "almocinho", "almoçar", "almoço", "almoce", "almoçamos", "churrasco", "feijoada", "comer", "come", "comemos", "comida", "pho", "phở", "macarrão"]
INVITE = ["você também", "esperamos você", "esperando você", "te esperamos", "te esperar", "convite", "você está convidado", "vocês", "pode almoçar", "podem almoçar", "gostaria", "queria", "aceita", "toda", "dia de", "te convido", "tem almoço", "tem churrasco", "tem feijoada", "chega", "chegue", "traz", "traga", "você quer", "quer", "queria convidar", "convidar", "convido", "convidado", "convite", "vem", "venha", "vir", "vamos", "que tal", "aparece", "espero você", "te espero", "te chamar", "em casa", "minha casa", "com a gente", "comigo", "conosco", "você pode", "pode vir", "topa", "bora"]
COOKING = ["vou cozinhar", "vou fazer", "vamos fazer", "eu faço", "nós fazemos", "a gente faz", "vou preparar", "vamos preparar", "vou dar", "vamos ter", "vai ter", "tem um", "tem", "faço um"]
# Inviting oneself, eating elsewhere and saying no are not the invitation.
NOT_INVITED = ["na sua casa", "na tua casa", "sua casa", "tua casa", "não posso", "não vou", "almocei", "foi", "no restaurante", "no shopping", "num restaurante", "em um restaurante", "no trabalho", "jantar"]
AT = ["em", "de", "do", "da", "no", "na", "num", "numa", "nas", "nos", "para", "aqui em", "a", "à", "ao"]
NOT_THERE = ["você está", "vocês estão", "suas férias", "sua", "quero", "queria", "vou", "vamos", "gosto", "não estou", "no trabalho", "no escritório", "em casa", "na minha casa", "trabalhando", "estudando", "na escola", "bem no"]
LIKING = ["gosto", "gosta", "adoro", "amo", "quero", "prefiro", "vai fazer", "vai estar", "vai ter", "você está", "aí", "não gosto"]
FORM, MSG = ["writing.form_filling"], ["writing.short_message"]
write("a", "p1", writing("simulado_a_ficha", "simple_form", FORM, ("Bạn đăng ký vào một câu lạc bộ thể thao. Hãy điền phiếu với thông tin trên thẻ.", "You are joining a sports club. Fill in the form with the details on the card."),
      [slot("name", "tên", "first name", ["hoa"], cue=True), slot("surname", "họ của bạn", "family name", ["tran", "trần"], cue=True), slot("city", "thành phố", "city", ["recife", "recife pe", "recife/pe", "recife pernambuco", "recife brasil", "o recife", "em recife"], cue=True), slot("age", "tuổi", "age", ["26", "26 anos", "tenho 26 anos"], cue=True)],
      "Hoa | Tran | Recife | 26", [("Tên", "First name", "Hoa"), ("Họ", "Family name", "Tran"), ("Thành phố", "City", "Recife"), ("Tuổi", "Age", "26")], (4, 20),
      fields=[("nome", "Nome", "name"), ("sobrenome", "Sobrenome", "surname"), ("cidade", "Cidade", "city"), ("idade", "Idade", "age")], reserved=True))
write("a", "p2", writing("simulado_a_mensagem", "short_message", MSG, ("Hãy nhắn cho João (15 đến 30 từ): chào, mời bạn ấy ăn trưa ở nhà bạn vào Chủ nhật, nói mấy giờ, rồi viết lời chào cuối tin nhắn.", "Write to João (15 to 30 words): greet him, invite him to lunch at your home on Sunday, say what time, and say goodbye."),
      [HELLO, slot("lunch", "lời mời ăn trưa", "the invitation to lunch", forms("almoçar|almoço", "comigo|com a gente|conosco|com minha família|com a minha família") + forms("vem|venha|quer|vamos|convido você para|convidar você para|te convido para", "almoçar") + ["almoçar com você", "almoçar com vocês", "o almoço é", "o almoço vai ser", "o almoço começa", "almoço às", "almoço ao meio dia", "almoço a partir"], refused=NOT_INVITED, sentences=[pattern(LUNCH, INVITE, none=NOT_INVITED), pattern(COOKING, LUNCH, none=NOT_INVITED)]),
       slot("home", "ở nhà bạn", "at your home", ["minha casa", "nossa casa", "minha casa nova", "meu apartamento", "nosso apartamento", "aqui em casa", "lá em casa", "em casa", "minha rua", "eu moro na rua", "meu endereço"]), slot("day", "Chủ nhật", "Sunday", ["domingo", "domingão"], cue=True),
       slot("time", "mấy giờ", "the time", ["meio dia e meia", "doze em ponto", "doze horas", "a partir das 11", "a partir das 12", "umas doze", "pelas doze", "meio dia", "à uma", "à 1", "uma da tarde", "uma e meia", "uma hora", "duas da tarde"] + forms("às", "onze|doze|treze|quatorze|duas") + forms("onze|doze|treze|quatorze|duas", "horas|e meia") + [f"{n}{x}" for n in (11, 12, 13, 14) for x in (" 30", " 00", "h e 30")] + forms("às", "2|1")), CLOSING],
      "Oi, João! Você quer almoçar na minha casa no domingo? O almoço é ao meio-dia. Até lá!", [("Gửi", "To", "João"), ("Ngày", "Day", "Chủ nhật")], (10, 50), reserved=True))
write("b", "p1", writing("simulado_b_ficha", "simple_form", FORM, ("Bạn đăng ký một khóa học nấu ăn. Hãy điền phiếu với thông tin trên thẻ.", "You are joining a cooking course. Fill in the form with the details on the card."),
      [slot("name", "tên và họ", "full name", ["duc le", "le duc", "đức lê", "lê đức"], cue=True), slot("country", "nước", "country", ["vietnã", "vietnam", "vietname", "viet nam", "o vietnã", "do vietnã", "república socialista do vietnã"], cue=True), slot("job", "nghề nghiệp", "job", ["cozinheiro", "cozinheira", "sou cozinheiro", "chef", "chefe", "chefe de cozinha", "chef de cozinha", "sou chefe de cozinha", "cozinheiro chefe", "cozinheiro de restaurante", "trabalho como cozinheiro", "cozinheiro profissional"]), slot("phone", "số điện thoại", "phone number", ["81 98765 4321", "81987654321", "81 987654321", "81 9 8765 4321", "55 81 98765 4321", "55 81987654321"], cue=True)],
      "Duc Le | Vietnã | cozinheiro | 81 98765 4321", [("Tên", "Name", "Duc Le"), ("Nước", "Country", "Việt Nam"), ("Nghề", "Job", "đầu bếp"), ("Điện thoại", "Phone", "81 98765 4321")], (4, 20),
      fields=[("nome", "Nome completo", "name"), ("pais", "País", "country"), ("profissao", "Profissão", "job"), ("telefone", "Telefone", "phone")], reserved=True))
write("b", "p2", writing("simulado_b_mensagem", "short_message", MSG, ("Bạn đang đi nghỉ ở biển. Hãy nhắn cho Lia (15 đến 30 từ): chào, nói bạn đang ở đâu, thời tiết thế nào, rồi viết lời chào cuối tin nhắn.", "You are on holiday by the sea. Write to Lia (15 to 30 words): greet her, say where you are and what the weather is like, and say goodbye."),
      [HELLO, slot("where", "bạn đang ở đâu", "where you are", forms("estou|estamos|tô|a gente está", "em|no|na|numa|num|nas|aqui em|aqui no|aqui na|na praia") + forms("viajei|viajamos|vim|viemos", "para|a|pra") + forms("cheguei|chegamos", "a|em|ao|à|ontem a|ontem em|hoje a|hoje em"),
            refused=forms("estou|estamos|tô", "no trabalho|no escritório|em casa|no metrô|no ônibus|na minha casa|na escola|na aula"),
            sentences=[pattern(["aqui", "praia"], ["em", "no", "na", "de", "do", "da"], ["é", "está", "faz", "tem", "estou", "estamos", "aqui em", "aqui no", "aqui na"], none=NOT_THERE), pattern(["passei", "passamos", "ficamos", "fico", "fiquei"], ["em", "no", "na"], ["dia", "dias", "semana", "férias", "praia", "hotel", "até"], none=NOT_THERE), pattern(["estou", "estamos", "tô", "a gente está", "vim", "viemos", "cheguei", "chegamos", "passo", "passamos", "passando", "passar", "viajei", "viajamos"], AT, none=NOT_THERE), pattern(["férias"], ["em", "no", "na", "aqui"], none=NOT_THERE + ["são em", "nas férias", "de férias em janeiro", "de férias em julho"])]),
       slot("weather", "thời tiết", "the weather", ["ensolarado", "chovendo", "nublado", "chuvoso", "ventando", "tempo está", "tempo hoje", "tempo aqui", "tempo não está", "tempo é", "tempo bom", "bom tempo", "tempo ótimo", "tempo lindo", "céu está", "céu azul", "dia lindo", "dia bonito", "dia está", "dia de sol", "clima", "temperatura", "sem nuvens", "sem chuva", "não chove", "não faz frio", "não faz calor", "não tem nuvens", "não há nuvens"],
            sentences=[pattern(["calor", "quente", "quentes", "frios", "fria", "quentinho", "quentinha", "sol", "frio", "chuva", "chove", "vento", "nuvens", "fresco", "graus", "neve"], ["está", "estão", "tá", "faz", "fez", "fazia", "estava", "teve", "choveu", "fazendo", "tem", "há", "é", "são", "chove", "chovendo", "muito", "muita", "bastante", "tempo", "pouco", "que", "com"], none=LIKING), pattern(["chove", "choveu"], none=LIKING)]), CLOSING],
      "Oi, Lia! Estou de férias em Natal. A praia é linda e faz muito calor. Volto na segunda. Um abraço!", [("Gửi", "To", "Lia")], (10, 50), reserved=True))

# ---- speaking -----------------------------------------------------------------------------------------------------
C, T, TALK, NEED = "conversation", "transaction", ["interaction.everyday_conversation"], ["interaction.practical_needs"]
ME = ["nome é", "nome completo é", "me chamo", "chamo-me", "me chamar de", "me chamam", "sou", "sou o", "sou a", "é o", "é a", "aqui é", "é"]
NOT_ME = ["você se chama Lan", "você se chama Nam", "você é", "o senhor é", "a senhora é", "ele se chama", "ela se chama", "amigo", "amiga", "irmão", "irmã", "marido", "esposa", "filho", "filha", "o professor é", "a professora é", "professor se chama", "professora se chama", "não"]
# The name anywhere, when nothing in the answer is about another thing.
NAME_WIDE = lambda n: [(n, [[n]], NOT_ME + ["ele", "ela", "conheço", "mora", "moro", "viet", "vietnã", "gosto", "tenho", "trabalho", "onde", "quem"])]
NAMED = lambda n: [f"Meu nome é {n}", f"Me chamo {n}", f"Eu sou o {n}", f"Eu sou a {n}", f"Oi, eu sou {n}", n, f"{n}, prazer", f"{n}, muito prazer", f"É {n}", f"Bom dia, {n}", f"Boa tarde, {n}"]
speak("a", "p1", C, TALK, ("Phần nói 1", "Speaking 1"), ("Trả lời giám khảo về bản thân: tên, nước và nghề của bạn.", "Answer the examiner about yourself: name, country and job."), [
    ("Bom dia! Como você se chama?", "Qual é o seu nome?", ("Bạn là Lan. Hãy nói tên của bạn.", "You are Lan. Say your name."), "name", NAMED("Lan"), [ME, ["Lan"]], NOT_ME, NAME_WIDE("Lan")),
    ("Prazer! De onde você é?", "Você é de que país?", ("Hãy nói bạn đến từ Việt Nam.", "Say you are from Vietnam."), "from", ["Eu sou do Vietnã", "Sou do Vietnã", "Do Vietnã", "Sou vietnamita", "Eu venho do Vietnã", "Do Vietnã, de Hanói", "De Hanói, no Vietnã", "Vietnã", "Vietnamita", "Do Vietnã, e você", "De Hanói", "De Huế", "De Da Nang", "De Saigon", "Da cidade de Hanói", "Da cidade de Ho Chi Minh"], FROM, ["não sou do Vietnã", "não sou vietnamita", "casada com", "casado com", "professora de", "professor de", "meu marido", "minha esposa", "sou do Brasil"] + FROM_NO, [("Eu? Do Vietnã", [["do Vietnã", "de Hanói", "do Vietnam", "do Viet Nam"]], ["não", "pai", "pais", "mãe", "amigo", "amiga", "marido", "esposa", "irmão", "irmã", "professor", "professora", "moro", "mora", "moram", "gosto", "gosta", "comida", "ele", "ela", "longe", "perto"])]),
    ("E o que você faz no Brasil?", "Você trabalha ou estuda?", ("Hãy nói bạn làm việc ở một nhà hàng.", "Say you work in a restaurant."), "job", ["Eu trabalho num restaurante", "Trabalho num restaurante", "Trabalho em um restaurante", "Eu trabalho no restaurante", "Sou cozinheira num restaurante", "Sou garçonete num restaurante", "Num restaurante", "Em um restaurante", "No restaurante", "Num restaurante vietnamita", "Num restaurante brasileiro"], [["restaurante", "restaurantes", "lanchonete"], ["trabalho", "trabalhar", "trabalhando", "emprego", "tenho um", "sou dona", "sou dono", "garçom", "garçonete", "cozinheiro", "cozinheira", "chef", "chefe", "gerente", "caixa", "funcionário", "funcionária", "atendente", "ajudante", "auxiliar", "lavo", "cozinho"]], ["quero trabalhar", "queria trabalhar", "gostaria de trabalhar", "vou trabalhar"] + forms("marido|esposa|irmão|irmã|pai|mãe|amigo|amiga|filho|filha", "trabalha|é cozinheiro|é cozinheira|é garçom|é garçonete|tem um") + ["não trabalho num", "não trabalho em", "não trabalho no", "perto de um restaurante", "perto do restaurante", "ao lado do restaurante", "ao lado de um restaurante","não trabalho num restaurante", "não trabalho em um restaurante", "não trabalho no restaurante"]),
], "Muito bem, obrigado. Agora vamos para a segunda parte.", "Está bem. Vamos para a segunda parte.", voice="A")
speak("a", "p2", T, NEED, ("Phần nói 2", "Speaking 2"), ("Giám khảo đóng vai người bán hàng ở chợ. Hãy mua cà chua.", "The examiner plays a market seller. Buy tomatoes."), [
    ("Bom dia! O que vai querer hoje?", "Posso ajudar? O que você procura?", ("Hãy nói bạn muốn một cân cà chua.", "Say you want a kilo of tomatoes."), "tomatoes", ["Eu quero um quilo de tomate", "Quero um quilo de tomates, por favor", "Um quilo de tomate, por favor", "Eu gostaria de um quilo de tomates", "Me dá um quilo de tomate, por favor", "Eu queria um quilo de tomate"], [["tomate", "tomates"], ["um quilo", "1 quilo", "1 kg", "um kg", "um quilinho"]], ["não quero tomate", "não quero tomates", "não quero um quilo", "meio quilo", "quilo e meio", "quanto custa", "quanto é", "quanto está", "qual é o preço", "não tem tomate"]),
    ("Aqui está. Mais alguma coisa?", "Você quer outra coisa?", ("Hãy nói không, rồi hỏi giá bao nhiêu.", "Say no, then ask how much it costs."), "price", ["Não, obrigado. Quanto custa?", "Não, obrigada. Quanto custa?", "Não, quanto é?", "Só isso. Quanto é?", "Não, obrigado. Quanto é?", "Não, só isso. Quanto é?"], [["quanto", "qual é o preço", "qual o preço", "preço", "qual é o total", "qual o total", "o total", "qual é o valor", "qual o valor"]], ["quero mais", "quero sim", "também quero", "quero também", "sim quanto", "sim um", "sim uma", "sim dois", "sim quero", "sim também", "sim mais", "e também", "mais um quilo", "mais uma"]),
    ("São oito reais.", "Custa oito reais.", ("Hãy hỏi trả bằng thẻ được không.", "Ask whether you can pay by card."), "card", ["Posso pagar com cartão?", "Vocês aceitam cartão?", "Aceita cartão?", "Dá para pagar com cartão?", "Pode ser no cartão?", "Você aceita cartão?", "Cartão?", "Cartão pode?", "E cartão?"], [CARD + ["máquina", "máquina de cartão"], ["posso", "podia", "poderia", "pode", "aceita", "aceitam", "aceitas", "dá", "passa", "tem", "têm", "trabalha com", "trabalham com", "pagar", "pago", "no cartão", "com cartão", "no débito", "no crédito", "por cartão"]], ["sem cartão", "perdi", "onde está", "aniversário", "de visita", "em dinheiro", "quero um cartão"] + forms("não tenho|esqueci|esqueci de trazer", "cartão|o cartão|meu cartão|o meu cartão")),
], "Pode, sim. Obrigado e bom dia!", "Desculpe, não entendi. Obrigado, terminamos aqui.", voice="A")
speak("b", "p1", C, TALK, ("Phần nói 1", "Speaking 1"), ("Trả lời giám khảo về bản thân: tên, nơi sống và gia đình của bạn.", "Answer the examiner about yourself: name, home and family."), [
    ("Boa tarde! Qual é o seu nome?", "Como você se chama?", ("Bạn là Nam. Hãy nói tên của bạn.", "You are Nam. Say your name."), "name", NAMED("Nam"), [ME, ["Nam"]], NOT_ME, NAME_WIDE("Nam")),
    ("Em que cidade você mora?", "Onde você mora?", ("Hãy nói bạn sống ở Santos.", "Say you live in Santos."), "city", ["Eu moro em Santos", "Moro em Santos", "Em Santos", "Santos", "Na cidade de Santos", "Aqui em Santos", "Eu vivo em Santos", "Agora moro em Santos"], [["Santos"], ["moro", "vivo", "morando", "vivendo", "resido", "minha cidade", "cidade é", "casa é", "minha casa", "morar"]], ["não moro em Santos", "não vivo em Santos", "perto de Santos", "longe de Santos", "quero morar", "queria morar", "vou morar", "gostaria de morar", "morava", "não é Santos"], [("Em Santos, no estado de São Paulo", [["Santos"]], ["não", "trabalho", "trabalhar", "estudo", "quero", "queria", "gosto", "gostaria", "adoro", "vou", "vamos", "fui", "vim", "viajo", "conheço", "conhecer", "perto de Santos", "longe", "mora", "moram", "morar", "morava", "irmão", "irmã", "amigo", "amiga", "time", "jogo", "dos Santos"])]),
    ("Você tem irmãos?", "Você tem irmãos ou irmãs?", ("Hãy nói có, bạn có một chị gái.", "Say yes, you have a sister."), "sister", ["Sim, tenho uma irmã", "Tenho uma irmã", "Eu tenho uma irmã", "Sim, eu tenho uma irmã", "Uma irmã", "Tenho, uma irmã", "Sim, uma", "Sim, tenho uma", "Tenho uma", "Tenho, uma", "Só uma", "Sim, só uma"], [["uma irmã", "1 irmã", "minha irmã"]], ["não tenho uma irmã", "não tenho nenhuma irmã", "não não tenho", "quero uma irmã", "queria uma irmã", "mais nova", "irmã menor", "amigo tem", "amiga tem", "meu irmão tem", "mãe tem uma irmã", "pai tem uma irmã", "marido tem uma irmã", "esposa tem uma irmã", "ele tem uma irmã", "ela tem uma irmã", "vinte e uma irmã", "amigo", "amiga"], [("Sim, tenho uma mais velha", [["uma mais velha", "ela é mais velha", "uma e ela", "uma só", "só uma", "uma ela"]], ["não", "amiga", "prima", "filha", "mãe", "avó", "tia"])]),
], "Muito bem, obrigada. Agora vamos para a segunda parte.", "Está bem. Vamos para a segunda parte.")
speak("b", "p2", C, TALK, ("Phần nói 2", "Speaking 2"), ("Giám khảo đóng vai một người bạn rủ bạn đi xem phim. Hãy hẹn giờ và nơi gặp.", "The examiner plays a friend who invites you to the cinema. Agree on a time and a place."), [
    ("Oi! Você quer ir ao cinema comigo no sábado?", "Vamos ao cinema no sábado?", ("Hãy nhận lời.", "Accept."), "yes", ["Quero, sim", "Sim, quero", "Claro!", "Sim, vamos", "Vamos!", "Boa ideia", "Sim, com certeza"], [ACCEPT + ["topo", "eu topo", "tô dentro", "estou dentro", "fechado", "ótima ideia", "adoro"]], ["quero ficar", "prefiro ficar", "quero dormir", "quero descansar", "quero estudar", "quero trabalhar", "trabalho no sábado", "trabalho sábado", "vou trabalhar", "tenho que trabalhar", "quero outro", "domingo é melhor", "outro dia", "não quero", "não posso", "não dá", "não gosto", "não vou poder", "não vou ao cinema", "não vou sair", "não vou não", "não vou com", "não vou ir", "não sei"]),
    ("Que bom! A que horas?", "Qual é o melhor horário para você?", ("Hãy đề nghị bảy giờ tối.", "Suggest seven in the evening."), "time", ["Às sete da noite", "Às sete", "Às sete horas", "Pode ser às sete", "Vamos às sete da noite", "Às dezenove horas"], [["sete", "dezenove", "19"]], ["não às sete", "da manhã", "pessoas", "dezenove e trinta", "dezenove e meia", "dezenove e quinze", "dezessete"] + wrong_minutes("sete")),
    ("Perfeito. E onde a gente se encontra?", "Em que lugar nos encontramos?", ("Hãy đề nghị gặp trước rạp chiếu phim.", "Suggest meeting in front of the cinema."), "place", ["Em frente ao cinema", "Na frente do cinema", "Na porta do cinema", "Pode ser em frente ao cinema", "Vamos nos encontrar em frente ao cinema", "Na entrada do cinema", "Na frente", "Em frente", "Na entrada", "Na porta", "Na porta de entrada"], [["cinema", "lá", "ali"], ["frente", "porta", "entrada", "diante", "fora do cinema"]], ["dentro", "atrás", "longe", "é grande"] + forms("na frente do|em frente ao|na porta do|na entrada do", "banco|restaurante|hotel") + forms("na frente da|em frente à|na porta da|na entrada da", "escola|estação|farmácia|minha casa|sua casa") + ["em casa", "na frente de casa"]),
], "Combinado! Até sábado! Muito bem, terminamos.", "Tudo bem, outro dia. Obrigada, terminamos aqui.")


# ---- the track ----------------------------------------------------------------------------------------------------
def T2(vi, en):
    return {"vi": vi, "en": en}


def task(tid, vi, en, hint, hint_en, fmt, n, **more):
    return {"id": tid, "title": T2(vi, en), "instruction": T2(hint, hint_en), "format": fmt, "itemsPerForm": n, **more}


CAPLE = "https://caple.letras.ulisboa.pt/"
DOCS = [("exame/1/acesso", "CAPLE: ACESSO, Certificado de Acesso ao Português (parts, minutes, weights, scale)"),
        ("pagina/3/normas-para-a-realizacao-dos-exames", "CAPLE: Normas para a realização dos exames"),
        ("pagina/2/faq", "CAPLE: Perguntas Frequentes (how a result is given; Portuguese nationality asks for CIPLE, A2)"),
        ("files/exemplos/CIPLE_CL_PIE.pdf", "CAPLE: CIPLE (A2) sample paper, reading and writing: kinds of question only"),
        ("files/exemplos/CIPLE_CO.pdf", "CAPLE: CIPLE (A2) sample paper, listening: kinds of question and number of plays only")]
# Portugal's words of forms, signs and shops, with the word this course teaches (content/pt/VARIETY.md, "Nếu bạn thi ACESSO").
ACESSO_WORDS = [x.split("=") for x in ("apelido=sobrenome|morada=endereço|código postal=CEP|rés-do-chão=térreo|telemóvel=celular|autocarro=ônibus|comboio=trem|paragem=ponto de ônibus|bilhete=passagem|pequeno-almoço=café da manhã|casa de banho=banheiro|"
                "ementa=cardápio|empregado=garçom|sumo=suco|frigorífico=geladeira|talho=açougue|desporto=esporte|perceber=entender").split("|")]
track = {
    "id": "pt.exam.a1_brasil", "trackVersion": 1, "name": "đề A1, cấu trúc phỏng theo ACESSO", "level": "A1", "formatFidelity": "partial",
    "title": T2("Luyện đề A1 (tiếng Bồ Đào Nha Brazil)", "A1 exam practice (Brazilian Portuguese)"),
    "cardNote": T2("Cấu trúc phỏng theo ACESSO. Kỳ thi ACESSO dùng tiếng Bồ Đào Nha châu Âu, còn đề luyện và khóa học này dùng tiếng Brazil.", "Structure modelled on ACESSO. ACESSO is held in European Portuguese; this practice and the course are Brazilian."),
    "description": T2(
        "Đề luyện này dùng tiếng Bồ Đào Nha của Brazil như cả khóa học và chỉ mượn cấu trúc của ACESSO, kỳ thi A1 của CAPLE (Đại học Lisboa) vốn dùng tiếng Bồ Đào Nha châu Âu.\n\nNếu bạn định thi ACESSO, chỉ học khóa này là chưa đủ. Giọng đọc, nhiều từ thông dụng và một số cấu trúc ở Bồ Đào Nha khác với ở đây, mà riêng phần Nghe đã chiếm 35 %. Hãy tập nghe thêm giọng Bồ Đào Nha: nguyên âm cuối gần như biến mất, chữ s cuối từ nghe như s trong \"sông\" uốn lưỡi.\n\nTừ ở Bồ Đào Nha (ở Brazil): " + "; ".join(f"{a} ({b})" for a, b in ACESSO_WORDS) + ". Cẩn thận: apelido ở Bồ Đào Nha là họ, còn ở Brazil là biệt danh. Người Bồ Đào Nha cũng hay nói tu falas (você fala), estou a comer (estou comendo), chamo-me (me chamo) và há (tem).\n\nTheo CAPLE, bài thi có bốn phần: Đọc (20 phút, 20 %), Viết (20 phút, 15 %), Nghe (25 phút, 35 %) và Nói (8 đến 10 phút, 30 %); từ 55 % là đạt. CAPLE không công bố đề mẫu của ACESSO, vì vậy số câu, dạng câu hỏi, số lần nghe (ở đây hai lần) và cách chia điểm trong từng phần do khóa học tự thiết kế, dựa theo đề mẫu A2 (CIPLE) của cùng trung tâm. Câu hỏi ở đây viết bằng tiếng Việt và phần Nghe ngắn, nên đề thi thật rất có thể khó hơn. Phần Nói thật thường có hai thí sinh; ở đây ứng dụng đóng vai giám khảo. Mọi câu hỏi do khóa học tự soạn, không phải đề thi thật.\n\nTheo CAPLE, để xin quốc tịch Bồ Đào Nha cần ít nhất CIPLE (A2), không phải ACESSO.",
        "This practice is in Brazilian Portuguese like the whole course and only borrows the structure of ACESSO, the A1 exam of CAPLE (University of Lisbon), which is held in European Portuguese.\n\nIf you plan to take ACESSO, this course alone is not enough. The accent, many everyday words and some grammar of Portugal differ from what you learn here, and listening alone is 35 %. Practise with European Portuguese audio as well: final vowels almost disappear, and a final s sounds like \"sh\".\n\nWords in Portugal (in Brazil): " + "; ".join(f"{a} ({b})" for a, b in ACESSO_WORDS) + ". Careful: apelido is the family name in Portugal and a nickname in Brazil. In Portugal people also say tu falas (você fala), estou a comer (estou comendo), chamo-me (me chamo) and há (tem).\n\nAccording to CAPLE the exam has four parts: reading (20 min, 20 %), writing (20 min, 15 %), listening (25 min, 35 %) and speaking (8 to 10 min, 30 %), on a scale that starts at 55 %. CAPLE publishes no ACESSO sample paper, so the number of items, the kinds of question, the number of plays (two here) and the points inside a part are the course's own design, in the manner of the same centre's A2 (CIPLE) sample. The questions here are in the learner's language and the recordings are short, so the real paper is very likely harder. Real speaking is usually taken by two candidates; here the app plays the examiner. Every question is original to this course, never a real exam item.\n\nAccording to CAPLE, Portuguese nationality asks for at least CIPLE (A2), not ACESSO."),
    "formatSource": {
        "publisher": "CAPLE, Centro de Avaliação e Certificação de Português Língua Estrangeira (Universidade de Lisboa)",
        "references": [{"url": CAPLE + u, "title": t, "retrieved": READ_ON} for u, t in DOCS],
        "checkedAgainstOfficialGuide": True, "checkedBy": "coding agent (owner-delegated)", "checkedAt": READ_ON,
        "note": T2("Các phần, thời gian, tỷ lệ điểm và thang điểm theo trang ACESSO của CAPLE, đọc trực tiếp ngày 22/12/2026. Trang này không công bố số câu, dạng câu hỏi, đề mẫu hay điểm tối thiểu cho từng phần. Vắng một phần thi thì bài thi bị hủy (Normas, mục 15).",
                   "Parts, times, weights and scale as on CAPLE's ACESSO page, read directly on 2026-12-22. The page gives no number of items, kinds of question, sample paper or minimum for a part. Missing a part annuls the exam (Normas, point 15)."),
    },
    "sections": [
        {"id": "reading", "skill": "reading", "title": T2("Compreensão da Leitura: Đọc", "Compreensão da Leitura: reading"), "minutes": 20, "maxPoints": 20, "tasks": [
            task("p1", "Phần 1: Năm thông báo và tin nhắn", "Part 1: five notices and messages", "Đọc mỗi văn bản ngắn và chọn câu trả lời đúng.", "Read each short text and choose the right answer.", "mcq3", 5),
            task("p2", "Phần 2: Một lá thư", "Part 2: a letter", "Đọc lá thư và trả lời năm câu hỏi.", "Read the letter and answer five questions.", "mcq3", 5)]},
        {"id": "writing", "skill": "writing", "title": T2("Produção e Interação Escritas: Viết", "Produção e Interação Escritas: writing"), "minutes": 20, "maxPoints": 15, "tasks": [
            task("p1", "Phần 1: Điền phiếu", "Part 1: a form", "Điền phiếu với thông tin trên thẻ.", "Fill in the form with the details on the card.", "form", 1, points=5, pointsPerField=True),
            task("p2", "Phần 2: Tin nhắn", "Part 2: a message", "Viết một tin nhắn ngắn, có lời chào và lời kết. Ứng dụng chỉ tìm các ý của bài, lời chào, lời kết và độ dài; nó không biết câu viết đúng hay sai.", "Write a short message with a greeting and a closing. The app only looks for the points of the task, the greeting, the closing and the length; it cannot tell whether your Portuguese is correct.", "short_text", 1, points=10, offSubjectRule=True, noPointsBelowWords=8, answerWords={"min": 12, "max": 35})]},
        {"id": "listening", "skill": "listening", "title": T2("Compreensão do Oral: Nghe", "Compreensão do Oral: listening"), "minutes": 25, "maxPoints": 35, "playsPerRecording": 2, "tasks": [
            task("p1", "Phần 1: Sáu đoạn ngắn", "Part 1: six short recordings", "Nghe mỗi đoạn hai lần và chọn câu trả lời đúng.", "Listen to each recording twice and choose the right answer.", "mcq3", 6),
            task("p2", "Phần 2: Câu nào, ở đâu?", "Part 2: what is said where?", "Nghe năm câu và chọn nơi người ta nói câu đó. Hai nơi không được dùng.", "Listen to five sentences and choose the place. Two places are not used.", "matchToPool", 5, poolSize=7)]},
        {"id": "speaking", "skill": "speaking", "title": T2("Produção e Interação Orais: Nói", "Produção e Interação Orais: speaking"), "minutes": 10, "maxPoints": 30, "simulatedIndividually": True, "tasks": [
            task("p1", "Phần 1: Về bản thân", "Part 1: about yourself", "Trả lời câu hỏi của giám khảo về bản thân.", "Answer the examiner's questions about yourself.", "conversation", 1, points=15, pointsPerTurn=True, speakingMinutes={"min": 2, "max": 4}),
            task("p2", "Phần 2: Một tình huống", "Part 2: a situation", "Nói chuyện với giám khảo trong một tình huống hằng ngày.", "Talk to the examiner in an everyday situation.", "conversation", 1, points=15, pointsPerTurn=True, speakingMinutes={"min": 2, "max": 5})]},
    ],
    "passRule": {"total": {"title": T2("Tổng điểm của bốn phần", "Total of the four parts"), "min": 55}, "everySectionTaken": True},
    "scoring": {"perItem": "share_of_section_points", "negativeMarking": False},
    "readiness": {
        "bands": [
            {"id": "ready_estimate", "minGroupShare": 0.7, "label": T2("Kết quả thi thử (ước tính): tốt", "Mock result (estimated): good"), "message": T2("Ở lần thi thử này, tổng điểm cao hơn mức 55 % một khoảng an toàn. Đây là ước tính từ bài luyện của khóa học, không phải điểm thi thật. Đề này dùng giọng Brazil. Trước khi đăng ký ACESSO, hãy luyện nghe giọng Bồ Đào Nha.", "In this mock the total is comfortably above 55 %. This is an estimate from the course's practice, not a real exam score. This mock uses Brazilian voices. Before you register for ACESSO, practise with European Portuguese audio.")},
            {"id": "getting_close", "minGroupShare": 0.55, "label": T2("Kết quả thi thử (ước tính): vừa đạt", "Mock result (estimated): just above 55 %"), "message": T2("Tổng điểm trên mức 55 %, nhưng chưa có khoảng an toàn. Hãy luyện thêm các phần yếu bên dưới. Đề này dùng giọng Brazil. Trước khi đăng ký ACESSO, hãy luyện nghe giọng Bồ Đào Nha.", "The total is above 55 %, without a safety margin yet. Practise the weak areas below. This mock uses Brazilian voices. Before you register for ACESSO, practise with European Portuguese audio.")},
            {"id": "not_yet", "minGroupShare": 0, "label": T2("Kết quả thi thử (ước tính): cần luyện thêm", "Mock result (estimated): more practice needed"), "message": T2("Tổng điểm còn dưới mức 55 %. Hãy luyện các phần yếu bên dưới rồi thử đề còn lại.", "The total is below 55 %. Practise the weak areas below, then try the other form.")}],
        "incomplete": T2("Chưa đủ dữ liệu để ước tính: cần làm đủ bốn phần, và phần Nói cần micro cùng nhận dạng giọng nói trên thiết bị. Các phần khác vẫn được tính điểm.", "Not enough data for an estimate: all four parts are needed, and speaking needs a microphone and speech recognition on the device. The other parts are still scored."),
        "disclaimer": T2("Kết quả ước tính này dựa trên bài thi thử của khóa học: không phải kỳ thi ACESSO, không do CAPLE cấp và không dự đoán kết quả thi thật. Bài luyện dùng tiếng Bồ Đào Nha của Brazil, kỳ thi dùng tiếng Bồ Đào Nha châu Âu. Phần Viết và Nói được chấm bằng tiêu chí tự động đơn giản, nên điểm của hai phần này chỉ là gần đúng.", "An estimate from this course's mock: not the ACESSO exam, not issued by CAPLE, and no prediction of a real result. The practice is in Brazilian Portuguese, the exam in European Portuguese. Writing and speaking are graded by simple automatic rubrics, so their points are approximate."),
    },
    "items": items,
    "forms": [{"formId": f, "itemIds": [i["id"] for i in items if i["id"].split(".")[-1].startswith(f + "_")]} for f in "ab"],
}
for step, rows in (("listening", clips), ("readings", readings), ("writing", tasks), ("scenarios", talks)):
    put(step, rows)
os.makedirs(f"{ROOT}/content/pt/_drafts/exam", exist_ok=True)
with open(f"{ROOT}/content/pt/_drafts/exam/OUTPUT.jsonl", "w", encoding="utf-8", newline="\n") as f:
    f.write(json.dumps(track, ensure_ascii=False) + "\n")
os.makedirs(f"{ROOT}/content/pt/_drafts/staged/content/pt/exam", exist_ok=True)
shutil.copyfile(f"{ROOT}/content/pt/_drafts/exam/FORMAT-SOURCES.md", f"{ROOT}/content/pt/_drafts/staged/content/pt/exam/FORMAT-SOURCES.md")
print(len(items), "exam items,", len(clips), "clips,", len(readings), "readings")
