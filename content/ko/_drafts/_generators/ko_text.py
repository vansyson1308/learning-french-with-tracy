"""Korean text rules of the ko-vi generators (lessons, concepts, self-check), after ja_text.py.

 - Hangul arithmetic: split / join a syllable block, its final consonant (받침).
 - A conjugator for the verbs and adjectives of the lexicon: the 해요체 present, past, future, the honorific (으)세요, the
   합쇼체 (ㅂ니다 / 습니다), the connective and modifier forms the course uses, with the irregular stems (ㅂ, ㄷ, ㅅ, 르,
   ㅎ, 으, ㄹ, 하다). Each form knows its lemma and its kind (haeyo, formal, banmal, connective, modifier).
 - Index.problems(text): every word of a Korean string is a lexicon surface, a form of a lexicon verb, a noun with its
   particles or copula (allomorph by the final consonant: 은/는, 이/가, 을/를, 과/와, (으)로, 이에요/예요), a name, a
   number (digits or Hangul) with its counter, or one of the few grammar words below; Hangul only (digits allowed);
   sino numbers never stand before a native counter (삼 시) and native ones never before a sino counter (다섯 원).
 - variants(vi, ko): the other renderings a learner may fairly type (D-10 patterns of ja-vi, REVIEW-AI.md): the subject
   or owner the Vietnamese states (저는 … / …; 우리 / 저희 / 제 아버지), numbers in digits or Hangul (세 시 ⇄ 3시),
   안 V ⇄ V-지 않아요, 못 V ⇄ V-지 못해요, an object particle dropped before its verb, 이/가 dropped before 있어요 /
   없어요, a leading time word with or without 은/는, 이거 ⇄ 이것, 하고 ⇄ 와/과 ⇄ (이)랑, 에게 ⇄ 한테. Since the D-10
   review also: 저는 before or after a time word, an object particle added (메뉴를 주세요) and 좀 with 주세요, 일해요 ⇄ 일을
   해요, 회사(에) 가요, X은/이/∅ 어디예요 / 어디(에) 있어요, a vocative before or after the sentence, marked constituents in
   any order before the verb, 커피는 안 마셔요, 이거는 left out or added after "Đây …".
 - fold(s): the typed form the app compares (mirror of foldTypedKorean in src/lib/languages/ko.ts): numbers in words,
   이건 = 이거는 = 이것은, 한테 = 에게, 재밌다 = 재미있다, 보아요 = 봐요, TV = 텔레비전, no spaces or punctuation. Two
   renderings with one fold are one answer, so variants() lists it once.
"""
import itertools, json, os, re

S0, NV, NT = 0xAC00, 21, 28
# Final consonant indices (종성).
T_K, T_N, T_D, T_L, T_M, T_B, T_S, T_SS, T_NG, T_H = 1, 4, 7, 8, 16, 17, 19, 20, 21, 27
V_A, V_AE, V_YA, V_EO, V_E, V_YEO, V_O, V_WA, V_WAE, V_OE, V_YO, V_U, V_WO, V_WI, V_EU, V_I = 0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20
L_R = 5
HANGUL = re.compile(r"[가-힣]")


def is_syl(ch):
    return "가" <= ch <= "힣"


def split(ch):
    c = ord(ch) - S0
    return c // (NV * NT), (c % (NV * NT)) // NT, c % NT


def join(l, v, t=0):
    return chr(S0 + (l * NV + v) * NT + t)


def final(ch):
    return split(ch)[2] if is_syl(ch) else 0


def with_final(word, t):
    l, v, _ = split(word[-1])
    return word[:-1] + join(l, v, t)


def bright(v):
    return v in (V_A, V_YA, V_O, V_YO)


# Sino reading of a digit, for the allomorph after a number written in digits (3시 → 시; 010-1234-5678 → 팔).
DIGIT_SYL = {"0": "영", "1": "일", "2": "이", "3": "삼", "4": "사", "5": "오", "6": "육", "7": "칠", "8": "팔", "9": "구"}


def ends_in_consonant(word):
    """Whether a word closes on a final consonant (받침); digits read in Sino-Korean."""
    w = word.rstrip(".,?!")
    if not w:
        return False
    ch = w[-1]
    if ch in DIGIT_SYL:
        return final(DIGIT_SYL[ch]) != 0
    return final(ch) != 0


# ---------------------------------------------------------------- the conjugator
IRREG_B = {"덥다", "춥다", "가깝다", "어렵다", "쉽다", "무겁다", "가볍다", "뜨겁다", "차갑다", "맵다", "더럽다", "시끄럽다", "어둡다", "귀엽다",
           "아름답다", "반갑다", "고맙다", "외롭다", "무섭다", "부럽다", "두껍다", "미끄럽다", "가렵다", "돕다", "흥미롭다", "즐겁다"}
IRREG_D = {"걷다", "듣다"}
IRREG_S = {"낫다"}
IRREG_H = {"그렇다", "어떻다", "이렇다", "저렇다", "빨갛다", "파랗다", "노랗다", "하얗다", "까맣다"}
REGULAR_REU = {"따르다", "치르다"}


def _contract(stem):
    """The 아/어 form of a regular stem (가 → 가, 오 → 와, 마시 → 마셔, 쓰 → 써, 바쁘 → 바빠, 먹 → 먹어)."""
    head, last = stem[:-1], stem[-1]
    l, v, t = split(last)
    if t:
        return stem + ("아" if bright(v) else "어")
    if v in (V_A, V_EO, V_AE, V_E, V_YEO):
        return stem
    if v == V_O:
        return head + join(l, V_WA)
    if v == V_U:
        return head + join(l, V_WO)
    if v == V_I:
        return head + join(l, V_YEO)
    if v == V_OE:
        return head + join(l, V_WAE)
    if v == V_EU:
        pv = split(head[-1])[1] if head else V_EO
        return head + join(l, V_A if bright(pv) else V_EO)
    return stem + ("아" if bright(v) else "어")


def aeo(lemma):
    """The 아/어 form (the base of 해요, 했어요, 해서, 해 주세요)."""
    s = lemma[:-1]
    if s.endswith("하"):
        return s[:-1] + "해"
    if lemma == "아니다":
        return "아니어"
    if lemma in IRREG_B:
        l, v, _ = split(s[-1])
        return s[:-1] + join(l, v) + ("와" if lemma == "돕다" else "워")
    if lemma in IRREG_D:
        l, v, _ = split(s[-1])
        return s[:-1] + join(l, v, T_L) + ("아" if bright(v) else "어")
    if lemma in IRREG_S:
        l, v, _ = split(s[-1])
        return s[:-1] + join(l, v) + ("아" if bright(v) else "어")
    if lemma in IRREG_H:
        l, v, _ = split(s[-1])
        nv = 3 if v == V_YA else V_AE  # 하얗 → 하얘, 그렇 → 그래, 빨갛 → 빨개
        return s[:-1] + join(l, nv)
    if s.endswith("르") and len(s) >= 2 and lemma not in REGULAR_REU:
        pl, pv, pt = split(s[-2])
        return s[:-2] + join(pl, pv, T_L) + ("라" if bright(pv) else "러")
    return _contract(s)


def _eu_base(lemma):
    """(stem, joins) for the (으) endings: the stem the ending attaches to and whether it needs 으 first."""
    s = lemma[:-1]
    t = final(s[-1])
    if lemma in IRREG_B:
        l, v, _ = split(s[-1])
        return s[:-1] + join(l, v) + "우", False
    if lemma in IRREG_D:
        l, v, _ = split(s[-1])
        return s[:-1] + join(l, v, T_L), True
    if lemma in IRREG_S:
        l, v, _ = split(s[-1])
        return s[:-1] + join(l, v), True
    if lemma in IRREG_H:
        l, v, _ = split(s[-1])
        return s[:-1] + join(l, v), False
    if t == 0:
        return s, False
    if t == T_L:
        return s, False  # ㄹ stems: ㄹ drops before ㄴ ㅂ ㅅ, stays before 면 / 러, merges with ㄹ
    return s, True


def _eu(lemma, ending):
    """Attach a (으) ending: ending is one of 'ㄴ', 'ㄹ', '세요', '셨어요', '십시오', '면', '러', 'ㄹ게요', 'ㄹ까요', '니까'."""
    base, need = _eu_base(lemma)
    lstem = final(base[-1]) == T_L and lemma not in IRREG_D
    if ending in ("ㄴ", "ㄹ"):
        t = T_N if ending == "ㄴ" else T_L
        if need:
            return base + join(11, V_EU, t)  # 은 / 을
        if lstem:
            return with_final(base, t)  # 살 → 산 / 살
        return with_final(base, t)
    if ending in ("ㄹ게요", "ㄹ까요"):
        return _eu(lemma, "ㄹ") + ending[1:]
    if lstem and ending in ("세요", "셨어요", "십시오", "니까"):
        base = with_final(base, 0)  # 살 → 사세요
    return base + ("으" if need else "") + ending


def _formal(lemma, question=False):
    s = lemma[:-1]
    end = "니까" if question else "니다"
    if lemma == "아니다":
        return "아닙" + end
    t = final(s[-1])
    if t == 0:
        return with_final(s, T_B) + end
    if t == T_L:
        return with_final(with_final(s, 0), T_B) + end
    return s + "습" + end


def _past(lemma):
    a = aeo(lemma)
    if lemma == "아니다":
        a = "아니었"
        return a
    return with_final(a, T_SS)


