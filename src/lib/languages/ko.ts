/**
 * Korean rules (P1b; P4b stage 3).
 *
 *  - jamo: conjoining jamo compose by NFC (ᄇ+ᅡ+ᆮ → 받) and so do
 *    compatibility jamo typed one by one (ㅂㅏㄷ → 받, 바ㄷ → 받, a final
 *    moving on before a vowel as a keyboard does: ㄷㅏㄹㄱㅇㅣ → 닭이) in
 *    the lenient and spoken forms. Strict keeps what was typed.
 *  - spacing: the lenient ALTERNATE form drops every space, so
 *    "학생 입니다" = "학생입니다" for typed answers; whole spoken answers
 *    compare without spaces too (utteranceReading). With course words
 *    (withLexicon) a written space or sentence mark is a word boundary that
 *    a course word crosses only when it was clearly written apart (안녕
 *    하세요) — never 아프고 기침 → 고기, 볼까요? 일곱 → 요일 (P4e review).
 *    Without course data: Intl.Segmenter, else whitespace (eojeol).
 *  - numbers: a standalone digit is sino-Korean (1 → 일), up to
 *    99,999,999 (4500 → 사천오백); a digit before a native counter is the
 *    native attributive form (1개 → 한 개, 3시 → 세 시, 20살 → 스무 살).
 *    하나 and 일 stay different words. With course words a number is ONE
 *    token (이십오 분 does not contain 십오 분; 21일 is not 20일).
 *  - clock times (7:30), numeric dates (9/20) and mobile numbers written
 *    with any separator fold to one form (P4e review).
 *  - 예요 / 에요 are one sound, so spoken forms fold them together.
 *  - search fold: keystroke jamo (학생 → ㅎㅏㄱㅅㅐㅇ, clusters and
 *    compound vowels split), so any jamo prefix of a word matches it.
 */

import REPAIR_PHRASES from "./repair-phrases.json";
import {
  buildDictionary,
  CJK_PUNCTUATION,
  collapseSpaces,
  type CjkDictionary,
  lexiconMaps,
  maximalMatch,
  tokenizeCjk,
} from "./cjk";
import type { CourseLexicon, LanguageRules, NegationRules, SlotRunRules, UtteranceFrame } from "./types";

// --- jamo -------------------------------------------------------------------

const CHO = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"];
const JUNG = [..."ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"];
const JONG = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];

const CLUSTER_PARTS: Readonly<Record<string, string>> = {
  ㄳ: "ㄱㅅ", ㄵ: "ㄴㅈ", ㄶ: "ㄴㅎ", ㄺ: "ㄹㄱ", ㄻ: "ㄹㅁ", ㄼ: "ㄹㅂ", ㄽ: "ㄹㅅ", ㄾ: "ㄹㅌ", ㄿ: "ㄹㅍ", ㅀ: "ㄹㅎ", ㅄ: "ㅂㅅ",
};
const VOWEL_PARTS: Readonly<Record<string, string>> = { ㅘ: "ㅗㅏ", ㅙ: "ㅗㅐ", ㅚ: "ㅗㅣ", ㅝ: "ㅜㅓ", ㅞ: "ㅜㅔ", ㅟ: "ㅜㅣ", ㅢ: "ㅡㅣ" };
const CLUSTER_OF = new Map(Object.entries(CLUSTER_PARTS).map(([c, parts]) => [parts, c] as const));
const COMPOUND_OF = new Map(Object.entries(VOWEL_PARTS).map(([c, parts]) => [parts, c] as const));

const SYLLABLE_BASE = 0xac00;
const isSyllable = (code: number) => code >= SYLLABLE_BASE && code <= 0xd7a3;

/**
 * Compatibility jamo composed into syllable blocks the way a 2-beolsik
 * keyboard composes them; a block with no final directly before jamo takes
 * them on (바ㄷ → 받). Every other character is left as it is.
 */
