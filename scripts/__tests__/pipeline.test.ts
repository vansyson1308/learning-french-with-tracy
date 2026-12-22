import { describe, expect, test } from "bun:test";
import path from "path";
import { existsSync, readFileSync } from "fs";

import { PackSchema, SourceRegistrySchema } from "../../content/schema";
import { FR_LEXEME_IDS } from "../../src/lib/learning/ids-fr";
import { audioKeyHash, checkAudio, loadBaselineGroups, MockTtsProvider, type AudioSpec } from "../lib/audio";
import { courseLangOf, demotePendingAudio, pendingAudioLangs } from "../lib/audio-pending";
import {
  assertGeneratedTarget,
  canonicalJson,
  compileAll,
  listCourseSources,
  readJson,
  safeResolve,
  validateContent,
  validateExercise,
  validateRegistry,
} from "../lib/pipeline";

function sourcePack(courseId: string) {
  return PackSchema.parse(readJson(`content/courses/${courseId}.json`));
}

/** Deep-clone with every gradeTargets field removed. */
function stripGradeTargets(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripGradeTargets);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === "gradeTargets") continue;
      out[k] = stripGradeTargets(v);
    }
    return out;
  }
  return value;
}

describe("content validation (current tree)", () => {
  test("all sources, the fr map, catalog and registry validate cleanly", () => {
    // Missing audio of a pending language waits for its own run (audio workflow only: scripts/lib/audio-pending.ts).
    const { errors } = demotePendingAudio(validateContent().errors, courseLangOf, pendingAudioLangs());
    expect(errors).toEqual([]);
  }, 30_000);

  test("registry provenance covers every course source and the audio tree", () => {
    expect(validateRegistry().errors).toEqual([]);
  });
});

describe("schema strictness (the do-not-guess gate)", () => {
  const minimal = () => JSON.parse(JSON.stringify(sourcePack("de-en")));

  test("unknown fields are rejected, not silently dropped", () => {
    const bad = minimal();
    bad.sections[0].units[0].lessons[0].exercises[0].typo = true;
    expect(PackSchema.safeParse(bad).success).toBe(false);
  });

  test("wrong enum values and missing fields are rejected", () => {
    const bad = minimal();
    bad.sections[0].units[0].lessons[0].exercises[0].mode = "backwards";
    expect(PackSchema.safeParse(bad).success).toBe(false);
    const missing = minimal();
    delete missing.targetCode;
    expect(PackSchema.safeParse(missing).success).toBe(false);
  });

  test("a non-allowlisted license cannot be registered — DO NOT INGEST is structural", () => {
    const registry = JSON.parse(
      readFileSync(safeResolve("content/sources/registry.json"), "utf8")
    );
    registry.sources[0].license = "proprietary-unclear";
    expect(SourceRegistrySchema.safeParse(registry).success).toBe(false);
    registry.sources[0].license = "CC-BY-NC-4.0"; // NonCommercial: also not allowlisted
    expect(SourceRegistrySchema.safeParse(registry).success).toBe(false);
  });
});

