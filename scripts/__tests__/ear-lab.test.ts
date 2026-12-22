import { describe, expect, test } from "bun:test";

import { probeTrials } from "../../src/lib/ear/checks";
import {
  clipErrors, compileEar, contrastErrors, differsOnlyIn, earLanguages, loadClips, loadContrasts, markedPinyin, pinyinSyllables, placeOf, toContrast,
  type EarClipDoc, type EarClips, type EarContrasts,
} from "../lib/ear-lab";
import { earPlan, judgedClips, loadEarVoices } from "../lib/ear-synth";
import { CONTRASTS } from "../lib/ear/types";

const side = (category: string, word: string, reading?: string) => ({ category, word, ...(reading ? { reading } : {}) });
const all = () => true;

describe("the other option differs in the contrast and in nothing else", () => {
  test("Korean", () => {
    expect(differsOnlyIn("ko.laryngeal", side("plain", "방은"), side("tense", "빵은"))).toBe(true);
    expect(differsOnlyIn("ko.laryngeal", side("plain", "방은"), side("aspirated", "빵은"))).toBe(false);
    expect(differsOnlyIn("ko.laryngeal", side("plain", "방은"), side("tense", "땅은"))).toBe(false);
    expect(differsOnlyIn("ko.laryngeal", side("plain", "방은"), side("tense", "빵이"))).toBe(false);
    expect(differsOnlyIn("ko.s-ss", side("s", "사다"), side("ss", "싸다"))).toBe(true);
    expect(differsOnlyIn("ko.eo-o", side("eo", "거기"), side("o", "고기"))).toBe(true);
    expect(differsOnlyIn("ko.eo-o", side("o", "거기"), side("eo", "고기"))).toBe(false);
    expect(differsOnlyIn("ko.eo-o", side("eo", "거기"), side("o", "교기"))).toBe(false);
  });

  test("Mandarin", () => {
    expect(differsOnlyIn("zh.tone-2-3", side("tone2", "白", "bái"), side("tone3", "百", "bǎi"))).toBe(true);
    expect(differsOnlyIn("zh.tone-2-3", side("tone2", "白", "bái"), side("tone3", "买", "mǎi"))).toBe(false);
    expect(differsOnlyIn("zh.tone-2-3", side("tone2", "míngbái"), side("tone3", "mǐngbái"))).toBe(false);
    expect(differsOnlyIn("zh.retroflex-dental", side("retroflex", "是", "shì"), side("dental", "四", "sì"))).toBe(true);
    expect(differsOnlyIn("zh.retroflex-dental", side("retroflex", "是", "shì"), side("dental", "死", "sǐ"))).toBe(false);
    expect(pinyinSyllables("nǚ rén")).toEqual([{ base: "nü", tone: 3 }, { base: "ren", tone: 2 }]);
    expect(markedPinyin("nv3 hai2 liu4 gui4 dou1 men5")).toBe("nǚ hái liù guì dōu men");
  });

  test("Japanese", () => {
    expect(differsOnlyIn("ja.long-vowel", side("short", "ビル"), side("long", "ビール"))).toBe(true);
    expect(differsOnlyIn("ja.long-vowel", side("short", "鳥", "とり"), side("long", "通り", "とおり"))).toBe(true);
    expect(differsOnlyIn("ja.long-vowel", side("long", "ビル"), side("short", "ビール"))).toBe(false);
    expect(differsOnlyIn("ja.long-vowel", side("short", "か"), side("long", "かい"))).toBe(false);
    expect(differsOnlyIn("ja.sokuon", side("single", "音", "おと"), side("double", "夫", "おっと"))).toBe(true);
    expect(differsOnlyIn("ja.sokuon", side("single", "音", "おと"), side("double", "おとっ"))).toBe(false);
  });

  test("English goes by the reviewed table", () => {
    expect(differsOnlyIn("en.ih-ee", side("ih", "ship"), side("ee", "sheep"))).toBe(true);
    expect(differsOnlyIn("en.ih-ee", side("ee", "sheep"), side("ih", "ship"))).toBe(true);
    expect(differsOnlyIn("en.ih-ee", side("ee", "ship"), side("ih", "sheep"))).toBe(false);
    expect(differsOnlyIn("en.ih-ee", side("ih", "live"), side("ee", "leave"))).toBe(false);
  });
});

