"""pt-vi section 5: writing tasks. The slots hold runs of words, built with forms() from choices a learner makes (moro /
vivo, em um / num, with or without the article before a possessive), not from one model sentence.
usage: python3 -I pt-writing-s5.py <repo root>"""
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_layers import CLOSING, GREETING, forms, put, slot, writing  # noqa: E402

OWN, SENT, MSG, FORM = ["writing.personal_info"], ["writing.phrases_sentences"], ["writing.short_message"], ["writing.form_filling"]


def named(*names):
    return [x for n in names for x in forms("me chamo|chamo me|nome é|eu sou|eu sou a|eu sou o|sou a|sou o|sou", n)]


NAME = lambda n: slot("name", "tên của bạn", "your name", named(n), repeatable=True)
AGE = lambda n: slot("age", "tuổi của bạn", "your age", [f"tenho {n} anos", f"{n} anos de idade", f"tenho {n}"], repeatable=True)
CITY = lambda c: slot("city", "thành phố bạn sống", "the city you live in", forms("moro|vivo|estou morando|moro agora|vivo agora|moramos|vivemos", f"em {c}|na cidade de {c}|aqui em {c}|perto de {c}") + [f"minha cidade é {c}"], repeatable=True)
TASKS = [
    writing("o_name", "personal_profile", OWN, ("Bạn là Lan. Hãy viết một câu tiếng Bồ Đào Nha nói tên của bạn.", "You are Lan. Write one Portuguese sentence with your name."), [NAME("Lan")], "Meu nome é Lan.", [("Tên", "Name", "Lan")], (2, 20)),
    writing("o_age", "personal_profile", OWN, ("Bạn 23 tuổi. Hãy viết một câu nói tuổi của bạn.", "You are 23. Write one sentence with your age."), [AGE(23)], "Eu tenho 23 anos.", [("Tuổi", "Age", "23")], (2, 20)),
    writing("o_home", "personal_profile", OWN, ("Hãy viết hai câu: bạn đến từ nước nào và bây giờ bạn sống ở thành phố nào.", "Write two sentences: which country you are from and which city you live in now."),
            [slot("from", "bạn đến từ đâu", "where you are from", forms("sou|venho|vim|eu sou|cheguei", "do Vietnã|de Hanói|de Huế") + ["sou vietnamita", "vietnamita", "nasci no Vietnã"], repeatable=True), CITY("Campinas")],
            "Eu sou do Vietnã. Agora moro em Campinas.", [("Nước", "Country", "Việt Nam"), ("Thành phố", "City", "Campinas")], (5, 35)),
    writing("o_family", "personal_profile", OWN, ("Hãy viết về gia đình bạn: bạn có hai anh em trai và một chị gái.", "Write about your family: you have two brothers and a sister."),
            [slot("brothers", "hai anh em trai", "two brothers", ["dois irmãos"]), slot("sister", "một chị gái", "a sister", ["uma irmã"])],
            "Eu tenho dois irmãos e uma irmã.", (), (4, 30), ["tenho", "temos", "são", "tem"]),
    writing("o_all", "personal_profile", OWN, ("Hãy viết ba câu ngắn về bạn: tên, tuổi và thành phố bạn sống.", "Write three short sentences about yourself: name, age and city."), [NAME("Minh"), AGE(28), CITY("Santos")],
            "Meu nome é Minh. Tenho 28 anos. Moro em Santos.", [("Tên", "Name", "Minh"), ("Tuổi", "Age", "28"), ("Thành phố", "City", "Santos")], (7, 45)),
    writing("p_who", "simple_description", SENT, ("Hãy viết một câu: Ana làm việc ở một bệnh viện.", "Write one sentence: Ana works in a hospital."),
            [slot("who", "Ana", "Ana", ["ana", "ela"], cue=True), slot("work", "làm việc ở bệnh viện", "works in a hospital", forms("trabalha|está trabalhando", "num|em um|no|em", "hospital") + ["trabalha hoje no hospital"])],
            "Ana trabalha num hospital.", [("Người", "Person", "Ana")], (3, 20)),
    writing("p_not", "simple_description", SENT, ("Hãy viết một hoặc hai câu: bạn không ăn thịt, nhưng bạn ăn cá.", "Write one or two sentences: you do not eat meat, but you eat fish."),
            [slot("meat", "bạn không ăn thịt", "you do not eat meat", forms("não|nunca", "como|estou comendo", "carne|a carne|carnes|nenhuma carne|carne nunca")), slot("fish", "bạn ăn cá", "you eat fish", ["como peixe", "como peixes", "como o peixe", "como só peixe", "só como peixe", "como sempre peixe", "como muito peixe"])],
            "Eu não como carne, mas como peixe.", (), (5, 30)),
    writing("p_ask", "simple_description", SENT, ("Hãy viết câu hỏi: hiệu thuốc ở đâu?", "Write the question: where is the pharmacy?"),
            [slot("ask", "hỏi hiệu thuốc ở đâu", "ask where the pharmacy is", forms("onde", "fica|é|está|tem|há|encontro|eu encontro|posso encontrar|que fica|é que fica", "a farmácia|uma farmácia|aqui uma farmácia|aqui a farmácia|a farmácia mais próxima") + forms("a farmácia|uma farmácia", "fica onde|é onde") + ["tem uma farmácia aqui", "tem uma farmácia por aqui", "tem uma farmácia perto", "tem farmácia"])],
            "Onde fica a farmácia?", (), (3, 20)),
    writing("p_like", "simple_description", SENT, ("Hãy viết hai câu: bạn thích bóng đá, nhưng không thích chạy.", "Write two sentences: you like football but you do not like running."),
            [slot("like", "bạn thích bóng đá", "you like football", forms("gosto|gosto muito|gosto bastante", "de futebol|do futebol|de jogar futebol|de ver futebol") + forms("adoro|amo", "futebol|o futebol|jogar futebol|ver futebol")),
             slot("dislike", "bạn không thích chạy", "you do not like running", forms("não|nunca", "gosto|gosto muito", "de correr|da corrida|de corrida") + ["odeio correr", "detesto correr"])],
            "Eu gosto de futebol, mas não gosto de correr.", (), (6, 35)),
    writing("p_scene", "simple_description", SENT, ("Hãy tả bức tranh: có một con mèo trắng, và con mèo ở trên ghế sofa.", "Describe the picture: there is a white cat, and it is on the sofa."),
            [slot("cat", "con mèo trắng", "the white cat", ["gato branco", "gato é branco", "gata branca", "gata é branca", "gatinho branco", "gatinho é branco"]), slot("sofa", "ở trên ghế sofa", "on the sofa", ["no sofá", "em cima do sofá", "sobre o sofá", "num sofá", "em um sofá"])],
            "O gato branco está no sofá.", (), (4, 30), ["está", "tem", "é", "há", "dorme", "fica", "tá"]),
    writing("q_party", "short_message", MSG, ("Hãy nhắn cho Pedro: chào, mời bạn ấy đến bữa tiệc vào thứ Bảy lúc tám giờ.", "Write to Pedro: greet him and invite him to a party on Saturday at eight."),
            [GREETING, slot("party", "bữa tiệc", "the party", ["festa", "festinha"]), slot("day", "thứ Bảy", "Saturday", ["sábado", "sábados"], cue=True), slot("time", "lúc tám giờ", "at eight", ["às oito", "às 20 horas", "às vinte"])],
            "Oi, Pedro! Tem uma festa na minha casa no sábado às oito. Você vem?", [("Gửi", "To", "Pedro"), ("Ngày", "Day", "thứ Bảy"), ("Giờ", "Time", "8:00")], (6, 45)),
    writing("q_meet", "short_message", MSG, ("Hãy trả lời Carla: thứ Sáu bạn không rảnh; bạn đề nghị gặp vào Chủ nhật ở quán cà phê hay nơi khác.", "Answer Carla: you are not free on Friday; suggest Sunday and a place."),
            [GREETING, slot("friday", "thứ Sáu bạn không đi được", "you cannot on Friday", forms("não posso|não estou livre|não vou poder|não dá|não consigo|não tenho tempo", "na sexta|na sexta feira|sexta|sexta feira") + forms("na sexta|na sexta feira|sexta|sexta feira", "não posso|não estou livre|não vou poder|não dá|não consigo|não tenho tempo|eu não posso|eu não estou livre|eu não tenho tempo|eu trabalho|trabalho|eu tenho que trabalhar|tenho que trabalhar") + forms("trabalho|tenho que trabalhar|estou ocupado|estou ocupada", "na sexta|na sexta feira")),
             slot("sunday", "Chủ nhật", "Sunday", ["domingo"], cue=True), slot("place", "nơi gặp", "the place", ["no café", "num café", "em um café", "na cafeteria", "no cinema", "no parque", "na praça", "na praia", "no restaurante", "num restaurante", "em um restaurante", "na padaria", "no bar", "no shopping", "no centro", "na minha casa", "na sua casa", "em casa", "no museu", "ao café", "ao cinema", "ao parque", "à praia", "ao restaurante", "ao bar", "ao shopping", "ao centro", "ao museu", "à minha casa", "à sua casa"], repeatable=True)],
            "Oi, Carla! Na sexta não posso. Vamos ao cinema no domingo? A gente se encontra no café.", [("Gửi", "To", "Carla"), ("Thứ Sáu", "Friday", "bạn bận"), ("Đề nghị", "Suggest", "Chủ nhật")], (8, 50)),
    writing("q_polite", "short_message", MSG, ("Hãy nhắn lịch sự cho cô giáo: chào, hôm nay bạn không đến lớp được, bạn bị ốm, rồi cảm ơn hoặc chào kết.", "Write politely to your teacher: greet her, say you cannot come to class today because you are ill, and close."),
            [GREETING, slot("absent", "bạn không đến lớp được", "you cannot come to class", forms("não posso|não vou|não vou poder|não consigo", "ir|vir", "à aula|hoje à aula|para a aula|pra aula|hoje|na aula|às aulas|à escola|para a escola") + ["não vou à aula", "não vou hoje à aula", "não posso ir", "não vou para a aula", "não posso assistir à aula", "não vou estar na aula"]),
             slot("ill", "bạn bị ốm", "you are ill", ["doente", "gripado", "gripada", "com gripe", "com febre", "não estou bem", "com dor de cabeça", "com dor de garganta", "com dor de barriga", "passando mal", "tenho febre", "me sinto mal"]), CLOSING],
            "Bom dia, professora. Hoje não posso ir à aula porque estou doente. Obrigado!", [("Gửi", "To", "professora Marta")], (8, 55)),
    writing("q_late", "short_message", MSG, ("Hãy nhắn cho đồng nghiệp Bruno: chào, xin lỗi, và báo bạn đến trễ mười phút.", "Write to your colleague Bruno: greet him, apologise and say you will be ten minutes late."),
            [GREETING, slot("sorry", "lời xin lỗi", "an apology", ["desculpe", "desculpa", "me desculpe", "me desculpa", "perdão", "sinto muito", "peço desculpas", "desculpas"], repeatable=True),
             slot("late", "đến trễ mười phút", "ten minutes late", ["dez minutos", "dez min"], cue=True)],
            "Oi, Bruno! Desculpe, o ônibus está atrasado. Eu chego dez minutos mais tarde.", [("Gửi", "To", "Bruno"), ("Trễ", "Late by", "10 phút")], (6, 45), ["chego", "chegar", "atrasado", "atrasada", "atrasar", "atraso", "vou", "tarde"]),
    writing("r_course", "simple_form", FORM, ("Hãy điền tờ khai đăng ký khoá học với thông tin trên thẻ.", "Fill in the course registration form with the details on the card."),
            [slot("name", "tên", "first name", ["minh"], cue=True), slot("surname", "họ của bạn", "family name", ["nguyen"], cue=True), slot("city", "thành phố", "city", ["curitiba"], cue=True), slot("phone", "số điện thoại", "phone number", ["41 99876 5432", "41998765432", "41 998765432", "41 99876 54 32"], cue=True)],
            "Minh | Nguyen | Curitiba | 41 99876 5432", [("Tên", "First name", "Minh"), ("Họ", "Family name", "Nguyen"), ("Thành phố", "City", "Curitiba"), ("Điện thoại", "Phone", "41 99876 5432")], (4, 20),
            fields=[("nome", "Nome", "name"), ("sobrenome", "Sobrenome", "surname"), ("cidade", "Cidade", "city"), ("telefone", "Telefone", "phone")]),
    writing("r_hotel", "simple_form", FORM, ("Ở quầy lễ tân, hãy điền phiếu khách sạn với thông tin trên thẻ.", "At the reception desk, fill in the hotel form with the details on the card."),
            [slot("name", "tên", "name", ["lan pham", "pham lan"], cue=True), slot("country", "nước", "country", ["vietnã", "vietnam", "vietname", "o vietnã"]), slot("arrival", "ngày đến", "arrival date", ["12 de maio", "12 5", "dia 12 de maio"], cue=True),
             slot("nights", "số đêm", "nights", ["3", "3 noites"], cue=True)],
            "Lan Pham | Vietnã | 12 de maio | 3", [("Tên", "Name", "Lan Pham"), ("Nước", "Country", "Việt Nam"), ("Ngày đến", "Arrival", "12/5"), ("Số đêm", "Nights", "3")], (4, 20),
            fields=[("nome", "Nome completo", "name"), ("pais", "País", "country"), ("chegada", "Data de chegada", "arrival"), ("noites", "Número de noites", "nights")]),
    writing("r_note", "short_message", SENT + FORM, ("Vòi sen trong phòng bạn bị hỏng. Hãy viết lời nhắn cho lễ tân: chào, báo vòi sen không hoạt động, và cảm ơn.", "The shower in your room is broken. Leave a note for the reception: greet, report it and say thank you."),
            [GREETING, slot("shower", "vòi sen bị hỏng", "the shower is broken", forms("chuveiro|chuveiro do quarto|chuveiro do meu quarto|chuveiro aqui", "não funciona|não está funcionando|está quebrado|quebrou|não está bom|parou de funcionar|não tem água")), CLOSING],
            "Boa tarde. O chuveiro do meu quarto não funciona. Obrigada!", [("Phòng", "Room", "12")], (5, 45)),
    writing("r_clinic", "simple_form", FORM, ("Ở phòng khám, hãy điền tờ khai với thông tin trên thẻ.", "At the clinic, fill in the form with the details on the card."),
            [slot("surname", "họ của bạn", "family name", ["tran"], cue=True), slot("age", "tuổi", "age", ["31", "31 anos"], cue=True), slot("address", "địa chỉ", "address", ["rua das flores 25", "rua das flores número 25", "r das flores 25"], cue=True), slot("problem", "bạn bị đau đầu", "you have a headache", ["dor de cabeça", "dores de cabeça", "dor na cabeça", "minha cabeça dói", "a cabeça dói"])],
            "Tran | 31 | Rua das Flores, 25 | dor de cabeça", [("Họ", "Family name", "Tran"), ("Tuổi", "Age", "31"), ("Địa chỉ", "Address", "Rua das Flores, 25"), ("Vấn đề", "Problem", "đau đầu")], (5, 30),
            fields=[("sobrenome", "Sobrenome", "surname"), ("idade", "Idade", "age"), ("endereco", "Endereço", "address"), ("motivo", "Motivo da consulta", "problem")]),
]
put("writing", TASKS)
print(len(TASKS), "writing tasks")
