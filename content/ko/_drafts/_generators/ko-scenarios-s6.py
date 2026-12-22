"""ko-vi interaction (P4e session 4), after ja-scenarios-s6.py: 8 teaching scenarios (units s-v: the convenience store,
the restaurant, the way, the subway, the pharmacy, the doctor, phoning the team leader, the bank) and 10 reserved ones
(checkpoint 6, capstone), with their partner clips. Writes content/ko/_drafts/scenarios/OUTPUT.jsonl, appends the clips
to listening/OUTPUT.jsonl, then checks that every id of ko_lesson_refs.py exists and is not reserved, and that every
teaching speech item, writing task and scenario has a lesson.

Partner lines are 해요체 (합쇼체 in set phrases and a company's phone greeting), word-checked like every displayed
Korean string, and read by the device voice (no asset; with no ko-KR voice the text stays and the install hint shows).
The learner's accepted answers are grading strings in 해요체, widened by the fair renderings (ko_text.variants; a question
keeps its mark here so that its 합쇼체 is a question, 얼마입니까) and kept to Hangul (the grader spells digits). A required
concept is a run of the grader's tokens that is not negated. The verb is part of it, never a noun or 네 alone (D-10):
네, 괜찮아요 refuses the bag, 시장에 안 갔어요 did not go. Test answers: review/answers/scenarios.jsonl.
usage: python -I ko-scenarios-s6.py <repo root>
"""
import os, re, sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ko_lesson_refs import REFS  # noqa: E402
from ko_layers import DRAFTS, INDEX, check, check_vi, clip, read_jsonl, report, write_jsonl  # noqa: E402
from ko_text import _bare, variants as fair  # noqa: E402

CONV, PRAC = "ko.obj.interaction.everyday_conversation", "ko.obj.interaction.practical_needs"


def G(*groups):
    """requiredConcepts: one slot per argument, the forms of a slot separated by |."""
    return [g.split("|") for g in groups]


def join(*parts):
    """Every sequence of one piece from each part ("" = nothing), as one | string: join("봉투|봉투를", "|좀", "주세요")."""
    out = [""]
    for p in parts:
        out = [f"{o} {x}".strip() for o in out for x in p.split("|")]
    return "|".join(out)


THANKS = ["감사합니다", "감사해요", "고맙습니다", "고마워요"]
THANK_CONCEPT = G("감사합니다|감사해요|감사드립니다|감사드려요|고맙습니다|고마워요")
AGAIN = "죄송합니다. 다시 말해 주세요."
GIVE = "주세요|주십시오|필요해요|필요합니다|부탁해요|부탁합니다|부탁드려요|부탁드립니다"
YES = "네|예|맞아요|맞습니다"
HOW = "어떻게 가요|어떻게 갑니까|어떻게 가야|어떻게 가면|어떻게 가는지"
VIETNAM = G("베트남 사람이에요|베트남 사람입니다|베트남인이에요|베트남인입니다|베트남이에요|베트남입니다|베트남이요|베트남요|베트남에서 왔어요|베트남에서 왔습니다"
            "|베트남 하노이예요|베트남 하노이입니다|베트남 호찌민이에요|" + join("베트남", "하노이에서|호찌민에서|다낭에서", "왔어요|왔습니다"))


def name(n, cop, *heard):
    """A name with the copula, -(이)라고 하다 or -인데요; `heard`: how a recogniser that does not know the name may write it."""
    link = "이" if cop == "이에요" else ""
    return "|".join([n + cop, f"{n}입니다", f"{n}{link}라고 해요", f"{n}{link}라고 합니다", f"{n}인데요", *heard])


