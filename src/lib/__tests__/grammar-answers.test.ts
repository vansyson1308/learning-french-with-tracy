/** P5e: which answers have a target-language sentence to compare, and which never have one. */
import { describe, expect, test } from "bun:test";

import { acceptedSentences, answerForms, fillSentence } from "../grammar/answers";
import type { Exercise } from "../types";

const ex = (e: Record<string, unknown>) => ({ id: "x", ...e }) as unknown as Exercise;

describe("answerForms", () => {
  test("a typed sentence is compared with every accepted one", () => {
    const e = ex({ type: "typeAnswer", mode: "produceTarget", prompt: "Cô ấy có một con mèo.", answer: "She has a cat.", alternatives: ["She has got a cat."] });
    expect(answerForms(e, "She have a cat")).toEqual([{ answer: "She have a cat", keys: ["She has a cat.", "She has got a cat."], made: "typed" }]);
    expect(answerForms(e, "  ")).toEqual([]);
    expect(answerForms(e, null)).toEqual([]);
  });

  test("tiles are the learner's own order", () => {
    const e = ex({ type: "wordBank", direction: "nativeToTarget", prompt: "p", tokens: ["cat", "a", "She", "has", "have"], answer: ["She", "has", "a", "cat"] });
    expect(answerForms(e, [2, 4, 1, 0])).toEqual([{ answer: "She have a cat", keys: ["She has a cat"], made: "tiles" }]);
  });

  test("a chosen filler becomes a whole sentence, marked as chosen", () => {
    const blank = ex({ type: "fillBlank", sentence: "She ___ a cat.", options: ["have", "has"], correct: 1, translation: "t" });
    expect(answerForms(blank, 0)).toEqual([{ answer: "She have a cat.", keys: ["She has a cat."], made: "chosen" }]);
    expect(answerForms(blank, 9)).toEqual([]);
    const article = ex({ type: "articleSelect", noun: "eau", articles: ["le", "l'"], correct: 1 });
    expect(answerForms(article, 0)).toEqual([{ answer: "le eau", keys: ["l'eau"], made: "chosen" }]);
    expect(fillSentence("___ eau est froide.", "L'")).toBe("L'eau est froide.");
  });

  test("a text of one's own is read sentence by sentence", () => {
    const e = ex({ type: "guidedWriting", modelAnswers: ["I am An. I have a cat."] });
    const forms = answerForms(e, { written: true, kind: "text", text: "I am An. I have cat." } as never);
    expect(forms.map((f) => f.answer)).toEqual(["I am An.", "I have cat."]);
    expect(forms[0]!.keys).toEqual(["I am An.", "I have a cat."]);
  });

  test("translations, listening, dictation and speech have no form", () => {
    for (const e of [
      ex({ type: "typeAnswer", mode: "translateToNative", prompt: "She has a cat.", answer: "Cô ấy có mèo" }),
      ex({ type: "wordBank", direction: "targetToNative", tokens: ["a"], answer: ["a"] }),
      ex({ type: "listenType", audioTarget: "She has a cat.", answer: "She has a cat." }),
      ex({ type: "dictation", audioTarget: "She has a cat.", answer: "She has a cat." }),
      ex({ type: "speak", audioTarget: "She has a cat." }),
    ]) {
      expect(acceptedSentences(e)).toEqual([]);
      expect(answerForms(e, "She have a cat")).toEqual([]);
    }
  });
});
