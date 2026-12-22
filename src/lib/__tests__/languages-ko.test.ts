/**
 * Korean plugin (P4b stage 3): jamo composition (conjoining and typed
 * compatibility jamo), spacing-insensitive lenient matching and
 * tokenization, sino vs native numbers before counters, keystroke-jamo
 * search fold.
 */
import { describe, expect, test } from "bun:test";

import type { CourseLexicon } from "../languages";
import { composeJamo, createKoreanRules, ko, koreanKeystrokes, koreanNativeCounters, koreanNativeNumber, koreanSinoNumber } from "../languages/ko";
import { gradeSpokenAttempt, normalizeSpoken } from "../speech/grader";
import { evaluateGuidedWriting } from "../writing/rubric";
import koLexemes from "../../../content/ko/lexicon/lexemes.json";

const LEX: CourseLexicon = {
  entries: ["학생", "입니다", "저", "는", "사과", "한", "개", "주세요", "한국어", "공부", "해요", "감사합니다"].map((surface) => ({ surface })),
};
const koL = ko.withLexicon!(LEX);

const lenient = (s: string) => ko.normalizeLenient(s);
const alternate = (s: string) => ko.normalizeLenientAlternate!(s);
const strict = (s: string) => ko.normalizeStrict(s);
const spoken = (s: string, rules = koL) => normalizeSpoken(s, rules);
const grade = (heard: string, variants: string[], concepts?: string[][], rules = koL) =>
  gradeSpokenAttempt({ finalTranscript: heard, alternatives: [] }, { acceptedVariants: variants, requiredConcepts: concepts }, rules).correct;

function withoutSegmenter<T>(build: () => T): T {
  const intl = Intl as unknown as { Segmenter?: unknown };
  const saved = intl.Segmenter;
  intl.Segmenter = undefined;
  try {
    return build();
  } finally {
    intl.Segmenter = saved;
  }
}

describe("ko numbers", () => {
  test.each([
    [0, "영"],
    [1, "일"],
    [10, "십"],
    [11, "십일"],
    [20, "이십"],
    [99, "구십구"],
    [100, "백"],
  ])("sino %d → %s", (n, word) => expect(koreanSinoNumber(n)).toBe(word));

  test.each([
    [1, "하나"],
    [2, "둘"],
    [10, "열"],
    [20, "스물"],
    [21, "스물하나"],
    [99, "아흔아홉"],
  ])("native %d → %s", (n, word) => expect(koreanNativeNumber(n)).toBe(word));

  test.each([
    [1, "한"],
    [2, "두"],
    [3, "세"],
    [4, "네"],
    [20, "스무"],
    [21, "스물한"],
  ])("native attributive %d → %s", (n, word) => expect(koreanNativeNumber(n, true)).toBe(word));

  test("digits before native counters: 1개 → 한 개, 3시 → 세 시, 2시간 → 두 시간, 20살 → 스무 살", () => {
    expect(koreanNativeCounters("사과 1개")).toBe("사과 한 개");
    expect(koreanNativeCounters("3시")).toBe("세 시");
    expect(koreanNativeCounters("2시간")).toBe("두 시간");
    expect(koreanNativeCounters("20살")).toBe("스무 살");
  });
  test("sino counters are left to the digit speller (1개월, 30분, 1번)", () => {
    expect(koreanNativeCounters("1개월")).toBe("1개월");
    expect(koreanNativeCounters("30분")).toBe("30분");
    expect(koreanNativeCounters("1번")).toBe("1번");
  });
  test("sino numbers segment like authored ones (11월 = 십일월, 3층 = 삼층)", () => {
    expect(spoken("11월")).toBe(spoken("십일월"));
    expect(spoken("3층")).toBe(spoken("삼층"));
  });
  test("하나 vs 일: a standalone 1 is sino 일, never 하나", () => {
    expect(spoken("1")).toBe("일");
    expect(spoken("1")).not.toBe(spoken("하나"));
  });
});

