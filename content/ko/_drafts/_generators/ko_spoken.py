"""What a spoken answer must contain (requiredConcepts), written once for ko-speech-s4.py and ko-scenarios-s6.py (D-10).

A slot is a list of forms, here one string with | between them. The grader looks for a form as a run of tokens anywhere in
the answer, and cannot look for what must NOT be there, so whatever decides between right and wrong stands inside the
run: the verb with its ending (never a bare stem), the number, the noun in front of 못 / 안 / 조금.
say() gives the endings of one statement together: an item that takes 근무하고 있어요 takes 근무하고 있습니다 too. A turn
that asks takes the asking kinds only: 은행이 어디입니다 is not a question.
"""
import re

from ko_text import _eu, _formal, _past, aeo, ends_in_consonant, obj


def _n(v):
    """The stem before an ending in ㄴ: a final ㄹ goes (알다 → 아는데요, 만들다 → 만드나요)."""
    s = v[:-1]
    k = ord(s[-1]) - 0xAC00
    return s[:-1] + chr(ord(s[-1]) - 8) if k % 28 == 8 else s


# kind: the endings of one meaning, 해요체 and 합쇼체 side by side; 해요체 is the same for a statement and a question
ENDINGS = {
    "now": lambda v: [aeo(v) + "요", _formal(v), v[:-1] + "은데요" if v in ("좋다", "많다") else _n(v) + "는데요"],
    "now?": lambda v: [aeo(v) + "요", _formal(v, True), _n(v) + "나요", v[:-1] + "죠"],
    "on": lambda v: [v[:-1] + "고 있어요", v[:-1] + "고 있습니다", v[:-1] + "고 있는데요"],
    "will": lambda v: [_eu(v, "ㄹ") + x for x in (" 거예요", " 겁니다", " 것입니다")],
    "shall": lambda v: [_eu(v, "ㄹ게요"), v[:-1] + "겠습니다"],
    "lets": lambda v: [_eu(v, "ㄹ까요"), _eu(v, "ㄹ") + "래요"],
    "want": lambda v: [v[:-1] + "고 " + x for x in ("싶어요", "싶습니다", "싶은데요", "싶은데")],
    "can": lambda v: [_eu(v, "ㄹ") + " 수 " + x for x in ("있어요", "있습니다")],
    "can?": lambda v: [_eu(v, "ㄹ") + " 수 " + x for x in ("있어요", "있습니까", "있나요", "있을까요")],
    "cannot": lambda v: [_eu(v, "ㄹ") + " 수 " + x for x in ("없어요", "없습니다")] + [v[:-1] + "지 " + x for x in ("못해요", "못합니다")],
    "may?": lambda v: [aeo(v) + "도 " + x for x in ("돼요", "됩니까", "되나요", "될까요", "괜찮아요")],
    "must": lambda v: [aeo(v) + "야 " + x for x in ("해요", "합니다", "돼요", "됩니다")],
    "must?": lambda v: [aeo(v) + "야 " + x for x in ("해요", "합니까", "하나요", "하죠", "할까요", "돼요", "됩니까", "되나요", "되죠", "될까요")],
    "if": lambda v: [_eu(v, "면") + " " + x for x in ("돼요", "됩니까", "되나요", "될까요")],
    "give": lambda v: [aeo(v) + " " + x for x in ("주세요", "주십시오", "주시겠어요", "주실 수 있어요", "줄 수 있어요")],
    "past": lambda v: [_past(v) + "어요", _past(v) + "습니다", _past(v) + "는데요"],
    "try": lambda v: [_eu(v, "면")[:-1] + "려고" + x for x in (" 해요", " 합니다", " 왔어요", " 왔습니다", "요")],
    "go": lambda v: [_eu(v, "러") + " " + x for x in ("왔어요", "왔습니다", "가요", "갑니다", "갈까요")],
}


def G(*slots):
    """requiredConcepts: one slot per argument."""
    return [list(dict.fromkeys(s.split("|"))) for s in slots]


