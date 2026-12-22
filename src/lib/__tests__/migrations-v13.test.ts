/**
 * v12 → v13 migration (P5i): `encounters` (words met in stories) and `storyRecall` (questions inside a story) arrive;
 * nothing else changes; valid values are kept; backups carry both and reject malformed ones.
 */
import { afterEach, describe, expect, test } from "bun:test";

import v12Fixture from "../__fixtures__/progress/v12-before-story-encounters.json";
import { createEnvelope, runInvariants, stageImport } from "../persistence/backup-core";
import { learnerDataFromBlob } from "../persistence/learner";
import { __setMigrationFailureForTests, migrateProgress, PERSIST_VERSION } from "../persistence/migrations";
import { ENCOUNTERS_MAX, type Encounter } from "../stories/encounters";

const NOW = new Date(Date.UTC(2026, 11, 22, 12));
const at = NOW.getTime();
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const v12 = () => clone(v12Fixture.state) as Parameters<typeof migrateProgress>[0] & Record<string, unknown>;
const met: Encounter[] = [
  { kind: "passive-listen", at, courseId: "es-vi", story: "es.story.x", from: 0, to: 7 },
  { kind: "gloss-tap", at, courseId: "es-vi", story: "es.story.x", sentence: 2, lexeme: "es:w:casa" },
  { kind: "in-text-answer", at, courseId: "es-vi", story: "es.story.x", sentence: 3, lexeme: "es:w:gato", correct: true },
];

afterEach(() => __setMigrationFailureForTests(null));

describe("v12 → v13: words met in stories", () => {
  test("PERSIST_VERSION is 15", () => expect(PERSIST_VERSION).toBe(15));

  test("an existing learner starts with none, and with questions on; nothing else changes", () => {
    const { encounters, storyRecall, ...rest } = migrateProgress(v12(), 12, NOW, 13);
    expect(encounters).toEqual([]);
    expect(storyRecall).toBe(true);
    expect(JSON.stringify(rest)).toBe(JSON.stringify(v12()));
  });

  test("valid entries and a choice are kept, broken entries are dropped, the latest 500 stay; idempotent", () => {
    const broken = [{ ...met[0], from: 9 }, { ...met[1], lexeme: "" }, { ...met[2], correct: "yes" }, { kind: "other", at }, null];
    const once = migrateProgress({ ...v12(), encounters: [...broken, ...met], storyRecall: false }, 12, NOW);
    expect(once.encounters).toEqual(met);
    expect(once.storyRecall).toBe(false);
    expect(migrateProgress(clone(once), 12, NOW)).toEqual(once);
    const many = Array.from({ length: ENCOUNTERS_MAX + 5 }, (_, i) => ({ ...met[1]!, at: i }));
    expect(migrateProgress({ ...v12(), encounters: many }, 12, NOW).encounters!.map((e) => e.at)).toEqual(many.slice(5).map((e) => e.at));
  });

  test("the failure seam propagates", () => {
    __setMigrationFailureForTests(13);
    expect(() => migrateProgress(v12(), 12, NOW)).toThrow();
  });

  test("a v13 backup round-trips both; a v12 backup imports without; malformed ones are rejected", () => {
    const state = { ...migrateProgress(v12(), 12, NOW), encounters: met, storyRecall: false };
    const staged = stageImport(JSON.stringify(createEnvelope(state, learnerDataFromBlob(state), PERSIST_VERSION, NOW)), NOW);
    expect(staged.ok && staged.state.encounters).toEqual(met);
    expect(staged.ok && staged.state.storyRecall).toBe(false);
    const old = stageImport(JSON.stringify(createEnvelope(v12() as never, learnerDataFromBlob(v12() as never), 12, NOW)), NOW);
    expect(old.ok && old.state.encounters).toEqual([]);
    const partly = stageImport(JSON.stringify(createEnvelope({ ...state, encounters: [{ kind: "gloss-tap" }, ...met] } as never, learnerDataFromBlob(state), PERSIST_VERSION, NOW)), NOW);
    expect(partly.ok && partly.state.encounters).toEqual(met);
    expect(runInvariants({ ...state, storyRecall: 1 } as never, NOW).join("|")).toContain("invalid story question setting");
  });
});
