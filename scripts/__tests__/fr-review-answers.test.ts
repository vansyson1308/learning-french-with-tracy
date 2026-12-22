/**
 * Answers of the review of the DELF A1 track (content/fr/_drafts/review/answers/*.jsonl), through the app's own graders:
 * every fair answer a reviewer found refused is accepted, every wrong one tried is refused.
 * A line: {"id", "say" | "text" | "fields", "expect"}. Speech is said to one turn of a conversation ("<scenario>/<node>").
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "fs";

import { messagePoints, messagePointsSpecFor } from "../../src/lib/writing/message-points";
import { evaluateWrittenAnswer } from "../../src/lib/grading";
import { reviewGrader } from "../lib/review-answers";

const DIR = "content/fr/_drafts/review/answers";
type Case = { id: string; say?: string; text?: string; fields?: string[]; expect: boolean };

describe("fr review answers", () => {
  for (const file of readdirSync(DIR).filter((f) => f.endsWith(".jsonl")).sort()) {
    test(file, async () => {
      const cases = readFileSync(`${DIR}/${file}`, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Case);
      expect(cases.length).toBeGreaterThan(0);
      const { grade } = await reviewGrader("fr-vi");
      const off = cases
        .map((c) => ({ ...c, got: grade(c.id, c.say ?? c.text ?? JSON.stringify(c.fields)) }))
        .filter((c) => !["no match", "false"].includes(c.got) !== c.expect);
      expect(off).toEqual([]);
    }, 60_000);
  }

  test("fewer than 20 words between spaces earn nothing, as the marking grid says; 20 are scored", async () => {
    await reviewGrader("fr-vi");
    const track = JSON.parse(readFileSync("content/fr/exam/delf-a1.json", "utf8"));
    const { exercise } = track.items.find((i: { id: string }) => i.id.endsWith(".a_s2_01"));
    const floor = track.sections.flatMap((s: { tasks: { noPointsBelowWords?: number }[] }) => s.tasks).find((t: { noPointsBelowWords?: number }) => t.noPointsBelowWords)!.noPointsBelowWords;
    const spec = { ...messagePointsSpecFor(exercise.rubric, 15)!, noPointsBelowWords: floor };
    const points = (text: string) => messagePoints(evaluateWrittenAnswer(exercise, { written: true, kind: "text", text } as never, "fr-vi")!, spec, text)?.points;
    const nineteen = "Salut Camille ! J'ai un nouvel appartement. Il est grand et beau. Viens dîner chez moi samedi soir. Bises, Mai";
    expect(nineteen.split(" ").filter((w) => /\p{L}/u.test(w)).length).toBe(19);
    expect(points(nineteen)).toBe(0);
    expect(points(nineteen.replace("et beau", "et très beau"))).toBeGreaterThan(0);
  });
});
