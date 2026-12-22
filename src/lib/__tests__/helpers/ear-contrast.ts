import type { EarClip, EarContrast } from "../../ear/types";
import { seededRng } from "../../review-builder";

/** A made-up contrast: 6 training voices and 2 new ones, 10 training pairs and 3 new pairs of real words. */
export function earContrast(categories: readonly string[] = ["a", "b"]): EarContrast {
  const clips: EarClip[] = [];
  const voices = ["f1", "f2", "f3", "m1", "m2", "m3", "f9", "m9"];
  voices.forEach((voice, v) => {
    const isNew = voice.endsWith("9");
    for (let i = 0; i < 13; i++) {
      const newWord = i >= 10;
      if (isNew ? !newWord && i > 3 : !newWord && i % 3 !== v % 3) continue;
      categories.forEach((category, c) => {
        const other = categories[(c + 1 + (i % (categories.length - 1))) % categories.length]!;
        clips.push({
          key: `${voice}-${i}-${category}`, category, word: `${category}${i}`, foil: { category: other, word: `${other}${i}`, real: i % 4 !== 3 },
          voice, sex: voice.startsWith("f") ? "f" : "m", durationSec: 0.6, ...(isNew ? { heldOut: "voice" as const } : newWord ? { heldOut: "word" as const } : {}),
        });
      });
    }
  });
  return {
    id: "xx.made-up", name: "Made up", categories: categories.map((id) => ({ id, label: id })),
    explain: { intro: "", points: [], listenFor: "" }, synthetic: false, probe: { voices: ["f", "m"], questions: 24, newVoice: 12, newWord: 12 }, clips,
  };
}

/**
 * Like recordings of people: every word belongs to one side for good, is said in a sentence of its own, and the buttons
 * show the letters of the category. `seed` moves the words about, so that no result hangs on one arrangement.
 */
export function signedEarContrast(categories: readonly string[] = ["a", "b"], seed = 1): EarContrast {
  const rng = seededRng(seed);
  const plain = earContrast(categories);
  return {
    ...plain,
    clips: plain.clips.map((clip) => {
      const from = Math.round(rng() * 900) / 1000;
      return { ...clip, word: `${clip.word}!`, sign: clip.category.toUpperCase(), foil: { category: clip.foil.category, word: clip.foil.category.toUpperCase(), real: true }, sentence: `${clip.key} says ${clip.word}!`, at: { from, to: Math.round((from + 0.1) * 1000) / 1000 }, durationSec: 2 + Math.round(rng() * 40) / 10 };
    }),
  };
}
