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
from ko_spoken import _NAMES, CARD, elsewhere, FACTORY, GLAD, THANKS, VIETNAM, WORK, G, ask_be, ask_for, be, join, name, say, way, works_at, yes  # noqa: E402
from ko_text import _bare, variants as fair  # noqa: E402

CONV, PRAC = "ko.obj.interaction.everyday_conversation", "ko.obj.interaction.practical_needs"


FREE = join("시간", "있어요|있습니다|돼요|됩니다|많아요|괜찮아요") + "|있어요|있습니다|돼요|됩니다|괜찮아요|괜찮습니다|좋아요|좋습니다|한가해요|한가합니다|쉬어요|쉽니다|만나요"
OTHER_SUNDAY = join("다음|다음 주", "일요일") + "|일요일 바빠요|일요일 바쁩니다|일요일에 바빠요|일요일에는 바빠요|일요일에 일해요|일요일에도 일해요|일요일에는 일해요|일요일에 일이 있어요|일요일에 약속이 있어요"
CLOTHES = "옷|바지|치마|티셔츠|셔츠|청바지|원피스|코트"
BOUGHT = "샀어요|샀습니다|샀는데|샀는데요|샀고"
OTHER_THINGS = "신발|가방|과일|양말|모자|바지|치마|티셔츠|셔츠|화장품|책|음식|운동화|선물|빵|고기"
OFF = say("쉬다", "shall want can can? may? must will if")
LEAVE = say("휴가~ 쓰다|휴가~ 내다|연차~ 쓰다|연차~ 내다", "shall want may? can? will must")
NOT_COME = "못 가요|못 갑니다|못 가겠어요|못 가겠습니다|못 갈|못 나가요|못 나갑니다"
TODAY = join("오늘|오늘은|오늘만|오늘하고|오늘이랑|오늘과|오늘부터", "|내일|내일까지|내일도|하루|하루만")
THANK = ["감사합니다", "감사해요", "고맙습니다", "고마워요"]
AGAIN = "죄송합니다. 다시 말해 주세요."
YES = "네|예|맞아요|맞습니다"
# a yes to an offer said as thanks (네, 괜찮아요 is a no); whole answers, so that nothing else can stand behind them
YES_THANKS = ["네, 감사합니다", "네, 고맙습니다", "네, 고마워요", "네, 좋아요"]
# after 네, 저는: who the newcomer is, never just 저는 (네, 저는 처음이 아닙니다 · 네, 저는 어제 왔어요)
NEWCOMER = join("저는|제 이름은", "|".join([*(name(n) for n in _NAMES), VIETNAM, "새로|신입|오늘"]))
NAM = G(name("남", "나미예요"))
# the order in two pieces: whole answers only, because 비빔밥 하나, 불고기 둘 holds the same words
PIECES = [f"비빔밥 주세요. {n}" for n in ("두 개요", "두 개 주세요", "두 그릇 주세요", "두 그릇이요")] + [f"비빔밥이요. {n}" for n in ("두 개요", "두 개 주세요")] + ["두 개 주세요, 비빔밥", "두 그릇 주세요, 비빔밥"]
# id, family, objective, title, goal, steps [(partner, rephrase, learner prompt, intent, variants, concepts, more)], end, miss
# more (optional): [(intent, variants, concepts[, refused runs of its own | None])], other right answers judged on their own. An answer with a negation in
# it (안 바빠요) switches the grader's negation check off for its whole intent, so it never shares one with 괜찮아요.
# A little of something that is not Korean.
OTHER_LITTLE = "|".join(f"{x} {y}" for x in ("영어", "베트남어", "베트남말", "중국어", "일본어", "러시아어", "프랑스어", "태국어", "음식", "요리", "운동", "수영", "일") for y in ("조금", "좀"))
TEACHING = [
 ("store_bag", "transaction", PRAC, "Ở cửa hàng tiện lợi", "Nói bạn cần một cái túi, rồi nói bạn trả bằng thẻ.",
  [("어서 오세요. 봉투 필요하세요?", "봉투 드릴까요?", "Hãy nói bạn cần một cái túi.", "need_bag",
    ["네, 봉투 하나 주세요", "네", "예", "주세요", "하나 주세요", "한 장 주세요", "하나만 주세요", "한 개 주세요", "필요해요", "하나 필요해요", "한 장 필요해요", "부탁합니다", "부탁해요", "부탁드려요", "하나 부탁드려요", "하나만 부탁드려요", "하나만 부탁합니다", "한 장 부탁드려요", "하나 부탁합니다", "한 장 부탁합니다", "봉투요", "봉투 하나요", "하나요", *YES_THANKS],
    G(ask_for("봉투|봉지", "|하나|하나만|한 장|한 개") + "|" + join("봉투|봉지", "|하나|한 장", say("사다", "shall want")))),
   ("모두 칠천 원이에요.", "칠천 원이에요.", "Hãy nói bạn trả bằng thẻ.", "card", ["카드로 할게요", "카드로 계산할게요", "카드로 계산해요", "카드요", "카드", "카드로 돼요?", "카드 돼요?"],
    G(CARD + "|카드로요|카드요|카드예요|카드입니다|카드 여기 있어요|카드 여기 있습니다|여기 카드"))],
  "네, 감사합니다. 안녕히 가세요.", AGAIN),
 ("restaurant_order", "transaction", PRAC, "Gọi món ở quán ăn", "Nói bạn đi hai người, rồi gọi hai bát cơm trộn.",
  [("어서 오세요. 몇 분이세요?", "모두 몇 분이세요?", "Hãy nói bạn đi hai người.", "two_people", ["두 명이에요", "두 명이요", "두 명", "둘이에요", "두 사람이에요"],
    G(join("두 명|두 사람|두 분", "이에요|입니다|이요|요|인데요|인데|이고|이고요|왔어요|왔습니다|이서 왔어요|이서 왔습니다|자리|앉을 자리 있어요|앉을 자리 있습니까|앉을 자리 있나요|앉을 수 있어요|앉을 수 있습니까|앉을 수 있을까요|들어갈 수 있어요|있어요|돼요|됩니까|될까요|가능해요|가능합니까|앉고 싶어요")
      + "|둘이 왔어요|둘이 왔습니다|둘이서 왔어요|둘이서 왔습니다|둘인데|둘이에요|둘이요|둘입니다|이 인이요|이 인이에요|이 인입니다")),
   ("이쪽으로 앉으세요. 뭐 드릴까요?", "뭐 드시겠어요?", "Hãy gọi hai bát cơm trộn.", "order", ["비빔밥 두 개 주세요", "비빔밥 두 그릇 주세요", "비빔밥 둘 주세요", "비빔밥 두 개요", "비빔밥 두 개", *PIECES],
    G("|".join([join("비빔밥|비빔밥을|비빔밥으로|비빔밥만", "|좀", "두 개|두 그릇|둘|이 인분"), join("두 개|두 그릇", "비빔밥", "주세요|주십시오|부탁합니다|부탁해요")])))],
  "네, 비빔밥 두 개요. 잠깐만요.", AGAIN),
 ("ask_station", "information_exchange", PRAC, "Hỏi đường đến ga", "Hỏi một người lạ ga ở đâu, rồi cảm ơn.",
  [("네, 무슨 일이세요?", "네, 말씀하세요.", "Hãy hỏi ga ở đâu.", "ask_way", ["역이 어디예요?", "실례합니다. 역이 어디예요?", "역에 어떻게 가요?"], way("역|기차역|지하철역|전철역")),
   ("똑바로 가서 오른쪽으로 가세요.", "오른쪽이에요.", "Hãy cảm ơn.", "thank", THANK, G(THANKS))],
  "네, 안녕히 가세요.", "죄송합니다. 잘 모르겠어요."),
 ("subway_transfer", "information_exchange", PRAC, "Đổi tàu điện ngầm", "Hỏi nhân viên nhà ga đi Toà thị chính thế nào, rồi nhắc lại tuyến tàu.",
  [("네, 말씀하세요.", "무슨 일이세요?", "Hãy hỏi đi đến Toà thị chính thế nào.", "ask_route", ["시청에 어떻게 가요?", "시청은 어떻게 가요?", "시청에 가고 싶어요", "시청에 어떻게 가야 해요?"],
    way("시청|시청역", "몇 호선|몇 번|뭐 타고|뭘 타고|무엇을 타고|뭐 타요")),
   ("다음 역에서 2호선으로 갈아타세요.", "2호선이에요.", "Hãy nhắc lại tuyến tàu để chắc chắn.", "repeat", ["이호선이요", "이호선이에요", "이호선으로 갈아타요"], G("이호선"))],
  "네, 맞아요.", "다시 말해 주세요."),
 ("pharmacy", "transaction", PRAC, "Ở nhà thuốc", "Nói bạn bị cảm và cần thuốc, rồi hỏi một ngày uống mấy lần.",
  [("어서 오세요. 어디가 아프세요?", "뭐 필요하세요?", "Hãy nói bạn bị cảm và cần thuốc.", "cold", ["감기에 걸렸어요. 약 주세요", "감기약 주세요", "감기약이요", "감기에 걸렸어요. 약 있어요?"],
    G("|".join([join("감기에|감기|감기가", "걸렸어요|걸렸습니다|걸려서|걸렸는데|걸렸으니까|걸렸거든요|걸린 것 같아요"), join("감기|감기가", "심해요|심합니다|심해서|심한데|있어요|있습니다|있어서"), be("감기"), "감기인데|감기 때문에|감기약"]),
      "|".join([ask_for("약", "|하나|한 개"), "약 있어요|약이 있어요|약 있습니까|약 있나요|약이요", say("약~ 사다", "now want shall will try go")]))),
   ("이 약을 드세요.", "이 약이에요. 질문 있으세요?", "Hãy hỏi một ngày uống mấy lần.", "how_often", ["하루에 몇 번 먹어요?", "몇 번 먹어요?", "하루에 몇 번이에요?", "하루에 몇 번", "하루 몇 번", "몇 번이에요?", "몇 번이요", "몇 번요", "어떻게 먹어요?"],
    G("몇 번|몇 번씩|얼마나 자주|어떻게", say("먹다|마시다", "now? must? if shall lets") + "|" + ask_be("몇 번") + "|몇 번요"))],
  "하루에 세 번, 밥을 먹고 드세요.", "다시 말해 주세요."),
 ("clinic_doctor", "information_exchange", PRAC, "Đi khám bệnh", "Nói với bác sĩ bạn đau đầu và bị ho, từ hôm qua.",
  [("어디가 아프세요?", "어디가 안 좋아요?", "Hãy nói bạn đau đầu và bị ho.", "symptom", ["머리가 아프고 기침을 해요", "머리가 아파요. 기침도 해요", "머리가 아프고 기침이 나요"],
    G("머리|두통", "아파요|아픕니다|아프고|아파서|아픈데|두통", "기침", "해요|합니다|하고|나요|납니다|나고|나와요|있어요|있습니다|심해요")),
   ("언제부터 아팠어요?", "어제부터예요? 오늘부터예요?", "Hãy nói từ hôm qua.", "since", ["어제부터요", "어제부터 아팠어요", "어제부터예요", "어제부터입니다", "어제부터", "어제요", "어제 저녁부터요", "어제 저녁부터예요", "어제 밤부터요", "어제 아침부터요", "어제 오후부터요", "어제 점심부터요", "어젯밤부터요", "어젯밤부터예요", "어젯밤부터입니다", "어제부터인데요"],
    G("어제부터|어제 저녁부터|어제 밤부터|어젯밤부터|어제 아침부터|어제 점심부터|어제 오후부터", "어제부터 했어요|어제부터 했습니다|" + join("두통|열|기침|통증", "있어요|있습니다|있었어요|있었습니다") + "|심해요|심했어요|아파서|아파요|아픕니다|아팠어요|아팠습니다|그랬어요|시작했어요|시작했습니다|났어요|났습니다|나요|납니다|" + say("기침~하다|기침도 하다", "now past")),
    [("since_bad", ["어제부터 안 좋았어요", "어제부터 안 좋아요"],
      G(join("어제부터|어제 저녁부터|어제 밤부터|어젯밤부터|어제 아침부터", "|계속|몸이", "안 좋았어요|안 좋아요|안 좋았습니다|안 좋습니다")))])],
  "처방전을 드릴게요. 약국에 가세요.", "간호사에게 말하세요."),
 ("call_sick", "information_exchange", CONV, "Gọi điện xin nghỉ ốm", "Gọi cho tổ trưởng: nói bạn là Nam, bạn bị ốm và hôm nay xin nghỉ.",
  [("여보세요?", "네, 여보세요.", "Hãy chào và nói bạn là Nam.", "give_name", ["반장님, 안녕하세요. 남이에요", "남이에요", "여보세요, 남이에요", "안녕하세요. 저는 남이에요", "남입니다"], NAM),
   ("남 씨, 무슨 일이에요?", "왜요?", "Hãy nói bạn bị ốm và hôm nay xin nghỉ.", "sick", ["몸이 아파요. 오늘 쉬고 싶어요", "아파요. 오늘 쉬어도 돼요?", "감기에 걸렸어요. 오늘 쉬고 싶어요"],
    G(OFF + "|쉬어야 할|쉬어야겠어요|" + join("오늘|오늘은|오늘만|오늘 하루", "|".join(f"쉬고 {d}" for d in ("내일", "모레", "다음 주에", "다음 주부터", *(f"{d}요일{e}" for d in "월화수목금토일" for e in ("에", "부터"))))) + "|" + LEAVE),
    [("cannot_come", ["오늘 못 가요", "몸이 아파서 오늘 못 가요", "아파요. 오늘 못 가요", "오늘 일을 못 해요", "못 가요", "못 갑니다"],
      G("|".join([join("오늘|오늘은|회사에|회사|공장에|공장|일하러|출근하러|아파서|아파요|걸려서|나서|죄송합니다|죄송해요|저는", NOT_COME + "|" + say("가다", "cannot") + "|갈 수가 없어요"),
                  join("일|일을|출근|출근을|근무", "못 해요|못 합니다|못 하겠어요|못 하겠습니다|못 할"), say("일~하다|일~ 하다|출근~하다", "cannot")]))),
     # today, with or without tomorrow: judged without the runs of NOT_TODAY
     ("sick_today", ["오늘하고 내일 쉬고 싶어요"], G(join(TODAY, OFF)), None),
     ("not_today_either", ["오늘하고 내일 못 가요"], G(join(TODAY, "|회사에|출근", NOT_COME + "|못 해요|못 합니다")), None)])],
  "네, 쉬세요. 내일 봐요.", "네, 다시 전화하세요."),
 ("bank_account", "transaction", PRAC, "Ở ngân hàng", "Nói bạn muốn mở tài khoản, rồi đưa thẻ đăng ký người nước ngoài.",
  [("어서 오세요. 어떻게 오셨어요?", "무슨 일이세요?", "Hãy nói bạn muốn mở tài khoản.", "open_account", ["통장을 만들고 싶어요", "계좌를 만들고 싶어요"],
    G("통장|계좌", "|".join([say("만들다|개설하다|열다", "want can? may? will shall give try go lets"), "만들러|개설하러|개설이요|필요해요|필요합니다"]))),
   ("신분증 있으세요?", "외국인 등록증 있으세요?", "Hãy đưa thẻ đăng ký người nước ngoài và nói một câu lịch sự.", "hand_over", ["네, 여기 있어요", "여기 있어요", "네, 있어요", "외국인 등록증 여기 있어요", "여기요", "이거예요", "네, 가져왔어요", "네, 가지고 왔어요", "네, 가지고 있어요"],
    G("|".join([join("네|예|여기요|외국인 등록증|외국인 등록증이|등록증|등록증이|신분증", "여기 있어요|여기 있습니다"), join("여기 있어요|여기 있습니다", "감사합니다|외국인 등록증"),
                "네 여기요|이거예요|이것입니다|여기 외국인 등록증|여기 등록증|여기 신분증", be("외국인 등록증"), be("등록증"), be("신분증"), join("있어요|있습니다", "여기|여기요"),
                join("외국인 등록증|등록증|신분증", "있어요|있습니다|드릴게요|드리겠습니다|가지고 있어요|가지고 있습니다|가지고 왔어요|가지고 왔습니다|가져왔어요|가져왔습니다")])))],
  "감사합니다. 여기에 이름을 쓰세요.", AGAIN),
]
RESERVED = [
 ("cp6_new_colleague", "conversation", CONV, "Đồng nghiệp mới", "Làm quen với một đồng nghiệp ở nhà máy.",
  [("안녕하세요. 저는 민수예요. 새로 왔어요?", "오늘 처음 왔어요?", "Hãy nói đúng vậy, rồi nói tên bạn: Hoa.", "give_name",
    ["네, 호아예요", "네, 저는 호아예요", "네, 제 이름은 호아예요", "호아예요", "저는 호아예요", "호아라고 해요", "저는 호아라고 해요", "네, 처음이에요. 호아예요"],
    G(YES + "|처음 왔어요|처음 왔습니다|처음이에요|처음입니다|새로 왔어요|새로 왔습니다|안녕하세요|" + GLAD, name("호아", "화예요", "화입니다", "화라고 해요", "화라고 합니다"))),
   ("호아 씨는 어느 나라 사람이에요?", "고향이 어디예요?", "Hãy nói bạn đến từ Việt Nam.", "give_origin", ["베트남 사람이에요", "베트남에서 왔어요", "베트남이에요", "베트남이요"], G(VIETNAM))],
  "만나서 반갑습니다.", "네, 또 봐요."),
 ("cp6_interview", "information_exchange", CONV, "Phỏng vấn xin việc", "Trả lời hai câu hỏi trong buổi phỏng vấn.",
  [("안녕하세요. 이름이 어떻게 되세요?", "이름을 말해 주세요.", "Hãy chào và nói tên bạn: Nam.", "give_name", ["안녕하세요. 남입니다", "남이에요", "저는 남입니다", "안녕하세요. 저는 남이에요"], NAM),
   ("한국어 하세요?", "한국어 해요?", "Hãy nói bạn nói được một chút.", "little", ["조금 해요", "네, 조금 해요", "한국어를 조금 해요", "조금 할 수 있어요", "조금 배웠어요", "조금 공부했어요", "조금만 해요", *[f"{a} {b}" for a in ("조금", "조금만", "약간") for b in ("해요", "합니다", "할 수 있어요", "할 수 있습니다", "할 줄 알아요", "할 줄 압니다", "말할 수 있어요", "말할 수 있습니다", "알아요", "배웠어요")], "약간요", "조금요", "조금", "조금이요", "조금만요"],
    G("|".join([join("한국어|한국어를|한국어는|한국말|한국말을|네|예|저는|아직|아주|하지만", "조금|좀|조금씩|조금만|약간"), join("아니요|아뇨|아니오", "조금|조금만|약간"), be("조금"), join("조금|조금만", "해요|합니다|할 수 있어요|할 수 있습니다|할 수 있지만|할 줄 알아요|할 줄 압니다")]),
      "|".join([say("하다|말하다", "now can on"), "할 줄 알아요|할 줄 압니다|할 수 있지만|하지만", say("알다", "now"), say("배우다|공부하다", "past on now"), be("조금")])),
    # 못 in it: judged on its own (an answer with a negation switches the check off for its whole intent)
    [("little_only", ["잘 못해요. 조금 해요", "아직 잘 못해요. 조금 해요", "잘 못하지만 조금 해요"], G(join("|한국어|한국어를|한국말|한국말을", "조금밖에", "못해요|못합니다|몰라요|모릅니다") + "|"
         + join("잘 못해요|잘 못합니다|잘 못하지만|못해요|못하지만|못하는데|잘 못하는데", "조금|조금만|조금은", "해요|합니다|할 수 있어요|할 수 있습니다|할 줄 알아요|말해요|알아요|배웠어요")), OTHER_LITTLE)])],
  "알겠습니다. 다음 주에 전화할게요.", "감사합니다."),
 ("cp6_store_pay", "transaction", PRAC, "Trả tiền ở cửa hàng tiện lợi", "Hỏi trả bằng thẻ được không, rồi nói bạn cần hoá đơn.",
  [("모두 팔천이백 원이에요.", "팔천이백 원이에요.", "Hãy hỏi trả bằng thẻ được không.", "card", ["카드로 계산해도 돼요?", "카드 돼요?", "카드로 해도 돼요?", "카드로 할게요", "카드로 돼요?"],
    G(CARD)),
   ("네, 돼요. 영수증 드릴까요?", "영수증 필요하세요?", "Hãy nói bạn cần hoá đơn.", "receipt", ["네, 영수증 주세요", "네", "예", "주세요", "필요해요", "부탁합니다", "부탁해요", "부탁드려요", "하나 주세요", "영수증요", "영수증이요", *YES_THANKS],
    G("|".join([ask_for("영수증", "|하나|꼭|한 장"), join("영수증도|영수증은", "|좀|꼭", "주세요|주십시오|필요해요|필요합니다|부탁합니다|부탁해요|부탁드려요|부탁드립니다"),
                say("영수증~ 받다", "want shall")])))],
  "감사합니다. 안녕히 가세요.", AGAIN),
 ("cp6_way_bank", "information_exchange", PRAC, "Tìm ngân hàng", "Hỏi một người lạ ngân hàng ở đâu, rồi cảm ơn.",
  [("네, 무슨 일이세요?", "네, 말씀하세요.", "Hãy hỏi ngân hàng ở đâu.", "ask_way", ["은행이 어디예요?", "실례합니다. 은행이 어디예요?", "은행에 어떻게 가요?"], way("은행")),
   ("은행은 역 앞에 있어요. 가까워요.", "역 앞이에요.", "Hãy cảm ơn.", "thank", THANK, G(THANKS))],
  "네, 안녕히 가세요.", "죄송합니다. 잘 모르겠어요."),
 ("cp6_clinic_cough", "information_exchange", PRAC, "Ở phòng khám", "Nói với y tá bạn bị ho, và họng bạn không đau.",
  [("어디가 아프세요?", "어디가 안 좋아요?", "Hãy nói bạn bị ho.", "symptom", ["기침을 해요", "기침이 나요", "기침이 많이 나요"], G("|".join([join("기침|기침 감기|기침하고 열|기침이랑 열|기침과 열|기침하고 콧물|기침이랑 콧물", "|".join([say("하다|나다", "now on past"), "하고|해서|나고|나서|때문에|나와요|나옵니다|있어요|있습니다|있고|있어서|심해요|심합니다|심하고|심해서|많아요|많습니다|멈추지 않아요"])), "기침이요"])),
    [("not_stopping", ["기침이 안 멈춰요", "기침이 계속 안 멈춰요"], G(join("기침|기침이", "안 멈춰요|안 멈춥니다|멈추지 않아요|멈추지 않습니다")))]),
   ("목도 아파요?", "목은요?", "Hãy nói họng bạn không đau.", "no_pain", ["아니요, 안 아파요", "안 아파요", "목은 안 아파요", "아니요", "아뇨", "아니오", "아니요, 목은 안 아파요", "안 아파요. 괜찮아요"], G("|".join([join("목은|목이|목도|목|아니요|아뇨|아니오|지금은", "|전혀|하나도|많이|별로", "안 아파요|안 아픕니다|안 아프고|아프지 않아요|아프지 않습니다"),
                 "아니요 기침만|아뇨 기침만|아니오 기침만"])),
    [("throat_fine", ["아니요, 괜찮아요", "목은 괜찮아요", "괜찮아요"], G(join("목은|목이|목도|목|아니요|아뇨|아니오", "|아직|지금은", "괜찮아요|괜찮습니다")))])],
  "물을 많이 마시고 쉬세요.", "네, 잠깐만요."),
 ("cp6_call_office", "information_exchange", CONV, "Gọi điện đến công ty", "Xin nói chuyện với anh Min-su; anh ấy không có ở đó, nên bạn sẽ gọi lại.",
  [("여보세요? 안산 공장입니다.", "네, 안산 공장입니다. 말씀하세요.", "Hãy xin nói chuyện với anh Min-su.", "ask_person", ["민수 씨 있어요?", "민수 씨 계세요?", "민수 씨 좀 바꿔 주세요"],
    G("민수", "|".join(["있어요|있습니까|있나요|계세요|계십니까|계시나요|부탁해요|부탁합니다|부탁드려요|부탁드립니다", say("바꾸다", "give"),
                      say("통화~하다|전화~하다|이야기~하다|말하다", "want can? may?")]))),
   ("죄송합니다. 민수 씨는 지금 없어요. 나중에 다시 전화해 주세요.", "지금 없어요.", "Hãy đồng ý gọi lại sau.", "agree", ["네, 다시 전화할게요", "알겠습니다", "네, 나중에 전화할게요", "알겠습니다. 다시 전화할게요", "네", "예", "네, 안녕히 계세요"],
    G("|".join([say("전화~하다|전화~드리다|전화~ 걸다|걸다|연락~하다|연락~드리다", "shall"),
                join("다시|나중에|이따가|이따|오후에|내일|네|예", say("전화~하다|전화~드리다|걸다|연락~하다", "now will") + "|할게요|하겠습니다"), "그럴게요|그러겠습니다|그렇게 할게요|그렇게 하겠습니다|알겠습니다|알겠어요", yes(THANKS)])))],
  "감사합니다. 안녕히 계세요.", "네, 안녕히 계세요."),
 ("cp6_weekend", "conversation", CONV, "Kể về cuối tuần", "Kể với một đồng nghiệp cuối tuần bạn đã đi đâu và mua gì.",
  [("주말에 뭐 했어요?", "주말에 어디 갔어요?", "Hãy nói bạn đã đi chợ.", "where", ["시장에 갔어요", "주말에 시장에 갔어요", "시장에 갔어요. 재미있었어요", "시장이요", "시장요", "시장에요", "시장"], G("시장에|시장으로|" + join("시장", say("가다|다녀오다|갔다 오다", "past")), say("가다|다녀오다|갔다 오다", "past") + "|갔었어요|갔었습니다|갔는데|갔다가|갔고|갔고요"),
    [("went_and", ["시장에 가서 옷을 샀어요"], G("시장에 가서|시장 가서", say("사다|먹다|보다|놀다|만나다|하다", "past")))]),
   ("시장에서 뭐 샀어요?", "뭐 샀어요?", "Hãy nói bạn đã mua quần áo.", "what", ["옷을 샀어요", "옷 샀어요", "옷을 조금 샀어요", "옷이요", "옷요", "옷", "옷이에요"], G("|".join([join(CLOTHES, "|한 벌|두 벌|세 벌|한 장|두 장|세 장|만 원에|이만 원에|삼만 원에|오만 원에|하나|한 개|두 개|몇 벌|시장에서|거기에서|거기서|싸게", BOUGHT), join("옷|바지|치마", "하고|", OTHER_THINGS, "샀어요|샀습니다"), join("옷이랑|옷과|바지랑|바지와", OTHER_THINGS, "샀어요|샀습니다"), join("옷", "하고|이랑", "|".join(f"{a}{e}" for a in ("모자", "바지", "가방", "신발", "양말", "과일") for e in ("하고", "이랑" if a in ("가방", "신발", "양말", "과일") else "랑")), "신발|가방|모자|양말|과일|바지", "샀어요|샀습니다"),
                     join(CLOTHES, "예뻐서|싸서|좋아서|필요해서|예쁜데 싸서", BOUGHT), join("옷|바지|치마", "사고", "신발|가방|과일|양말|모자|바지|음식|책|빵", "샀어요|샀습니다"), join(CLOTHES, "구매했어요|구매했습니다")])))],
  "아, 그래요?", "네, 나중에 또 봐요."),
 ("cp6_pharmacy", "transaction", PRAC, "Ở nhà thuốc", "Nói bạn đau bụng, rồi hỏi thuốc bao nhiêu tiền.",
  [("어서 오세요. 뭐 필요하세요?", "어디가 아프세요?", "Hãy nói bạn đau bụng.", "symptom", ["배가 아파요", "배가 많이 아파요", "복통이 있어요", "배탈이 났어요", "배탈 났어요"], G("|".join([join("배|배하고 머리|배랑 머리|머리하고 배|배 속", "아파요|아픕니다|아팠어요|아팠습니다|아파서|아픈데|아프고"), join("배탈", "났어요|났습니다|나서|난 것 같아요")])),
    [("unwell", ["배가 안 좋아요"], G(join("배가|배|속이|속", "|좀|너무", "안 좋아요|안 좋습니다|안 좋은데요|안 좋아서")))]),
   ("이 약을 하루에 두 번 드세요.", "하루에 두 번이에요.", "Hãy hỏi thuốc này bao nhiêu tiền.", "price", ["얼마예요?", "이 약 얼마예요?", "약이 얼마예요?"], G("얼마예요|얼마입니까|얼마죠|얼마인가요|얼마나 해요"))],
  "사천 원이에요.", AGAIN),
 ("a1cap_first_day", "conversation", CONV, "Ngày đầu ở nhà máy", "Trả lời một đồng nghiệp trong ngày đầu đi làm.",
  [("안녕하세요. 오늘 처음 왔어요?", "새로 왔어요?", "Hãy trả lời là đúng.", "confirm", ["네, 처음 왔어요", "네", "예", "네, 오늘 처음이에요", "네, 맞아요"], G("|".join([join("처음", "왔어요|왔습니다|왔는데요|이에요|입니다|이요|인데요|일해요|일합니다|출근했어요|출근했습니다|출근해요|온 날"), join("새로", "왔어요|왔습니다|온|들어왔어요|들어왔습니다|들어온"), "첫날|오늘부터|맞아요|맞습니다|그래요|그렇습니다|안녕하세요 네|안녕하세요 예",
                yes("안녕하세요|안녕하십니까|처음 뵙겠습니다", NEWCOMER, GLAD, join("|오늘", "왔어요|왔습니다|시작했어요|시작했습니다"))])),
    # today named: another day beside it is when the speaker came to Korea
    [("first_today", ["오늘 처음이에요"], G(join("오늘|오늘이", "처음 왔어요|처음 왔습니다|처음이에요|처음입니다|처음 일해요|처음 출근했어요|첫날이에요|첫날입니다|첫날이요")), None)]),
   ("안전모 있어요?", "안전모가 있어요?", "Hãy nói bạn không có.", "no_helmet", ["아니요, 없어요", "없어요", "죄송합니다. 없어요", "아니요", "아뇨", "아니오", "저는 없어요", "없는데요", "아니요, 필요해요", "없어요. 필요해요", *[f"{a}{b} 없어요" for a in ("", "아니요, ") for b in ("저", "전")], "미안해요, 없어요", "미안합니다, 없어요"],
    G("|".join([join("아니요|아뇨|아직|지금|죄송해요|죄송합니다|미안해요|미안합니다|죄송하지만|미안하지만|죄송한데|저는|저도|하나도|안전모|안전모가|안전모는|안전모도", "|아직|지금", "없어요|없습니다|없는데요"), "없어요 안전모|없습니다 안전모", ask_for("안전모", "|하나"),
                "안 가지고|안 가져왔어요|안 가져왔습니다|못 받았어요|못 받았습니다|안 받았어요|안 받았습니다"])))],
  "그러면 이 안전모를 쓰세요.", "반장님께 말씀하세요."),
 ("a1cap_neighbor", "conversation", CONV, "Làm quen với hàng xóm", "Trả lời một người hàng xóm mới: tên và nơi làm việc của bạn.",
  [("안녕하세요. 옆방에 사세요?", "옆방에 살아요?", "Hãy trả lời là đúng, rồi nói tên bạn: Mai.", "give_name",
    ["네, 마이예요", "네, 저는 마이예요", "네, 제 이름은 마이예요", "마이예요", "저는 마이예요", "마이라고 해요", "저는 마이라고 해요"], G(YES + "|살아요|삽니다|그래요|안녕하세요|" + GLAD, name("마이"))),
   ("마이 씨는 무슨 일을 하세요?", "어디에서 일하세요?", "Hãy nói bạn làm việc ở nhà máy.", "give_work", ["공장에서 일해요", "저는 공장에서 일해요", "공장에 다녀요", "공장이에요", "공장이요", "공장에서요", "공장"],
    works_at("공장", FACTORY))],
  "반가워요. 자주 봐요.", "네, 안녕히 계세요."),
 ("a1cap_friend_plan", "conversation", CONV, "Hẹn một người bạn", "Nhận lời hẹn vào Chủ nhật, rồi nói giờ gặp.",
  [("일요일에 시간 있어요?", "일요일에 시간 괜찮아요?", "Hãy nói bạn rảnh.", "accept", ["네, 있어요", "네, 시간 있어요", "시간 있어요", "네, 괜찮아요", "네, 시간 돼요", "네", "예", "있어요", "있습니다", "네, 돼요", "네, 왜요?", "그럼요", "물론이죠", "물론이에요", "네, 그럼요", "네, 물론이죠"],
    G("|".join([join("시간|시간이|시간도", "|좀|많이", "있어요|있습니다|돼요|됩니다|많아요|많습니다"), "괜찮아요|괜찮습니다|좋아요|좋습니다|한가해요|한가합니다",
                be("쉬는 날"), join("일요일에|일요일은|일요일에는|일요일|그날|그날은|저는|네|예", "쉬어요|쉽니다"), yes("만나요|만납시다|만날까요")])),
    [("sunday", ["일요일 좋아요", "일요일 괜찮아요"], G(join("일요일|일요일에|일요일은|일요일에는", FREE)), OTHER_SUNDAY),
     ("not_busy", ["안 바빠요", "아니요, 안 바빠요", "약속이 없어요"], G("안 바빠요|안 바쁩니다|바쁘지 않아요|바쁘지 않습니다|약속 없어요|약속이 없어요|약속이 없습니다|일이 없어요|일 없어요|일 안 해요|일을 안 해요|일 안 합니다|일하지 않아요|일하지 않습니다"))]),
   ("몇 시에 만날까요?", "몇 시가 좋아요?", "Hãy nói gặp lúc 3 giờ.", "time", ["세 시에 만나요", "세 시 어때요?", "세 시요", "세 시가 좋아요", "세 시", "오후 세 시", "오후 세 시요", "세 시예요"],
    G("세 시에|세 시쯤|세 시쯤에|세 시가|세 시는|세 시로|세 시 어때요|세 시 좋아요|세 시 괜찮아요",
      "|".join([say("만나다", "now will shall lets want if can can?"), say("보다", "now lets will"), "만납시다|봅시다|봬요|뵐게요|어때요|어떻습니까|좋아요|좋습니다|괜찮아요|괜찮습니다|로 해요|로 할까요|로 합시다|로 할게요"])))],
  "좋아요. 일요일 세 시에 만나요.", "네, 또 전화해요."),
 ("a1cap_lunch", "conversation", CONV, "Ăn trưa với đồng nghiệp", "Nhận lời ăn trưa với một đồng nghiệp, rồi nói bạn muốn ăn gì.",
  [("열두 시예요. 같이 점심 먹을까요?", "같이 먹어요?", "Hãy nhận lời.", "accept", ["네, 좋아요", "좋아요", "네", "예", "그럼요", "먹고 싶어요"],
    G("|".join(["좋아요|좋습니다|좋지요|좋죠|그래요|그럽시다|알겠습니다|물론이에요|물론이죠|물론입니다|갑시다|먹읍시다|먹으러 가요|배고파요|배고픕니다|배가 고파요|배가 고픕니다",
                join("같이|점심|점심을|네|예|저도|좋아요", say("먹다", "now shall lets want")), join("같이|네|예|좋아요|네 지금", say("가다", "now lets")), join("식당에|어디로|어디에", "갈까요|가요"),
                yes(THANKS, "뭐 먹을까요|뭘 먹을까요|뭐 먹어요|어디에서|어디서")]))),
   ("뭐 먹고 싶어요?", "뭐 먹을 거예요?", "Hãy nói bạn muốn ăn mì gói.", "food", ["라면 먹고 싶어요", "라면이 좋아요", "라면요", "라면이요", "저는 라면요", "저는 라면이요", "라면", "라면이에요", "라면 먹어요"],
    G("|".join([join("라면|라면을|라면이|라면도", "|제일|같이", say("먹다", "want")), join("라면|라면을|라면도", "|같이", say("먹다", "now will shall lets") + "|먹읍시다|먹으러 가요|먹으러 갑시다|좋아해요|주세요"),
                join("라면|라면이|라면도", "|제일", "좋아요|좋습니다"), join("라면으로", "할게요|하겠습니다|주세요|먹을게요|할래요"), "라면 어때요|" + join("라면하고|라면이랑", "김밥|비빔밥|밥")])))],
  "좋아요. 같이 가요.", "네, 내일 같이 먹어요."),
]