export function composeJamo(text: string): string {
  let out = "";
  let l = -1;
  let v = -1;
  let t = 0;
  const flush = () => {
    if (l >= 0 && v >= 0) out += String.fromCharCode(SYLLABLE_BASE + (l * 21 + v) * 28 + t);
    else if (l >= 0) out += CHO[l];
    else if (v >= 0) out += JUNG[v];
    l = -1;
    v = -1;
    t = 0;
  };
  const startConsonant = (ch: string) => {
    flush();
    const ci = CHO.indexOf(ch);
    if (ci >= 0) l = ci;
    else out += ch; // a final-only cluster (ㄳ) cannot start a block
  };
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    const vi = JUNG.indexOf(ch);
    const isConsonant = CHO.includes(ch) || JONG.indexOf(ch) > 0;
    if (isConsonant) {
      if (l >= 0 && v >= 0 && t === 0 && JONG.indexOf(ch) > 0) t = JONG.indexOf(ch);
      else if (l >= 0 && v >= 0 && t > 0 && CLUSTER_OF.has(JONG[t]! + ch)) t = JONG.indexOf(CLUSTER_OF.get(JONG[t]! + ch)!);
      else startConsonant(ch);
    } else if (vi >= 0) {
      if (l >= 0 && v < 0) v = vi;
      else if (l >= 0 && v >= 0 && t === 0 && COMPOUND_OF.has(JUNG[v]! + ch)) v = JUNG.indexOf(COMPOUND_OF.get(JUNG[v]! + ch)!);
      else if (l >= 0 && v >= 0 && t > 0) {
        // The final moves on to start the next block (a cluster gives up its second consonant).
        const parts = CLUSTER_PARTS[JONG[t]!];
        const carry = parts ? parts[1]! : JONG[t]!;
        t = parts ? JONG.indexOf(parts[0]!) : 0;
        flush();
        l = CHO.indexOf(carry);
        v = vi;
      } else {
        flush();
        v = vi;
      }
    } else if (isSyllable(code)) {
      flush();
      const s = code - SYLLABLE_BASE;
      l = Math.floor(s / 588);
      v = Math.floor((s % 588) / 28);
      t = s % 28;
    } else {
      flush();
      out += ch;
    }
  }
  flush();
  return out;
}

/** Keystroke jamo: 학생 → ㅎㅏㄱㅅㅐㅇ, 닭 → ㄷㅏㄹㄱ, 화 → ㅎㅗㅏ (a typed prefix is a prefix of the word). */
export function koreanKeystrokes(text: string): string {
  let out = "";
  for (const ch of text.normalize("NFC")) {
    const code = ch.charCodeAt(0);
    if (isSyllable(code)) {
      const s = code - SYLLABLE_BASE;
      const vowel = JUNG[Math.floor((s % 588) / 28)]!;
      const final = JONG[s % 28]!;
      out += CHO[Math.floor(s / 588)]! + (VOWEL_PARTS[vowel] ?? vowel) + (CLUSTER_PARTS[final] ?? final);
    } else out += CLUSTER_PARTS[ch] ?? VOWEL_PARTS[ch] ?? ch;
  }
  return out;
}

// --- numbers ----------------------------------------------------------------

const SINO_DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const NATIVE_UNITS = ["", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉"];
const NATIVE_ATTRIBUTIVE_UNITS = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];
const NATIVE_TENS = ["", "열", "스물", "서른", "마흔", "쉰", "예순", "일흔", "여든", "아흔"];

/** The largest number the sino speller writes out (eight digits: every price and salary of the course). */
export const KOREAN_SINO_MAX = 99_999_999;

/** A group of up to four digits: 4500 → 사천오백; 1 before 천 / 백 / 십 is not said (천오백). */
function sinoGroup(value: number): string {
  let out = "";
  let rest = value;
  for (const [unit, name] of [[1000, "천"], [100, "백"], [10, "십"]] as const) {
    const digit = Math.floor(rest / unit);
    if (digit > 0) out += (digit === 1 ? "" : SINO_DIGITS[digit]) + name;
    rest %= unit;
  }
  return out + SINO_DIGITS[rest];
}

/** Sino-Korean cardinal 0–99,999,999 (영, 일, 십, 이십, 백, 사천오백, 만 오천 written together, 이백만). */
export function koreanSinoNumber(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value > KOREAN_SINO_MAX) throw new RangeError(`number ${value} is outside 0–${KOREAN_SINO_MAX}`);
  if (value === 0) return "영";
  const tenThousands = Math.floor(value / 10_000);
  return (tenThousands === 0 ? "" : (tenThousands === 1 ? "" : sinoGroup(tenThousands)) + "만") + sinoGroup(value % 10_000);
}

