/**
 * Answers of the D-10 review of ko-vi (content/ko/_drafts/review/answers/*.jsonl), through the app's own graders:
 * every fair rendering a reviewer found refused is accepted, every wrong sentence tried is refused.
 * A line: {"id", "say", "expect"} — true / false, the intent of a scenario node, or a writing verdict.
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "fs";

import { reviewGrader } from "../lib/review-answers";

const DIR = "content/ko/_drafts/review/answers";
type Case = { id: string; say: string; expect: boolean | string };

describe("ko-vi review answers", () => {
  for (const file of readdirSync(DIR).filter((f) => f.endsWith(".jsonl")).sort()) {
    test(file, async () => {
      const cases = readFileSync(`${DIR}/${file}`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Case);
      expect(cases.length).toBeGreaterThan(0);
      const { grade } = await reviewGrader("ko-vi");
      const off = cases.map((c) => ({ ...c, got: grade(c.id, c.say) })).filter((c) => c.got !== String(c.expect));
      expect(off).toEqual([]);
    });
  }
});
