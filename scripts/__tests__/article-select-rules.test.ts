/**
 * articleSelect content-validation rules (§54–57): index range, unique
 * articles, the elision/h-aspiré safety rule, and the French-only guard —
 * each proven to fire.
 */
import { describe, expect, test } from "bun:test";

import { validateExercise } from "../lib/pipeline";

type Drill = {
  type: "articleSelect";
  id: string;
  articles: string[];
  noun: string;
  gloss: string;
  correct: number;
};

const drill = (over: Partial<Drill> = {}): Drill => ({
  type: "articleSelect",
  id: "gx1",
  articles: ["le", "la"],
  noun: "pomme",
  gloss: "the apple",
  correct: 1,
  ...over,
});

function errorsFor(courseId: string, exercise: Drill): string[] {
  const errors: string[] = [];
  validateExercise(courseId, exercise as never, (m) => errors.push(m));
  return errors;
}

describe("articleSelect validation rules", () => {
  test("a consonant-initial le/la drill passes", () => {
    expect(errorsFor("fr-en", drill())).toEqual([]);
  });

  test("correct index out of range fails", () => {
    expect(errorsFor("fr-en", drill({ correct: 2 })).join("\n")).toContain("out of range");
  });

  test("duplicate articles fail", () => {
    expect(errorsFor("fr-en", drill({ articles: ["le", "le"], correct: 0 })).join("\n")).toContain(
      "duplicate articles"
    );
  });

  test("§57 elision safety: le/la on vowel- or h-initial nouns fails", () => {
    expect(errorsFor("fr-en", drill({ noun: "eau" })).join("\n")).toContain("elision-sensitive noun");
    expect(errorsFor("fr-en", drill({ noun: "homme", correct: 0 })).join("\n")).toContain("elision-sensitive noun");
    expect(errorsFor("fr-en", drill({ noun: "étoile" })).join("\n")).toContain("elision-sensitive noun");
  });

  test("un/une drills are exempt from the elision rule (no elision with un/une)", () => {
    expect(errorsFor("fr-en", drill({ articles: ["un", "une"], noun: "eau", correct: 1 }))).toEqual([]);
  });

  test("English drills a/an/the; articles of other languages are refused", () => {
    const en = { type: "articleSelect", id: "en1", articles: ["a", "an"], noun: "apple", gloss: "quả táo", correct: 1 };
    const collect = (exercise: unknown) => {
      const errors: string[] = [];
      validateExercise("en-vi", exercise as never, (m) => errors.push(m), "en");
      return errors.filter((m) => !m.includes("needs authored pedagogy")).join("\n");
    };
    expect(collect(en)).toBe("");
    expect(collect({ ...en, articles: ["a", "la"] })).toContain('"la" is not an article of en');
    expect(collect({ ...en, articles: ["a", "a"] })).toContain("duplicate articles");
  });

  test("articleSelect in a language without authored pedagogy fails", () => {
    // Every shipped language has authored pedagogy since pt-vi: a made-up one stands for a new language.
    expect(errorsFor("zz-en", drill()).join("\n")).toContain("needs authored pedagogy");
  });
});
