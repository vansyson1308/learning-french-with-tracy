/**
 * v13 → v14 (P5c): the blob is unchanged; the learner store beside it gets the learner's own texts and words, and a
 * backup carries them. The number makes an app that does not know them refuse such a backup instead of losing them.
 */
import { Database } from "bun:sqlite";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import v13Fixture from "../__fixtures__/progress/v13-before-own-texts.json";
import { commitImport, exportProgress, prepareImport } from "../backup";
import { reloadOwnLibrary, ownLibrary } from "../own-text/library";
import { newOwnWord, type OwnWord } from "../own-text/own-words";
import { normalizeOwnData, type OwnText } from "../own-text/stored";
import { createEnvelope, stageImport } from "../persistence/backup-core";
import { __setLearnerStoreForTests, learnerDataFromBlob, learnerStore } from "../persistence/learner";
import { JsonLearnerStore, LEARNER_OWN_JSON_KEY } from "../persistence/learner-json";
import { SqlLearnerStore } from "../persistence/learner-sql";
import type { LearnerData, LearnerStore } from "../persistence/learner-types";
import { __setMigrationFailureForTests, migrateProgress, PERSIST_VERSION } from "../persistence/migrations";
import { PROGRESS_STORAGE_KEY, useProgress, whenLearnerReady } from "../store";
import { asyncStorageMock, memFiles, memoryStorage } from "./helpers/mocks";
import { bunSqliteExecutor } from "./helpers/sqlite-executor";

const NOW = new Date(Date.UTC(2026, 11, 22, 12));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const v13 = () => clone(v13Fixture.state) as Parameters<typeof migrateProgress>[0] & Record<string, unknown>;

const text = (id: string, addedAt: number): OwnText => ({ id, lang: "es", title: `Bài ${id}`, source: "txt", addedAt, sentences: ["Hola, \"Ana\".", "¿Qué tal? 😀"], readTo: 1 });
const word: OwnWord = {
  ...newOwnWord({ lang: "es", lemma: "naranja", gloss: "quả cam", form: "naranjas", textId: "b", sentence: "Dos naranjas.", now: 7 })!,
  card: { due: 9, stability: 2, difficulty: 5, scheduled_days: 1, learning_steps: 0, reps: 1, lapses: 0, state: "review", last_review: 8 },
};
const own = () => ({ texts: [text("a", 1), text("b", 2)], words: [word] });
const withOwn = (): LearnerData => ({ ...learnerDataFromBlob(v13() as never), own: own() });

afterEach(() => __setMigrationFailureForTests(null));

describe("v13 → v14", () => {
  test("PERSIST_VERSION is 18; the blob is unchanged and the step is idempotent", () => {
    expect(PERSIST_VERSION).toBe(18);
    const once = migrateProgress(v13(), 13, NOW, 14);
    expect(once).toEqual(v13() as never);
    expect(migrateProgress(clone(once), 13, NOW, 14)).toEqual(once);
  });

  test("the failure seam propagates", () => {
    __setMigrationFailureForTests(14);
    expect(() => migrateProgress(v13(), 13, NOW)).toThrow();
  });

  test("a v13 backup imports without own texts; a v14 backup keeps them; an app of v13 would refuse it", () => {
    const old = stageImport(JSON.stringify(createEnvelope(v13() as never, learnerDataFromBlob(v13() as never), 13, NOW)), NOW);
    expect(old.ok && "own" in old.learner).toBe(false);
    const envelope = createEnvelope(migrateProgress(v13(), 13, NOW), withOwn(), PERSIST_VERSION, NOW);
    expect(envelope.manifest).toMatchObject({ ownTexts: 2, ownWords: 1 });
    expect(envelope.persistVersion).toBeGreaterThan(13);
    const staged = stageImport(JSON.stringify(envelope), NOW);
    expect(staged.ok && staged.learner.own).toEqual(own());
    expect(staged.ok && Object.keys(staged.learner.cards).length).toBeGreaterThan(0);
  });

  test("broken entries are left out, the rest stays; a word cannot take another id or a course word's", () => {
    const bad = {
      texts: [{ ...text("x", 1), sentences: [1] }, { ...text("y", 1), sentences: [] }, { ...text("z", 1), source: "url" }, null, text("a", 1), { ...text("p", 1), readTo: 99 }],
      words: [{ ...word, id: "es:w:casa" }, { ...word, gloss: "" }, { ...word, lang: "es|x" }, { ...word, card: { due: "soon" } }],
    };
    const kept = normalizeOwnData(bad)!;
    expect(kept.texts.map((t) => [t.id, t.readTo])).toEqual([["a", 1], ["p", 2]]);
    expect(kept.words).toEqual([{ ...word, card: undefined } as never].map((w) => clone(w)));
    for (const empty of [undefined, null, 5, {}, { texts: "a", words: {} }]) expect(normalizeOwnData(empty)).toBeUndefined();
  });
});

