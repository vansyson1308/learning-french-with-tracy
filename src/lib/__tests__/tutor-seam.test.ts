/**
 * The AI-tutor seam + practice entries (P9 §50-§64):
 *
 *  - Production tutor is DISABLED (§109) — no backend exists, the app
 *    makes no network requests of its own, no UI can render a tutor surface.
 *  - §69 "AI cannot grade": nothing in the grading, assessment, learning,
 *    session, writing, speech or interaction layers imports the tutor
 *    module — the import graph makes tutor influence on any score,
 *    scheduler write, placement or attempt structurally impossible.
 *  - P5g: the same for the ear lab: its results reach the store, the backup
 *    and its own screens, and nothing else.
 *  - §51: no model-vendor API key anywhere in the client source or app
 *    configuration.
 *  - §62-§63: writing practice serves only taught writing steps; the
 *    conversation entry serves exactly one NON-reserved scenario;
 *    both rotate deterministically.
 */
import { describe, expect, test } from "bun:test";

import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";

import { getPack } from "../content";
import { MockTutorProvider } from "../tutor/mock-provider";
import { DisabledTutorProvider, productionTutorProvider } from "../tutor/provider";
import {
  buildConversationPracticeSessionDefinition,
  buildWritingPracticeSessionDefinition,
} from "../session/sources";
import { interactionScenarioFor } from "../interaction/content";

describe("production tutor is disabled (§109)", () => {
  test("the production provider is the disabled one and refuses to explain", async () => {
    const provider = productionTutorProvider();
    expect(provider.id).toBe("disabled");
    expect(provider.available).toBe(false);
    expect(provider instanceof DisabledTutorProvider).toBe(true);
    await expect(
      provider.explain({
        kind: "writing",
        instruction: "n/a",
        learnerText: "n/a",
        deterministicFindings: [],
      })
    ).rejects.toThrow(/disabled/);
  });

  test("the mock is deterministic, structured, and never a verdict (§56/§61)", async () => {
    const mock = new MockTutorProvider();
    const context = {
      kind: "writing" as const,
      instruction: "Write a note to Paul.",
      learnerText: "Salut Paul",
      deterministicFindings: ["the train time"],
    };
    const first = await mock.explain(context);
    const second = await mock.explain(context);
    expect(first).toEqual(second);
    expect(first.explanations).toEqual([{ point: "the train time" }]);
    // Structured feedback carries no score-like fields at all.
    expect(Object.keys(first).sort()).toEqual([
      "encouragement",
      "explanations",
      "suggestions",
    ]);
  });
});