# (scenario, learner turn) -> runs that take a concept match away: a right phrase about the wrong day or thing
# (refusedConcepts). Whole answers are not touched.
DAYS = [d + "요일" for d in "월화수목금토일"]
NOT_TODAY = join("|".join(["내일", "내일부터", "모레", "주말에", "다음 주에", "다음 주", *(d + e for d in DAYS for e in ("", "에"))]), "|하루|하루만|회사에|회사|출근|일|아파서|몸이 아파서|감기에 걸려서|병원에 가서|병원에 가야 해서|집에서|집에서 하루", "쉬고|쉬어도|쉴|쉴게요|쉬어요|쉬겠습니다|쉬어야|쉬면|휴가|연차|못")
REFUSED = {
 ("restaurant_order", 0): "두 명하고|두 명이랑|두 명과|두 명 아이|두 명 어른|두 명 어린이|아이 두 명|한 명 어른 두 명|세 명|네 명|다섯 명|열두 명|두 명 한 명|두 명이고 아이|두 명인데 아이|아이 한 명|아이 하나|아이하고 어른|아이랑 어른",
 ("ask_station", 0): elsewhere("역|기차역|지하철역|전철역"), ("subway_transfer", 0): elsewhere("시청|시청역"), ("cp6_way_bank", 0): elsewhere("은행"),
 ("cp6_interview", 1): OTHER_LITTLE + "|" + join("못해요|못합니다|못하지만", "조금|조금만"),
 ("call_sick", 1): NOT_TODAY,
 # 네, 지난주에 한국에 왔어요. 오늘 처음이에요 is right
 ("a1cap_first_day", 0): join("작년|작년에|지난달|지난달에|지난주|지난주에|어제|그저께|그제|며칠 전에", "왔어요|왔습니다|처음|새로|시작했어요|시작했습니다|들어왔어요|일했어요|첫날|부터"),
 # free on the other day; 토요일은 바빠요. 일요일은 괜찮아요 and 토요일은 시간이 없지만 일요일은 시간이 있어요 are right
 ("a1cap_friend_plan", 0): join("|".join(d + e for d in ("오늘", "내일", "모레", "다음 주", "평일", *DAYS[:6]) for e in ("", "에", "에는")), "|더", FREE) + "|" + OTHER_SUNDAY,
}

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


def intents(prompt, first, more, nxt, refused):
    """The expected answers of a learner turn; every intent of a turn goes on to the same node."""
    out = []
    for intent, variants, concepts, *own in [first, *more]:
        refused_here = own[0] if own else refused
        if any(re.search(r"[^가-힣 ]", form) for slot in concepts for form in slot):
            sys.exit(f"{intent}: a concept form is Hangul only")
        out.append({"intent": intent, "acceptedVariants": heard(prompt, variants), "requiredConcepts": concepts, **({"refusedConcepts": refused_here.split("|")} if refused_here else {}), "next": nxt})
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
            exp = intents(prompt, (intent, variants, concepts), more[0] if more else [], nxt, REFUSED.get((sid, i)))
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