def join(*parts):
    """Every sequence of one piece from each part ("" = nothing): join("봉투|봉투를", "|좀", "주세요")."""
    out = [""]
    for p in parts:
        out = [f"{o} {x}".strip() for o in out for x in p.split("|")]
    return "|".join(out)


def say(phrases, kinds):
    """The endings `kinds` of every phrase of `phrases`. "일~하다": the noun with and without its object particle."""
    out = []
    for p in phrases.split("|"):
        # A noun is written together with 하다 / 드리다 only; 휴가쓰다 would conjugate as one verb (휴가싸도).
        if re.search(r"~(?! |하다|드리다)", p):
            raise SystemExit(f"say(): write {p.replace('~', '~ ')!r}, with a space")
        for q in ([p.replace("~", ""), obj(p[: p.index("~")]) + " " + p[p.index("~") + 1:].strip()] if "~" in p else [p]):
            head, _, verb = q.rpartition(" ")
            out += [f"{head} {x}".strip() for k in kinds.split() for x in ENDINGS[k](verb)]
    return "|".join(dict.fromkeys(out))


def be(noun):
    """N이에요 / 예요 and its sisters."""
    return "|".join(noun + x for x in (("이에요", "입니다", "이요", "인데요") if ends_in_consonant(noun) else ("예요", "입니다", "요", "인데요")))


def name(n, *heard):
    """A name with the copula, -(이)라고 하다 or -인데요; `heard`: how a recogniser that does not know the name may write it."""
    link = "이라고" if ends_in_consonant(n) else "라고"
    return "|".join([n + ("이에요" if ends_in_consonant(n) else "예요"), f"{n}입니다", f"{n}인데요", f"{n}{link} 해요", f"{n}{link} 합니다", *heard])


def ask_for(nouns, counts=""):
    """Asking for a thing, the number between the noun and the verb (봉투 하나 주세요, 봉투가 필요해요): 봉투 두 장 주세요
    is not asking for one."""
    give = "주세요|주십시오|주시겠어요|부탁해요|부탁합니다|부탁드려요|부탁드립니다"
    out = []
    for n in nouns.split("|"):
        with_subj = n + ("이" if ends_in_consonant(n) else "가")
        out += [join(f"{n}|{obj(n)}|{n}도", counts, "|좀", give), join(f"{n}|{with_subj}|{n}도", counts, "필요해요|필요합니다")]
    return "|".join(out)


def yes(*rest):
    """네 / 예 with what a polite speaker adds: the run holds both, because the rest alone does not say yes."""
    return join("네|예", "|".join(rest))


def ask_be(noun):
    """N이에요? and its sisters in a question: 입니까, never the statement 입니다."""
    return "|".join(noun + x for x in (("이에요", "입니까", "이요", "인가요", "이죠") if ends_in_consonant(noun) else ("예요", "입니까", "요", "인가요", "죠")))


THANKS = "감사합니다|감사해요|감사드립니다|감사드려요|고맙습니다|고마워요"
GLAD = "반갑습니다|반가워요|만나서 반갑습니다|만나서 반가워요|잘 부탁드립니다|잘 부탁합니다"
_NAMES = ("남", "호아", "마이", "란", "민", "흐엉")
_TOWNS = "하노이|호찌민|호치민|다낭|나짱|후에|하이퐁|껀터|응에안|하띤|타인호아|닌빈|남딘|하이즈엉|박닌|박장|꽝빈|동나이|빈즈엉|달랏|칸호아"
VIETNAM = "|".join([be("베트남 사람"), be("베트남인"), be("베트남"), "베트남요", be("베트남 출신"), "|".join(join("베트남에서|하노이에서|호찌민에서", "온", be(n)) for n in ("사람", "근로자", "학생", "직원", *_NAMES)), "베트남이 고향이에요|베트남이 고향입니다", say("베트남에서 오다", "past")]
                   + [f"베트남 {t}{x}" for t in _TOWNS.split("|") for x in ("에서 왔어요", "에서 왔습니다", " 사람", "이에요" if ends_in_consonant(t) else "예요", "입니다")])
