/**
 * The AI-tutor seam + practice entries (P9 §50-§64):
 *
 *  - P5f: the AI help is not part of a build unless EXPO_PUBLIC_TUTOR=1,
 *    and no build configuration here sets it.
 *  - §69 "AI cannot grade": no file of the grading, assessment, learning,
 *    session, exam, trial, ear, writing, speech or interaction layers can
 *    load the tutor through any chain of imports (import-graph.ts), and the
 *    whole app touches it in four listed places. What the gate's components
 *    are given has no way back: they take no callback.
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
import { TUTOR_BUILT } from "../tutor/flag";
import type { TutorTask } from "../tutor/provider";
import {
  buildConversationPracticeSessionDefinition,
  buildWritingPracticeSessionDefinition,
} from "../session/sources";
import { interactionScenarioFor } from "../interaction/content";
import { importGraph, sourceFiles } from "./import-graph";

describe("the AI help is off by default (P5f)", () => {
  const read = (path: string) => readFileSync(path, "utf8");

  test("this build has none, and no build configuration turns it on", () => {
    expect(TUTOR_BUILT).toBe(false);
    const configs = ["package.json", "eas.json", "app.json", ...readdirSync(".github/workflows").map((f) => join(".github/workflows", f)), ...readdirSync(".").filter((f) => /^\.env/.test(f))];
    const on = configs.filter((path) => read(path).includes("EXPO_PUBLIC_TUTOR"));
    // Turning it on is the owner's decision, and then the secure store must come with it (release/TUTOR.md).
    const hasStore = "expo-secure-store" in (JSON.parse(read("package.json")) as { dependencies: Record<string, string> }).dependencies;
    expect({ on: on.length > 0, hasStore }).toEqual({ on: false, hasStore: false });
  });

  test("the mock is deterministic, structured, and never a verdict (§56/§61)", async () => {
    const mock = new MockTutorProvider();
    const task: TutorTask = { kind: "hints", targetLanguage: "French", explainIn: "English", instruction: "Write a note to Paul.", missing: ["the train time"], text: "Salut Paul" };
    const first = await mock.ask(task);
    expect(first).toEqual(await mock.ask(task));
    // Structured feedback carries no score-like fields at all.
    expect(first).toEqual({ ok: true, feedback: { kind: "hints", hints: [{ quote: "", hint: "the train time" }] } });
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
    "src/lib/exam",
    "src/lib/trial",
    // P5g, on its own branch: a folder that is not there yet has no files to check.
    "src/lib/ear",
    "src/lib/reception",
    "src/lib/stories",
    "src/lib/grammar",
    "src/lib/persistence",
    "src/lib/backup.ts",
    "src/lib/review-builder.ts",
    "src/lib/srs.ts",
  ];

  /** The AI help's own files. */
  const isTutor = (file: string) => /^src\/(?:lib|components)\/tutor\/|^src\/app\/tutor\.tsx$/.test(file);
  type Graph = ReturnType<typeof importGraph>;
  const graph = importGraph();
  const roots = (graph: Graph) => FORBIDDEN_IMPORTERS.flatMap(sourceFiles).filter((file) => [...graph.reaches(file)].some(isTutor));
  /** Every load that crosses into the AI help, in the whole app. */
  const doors = (graph: Graph, more: string[] = []) =>
    [...sourceFiles("src"), ...more].filter((file) => !isTutor(file)).flatMap((file) => graph.loads(file).files.filter(isTutor).map((to) => `${file} -> ${to}`)).sort();
  const DOORS = [
    "src/app/(tabs)/profile.tsx -> src/components/tutor/gate.tsx",
    "src/components/exercises/guided-writing.tsx -> src/components/tutor/gate.tsx",
    "src/components/session/session-screen.tsx -> src/components/tutor/gate.tsx",
    // The policy shown is the one of this build: a constant and a text.
    "src/lib/privacy-policy.ts -> src/lib/tutor/flag.ts",
    "src/lib/privacy-policy.ts -> src/lib/tutor/policy.ts",
  ];

  test("no grading, assessment, learning, session, exam or store file can load the tutor, by any chain of imports", () => {
    // Every root is there, but for the folder of a branch that is not merged yet.
    expect(FORBIDDEN_IMPORTERS.filter((root) => sourceFiles(root).length === 0 && root !== "src/lib/ear")).toEqual([]);
    expect(roots(graph)).toEqual([]);
  });

  test("the whole app loads the tutor in four known places and through its gate only", () => {
    expect(doors(graph)).toEqual(DOORS);
  });

  test("no file hides what it loads (a computed path would blind this test)", () => {
    expect(sourceFiles("src").flatMap((file) => graph.loads(file).opaque.map((what) => `${file}: ${what}`))).toEqual([]);
  });

  test("the walker sees what fooled the text search before it", () => {
    const source = (file: string) => readFileSync(file, "utf8");
    const grading = "src/lib/grading.ts";
    // 1. A dynamic import, below the first lines, with a comment in it.
    for (const line of ['void import("./tutor/client");', "void import(/* later */ `./tutor/client`);", 'const c = require("@/lib/tutor/client");', 'import c = require("./tutor/client");', 'export * from "./tutor/client";', 'import { type Vendor, VENDORS } from "./tutor/remote";']) {
      expect({ line, seen: roots(importGraph({ [grading]: `${source(grading)}\n${line}` })).includes(grading) }).toEqual({ line, seen: true });
    }
    // 2. A helper with a harmless name between the two.
    const helper = { "src/lib/words-helper.ts": 'export { createTutorClient as words } from "./tutor/client";', [grading]: `import { words } from "./words-helper";\n${source(grading)}` };
    expect(roots(importGraph(helper))).toContain(grading);
    expect(doors(importGraph(helper), ["src/lib/words-helper.ts"])).toContain("src/lib/words-helper.ts -> src/lib/tutor/client.ts");
    // 3. A component that goes round the gate.
    const rule = "src/components/session/rule-help.tsx";
    expect(doors(importGraph({ [rule]: `${source(rule)}\nconst x = require("@/lib/tutor/client");` }))).toContain(`${rule} -> src/lib/tutor/client.ts`);
    // A path it cannot read is an error, a type is not a load.
    for (const line of ['void import("./tut" + "or/client");', "const r = require;", 'import "./not-there";']) expect(importGraph({ "src/lib/x.ts": line }).loads("src/lib/x.ts").opaque.length).toBe(1);
    for (const line of ['import type { Vendor } from "./tutor/remote";', 'import { type Vendor } from "./tutor/remote";', 'let v: import("./tutor/remote").Vendor;', '// import "./tutor/client"']) expect({ line, ...importGraph({ "src/lib/x.ts": line }).loads("src/lib/x.ts") }).toEqual({ line, files: [], opaque: [] });
  });

  test("the tutor loads none of them, nor the learner's data", () => {
    const JUDGE = /^src\/lib\/(?:grading|store|assessment|learning|session|exam|trial|ear|speech|persistence|backup|srs)(?:\/|[.-])/;
    const logic = sourceFiles("src/lib/tutor");
    expect(logic.length).toBeGreaterThan(5);
    // Through the language rules: the French numbers, a table without state.
    for (const file of logic) expect({ file, judges: [...graph.reaches(file)].filter((f) => JUDGE.test(f) && f !== "src/lib/learning/french-numbers.ts") }).toEqual({ file, judges: [] });
    // The buttons draw on a screen, so they reach the display language in the store; they load no judge themselves.
    for (const file of [...sourceFiles("src/components/tutor"), "src/app/tutor.tsx"]) expect({ file, judges: graph.loads(file).files.filter((f) => JUDGE.test(f)) }).toEqual({ file, judges: [] });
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
