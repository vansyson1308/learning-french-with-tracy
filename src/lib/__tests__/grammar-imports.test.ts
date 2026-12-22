/**
 * P5e: the grammar rules describe a mistake AFTER the verdict. Nothing that gives a verdict, a score or a scheduler
 * decision may load them, so a detector can never change one: the import graph makes it impossible.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "fs";

import { importGraph, sourceFiles } from "./import-graph";

const JUDGES = [
  "src/lib/grading.ts",
  "src/lib/session/reducer.ts",
  "src/lib/session/evidence.ts",
  "src/lib/learning/evidence.ts",
  "src/lib/learning/evidence-gate.ts",
  "src/lib/learning/engine.ts",
  "src/lib/assessment",
  "src/lib/writing",
  "src/lib/speech",
  "src/lib/exam",
];
const isGrammar = (file: string) => file.startsWith("src/lib/grammar/");
const graph = importGraph();

describe("no verdict can read a grammar rule", () => {
  for (const root of JUDGES) {
    test(root, () => {
      const files = sourceFiles(root);
      expect(files.length).toBeGreaterThan(0);
      for (const file of files) expect({ file, grammar: [...graph.reaches(file)].filter(isGrammar) }).toEqual({ file, grammar: [] });
    });
  }

  test("a dynamic import or a helper in between is seen", () => {
    const grading = readFileSync("src/lib/grading.ts", "utf8");
    const seen = (overlay: Record<string, string>) => [...importGraph(overlay).reaches("src/lib/grading.ts")].some(isGrammar);
    expect(seen({ "src/lib/grading.ts": `${grading}\nvoid import("./grammar/detect");` })).toBe(true);
    expect(seen({ "src/lib/helper.ts": 'export * from "./grammar/detect";', "src/lib/grading.ts": `${grading}\nconst h = require("./helper");` })).toBe(true);
  });

  test("the detectors load no verdict, no store and no tutor", () => {
    for (const file of ["src/lib/grammar/detect.ts", "src/lib/grammar/answers.ts"]) {
      expect({ file, hits: [...graph.reaches(file)].filter((f) => /^src\/lib\/(?:grading|store|tutor)/.test(f)) }).toEqual({ file, hits: [] });
    }
  });
});