/** Native Korean cardinal 1–99 (하나, 열, 스물하나); `attributive` = the form before a counter (한, 스무, 스물한). */
export function koreanNativeNumber(value: number, attributive = false): string {
  if (!Number.isInteger(value) || value < 1 || value > 99) throw new RangeError(`native Korean number ${value} is outside 1–99`);
  if (attributive && value === 20) return "스무";
  const units = attributive ? NATIVE_ATTRIBUTIVE_UNITS : NATIVE_UNITS;
  return NATIVE_TENS[Math.floor(value / 10)]! + units[value % 10]!;
}

/** A plain number: no leading zero (010 is a dialling code, 07 a form's month) and within the speller's range. */
const PLAIN_NUMBER = /^(?:0|[1-9]\d{0,7})$/;

/** A standalone digit token in words (1 → 일, 4500 → 사천오백); a phone number or any other token unchanged. */
export function spellKoreanDigits(token: string): string {
  return PLAIN_NUMBER.test(token) ? koreanSinoNumber(Number(token)) : token;
}

/**
 * Every digit run spelt in place, BEFORE segmentation: 4500원 → 사천오백 원, 4천500원 → 사천오백 원, 200만 원 → 이백만 원.
 * A space closes the number before anything but a bigger unit, so 20일 (이십 일) and 21일 (이십일 일) stay apart.
 */
export function spellKoreanDigitRuns(text: string): string {
  return text.replace(/(^|[^0-9a-z])(\d+)(?![0-9a-z])( ?)/g, (m, pre: string, digits: string, space: string, at: number) => {
    if (!PLAIN_NUMBER.test(digits)) return m;
    const next = text[at + m.length] ?? "";
    // 1만 원 and 1천 원 are said 만 원 and 천 원.
    if (digits === "1" && /[천백만]/.test(next) && space === "") return pre;
    return pre + koreanSinoNumber(Number(digits)) + (/[천백만]/.test(next) && space === "" ? "" : " ");
  }).trim();
}

/**
 * Digits as written in messages and forms, folded to one spelling: a mobile number with hyphens, dots or spaces
 * (010-1234-5678), a clock time (7:30 → 7시 30분, 7:00 → 7시) and a numeric date (9/20, 9.20, 09-20, 2001-09-20 →
 * 9월 20일). Both sides of a comparison fold alike.
 */
export function foldKoreanDigits(text: string): string {
  return text
    .replace(/\+82[-–—‑. ]*(?:\(0\)|0)?(?=1[016789])/g, "0")
    .replace(/(^|\D)(01[016789])[-–—‑. ]*(\d{3,4})[-–—‑. ]*(\d{4})(?!\d)/g, "$1$2$3$4")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/(^|\D)([01]?\d|2[0-4]):([0-5]\d)(?!\d)/g, (_m, pre: string, h: string, min: string) => `${pre}${Number(h)}시${min === "00" ? "" : ` ${Number(min)}분`}`)
    .replace(
      /(^|[^\d.\/-])(?:((?:19|20)\d\d)(?:[.\/-] ?|년 ?))?(0?[1-9]|1[0-2])(?:[.\/-] ?)(0?[1-9]|[12]\d|3[01])(?:\.(?!\d))?(?![\d.\/-])/g,
      (_m, pre: string, year: string | undefined, month: string, day: string) => `${pre}${year === undefined ? "" : `${year}년 `}${Number(month)}월 ${Number(day)}일`
    );
}

/** Counters that take native numbers (개월 is sino and excluded; 번 is both and left alone). */
const NATIVE_COUNTER = /(^|[^0-9])([1-9][0-9]?) ?(시간|마리|사람|그릇|송이|켤레|군데|개(?!월)|명|살|시|잔|권|병|장|대|벌|봉지)/g;

/** 1개 → 한 개, 3시 → 세 시, 20살 → 스무 살 (digits before native counters, as spoken). */
export function koreanNativeCounters(text: string): string {
  let prev: string;
  let out = text;
  do {
    prev = out;
    out = out.replace(NATIVE_COUNTER, (_m, pre: string, n: string, counter: string) => `${pre}${koreanNativeNumber(Number(n), true)} ${counter}`);
  } while (out !== prev);
  return out;
}

// --- forms ------------------------------------------------------------------

/** NFKC everywhere except hangul (NFKC would turn compatibility jamo into conjoining initials), then NFC. */
function widthFold(text: string): string {
  return text
    .replace(/[^ᄀ-ᇿ㄰-㆏ꥠ-꥿가-힣ힰ-퟿]+/g, (s) => s.normalize("NFKC"))
    .normalize("NFC")
    .toLowerCase();
}