describe("ko jamo composition", () => {
  test("받침 from typed compatibility jamo (ㅂㅏㄷ → 받)", () => expect(composeJamo("ㅂㅏㄷ")).toBe("받"));
  test("a block takes a following final (바ㄷ → 받)", () => expect(composeJamo("바ㄷ")).toBe("받"));
  test("a final moves on before a vowel (ㄷㅏㄹㄱㅇㅣ → 닭이)", () => expect(composeJamo("ㄷㅏㄹㄱㅇㅣ")).toBe("닭이"));
  test("compound vowels (ㅎㅗㅏ → 화)", () => expect(composeJamo("ㅎㅗㅏ")).toBe("화"));
  test("cluster finals (ㅇㅓㅂㅅㄷㅏ → 없다)", () => expect(composeJamo("ㅇㅓㅂㅅㄷㅏ")).toBe("없다"));
  test("ㄸ cannot be a final (ㄱㅏㄸㅏ → 가따)", () => expect(composeJamo("ㄱㅏㄸㅏ")).toBe("가따"));
  test("lone jamo stay (ㅋㅋ)", () => expect(composeJamo("ㅋㅋ")).toBe("ㅋㅋ"));
  test("well-formed text is unchanged", () => expect(composeJamo("저는 학생입니다.")).toBe("저는 학생입니다."));
  test("conjoining jamo compose by NFC in the lenient form (ᄇ+ᅡ+ᆮ = 받)", () => expect(lenient("받")).toBe("받"));
  test("lenient: typed jamo = the composed word; strict: not", () => {
    expect(lenient("ㅂㅏㄷㅇㅏㅇㅛ")).toBe(lenient("받아요"));
    expect(strict("ㅂㅏㄷㅇㅏㅇㅛ")).not.toBe(strict("받아요"));
  });
});

describe("ko spacing and other folds", () => {
  test("the alternate lenient form ignores spacing (학생 입니다 = 학생입니다)", () => expect(alternate("학생 입니다")).toBe(alternate("학생입니다")));
  test("…also across several words (감사 합니다 = 감사합니다)", () => expect(alternate("감사 합니다")).toBe(alternate("감사합니다")));
  test("the lenient form keeps one space between words", () => expect(lenient("저는   학생입니다")).toBe("저는 학생입니다"));
  test("strict keeps spacing (띄어쓰기 counts)", () => expect(strict("학생 입니다")).not.toBe(strict("학생입니다")));
  test("punctuation drops (안녕하세요! = 안녕하세요)", () => expect(lenient("안녕하세요!")).toBe("안녕하세요"));
  test("full-width Latin and digits fold (ＡＢＣ１ → abc1)", () => expect(lenient("ＡＢＣ１")).toBe("abc1"));
  test("romanization never matches hangul in strict", () => expect(strict("haksaeng")).not.toBe(strict("학생")));
});

describe("ko search fold: keystroke jamo, so a prefix of jamo matches", () => {
  test("학생 → ㅎㅏㄱㅅㅐㅇ", () => expect(ko.fold("학생")).toBe("ㅎㅏㄱㅅㅐㅇ"));
  test("prefixes mid-syllable match (하, 학ㅅ)", () => {
    expect(ko.fold("학생").startsWith(ko.fold("하"))).toBe(true);
    expect(ko.fold("학생").startsWith(ko.fold("학ㅅ"))).toBe(true);
  });
  test("a cluster final splits (달 is a prefix of 닭)", () => expect(ko.fold("닭").startsWith(ko.fold("달"))).toBe(true));
  test("a compound vowel splits (호 is a prefix of 화)", () => expect(ko.fold("화").startsWith(ko.fold("호"))).toBe(true));
  test("keystrokes of typed compatibility clusters split too (ㄳ → ㄱㅅ)", () => expect(koreanKeystrokes("ㄳ")).toBe("ㄱㅅ"));
});

describe("ko tokenize", () => {
  test("no course data, no segmenter: eojeol (whitespace)", () => {
    const bare = withoutSegmenter(() => createKoreanRules());
    expect(bare.tokenize("저는 학생입니다")).toEqual(["저는", "학생입니다"]);
  });
  test("with course words: spacing-insensitive maximal match", () => {
    expect(koL.tokenize("저는 학생입니다")).toEqual(["저", "는", "학생", "입니다"]);
    expect(koL.tokenize("저는학생 입니다")).toEqual(koL.tokenize("저는 학생입니다"));
  });
  test("the dictionary path does not depend on Intl.Segmenter", () => {
    const noSeg = withoutSegmenter(() => createKoreanRules(LEX));
    expect(noSeg.tokenize("한국어공부해요")).toEqual(koL.tokenize("한국어공부해요"));
  });
});

