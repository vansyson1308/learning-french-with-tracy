"""ko-vi speech (P4e session 3), after ja-speech-s4.py: 30 teaching items with model clips (units k-n) and 24 reserved
items for checkpoint 4, the capstone (four give_info items, two in each form) and placement. Recogniser ko-KR.
TOPIK I has no speaking section, so the exam step adds no speech item. Writes content/ko/_drafts/speech/OUTPUT.jsonl
and appends the model clips to listening/OUTPUT.jsonl. The model clips have no asset (device voice, unscored).

Accepted variants: the target, the hand-listed answers, and every fair rendering ko_text.variants gives (저는 dropped
or stated, 제 / 우리, 합쇼체, 안 ⇄ -지 않아요 …), deduplicated without spaces and punctuation. Numbers are Hangul
only: the speech grader spells digits the recogniser writes (1개 → 한 개, 3시 → 세 시, 5,000 → 오천), so a digit
variant would duplicate its Hangul one. 해요체 throughout; 합쇼체 in the set phrases and their renderings.
D-10: CONCEPTS says what an open answer must contain (runs of the grader's tokens, not negated), so 저는, a greeting, an
adverb or a longer sentence around it is fine; WHOLE lists complete answers where a run would let a wrong one through
(a price, a date, the day of the week; 싸요 / 싼 is a run of 비싸요 / 비싼). A bare adjective is not a description.
Answers no spelling of the course shows (나미예요 for 남이에요, 게 for 개: the same sound) stand only in CONCEPTS.
Test answers: review/answers/speech.jsonl.
usage: python -I ko-speech-s4.py <repo root>
"""
import os, re, sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ko_layers import DRAFTS, INDEX, check, check_vi, clip, content_refs, refs, report, write_jsonl  # noqa: E402
from ko_text import _bare, variants as fair  # noqa: E402

