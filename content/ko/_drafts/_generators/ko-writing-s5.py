"""ko-vi writing (P4e session 3), after ja-writing-s5.py: guided and open tasks of units o-r, and 16 reserved tasks for
checkpoint 5 and the capstone (four short messages, two in each form). Exam writing tasks are added by the exam step
(TOPIK I has no writing section, so none). Writes content/ko/_drafts/writing/OUTPUT.jsonl.

Slots after the first review pass. How the app reads an answer (src/lib/writing/rubric.ts, src/lib/languages/ko.ts):
a slot is a run of the answer's tokens (course words, single syllables, whole numbers), and spacing does not count;
between two tokens of a slot the learner may put a particle, a degree adverb or one of the thing (한 개, 한 잔) (음악 좋아해요 also
finds 음악을 아주 좋아해요); a run right after 안 / 못 or right before -지 않다, 아니다 is negated and does not count,
except in a slot marked cueProvided. Hence:
- a slot is a statement (베트남에서 왔어요, 남이에요), not a noun a wrong sentence could hold too; the nouns that stay
  bare (오늘, 토요일, 영화) stand beside a slot for the verb. Only a bare cue fact is cueProvided;
- the model's own phrase comes first, then the shortest wording: 술 안 마셔요 finds 술을, 술은 and 술도 안 마셔요;
- a listed phrase carries its 합쇼체 (slot(); ko-check-answers.py rule 10), a question the question form, a proposal
  -(으)ㅂ시다, and the endings a learner is likely to use; a word put between two parts (지금, 혼자, 버스로) is listed
  when the app does not know it as an insertion;
- a variant may use a word the course does not show (직장, 슈퍼마켓). Every word of every variant is looked up; one that
  is in neither the lexicon nor ANSWER_WORDS / ANSWER_NOUNS stops the generator, so a typing slip cannot hide there;
- every guided slot is repeatable: each variant is by itself a right way to say the point, and Korean repeats the noun
  where Vietnamese uses a pronoun. maxTokens (about three to four times the model) limits a list of guesses;
- the validator reads the model without the course's words, one token per spaced word: minTokens and the model's own
  phrases are written for both readings.
What no slot can see, since a rubric only asks for something to be there: a wrong subject beside a right sentence
(동생이 아파요 for 아파요), the order of two events, the number in 침대가 두 개 있어요, a wrong particle.

Model answers are 해요체 (합쇼체 in set phrases). Names are cue facts in Vietnamese spelling with the Hangul spelling
the answer uses; a form is filled in with Hangul and digits, as its instruction says. No requireSentenceVerbs: a ko
verb is an ending, not a token. usage: python -I ko-writing-s5.py <repo root>
"""
import os, re, sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ko_layers import DRAFTS, INDEX, PROBLEMS, check, check_vi, content_refs, report, write_jsonl  # noqa: E402
from ko_text import _bare, _eu, _formal, _formal_forms, _past, aeo, ends_in_consonant  # noqa: E402

PROFILE, SENT, MSG, FORM = "ko.obj.writing.personal_info", "ko.obj.writing.phrases_sentences", "ko.obj.writing.short_message", "ko.obj.writing.form_filling"


# ---------------------------------------------------------------- building blocks
def x(*groups):
    """Every combination of the groups' parts, joined with spaces ("" = nothing): x(["안산에"], ["", "지금"], ["살아요"])."""
    out = [""]
    for g in groups:
        out = [f"{a} {b}".strip() for a in out for b in g]
    return out


def cop(noun, name=False, plain=False):
    """The noun as a predicate: 이에요 / 예요, 입니다, 이고; a name also 인데, (이)라고 해요 / 합니다; plain adds the bare noun."""
    c = ends_in_consonant(noun)
    out = ([noun] if plain else []) + [noun + t for t in (("이에요", "입니다", "이고") if c else ("예요", "입니다", "고", "이고"))]
    return out + ([noun + "인데"] + [noun + ("이라고 " if c else "라고 ") + v for v in ("해요", "합니다", "하고", "불러 주세요")] if name else [])


def now(lemma):
    return [aeo(lemma) + "요", _formal(lemma)]


def past(lemma):
    return [_past(lemma) + "어요", _past(lemma) + "습니다"]


def plan(lemma):
    """What the writer is going to do: -(으)ㄹ 거예요 / 겁니다, -(으)ㄹ게요, -겠습니다, -(으)ㄹ 것 같아요."""
    r = _eu(lemma, "ㄹ")
    return [f"{r} 거예요", f"{r} 겁니다", _eu(lemma, "ㄹ게요"), lemma[:-1] + "겠습니다", lemma[:-1] + "겠어요", f"{r} 것 같아요", f"{r} 것 같습니다", f"{r} 것 같은데", f"{r} 것 같은데요"]


def link(lemma, adj=False):
    """The verb before a second clause: -아서, -(으)니까, -고, -는데 / -(으)ㄴ데."""
    s = lemma[:-1]
    return [aeo(lemma) + "서", _eu(lemma, "니까"), s + "고", (_eu(lemma, "ㄴ") if adj else s + "는") + "데"]


def ing(lemma):
    return [lemma[:-1] + e for e in ("고 있어요", "고 있습니다")]


# ---------------------------------------------------------------- what several tasks ask for
def name(n):
    return cop(n, name=True)


def age(attr, plain, sino, who):
    """스물세 살이에요, 스물셋이에요, 23세예요; 이십삼 살 stays wrong (two number systems is a lesson)."""
    return cop(f"{attr} 살") + cop(plain) + cop(f"{sino} 세") + cop(f"{attr} 살 베트남 사람", plain=True) + cop(f"{attr} 살 {who}", plain=True) + [f"{attr} 살 됐어요"]


# Whom one lives with (somebody else only goes along, languages/other-person.ts).
HOUSEHOLD = "친구 친구들 가족 부모님 언니 누나 오빠 형 동생 남편 아내 동료".split()


def lives(city):
    company = [n + e for n in HOUSEHOLD for e in (("하고", "이랑", "과") if ends_in_consonant(n) else ("하고", "랑", "와"))]
    return (x([f"{city}에", f"{city}에서"], company, ["살아요", "살고 있어요"]) + x([f"{city}에", f"{city}에서", city, f"{city}시에", f"{city}시에서"], now("살다") + ing("살다")) + x([f"{city}에", f"{city}에서"], ["지금", "혼자"], now("살다") + ing("살다")) + x([f"{city} 기숙사에", f"{city}에 있는 기숙사에"], now("살다"))
            + [f"{city}에 사는"] + x(["집", "사는 곳", "도시"], cop(city)[:2]) + x(["집"], [f"{city}에 있어요", f"{city}에 있습니다"]))


FROM = (x(["베트남에서", "베트남 하노이에서", "베트남 호찌민에서", "베트남 다낭에서", "베트남에서 한국에", "베트남에서 작년에", "베트남에서 올해"], past("오다") + ["왔고", "왔는데", "온"])
        + cop("베트남 사람") + ["베트남 사람인", "베트남 출신이에요", "베트남 출신입니다", "베트남 출신이고", "베트남인이에요", "베트남인입니다", "베트남 남자예요", "베트남 남자입니다",
                               "베트남 여자예요", "베트남 여자입니다"]
        + x(["고향", "나라", "우리나라", "국적"], cop("베트남", plain=True)[:3]))