NAM = G(name("남", "이에요", "나미예요"))
# id, family, objective, title, goal, steps [(partner, rephrase, learner prompt, intent, variants, concepts, more)], end, miss
# more (optional): [(intent, variants, concepts)], other right answers judged on their own. An answer with a negation in
# it (안 바빠요) switches the grader's negation check off for its whole intent, so it never shares one with 괜찮아요.
TEACHING = [
 ("store_bag", "transaction", PRAC, "Ở cửa hàng tiện lợi", "Nói bạn cần một cái túi, rồi nói bạn trả bằng thẻ.",
  [("어서 오세요. 봉투 필요하세요?", "봉투 드릴까요?", "Hãy nói bạn cần một cái túi.", "need_bag",
    ["네, 봉투 하나 주세요", "네", "예", "주세요", "하나 주세요", "한 장 주세요", "필요해요", "부탁합니다", "봉투요", "봉투 하나요", "하나요"], G("봉투|봉지", GIVE)),
   ("모두 칠천 원이에요.", "칠천 원이에요.", "Hãy nói bạn trả bằng thẻ.", "card", ["카드로 할게요", "카드로 계산할게요", "카드로 계산해요", "카드요", "카드", "카드로 돼요?", "카드 돼요?"],
    G("카드로 할게요|카드로 하겠습니다|카드로 해 주세요|카드로 계산할게요|카드로 계산하겠습니다|카드로 계산해|카드로 계산하고|카드로 결제할게요|카드로 결제하겠습니다|카드로 결제해|카드로 낼게요"
      "|카드로 내겠습니다|카드로요|카드요|카드예요|카드입니다|카드 할게요|카드 결제|카드로 돼요|카드 돼요|카드 되나요|카드 됩니까|카드 여기 있어요|카드 여기 있습니다|여기 카드"))],
  "네, 감사합니다. 안녕히 가세요.", AGAIN),
 ("restaurant_order", "transaction", PRAC, "Gọi món ở quán ăn", "Nói bạn đi hai người, rồi gọi hai bát cơm trộn.",
  [("어서 오세요. 몇 분이세요?", "모두 몇 분이세요?", "Hãy nói bạn đi hai người.", "two_people", ["두 명이에요", "두 명이요", "두 명", "둘이에요", "두 사람이에요"],
    G("두 명|두 사람|두 분|둘이에요|둘이요|둘입니다|이 인이요|이 인이에요|이 인입니다")),
   ("이쪽으로 앉으세요. 뭐 드릴까요?", "뭐 드시겠어요?", "Hãy gọi hai bát cơm trộn.", "order", ["비빔밥 두 개 주세요", "비빔밥 두 그릇 주세요", "비빔밥 둘 주세요", "비빔밥 두 개요"],
    G(join("비빔밥|비빔밥을|비빔밥으로", "|좀", "두 개|두 그릇|둘|이 인분") + "|두 개 비빔밥|두 그릇 비빔밥"))],
  "네, 비빔밥 두 개요. 잠깐만요.", AGAIN),
 ("ask_station", "information_exchange", PRAC, "Hỏi đường đến ga", "Hỏi một người lạ ga ở đâu, rồi cảm ơn.",
  [("네, 무슨 일이세요?", "네, 말씀하세요.", "Hãy hỏi ga ở đâu.", "ask_way", ["역이 어디예요?", "실례합니다. 역이 어디예요?", "역에 어떻게 가요?"], G("역", "어디|찾고 있어요|찾아요|근처|" + HOW)),
   ("똑바로 가서 오른쪽으로 가세요.", "오른쪽이에요.", "Hãy cảm ơn.", "thank", THANKS, THANK_CONCEPT)],
  "네, 안녕히 가세요.", "죄송합니다. 잘 모르겠어요."),
 ("subway_transfer", "information_exchange", PRAC, "Đổi tàu điện ngầm", "Hỏi nhân viên nhà ga đi Toà thị chính thế nào, rồi nhắc lại tuyến tàu.",
  [("네, 말씀하세요.", "무슨 일이세요?", "Hãy hỏi đi đến Toà thị chính thế nào.", "ask_route", ["시청에 어떻게 가요?", "시청은 어떻게 가요?", "시청에 가고 싶어요", "시청에 어떻게 가야 해요?"],
    G("시청", "어디|가고 싶어요|가고 싶습니다|가고 싶은데|가려고|어떻게 해야|" + HOW)),
   ("다음 역에서 2호선으로 갈아타세요.", "2호선이에요.", "Hãy nhắc lại tuyến tàu để chắc chắn.", "repeat", ["이호선이요", "이호선이에요", "이호선으로 갈아타요"], G("이호선"))],
  "네, 맞아요.", "다시 말해 주세요."),
 ("pharmacy", "transaction", PRAC, "Ở nhà thuốc", "Nói bạn bị cảm và cần thuốc, rồi hỏi một ngày uống mấy lần.",
  [("어서 오세요. 어디가 아프세요?", "뭐 필요하세요?", "Hãy nói bạn bị cảm và cần thuốc.", "cold", ["감기에 걸렸어요. 약 주세요", "감기약 주세요", "감기에 걸렸어요", "감기에 걸렸어요. 약 있어요?"],
    G("감기", "걸렸어요|걸렸습니다|걸려서|걸렸는데|약|감기예요|감기입니다")),
   ("이 약을 드세요.", "이 약이에요. 질문 있으세요?", "Hãy hỏi một ngày uống mấy lần.", "how_often", ["하루에 몇 번 먹어요?", "몇 번 먹어요?", "하루에 몇 번이에요?", "어떻게 먹어요?"],
    G("하루에 몇 번|하루 몇 번|몇 번 먹어요|몇 번 먹습니까|몇 번 먹어야|몇 번 먹으면|몇 번 마셔요|몇 번 마십니까|얼마나 자주|어떻게 먹어요|어떻게 먹습니까|어떻게 먹어야|어떻게 먹으면"))],
  "하루에 세 번, 밥을 먹고 드세요.", "다시 말해 주세요."),
 ("clinic_doctor", "information_exchange", PRAC, "Đi khám bệnh", "Nói với bác sĩ bạn đau đầu và bị ho, từ hôm qua.",
  [("어디가 아프세요?", "어디가 안 좋아요?", "Hãy nói bạn đau đầu và bị ho.", "symptom", ["머리가 아프고 기침을 해요", "머리가 아파요. 기침도 해요", "머리가 아프고 기침이 나요"],
    G("머리|두통", "아파요|아픕니다|아프고|아파서|아픈데|두통", "기침", "해요|합니다|하고|나요|납니다|나고|나와요|있어요|있습니다|심해요")),
   ("언제부터 아팠어요?", "어제부터예요? 오늘부터예요?", "Hãy nói từ hôm qua.", "since", ["어제부터요", "어제부터 아팠어요", "어제부터예요", "어제부터입니다", "어제부터", "어제요", "어제 저녁부터요", "어제 저녁부터예요", "어제 밤부터요", "어제 아침부터요", "어제 오후부터요"],
    G("어제부터|어제 저녁부터|어제 밤부터|어젯밤부터|어제 아침부터|어제 오후부터", "아파요|아픕니다|아팠어요|아팠습니다|그랬어요|시작했어요|했어요|해요|났어요|나요"))],
  "처방전을 드릴게요. 약국에 가세요.", "간호사에게 말하세요."),
 ("call_sick", "information_exchange", CONV, "Gọi điện xin nghỉ ốm", "Gọi cho tổ trưởng: nói bạn là Nam, bạn bị ốm và hôm nay xin nghỉ.",
  [("여보세요?", "네, 여보세요.", "Hãy chào và nói bạn là Nam.", "give_name", ["반장님, 안녕하세요. 남이에요", "남이에요", "여보세요, 남이에요", "안녕하세요. 저는 남이에요", "남입니다"], NAM),
   ("남 씨, 무슨 일이에요?", "왜요?", "Hãy nói bạn bị ốm và hôm nay xin nghỉ.", "sick", ["몸이 아파요. 오늘 쉬고 싶어요", "아파요. 오늘 쉬어도 돼요?", "감기에 걸렸어요. 오늘 쉬고 싶어요"],
    G("쉬고 싶어요|쉬고 싶습니다|쉬고 싶은데|쉬어도 돼요|쉬어도 됩니까|쉬어도 될까요|쉬어도 괜찮아요|쉴게요|쉬겠습니다|쉬어야 해요|쉬어야 돼요|쉬어야 할|쉴 수 있어요|쉴 거예요|휴가 쓸게요|휴가를 쓸게요|휴가 쓰고 싶어요|휴가를 쓰고 싶어요|휴가 낼게요|휴가를 낼게요"),
    [("cannot_come", ["오늘 못 가요", "몸이 아파서 오늘 못 가요", "아파요. 오늘 못 가요"],
      G("못 가요|못 갑니다|못 가겠|못 갈|못 나가요|갈 수 없어요|갈 수 없습니다|갈 수가 없어요|가지 못해요|가지 못합니다|출근 못 해요|일 못 해요|일할 수 없어요"))])],
  "네, 쉬세요. 내일 봐요.", "네, 다시 전화하세요."),
 ("bank_account", "transaction", PRAC, "Ở ngân hàng", "Nói bạn muốn mở tài khoản, rồi đưa thẻ đăng ký người nước ngoài.",
  [("어서 오세요. 어떻게 오셨어요?", "무슨 일이세요?", "Hãy nói bạn muốn mở tài khoản.", "open_account", ["통장을 만들고 싶어요", "계좌를 만들고 싶어요"],
    G("통장|계좌", "만들고 싶어요|만들고 싶습니다|만들고 싶은데|만들러|만들려고|만들 거예요|만들게요|만들어 주세요|만들 수 있어요|열고 싶어요|열고 싶습니다|개설하고 싶어요|개설하고 싶습니다|개설하러|개설하려고")),
   ("신분증 있으세요?", "외국인 등록증 있으세요?", "Hãy đưa thẻ đăng ký người nước ngoài và nói một câu lịch sự.", "hand_over", ["네, 여기 있어요", "여기 있어요", "네, 있어요", "외국인 등록증 여기 있어요", "여기요"],
    G("여기 있어요|여기 있습니다|네 여기요|이거예요|이것입니다|외국인 등록증이요|외국인 등록증이에요|외국인 등록증입니다|" + join("외국인 등록증|외국인 등록증이", "있어요|있습니다")))],
  "감사합니다. 여기에 이름을 쓰세요.", AGAIN),
]
RESERVED = [
 ("cp6_new_colleague", "conversation", CONV, "Đồng nghiệp mới", "Làm quen với một đồng nghiệp ở nhà máy.",
  [("안녕하세요. 저는 민수예요. 새로 왔어요?", "오늘 처음 왔어요?", "Hãy nói đúng vậy, rồi nói tên bạn: Hoa.", "give_name",
    ["네, 호아예요", "네, 저는 호아예요", "네, 제 이름은 호아예요", "호아예요", "저는 호아예요", "호아라고 해요", "저는 호아라고 해요", "네, 처음이에요. 호아예요"],
    G(YES + "|처음|새로|안녕하세요", name("호아", "예요", "화예요", "화입니다", "화라고 해요", "화라고 합니다"))),
   ("호아 씨는 어느 나라 사람이에요?", "고향이 어디예요?", "Hãy nói bạn đến từ Việt Nam.", "give_origin", ["베트남 사람이에요", "베트남에서 왔어요", "베트남이에요"], VIETNAM)],
  "만나서 반갑습니다.", "네, 또 봐요."),
 ("cp6_interview", "information_exchange", CONV, "Phỏng vấn xin việc", "Trả lời hai câu hỏi trong buổi phỏng vấn.",
  [("안녕하세요. 이름이 어떻게 되세요?", "이름을 말해 주세요.", "Hãy chào và nói tên bạn: Nam.", "give_name", ["안녕하세요. 남입니다", "남이에요", "저는 남입니다", "안녕하세요. 저는 남이에요"], NAM),
   ("한국어 하세요?", "한국어 해요?", "Hãy nói bạn nói được một chút.", "little", ["조금 해요", "네, 조금 해요", "한국어를 조금 해요", "조금 할 수 있어요", "조금요", "조금", "조금이요"],
    G(join("조금|조금만|조금씩|약간|조금은", "해요|합니다|할 수 있어요|할 수 있습니다|할 줄 알아요|알아요|압니다|말해요|말합니다|말할 수 있어요|말할 수 있습니다|배웠어요|공부했어요") + "|조금만요|조금이요|약간요"))],
  "알겠습니다. 다음 주에 전화할게요.", "감사합니다."),
 ("cp6_store_pay", "transaction", PRAC, "Trả tiền ở cửa hàng tiện lợi", "Hỏi trả bằng thẻ được không, rồi nói bạn cần hoá đơn.",
  [("모두 팔천이백 원이에요.", "팔천이백 원이에요.", "Hãy hỏi trả bằng thẻ được không.", "card", ["카드로 계산해도 돼요?", "카드 돼요?", "카드로 해도 돼요?", "카드로 할게요", "카드로 돼요?"],
    G("카드", "돼요|됩니까|되나요|될까요|괜찮아요|할 수 있어요|할 수 있습니까|할게요|하겠습니다|계산해도|계산할 수|계산할게요|계산 가능해요|결제해도|결제할 수|결제할게요|결제 가능해요|내도|낼 수|낼게요|받아요|받으세요")),
   ("네, 돼요. 영수증 드릴까요?", "영수증 필요하세요?", "Hãy nói bạn cần hoá đơn.", "receipt", ["네, 영수증 주세요", "네", "예", "주세요", "필요해요", "부탁합니다", "부탁드려요", "영수증요"],
    G(join("영수증|영수증을|영수증이|영수증도|영수증은", "|좀|꼭|하나", GIVE)))],
  "감사합니다. 안녕히 가세요.", AGAIN),
 ("cp6_way_bank", "information_exchange", PRAC, "Tìm ngân hàng", "Hỏi một người lạ ngân hàng ở đâu, rồi cảm ơn.",
  [("네, 무슨 일이세요?", "네, 말씀하세요.", "Hãy hỏi ngân hàng ở đâu.", "ask_way", ["은행이 어디예요?", "실례합니다. 은행이 어디예요?", "은행에 어떻게 가요?"], G("은행", "어디|찾고 있어요|찾아요|근처|" + HOW)),
   ("은행은 역 앞에 있어요. 가까워요.", "역 앞이에요.", "Hãy cảm ơn.", "thank", THANKS, THANK_CONCEPT)],
  "네, 안녕히 가세요.", "죄송합니다. 잘 모르겠어요."),
 ("cp6_clinic_cough", "information_exchange", PRAC, "Ở phòng khám", "Nói với y tá bạn bị ho, và họng bạn không đau.",
  [("어디가 아프세요?", "어디가 안 좋아요?", "Hãy nói bạn bị ho.", "symptom", ["기침을 해요", "기침이 나요", "기침이 많이 나요"], G("기침", "해요|합니다|하고|했어요|나요|납니다|났어요|나와요|나옵니다|있어요|있습니다|심해요|심합니다|많아요")),
   ("목도 아파요?", "목은요?", "Hãy nói họng bạn không đau.", "no_pain", ["아니요, 안 아파요", "안 아파요", "목은 안 아파요", "아니요", "아뇨", "아니오", "아니요, 목은 안 아파요"], G("안 아파요|안 아픕니다|아프지 않아요|아프지 않습니다"),
    [("throat_fine", ["아니요, 괜찮아요", "목은 괜찮아요", "괜찮아요"], G("괜찮아요|괜찮습니다"))])],
  "물을 많이 마시고 쉬세요.", "네, 잠깐만요."),
 ("cp6_call_office", "information_exchange", CONV, "Gọi điện đến công ty", "Xin nói chuyện với anh Min-su; anh ấy không có ở đó, nên bạn sẽ gọi lại.",
  [("여보세요? 안산 공장입니다.", "네, 안산 공장입니다. 말씀하세요.", "Hãy xin nói chuyện với anh Min-su.", "ask_person", ["민수 씨 있어요?", "민수 씨 계세요?", "민수 씨 좀 바꿔 주세요"],
    G("민수", "있어요|있습니까|계세요|계십니까|바꿔 주세요|바꿔 주십시오|통화하고 싶어요|통화하고 싶습니다|통화할 수|이야기하고 싶어요|이야기하고 싶습니다|말하고 싶어요|부탁해요|부탁합니다|부탁드려요|부탁드립니다")),
   ("죄송합니다. 민수 씨는 지금 없어요. 나중에 다시 전화해 주세요.", "지금 없어요.", "Hãy đồng ý gọi lại sau.", "agree", ["네, 다시 전화할게요", "알겠습니다", "네, 나중에 전화할게요", "알겠습니다. 다시 전화할게요", "네", "예"],
    G("전화할게요|전화하겠습니다|전화할 거예요|전화해요|전화드릴게요|전화드리겠습니다|걸게요|걸겠습니다|연락할게요|연락하겠습니다|알겠습니다|알겠어요"))],
  "감사합니다. 안녕히 계세요.", "네, 안녕히 계세요."),
 ("cp6_weekend", "conversation", CONV, "Kể về cuối tuần", "Kể với một đồng nghiệp cuối tuần bạn đã đi đâu và mua gì.",
  [("주말에 뭐 했어요?", "주말에 어디 갔어요?", "Hãy nói bạn đã đi chợ.", "where", ["시장에 갔어요", "주말에 시장에 갔어요", "시장에 갔어요. 재미있었어요"], G("시장", "갔어요|갔습니다|갔다 왔어요|갔다 왔습니다|다녀왔어요|다녀왔습니다|갔었어요")),
   ("시장에서 뭐 샀어요?", "뭐 샀어요?", "Hãy nói bạn đã mua quần áo.", "what", ["옷을 샀어요", "옷 샀어요", "옷을 조금 샀어요", "옷이요", "옷요"], G("옷", "샀어요|샀습니다|샀는데|구매했어요"))],
  "아, 그래요?", "네, 나중에 또 봐요."),
 ("cp6_pharmacy", "transaction", PRAC, "Ở nhà thuốc", "Nói bạn đau bụng, rồi hỏi thuốc bao nhiêu tiền.",
  [("어서 오세요. 뭐 필요하세요?", "어디가 아프세요?", "Hãy nói bạn đau bụng.", "symptom", ["배가 아파요", "배가 많이 아파요", "복통이 있어요", "배탈이 났어요"], G("배", "아파요|아픕니다|아파서|아픈데|아프고")),
   ("이 약을 하루에 두 번 드세요.", "하루에 두 번이에요.", "Hãy hỏi thuốc này bao nhiêu tiền.", "price", ["얼마예요?", "이 약 얼마예요?", "약이 얼마예요?"], G("얼마예요|얼마입니까|얼마죠|얼마인가요|얼마나 해요"))],
  "사천 원이에요.", AGAIN),
 ("a1cap_first_day", "conversation", CONV, "Ngày đầu ở nhà máy", "Trả lời một đồng nghiệp trong ngày đầu đi làm.",
  [("안녕하세요. 오늘 처음 왔어요?", "새로 왔어요?", "Hãy trả lời là đúng.", "confirm", ["네, 처음 왔어요", "네", "예", "네, 오늘 처음이에요", "네, 맞아요"], G("처음|새로|첫날|오늘부터|맞아요|맞습니다|그래요|그렇습니다")),
   ("안전모 있어요?", "안전모가 있어요?", "Hãy nói bạn không có.", "no_helmet", ["아니요, 없어요", "없어요", "죄송합니다. 없어요", "아니요", "아뇨", "아니오", "저는 없어요"],
    G(join("아니요|아뇨|아직|지금|죄송해요|안전모|안전모가|안전모는|안전모도", "|아직|지금", "없어요|없습니다|없는데요") + "|안 가지고|안 가져왔어요|안 가져왔습니다|못 받았어요|안 받았어요"))],
  "그러면 이 안전모를 쓰세요.", "반장님에게 말하세요."),
 ("a1cap_neighbor", "conversation", CONV, "Làm quen với hàng xóm", "Trả lời một người hàng xóm mới: tên và nơi làm việc của bạn.",
  [("안녕하세요. 옆방에 사세요?", "옆방에 살아요?", "Hãy trả lời là đúng, rồi nói tên bạn: Mai.", "give_name",
    ["네, 마이예요", "네, 저는 마이예요", "네, 제 이름은 마이예요", "마이예요", "저는 마이예요", "마이라고 해요", "저는 마이라고 해요"], G(YES + "|살아요|삽니다|안녕하세요", name("마이", "예요"))),
   ("마이 씨는 무슨 일을 하세요?", "어디에서 일하세요?", "Hãy nói bạn làm việc ở nhà máy.", "give_work", ["공장에서 일해요", "저는 공장에서 일해요", "공장에 다녀요", "공장이에요", "공장이요", "공장에서요"],
    G("공장", "일해요|일합니다|일하고 있어요|일하고 있습니다|일을 해요|일을 합니다|다녀요|다닙니다|다니고 있어요|근무해요|근무합니다|직원이에요|직원입니다|근로자예요|근로자입니다|노동자예요|노동자입니다"))],
  "반가워요. 자주 봐요.", "네, 안녕히 계세요."),
 ("a1cap_friend_plan", "conversation", CONV, "Hẹn một người bạn", "Nhận lời hẹn vào Chủ nhật, rồi nói giờ gặp.",
  [("일요일에 시간 있어요?", "일요일에 시간 괜찮아요?", "Hãy nói bạn rảnh.", "accept", ["네, 있어요", "네, 시간 있어요", "시간 있어요", "네, 괜찮아요", "네, 시간 돼요", "네", "예"],
    G(join("시간|시간이|시간도", "|좀", "있어요|있습니다|돼요|됩니다|많아요|많습니다") + "|괜찮아요|괜찮습니다|좋아요|좋습니다|한가해요|한가합니다"),
    [("not_busy", ["안 바빠요", "아니요, 안 바빠요", "약속이 없어요"], G("안 바빠요|안 바쁩니다|바쁘지 않아요|바쁘지 않습니다|약속 없어요|약속이 없어요|약속이 없습니다|일이 없어요"))]),
   ("몇 시에 만날까요?", "몇 시가 좋아요?", "Hãy nói gặp lúc 3 giờ.", "time", ["세 시에 만나요", "세 시 어때요?", "세 시요", "세 시가 좋아요", "세 시", "오후 세 시", "오후 세 시요", "세 시예요"],
    G("세 시에|세 시쯤|세 시쯤에|세 시가|세 시는|세 시 어때요|세 시 좋아요|세 시 괜찮아요", "만나요|만납시다|만날까요|만나고 싶어요|봐요|봅시다|봬요|어때요|어떻습니까|좋아요|좋습니다|괜찮아요|괜찮습니다"))],
  "좋아요. 일요일 세 시에 만나요.", "네, 또 전화해요."),
 ("a1cap_lunch", "conversation", CONV, "Ăn trưa với đồng nghiệp", "Nhận lời ăn trưa với một đồng nghiệp, rồi nói bạn muốn ăn gì.",
  [("열두 시예요. 같이 점심 먹을까요?", "같이 먹어요?", "Hãy nhận lời.", "accept", ["네, 좋아요", "좋아요", "네", "예", "그럼요"],
    G("좋아요|좋습니다|같이 먹어요|네 먹어요|예 먹어요|점심 먹어요|점심을 먹어요|먹읍시다|먹을게요|같이 가요|네 가요|좋아요 가요|먹으러 가요|갑시다|그래요|그럽시다|알겠습니다|물론이에요|물론이죠|물론입니다|배고파요|먹고 싶어요")),
   ("뭐 먹고 싶어요?", "뭐 먹을 거예요?", "Hãy nói bạn muốn ăn mì gói.", "food", ["라면 먹고 싶어요", "라면이 좋아요", "라면요", "라면이요", "라면 먹어요"],
    G("|".join([join("라면|라면을|라면이|라면도", "|제일|같이", "먹고 싶어요|먹고 싶습니다"), join("라면|라면을|라면도", "|같이", "먹을 거예요|먹을게요|먹을래요|먹을까요|먹읍시다|먹어요|좋아해요|주세요"),
                join("라면|라면이|라면도", "|제일", "좋아요|좋습니다"), "라면으로 할게요|라면으로 주세요|라면으로 먹을게요|라면 어때요"])))],
  "좋아요. 같이 가요.", "네, 내일 같이 먹어요."),
]