describe("ko speech grader", () => {
  test("spacing variants of the recognizer pass (학생 입니다 for 학생입니다)", () => expect(grade("학생 입니다", ["학생입니다"])).toBe(true));
  test("사과 1개 주세요 = 사과 한 개 주세요", () => expect(grade("사과 1개 주세요", ["사과 한 개 주세요"])).toBe(true));
  test("사과 일 개 (sino before 개) fails", () => expect(grade("사과 일 개 주세요", ["사과 한 개 주세요"])).toBe(false));
  test("하나 heard for 일 fails", () => expect(grade("하나", ["일"])).toBe(false));
  test("a concept slot across spacing", () => expect(grade("저는 한국어 공부 해요", [], [["한국어공부"]])).toBe(true));
  test("locales are ko-KR; the reading-speed band is an estimate in syllables", () => {
    expect(ko.recognitionLocale).toBe("ko-KR");
    expect(ko.ttsLocale).toBe("ko-KR");
    expect(ko.charsPerSecBand?.unit).toBe("syllable");
    expect(ko.charsPerSecBand?.estimate).toBe(true);
  });
});

/** The course's own words, as src/lib/languages/index.ts binds them. */
const course = ko.withLexicon!({ entries: (koLexemes as { lexemes: { surface: string }[] }).lexemes.map((l) => ({ surface: l.surface })) });
const toks = (s: string) => normalizeSpoken(s, course).split(" ");
const says = (heard: string, variants: string[], concepts?: string[][]) => grade(heard, variants, concepts, course);

describe("P4e review: numbers beyond 100, and a number is one token", () => {
  test.each([
    [1500, "천오백"],
    [4500, "사천오백"],
    [10000, "만"],
    [15000, "만오천"],
    [110000, "십일만"],
    [2000000, "이백만"],
    [12345678, "천이백삼십사만오천육백칠십팔"],
  ])("sino %d → %s", (n, word) => expect(koreanSinoNumber(n)).toBe(word));
  test("outside the range throws", () => expect(() => koreanSinoNumber(100_000_000)).toThrow());

  test.each(["4500원이에요", "4,500원이에요", "4천500원이에요", "사천오백원이에요", "사천 오백 원이에요", "4500원이에요."])("%s = 사천오백 원이에요", (heard) =>
    expect(says(heard, ["사천오백 원이에요."])).toBe(true)
  );
  test("another price fails", () => {
    expect(says("5500원이에요", ["사천오백 원이에요."])).toBe(false);
    expect(says("2500원이에요", ["천오백 원이에요."], [["천오백 원"]])).toBe(false);
    expect(says("2,500원이에요", [], [["오백 원"]])).toBe(false);
  });
  test("200만 원 = 이백만 원, 만 오천 원 = 15,000원", () => {
    expect(says("200만 원이에요", ["이백만 원이에요."])).toBe(true);
    expect(says("15,000원이에요", ["만 오천 원이에요."])).toBe(true);
  });
  test("25분 does not contain 15분, 21일 is not 20일, 열두 시 is not 두 시", () => {
    expect(says("25분 걸려요", [], [["십오 분"]])).toBe(false);
    expect(says("십오분 걸려요", [], [["15분"]])).toBe(true);
    expect(says("9월 21일이에요", [], [["9월 20일"]])).toBe(false);
    expect(says("구월 이십일이에요", [], [["9월 20일"]])).toBe(true);
    expect(says("구월 이십일에 가요", [], [["9월 20일"]])).toBe(true);
    expect(says("9월 이십일일이에요", [], [["9월 21일"]])).toBe(true);
    expect(says("12시에 가요", [], [["두 시"]])).toBe(false);
    expect(says("2시에 가요", [], [["두 시"]])).toBe(true);
  });
  test("words that begin like a number stay words", () => {
    expect(toks("천천히 말해 주세요")).toEqual(toks("천천히말해주세요"));
    expect(toks("일이 많아요")).toEqual(["일", "이", "많", "아", "요"]);
    expect(toks("만나서 반갑습니다")).toEqual(["만나서반갑습니다"]);
    expect(toks("열이 나요")[0]).toBe("열");
  });
});