def conjugate(lemma, pos="verb"):
    """{form: kind} for one verb or adjective. A form with a space is several words (갈 거예요)."""
    if not lemma.endswith("다") or len(lemma) < 2 or not all(is_syl(c) for c in lemma):
        return {}
    s = lemma[:-1]
    out = {}
    adj = pos == "adjective" and not (s.endswith("있") or s.endswith("없"))

    def add(form, kind):
        out.setdefault(form, kind)

    a = aeo(lemma)
    past = _past(lemma)
    if lemma == "아니다":
        add("아니에요", "haeyo")
        add("아니요", "haeyo")
    else:
        add(a + "요", "haeyo")
    add(past + "어요", "haeyo")
    add(_formal(lemma), "formal")
    add(_formal(lemma, True), "formal")
    add(past + "습니다", "formal")
    add(past + "습니까", "formal")
    add(lemma, "banmal")
    add(a, "aeo")  # 반말 present, and the base of -아/어 주세요, -아/어도, -아/어야
    add(past + "어", "banmal")
    add(_eu(lemma, "ㄹ") + " 거예요", "haeyo")
    add(_eu(lemma, "ㄹ") + " 거예요?", "haeyo")
    add(_eu(lemma, "ㄹ게요"), "haeyo")
    add(_eu(lemma, "ㄹ까요"), "haeyo")
    add(_eu(lemma, "세요"), "haeyo")
    add(_eu(lemma, "셨어요"), "haeyo")
    add(_eu(lemma, "십시오"), "formal")
    add(_eu(lemma, "면"), "connective")
    add(_eu(lemma, "러"), "connective")
    add(_eu(lemma, "니까"), "connective")
    if not (s.endswith("있") or s.endswith("없")):
        add(_eu(lemma, "ㄴ"), "modifier")  # past modifier of a verb, present modifier of an adjective
    add(_eu(lemma, "ㄹ"), "modifier")
    if s.endswith("있") or s.endswith("없"):
        add(s + "는", "modifier")
    elif adj:
        pass  # an adjective has no 는 modifier (추운, never 춥는)
    elif final(s[-1]) == T_L and lemma not in IRREG_D:
        add(with_final(s, 0) + "는", "modifier")
    else:
        add(s + "는", "modifier")
    for ending in ("고", "지", "지만", "기"):
        add(s + ending, "connective")
    for ending in ("서", "도", "야"):
        add(a + ending, "connective")
    if lemma == "아니다":
        add("아니라", "connective")
    return out


# Honorific and suppletive forms the course uses (먹다 / 마시다 → 드세요, 있다 → 계세요, 자다 → 주무세요).
SUPPLETIVE = {"드세요": "haeyo", "드셨어요": "haeyo", "계세요": "haeyo", "계셨어요": "haeyo", "계십니다": "formal", "주무세요": "haeyo",
              "드십시오": "formal", "드십니까": "formal", "계십니까": "formal", "말씀하세요": "haeyo"}
# Grammar words that are not lexemes of their own: auxiliaries and the dependent nouns of the patterns taught.
GRAMMAR = {
    "거예요": "haeyo", "거예요?": "haeyo", "겁니다": "formal", "겁니까": "formal", "거": "noun", "것": "noun", "수": "noun", "때": "noun",
    "싶어요": "haeyo", "싶었어요": "haeyo", "싶습니다": "formal", "싶어서": "connective", "싶지만": "connective",
    "않아요": "haeyo", "않았어요": "haeyo", "않습니다": "formal", "않습니까": "formal", "않으세요": "haeyo", "싶습니까": "formal", "못합니까": "formal",
    "안녕하십니까": "formal",
    "마세요": "haeyo", "마십시오": "formal", "못해요": "haeyo", "못했어요": "haeyo", "못합니다": "formal",
    "있어요": "haeyo", "있었어요": "haeyo",
    "잘해요": "haeyo", "잘합니다": "formal",  # 잘하다: 잘 + 하다, both in the lexicon
    "불어요": "haeyo",  # 바람이 불어요, taught as a phrase in the guidebook of unit f
}
NOUN_POS = {"noun", "pronoun"}
PARTICLES = ["에서부터", "에서는", "에서도", "에게서", "한테서", "까지는", "부터는", "하고는", "에게는", "한테는", "에는", "에도", "에서", "에게", "한테",
             "까지", "부터", "하고", "처럼", "이랑", "으로", "보다", "께서", "마다", "밖에", "은", "는", "이", "가", "을", "를", "에", "도", "만", "의",
             "와", "과", "랑", "로", "께", "요"]
# Allomorphs: (particle, needs a final consonant). 로 also follows ㄹ.
NEEDS_FINAL = {"은": True, "는": False, "이": True, "가": False, "을": True, "를": False, "과": True, "와": False, "이랑": True, "랑": False,
               "으로": True, "로": False}
COPULA = {"이에요": True, "예요": False, "이었어요": True, "였어요": False, "이세요": True, "세요": False, "입니다": None, "입니까": None,
          "이었습니다": True, "였습니다": False, "이고": None, "고": False, "이지만": None, "지만": False, "일": None, "인": None,
          "이에요?": True, "예요?": False, "이야": True, "야": False}
NATIVE_COUNTERS = {"시", "명", "살", "개", "봉지", "병", "잔", "장", "권", "마리", "대", "시간", "그릇", "사람", "달"}
SINO_COUNTERS = {"원", "층", "월", "년", "호선", "인분", "일"}
SINO_NUM = re.compile(r"^[일이삼사오육칠팔구십백천만]+$")
SINO_COUNTED = re.compile(r"^[일이삼사오육칠팔구십백천만]+(?:월|일|년|층|원|분|번|호선|인분)$")
NATIVE_PLAIN = {"하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉", "열", "스물", "서른", "마흔", "쉰"}
NATIVE_ATTR = {"한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열", "스무", "열한", "열두", "열세", "열네", "스물한", "스물두",
               "스물세", "스물네", "서른", "마흔", "쉰", "열다섯", "스물다섯"}
DIGITS = re.compile(r"^(\d[\d,\-]*)(.*)$")
COUNTER_NAMES = sorted(NATIVE_COUNTERS | SINO_COUNTERS | {"분", "번", "주", "개월", "층", "번째"}, key=len, reverse=True)
NAMES = ["민수", "지영", "수진", "준호", "김", "박", "흐엉", "남", "란", "민", "투이", "응우옌", "호찌민", "하노이", "서울", "부산", "인천", "안산", "수원",
         "화성", "흐엉", "호아", "뚜언", "린", "김민수", "이지영", "박준호", "응우옌 남", "다낭", "마이", "훙", "팜", "레", "쩐"]


def load_lexicon(root):
    path = f"{root}/content/ko/_drafts/staged/content/ko/lexicon/lexemes.json"
    return json.load(open(path, encoding="utf-8"))["lexemes"]


# Words a learner may bring from outside the course: known to the variant generator and to the check of accepted answers,
# never to the check of a text the course itself shows (Index.problems).
ANSWER_ONLY = [
    ("약간", "adverb"), ("어젯밤", "noun"),
    ("이분", "pronoun"), ("그분", "pronoun"), ("저분", "pronoun"), ("전화기", "noun"), ("메뉴판", "noun"), ("정거장", "noun"), ("이곳", "noun"), ("세우다", "verb"), ("기차역", "noun"), ("지하철역", "noun"),
    ("전철", "noun"), ("연세", "noun"), ("요새", "noun"), ("송금", "noun"), ("결제", "noun"), ("분실", "noun"), ("회사 직원", "noun"), ("직원", "noun"),
    ("치우다", "verb"), ("정리하다", "verb"), ("분실하다", "verb"), ("직진하다", "verb"), ("좌회전하다", "verb"), ("우회전하다", "verb"),
    ("송금하다", "verb"), ("결제하다", "verb"), ("주의하다", "verb"), ("이해하다", "verb"), ("부치다", "verb"), ("다녀오다", "verb"),
    ("전화드리다", "verb"), ("뵈다", "verb"), ("들어오다", "verb"), ("봉지", "noun"), ("죄송하다", "adjective"), ("미안하다", "adjective"), ("잃다", "verb"), ("걸다", "verb"), ("보이다", "verb"),
    ("걸어가다", "verb"), ("되다", "verb"), ("쉬다", "verb"), ("늦다", "verb"), ("공일공", "noun"), ("내다", "verb"), ("흥미롭다", "adjective"), ("즐겁다", "adjective"), ("곧장", "adverb"), ("쭉", "adverb"),
    ("그렇지만", "conjunction"), ("그래도", "conjunction"), ("그럼", "interjection"), ("또", "adverb"), ("조금", "adverb"), ("정말", "adverb"), ("진짜", "adverb"), ("매우", "adverb"), ("참", "adverb"), ("무척", "adverb"), ("요즈음", "noun"), ("베트남인", "noun"), ("총", "adverb"), ("모두", "adverb"),
    # spoken answers (ko-speech-s4.py, ko-scenarios-s6.py)
    ("태어나다", "verb"), ("다니다", "verb"), ("아뇨", "interjection"), ("아니오", "interjection"), ("진심", "noun"), ("녹차", "noun"), ("티켓", "noun"), ("복통", "noun"), ("배탈", "noun"),
    ("부탁하다", "verb"), ("부탁드리다", "verb"), ("축하하다", "verb"), ("축하드리다", "verb"), ("감사하다", "adjective"), ("감기약", "noun"), ("약속", "noun"), ("성인", "noun"),
    *((c, "noun") for c in "제주 대전 대구 광주 울산 서울역 부산역 대구역 수원역 안산역 대전역".split()),
    # typed answers of the second review pass
    ("연차", "noun"), ("이체", "noun"), ("이체하다", "verb"), ("계좌", "noun"), ("꺾다", "verb"), ("전철역", "noun"), ("접속", "noun"), ("접속하다", "verb"), ("연결", "noun"),
    ("연결하다", "verb"), ("연결되다", "verb"), ("도보", "noun"), ("지각하다", "verb"), ("출근하다", "verb"), ("요리", "noun"), ("계속", "adverb"), ("두통", "noun"), ("그러나", "conjunction"), ("데", "noun"),
]


# Endings the course does not teach yet and a learner may type: -겠습니다, -겠어요, -(으)ㄴ데(요) / -는데(요), -네요.
ANSWER_FORMS = {"걸": "noun", "건": "noun", "이게": "noun", "이건": "noun", "보여": "aeo", "갔다": "connective", "되십니까": "formal", "되세요": "haeyo",
                "주시겠어요": "haeyo", "주시겠습니까": "formal", "봬요": "haeyo", "뵈어요": "haeyo", "뵐게요": "haeyo", "뵙겠습니다": "formal", "말아": "aeo", "남이라고": "connective", "남인데요": "haeyo", "살이십니까": "formal"}