describe("compiler: round-trip and determinism", () => {
  const { files, coverage } = compileAll();
  const byPath = new Map(files.map((f) => [f.relPath, f.contents]));

  test("every generated artifact matches what is committed (no drift)", () => {
    for (const f of files) {
      expect(readFileSync(safeResolve(f.relPath), "utf8")).toBe(f.contents);
    }
  });

  /** The build-only pack fields the compiler strips from the runtime pack. */
  const shippedShape = (pack: ReturnType<typeof sourcePack>) => {
    const { frozenExerciseIds: _frozen, testOnly: _testOnly, ...shipped } = pack;
    return shipped;
  };

  test("packs without a stable-id registry compile byte-identical to their sources", () => {
    for (const file of listCourseSources()) {
      const courseId = file.replace(/\.json$/, "");
      const source = sourcePack(courseId);
      if (existsSync(safeResolve(`content/${source.targetCode}/lexemes.json`))) continue;
      const root = source.testOnly ? "src/content/test-only/packs" : "src/content/packs";
      const compiled = byPath.get(`${root}/${courseId}.json`);
      expect(compiled).toBe(canonicalJson(shippedShape(source)));
      expect(compiled!.includes("gradeTargets")).toBe(false);
    }
  });

  test("fr-en is semantically identical to its source once gradeTargets is stripped", () => {
    const compiled = JSON.parse(byPath.get("src/content/packs/fr-en.json")!);
    expect(stripGradeTargets(compiled)).toEqual(shippedShape(sourcePack("fr-en")));
  });

  test("a test-only pack compiles into src/content/test-only, never next to the shipped packs", () => {
    expect(byPath.has("src/content/test-only/packs/xx-en.json")).toBe(true);
    expect(byPath.has("src/content/packs/xx-en.json")).toBe(false);
    const catalog = JSON.parse(byPath.get("src/content/catalog.json")!) as { courses: { id: string; nativeCode: string }[] };
    expect(catalog.courses.map((c) => c.id)).not.toContain("xx-en");
    // P2b: the catalogue carries one course per (target, native) — French
    // is explained in English and in Vietnamese, Spanish (P3d), German (P3d(de)), Italian (P3d(it)), Japanese (P4c), Chinese (P4d), Korean (P4e) and Portuguese (P3d(pt)) too.
    // English (P4f) exists from Vietnamese only.
    expect(catalog.courses.filter((c) => c.nativeCode !== "en").map((c) => c.id)).toEqual(["de-vi", "en-vi", "es-vi", "fr-vi", "it-vi", "ja-vi", "ko-vi", "pt-vi", "zh-vi"]);
  });

  test("compiling twice yields identical bytes (deterministic)", () => {
    const again = compileAll();
    expect(again.files).toEqual(files);
  });

  test("packs index lists every shipped course (and only those) and stays generated-only", () => {
    const index = byPath.get("src/content/packs/index.ts")!;
    expect(index.startsWith("// Generated by scripts/compile-content.ts")).toBe(true);
    for (const file of listCourseSources()) {
      const courseId = file.replace(/\.json$/, "");
      if (sourcePack(courseId).testOnly) expect(index).not.toContain(`"${courseId}"`);
      else expect(index).toContain(`"${courseId}"`);
    }
  });

  test("gradeTargets coverage: exactly the unambiguous French exercises", () => {
    const fr = coverage["fr-en"];
    expect(fr.withGradeTargets).toBe(256);
    expect(fr.total).toBe(604); // 411 S1-2 + 104 S3 + 34 S4 + 24 S5 + 31 S6
    // Unit D's 19 number-spelling selects and Unit E's 9 meta-linguistic
    // rule selects deliberately carry NO targets — numbers and rule
    // recognition never touch FSRS (§79, §88). Every Section-3/4 word-level
    // select/match carries targets; comprehension types never do (below),
    // and speak types grade cards through evidenceLexemeRefs instead.
    // Section-6's 13 phrase-comprehension selects carry no targets either:
    // their prompts are whole conversational lines, not single lexemes.
    expect(fr.byType["select"]).toEqual({ total: 271, withGradeTargets: 230 });
    expect(fr.byType["speakRepetition"].withGradeTargets).toBe(0);
    expect(fr.byType["speakProduction"].withGradeTargets).toBe(0);
    expect(fr.byType["match"]).toEqual({ total: 26, withGradeTargets: 26 });
    expect(fr.byType["wordBank"].withGradeTargets).toBe(0);
    expect(fr.byType["typeAnswer"].withGradeTargets).toBe(0);
    expect(fr.byType["fillBlank"].withGradeTargets).toBe(0);
    // P7 §75: sentence/passage comprehension NEVER creates lexical cards —
    // the reception exercise types carry no gradeTargets by design.
    expect(fr.byType["listeningComprehension"]).toEqual({ total: 35, withGradeTargets: 0 });
    expect(fr.byType["readingComprehension"]).toEqual({ total: 24, withGradeTargets: 0 });
    expect(fr.byType["dictation"]).toEqual({ total: 7, withGradeTargets: 0 });
    // Only languages with a stable-id registry ever get gradeTargets: the
    // legacy packs none, the synthetic test language its two mapped words.
    // The Vietnamese-native French course is the same curriculum: identical
    // grade-target coverage (P2b).
    expect(coverage["fr-vi"]).toEqual(fr);
    for (const [courseId, row] of Object.entries(coverage)) {
      if (courseId === "fr-en" || courseId === "fr-vi") continue;
      // P3a: Spanish has an id registry, so its unambiguous selects (240) and matches (40) carry targets;
      // P3d/P3e: es-vi's unambiguous selects and matches (248 after the P3e lesson fill).
      // P3d(de), P3d(it): German and Italian have id registries, so the unambiguous selects and matches of both editions carry targets.
      // P4b stage 4: the synthetic CJK variant xc-en has an id registry too (one select, one match).
      // P4c: Japanese has an id registry from its lexicon on, so ja-en's unambiguous selects and matches carry targets, and ja-vi's
      // (262: Section 1 has no kana typing, and 7 of its former typed answers are now one-word selects).
      // P4d: Chinese has an id registry from its lexicon on, so zh-en's unambiguous selects and matches carry targets; zh-vi (promoted) too.
      // P4e: Korean likewise (ko-en, ko-vi). P3d(pt): and Portuguese (pt-en, pt-vi).
      const expected: Record<string, number> = { "xx-en": 2, "xc-en": 2, "es-en": 280, "es-vi": 248, "de-en": 140, "de-vi": 196, "it-en": 140, "it-vi": 195, "en-vi": 190, "ja-en": 137, "ja-vi": 262, "zh-en": 140, "zh-vi": 276, "ko-en": 140, "ko-vi": 264, "pt-en": 140, "pt-vi": 546 };
      expect({ courseId, targets: row.withGradeTargets }).toEqual({ courseId, targets: expected[courseId] ?? 0 });
    }
  });

  test("every emitted gradeTarget is a Phase-1 lexeme id", () => {
    const known = new Set(Object.values(FR_LEXEME_IDS));
    const compiled = JSON.parse(byPath.get("src/content/packs/fr-en.json")!);
    let seen = 0;
    for (const section of compiled.sections)
      for (const unit of section.units)
        for (const lesson of unit.lessons)
          for (const e of lesson.exercises)
            for (const id of e.gradeTargets ?? []) {
              seen += 1;
              expect(known.has(id)).toBe(true);
            }
    expect(seen).toBeGreaterThanOrEqual(140);
  });

  test("the French id handoff: content source equals the runtime map", () => {
    expect(readJson("content/fr/lexemes.json")).toEqual({ ...FR_LEXEME_IDS });
  });

  test("ATTRIBUTIONS.md preserves-notices language and lists every source", () => {
    const md = byPath.get("ATTRIBUTIONS.md")!;
    expect(md).toContain("never replaces");
    expect(md).toContain("LICENSE");
    expect(md).toContain("Lingo Lessons");
    expect(md).toContain("ts-fsrs");
  });
});