# A greeting is one slot realized once: 반장님, 안녕하세요 is one greeting (the name of address is not a variant).
GREET = ["안녕하세요", "안녕하십니까", "좋은 아침이에요", "좋은 아침입니다", "수고하십니다", "수고 많으십니다"]
# To the team leader: 죄송하다 (or the formal 미안합니다), not 미안해요, which is for equals.
SORRY = ["죄송합니다", "죄송해요", "죄송하지만", "죄송한데", "미안합니다"]
AILING = now("아프다") + past("아프다") + link("아프다", True)
UNWELL = x(["몸"], ["안 좋아요", "안 좋습니다", "안 좋아서", "안 좋고", "안 좋은데", "좋지 않아요", "좋지 않습니다", "좋지 않아서"])
COLD = (x(["감기에", "감기"], past("걸리다") + ["걸려서", "걸렸는데", "걸렸으니까", "걸린 것 같아요", "걸린 것 같습니다"]) + cop("감기")
        + ["감기라서", "감기 때문에", "감기 심해요", "감기 심합니다", "감기 심해서", "감기 있어요", "감기 있습니다", "감기가 들었어요", "감기 들었어요", "감기가 들어서", "감기 들어서"])
SICK = AILING + UNWELL + COLD + ["열이 나요", "열이 납니다", "열이 나서", "열이 있어요", "열이 있습니다", "두통이 있어요", "두통이 있습니다", "배탈이 났어요", "배탈이 났습니다", "기침을 해요", "기침을 합니다", "몸살이 났어요", "몸살 났어요", "몸살이 나서", "몸살 나서", "몸살이에요", "몸살입니다"]
# A question carries its mark, so its 합쇼체 is a question too (쉬어도 됩니까, never the permission 쉬어도 됩니다).
MAY = ["돼요?", "될까요?", "되나요?", "되겠습니까?", "괜찮아요?", "괜찮을까요?"]
CAN = ["수 있어요?", "수 있을까요?", "수 있나요?", "수 있겠습니까?"]
CANNOT = ["수 없어요", "수 없습니다", "수 없을 것 같아요", "수 없을 것 같습니다"]
# Asking whether one may take the day off.
ASK_OFF = (x(["쉬어도", "안 가도", "일 안 해도", "출근 안 해도", "휴가 써도", "연차 써도", "휴가 내도", "연차 내도"], MAY)
           + x(["쉴", "휴가 쓸", "연차 쓸", "휴가 받을", "휴가 낼", "연차 낼"], CAN) + ["쉬면 안 될까요?", "쉬면 안 돼요?", "쉬고 싶어요", "쉬고 싶습니다", "쉬고 싶은데", "쉬게 해 주세요", "쉬게 해 주십시오"]
           + x(["휴가", "연차"], ["쓰고 싶어요", "쓰고 싶습니다", "내고 싶어요", "내고 싶습니다", "쓰고 싶은데", "내고 싶은데", "받고 싶어요", "받고 싶습니다", "신청하고 싶어요", "신청하고 싶습니다", "주세요", "주십시오", "부탁합니다", "부탁드립니다"]))
NOT_GO = ["못 가요", "못 갑니다", "못 갈 것 같아요", "못 갈 것 같습니다", "못 갈 거예요", "못 갈 겁니다", "못 가겠어요", "못 가겠습니다", "못 가고", "못 가니까", "가지 못해요", "가지 못합니다"] + [f"갈 {c}" for c in CANNOT]
NOT_DO = ["못 해요", "못 합니다", "못 할 것 같아요", "못 할 것 같습니다", "못 할 거예요", "못 할 겁니다", "못 하겠어요", "못 하겠습니다", "못 하고"]
NOT_WORK = (x(["출근", "일"], NOT_DO) + x(["출근하지", "일하지"], ["못해요", "못합니다"]) + x(["출근할", "일할"], CANNOT))
# Asking for the day off or saying one cannot come: what a worker sends. The models ask (쉬어도 돼요?).
REST = (ASK_OFF + now("쉬다") + plan("쉬다") + ["쉬어야 해요", "쉬어야 돼요", "쉬어야 합니다", "안 가요", "안 갑니다", "출근 안 해요", "출근 안 합니다", "휴가 쓸게요", "휴가 쓰겠습니다",
                                       "휴가 쓸 거예요", "휴가 쓸 겁니다", "휴가 신청할게요", "휴가 신청하겠습니다", "휴가 신청해요", "휴가 신청합니다"]
        + x(["연차"], ["쓸게요", "쓰겠습니다", "쓸 거예요", "신청할게요", "신청하겠습니다"]) + x(["휴가", "연차"], ["낼게요", "내겠습니다", "낼 거예요", "낼 겁니다"] + [f"{v} {e}" for v in ("써야", "내야") for e in ("해요", "돼요", "합니다", "됩니다")]) + ["결근하겠습니다", "결근할게요"] + NOT_GO + NOT_WORK)
# Today is asked for: tomorrow or another day does not do it (오늘 쉬고 내일 출근할게요 and 오늘하고 내일 쉬어도 돼요? do).
TODAY_OFF = x(["오늘", "오늘은", "오늘 하루", "오늘만"], ["쉬고"], ["내일", "내일부터", "내일은"], ["회사에", ""], plan("가다") + plan("출근하다") + plan("일하다") + now("출근하다") + now("가다")) + x(["오늘하고 내일", "오늘과 내일", "오늘이랑 내일", "오늘부터 내일까지"], ASK_OFF)
WEEK = [d + "요일" for d in "월화수목금토일"]
BACK = ["갈게요", "가겠습니다", "갈 거예요", "출근할게요", "출근하겠습니다", "출근할 거예요", "일할게요", "일하겠습니다", "일할 거예요"]
TODAY_OFF += x(["오늘", "오늘 하루", "오늘만"], ["쉬고"], ["모레", "모레부터", "다음 주에", "다음 주부터", *(d + e for d in WEEK for e in ("에", "부터"))], BACK)


def other_days(*days):
    """Runs that ask for another day off (WritingSlot.refused)."""
    return x([d + e for d in days for e in (("", "에") if d in WEEK else ("",))], ["", "하루", "회사에", "출근", "일", "아파서", "몸이 아파서", "감기에 걸려서", "병원에 가서", "병원에 가야 해서", "집에서"], ["쉬어도", "쉴", "쉬고 싶어요", "쉬고 싶습니다", "쉬고 싶은데", "쉬면", "쉬겠습니다", "쉬어요", "쉬어야", "휴가", "연차", "안 가도", "못"])


NOT_TODAY = other_days("내일", "모레", "주말", "다음 주", *WEEK)


def day_off(day, following):
    """The asked day beside another one: 다음 주 목요일 is that day, 목요일하고 금요일 holds it, and one comes back on the next."""
    return (x([f"내일 {day}에", f"{day}하고 {following}에", f"{day}이랑 {following}에"], ASK_OFF)
            + x([day, f"{day}에", f"{day} 하루"], ["쉬고"], [f"{following}에", f"{following}부터"], BACK))


LATE_SORRY = x(["늦어서"], ["죄송합니다", "죄송해요", "미안합니다"])
# What the writer is going to do, so not 늦었어요 ("I was late"), which stands in q_late after the bus that does not come.
LATE = (now("늦다") + plan("늦다") + ["늦어서"] + now("지각하다") + plan("지각하다")
        + x(["늦게"], now("가다") + plan("가다") + now("도착하다") + plan("도착하다") + now("출근하다") + plan("출근하다") + ["들어가요", "들어갑니다", "들어갈게요", "시작해요"]))


def at(hour, *more):
    """The hour as the time of something: 일곱 시에, 일곱 시쯤, 일곱 시예요, or directly before what happens (일곱 시 영화);
    never the bare 일곱 시, which 일곱 시 반에 holds too."""
    return [f"{hour} {t}" for t in ("시에", "시쯤", "시쯤에", "시예요", "시입니다", "시요", "시 정각", "시까지", "시 어때요?", "시 괜찮아요?") + tuple(f"시 {m}" for m in more)]