def _answer_forms(lemma, adjective):
    s = lemma[:-1]
    drop = with_final(s, 0) if final(s[-1]) == T_L and lemma not in IRREG_D else s
    out = {s + "겠습니다": "formal", s + "겠습니까": "formal", s + "겠어요": "haeyo", drop + "네요": "haeyo", _past(lemma) + "는데": "connective"}
    out[_eu(lemma, "ㄴ") + "데" if adjective else drop + "는데"] = "connective"
    if not adjective or lemma in ("있다", "없다"):
        out[drop + "나요"] = "haeyo"
    return out


ANSWER_FORMS.update({"누구십니까": "formal", "만납시다": "formal", "봅시다": "formal", "몇이에요": "haeyo", "몇이세요": "haeyo", "몇입니까": "formal", "몇이십니까": "formal", "있으세요": "haeyo", "있으십니까": "formal", "호아라고": "connective", "마이라고": "connective", "없는데요": "haeyo", "원인데요": "haeyo",
                     **{n + e: "haeyo" for n in ("월요일", "금요일", "일요일", "십일", "이십일", "시") for e in ("이네요", "인데요")}, "시네요": "haeyo", "자전거네요": "haeyo", "어제부터인데요": "haeyo", "물론이죠": "haeyo", "못하지만": "connective", "가지고": "connective", "그건": "noun", "저건": "noun", "주시면": "connective"})  # the names of two scenarios, with -(이)라고 하다


class Index:
    def __init__(self, lexemes, course_only=False):
        self.course = self if course_only else Index(lexemes, True)
        if not course_only:
            have = {x["surface"] for x in lexemes}
            lexemes = list(lexemes) + [{"surface": w, "partOfSpeech": pos} for w, pos in ANSWER_ONLY if w not in have]
        self.lex = {x["surface"]: x for x in lexemes}
        self.forms = {}  # word → (lemma, kind)
        self.nouns = set(NAMES)
        self.words = set()
        for x in lexemes:
            surf, pos = x["surface"], x["partOfSpeech"]
            if pos in ("verb", "adjective") and surf.endswith("다") and " " not in surf:
                for form, kind in conjugate(surf, pos).items():
                    parts = form.split(" ")
                    self.forms.setdefault(parts[0], (surf, kind if len(parts) == 1 else "modifier"))
            if " " in surf:
                for w in surf.split(" "):
                    self.words.add(w)
            else:
                self.words.add(surf)
            if pos in NOUN_POS or (pos == "other" and surf in ("명", "시", "분", "살", "병", "잔", "장", "권", "마리", "대", "번", "층", "씨", "님")):
                self.nouns.add(surf)
            if pos == "noun" and " " in surf:
                self.nouns.add(surf.split(" ")[-1])
        for w, k in {**SUPPLETIVE, **GRAMMAR}.items():
            self.forms.setdefault(w, (w, k))
        for w in ("거", "것", "수", "때"):
            self.nouns.add(w)
        if not course_only:
            self.nouns.add("안")  # 방 안에: inside
            for x in lexemes:
                surf = x["surface"]
                if x["partOfSpeech"] in ("verb", "adjective") and surf.endswith("다") and " " not in surf and len(surf) > 1 and all(is_syl(c) for c in surf):
                    for form, kind in _answer_forms(surf, x["partOfSpeech"] == "adjective").items():
                        self.forms.setdefault(form, (surf, kind))
            for form, kind in ANSWER_FORMS.items():
                self.forms.setdefault(form, (form, kind))
        # 저 / 나 / 누구 + 가 contract: 제가, 내가, 누가 (the particle check rejects 저가, 누구가)
        self.words |= {"제가", "내가", "누가"}
        self.adverbs = {x["surface"] for x in lexemes if x["partOfSpeech"] in ("adverb", "determiner", "interjection", "conjunction")}

    # -------------------------------------------------------------- one word
    def number_word(self, w):
        return bool(SINO_NUM.match(w)) or w in NATIVE_PLAIN or w in NATIVE_ATTR or self.compound_native(w)

    @staticmethod
    def compound_native(w):
        for tens in ("열", "스물", "서른", "마흔", "쉰"):
            if w.startswith(tens) and w[len(tens):] in NATIVE_PLAIN | {"한", "두", "세", "네"}:
                return True
        return False

    def nounish(self, w):
        if w in self.nouns or self.number_word(w):
            return True
        # a Sino-Korean number written together with its counter: 삼월, 오일, 십 분 → 십분 (dates are written solid)
        if SINO_COUNTED.match(w) or w in ("유월", "시월"):
            return True
        m = DIGITS.match(w)
        if m:
            rest = m.group(2)
            return rest == "" or rest in COUNTER_NAMES
        # a name + 씨 / 님 written together (흐엉씨) is still a name
        return False

    def copula_ok(self, w):
        """N + copula; returns None when not a copula form, else a problem string or ''."""
        for cop in sorted(COPULA, key=len, reverse=True):
            if w.endswith(cop) and len(w) > len(cop):
                base = w[: -len(cop)]
                if not self.nounish(base):
                    # 한 시까지예요, 서울에서예요: the copula after a noun with its particle
                    inner = next((p for p in ("까지", "부터", "에서", "에게", "한테") if base.endswith(p) and self.nounish(base[: -len(p)])), None)
                    if inner is None:
                        continue
                    base = inner
                need = COPULA[cop]
                if need is not None and ends_in_consonant(base) != need:
                    if cop in ("고", "지만") and need is False and ends_in_consonant(base):
                        continue
                    if cop in ("세요",) and ends_in_consonant(base):
                        continue
                    return f"copula {cop!r} after {base!r} (use {'이에요' if ends_in_consonant(base) else '예요'} by the final consonant)"
                return ""
        return None

    def particle_problem(self, base, p):
        need = NEEDS_FINAL.get(p)
        if need is None:
            return ""
        has = ends_in_consonant(base)
        if p == "로" and has and final(base[-1]) == T_L:
            return ""
        if p == "으로" and final(base[-1]) == T_L:
            return f"{base}{p}: after ㄹ the particle is 로"
        if p == "가" and base in ("저", "나", "누구"):
            return f"{base}가: say {'제가' if base == '저' else '내가' if base == '나' else '누가'}"
        if has != need:
            return f"{base}{p}: the particle after {'a final consonant' if has else 'a vowel'} is {_other(p)}"
        return ""

    def word_problems(self, w, depth=0):
        """'' when the word is fine, else why not. w is one eojeol without punctuation."""
        if w in self.words or w in self.forms or self.nounish(w):
            return ""
        c = self.copula_ok(w)
        if c is not None:
            return c
        if self.course is not self and w.endswith("인가요") and (self.nounish(w[:-3]) or w[:-3] in self.words or w[:-3] in COUNTER_NAMES):
            return ""  # 얼마인가요: a question ending of accepted answers only
        if depth > 1:
            return f"{w!r} is not a lexicon word, a form of one, or a noun with its particles"
        # particles, up to two (에서는, 까지도 …), after a noun, a number, an adverb or a name; 요 after any word (저도요)
        for p in PARTICLES:
            if not (w.endswith(p) and len(w) > len(p)):
                continue
            base = w[: -len(p)]
            if p == "요":
                if self.word_problems(base, depth + 1) == "":
                    return ""
                continue
            if self.nounish(base) or (base in self.words and base not in self.forms):
                return self.particle_problem(base, p)
            for p2 in PARTICLES:
                if p2 != "요" and base.endswith(p2) and len(base) > len(p2):
                    b2 = base[: -len(p2)]
                    if self.nounish(b2) or (b2 in self.words and b2 not in self.forms):
                        return self.particle_problem(b2, p2)
        return f"{w!r} is not a lexicon word, a form of one, or a noun with its particles"

    # -------------------------------------------------------------- a string
    def tokens(self, text):
        text = re.sub(r"(?<=\d),(?=\d)", "", text)  # 5,000원 is one word
        return [t for t in re.split(r"[\s.,?!~:;\"'()…·/]+", text) if t]

    def problems(self, text, answer=False):
        """What is wrong with a text the course shows; answer=True: with an answer it accepts (ANSWER_ONLY words pass)."""
        if not answer and self.course is not self:
            return self.course.problems(text)
        out = []
        if re.search(r"[A-Za-z]", text):
            out.append(f"{text!r}: Latin letters in Korean text")
        if re.search(r"[一-鿿]", text):
            out.append(f"{text!r}: hanja in Korean text")
        if re.search(r"[ㄱ-ㅣ]", text):
            out.append(f"{text!r}: a loose jamo in Korean text")
        toks = self.tokens(text)
        for t in toks:
            p = self.word_problems(t)
            if p:
                out.append(p)
        out += self.number_problems(toks)
        return out

    def base_of(self, w):
        """A word without its particles / copula (for the number rule)."""
        for cop in sorted(COPULA, key=len, reverse=True):
            if w.endswith(cop) and self.nounish(w[: -len(cop)]):
                return w[: -len(cop)]
        for p in PARTICLES:
            if w.endswith(p) and self.nounish(w[: -len(p)]):
                return w[: -len(p)]
        return w

    def number_problems(self, toks):
        out = []
        for a, b in zip(toks, toks[1:]):
            nb = self.base_of(b)
            if nb in NATIVE_COUNTERS and nb != "달":
                if SINO_NUM.match(a) and a not in ("이",):
                    out.append(f"{a} {b}: {nb} counts with native numbers (한, 두, 세 …), not {a}")
                if a in ("하나", "둘", "셋", "넷", "스물"):
                    out.append(f"{a} {b}: before a counter the native number is {_attr(a)}")
            if nb in SINO_COUNTERS and nb != "일":
                if a in NATIVE_ATTR or a in NATIVE_PLAIN:
                    out.append(f"{a} {b}: {nb} counts with Sino-Korean numbers (일, 이, 삼 …), not {a}")
        return out

    # -------------------------------------------------------------- lexeme references
    def lexemes_of(self, text):
        """The lexicon surfaces a Korean text uses, in order: set phrases first (as written), then each word as a
        surface, a form of a verb (its lemma), or a noun with its particles / copula."""
        if self.course is not self:
            return self.course.lexemes_of(text)
        out = []

        def add(s):
            if s in self.lex and s not in out:
                out.append(s)

        rest = text
        for s in sorted((s for s in self.lex if " " in s), key=len, reverse=True):
            if s in rest:
                add(s)
                rest = rest.replace(s, " ")
        for t in self.tokens(rest):
            if t in self.lex:
                add(t)
                continue
            if t in self.forms and self.forms[t][0] in self.lex:
                add(self.forms[t][0])
                continue
            base = self.base_of(t)
            for p in ("까지", "부터", "에서", "에게", "한테"):
                if base.endswith(p) and base[: -len(p)] in self.lex:
                    base = base[: -len(p)]
            if base in self.lex:
                add(base)
        return out

    # -------------------------------------------------------------- speech level
    def sentence_ends(self, text):
        """(last word, kind) of each sentence; kind is haeyo / formal / banmal / fragment."""
        out = []
        for sent in re.split(r"(?<=[.?!])\s+", text.strip()):
            toks = self.tokens(sent)
            if not toks:
                continue
            last = toks[-1]
            out.append((last, self.kind(last)))
        return out

    def kind(self, w):
        if w.endswith("요") or w.endswith("니다") or w.endswith("니까") or w.endswith("시오"):
            return "formal" if (w.endswith("니다") or w.endswith("니까") or w.endswith("시오")) else "haeyo"
        if w in self.forms:
            k = self.forms[w][1]
            if k in ("banmal", "aeo", "connective"):
                return "banmal"
            return k
        if w == "안녕" or w.endswith("야"):
            return "banmal"
        return "fragment"