describe("P4e review: digits as people write them", () => {
  test.each(["010-1234-5678", "01012345678", "010 1234 5678", "010.1234.5678", "010–1234–5678"])("mobile number %s", (typed) =>
    expect(toks(typed)).toEqual(["01012345678"])
  );
  test("a number without its 0 is another number", () => expect(toks("10-1234-5678")).not.toEqual(["01012345678"]));
  test.each(["9/20", "9.20", "9. 20.", "09-20", "9월20일", "9월 20일", "구월 이십일"])("date %s", (typed) => expect(toks(typed).join("")).toBe("구월이십일"));
  test("a date with its year", () => expect(toks("2001-09-20")).toEqual(toks("2001년 9월 20일")));
  test("clock times: 7:00 = 7시, 7:30 = 일곱 시 반 = 일곱 시 삼십 분", () => {
    expect(toks("7:00")).toEqual(["일곱", "시"]);
    expect(toks("7:30")).toEqual(toks("일곱 시 삼십 분"));
    expect(toks("일곱 시 반이에요")).toEqual(toks("7시 30분이에요"));
    expect(toks("세 시 반장님")).toContain("반장님");
  });
});

describe("P4e review: written spaces and sentence marks are word boundaries", () => {
  test("a word is never cut across them", () => {
    expect(toks("열이 나고 아프고 기침을 해요")).toContain("기침");
    expect(toks("저 기침이 나요")).toContain("기침");
    expect(toks("영화 볼까요? 일곱 시에 만나요")).toContain("일곱");
    expect(toks("회사에 가요. 일해요")).not.toContain("요일");
    expect(toks("볼까요?일곱 시")).toContain("일곱");
  });
  test("a course word written apart is still that word", () => {
    expect(toks("안녕 하세요")).toEqual(["안녕하세요"]);
    expect(toks("전화 번호를 주세요")[0]).toBe("전화번호");
    expect(says("감사 합니다", ["감사합니다"])).toBe(true);
  });
  test("a whole spoken answer ignores spacing", () => {
    expect(says("이 분은 누구예요", ["이분은 누구예요?"])).toBe(true);
    expect(says("저는베트남사람이에요", ["저는 베트남 사람이에요."])).toBe(true);
  });
});

describe("P4e review: one sound, two spellings; the frame of an answer", () => {
  test.each([["8시에요", "여덟 시예요."], ["월요일이예요", "월요일이에요."], ["마이에요", "마이예요."], ["내일 만날 거에요", "내일 만날 거예요."]])("%s = %s", (heard, key) =>
    expect(says(heard, [key])).toBe(true)
  );
  test("a filler, 네 or a title around the answer", () => {
    expect(says("네, 여덟 시예요", ["여덟 시예요."])).toBe(true);
    expect(says("저기요, 표 두 장 주세요", ["표 두 장 주세요."])).toBe(true);
    expect(says("감사합니다, 반장님", ["감사합니다."])).toBe(true);
  });
  test("아니요 or another word in front is another answer", () => {
    expect(says("아니요, 여덟 시예요", ["여덟 시예요."])).toBe(false);
    expect(says("내일 여덟 시예요", ["여덟 시예요."])).toBe(false);
  });
});

describe("P4e review: a writing slot takes particles, adverbs and amounts", () => {
  const write = (text: string, variants: string[]) =>
    evaluateGuidedWriting({
      rules: course,
      targetLanguage: "Korean",
      text,
      rubric: { requiredSlots: [{ id: "s", description: "s", variants, cueProvided: false }], minTokens: 1, maxTokens: 60 },
      promptText: "",
      knownVocabulary: new Set(toks("저는 음악을 아주 좋아해요 버스가 아직 안 와요 침대가 한 개 있어요 방이 작아요 책상")),
    }).verdict;
  test("the same content passes", () => {
    expect(write("저는 음악을 아주 좋아해요.", ["음악을 좋아해요"])).toBe("meets_rubric");
    expect(write("침대가 한 개 있어요.", ["침대 있어요"])).toBe("meets_rubric");
    expect(write("버스가 아직 안 와요.", ["버스가 안 와요"])).toBe("meets_rubric");
  });
  test("the opposite, or something else between, does not", () => {
    expect(write("음악을 안 좋아해요.", ["음악을 좋아해요"])).toBe("does_not_meet_rubric");
    expect(write("침대가 책상 있어요.", ["침대 있어요"])).toBe("does_not_meet_rubric");
  });
});