def to(n, *more):
    """The person a message is written to: 란 씨, 란아, 란 언니, or the bare name; the comma marks a form of address."""
    return [f"{n} 씨", f"{n}{'아' if ends_in_consonant(n) else '야'}", f"{n} 님,", f"{n},", f"{n}에게"] + [f"{n} {m}," for m in more]


def phone(number):
    """Any separators, with or without +82 (the app folds them); in Hangul digits."""
    han = "".join("공일이삼사오육칠팔구"[int(d)] if d.isdigit() else d for d in number)
    return whole(number, "전화번호", [f"{number[:3]}){number[4:]}", han, han.replace("-", "")])


def day(date, *more, label="생일"):
    """Dates in figures (9/20, 9. 20., 1999-03-15) are folded to the same words by the app; 0920 is not."""
    return whole(date, label, more)


def value(v, label, *more):
    return whole(v, label, more)


def whole(v, label, more=(), polite=()):
    """What a form field may hold: the app compares the field as a whole (LanguageRules.formFieldWhole), so the value, its
    other spellings, and the frames a learner may write around it: 안산이에요, 주소: 안산, 주소는 안산이에요."""
    c = ends_in_consonant("영일이삼사오육칠팔구"[int(v[-1])] if v[-1].isdigit() else v)
    said = [v + ("이에요" if c else "예요"), v + "입니다"]
    topic = label + ("은" if ends_in_consonant(label) else "는")
    return [v, *more, *said, f"{label} {v}", *x([topic, f"제 {topic}"], said), *polite]


def city_field(v):
    return whole(v, "주소", [f"{v}시", f"경기도 {v}", f"경기도 {v}시"], cop(f"{v}시")[:2] + x([f"{v}에", f"{v}시에"], now("살다")))


def name_field(v):
    return whole(v, "이름", (), x(["저는"], cop(v)[:2]) + [v + ("이라고 " if ends_in_consonant(v) else "라고 ") + e for e in now("하다")])


# 먹고 only before what comes next: 아침을 먹고 싶어요 says something else.
NEXT = ["회사에", "회사로", "공장에", "직장에", "일하러", "출근해요", "출근했어요", "일해요", "일을", "버스로", "버스를", "지하철로", "지하철을", "자전거로", "걸어서", "지금 회사에", "바로 회사에", "저는", "일곱 시에", "여덟 시에", "아홉 시에"]
# A connector counts with what follows it (work) or goes before it (breakfast): 회사에 가요. 그리고 아침을 먹어요 is the wrong order.
CONNECT = ["그리고", "그다음에", "그다음", "그 후에", "그 뒤에", "그 이후에", "그러고 나서", "그런 다음에", "그런 후에", "다음에"]
STARTS = ["회사에", "회사로", "공장에", "공장으로", "직장에", "일하러", "일을", "일해요", "출근해요", "출근합니다", "출근했어요", "저는", "바로", "버스로", "버스를", "일곱 시에", "여덟 시에"]
ATE = now("먹다") + past("먹다") + ["먹고 나서", "먹고 있어요", "먹고 있습니다", "먹은 후에", "먹은 다음에", "먹은 뒤에", "먹은 후", "먹은 뒤", "먹은 다음"]
WENT = now("가다") + past("가다") + ["갈 거예요", "갈 겁니다"]
HAVE = ["있어요", "있습니다", "있고", "있는데"]
LIKE = now("좋아하다") + ["좋아하고", "좋아해서"]
FIELDS = {"name": "이름", "address": "주소", "phone": "전화번호", "birthday": "생일", "birthdate": "생년월일", "country": "나라"}
# Words of the forms themselves that are no lexemes: taught in the guidebook of unit r (Biểu mẫu), glossed by the cue label.
FORM_WORDS = {"생년월일"}
HANGUL_FORM = " Viết chữ bằng Hangul."
# What goes right before the cooking when it is the writer who likes it (저는 요리 …; no subject after 여동생이 두 명 있어요), or
# right after it when that sentence comes first. 여동생은 요리를 좋아해요 is the sister.
ONESELF = (x(["저는", "저도", "저", "제가", "나는", "그리고", "취미는", "있어요", "있습니다", "있고", "있는데", "명이에요", "명입니다", "명이고", "요리예요", "요리입니다", "저는 매일", "저는 집에서", "저는 한국", "저는 베트남"], ["요리 좋아해요", "요리 좋아하고", "요리 좋아요", "요리하는", "요리하기", "음식 만드는", "음식 만들기"])
           + x(["좋아해요", "좋아합니다", "좋아하고", "좋아요", "좋습니다"], ["여동생이", "여동생은", "여동생 두 명이", "그리고", "저는", "두 명의"]))
