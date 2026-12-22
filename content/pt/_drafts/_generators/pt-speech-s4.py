"""pt-vi section 4: speech items with their model clips. A production item accepts the target, the renderings pt_text.variants
makes of it, the hand list, and (concepts) any sentence that says the wanted things.
usage: python3 -I pt-speech-s4.py <repo root>"""
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_layers import others_have, wrong_cents, FROM, FROM_NO, GOODBYE, THANKS, VIETNAM, clock, put, speech  # noqa: E402

FORM, SELF, GIVE, DESC = ["speaking.formulaic"], ["speaking.self_intro"], ["speaking.give_info"], ["speaking.describe"]
S, I, P, R = "situation_prompt", "information_prompt", "picture_prompt", "repetition"
F, SI, IG, DE = "formulaic_exchange", "self_introduction", "information_giving", "description"
ROWS = [
    # unit k
    speech("k_rep_ola", F, FORM, R, None, "Olá, tudo bem?"),
    speech("k_greet", F, FORM, S, ("Buổi sáng, bạn bước vào tiệm bánh. Hãy chào người bán hàng.", "In the morning you walk into a bakery. Greet the shop assistant."), "Bom dia!",
           ["Olá, bom dia", "Oi, bom dia", "Bom dia, tudo bem", "Bom dia, senhor", "Bom dia, senhora", "Bom dia, como vai", "Olá", "Oi", "Oi, tudo bem", "Olá, tudo bem"],
           concepts=[["bom dia", "oi", "olá", "opa"]], refused=["boa tarde", "boa noite", "tchau", "até"]),
    speech("k_bye", F, FORM, S, ("Bạn chia tay cô giáo. Ngày mai có tiết học. Hãy chào tạm biệt.", "You leave your teacher; there is class tomorrow. Say goodbye."), "Até amanhã!",
           ["Tchau, até amanhã", "Até amanhã, professora", "Tchau, professora, até amanhã", "Tchau, até amanhã, professora", "Tchau", "Até logo", "Tchau, professora", "Obrigado, até amanhã", "Obrigada, até amanhã", "Até mais"],
           concepts=[["até amanhã"] + GOODBYE], refused=["oi", "olá"]),
    speech("k_rep_licenca", F, FORM, R, None, "Com licença!"),
    speech("k_pass", F, FORM, S, ("Trên xe buýt đông người, bạn muốn đi qua. Hãy xin phép.", "On a full bus you want to get past. Ask politely."), "Com licença!",
           ["Com licença, por favor", "Licença", "Dá licença", "Me dá licença", "Com licença, senhor", "Com licença, senhora", "Desculpe, com licença", "Com licença, posso passar", "Posso passar, por favor"], concepts=[["licença", "posso passar", "deixa eu passar", "me deixa passar", "me deixar passar", "preciso passar", "queria passar"]]),
    speech("k_sorry", F, FORM, S, ("Bạn vô tình giẫm vào chân một người lạ. Hãy xin lỗi.", "You step on a stranger's foot. Apologise."), "Desculpe!",
           ["Desculpa", "Me desculpe", "Me desculpa", "Perdão", "Desculpe, senhor", "Desculpe, senhora", "Mil desculpas", "Desculpe, foi sem querer", "Ai, desculpe", "Desculpe-me", "Sinto muito"],
           concepts=[["desculpe", "desculpa", "desculpas", "perdão", "sinto muito", "sem querer", "foi mal", "perdoe"]]),
    speech("k_thanks", F, FORM, S, ("Người bán đưa bạn cốc cà phê. Hãy cảm ơn.", "The seller hands you your coffee. Say thank you."), "Obrigado!",
           ["Obrigada", "Muito obrigado", "Muito obrigada", "Obrigado, senhor", "Obrigada, senhora", "Obrigado, senhora", "Obrigada, senhor", "Obrigado, bom dia", "Obrigada, bom dia", "Valeu"], concepts=[THANKS], refused=["não obrigado", "não obrigada"]),
    speech("k_rep_repetir", F, FORM, R, None, "Pode repetir, por favor?"),
    speech("k_repeat", F, FORM, S, ("Bạn nghe không kịp. Hãy nhờ người ta nói lại.", "You did not catch it. Ask them to say it again."), "Pode repetir, por favor?",
           ["Pode repetir", "Você pode repetir", "Repete, por favor", "Repete para mim, por favor", "Você pode repetir, por favor", "Repita, por favor", "Como", "Como é", "O que você disse", "Não ouvi bem", "Por favor, repita", "Pode falar de novo, por favor", "Pode falar mais devagar, por favor", "Mais devagar, por favor", "O senhor pode repetir, por favor", "A senhora pode repetir, por favor"],
           concepts=[["dá para repetir", "dá pra repetir", "consegue repetir", "quer repetir", "pode repetir", "poderia repetir", "podia repetir", "repete", "repita", "de novo", "novamente", "outra vez", "mais uma vez", "mais devagar", "mais alto", "o que você disse", "o que disse", "não ouvi", "não consegui ouvir"]], refused=["não dá para repetir", "não quer repetir", "não pode repetir", "não repita", "não repete", "não precisa repetir"]),
    speech("k_understand", F, FORM, S, ("Có người nói quá nhanh. Hãy xin lỗi và nói bạn không hiểu.", "Somebody speaks too fast. Apologise and say you do not understand."), "Desculpe, não entendi.",
           ["Não entendo", "Desculpe, não entendo", "Não entendi", "Desculpe, eu não entendo", "Desculpe, eu não entendi", "Desculpa, não entendi", "Não estou entendendo", "Desculpe, não estou entendendo", "Desculpe, não compreendo"],
           concepts=[["não entendo", "não entendi", "não estou entendendo", "não tô entendendo", "não compreendo", "não compreendi", "não consigo entender", "não consegui entender", "não percebo", "não percebi", "não deu para entender", "não dá para entender"]]),
    # unit l
    speech("l_rep_name", SI, SELF, R, None, "Meu nome é Minh."),
    speech("l_name", SI, SELF, I, ("Bạn là Minh. Hãy nói tên của bạn.", "You are Minh. Say your name."), "Meu nome é Minh.", ["Me chamo Minh", "Eu me chamo Minh", "Eu sou o Minh", "Eu sou a Minh", "Sou o Minh", "Eu sou Minh", "Sou Minh", "O meu nome é Minh", "Chamo-me Minh", "É Minh"], [("Tên", "Name", "Minh")],
           concepts=[["me chamo", "nome é", "eu sou", "sou o", "sou a", "chamo-me"], ["Minh"]]),
    speech("l_from", SI, SELF, I, ("Hãy nói bạn đến từ nước nào.", "Say which country you are from."), "Eu sou do Vietnã.", ["Sou do Vietnã", "Eu sou vietnamita", "Sou vietnamita", "Eu venho do Vietnã", "Venho do Vietnã", "Do Vietnã", "Eu sou do Vietname", "Meu país é o Vietnã"] + VIETNAM, [("Nước", "Country", "Việt Nam")],
           concepts=FROM, refused=FROM_NO),
    speech("l_rep_live", SI, SELF, R, None, "Moro em São Paulo."),
    speech("l_live", SI, SELF, I, ("Hãy nói bạn đang sống ở thành phố nào.", "Say which city you live in."), "Eu moro em Curitiba.", ["Moro em Curitiba", "Eu vivo em Curitiba", "Vivo em Curitiba", "Estou morando em Curitiba", "Em Curitiba"], [("Thành phố", "City", "Curitiba")],
           concepts=[["moro", "vivo", "morando"], ["Curitiba"]]),
    speech("l_age", SI, SELF, I, ("Hãy nói tuổi của bạn.", "Say your age."), "Eu tenho vinte e cinco anos.", ["Tenho vinte e cinco anos", "Vinte e cinco anos", "Tenho vinte e cinco", "Vinte e cinco"], [("Tuổi", "Age", "25")], concepts=[["tenho", "estou com", "idade é", "fiz", "completei"], ["vinte e cinco", "vinte cinco"]], refused=["filhos", "vinte e cinco reais"]),
    speech("l_speak", SI, SELF, I, ("Hãy nói bạn nói được những tiếng nào.", "Say which languages you speak."), "Eu falo vietnamita e português.", ["Falo vietnamita e português", "Eu falo português e vietnamita", "Falo português e vietnamita", "Eu falo vietnamita e um pouco de português", "Falo vietnamita e um pouco de português", "Vietnamita e português"],
           [("Tiếng", "Languages", "Việt, Bồ Đào Nha")], concepts=[["falo", "sei falar", "consigo falar", "estou falando"], ["vietnamita"], ["português"]]),
    speech("l_work", SI, SELF, I, ("Hãy nói bạn làm việc ở đâu.", "Say where you work."), "Eu trabalho num restaurante.", ["Eu trabalho em um restaurante", "Trabalho num restaurante", "Trabalho em um restaurante", "Eu trabalho em restaurante", "Trabalho em restaurante", "Num restaurante", "Em um restaurante", "Estou trabalhando num restaurante", "Sou garçom num restaurante"],
           [("Nơi làm việc", "Workplace", "nhà hàng")], concepts=[["trabalho", "trabalhando", "sou garçom", "sou garçonete", "sou cozinheiro", "sou cozinheira"], ["restaurante"]]),
    speech("l_rep_like", SI, SELF, R, None, "Eu gosto de café."),
    speech("l_like", SI, SELF, "semantic_prompt", ("Hãy nói bạn thích nhảy múa.", "Say that you like dancing."), "Eu gosto de dançar.", ["Gosto de dançar", "Eu gosto muito de dançar", "Gosto muito de dançar", "Eu adoro dançar", "Adoro dançar", "Eu gosto de dança", "Eu amo dançar"], emoji="💃",
           concepts=[["gosto", "adoro", "amo", "curto"], ["dançar", "dança"]]),
    # unit m
    speech("m_rep_dez", IG, GIVE, R, None, "Custa dez reais."),
    speech("m_price", IG, GIVE, I, ("Khách hỏi giá cái bánh. Hãy trả lời.", "A customer asks the price of the cake. Answer."), "Custa oito reais.", ["Oito reais", "São oito reais", "O bolo custa oito reais", "É oito reais", "O bolo é oito reais", "Ele custa oito reais", "Oito", "São oito", "Custa oito", "Ele custa oito", "É oito"], [("Giá", "Price", "R$ 8,00")], concepts=[["oito reais"]], refused=["e oito reais"] + wrong_cents("oito")),
    speech("m_children", IG, GIVE, I, ("Hãy nói bạn có mấy con.", "Say how many children you have."), "Eu tenho dois filhos.", ["Tenho dois filhos", "Dois filhos", "Dois", "Tenho dois"], [("Con", "Children", "2")], concepts=[["dois filhos", "duas filhas", "duas crianças", "dois meninos", "duas meninas", "um casal", "um casal de filhos", "um filho e uma filha", "uma filha e um filho", "um menino e uma menina", "uma menina e um menino"]], refused=others_have("dois", "duas")),
    speech("m_kilo", IG, GIVE, S, ("Ở quầy thịt, hãy nói bạn muốn mua nửa cân thịt.", "At the meat counter, ask for half a kilo of meat."), "Quero meio quilo de carne.",
           ["Eu quero meio quilo de carne", "Meio quilo de carne, por favor", "Quero meio quilo de carne, por favor", "Eu gostaria de meio quilo de carne", "Queria meio quilo de carne", "Me dá meio quilo de carne, por favor", "Meio quilo de carne"], concepts=[["meio quilo", "quinhentos gramas", "quinhentas gramas", "500 gramas", "500 g"], ["carne", "bife"]], refused=["quilo e meio", "um quilo"]),
    speech("m_rep_meia", IG, GIVE, R, None, "São duas e meia."),
    speech("m_time", IG, GIVE, I, ("Có người hỏi giờ. Hãy nói giờ.", "Somebody asks the time. Say it."), "São oito horas.", ["São oito", "Oito", "Oito horas", "São oito em ponto", "Agora são oito horas", "São oito horas agora", "São oito da manhã", "São oito da noite", "São oito horas da manhã", "São oito horas da noite"], [("Giờ", "Time", "8:00")], "🕗", **clock("oito", "vinte")),
    speech("m_bus", IG, GIVE, I, ("Người đi cùng hỏi bạn xe buýt chạy lúc mấy giờ. Hãy trả lời.", "A friend asks when the bus leaves. Answer."), "O ônibus sai às sete e meia.", ["Às sete e meia", "Sai às sete e meia", "Ele sai às sete e meia", "O ônibus sai às sete e trinta", "Às sete e trinta", "Sete e meia", "O autocarro sai às sete e meia", "Sai às sete e trinta"],
           [("Xe buýt", "Bus", "7 giờ rưỡi")], concepts=[["às sete e meia", "às sete e trinta", "sai sete e meia", "sai sete e trinta", "às dezenove e meia", "às dezenove e trinta"]], refused=["chega"]),
    speech("m_day", IG, GIVE, I, ("Hãy nói hôm nay là thứ mấy.", "Say what day it is today."), "Hoje é segunda-feira.", ["Segunda-feira", "É segunda-feira", "Hoje é segunda", "Segunda", "É segunda", "Hoje é uma segunda-feira"], [("Hôm nay", "Today", "thứ Hai")], concepts=[["segunda", "segunda-feira"]], refused=["amanhã", "ontem", "segunda vez"]),
    # unit n
    speech("n_rep_grande", DE, DESC, R, None, "A casa é grande."),
    speech("n_house", DE, DESC, P, ("Hãy nói ngôi nhà trong hình to và đẹp.", "Say that the house in the picture is big and beautiful."), "A casa é grande e bonita.", ["É uma casa grande e bonita", "A casa é bonita e grande", "Esta casa é grande e bonita", "Essa casa é grande e bonita", "A casa é grande e linda", "Uma casa grande e bonita", "Ela é grande e bonita"], emoji="🏠",
           concepts=[["grande", "enorme"], ["bonita", "linda", "bela"]]),
    speech("n_cat", DE, DESC, P, ("Hãy nói con mèo trong hình màu trắng và nhỏ.", "Say that the cat in the picture is white and small."), "O gato é branco e pequeno.", ["O gato é pequeno e branco", "É um gato branco e pequeno", "Este gato é branco e pequeno", "O gato branco é pequeno", "É um gato pequeno e branco", "Ele é branco e pequeno", "Ela é branca e pequena", "A gata é branca e pequena"], emoji="🐈",
           concepts=[["branco", "branca", "branquinho"], ["pequeno", "pequena", "pequenininho", "pequenininha", "pequenino", "gatinho", "gatinha"]], refused=["cachorro", "cão"]),
    speech("n_car", DE, DESC, P, ("Hãy nói chiếc ô tô trong hình màu đỏ.", "Say that the car in the picture is red."), "O carro é vermelho.", ["É um carro vermelho", "Este carro é vermelho", "Esse carro é vermelho", "O carro está vermelho", "É vermelho", "Um carro vermelho", "Ele é vermelho"], emoji="🚗", concepts=[["vermelho", "cor vermelha"]]),
    speech("n_mother", DE, DESC, I, ("Hãy tả mẹ của bạn: cao, dễ mến.", "Describe your mother: tall, friendly."), "Minha mãe é alta e simpática.", ["A minha mãe é alta e simpática", "Minha mãe é simpática e alta", "Ela é alta e simpática"], [("Mẹ", "Mother", "cao, dễ mến")],
           concepts=[["mãe", "mamãe", "ela é"], ["alta"], ["simpática", "legal", "gentil", "amável", "agradável", "carinhosa", "boazinha", "boa", "querida"]]),
    speech("n_rep_quartos", DE, DESC, R, None, "O apartamento tem dois quartos."),
    speech("n_flat", DE, DESC, I, ("Hãy tả căn hộ của bạn: hai phòng ngủ và một nhà bếp.", "Describe your flat: two bedrooms and a kitchen."), "Meu apartamento tem dois quartos e uma cozinha.", ["O apartamento tem dois quartos e uma cozinha", "O meu apartamento tem dois quartos e uma cozinha", "Tem dois quartos e uma cozinha", "Tem dois quartos e cozinha", "Moro num apartamento com dois quartos e uma cozinha"],
           [("Căn hộ", "Flat", "2 phòng ngủ, 1 nhà bếp")], concepts=[["dois quartos"], ["cozinha"]]),
    speech("n_room", DE, DESC, S, ("Bạn vừa xem phòng khách sạn. Hãy nói phòng sạch nhưng rất nhỏ.", "You have just seen the hotel room. Say it is clean but very small."), "O quarto é limpo, mas é muito pequeno.",
           ["O quarto está limpo, mas é muito pequeno", "O quarto é limpo, mas muito pequeno", "É limpo, mas é muito pequeno", "É limpo, mas muito pequeno", "Está limpo, mas é muito pequeno", "O quarto é muito pequeno, mas está limpo", "O quarto é muito pequeno, mas é limpo", "É limpo, mas é muito pequeno", "Está limpo, mas é muito pequeno", "O quarto está limpo, mas muito pequeno"],
           concepts=[["limpo", "limpinho"], ["mas", "só que", "porém", "e"], ["muito pequeno", "pequeno demais", "bem pequeno", "bastante pequeno", "pequenininho"]]),
]
put("speech", [r for r, _ in ROWS])
put("listening", [c for _, c in ROWS])
print(len(ROWS), "speech items with their model clips")