# what one does there, after "공장에서" / "편의점에서"
WORK = say("일~하다|일~ 하다|근무하다", "now on") + "|일하는 사람"


def works_at(place, *more):
    """Working at a place, as one run: 공장 옆 식당에서 일해요 is the restaurant."""
    return G("|".join([join(f"{place}에서", "|오늘", WORK + "|일하는 직원|일하는데|일하고요"), join(f"{place}에|{place}", say("다니다", "now on") + "|다니는 사람|다니는 직원"), f"직장은 {place}이에요|직장은 {place}입니다|{place}이 직장이에요",
                       *(be(f"{place} {w}") for w in ("직원", "근로자", "노동자")), *more]))


FACTORY = join("공장에서", "자동차|옷|핸드폰|상자|기계", "만들어요|만듭니다|만들고 있어요|만들고 있습니다")
# paying by card, said or asked
CARD = "|".join([join("카드로", say("하다|계산하다|결제하다|내다|지불하다", "now shall will lets want can? may? if give") + "|돼요|되나요|됩니까|될까요"),
                 join("카드로", "|계산|결제", "부탁해요|부탁합니다|부탁드려요|부탁드립니다"), join("카드|카드도|카드 결제", "돼요|되나요|됩니까|될까요|가능해요"), "카드 받아요|카드 받으세요|카드 할게요|카드 괜찮아요|카드로 괜찮아요", say("카드 결제하다|카드 계산하다|카드~ 쓰다|카드~ 사용하다|카드로 돈~ 내다", "shall will want can? may?"),
                 join("카드로|카드", "계산|결제", "돼요|되나요|됩니까|될까요|가능해요|가능합니까|가능한가요")])
WHERE = "|".join(["어디예요|어디 있어요|어디에 있어요|어디입니까|어디 있습니까|어디에 있습니까|어디인가요|어디 있나요|어디에 있나요|어디죠|어디인지|어디에 있는지|어디쯤"])


def elsewhere(place):
    """Refused beside way(): another thing at or near the place (은행 근처에 화장실 있어요?). Another stop may be where one
    sets out from (은행에 역에서 어떻게 가요), so it is refused only behind 근처."""
    things = "화장실|식당|편의점|약국|병원|카페|마트|시장|호텔"
    return "|".join([join(place, "근처|근처에|근처에 있는|에|에서|에 있는|안에|앞에|옆에", things), join(place, "근처|근처에|근처에 있는", "은행|역|지하철역|버스 정류장")])


def way(place, *more):
    """Asking where a place is or how to get there. The place is where one goes: 역에서 화장실이 어디예요 asks for the toilet,
    시청에서 역에 어떻게 가요 goes the other way."""
    to, goal = [], []
    for p in place.split("|"):
        c = ends_in_consonant(p)
        ro = p + ("으로" if c and not p.endswith("울") else "로")
        goal += [f"{p}에", f"{p}까지", ro]
        to += [p + ("이" if c else "가"), p + ("은" if c else "는"), p + ("을" if c else "를"), f"{p}도", *(f"{p} {x}" for x in ("어디", "어떻게", "가는", "가려면", "가려고", "가고", "찾고", "위치"))]
    # without a particle: 이 근처에 은행 있어요?
    here = join("근처에|근처|주변에|여기", place, "있어요|있습니까|있나요|있을까요|없어요|없나요") + "|" + join(place, "이 근처에|이 주변에|여기 근처에", "있어요|있습니까|있나요|있을까요")
    return G("|".join([*to, *goal, here, join("근처에", place)]), "|".join([WHERE, here, join("어떻게", "|".join(goal), say("가다", "now? can? must? if")), "어느 쪽|어떻게 가는지|어떻게 해요|어떻게 합니까|어떻게 해야 돼요|어떻게 해야 해요|어떻게 해야 합니까|길 좀|길을 알려 주세요|길을 가르쳐 주세요",
                              join("어떻게", say("가다", "now? can? must? if")), say("가다", "want try"), say("찾다", "now on"), *more]))