/** Lenient form: width, case, jamo composed, punctuation; spaces collapsed (the alternate drops them). */
export function normalizeLenientKorean(text: string): string {
  return collapseSpaces(composeJamo(widthFold(text)).replace(CJK_PUNCTUATION, ""));
}

/**
 * The commonest ways to write the same appliance word (a recogniser writes TV; three everyday words for a mobile phone).
 * A particle that follows changes with the word's last sound: TV를 → 텔레비전을.
 */
const SAME_WORD: readonly [RegExp, string][] = [
  [/(?:(?<![a-z])tv(?![a-z])|티비|티브이)(를|는|가|와|랑)?/g, "텔레비전"],
  [/휴대폰|휴대전화(를|는|가|와|랑)?/g, "핸드폰"],
  [/얘기/g, "이야기"],
];
const AFTER_CONSONANT: Readonly<Record<string, string>> = { 를: "을", 는: "은", 가: "이", 와: "과", 랑: "이랑" };
function foldSameWords(text: string): string {
  return SAME_WORD.reduce((out, [forms, word]) => out.replace(forms, (_m, particle?: unknown) => word + (typeof particle === "string" ? AFTER_CONSONANT[particle] : "")), text);
}

/**
 * Spoken form: the lenient one, with digits folded (foldKoreanDigits), a sentence mark read as a space (볼까요?일곱),
 * 에요 written 예요 (one sound: 8시에요 = 여덟 시예요, 월요일이예요 = 월요일이에요) and a half hour in minutes (세 시 반 =
 * 3시 30분).
 */
export function foldSpokenKorean(text: string): string {
  return foldSameWords(normalizeLenientKorean(foldKoreanDigits(widthFold(text)).replace(/[.,!?;:…]/g, " ")))
    .replace(/에요/g, "예요")
    .replace(/시 ?반(?=$| |[은이에예입])/g, "시 삼십 분");
}

/** Vowel contractions a verb form may leave open: 보아요 → 봐요, 배우었 → 배웠, 마시어 → 마셔, 되어 → 돼, 하여 → 해. */
const OPEN_VOWELS: Readonly<Record<string, string>> = { "ㅗㅏ": "ㅘ", "ㅜㅓ": "ㅝ", "ㅣㅓ": "ㅕ", "ㅚㅓ": "ㅙ" };
function contractVowels(text: string): string {
  return text.replace(/하여(?=[요ㅆ]|$)/g, "해").replace(/하였/g, "했").replace(/([가-힣])([아어았었])/g, (m, stem: string, ending: string) => {
    const a = stem.charCodeAt(0) - SYLLABLE_BASE;
    const b = ending.charCodeAt(0) - SYLLABLE_BASE;
    if (a % 28 !== 0) return m;
    const vowel = OPEN_VOWELS[JUNG[Math.floor((a % 588) / 28)]! + JUNG[Math.floor((b % 588) / 28)]!];
    return vowel === undefined ? m : String.fromCharCode(SYLLABLE_BASE + (Math.floor(a / 588) * 21 + JUNG.indexOf(vowel)) * 28 + (b % 28));
  });
}

/**
 * P4e review: the form under which two typed answers are the same answer. Spacing; numbers in digits or in words (6시 =
 * 여섯 시, 5,000원 = 오천 원) and as people write phones, times and dates; the spoken contractions (이건 = 이거는 = 이것은,
 * 이게 = 이것이, 이걸 = 이것을; 재밌다 = 재미있다; 보아요 = 봐요); 한테 = 에게; TV = 텔레비전. Never a particle, an ending or a
 * speech level: those are the lesson.
 */
export function foldTypedKorean(text: string): string {
  const written = normalizeLenientKorean(foldKoreanDigits(widthFold(text)).replace(/[.,!?;:…]/g, " "));
  // Numbers need the spaces; every fold after them works on the text WITHOUT spaces, so that the result is the same
  // however the answer is spaced (이게매워요 = 이게 매워요). Both sides fold alike, so a fold across two words is harmless.
  const out = foldSameWords(spellKoreanDigitRuns(koreanNativeCounters(written)).replace(/ /g, ""))
    .replace(/([이그저])(?:건|거는)/g, "$1것은")
    .replace(/([이그저])(?:게|거가)/g, "$1것이")
    .replace(/([이그저])(?:걸|거를)/g, "$1것을")
    .replace(/([이그저])거(예요|도|입니다|입니까)/g, (_m, d: string, rest: string) => `${d}것${rest === "예요" ? "이에요" : rest}`)
    .replace(/재밌/g, "재미있")
    .replace(/거같/g, "것같")
    .replace(/한테/g, "에게");
  return contractVowels(out);
}

