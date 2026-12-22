/**
 * The AI-tutor seam + practice entries (P9 §50-§64):
 *
 *  - P5f: the AI help is not part of a build unless EXPO_PUBLIC_TUTOR=1,
 *    and no build configuration here sets it.
 *  - §69 "AI cannot grade": nothing in the grading, assessment, learning,
 *    session, exam, trial, ear, writing, speech or interaction layers
 *    imports the tutor module, and the tutor imports none of them — the
 *    import graph makes tutor influence on any score, scheduler write,
 *    placement or attempt structurally impossible.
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

  function sourceFiles(path: string): string[] {
    const stats = statSync(path, { throwIfNoEntry: false });
    if (!stats) return [];
    if (stats.isFile()) return [path];
    return readdirSync(path).flatMap((f) => (/\.tsx?$/.test(f) || statSync(join(path, f)).isDirectory() ? sourceFiles(join(path, f)) : []));
  }

  const IMPORTS_TUTOR = /(?:from|import|require\()\s*["'][^"']*tutor/;

  test("no grading/assessment/learning/session module imports the tutor", () => {
    expect(IMPORTS_TUTOR.test('const x = require("../tutor/client")')).toBe(true);
    for (const root of FORBIDDEN_IMPORTERS) {
      for (const file of sourceFiles(root)) {
        const source = readFileSync(file, "utf8");
        expect({ file, importsTutor: IMPORTS_TUTOR.test(source) }).toEqual({
          file,
          importsTutor: false,
        });
      }
    }
  });

  test("the tutor imports none of them, nor the learner's data (a type is no import)", () => {
    const own = [...sourceFiles("src/lib/tutor"), ...sourceFiles("src/components/tutor")];
    expect(own.length).toBeGreaterThan(5);
    for (const file of own) {
      const found = readFileSync(file, "utf8").match(/^import (?!type )[^;]*from\s+["'][^"']*\/(?:grading|store|assessment|learning|session|exam|trial|ear|speech|persistence|backup|srs)(?:\/[^"']*)?["']/gm);
      expect({ file, found }).toEqual({ file, found: null });
    }
  });

  test("a screen reaches the AI help through its gate only", () => {
    const users = [...sourceFiles("src/app"), ...sourceFiles("src/components")].filter((f) => !f.startsWith("src/components/tutor/") && IMPORTS_TUTOR.test(readFileSync(f, "utf8")));
    for (const file of users.filter((f) => f !== "src/app/tutor.tsx")) {
      const from = [...readFileSync(file, "utf8").matchAll(/from\s+["']([^"']*tutor[^"']*)["']/g)].map((m) => m[1]);
      expect({ file, from }).toEqual({ file, from: [...from].fill("@/components/tutor/gate").slice(0, 1) });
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