# slug -> (family, objective, instruction, cue facts, slots (id, description, variants, cue provided), min, max, model, form fields)
GUIDED = {
 "o_name": ("personal_profile", PROFILE, "Bạn là Nam. Hãy viết một câu tiếng Hàn nói tên của bạn.", [("Tên", "Nam (viết 남)")],
            [("name", "tên của bạn", name("남"), False)], 2, 30, "저는 남이에요.", None),
 "o_age": ("personal_profile", PROFILE, "Bạn 23 tuổi. Hãy viết một câu tiếng Hàn nói tuổi của bạn.", [("Tuổi", "23")],
           [("age", "tuổi của bạn", age("스물세", "스물셋", "이십삼", "남"), False)], 2, 30, "저는 스물세 살이에요.", None),
 "o_home": ("personal_profile", PROFILE, "Hãy viết hai câu: bạn đến từ nước nào và bây giờ bạn sống ở thành phố nào.", [("Nước", "Việt Nam"), ("Thành phố", "Ansan (viết 안산)")],
            [("from", "bạn đến từ đâu", FROM, False), ("city", "thành phố bạn sống", lives("안산"), False)], 4, 45, "베트남에서 왔어요. 지금 안산에 살아요.", None),
 "o_family": ("personal_profile", PROFILE, "Hãy viết hai câu: bạn có hai em gái, và bạn thích nấu ăn.", None,
              [("sisters", "bạn có hai em gái",
                ["여동생이 두 명 있어요"] + x(["여동생"], ["두 명", "둘", "두 사람"], ["", "베트남에", "집에"], HAVE)
                + x(["두 명의 여동생"], HAVE) + x(["여동생"], cop("두 명")), False),
               ("like", "bạn thích nấu ăn",
                ["요리하는 것을 좋아해요"] + x(["요리하는 것", "요리하는 걸", "요리하는 거", "요리하기", "요리", "음식 만드는 것", "음식 만드는 걸", "음식 만들기"], LIKE)
                + x(["요리하는 것", "요리하는 게", "요리", "음식 만드는 것", "음식 만드는 게"], now("좋다")), False),
               ("me", "chính bạn là người thích", ["있어요. 요리하는 것을"] + ONESELF, False)], 4, 50, "여동생이 두 명 있어요. 요리하는 것을 좋아해요.", None),
 "o_all": ("personal_profile", PROFILE, "Hãy viết ba câu ngắn về bạn: tên, tuổi và thành phố bạn sống.", [("Tên", "Lan (viết 란)"), ("Tuổi", "28"), ("Thành phố", "Suwon (viết 수원)")],
           [("name", "tên", name("란"), False), ("age", "tuổi", age("스물여덟", "스물여덟", "이십팔", "란"), False), ("city", "thành phố bạn sống", lives("수원"), False)], 6, 60,
           "저는 란이에요. 스물여덟 살이에요. 수원에 살아요.", None),
 "p_who": ("simple_description", SENT, "Hãy viết một câu: anh Nam uống cà phê vào buổi sáng.", [("Người", "Nam (viết 남)")],
           [("who", "người uống là anh Nam", ["남 씨는", "남 씨가", "남 씨도", "남 형은", "남 형이", "남 오빠는", "남 오빠가", "남은", "남이", "남이가", "남이는", "남 씨 매일 아침에", "남 씨 아침에"], True),
            ("drink", "uống cà phê",
             ["커피를 마셔요"] + x(["커피"], ["", "매일", "아침에", "아침마다", "매일 아침", "매일 아침에", "회사에서", "집에서"], now("마시다"))
             + x(["커피를 마시고"], ["있어요", "일해요", "출근해요", "회사에", "공장에"]), False),
            ("morning", "vào buổi sáng", ["아침에", "아침마다", "매일 아침", "오전에", "아침에는"] + cop("매일 아침"), False)], 5, 35, "남 씨는 아침에 커피를 마셔요.", None),
 "p_neg": ("simple_description", SENT, "Hãy viết một câu phủ định: bạn không uống rượu.", None,
           [("neg", "bạn không uống rượu", ["술을 안 마셔요"] + x(["술"], ["", "전혀", "절대", "요즘"],
                                         ["안 마셔요", "안 마십니다", "마시지 않아요", "마시지 않습니다", "안 먹어요", "안 먹습니다", "먹지 않아요", "먹지 않습니다"])
             + ["술 안 해요", "술 안 합니다", "술 안 마시고", "술 안 마셔서"], False)], 2, 30, "저는 술을 안 마셔요.", None),
 "p_cant": ("simple_description", SENT, "Hãy viết một câu: hôm nay bạn không đi làm được.", None,
            [("today", "hôm nay", cop("오늘", plain=True) + ["오늘은"], False),
             ("cant", "bạn không đi làm được", x(["회사에", "회사", "공장에", "직장에", "일하러"], NOT_GO) + x(["회사에 오늘"], NOT_GO[:4]) + NOT_WORK, False)], 4, 30, "오늘은 회사에 못 가요.", None),
 "p_ask": ("simple_description", SENT, "Hãy viết một câu hỏi lịch sự: Bạn sống ở đâu?", None,
           [("ask", "câu hỏi về nơi sống",
             x(["어디에", "어디에서", "어디서", "어디", "어느 도시에", "어느 도시에서"], ["살아요", "삽니까", "사세요", "사십니까", "사시나요", "사나요", "살고 있어요", "살고 있습니까", "살고 계세요", "살고 계십니까"])
             + x(["집", "댁", "사는 곳", "사시는 곳"], ["어디예요", "어디입니까", "어디세요", "어디십니까"]) + x(["집", "댁"], ["어디에 있어요", "어디에 있습니까", "어디 있어요", "어디 있습니까"]), False)],
           2, 35, "어디에 사세요?", None),
 "p_link": ("simple_description", SENT, "Hãy viết: bạn ăn sáng, sau đó bạn đi làm. Nối hai việc bằng một từ nối hoặc bằng đuôi động từ.", None,
            [("breakfast", "bạn ăn sáng", ["아침을 먹어요"] + x(["아침", "밥", "아침에 빵"], ["먹고"], NEXT) + x(["아침", "아침밥"], ["", "집에서"], ATE)
              + x(["밥", "아침에 빵", "아침에 라면", "아침에 음식", "아침에 집에서 밥"], ATE) + x(["아침 식사"], now("하다") + past("하다") + ["하고"]), False),
             ("link", "phần nối hai việc (sau đó)", x(CONNECT, STARTS) + x(["먹어요", "먹습니다", "먹었어요", "먹었습니다"], CONNECT) + ["먹은 후에", "먹은 다음에", "먹은 뒤에", "먹은 후", "먹은 뒤", "먹은 다음", "먹고 나서"] + x(["먹고", "식사하고", "식사를 하고"], NEXT), False),
             ("work", "bạn đi làm", x(["회사에", "회사로", "공장에", "직장에", "일하러"], WENT) + x(["회사에", "공장에"], ["버스로", "걸어서", "버스 타고", "자전거로", "일하러"], now("가다") + past("가다")) + now("출근하다") + past("출근하다")
              + now("일하다") + past("일하다") + ["일 시작해요", "일 시작합니다"], False)], 5, 45, "아침을 먹어요. 그리고 회사에 가요.", None),
 "q_sick": ("short_message", MSG, "Hãy nhắn cho tổ trưởng: chào, báo bạn bị ốm, và hôm nay bạn xin nghỉ.", None,
            [("greeting", "lời chào", GREET, False), ("sick", "bạn bị ốm", SICK, False), ("rest", "xin nghỉ", REST + TODAY_OFF, False, NOT_TODAY)], 5, 60,
            "반장님, 안녕하세요. 몸이 아파요. 오늘 쉬어도 돼요?", None),
 "q_late": ("short_message", MSG, "Hãy nhắn cho tổ trưởng: báo xe buýt không đến, xin lỗi lịch sự, và nói bạn sẽ đến muộn.", None,
            [("bus", "xe buýt không đến",
              ["버스가 안 와요"] + x(["버스"], ["", "지금", "오늘"],
                ["안 와요", "안 옵니다", "안 왔어요", "안 왔습니다", "안 와서", "안 오고", "안 오는데", "오지 않아요", "오지 않습니다", "오지 않았어요", "오지 않았습니다", "오지 않아서", "안 오네요",
                 "늦게 와요", "늦게 옵니다", "늦게 왔어요", "늦게 왔습니다", "늦게 와서"])
              + x(["버스"], now("없다") + ["없어서"] + now("늦다") + past("늦다") + ["늦어서"]), False),
             ("sorry", "lời xin lỗi lịch sự", SORRY, False),
             # 늦어요 alone would also be found in 버스가 늦어요: the short form needs what goes before it.
             ("late", "bạn sẽ đến muộn", [v for v in LATE if v not in now("늦다") + ["늦어서"]] + LATE_SORRY
              + x(["조금", "좀", "많이", "저는", "저도", "저", "전", "제가", "오늘", "오늘은", "회사에", "공장에", "출근이", "일에", "그래서", "분", "시간", "안 와서", "안 와요", "안 왔어요", "않아서", "죄송합니다", "죄송해요", "죄송하지만", "죄송한데", "미안합니다"], now("늦다") + past("늦다")), False)], 5, 55,
            "반장님, 버스가 안 와요. 죄송합니다. 조금 늦어요.", None),
 "q_reply": ("short_message", MSG, "Tổ trưởng nhắn: mai làm từ 7 giờ. Hãy trả lời: bạn đã hiểu, và cảm ơn.", None,
             [("ok", "bạn đã hiểu", ["알겠습니다", "알겠어요", "알았어요", "알았습니다", "이해했어요", "이해했습니다", "확인했어요", "확인했습니다", "이해해요", "이해합니다", "알아들었어요", "알아들었습니다"], False),
              ("thanks", "lời cảm ơn", ["감사합니다", "감사해요", "감사드립니다", "감사드려요", "고맙습니다", "고마워요"], False)], 2, 35, "네, 알겠습니다. 감사합니다.", None),
 "r_form_center": ("simple_form", FORM, "Hãy điền phiếu ở trung tâm việc làm với các thông tin trên thẻ." + HANGUL_FORM, [("Tên", "Nguyễn Nam (viết 응우옌 남)"), ("Địa chỉ", "Ansan (viết 안산)"), ("Điện thoại", "010-1234-5678")],
                   [("name", "tên", name_field("응우옌 남"), True), ("address", "địa chỉ", city_field("안산"), True), ("phone", "số điện thoại", phone("010-1234-5678"), True)], 2, 30, "응우옌 남 | 안산 | 010-1234-5678",
                   ["name", "address", "phone"]),
 "r_form_clinic": ("simple_form", FORM, "Hãy điền phiếu của phòng khám với các thông tin trên thẻ." + HANGUL_FORM, [("Tên", "Lan (viết 란)"), ("Sinh nhật", "ngày 20 tháng 9 (viết 9월 20일)"), ("Điện thoại", "010-8765-4321")],
                   [("name", "tên", name_field("란"), True), ("birthday", "ngày sinh nhật", day("9월 20일", "9월 20", "09월 20일", "0920"), True), ("phone", "số điện thoại", phone("010-8765-4321"), True)], 2, 30,
                   "란 | 9월 20일 | 010-8765-4321", ["name", "birthday", "phone"]),
 "r_note": ("short_message", SENT, "Hãy viết lời nhắn cho đồng nghiệp: máy dừng rồi, xin gọi tổ trưởng giúp.", None,
            [("machine", "máy dừng rồi", ["기계가 멈췄어요"] + x(["기계"], ["", "지금", "갑자기", "또"], ["멈췄어요", "멈췄습니다", "멈춰요", "멈춥니다", "멈춰서", "멈췄으니까", "멈췄는데", "멈추었어요", "멈추었습니다", "정지했어요", "정지했습니다", "꺼졌어요", "꺼졌습니다", "섰어요", "섰습니다", "안 돼요", "안 됩니다", "안 돼서"])
              + x(["기계"], ["안 움직여요", "안 움직입니다", "움직이지 않아요", "움직이지 않습니다", "고장 났어요", "고장 났습니다", "고장 나서", "고장이에요", "고장입니다", "작동 안 해요", "작동 안 합니다", "작동하지 않아요", "작동하지 않습니다"]), False),
             ("call", "gọi tổ trưởng", ["반장님을 불러 주세요"] + x(["반장님"], ["", "지금", "바로"], ["불러 주세요", "불러 줘요", "부르세요", "불러 주시겠어요?", "불러 주실래요?", "불러 주실 수 있어요?", "불러 줄 수 있어요?"])
              + x(["반장님께", "반장님에게", "반장님한테"], [""], ["전화해 주세요", "전화하세요", "전화 좀 해 주세요", "연락해 주세요", "연락하세요", "말해 주세요", "말씀해 주세요", "알려 주세요", "전화해 줄 수 있어요?", "전화해 주실 수 있어요?", "연락해 줄 수 있어요?", "연락해 주실 수 있어요?"]) + x(["반장님께"], ["지금", "바로"], ["전화해 주세요", "연락해 주세요"]), False)], 4, 45,
            "기계가 멈췄어요. 반장님을 불러 주세요.", None),
}
# Open practice, never scored: "Bạn chọn nói gì cũng được". The one slot finds any Korean sentence of a learner: the
# polite endings (a 해요 or 합니다 form ends in the token 요 or 니다, whatever the verb) and the everyday phrases the app
# keeps as one word; minTokens and the share of Korean words do the rest.
SELF = ["저는", "저도", "저", "제가", "제", "저의", "나는", "우리", "이름은", "이름이", "취미는", "취미가", "고향은", "고향이", "가족은", "가족이"]
ANY = ["요", "니다", "이에요", "예요", "입니다", "좋아요", "있어요", "주세요", "세요", "고마워요", "미안해요", "괜찮아요", "감사합니다", "고맙습니다", "안녕하세요"]