/** The words a Vietnamese "tôi" / "của tôi" is said with beside the taught 저는 / 제. */
const FIRST_PERSON: Readonly<Record<string, ReadonlySet<string>>> = {
  저는: new Set(["나는", "난", "전", "저"]),
  제: new Set(["저의", "내", "나의"]),
};

/** An answer with another first-person word where the key has 저는 / 제, word for word; the key when nothing else differs. */
function alignKoreanAnswer(answer: string, key: string): string {
  const keyWords = key.split(" ");
  const words = answer.split(" ");
  if (!keyWords.some((w) => w in FIRST_PERSON)) return answer;
  const aligned = words.map((w, i) => (FIRST_PERSON[keyWords[i] ?? ""]?.has(w) ? keyWords[i]! : w)).join(" ");
  return foldTypedKorean(aligned) === foldTypedKorean(key) ? key : answer;
}

/** Strict form: width, case, NFC, punctuation; uncomposed jamo and spacing count. */
export function normalizeStrictKorean(text: string): string {
  return collapseSpaces(widthFold(text).replace(CJK_PUNCTUATION, ""));
}

const KO_READING_SPEED = {
  unit: "syllable",
  native: { min: 4.0, max: 6.0 },
  source: "estimate — no published Korean reading-aloud norm was checked; band set near typical read-speech rates of hangul syllable blocks",
  estimate: true,
} as const;

/**
 * QC 2026-11-05 §1.2: 안 / 못 directly before the keyword negate it (안 가요 is not 가요) — only as a whole token, so
 * the 안 of 안녕 or 불안 never does; -지 않다 / -지 못하다 and 아니다 after it, at most one syllable later (가지 않아요,
 * 좋아하지 않아요, 학생이 아니에요), negate it too. Counted in syllables: the course tokenizer ignores spacing.
 */
const NEGATION: NegationRules = {
  unit: "text",
  before: { negators: ["안", "못"], reach: 0, wholeToken: true },
  after: { negators: ["지 않", "지 못하", "지 못해", "지 못했", "지 못합", "지는 않", "지는 못", "아니에요", "아닙니다", "아니야", "아니었", "아니고", "아니라", "아닌데", "아니지만"], gap: 1 },
};

// --- tokens -----------------------------------------------------------------

const SINO_WORD = /^(?=.*[십백천만])(?:(?:[일이삼사오육칠팔구]?천)?(?:[일이삼사오육칠팔구]?백)?(?:[일이삼사오육칠팔구]?십)?[일이삼사오육칠팔구]?만)?(?:[일이삼사오육칠팔구]?천)?(?:[일이삼사오육칠팔구]?백)?(?:[일이삼사오육칠팔구]?십)?[일이삼사오육칠팔구]?/;
const SINO_COUNTER = /^(?:원|년|월|일|분|번|층|호|주|개월|세|도|초|인분|퍼센트|킬로|동|과|쪽|학년)/;
const NATIVE_WORD = /^(?:열|스물|스무|서른|마흔|쉰|예순|일흔|여든|아흔)(?:하나|둘|셋|넷|한|두|세|네|다섯|여섯|일곱|여덟|아홉)?/;
const NATIVE_COUNTER_WORD = /^(?:시|시간|살|개|명|사람|분|마리|잔|병|장|권|대|번|벌|켤레|송이|그릇|봉지|군데|달)/;

/** The number a chunk (text between spaces) opens with, when the rest is nothing, a counter or the copula; "" when none. */
function leadingNumber(chunk: string, afterMonth: boolean, next: string): string {
  const sino = SINO_WORD.exec(chunk)?.[0] ?? "";
  if (sino.length >= 2) {
    // The day of a month: 이십일 after 구월 is 20일; 이십일일 and 이십일 일 (21일 spelt out) are 21일.
    const rest = chunk.slice(sino.length);
    const dayFollows = rest === "" ? /^일(?=$|에|이예|입니|은|부터|까지|날)/.test(next) : rest.startsWith("일");
    if (afterMonth && sino.endsWith("일") && !dayFollows) return sino.slice(0, -1);
    if (rest === "" || SINO_COUNTER.test(rest) || /^(?:예요|이예요|입니)/.test(rest)) return sino;
    // 이십일에 (on the 20th): the final 일 is the counter.
    if (sino.endsWith("일") && sino.length >= 2) return sino.length >= 3 ? sino.slice(0, -1) : "";
  }
  const native = NATIVE_WORD.exec(chunk)?.[0] ?? "";
  if (native.length >= 2 && (native.length === chunk.length || NATIVE_COUNTER_WORD.test(chunk.slice(native.length)))) return native;
  return "";
}

