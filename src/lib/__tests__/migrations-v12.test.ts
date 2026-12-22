/**
 * v11 → v12 migration (P5a): `memoryFits` arrives, empty for every existing learner; a valid fit is kept and a broken one
 * falls back to the default schedule; nothing else changes; backups carry it, and a broken one never costs the backup.
 */
import { afterEach, describe, expect, test } from "bun:test";

import v11Fixture from "../__fixtures__/progress/v11-before-memory-fit.json";
import { FSRS_W } from "../learning/fsrs-defaults";
import { FIT_ENGINE, type MemoryFit } from "../learning/memory-fit";
import { createEnvelope, stageImport } from "../persistence/backup-core";
import { learnerDataFromBlob } from "../persistence/learner";
import { __setMigrationFailureForTests, migrateProgress, PERSIST_VERSION } from "../persistence/migrations";

const NOW = new Date(Date.UTC(2026, 11, 22, 12));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const v11 = () => clone(v11Fixture.state) as Parameters<typeof migrateProgress>[0] & Record<string, unknown>;
const fit: MemoryFit = { w: FSRS_W.map((w, i) => (i === 2 ? 3 : w)), engine: FIT_ENGINE, at: NOW.getTime(), reviews: 500, checkedOn: 100, lossBefore: 0.4, lossAfter: 0.35 };

afterEach(() => __setMigrationFailureForTests(null));

describe("v11 → v12: a schedule fitted to the learner", () => {
  test("PERSIST_VERSION is 18", () => expect(PERSIST_VERSION).toBe(18));

  test("an existing learner starts with the default schedule; nothing else changes", () => {
    const { memoryFits, ...rest } = migrateProgress(v11(), 11, NOW, 12);
    expect(memoryFits).toEqual({});
    expect(JSON.stringify(rest)).toBe(JSON.stringify(v11()));
  });

  test("a valid fit is kept; a broken one, or one of another engine, is dropped; idempotent", () => {
    const broken = { ...fit, w: fit.w.slice(1) };
    const state = { ...v11(), memoryFits: { fr: fit, ko: broken, ja: { ...fit, engine: "fsrs-7" }, de: null } };
    const once = migrateProgress(state, 11, NOW);
    expect(once.memoryFits).toEqual({ fr: fit });
    expect(migrateProgress(clone(once), 11, NOW)).toEqual(once);
  });

  test("the failure seam propagates", () => {
    __setMigrationFailureForTests(12);
    expect(() => migrateProgress(v11(), 11, NOW)).toThrow();
  });

  test("a v12 backup round-trips the fit; a v11 backup imports without one; a broken one is dropped, never the backup", () => {
    const state = { ...migrateProgress(v11(), 11, NOW), memoryFits: { fr: fit } };
    const staged = stageImport(JSON.stringify(createEnvelope(state, learnerDataFromBlob(state), PERSIST_VERSION, NOW)), NOW);
    expect(staged.ok && staged.state.memoryFits).toEqual({ fr: fit });
    const old = stageImport(JSON.stringify(createEnvelope(v11() as never, learnerDataFromBlob(v11() as never), 11, NOW)), NOW);
    expect(old.ok && old.state.memoryFits).toEqual({});
const broken = { ...state, memoryFits: { fr: fit, ko: { ...fit, engine: "fsrs-7" }, ja: { ...fit, w: [1] } } };
    const kept = stageImport(JSON.stringify(createEnvelope(broken as never, learnerDataFromBlob(state), PERSIST_VERSION, NOW)), NOW);
    expect(kept.ok && kept.state.memoryFits).toEqual({ fr: fit });
  });
});