describe("pipeline security", () => {
  test("safeResolve rejects traversal out of the repository", () => {
    expect(() => safeResolve("../outside.txt")).toThrow(/escapes/);
    expect(() => safeResolve("content", "../../..", "etc", "passwd")).toThrow(/escapes/);
    // Checkout-name agnostic: the Windows build checkout lives at C:\src\lft.
    expect(safeResolve("content/courses")).toBe(path.join(safeResolve("."), "content", "courses"));
  });

  test("writes are refused outside the declared generated targets", () => {
    expect(() => assertGeneratedTarget("src/lib/store.ts")).toThrow(/generated/);
    expect(() => assertGeneratedTarget("assets/audio/fr/x.mp3")).toThrow(/generated/);
    expect(() => assertGeneratedTarget("content/courses/fr-en.json")).toThrow(/generated/);
    expect(() => assertGeneratedTarget("src/content/packs/fr-en.json")).not.toThrow();
    expect(() => assertGeneratedTarget("ATTRIBUTIONS.md")).not.toThrow();
  });
});

describe("audio foundation", () => {
  const spec: AudioSpec = {
    language: "fr-FR",
    text: "le pain",
    voice: "fr-neutral-1",
    provider: "mock",
    rate: 1,
    pipelineVersion: 1,
  };

  test("audioKeyHash: pinned golden vector, 16 hex chars", () => {
    expect(audioKeyHash(spec)).toBe("f4a020345a9edd7b");
    expect(audioKeyHash(spec)).toMatch(/^[0-9a-f]{16}$/);
  });

  test("every spec field changes the key (cache-invalidation contract)", () => {
    const base = audioKeyHash(spec);
    expect(audioKeyHash({ ...spec, text: "le pain " })).not.toBe(base);
    expect(audioKeyHash({ ...spec, language: "fr-CA" })).not.toBe(base);
    expect(audioKeyHash({ ...spec, voice: "fr-neutral-2" })).not.toBe(base);
    expect(audioKeyHash({ ...spec, provider: "other" })).not.toBe(base);
    expect(audioKeyHash({ ...spec, rate: 0.8 })).not.toBe(base);
    expect(audioKeyHash({ ...spec, pipelineVersion: 2 })).not.toBe(base);
  });

  test("MockTtsProvider is deterministic and spec-sensitive (never networked)", async () => {
    const provider = new MockTtsProvider();
    const a = await provider.synthesize(spec);
    const b = await provider.synthesize(spec);
    expect(a.bytes).toEqual(b.bytes);
    expect(Array.from(a.bytes.slice(0, 4))).toEqual([172, 194, 126, 215]);
    const other = await provider.synthesize({ ...spec, text: "l'eau" });
    expect(other.bytes).not.toEqual(a.bytes);
  });

  test("the audio baseline verifies every pinned file and the manifest", () => {
    // The baseline is re-blessed only by deliberate provenance decisions
    // (V1 publication: untraceable ja/ko recordings removed, then every
    // course regenerated from license-gated voices), so the count comes from
    // the committed baseline itself, never a literal.
    // P3b: one baseline file per language group under content/audio/baseline/.
    const baseline = loadBaselineGroups();
    const result = checkAudio();
    expect(result.errors).toEqual([]);
    expect(baseline.groups.length).toBeGreaterThan(0);
    expect(Object.keys(baseline.files).length).toBeGreaterThan(0);
    expect(result.checkedFiles).toBe(Object.keys(baseline.files).length);
  });
});