/**
 * Tokens of a spoken fold with a course's words. A chunk (text between spaces) is segmented by maximal match; a number
 * is one token; a course word written apart is one token when it starts at a chunk's start and either ends at a chunk's
 * end or takes two or more syllables of the last chunk it reaches (안녕 하세요, 전화 번호를 — but not 저 기침 → 저기).
 */
function koreanTokens(folded: string, dict: CjkDictionary): string[] {
  const chunks = collapseSpaces(folded).split(" ").filter((c) => c.length > 0);
  const out: string[] = [];
  let i = 0;
  while (i < chunks.length) {
    // a word written apart
    let joined = chunks[i]!;
    let best = 0;
    let bestLength = 0;
    for (let j = i + 1; j < chunks.length && joined.length < dict.maxLength; j++) {
      const before = joined.length;
      joined += chunks[j]!;
      for (let len = Math.min(dict.maxLength, joined.length); len > before; len--) {
        if ((len === joined.length || len - before >= 2) && dict.words.has(joined.slice(0, len))) {
          best = j;
          bestLength = len;
          break;
        }
      }
    }
    if (best > 0) {
      const whole = chunks.slice(i, best + 1).join("");
      out.push(whole.slice(0, bestLength));
      const rest = whole.slice(bestLength);
      if (rest.length > 0) out.push(...maximalMatch(rest, dict, true));
      i = best + 1;
      continue;
    }
    // a number, with the smaller groups written apart (사천 오백 원, 만 오천 원)
    let chunk = chunks[i]!;
    while (/^[일이삼사오육칠팔구십백천만]*[백천만]$/.test(chunk) && i + 1 < chunks.length && /^[일이삼사오육칠팔구]?[십백천]/.test(chunks[i + 1]!)) {
      const together = chunk + chunks[i + 1]!;
      if ((SINO_WORD.exec(together)?.[0] ?? "").length <= chunk.length) break;
      chunk = together;
      i += 1;
    }
    const number = leadingNumber(chunk, out[out.length - 1] === "월", chunks[i + 1] ?? "");
    if (number.length > 0) {
      out.push(number);
      chunk = chunk.slice(number.length);
    }
    if (chunk.length > 0) out.push(...maximalMatch(chunk, dict, true));
    i += 1;
  }
  return out;
}

const NUMBER_TOKEN = /^(?:[일이삼사오육칠팔구십백천만영]+|0\d+)$/;

/** A number of two or more syllables never joins its counter: 이십일 is no 이십 일 (21일 is not 20일). */
function isNumberToken(token: string): boolean {
  return token.length >= 2 && NUMBER_TOKEN.test(token);
}

// --- answers ----------------------------------------------------------------

const PEOPLE = [
  "친구", "동생", "남동생", "여동생", "언니", "누나", "오빠", "형", "부모님", "어머니", "엄마", "아버지", "아빠", "아내", "남편", "아들", "딸", "아이",
  "할머니", "할아버지", "동료", "룸메이트", "가족",
];

const NATIVE_COUNT = [...NATIVE_ATTRIBUTIVE_UNITS.slice(1), "열", "열한", "열두"].join("|");
const WEEKDAY = "[월화수목금토일]요일";
const PART_OF_DAY = "아침|점심|저녁|낮|밤|새벽|오전|오후";
const SINO_COUNT = "[일이삼사오육칠팔구십]+";
/** People one goes along with who are not in PEOPLE: said of them alone, the sentence may still be about the speaker's work. */
const COMPANY = [...PEOPLE, "남자친구", "여자친구", "사람", "이모", "삼촌", "사촌", "반장님", "사장님", "팀장님", "선배", "후배", "외국인"];

