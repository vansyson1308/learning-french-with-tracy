/** v16 → v17 migration (P5g): `ear` arrives, empty; sound results are kept; backups carry them and reject broken ones. */
import { afterEach, describe, expect, test } from "bun:test";

import v16Fixture from "../__fixtures__/progress/v16-before-ear.json";
import type { EarState } from "../ear/progress";
import { createEnvelope, runInvariants, stageImport } from "../persistence/backup-core";
import { learnerDataFromBlob } from "../persistence/learner";
import { __setMigrationFailureForTests, migrateProgress, PERSIST_VERSION } from "../persistence/migrations";

const NOW = new Date(Date.UTC(2026, 11, 22, 12));
const at = NOW.getTime();
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const v16 = () => clone(v16Fixture.state) as unknown as Parameters<typeof migrateProgress>[0] & Record<string, unknown>;
const ear: EarState = {
  contrasts: {
    "ko.s-ss": {
      diagnosis: { at: at - 9, right: 7, total: 12 }, probes: { before: { at: at - 8, right: 13, total: 24, set: 4_000_000_000 } }, sessions: [{ at: at - 7, trials: 60, right: 41, mode: "blocks" }],
    },
  },
  suggestedDay: "2026-12-20",
};

afterEach(() => __setMigrationFailureForTests(null));

describe("v16 → v17: the ear lab", () => {
  test("PERSIST_VERSION is 18", () => expect(PERSIST_VERSION).toBe(18));

  test("an existing learner starts with none; nothing else changes", () => {
    const { ear: none, ...rest } = migrateProgress(v16(), 16, NOW);
    expect(none).toEqual({ contrasts: {} });
    expect(JSON.stringify(rest)).toBe(JSON.stringify(v16()));
  });

  test("sound results are kept, a broken contrast goes alone; idempotent", () => {
    const once = migrateProgress({ ...v16(), ear: { ...ear, contrasts: { ...ear.contrasts, "ko.eo-o": { probes: {}, sessions: [{ at: "now" }] } } } }, 16, NOW);
    expect(once.ear).toEqual(ear);
    expect(migrateProgress(clone(once), 16, NOW)).toEqual(once);
  });

  test("the failure seam propagates", () => {
    __setMigrationFailureForTests(17);
    expect(() => migrateProgress(v16(), 16, NOW)).toThrow();
  });

  test("a v17 backup round-trips them; a v16 backup imports without; broken ones are rejected", () => {
    const state = { ...migrateProgress(v16(), 16, NOW), ear };
    const staged = stageImport(JSON.stringify(createEnvelope(state, learnerDataFromBlob(state), PERSIST_VERSION, NOW)), NOW);
    expect(staged.ok && staged.state.ear).toEqual(ear);
    const old = stageImport(JSON.stringify(createEnvelope(v16() as never, learnerDataFromBlob(v16() as never), 16, NOW)), NOW);
    expect(old.ok && old.state.ear).toEqual({ contrasts: {} });
    for (const broken of [1, { contrasts: { "ko.s-ss": { probes: {}, sessions: [{ at, trials: 5, right: 6, mode: "blocks" }] } } }, { contrasts: {}, suggestedDay: "soon" }]) {
      expect(runInvariants({ ...state, ear: broken } as never, NOW).join("|")).toContain("invalid ear lab results");
    }
  });
});
