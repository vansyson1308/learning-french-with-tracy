/** The synthetic side of the ear lab: who says what, from which phonemes, and which clips a recogniser throws out. */
import { describe, expect, test } from "bun:test";

import { readFileSync } from "fs";
import path from "path";

import { probeTrials, trainingClips } from "../../src/lib/ear/checks";
import { blockVoices, otherSound } from "../../src/lib/ear/training";
import { clipErrors, compileEar, earLanguages, loadContrasts, pinyinSyllables } from "../lib/ear-lab";
import { earPlan, earPlanProblems, earTakes, earVoiceErrors, heardAs, judgedClips, loadEarVoices, mandarinReadings, takePhonemes, type EarPlanClip } from "../lib/ear-synth";
import { loadEngines } from "../lib/tts";

const LANGS = ["en", "ja", "zh"] as const;
const encoding = loadEngines().encoding;
const planOf = (lang: string) => earPlan(lang, loadContrasts(lang), loadEarVoices(lang)!, encoding);
const measured = (heard: (c: EarPlanClip) => string | null) => (c: EarPlanClip) => ({ durationSec: 0.7, bytes: 2200, heard: heard(c) });

describe("the plan", () => {
  test("every synthetic language can be dispatched: voices pinned and licence-gated, one held out", () => {
    expect(earLanguages().filter((l) => loadContrasts(l).source === "synthetic")).toEqual([...LANGS]);
    for (const lang of LANGS) {
      expect(earPlanProblems(lang)).toEqual([]);
      expect(earVoiceErrors(loadEarVoices(lang)!)).toEqual([]);
    }
    expect(earPlanProblems("ko")[0]).toContain("recordings of people");
    expect(earPlanProblems("fr")[0]).toContain("no content/fr/ear/contrasts.json");
    const voices = loadEarVoices("en")!;
    expect(earVoiceErrors({ ...voices, voices: voices.voices.filter((v) => v.sex === "f") }).join()).toContain("no man among the training voices");
    expect(earVoiceErrors({ ...voices, voices: voices.voices.map(({ heldOut: _, ...v }) => v) }).join()).toContain("no voice is held out");
  });

  test("with all clips every contrast is offered, held-out voices stay in the probe, a woman only in Japanese", () => {
    for (const lang of LANGS) {
      const doc = loadContrasts(lang);
      const { clips } = judgedClips(lang, planOf(lang), measured((c) => c.take.word), ["x"]);
      expect(clipErrors(doc, clips, () => true)).toEqual([]);
      const { offered, rows } = compileEar(doc, clips);
      expect(offered).toHaveLength(doc.contrasts.length);
      for (const contrast of offered) {
        expect(contrast.synthetic).toBe(true);
        expect(contrast.probe.voices).toEqual(lang === "ja" ? ["f"] : ["f", "m"]);
        expect([contrast.probe.questions, contrast.probe.newVoice]).toEqual([24, 24]);
        expect(contrast.probe.newWord).toBeGreaterThanOrEqual(8);
        expect(probeTrials(contrast)).toHaveLength(24);
        expect(blockVoices(contrast)).toHaveLength(lang === "ja" ? 4 : 6);
        // A wrong answer can always be followed by the other word of the pair in the same voice.
        for (const clip of trainingClips(contrast)) expect(otherSound(contrast, clip, 1)?.word).toBe(clip.foil.word);
      }
      const bytes = rows.reduce((n, r) => n + r.bytes, 0);
      expect(bytes).toBeLessThan(1_000_000);
    }
  });

  test("Mandarin and Japanese words are read from the authored pinyin and kana, the two sides differently", () => {
    expect(takePhonemes("zh", { word: "白", reading: "bái" })).toBe("pai↗");
    expect(() => takePhonemes("zh", { word: "白" })).toThrow("no pinyin");
    expect(takePhonemes("ja", { word: "勇気", reading: "ゆうき" })).toBe("jɯːkʲi");
    expect(takePhonemes("ja", { word: "ビル" })).toBe("bʲiɾɯ");
    expect(() => takePhonemes("ja", { word: "雪" })).toThrow("no kana");
    expect(takePhonemes("en", { word: "ship" })).toBeNull();
    for (const lang of ["ja", "zh"]) {
      for (const t of earTakes(loadContrasts(lang), loadEarVoices(lang)!)) expect(takePhonemes(lang, t)).not.toBe(takePhonemes(lang, t.foil));
    }
  });

  test("the pinyin of the pairs agrees with Unihan and with the course's own lexicon where they have the word", () => {
    const course = new Map((JSON.parse(readFileSync(path.join(import.meta.dir, "../../content/zh/lexicon/lexemes.json"), "utf8")) as { lexemes: { surface: string; reading?: { pinyin?: string } }[] }).lexemes.map((l) => [l.surface, l.reading?.pinyin]));
    let checked = 0;
    for (const pair of loadContrasts("zh").contrasts.flatMap((c) => c.pairs!)) {
      for (const { word, reading } of pair.words) {
        const known = mandarinReadings(word);
        if (known.length > 0) expect({ word, readings: known }).toEqual({ word, readings: [reading!] });
        const own = course.get(word);
        if (own === undefined) continue;
        checked++;
        expect({ word, pinyin: pinyinSyllables(own) }).toEqual({ word, pinyin: pinyinSyllables(reading!) });
      }
    }
    expect(checked).toBeGreaterThan(20);
  });
});

