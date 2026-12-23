"""pt-vi section 6 lessons (conversations of pt-scenarios-s6.py). DSL: pt_lesson_lib.py. A lesson titled "Hội thoại" warms up
the words and lines the learner needs, then holds the conversation.
usage: python3 -I pt-lessons-s6.py <repo root>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_lesson_lib import finish, lesson  # noqa: E402

# ---- unit s: first conversations
lesson("us-l0", "muito-prazer conhecer tem vamos ne", """
s Người mới quen nói "Eu sou a Lan". Bạn đáp lại. | Muito prazer, eu sou o Minh. | Muito obrigado, eu sou o Minh.; Boa sorte, eu sou o Minh.; Até logo, eu sou o Minh.
LC us_moca | Carla là ai? | đồng nghiệp hoặc bạn học của anh (em) trai người nói | chị gái của người nói; hàng xóm mới; cô giáo
f Eu [conheço] seu irmão. | Tôi quen anh trai của bạn. | conhece, sei, conhecer
f Está quente hoje, [né]? | Hôm nay nóng nhỉ? | sim, já, só
w Tem um banco nesta rua. | Trên phố này có một ngân hàng. | é uma
y Vamos, o ônibus chegou! | Đi thôi, xe buýt đến rồi! | (Vamos/Vamos lá/Vamos embora/Vamos logo/Vambora/Bora/Anda), (o/nosso/o nosso) ônibus (chegou/já chegou/já veio/veio/está aqui/está chegando/já está chegando/está vindo/está a chegar)!; (Vamos/Vamos lá/Vamos embora/Bora), (já/) chegou o ônibus!; Vamos, lá vem o ônibus!
""")
lesson("us-l1", "casar saude ficar compra roupa", """
s Bạn hỏi thăm sức khỏe một ông cụ hàng xóm. | Como vai o senhor? | Como se chama o senhor?; Quantos anos tem o senhor?; De onde é o senhor?
LC us_vizinho | Người hàng xóm mới sắp làm gì vào tháng Năm? | kết hôn | chuyển nhà; đi du lịch; nghỉ việc
f Eles [casam] em junho. | Họ kết hôn vào tháng Sáu. | casa, caso, moram
f O hotel [fica] na praia. | Khách sạn nằm ở bãi biển. | ficam, vai, tem
w A fruta é boa para a saúde. | Trái cây tốt cho sức khỏe. | ruim compra
y Preciso de roupa de frio. | Tôi cần quần áo ấm. | Preciso de (roupa/roupas) (de/para o/pro) frio; Preciso de (roupa quente/roupas quentes/uma roupa quente/umas roupas quentes/roupa de inverno/roupas de inverno); Preciso de (agasalho/um agasalho/agasalhos); Estou precisando de (roupa de frio/roupas de frio/roupa quente/roupas quentes/agasalho/um agasalho)
""")
lesson("us-l2", "bolsa mochila oculos", """
f Como você se [chama]? | Bạn tên là gì? | chamo, nome, chamas
s Bạn được hỏi "De onde você é?". | Eu sou do Vietnã. | Eu tenho vinte anos.; Meu nome é Minh.; Eu moro sozinho.
w Eu uso óculos para ler. | Tôi đeo kính để đọc. | por leio | Para ler eu uso óculos.
y Porque eu trabalho no Brasil. | Vì tôi làm việc ở Brazil. | (Porque/Por que/Pois/É porque/É que/Já que) (eu/) trabalho (aqui/) no Brasil
IX aula
""")
lesson("us-l3", "quero biscoito xicara lanche", """
f Eu moro no [segundo] andar. | Tôi sống ở tầng hai. | dois, segunda, dezembro
s Bà hàng xóm mời bạn uống cà phê. Bạn nhận lời. | Quero, sim, obrigado! | Não, obrigado!; De nada!; Sinto muito!
w Eu moro com minha família. | Tôi sống với gia đình. | meu na
v @lanche | bàn mua | (Cô ấy/) mang đồ ăn đến trường
IX vizinha
""")
# ---- unit t: bakery and shop
lesson("ut-l0", "padaria o-de-sempre sanduiche macarrao bom-apetite sacola refeicao", """
LC ut_padaria | Khách mua gì? | một cà phê và hai cái bánh mì | hai cà phê và một bánh mì; một trà và hai bánh mì; một cà phê và hai bánh ngọt
s Ngày nào bạn cũng mua cùng một thứ ở tiệm bánh. | O de sempre, por favor. | A conta, por favor.; Mais devagar, por favor.; O cardápio, por favor.
s Mọi người bắt đầu ăn. | Bom apetite! | Boa sorte!; Boa viagem!; Bem-vindo!
f Você quer uma [sacola]? | Bạn có cần túi đựng đồ không? | padaria, refeição, sala
w Eu tomo café na padaria. | Tôi ăn sáng ở tiệm bánh. | bebe no
y Eu quero dois pães. | Tôi muốn hai cái bánh mì. | (Dois/2) (pães/pãezinhos), por favor; (Me dá/Me vê/Me dê) (dois/2) (pães/pãezinhos)(, por favor/); (Eu/) (quero/queria) (dois/2) pãezinhos
""")
lesson("ut-l1", "feijoada limao abacaxi sal oleo faca garfo colher", """
f Quero uma [feijoada], por favor. | Cho tôi một phần feijoada. | faca, garfo, colher
f Um suco de [limão], por favor. | Cho tôi một cốc nước chanh ạ. | sal, óleo, garfo
s Trên bàn thiếu một cái dĩa. | Falta um garfo na mesa. | Falta um copo na mesa.; Falta uma faca na mesa.; Tem um garfo na mesa.
w Falta sal na sopa. | Súp thiếu muối. | óleo no
y A conta, por favor. | Tính tiền giúp tôi. | (Você/) (pode/poderia) (me/) (trazer/dar) a conta(, por favor/)?; (Me/) (traz/traga) a conta(, por favor/); Me (dá/dê/vê) a conta(, por favor/); (Traz-me/Traga-me) a conta(, por favor/); (Pode/Poderia) fechar a conta(, por favor/)?; (Fecha/Feche) a conta(, por favor/); (Fecha/Feche/Pode fechar) a conta (pra/para) mim(, por favor/); (Eu/) (quero/queria/gostaria de) pagar (a conta/)(, por favor/); (Eu/) (quero/queria) a conta(, por favor/); (Eu/) gostaria da conta(, por favor/); A conta(, se faz favor/)
IX restaurante
""")
lesson("ut-l2", "comprar camisa camiseta saia vestido calca casaco sapato tenis tamanho experimentar", """
LC ut_camisa | Khách muốn thử gì? | áo sơ mi | quần dài; giày; váy
LC ut_camisa | Khách mặc cỡ bao nhiêu? | 42 | 32; 40; 52
s Bạn muốn mặc thử một cái áo sơ mi. | Posso experimentar a camisa? | Posso pagar a camisa?; Posso vender a camisa?; Onde fica a camisa?
f Qual é o seu [tamanho]? | Bạn mặc cỡ nào? | sapato, casaco, vestido
f Estes [sapatos] são confortáveis. | Đôi giày này thoải mái. | camisas, sapato, saias
w Esta calça é comprida demais. | Cái quần này dài quá. | comprido este
y Quero uma camiseta branca. | Tôi muốn một cái áo phông trắng. | (Eu/) (quero/queria/gostaria de/vou querer/quero comprar/queria comprar/gostaria de comprar) uma (camiseta/t-shirt) branca; (Me vê/Me dá/Me traz) uma camiseta branca(, por favor/)
""")
lesson("ut-l3", "vender mercado feira supermercado acougue meia sandalia chapeu guarda-chuva", """
f A [feira] é na quarta-feira. | Chợ phiên họp vào thứ Tư. | meia, sandália, terça
f O [açougue] fica ao lado do mercado. | Cửa hàng thịt ở cạnh chợ. | guarda-chuva, chapéu, feira
s Bạn muốn biết giá. | Quanto custa? | Quantos anos?; Onde fica?; Que horas são?
w Quero um quilo de tomate. | Tôi muốn một cân cà chua. | uma tomada
y Eles vendem sapatos. | Họ bán giày. | (Eles/Elas) (vendem/estão vendendo/tão vendendo) (sapatos/sapato/calçados)
IX feira
""")
# ---- unit u: finding the way
lesson("uu-l0", "virar seguir siga-em-frente a-direita a-esquerda esquina avenida praca parar", """
LC uu_praca | Khách sạn ở đâu? | bên trái, ở quảng trường | bên phải, ở quảng trường; ở cuối đại lộ, bên phải; đối diện bến xe
f [Vire] à direita na esquina. | Rẽ phải ở góc phố. | Siga, Pare, Volte
f O ônibus [para] na praça. | Xe buýt dừng ở quảng trường. | parar, vira, segue {parar}
s Có người hỏi đường. Bạn bảo cứ đi thẳng. | Siga em frente. | Vire à esquerda.; Pare aqui.; Volte amanhã.
w O banheiro fica à direita. | Nhà vệ sinh ở bên phải. | esquerda está
y Vire à esquerda. | Rẽ trái. | (Você vira/Vire/Vira/Dobre/Dobra/Entre/Entra/Quebre) (à/para a/pra) esquerda; (Pegue/Pega/Vire) a esquerda; (Pegue/Pega/Vá) à esquerda; Vá (para a/pra) esquerda
""")
lesson("uu-l1", "farmacia a-pe andar-verb", """
s Bạn cần mua thuốc nhưng không biết đường. | Tem uma farmácia aqui perto? | Tem uma padaria aqui perto?; Quanto custa a farmácia?; A farmácia abre às dez?
f Eu vou ao trabalho [a pé]. | Tôi đi bộ đi làm. | em pé, no pé, de carro
y É longe? | Có xa không? | (É/Fica/Está/Tá) (muito/) (longe/distante) (daqui/)?; (Lá/Isso) é longe?; É longe, (lá/isso)?
w Eu ando muito no centro. | Tôi đi bộ nhiều ở trung tâm. | anda na
IX farmacia_onde
""")
lesson("uu-l2", "vir pegar", """
LC uu_passagem | Khách mua vé gì? | vé khứ hồi | vé một chiều; hai vé; vé tháng
LC uu_passagem | Vé giá bao nhiêu? | 40 real | 14 real; 4 real; 90 real
LC uu_proximo | Chuyến xe tiếp theo đi Santos chạy lúc mấy giờ? | 9 giờ 15 | 9 giờ 50; 9 giờ; 10 giờ 15 | listening.short_info
f Eu [pego] o metrô às sete. | Tôi đi tàu điện ngầm lúc bảy giờ. | pega, venho, paro
f Ela [vem] de ônibus. | Cô ấy đến bằng xe buýt. | vêm, venho, vir
w Quero uma passagem de ida e volta. | Tôi muốn một vé khứ hồi. | um vem
y A que horas sai o próximo ônibus? | Xe buýt tiếp theo chạy lúc mấy giờ? | (A que horas/Que horas/Quando) (sai/parte/passa/é/vai sair) o próximo ônibus?; (A que horas/Que horas/Quando) o próximo ônibus (sai/parte/passa/vai sair)?; O próximo ônibus (sai/parte/passa/é) (a que horas/que horas/quando)?
""")
lesson("uu-l3", "cabeca estou-com-dor-de-cabeca dor doer remedio febre gripe tosse garganta receita", """
f Minha garganta [dói] muito. | Cổ họng tôi rất đau. | dor, doem, doer
f Minha filha está com [febre]. | Con gái tôi bị sốt. | remédio, receita, cabeça
s Dược sĩ hỏi bạn có bị sốt không. Bạn không bị. | Não, não tenho febre. | Sim, estou com febre.; Não, não tenho remédio.; Não, estou com tosse e febre.
w Tome o remédio depois do almoço. | Hãy uống thuốc sau bữa trưa. | compre antes | Tome depois do almoço o remédio
y Estou com dor de cabeça. | Tôi bị đau đầu. | (Eu/) (estou com/tenho/sinto/estou sentindo) (uma dor/muita dor/dor/dores) de cabeça; (Eu/) estou com dor na cabeça; (A/) minha cabeça (dói/está doendo); (Dói/Está doendo) (a/) minha cabeça; (Dói-me/Me dói) a cabeça; (Eu/) estou com a cabeça doendo
IX farmacia_remedio
""")
# ---- unit v: meetings and plans
lesson("uv-l0", "", """
LC uv_jogo | Hai người hẹn đi xem trận đấu vào ngày nào? | thứ Bảy | Chủ nhật; thứ Sáu; thứ Hai
LC uv_jogo | Hẹn lúc mấy giờ? | 5 giờ | 4 giờ; 15 giờ; 7 giờ
s Bạn muốn rủ bạn đi xem phim. | Vamos ao cinema no sábado? | Você é do cinema no sábado?; Vamos ao médico no sábado?; O cinema é grande no sábado?
f A reunião é [às] três. | Cuộc họp lúc ba giờ. | os, no, da
f Você está livre [no] sábado? | Thứ Bảy bạn rảnh không? | na, às, a
w Vamos jantar na sexta-feira? | Thứ Sáu mình đi ăn tối nhé? | no jantamos
y No domingo eu trabalho. | Chủ nhật tôi đi làm. | (No domingo/Domingo/Aos domingos/Nos domingos/Todo domingo) (eu/) (trabalho/vou trabalhar); (Eu/) (trabalho/vou trabalhar) (no domingo/domingo/aos domingos/nos domingos/todo domingo); (Eu/) vou (para o/pro/ao) trabalho no domingo; No domingo (eu/) vou (para o/pro/ao) trabalho
m reuniao consulta jogo filme festa
""")
lesson("uv-l1", "", """
f Sim, [estou] livre. | Có, tôi rảnh. | sou, tenho, vou
s Bạn thích đi xem phim hơn đi biển. | Prefiro o cinema. | Prefiro a praia.; Não gosto de cinema.; O cinema fica na praia.
s Bạn đề nghị hẹn lúc bảy giờ tối. | Pode ser às sete da noite? | Pode ser às sete da manhã?; Pode ser em sete dias?; São sete da noite?
w Vamos ao cinema às sete. | Chúng mình đi xem phim lúc bảy giờ nhé. | na são | Vamos às sete ao cinema.
y Até sábado! | Hẹn gặp lại thứ Bảy! | (Tchau,/Então/Então,/) até (o/) sábado!; (A gente se vê/Nos vemos/Te vejo/Vejo você/Vejo-te/Vemo-nos) (no/) sábado!
m livre sabado hoje ate-amanha a-que-horas
IX sabado
""")
lesson("uv-l2", "boca nariz orelha dedo braco perna pe dente barriga costas", """
LC uv_consulta | Người đàn ông muốn khám khi nào? | ngày mai | hôm nay; thứ Bảy; tuần sau
LC uv_consulta | Lịch khám lúc mấy giờ? | 4 giờ chiều | 4 giờ sáng; 5 giờ chiều; 3 giờ chiều
s Bạn gọi phòng khám để đặt lịch. | Eu gostaria de uma consulta, por favor. | Eu gostaria de um café, por favor.; Eu gosto da consulta.; A consulta, quanto tempo?
f Estou com dor de [dente]. | Tôi bị đau răng. | boca, braço, pé
f Meu braço [dói]. | Cánh tay tôi đau. | dor, doem, doer
w Estou com dor nas costas. | Tôi bị đau lưng. | no costa
y Abra a boca, por favor. | Xin há miệng ra. | (Por favor,/) (abra/abre) (bem/) a boca; (Abra/Abre) (bem/) a boca, por favor; (Você/O senhor/A senhora/) (pode/poderia) abrir a boca(, por favor/)?; Abra a sua boca, por favor; Abre a boca (pra/para) mim(, por favor/)
""")
lesson("uv-l3", "alo", """
s Bạn nhấc điện thoại lên. | Alô, quem fala? | Tchau, quem fala?; Oi, onde fica?; Alô, quanto custa?
s Bạn gọi điện và nói tên mình là Lan. | Bom dia, aqui é a Lan. | Bom dia, aqui fica a Lan.; Bom dia, onde é a Lan?; Tchau, Lan.
f Hoje eu [estou] doente. | Hôm nay tôi bị ốm. | sou, tenho, vou
w Hoje não posso trabalhar. | Hôm nay tôi không đi làm được. | trabalho pode
y Estou com febre. | Tôi bị sốt. | Tenho febre.; Eu tenho febre.
IX trabalho_doente
""")
finish("s6")