/** When, since when, until when, how long and with whom (without spaces): it stands anywhere and leaves the rest as it is. */
const CIRCUMSTANCES = [
  `(?:${PART_OF_DAY}|야간|평일|주말|${WEEKDAY})에(?:만)?`,
  `(?:매일|오늘|어제|그저께|지난주|지난)?(?:${PART_OF_DAY}|${WEEKDAY})(?:부터|까지)`,
  "(?:오늘|어제|그저께|지난주|지난달|작년|올해|어젯밤|아까|며칠전|조금전)부터",
  // 아침 아홉 시부터 저녁 여섯 시까지, 여덟 시 반에
  `(?:${PART_OF_DAY})?(?:${NATIVE_COUNT})시(?:반|(?:${SINO_COUNT})분)?(?:부터|까지|에)`,
  // 2년 동안, 일 년째, 삼 일 전부터, 두 달 전에
  `(?:(?:${SINO_COUNT})(?:년|개월|일|주일|주)|(?:${NATIVE_COUNT})(?:달|해)|하루|이틀|사흘|나흘|며칠|일주일)(?:동안|째|전부터|전에)`,
  `(?:주말|날|${WEEKDAY})마다`,
  `(?:하루에|하루)?(?:${NATIVE_COUNT})시간(?:씩|정도|동안)?`,
  `(?:제|저의|내|우리|저희)?(?:베트남|한국|회사|고향|같은회사|남자|여자|친한|다른)?(?:${COMPANY.join("|")})(?:들|(?:${NATIVE_COUNT})명)?(?:하고|이?랑|와|과)`,
];

/**
 * P4e review: what a learner may put between two words of a writing slot without changing what it says — a particle
 * (침대가 있어요 for 침대 있어요), a degree or frequency adverb (음악을 아주 좋아해요, 버스가 아직 안 와요), when and with
 * whom (안산에 제 친구하고 살아요), one of the thing (침대가 한 개 있어요; another number says something else, so 침대가 두
 * 개 있어요 is not 침대가 있어요). Token boundaries do not count. Never 안 / 못, never another thing.
 */
const SLOT_RUNS: SlotRunRules = {
  joinTokens: true,
  whole: isNumberToken,
  insertions: {
    words: [
      "은", "는", "이", "가", "을", "를", "도", "좀", "아주", "정말", "진짜", "너무", "매우", "조금", "많이", "잘", "아직", "벌써", "이미", "빨리", "천천히",
      "자주", "가끔", "항상", "보통", "같이", "함께", "꼭", "다시", "계속", "조금만", "제일", "가장", "엄청", "꽤", "참", "굉장히", "갑자기", "자꾸", "또", "요즘", "심하게",
      "되게", "무척", "정말로", "진짜로", "상당히", "혼자",
    ],
    patterns: CIRCUMSTANCES,
    maxTokens: 8,
    numerals: ["한"],
    measures: ["개", "명", "마리", "장", "병", "잔", "권", "대", "시간", "그릇", "번", "분"],
  },
};

/**
 * D-10 recheck: the same between two words of a spoken concept, with a few more adverbs and the speaker (공장에서 매일
 * 일해요, 아니요, 저는 안 아파요). No counters: 서른 명이에요 is no age.
 */
const CONCEPT_RUNS: SlotRunRules = {
  joinTokens: true,
  whole: isNumberToken,
  insertions: { words: [...SLOT_RUNS.insertions!.words, "매일", "열심히", "지금", "저는"], patterns: CIRCUMSTANCES, maxTokens: 8 },
};

/** 제 친구는 …, 형이 …, 제 친구 이름은 …: said of somebody else, not of the speaker. 아파서, 오니까, 가는데 … close a clause (에서, 께서 do not). */
const OTHER_PERSON: NonNullable<LanguageRules["otherPerson"]> = {
  possessives: ["제", "저의", "내", "나의", "우리", "저희"],
  people: PEOPLE,
  attributes: ["이름"],
  topics: ["은", "는", "께서는"],
  subjects: ["이", "가", "께서"],
  clauseEnd: "(?:[^\\s에께]서|니까|데|지만|으면|려고)",
  returns: ["저는", "저도", "제가", "전", "나는", "나도", "내가"],
  copula: "이?(?:에요|예요)|입니다|이?고|인데",
  // 날씨, 글씨, 솜씨 and 말씨 are no names with 씨.
  colleagues: "(?!(?:날|글|솜|말)씨)[가-힣]+ ?씨|[그이저] ?사람|그분|반장님|사장님|선생님|팀장님|부장님|과장님",
  // 라고 불러 주세요 stands in every task that asks for a name; it speaks about the speaker.
  addressing: "(?:(?<!안녕하|주)세요|(?<!안녕하)십니까|시나요|시죠)[?.]?$",
};

