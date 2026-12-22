/**
 * P5g session A: the choices of the human-speech source (scripts/lib/ear), on small transcripts written for the test.
 * No corpus text and no real speaker is used here.
 */
import { describe, expect, test } from "bun:test";
import { createHash } from "crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { createServer, type AddressInfo } from "net";
import { tmpdir } from "os";
import { join } from "path";

import { ALLOWED_LICENSES } from "../../content/schema";
import { balance, gateProblems, goDecision, holdOut, optionAbsent, stopRule, tally, withPartners, type Paired, type PartnerRules } from "../lib/ear/choose";
import { archiveUrls, CORPORA, isLicenceFile, licenceLines, memberShapes, pageText, publishedMd5, readCorpus, resolveRun, type Corpus } from "../lib/ear/corpora";
import { koreanCoverage, summariseCoverage } from "../lib/ear/coverage";
import { alignUnits, cutWindow, frameLevels, levelsOf, spanHeard, spanTimes, syllablePlace, speechWindow, unitsOf } from "../lib/ear/cut";
import { englishCandidates, englishHeard } from "../lib/ear/english";
import { contextBefore, jamoOf, koreanCandidates, koreanHeardSide, rivalNear, saidOnsets } from "../lib/ear/korean";
import { collectReadings, mandarinCandidates, mandarinHeard, parseNumbered, syllablesOf, wordsIn, type Syllable } from "../lib/ear/mandarin";
import { CONTRASTS, type Candidate, type Sex, type Utterance } from "../lib/ear/types";
import { isKoreanName, koreanNames, unfitSentence, unfitSpelling } from "../lib/ear/unfit";

const say = (text: string, over: Partial<Utterance> = {}): Utterance => ({ id: "u1", speaker: "v001", sex: "f", text, ...over });
const pick = (cs: Candidate[], contrast: string) => cs.filter((c) => c.contrast === contrast).map((c) => `${c.word}:${c.category}${c.needsPause ? "?" : ""}`);

describe("Korean: is the word said as it is written?", () => {
  test("jamo", () => {
    expect(jamoOf("값")).toEqual({ onset: "ㄱ", nucleus: "ㅏ", coda: "ㅄ" });
    expect(jamoOf("꿈")!.onset).toBe("ㄲ");
    expect(jamoOf("A")).toBeNull();
  });

  test("what the word before ends in", () => {
    expect(contextBefore(null)).toBe("start");
    expect(contextBefore("나무")).toBe("vowel");
    expect(contextBefore("산")).toBe("nasal");
    expect(contextBefore("할")).toBe("liquid");
    expect(contextBefore("옷")).toBe("obstruent"); // ㅅ is heard [ㄷ]
    expect(contextBefore("않")).toBe("nasal"); // ㄶ is heard [ㄴ]
    expect(contextBefore("tv")).toBe("obstruent"); // unknown: the strictest
  });

  test("a stop needs silence before it on every side of the contrast; at the sentence start it has it", () => {
    // 달 after a vowel is voiced; 딸 and 탈 do not change, but follow the same rule (no cue but the sound).
    expect(pick(koreanCandidates(say("달이 딸이 탈이")), "ko.laryngeal")).toEqual(["달이:plain", "딸이:tense?", "탈이:aspirated?"]);
  });

  test("ㅅ / ㅆ: as written after a vowel or a nasal, tense after an obstruent or the ending -(으)ㄹ", () => {
    expect(pick(koreanCandidates(say("나무 사이 쌀이")), "ko.s-ss")).toEqual(["사이:s", "쌀이:ss"]);
    expect(pick(koreanCandidates(say("산 사이")), "ko.s-ss")).toEqual(["산:s", "사이:s"]);
    expect(pick(koreanCandidates(say("옷 살이")), "ko.s-ss")).toEqual(["살이:s?"]);
    expect(pick(koreanCandidates(say("할 사람")), "ko.s-ss")).toEqual(["사람:s?"]);
  });

  test("ㅓ / ㅗ: a vowel-initial word takes the coda before it, except ㅇ", () => {
    expect(pick(koreanCandidates(say("나무 어디 오리")), "ko.eo-o")).toEqual(["어디:eo", "오리:o"]);
    expect(pick(koreanCandidates(say("산 오리")), "ko.eo-o")).toEqual(["오리:o?"]);
    expect(pick(koreanCandidates(say("강 오리")), "ko.eo-o")).toEqual(["오리:o"]);
  });

  test("syllables as they are said: tense after a stop, aspirated with ㅎ, linked onto a vowel", () => {
    const onsets = (w: string) => saidOnsets([...w]).map((s) => s.onset).join("");
    expect(["국제", "집주인이", "택배", "특히", "꽃이", "좋다", "많고", "앉아", "과거", "상태였다"].map(onsets)).toEqual(["ㄱㅉ", "ㅈㅉㅇㄴ", "ㅌㅃ", "ㅌㅋ", "ㄲㅊ", "ㅈㅌ", "ㅁㅋ", "ㅇㅈ", "ㄱㄱ", "ㅅㅌㅇㄸ"]);
  });

  test("a word in which both buttons are heard is not used; nor one with the other sound right beside it", () => {
    const eo = (text: string) => pick(koreanCandidates(say(text)), "ko.eo-o");
    expect(["도저히", "목적지에", "농번기", "것으로", "로비력이", "보여줄", "올려"].flatMap(eo)).toEqual([]);
    expect(eo("보고 봄이나")).toEqual(["보고:o", "봄이나:o"]);
    expect(eo("공 퍼센트")).toEqual([]); // 공 beside 퍼
    expect(eo("또 적절하다")).toEqual([]);
    // 국제 is said [국쩨]: "tense" is no wrong option there, "aspirated" is.
    const swaps = (w: string) => koreanCandidates(say(w)).filter((c) => c.contrast === "ko.laryngeal").flatMap((c) => c.swaps.map((s) => s.category));
    expect(swaps("국제")).toEqual(["aspirated"]);
    expect(swaps("대문")).toEqual(["tense", "aspirated"]);
    expect(rivalNear("ko.s-ss", "ss", ["책을", "사서"], 1)).toBe(false);
    expect(rivalNear("ko.s-ss", "ss", ["성실"], 0)).toBe(false);
    expect(rivalNear("ko.s-ss", "ss", ["식사"], 0)).toBe(true); // [식싸]
  });

  test("words commonly said otherwise than written are never used (버스 [뻐스], 서비스 [써비스], 없다 [읍따])", () => {
    for (const word of ["버스가", "서비스를", "없는"]) expect(koreanCandidates(say(word)), word).toEqual([]);
  });

  test("only the first syllable, only words of one to four syllables, only hangul", () => {
    expect(koreanCandidates(say("이까지")).filter((c) => c.contrast === "ko.laryngeal")).toEqual([]);
    expect(koreanCandidates(say("대한민국은"))).toEqual([]);
    expect(koreanCandidates(say("3동"))).toEqual([]);
  });

  test("behind a noun 소리 속 수 시간 may be tense without a sign (표준 발음법 28항): only with a pause", () => {
    expect(pick(koreanCandidates(say("바람 소리가 마음 속에 사람 수가")), "ko.s-ss")).toEqual(["소리가:s?", "속에:s?", "사람:s", "수가:s?"]);
    expect(pick(koreanCandidates(say("소리가 난다")), "ko.s-ss")).toEqual(["소리가:s"]); // nothing before it
    expect(pick(koreanCandidates(say("나무 수도가 속도가")), "ko.s-ss")).toEqual(["수도가:s", "속도가:s"]); // other words
  });

  test("the option changes one sound and nothing else", () => {
    const swaps = (word: string, contrast: string) => koreanCandidates(say(word)).filter((c) => c.contrast === contrast).flatMap((c) => c.swaps.map((x) => `${x.category} ${x.word}`));
    expect(swaps("소리가", "ko.s-ss")).toEqual(["ss 쏘리가"]);
    expect(swaps("쏘는", "ko.s-ss")).toEqual(["s 소는"]);
    expect(swaps("값이", "ko.laryngeal")).toEqual(["tense 깞이", "aspirated 캆이"]);
    expect(swaps("얼굴", "ko.eo-o")).toEqual(["o 올굴"]);
  });

  test("the recogniser's word must be on the same side, in the first syllable", () => {
    expect(koreanHeardSide("ko.laryngeal", "딸이", "딸이")).toBe(true);
    expect(koreanHeardSide("ko.laryngeal", "딸이", "달이")).toBe(false);
    expect(koreanHeardSide("ko.laryngeal", "딸이", "")).toBe(false);
    expect(koreanHeardSide("ko.eo-o", "거리", "고리")).toBe(false);
  });
});

