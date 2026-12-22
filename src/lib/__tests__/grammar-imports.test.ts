/**
 * P5e: the grammar rules describe a mistake AFTER the verdict. Nothing that gives a verdict, a score or a scheduler
 * decision may read them, so a detector can never change one: the import graph makes it impossible.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, statSync } from "fs";
import { dirname, join, relative } from "path";

const ROOT = join(import.meta.dir, "..", "..", "..");
const LIB = join(ROOT, "src/lib");

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === "__tests__" || f === "__fixtures__" ? [] : files(p);
    return /\.tsx?$/.test(f) ? [p] : [];
  });

function resolve(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? join(ROOT, "src", spec.slice(2)) : spec.startsWith(".") ? join(dirname(from), spec) : null;
  if (base === null) return null;
  return [`${base}.ts`, `${base}.tsx`, join(base, "index.ts"), base].find((p) => existsSync(p) && statSync(p).isFile()) ?? null;
}

/** Run-time imports only: a type has no behaviour. */
function importsOf(file: string): string[] {
  const text = readFileSync(file, "utf8").replace(/^\s*(?:import|export)\s+type\s[^;]*;/gm, "");
  return [...text.matchAll(/(?:from\s+|import\(\s*|require\(\s*|import\s+)["']([^"']+)["']/g)].map((m) => resolve(file, m[1]!)).filter((p): p is string => p !== null);
}

const reaches = (start: string, seen = new Set<string>()): Set<string> => {
  if (seen.has(start)) return seen;
  seen.add(start);
  if (/\.tsx?$/.test(start) && !start.includes("/src/content/")) importsOf(start).forEach((p) => reaches(p, seen));
  return seen;
};

const JUDGES = [
  "grading.ts",
  "session/reducer.ts",
  "session/evidence.ts",
  "learning/evidence.ts",
  "learning/evidence-gate.ts",
  "learning/engine.ts",
  ...["assessment", "writing", "speech", "exam"].flatMap((d) => (existsSync(join(LIB, d)) ? files(join(LIB, d)).map((f) => relative(LIB, f)) : [])),
];

describe("no verdict can read a grammar rule", () => {
  for (const judge of JUDGES) {
    test(judge, () => {
      const start = join(LIB, judge);
      expect(existsSync(start)).toBe(true);
      expect([...reaches(start)].map((f) => relative(LIB, f)).filter((f) => f.startsWith("grammar/"))).toEqual([]);
    });
  }

  test("the detectors import no verdict, no store and no tutor", () => {
    const seen = new Set(files(join(LIB, "grammar")).filter((f) => /\/(?:detect|answers)\.ts$/.test(f)).flatMap((f) => [...reaches(f)]));
    expect([...seen].map((f) => relative(LIB, f)).filter((f) => /^(?:grading|store|tutor)/.test(f))).toEqual([]);
  });
});
