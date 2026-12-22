/** P5h "Giữ ấm" and the sample of nearly known words: what is offered, how much, and what never is. */
import { describe, expect, test } from "bun:test";

import { bridgeFor } from "../bridge/content";
import { composeWordCheck, KEEP_WARM_MAX, pickKeepWarm, planItemIds, sensesOf, todayWords } from "../bridge/keep-warm";
import { nearlyKnown, nearSample, NEAR_CHECK_SIZE } from "../bridge/near";
import { forgetOtherCourses, glossCourseFor, heldElsewhere, loadOtherCourses, otherStartedCourses } from "../bridge/other-courses";
import { learnerStore } from "../persistence/learner";
import { syllabusWords } from "../learning/daily-words";
import type { FsrsCardState } from "../learning/scheduler";

// Noon where the test runs: "a minute ago" must be the same day in every time zone.
const NOW = new Date(2026, 11, 22, 12).getTime();
const DAY = 86_400_000;
const card = (due: number): FsrsCardState => ({ due, stability: 3, difficulty: 5, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: "review", last_review: due - 3 * DAY });
const cards = (ids: string[], due = NOW - DAY) => Object.fromEntries(ids.map((id, i) => [`${id}|recognize`, card(due - i * DAY)]));
const near = Object.entries(bridgeFor("ko-vi")!.near);
const zhIds = [...new Set(near.flatMap(([, twins]) => twins.filter((t) => t.startsWith("zh:"))))];

const pick = (others: Record<string, ReturnType<typeof cards>>, words: Iterable<string> = [], courseId = "ko-vi", glossCourses: Record<string, string> = Object.fromEntries(Object.keys(others).map((c) => [c, c]))) =>
  pickKeepWarm({ others, glossCourses, today: { courseId, words: new Set(words) }, now: NOW });
/** A Korean word with a Chinese twin of the same meaning. */
const [koId, twins] = near.find(([ko, t]) => t.some((x) => x.startsWith("zh:")) && [...sensesOf("ko-vi", [ko])].some((s) => sensesOf("zh-vi", t.filter((x) => x.startsWith("zh:"))).has(s)))!;
const twin = twins.find((t) => t.startsWith("zh:"))!;

describe("keep warm", () => {
  test("at most five due words of the other language", () => {
    const got = pick({ "zh-vi": cards(zhIds.slice(0, 12)) })!;
    expect(got.courseId).toBe("zh-vi");
    expect(got.itemIds.length).toBe(KEEP_WARM_MAX);
    expect(got.due).toBe(12);
  });

  test("nothing due, nothing offered", () => {
    expect(pick({ "zh-vi": cards(zhIds.slice(0, 5), NOW + 30 * DAY) })).toBeNull();
    expect(pick({})).toBeNull();
  });

  test("a word that means what today teaches is never offered", () => {
    expect(pick({ "zh-vi": cards([twin]) })?.itemIds).toEqual([twin]);
    expect(pick({ "zh-vi": cards([twin]) }, [koId])).toBeNull();
  });

  test("nor after it was answered and has left the plan; the next day it may be", () => {
    const answered = (at: number) => ({ [`${koId}|recognize`]: { ...card(at + 3 * DAY), last_review: at } });
    expect(todayWords([], answered(NOW - 60_000), NOW)).toEqual(new Set([koId]));
    expect(pick({ "zh-vi": cards([twin]) }, todayWords([], answered(NOW - 60_000), NOW))).toBeNull();
    expect(todayWords([], answered(NOW - 2 * DAY), NOW)).toEqual(new Set());
  });

  test("a course learned through another language is compared in the learner's own", () => {
    expect(glossCourseFor("zh-en", "ko-vi")).toBe("zh-vi");
    expect(glossCourseFor("fr-en", "ko-vi")).toBe("fr-vi");
    expect(glossCourseFor("zh-vi", "ko-vi")).toBe("zh-vi");
    const coffee = "ko:w:keopi";
    const others = { "fr-en": cards(["fr:w:cafe"]) };
    expect(pick(others, [], "ko-vi", { "fr-en": "fr-vi" })?.itemIds).toEqual(["fr:w:cafe"]);
    expect(pick(others, [coffee], "ko-vi", { "fr-en": "fr-vi" })).toBeNull();
    expect(pick(others, [], "ko-vi", {})).toBeNull();
  });

  test("the course with most due words is the one offered", () => {
    const jaIds = Object.values(bridgeFor("ko-vi")!.near).flat().filter((t) => t.startsWith("ja:"));
    expect(pick({ "ja-vi": cards([...new Set(jaIds)].slice(0, 2)), "zh-vi": cards(zhIds.slice(0, 4)) })?.courseId).toBe("zh-vi");
  });

  test("one other course per language, only started ones", () => {
    const started = { completedLessons: { a: true } };
    expect(otherStartedCourses("ko-vi", { "ko-vi": started, "ko-en": started, "zh-vi": started, "zh-en": started, "ja-vi": { completedLessons: {}, xp: 0 } })).toEqual(["zh-vi"]);
    expect(otherStartedCourses("ko-vi", { "ko-vi": started, "ja-vi": { completedLessons: {}, xp: 12 } })).toEqual(["ja-vi"]);
  });
});

describe("the other courses' cards", () => {
  const started = { completedLessons: { a: true } };
  const courses = { "ko-vi": started, "zh-vi": started };

  test("the load of the course that is active last wins, whichever ends first", async () => {
    const store = await learnerStore();
    await store.commit({ cardUpserts: [{ courseId: "zh-vi", cardKey: `${twin}|recognize`, card: card(NOW) }], logAppends: [], logRemovals: [] });
    const first = loadOtherCourses("zh-vi", courses);
    await loadOtherCourses("ko-vi", courses);
    await first;
    expect(heldElsewhere("ko-vi").has(twin)).toBe(true);
    expect(heldElsewhere("zh-vi").size).toBe(0);
  });

  test("data replaced by an import is forgotten, also by a load that still runs", async () => {
    const running = loadOtherCourses("ko-vi", courses);
    forgetOtherCourses();
    await running;
    expect(heldElsewhere("ko-vi").size).toBe(0);
  });
});

describe("the word check", () => {
  test("one recognition question per word, each an assessment of that word", () => {
    const ids = zhIds.slice(0, 4);
    const steps = composeWordCheck({ courseId: "zh-vi", itemIds: ids, pool: syllabusWords("zh-vi"), day: "2026-12-22", prefix: "words" });
    expect(planItemIds(steps)).toEqual(ids);
    for (const s of steps) expect(s.type === "exercise" && s.evidence?.srsRole).toBe("assessment");
    expect(composeWordCheck({ courseId: "zh-vi", itemIds: ["zh:w:not-there"], pool: syllabusWords("zh-vi"), day: "d", prefix: "words" })).toEqual([]);
  });

  test("a sample of nearly known words, another one each day", () => {
    const words = nearlyKnown(bridgeFor("ko-vi"), new Set(zhIds), {});
    expect(words.length).toBeGreaterThan(NEAR_CHECK_SIZE);
    const a = nearSample(words, "2026-12-22");
    expect(a.length).toBe(NEAR_CHECK_SIZE);
    expect(nearSample(words, "2026-12-22")).toEqual(a);
    expect(nearSample(words, "2026-12-23")).not.toEqual(a);
    expect(nearSample(words.slice(0, 2), "d").length).toBe(2);
  });
});