const STORES: [string, () => Promise<LearnerStore>][] = [
  [
    "sqlite",
    async () => {
      const store = new SqlLearnerStore(bunSqliteExecutor(new Database(":memory:")));
      await store.init();
      return store;
    },
  ],
  [
    "json",
    async () => {
      const kv = new Map<string, string>();
      return new JsonLearnerStore({ getItem: async (k) => kv.get(k) ?? null, setItem: async (k, v) => void kv.set(k, v) });
    },
  ],
];

describe.each(STORES)("%s store", (_, open) => {
  test("texts and words are kept, listed without their text, changed and deleted one by one", async () => {
    const store = await open();
    expect([await store.ownTexts(), await store.ownWords(), await store.ownText("a")]).toEqual([[], [], null]);
    await store.putOwnText(text("a", 1));
    await store.putOwnText(text("b", 2));
    const heads = await store.ownTexts();
    expect(heads.map((h) => h.id)).toEqual(["b", "a"]);
    expect(heads[0]).toEqual({ id: "b", lang: "es", title: "Bài b", source: "txt", addedAt: 2, readTo: 1, count: 2, chars: text("b", 2).sentences.join("").length });
    expect(await store.ownText("a")).toEqual(text("a", 1));
    await store.setOwnTextPlace("a", 2);
    expect((await store.ownText("a"))!.readTo).toBe(2);
    await store.deleteOwnText("b");
    expect((await store.ownTexts()).map((h) => h.id)).toEqual(["a"]);
    const other = newOwnWord({ lang: "es", lemma: "pera", gloss: "quả lê", now: 8 })!;
    await store.putOwnWord(word);
    await store.putOwnWord(other);
    await store.putOwnWord({ ...word, gloss: "trái cam" });
    expect((await store.ownWords()).map((w) => w.gloss)).toEqual(["trái cam", "quả lê"]);
    await store.deleteOwnWord(word.id);
    expect(await store.ownWords()).toEqual([other]);
  });

  test("export and replace carry them, apart from cards and log; without any, the data has its earlier shape", async () => {
    const store = await open();
    expect(await store.exportAll()).toEqual({ cards: {}, reviewLog: [] });
    await store.replaceAll(withOwn());
    const back = await store.exportAll();
    expect(back.own).toEqual(own());
    expect(JSON.stringify(back.cards)).not.toContain("user:");
    expect(await store.counts()).toEqual({ cards: Object.values(back.cards).reduce((n, c) => n + Object.keys(c).length, 0), reviewLog: back.reviewLog.length });
    await store.replaceAll({ cards: {}, reviewLog: [] });
    expect(await store.exportAll()).toEqual({ cards: {}, reviewLog: [] });
  });
});

describe("one damaged own-text record costs neither the cards nor the other texts", () => {
  test("sqlite: it stays in the list, where it can be deleted; everything else is read and exported", async () => {
    const db = new Database(":memory:");
    const store = new SqlLearnerStore(bunSqliteExecutor(db));
    await store.init();
    await store.replaceAll(withOwn());
    const whole = await store.exportAll();
    db.run(`UPDATE own_texts SET sentences_json = '["Hola' WHERE id = 'a'`);
    db.run(`INSERT INTO own_words (id, doc_json) VALUES ('user:es:x', '{"id"')`);
    expect(await store.exportAll()).toEqual({ ...whole, own: { texts: [text("b", 2)], words: [word] } });
    expect(Object.keys(whole.cards).length).toBeGreaterThan(0);
    expect(await store.ownText("a")).toBeNull();
    expect((await store.ownTexts()).map((t) => t.id)).toEqual(["b", "a"]);
    expect(await store.ownWords()).toEqual([word]);
    await store.deleteOwnText("a");
    expect((await store.ownTexts()).map((t) => t.id)).toEqual(["b"]);
  });

  test("json: a cut document and a broken entry are set aside, and go when a text is deleted", async () => {
    const kv = new Map<string, string>();
    const store = new JsonLearnerStore({ getItem: async (k) => kv.get(k) ?? null, setItem: async (k, v) => void kv.set(k, v) });
    await store.replaceAll(withOwn());
    const { own: _, ...cardsAndLog } = await store.exportAll();
    kv.set(LEARNER_OWN_JSON_KEY, '{"texts":[{"id"');
    expect(await store.exportAll()).toEqual(cardsAndLog);
    expect(await store.ownTexts()).toEqual([]);
    await store.putOwnText(text("a", 1));
    expect(JSON.parse(kv.get(LEARNER_OWN_JSON_KEY)!)).toEqual({ texts: [text("a", 1)], words: [], damaged: ['{"texts":[{"id"'] });
    kv.set(LEARNER_OWN_JSON_KEY, JSON.stringify({ texts: [text("a", 1), { ...text("b", 2), sentences: 5 }], words: [word] }));
    await store.setOwnTextPlace("a", 2);
    expect(JSON.parse(kv.get(LEARNER_OWN_JSON_KEY)!).damaged).toEqual([{ ...text("b", 2), sentences: 5 }]);
    expect((await store.exportAll()).own).toEqual({ texts: [{ ...text("a", 1), readTo: 2 }], words: [word] });
    await store.deleteOwnText("a");
    expect(JSON.parse(kv.get(LEARNER_OWN_JSON_KEY)!)).toEqual({ texts: [], words: [word] });
  });
});