const zhWords = new Map<string, Syllable[]>(
  Object.entries({ 可以: "ke3 yi3", 市场: "shi4 chang3", 中国: "zhong1 guo2", 国家: "guo2 jia1", 一个: "yi1 ge4", 买卖: "mai3 mai4", 埋怨: "mai2 yuan4", 没有: "mei2 you3", 睡觉: "shui4 jiao4", 妈妈: "ma1 ma5", 四季: "si4 ji4", 事迹: "shi4 ji4" }).map(([w, p]) => [w, p.split(" ").map((x) => parseNumbered(x)!)])
);
const zhSyllables = new Set(["si", "shi", "zhi", "zi", "zhao", "zao", "shui"]);
const zh = (line: string, over: Partial<Utterance> = {}): Utterance => {
  const units = line.split(" ").map((x) => ({ text: x.replace(/[a-z0-9]+$/, ""), pinyin: x.replace(/^\p{Script=Han}+/u, "") }));
  return say(units.map((x) => x.text).join(""), { units, accent: "north", ...over });
};

describe("Mandarin: the tone that is said", () => {
  test("numbered pinyin; erhua and neutral tones", () => {
    expect(parseNumbered("zhong1")).toEqual({ base: "zhong", tone: 1 });
    expect(parseNumbered("de5")!.tone).toBe(0);
    expect(parseNumbered("er2")).toEqual({ base: "er", tone: 2 });
    expect(parseNumbered("dianr3")).toBeNull();
  });

  test("a word with a tone changed by sandhi (可以 ke2 yi3, 一个 yi2 ge4) is not used", () => {
    const found = mandarinCandidates(zh("可ke2 以yi3 买mai3 卖mai4"), zhWords, zhSyllables).filter((c) => c.contrast === "zh.tone-2-3");
    expect(found.map((c) => `${c.word}@${c.at}:${c.category}`)).toEqual(["买卖@0:tone3"]);
    expect(mandarinCandidates(zh("一yi2 个ge4"), zhWords, zhSyllables)).toEqual([]);
  });

  test("a third tone at the end of a word is dropped before a third tone, kept before another tone", () => {
    const targets = (line: string) => mandarinCandidates(zh(line), zhWords, zhSyllables).filter((c) => c.contrast === "zh.tone-2-3" && c.word === "市场").length;
    expect(targets("市shi4 场chang3 买mai3")).toBe(0);
    expect(targets("市shi4 场chang3 大da4")).toBe(1);
  });

  test("a neutral tone is never the target", () => {
    expect(mandarinCandidates(zh("妈ma1 妈ma5"), zhWords, zhSyllables).map((c) => c.at)).toEqual([0]);
  });

  test("words that overlap at their edges are dropped (中国家: neither 中国 nor 国家)", () => {
    expect(wordsIn([..."发展中国家"].map((text) => ({ text })), zhWords)).toEqual([]);
    expect(wordsIn([..."在中国"].map((text) => ({ text })), zhWords)).toEqual([{ from: 1, to: 3, word: "中国" }]);
  });

  test("zh ch sh / z c s: only from a speaker labelled north, only when the other syllable exists", () => {
    const of = (line: string, accent = "north") => mandarinCandidates(zh(line, { accent }), zhWords, zhSyllables).filter((c) => c.contrast === "zh.retroflex-dental").map((c) => [c.category, ...c.swaps.map((x) => x.word)]);
    expect(of("四si4 季ji4")).toEqual([["dental", "shi4 ji4"]]);
    expect(of("四si4 季ji4", "south")).toEqual([]);
    expect(of("睡shui4 觉jiao4")).toEqual([]); // there is no "sui" among the syllables of this test
  });

  test("the option is the same pinyin with one thing changed; a word when the course has one", () => {
    const rules: PartnerRules = { realWord: (x) => (x.word === "shi4 ji4" ? "事迹" : null), absent: () => true, unfit: () => false, pinyin: true };
    const of = (line: string) => withPartners(mandarinCandidates(zh(line), zhWords, zhSyllables), rules).map((c) => [c.contrast, c.foil]);
    expect(of("四si4 季ji4")).toContainEqual(["zh.retroflex-dental", { word: "事迹", said: "shi4 ji4", category: "retroflex", real: true }]);
    expect(of("买mai3 卖mai4")).toContainEqual(["zh.tone-2-3", { word: "mai2 mai4", said: "mai2 mai4", category: "tone2", real: false }]);
  });

  test("2 → 3 beside a third tone is no option: mei3 you3 is said mei2 you3", () => {
    expect(mandarinCandidates(zh("没mei2 有you3"), zhWords, zhSyllables).filter((c) => c.category === "tone2")).toEqual([]);
  });

  test("syllables the corpus has; slips do not count", () => {
    expect([...syllablesOf([[...Array(20).fill({ pinyin: "si4" }), { pinyin: "sua1" }]])]).toEqual(["si"]);
  });

  test("the recogniser check goes by sound: a homophone passes, another tone in the target syllable does not", () => {
    const readings = collectReadings([[{ text: "试", pinyin: "shi4" }, { text: "记", pinyin: "ji4" }, { text: "时", pinyin: "shi2" }, { text: "了", pinyin: "le5" }]], zhWords);
    const target = { said: "shi4 ji4", at: 0 };
    expect(mandarinHeard(target, "试记", readings)).toBe(true);
    expect(mandarinHeard(target, "时记", readings)).toBe(false);
    expect(mandarinHeard(target, "试", readings)).toBe(false);
    expect(mandarinHeard(target, "试记了", readings)).toBe(false);
    // One slip among many labels is not a reading.
    const slip = collectReadings([[...Array(9).fill({ text: "己", pinyin: "ji3" }), { text: "己", pinyin: "ji1" }]], new Map());
    expect([...slip.get("己")!]).toEqual(["ji3"]);
  });
});