describe("number-drill engine agreement (§75-80)", () => {
  const errorsFor = (e: unknown): string[] => {
    const out: string[] = [];
    validateExercise("fr-en", e as Parameters<typeof validateExercise>[1], (m) => out.push(m));
    return out;
  };

  test("an engine-agreeing produceTarget drill passes", () => {
    expect(
      errorsFor({
        type: "typeAnswer",
        id: "n1",
        mode: "produceTarget",
        prompt: "21",
        answer: "vingt et un",
        alternatives: ["vingt-et-un"],
      })
    ).toEqual([]);
  });

  test("a drifted produceTarget answer fails", () => {
    expect(
      errorsFor({
        type: "typeAnswer",
        id: "n2",
        mode: "produceTarget",
        prompt: "80",
        answer: "quatre-vingt", // missing the bare -s
        alternatives: [],
      }).join("\n")
    ).toContain("engine spelling");
  });

  test("missing rectified alternatives fail", () => {
    expect(
      errorsFor({
        type: "typeAnswer",
        id: "n3",
        mode: "produceTarget",
        prompt: "71",
        answer: "soixante et onze",
        alternatives: [], // must also accept soixante-et-onze
      }).join("\n")
    ).toContain("engine spelling");
  });

  test("a digit→word select keying the wrong spelling fails", () => {
    expect(
      errorsFor({
        type: "select",
        id: "n4",
        mode: "targetToNative",
        prompt: "81",
        options: [
          { text: "quatre-vingt et un" }, // no et in the 80s
          { text: "quatre-vingts" },
          { text: "quatre-vingt-onze" },
          { text: "soixante et un" },
        ],
        correct: 0,
      }).join("\n")
    ).toContain('must key "quatre-vingt-un"');
  });

  test("non-numeric prompts are untouched by the rule", () => {
    expect(
      errorsFor({
        type: "typeAnswer",
        id: "n5",
        mode: "produceTarget",
        prompt: "the water",
        answer: "l'eau",
        alternatives: [],
      })
    ).toEqual([]);
  });
});