describe("a backup through the real export and import", () => {
  beforeEach(async () => {
    memFiles.clear();
    memoryStorage.clear();
    asyncStorageMock.failNextSet = false;
    __setLearnerStoreForTests(null);
    memoryStorage.set(PROGRESS_STORAGE_KEY, JSON.stringify(v13Fixture));
    await useProgress.persist.rehydrate();
    await whenLearnerReady();
    await reloadOwnLibrary();
  });

  test("texts and words go out and come back, in the store and on the screen", async () => {
    await (await learnerStore()).putOwnText(text("a", 1));
    await (await learnerStore()).putOwnWord(word);
    expect(await exportProgress(NOW)).toEqual({ ok: true });
    const raw = [...memFiles.entries()].find(([k]) => k.includes("lingo-progress-"))![1];
    await (await learnerStore()).deleteOwnText("a");
    await (await learnerStore()).deleteOwnWord(word.id);
    await reloadOwnLibrary();
    expect(ownLibrary().texts).toEqual([]);
    const staged = prepareImport(raw, NOW);
    if (!staged.ok) throw new Error(JSON.stringify(staged.reason));
    expect(await commitImport(staged.state, staged.learner, NOW)).toEqual({ ok: true });
    expect(await (await learnerStore()).ownText("a")).toEqual(text("a", 1));
    expect(ownLibrary().texts.map((t) => t.id)).toEqual(["a"]);
    expect(ownLibrary().words).toEqual([word]);
  });

  test("with a damaged own document the backup still has every card, and an import works", async () => {
    const before = await (await learnerStore()).exportAll();
    expect(Object.keys(before.cards).length).toBeGreaterThan(0);
    memoryStorage.set(LEARNER_OWN_JSON_KEY, '{"texts":[{"id"');
    expect(await exportProgress(NOW)).toEqual({ ok: true });
    const raw = [...memFiles.entries()].find(([k]) => k.includes("lingo-progress-"))![1];
    const staged = prepareImport(raw, NOW);
    if (!staged.ok) throw new Error(JSON.stringify(staged.reason));
    expect(staged.learner).toEqual(before);
    expect(await commitImport(staged.state, staged.learner, NOW)).toEqual({ ok: true });
    expect((await (await learnerStore()).exportAll()).cards).toEqual(before.cards);
  });

  test("an import that fails leaves the texts of before", async () => {
    await (await learnerStore()).putOwnText(text("keep", 1));
    await reloadOwnLibrary();
    const staged = prepareImport(JSON.stringify(createEnvelope(migrateProgress(v13(), 13, NOW), withOwn(), PERSIST_VERSION, NOW)), NOW);
    if (!staged.ok) throw new Error("staging");
    const store = await learnerStore();
    const replaceAll = store.replaceAll.bind(store);
    let calls = 0;
    store.replaceAll = async (data) => {
      calls += 1;
      if (calls === 1) {
        await replaceAll(data);
        throw new Error("interrupted");
      }
      return replaceAll(data);
    };
    const outcome = await commitImport(staged.state, staged.learner, NOW);
    expect(outcome.ok).toBe(false);
    expect(ownLibrary().texts.map((t) => t.id)).toEqual(["keep"]);
  });
});