describe("English: a small lookup, no guess from the spelling", () => {
  test("pairs, and a final t or d only where nothing changes it", () => {
    expect(englishCandidates(say("THE SHEEP SLEPT")).map((c) => [c.word, c.category])).toEqual([["sheep", "ee"]]);
    expect(englishCandidates(say("a bad idea")).map((c) => c.contrast)).toEqual(["en.ae-e"]); // flapped: not for the final contrast
    const final = (text: string) => englishCandidates(say(text)).filter((c) => c.contrast === "en.final-voicing").map((c) => c.word);
    expect(final("a bad man")).toEqual(["bad"]);
    for (const text of ["a bad dream", "a bad tree", "bad that", "send them", "a cold night", "built many"]) expect(final(text), text).toEqual([]);
    expect(final("i will send")).toEqual(["send"]);
  });
  test("the option is the other word of the pair, whether the corpus has it or not; marry / merry is not a pair for everyone", () => {
    expect(englishCandidates(say("ride past")).flatMap((c) => c.swaps.map((x) => x.word))).toEqual(["right", "write"]);
    expect(englishCandidates(say("marry"))).toEqual([]);
  });
  test("heard", () => {
    expect(englishHeard("ship", "Ship.")).toBe(true);
    expect(englishHeard("ship", "Sheep.")).toBe(false);
    expect(englishHeard("write", "Right.")).toBe(true);
    expect(englishHeard("ten", "10")).toBe(true);
    expect(englishHeard("tan", "10")).toBe(false);
  });
});

/** `n` speakers of each sex who say `words` words on each side. */
function voices(n: number, words: number, sides: readonly string[] = ["s", "ss"]): Paired[] {
  const out: Paired[] = [];
  for (const sex of ["f", "m"] as Sex[]) {
    for (let s = 0; s < n; s++) {
      for (const category of sides) {
        for (let w = 0; w < words; w++) {
          const word = `${category}${w}`;
          out.push({ id: `${sex}${s}${word}`, contrast: "ko.s-ss", category, utterance: `${sex}${s}${w}`, speaker: `${sex}${s}`, sex, word, from: 0, to: 1, at: 0, swaps: [], needsPause: false, foil: { word: "y", category: "other", real: false } });
        }
      }
    }
  }
  return out;
}

