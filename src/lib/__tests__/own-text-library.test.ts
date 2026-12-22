/** P5c: the learner's own texts and words in the app: caps, deletion, and reviews that touch nothing of a course. */
import { beforeEach, describe, expect, test } from "bun:test";

import type { ReviewEvidence } from "../learning/evidence";
import { OWN_TEXT_LIMITS } from "../own-text/import";
import { addOwnText, deleteOwnText, deleteOwnWord, ownLibrary, readOwnText, reloadOwnLibrary, saveOwnWord, setOwnTextPlace } from "../own-text/library";
import { newOwnWord } from "../own-text/own-words";
import { __setLearnerStoreForTests, learnerStore, pendingLearnerBatch } from "../persistence/learner";
import { useProgress } from "../store";
import { ENCOUNTERS_MAX, isEncounters, normalizeEncounters, OWN_ENCOUNTERS_MAX } from "../stories/encounters";
import { asyncStorageMock, memoryStorage } from "./helpers/mocks";

const add = (sentences = ["Hola."], title = "Bài") => addOwnText({ lang: "es", title, source: "paste", sentences });
const orange = newOwnWord({ lang: "es", lemma: "naranja", gloss: "quả cam", now: 1 })!;
const answer = (over: Partial<ReviewEvidence> = {}): ReviewEvidence => ({
  cardKey: { itemId: orange.id, skill: "recognize" },
  sessionId: "s1",
  exerciseId: "own-1",
  modality: "recognizeText",
  srsRole: "assessment",
  source: "review",
  correct: true,
  hinted: false,
  assisted: false,
  toleranceUsed: false,
  latencyMs: 900,
  attemptIndex: 0,
  ...over,
});

beforeEach(async () => {
  memoryStorage.clear();
  asyncStorageMock.failNextSet = false;
  __setLearnerStoreForTests(null);
  useProgress.setState({ activeCourseId: "es-vi", courses: {}, reviewLog: [], encounters: [] });
  await reloadOwnLibrary();
});

describe("texts", () => {
  test("added, read, a place kept, deleted one by one, and all of it still there after a restart", async () => {
    const a = await add(["Uno.", "Dos."], "A");
    const b = await add(["Tres."], "B");
    if (!a.ok || !b.ok) throw new Error("not added");
    await setOwnTextPlace(a.id, 1);
    await reloadOwnLibrary();
    expect(ownLibrary().texts.map((t) => [t.title, t.count, t.readTo]).sort()).toEqual([["A", 2, 1], ["B", 1, 0]]);
    expect((await readOwnText(a.id))!.sentences).toEqual(["Uno.", "Dos."]);
    await deleteOwnText(a.id);
    expect(await readOwnText(a.id)).toBeNull();
    expect(ownLibrary().texts.map((t) => t.id)).toEqual([b.id]);
    expect([...memoryStorage.values()].join("")).not.toContain("Dos.");
  });

  test("a full list, a full total and a full storage each give their reason and add nothing", async () => {
    const big = "a".repeat(OWN_TEXT_LIMITS.textChars);
    for (let i = 0; i < OWN_TEXT_LIMITS.totalChars / OWN_TEXT_LIMITS.textChars; i++) expect((await add([big])).ok).toBe(true);
    expect(await add(["Una más."])).toEqual({ ok: false, reason: "totalTooLarge" });
    for (const t of ownLibrary().texts) await deleteOwnText(t.id);
    for (let i = 0; i < OWN_TEXT_LIMITS.texts; i++) await add();
    expect(await add()).toEqual({ ok: false, reason: "tooManyTexts" });
    await deleteOwnText(ownLibrary().texts[0]!.id);
    asyncStorageMock.failNextSet = true;
    expect(await add()).toEqual({ ok: false, reason: "storageFull" });
    expect(ownLibrary().texts).toHaveLength(OWN_TEXT_LIMITS.texts - 1);
  });

  test("the settings blob never holds a text; deleting one also removes what was noted while reading it", async () => {
    const a = await add(["Secreto."]);
    if (!a.ok) throw new Error("not added");
    useProgress.getState().recordEncounters([
      { kind: "passive-read", at: 1, courseId: "es-vi", story: `own:${a.id}`, from: 0, to: 0 },
      { kind: "passive-read", at: 2, courseId: "es-vi", story: "es.story.x", from: 0, to: 0 },
    ]);
    expect(JSON.stringify(useProgress.getState())).not.toContain("Secreto");
    useProgress.getState().forgetEncounters(`own:${a.id}`);
    expect(useProgress.getState().encounters.map((e) => e.story)).toEqual(["es.story.x"]);
  });
});

