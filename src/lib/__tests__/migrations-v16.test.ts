/** v15 → v16 migration (P5e): `grammar` arrives, empty; valid notes are kept; backups carry them, and a damaged note costs only itself. */
import { afterEach, describe, expect, test } from "bun:test";

import v15Fixture from "../__fixtures__/progress/v15-before-grammar.json";
import { noteHits, RULE_HITS_MAX, type GrammarProgress } from "../grammar/progress";
import { createEnvelope, runInvariants, stageImport } from "../persistence/backup-core";
import { learnerDataFromBlob } from "../persistence/learner";
import { __setMigrationFailureForTests, migrateProgress, PERSIST_VERSION } from "../persistence/migrations";
import { useProgress } from "../store";

const NOW = new Date(Date.UTC(2026, 11, 22, 12));
const at = NOW.getTime();
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const v15 = () => clone(v15Fixture.state) as unknown as Parameters<typeof migrateProgress>[0] & Record<string, unknown>;
const grammar: GrammarProgress = {
  ...noteHits({}, [{ rule: "ja:rule:object-wo", ref: "0a" }, { rule: "ja:rule:object-wo", ref: "0b" }], at),
  "en:rule:do-does": { hits: [{ at: at - 5, ref: "1c" }], fixedAt: at },
};

afterEach(() => __setMigrationFailureForTests(null));

describe("v15 → v16: grammar rules", () => {
  test("PERSIST_VERSION is 17", () => expect(PERSIST_VERSION).toBe(17));

  test("an existing learner starts with none; nothing else changes", () => {
    const { grammar: none, ear: _ear, ...rest } = migrateProgress(v15(), 15, NOW); // ear: v17
    expect(none).toEqual({});
    expect(JSON.stringify(rest)).toBe(JSON.stringify(v15()));
  });

  test("valid notes are kept, broken ones go, a long list is cut; idempotent", () => {
    const long = Array.from({ length: RULE_HITS_MAX + 3 }, (_, i) => ({ at: at + i, ref: String(i) }));
    const once = migrateProgress({ ...v15(), grammar: { ...grammar, "en:w:cat": { hits: [] }, "en:rule:x": { hits: "no" }, "en:rule:long": { hits: long } } }, 15, NOW);
    expect(once.grammar).toEqual({ ...grammar, "en:rule:long": { hits: long.slice(-RULE_HITS_MAX) } });
    expect(migrateProgress(clone(once), 15, NOW)).toEqual(once);
  });

  test("the failure seam propagates", () => {
    __setMigrationFailureForTests(16);
    expect(() => migrateProgress(v15(), 15, NOW)).toThrow();
  });

  test("damaged notes cost only themselves, in a backup and when the app starts", () => {
    const damaged = { ...grammar, "en:rule:x": {}, "en:rule:y": null, "en:rule:z": { hits: [{ at: "now", ref: "1" }] } };
    const state = { ...migrateProgress(v15(), 15, NOW), grammar: damaged as unknown as GrammarProgress };
    const staged = stageImport(JSON.stringify(createEnvelope(state, learnerDataFromBlob(state), PERSIST_VERSION, NOW)), NOW);
    expect(staged.ok && staged.state.grammar).toEqual(grammar);
    const { merge } = useProgress.persist.getOptions();
    const start = (stored: unknown) => merge!({ ...state, grammar: stored }, useProgress.getState()).grammar;
    expect(start(damaged)).toEqual(grammar);
    for (const lost of [null, undefined, "x", 1, []]) expect(start(lost)).toEqual({});
  });

  test("a v16 backup round-trips them; a v15 backup imports without; broken ones never pass the check of a stored state", () => {
    const state = { ...migrateProgress(v15(), 15, NOW), grammar };
    const staged = stageImport(JSON.stringify(createEnvelope(state, learnerDataFromBlob(state), PERSIST_VERSION, NOW)), NOW);
    expect(staged.ok && staged.state.grammar).toEqual(grammar);
    const old = stageImport(JSON.stringify(createEnvelope(v15() as never, learnerDataFromBlob(v15() as never), 15, NOW)), NOW);
    expect(old.ok && old.state.grammar).toEqual({});
    for (const broken of [1, { "en:rule:x": { hits: [{ at: "now", ref: "1" }] } }, { nothing: { hits: [] } }]) {
      expect(runInvariants({ ...state, grammar: broken } as never, NOW).join("|")).toContain("invalid grammar notes");
    }
  });
});