OPEN = {
 "o_open": ("personal_profile", PROFILE, "Hãy viết vài câu về bạn. Bạn chọn nói gì cũng được.",
            [("about", "một câu về bạn", SELF + ANY)], 3, 100, "저는 호아예요. 하노이에서 왔어요. 음악을 좋아해요."),
 "p_open": ("simple_description", SENT, "Hãy viết vài câu về một ngày của bạn.",
            [("day", "một câu về ngày của bạn", ["아침에", "오전에", "점심에", "오후에", "저녁에", "밤에", "매일", "오늘은", "주말에", "보통", *ANY])], 3, 100,
            "매일 여섯 시에 일어나요. 저녁에는 기숙사에서 밥을 먹어요."),
 # To a friend, no register asked: 반말 is as right as 해요.
 "q_open": ("short_message", MSG, "Hãy viết một tin nhắn ngắn cho một người bạn.",
            [("message", "lời nhắn cho bạn", ["안녕", "씨", "우리", "저는", "나는", "같이", "생일", "오늘", "내일", "지금", "주말", "시간", "언제", "어디야", "뭐 해", "뭐야", "있어", "없어", "했어", "먹었어", "갔어", "왔어",
                                              "하자", "만나자", "가자", "먹자", "보자", "볼까", "갈까", "먹을까", "할까", "볼래", "갈래", "먹을래", "고마워", "미안해", "축하해", "보고 싶어", "잘 자", "잘 지내", *ANY])], 2, 100,
            "란 씨, 안녕하세요. 토요일에 같이 영화 볼까요?"),
 "r_open": ("personal_profile", SENT, "Hãy viết vài câu về công việc của bạn.",
            [("work", "ít nhất một câu tiếng Hàn", SELF + ["일이", "일은", "일을", "일도", "공장", "회사", "식당에서", "병원에서", "편의점에서", "가게에서", "농장", "간호사", "반장님", "사장님", "월급", "기계", "용접", *ANY])], 3, 100,
            "공장에서 일해요. 일은 여덟 시부터예요. 반장님은 아주 친절해요."),
}


def works(place, who):
    """Works there now: not 일하고 alone, which 일하고 싶어요 (would like to) holds too."""
    return (x([f"{place}에서"], now("일하다") + ing("일하다") + cop(f"일하는 {who}", plain=True) + cop("일하는 사람", plain=True) + ["근무해요", "근무합니다", "근무하고 있어요", "근무하고 있습니다", "일을 해요", "일을 합니다", "일을 하고 있어요", "일을 하고 있습니다"])
            + x([f"{place}에서"], ["지금", "매일", "밤에", "낮에", "열심히"], now("일하다")) + x([f"{place}에서"], ["아르바이트", "알바"], ["해요", "합니다", "하고 있어요", "하고 있습니다"])
            + [f"{place}에 다녀요", f"{place}에 다닙니다"] + x(["직장", "회사", "일하는 곳"], cop(place)[:3]) + [w for job in ("직원", "근로자", "아르바이트생") for w in cop(f"{place} {job}") + cop(f"{place}에서 일하는 {job}")] + (x(["공장에서"], ["자동차", "옷", "핸드폰", "상자", "기계"], ["만들어요", "만듭니다", "만들고 있어요", "만들고 있습니다"]) if place == "공장" else []) + [f"일은 {place}에서 해요"])


ARRIVE = now("도착하다") + past("도착하다") + ["도착할 거예요", "도착할 겁니다", "도착할 것 같아요", "올 것 같아요", "도착이에요", "도착입니다", "도착 시간은", "도착 시간이", "올 거예요", "올 겁니다", "도착해", "도착할 거야", "시에 와", "올 거야"] + now("오다") + past("오다")
MEET = (["만나요", "만날 수 있어요?", "만날 수 있을까요?", "만날 수 있습니까?", "만납시다", "만날까요?", "만날래요?", "만날 거예요", "만날 겁니다", "만나고 싶어요", "만나고 싶습니다", "만나 주세요", "만나기로 해요", "봐요", "봅시다", "볼까요?", "볼래요?", "봬요",
         "기다릴게요", "기다릴 거예요", "기다릴 겁니다", "기다리겠습니다", "기다려 주세요", "기다리세요", "오세요", "와 주세요", "만나자", "만날까?", "보자", "볼까?", "기다릴게", "역에서 만나", "시에 만나", "역에서 봐", "시에 봐"])
