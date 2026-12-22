"""pt-vi reception content of section 3: readings and listening clips (original Brazilian Portuguese).
Writes the readings and listening layers of content/pt/_drafts (pt_layers.put).
usage: python3 -I pt-reception-s3.py <repo root>"""
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_layers import AN, DI, FW, INFO, NUM, clip, gl, put, reading  # noqa: E402

NOTICE, MSG, TEXT = ["reading.notices_info"], ["reading.short_messages"], ["reading.short_texts"]
READINGS = [
    reading("ug_festa", "message", "Mensagem da Carla", ["Oi, Lan!", "Sábado é meu aniversário. Tem uma festa na minha casa às oito da noite. Você vem?", "Até logo! Carla"], MSG,
            [gl("festa", "bữa tiệc", "party"), gl("Você vem", "bạn đến chứ", "are you coming")], 3),
    reading("ug_atraso", "message", "Mensagem do Bruno", ["Oi, Mai. O ônibus está atrasado. Eu chego às sete e meia, tá?", "Espere na entrada do cinema, por favor.", "Bruno"], MSG,
            [gl("tá", "nhé (thân mật)", "OK (informal)"), gl("entrada", "lối vào", "entrance")], 3),
    reading("ug_placas", "notice", "Placas no museu", ["Entrada pela rua São João", "Saída", "Não toque nos quadros", "Banheiros: segundo andar"], NOTICE,
            [gl("Não toque", "không chạm vào", "do not touch"), gl("quadros", "tranh", "paintings"), gl("andar", "tầng", "floor")], 4),
    reading("ug_horario", "notice", "Horário da padaria", ["Padaria Bom Dia", "Segunda a sexta: 6h às 20h", "Sábado: 7h às 14h", "Domingo e feriados: fechado"], NOTICE,
            [gl("Padaria", "tiệm bánh", "bakery"), gl("feriados", "ngày lễ", "public holidays"), gl("fechado", "đóng cửa", "closed")], 4),
    reading("ug_curso", "notice", "Curso de português", ["Curso de português para estrangeiros", "Começa em 3 de março e termina em 30 de junho.", "Aulas: terça e quinta, às 19h", "Preço: R$ 90 por mês"], NOTICE,
            [gl("estrangeiros", "người nước ngoài", "foreigners"), gl("Preço", "giá", "price")], 5),
    reading("uj_dia", "narrative", "Um dia da Beatriz", ["Beatriz acorda às seis todos os dias. De manhã ela toma café com pão e vai de metrô para o trabalho. À tarde ela sempre estuda inglês. À noite ela lê um pouco e dorme às onze."], TEXT,
            [gl("toma café", "ăn sáng, uống cà phê", "has breakfast"), gl("um pouco", "một chút", "a little")], 5),
    reading("uj_familia", "description", "A família da Ana", ["Ana mora com os pais e dois irmãos em Belo Horizonte. O pai limpa a casa no sábado e a mãe lava a roupa. No domingo todos descansam. Nas férias eles visitam os avós, que ainda moram no campo."], TEXT,
            [gl("roupa", "quần áo", "clothes"), gl("visitam", "đến thăm", "visit"), gl("no campo", "ở nông thôn", "in the countryside")], 5),
    reading("uj_tempo", "description", "O tempo no Brasil", ["No Brasil o verão é de dezembro a março. Faz calor e chove muito à tarde. O inverno começa em junho. No sul faz frio e às vezes tem neve. No norte faz calor o ano todo."], TEXT,
            [gl("Faz calor", "trời nóng", "it is hot"), gl("faz frio", "trời lạnh", "it is cold"), gl("sul", "miền nam", "south"), gl("norte", "miền bắc", "north")], 5),
    reading("uj_ilha", "narrative", "Viagem para a ilha", ["Em julho Paulo e Júlia viajam para uma ilha. Eles vão de barco e o mar está calmo. A ilha tem uma montanha, um rio pequeno e muitas árvores. De manhã eles nadam e depois andam na floresta."], TEXT,
            [gl("calmo", "lặng, yên", "calm"), gl("nadam", "bơi", "swim"), gl("andam", "đi bộ", "walk")], 5),
]
CLIPS = [clip(f"uf_{k}", "word_phrase", [(v, t)], [FW]) for k, v, t in (
    ("manha", "A", "de manhã"), ("noite", "B", "à noite"), ("palavra", "A", "uma palavra"), ("repita", "B", "Repita, por favor."), ("escute", "A", "Escute!"), ("olhe", "B", "Olhe o mapa."), ("tarde", "A", "à tarde"),
    ("amanha", "B", "amanhã de manhã"), ("hoje", "A", "Hoje eu não tenho tempo."), ("ontem", "B", "Ontem eu vi um filme."), ("momento", "A", "Um momento, por favor."), ("primeiro", "B", "o primeiro andar"), ("segundo", "A", "a segunda vez"), ("terceiro", "B", "o terceiro dia"))]
