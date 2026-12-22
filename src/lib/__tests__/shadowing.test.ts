/** P5d (reduced): the sentences to say after the model, and that nothing of it can become evidence. */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

import { courseBundle } from "../course-bundle";
import { allCourseProfiles } from "../course-profile";
import { addDays, dayString } from "../dates";
import { fitsShadowing, listenFor, MIN_SENTENCES, PER_SESSION, shadowPool, shadowSession, type LearnerSoFar, type ShadowSentence } from "../shadowing/sentences";
import { storyHasAudio, storyList } from "../stories/content";

const COURSES = allCourseProfiles().filter((p) => p.capabilities.fsrs).map((p) => p.id);
const units = (courseId: string) => courseBundle(courseId)!.pack.sections.flatMap((s) => s.units);
const finished = (courseId: string, count: number): LearnerSoFar => ({
  completedLessons: Object.fromEntries(units(courseId).slice(0, count).flatMap((u) => u.lessons.map((l) => [l.id, true as const]))),
  mistakes: [],
  cards: {},
  encounters: [],
});
const days = (n: number, from = new Date(2026, 11, 22)) => Array.from({ length: n }, (_, i) => dayString(addDays(from, i)));
const keys = (s: readonly ShadowSentence[]) => s.map((x) => x.key).sort();

describe("the pool", () => {
  test("every course with a review schedule has enough after a unit or two, all with a clip; only Korean uses the device voice", () => {
    for (const id of COURSES) {
      const pool = shadowPool(id, finished(id, 2));
      expect({ id, enough: pool.length >= MIN_SENTENCES }).toEqual({ id, enough: true });
      expect({ id, noClip: pool.some((s) => s.source === null) }).toEqual({ id, noClip: id === "ko-vi" });
      expect(pool.every((s) => s.text && s.native)).toBe(true);
      expect(new Set(pool.map((s) => s.key)).size).toBe(pool.length);
    }
  });

  test("a course without a review schedule has none", () => {
    expect(shadowPool("pt-en", finished("pt-en", 99))).toEqual([]);
  });

  test("a unit counts once all its lessons are done", () => {
    const [unit] = units("es-vi");
    const all = finished("es-vi", 1);
    expect(shadowPool("es-vi", all).length).toBeGreaterThan(0);
    const { [unit!.lessons.at(-1)!.id]: _last, ...rest } = all.completedLessons;
    expect(shadowPool("es-vi", { ...all, completedLessons: rest })).toEqual([]);
  });

  test("a sentence among the mistakes waits", () => {
    const all = finished("ja-vi", 1);
    const before = shadowPool("ja-vi", all);
    const wrong = units("ja-vi")[0]!.lessons.flatMap((l) => l.exercises).map((e) => ({ exerciseId: e.id }));
    expect(before.length).toBeGreaterThan(0);
    expect(shadowPool("ja-vi", { ...all, mistakes: wrong })).toEqual([]);
  });

  test("a story gives its sentences once it was read and all their words are known", () => {
    const story = storyList("de-vi").find((s) => storyHasAudio("de-vi", s))!;
    const read = [{ kind: "passive-read" as const, at: 1, courseId: "de-vi", story: story.id, from: 0, to: story.sentences.length - 1 }];
    const cards = Object.fromEntries(story.lexemes.map((id) => [`${id}|recognize`, {}]));
    const none = finished("de-vi", 0);
    const texts = shadowPool("de-vi", { ...none, encounters: read, cards }).map((s) => s.text);
    expect(texts.length).toBeGreaterThan(0);
    expect(story.sentences.map((s) => s.text)).toEqual(expect.arrayContaining(texts));
    expect(shadowPool("de-vi", { ...none, encounters: read })).toEqual([]);
    expect(shadowPool("de-vi", { ...none, cards })).toEqual([]);
  });

  test("neither single words nor long sentences", () => {
    expect(fitsShadowing("Danke!", "latin")).toBe(false);
    expect(fitsShadowing("Ich trinke Saft.", "latin")).toBe(true);
    expect(fitsShadowing("他是谁", "han")).toBe(true);
    expect(fitsShadowing("再见", "han")).toBe(false);
    expect(fitsShadowing("안녕하세요", "hangul")).toBe(false);
    expect(fitsShadowing("저는 회사원입니다.", "hangul")).toBe(true);
    expect(fitsShadowing("Mein Vater und meine Mutter wohnen seit vielen langen Jahren in Berlin.", "latin")).toBe(false);
  });
});