# To a friend by name (란아, 호아야) 반말 is as right as 해요: no prompt here asks for a register.
INVITE = ["볼까요?", *x(["볼", "보러 갈", "갈", "만날"], ["수 있어요?", "수 있을까요?", "수 있습니까?"]), "볼래요?", "봐요", "봅시다", "보러 가요", "보러 갑시다", "갈까요?", "갈래요?", "보고 싶어요", "보고 싶습니다", "보러 가고 싶어요?", "보러 오세요", "가고 싶어요?", "볼 거예요?", "갈 거예요?", "같이 가요", "같이 갑시다", "영화관에 가요", "영화관에 갑시다", "극장에 가요", "극장에 갑시다", "어때요?", "어떻습니까?", "어떠세요?", "괜찮아요?", "시간 있어요?", "시간이 있어요?", "만날까요?", "만나요", "만납시다",
          "볼까?", "볼래?", "보자", "갈까?", "갈래?", "가자", "만나자"]
RESERVED = {
 "cp5_profile_hoa": ("personal_profile", PROFILE, "Bạn là Hoa. Hãy tự giới thiệu bằng câu hoàn chỉnh: tên, tuổi và thành phố bạn sống.", [("Tên", "Hoa (viết 호아)"), ("Tuổi", "24"), ("Thành phố", "Suwon (viết 수원)")],
                     [("name", "tên", name("호아"), False), ("age", "tuổi", age("스물네", "스물넷", "이십사", "호아"), False), ("city", "thành phố bạn sống", lives("수원"), False)], 6, 60, "저는 호아예요. 스물네 살이에요. 수원에 살아요.", None),
 "cp5_profile_tuan": ("personal_profile", PROFILE, "Bạn là Tuấn. Hãy viết về bạn: tên, nước của bạn và nơi bạn làm việc.", [("Tên", "Tuấn (viết 뚜언)"), ("Nước", "Việt Nam"), ("Nơi làm việc", "nhà máy")],
                      [("name", "tên", name("뚜언"), False), ("from", "nước của bạn", FROM + cop("베트남 사람 뚜언", plain=True), False), ("work", "nơi làm việc", works("공장", "뚜언"), False)], 6, 60,
                      "저는 뚜언이에요. 베트남에서 왔어요. 공장에서 일해요.", None),
 "cp5_profile_mai": ("personal_profile", PROFILE, "Bạn là Mai. Hãy tự giới thiệu: tên, tuổi và thành phố bạn sống.", [("Tên", "Mai (viết 마이)"), ("Tuổi", "22"), ("Thành phố", "Ansan (viết 안산)")],
                     [("name", "tên", name("마이"), False), ("age", "tuổi", age("스물두", "스물둘", "이십이", "마이"), False), ("city", "thành phố bạn sống", lives("안산"), False)], 6, 60, "저는 마이예요. 스물두 살이에요. 안산에 살아요.", None),
 "cp5_profile_hung": ("personal_profile", PROFILE, "Bạn là Hùng. Hãy viết về bạn: tên, nước của bạn và nơi bạn làm việc.", [("Tên", "Hùng (viết 훙)"), ("Nước", "Việt Nam"), ("Nơi làm việc", "cửa hàng tiện lợi")],
                      [("name", "tên", name("훙"), False), ("from", "nước của bạn", FROM + cop("베트남 사람 훙", plain=True), False), ("work", "nơi làm việc", works("편의점", "훙"), False)], 6, 60,
                      "저는 훙이에요. 베트남에서 왔어요. 편의점에서 일해요.", None),
 "cp5_neg_meat": ("simple_description", SENT, "Hãy viết một câu phủ định: bạn không ăn thịt.", None,
                  [("neg", "bạn không ăn thịt", ["고기를 안 먹어요"] + x(["고기"], ["", "전혀", "절대", "요즘"], ["안 먹어요", "안 먹습니다", "먹지 않아요", "먹지 않습니다"]) + ["고기 안 먹고", "고기 안 먹어서"], False)], 2, 30,
                  "저는 고기를 안 먹어요.", None),
 "cp5_like_music": ("simple_description", SENT, "Hãy viết một câu nói rằng bạn thích âm nhạc.", None,
                    [("like", "bạn thích âm nhạc", ["음악을 좋아해요"] + x(["음악", "음악 듣는 것", "음악 듣는 걸", "음악 듣는 거", "음악 듣기"], LIKE + ["사랑해요", "사랑합니다"])
                      + x(["음악", "음악 듣는 것", "음악 듣는 게"], now("좋다") + ["좋고"])
                      + x([n + e for n in ("음악",) for e in ("하고", "이랑", "과", "")], ["영화", "축구", "운동", "요리", "책", "게임", "여행", "노래", "커피", "음식"], LIKE + now("좋다")), False)], 2, 30, "저는 음악을 좋아해요.", None),
 "cp5_sister": ("simple_description", SENT, "Hãy viết hai câu về chị gái bạn (bạn là nữ): chị ấy tên là Thúy, và chị ấy là y tá.", [("Tên", "Thúy (viết 투이)")],
                # The name must be the sister's: 저는 투이예요 and 제 이름은 투이예요 are the wrong person.
                [("sister", "từ gọi chị gái khi bạn là nữ", cop("언니", plain=True) + ["언니는"], False),
                 ("name", "tên của chị ấy", ["언니는 투이예요"] + x(["언니", "언니 이름", "언니의 이름", "언니예요", "언니입니다", "있어요", "있습니다", "있는데", "있어요 이름", "있습니다 이름", "있는데 이름",
                                          "언니예요 이름", "언니입니다 이름", "간호사예요 이름", "간호사입니다 이름", "간호사이고 이름", "언니 간호사"], name("투이"))
                  + cop("투이 언니", plain=True) + x(["투이", "투이 씨"], ["우리 언니예요", "우리 언니입니다", "제 언니예요", "제 언니입니다"]), False),
                 # … and so must the job: 저는 간호사예요 and 제 친구는 간호사예요 are somebody else.
                 ("job", "nghề của chị ấy (y tá)", ["투이예요. 간호사예요"]
                  + x(["투이예요", "투이입니다", "투이고", "투이이고", "투이인데", "투이라고 해요", "투이라고 합니다", "투이 씨", "언니", "언니예요", "언니입니다", "언니 직업", "직업", "있어요", "있는데", "그리고", "병원", "병원에서", "병원에서 일하는", "병원에서 일해요"],
                      cop("간호사")[:3] + ["간호사로 일해요", "간호사로 일합니다", "간호사로 일하고 있어요", "간호사로 일하고 있습니다"]) + cop("언니 간호사 투이", plain=True), False)], 4, 45,
                "우리 언니는 투이예요. 간호사예요.", None),
 "cp5_room": ("simple_description", SENT, "Hãy viết hai câu tả căn phòng: phòng nhỏ, và trong phòng có một cái giường.", None,
              [("small", "phòng nhỏ", ["방이 작아요"] + x(["방"], now("작다") + ["작고", "작은데", "작지만"] + now("좁다") + ["좁고", "좁은데", "좁지만", "크지 않아요", "크지 않습니다", "안 커요", "안 큽니다"]) + ["작은 방", "좁은 방"] + cop("작은 방") + cop("좁은 방"), False),
               ("bed", "có một cái giường", ["침대가 하나 있어요"]
                + x(["침대"], ["", "방에", "안에", "방 안에"], ["", "하나", "하나만", "한 개만"], HAVE) + x(["한 개의 침대", "하나의 침대"], HAVE) + x(["침대"], cop("하나")[:3] + cop("한 개")[:3]), False)], 5, 45,
              "방이 작아요. 침대가 하나 있어요.", None),
 "cp5_note_movie": ("short_message", MSG, "Hãy nhắn cho Lan: gọi tên bạn ấy, rồi rủ bạn ấy đi xem phim lúc 7 giờ.", [("Gửi", "Lan (viết 란)"), ("Giờ", "7 giờ")],
                    [("who", "tên người nhận", to("란", "언니", "누나"), True), ("movie", "xem phim", cop("영화", plain=True) + cop("영화관", plain=True) + ["극장에"], False),
                     ("time", "giờ hẹn", at("일곱", "영화를", "영화 볼까요?", "영화 볼래요?", "영화 봐요", "영화 봅시다", "영화 보러", "영화 같이", "영화 어때요?", "같이", "우리 같이", "극장에", "영화관에", "영화관에서") + at("열아홉"), True), ("invite", "lời rủ", INVITE, False)], 6, 45, "란 씨, 일곱 시에 같이 영화 볼까요?", None),
 "cp5_note_sick": ("short_message", MSG, "Hãy nhắn cho tổ trưởng: chào, báo bạn bị cảm, và hôm nay bạn xin nghỉ.", None,
                   [("greeting", "lời chào", GREET, False), ("cold", "bạn bị cảm", COLD, False), ("rest", "xin nghỉ", REST + TODAY_OFF, False, NOT_TODAY)], 5, 60, "반장님, 안녕하세요. 감기에 걸렸어요. 오늘 쉬어도 돼요?", None),
 "cp5_note_late": ("short_message", MSG, "Hãy nhắn cho tổ trưởng: xin lỗi lịch sự, và báo bạn sẽ đến muộn khoảng 15 phút.", [("Đến muộn", "15 phút")],
                   [("sorry", "lời xin lỗi lịch sự", SORRY, False), ("minutes", "đến muộn bao lâu", cop("십오 분", plain=True), True), ("late", "bạn sẽ đến muộn", LATE, False, x(["버스", "지하철", "기차"], ["십오 분", "십오 분쯤", "십오 분 정도"], now("늦다") + ["늦게"]))], 4, 45,
                   "죄송합니다. 십오 분 늦어요.", None),
 "cp5_mail_shift": ("short_message", MSG, "Hãy nhắn cho tổ trưởng: chào, rồi hỏi thứ Bảy bạn có thể nghỉ không.", [("Ngày", "thứ Bảy")],
                    [("greeting", "lời chào", GREET, False), ("day", "ngày nghỉ", ["토요일에"] + cop("토요일", plain=True), False), ("rest", "câu hỏi xin nghỉ", ASK_OFF + day_off("토요일", "일요일"), False, other_days("오늘", "내일", "모레", *(d for d in WEEK if d != "토요일")))], 5, 50,
                    "반장님, 안녕하세요. 토요일에 쉬어도 돼요?", None),
 "cp5_form_center": ("simple_form", FORM, "Hãy điền phiếu ở trung tâm việc làm với các thông tin trên thẻ." + HANGUL_FORM, [("Tên", "Phạm Linh (viết 팜 린)"), ("Địa chỉ", "Suwon (viết 수원)"), ("Điện thoại", "010-2222-3333")],
                     [("name", "tên", name_field("팜 린"), True), ("address", "địa chỉ", city_field("수원"), True), ("phone", "số điện thoại", phone("010-2222-3333"), True)], 2, 30, "팜 린 | 수원 | 010-2222-3333",
                     ["name", "address", "phone"]),
 "cp5_form_clinic": ("simple_form", FORM, "Hãy điền phiếu của phòng khám với các thông tin trên thẻ." + HANGUL_FORM, [("Tên", "Hùng (viết 훙)"), ("Sinh nhật", "ngày 5 tháng 4 (viết 4월 5일)"), ("Điện thoại", "010-1111-2222")],
                     [("name", "tên", name_field("훙"), True), ("birthday", "ngày sinh nhật", day("4월 5일", "4월 5", "04월 05일", "0405"), True), ("phone", "số điện thoại", phone("010-1111-2222"), True)], 2, 30, "훙 | 4월 5일 | 010-1111-2222",
                     ["name", "birthday", "phone"]),
 "cp5_form_work": ("simple_form", FORM, "Hãy điền phiếu nhân viên mới với các thông tin trên thẻ." + HANGUL_FORM, [("Tên", "Lê Mai (viết 레 마이)"), ("Nước", "Việt Nam"), ("Điện thoại", "010-3333-4444")],
                   [("name", "tên", name_field("레 마이"), True), ("country", "nước", value("베트남", "나라", "베트남 사람", "베트남인", *cop("베트남 사람")[:2], "국적 베트남", "국적은 베트남이에요", "국적은 베트남입니다", "베트남에서 왔어요"), True), ("phone", "số điện thoại", phone("010-3333-4444"), True)], 2, 30, "레 마이 | 베트남 | 010-3333-4444",
                   ["name", "country", "phone"]),
 # Form b beside cp5_form_center in form a: a date of birth instead of the address (year - month - day, taught in unit r).
 "cp5_form_bank": ("simple_form", FORM, "Hãy điền phiếu mở tài khoản ở ngân hàng với các thông tin trên thẻ." + HANGUL_FORM, [("Tên", "Trần Nam (viết 쩐 남)"), ("Ngày tháng năm sinh (생년월일)", "ngày 15 tháng 3 năm 1999 (viết 1999년 3월 15일)"), ("Điện thoại", "010-5555-6666")],
                   [("name", "tên", name_field("쩐 남"), True), ("birthdate", "ngày tháng năm sinh", day("1999년 3월 15일", "1999년 3월 15", "1999년 03월 15일", "19990315", "99년 3월 15일", "990315", label="생년월일"), True), ("phone", "số điện thoại", phone("010-5555-6666"), True)], 2, 30,
                   "쩐 남 | 1999년 3월 15일 | 010-5555-6666", ["name", "birthdate", "phone"]),
 "a1cap_note_station": ("short_message", MSG, "Hãy nhắn cho Hoa: gọi tên bạn ấy, rồi hẹn gặp ở nhà ga lúc 5 giờ.", [("Gửi", "Hoa (viết 호아)"), ("Giờ", "5 giờ")],
                        [("who", "tên người nhận", to("호아", "언니", "누나"), True), ("place", "ở nhà ga", ["역에서", "역에서만", "역 앞에서", "역 안에서", "역 밖에서", "역 입구에서", "역으로", "역 앞으로", "역에 오세요", "역에 와 주세요"] + cop("역")[:3] + [v for st in ("기차역", "지하철역", "전철역") for v in (f"{st}에서", f"{st} 앞에서", f"{st}으로")], False),
                         ("time", "giờ hẹn", at("다섯", "역에서", "역 앞에서", "만나요", "만날까요?", "우리 역에서") + at("열일곱"), True), ("meet", "lời hẹn gặp", MEET, False)], 6, 45, "호아 씨, 다섯 시에 역에서 만나요.", None),
 "a1cap_note_bus": ("short_message", MSG, "Hãy nhắn cho Nam: gọi tên bạn ấy, rồi báo xe buýt của bạn đến lúc 6 giờ.", [("Gửi", "Nam (viết 남)"), ("Giờ", "6 giờ")],
                    [("who", "tên người nhận", to("남", "형", "오빠"), True), ("bus", "xe buýt", ["버스는"] + cop("버스", plain=True), False), ("time", "giờ xe đến", at("여섯", "도착") + at("열여덟"), True), ("arrive", "xe đến", ARRIVE, False)], 6, 45,
                    "남 씨, 버스는 여섯 시에 도착해요.", None),
 "a1cap_note_home": ("short_message", MSG, "Hãy nhắn cho Lan: gọi tên bạn ấy, báo bạn đang ở siêu thị, và 5 giờ bạn về nhà.", [("Gửi", "Lan (viết 란)"), ("Giờ", "5 giờ")],
                     [("who", "tên người nhận", to("란", "언니", "누나"), True),
                      ("place", "bạn đang ở siêu thị", [v for m in ("마트", "슈퍼마켓", "슈퍼") for v in x([f"{m}에"], ["", "지금"], HAVE + past("오다") + ["있어"]) + cop(m) + [f"{m}에서"]], False),
                      ("time", "giờ về nhà", at("다섯", "집에", "집으로") + at("열일곱"), True),
                      ("home", "bạn về nhà", x(["집에", "집으로"], [f for v in ("가다", "돌아가다", "오다", "들어가다", "도착하다") for f in now(v) + plan(v)] + ["돌아와요", "돌아올게요", "돌아올 거예요", "가려고 해요"])
                       + x(["집에 다섯 시에", "집에 버스로", "집"], now("가다") + ["갈게요", "갈 거예요"]) + ["집에 가", "집에 갈게", "집에 갈 거야"], False)], 6, 55,
                     "란 씨, 지금 마트에 있어요. 다섯 시에 집에 가요.", None),
 "a1cap_mail_absent": ("short_message", MSG, "Hãy nhắn cho tổ trưởng: chào, báo thứ Năm bạn đi bệnh viện, nên bạn xin nghỉ.", [("Ngày", "thứ Năm")],
                       [("greeting", "lời chào", GREET, False), ("day", "ngày nghỉ", ["목요일에"] + cop("목요일", plain=True), False),
                        ("hospital", "bạn đi bệnh viện", x(["병원에"], now("가다") + ["가야 해요", "가야 돼요", "가야 합니다", "가야 해서", "가야 돼서", "가고 싶어요", "가고 싶습니다", "가서", "가니까", "가는데", "가기 때문에", "가려고 해요", "가려고 합니다"] + plan("가다"))
                         + ["병원 예약이 있어요", "병원 예약이 있습니다", "병원 진료가 있어요", "병원 진료가 있습니다", "병원 가요", "병원 갑니다"], False),
                        ("rest", "xin nghỉ", REST + day_off("목요일", "금요일"), False, other_days("오늘", "내일", "모레", "주말", *(d for d in WEEK if d != "목요일")))], 5, 60, "반장님, 안녕하세요. 목요일에 병원에 가요. 목요일에 쉬어도 돼요?", None),
}

