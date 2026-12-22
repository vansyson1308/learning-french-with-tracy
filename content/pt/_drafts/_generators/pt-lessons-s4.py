"""pt-vi section 4 lessons (speaking, with the items of pt-speech-s4.py). DSL: pt_lesson_lib.py.
usage: python3 -I pt-lessons-s4.py <repo root>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_lesson_lib import finish, lesson  # noqa: E402

# ---- unit k: set phrases
lesson("uk-l0", "ola ate-logo bem-vindo tu te professor professora pessoa colega vizinho", """
SP k_rep_ola
SP k_greet | greetings.basic
s Bạn chào thầy giáo khi ra về. | Até logo, professor! | Bem-vindo, professor!; Olá, professor!; Muito prazer, professor!
f [Bem-vindo] ao Brasil! | Chào mừng anh đến Brazil! | Bem-vinda, Bom, Olá
f Eu [te] ligo amanhã. | Ngày mai tôi gọi cho bạn. | tu, você, seu
SP k_bye | greetings.basic
w O vizinho tem dois gatos. | Người hàng xóm có hai con mèo. | uma é
y Meu colega é de Goiás. | Đồng nghiệp của tôi là người Goiás. | (O/) (meu) colega (de trabalho/) (é/vem) de Goiás; (A/) (minha) colega (de trabalho/) (é/vem) de Goiás; (O/) meu colega (de trabalho/) é goiano; (A/) minha colega (de trabalho/) é goiana
""")
lesson("uk-l1", "com-licenca perder esquecer lembrar levar trazer usar relogio entregar", """
SP k_rep_licenca
SP k_pass
SP k_sorry
s Bạn muốn xin phép vào phòng. | Com licença, posso entrar? | Obrigado, posso entrar?; De nada, posso entrar?; Até logo, posso entrar?
f Não [esqueça] o passaporte. | Đừng quên hộ chiếu. | lembre, leve, traga
f Você [traz] a sobremesa? | Bạn mang món tráng miệng đến chứ? | vende, perde, usa
w Eu levo as crianças à escola. | Tôi đưa bọn trẻ đến trường. | trago na | (Eu/) levo à escola as crianças
y Eu uso um relógio. | Tôi đeo một chiếc đồng hồ. | (Eu/) (uso/estou usando/tô usando/estou com/tô com) (um/) relógio
""")
lesson("uk-l2", "perguntar responder significar explicar mostrar chamar nao-entendo nao-sei mais-devagar pode-repetir", """
SP k_thanks | greetings.basic
SP k_rep_repetir
SP k_repeat
SP k_understand
s Có người hỏi đường nhưng bạn không biết. | Desculpe, não sei. | Desculpe, não faz mal.; Obrigado, pode repetir.; Tudo bem, até logo.
s Người ta nói quá nhanh. Bạn muốn họ nói chậm lại. | Mais devagar, por favor. | Mais uma vez, até logo.; Mais café, por favor.; Mais ou menos, obrigado.
f O que [significa] esta palavra? | Từ này nghĩa là gì? | pergunta, responde, mostra
w Ela mostra o caminho. | Cô ấy chỉ đường. | pergunta uma
""")
lesson("uk-l3", "como-se-diz lingua ensinar conversar sentar entrar por-que o-que bem", """
f Como se [diz] isso em português? | Cái này tiếng Bồ Đào Nha nói thế nào? | escuta, trabalha, lembra
f [Por que] você estuda português? | Tại sao bạn học tiếng Bồ Đào Nha? | O que, Onde, Como
f [O que] você faz? | Bạn làm nghề gì? | Por que, Onde, Quem
w Ele fala três línguas. | Anh ấy nói ba thứ tiếng. | palavras fale
w Nós conversamos no almoço. | Chúng tôi trò chuyện lúc ăn trưa. | sentamos na
y Ele ensina português. | Anh ấy dạy tiếng Bồ Đào Nha. | Ele (ensina/está ensinando/tá ensinando) (o/) português; Ele (dá/está dando) (aula/aulas) de português; Ele é professor de português
s Bạn mời khách vào nhà. | Entre, por favor. | Saia, por favor.; Espere, por favor.; Feche, por favor.
y Você fala bem. | Bạn nói giỏi. | (Você/O senhor/A senhora) (fala/está falando) (muito/) bem; Fala muito bem!
""")
# ---- unit l: about me
lesson("ul-l0", "me-chamo meu-nome-e como-voce-se-chama de-onde-voce-e eu-sou voce-e vietna brasil portugal pais estrangeiro", """
SP l_rep_name
SP l_name
SP l_from
s Bạn muốn biết tên một người bạn mới. | Como você se chama? | De onde você é?; Onde você mora?; Quantos anos você tem?
s Bạn muốn biết một người từ đâu đến. | De onde você é? | Como você se chama?; O que você faz?; Onde você trabalha?
f Eu [me] chamo Hoa. | Tôi tên là Hoa. | te, meu, se
w O Vietnã fica na Ásia. | Việt Nam nằm ở châu Á. | está em
c brazil-portugal
y O Brasil é um país grande. | Brazil là một đất nước lớn. | O Brasil é um (grande país/país muito grande/país enorme)
""")
lesson("ul-l1", "tenho-vinte-anos vietnamita brasileiro portugues apartamento bairro predio casado solteiro sozinho", """
SP l_rep_live
SP l_live
SP l_age
f Eu [tenho] vinte anos. | Tôi hai mươi tuổi. | sou, estou, faço
f A comida [vietnamita] é ótima. | Món ăn Việt Nam rất tuyệt. | brasileira, portuguesa, vietnamitas
f Ele [mora] sozinho. | Anh ấy sống một mình. | moro, moram, moramos
w O prédio tem dez andares. | Tòa nhà có mười tầng. | está doze
y Meu bairro tem uma escola. | Khu phố của tôi có một trường học. | No meu bairro tem uma escola.; No meu bairro há uma escola.; Tem uma escola no meu bairro.
""")
lesson("ul-l2", "trabalho empresa medico medica advogado engenheiro enfermeira cozinheiro jogar tocar violao", """
SP l_speak
SP l_work
SP l_rep_like
f Meu pai [toca] violão. | Bố tôi chơi đàn ghi-ta. | joga, brinca, corre
f As meninas [jogam] bola. | Các bé gái chơi bóng. | tocam, falam, bebem
w Meu vizinho é advogado. | Hàng xóm của tôi là luật sư. | uma está
y Ele é engenheiro. | Anh ấy là kỹ sư. | Ele é um engenheiro.
y A médica fala devagar. | Cô bác sĩ nói chậm. | A (médica/doutora) (fala/está falando) (devagar/lentamente/com calma)
""")
lesson("ul-l3", "adorar preferir nadar correr dancar cantar visitar viajar saudade amar amor", """
SP l_like
s Bạn thích trà hơn cà phê. | Eu prefiro chá. | Eu prefiro café.; Eu não bebo chá.; Eu faço chá.
f Eu [amo] minha família. | Tôi yêu gia đình mình. | gosto, saudade, amor
f Tenho [saudade] da minha família. | Tôi nhớ gia đình. | amor, sono, ajuda
w Nós viajamos nas férias. | Chúng tôi đi du lịch vào kỳ nghỉ. | visitamos no
y Eu nado no mar. | Tôi bơi ở biển.
f Ela [canta] no carnaval. | Cô ấy hát trong lễ hội carnaval. | canto, cantam, cantar
""")
# ---- unit m: numbers and facts
lesson("um-l0", "numero quanto meio metade quilo duzia legume cenoura cebola", """
SP m_children
SP m_kilo
f Quero uma [dúzia] de ovos. | Tôi muốn một tá trứng. | metade, meia, quilo
f Quero [meio] quilo de carne. | Tôi muốn nửa cân thịt. | meia, metade, médio
w Eu como só a metade. | Tôi chỉ ăn một nửa. | meio o | (Eu/) como só (a/) metade; (Eu/) só como (a/) metade; (Eu/) como (a/) metade só
y Qual é o número da casa? | Số nhà là bao nhiêu? | Qual (é/) o número da (sua/tua/) casa?; Qual é o número (desta/dessa) casa?; Que número é a (sua/) casa?; O número da (sua/) casa é qual?; A casa é (que/qual) número?
x @cenoura | Đây là bánh hành tây.; Cái bánh không có cà rốt.; Tôi muốn mua cà rốt.
""")
lesson("um-l1", "custar quanto-custa dinheiro preco barato pagar troco cartao conta desconto", """
SP m_rep_dez
SP m_price
s Bạn ăn xong và muốn trả tiền. | A conta, por favor. | O cardápio, por favor.; O troco, por favor.; O desconto, por favor.
s Bạn muốn trả bằng thẻ. | Posso pagar com cartão? | Posso pagar com dinheiro?; Posso comprar um cartão?; Quanto custa o cartão?
f Quanto [custa] este vestido? | Cái váy này giá bao nhiêu? | custam, custo, paga
w Estou sem dinheiro hoje. | Hôm nay tôi không có tiền. | com tenho
y Este mercado é barato. | Đồ ở chợ này rẻ. | (Este/Esse/O) mercado (é/está) (muito/) barato; (Esta/Essa/A) feira (é/está) (muito/) barata; As coisas (deste/desse/neste/nesse) mercado são baratas; As coisas (desta/dessa/nesta/nessa) feira são baratas; (Neste/Nesse) mercado (as coisas são baratas/os produtos são baratos/tudo é barato/é tudo barato); (Nesta/Nessa) feira (as coisas são baratas/os produtos são baratos/tudo é barato/é tudo barato); (Os produtos/Os preços) (deste/desse/neste) mercado são baratos; (Os produtos/Os preços) (desta/dessa/nesta) feira são baratos; Tudo (neste/nesse) mercado é barato; Tudo (nesta/nessa) feira é barato; Tudo é barato (neste mercado/nesta feira); As coisas são (bem/muito/) baratas (neste mercado/nesta feira); (Os produtos/Os preços) são (bem/muito/) baratos (neste mercado/nesta feira); Os preços (deste mercado/desta feira) são baixos; Este mercado tem preços baixos
""")
lesson("um-l2", "chegar sair voltar ultimo proximo passado quase filme jogo", """
SP m_rep_meia
SP m_time
SP m_bus
f O trem [chega] às dez. | Tàu đến lúc mười giờ. | volta, sai, começa
f O [último] ônibus sai às onze. | Chuyến xe buýt cuối chạy lúc mười một giờ. | próximo, última, primeiro
w Ela volta às seis. | Cô ấy về lúc sáu giờ. | sai são
y São quase nove horas. | Gần chín giờ rồi. | (Já/Agora/) são quase nove (horas/); Quase nove (horas/); (Já/) está (perto das/quase nas) nove (horas/); (Já/) vai dar nove (horas/); Já são quase nove (horas/)
f Eu cheguei no mês [passado]. | Tôi đến vào tháng trước. | próximo, passada, último
""")
lesson("um-l3", "futebol bola esporte televisao sorte medo sono carnaval brincar", """
SP m_day
f Estou com [sono]. | Tôi buồn ngủ. | sorte, bola, jogo
f Tenho [medo] de cachorro. | Tôi sợ chó. | sorte, sono, bola
s Bạn của bạn sắp đi thi. | Boa sorte na prova! | Boa noite na prova!; Bom apetite!; Parabéns pela prova!
w Ele joga futebol no domingo. | Anh ấy đá bóng vào Chủ nhật. | brinca na
y O carnaval é em fevereiro. | Lễ hội carnaval vào tháng Hai. | (O carnaval/Carnaval/A festa de carnaval/A festa do carnaval/O festival de carnaval) (é/acontece/cai) em fevereiro; (O/) carnaval é sempre em fevereiro; (O/) carnaval (ocorre/acontece/cai/é) (em/no mês de) fevereiro; (Em/No mês de) fevereiro (é/acontece/ocorre/cai) o carnaval; Em fevereiro (é carnaval/tem carnaval/é a festa de carnaval/é a festa do carnaval)
v @brincar | chạy mèo | Cậu bé chơi với chó
""")
# ---- unit n: describing
lesson("un-l0", "alto baixo gordo magro jovem velho bonito feio lindo simpatico gentil inteligente", """
SP n_mother
f Meu irmão é [alto]. | Anh trai tôi cao. | alta, altos, baixo
f A casa é [velha]. | Ngôi nhà này cũ rồi. | velho, nova, velhas
w Você é muito gentil. | Bạn rất tử tế. | está feio
y Sua filha é inteligente. | Con gái bạn thông minh. | (A/) (sua/tua) filha é (muito/) (inteligente/esperta)
x @magro | Con chó này béo.; Con mèo này gầy.; Con chó này già.
""")
lesson("un-l1", "grande pequeno novo cor branco preto vermelho azul verde amarelo cinza marrom", """
SP n_rep_grande
SP n_car
SP n_cat
f Que [cor] você prefere? | Bạn thích màu nào hơn? | nova, casa, azul
f Quero uma camisa [branca]. | Tôi muốn một cái áo sơ mi trắng. | branco, preta, brancas
w O gato preto é meu. | Con mèo đen là của tôi. | minha está
y Esta árvore é verde. | Cái cây này màu xanh lá. | (Esta/Essa/A) árvore (é/está) (verde/toda verde)
""")
lesson("un-l2", "cozinha sala banheiro escada elevador jardim parede chao andar armario sofa cama geladeira", """
SP n_house
SP n_rep_quartos
SP n_flat
s Bạn cần đi vệ sinh. | Onde fica o banheiro? | Onde fica a cozinha?; Onde fica a sala?; Onde fica o jardim?
f Ela mora no quinto [andar]. | Cô ấy sống ở tầng năm. | escada, chão, elevador
f O mapa está na [parede]. | Bản đồ ở trên tường. | chão, sofá, armário
w Nós sentamos no sofá. | Chúng tôi ngồi trên ghế sofa. | na sala
y O elevador não funciona. | Thang máy không hoạt động. | O elevador não (funciona/está funcionando/tá funcionando); O elevador está (quebrado/parado/avariado/estragado/com defeito/com problema); O elevador parou de funcionar
""")
lesson("un-l3", "limpo sujo cheio vazio claro escuro curto comprido melhor pior laranja rosa", """
SP n_room
f O chão está [sujo]. | Sàn nhà đang bẩn. | suja, limpo, cheio
f O ônibus está [cheio]. | Xe buýt đông khách. | vazio, cheia, limpo
f Este é o [melhor] restaurante. | Đây là nhà hàng tốt nhất. | bom, pior, ótimo
w Ela tem cabelo comprido. | Cô ấy có mái tóc dài. | curto é
y A geladeira está vazia. | Tủ lạnh trống không. | A geladeira está (vazia/completamente vazia/totalmente vazia/toda vazia); Não (tem/há) nada na geladeira; Na geladeira não (tem/há) nada; O frigorífico está vazio.
x @claro | Tôi thích màu tối hơn.; Tôi thích áo sáng màu hơn.; Tôi không thích màu sáng.
""")
finish("s4")