describe("speakers, held-out part, gate", () => {
  const opts = { women: 4, men: 4, perCell: 4, perWord: 4, level: true };

  test("as many women as men, both sides from every speaker, many words, and the same choice every time", () => {
    const pool = voices(9, 20);
    const chosen = balance(pool, opts);
    const t = tally("ko.s-ss", chosen);
    expect([t.speakers, t.women, t.men, t.clips]).toEqual([8, 4, 4, 64]);
    expect(t.items).toBeGreaterThanOrEqual(24);
    for (const s of new Set(chosen.map((c) => c.speaker))) expect(new Set(chosen.filter((c) => c.speaker === s).map((c) => c.category)).size).toBe(2);
    expect(balance([...pool].reverse(), opts).map((c) => c.id).sort()).toEqual(chosen.map((c) => c.id).sort());
    expect(gateProblems(t, chosen)).toEqual([]);
  });

  test("a speaker who says one side only is not used, and a rich side is cut to the poor one", () => {
    const women = voices(1, 8, ["s"]).filter((c) => c.sex === "f");
    const pool = [...women, ...voices(1, 1, ["ss"]).filter((c) => c.sex === "f"), ...voices(1, 8, ["s"]).filter((c) => c.sex === "m")];
    const chosen = balance(pool, opts);
    expect(chosen.some((c) => c.sex === "m")).toBe(false);
    expect([chosen.filter((c) => c.category === "s").length, chosen.filter((c) => c.category === "ss").length]).toEqual([2, 1]);
  });

  test("held out: one woman, one man, a fifth of the words of each side; training keeps the rest", () => {
    const chosen = balance(voices(5, 20), opts);
    const held = holdOut(chosen);
    expect(held.speakers.map((s) => s[0]).sort()).toEqual(["f", "m"]);
    for (const k of ["s", "ss"]) {
      const words = new Set(chosen.filter((c) => c.category === k).map((c) => c.word));
      expect(held.words.filter((w) => words.has(w)).length).toBe(Math.ceil(words.size * 0.2));
    }
    expect(holdOut(chosen)).toEqual(held);
    expect(holdOut(voices(1, 1))).toEqual({ speakers: [], words: [] }); // nothing to spare
  });

  test("the gate names what is missing", () => {
    const few = voices(2, 3);
    expect(gateProblems(tally("ko.s-ss", few), few)).toEqual(["6 items, 24 needed", "4 speakers, 6 needed", '3 items of "s", 6 needed', '3 items of "ss", 6 needed']);
  });

  test("one rich side does not carry a contrast: every category needs 6 items and 2 speakers", () => {
    const lopsided = [...voices(4, 30, ["s"]), ...voices(4, 5, ["ss"])];
    expect(gateProblems(tally("ko.s-ss", lopsided), lopsided)).toEqual(['5 items of "ss", 6 needed']);
    const oneVoice = [...voices(4, 30, ["s"]), ...voices(1, 6, ["ss"]).filter((c) => c.sex === "f")];
    expect(gateProblems(tally("ko.s-ss", oneVoice), oneVoice)).toEqual(['1 speakers of "ss", 2 needed']);
  });

  test("speakers who may be minors come last", () => {
    const chosen = balance(voices(5, 8), { ...opts, last: new Set(["f0", "f1", "m2"]) });
    expect(chosen.some((c) => c.speaker === "m2")).toBe(false);
    expect(new Set(chosen.filter((c) => c.sex === "f").map((c) => c.speaker)).size).toBe(4); // three adults, then one of the two
  });
});

describe("the wrong option", () => {
  const corpus = ["나무 사이 달이", "딸이 온다"];
  const spoken = new Set(corpus.flatMap((x) => x.split(" ")));
  const rules = (u: Utterance): PartnerRules => ({ realWord: (x) => (spoken.has(x.word) ? x.word : null), absent: (_c, o) => optionAbsent(u, o, "characters"), unfit: unfitSpelling, pinyin: false });
  const options = (text: string) => withPartners(koreanCandidates(say(text)), rules(say(text))).map((c) => [c.word, c.foil.word, c.foil.real]);

  test("a word of the corpus if there is one, else the spelling with one sound changed", () => {
    expect(options("달이")).toEqual([["달이", "딸이", true]]);
    expect(options("소리가")).toContainEqual(["소리가", "쏘리가", false]);
  });

  test("never one that can be read anywhere in the sentence, across word borders too (씨는 in 장씨는)", () => {
    expect(optionAbsent(say("장씨는 마을에서"), { word: "씨는" }, "characters")).toBe(false);
    expect(optionAbsent(say("장씨 는 마을"), { word: "씨는" }, "characters")).toBe(false);
    expect(optionAbsent(say("나무는 마을에서"), { word: "씨는" }, "characters")).toBe(true);
    expect(options("시는 장씨는").filter(([w]) => w === "시는")).toEqual([]); // its only option is 씨는
    expect(optionAbsent(zh("四si4 季ji4"), { word: "x", said: "si4 ji4" }, "characters")).toBe(false);
    expect(optionAbsent(say("THE SHIP"), { word: "ship" }, "words")).toBe(false);
  });

  test("vulgar spellings are neither a target nor an option", () => {
    expect(unfitSpelling("시발")).toBe(true);
    expect(unfitSpelling("시간이")).toBe(false);
    expect(options("조지").some(([, o]) => o === "좆")).toBe(false);
  });
});

