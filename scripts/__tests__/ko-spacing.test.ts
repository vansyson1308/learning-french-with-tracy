/** Refuter of P4e, 2026-12-22: a typed Korean answer is the same answer without its spaces, or without any one of them. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

import { loadCourse } from "../../src/lib/course-bundle";
import { checkAnswer } from "../../src/lib/grading";
import { languageRulesForCourse } from "../../src/lib/languages";
import { foldTypedKorean } from "../../src/lib/languages/ko";
import { gradeSpokenAttempt } from "../../src/lib/speech/grader";
import type { Exercise } from "../../src/lib/types";

const course = JSON.parse(readFileSync("content/courses/ko-vi.json", "utf8")) as { sections: { units: { lessons: { exercises: (Exercise & { id: string })[] }[] }[] }[] };
const typed = course.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.flatMap((l) => l.exercises))).filter((e) => e.type === "typeAnswer");

describe("ko typed answers", () => {
  test("every accepted answer passes without its spaces and without any single space", async () => {
    await loadCourse("ko-vi");
    const refused: string[] = [];
    let tried = 0;
    for (const e of typed) {
      if (e.type !== "typeAnswer" || e.mode !== "produceTarget") continue;
      if (!checkAnswer(e, e.answer.replace(/ /g, ""), "ko-vi")) refused.push(`${e.id} (graded): ${e.answer}`);
      // checkAnswer accepts an answer with the fold of a key, so the folds are what is compared here (18,000 keys).
      for (const key of [e.answer, ...e.alternatives]) {
        const fold = foldTypedKorean(key);
        const gaps = [...key].flatMap((c, i) => (c === " " ? [i] : []));
        for (const say of [key.replace(/ /g, ""), ...gaps.map((i) => key.slice(0, i) + key.slice(i + 1))]) {
          tried += 1;
          if (foldTypedKorean(say) !== fold) refused.push(`${e.id}: ${say}`);
        }
      }
    }
    expect(tried).toBeGreaterThan(5000);
    expect(refused).toEqual([]);
  }, 60_000);

  test("한 만 and 한 천 are written 1만 and 1천 too", () => {
    expect(foldTypedKorean("1만 원이에요")).toBe(foldTypedKorean("만 원이에요"));
    expect(foldTypedKorean("1만5천 원")).toBe(foldTypedKorean("만 오천 원"));
    expect(foldTypedKorean("11만 원")).toBe(foldTypedKorean("십일만 원"));
  });
});

describe("ko negation after a noun", () => {
  const say = async (heard: string) => {
    await loadCourse("ko-vi");
    return gradeSpokenAttempt({ finalTranscript: heard, alternatives: [] }, { acceptedVariants: [], requiredConcepts: [["작은 방"]] }, languageRulesForCourse("ko-vi")).correct;
  };
  test.each(["작은 방이 아니에요", "작은 방이 아니었어요", "작은 방이 아닌데요", "작은 방이 아니고 큰 방이에요", "작은 방이 아니라 큰 방이에요"])("%s is not 작은 방", async (s) => expect(await say(s)).toBe(false));
  test.each(["작은 방이에요", "아니요, 작은 방이에요", "작은 방이 있어요"])("%s is", async (s) => expect(await say(s)).toBe(true));
});