describe("P4e review: typed answers that say the same thing", () => {
  const same = (typed: string, key: string) =>
    course.normalizeLenient(typed) === course.normalizeLenient(key) ||
    course.normalizeLenientAlternate!(typed) === course.normalizeLenientAlternate!(key) ||
    course.alignAnswerToKey!(course.normalizeLenient(typed), course.normalizeLenient(key)) === course.normalizeLenient(key);
  test.each([
    ["오늘 6시에 퇴근해요", "오늘 여섯 시에 퇴근해요."],
    ["5,000원이에요", "오천 원이에요."],
    ["200만 원이에요", "이백만 원이에요."],
    ["전화번호는 010 1234 5678이에요", "전화번호는 010-1234-5678이에요."],
    ["이건 제 여권이에요", "이것은 제 여권이에요."],
    ["이거는 제 여권이에요", "이것은 제 여권이에요."],
    ["이게 뭐예요", "이것이 뭐예요?"],
    ["이거예요", "이것이에요."],
    ["어제는 재밌었어요", "어제는 재미있었어요."],
    ["영화를 보았어요", "영화를 봤어요."],
    ["한국어를 배우어요", "한국어를 배워요."],
    ["친구한테 전화해요", "친구에게 전화해요."],
    ["TV를 안 봐요", "텔레비전을 안 봐요."],
    ["나는 학생이에요", "저는 학생이에요."],
    ["전 학생이에요", "저는 학생이에요."],
    ["저 학생이에요", "저는 학생이에요."],
    ["오늘 나는 바빠요", "오늘 저는 바빠요."],
    ["저의 방은 깨끗해요", "제 방은 깨끗해요."],
    ["내 방은 깨끗해요", "제 방은 깨끗해요."],
    ["휴대전화가 없어요", "핸드폰이 없어요."],
  ])("%s = %s", (typed, key) => expect(same(typed, key)).toBe(true));
  test.each([
    ["저를 학생이에요", "저는 학생이에요."],
    ["물이 마셔요", "물을 마셔요."],
    ["학생예요", "학생이에요."],
    ["일곱 시에 가요", "여섯 시에 가요."],
    ["여섯 시에 갔어요", "여섯 시에 가요."],
    ["저 사람은 의사예요", "그 사람은 의사예요."],
    ["15000원이에요", "천오백 원이에요."],
    ["저는 가요", "저도 가요."],
    ["텔레비전를 안 봐요", "텔레비전을 안 봐요."],
  ])("%s is not %s", (typed, key) => expect(same(typed, key)).toBe(false));
});

describe("D-10 recheck: words between the words of a spoken concept", () => {
  test("time and manner words, the speaker and particles may stand there; numbers, 안 / 못 and content words may not", () => {
    const work = [["공장에서 일해요"]];
    for (const s of ["공장에서 일해요", "공장에서 매일 일해요", "공장에서 밤에 열심히 일해요", "공장에서 저는 일해요"]) expect(says(s, [], work)).toBe(true);
    for (const s of ["공장에서 안 일해요", "공장에서 친구가 일해요", "공장에서 자요"]) expect(says(s, [], work)).toBe(false);
    expect(says("서른 명이에요", [], [["서른이에요"]])).toBe(false);
  });
  test("얘기 is 이야기", () => expect(says("얘기를 해요", ["이야기를 해요"])).toBe(true));
  test("a greeting or a surprise may open an answer, and a customer be addressed", () => {
    for (const s of ["안녕하세요, 월요일이에요", "와, 월요일이에요", "월요일이에요, 손님"]) expect(says(s, ["월요일이에요"])).toBe(true);
    expect(says("화요일, 월요일이에요", ["월요일이에요"])).toBe(false);
  });
});