describe("sentences a course does not play", () => {
  test("crime, violence, death, sex; whole words in English", () => {
    expect(unfitSentence("ko", say("그 남자는 살인 혐의를 받았다"))).toBe("topic");
    expect(unfitSentence("ko", say("비가 오는 아침이다"))).toBeNull();
    expect(unfitSentence("zh", say("他被绑架了"))).toBe("topic");
    expect(unfitSentence("en", say("THE SHOT WAS HEARD"))).toBe("topic");
    expect(unfitSentence("en", say("A WARM DAY"))).toBeNull(); // not "war"
  });

  test("politicians and presenters are found by the title behind the name; no name is a target", () => {
    const names = koreanNames(["홍길동 앵커 나오세요", "성춘향 선수가 왔다", "변씨의 집", "정부 대표가 왔다"]);
    expect([...names.public]).toEqual(["홍길동"]);
    expect(names.people.has("정부")).toBe(false);
    expect(unfitSentence("ko", say("홍길동은 웃었다"), names)).toBe("public figure");
    expect(unfitSentence("ko", say("홍 의원은 웃었다"), names)).toBe("public figure");
    expect(unfitSentence("ko", say("성춘향은 웃었다"), names)).toBeNull();
    expect([isKoreanName("성춘향은", null, names), isKoreanName("변씨의", null, names), isKoreanName("정", "과장은", names), isKoreanName("정부는", null, names)]).toEqual([true, true, true, false]);
    // A full name without a title, by its shape.
    expect([isKoreanName("임꺽정", null, names), isKoreanName("박문수는", null, names), isKoreanName("소리가", null, names), isKoreanName("고속도로", null, names)]).toEqual([false, true, false, false]);
  });
});

describe("the stop rule", () => {
  const r = (passed: number, attempted: number) => ({ passed, attempted });
  test("words while at least half pass; then whole utterances; then synthetic voices", () => {
    expect(stopRule(r(50, 100), null).use).toBe("words");
    expect(stopRule(r(49, 100), null).use).toBe("undecided");
    expect(stopRule(r(49, 100), r(60, 100)).use).toBe("utterances");
    expect(stopRule(r(49, 100), r(49, 100)).use).toBe("synthetic");
    expect(stopRule(r(10, 100), r(0, 0)).use).toBe("synthetic");
    expect(stopRule(r(0, 0), null).use).toBe("undecided"); // nothing measured is no result
  });
  test("go: three contrasts in ko, two in zh, no number for the others", () => {
    expect([goDecision("ko", 3), goDecision("ko", 2), goDecision("zh", 2), goDecision("en", 4)]).toEqual([true, false, true, null]);
  });
});

describe("times and cuts", () => {
  const words = [{ text: "나무", start: 0.1, end: 0.5 }, { text: "살이", start: 0.6, end: 1.0 }, { text: "있다.", start: 1.1, end: 1.5 }];
  const text = unitsOf("나무 살이 있다", "characters");

  test("the span of a word; a word that is joined to its neighbour or not heard has none", () => {
    expect(spanTimes(text, words, 2, 4, "characters")).toEqual({ start: 0.6, end: 1.0, previousEnd: 0.5, nextStart: 1.1 });
    expect(spanTimes(text, [{ text: "나무살이", start: 0, end: 1 }, words[2]!], 2, 4, "characters")).toEqual({ problem: "the recogniser joined the word to its neighbour" });
    expect(spanTimes(text, [words[0]!, { ...words[1]!, text: "쌀이" }, words[2]!], 2, 4, "characters")).toEqual({ problem: "the recogniser did not hear the word in the sentence" });
  });

  test("the asked syllable in a clip: measured word, equal syllables, never outside the clip", () => {
    const window = { start: 0.3, end: 3.3 };
    const mid = syllablePlace({ start: 1.24, end: 1.84 }, { at: 0, of: 3 }, window);
    expect(mid).toEqual({ from: 1, to: 1.2 });
    expect(syllablePlace({ start: 1.24, end: 2.44 }, { at: 1, of: 3 }, window)).toEqual({ from: 1.4, to: 1.8 });
    // Timed from 0.0: starts at the first sound, not at the silence before it.
    expect(syllablePlace({ start: 0, end: 0.94 }, { at: 0, of: 2 }, window)).toEqual({ from: 0.15, to: 0.425 });
    expect(syllablePlace({ start: 3.2, end: 3.6 }, { at: 0, of: 1 }, window).to).toBeLessThanOrEqual(3);
  });

  test("alignment survives an extra word", () => {
    expect(alignUnits([..."abcd"], [..."abxcd"])).toEqual([0, 1, 3, 4]);
    expect(spanHeard([..."abcd"], [..."abxcd"], 2, 4)).toBe(true);
    expect(spanHeard([..."abcd"], [..."abxcd"], 1, 3)).toBe(false);
  });

  // The recogniser's times are 0.06 s early (CUT.shiftSec). 10 ms frames: silence, a word, silence, a word that touches the next one at a dip.
  const db = [...Array(30).fill(-80), ...Array(40).fill(-20), ...Array(30).fill(-80), ...Array(30).fill(-22), ...Array(3).fill(-45), ...Array(30).fill(-20), ...Array(20).fill(-80)];

  test("an edge in a pause keeps a margin; an edge between two words goes to the dip", () => {
    const first = cutWindow({ start: 0.27, end: 0.66 }, levelsOf(db));
    if ("problem" in first) throw new Error(first.problem);
    expect(first.start).toBeCloseTo(0.23, 1);
    expect(first.end).toBeCloseTo(0.77, 1);
    expect(first.pauseBeforeSec).toBeGreaterThanOrEqual(0.2);
    const second = cutWindow({ start: 0.94, end: 1.22 }, levelsOf(db));
    if ("problem" in second) throw new Error(second.problem);
    expect(second.end).toBeCloseTo(1.31, 1);
    expect(second.pauseAfterSec).toBeLessThan(0.2);
  });

  test("a first word timed from 0.0 starts at its onset, not at a click or a breath before it", () => {
    const click = [...Array(5).fill(-45), ...Array(60).fill(-70), ...Array(40).fill(-20), ...Array(40).fill(-85), ...Array(30).fill(-20)];
    const w = cutWindow({ start: 0, end: 1.0 }, levelsOf(click));
    if ("problem" in w) throw new Error(w.problem);
    expect(w.start).toBeGreaterThanOrEqual(0.5);
    expect(w.start).toBeLessThan(0.65);
  });

  test("a whole sentence loses the silence around it", () => {
    const w = speechWindow(levelsOf([...Array(80).fill(-80), ...Array(100).fill(-20), ...Array(90).fill(-80)]))!;
    expect(w.start).toBeCloseTo(0.65, 2);
    expect(w.end).toBeCloseTo(2.0, 2);
    expect(speechWindow(levelsOf([...Array(20).fill(-20), -80, -80].flatMap((x) => [x, -80])))).toBeNull();
  });

  test("an edge inside a sound is refused", () => {
    expect(cutWindow({ start: 1.39, end: 1.64 }, levelsOf(db))).toEqual({ problem: "the start cuts through a sound" });
  });

  test("frame levels", () => {
    const l = frameLevels(Float32Array.from({ length: 1600 }, (_, i) => (i < 800 ? 0 : 0.5)), 16000);
    expect(l.length).toBe(10);
    expect(l[0]!).toBeLessThan(-90);
    expect(l[9]!).toBeCloseTo(-6.02, 1);
  });
});