OBJ = {"k": "ko.obj.speaking.formulaic", "l": "ko.obj.speaking.self_intro", "m": "ko.obj.speaking.give_info", "n": "ko.obj.speaking.describe"}
FAM = {"k": "formulaic_exchange", "l": "self_introduction", "m": "information_giving", "n": "description"}
REP = "Nghe, rồi nói lại."
SAY = "Hãy nói câu đó bằng tiếng Hàn."
# slug, elicitation, instruction | None (repetition), target, more accepted answers, cue facts | None, emoji | None
TEACHING = {
 "k": [
  ("rep_annyeong", "repetition", None, "안녕하세요.", [], None, None),
  ("greet_leader", "situation_prompt", "Buổi sáng, bạn gặp tổ trưởng ở nhà máy. Hãy chào.", "반장님, 안녕하세요.", ["안녕하세요", "안녕하세요, 반장님", "좋은 아침이에요"], None, None),
  ("rep_sugo", "repetition", None, "수고하셨습니다.", [], None, None),
  ("sugo", "situation_prompt", "Hết ca, mọi người cùng về. Hãy chào đồng nghiệp theo cách ở chỗ làm.", "수고하셨습니다.", ["오늘도 수고하셨습니다"], None, None),
  ("thanks", "situation_prompt", "Một đồng nghiệp giúp bạn khiêng thùng hàng. Hãy cảm ơn.", "감사합니다.", ["고맙습니다", "정말 감사합니다", "고마워요"], None, None),
  ("rep_meonjeo", "repetition", None, "먼저 가보겠습니다.", [], None, None),
  ("leave_first", "situation_prompt", "Ca của bạn đã hết, đồng nghiệp vẫn làm. Hãy xin phép về trước.", "먼저 가보겠습니다.", ["먼저 가보겠습니다. 수고하세요", "수고하세요"], None, None),
  ("sorry", "situation_prompt", "Bạn đến muộn năm phút. Hãy xin lỗi tổ trưởng.", "늦어서 죄송합니다.", ["죄송합니다", "늦었어요. 죄송합니다", "반장님, 죄송합니다"], None, None),
  ("excuse", "situation_prompt", "Bạn muốn hỏi đường một người lạ. Hãy mở lời lịch sự.", "실례합니다.", ["저기요", "저기요, 실례합니다", "죄송합니다", "저기요, 죄송합니다"], None, None),
 ],
 "l": [
  ("rep_cheoeum", "repetition", None, "처음 뵙겠습니다.", [], None, None),
  ("name", "information_prompt", "Bạn tên là Nam. Hãy nói tên của bạn.", "저는 남이에요.", ["제 이름은 남이에요", "처음 뵙겠습니다. 남입니다", "저는 응우옌 남이에요"], [("Tên", "Nam")], None),
  ("from", "information_prompt", "Hãy nói bạn đến từ đâu.", "베트남에서 왔어요.", ["저는 베트남 사람이에요", "베트남 사람이에요"], [("Nước", "Việt Nam")], None),
  ("age", "information_prompt", "Bạn 25 tuổi. Hãy nói tuổi của bạn.", "스물다섯 살이에요.", ["저는 스물다섯 살이에요"], [("Tuổi", "25")], None),
  ("work", "information_prompt", "Bạn làm việc ở nhà máy. Hãy nói bạn làm việc ở đâu.", "공장에서 일해요.", ["저는 공장에서 일해요", "공장에 다녀요", "저는 공장에 다녀요"], [("Nơi làm việc", "nhà máy")], None),
  ("like", "semantic_prompt", "Hãy nói rằng bạn thích bóng đá.", "축구를 좋아해요.", ["축구가 좋아요", "제 취미는 축구예요"], None, "⚽"),
  ("rep_butak", "repetition", None, "잘 부탁드립니다.", [], None, None),
 ],
 "m": [
  ("rep_price", "repetition", None, "오천 원이에요.", [], None, None),
  ("price", "information_prompt", "Một vị khách hỏi giá hộp cơm. Hãy trả lời.", "사천오백 원이에요.", ["도시락은 사천오백 원이에요"], [("Giá", "4.500 won")], None),
  ("time", "information_prompt", "Có người hỏi giờ. Hãy trả lời.", "여덟 시예요.", ["지금 여덟 시예요"], [("Giờ", "8 giờ")], "🕗"),
  ("rep_half", "repetition", None, "세 시 반이에요.", [], None, None),
  ("day", "information_prompt", "Hôm nay là thứ Hai. Hãy nói hôm nay là thứ mấy.", "오늘은 월요일이에요.", ["월요일이에요"], [("Hôm nay", "thứ Hai")], None),
  ("birthday", "information_prompt", "Sinh nhật của bạn là ngày 10 tháng 5. Hãy nói ngày sinh nhật của bạn.", "제 생일은 오월 십일이에요.", ["오월 십일이에요", "생일은 오월 십일이에요"], [("Sinh nhật", "ngày 10 tháng 5")], "🎂"),
  ("tickets", "information_prompt", "Ở ga, bạn mua vé. Hãy nói bạn muốn hai vé.", "표 두 장 주세요.", ["두 장 주세요", "표 두 장이요"], [("Số vé", "2")], "🎫"),
 ],
 "n": [
  ("rep_keoyo", "repetition", None, "이 상자는 커요.", [], None, None),
  ("box", "picture_prompt", "Nhìn hình: cái thùng to. " + SAY, "상자가 커요.", ["큰 상자예요"], None, "📦"),
  ("car", "picture_prompt", "Nhìn hình: chiếc ô tô đắt tiền. " + SAY, "자동차가 비싸요.", ["비싼 자동차예요"], None, "🚗"),
  ("cat", "picture_prompt", "Nhìn hình: con mèo nhỏ. " + SAY, "고양이가 작아요.", ["작은 고양이예요"], None, "🐈"),
  ("rep_past", "repetition", None, "어제 영화를 봤어요.", [], None, None),
  ("weekend", "semantic_prompt", "Hãy nói: cuối tuần trước bạn đã đi Busan.", "지난 주말에 부산에 갔어요.", ["주말에 부산에 갔어요", "저는 주말에 부산에 갔어요"], None, None),
  ("tomorrow", "semantic_prompt", "Hãy nói: ngày mai bạn sẽ gặp bạn bè.", "내일 친구를 만날 거예요.", ["내일 친구를 만나요"], None, None),
 ],
}
# slug, unit, elicitation, instruction, target, more accepted answers, cue facts, emoji
RESERVED = [
 ("cp4_greet_evening", "k", "situation_prompt", "Buổi tối, bạn gặp hàng xóm trước ký túc xá. Hãy chào.", "안녕하세요.", [], None, None),
 ("cp4_thanks_water", "k", "situation_prompt", "Một đồng nghiệp đưa cho bạn một cốc nước. Hãy cảm ơn.", "감사합니다.", ["고맙습니다", "고마워요"], None, None),
 ("cp4_sorry_cup", "k", "situation_prompt", "Bạn làm rơi cốc của đồng nghiệp. Hãy xin lỗi.", "죄송합니다.", ["미안해요", "정말 죄송합니다"], None, None),
 ("cp4_name_lan", "l", "information_prompt", "Bạn tên là Lan. Hãy nói tên của bạn.", "저는 란이에요.", ["제 이름은 란이에요"], [("Tên", "Lan")], None),
 ("cp4_vietnamese", "l", "situation_prompt", "Có người hỏi quốc tịch của bạn. Hãy trả lời rằng bạn là người Việt.", "베트남 사람이에요.", ["베트남에서 왔어요"], None, None),
 ("cp4_job", "l", "information_prompt", "Bạn là nhân viên công ty. Hãy nói bạn làm nghề gì.", "저는 회사원이에요.", ["제 직업은 회사원이에요", "직업은 회사원이에요"], [("Công việc", "nhân viên công ty")], None),
 ("cp4_price_tea", "m", "information_prompt", "Một vị khách hỏi giá chai trà. Hãy trả lời.", "천오백 원이에요.", ["차는 천오백 원이에요"], [("Giá", "1.500 won")], None),
 ("cp4_time_ten", "m", "information_prompt", "Có người hỏi giờ. Hãy trả lời.", "열 시예요.", ["지금 열 시예요"], [("Giờ", "10 giờ")], None),
 ("cp4_day_friday", "m", "information_prompt", "Hôm nay là thứ Sáu. Hãy nói hôm nay là thứ mấy.", "오늘은 금요일이에요.", ["금요일이에요"], [("Hôm nay", "thứ Sáu")], None),
 ("cp4_tickets_three", "m", "information_prompt", "Ở ga, bạn mua vé. Hãy nói bạn muốn ba vé.", "표 세 장 주세요.", ["세 장 주세요", "표 세 장이요"], [("Số vé", "3")], None),
 ("cp4_desc_dog", "n", "picture_prompt", "Nhìn hình: con chó to. " + SAY, "개가 커요.", ["큰 개예요"], None, "🐕"),
 ("cp4_desc_room", "n", "picture_prompt", "Nhìn hình: căn phòng nhỏ. " + SAY, "방이 작아요.", ["작은 방이에요"], None, "🛏️"),
 ("cp4_desc_bike", "n", "picture_prompt", "Nhìn hình: chiếc xe đạp rẻ. " + SAY, "자전거가 싸요.", ["싼 자전거예요"], None, "🚲"),
 ("cp4_desc_bag", "n", "picture_prompt", "Nhìn hình: cái túi đắt tiền. " + SAY, "가방이 비싸요.", ["비싼 가방이에요"], None, "👜"),
 ("cp4_congrats", "k", "situation_prompt", "Hôm nay là sinh nhật của một đồng nghiệp. Hãy chúc mừng.", "생일 축하합니다.", ["축하합니다"], None, "🎉"),
 ("cp4_work_store", "l", "information_prompt", "Bạn làm việc ở cửa hàng tiện lợi. Hãy nói bạn làm việc ở đâu.", "편의점에서 일해요.", ["저는 편의점에서 일해요", "편의점에 다녀요", "저는 편의점에 다녀요"], [("Nơi làm việc", "cửa hàng tiện lợi")], None),
 ("a1cap_time_nine", "m", "information_prompt", "Có người hỏi giờ. Hãy trả lời.", "아홉 시예요.", ["지금 아홉 시예요"], [("Giờ", "9 giờ")], None),
 ("a1cap_price_coffee", "m", "information_prompt", "Một vị khách hỏi giá cà phê. Hãy trả lời.", "이천 원이에요.", ["커피는 이천 원이에요"], [("Giá", "2.000 won")], None),
 ("a1cap_day_sunday", "m", "information_prompt", "Hôm nay là Chủ nhật. Hãy nói hôm nay là thứ mấy.", "오늘은 일요일이에요.", ["일요일이에요"], [("Hôm nay", "Chủ nhật")], None),
 ("a1cap_birthday", "m", "information_prompt", "Sinh nhật của bạn là ngày 20 tháng 9. Hãy nói ngày sinh nhật của bạn.", "제 생일은 구월 이십일이에요.", ["구월 이십일이에요", "생일은 구월 이십일이에요"], [("Sinh nhật", "ngày 20 tháng 9")], None),
 ("pl_hello", "k", "situation_prompt", "Buổi trưa, bạn gặp một người quen trên phố. Hãy chào.", "안녕하세요.", [], None, None),
 ("pl_name_minh", "l", "information_prompt", "Bạn tên là Minh. Hãy nói tên của bạn.", "저는 민이에요.", ["제 이름은 민이에요"], [("Tên", "Minh")], None),
 ("pl_age", "l", "information_prompt", "Bạn 30 tuổi. Hãy nói tuổi của bạn.", "서른 살이에요.", ["저는 서른 살이에요"], [("Tuổi", "30")], None),
 ("pl_big_car", "n", "picture_prompt", "Nhìn hình: chiếc ô tô to. " + SAY, "자동차가 커요.", ["큰 자동차예요"], None, "🚙"),
]


