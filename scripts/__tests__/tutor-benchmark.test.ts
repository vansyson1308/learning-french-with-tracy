/** P5f: the benchmark's files fit together (benchmark/tutor). The runner itself is never started here: it costs money. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";
import path from "path";

import { prompts, tasks } from "../../benchmark/tutor/run";
import type { HintsTask } from "../../src/lib/tutor/provider";

const DIR = path.resolve(import.meta.dir, "../../benchmark/tutor");
const json = <T>(file: string) => JSON.parse(readFileSync(path.join(DIR, file), "utf8")) as T;

describe("benchmark/tutor", () => {
  test("fifty prompts per task, all from the app's own content", () => {
    expect([prompts.explain.length, prompts.hints.length]).toEqual([50, 50]);
    const all = tasks();
    expect(new Set(all.map((t) => t.id)).size).toBe(100);
    const of = (id: string) => all.find((t) => t.id === id)!.task as HintsTask;
    for (const item of prompts.hints) {
      if (item.clean) expect({ id: item.id, missing: of(item.id).missing }).toEqual({ id: item.id, missing: [] });
      if (/(time|closing|greeting|apology|day off)\b.* missing/.test(item.about)) expect({ id: item.id, any: of(item.id).missing.length > 0 }).toEqual({ id: item.id, any: true });
    }
  });

  test("every on-device answer has a score with a reason, and the totals are the sums", () => {
    const run = json<{ rule: string }[]>("qwen3-1.7b-explanations.json");
    const scores = json<{ totals: Record<string, number>; items: { rule: string; score: string; why: string }[] }>("qwen3-1.7b-scores.json");
    expect(scores.items.map((i) => i.rule)).toEqual(run.map((x) => x.rule));
    const totals: Record<string, number> = { right: 0, vague: 0, wrong: 0 };
    for (const { score, why } of scores.items) {
      expect(why.length).toBeGreaterThan(5);
      totals[score] = totals[score]! + 1;
    }
    expect(totals).toEqual(scores.totals);
  });

  test("the runner has no key in it and reads one from the environment only", () => {
    const source = readFileSync(path.join(DIR, "run.ts"), "utf8");
    expect(source).toContain("process.env.TUTOR_KEY");
    expect(source).not.toMatch(/console\.\w+\([^)]*\bkey\b\s*[,)}]/);
    expect(source).not.toMatch(/JSON\.stringify\(\{[^}]*key/);
  });
});