describe("what is authored", () => {
  test("every file is sound; Korean trains on people, English, Mandarin and Japanese on synthetic voices", () => {
    expect(earLanguages()).toEqual(["en", "ja", "ko", "zh"]);
    for (const lang of earLanguages()) {
      const doc = loadContrasts(lang);
      expect(contrastErrors(doc)).toEqual([]);
      expect(doc.source).toBe(lang === "ko" ? "human" : "synthetic");
      // The categories are those the source pipeline cuts.
      for (const spec of CONTRASTS.filter((c) => c.lang === lang)) expect(doc.contrasts.find((c) => c.id === spec.id)?.categories.map((c) => c.id)).toEqual([...spec.categories]);
      for (const c of doc.contrasts.filter((x) => x.pairs)) {
        expect(c.pairs!.length * 2).toBeGreaterThanOrEqual(24);
        expect(c.pairs!.filter((p) => p.heldOut).length / c.pairs!.length).toBeGreaterThanOrEqual(0.2);
      }
    }
  });

  test("a pair that is wrong, doubled, or held out and trained is refused", () => {
    const doc = structuredClone(loadContrasts("ja"));
    const pairs = doc.contrasts[1]!.pairs!;
    pairs.push(structuredClone(pairs[0]!), { words: [{ word: "犬", reading: "いぬ" }, { word: "猫" }], heldOut: true });
    const errors = contrastErrors(doc).join("\n");
    expect(errors).toContain(`${pairs[0]!.words[0]!.word} is in two pairs`);
    expect(errors).toContain("犬 / 猫 differ in more");
    expect(contrastErrors({ ...doc, source: "human" }).join("\n")).toContain("word pairs belong to synthetic");
    expect(contrastErrors({ ...loadContrasts("ko"), source: "synthetic" }).join("\n")).toContain("need a sign per category");
    // 山 was held out for the first and fourth tone and trained with 三.
    const zh = structuredClone(loadContrasts("zh"));
    zh.contrasts[1]!.pairs!.at(-1)!.words[0] = { word: "山", reading: "shān" };
    expect(contrastErrors(zh).join("\n")).toContain("山 is held out here and trained in zh.retroflex-dental");
  });

  test("spelled options: a word that is right and never wrong is refused", () => {
    const doc = loadContrasts("ja");
    const { clips } = judgedClips("ja", earPlan("ja", doc, loadEarVoices("ja")!, undefined), (c) => ({ durationSec: 0.7, bytes: 2000, heard: c.take.word }), ["x"]);
    expect(clipErrors(doc, clips, all)).toEqual([]);
    const at = clips.clips.findIndex((c) => !c.heldOut);
    const { word } = clips.clips[at]!;
    expect(clipErrors(doc, { ...clips, clips: clips.clips.filter((_, i) => i !== at) }, all).join("\n")).toContain(`${word} is the right answer 2 times and the wrong one 3 times`);
  });
});

/** Clips as the importer writes them: 8 speakers, whole sentences, some options that are no words. */
function koreanClips(perCategory = 10): EarClips {
  const pairs = ["사다/싸다", "살/쌀", "상/쌍", "시/씨", "소다/쏘다", "수다/쑤다", "사람/싸람", "서로/써로", "새/쌔", "속/쏙", "산/싼", "손/쏜"].slice(0, perCategory + 2);
  const voices = ["v001", "v002", "v003", "v004", "v005", "v006", "v007", "v008"];
  const clips: EarClipDoc[] = [];
  pairs.forEach((pair, i) => {
    const words = pair.split("/") as [string, string];
    voices.forEach((voice, v) => {
      const heldWord = i >= pairs.length - 2;
      const heldVoice = v >= 6;
      if (!heldVoice && !heldWord && (i + v) % 2 === 1) return;
      words.forEach((word, s) => {
        clips.push({
          key: `ko-${i}-${v}-${s}`, contrast: "ko.s-ss", category: s === 0 ? "s" : "ss", word, foil: { category: s === 0 ? "ss" : "s", word: words[1 - s]!, real: i < 6 },
          voice, sex: v % 2 === 0 ? "f" : "m", ...(heldVoice ? { heldOut: "voice" as const } : heldWord ? { heldOut: "word" as const } : {}),
          sentence: `저는 ${word} ${voice} 봅니다`, heardAt: { from: 0.5, to: 0.75 }, durationSec: 2.5, bytes: 5000,
        });
      });
    });
  });
  return { version: 1, language: "ko", source: "human", registryIds: ["test"], clips };
}