def _other(p):
    pairs = {"은": "는", "는": "은", "이": "가", "가": "이", "을": "를", "를": "을", "과": "와", "와": "과", "이랑": "랑", "랑": "이랑", "으로": "로", "로": "으로"}
    return pairs.get(p, p)


def _attr(n):
    return {"하나": "한", "둘": "두", "셋": "세", "넷": "네", "스물": "스무"}.get(n, n)


# ---------------------------------------------------------------- numbers
SINO_VAL = {"일": 1, "이": 2, "삼": 3, "사": 4, "오": 5, "육": 6, "칠": 7, "팔": 8, "구": 9}
NATIVE_VAL = {"한": 1, "하나": 1, "두": 2, "둘": 2, "세": 3, "셋": 3, "네": 4, "넷": 4, "다섯": 5, "여섯": 6, "일곱": 7, "여덟": 8, "아홉": 9}
NATIVE_TENS = {"열": 10, "스물": 20, "스무": 20, "서른": 30, "마흔": 40, "쉰": 50}


def sino_value(w):
    if not SINO_NUM.match(w):
        return None
    total, cur, big = 0, 0, 0
    for ch in w:
        if ch in SINO_VAL:
            cur = SINO_VAL[ch]
        elif ch == "십":
            total += (cur or 1) * 10
            cur = 0
        elif ch == "백":
            total += (cur or 1) * 100
            cur = 0
        elif ch == "천":
            total += (cur or 1) * 1000
            cur = 0
        elif ch == "만":
            big += (total + cur or 1) * 10000
            total, cur = 0, 0
    return big + total + cur


def native_value(w):
    if w in NATIVE_VAL:
        return NATIVE_VAL[w]
    if w in NATIVE_TENS:
        return NATIVE_TENS[w]
    for t, v in NATIVE_TENS.items():
        if w.startswith(t) and w[len(t):] in NATIVE_VAL:
            return v + NATIVE_VAL[w[len(t):]]
    return None


def digits_of(n, comma):
    s = str(n)
    if comma and n >= 1000:
        s = f"{n:,}"
    return s


def number_spellings(ko):
    """세 시 ⇄ 3시, 오천 원 ⇄ 5,000원 ⇄ 5000원, 두 명 ⇄ 2명, 3시 → 세 시, 5,000원 → 오천 원."""
    out = set()
    toks = ko.split(" ")
    for i in range(len(toks) - 1):
        a, b = toks[i], toks[i + 1]
        counter = next((c for c in COUNTER_NAMES if b.startswith(c)), None)
        if counter is None:
            continue
        v = native_value(a) if counter in NATIVE_COUNTERS else sino_value(a)
        if v is None and counter in ("분", "번", "주", "개월", "번째"):
            v = sino_value(a) if counter != "번째" else native_value(a)
        if v is None:
            continue
        for comma in (True, False):
            out.add(" ".join(toks[:i] + [digits_of(v, comma) + b] + toks[i + 2:]))
    for i, t in enumerate(toks):
        m = DIGITS.match(t)
        if not m or "-" in m.group(1):
            continue
        num = int(m.group(1).replace(",", ""))
        rest = m.group(2)
        counter = next((c for c in COUNTER_NAMES if rest.startswith(c)), None)
        if counter is None:
            continue
        if counter in NATIVE_COUNTERS and 1 <= num <= 59:
            word = _native_attr(num)
        elif counter in NATIVE_COUNTERS:
            continue
        else:
            word = _sino(num)
        out.add(" ".join(toks[:i] + [word, rest] + toks[i + 1:]))
        if comma_free := m.group(1).replace(",", ""):
            if comma_free != m.group(1):
                out.add(" ".join(toks[:i] + [comma_free + rest] + toks[i + 1:]))
            elif num >= 1000:
                out.add(" ".join(toks[:i] + [f"{num:,}" + rest] + toks[i + 1:]))
    return sorted(out)


