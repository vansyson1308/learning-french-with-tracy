import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

import { packAssetKey } from "../lib/piper-audio";
import { receptionAssetKey } from "../lib/reception";
import { germanNumber, spokenText, unspeakable } from "../lib/spoken";

describe("what a voice is given to say", () => {
  test("German numbers", () => {
    const said = { 0: "null", 1: "eins", 16: "sechzehn", 17: "siebzehn", 21: "einundzwanzig", 30: "dreißig", 67: "siebenundsechzig", 101: "einhunderteins", 600: "sechshundert", 2026: "zweitausendsechsundzwanzig", 21000: "einundzwanzigtausend" };
    for (const [n, word] of Object.entries(said)) expect(germanNumber(Number(n))).toBe(word);
  });

  test("times, years, ordinals after their article, one before a noun", () => {
    const said = {
      "Um 8.30 Uhr kommt der Zug.": "Um acht Uhr dreißig kommt der Zug.",
      "Um 9:00 Uhr.": "Um neun Uhr.",
      "Es ist 1 Uhr.": "Es ist ein Uhr.",
      "Ich bin 1990 in Hanoi geboren.": "Ich bin neunzehnhundertneunzig in Hanoi geboren.",
      "Sie liegt oben, im 3. Stock.": "Sie liegt oben, im dritten Stock.",
      "Heute ist der 21. Mai.": "Heute ist der einundzwanzigste Mai.",
      "Ich nehme Nummer 5. Und du?": "Ich nehme Nummer fünf. Und du?",
      "Der ICE nach München.": "Der Ih Zeh Eh nach München.",
      "Sie will „Drucken“ anklicken.": "Sie will Drucken anklicken.",
      "Meine Chefin kommt aus Vietnam.": "Meine Scheffin kommt aus Vi-etnam.",
      "für": "führ",
      "Das ist für dich.": "Das ist für dich.",
    };
    for (const [text, spoken] of Object.entries(said)) expect(spokenText("de", text)).toBe(spoken);
  });

  test("no digit of a German course clip reaches a voice that cannot read it", () => {
    const { clips } = JSON.parse(readFileSync("content/de/reception/generated-plan.json", "utf8")) as { clips: { clipId: string; segments: { voiceId: string; text: string }[] }[] };
    expect(clips.flatMap((c) => c.segments.map((s) => unspeakable(s.voiceId, spokenText("de", s.text)))).filter((x) => x !== null)).toEqual([]);
    expect(unspeakable("parler-de-nicole", "Gleis 3")).toContain("cannot read digits");
    expect(unspeakable("kokoro-if_sara", "Binario 3")).toBeNull();
  });

  test("Vietnamese words in Portuguese are respelled, and letters a voice would spell out stop the plan", () => {
    expect(spokenText("pt", "É phở, uma sopa do Vietnã.")).toBe("É fâ, uma sopa do Vietnã.");
    expect(spokenText("pt", "Hoje é o Tết. Moro em Huế.")).toBe("Hoje é o Têt. Moro em Huê.");
    expect(unspeakable("kokoro-pf_dora", "É phở.")).toContain("spells Vietnamese letters");
    expect(unspeakable("kokoro-pf_dora", "É você, não é?")).toBeNull();
  });

  test("other languages are said as written, and only a changed text gets a new key", () => {
    expect(spokenText("it", "Ho 25 anni.")).toBe("Ho 25 anni.");
    const seg = (text: string) => [{ voiceId: "v", speaker: null, text }];
    expect(receptionAssetKey("de", seg("Gleis 3"))).toBe(receptionAssetKey("de", seg("Gleis drei")));
    expect(receptionAssetKey("it", seg("Binario 3"))).not.toBe(receptionAssetKey("it", seg("Binario tre")));
    expect(packAssetKey("de-vi", "v", null, "Ich bin 25.", 3)).toBe(packAssetKey("de-vi", "v", null, "Ich bin fünfundzwanzig.", 3));
  });
});