# ---------------------------------------------------------------- D-10: what an open answer must contain
def G(*groups):
    """One slot per argument; the forms of a slot separated by |."""
    return [g.split("|") for g in groups]


HELLO = G("안녕하세요|안녕하십니까|좋은 아침")
THANKS = G("감사합니다|감사해요|감사드립니다|고맙습니다|고마워요")
VIETNAM = G("베트남 사람이에요|베트남 사람입니다|베트남인이에요|베트남인입니다|베트남이에요|베트남입니다|베트남에서 왔어요|베트남에서 왔습니다|베트남에서 온 사람이에요|베트남에서 온 사람입니다"
            "|베트남 하노이에서 왔어요|베트남 하노이에서 왔습니다|베트남 호찌민에서 왔어요|베트남 호찌민에서 왔습니다|베트남 다낭에서 왔어요|베트남 다낭에서 왔습니다")
WORK = "일해요|일합니다|일하고 있어요|일하고 있습니다|일을 해요|일을 합니다|일을 하고 있어요|근무해요|근무합니다|근무하고 있어요"
BIG, SMALL, DEAR = "커요|큽니다|큰|크네요|크고", "작아요|작습니다|작은|작네요|작고", "비싸요|비쌉니다|비싼|비싸네요"


def name(n, heard):
    """A name with the copula or -(이)라고 하다; `heard`: how a recogniser that does not know the name may write it."""
    return G("|".join([f"{n}이에요", f"{n}입니다", f"{n}이라고 해요", f"{n}이라고 합니다", f"{n}인데요", f"{heard}예요"]))


