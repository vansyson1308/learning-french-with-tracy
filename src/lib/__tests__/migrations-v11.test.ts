/**
 * v10 → v11 migration (P5h): `keepWarm` arrives, on for every existing learner; a choice already present is kept;
 * nothing else changes; idempotent; backups carry it through a round trip and reject a malformed one.
 */
import { afterEach, describe, expect, test } from "bun:test";

import v10Fixture from "../__fixtures__/progress/v10-before-keep-warm.json";
import { normalizeKeepWarm } from "../learning/keep-warm-setting";
import { createEnvelope, runInvariants, stageImport } from "../persistence/backup-core";
import { learnerDataFromBlob } from "../persistence/learner";
import { __setMigrationFailureForTests, migrateProgress, PERSIST_VERSION } from "../persistence/migrations";

const NOW = new Date(Date.UTC(2026, 11, 22, 12));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const v10 = () => clone(v10Fixture.state) as Parameters<typeof migrateProgress>[0] & Record<string, unknown>;

afterEach(() => __setMigrationFailureForTests(null));

describe("v10 → v11: keep the other language warm", () => {
  test("PERSIST_VERSION is 16", () => expect(PERSIST_VERSION).toBe(16));

  test("an existing learner starts with it on; nothing else changes", () => {
    const { keepWarm, ...rest } = migrateProgress(v10(), 10, NOW, 11);
    expect(keepWarm).toBe(true);
    expect(JSON.stringify(rest)).toBe(JSON.stringify(v10()));
  });

  test("a choice is kept, junk becomes the default, and the step is idempotent", () => {
    expect(migrateProgress({ ...v10(), keepWarm: false }, 10, NOW).keepWarm).toBe(false);
    expect(migrateProgress({ ...v10(), keepWarm: "no" }, 10, NOW).keepWarm).toBe(true);
    const once = migrateProgress(v10(), 10, NOW);
    expect(migrateProgress(clone(once), 10, NOW)).toEqual(once);
    expect(normalizeKeepWarm(undefined)).toBe(true);
  });

  test("the failure seam propagates", () => {
    __setMigrationFailureForTests(11);
    expect(() => migrateProgress(v10(), 10, NOW)).toThrow();
  });

  test("a v11 backup round-trips the choice; a v10 backup imports with it on; a malformed one is rejected", () => {
    const state = { ...migrateProgress(v10(), 10, NOW), keepWarm: false };
    const staged = stageImport(JSON.stringify(createEnvelope(state, learnerDataFromBlob(state), PERSIST_VERSION, NOW)), NOW);
    expect(staged.ok && staged.state.keepWarm).toBe(false);
    const old = stageImport(JSON.stringify(createEnvelope(v10() as never, learnerDataFromBlob(v10() as never), 10, NOW)), NOW);
    expect(old.ok && old.state.keepWarm).toBe(true);
    expect(runInvariants({ ...state, keepWarm: "yes" } as never, NOW).join("|")).toContain("invalid keep-warm setting");
  });
});
