/** P5h "Giữ ấm" and the sample of nearly known words: what is offered, how much, and what never is. */
import { describe, expect, test } from "bun:test";

import { bridgeFor } from "../bridge/content";
import { composeWordCheck, KEEP_WARM_MAX, pickKeepWarm, planItemIds, sensesOf } from "../bridge/keep-warm";
import { nearlyKnown, nearSample, NEAR_CHECK_SIZE } from "../bridge/near";
import { otherStartedCourses } from "../bridge/other-courses";
import { syllabusWords } from "../learning/daily-words";
import type { FsrsCardState } from "../learning/scheduler";

const NOW = Date.UTC(2026, 11, 22, 8);
const DAY = 86_400_000;
const card = (due: number): FsrsCardState => ({ due, stability: 3, difficulty: 5, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: "review", last_review: due - 3 * DAY });
const cards = (ids: string[], due = NOW - DAY) => Object.fromEntries(ids.map((id, i) => [`${id}|recognize`, card(due - i * DAY)]));
const near = Object.entries(bridgeFor("ko-vi")!.near);
const zhIds = [...new Set(near.flatMap(([, twins]) => twins.filter((t) => t.startsWith("zh:"))))];

describe("keep warm", () => {
  test("at most five due words of the other language", () => {
    const pick = pickKeepWarm({ others: { "zh-vi": cards(zhIds.slice(0, 12)) }, todaySenses: new Set(), now: NOW })!;
    expect(pick.courseId).toBe("zh-vi");
    expect(pick.itemIds.length).toBe(KEEP_WARM_MAX);
    expect(pick.due).toBe(12);
  });

  test("nothing due, nothing offered", () => {
    expect(pickKeepWarm({ others: { "zh-vi": cards(zhIds.slice(0, 5), NOW + 30 * DAY) }, todaySenses: new Set(), now: NOW })).toBeNull();
    expect(pickKeepWarm({ others: {}, todaySenses: new Set(), now: NOW })).toBeNull();
  });

  test("a word that means what today teaches is never offered", () => {
    const [koId, twins] = near.find(([ko, t]) => t.some((x) => x.startsWith("zh:")) && [...sensesOf("ko-vi", [ko])].some((s) => sensesOf("zh-vi", t.filter((x) => x.startsWith("zh:"))).has(s)))!;
    const twin = twins.find((t) => t.startsWith("zh:"))!;
    const others = { "zh-vi": cards([twin]) };
    expect(pickKeepWarm({ others, todaySenses: new Set(), now: NOW })?.itemIds).toEqual([twin]);
    expect(pickKeepWarm({ others, todaySenses: sensesOf("ko-vi", [koId]), now: NOW })).toBeNull();
  });

  test("the course with most due words is the one offered", () => {
    const jaIds = Object.values(bridgeFor("ko-vi")!.near).flat().filter((t) => t.startsWith("ja:"));
    const pick = pickKeepWarm({ others: { "ja-vi": cards([...new Set(jaIds)].slice(0, 2)), "zh-vi": cards(zhIds.slice(0, 4)) }, todaySenses: new Set(), now: NOW });
    expect(pick?.courseId).toBe("zh-vi");
  });

  test("one other course per language, only started ones", () => {
    const started = { completedLessons: { a: true } };
    expect(otherStartedCourses("ko-vi", { "ko-vi": started, "ko-en": started, "zh-vi": started, "zh-en": started, "ja-vi": { completedLessons: {} } })).toEqual(["zh-vi"]);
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