def tickets(n):
    return G("|".join(f"{t} {n} 장" for t in ("표", "표를", "티켓", "티켓을", "차표", "기차표", "승차권")),
             "주세요|주십시오|부탁합니다|부탁해요|부탁드립니다|부탁드려요|사고 싶어요|사고 싶습니다|살게요")


CONCEPTS = {
 "k_greet_leader": HELLO, "cp4_greet_evening": G("안녕하세요|안녕하십니까|좋은 저녁"), "pl_hello": G("안녕하세요|안녕하십니까|오랜만이에요|오랜만입니다"),
 "k_sugo": G("수고하셨습니다|수고하셨어요|수고했어요|수고했습니다|수고 많으셨습니다|수고 많으셨어요|수고 많았어요|고생하셨습니다|고생하셨어요|고생 많으셨습니다|고생 많으셨어요"),
 "k_thanks": THANKS, "cp4_thanks_water": THANKS,
 "k_leave_first": G("먼저 가보겠습니다|먼저 가볼게요|먼저 가겠습니다|먼저 갈게요|먼저 퇴근하겠습니다|먼저 퇴근할게요|먼저 들어가겠습니다|먼저 들어가보겠습니다|먼저 들어갈게요"
                    "|먼저 들어가볼게요|먼저 나가겠습니다|먼저 나갈게요|먼저 실례하겠습니다|먼저 실례할게요"),
 "k_sorry": G("죄송합니다|죄송해요"), "cp4_sorry_cup": G("죄송합니다|죄송해요|미안합니다|미안해요"),
 "k_excuse": G("실례합니다|실례하겠습니다|실례지만|실례하지만|저기요|죄송한데|죄송하지만|길 좀 물어볼게요|길 좀 물을게요"),
 "cp4_congrats": G("생일|생신", "축하합니다|축하해요|축하드립니다|축하드려요"),
 "l_name": name("남", "나미"), "cp4_name_lan": name("란", "라니"), "pl_name_minh": name("민", "미니"),
 "l_from": VIETNAM, "cp4_vietnamese": [VIETNAM[0] + ["베트남 국적이에요", "베트남 국적입니다"]],
 "l_age": G("스물다섯 살이에요|스물다섯 살입니다|스물다섯 살이요|스물다섯이에요|스물다섯입니다|이십오 세예요|이십오 세입니다"),
 "pl_age": G("서른 살이에요|서른 살입니다|서른 살이요|서른이에요|서른입니다|삼십 세예요|삼십 세입니다"),
 "l_work": G("공장에서", WORK), "cp4_work_store": G("편의점에서", WORK),
 "cp4_job": G("회사원이에요|회사원입니다|회사 직원이에요|회사 직원입니다|회사에 다녀요|회사에 다닙니다|회사에 다니고 있어요|회사에서 일해요|회사에서 일합니다|회사에서 일하고 있어요"),
 "l_like": G("축구", "좋아해요|좋아합니다|좋아요|좋습니다"),
 "m_time": G("여덟 시예요|여덟 시입니다|여덟 시요|여덟 시 정각"), "cp4_time_ten": G("열 시예요|열 시입니다|열 시요|열 시 정각"),
 "a1cap_time_nine": G("아홉 시예요|아홉 시입니다|아홉 시요|아홉 시 정각"),
 "m_tickets": tickets("두"), "cp4_tickets_three": tickets("세"),
 "n_box": G("상자|박스", BIG), "n_car": G("자동차|차", DEAR), "n_cat": G("고양이|새끼 고양이", SMALL), "pl_big_car": G("자동차|차", BIG),
 "cp4_desc_dog": G("개|강아지|게가|게는|게예요|게입니다|게 커요", BIG), "cp4_desc_room": G("방", SMALL + "|좁아요|좁습니다|좁은|좁네요"), "cp4_desc_bag": G("가방", DEAR),
 "n_weekend": G("지난 주말|지난주 주말|저번 주말", "부산", "갔어요|갔습니다|갔다 왔어요|갔다 왔습니다|다녀왔어요|다녀왔습니다|갔었어요"),
 "n_tomorrow": G("내일", "친구", "만날 거예요|만날 겁니다|만날 것입니다|만나요|만납니다|만날게요|볼 거예요|볼 겁니다"),
}