def _native_attr(n):
    units = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"]
    tens = ["", "열", "스물", "서른", "마흔", "쉰"]
    if n == 20:
        return "스무"
    return tens[n // 10] + units[n % 10]


def _sino(n):
    digits = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"]
    out = ""
    if n >= 10000:
        m = n // 10000
        out += ("" if m == 1 else _sino(m)) + "만"
        n %= 10000
    for value, name in ((1000, "천"), (100, "백"), (10, "십")):
        d = n // value
        if d:
            out += ("" if d == 1 else digits[d]) + name
        n %= value
    return out + digits[n] if (out or n) else "영"


# ---------------------------------------------------------------- the renderings a learner may type
FAMILY = {"아버지", "어머니", "아빠", "엄마", "부모님", "형", "오빠", "누나", "언니", "동생", "남동생", "여동생", "할아버지", "할머니", "남편", "아내", "아들",
          "딸", "가족", "형제", "아기"}
OWNED = {"회사", "집", "고향", "나라", "반장님", "사장님", "방", "기숙사", "공장"}
TIME_LEAD = ["오늘", "내일", "어제", "지금", "요즘", "주말에", "아침에", "저녁에", "오전에", "오후에", "밤에", "이번 주에", "다음 주에", "월요일에",
             "토요일에", "일요일에", "평일에"]


def _bare(s):
    return re.sub(r"[.,?!\s]", "", s)


def fold(s):
    """Mirror of foldTypedKorean (src/lib/languages/ko.ts), without the phone / date / clock folds."""
    s = re.sub(r"(?<=\d),(?=\d{3})", "", s)
    s = re.sub(r"\s+", " ", re.sub(r"[.,?!]", " ", s)).strip()

    def spell(m):
        n, rest = m.group(1), m.group(2)
        if n.startswith("0") and len(n) > 1 or len(n) > 8:
            return m.group(0)
        counter = next((c for c in COUNTER_NAMES if rest.startswith(c)), None)
        if counter in NATIVE_COUNTERS and 1 <= int(n) <= 59:
            return _native_attr(int(n)) + rest
        return _sino(int(n)) + rest

    s = re.sub(r"(?<![\d\-])(\d+)(?![\d\-]) ?([가-힣]*)", spell, s)
    s = re.sub(r"(?:TV|티비|티브이)(를|는|가)?", lambda m: "텔레비전" + {"를": "을", "는": "은", "가": "이", None: ""}[m.group(1)], s)
    s = re.sub(r"휴대폰|휴대전화(를|는|가)?", lambda m: "핸드폰" + {"를": "을", "는": "은", "가": "이", None: ""}[m.group(1)], s)
    for a, b in (("건|거는", "것은"), ("게|거가", "것이"), ("걸|거를", "것을")):
        s = re.sub(rf"(^| )([이그저])(?:{a})(?= |$)", rf"\1\2{b}", s)
    s = re.sub(r"(^| )([이그저])거(예요|도|입니다|입니까)", lambda m: m.group(1) + m.group(2) + "것" + ("이에요" if m.group(3) == "예요" else m.group(3)), s)
    s = s.replace("재밌", "재미있").replace("한테", "에게").replace("거 같", "것 같")
    s = re.sub(r"하여(?=[요ㅆ]|$)", "해", s).replace("하였", "했")

    def contract(m):
        l, v, t = split(m.group(1))
        _, v2, t2 = split(m.group(2))
        nv = {(V_O, V_A): V_WA, (V_U, V_EO): V_WO, (V_I, V_EO): V_YEO, (V_OE, V_EO): V_WAE}.get((v, v2))
        return m.group(0) if t or nv is None else join(l, nv, t2)

    return re.sub(r"([가-힣])([아어았었])", contract, s).replace(" ", "")


def dictation_spacings(text):
    """The accepted spacings of a dictated text beside its own: any of its spaces left out (띄어쓰기 is not what a dictation
    at A1 tests, and the whole text without spaces already passes)."""
    gaps = [i for i, c in enumerate(text) if c == " "][:6]
    out = ["".join(c for i, c in enumerate(text) if i not in drop) for n in range(1, len(gaps) + 1) for drop in itertools.combinations(gaps, n)]
    return out if text.replace(" ", "") in out or not gaps else out + [text.replace(" ", "")]


def topic(word):
    return word + ("은" if ends_in_consonant(word) else "는")


def subj(word):
    return word + ("이" if ends_in_consonant(word) else "가")


def obj(word):
    return word + ("을" if ends_in_consonant(word) else "를")


def wa(word):
    return word + ("과" if ends_in_consonant(word) else "와")


def _subject_forms(vi, ko, index):
    out = []
    v = vi.strip().lstrip("\"“")
    toks = ko.split(" ")
    states_i = bool(re.match(r"^(?:(?:Ngày mai|Mai|Hôm nay|Hôm qua|Tuần này|Tuần sau|Tuần trước|Cuối tuần|Chủ nhật|Buổi (?:sáng|trưa|chiều|tối)|Dạo này|Bây giờ|Tối nay) (?:này )?)?(?:[Tt]ôi|Em|Mình)\b", v)) or bool(re.search(r"[.,!?:] (?:Tôi|tôi) ", v))
    if toks and toks[0] in ("저는", "제가") and len(toks) > 1:
        out.append(" ".join(toks[1:]))
    if toks and toks[0] in ("우리는", "저희는") and len(toks) > 1:
        out.append(" ".join(toks[1:]))
        out.append(" ".join(["저희는" if toks[0] == "우리는" else "우리는"] + toks[1:]))
    # 저는 added in front: never before a set phrase or an interjection (알겠습니다, 여보세요, 네), never twice
    first = re.sub(r"[,.?!]+$", "", toks[0]) if toks else ""
    set_phrase = re.sub(r"[.?!]+$", "", ko) in index.lex or (first in index.lex and index.lex[first]["partOfSpeech"] in ("expression", "interjection"))
    if states_i and toks and not set_phrase and not re.search(r"(반갑습니다|뵙겠습니다|안녕하세요)[.,!]? ", ko) and not re.search(r"(^|\s)(저는|나는|제가|저도|저희[는가도]|우리[는가도]|제 \S+[은는] )", ko) and not re.search(r"[.?!]\s", ko):
        out.append("저는 " + ko)
    # 저는 after a leading interjection or greeting (네, 저는 …), and in the second sentence (… 저는 스물다섯 살이에요)
    for i, t in enumerate(toks[1:], 1):
        if t == "저는" and i + 1 < len(toks) and (re.search(r"[.,!?]$", toks[i - 1]) or toks[i - 1] in ("네", "예", "아니요", "안녕하세요", "여보세요", "반갑습니다", "뵙겠습니다")):
            out.append(" ".join(toks[:i] + toks[i + 1:]))
    if len(re.findall(r"\b(?:Tôi|tôi)\b", v)) >= 2:
        parts = re.split(r"(?<=[.?!])\s+", ko)
        for i, part in enumerate(parts):
            if i > 0 and not part.startswith(("저는", "제가", "하지만", "그래서", "그런데")) and not re.match(r"제 \S+[은는] ", part):
                out.append(" ".join(parts[:i] + ["저는 " + part] + parts[i + 1:]))
    # 저는 before or after a leading time word (저는 내일 쉬어요 ⇄ 내일 저는 쉬어요)
    for w in sorted(TIME_LEAD, key=len, reverse=True):
        for form in (w, topic(w)):
            if ko.startswith(f"저는 {form} "):
                out.append(f"{form} 저는 " + ko[len(f"저는 {form} "):])
            if ko.startswith(f"{form} 저는 "):
                out.append(f"저는 {form} " + ko[len(f"{form} 저는 "):])
                out.append(f"{form} " + ko[len(f"{form} 저는 "):])
    if v.startswith("Cho tôi") and re.search(r" 주(세요|십시오)[.]?$", ko) and not re.search(r"(에게|한테|저는|좀|주세요 )", ko) and len(toks) > 1 and index.forms.get(toks[-2], ("", ""))[1] != "aeo":
        out.append("저에게 " + ko)
    # 이거는 / 이것은 left out, or added, where the Vietnamese says "Đây (không phải) là …"
    if v.startswith("Đây"):
        rest = " ".join(toks[1:])
        if toks[0] in ("이거는", "이것은", "이거", "이건", "이게", "이것이") and rest:
            out += [rest] + [f"{d} {rest}" for d in ("이것은", "이거", "이것이")]
        elif re.search(r"(이에요|예요|입니다|아니에요|아닙니다)[.]?$", ko) and not re.match(r"(여기|이|저는|우리)", toks[0]):
            out += [f"{d} {ko}" for d in ("이것은", "이거", "이것이")]
    if len(toks) > 2 and toks[0] == "제" and re.match(r"친구", toks[1]):
        out.append(" ".join(toks[1:]))
    # 제 / 우리 / 저희 / nothing before a family word or a place one owns (제 아버지 ⇄ 우리 아버지 ⇄ 아버지)
    for i, t in enumerate(toks[:-1]):
        nxt = toks[i + 1]
        head = re.sub(r"(은|는|이|가|을|를|에|에서|도|의)$", "", nxt)
        if t in ("제", "우리", "저희") and (head in FAMILY or head in OWNED):
            for alt in ("제", "우리", "저희", None):
                if alt == t or (alt == "제" and head in OWNED and head not in ("방", "고향", "나라")):
                    continue
                out.append(" ".join(toks[:i] + ([alt] if alt else []) + toks[i + 1:]))
    if toks and toks[0] == "제" and len(toks) > 2 and toks[1] == "이름은":
        rest = toks[2:]
        out.append(" ".join(["이름은"] + rest))
        out.append(" ".join(["저는"] + rest))
        out.append(" ".join(rest))
    return out


def _negation_forms(ko, index):
    out = []
    toks = ko.split(" ")
    for i, t in enumerate(toks):
        end = re.match(r"^(.*?)([.?!]*)$", t)
        word, punct = end.group(1), end.group(2)
        # 안 V ⇄ V-지 않아요;  못 V ⇄ V-지 못해요
        if t in ("안", "못") and i + 1 < len(toks):
            nxt = re.match(r"^(.*?)([.?!]*)$", toks[i + 1])
            w2, p2 = nxt.group(1), nxt.group(2)
            info = index.forms.get(w2)
            if not info or info[0] in GRAMMAR:
                continue
            lemma, kind = info
            # 안 돼요 (not allowed) is an idiom: 되지 않아요 says something else; 있다 / 알다 negate as 없다 / 모르다
            if lemma in ("있다", "없다", "알다", "되다") or kind != "haeyo":
                continue
            past = w2.endswith("어요") and with_final(aeo(lemma), T_SS) + "어요" == w2
            pres = aeo(lemma) + "요" == w2
            if not (past or pres):
                continue
            aux = ("않았어요" if past else "않아요") if t == "안" else ("못했어요" if past else "못해요")
            prev = toks[i - 1] if i > 0 else None
            if lemma == "하다" and prev and (prev + "하다") in index.lex:
                out.append(" ".join(toks[: i - 1] + [prev + "하지", aux + p2] + toks[i + 2:]))
            elif lemma != "하다":
                out.append(" ".join(toks[:i] + [lemma[:-1] + "지", aux + p2] + toks[i + 2:]))
        if word.endswith("지") and i + 1 < len(toks):
            nxt = re.match(r"^(.*?)([.?!]*)$", toks[i + 1])
            w2, p2 = nxt.group(1), nxt.group(2)
            if w2 in ("않아요", "않았어요", "못해요", "못했어요"):
                lemma = word[:-1] + "다"
                if lemma not in index.lex:
                    continue
                past = w2 in ("않았어요", "못했어요")
                neg = "안" if w2.startswith("않") else "못"
                if lemma.endswith("하다") and lemma[:-2] in index.lex and lemma != "하다":
                    form = "했어요" if past else "해요"
                    out.append(" ".join(toks[:i] + [lemma[:-2], neg, form + p2] + toks[i + 2:]))
                else:
                    form = (with_final(aeo(lemma), T_SS) + "어요") if past else (aeo(lemma) + "요")
                    out.append(" ".join(toks[:i] + [neg, form + p2] + toks[i + 2:]))
    return out


def _predicate_start(toks, index):
    """The index where the predicate of a one-clause sentence begins: the final verb with 안 / 못, its auxiliary (갈 거예요,
    먹고 싶어요, 가면 안 돼요) and a question word that belongs to it (어디에 있어요); None when there is none."""
    n = len(toks)
    last = re.sub(r"[.?!]+$", "", toks[-1])
    if last not in index.forms and not index.copula_ok(last) == "" and last != "주세요":
        return None
    i = n - 1
    if last in GRAMMAR and i > 0 and (last not in ("있어요", "있었어요") or re.search(r"(고|수|수가)$", toks[i - 1])):
        i -= 1
    elif re.match(r"^[있없]", last) and i > 1 and re.match(r"^수[가는도]?$", toks[i - 1]):
        i -= 2  # 갈 수가 없어요
    elif last == "주세요" and i > 0 and index.forms.get(toks[i - 1], ("", ""))[1] == "aeo":
        i -= 1
    while i > 0 and toks[i - 1] in ("안", "못", "잘", "좀", "더"):
        i -= 1
    if i > 0 and re.match(r"^(어디|몇|뭐|무엇|누구|얼마)", toks[i - 1]):
        i -= 1
    return i


def _particle_drop_forms(ko, index):
    """An object particle dropped before its verb (물을 마셔요 → 물 마셔요) or added (메뉴 주세요 → 메뉴를 주세요); 이/가 (and
    은/는) dropped right before a predicate that describes or asks (날씨 좋아요, 인터넷 안 돼요, 역 어디예요); 에 dropped before
    a verb of motion (회사 가요); 좀 with 주세요."""
    out = []
    toks = ko.split(" ")
    for i in range(len(toks) - 1):
        t, nxt = toks[i], re.sub(r"[.?!]+$", "", toks[i + 1])
        nxt_is_verb = nxt in index.forms or nxt in ("주세요", "안", "못", "좀", "두", "한", "세", "네", "같이", "잘")
        for p in ("을", "를"):
            if t.endswith(p) and index.nounish(t[: -len(p)]) and nxt_is_verb and t[: -len(p)] not in ("저", "제"):
                out.append(" ".join(toks[:i] + [t[: -len(p)]] + toks[i + 1:]))
    if re.search(r"[.?!]\s", ko):
        return out
    end = re.search(r"[.?!]*$", toks[-1]).group(0)
    last = toks[-1][: len(toks[-1]) - len(end)] if end else toks[-1]
    lemma = index.forms.get(last, ("", ""))[0]
    start = _predicate_start(toks, index)
    if start:
        t = toks[start - 1]
        describes = (lemma in index.lex and index.lex[lemma]["partOfSpeech"] == "adjective") or lemma in ("있다", "없다", "있어요", "되다") or re.match(
            r"^(어디|누구|뭐|얼마|몇)", toks[start]) or last in ("돼요", "아파요", "아팠어요", "나요")
        for p in ("이", "가", "은", "는"):
            if describes and t.endswith(p) and len(t) > 1 and index.nounish(t[: -len(p)]) and t[: -len(p)] not in ("저", "제", "나", "이", "그") and t[: -len(p)] not in TIME_NOUNS | SEASONS:
                out.append(" ".join(toks[: start - 1] + [t[: -len(p)]] + toks[start:]))
        if re.match(r"^(가|갔|갑|와|왔|옵|다녀)", last) and t.endswith("에") and index.nounish(t[:-1]) and t[:-1] not in TIME_NOUNS and not index.number_word(t[:-1]) and t[:-1] not in COUNTER_NAMES:
            out.append(" ".join(toks[: start - 1] + [t[:-1]] + toks[start:]))
    if last in ("있어요", "없어요", "있습니다", "없습니다") and len(toks) >= 3 and toks[-2].endswith("에"):
        for p in ("이", "가", "은", "는"):
            if toks[0].endswith(p) and len(toks[0]) > 1 and toks[0][: -1] in index.nouns and toks[0][:-1] not in TIME_NOUNS | SEASONS:
                out.append(" ".join([toks[0][:-1]] + toks[1:]))  # 사무실 오 층에 있어요
    # 좀 in a request with a verb: 문 좀 닫아 주세요, 문을 좀 닫아 주세요
    if last in ("주세요", "주십시오") and len(toks) >= 3 and index.forms.get(toks[-2], ("", ""))[1] == "aeo" and "좀" not in toks:
        t = toks[-3]
        if t[-1:] in ("을", "를") and index.nounish(t[:-1]):
            out += [" ".join(toks[:-3] + [x, "좀"] + toks[-2:]) for x in (t, t[:-1])]
    if last in ("주세요", "주십시오") and len(toks) >= 2:
        prev = toks[-2]
        if prev == "좀":
            out.append(" ".join(toks[:-2] + toks[-1:]))
            if len(toks) >= 3 and toks[-3] in index.nouns and not any(t[-1:] in ("을", "를") for t in toks[:-3]):
                out.append(" ".join(toks[:-3] + [obj(toks[-3])] + toks[-2:]))
        elif (prev in index.nouns or prev in COUNTER_NAMES) and index.forms.get(prev, ("", ""))[1] != "aeo":
            counted = prev in COUNTER_NAMES and len(toks) >= 3 and index.number_word(toks[-3])
            if prev in index.nouns or counted:
                if not any(t[-1:] in ("을", "를") for t in toks[:-2]):
                    out.append(" ".join(toks[:-2] + [obj(prev)] + toks[-1:]))
                out.append(" ".join(toks[:-1] + ["좀"] + toks[-1:]))
        elif prev[-1:] in ("을", "를") and index.nounish(prev[:-1]):
            out.append(" ".join(toks[:-1] + ["좀"] + toks[-1:]))
    return out


def _hada_forms(ko, index):
    """일해요 ⇄ 일을 해요; 한국어를 공부해요 → 한국어 공부를 해요 (a noun + 하다 verb of the lexicon, not an adjective)."""
    out = []
    toks = ko.split(" ")
    for i, t in enumerate(toks):
        m = re.match(r"^(.+?)([.?!]*)$", t)
        word, punct = m.group(1), m.group(2)
        lemma, kind = index.forms.get(word, ("", ""))
        noun = lemma[:-2]
        if lemma.endswith("하다") and len(lemma) > 2 and kind in ("haeyo", "formal") and word.startswith(noun) and noun in index.lex and index.lex[lemma]["partOfSpeech"] == "verb":
            tail = word[len(noun):]
            prev = toks[i - 1] if i > 0 else ""
            if prev[-1:] in ("을", "를") and index.nounish(prev[:-1]):
                out.append(" ".join(toks[: i - 1] + [prev[:-1], obj(noun), tail + punct] + toks[i + 1:]))
            elif prev not in ("안", "못"):
                out.append(" ".join(toks[:i] + [obj(noun), tail + punct] + toks[i + 1:]))
    return out


def _where_forms(ko, index):
    """X이/은/∅ 어디예요 ⇄ 어디에 있어요 ⇄ 어디 있어요."""
    m = re.match(r"^((?:\S+ )*?)(\S+?)(이|가|은|는)? 어디(예요|에 있어요| 있어요)(\?)$", ko)
    if not m or not index.nounish(m.group(2)):
        return []
    pre, base = m.group(1), m.group(2)
    return [f"{pre}{b} 어디{w}?" for b in (subj(base), topic(base), base) for w in ("예요", "에 있어요", " 있어요")] + [f"어디에 {pre}{subj(base)} 있어요?"]


MOVABLE = {"자주", "같이", "아마", "매일", "항상", "보통", "가끔", "혼자", "빨리", "일찍"}
MARKS = ("에서", "에게", "한테", "하고", "이랑", "으로", "까지", "부터", "께", "은", "는", "이", "가", "을", "를", "에", "랑", "와", "과", "로", "도")
AMOUNT = re.compile(r"^(개|명|장|병|잔|권|마리|대|봉지|그릇)(을|를|이|가|하고|이랑|랑|과|와)?$")  # 친구 한 명하고 moves as one unit
DAY_HALF = {"오전", "오후", "아침", "저녁", "밤"}


def _order_forms(ko, index):
    """The marked constituents before the predicate in another order (친구를 내일 만나요, 텔레비전을 집에서 봐요). One clause.
    Kept as they are: 저는 first or right after a time word, a topic of time or of this / that in front, the larger time
    before the smaller, a noun with its amount, a noun without a particle right before the verb (or its adverb)."""
    if re.search(r"[.?!,]\s", ko):
        return []
    toks = ko.split(" ")
    start = _predicate_start(toks, index)
    if not start or start < 2:
        return []
    last = re.sub(r"[.?!]+$", "", toks[-1])
    # the words of a noun predicate belong to it (베트남 | 사람이에요, 오월 | 십일이에요); so does the noun of 일을 해요
    if last not in index.forms:
        while start > 0 and not any(toks[start - 1].endswith(p) and index.nounish(toks[start - 1][: -len(p)]) for p in MARKS) and toks[start - 1] not in TIME_NOUNS:
            start -= 1
    elif index.forms[last][0] == "하다" and toks[start - 1][-1:] in ("을", "를") and toks[start - 1][:-1] + "하다" in index.lex:
        start -= 1
    if start < 2:
        return []
    groups, kinds, cur = [], [], []
    for i, t in enumerate(toks[:start]):
        cur.append(t)
        nxt = toks[i + 1]
        if index.forms.get(t, ("", ""))[1] == "connective" or (t.endswith("고") and t[:-1] + "다" in index.lex):
            return []  # two clauses
        if t in DAY_HALF and index.number_word(nxt):
            continue  # 오전 여섯 시에
        if t in ("다음", "이번", "지난", "저번") and nxt.startswith("주"):
            continue  # 다음 주는
        mark = next((p for p in MARKS if t.endswith(p) and len(t) > len(p) and index.nounish(t[: -len(p)])), None)
        if mark in ("하고", "이랑", "랑", "와", "과") and index.nounish(nxt):
            continue  # 물하고 빵
        if i + 2 < len(toks) and mark in ("을", "를", "이", "가", "은", "는", None) and (index.number_word(nxt) or nxt == "몇") and AMOUNT.match(toks[i + 2]):
            continue  # 사과(를) 두 개
        if re.match(r"^(하나|둘|셋|넷)(을|를|이|가)?$", nxt) and i + 2 < len(toks):
            continue  # 사과 둘
        if t in TIME_NOUNS or re.search(r"(시|분|주|날|요일|말|침|녁|밤|월|일)에$", t) or (mark in ("은", "는", "에") and t[:-1] in TIME_NOUNS | SEASONS) or t.endswith("에는"):
            kind = "time"
        elif t in MOVABLE:
            kind = "adverb"
        elif mark or (AMOUNT.match(t) and len(cur) > 1):
            kind = "marked"
        elif index.nounish(t) and not index.number_word(t) and t not in ("이", "그", "저", "제") and (nxt in index.forms or nxt in MOVABLE or nxt in ("안", "못", "주세요") or i + 1 == start):
            kind = "bare"
        else:
            continue
        groups.append(" ".join(cur))
        kinds.append(kind)
        cur = []
    if cur or not 2 <= len(groups) <= 3 or re.search(r"(?:^| )(?:씨|님)$|님$", groups[0]):
        return []
    out = []
    for perm in itertools.permutations(range(len(groups))):
        if list(perm) == sorted(perm):
            continue
        texts, ks = [groups[i] for i in perm], [kinds[i] for i in perm]
        me = next((i for i, x in enumerate(texts) if x in ("저는", "제가")), 0)
        if me > 1 or (me == 1 and ks[0] != "time"):
            continue
        if any(i > 0 and re.match(r"^(?:이거는|이것은|이거|이건)$", x) for i, x in enumerate(texts)):
            continue
        if any(i > 0 and ks[i] == "time" and re.search(r"[은는]$", x) for i, x in enumerate(texts)):
            continue
        times = [i for i in perm if kinds[i] == "time"]
        if times != sorted(times):
            continue
        if any(k == "bare" and not (i == len(ks) - 1 or all(x == "adverb" for x in ks[i + 1:])) for i, k in enumerate(ks)):
            continue
        out.append(" ".join(texts + toks[start:]))
    return out


VOCATIVE = r"(?:(?:민수|지영|수진|준호|란|남|호아|투이) 씨|반장님|사장님|선생님|팀장님)"


def _vocative_forms(ko):
    """민수 씨 안녕하세요 ⇄ 안녕하세요, 민수 씨 (an address without a particle, before or after the sentence)."""
    m = re.match(rf"^({VOCATIVE}),? (.+?)([.?!]*)$", ko)
    if m and not re.search(r"[.?!]\s", ko):
        return [f"{m.group(2)}, {m.group(1)}{m.group(3)}"]
    m = re.match(rf"^(.+?),? ({VOCATIVE})([.?!]*)$", ko)
    if m and not re.search(r"[.?!]\s", ko):
        return [f"{m.group(2)}, {m.group(1)}{m.group(3)}"]
    return []


def _topic_object_forms(ko, index):
    """커피를 안 마셔요 ⇄ 커피는 안 마셔요 (what one does not do is named as the topic)."""
    out = []
    toks = ko.split(" ")
    if not re.search(r"(^| )(안|못) |지 (않|못)", ko):
        return out
    for i, t in enumerate(toks[:-1]):
        if t[-1:] in ("을", "를") and index.nounish(t[:-1]):
            out.append(" ".join(toks[:i] + [topic(t[:-1])] + toks[i + 1:]))
    return out


HONOURED = re.compile(r"(어머니|아버지|부모님|할머니|할아버지|[가-힣]님)$")


def _swap_forms(ko, index):
    out = []
    toks = ko.split(" ")
    for i, t in enumerate(toks):
        # 이거 ⇄ 이것 (그거 / 저거 alike), with its particle
        for a, b in (("이거", "이것"), ("그거", "그것"), ("저거", "저것")):
            if t.startswith(a) and (t == a or t[len(a):] in ("는", "를", "도", "예요", "예요?", "가", "요")):
                tail = t[len(a):]
                if tail == "":
                    # bare 이거 is spoken; written, it takes its particle: 이것은 얼마예요? / 이것을 주세요.
                    nxt = toks[i + 1] if i + 1 < len(toks) else ""
                    lem = index.forms.get(re.sub(r"[.?!]+$", "", nxt), ("", ""))[0]
                    describes = index.lex.get(lem, {}).get("partOfSpeech") == "adjective" or lem in ("있다", "없다")  # 이것은 매워요
                    tail = "은" if describes or re.match(r"^(얼마|뭐|누구|무엇|제|우리|저희)", nxt) or nxt.endswith("예요") or nxt.endswith("이에요") else "을"
                tail = {"는": "은", "를": "을", "가": "이", "예요": "이에요", "예요?": "이에요?"}.get(tail, tail)
                out.append(" ".join(toks[:i] + [b + tail] + toks[i + 1:]))
            if t.startswith(b) and t[len(b):] in ("은", "을", "도", "이에요", "이"):
                tail = {"은": "는", "을": "를", "이에요": "예요", "이": "가"}.get(t[len(b):], t[len(b):])
                out.append(" ".join(toks[:i] + [a + tail] + toks[i + 1:]))
        # 하고 ⇄ 와/과 ⇄ (이)랑 — the particle after a noun, never the -고 of a 하다 verb (공부하고 싶어요)
        if t.endswith("하고") and len(t) > 2 and i + 1 < len(toks):
            base = t[:-2]
            if HANGUL.search(base[-1:]) and index.nounish(base) and t not in index.forms:
                out.append(" ".join(toks[:i] + [wa(base)] + toks[i + 1:]))
                out.append(" ".join(toks[:i] + [base + ("이랑" if ends_in_consonant(base) else "랑")] + toks[i + 1:]))
        for p in ("와", "과"):
            if t.endswith(p) and len(t) > 1 and i + 1 < len(toks) and ends_in_consonant(t[:-1]) == (p == "과") and index.nounish(t[:-1]) and t not in index.forms:
                out.append(" ".join(toks[:i] + [t[:-1] + "하고"] + toks[i + 1:]))
        # 에게 ⇄ 한테, and 께 for the people one honours
        if t.endswith("에게"):
            out.append(" ".join(toks[:i] + [t[:-2] + "한테"] + toks[i + 1:]))
            if HONOURED.search(t[:-2]):
                out.append(" ".join(toks[:i] + [t[:-2] + "께"] + toks[i + 1:]))
        if t.endswith("께") and HONOURED.search(t[:-1]):
            out.append(" ".join(toks[:i] + [t[:-1] + "에게"] + toks[i + 1:]))
        # 한국어 ⇄ 한국말 with its particle (한국어 책 keeps 한국어)
        m = re.match(r"^한국(어|말)(를|을|는|은|가|이)$", t)
        if m:
            other = "한국말" if m.group(1) == "어" else "한국어"
            out.append(" ".join(toks[:i] + [{"를": obj, "을": obj, "는": topic, "은": topic, "가": subj, "이": subj}[m.group(2)](other)] + toks[i + 1:]))
        # 친구를 만나요 ⇄ 친구하고 만나요
        nxt = re.sub(r"[.?!]+$", "", toks[i + 1]) if i + 1 < len(toks) else ""
        if t[-1:] in ("을", "를") and index.nounish(t[:-1]) and index.forms.get(nxt, ("", ""))[0] == "만나다":
            out.append(" ".join(toks[:i] + [t[:-1] + "하고"] + toks[i + 1:]))
        if t.endswith("한테"):
            out.append(" ".join(toks[:i] + [t[:-2] + "에게"] + toks[i + 1:]))
    for w in NOW:
        if ko.startswith(w + " "):
            out += [x + ko[len(w):] for x in NOW if x != w]
    # a leading time word with or without 은/는
    for w in TIME_LEAD:
        if ko.startswith(w + " "):
            out.append(topic(w) + ko[len(w):])
        if ko.startswith(topic(w) + " "):
            out.append(w + ko[len(topic(w)):])
    return out


def _formal_forms(vi, ko, index):
    """The 해요체 key in 합쇼체 (more polite, never wrong to a stranger): 가요 → 갑니다, 갔어요 → 갔습니다, 학생이에요 →
    학생입니다, 조심하세요 → 조심하십시오. Every sentence end at once; a prompt that asks for the familiar style keeps it."""
    if "thân mật" in vi:
        return []
    parts = re.split(r"(?<=[.?!])\s+", ko.strip())
    out = []
    changed = False
    for sent in parts:
        m = re.match(r"^(.*?)([.?!]*)$", sent)
        body, punct = m.group(1), m.group(2)
        toks = body.split(" ")
        last = toks[-1]
        # a question also without its mark (the spoken variants carry none): 어디예요 → 어디입니까, 갈까요 has no 합쇼체
        q = punct.startswith("?") or (not punct and bool(re.search(r"(^| )(어디|몇|뭐|무엇|누구|누가|얼마|어떻게|언제|왜|무슨|어느)", body)))
        new = None
        info = index.forms.get(last)
        AUX = {"거예요": "겁니", "싶어요": "싶습니", "않아요": "않습니", "못해요": "못합니", "아니에요": "아닙니"}
        if last == "누구세요":
            new = "누구십니까"
        elif last in ("조심해요", "주의해요") or "gặp lại" in vi:
            pass  # an order or a leave-taking: 조심합니다, 내일 봅니다 would state a fact
        elif last == "안녕하세요":
            new = "안녕하십니까"  # the formal greeting is always a question form
            punct = "?" if punct else punct
        elif last in AUX:
            new = AUX[last] + ("까" if q else "다")  # 갈 거예요 → 갈 겁니다 (거 = 것); 가고 싶어요 → 가고 싶습니다
        elif last == "마세요" and not q:
            new = "마십시오"
        elif info and info[0] in index.lex and info[1] == "haeyo":
            lemma = "걸다" if info[0] == "걷다" and re.search(r"전화[를도]? ", body) else info[0]  # 전화를 걸어요 → 겁니다, not 걷습니다
            if last == aeo(lemma) + "요" and lemma != "아니다":
                new = _formal(lemma, q)
            elif last == _past(lemma) + "어요":
                new = _past(lemma) + ("습니까" if q else "습니다")
            elif last == _eu(lemma, "세요"):
                new = _eu(lemma, "세요")[:-2] + "십니까" if q else _eu(lemma, "십시오")
        else:
            for cop, formal in (("이었어요", "이었습니"), ("였어요", "였습니"), ("이에요", "입니"), ("예요", "입니")):
                if last.endswith(cop) and index.nounish(last[: -len(cop)]):
                    new = last[: -len(cop)] + formal + ("까" if q else "다")
                    break
        if new:
            changed = True
            toks[-1] = new
        out.append(" ".join(toks) + punct)
    return [" ".join(out)] if changed else []


TIME_NOUNS = {"오늘", "내일", "어제", "지금", "요즘", "요즈음", "요새", "주말", "아침", "저녁", "밤", "오전", "오후", "매일"}
SEASONS = {"봄", "여름", "가을", "겨울"}
INTENSIFIERS = ["정말", "아주", "너무", "진짜", "매우", "참", "무척"]


def _intensity_forms(vi, ko, index):
    """"vui lắm", "rất vui": the degree word before the adjective, any of the usual ones or none (어제는 재미있었어요 ⇄ 어제는
    정말 재미있었어요 ⇄ 어제는 너무 재미있었어요)."""
    if not re.search(r"\b(lắm|rất)\b", vi) or re.search(r"[.?!]\s", ko.strip()):
        return []
    toks = ko.split(" ")
    lemma = index.forms.get(re.sub(r"[.?!]+$", "", toks[-1]), ("", ""))[0]
    if lemma not in index.lex and lemma not in {w for w, _ in ANSWER_ONLY} or index.lex.get(lemma, {"partOfSpeech": "adjective"})["partOfSpeech"] != "adjective":
        return []
    head = toks[:-2] if len(toks) > 1 and toks[-2] in INTENSIFIERS else toks[:-1]
    return [" ".join(head + ([w] if w else []) + toks[-1:]) for w in [None] + INTENSIFIERS]


NOW = ["요즘", "요즘은", "요즘에", "요즘에는", "요즈음", "요즈음은", "요새", "요새는"]


def _asking_forms(ko, index):
    """A 해요 question also ends in -나요 / -(으)ㄴ가요 (있어요? → 있나요?, 어디예요? → 어디인가요?); 네 ⇄ 예 in front."""
    out = []
    m = re.match(r"^네([,.]? )(?!(?:%s))(.+)$" % "|".join(sorted(COUNTER_NAMES, key=len, reverse=True)), ko)
    if m:
        out.append(f"예{m.group(1)}{m.group(2)}")
    if not ko.endswith("?") or re.search(r"[.?!]\s", ko.strip()):
        return out
    toks = ko[:-1].split(" ")
    last = toks[-1]
    lemma, kind = index.forms.get(last, ("", ""))
    pos = index.lex.get(lemma, {}).get("partOfSpeech")
    new = None
    if kind == "haeyo" and lemma and last == aeo(lemma) + "요" and lemma != "아니다":
        s = lemma[:-1]
        if lemma in ("있다", "없다") or pos == "verb":
            new = (with_final(s, 0) if final(s[-1]) == T_L else s) + "나요"
    else:
        for cop in ("이에요", "예요"):
            if last.endswith(cop) and index.nounish(last[: -len(cop)]):
                new = last[: -len(cop)] + "인가요"
                break
    if new:
        out.append(" ".join(toks[:-1] + [new]) + "?")
    return out


ONGOING = {"배우다", "공부하다", "일하다", "살다", "다니다"}


def _ongoing_forms(vi, ko, index):
    """한국어를 배워요 ⇄ 한국어를 배우고 있어요 (what one is in the middle of; not a habit named by "mỗi ngày")."""
    if re.search(r"mỗi|hằng|hàng|thường|hay |luôn|sẽ|đã|\?", vi) or re.search(r"[.?!]\s", ko.strip()):
        return []
    m = re.match(r"^(.*?)(\S+?)([.]?)$", ko)
    lemma, kind = index.forms.get(m.group(2), ("", ""))
    if lemma not in ONGOING or kind != "haeyo" or m.group(2) != aeo(lemma) + "요" or re.search(r"(^| )(안|못) $", m.group(1)):
        return []
    return [f"{m.group(1)}{lemma[:-1]}고 있어요{m.group(3)}"]


def _request_forms(vi, ko, index):
    """"Hãy …": 가세요 ⇄ 가 주세요. "Cho tôi …": N 주세요 ⇄ N 주시겠어요? ⇄ N 부탁해요 / 부탁드려요."""
    if re.search(r"[.?!]\s", ko.strip()):
        return []
    m = re.match(r"^(.*?)(\S+?)([.]?)$", ko)
    pre, last, end = m.groups()
    lemma, kind = index.forms.get(last, ("", ""))
    if vi.startswith("Hãy") and lemma in index.lex and lemma != "주다" and last == _eu(lemma, "세요") and index.lex[lemma]["partOfSpeech"] == "verb":
        return [f"{pre}{aeo(lemma)} 주세요{end}"]
    if vi.startswith("Cho tôi") and last == "주세요" and pre:
        prev = pre.split()[-1]
        out = [f"{pre}주시겠어요?"]
        if index.forms.get(prev, ("", ""))[1] != "aeo" and not re.search(r"(에게|한테) ", pre):
            out += [f"{pre}{x}{end}" for x in ("부탁해요", "부탁합니다", "부탁드려요", "부탁드립니다")]
        return out
    return []


def _topic_subject_forms(ko, index):
    """The one noun of a simple adjective or 있다 / 없다 sentence with 은/는 or with 이/가 (제 방은 깨끗해요 ⇄ 제 방이
    깨끗해요, 봄은 따뜻해요 ⇄ 봄이 따뜻해요). Only a sentence with a single marked noun; never a time word, a counter,
    저 / 나 / 누구, or the negative copula."""
    if re.search(r"[.?!]\s", ko.strip()):
        return []
    toks = ko.split(" ")
    if len(toks) < 2 or re.search(r"(^| )수[가는도]? [있없]", ko):
        return []  # 매운 음식은 먹을 수 없어요: the noun is an object
    last = re.sub(r"[.?!]+$", "", toks[-1])
    info = index.forms.get(last)
    if not info or info[0] not in index.lex or info[0] == "아니다":
        return []
    if index.lex[info[0]]["partOfSpeech"] != "adjective" and info[0] not in ("있다", "없다"):
        return []
    marked = [(i, t, a, b) for i, t in enumerate(toks[:-1]) for a, b in (("은", "이"), ("는", "가"), ("이", "은"), ("가", "는"))
              if t.endswith(a) and index.nounish(t[: -len(a)])]
    particled = [t for t in toks[:-1] if any(t.endswith(p) and len(t) > len(p) and index.nounish(t[: -len(p)]) for p in PARTICLES if p != "요")]
    if len(marked) != 1 or len(particled) != 1:
        return []
    i, t, a, b = marked[0]
    base = t[: -len(a)]
    if base in SEASONS and i + 2 < len(toks) and index.nounish(toks[i + 1]):
        return []  # 봄은 날씨 따뜻해요, never 봄이 날씨
    if base in ("저", "나", "누구", "제") or base in TIME_NOUNS or base in COUNTER_NAMES or DIGITS.match(base):
        return []
    return [" ".join(toks[:i] + [base + b] + toks[i + 1:])]


def _question_subject_forms(ko, index):
    """나이가 몇 살이에요? ⇄ 나이는 몇 살이에요?: the subject a question asks about, right before the question word."""
    toks = ko.split(" ")
    if not ko.endswith("?") or re.search(r"[.?!]\s", ko):
        return []
    for i, t in enumerate(toks[:-1]):
        # 나이 (age) without a particle is a noun of its own, not 나 + 이
        m = None if t in index.nouns else re.match(r"^(.+?)(이|가|은|는)$", t)
        if m and re.match(r"^(몇|어떻게|얼마|언제|뭐|무엇)", toks[i + 1]) and m.group(1) in index.nouns and m.group(1) not in TIME_NOUNS | SEASONS:
            return [" ".join(toks[:i] + [f(m.group(1))] + toks[i + 1:]) for f in (subj, topic)]
    return []


def _counted_object_forms(ko, index):
    """사과 두 개 주세요 → 사과를 두 개 주세요 (the counted noun may take its object particle)."""
    toks = ko.split(" ")
    out = []
    for i in range(len(toks) - 2):
        n, num, cnt = toks[i], toks[i + 1], toks[i + 2]
        # the counter stands alone (두 개, not 두 장이) and the verb takes an object (주세요, 사요)
        if n in index.nouns and (num in NATIVE_ATTR or SINO_NUM.match(num)) and cnt in COUNTER_NAMES and not any(t[-1:] in ("을", "를") for t in toks[i + 3:]):
            rest = " ".join(toks[i + 3:])
            if re.match(r"^(주세요|주십시오|사요|샀어요|만나요|만납니다)", rest):
                out.append(" ".join(toks[:i] + [obj(n)] + toks[i + 1:]))
                out.append(" ".join(toks[:i + 2] + [obj(cnt)] + toks[i + 3:]))
            plain = {"한": "하나", "두": "둘", "세": "셋", "네": "넷"}.get(num, num)
            if cnt == "개" and num in NATIVE_ATTR and re.match(r"^주(세요|십시오)", rest):
                out.append(" ".join(toks[:i + 1] + [plain] + toks[i + 3:]))  # 사과 둘 주세요
    return out


def variants(vi, ko, index, limit=240, key=fold):
    """The closure of the renderings above, breadth first (the key itself is not repeated). `key` says when two strings
    are one answer: fold for typed answers, _bare for spoken ones."""
    seen = {key(ko)}
    order = []
    frontier = [ko]
    while frontier and len(order) < limit:
        nxt = []
        for k in frontier:
            for x in (_subject_forms(vi, k, index) + _formal_forms(vi, k, index) + _particle_drop_forms(k, index) + _hada_forms(k, index) + _topic_subject_forms(k, index)
                      + _where_forms(k, index) + _order_forms(k, index) + _vocative_forms(k) + _negation_forms(k, index) + _topic_object_forms(k, index)
                      + _swap_forms(k, index) + _intensity_forms(vi, k, index) + _asking_forms(k, index) + _ongoing_forms(vi, k, index) + _request_forms(vi, k, index) + _counted_object_forms(k, index) + _question_subject_forms(k, index) + number_spellings(k)):
                x = re.sub(r"\s+", " ", x).strip()
                if x and key(x) not in seen:
                    seen.add(key(x))
                    order.append(x)
                    nxt.append(x)
        frontier = nxt
    return order[:limit]


_CLOSURE = {}


def closure(vi, ko, index):
    """The folds of a key and all its renderings."""
    k = (vi, ko)
    if k not in _CLOSURE:
        _CLOSURE[k] = {fold(ko)} | {fold(x) for x in variants(vi, ko, index, limit=600)}
    return _CLOSURE[k]


def same_answer(a, b, index, vi=""):
    """Whether b is one of the renderings of a (a distractor that is also correct)."""
    return fold(b) in closure(vi, a, index)


def open_forms(lemma):
    """The 아/어 form with its vowels left open, where that spelling exists: 보아, 배우어, 마시어, 되어, 하여 ([] otherwise)."""
    s = lemma[:-1]
    if s.endswith("하"):
        return [s + "여"]
    l, v, t = split(s[-1])
    if t or v not in (V_O, V_U, V_I, V_OE) or lemma in IRREG_B | IRREG_D | IRREG_S | IRREG_H:
        return []
    return [s + ("아" if v == V_O else "어")]


def cloze_forms(verb, cell, ans, question=False):
    """What else fills a conjugation cloze that shows only the verb (D-10: nothing on the screen asks for the 해요 ending):
    the 합쇼체 of the same tense, the open spelling (보아요), a future without its space."""
    out = []
    if cell == "haeyo:pre":
        out = [_formal(verb, question)] + [x + "요" for x in open_forms(verb)]
        if verb in ONGOING and not question:
            out += [f"{verb[:-1]}고 있어요", f"{verb[:-1]}고 있습니다"]
    elif cell == "haeyo:pas":
        end = "습니까" if question else "습니다"
        opened = [with_final(x, T_SS) for x in open_forms(verb)]
        out = [_past(verb) + end] + [x + "어요" for x in opened] + [x + end for x in opened]
    elif cell == "haeyo:fut":
        stem = ans[: -len(" 거예요")]
        out = [f"{stem} {x}" for x in (("겁니까", "것입니까") if question else ("겁니다", "것입니다"))] + [f"{stem} 것이에요"]
    elif cell == "hon:pre":
        # "Hãy viết …" is answered as well by the favour (써 주세요) and the formal imperative (쓰십시오).
        a = aeo(verb)
        out = [f"{a} 주세요", _eu(verb, "십시오"), f"{a} 주십시오"]
    base = [ans] + out
    return [x for i, x in enumerate(out) if x not in out[:i] and x != ans] + [x.replace(" ", "") for x in base if " " in x]