test("the kana of the Japanese pairs agrees with the course's own lexicon where it has the word", () => {
  const course = new Map((JSON.parse(readFileSync(path.join(import.meta.dir, "../../content/ja/lexicon/lexemes.json"), "utf8")) as { lexemes: { surface: string; reading?: { kana?: string } }[] }).lexemes.map((l) => [l.surface, l.reading?.kana]));
  const words = loadContrasts("ja").contrasts.flatMap((c) => c.pairs!.flatMap((p) => p.words)).filter((w) => w.reading && course.get(w.word));
  expect(words.length).toBeGreaterThan(10);
  for (const { word, reading } of words) expect({ word, kana: course.get(word) }).toEqual({ word, kana: reading });
});

describe("what the recogniser heard", () => {
  test("nothing, garbage, or either word by turns: no contrast is offered, and the report counts it", () => {
    for (const lang of LANGS) {
      const doc = loadContrasts(lang);
      const plan = planOf(lang);
      let n = 0;
      const offered = (heard: (c: EarPlanClip) => string | null) => compileEar(doc, judgedClips(lang, plan, measured(heard), ["x"]).clips).offered.length;
      expect(offered(() => null)).toBe(0);
      expect(offered(() => "zzz")).toBe(0);
      expect(offered((c) => (n++ % 4 < 2 ? c.take.word : n % 4 < 3 ? c.take.foil.word : "zzz"))).toBe(0);
      // One side only: the other could be anything.
      expect(offered((c) => (c.take.category === doc.contrasts.find((x) => x.id === c.take.contrast)!.categories[0]!.id ? c.take.word : null))).toBe(0);
      // As good as single words of the courses were heard: two in five not understood.
      expect(offered((c) => (n++ % 5 < 3 ? c.take.word : null))).toBe(doc.contrasts.length);
    }
    const ja = judgedClips("ja", planOf("ja"), measured(() => null), ["x"]).clips;
    const row = compileEar(loadContrasts("ja"), ja).rows[0]!;
    expect(row.missing.join()).toContain("heard 0 of 48 clips as the word, half are needed");
    // A list that says nothing about the recogniser is not trusted either.
    const good = judgedClips("ja", planOf("ja"), measured((c) => c.take.word), ["x"]).clips;
    expect(compileEar(loadContrasts("ja"), { ...good, heard: undefined }).offered).toEqual([]);
  });

  const bed = { word: "bed", foil: { category: "voiceless", word: "bet", real: true } };
  const bai = { word: "白", reading: "bái", foil: { category: "tone3", word: "百", reading: "bǎi", real: true } };

  test("the word, the other word, or neither", () => {
    expect([heardAs("en", bed, "Bed."), heardAs("en", bed, "bet"), heardAs("en", bed, "Thank you.")]).toEqual(["target", "foil", "unclear"]);
    expect(heardAs("en", { word: "ride", foil: { category: "voiceless", word: "right", real: true } }, "Write")).toBe("foil");
    const readings = (ch: string) => ({ 摆: ["bǎi"], 拜: ["bài"] })[ch] ?? [];
    expect([heardAs("zh", bai, "白。"), heardAs("zh", bai, "摆", readings), heardAs("zh", bai, "拜😔", readings)]).toEqual(["target", "foil", "unclear"]);
    const biru = { word: "ビル", foil: { category: "long", word: "ビール", real: true } };
    expect([heardAs("ja", biru, "びる。"), heardAs("ja", biru, "ビール"), heardAs("ja", biru, "ミル")]).toEqual(["target", "foil", "unclear"]);
  });

  test("a clip heard as the other word goes, and its partner with it", () => {
    const plan = planOf("ja");
    const wrong = plan[0]!;
    const { clips, dropped } = judgedClips("ja", plan, measured((c) => (c === wrong ? c.take.foil.word : c === plan[2] ? null : c.take.word)), ["x"]);
    expect(dropped).toEqual([wrong.clipId]);
    expect(clips.clips).toHaveLength(plan.length - 2);
    expect(clips.clips.some((c) => c.voice === wrong.take.voice && c.contrast === wrong.take.contrast && [wrong.take.word, wrong.take.foil.word].includes(c.word))).toBe(false);
    expect(clips.clips.find((c) => c.key === plan[2]!.assetKey)!.heard).toBe("unclear");
  });
});