scen, clips = [], []


# Two words of partner lines that the lexicon does not list whole, heard only and made of taught parts: 옆방 (옆 + 방, one
# word in the standard spelling) and 드시겠어요 (the polite question of 드세요). Checked through the taught word.
PARTNER = {"옆방에": "방에", "드시겠어요": "드세요"}


def add_clip(cid, text, obj, speaker):
    c = clip(cid, "message", [(speaker, " ".join(PARTNER.get(w.rstrip("?."), w) for w in text.split(" ")))], [obj])
    c["segments"][0]["text"] = text
    clips.append(c)


def heard(prompt, variants):
    out, have = [], set()
    for v in variants:
        for x in [v] + fair(prompt, v, INDEX, key=_bare):
            x = re.sub(r"[.?!]+$", "", x.strip())
            k = _bare(x).replace("에요", "예요")  # one sound, one spelling for the spoken fold
            if re.search(r"\d", x) or k in have:
                continue
            check(prompt, x, answer=True)
            have.add(k)
            out.append(x)
    return out


def intents(prompt, first, more, nxt):
    """The expected answers of a learner turn; every intent of a turn goes on to the same node."""
    out = []
    for intent, variants, concepts in [first, *more]:
        if any(re.search(r"[^가-힣 ]", form) for slot in concepts for form in slot):
            sys.exit(f"{intent}: a concept form is Hangul only")
        out.append({"intent": intent, "acceptedVariants": heard(prompt, variants), "requiredConcepts": concepts, "next": nxt})
    return out


