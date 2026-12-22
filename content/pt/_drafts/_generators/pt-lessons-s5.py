"""pt-vi section 5 lessons (writing, with the tasks of pt-writing-s5.py). DSL: pt_lesson_lib.py.
usage: python3 -I pt-lessons-s5.py <repo root>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_lesson_lib import finish, lesson  # noqa: E402

# ---- unit o: about yourself
lesson("uo-l0", "idade sobrenome celular certo errado igual diferente", """
w Meu nome é Lan. | Tên tôi là Lan. | sou chama
WR o_name
y Meu sobrenome é Nguyen. | Họ của tôi là Nguyễn. | Meu apelido é Nguyen.; (O/) meu (nome de família/último nome) é Nguyen
f Qual é a [idade] dela? | Cô ấy bao nhiêu tuổi? | nome, sobrenome, ano
WR o_age
f A resposta está [certa]. | Câu trả lời này đúng. | certo, errada, igual
y Eu tenho trinta e um anos. | Tôi ba mươi mốt tuổi. | Tenho 31 anos.; Eu tenho 31 anos.
""")
lesson("uo-l1", "endereco aluguel chuveiro fogao toalha sabonete luz lixo importante", """
WR o_home
f Escreva seu [endereço] aqui. | Hãy viết địa chỉ của bạn vào đây. | aluguel, lixo, bairro
f O [aluguel] é muito caro. | Tiền thuê nhà rất đắt. | endereço, sabonete, chuveiro
w Falta uma toalha no quarto. | Trong phòng thiếu một cái khăn tắm. | sabonete um | Falta no quarto uma toalha
y O sabonete está no banheiro. | Xà phòng ở trong phòng tắm. | O (sabonete/sabão) (está/fica) no banheiro; (Tem/Há) (sabonete/sabão) no banheiro
s Bạn nói vòi sen bị hỏng. | O chuveiro não funciona. | O chuveiro está quente.; O fogão não funciona.; O chuveiro é novo.
""")
lesson("uo-l2", "cuidar parecer famoso especial forte mudar vestir tirar", """
WR o_family
f Minha avó [cuida] das crianças. | Bà tôi chăm sóc bọn trẻ. | cuido, tira, veste
f Você [parece] cansado. | Trông bạn mệt. | pareço, cuida, muda
w Hoje é um dia especial. | Hôm nay là một ngày đặc biệt. | uma está
y Eu mudo de casa em maio. | Tháng Năm tôi sẽ chuyển nhà. | (Eu/) (vou me mudar/me mudo/vou mudar/mudo/mudo-me) (de casa/) em maio; Em maio (eu/) (vou me mudar/me mudo/vou mudar/mudo) (de casa/)
y Ele é um cantor famoso. | Anh ấy là ca sĩ nổi tiếng. | Ele é cantor famoso.; Ele é um famoso cantor.; Ele é cantor famoso.
""")
lesson("uo-l3", "interessante dificil facil perigoso legal acontecer muita-gente tao bastante", """
WR o_all
f O que [aconteceu]? | Chuyện gì đã xảy ra? | acontecem, aconteci, acontecer
f O Rio é [tão] bonito! | Rio đẹp quá! | mal, só, também
w Tem muita gente na praia. | Trên bãi biển có nhiều người. | muito nas
y Este livro é muito interessante. | Quyển sách này thú vị lắm. | (O/Este/Esse) livro (é/está) (muito interessante/bem interessante/bastante interessante/super interessante/superinteressante/interessante demais/tão interessante/muito legal/interessantíssimo)
y A prova é muito fácil. | Bài kiểm tra dễ lắm. | (A/Esta/Essa) prova (é/está/foi/estava) (muito fácil/bem fácil/fácil demais/bastante fácil/super fácil/facílima); (O/Este/Esse) (teste/exame) (é/está/foi/estava) (muito fácil/bem fácil/fácil demais/facílimo)
n tao: bastante dificil facil
x @perigoso | Phố này buổi sáng nguy hiểm.; Phố này ban đêm an toàn.; Phố này ban đêm tối lắm.
""")
# ---- unit p: simple sentences
lesson("up-l0", "e mal depressa devagar assim quando como receber guardar", """
WR p_who
f [Quando] você chega? | Khi nào bạn đến? | Como, Assim, Quem
f [Como] você vai ao trabalho? | Bạn đi làm bằng gì? | Quando, Mal, Assim
w Ela anda depressa. | Cô ấy đi nhanh. | devagar é
y Ele come devagar. | Anh ấy ăn chậm.
f Ela [recebe] muitas mensagens. | Cô ấy nhận được nhiều tin nhắn. | recebo, guarda, recebem
y Eu quero pão e queijo. | Tôi muốn bánh mì và phô mai. | (Eu/) quero (um/) pão com queijo; (Me dá/Me vê) (um/) pão (e/com) queijo
""")
lesson("up-l1", "mas porque ou se talvez so apenas que colocar procurar", """
WR p_not
f A casa é pequena, [mas] é bonita. | Ngôi nhà nhỏ nhưng đẹp. | porque, ou, se
f Estou cansado [porque] trabalho muito. | Tôi mệt vì tôi làm việc nhiều. | mas, ou, que
f Você quer chá [ou] café? | Bạn muốn trà hay cà phê? | mas, se, porque
WR p_ask
w Acho que ela está em casa. | Tôi nghĩ là cô ấy ở nhà. | se na
y Tenho só dez reais. | Tôi chỉ có mười real. | (Eu/) só (tenho/estou com) dez reais; (Eu/) tenho (só/somente/apenas) dez reais; (Eu/) tenho dez reais (só/apenas/somente); (Eu/) estou (só/apenas) com dez reais
""")
lesson("up-l2", "tambem mais menos demais gostoso doce salgado fresco bom ruim otimo", """
WR p_like
f Eu [também] gosto de música. | Tôi cũng thích âm nhạc. | mais, menos, demais
f A sopa está [salgada]. | Súp bị mặn. | salgado, doce, fresca
f Quero [mais] arroz. | Tôi muốn thêm cơm. | mas, menos, demais
w O feijão está gostoso. | Món đậu này ngon. | gostosa são
y O jantar está ótimo! | Bữa tối tuyệt vời! | O jantar (está/é/foi/estava) (ótimo/excelente/maravilhoso/uma delícia/delicioso/muito bom/incrível/fantástico/perfeito)!; (Que/Um/) jantar (gostoso/bom/ótimo/maravilhoso/excelente/delicioso/incrível/fantástico/perfeito)!; (Um/) ótimo jantar!
y Você trabalha demais! | Bạn làm việc quá nhiều! | Você está trabalhando demais!; Você trabalha (demasiado/em excesso/muito)!; (O senhor/A senhora) trabalha (demais/demasiado)!; Vocês trabalham demais!
""")
lesson("up-l3", "juntos ocupado pronto funcionar lhe mais-ou-menos dentro fora", """
WR p_scene
f O almoço está [pronto]. | Bữa trưa đã xong. | pronta, ocupado, juntos
f O elevador não [funciona] hoje. | Hôm nay thang máy không chạy. | funcionam, funciono, fica
w Vamos juntos à festa? | Chúng mình cùng đi dự tiệc nhé? | junto na | Vamos à festa juntos?; Juntos vamos à festa?
s Bạn bận, không nói chuyện được. | Desculpe, estou ocupado. | Desculpe, estou pronto.; Desculpe, estou livre.; Desculpe, estou feliz.
y A chave está dentro da bolsa. | Chìa khóa ở trong túi xách. | (A/Minha/A minha) chave está (na/dentro da/na minha/dentro da minha) bolsa; (As/Minhas/As minhas) chaves estão (na/dentro da/na minha/dentro da minha) bolsa
f Eu [lhe] envio o endereço hoje, senhor. | Hôm nay tôi gửi địa chỉ cho ông ạ. | ele, seu, o
""")
# ---- unit q: messages
lesson("uq-l0", "ligar enviar convidar presente parque praia igreja", """
WR q_party
s Bạn kết thúc tin nhắn cho bạn thân. | Um abraço, Lan | Com licença, Lan; Pois não, Lan; De nada, Lan
f Eu [ligo] para você à noite. | Tối tôi gọi cho bạn. | liga, ligar, envio
f Ela [convida] os amigos. | Cô ấy mời bạn bè. | liga, envia, convido
w O presente é para minha mãe. | Món quà này dành cho mẹ tôi. | por meu
y Eu envio a foto hoje. | Hôm nay tôi sẽ gửi tấm ảnh. | (Eu/) (envio/mando/vou enviar/vou mandar) (a/uma) foto hoje; Hoje (eu/) (envio/mando/vou enviar/vou mandar) (a/uma) foto
""")
lesson("uq-l1", "livre sabado ate-amanha lugar teatro museu centro onde", """
WR q_meet
f Você está [livre] no sábado? | Thứ Bảy bạn rảnh không? | pronto, livres, lugar
f [Onde] a gente se encontra? | Chúng mình gặp nhau ở đâu? | Quando, Como, Quem
s Bạn hẹn mai gặp lại Pedro. | Até amanhã, Pedro! | Até sábado, Pedro!; Bem-vindo, Pedro!; Bom apetite, Pedro!
w O teatro fica no centro. | Nhà hát ở trung tâm. | na está
y O museu fecha às cinco. | Bảo tàng đóng cửa lúc năm giờ. | O museu (fecha/encerra) às cinco (horas/) (da tarde/); O museu fecha às (17h/17 horas/dezessete horas/5h)
""")
lesson("uq-l2", "chefe reuniao escritorio consulta reservar eu-gostaria-de motorista", """
WR q_polite
f A [reunião] é às três. | Cuộc họp lúc ba giờ. | chefe, escritório, motorista
f O escritório [é] no quinto andar. | Văn phòng ở tầng năm. | tem, são, estou
s Trong nhà hàng, bạn gọi trà một cách lịch sự. | Eu gostaria de um chá, por favor. | Eu gosto de um chá, por favor.; Me dá chá!; Eu reservo um chá, por favor.
w Quero reservar um quarto. | Tôi muốn đặt một phòng. | uma reservo
y O chefe chega às nove. | Sếp thường đến lúc chín giờ. | (O/A/O meu/A minha/Meu/Minha) (chefe) (chega/vem) às nove (horas/) (da manhã/); (O/A/O meu/A minha/Meu/Minha) chefe (sempre/normalmente/geralmente) chega às nove (horas/); (O/A/O meu/A minha/Meu/Minha) chefe costuma (chegar/vir) às nove (horas/); (Normalmente/Geralmente) (o/a/o meu/a minha/meu/minha) chefe chega às nove (horas/); Às nove (horas/) (o/a) chefe chega
""")
lesson("uq-l3", "site senha biblioteca correio hospital banco passar", """
WR q_late
f Qual é a [senha] da internet? | Mật khẩu mạng là gì? | site, correio, senhas
f O horário está no [site]. | Giờ mở cửa có trên trang web. | senha, sites, banco
w O ônibus passa aqui. | Xe buýt đi qua đây. | na passo
y O banco abre às dez. | Ngân hàng mở cửa lúc mười giờ. | O banco abre às (dez/10) (horas/) (da manhã/); O banco abre às 10h
y Ela trabalha no hospital. | Cô ấy làm việc ở bệnh viện. | Ela trabalha num hospital.
""")
# ---- unit r: forms
lesson("ur-l0", "formulario preencher e-mail assinar funcionario cliente", """
WR r_course
f [Preencha] o formulário, por favor. | Xin điền tờ khai. | Assine, Envie, Preencho
f [Assine] aqui, por favor. | Xin ký vào đây. | Preencha, Escute, Assino
w Escreva seu e-mail aqui. | Hãy viết e-mail của bạn vào đây. | sua escrevo
s Tờ khai hỏi "Sobrenome". Bạn viết gì? | Nguyen | 25 anos; Vietnã; Rua das Flores
y Preencha seu nome aqui. | Hãy điền tên bạn vào đây. | (Por favor,/) (preencha/escreva/coloque/ponha/bote/insira/digite/preenche/escreve/coloca/põe/bota) (o/) (seu/teu) nome aqui; (Preencha/Escreva/Coloque/Ponha/Escreve/Coloca) aqui (o/) seu nome; (Preencha/Preenche) aqui com (o/) seu nome; (Preencha/Preenche) com (o/) seu nome aqui; Aqui, (preencha/escreva/coloque) (o/) seu nome
""")
lesson("ur-l1", "ida-e-volta gratis subir descer aqui ali ai recibo", """
WR r_hotel
f A entrada é [grátis]. | Vào cửa miễn phí. | barato, recibo, aberto
w Suba a escada. | Hãy đi lên cầu thang. | desça o
y Quero o recibo, por favor. | Cho tôi xin biên nhận. | O recibo, por favor; Um recibo, por favor; Meu recibo, por favor; O comprovante, por favor; A nota fiscal, por favor; A nota, por favor; (Eu/) preciso (de um/do) recibo(, por favor/)
s Bạn hỏi người đối diện đang cầm gì. | O que você tem aí? | O que eu tenho aqui?; O que ele tem lá?; O que tem ali?
y Eu desço no próximo ponto. | Tôi xuống ở trạm tới. | (Eu/) (desço/vou descer/saio/vou sair/salto/vou saltar) (no próximo ponto/na próxima parada/na próxima estação/na próxima paragem/na próxima); (Eu/) (desço/saio) (no ponto seguinte/na parada seguinte/na paragem seguinte/na estação seguinte)
x @ida-e-volta | Tôi muốn một vé một chiều.; Tôi muốn hai vé khứ hồi.; Tôi muốn đổi vé khứ hồi.
""")
lesson("ur-l2", "em-cima embaixo atras ao-lado em-frente perto longe lado", """
WR r_note
f O livro está em [cima] da mesa. | Quyển sách ở trên bàn. | dentro, frente, lado
f O gato está [embaixo] da cama. | Con mèo ở dưới giường. | em cima, atrás, longe
f O jardim fica [atrás] da casa. | Khu vườn ở phía sau nhà. | em frente, dentro, ao lado
w Minha casa fica longe daqui. | Nhà tôi xa đây. | perto meu
y A escola fica perto. | Trường học ở gần. | A escola (fica/é/está) (perto/aqui perto/perto daqui/bem perto/por perto/próxima/próxima daqui/pertinho/pertinho daqui); A escola fica próximo
y A padaria fica ao lado do cinema. | Tiệm bánh ở cạnh rạp chiếu phim. | A padaria (fica/é/está) (ao lado do/do lado do/junto ao/junto do) cinema
""")
lesson("ur-l3", "aceitar garcom vendedor fabrica jornal corpo rosto cabelo olho", """
WR r_clinic
f A loja [aceita] cartão. | Cửa hàng nhận thẻ. | aceito, assina, paga
f Ela tem [olhos] castanhos. | Cô ấy có đôi mắt nâu. | cabelo, rosto, olho
w Meu avô lê o jornal. | Ông tôi đọc báo. | leio uma
y Estou com dor no corpo. | Tôi bị đau nhức người. | (Eu/) (estou com/tenho/sinto/estou sentindo) (dor/dores) no corpo (todo/); (Eu/) estou com (o/meu/o meu) corpo (doendo/dolorido); (Eu/) tenho o corpo dolorido; (O/) meu corpo (todo/inteiro/) (dói/está doendo/está dolorido/tá doendo); (Dói/Está doendo) (o/) meu corpo (todo/); (Dói-me/Me dói) o corpo (todo/); Estou todo dolorido; Estou toda dolorida
y Seu cabelo está bonito. | Tóc bạn đẹp. | O seu cabelo é bonito.; (Você tem/Tu tens/Tens/Tu tem/Tem) (um/o/) cabelo (bonito/lindo); Você tem cabelos (bonitos/lindos); (Os/) (seus/teus) cabelos (são/estão) (bonitos/lindos); Que cabelo (bonito/lindo)!
s Bạn gọi người phục vụ trong nhà hàng. | Garçom, por favor! | Vendedor, por favor!; Cliente, por favor!; Jornal, por favor!
""")
finish("s5")
