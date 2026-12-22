/**
 * v9 → v10 (P4e): ko-en and zh-en progress keyed by its pack surfaces lands on the ids of the registries that ship with
 * ko-vi and zh-vi. v8 cannot do it: a build of `main` made between v8 and here (RC5, the D-16 closed test) may already
 * have written v9 progress without those registries. RC3-era data (v3) passes both steps and ends in the same state.
 * Every ko-en word is a ko-vi lexeme; a surface no pack teaches keeps a reversible legacy id, never dropped.
 */
import { afterEach, describe, expect, test } from "bun:test";

import koLexicon from "../../../content/ko/lexicon/lexemes.json";
import frozenMap from "../../../content/ko/lexemes.json";
import { getPack } from "../content";
import { idRegistryForLanguage, itemIdFor, surfaceFor } from "../learning/ids";
import { createEnvelope, runInvariants, stageImport } from "../persistence/backup-core";
import { learnerDataFromBlob } from "../persistence/learner";
import { __setMigrationFailureForTests, migrateProgress, PERSIST_VERSION, V10_REKEYED_TARGETS, type PersistedProgress } from "../persistence/migrations";
import { buildReviewSessionDefinition } from "../session/sources";
import koFixture from "../__fixtures__/progress/v3-rc3-ko.json";
import zhFixture from "../__fixtures__/progress/v3-rc3-zh.json";

const NOW = new Date(Date.UTC(2026, 11, 22, 12));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const PANDA = `ko:legacy:${encodeURIComponent("판다")}`;
const REKEYED = ["ko:w:gamsahamnida", "ko:w:goyang-i", "ko:w:mul", "ko:w:saekki-goyang-i", PANDA].sort();
const rc3 = (fixture: { state: unknown }) => clone(fixture.state) as unknown as PersistedProgress;

/** What a v9 build without the registry left behind: migrated to v9, its word keys still the pack surfaces. */
function v9WithoutRegistry(fixture: { state: unknown }, courseId: string): PersistedProgress {
  const at9 = migrateProgress(rc3(fixture), 3, NOW, 9);
  const surfaces = rc3(fixture).courses[courseId];
  return { ...at9, courses: { ...at9.courses, [courseId]: { ...at9.courses[courseId], wordStats: surfaces.wordStats, srs: surfaces.srs } } };
}

afterEach(() => __setMigrationFailureForTests(null));

describe("v9 → v10: Korean and Chinese re-key", () => {
  test("ko and zh are the v10 targets; the compiled ko registry is the frozen map", () => {
    expect(PERSIST_VERSION).toBe(14);
    expect([...V10_REKEYED_TARGETS].sort()).toEqual(["ko", "zh"]);
    expect(idRegistryForLanguage("ko")?.surfaceToId).toEqual(frozenMap as Record<string, string>);
    expect((koLexicon as { lexemes: { legacySurfaces?: string[] }[] }).lexemes.some((l) => l.legacySurfaces?.length)).toBe(false);
  });

  test("every ko-en pack word maps to a curated ko-vi lexeme id", () => {
    const words = getPack("ko-en").sections.flatMap((s) => s.units.flatMap((u) => u.words.map((w) => w.target)));
    expect(words.length).toBeGreaterThan(50);
    for (const w of words) expect(itemIdFor("ko-en", w).startsWith("ko:w:"), w).toBe(true);
  });

  for (const [name, state, from] of [
    ["RC3 progress (v3)", () => rc3(koFixture), 3],
    ["v9 progress of a build without the ko registry", () => v9WithoutRegistry(koFixture, "ko-en"), 9],
  ] as const) {
    test(`${name}: every count lands on its id; an unknown surface keeps a reversible legacy id`, () => {
      const before = rc3(koFixture).courses["ko-en"];
      const migrated = migrateProgress(state(), from, NOW);
      const out = migrated.courses["ko-en"];
      expect(Object.keys(out.wordStats).sort()).toEqual(REKEYED);
      expect(out.wordStats["ko:w:mul"]).toEqual(before.wordStats["물"]);
      expect(out.wordStats["ko:w:saekki-goyang-i"]).toEqual(before.wordStats["새끼 고양이"]);
      expect(out.wordStats[PANDA]).toEqual(before.wordStats["판다"]);
      expect(surfaceFor("ko-en", PANDA)).toBe("판다");
      expect(out.srs?.["ko:w:mul"]).toEqual(before.srs?.["물"]);
      expect(out.srs?.[PANDA]).toEqual(before.srs?.["판다"]);
      expect(Object.keys(out.srs ?? {})).toHaveLength(Object.keys(before.srs ?? {}).length);
      expect(out.xp).toBe(before.xp);
      expect(out.completedLessons).toEqual(before.completedLessons);
      expect(runInvariants(migrated, NOW)).toEqual([]);
    });
  }

  test("v9 zh-en progress of a build without the zh registry reaches the same ids as RC3 progress", () => {
    const viaV9 = migrateProgress(v9WithoutRegistry(zhFixture, "zh-en"), 9, NOW).courses["zh-en"];
    expect(viaV9).toEqual(migrateProgress(rc3(zhFixture), 3, NOW).courses["zh-en"]);
    expect(Object.keys(viaV9.wordStats)).toContain("zh:w:shui");
  });

  test("progress v8 already re-keyed passes v10 unchanged; the step is idempotent; the failure seam propagates", () => {
    const at9 = migrateProgress(rc3(zhFixture), 3, NOW, 9);
    expect(migrateProgress(clone(at9), 9, NOW, 10)).toEqual(at9);
    const once = migrateProgress(rc3(koFixture), 3, NOW);
    expect(migrateProgress(clone(once), 9, NOW)).toEqual(once);
    __setMigrationFailureForTests(10);
    expect(() => migrateProgress(clone(at9), 9, NOW)).toThrow();
  });

  test("RC3 and v9 backups with ko-en progress import re-keyed; a v10 backup round-trips", () => {
    for (const [state, version] of [[rc3(koFixture), 3], [v9WithoutRegistry(koFixture, "ko-en"), 9], [migrateProgress(rc3(koFixture), 3, NOW), 10]] as const) {
      const staged = stageImport(JSON.stringify(createEnvelope(state, learnerDataFromBlob(state), version, NOW)), NOW);
      expect(staged.ok, `v${version}`).toBe(true);
      if (staged.ok) expect(Object.keys(staged.state.courses["ko-en"].wordStats).sort(), `v${version}`).toEqual(REKEYED);
    }
  });

  test("the legacy review queue of ko-en shows its own pack word", () => {
    const pool = getPack("ko-en").sections.flatMap((s) => s.units.flatMap((u) => u.words));
    const due = { interval: 1, ease: 2.5, dueAt: NOW.getTime() - 86_400_000, streak: 1 };
    const def = buildReviewSessionDefinition({ courseId: "ko-en", course: { srs: { "ko:w:mul": due }, cards: undefined }, pool, now: NOW.getTime() });
    expect(def.steps).toHaveLength(1);
    const step = def.steps[0];
    expect(step.type === "exercise" ? step.evidence?.itemId : "").toBe("ko:w:mul");
    expect(JSON.stringify(step)).toContain("물");
  });
});
