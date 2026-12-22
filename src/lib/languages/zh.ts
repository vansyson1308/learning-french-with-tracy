/**
 * Chinese (Mandarin, simplified) rules (P1b; P4b stage 3).
 *
 *  - tokenize: maximal match over the course's words when the course hands
 *    them in (withLexicon); otherwise Intl.Segmenter, else one token per
 *    character. A digit 2 before a measure word is 两 (2个 = 两个); a bare
 *    2 is 二, so 二个 (a learner error) never equals 两个.
 *  - simplified/traditional: a traditional spelling the course lexicon
 *    records for a word (from CC-CEDICT, which stores both) folds to the
 *    simplified surface in the lenient, spoken and search forms
 *    (學生 = 学生). The fold is word-level and data-driven: without course
 *    data nothing is folded — no character table ships in the app.
 *  - pinyin: an answer typed in pinyin for a key in hanzi counts as a
 *    LENIENT (practice) match when it spells the stored reading — with tone
 *    marks (nǐ hǎo), tone numbers (ni3 hao3) or no tones at all (ni hao);
 *    a tone that IS given must be the stored one (ni2 hao3 fails). Readings
 *    are the stored ones, so 了 reads le in 看了 and liǎo in 了解.
 *    P4c: in free writing, a run of whole pinyin tokens that spells a
 *    key's stored syllables stands for the key (alignWrittenToKey; hanzi
 *    the learner typed are never rewritten), and a pinyin token spelling a
 *    course word counts as known vocabulary (knownReading).
 *  - normalizeStrict (dictation, cloze): width and case only — hanzi as
 *    typed; no traditional fold, no pinyin. QC 2026-11-05 §1.1: dictation
 *    then also accepts an answer whose traditional spellings fold (word
 *    level, the course lexicon's CC-CEDICT traditional forms) to the key
 *    (alignScriptToKey); the screen shows the simplified key. No character
 *    table ships: every word of the zh-vi dictations is a course word.
 *  - search fold: traditional → simplified, pinyin without tones (marks
 *    and numbers dropped, ü → u as SQLite's remove_diacritics does).
 */

import REPAIR_PHRASES from "./repair-phrases.json";
import {
  buildDictionary,
  CJK_PUNCTUATION,
  collapseSpaces,
  dropCjkSpaces,
  HAN,
  lexiconMaps,
  maximalMatch,
  nfkcLower,
  positionalNumber,
  replaceLongest,
  replaceReadingRuns,
  spellDigitRuns,
  spellDigitToken,
  tokenizeCjk,
  type CjkDictionary,
} from "./cjk";
import type { CourseLexicon, LanguageRules, NegationRules, SlotRunRules, UtteranceFrame } from "./types";

const HAN_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

/** Cardinal 0–100 (零, 二, 十, 十一, 二十一, 一百). */
export function chineseNumber(value: number): string {
  return positionalNumber(value, HAN_DIGITS, "十", "一百", "零");
}

export function spellChineseDigits(token: string): string {
  return spellDigitToken(token, chineseNumber);
}

/** Measure words (simplified and traditional) after which the number two is 两. */
export const CHINESE_MEASURE_WORDS: readonly string[] = [
  "个", "個", "本", "只", "隻", "张", "張", "杯", "次", "天", "年", "位", "块", "塊", "件", "条", "條", "辆", "輛", "双", "雙",
  "瓶", "碗", "口", "岁", "歲", "点", "點", "斤", "公斤", "分钟", "分鐘", "小时", "小時", "种", "種", "家", "节", "節", "台", "臺",
  "支", "把", "份", "门", "門", "头", "頭", "封", "间", "間", "层", "層", "座", "遍", "周", "星期",
];
const TWO_BEFORE_MEASURE = new RegExp(`(^|[^0-9])2(?=(?:${CHINESE_MEASURE_WORDS.join("|")}))`, "g");

/** 2个 → 两个 (also after a non-digit: 买2本 → 买两本); 12个 and a bare 2 are left to the digit speller. */
export function chineseTwoBeforeMeasure(text: string): string {
  let prev: string;
  let out = text;
  do {
    prev = out;
    out = out.replace(TWO_BEFORE_MEASURE, "$1两");
  } while (out !== prev);
  return out;
}

// --- pinyin -----------------------------------------------------------------

const TONE_MARK: Readonly<Record<string, number>> = { "\u0304": 1, "\u0301": 2, "\u030C": 3, "\u0300": 4 };

type Syllable = { base: string; tone: number };

