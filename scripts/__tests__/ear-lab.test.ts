import { describe, expect, test } from "bun:test";

import { probeTrials } from "../../src/lib/ear/checks";
import {
  BLANK, clipErrors, compileEar, contrastErrors, differsOnlyIn, earLanguages, loadClips, loadContrasts, markedPinyin, pinyinSyllables, toContrast,
  type EarClipDoc, type EarClips, type EarContrasts,
} from "../lib/ear-lab";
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
          sentence: `저는 ${word} 봅니다`, durationSec: 2.5, bytes: 5000,
        });
      });
    });
  });
  return { version: 1, language: "ko", source: "human", registryIds: ["test"], clips };
}

describe("clips", () => {
  const ko: EarContrasts = loadContrasts("ko");

  test("enough clips: only that contrast is offered, its sentences are blanked, and the probe says what is new in it", () => {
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
    expect(contrast!.clips.every((c) => c.sentence?.includes(BLANK) && !c.sentence.includes(c.word))).toBe(true);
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

  test("only the asked word is hidden, in Chinese the characters of the pinyin that is asked", () => {
    const [clip] = koreanClips().clips;
    const shown = (c: Partial<EarClipDoc>) => toContrast(ko, "ko.s-ss", [{ ...clip!, ...c }]).clips[0]!.sentence;
    expect(shown({ sentence: "사다 그리고 사다리 사다" })).toBe("____ 그리고 사다리 ____");
    expect(shown({ word: "máo yī", written: "毛衣", sentence: "这件毛衣很贵" })).toBe("这件____很贵");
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