describe("clips", () => {
  const ko: EarContrasts = loadContrasts("ko");

  test("enough clips: only that contrast is offered, the buttons show letters and not the word, and the probe says what is new in it", () => {
    const clips = koreanClips();
    expect(clipErrors(ko, clips, all)).toEqual([]);
    const { offered, rows } = compileEar(ko, clips);
    expect(rows.filter((r) => r.offered).map((r) => r.id)).toEqual(["ko.s-ss"]);
    expect(rows[0]!.missing.length).toBeGreaterThan(3);
    const [contrast] = offered;
    expect(contrast!.synthetic).toBe(false);
    expect(contrast!.probe.voices).toEqual(["f", "m"]);
    const { questions, newVoice, newWord } = contrast!.probe;
    expect(questions).toBe(24);
    expect(Math.min(newVoice, newWord)).toBeGreaterThanOrEqual(8);
    for (const t of probeTrials(contrast!)) expect(t.options.map((o) => o.word).sort()).toEqual(["ㅅ", "ㅆ"]);
    expect(contrast!.clips.every((c) => c.sentence?.includes(c.word) && c.at && c.at.from > 0 && c.at.to < 1)).toBe(true);
    expect(probeTrials(contrast!).length).toBeGreaterThanOrEqual(16);
  });

  test("no clips, or too few words or voices: nothing is offered, and the report says why", () => {
    expect(compileEar(ko, null).offered).toEqual([]);
    const few = compileEar(ko, koreanClips(2));
    expect(few.offered).toEqual([]);
    expect(few.rows[1]!.missing.join()).toContain("of 24 words");
    const clips = koreanClips();
    const oneVoice = { ...clips, clips: clips.clips.filter((c) => c.heldOut === "voice" || c.voice === "v001") };
    expect(compileEar(ko, oneVoice).rows[1]!.missing.join()).toContain("1 of 4 training voices");
    const notNew = { ...clips, clips: clips.clips.filter((c) => c.heldOut !== "voice") };
    expect(compileEar(ko, notNew).rows[1]!.missing.join()).toContain("no new voice in the probe");
  });

  test("the mark is the measured syllable; a sentence without one, or with the other sound beside it, is refused", () => {
    const clips = koreanClips();
    const { offered: [contrast] } = compileEar(ko, clips);
    expect(contrast!.clips.every((c) => c.at?.from === 0.2 && c.at.to === 0.3)).toBe(true);
    const with1 = (c: Partial<EarClipDoc>) => clipErrors(ko, { ...clips, clips: [{ ...clips.clips[0]!, ...c }] }, all).join();
    expect(with1({ heardAt: undefined })).toContain("no measured place");
    expect(with1({ heardAt: { from: 1, to: 9 } })).toContain("no measured place");
    const eo = { contrast: "ko.eo-o", category: "o", foil: { category: "eo", word: "먹적지에", real: false } };
    expect(with1({ ...eo, word: "목적지에", sentence: "목적지에 갑니다" })).toContain("the other sound stands next to the asked one");
    expect(with1({ ...eo, word: "보고", foil: { ...eo.foil, word: "버고" }, sentence: "영화를 보고 갑니다" })).not.toContain("the other sound");
  });

  test("where the word stands, in syllables; twice in the sentence is nowhere", () => {
    expect(placeOf({ word: "사다", sentence: "사다리, 그리고 사다." })).toEqual({ from: 0.75, to: 1 });
    expect(placeOf({ word: "사다", sentence: "사다 그리고 사다" })).toBeNull();
    expect(placeOf({ word: "máo yī", written: "毛衣", sentence: "这件毛衣很贵" })).toEqual({ from: 0.333, to: 0.667 });
  });

  test("new in the probe is new in the whole language: voice, word and sentence", () => {
    const clips = koreanClips();
    const extra = (c: Partial<EarClipDoc>) => clipErrors(ko, { ...clips, clips: [...clips.clips, { ...clips.clips[0]!, key: "ko-extra", contrast: "ko.eo-o", category: "eo", word: "거기", foil: { category: "o", word: "고기", real: true }, sentence: "거기 v001 가요", ...c }] }, all).join("\n");
    expect(extra({})).toBe("");
    expect(extra({ voice: "v007" })).toContain("voice v007 is held out and trained");
    const held = clips.clips.find((c) => c.heldOut === "word")!;
    expect(extra({ category: "o", word: held.word, foil: { category: "eo", word: held.foil.word, real: true } })).toContain(`${held.word} is held out and trained`);
    expect(extra({ sentence: "거기 가요" })).toBe("");
    const same = { ...clips, clips: clips.clips.map((c) => (c.key === held.key || c === clips.clips[0] ? { ...c, sentence: `${held.word} ${clips.clips[0]!.word}` } : c)) };
    expect(clipErrors(ko, same, all).join()).toContain("its sentence is in the probe and in training");
  });

  test("one woman held out and no man: the probe says one woman", () => {
    const clips = koreanClips();
    const one = { ...clips, clips: clips.clips.filter((c) => c.voice !== "v008") };
    expect(toContrast(ko, "ko.s-ss", one.clips).probe.voices).toEqual(["f"]);
  });

  test("a wrong clip is an error, not a contrast that is quietly left out", () => {
    const broken = (change: (c: EarClipDoc) => void, at = 0) => {
      const clips = structuredClone(koreanClips());
      change(clips.clips[at]!);
      return clipErrors(ko, clips, all).join("\n");
    };
    expect(broken((c) => (c.foil.word = "가다"))).toContain("differ in more than the contrast");
    expect(broken((c) => (c.category = "tense"))).toContain("a category that ko.s-ss does not have");
    expect(broken((c) => (c.sentence = "저는 봅니다"))).toContain("does not contain 사다");
    expect(broken((c) => (c.contrast = "ko.none"))).toContain("unknown contrast");
    expect(broken((c) => (c.heldOut = "voice"))).toContain("voice v001 is held out and trained");
    expect(broken((c) => (c.heldOut = "word"))).toContain("사다 is held out and trained");
    expect(broken((c) => (c.sex = "m"))).toContain("as a woman and as a man");
    expect(clipErrors(ko, koreanClips(), () => false)[0]).toContain("no file assets/audio/ko-ear/");
  });

  test("whatever is committed passes the same rules", () => {
    for (const lang of earLanguages()) {
      const clips = loadClips(lang);
      if (clips) expect(clipErrors(loadContrasts(lang), clips, all)).toEqual([]);
    }
  });
});
