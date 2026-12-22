"""pt-vi section 2 lessons (articles and contractions, verbs, international words, numbers, sounds). DSL: pt_lesson_lib.py.
usage: python3 -I pt-lessons-s2.py <repo root>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_lesson_lib import finish, lesson  # noqa: E402

# ---- unit a: gender, articles, contractions
lesson("ua-l0", "livro casa mesa cadeira porta janela nome chave flor dia problema quarto o a", """
c gender-endings
a livro casa chave dia problema flor
f [A] janela está aberta. | Cửa sổ đang mở. | O, Os, As {a}
f [O] problema é o preço. | Vấn đề là giá cả. | A, As, Os {o}
w O quarto tem duas camas. | Căn phòng có hai cái giường. | a um
y A casa tem um quarto. | Ngôi nhà có một phòng ngủ. | A casa tem um dormitório; Na casa (tem/há) um (quarto/dormitório); (Tem/Há) um (quarto/dormitório) na casa
x @porta | Cửa sổ đang đóng.; Cái cửa đang mở.; Cái bàn ở cạnh cửa.
v @cadeira | bàn hai | (Ở/) đây thiếu (một/) (cái/) ghế; thiếu (một/) (cái/) ghế Ở đây
""")
lesson("ua-l1", "os as um uma amigo amiga muito pouco este esta", """
c plurals
f As [lojas] estão abertas. | Các cửa hàng đang mở cửa. | loja, lojões, lojes {as}
f Os [hotéis] são caros. | Các khách sạn này đắt tiền. | hotels, hotel, hoteles {os}
f Os [aviões] são grandes. | Những chiếc máy bay này to. | aviãos, avião, aviães {os}
f [Os] ovos estão na cozinha. | Trứng ở trong bếp. | O, As, A {os}
f Eu tenho [uma] amiga em Recife. | Tôi có một cô bạn ở Recife. | um, o, os {uma}
y Os meninos bebem leite. | Các cậu bé uống sữa. | Os (meninos/garotos) (bebem/tomam) leite {os}
w Esta flor é amarela. | Bông hoa này màu vàng. | Este amarelo
f [Este] ônibus vai ao centro? | Xe buýt này có vào trung tâm không? | Esta, Uma, Os
w Temos pouco tempo. | Chúng tôi có ít thời gian. | tem muito
""")
lesson("ua-l2", "de em do da no na ao a-preposition pelo pela para com", """
c contractions
f Eu sou [do] Vietnã. | Tôi là người Việt Nam. | da, de, no {do}
f O livro está [no] carro. | Quyển sách ở trong ô tô. | na, do, em {no}
f Vamos [ao] mercado? | Chúng ta đi chợ nhé? | à, do, em {ao}
f Ela vai [à] praia no domingo. | Chủ nhật cô ấy đi biển. | ao, da, em {a-preposition}
f O ônibus passa [pelo] centro. | Xe buýt đi qua trung tâm. | pela, por, em {pelo}
f A porta [da] casa é verde. | Cửa nhà màu xanh lá cây. | do, dos, na {da}
w Eu moro em São Paulo com minha família. | Tôi sống ở São Paulo với gia đình. | na do | Eu moro com minha família em São Paulo. {em,com}
y As crianças estão na escola. | Bọn trẻ ở trường. | As crianças estão no colégio. {na}
v @para | tôi | (Món/) quà này (dành/) cho bạn
w Nós andamos pela praia. | Chúng tôi đi dạo dọc bãi biển. | pelo com {pela}
""")
lesson("ua-l3", "meu minha seu sua nosso nossa num numa dos das nas nos-preposition", """
f Qual é o [seu] nome? | Tên bạn là gì? | sua, minha, nossa {seu}
f Onde fica a sua [casa]? | Nhà bạn ở đâu? | carro, quarto, amigo {sua}
f O quarto [dos] meninos é pequeno. | Phòng của các cậu bé thì nhỏ. | das, do, da {dos}
f O preço [das] frutas subiu. | Giá trái cây đã tăng. | dos, da, do {das}
f Tem muita gente [nas] ruas. | Có nhiều người trên các con phố. | nos, no, na {nas}
w Eles moram num apartamento. | Họ sống trong một căn hộ. | numa mora {num}
w Eu trabalho numa loja. | Tôi làm việc ở một cửa hàng. | num trabalha {numa}
y Minha mãe mora em Huế. | Mẹ tôi sống ở Huế. | {minha}
y Nosso cachorro come muito. | Con chó của chúng tôi ăn nhiều. {nosso,comer}
x @nossa | Nhà chúng tôi yên tĩnh.; Phố của họ yên tĩnh.; Phố của chúng tôi ồn ào. {nossa}
n nossa: minha sua numa
f Não tem vaga [nos] hotéis. | Các khách sạn hết chỗ rồi. | nas, no, na {nos-preposition}
""")
# ---- unit b: verbs
lesson("ub-l0", "ser estar ter haver ele ela eles elas nos voces quem", """
c ser-estar-ter
k ser pre:1s | Eu ___ professora. | Tôi là cô giáo.
k estar pre:3s | Ele ___ em casa. | Anh ấy đang ở nhà.
k ter pre:1p | Nós ___ dois filhos. | Chúng tôi có hai con.
k ser pre:3p | Eles ___ do Brasil. | Họ là người Brazil.
f Ela [está] cansada hoje. | Hôm nay cô ấy mệt. | é, tem, são
f [Quem] é ele? | Anh ấy là ai? | Onde, Quando, Qual
w Nós somos do Vietnã. | Chúng tôi là người Việt Nam. | estamos eles
y Eu estou em casa. | Tôi đang ở nhà. | Eu estou na minha casa.
x @haver | Có một khách sạn ở xa đây.; Khách sạn này ở gần đây.; Gần đây không có khách sạn.
f Vocês [têm] tempo? | Các bạn có thời gian không? | são, estão, tenho
""")
lesson("ub-l1", "falar morar trabalhar estudar abrir fechar aprender ler escrever viver a-gente", """
c present-regular
k falar pre:3p | Eles ___ vietnamita em casa. | Họ nói tiếng Việt ở nhà.
k morar pre:1p | Nós ___ em Hanói. | Chúng tôi sống ở Hà Nội.
k trabalhar pre:1s | Eu ___ num restaurante. | Tôi làm việc ở một nhà hàng.
k aprender pre:1s | Eu ___ português com a Ana. | Tôi học tiếng Bồ Đào Nha với Ana.
k abrir pre:3s | A loja ___ às nove. | Cửa hàng mở cửa lúc chín giờ.
c persons
f A gente [estuda] à tarde. | Bọn mình học vào buổi chiều. | estudamos, estudo, estudam
w Meu filho lê bem. | Con trai tôi đọc tốt. | escreve minha
y Eu escrevo meu nome. | Tôi đang viết tên của tôi. | Eu estou escrevendo meu nome.
x @viver | Ông tôi làm việc ở nông thôn.; Ông tôi sống ở thành phố.; Bà tôi sống ở nông thôn.
f [Feche] a porta, por favor. | Đóng cửa giúp tôi với. | Abra, Leia, Escreva
""")
lesson("ub-l2", "querer poder ir gostar fazer dever precisar saber entender ajudar isso nada", """
c gostar-de
f Eu gosto [de] café. | Tôi thích cà phê. | em, com, a
f Ela [gosta] de nadar. | Cô ấy thích bơi. | gosto, gostam, gostar
c key-irregulars
k ir pre:1s | Eu ___ à farmácia. | Tôi đi đến hiệu thuốc.
k poder pre:1s | Com licença, ___ entrar? | Xin phép, tôi vào được không ạ?
k querer pre:3p | As crianças ___ sorvete. | Bọn trẻ muốn ăn kem.
f O que você [faz] no sábado? | Bạn làm gì vào thứ Bảy? | faço, vai, fazem
w Você pode me ajudar? | Bạn giúp tôi được không? | posso quero
y Eu quero aprender português. | Tôi muốn học tiếng Bồ Đào Nha. | Eu quero estudar português.
x @dever | Bạn có thể nghỉ ngơi.; Tôi nên nghỉ ngơi.; Bạn không cần nghỉ ngơi.
c negation-questions
w O que é isso? | Cái đó là cái gì? | quem são
y Eu não quero nada. | Tôi không muốn gì hết. | Não quero nada, obrigado.; (Eu/) não quero (coisa nenhuma/mesmo nada/nada mesmo/mais nada); (Eu/) não desejo nada
f Ela [sabe] nadar. | Cô ấy biết bơi. | conhece, sabem, sei
""")
lesson("ub-l3", "dizer dar achar encontrar pensar esperar tudo me mim comigo alguem ninguem isto", """
c preterite
f Ontem eu [trabalhei] muito. | Hôm qua tôi đã làm việc nhiều. | trabalho, trabalhou, trabalhar
f Ela [comprou] uma mala. | Cô ấy đã mua một cái va li. | compro, compra, comprei
k ir pas:1s | Ontem eu ___ ao médico. | Hôm qua tôi đã đi khám bác sĩ.
k comer pas:3s | Ele ___ tudo. | Anh ấy đã ăn hết.
k fazer pas:3s | O que você ___ ontem? | Hôm qua bạn đã làm gì?
w Eu falei com ela ontem. | Hôm qua tôi đã nói chuyện với cô ấy. | falou falo
y Eu comi uma maçã. | Tôi đã ăn một quả táo.
f Este bolo é para [mim]. | Cái bánh này dành cho tôi. | me, eu, meu {mim}
f Você quer ir [comigo]? | Bạn có muốn đi với tôi không? | mim, eu, me
x @ninguem | Ai cũng ở nhà.; Có ai đó ở nhà.; Không ai ở trường.
""")
# ---- unit c: international words, false friends
lesson("uc-l0", "taxi internet computador musica cinema restaurante bar telefone esse essa", """
f Vamos de [táxi]? | Mình đi taxi nhé? | bar, cinema, telefone
f O [telefone] do hotel não funciona. | Điện thoại của khách sạn bị hỏng. | táxi, bar, cinema
w Eu escuto música no ônibus. | Tôi nghe nhạc trên xe buýt. | na internet
y O hotel tem internet. | Khách sạn có internet. | O hotel tem (wi-fi/wifi); (Tem/Há) (internet/wi-fi/wifi) no hotel; No hotel (tem/há) (internet/wi-fi/wifi)
f Quanto custa [esse] chapéu? | Cái mũ đó bao nhiêu tiền? | essa, isso, esses {esse}
x @bar | Hôm nay quán bar đóng cửa.; Hôm nay nhà hàng có nhạc.; Quán bar không có nhạc.
v @restaurante | sáng đóng | Nhà hàng mở (cửa/) (lúc/) mười hai giờ (trưa/); (lúc/) mười hai giờ (trưa/) Nhà hàng mở (cửa/)
""")
lesson("uc-l1", "livraria parente puxar empurrar documento carta sem dele dela", """
c false-friends
t livraria: carta documento cinema
f [Puxe] a porta, por favor. | Kéo cửa giúp tôi với. | Empurre, Abra, Feche
s Trên cửa có chữ "Empurre". Bạn làm gì? | Eu empurro a porta. | Eu puxo a porta.; Eu fecho a porta.; Eu espero na porta.
f Comprei este livro na [livraria]. | Tôi đã mua quyển sách này ở hiệu sách. | biblioteca, carta, porta
w Meus parentes moram em Hanói. | Họ hàng của tôi sống ở Hà Nội. | pais mora
y O irmão dele mora em Hanói. | Anh trai của anh ấy sống ở Hà Nội. | O irmão (mais velho/) dele está (morando/vivendo) em Hanói {dele}
x O marido dela é médico. | Chồng cô ấy là bác sĩ. | Vợ anh ấy là bác sĩ.; Anh trai cô ấy là bác sĩ.; Chồng cô ấy là giáo viên.
""")
lesson("uc-l2", "foto ideia informacao historia noticia outro outra", """
c gender-endings
a foto informacao historia
f [A] foto é da minha família. | Tấm ảnh là của gia đình tôi. | O, Os, Um {a}
f Preciso de [uma] informação. | Tôi cần một thông tin. | um, o, os {uma}
f Você tem [outro] tamanho? | Bạn có cỡ khác không? | outra, outros, outras {outro}
w Ela conta uma história. | Cô ấy kể một câu chuyện. | um conto
w Quero outra camisa. | Tôi muốn một cái áo sơ mi khác. | outro uma
y Tenho uma ideia. | Tôi có một ý tưởng. | (Eu/) tive uma ideia; (Eu/) (estou/tô) com uma ideia
x @noticia | Tin tức mới.; Ý tưởng hay.; Thông tin sai.
""")
lesson("uc-l3", "coisa vida parte ajuda barulho razao qual cada todo", """
f Tem muito [barulho] na rua. | Ngoài đường ồn quá. | ajuda, vida, parte
f Você tem [razão]. | Bạn nói đúng. | ajuda, vida, coisa
f [Qual] é o seu telefone? | Số điện thoại của bạn là gì? | Quem, Onde, Quando
w Preciso de ajuda. | Tôi cần sự giúp đỡ. | em ajudar
w Cada bilhete custa dez reais. | Mỗi vé giá mười real. | outra uma
y Eu trabalho todo dia. | Ngày nào tôi cũng làm việc. | Eu trabalho todos os dias; (Eu/) trabalho diariamente
x @vida | Nhà trong thành phố đắt đỏ.; Cuộc sống ở nông thôn đắt đỏ.; Cuộc sống ở thành phố rẻ.
m foto ideia noticia livraria parente
v @parte | cuối khó | Phần đầu (thì/) dễ
""")
# ---- unit d: numbers
lesson("ud-l0", "zero dois duas tres quatro cinco seis sete oito nove dez onze doze treze", """
c numbers
f A semana tem [sete] dias. | Một tuần có bảy ngày. | seis, oito, dez
f O ano tem [doze] meses. | Một năm có mười hai tháng. | dois, onze, dez
f [Duas] cervejas, por favor. | Cho tôi hai cốc bia ạ. | Dois, Doze, Dez {duas}
f A casa tem [três] quartos. | Ngôi nhà có ba phòng ngủ. | treze, dois, seis
w Tenho dois filhos. | Tôi có hai con. | duas tem
y São onze horas. | Mười một giờ rồi. | São onze.; São onze horas agora.; Já são onze horas.
x @oito | Tôi làm việc tám ngày một tháng.; Mỗi ngày tôi làm việc chín tiếng.; Tôi làm việc lúc tám giờ.
h São três horas. | São treze horas.; São seis horas.; São dez horas.
""")
lesson("ud-l1", "quatorze quinze dezesseis dezessete dezoito dezenove vinte trinta quarenta cinquenta sessenta setenta oitenta noventa cem", """
f vinte [e] um | hai mươi mốt | é, ou, de {e}
f trinta e [cinco] | ba mươi lăm | quinze, cinquenta, quatro
f Uma hora tem [sessenta] minutos. | Một giờ có sáu mươi phút. | setenta, dezesseis, seis
f Minha avó tem [setenta] anos. | Bà tôi bảy mươi tuổi. | dezessete, sessenta, sete
w Meu primo tem dezessete anos. | Anh họ tôi mười bảy tuổi. | setenta é
y quarenta e oito | bốn mươi tám
y noventa e nove | chín mươi chín
h dezesseis | sessenta; dezessete; seis
x O quarto custa cem reais. | Căn phòng giá một trăm real. | Căn phòng giá mười real.; Căn phòng giá một nghìn real.; Căn phòng giá sáu mươi real.
""")
lesson("ud-l2", "ano mes semana quantos quantas real mil", """
f Quantos [anos] você tem? | Bạn bao nhiêu tuổi? | dias, meses, reais
f [Quantas] pessoas vêm? | Có bao nhiêu người đến? | Quantos, Qual, Quanto
f O café custa seis [reais]. | Cà phê giá sáu real. | real, anos, horas
w Eu tenho vinte e cinco anos. | Tôi hai mươi lăm tuổi. | sou ano
y O almoço custa trinta reais. | Bữa trưa giá ba mươi real. | O almoço (custa/é/são/fica/sai por/fica em) trinta reais
y Tenho trinta anos. | Tôi ba mươi tuổi. | (Eu/) (tenho/estou com/tô com) (trinta/30) anos
x Quanto custam os ovos? | Trứng bao nhiêu tiền? | Có bao nhiêu quả trứng?; Trứng ở đâu?; Bạn có trứng không?
w O celular custa mil reais. | Cái điện thoại giá một nghìn real. | cem real
v @semana | trước năm | Tuần sau (tôi/) đi xa; (tôi/) đi xa Tuần sau; tôi Tuần sau đi xa
""")
lesson("ud-l3", "hora minuto meio-dia meia-noite ate desde segunda-feira terca-feira quarta-feira quinta-feira sexta-feira domingo", """
c time-money
f [São] três horas. | Ba giờ rồi. | É, Está, Tem
f [É] uma hora. | Một giờ rồi. | São, Está, Tem
f A aula começa [às] sete. | Lớp học bắt đầu lúc bảy giờ. | as, à, no
f Não trabalho [no] domingo. | Tôi không làm việc Chủ nhật. | na, em, às
w A loja fica aberta até as seis. | Cửa hàng mở đến sáu giờ. | desde em
w Tenho médico na quinta-feira. | Thứ Năm tôi có hẹn bác sĩ. | no quarta-feira
y São duas horas. | Bây giờ là hai giờ. | São duas.; Agora são duas horas.; São duas horas agora.; São duas da tarde.
x @segunda-feira | Lớp học bắt đầu vào thứ Ba.; Lớp học kết thúc vào thứ Hai.; Thứ Hai không có lớp học.
f Moro aqui [desde] janeiro. | Tôi sống ở đây từ tháng Một. | até, em, sem
""")
# ---- unit e: sounds and spelling. The first lesson is the drill the pt gate asks for: the card, then only its exercises.
lesson("ue-l0", "mao mau la-noun la mundo", """
t mundo: coracao carro casa
t mau: caro novo bom
c nasal-vowels
h a mão | mau; o pão; a mãe
h mau | a mão; o avião; caro
h a lã | lá; a maçã; a loja
h lá | a lã; já; cá
f Este casaco é de [lã]. | Cái áo khoác này bằng len. | lá, mão, mau {la-noun}
f [Lá] no Vietnã faz calor. | Bên Việt Nam trời nóng. | Lã, Mão, Mau {la}
f Lave as [mãos], filho. | Rửa tay đi con. | maus, mães, lãs
h o mundo | mudo; o minuto; o mês
h mudo | o mundo; muito; mau
h sim | si; sem; seis
h o pão | a mão; pouco; o pai
y A maçã é da minha irmã. | Quả táo là của chị gái tôi.
m mao mau la-noun la mundo
""", auto=False)
lesson("ue-l1", "carro caro aquele aquela algum alguma nenhum", """
c brazilian-sounds
h o carro | caro; a carta; o quarto
h caro | o carro; a cara; claro
h a filha | a fila; a família; a folha
h o vinho | o vidro; vinte; a vizinha
f O hotel é muito [caro]. | Khách sạn rất đắt. | carro, cara, carta
f [Aquela] senhora é minha vizinha. | Bà kia là hàng xóm của tôi. | Aquele, Esse, Este
w Você tem alguma pergunta? | Bạn có câu hỏi nào không? | algum nenhuma
y Aquele homem é meu tio. | Người đàn ông kia là chú của tôi. | Aquele senhor é (o/) meu tio; O homem (ali/lá) é (o/) meu tio
x @algum | Bạn có thời gian vào thứ Bảy không?; Kế hoạch của bạn là gì?; Bạn có kế hoạch nào cho Chủ nhật không?
f Não tenho [nenhum] problema. | Tôi không có vấn đề gì. | algum, nenhuma, todo
""")
lesson("ue-l2", "sobre entre por contra tanto mesmo", """
h Boa noite! | Boa tarde!; Bom dia!; Boa sorte!
h a cidade | a saudade; o cinema; a verdade
f A farmácia fica [entre] o banco e a loja. | Hiệu thuốc ở giữa ngân hàng và cửa hàng. | sobre, contra, com {entre}
f O Brasil joga [contra] o Japão. | Brazil đấu với Nhật Bản. | sem, sobre, desde
w O livro é sobre o Brasil. | Quyển sách viết về Brazil. | contra uma {sobre}
w Eu estudo duas horas por dia. | Mỗi ngày tôi học hai tiếng. | dois com {por}
x @mesmo | Chúng tôi sống ở tòa nhà khác.; Họ sống ở cùng một tòa nhà.; Chúng tôi làm việc ở cùng một tòa nhà.
y O hotel fica na cidade. | Khách sạn ở trong thành phố.
v @tanto | đông ít | Sao ồn thế
""")
lesson("ue-l3", "coracao", """
c stress-accents
f Ele [é] médico. | Anh ấy là bác sĩ. | e, está, tem
f Você [está] aqui? | Bạn ở đây à? | esta, é, este
f Minha [avó] tem setenta anos. | Bà tôi bảy mươi tuổi. | avô, avós, ave
f Meu [avô] acorda cedo. | Ông tôi dậy sớm. | avó, avós, ave
h o avô | a avó; o ovo; a vó
m carro caro aquele algum nenhum
y Você mora no meu coração. | Bạn sống trong trái tim tôi. | Você (mora/vive) dentro do meu coração; (No/Dentro do) meu coração (você mora/mora você/você vive); Você está no meu coração
w O café é para você e para mim. | Cà phê này cho bạn và tôi. | esta meu | O café é para mim e para você; O café é para (você e mim/mim e você)
x O pai e a mãe estão no Japão. | Bố và mẹ đang ở Nhật Bản. | Bố là người Nhật Bản.; Bố hay mẹ đang ở Nhật Bản?; Bố và mẹ đến từ Nhật Bản.
m mundo mau sobre contra sem
""")
finish("s2")