def price(amount, *thing):
    """Whole answers to a price question: the thing named, pointed at, or left out."""
    return [f"{t} {amount} 원{e}".strip() for t in ("", *thing, "이거", "이거는", "이건", "이것은", "가격은") for e in ("이에요", "입니다", "이요")]


def weekday(d):
    return [f"{t} {d}{e}".strip() for t in ("", "오늘은", "오늘이", "오늘") for e in ("이에요", "입니다", "이요")]


def birthday(day):
    return ([f"{t} {day}{e}".strip() for t in ("", "제 생일은", "제 생일이", "저의 생일은", "내 생일은", "생일은", "생일이", "저는 생일이") for e in ("이에요", "입니다", "이요")]
            + [f"{day}이 제 생일{e}" for e in ("이에요", "입니다")] + [f"{t}{day}에 태어났{e}" for t in ("", "저는 ") for e in ("어요", "습니다")])


WHOLE = {
 "k_excuse": ["저, 죄송합니다"],
 "cp4_thanks_water": ["잘 마시겠습니다", "잘 마실게요"],
 "cp4_congrats": [f"{a}축하{b}" for a in ("", "정말 ", "진심으로 ") for b in ("합니다", "해요", "드립니다", "드려요")],
 "pl_hello": ["반갑습니다", "반가워요"],
 "m_price": price("사천오백", "도시락은", "도시락이", "도시락", "이 도시락은", "이 도시락이"),
 "cp4_price_tea": price("천오백", "차는", "차가", "차", "이 차는", "이 차가", "차 한 병에", "차 한 병은", "녹차는", "녹차가"),
 "a1cap_price_coffee": price("이천", "커피는", "커피가", "커피", "이 커피는", "이 커피가", "커피 한 잔에", "커피 한 잔은"),
 "m_day": weekday("월요일"), "cp4_day_friday": weekday("금요일"), "a1cap_day_sunday": weekday("일요일"),
 "m_birthday": birthday("오월 십일"), "a1cap_birthday": birthday("구월 이십일"),
 "m_tickets": [f"두 장 {x}" for x in ("주세요", "주십시오", "좀 주세요", "부탁합니다", "부탁해요", "부탁드립니다", "사고 싶어요", "살게요")] + ["두 장이요", "티켓 두 장이요"],
 "cp4_tickets_three": [f"세 장 {x}" for x in ("주세요", "주십시오", "좀 주세요", "부탁합니다", "부탁해요", "부탁드립니다", "사고 싶어요", "살게요")] + ["세 장이요", "티켓 세 장이요"],
 "cp4_desc_bike": [f"{n} {a}{v}" for n in ("자전거가", "자전거는", "자전거", "이 자전거는", "이 자전거가") for a in ("", "아주 ", "정말 ", "너무 ", "진짜 ") for v in ("싸요", "쌉니다")]
 + ["자전거가 싸네요", "이 자전거는 싸네요"] + [f"{d}싼 자전거{e}" for d in ("", "이거 ", "이거는 ", "이건 ", "이것은 ", "아주 ") for e in ("예요", "입니다")] + ["싼 자전거가 있어요", "싼 자전거가 있습니다"],
}


