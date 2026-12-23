/**
 * v17 → v18 (P3d(pt)): pt-en progress keyed by its pack surfaces lands on the ids of the registry that ships with pt-vi.
 * v8 and v10 cannot do it: builds of `main` up to v17 have no pt registry and may already have written v17 progress.
 * RC3-era data (v3) passes every step and ends in the same state. A surface no pack teaches keeps a reversible legacy id.
 */
import { afterEach, describe, expect, test } from "bun:test";

import frozenMap from "../../../content/pt/lexemes.json";
import { getPack } from "../content";
import { idRegistryForLanguage, itemIdFor, surfaceFor } from "../learning/ids";
import { createEnvelope, runInvariants, stageImport } from "../persistence/backup-core";
import { learnerDataFromBlob } from "../persistence/learner";
import { __setMigrationFailureForTests, migrateProgress, V18_REKEYED_TARGETS, type PersistedProgress } from "../persistence/migrations";
import { buildReviewSessionDefinition } from "../session/sources";
import koFixture from "../__fixtures__/progress/v3-rc3-ko.json";
import ptFixture from "../__fixtures__/progress/v3-rc3-pt.json";

const NOW = new Date(Date.UTC(2026, 11, 22, 12));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const TOUCAN = `pt:legacy:${encodeURIComponent("o tucano")}`;
const REKEYED = ["pt:w:obrigado", "pt:w:gato", "pt:w:agua", "pt:w:de-nada", TOUCAN].sort();
const rc3 = (fixture: { state: unknown }) => clone(fixture.state) as unknown as PersistedProgress;

/** What a build without the registry left behind: migrated to its version, its word keys still the pack surfaces. */
function withoutRegistry(version: 15 | 17): PersistedProgress {
  const old = migrateProgress(rc3(ptFixture), 3, NOW, version);
  const surfaces = rc3(ptFixture).courses["pt-en"];
  return { ...old, courses: { ...old.courses, "pt-en": { ...old.courses["pt-en"], wordStats: surfaces.wordStats, srs: surfaces.srs } } };
}

afterEach(() => __setMigrationFailureForTests(null));

describe("v17 → v18: Portuguese re-key", () => {
  test("pt is the v18 target; the compiled pt registry is the frozen map", () => {
    expect([...V18_REKEYED_TARGETS]).toEqual(["pt"]);
    expect(idRegistryForLanguage("pt")?.surfaceToId).toEqual(frozenMap as Record<string, string>);
  });

  test("every pt-en pack word maps to a curated lexeme id, Portugal's o sumo to its own", () => {
    const words = getPack("pt-en").sections.flatMap((s) => s.units.flatMap((u) => u.words.map((w) => w.target)));
    expect(words.length).toBeGreaterThan(50);
    for (const w of words) expect(itemIdFor("pt-en", w).startsWith("pt:w:"), w).toBe(true);
    expect(itemIdFor("pt-en", "o sumo")).toBe("pt:w:sumo");
  });

  for (const [name, state, from] of [
    ["RC3 progress (v3)", () => rc3(ptFixture), 3],
    ["v15 progress of a build without the pt registry", () => withoutRegistry(15), 15],
    ["v17 progress of a build without the pt registry", () => withoutRegistry(17), 17],
  ] as const) {
    test(`${name}: every count lands on its id; an unknown surface keeps a reversible legacy id`, () => {
      const before = rc3(ptFixture).courses["pt-en"];
      const migrated = migrateProgress(state(), from, NOW);
      const out = migrated.courses["pt-en"];
      expect(Object.keys(out.wordStats).sort()).toEqual(REKEYED);
      expect(out.wordStats["pt:w:agua"]).toEqual(before.wordStats["a água"]);
      expect(out.wordStats[TOUCAN]).toEqual(before.wordStats["o tucano"]);
      expect(surfaceFor("pt-en", TOUCAN)).toBe("o tucano");
      expect(out.srs?.["pt:w:agua"]).toEqual(before.srs?.["a água"]);
      expect(out.srs?.[TOUCAN]).toEqual(before.srs?.["o tucano"]);
      expect(Object.keys(out.srs ?? {})).toHaveLength(Object.keys(before.srs ?? {}).length);
      expect(out.xp).toBe(before.xp);
      expect(out.completedLessons).toEqual(before.completedLessons);
      expect(runInvariants(migrated, NOW)).toEqual([]);
    });
  }

  test("another language is left alone; the step is idempotent; the failure seam propagates", () => {
    const ko17 = migrateProgress(rc3(koFixture), 3, NOW, 17);
    expect(migrateProgress(clone(ko17), 17, NOW)).toEqual(ko17);
    const once = migrateProgress(rc3(ptFixture), 3, NOW);
    expect(migrateProgress(clone(once), 17, NOW)).toEqual(once);
    __setMigrationFailureForTests(18);
    expect(() => migrateProgress(clone(ko17), 17, NOW)).toThrow();
  });

  test("RC3, v15 and v17 backups with pt-en progress import re-keyed; a v18 backup round-trips", () => {
    for (const [state, version] of [[rc3(ptFixture), 3], [withoutRegistry(15), 15], [withoutRegistry(17), 17], [migrateProgress(rc3(ptFixture), 3, NOW), 18]] as const) {
      const staged = stageImport(JSON.stringify(createEnvelope(state, learnerDataFromBlob(state), version, NOW)), NOW);
      expect(staged.ok, `v${version}`).toBe(true);
      if (staged.ok) expect(Object.keys(staged.state.courses["pt-en"].wordStats).sort(), `v${version}`).toEqual(REKEYED);
    }
  });

  test("the legacy review queue of pt-en shows its own pack word", () => {
    const pool = getPack("pt-en").sections.flatMap((s) => s.units.flatMap((u) => u.words));
    const due = { interval: 1, ease: 2.5, dueAt: NOW.getTime() - 86_400_000, streak: 1 };
    const def = buildReviewSessionDefinition({ courseId: "pt-en", course: { srs: { "pt:w:agua": due }, cards: undefined }, pool, now: NOW.getTime() });
    expect(def.steps).toHaveLength(1);
    const step = def.steps[0];
    expect(step.type === "exercise" ? step.evidence?.itemId : "").toBe("pt:w:agua");
    expect(JSON.stringify(step)).toContain("a água");
  });
});