CLIPS += [
    clip("uh_onibus", "announcement", [("A", "Atenção: o ônibus para Campinas sai às dez horas.")], [AN, INFO, NUM], 2),
    clip("uh_atraso", "announcement", [("B", "O trem do Rio está atrasado. Ele chega em vinte minutos.")], [AN, INFO, NUM], 2),
    clip("uh_ponto", "factual", [("A", "O ônibus número trinta e dois passa no ponto às seis e meia.")], [INFO, NUM], 2),
    clip("uh_loja", "announcement", [("B", "A loja fecha em dez minutos. Por favor, pague no caixa.")], [AN, INFO], 2),
    clip("uh_oferta", "announcement", [("A", "Hoje o quilo da banana custa quatro reais e o quilo da laranja custa seis reais.")], [AN, INFO, NUM], 4),
    clip("uh_mala", "factual", [("B", "Esta mala é leve. A outra é muito pesada.")], [INFO], 2),
    clip("uh_pagina", "instruction", [("A", "Abram o livro na página quinze e leiam o texto.")], [AN, NUM], 2),
    clip("uh_caderno", "instruction", [("B", "Escreva a resposta no caderno, por favor.")], [AN], 2),
    clip("uh_prova", "announcement", [("B", "A prova é na sexta-feira, às nove da manhã.")], [AN, INFO, NUM], 2),
    clip("uh_exercicio", "instruction", [("A", "Escute a pergunta e repita a frase.")], [AN], 2),
    clip("ui_oi", "dialogue", [("A", "Oi, Mai! Tudo bem?"), ("B", "Tudo bem, e você?"), ("A", "Estou cansado hoje.")], [DI], 2),
    clip("ui_triste", "dialogue", [("B", "Por que você está triste?"), ("A", "Meu cachorro está doente.")], [DI], 2),
    clip("ui_cafe", "dialogue", [("B", "Boa tarde! Um café e um pão de queijo, por favor."), ("A", "Claro. São doze reais.")], [DI, NUM], 3),
    clip("ui_mesa", "dialogue", [("A", "Tem uma mesa para dois?"), ("B", "Claro que sim. Perto da janela, está bem?"), ("A", "Está bem, obrigado.")], [DI], 3),
    clip("ui_praia", "dialogue", [("A", "Vamos à praia amanhã?"), ("B", "Amanhã não. Está chovendo muito."), ("A", "Então vamos ao cinema.")], [DI], 3),
    clip("ui_frio", "dialogue", [("B", "Está frio em Curitiba?"), ("A", "Sim, muito frio. Leve um casaco.")], [DI], 2),
    clip("ui_horas", "dialogue", [("B", "Desculpe, que horas são?"), ("A", "São três e meia.")], [DI, NUM], 1),
    clip("ui_senhor", "dialogue", [("B", "Bom dia. O senhor tem uma reserva?"), ("A", "Tenho, sim. Meu nome é Paulo Lima.")], [DI], 2),
    clip("uj_beatriz", "factual", [("B", "Eu acordo cedo todos os dias, mas no domingo durmo até as nove.")], [INFO, NUM], 2),
    clip("uj_sabado", "factual", [("A", "No sábado eu lavo o carro e limpo a cozinha. Depois descanso.")], [INFO], 3),
    clip("uj_tempo", "announcement", [("B", "Hoje tem sol de manhã. À tarde chove e o vento é forte.")], [AN, INFO], 3),
    clip("uj_ferias", "factual", [("A", "Nas férias de julho nós vamos para uma ilha. O mar lá é lindo.")], [INFO], 3),
]
put("readings", READINGS)
put("listening", CLIPS)
print(len(READINGS), "readings", len(CLIPS), "clips")