# Words of the variants that are in neither the course nor ko_text.ANSWER_ONLY: accepted from a learner, never shown (the
# check of a shown text, INDEX.course, does not know them). Nouns may take particles and the copula. A word that is not
# here and that the lexicon cannot explain is a slip of the pen, and stops the generator.
ANSWER_NOUNS = set("""친구들 몸살 경기도 고장 곳 국적 극장 댁 도착 동료들 때문 베트남인 수원시 슈퍼 슈퍼마켓 아침밥 아르바이트 아르바이트생 안산시 알바 예약 요리 우리나라 작동 직장 출신""".split())
ANSWER_WORDS = set("""모레 모레부터 결근하겠습니다 결근할게요 가려고 갈래요 감기라서 감사드려요 감사드립니다 감사해요 갑시다 걸렸으니까 게 그다음 그다음에 그러고 근무합니다 근무해요 근무했습니다 근무했어요 남아 남인데
                   다녀요 다녔습니다 다녔어요 다니고 다닙니다 돌아올 돌아올게요 돌아와요 되나요 뚜언이라고 뚜언인데 란아 란이라고 란인데 마이라고 마이인데 멈췄으니까 만나기로 만날래요 만납시다
                   많으십니다 말씀해 먹을래요 볼래요 봅시다 부탁합니다 사나요 사랑합니다 사랑해요 사시나요 사시는 사십니까 수고하십니다 쉬게 시쯤 시쯤에 싶고 싶었습니다 싶은데
                   않아서 않았습니다 어디서 어디십니까 어떠십니까 왔고 움직여요 움직이지 작동하지 움직입니다 이후에 있나요 정각 주실 주실래요 지내요 축하드려요 축하해요 투이라고 투이인데
                   호아라고 호아인데 훙이라고 훙인데
                   가자 갈게 갈까 갈래 기다릴게 꺼졌습니다 꺼졌어요 니다 린이라고 만나자 만날까 먹을까 먹을래 먹자 멈추었습니다 멈추었어요 보자 볼까 볼래 생년월일 생년월일은 싶어 알아들었습니다 알아들었어요 요
                   정지했습니다 정지했어요 지내 하자 할까""".split())
