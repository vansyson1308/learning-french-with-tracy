import { describe, expect, test } from "bun:test";

import { syllabusWords } from "../learning/daily-words";
import { allLexemeMeta, lexemeMetaFor } from "../learning/lexicon-index";
import { courseTextReader, marksOf, ownTextsOffered, pageOf, piecesOf, wordMarks } from "../own-text/course-text";
import { newOwnWord } from "../own-text/own-words";
import { composeOwnWords, composeTextWords, WORDS_PER_SESSION } from "../own-text/review";
import { encounterIdOf } from "../stories/encounters";
import { storyList } from "../stories/content";
import { readWords, unknownWords, wordsToLearn } from "../own-text/words";

import { ALL_COURSE_BUNDLES } from "../../content/course-bundles";
import { registerCourseBundle } from "../course-bundle";

for (const b of ALL_COURSE_BUNDLES) registerCourseBundle(b);
const card = (stability: number) => ({ stability }) as never;
const word = (lemma: string, gloss: string) => newOwnWord({ lang: "es", lemma, gloss, now: 1 })!;

describe("an own text in a course", () => {
  test("offered where there is a lexicon and a schedule", () => {
    expect(ownTextsOffered("es-vi")).toBe(true);
    expect(ownTextsOffered("fr-en")).toBe(true);
    // A basic course has a word list and no schedule.
    expect(ownTextsOffered("pt-en")).toBe(false);
  });

  test("marks: unknown, being learned, known; an ambiguous form counts with any of its words", async () => {
    const words = (await readWords(["La casa y el perro.", "Come pan en el parque."], await courseTextReader("es-vi", [])))!;
    const standing = wordMarks({ "es:w:casa|recognize": card(30), "es:w:perro|recognize": card(2), "es:w:pan|produce": card(50) }, []);
    const marks = marksOf(words.words, standing);
    expect(marks.get("es:w:casa es:w:casar")).toBeUndefined();
    expect(marks.get("es:w:perro")).toBe("learning");
    // A card for speaking says nothing about recognising it in a text.
    expect(marks.get("es:w:pan")).toBe("unknown");
    expect(piecesOf(words.sentences[0]!)[0]).toEqual(["La"]);
  });

  test("words to learn: counted over their forms; one met only in an ambiguous form says so", async () => {
    const words = (await readWords(["Mi hermana come.", "Las hermanas comen, mi hermana y yo.", "Fui a casa."], await courseTextReader("es-vi", [])))!;
    const rows = wordsToLearn(unknownWords(words.words, new Set()));
    const row = (id: string) => rows.find((r) => r.id === id);
    expect(rows[0]).toMatchObject({ id: "es:w:hermana", count: 3 });
    expect(row("es:w:comer")).toEqual({ id: "es:w:comer", count: 2 });
    expect(row("es:w:hermanar")).toMatchObject({ count: 1, maybe: "hermanas" });
    expect(row("es:w:ir")).toEqual({ id: "es:w:ir", count: 1, maybe: "Fui" });
  });

  test.each(["en-vi", "es-vi", "de-vi", "it-vi", "fr-vi", "ja-vi", "zh-vi", "ko-vi", "pt-vi"])("%s: finds the words of the course's stories, whose words were checked", async (courseId) => {
    const reader = await courseTextReader(courseId, []);
    let all = 0;
    let found = 0;
    for (const { text, pieces } of storyList(courseId).flatMap((s) => s.sentences)) {
      let end = 0;
      const tokens = reader.tokenize(text).map((t) => ({ ids: t.ids, from: end, to: (end += t.text.length) }));
      let at = 0;
      for (const [piece, id] of pieces) {
        const from = at;
        at += piece.length;
        if (id === undefined) continue;
        all += 1;
        if (tokens.some((t) => t.from < at && t.to > from && t.ids?.includes(id))) found += 1;
      }
    }
    expect(all).toBeGreaterThan(800);
    expect(found / all).toBeGreaterThan(0.98);
  });

  test("pages", () => {
    expect([pageOf(0, 95), pageOf(40, 95), pageOf(94, 95), pageOf(500, 95), pageOf(3, 0)]).toEqual([0, 1, 2, 2, 0]);
  });
});

describe("sessions over words of an own text", () => {
  const common = { courseId: "es-vi", pool: syllabusWords("es-vi"), day: "2026-12-22" };
  const lookup = (id: string) => lexemeMetaFor("es-vi", id);

  test("only what was picked, never listening, at most one session's worth", () => {
    const steps = composeTextWords({ ...common, textId: "t1", picked: ["es:w:pan", "es:w:perro"], cards: {}, lookup });
    expect(steps.map((s) => s.type)).toEqual(["teach", "exercise", "teach", "exercise"]);
    expect(steps.flatMap((s) => (s.type === "exercise" ? [s.exercise.type] : []))).toEqual(["select", "select"]);
    expect(composeTextWords({ ...common, textId: "t1", picked: [], cards: {}, lookup })).toEqual([]);
    const many = allLexemeMeta("es-vi").filter((m) => m.gloss).slice(0, 30).map((m) => m.id);
    const asked = composeTextWords({ ...common, textId: "t1", picked: many, cards: {}, lookup }).filter((s) => s.type === "exercise");
    expect(asked).toHaveLength(WORDS_PER_SESSION);
    expect(encounterIdOf("t1")).toBe("own:t1");
  });

  test("own words: taught once, then asked with the learner's meaning; no picture gives it away", () => {
    const fresh = word("murciélago", "con dơi");
    const steps = composeOwnWords({ ...common, words: [fresh, { ...word("búho", "con cú"), card: card(3) }] });
    expect(steps.map((s) => s.type)).toEqual(["teach", "exercise", "exercise"]);
    for (const s of steps) {
      if (s.type !== "exercise" || s.exercise.type !== "select") continue;
      expect(s.exercise.options).toHaveLength(4);
      expect(s.exercise.options.every((o) => Object.keys(o).join() === "text")).toBe(true);
      expect(s.evidence?.itemId.startsWith("user:es:")).toBe(true);
    }
  });
});
