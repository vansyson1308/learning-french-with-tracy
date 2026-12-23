/**
 * Answers a learner of pt-vi may give (content/pt/_drafts/review/answers/*.jsonl), through the app's own graders: natural
 * renderings are accepted (with and without the subject pronoun, em um or num, tu or você, the article before a possessive or
 * a name, the words of Portugal), and wrong sentences are refused.
 * A line: {"id", "key", "say", "expect"}: "key" is the right answer the exercise shows, so an id that moved is reported as
 * such; "expect" is true / false or the intent of a scenario node; a form task has "fields" in the order of its fields.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "fs";

import { reviewGrader } from "../lib/review-answers";

const DIR = "content/pt/_drafts/review/answers";
const STAGED = "content/pt/_drafts/staged/";
type Case = { id: string; key?: string; say?: string; fields?: string[]; expect: boolean | string };
type Shown = { ex?: { type: string; answer?: string | string[]; options?: (string | { text: string })[]; correct?: number } };

function keyOf(shown: Shown): string | undefined {
  const e = shown.ex;
  if (!e) return undefined;
  const option = e.options?.[e.correct ?? -1];
  if (option !== undefined) return typeof option === "string" ? option : option.text;
  return Array.isArray(e.answer) ? e.answer.join(" ") : e.answer;
}

describe("pt-vi answers", () => {
  for (const file of readdirSync(DIR).filter((f) => f.endsWith(".jsonl")).sort()) {
    test(file, async () => {
      const cases = readFileSync(`${DIR}/${file}`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Case);
      expect(cases.some((c) => c.expect === false || c.expect === "no match")).toBe(true);
      const { grade, show } = await reviewGrader("pt-vi", existsSync(`${STAGED}content/courses/pt-vi.json`) ? STAGED : "");
      expect(cases.filter((c) => c.key !== undefined && keyOf(show(c.id) as Shown) !== c.key).map((c) => `${c.id} no longer asks for ${c.key}`)).toEqual([]);
      const off = cases.map((c) => ({ ...c, got: grade(c.id, c.say ?? JSON.stringify(c.fields)) })).filter((c) => c.got !== String(c.expect));
      expect(off).toEqual([]);
    }, 60_000);
  }
});