describe("corpora: licences, pins, privacy", () => {
  test("every candidate carries an allowlisted licence and quotes its source page", () => {
    for (const c of CORPORA) {
      expect(ALLOWED_LICENSES, c.id).toContain(c.licence);
      expect(c.pageQuote, c.id).toMatch(/^License: /);
      expect(c.page, c.id).toMatch(/^https:\/\/www\.openslr\.org\/\d+\/$/);
      for (const a of c.archives) expect(archiveUrls(a).every((u) => u.startsWith("https://")), a.name).toBe(true);
    }
    expect(CORPORA.some((c) => c.lang === "ja" || /common ?voice/i.test(c.name))).toBe(false);
  });

  test("a settled licence says what was read; AISHELL-3 is not settled", () => {
    for (const c of CORPORA) expect(c.licenceSource.length, c.id).toBeGreaterThan(20);
    expect(CORPORA.filter((c) => c.licenceSettled).map((c) => c.id)).toEqual(["zeroth-korean", "librispeech-clean"]);
    expect(createHash("sha256").update(readFileSync(join(import.meta.dir, "../lib/ear/LICENSE-2.0.txt"))).digest("hex")).toBe("cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30");
  });

  test("a committed pin is a full hash and says where it was computed", () => {
    for (const a of CORPORA.flatMap((c) => c.archives)) {
      if (a.pin === null) continue;
      expect(a.pin.sha256, a.name).toMatch(/^[0-9a-f]{64}$/);
      expect(a.pin.bytes, a.name).toBeGreaterThan(1_000_000);
      expect(a.pin.from.length, a.name).toBeGreaterThan(10);
    }
  });

  const corpus = (over: Partial<Corpus>): Corpus => ({ ...CORPORA[0]!, archives: [{ name: "a.tgz", url: "https://x/a.tgz", pin: null }], ...over });
  const pin = { bytes: 5, sha256: "a".repeat(64), lastModified: "", from: "probe run 1" };

  test("extract refuses without a pin, with a broken pin, and for a corpus without a reader; probe does not", () => {
    const run = (mode: string, c: Corpus) => resolveRun({ lang: "ko", mode, corpus: "" }, [c]);
    const archive = (p: typeof pin | null) => ({ archives: [{ name: "a", url: "https://x", pin: p }] });
    expect(run("probe", corpus({}))).toHaveProperty("corpus");
    expect(JSON.stringify(run("extract", corpus({})))).toContain("has no pin");
    expect(JSON.stringify(run("extract", corpus(archive({ ...pin, sha256: "TODO" }))))).toContain("64 hex");
    expect(JSON.stringify(run("extract", corpus({ reader: null, ...archive(pin) })))).toContain("only be probed");
    expect(run("extract", corpus(archive(pin)))).toHaveProperty("corpus");
    expect(JSON.stringify(run("extract", corpus({ licenceSettled: false, ...archive(pin) })))).toContain("licence is not settled");
    expect(JSON.stringify(resolveRun({ lang: "zh", mode: "extract", corpus: "" }))).toContain("only probe is allowed");
    expect(resolveRun({ lang: "zh", mode: "probe", corpus: "" })).toHaveProperty("corpus");
    // The course files are read after the download, so they are looked for before it.
    expect(JSON.stringify(resolveRun({ lang: "ko", mode: "extract", corpus: "" }, [corpus(archive(pin))], () => false))).toContain("lexemes.json is missing");
    expect(resolveRun({ lang: "ja", mode: "probe", corpus: "" })).toHaveProperty("problems");
    expect(resolveRun({ lang: "ko", mode: "probe", corpus: "aishell-3" })).toHaveProperty("problems");
  });

  test("Zeroth: the name in AUDIO_INFO and the speaker id never reach a sentence", () => {
    const out = readCorpus("zeroth", [
      { archive: "z", member: "AUDIO_INFO", text: "SPEAKERID|NAME|SEX|SCRIPTID|DATASET\n901|InventedName|f|003|train_data_01\n902|OtherName|m|003|train_data_01\n" },
      { archive: "z", member: "train_data_01/003/901/901_003.trans.txt", text: "901_003_0001 나무가 있다\n" },
      { archive: "z", member: "train_data_01/003/902/902_003.trans.txt", text: "902_003_0001 나무가 있다\n903_003_0001 모르는 사람\n" },
    ]);
    expect(out.map((u) => u.text)).toEqual(["나무가 있다", "나무가 있다"]); // 903 is in no speaker list: dropped
    expect(out.map((u) => u.speaker).sort()).toEqual(["v001", "v002"]);
    expect(out.map((u) => u.sex).sort()).toEqual(["f", "m"]);
    expect(out[0]!.member).toMatch(/^train_data_01\/003\/90[12]\/90[12]_003_0001\.flac$/);
    expect(JSON.stringify(out.map((u) => ({ ...u, member: "" })))).not.toMatch(/Name|90[12]/);
  });

  test("AISHELL-3: hanzi with the pinyin as said, accent kept, under 14 left out, 14 to 25 marked", () => {
    const out = readCorpus("aishell3", [
      { archive: "a", member: "spk-info.txt", text: "# voice-file name; age group; gender; accent\nSSB9001\tB\tfemale\tnorth\nSSB9002\tA\tmale\tnorth\nSSB9003\tC\tmale\tnorth\n" },
      { archive: "a", member: "train/content.txt", text: "SSB90010001.wav\t可 ke2 以 yi3\nSSB90020001.wav\t可 ke2 以 yi3\nSSB90030001.wav\t可 ke2 以 yi3\n" },
    ]);
    expect(out.map((u) => [u.sex, u.mayBeMinor ?? false]).sort()).toEqual([["f", true], ["m", false]]);
    expect(out.find((u) => u.sex === "f")).toMatchObject({ accent: "north", text: "可以", units: [{ text: "可", pinyin: "ke2" }, { text: "以", pinyin: "yi3" }], member: "train/wav/SSB9001/SSB90010001.wav" });
  });

  test("LibriSpeech: sex from SPEAKERS.TXT, the reader's name dropped", () => {
    const out = readCorpus("librispeech", [
      { archive: "l", member: "LibriSpeech/SPEAKERS.TXT", text: ";ID |SEX| SUBSET |MINUTES| NAME\n9001 | F | dev-clean | 8.1 | Invented Reader\n" },
      { archive: "l", member: "LibriSpeech/dev-clean/9001/11/9001-11.trans.txt", text: "9001-11-0000 A SHEEP\n" },
    ]);
    expect(out).toEqual([{ id: "u000001", speaker: "v001", sex: "f", text: "A SHEEP", archive: "l", member: "LibriSpeech/dev-clean/9001/11/9001-11-0000.flac" }]);
  });

  test("the probe shows licence files and shapes, never a speaker list or an id", () => {
    expect(["a/README", "ReadMe.txt", "LICENSE.TXT", "COPYING"].every(isLicenceFile)).toBe(true);
    expect(["AUDIO_INFO", "LibriSpeech/SPEAKERS.TXT", "spk-info.txt"].some(isLicenceFile)).toBe(false);
    expect(memberShapes(["x/901/901_1.flac", "x/902/902_7.flac", "README"])).toEqual([{ shape: "x/#/#_#.flac", count: 2 }, { shape: "README", count: 1 }]);
    expect(licenceLines(pageText("<p>License: CC BY 4.0</p>\n<script>var license</script>\n<p>Other</p>"))).toEqual(["License: CC BY 4.0"]);
    expect(publishedMd5(`${"a".repeat(32)}  dev.tar.gz\n${"b".repeat(32)}  test.tar.gz\n`, "test.tar.gz")).toBe("b".repeat(32));
  });
});