const TITLES = ["반장님", "사장님", "선생님", "팀장님", "부장님", "과장님", "기사님", "사모님", "아저씨", "아주머니", "아줌마", "이모님", "여러분"];

/**
 * A whole spoken answer may open with 네 / 예 or a filler and be addressed to somebody, before or after (네, 여덟 시예요 ·
 * 저기요, 표 두 장 주세요 · 감사합니다, 반장님). No particle is optional: a sentence-final one changes the speech level.
 */
const UTTERANCE_FRAME: UtteranceFrame = {
  leading: ["네", "예", "아", "어", "음", "오", "와", "우와", "앗", "저기", "저기요", "그럼", "여기요", "안녕하세요", "안녕하십니까", "어서오세요"],
  vocatives: [...TITLES, "손님"],
  closing: ["감사합니다", "고맙습니다"],
};

export function createKoreanRules(lexicon?: CourseLexicon): LanguageRules {
  const dict = lexicon && lexicon.entries.length > 0 ? buildDictionary(lexiconMaps(lexicon, undefined).words, normalizeLenientKorean) : null;
  const fallback = tokenizeCjk("ko-KR", false);
  return {
    code: "ko",
    repair: REPAIR_PHRASES.ko,
    ttsLocale: "ko-KR",
    recognitionLocale: "ko-KR",
    negation: NEGATION,
    agreement: {
      words: ["네", "예", "좋아요", "좋습니다", "그래요", "고마워요", "감사합니다"],
      but: ["그런데", "근데", "하지만", "그렇지만"],
      around: ["미안해요", "미안합니다", "죄송해요", "죄송합니다", "저는", "전", "아쉽지만"],
      days: ["오늘은", "내일은", "지금은"],
      refusals: ["못 가요", "못 갑니다", "안 가요", "안 갑니다", "못 갈 것 같아요", "갈 수 없어요", "갈 수 없습니다", "안 먹어요", "못 먹어요", "안 돼요", "안 됩니다", "못 해요", "싫어요", "싫습니다", "시간이 없어요", "시간 없어요", "시간이 없습니다", "못 만나요", "같이 못 먹어요", "같이 못 가요", "먹을 수 없어요", "안 될 것 같아요"],
      excuses: ["바빠요", "바쁩니다", "약속이 있어요", "약속이 있습니다", "일이 있어요", "일해요", "일해야 해요", "아파요", "벌써 먹었어요", "이미 먹었어요", "배가 안 고파요", "배 안 고파요", "다음에 먹어요", "다음에 가요", "도시락이 있어요", "어려울 것 같아요"],
    },
    articleCue: () => undefined,
    splitArticle: (surface) => ({ bare: surface }),
    numberToWords: koreanSinoNumber,
    spellDigits: spellKoreanDigits,
    normalizeLenient: normalizeLenientKorean,
    normalizeLenientAlternate: foldTypedKorean,
    alignAnswerToKey: alignKoreanAnswer,
    normalizeStrict: normalizeStrictKorean,
    foldSpoken: foldSpokenKorean,
    tokenize: (folded) => {
      // Native counters first (1개 → 한 개), then every other digit run is sino-Korean, before segmentation.
      const text = spellKoreanDigitRuns(koreanNativeCounters(folded));
      return dict ? koreanTokens(text, dict) : fallback(text);
    },
    // Whole answers compare without spaces or token boundaries (띄어쓰기 is not heard): 이 분은 = 이분은.
    utteranceReading: (normalized) => normalized.replace(/ /g, ""),
    knownReading: (token) => NUMBER_TOKEN.test(token),
    slotRuns: SLOT_RUNS,
    conceptRuns: CONCEPT_RUNS,
    formFieldWhole: true,
    otherPerson: OTHER_PERSON,
    yesNo: { yes: ["네", "예"], no: ["아니요", "아니오", "아뇨", "아닙니다", "아니에요"] },
    utteranceFrame: UTTERANCE_FRAME,
    fold: (text) => collapseSpaces(koreanKeystrokes(widthFold(text))),
    charsPerSecBand: KO_READING_SPEED,
    withLexicon: (next) => createKoreanRules(next),
  };
}

export const ko: LanguageRules = createKoreanRules();
