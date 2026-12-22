"""pt-vi section 3 lessons (listening and reading over the clips and texts of pt-reception-s3.py). DSL: pt_lesson_lib.py.
usage: python3 -I pt-lessons-s3.py <repo root>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pt_lesson_lib import finish, lesson  # noqa: E402

# ---- unit f: words and short phrases heard
lesson("uf-l0", "escutar repetir palavra manha noite", """
LC uf_manha | Cụm từ này nói về lúc nào? | vào buổi sáng | vào buổi tối; vào buổi chiều; vào giữa trưa
LC uf_noite | Cụm từ này nói về lúc nào? | vào buổi tối | vào buổi sáng; vào buổi chiều; hôm qua
LC uf_repita | Người nói muốn bạn làm gì? | nhắc lại | im lặng; viết ra; đọc to
D uf_palavra
D uf_noite | a noite
w Escute e repita. | Hãy lắng nghe và nhắc lại. | olhe a
""")
lesson("uf-l1", "ouvir olhar ver tarde amanha", """
LC uf_olhe | Bạn phải nhìn cái gì? | bản đồ | cái bảng; bộ phim; quyển sách
LC uf_tarde | Cụm từ này nói về lúc nào? | vào buổi chiều | vào buổi sáng; vào buổi tối; ngày mai
D uf_escute
D uf_tarde | a tarde
f Você está [ouvindo] o trem? | Bạn có nghe thấy tiếng tàu không? | olhando, comendo, lendo
f Eu [vejo] um filme todo sábado. | Thứ Bảy nào tôi cũng xem một bộ phim. | ouço, bebo, falo
""")
lesson("uf-l2", "hoje ontem agora tempo momento", """
LC uf_hoje | Người nói muốn nói gì? | Hôm nay tôi không có thời gian. | Hôm nay tôi có nhiều thời gian.; Hôm qua tôi không có thời gian.; Hôm nay tôi không đi làm.
LC uf_ontem | Người nói xem phim lúc nào? | hôm qua | hôm nay; ngày mai; tối nay
LC uf_momento | Người nói muốn bạn làm gì? | chờ một chút | nói nhanh hơn; đi ra ngoài; trả tiền
D uf_momento
D uf_hoje
y Agora são dez horas. | Bây giờ là mười giờ. | São dez horas agora.; São dez horas.; Agora são dez.; São dez horas.
""")
lesson("uf-l3", "primeiro segundo terceiro vez ja", """
LC uf_primeiro | Bạn nghe thấy gì? | ngày đầu tiên | ngày thứ hai; ngày cuối cùng; lần đầu tiên
LC uf_segundo | Bạn nghe thấy gì? | lần thứ hai | lần đầu tiên; giây thứ hai; ngày thứ hai
LC uf_terceiro | Bạn nghe thấy gì? | ngày thứ ba | tầng ba; ngày thứ hai; lần thứ ba
LC uf_amanha | Cụm từ này nói về lúc nào? | sáng mai | chiều mai; tối mai; sáng nay
D uf_primeiro
f Eu [já] comi, obrigado. | Tôi ăn rồi, cảm ơn. | agora, hoje, vez
y Hoje é meu primeiro dia. | Hôm nay là ngày đầu tiên của tôi. | É meu primeiro dia hoje.
""")
# ---- unit g: messages and signs
lesson("ug-l0", "mensagem logo depois cedo tarde-adverb festa aniversario", """
RC ug_festa | Bữa tiệc ở đâu? | ở nhà Carla | ở nhà Lan; ở quán bar; ở rạp chiếu phim
RC ug_festa | Bữa tiệc bắt đầu lúc nào? | thứ Bảy, tám giờ tối | thứ Bảy, tám giờ sáng; Chủ nhật, tám giờ tối; thứ Sáu, bảy giờ tối
RC ug_festa | Tại sao có bữa tiệc? | sinh nhật Carla | sinh nhật Lan; Carla có việc mới; ngày lễ
RC ug_atraso | Vì sao Bruno đến muộn? | xe buýt bị muộn | anh ấy dậy muộn; anh ấy đi nhầm xe buýt; anh ấy chờ một người bạn
RC ug_atraso | Mai nên chờ ở đâu? | ở lối vào rạp chiếu phim | ở trạm xe buýt; ở nhà Bruno; ở lối ra rạp chiếu phim
f Hoje eu chego [tarde]. | Hôm nay tôi đến muộn. | logo, cedo, depois {tarde-adverb}
n tarde-adverb: cedo logo depois
w Eu nado depois do trabalho. | Tôi bơi sau giờ làm. | antes no
""")
lesson("ug-l1", "aberto fechado entrada saida feriado", """
RC ug_placas | Bạn muốn ra khỏi bảo tàng. Bạn đi theo biển nào? | Saída | Entrada pela rua São João; Banheiros: segundo andar; Não toque nos quadros
RC ug_placas | Nhà vệ sinh ở đâu? | tầng hai | tầng một; ở lối vào; bên ngoài
RC ug_placas | Bạn không được làm gì? | chạm vào tranh | chụp ảnh; ăn uống; nói chuyện
f O museu está [aberto]. | Bảo tàng đang mở cửa. | fechado, aberta, abertos
f A porta está [fechada]. | Cửa đang đóng. | fechado, aberta, fechadas
y Onde fica a saída? | Lối ra ở đâu? | Por onde (é/fica) a saída?; Por onde (eu/) saio?
""")
lesson("ug-l2", "loja horario comecar terminar fim-de-semana a-que-horas", """
RC ug_horario | Thứ Bảy tiệm bánh mở cửa đến mấy giờ? | 14 giờ | 20 giờ; 7 giờ; 18 giờ
RC ug_horario | Ngày nào tiệm bánh đóng cửa? | Chủ nhật và ngày lễ | thứ Bảy và Chủ nhật; thứ Hai; chỉ ngày lễ
RC ug_horario | Thứ Tư tiệm bánh mở cửa lúc mấy giờ? | 6 giờ | 7 giờ; 14 giờ; 20 giờ
f A que [horas] abre o banco? | Ngân hàng mở cửa lúc mấy giờ? | dias, minutos, lojas
w O jogo termina às dez. | Trận đấu kết thúc lúc mười giờ. | começa à
y A que horas a loja abre? | Cửa hàng mở cửa lúc mấy giờ? | (A que/Que) horas (a loja abre/abre a loja/vocês abrem)?; Quando (a loja abre/abre a loja)?; A loja abre (a que horas/que horas/quando)?; Qual (é/) o horário (da loja/de abertura da loja/de funcionamento da loja)?; Qual (é/) a hora de abertura da loja? {loja}
""")
lesson("ug-l3", "data janeiro fevereiro marco abril maio junho", """
RC ug_curso | Khóa học bắt đầu khi nào? | ngày 3 tháng Ba | ngày 30 tháng Sáu; ngày 3 tháng Năm; ngày 13 tháng Ba
RC ug_curso | Lớp học vào những ngày nào? | thứ Ba và thứ Năm | thứ Hai và thứ Tư; thứ Ba và thứ Sáu; thứ Bảy
RC ug_curso | Mỗi tháng học phí bao nhiêu? | 90 real | 19 real; 30 real; 900 real
f Meu aniversário é [em] abril. | Sinh nhật tôi vào tháng Tư. | no, na, às
y Qual é a data da viagem? | Ngày đi là ngày nào? | Qual (é/) (a data/o dia) (da/de) (viagem/partida/ida/saída)?; (Em que dia/Que dia/Quando) é a (viagem/partida/ida/saída)?; A (viagem/partida/ida/saída) é (quando/que dia/em que dia)?; (A data/O dia) da (viagem/partida/ida/saída) é (quando/qual)?
""")
# ---- unit h: announcements and instructions
lesson("uh-l0", "ponto-de-onibus atrasado rapido lento as-vezes", """
LC uh_onibus | Xe buýt đi Campinas chạy lúc mấy giờ? | 10 giờ | 2 giờ; 6 giờ; 12 giờ
LC uh_atraso | Xe buýt từ Rio thế nào? | đến muộn | đến sớm; bị hủy; vừa đi rồi
LC uh_atraso | Bao lâu nữa xe buýt đến? | 20 phút | 5 phút; 12 phút; 30 phút
LC uh_ponto | Xe buýt số mấy đi qua trạm? | số 32 | số 22; số 30; số 6
LC uh_ponto | Xe đến trạm lúc mấy giờ? | 6 giờ 30 | 7 giờ 30; 6 giờ; 3 giờ 30
f O metrô é [rápido]. | Tàu điện ngầm chạy nhanh. | rápida, lento, atrasado
""")
lesson("uh-l1", "caixa papel pesado leve letra", """
LC uh_loja | Bao lâu nữa cửa hàng đóng cửa? | 10 phút | 2 phút; 12 phút; 20 phút
LC uh_loja | Bạn trả tiền ở đâu? | ở quầy tính tiền | ở lối vào; ở tầng hai; ở quầy lễ tân
LC uh_oferta | Một cân chuối giá bao nhiêu? | 4 real | 6 real; 14 real; 10 real
LC uh_oferta | Loại quả nào giá sáu real một cân? | cam | chuối; táo; xoài
LC uh_mala | Cái va li này thế nào? | nhẹ | nặng; mới; đắt
f A bolsa está [pesada]. | Cái túi này nặng. | pesado, leve, pesadas
""")
lesson("uh-l2", "escola aula aluno aluna estudante pagina exercicio quadro caderno caneta lapis", """
LC uh_pagina | Bạn mở sách trang mấy? | trang 15 | trang 5; trang 50; trang 16
LC uh_pagina | Sau đó bạn làm gì? | đọc bài | viết câu trả lời; nghe câu hỏi; đóng sách
LC uh_caderno | Bạn viết câu trả lời vào đâu? | vào vở | lên bảng; vào sách; vào điện thoại
D uh_caderno
f Hoje não tem [aula]. | Hôm nay không có tiết học. | escola, aluno, página
w Você tem uma caneta? | Bạn có bút không? | um lápis
y A escola fica perto de casa. | Trường học ở gần nhà. | A escola (fica/é/está) (perto/próxima/próximo/pertinho) (de casa/da minha casa/da casa); A escola (fica/é/está) (próximo/próxima) (à casa/à minha casa)
""")
lesson("uh-l3", "pergunta resposta prova exemplo universidade curso frase texto dicionario", """
LC uh_prova | Bài kiểm tra vào ngày nào? | thứ Sáu | thứ Năm; thứ Hai; thứ Bảy
LC uh_prova | Bài kiểm tra bắt đầu lúc mấy giờ? | 9 giờ sáng | 9 giờ tối; 6 giờ sáng; 10 giờ sáng
LC uh_exercicio | Bạn phải làm gì? | nghe câu hỏi rồi nhắc lại câu | đọc câu hỏi rồi viết câu; nghe câu hỏi rồi trả lời; viết câu hỏi vào vở
D uh_exercicio
f O aluno faz uma [pergunta]. | Học sinh đặt một câu hỏi. | resposta, prova, frase
y Eu leio o texto em casa. | Tôi đọc bài ở nhà. | (Eu/) leio (o texto/este texto/um texto/textos/a lição/) em casa; Em casa (eu/) leio (o texto/um texto/textos/a lição/); (Eu/) leio o texto na minha casa; (Eu/) estou lendo (o texto/um texto/) em casa
v @dicionario | vở giấy | trên điện thoại Tôi dùng từ điển
""")
# ---- unit i: short dialogues
lesson("ui-l0", "tudo-bem como-vai e-voce feliz triste cansado", """
LC ui_oi | Hôm nay người đàn ông thấy thế nào? | mệt | buồn; vui; ốm
LC ui_oi | Người phụ nữ tên là gì? | Mai | Lan; Ana; Carla
LC ui_triste | Tại sao người đàn ông buồn? | Con chó của anh ấy bị ốm. | Anh ấy bị ốm.; Con mèo của anh ấy bị ốm.; Anh ấy mất con chó.
s Bạn của bạn hỏi "Tudo bem?". Bạn trả lời rồi hỏi lại. | Tudo bem, e você? | Tudo bem, até logo.; Obrigado, de nada.; Sim, por favor.
y Eu estou bem, e você? | Tôi khỏe, còn bạn? | (Eu/) (estou/tô/vou) bem, (obrigado,/obrigada,/) e (você/com você/contigo/tu)?; (Eu/) estou (ótimo/ótima), e você?; (Estou bem/Bem/Tudo bem), e (o senhor/a senhora)?; Bem, e com você?; Tudo (bem/bom/ótimo) (comigo/) (obrigado,/obrigada,/) e (você/com você/contigo)?; Bem, (obrigado,/obrigada,/) e você?
f Estou [feliz] com a notícia. | Tôi vui vì tin này. | felizes, triste, cansado
""")
lesson("ui-l1", "claro-que-sim esta-bem entao doente preocupado", """
LC ui_cafe | Khách gọi gì? | cà phê và bánh phô mai nhỏ | hai cốc cà phê; trà và bánh phô mai nhỏ; cà phê và bánh ngọt
LC ui_cafe | Khách phải trả bao nhiêu? | 12 real | 2 real; 10 real; 20 real
LC ui_mesa | Bàn ở đâu? | gần cửa sổ | gần cửa ra vào; ở ngoài trời; gần quầy
LC ui_mesa | Khách đi mấy người? | hai người | một người; ba người; mười hai người
w Minha mãe está preocupada. | Mẹ tôi đang lo lắng. | é preocupado
f Minha filha está [doente]. | Con gái tôi bị ốm. | doentes, doenta, triste
""")
lesson("ui-l2", "esta-calor esta-frio esta-chovendo calor frio quente", """
LC ui_praia | Tại sao ngày mai họ không đi biển? | vì trời sẽ mưa nhiều | vì trời lạnh; vì họ mệt; vì biển xa
LC ui_praia | Họ quyết định đi đâu? | rạp chiếu phim | bãi biển; nhà hàng; công viên
LC ui_frio | Thời tiết ở Curitiba thế nào? | rất lạnh | rất nóng; đang mưa; nhiều gió
LC ui_frio | Người đi Curitiba nên mang gì? | áo khoác | ô; mũ; nước
f A sopa está [quente]. | Súp đang nóng. | frio, fria, calor
y Está frio hoje. | Hôm nay trời lạnh. | (Está/Faz/Tá) frio hoje; Hoje (está/faz/tá) frio; (O tempo/O dia/O clima) está frio hoje; (O tempo/O clima) hoje está frio; Hoje (o tempo/o dia/o clima) está frio; Hoje está fazendo frio; Está fazendo frio hoje
""")
lesson("ui-l3", "nervoso tranquilo que-horas-sao e-meia", """
LC ui_horas | Bây giờ là mấy giờ? | 3 giờ 30 | 2 giờ 30; 3 giờ; 4 giờ 30
LC ui_senhor | Người đàn ông có gì? | một chỗ đã đặt trước | một câu hỏi; hai cái va li; một căn hộ
LC ui_senhor | Người đàn ông tên là gì? | Paulo Lima | Pedro Lima; Paulo Silva; Bruno Lima
D ui_horas | Desculpe, que horas são? São 3 e meia.; Desculpe, que horas são? São 3:30.; Desculpe, que horas são? São 3h30.
s Bạn hỏi giờ một người lạ. | Desculpe, que horas são? | Desculpe, quantas horas tem?; Desculpe, a que horas?; Desculpe, qual hora?
s Bạn hỏi một ông cụ có cần giúp không. | O senhor precisa de ajuda? | Você tem ajuda?; O senhor tem uma ajuda?; O senhor precisa ajuda-me?
""")
# ---- unit j: short texts
lesson("uj-l0", "acordar levantar dormir de-manha a-tarde a-noite todos-os-dias sempre nunca antes", """
RC uj_dia | Beatriz đi làm bằng gì? | tàu điện ngầm | xe buýt; xe đạp; ô tô
RC uj_dia | Buổi chiều Beatriz làm gì? | học tiếng Anh | đọc sách; đi làm; ngủ
RC uj_dia | Beatriz đi ngủ lúc mấy giờ? | 11 giờ | 6 giờ; 10 giờ; 12 giờ
LC uj_beatriz | Chủ nhật người nói ngủ đến mấy giờ? | 9 giờ | 7 giờ; 6 giờ; 10 giờ
f Eu [nunca] bebo cerveja. | Tôi không bao giờ uống bia. | sempre, antes, ontem
w Eu levanto às seis e meia. | Tôi dậy lúc sáu rưỡi. | durmo no
y Eu acordo cedo. | Tôi thường dậy sớm. | (Eu/) (sempre/geralmente/normalmente/) (acordo/levanto/me levanto) cedo; (Eu/) levanto-me (sempre/geralmente/) cedo; (Geralmente/Normalmente) (eu/) (acordo/levanto/me levanto) cedo; (Eu/) costumo (acordar/levantar/me levantar/levantar-me) cedo; (Eu/) acordo de manhã cedo
""")
lesson("uj-l1", "limpar lavar descansar ainda natal ferias", """
RC uj_familia | Ana có mấy anh chị em? | hai | một; ba; không có
RC uj_familia | Ai giặt quần áo? | mẹ của Ana | bố của Ana; Ana; các anh em của Ana
RC uj_familia | Ông bà của Ana sống ở đâu? | ở nông thôn | ở Belo Horizonte; cùng nhà với Ana; ở gần biển
LC uj_sabado | Thứ Bảy người nói rửa gì? | ô tô | quần áo; cửa sổ; bát đĩa
f O banco [ainda] está aberto. | Ngân hàng vẫn còn mở cửa. | nunca, ontem, antes
w Hoje eu descanso. | Hôm nay tôi nghỉ ngơi. | limpo ontem
""")
lesson("uj-l2", "sol chuva chover vento nuvem ceu neve inverno verao primavera outono", """
RC uj_tempo | Mùa hè ở Brazil vào những tháng nào? | từ tháng Mười Hai đến tháng Ba | từ tháng Sáu đến tháng Chín; từ tháng Ba đến tháng Sáu; cả năm
RC uj_tempo | Mùa đông ở miền nam thế nào? | lạnh, đôi khi có tuyết | nóng và mưa nhiều; nóng cả năm; lạnh, ngày nào cũng có tuyết
LC uj_tempo | Buổi chiều thời tiết thế nào? | mưa và gió mạnh | nắng; lạnh và có tuyết; nắng và gió nhẹ
f [Chove] muito em janeiro. | Tháng Một mưa nhiều. | Chuva, Vento, Neve
w Hoje tem sol. | Hôm nay có nắng. | vai chuva
x @nuvem | Trên trời có mặt trời.; Trên trời có một đám mây trắng.; Trời đen và có mưa.
""")
lesson("uj-l3", "rio lago mar ilha montanha floresta arvore julho agosto setembro outubro novembro dezembro", """
RC uj_ilha | Paulo và Júlia đi ra đảo bằng gì? | thuyền | máy bay; xe buýt; ô tô
RC uj_ilha | Trên đảo có gì? | một ngọn núi và một con sông nhỏ | một cái hồ và một con sông lớn; hai ngọn núi; một thành phố nhỏ
RC uj_ilha | Buổi sáng họ làm gì trước? | bơi | đi bộ trong rừng; ngủ; chụp ảnh
LC uj_ferias | Họ đi đảo vào tháng mấy? | tháng Bảy | tháng Sáu; tháng Một; tháng Mười Hai
f O [mar] está calmo. | Biển lặng. | ilha, montanha, árvore
y Tem neve na montanha. | Trên núi có tuyết. | (Tem/Há/Existe) neve (na montanha/nas montanhas/em cima da montanha/no alto da montanha/no alto das montanhas/em cima das montanhas); (Na montanha/Nas montanhas/Em cima da montanha/No alto da montanha) (tem/há) neve; (A montanha tem/As montanhas têm) neve
""")
finish("s3")