describe("Korean coverage", () => {
  const measure = koreanCoverage({ surfaces: ["나무", "사람", "있다"], verbLemmas: ["있다"], forms: ["있어요"] });
  test("strict counts words made only of course forms and particles; upper also accepts any ending", () => {
    expect(measure("나무가 있어요")).toMatchObject({ byToken: 1, strict: 1, upper: 1 });
    expect(measure("나무가 있겠다")).toMatchObject({ strict: 0.5, upper: 1 });
    expect(measure("정부가 발표했다")).toMatchObject({ strict: 0, upper: 0 });
  });
  test("summary", () => {
    const s = summariseCoverage([measure("나무가 있어요"), measure("정부가 발표했다")]);
    expect([s.sentences, s.atLeast.strict["0.95"], s.best.upper]).toEqual([2, 1, 1]);
  });
});

describe("the workflow", () => {
  type Step = { name?: string; run?: string; uses?: string; if?: string; with?: Record<string, string> };
  const wf = Bun.YAML.parse(readFileSync(join(import.meta.dir, "../../.github/workflows/human-speech-source.yml"), "utf8")) as {
    on: { workflow_dispatch: { inputs: Record<string, { options?: string[] }> } };
    permissions: Record<string, string>;
    jobs: Record<string, { steps: Step[] }>;
  };
  const steps = Object.values(wf.jobs).flatMap((j) => j.steps);

  test("dispatch only, cannot write to the repository, offers exactly the languages there is a corpus for", () => {
    expect(Object.keys(wf.on)).toEqual(["workflow_dispatch"]);
    expect(wf.permissions).toEqual({ contents: "read" });
    expect(wf.on.workflow_dispatch.inputs.language!.options!.slice().sort()).toEqual([...new Set(CORPORA.map((c) => c.lang))].sort());
  });

  test("the pin is checked before the first download, and the file before anything is extracted", () => {
    const at = (needle: string) => steps.findIndex((s) => (s.run ?? "").includes(needle));
    expect(at("ear-source.ts resolve")).toBeGreaterThan(0);
    expect(at("ear-source.ts resolve")).toBeLessThan(at("scripts/ci/ear-download.sh"));
    expect(at("scripts/ci/ear-download.sh")).toBeLessThan(at("ear-source.ts verify"));
    expect(at("ear-source.ts verify")).toBeLessThan(at("ear-source.ts index"));
  });

  test("the archives go through fetch-large.sh", () => {
    const sh = readFileSync(join(import.meta.dir, "../ci/ear-download.sh"), "utf8");
    expect(sh).toContain('bash "$here/fetch-large.sh"');
    expect(sh).not.toMatch(/^[^#]*\b(curl|wget|fetch\.sh)\b/m);
  });

  test("the recordings, the index and the speaker lists are never uploaded", () => {
    const uploads = steps.filter((s) => (s.uses ?? "").startsWith("actions/upload-artifact")).map((s) => s.with!.path!);
    expect(uploads).toEqual(["${{ env.OUT }}", "${{ env.OUT }}"]);
  });
});

/**
 * A server that closes every connection after `step` bytes, as a mirror did during the development of this pipeline.
 * Plain sockets: node:http in Bun 1.3 frames the body in chunks although a content-length is set, and those bytes would
 * land in the file.
 */
function dropping(data: Buffer, step: number) {
  const starts: number[] = [];
  const server = createServer((socket) => {
    socket.on("error", () => {});
    socket.once("data", (request) => {
      const head = request.toString("latin1");
      const range = /^range: bytes=(\d+)-/im.exec(head);
      const from = Number(range?.[1] ?? 0);
      if (!head.startsWith("HEAD")) starts.push(from);
      if (from >= data.length) return void socket.end("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
      const status = range ? `206 Partial Content\r\nContent-Range: bytes ${from}-${data.length - 1}/${data.length}` : "200 OK";
      socket.write(`HTTP/1.1 ${status}\r\nContent-Length: ${data.length - from}\r\nConnection: close\r\n\r\n`);
      if (head.startsWith("HEAD")) return void socket.end();
      socket.end(data.subarray(from, from + step));
    });
  });
  return new Promise<{ url: string; starts: number[]; close: () => void }>((ok) =>
    server.listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/f`, starts, close: () => server.close() }))
  );
}

describe.skipIf(process.platform === "win32")("fetch-large.sh", () => {
  const data = Buffer.from(Array.from({ length: 1_000_000 }, (_, i) => (i * 31 + (i >> 8)) & 255));
  const script = join(import.meta.dir, "../ci/fetch-large.sh");
  const run = async (args: string[]) => {
    const p = Bun.spawn(["bash", script, ...args], { stdout: "pipe", stderr: "ignore", env: { ...process.env, FETCH_PAUSE: "0", NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1" } });
    const out = await new Response(p.stdout).text();
    return { code: await p.exited, out };
  };
  const inDir = async (work: (dir: string) => Promise<void>) => {
    const dir = mkdtempSync(join(tmpdir(), "fetch-large-"));
    try {
      await work(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  test("goes on after every dropped connection from the last byte it has", () => inDir(async (dir) => {
    const s = await dropping(data, 300_000);
    const r = await run(["30", join(dir, "a.bin"), s.url]);
    s.close();
    expect(r.code).toBe(0);
    expect(readFileSync(join(dir, "a.bin")).equals(data)).toBe(true);
    expect(s.starts).toEqual([0, 300_000, 600_000, 900_000]);
    expect(existsSync(join(dir, "a.bin.part"))).toBe(false);
  }));

  test("a complete .part is accepted, one that is too long is thrown away", () => inDir(async (dir) => {
    const s = await dropping(data, data.length);
    writeFileSync(join(dir, "a.bin.part"), data);
    expect((await run(["30", join(dir, "a.bin"), s.url])).code).toBe(0);
    writeFileSync(join(dir, "b.bin.part"), Buffer.concat([data, data]));
    expect((await run(["30", join(dir, "b.bin"), s.url])).code).toBe(0);
    s.close();
    expect(readFileSync(join(dir, "b.bin")).equals(data)).toBe(true);
  }));

  test("a dead server makes way for the next one; when all are dead it stops and says so", () => inDir(async (dir) => {
    const s = await dropping(data, 600_000);
    expect((await run(["30", join(dir, "a.bin"), "http://127.0.0.1:1/f", s.url])).code).toBe(0);
    s.close();
    const r = await run(["30", join(dir, "b.bin"), "http://127.0.0.1:1/f"]);
    expect(r.code).toBe(3);
    expect(r.out).toContain("brought nothing");
  }));
});

test("every contrast belongs to a language with a corpus reader", () => {
  for (const c of CONTRASTS) expect(CORPORA.some((k) => k.lang === c.lang && k.reader !== null), c.id).toBe(true);
});