describe("§69: the import graph makes tutor grading impossible", () => {
  const FORBIDDEN_IMPORTERS = [
    "src/lib/grading.ts",
    "src/lib/store.ts",
    "src/lib/writing",
    "src/lib/speech",
    "src/lib/interaction",
    "src/lib/assessment",
    "src/lib/learning",
    "src/lib/session",
  ];

  function sourceFiles(path: string): string[] {
    const stats = statSync(path, { throwIfNoEntry: false });
    if (!stats) return [];
    if (stats.isFile()) return [path];
    return readdirSync(path)
      .filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"))
      .map((f) => join(path, f));
  }

  test("no grading/assessment/learning/session module imports the tutor", () => {
    for (const root of FORBIDDEN_IMPORTERS) {
      for (const file of sourceFiles(root)) {
        const source = readFileSync(file, "utf8");
        expect({ file, importsTutor: /from\s+["'].*tutor/.test(source) }).toEqual({
          file,
          importsTutor: false,
        });
      }
    }
  });

  test("no model-vendor API key appears in the client source or config (§51)", () => {
    const keyPattern = /(OPENAI_API_KEY|ANTHROPIC_API_KEY|sk-[A-Za-z0-9]{20})/;
    const roots = ["src", "app.json", "eas.json", "package.json"];
    const scan = (path: string) => {
      // This file necessarily spells the patterns it hunts for.
      if (path.endsWith("tutor-seam.test.ts")) return;
      const stats = statSync(path, { throwIfNoEntry: false });
      if (!stats) return;
      if (stats.isFile()) {
        if (!/\.(ts|tsx|js|json)$/.test(path)) return;
        const content = readFileSync(path, "utf8");
        expect({ path, hasKey: keyPattern.test(content) }).toEqual({ path, hasKey: false });
        return;
      }
      for (const entry of readdirSync(path)) scan(join(path, entry));
    };
    for (const root of roots) scan(root);
  });
});

describe("P5g: the ear lab stays beside the course", () => {
  const all = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? (name === "__tests__" || name === "__fixtures__" ? [] : all(path)) : /\.tsx?$/.test(name) ? [path] : [];
    });
  const importsOf = (file: string): string[] => [...readFileSync(file, "utf8").matchAll(/(?:from|import|require)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1]!);
  const isEar = (from: string) => /(^|\/)ear(\/|$)/.test(from);
  /** They keep and move the results; none of them computes a review, a score, a trial or a level. */
  const KEEPERS = /^src\/lib\/(ear\/|persistence\/|store\.ts$|backup\.ts$)/;

  test("no other module of src/lib can read an ear result: not the schedule, XP, trials, exams or the level estimate", () => {
    const files = all("src/lib").filter((f) => !KEEPERS.test(f));
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((f) => importsOf(f).some(isEar))).toEqual([]);
  });

  /** `state.ear`, `{ ear } = state`, `state["ear"]`, `pick<…, "ear">`: the ways to the slice that need no import. */
  const readsEar = (source: string): boolean => {
    const code = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    return /\??\.\s*ear\b/.test(code) || /["'`]ear["'`]/.test(code) || /\{[^{}]*\bear\b[^{}]*\}\s*(?::[^=]+)?=/.test(code);
  };

  test("nor can one read it through the store", () => {
    for (const code of ['Object.keys(useProgress.getState().ear.contrasts)', "const { ear, streak } = useProgress.getState();", "const { ear: e } = s;", 's["ear"]', "s?.ear", 'type P = Pick<ProgressState, "ear">;', "useProgress((s) => s\n  .ear)", "function f({ ear }: ProgressState = x) {}"]) {
      expect({ code, reads: readsEar(code) }).toEqual({ code, reads: true });
    }
    for (const code of ["// s.ear is off limits", "year.earlier", 'from "../earth"', "const { year } = d;"]) expect({ code, reads: readsEar(code) }).toEqual({ code, reads: false });
    const files = all("src/lib").filter((f) => !KEEPERS.test(f));
    // Content and capability: that a course HAS an ear lab, not what somebody scored in it.
    const names = new Set(["src/lib/course-profile.ts", "src/lib/content-registry.ts"]);
    expect(files.filter((f) => !names.has(f) && readsEar(readFileSync(f, "utf8")))).toEqual([]);
    for (const f of names) expect(/getState|ProgressState|useProgress/.test(readFileSync(f, "utf8"))).toBe(false);
    // The screens and parts of a session, lesson, story, checkpoint or trial neither.
    const screens = [...all("src/app"), ...all("src/components")].filter((f) => !/^src\/(app|components)\/ear\//.test(f) && readsEar(readFileSync(f, "utf8")));
    // Today suggests it on one day a week; Practice asks only whether the course has one.
    expect(screens.sort()).toEqual(["src/app/(tabs)/practice.tsx", "src/app/(tabs)/today.tsx"]);
  });

  test("the ear lab knows days, content and the seeded dice, and nothing that grades", () => {
    const allowed = new Set(["../dates", "../review-builder", "../content-registry", "react", "react-native", "expo-audio"]);
    for (const file of all("src/lib/ear")) {
      expect({ file, other: importsOf(file).filter((from) => !from.startsWith("./") && !allowed.has(from)) }).toEqual({ file, other: [] });
    }
  });
});

describe("practice entries (§62-§63)", () => {
  test("writing practice serves only taught writing steps, capped and deterministic", () => {
    const pack = getPack("fr-en");
    const a = buildWritingPracticeSessionDefinition({ courseId: "fr-en", pack, seedKey: "2026-08-29" });
    const b = buildWritingPracticeSessionDefinition({ courseId: "fr-en", pack, seedKey: "2026-08-29" });
    expect(a.steps.map((s) => s.stepId)).toEqual(b.steps.map((s) => s.stepId));
    expect(a.steps.length).toBeGreaterThanOrEqual(1);
    expect(a.steps.length).toBeLessThanOrEqual(4);
    for (const step of a.steps) {
      if (step.type !== "exercise") throw new Error("writing practice has only exercises");
      expect(["guidedWriting", "simpleForm"]).toContain(step.exercise.type);
    }
    expect(a.completion).toBe("practice");
    expect(a.trackMistakes).toBe(false);
    // Rotation: some other day picks a different set eventually.
    const days = ["2026-08-30", "2026-08-31", "2026-09-01", "2026-09-02"];
    const rotated = days.some(
      (day) =>
        buildWritingPracticeSessionDefinition({ courseId: "fr-en", pack, seedKey: day })
          .steps.map((s) => s.stepId)
          .join() !== a.steps.map((s) => s.stepId).join()
    );
    expect(rotated).toBe(true);
  });

  test("conversation practice is ONE non-reserved scenario, deterministic per day", () => {
    const a = buildConversationPracticeSessionDefinition({ courseId: "fr-en", seedKey: "2026-08-29" });
    expect(a.steps.length).toBe(1);
    const step = a.steps[0];
    if (step.type !== "exercise" || step.exercise.type !== "interactionScenario") {
      throw new Error("conversation practice is one interaction step");
    }
    const scenario = interactionScenarioFor("fr-en", step.exercise.scenarioId)!;
    expect(scenario.reserved).toBe(false);
    expect(
      buildConversationPracticeSessionDefinition({ courseId: "fr-en", seedKey: "2026-08-29" }).steps[0].stepId
    ).toBe(step.stepId);
    const days = ["2026-08-30", "2026-08-31", "2026-09-01", "2026-09-02", "2026-09-03"];
    const rotated = days.some(
      (day) =>
        buildConversationPracticeSessionDefinition({ courseId: "fr-en", seedKey: day }).steps[0].stepId !==
        step.stepId
    );
    expect(rotated).toBe(true);
  });
});