describe("the sentences of a day", () => {
  test("the same day gives the same ones, short first, at most a session", () => {
    const pool = shadowPool("es-vi", finished("es-vi", 10));
    const a = shadowSession(pool, "2026-12-22");
    expect(a.length).toBe(PER_SESSION);
    expect(shadowSession([...pool].reverse(), "2026-12-22")).toEqual(a);
    const lengths = a.map((s) => [...s.key].length);
    expect(lengths).toEqual([...lengths].sort((x, y) => x - y));
  });

  test("two days in a row never bring the same set, in any course, from the first units on, also when a unit is finished in between", () => {
    for (const id of COURSES) {
      for (let done = 1; done <= 12; done++) {
        const pool = shadowPool(id, finished(id, done));
        if (pool.length < MIN_SENTENCES) continue;
        const grown = shadowPool(id, finished(id, done + 1));
        const sets = days(20).map((d) => shadowSession(pool, d));
        for (let i = 1; i < sets.length; i++) {
          expect(sets[i]!.length).toBeGreaterThanOrEqual(3);
          expect(keys(sets[i]!)).not.toEqual(keys(sets[i - 1]!));
          expect(keys(shadowSession(grown, days(20)[i]!))).not.toEqual(keys(sets[i - 1]!));
        }
      }
    }
  });

  test("with enough sentences, two days in a row share none and all of them come round", () => {
    const pool = shadowPool("de-vi", finished("de-vi", 10));
    const sets = days(40).map((d) => keys(shadowSession(pool, d)));
    for (let i = 1; i < sets.length; i++) expect(sets[i]!.filter((k) => sets[i - 1]!.includes(k))).toEqual([]);
    expect(new Set(sets.flat()).size).toBe(pool.length);
  });

  test("the change of the year, of summer time and a leap day are days in a row", () => {
    const pool = shadowPool("de-vi", finished("de-vi", 10));
    for (const [a, b] of [["2026-12-31", "2027-01-01"], ["2027-03-27", "2027-03-28"], ["2027-10-31", "2027-11-01"], ["2028-02-28", "2028-02-29"], ["2028-02-29", "2028-03-01"]] as const) {
      const first = keys(shadowSession(pool, a));
      expect(keys(shadowSession(pool, b)).some((k) => first.includes(k))).toBe(false);
    }
  });

  test("too few sentences: none", () => {
    expect(shadowSession(shadowPool("es-vi", finished("es-vi", 1)).slice(0, MIN_SENTENCES - 1), "2026-12-22")).toEqual([]);
  });
});

test("what to listen for is about the sentence, never about a sound", () => {
  expect(listenFor("Wie heißt du?", 0)).toBe("melody");
  expect(listenFor("你叫什么名字？", 0)).toBe("melody");
  expect(listenFor("Nein, danke.", 0)).toBe("pauses");
  expect([0, 1, 2].map((i) => listenFor("Ich trinke Saft.", i))).toEqual(["rhythm", "melody", "rhythm"]);
});

describe("not evidence", () => {
  const read = (path: string) => readFileSync(path, "utf8");

  test("the texts promise nothing and judge nothing", () => {
    for (const lang of ["en", "vi"]) {
      const texts = Object.entries(JSON.parse(read(`src/lib/i18n/catalog/${lang}.json`)) as Record<string, string>).filter(([k]) => k.startsWith("shadow."));
      expect(texts.length).toBeGreaterThan(20);
      for (const [key, text] of texts) expect({ key, bad: /%|native|accent|bản ngữ|phát âm|pronunciation|improve|cải thiện|chuẩn|sounds? right|đúng|sai|XP/i.test(text) }).toEqual({ key, bad: false });
    }
  });

  const OWN = [...readdirSync("src/lib/shadowing").map((f) => join("src/lib/shadowing", f)), "src/app/shadowing.tsx"];
  const WRITES = /submitEvidence|recordEncounters|completePractice|completeLesson|recordMistake|recordAnswer|addXp|useProgress\.setState|AsyncStorage/;

  test("the screen and its modules import no recogniser, grader, assessment or session, and write nothing to the store", () => {
    for (const file of OWN) {
      const source = read(file);
      const imports = [...source.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]!);
      const refused = imports.filter((i) => /expo-speech-recognition|expo-adapter|recognizer-port|use-speech|speech\/grader|\/grading|\/assessment|session\/(?!device-voice-missing)|\/tutor|learning\/(engine|evidence|scheduler)|expo-sqlite|persistence/.test(i));
      expect({ file, refused, writes: WRITES.test(source) }).toEqual({ file, refused: [], writes: false });
    }
  });

  test("nothing that grades, schedules or estimates a level imports it", () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (d.name === "__tests__" ? [] : files(join(dir, d.name))) : /\.tsx?$/.test(d.name) ? [join(dir, d.name)] : []));
    const importers = files("src").filter((f) => !f.startsWith("src/lib/shadowing/") && /from\s+["'][^"']*shadowing/.test(read(f)));
    expect(importers.sort()).toEqual(["src/app/(tabs)/practice.tsx", "src/app/shadowing.tsx"]);
  });
});