/** One stored syllable ("nǐ", "ni3", "lǜ", "lv4", "le", "le5") → letters (ü as v) and tone (0 = neutral). */
function parseSyllable(syllable: string): Syllable | null {
  let base = "";
  let tone = 0;
  for (const ch of syllable.normalize("NFD").toLowerCase().replace(/u:/g, "v")) {
    if (TONE_MARK[ch] !== undefined) tone = TONE_MARK[ch]!;
    else if (ch === "\u0308") base = base.endsWith("u") ? `${base.slice(0, -1)}v` : base;
    else if (/[1-5]/.test(ch)) tone = ch === "5" ? 0 : Number(ch);
    else if (/[a-z]/.test(ch)) base += ch;
    else return null;
  }
  return base.length > 0 ? { base, tone } : null;
}

/** A stored reading (syllables separated by spaces or apostrophes). */
export function parsePinyinReading(reading: string): Syllable[] | null {
  const parts = reading.trim().split(/[\s']+/).filter((p) => p.length > 0);
  const out: Syllable[] = [];
  for (const p of parts) {
    const s = parseSyllable(p);
    if (s === null) return null;
    out.push(s);
  }
  return out.length > 0 ? out : null;
}

type TypedPinyin = { letters: string; tones: { at: number; tone: number }[] };

/** A typed pinyin answer: its letters (ü/u:/v as v) and every tone it states, at the letter it follows. */
function parseTypedPinyin(answer: string): TypedPinyin | null {
  let letters = "";
  const tones: { at: number; tone: number }[] = [];
  for (const ch of answer.normalize("NFD").toLowerCase().replace(/u:/g, "v")) {
    if (TONE_MARK[ch] !== undefined) {
      if (letters.length === 0) return null;
      tones.push({ at: letters.length - 1, tone: TONE_MARK[ch]! });
    } else if (ch === "\u0308") {
      if (!letters.endsWith("u")) return null;
      letters = `${letters.slice(0, -1)}v`;
    } else if (/[1-5]/.test(ch)) {
      if (letters.length === 0) return null;
      tones.push({ at: letters.length - 1, tone: ch === "5" ? 0 : Number(ch) });
    } else if (/[a-z]/.test(ch)) letters += ch;
    else if (ch !== " " && ch !== "'" && ch !== "-") return null;
  }
  return letters.length > 0 ? { letters, tones } : null;
}

/** Whether a typed pinyin answer spells the key's stored syllables (tones optional, never wrong). */
export function pinyinMatches(typed: string, key: readonly Syllable[]): boolean {
  const parsed = parseTypedPinyin(typed);
  if (parsed === null || parsed.letters !== key.map((s) => s.base).join("")) return false;
  const ends: number[] = [];
  let acc = 0;
  for (const s of key) ends.push((acc += s.base.length));
  return parsed.tones.every(({ at, tone }) => {
    const i = ends.findIndex((end) => at < end);
    return i >= 0 && key[i]!.tone === tone;
  });
}

// --- forms ------------------------------------------------------------------

const stripPunctuation = (text: string) => text.replace(CJK_PUNCTUATION, "");

/** Strict form: width, case, punctuation; hanzi exactly as typed. */
export function normalizeStrictChinese(text: string): string {
  return dropCjkSpaces(collapseSpaces(stripPunctuation(nfkcLower(text))));
}

const ZH_READING_SPEED = {
  unit: "character",
  native: { min: 3.8, max: 4.7 },
  source:
    "IReST reading-aloud norms, Trauzettel-Klosinski & Dietz 2012 (Invest Ophthalmol Vis Sci 53:5452): Chinese 255 ± 29 characters/min — cited from the paper's summary table; re-check before any learner-facing claim",
  estimate: false,
} as const;

type Bound = {
  /** The course's words (both the spoken and the lenient forms fold hanzi the same way). */
  dict: CjkDictionary;
  /** variant spelling → course spelling (lenient form). */
  variants: Map<string, string>;
  variantMax: number;
  /** lenient(surface) → stored syllables. */
  readings: Map<string, Syllable[]>;
};

function bind(lexicon: CourseLexicon): Bound {
  const { words, readings, variants } = lexiconMaps(lexicon, "pinyin");
  const folded = new Map<string, string>();
  let variantMax = 0;
  for (const [variant, surface] of variants) {
    const key = nfkcLower(variant).replace(/ /g, "");
    folded.set(key, nfkcLower(surface).replace(/ /g, ""));
    variantMax = Math.max(variantMax, [...key].length);
  }
  const parsed = new Map<string, Syllable[]>();
  for (const [surface, reading] of readings) {
    const syllables = parsePinyinReading(reading);
    if (syllables !== null) parsed.set(nfkcLower(surface).replace(/ /g, ""), syllables);
  }
  return {
    dict: buildDictionary(words, nfkcLower),
    variants: folded,
    variantMax,
    readings: parsed,
  };
}

/**
 * QC 2026-11-05 §1.2: 不 / 没 (没有) / 别 negate what follows — the keyword starting directly after the negator or
 * after at most two characters (one adverb, modal or copula: 不是第一次, 不太舒服, 不想去, 没有发烧), inside one
 * clause. Counted in characters, because a segmenter may glue the negator to the next word (我不是). Words that
 * contain a negator but negate nothing (没问题, 没关系, 对不起, 不客气, 别的 …) are idioms; traditional spellings too.
 */
const NEGATION: NegationRules = {
  unit: "text",
  before: { negators: ["不", "没", "沒", "别", "別"], reach: 2 },
  idioms: [
    "没问题", "沒問題", "没关系", "沒關係", "没事", "沒事", "不客气", "不客氣", "对不起", "對不起", "不好意思", "不用谢", "不用謝",
    "不错", "不錯", "不过", "不過", "差不多", "了不起", "不久", "不少", "不但", "不同", "别的", "別的", "别人", "別人",
  ],
};

/**
 * Answer-key review pass 2 (2026-11-05): titles a learner addresses people by, and the surnames that lead them
 * (李组长, 王经理; 老李 / 小王 between colleagues). With a course lexicon bound, only the titles that are course words.
 */
const TITLES = ["组长", "经理", "老师", "医生", "老板", "师傅", "先生", "小姐", "阿姨", "叔叔", "主任", "厂长", "同学", "大家"];
const SURNAMES = ["李", "王", "张", "陈", "刘", "黄", "赵", "林", "阮", "范", "黎"];
const NUMERALS = ["一", "二", "两", "三", "四", "五", "六", "七", "八", "九", "十", "百", "几", "半", "零"];

/**
 * (a)/(b) A writing slot's words may take, between them or (a separable verb) inside one, the material that says the
 * same thing: an aspect particle (吃了早饭, 去过), a resultative 完 (吃完早饭), 一下 / 点儿, a measure word with or without
 * its numeral (喝一杯咖啡, 请一天假, 请个假), a surname before a title (叫李组长); tokens join across the segmenter's
 * boundaries (138 1234 5678 is 13812345678). Never a negator, never a content word.
 */
function slotRuns(titles: readonly string[]): SlotRunRules {
  return {
    joinTokens: true,
    insertions: {
      words: ["了", "过", "着", "完", "一下", "点儿", "一点儿"],
      numerals: NUMERALS,
      measures: CHINESE_MEASURE_WORDS,
      titled: { prefixes: SURNAMES, titles },
    },
  };
}

/**
 * (c) A whole spoken answer may be said with 嗯 / 那 in front, with a vocative before or after it (组长，谢谢 · 谢谢您，
 * 组长 · 老李，…), and with a sentence-final particle where it changes nothing: 啊 / 呀 after any answer; 了 after an
 * age or 明白 / 懂 / 知道 (我今年二十五岁了, 我懂了); 吧 after a request or 见 (给我两张票吧, 明天见吧); 呢 after a question
 * word (银行在哪儿呢). Never after a final particle already there.
 */
function utteranceFrame(titles: readonly string[]): UtteranceFrame {
  const vocatives = [
    ...titles,
    ...SURNAMES.flatMap((s) => titles.filter((t) => t !== "大家" && t !== "同学").map((t) => s + t)),
    ...SURNAMES.flatMap((s) => [`老${s}`, `小${s}`]),
  ];
  return {
    leading: ["嗯", "那"],
    vocatives,
    particles: [
      { particle: "啊" },
      { particle: "呀" },
      { particle: "了", ifLast: ["岁", "明白", "懂", "知道"] },
      { particle: "吧", ifLast: ["见"], ifContains: ["请", "给", "一起", "咱们"] },
      { particle: "呢", ifContains: ["什么", "哪儿", "哪里", "几", "多少", "谁", "怎么"] },
    ],
    finals: ["吗", "吧", "呢", "啊", "呀", "了", "啦", "嘛"],
  };
}

export function createChineseRules(lexicon?: CourseLexicon): LanguageRules {
  const bound = lexicon && lexicon.entries.length > 0 ? bind(lexicon) : null;
  const foldVariants = (text: string) => (bound ? replaceLongest(text, bound.variants, bound.variantMax) : text);
  const foldSpoken = (text: string) => dropCjkSpaces(collapseSpaces(stripPunctuation(foldVariants(nfkcLower(text)))));
  // Typed pinyin may spell ü as "u:" (CC-CEDICT style); keep it through the punctuation strip.
  const normalizeLenient = (text: string) => collapseSpaces(stripPunctuation(foldVariants(nfkcLower(text).replace(/u:/g, "ü"))));
  const fallback = tokenizeCjk("zh-CN", true);
  const titles = bound ? TITLES.filter((t) => bound.dict.words.has(t)) : TITLES;

  /** The key's stored syllables, or null when a hanzi of it has no stored reading. */
  const keySyllables = (key: string): Syllable[] | null => {
    if (!bound) return null;
    const out: Syllable[] = [];
    for (const token of maximalMatch(key, bound.dict, true)) {
      const syllables = bound.readings.get(token);
      if (syllables === undefined) return null;
      out.push(...syllables);
    }
    return out.length > 0 ? out : null;
  };

  /** P4c: toneless letters → the stored readings that spell them (every word of the course). */
  const readingsByLetters = new Map<string, Syllable[][]>();
  for (const syllables of bound?.readings.values() ?? []) {
    const letters = syllables.map((s) => s.base).join("");
    readingsByLetters.set(letters, [...(readingsByLetters.get(letters) ?? []), syllables]);
  }
  const isPinyinToken = (token: string) => !HAN.test(token) && /[a-z]/.test(token) && parseTypedPinyin(token) !== null;

  return {
    code: "zh",
    repair: REPAIR_PHRASES.zh,
    ttsLocale: "zh-CN",
    recognitionLocale: "zh-CN",
    negation: NEGATION,
    agreement: {
      words: ["好", "好的", "好啊", "可以", "行", "对", "是", "是的", "没问题", "谢谢"],
      but: ["但是", "但", "可是", "不过"],
      around: ["对不起", "不好意思", "抱歉", "我"],
      days: ["今天", "明天"],
      refusals: ["不去", "不吃", "不要", "不想去", "不想吃", "不能", "不能去", "不行", "不可以", "去不了", "来不了", "吃不了", "没时间", "没有时间", "没空", "不来", "不能来", "还不想去", "没有空", "上不了", "不能上", "不能上夜班"],
      excuses: ["有事", "很忙", "太忙了", "在忙", "要上班", "要工作", "吃过了", "有约了", "病了", "已经吃了", "已经吃过了", "不饿", "下次吧", "还有工作", "带饭了", "很累", "休息", "一会儿有事"],
    },
    slotRuns: slotRuns(titles),
    utteranceFrame: utteranceFrame(titles),
    articleCue: () => undefined,
    splitArticle: (surface) => ({ bare: surface }),
    numberToWords: chineseNumber,
    spellDigits: spellChineseDigits,
    normalizeLenient,
    normalizeLenientAlternate: (text) => normalizeLenient(text).replace(/ /g, ""),
    alignAnswerToKey: (answer, key) => {
      if (HAN.test(answer) || !/[a-z]/.test(answer) || !HAN.test(key)) return answer;
      const syllables = keySyllables(key.replace(/ /g, ""));
      return syllables !== null && pinyinMatches(answer, syllables) ? key : answer;
    },
    alignWrittenToKey: (answer, key) => {
      if (!HAN.test(key)) return answer;
      const syllables = keySyllables(key.replace(/ /g, ""));
      if (syllables === null) return answer;
      const letters = syllables.map((s) => s.base).join("");
      return replaceReadingRuns(answer, key, isPinyinToken, (run) => {
        const typed = run.join(" ");
        const spelled = parseTypedPinyin(typed)?.letters ?? "";
        if (spelled === letters) return pinyinMatches(typed, syllables) ? "match" : "past";
        return letters.startsWith(spelled) ? "shorter" : "past";
      });
    },
    knownReading: (token) => {
      if (!isPinyinToken(token)) return false;
      const letters = parseTypedPinyin(token)?.letters ?? "";
      return (readingsByLetters.get(letters) ?? []).some((syllables) => pinyinMatches(token, syllables));
    },
    readingInput: "pinyin",
    normalizeStrict: normalizeStrictChinese,
    // QC 2026-11-05 §1.1: dictation accepts the traditional spelling of the key's words (word-level, from the lexicon).
    alignScriptToKey: (answer, key) => (bound !== null && foldVariants(answer) === key ? key : answer),
    foldSpoken,
    tokenize: (folded) => {
      // Digits are spelt before segmentation, so 12个 and 十二个 split alike.
      const text = spellDigitRuns(chineseTwoBeforeMeasure(folded), chineseNumber);
      return bound ? maximalMatch(text, bound.dict) : fallback(text);
    },
    fold: (text) =>
      collapseSpaces(
        foldVariants(nfkcLower(text))
          .replace(/u:/g, "u")
          .normalize("NFD")
          .replace(/[\u0300-\u036F]/g, "")
          .replace(/([a-z])[1-5]/g, "$1")
          .normalize("NFC")
      ),
    charsPerSecBand: ZH_READING_SPEED,
    withLexicon: (next) => createChineseRules(next),
  };
}

export const zh: LanguageRules = createChineseRules();