for rows, reserved in ((TEACHING, False), (RESERVED, True)):
    for n, (sid, fam, obj, title, goal, steps, end, miss) in enumerate(rows):
        base = f"ko.clip.ix_{sid}"
        # Partner voices alternate (A / B: one device voice, B at a lower pitch).
        speaker = "A" if n % 2 == 0 else "B"
        check_vi(sid, title)
        check_vi(sid, goal)
        nodes = {}
        add_clip(f"{base}_miss", miss, obj, speaker)
        nodes["t_miss"] = {"kind": "terminal", "id": "t_miss", "outcome": "goal_not_met", "text": miss, "clipId": f"{base}_miss"}
        for i, (p, rp, prompt, intent, variants, concepts, *more) in enumerate(steps):
            check_vi(sid, prompt)
            nxt = f"p{i + 1}" if i + 1 < len(steps) else "t_ok"
            add_clip(f"{base}_{i}", p, obj, speaker)
            add_clip(f"{base}_{i}_s", rp, obj, speaker)
            nodes[f"p{i}"] = {"kind": "partner", "id": f"p{i}", "text": p, "clipId": f"{base}_{i}", "rephraseText": rp, "rephraseClipId": f"{base}_{i}_s", "next": f"l{i}"}
            exp = intents(prompt, (intent, variants, concepts), more[0] if more else [], nxt)
            nodes[f"l{i}"] = {"kind": "learner", "id": f"l{i}", "prompt": {"vi": prompt}, "expected": exp, "noMatchNext": f"r{i}", "scored": True}
            nodes[f"r{i}"] = {"kind": "partner", "id": f"r{i}", "text": rp, "clipId": f"{base}_{i}_s", "next": f"l{i}b"}
            nodes[f"l{i}b"] = {"kind": "learner", "id": f"l{i}b", "prompt": {"vi": prompt}, "expected": exp, "noMatchNext": "t_miss", "scored": False}
        add_clip(f"{base}_end", end, obj, speaker)
        nodes["t_ok"] = {"kind": "terminal", "id": "t_ok", "outcome": "goal_met", "text": end, "clipId": f"{base}_end"}
        scen.append({"id": f"ko.scenario.{sid}", "title": {"vi": title}, "goal": {"vi": goal}, "taskFamily": fam, "objectiveRefs": [obj], "startNodeId": "p0",
                     "nodes": nodes, "support": {"allowRepeat": True, "allowRephrase": True}, "reserved": reserved, "sourceRef": "original-project"})