INDEX.nouns |= ANSWER_NOUNS


def spelled_right(tid, sid, v):
    for w in INDEX.tokens(v):
        if not re.search(r"\d|^공일공", w) and w not in ANSWER_WORDS and INDEX.word_problems(w):
            PROBLEMS.append(f"{tid} / {sid}: {v!r}: {w!r} is neither a course word nor in ANSWER_WORDS")


def slot(tid, sid, desc, listed, cue=False, refused=(), repeatable=True):
    """One rubric slot: the variants in order, each followed by its 합쇼체, once per spelling (spaces do not count). A
    proposal's 합쇼체 is -(으)ㅂ시다: 봐요 beside a listed 봅시다 takes no 봅니다."""
    check_vi(tid, desc)
    have = {_bare(v) for v in listed}
    seen, out = set(), []
    for v in listed:
        for f in [v] + ([] if re.search(r"\d", v) else [g for g in _formal_forms("", v, INDEX) if _bare(re.sub(r"니다$", "시다", g)) not in have]):
            f = f.strip()
            if _bare(f) not in seen:
                seen.add(_bare(f))
                spelled_right(tid, sid, f)
                out.append(f)
    return {"id": sid, "description": {"vi": desc}, "variants": out, "cueProvided": cue, **({"repeatable": True} if repeatable else {}), **({"refused": list(dict.fromkeys(refused))} if refused else {})}


def task(slug, spec, reserved):
    fam, obj, instr, cue, slots, mn, mx, model, fields = spec
    tid = f"ko.write.{slug}"
    check_vi(tid, instr)
    t = {"id": tid, "taskFamily": fam, "mode": "guided", "instruction": {"vi": instr}}
    if cue:
        t["cueFacts"] = [{"label": {"vi": a}, "value": b} for a, b in cue]
    if fields:
        t["formFields"] = [{"id": f, "label": FIELDS[f], "slotId": f} for f in fields]
        for f in fields:
            if FIELDS[f] not in FORM_WORDS:
                check(tid, FIELDS[f], plain=True)
            elif not any(FIELDS[f] in a for a, _ in cue):
                PROBLEMS.append(f"{tid}: the field label {FIELDS[f]!r} is no course word and no cue label glosses it")
    else:
        check(tid, model)
    rubric = {"requiredSlots": [slot(tid, *s, repeatable=not fields) for s in slots], "minTokens": mn, "maxTokens": mx}
    t.update({"rubric": rubric, "modelAnswers": [model], "objectiveRefs": [obj], "lexemeRefs": [] if fields else content_refs(model), "scoredEligibility": reserved, "reserved": reserved, "sourceRef": "original-project"})
    return t


def open_task(slug, spec):
    fam, obj, instr, slots, mn, mx, model = spec
    tid = f"ko.write.{slug}"
    check(tid, model)
    check_vi(tid, instr)
    rubric = {"requiredSlots": [slot(tid, *s, repeatable=False) for s in slots], "minTokens": mn, "maxTokens": mx}
    return {"id": tid, "taskFamily": fam, "mode": "open", "instruction": {"vi": instr}, "rubric": rubric, "modelAnswers": [model], "objectiveRefs": [obj], "lexemeRefs": content_refs(model), "scoredEligibility": False, "reserved": False, "sourceRef": "original-project"}


tasks = [task(s, spec, False) for s, spec in GUIDED.items()] + [open_task(s, spec) for s, spec in OPEN.items()] + [task(s, spec, True) for s, spec in RESERVED.items()]
write_jsonl(f"{DRAFTS}/writing/OUTPUT.jsonl", tasks)
report()
print(len(tasks), "tasks", sum(t["reserved"] for t in tasks), "reserved", dict(Counter(t["taskFamily"] for t in tasks)))