def prompt(instr, facts, emoji):
    p = {"instruction": {"vi": instr}}
    if facts:
        p["cueFacts"] = [{"label": {"vi": a}, "value": b} for a, b in facts]
    if emoji:
        p["cueEmoji"] = emoji
    return p


def heard_as(x):
    """The spoken fold of two spellings (ko.ts foldSpokenKorean): 에요 = 예요, 시 반 = 시 삼십 분."""
    return re.sub(r"시반(?=$|[은이에예입])", "시삼십분", _bare(x).replace("에요", "예요"))


def accepted(instr, target, more, whole):
    """The target without its final mark, the hand-listed answers and their fair renderings (no digits), and the answers
    of WHOLE as they stand."""
    out, have = [], set()
    for x in [x for v in [target] + list(more) for x in [v] + fair(instr or "", v, INDEX, key=_bare)] + whole:
        x = re.sub(r"[.?!]+$", "", x.strip())
        if re.search(r"\d", x) or heard_as(x) in have:
            continue
        have.add(heard_as(x))
        out.append(x)
    return out


def item(slug, u, elic, instr, target, more, facts, emoji, reserved, model):
    sid = f"ko.speak.{slug}"
    rep = elic == "repetition"
    check(sid, target)
    check_vi(sid, instr or REP)
    for a, b in facts or []:
        check_vi(sid, a)
        check_vi(sid, b)
    variants = accepted(instr, target, more, WHOLE.get(slug, []))
    for v in variants:
        check(sid, v, answer=True)
    concepts = CONCEPTS.get(slug)
    if any(re.search(r"[^가-힣 ]", form) for slot in concepts or [] for form in slot):
        sys.exit(f"{sid}: a concept form is Hangul only")
    lex = refs(target)
    evidence = [] if rep else [i for i in content_refs(target) if i in lex]
    return {"id": sid, "taskFamily": FAM[u], "elicitationType": elic, "prompt": prompt(instr or REP, facts, emoji), "target": target,
            "acceptedVariants": variants, **({"requiredConcepts": concepts} if concepts else {}), "objectiveRefs": [OBJ[u]], "lexemeRefs": lex, "evidenceLexemeRefs": evidence,
            "assistancePolicy": {"allowContextualBias": rep, "revealTargetAfterAttempts": None if rep or reserved else 2}, "scoredEligibility": not rep,
            "modelAudioRef": model, "recognitionLocale": "ko-KR", "allowedAttempts": 2, "reserved": reserved, "sourceRef": "original-project"}


items, clips = [], []
for u, rows in TEACHING.items():
    for i, (slug, elic, instr, target, more, facts, emoji) in enumerate(rows):
        cid = f"ko.clip.u{u}_model_{slug}"
        items.append(item(f"{u}_{slug}", u, elic, instr, target, more, facts, emoji, False, cid))
        clips.append(clip(cid, "word_phrase", [("B" if i % 3 == 2 else "A", target)], [OBJ[u]]))
for slug, u, elic, instr, target, more, facts, emoji in RESERVED:
    items.append(item(slug, u, elic, instr, target, more, facts, emoji, True, None))

stray = (set(CONCEPTS) | set(WHOLE)) - {i["id"].split(".")[-1] for i in items}
if stray:
    sys.exit(f"CONCEPTS / WHOLE name no item: {sorted(stray)}")
write_jsonl(f"{DRAFTS}/speech/OUTPUT.jsonl", items)
write_jsonl(f"{DRAFTS}/listening/OUTPUT.jsonl", clips, "a")
report()
print(len(items), "items", sum(i["reserved"] for i in items), "reserved", len(clips), "clips", dict(Counter(i["taskFamily"] for i in items)))