write_jsonl(f"{DRAFTS}/scenarios/OUTPUT.jsonl", scen)
write_jsonl(f"{DRAFTS}/listening/OUTPUT.jsonl", clips, "a")
report()


def ids(step):
    return {r["id"]: r for r in read_jsonl(f"{DRAFTS}/{step}/OUTPUT.jsonl")}


KNOWN = {"clips": ids("listening"), "readings": ids("readings"), "speech": ids("speech"), "writing": ids("writing"), "scenarios": ids("scenarios")}
ASSESS = re.compile(r"\.(cp\d|a1cap|pl)_")
bad = [f"{lesson} {kind} {x}" for lesson, by in REFS.items() for kind, xs in by.items() for x in xs if x not in KNOWN[kind] or KNOWN[kind][x].get("reserved") is True or ASSESS.search(x)]
used = {kind: {x for by in REFS.values() for x in by.get(kind, [])} for kind in KNOWN}
unused = [x for kind in ("speech", "writing", "scenarios") for x, r in KNOWN[kind].items() if not r.get("reserved") and x not in used[kind]]
unused += [x for x in KNOWN["readings"] if not ASSESS.search(x) and x not in used["readings"]]
if bad or unused:
    sys.exit("ko_lesson_refs.py: " + "; ".join(bad + [f"unused {x}" for x in unused]))
print(len(scen), "scenarios", sum(s["reserved"] for s in scen), "reserved", len(clips), "clips", sum(len(s["nodes"]) for s in scen), "nodes", dict(Counter(s["taskFamily"] for s in scen)))
