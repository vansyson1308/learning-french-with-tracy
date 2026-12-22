/**
 * Answers of the D-10 review of ko-vi (content/ko/_drafts/review/answers/*.jsonl), through the app's own graders:
 * every fair rendering a reviewer found refused is accepted, every wrong sentence tried is refused.
 * A line: {"id", "say", "expect"} — true / false or the intent of a scenario node; a written answer has "text" or "fields".
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "fs";

import { reviewGrader } from "../lib/review-answers";

const DIR = "content/ko/_drafts/review/answers";
type Case = { id: string; say?: string; text?: string; fields?: string[]; expect: boolean | string };

describe("ko-vi review answers", () => {
  for (const file of readdirSync(DIR).filter((f) => f.endsWith(".jsonl")).sort()) {
    test(file, async () => {
      const cases = readFileSync(`${DIR}/${file}`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Case);
      expect(cases.length).toBeGreaterThan(0);
      const { grade } = await reviewGrader("ko-vi");
      const off = cases.map((c) => ({ ...c, got: grade(c.id, c.say ?? c.text ?? JSON.stringify(c.fields)) })).filter((c) => c.got !== String(c.expect));
      expect(off).toEqual([]);
    }, 60_000);
  }

  // 나이 (age) was once read as 나 + 이, which made 나가 (review of the grammar rules, 2026-12-22)
  test("no question asks about 나가: the subject form of 나 is 내가", () => {
    const strings: string[] = [];
    const walk = (v: unknown): void => {
      if (typeof v === "string") strings.push(v);
      else if (v !== null && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(JSON.parse(readFileSync("content/courses/ko-vi.json", "utf8")));
    expect(strings.length).toBeGreaterThan(10_000);
    // 나가 before a verb is 나가다 (먼저 나가 봐요)
    expect(strings.filter((s) => /(^|\s)나가 (몇|얼마|어떻게|언제|뭐|무엇|누구|어디)/u.test(s))).toEqual([]);
  });
});