describe("notes of what was looked up", () => {
  test("a text has its own share: hundreds of look-ups push out no story, and the same word counts once", () => {
    const progress = () => useProgress.getState();
    progress().recordEncounters([{ kind: "passive-read", at: 1, courseId: "es-vi", story: "es.story.x", from: 0, to: 9 }]);
    const tap = (at: number, lexeme: string) => progress().recordEncounters([{ kind: "gloss-tap", at, courseId: "es-vi", story: "own:t1", sentence: at % 40, lexeme }]);
    for (let i = 0; i < 700; i++) tap(10 + i, `es:w:${i % 3 === 0 ? "casa" : i}`);
    const log = progress().encounters;
    expect(log.some((e) => e.story === "es.story.x")).toBe(true);
    expect(log.filter((e) => e.story === "own:t1")).toHaveLength(OWN_ENCOUNTERS_MAX);
    const casa = log.filter((e) => "lexeme" in e && e.lexeme === "es:w:casa");
    expect(casa.map((e) => e.at)).toEqual([709]);
    expect(isEncounters(log)).toBe(true);
    expect(normalizeEncounters(log)).toEqual(log);
    // The stories keep their own cap beside a full text.
    progress().recordEncounters(Array.from({ length: ENCOUNTERS_MAX + 3 }, (_, i) => ({ kind: "passive-listen" as const, at: 1000 + i, courseId: "es-vi", story: "es.story.y", from: 0, to: 0 })));
    expect(progress().encounters).toHaveLength(ENCOUNTERS_MAX + OWN_ENCOUNTERS_MAX);
  });
});

describe("own words", () => {
  test("an answer moves the schedule of the word and nothing of the course", async () => {
    await saveOwnWord(orange);
    const before = JSON.stringify([useProgress.getState().courses, useProgress.getState().reviewLog, pendingLearnerBatch()]);
    expect(useProgress.getState().submitEvidence(answer(), "es-vi")).toBe(true);
    const card = ownLibrary().words[0]!.card!;
    expect([card.reps, card.due > Date.now()]).toEqual([1, true]);
    expect(JSON.stringify([useProgress.getState().courses, useProgress.getState().reviewLog, pendingLearnerBatch()])).toBe(before);
    await reloadOwnLibrary();
    expect(ownLibrary().words[0]!.card).toEqual(card);
    const all = await (await learnerStore()).exportAll();
    expect([all.cards, all.reviewLog]).toEqual([{}, []]);
  });

  test("the evidence gate holds: one review per session, first answers only, no practice, no help", async () => {
    await saveOwnWord(orange);
    const submit = useProgress.getState().submitEvidence;
    for (const refused of [answer({ attemptIndex: 1 }), answer({ srsRole: "practice" }), answer({ assisted: true }), answer({ srsRole: "teach" }), answer({ cardKey: { itemId: orange.id, skill: "listen" } })]) {
      expect(submit(refused, "es-vi")).toBe(false);
    }
    expect(ownLibrary().words[0]!.card).toBeUndefined();
    expect(submit(answer(), "es-vi")).toBe(true);
    expect(submit(answer(), "es-vi")).toBe(false);
    expect(submit(answer({ sessionId: "s2" }), "es-vi")).toBe(true);
    expect(submit(answer({ cardKey: { itemId: "user:es:nada", skill: "recognize" } }), "es-vi")).toBe(false);
    expect(useProgress.getState().courses).toEqual({});
  });

  test("a new meaning keeps the schedule; a deleted word stays deleted", async () => {
    await saveOwnWord(orange);
    useProgress.getState().submitEvidence(answer(), "es-vi");
    await saveOwnWord({ ...orange, gloss: "trái cam" });
    expect([ownLibrary().words[0]!.gloss, ownLibrary().words[0]!.card !== undefined]).toEqual(["trái cam", true]);
    useProgress.getState().submitEvidence(answer({ sessionId: "s3" }), "es-vi");
    await deleteOwnWord(orange.id);
    await reloadOwnLibrary();
    expect(ownLibrary().words).toEqual([]);
  });
});
