import type { EarClip, EarContrast } from "../../ear/types";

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
