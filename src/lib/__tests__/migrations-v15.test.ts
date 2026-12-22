/** v14 → v15 migration (P5j): `trials` arrives, empty; valid ones are kept; backups carry them and reject broken ones. */
import { afterEach, describe, expect, test } from "bun:test";

import v14Fixture from "../__fixtures__/progress/v14-before-trials.json";
import { createEnvelope, runInvariants, stageImport } from "../persistence/backup-core";
import { learnerDataFromBlob } from "../persistence/learner";
import { __setMigrationFailureForTests, migrateProgress, PERSIST_VERSION } from "../persistence/migrations";
import { endTrial, enrol, startTrial, type Trials } from "../trial/trial";

const NOW = new Date(Date.UTC(2026, 11, 22, 12));
const at = NOW.getTime();
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const v14 = () => clone(v14Fixture.state) as Parameters<typeof migrateProgress>[0] & Record<string, unknown>;
const trials: Trials = {
  predict: { ...endTrial(startTrial("predict", at - 9), at), ordinaryFromNow: true },
  storyRecall: enrol(startTrial("storyRecall", at), [{ itemId: "es:w:casa", partOfSpeech: "noun", length: 4 }, { itemId: "es:w:gato", partOfSpeech: "noun", length: 4 }], at),
};

afterEach(() => __setMigrationFailureForTests(null));

describe("v14 → v15: trials", () => {
  test("PERSIST_VERSION is 17", () => expect(PERSIST_VERSION).toBe(17));

  test("an existing learner starts with none; nothing else changes", () => {
    const { trials: none, grammar: _g, ear: _ear, ...rest } = migrateProgress(v14(), 14, NOW); // grammar: v16, ear: v17
    expect(none).toEqual({});
    expect(JSON.stringify(rest)).toBe(JSON.stringify(v14()));
  });

  test("valid trials are kept with the order of their words, a broken one goes; idempotent", () => {
    const once = migrateProgress({ ...v14(), trials: { ...trials, otherSentence: { id: "otherSentence" } } }, 14, NOW);
    expect(JSON.stringify(once.trials)).toBe(JSON.stringify(trials));
    expect(migrateProgress(clone(once), 14, NOW)).toEqual(once);
  });

  test("the failure seam propagates", () => {
    __setMigrationFailureForTests(15);
    expect(() => migrateProgress(v14(), 14, NOW)).toThrow();
  });

  test("a v15 backup round-trips them; a v14 backup imports without; broken ones are rejected", () => {
    const state = { ...migrateProgress(v14(), 14, NOW), trials };
    const staged = stageImport(JSON.stringify(createEnvelope(state, learnerDataFromBlob(state), PERSIST_VERSION, NOW)), NOW);
    expect(staged.ok && JSON.stringify(staged.state.trials)).toBe(JSON.stringify(trials));
    const old = stageImport(JSON.stringify(createEnvelope(v14() as never, learnerDataFromBlob(v14() as never), 14, NOW)), NOW);
    expect(old.ok && old.state.trials).toEqual({});
    expect(runInvariants({ ...state, trials: { predict: 1 } } as never, NOW).join("|")).toContain("invalid trials");
  });
});
