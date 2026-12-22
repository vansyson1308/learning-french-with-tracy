"""pt-vi section 1 lessons (units 1-5: first words, greetings, food, family, getting around). DSL: pt_lesson_lib.py.
usage: python3 -I pt-lessons-s1.py <repo root>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_lesson_lib import finish, lesson  # noqa: E402

# ---- unit 1: first words
lesson("u0-l0", "homem mulher menino menina eu", """
f Eu e a [menina]. | Tôi và cô bé. | mulher, homem, menino
w O homem e a mulher. | Người đàn ông và người phụ nữ. | um menina
y o menino | cậu bé (kèm mạo từ) | um menino; (o/um) garoto
h a mulher | o homem; o menino; a menina
v a menina e o menino | cô bé và cậu bé | người phụ | cậu bé và cô bé
""")
lesson("u0-l1", "maca pao agua leite comer beber", """
c gender-endings
a pao agua leite
f A menina [bebe] água. | Cô bé uống nước. | come, é, tem
f O menino [come] uma maçã. | Cậu bé ăn một quả táo. | bebe, está, fala
w A mulher come pão. | Người phụ nữ ăn bánh mì. | bebe água
y O homem bebe leite. | Người đàn ông uống sữa.
x @maca | Quả táo này ngon.; Bánh mì này màu đỏ.; Cô bé ăn táo.
""")
lesson("u0-l2", "voce rapaz moca crianca bebe vizinha", """
f [Você] come pão? | Bạn có ăn bánh mì không? | Eu, O menino, A maçã
w Você bebe leite? | Bạn có uống sữa không? | come eu
f A [criança] bebe água. | Đứa trẻ uống nước. | maçã, leite, pão
x @bebe | Em bé uống sữa.; Em bé ăn nhiều.; Cô gái ngủ nhiều.
w A moça e o rapaz bebem água. | Cô gái và chàng trai uống nước. | comem uma
y Eu bebo leite. | Tôi uống sữa.
v @vizinha | ăn trai | (Bà/) hàng xóm làm bánh (ngọt/)
""")
lesson("u0-l3", "senhor senhora ingles grupo nacionalidade", """
x @senhora | Bà có nói tiếng Việt không ạ?; Ông có nói tiếng Anh không ạ?; Bà có uống nước không ạ?
f A senhora fala [inglês]? | Bà có nói tiếng Anh không ạ? | leite, grupo, maçã
w Eu falo inglês. | Tôi nói tiếng Anh. | bebo fala
f Nosso [grupo] fala inglês. | Nhóm chúng tôi nói tiếng Anh. | água, pão, menino
s Bạn hỏi quốc tịch của một người. | Qual é a sua nacionalidade? | Qual é a sua maçã?; Você bebe água?; O senhor come pão?
y A criança come uma maçã. | Đứa trẻ đang ăn một quả táo.
m crianca bebe rapaz moca vizinha
""")
# ---- unit 2: greetings
lesson("u1-l0", "oi tchau bom-dia boa-tarde boa-noite", """
s Tám giờ sáng, bạn gặp bà hàng xóm. | Bom dia, senhora! | Boa noite, senhora!; Boa tarde, senhora!; Tchau, senhora!
s Ba giờ chiều, bạn vào một cửa hàng. | Boa tarde! | Bom dia!; Boa noite!; Tchau!
f [Oi], Carla! Tudo bem? | Chào Carla! Khỏe không? | Tchau, Boa, Não
w Boa noite, senhor. | Chào buổi tối, thưa ông. | bom dia
y Bom dia! | Chào buổi sáng!
f Boa [noite], até amanhã. | Chúc ngủ ngon, mai gặp nhé. | dia, bom, tchau
""")
lesson("u1-l1", "obrigado obrigada de-nada por-favor sim nao", """
c politeness
s Bạn là nữ. Bạn cảm ơn người bán hàng. | Obrigada! | Obrigado!; Por favor!; Sim!
s Người ta cảm ơn bạn. Bạn đáp lại. | De nada. | Por favor.; Desculpe.; Bom dia.
f Um pão, por [favor]. | Cho tôi một cái bánh mì ạ. | nada, noite, sim
w Não, obrigado. | Không, cảm ơn. (nam nói) | sim obrigada
w Sim, por favor. | Vâng, cho tôi xin ạ. | não nada | Por favor, sim
y Água, por favor. | Cho tôi xin nước ạ. | Um copo de água, por favor; Uma água, por favor; Eu quero água, por favor; Um pouco de água, por favor; (Quero/Queria) (beber/tomar) água, por favor; Um copo (de/com) água, por favor; Me passa a água, por favor; (Uma água/Água/Um copo de água), por gentileza; (Pode/Poderia) me (trazer/dar) (uma água/água/um copo de água)(, por favor/)
f Eu [não] falo inglês. | Tôi không nói tiếng Anh. | sim, de, oi
""")
lesson("u1-l2", "desculpe nao-faz-mal sinto-muito com-certeza pois-nao", """
s Bạn vô tình giẫm vào chân người khác. | Desculpe! | Obrigado!; De nada!; Boa noite!
s Người ta xin lỗi bạn. Bạn nói không sao. | Não faz mal. | Sinto muito.; Pois não?; Parabéns!
x @sinto-muito | Vâng, có bàn ạ.; Rất tiếc, hết bánh mì rồi ạ.; Cảm ơn, tôi không cần bàn.
f [Pois] não, senhora? | Dạ, bà cần gì ạ? | Com, Sinto, Boa
w Com certeza, senhor. | Vâng, chắc chắn rồi thưa ông. | não de | Senhor, com certeza
y Desculpe, senhora. | Xin lỗi bà ạ. | (Desculpe/Desculpa/Me desculpe/Me desculpa/Desculpe-me/Perdão/Sinto muito/Mil desculpas/Peço desculpa/Peço desculpas/Me perdoe/Perdoe-me), (minha/) senhora; Com licença, senhora; Senhora, (desculpe/desculpa/me desculpe/me desculpa/desculpe-me/perdão/sinto muito/me perdoe)
""")
lesson("u1-l3", "bom-fim-de-semana parabens", """
s Chiều thứ Sáu, bạn chào đồng nghiệp ra về. | Tchau e bom fim de semana! | Bom dia e obrigado!; Oi, tudo bem?; Desculpe, bom dia!
s Bạn của bạn có việc mới. | Parabéns! | Desculpe!; Sinto muito!; De nada!
w Muito obrigada, senhora. | Cảm ơn bà nhiều ạ. (nữ nói) | sim obrigado
f Obrigado pela [ajuda]. | Cảm ơn bạn đã giúp. | noite, maçã, senhora
y Tchau, bom fim de semana! | Tạm biệt, cuối tuần vui vẻ! | (Tchau/Até logo/Até mais/Adeus/Até a próxima) (e/) (/um/tenha um/tenham um) (bom/ótimo) (fim/final) de semana!; (Um/Tenha um/Tenham um/) (bom/ótimo) (fim/final) de semana, (tchau/até logo)!
m oi tchau sim nao de-nada
v @de-nada | cảm ơn | Hẹn gặp lại không có gì
""")
# ---- unit 3: food and drink
lesson("u2-l0", "cafe cha suco cerveja vinho bebida refrigerante copo garrafa sede acucar cafe-da-manha manteiga", """
f Eu bebo [café] sem açúcar. | Tôi uống cà phê không đường. | pão, garrafa, manteiga
y Um copo de água, por favor. | Cho tôi một cốc nước. | Um copo d'água, por favor; Quero um copo de água; Me dá um copo de água, por favor; Um copo com água; Um copo com água, por favor; Uma água, por favor
f As crianças estão com [sede]. | Bọn trẻ đang khát. | suco, copo, vinho
x @cafe-da-manha | Bữa sáng có bảy món.; Cà phê lúc bảy giờ.; Bữa tối lúc bảy giờ.
w @refrigerante | sim come
f Compro uma [garrafa] de vinho. | Tôi mua một chai rượu vang. | manteiga, xícara, sede
v @manteiga | uống sữa | Tôi ăn bánh mì bơ
""")
lesson("u2-l1", "arroz feijao carne frango peixe ovo queijo salada sopa batata tomate", """
c articles
f Eu como arroz e [feijão]. | Tôi ăn cơm với đậu. | café, vinho, copo
w Eu não como carne. | Tôi không ăn thịt. | bebo sim
w A salada tem tomate e cebola. | Món salad có cà chua và hành tây. | uma sopa
y Eu como um ovo. | Tôi đang ăn một quả trứng. {comer}
f Gosto de [batata] frita. | Tôi thích khoai tây chiên. | sopa, sal, queijo
""")
lesson("u2-l2", "fruta banana laranja-noun manga bolo chocolate sorvete sobremesa pizza pao-de-queijo fome comida", """
f Um suco de [laranja], por favor. | Cho tôi một cốc nước cam ạ. | arroz, bolo, pizza {laranja-noun}
f Estou com [fome]. | Tôi đói. | sede, sal, café
w Um sanduíche de queijo, por favor. | Cho tôi một bánh mì kẹp phô mai ạ. | carne uma | Um sanduíche de queijo; Sanduíche de queijo, por favor; Sanduíche de queijo
y Um sorvete de manga, por favor. | Cho tôi một cốc kem xoài. | Sorvete de manga, por favor; Eu quero sorvete de manga; Um copo de sorvete de manga, por favor; Uma taça de sorvete de manga, por favor; Um copinho de sorvete de manga, por favor; (Um sorvete/Sorvete/Um copinho de sorvete) sabor manga, por favor
x @sobremesa | Tôi muốn ăn trái cây trước.; Tráng miệng tôi muốn kem.; Tôi không ăn tráng miệng.
w Ela come fruta no lanche. | Cô ấy ăn trái cây vào bữa phụ. | bebe na
v @bolo | trứng cam | (Cái/) bánh sô cô la là của tôi
f A [comida] do hotel é boa. | Đồ ăn của khách sạn ngon. | banana, manga, água
n laranja-noun: banana manga fruta
y Eu como uma banana. | Tôi đang ăn một quả chuối.
""")
lesson("u2-l3", "almoco jantar jantar-verb almocar cardapio prato pedir tomar cortar preparar cozinhar", """
s Trong nhà hàng, bạn muốn xem thực đơn. | O cardápio, por favor. | A sopa, por favor.; O garfo, por favor.; A comida, por favor.
f Nós [pedimos] uma pizza grande. | Chúng tôi gọi một cái pizza lớn. | cortamos, bebemos, falamos
f Ele [prepara] o jantar. | Anh ấy chuẩn bị bữa tối. | bebe, pede, toma {jantar}
f [Corte] o pão, por favor. | Cắt bánh mì giúp tôi với. | Beba, Tome, Cozinhe
w Meu irmão cozinha bem. | Anh trai tôi nấu ăn ngon. | come minha
x Nós almoçamos ao meio-dia e jantamos às oito. | Chúng tôi ăn trưa lúc mười hai giờ và ăn tối lúc tám giờ. | Chúng tôi ăn sáng lúc tám giờ và ăn trưa lúc mười hai giờ.; Họ ăn trưa lúc mười hai giờ và ăn tối lúc tám giờ.; Chúng tôi ăn trưa lúc tám giờ và ăn tối lúc mười hai giờ. {jantar-verb}
y Eu tomo café sem açúcar. | Tôi uống cà phê không đường. | (Eu/) (tomo/bebo) (/o/meu/o meu) café sem açúcar
w O almoço custa vinte reais. | Bữa trưa giá hai mươi real. | jantar dez
""")
# ---- unit 4: family and animals
lesson("u3-l0", "pai mae filho filha pais-m familia marido esposa", """
f Minha [mãe] é professora. | Mẹ tôi là giáo viên. | pai, filho, marido
f Meu [pai] gosta de futebol. | Bố tôi thích bóng đá. | mãe, esposa, filha
w Minha família é grande. | Gia đình tôi đông người. | meu são
y Meu filho come pão. | Con trai tôi ăn bánh mì. {comer}
x @pais-m | Anh chị tôi sống ở Việt Nam.; Bố mẹ tôi sống ở Brazil.; Bố mẹ bạn sống ở Việt Nam.
n pais-m: pai mae familia
f [Minha] esposa é enfermeira. | Vợ tôi là y tá. | Meu, O, Você
""")
lesson("u3-l1", "irmao irma avo avo-m neto tio tia primo prima", """
c adjective-agreement
f Eu tenho duas [irmãs]. | Tôi có hai chị gái. | irmãos, tios, primos
f [Meu] tio tem um restaurante. | Chú tôi có một nhà hàng. | Minha, Uma, A
y Minha avó faz pão. | Bà tôi làm bánh mì. | Minha avó faz pães.
x O neto visita o avô. | Cháu trai đến thăm ông. | Cháu trai đến thăm bà.; Ông đến thăm cháu trai.; Con trai đến thăm bố. {avo-m}
w Meu irmão é mais velho. | Anh trai tôi lớn tuổi hơn. | minha irmã
w Minha tia mora no Rio. | Dì tôi sống ở Rio. | meu tio
l avo-m: tio neto primo
""")
lesson("u3-l2", "cachorro gato passaro cavalo vaca porco galinha galo pato coelho ovelha animal", """
f O [gato] dorme no sofá. | Con mèo ngủ trên ghế sofa. | pato, cavalo, cachorro
f A [vaca] dá leite. | Con bò cho sữa. | galinha, ovelha, coelho
w O cachorro corre no parque. | Con chó chạy trong công viên. | gato na
y O cavalo é um animal grande. | Ngựa là một con vật to. | (O/Um/) cavalo é um (animal/bicho) grande; (Os/) cavalos são (animais/bichos) grandes
x @coelho | Con thỏ uống nước.; Con vịt ăn cà rốt.; Con thỏ ngủ nhiều.
v @galo | vịt ngủ | Gà trống gáy sớm
w O pássaro canta de manhã. | Con chim hót vào buổi sáng. | noite um
""")
lesson("u3-l3", "namorado namorada", """
w Meu pai e minha mãe são brasileiros. | Bố tôi và mẹ tôi là người Brazil. | meus está
f Ele janta com a [namorada]. | Anh ấy ăn tối với bạn gái. | namorado, vaca, marido {jantar-verb}
f O [namorado] dela é gentil. | Bạn trai cô ấy tử tế. | namorada, galinha, irmã
y Eu tenho um cachorro e um gato. | Tôi có một con chó và một con mèo.
m pai mae avo-m avo neto
y Minha irmã tem um filho. | Chị gái tôi có một con trai.
x A filha da minha tia é minha prima. | Con gái của dì tôi là chị họ tôi. | Con gái của dì tôi là chị gái tôi.; Con trai của dì tôi là anh họ tôi.; Mẹ của dì tôi là bà tôi.
s Bạn giới thiệu chồng mình. | Este é meu marido. | Esta é minha esposa.; Este é meu filho.; Esta é minha mãe.
m cachorro gato vaca porco pato
""")
# ---- unit 5: getting around
lesson("u4-l0", "cidade rua caminho sinal metro onibus trem", """
f Eu vou de [ônibus]. | Tôi đi bằng xe buýt. | rua, cidade, sinal
f Eu moro nesta [rua]. | Tôi sống ở phố này. | trem, sinal, ônibus
w O trem sai às oito. | Tàu chạy lúc tám giờ. | na rua
x @sinal | Rẽ trái ở chỗ đèn giao thông.; Đi thẳng ở chỗ đèn giao thông.; Rẽ phải ở bến xe buýt.
y Eu vou de metrô. | Tôi đi bằng tàu điện ngầm. | (Eu/) (pego/tomo/uso) o metrô; (Eu/) (ando/viajo) de metrô; (Eu/) (estou/tô) indo de metrô
v @cidade | hai người
a trem cidade caminho
""")
lesson("u4-l1", "aviao aeroporto voo passagem passaporte mala viagem atraso", """
s Bạn muốn biết giá vé máy bay. | Quanto custa a passagem? | Onde fica a passagem?; Quanto custa a mala?; Onde fica o aeroporto?
f O [avião] sai às nove. | Máy bay cất cánh lúc chín giờ. | passaporte, atraso, sinal
f A [mala] está pesada. | Cái va li này nặng. | rua, passagem, cidade
w O aeroporto fica longe. | Sân bay ở xa. | voo na
x @atraso | Tàu chạy lúc mười giờ.; Tàu đến sớm mười phút.; Chuyến bay chậm mười phút.
y Eu tenho um passaporte. | Tôi có một quyển hộ chiếu. | Eu tenho passaporte.
v A viagem dura duas horas. | Chuyến đi mất hai tiếng | ngày máy | Chuyến đi hai tiếng
""")
lesson("u4-l2", "hotel reserva recepcao guia turista mapa", """
c contractions
f A chave está [na] recepção. | Chìa khóa ở quầy lễ tân. | no, em, do
f O hotel fica [no] centro. | Khách sạn ở trung tâm. | na, da, em
w Tenho uma reserva para hoje. | Tôi có đặt phòng cho hôm nay. | um ontem
y Tenho uma reserva no hotel. | Tôi có đặt chỗ ở khách sạn. | (Eu/) (tenho/fiz) (uma/) reserva (no/de/em um/num) hotel; (Eu/) tenho um quarto reservado (no/num/em um) hotel; (Eu/) reservei um quarto (no/num/em um) hotel
x @mapa | Bản đồ thành phố đắt lắm.; Tôi mua bản đồ thành phố.; Hướng dẫn viên miễn phí.
f O [guia] fala inglês. | Hướng dẫn viên nói tiếng Anh. | mapa, hotel, reserva
f O [turista] tira muitas fotos. | Khách du lịch chụp nhiều ảnh. | mapa, hotel, sinal
""")
lesson("u4-l3", "estacao rodoviaria bilhete bicicleta moto barco transito", """
f Quero dois [bilhetes] de metrô. | Tôi muốn hai vé tàu điện ngầm. | barcos, trânsitos, mapas
f O táxi vai para a [rodoviária]. | Xe taxi đi đến bến xe. | bicicleta, moto, estação
w Ela vai de bicicleta à escola. | Cô ấy đi xe đạp đến trường. | moto ao
y Eu vou de bicicleta. | Tôi đi bằng xe đạp. | (Eu/) (estou/tô) indo de (bicicleta/bike); (Eu/) ando de (bicicleta/bike)
x @transito | Sáu giờ thì đường vắng.; Sáu giờ thì có nhiều xe buýt.; Bảy giờ thì đường tắc lắm.
v @barco | máy bay | Thuyền ra đảo; Thuyền đi đảo
w Vou ao aeroporto de táxi. | Tôi đi taxi ra sân bay. | na moto
m onibus trem aviao metro mala
""")
finish("s1")
