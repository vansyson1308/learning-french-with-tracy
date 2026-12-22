/**
 * P5h, two languages at once through the real routes: a learner of Chinese who starts Korean sees the words they nearly
 * know, a guess before a taught word, and a short review of Chinese that runs in the Chinese course and comes back.
 */
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";

import { bridgeFor } from "../src/lib/bridge/content";
import { useOtherCourses } from "../src/lib/bridge/other-courses";
import { syllabusWords } from "../src/lib/learning/daily-words";
import { learnerStore } from "../src/lib/persistence/learner";
import type { FsrsCardState } from "../src/lib/learning/scheduler";
import { useProgress } from "../src/lib/store";

const DAY = 86_400_000;
const card = (): FsrsCardState => ({ due: Date.now() - DAY, stability: 3, difficulty: 5, scheduled_days: 3, learning_steps: 0, reps: 3, lapses: 0, state: "review", last_review: Date.now() - 4 * DAY });
const zhWords = [...new Set(Object.values(bridgeFor("ko-vi")!.near).flat().filter((id) => id.startsWith("zh:")))].slice(0, 12);

async function seed(keepWarm = true) {
  const store = await learnerStore();
  await store.commit({ cardUpserts: zhWords.map((id) => ({ courseId: "zh-vi", cardKey: `${id}|recognize`, card: card() })), logAppends: [], logRemovals: [] });
  useOtherCourses.setState({ forCourse: null, cards: {}, glossCourses: {}, held: new Set() });
  const course = (id: string) => ({ xp: 0, completedLessons: { [`${id}:u0-l0`]: true as const }, mistakes: [], wordStats: {}, cards: {}, srsLegacy: {} });
  useProgress.setState({ activeCourseId: "ko-vi", onboardingDone: true, themePreference: "light", uiLanguage: "en", keepWarm, courses: { "ko-vi": course("ko-vi"), "zh-vi": course("zh-vi") } });
}

test("nearly known words and the warm review are offered; the review runs in Chinese and Korean comes back", async () => {
  await seed();
  renderRouter("./src/app", { initialUrl: "/today" });
  await waitFor(() => expect(screen.getByTestId("today-near")).toBeOnTheScreen());
  expect(screen.getByTestId("today-warm")).toBeOnTheScreen();

  fireEvent.press(screen.getByTestId("today-warm-open"));
  await waitFor(() => expect(useProgress.getState().activeCourseId).toBe("zh-vi"));
  await waitFor(() => expect(screen.getByTestId("session-check")).toBeOnTheScreen());
  act(() => router.back());
  await waitFor(() => expect(useProgress.getState().activeCourseId).toBe("ko-vi"));
});

test("the list of nearly known words opens a check of six, and nothing counts before an answer", async () => {
  await seed();
  renderRouter("./src/app", { initialUrl: "/today" });
  await waitFor(() => expect(screen.getByTestId("today-near-open")).toBeOnTheScreen());
  fireEvent.press(screen.getByTestId("today-near-open"));
  await waitFor(() => expect(screen.getByTestId("near-check")).toBeOnTheScreen());
  expect(Object.keys(useProgress.getState().courses["ko-vi"]?.cards ?? {})).toEqual([]);
  fireEvent.press(screen.getByTestId("near-check"));
  await waitFor(() => expect(screen.getByTestId("session-check")).toBeOnTheScreen());
  expect(Object.keys(useProgress.getState().courses["ko-vi"]?.cards ?? {})).toEqual([]);
});

test("the setting removes the warm review and nothing else", async () => {
  await seed(false);
  renderRouter("./src/app", { initialUrl: "/today" });
  await waitFor(() => expect(screen.getByTestId("today-near")).toBeOnTheScreen());
  expect(screen.queryByTestId("today-warm")).toBeNull();
});

test("a nearly known word answered wrongly stays a new word; one answered right has its card", async () => {
  await seed();
  renderRouter("./src/app", { initialUrl: "/today" });
  await waitFor(() => expect(screen.getByTestId("today-near-open")).toBeOnTheScreen());
  fireEvent.press(screen.getByTestId("today-near-open"));
  await waitFor(() => expect(screen.getByTestId("near-check")).toBeOnTheScreen());
  fireEvent.press(screen.getByTestId("near-check"));
  await waitFor(() => expect(screen.getByTestId("session-check")).toBeOnTheScreen());

  const glosses = new Map(syllabusWords("ko-vi").map((w) => [w.target, w.native]));
  const cardsNow = () => Object.keys(useProgress.getState().courses["ko-vi"]?.cards ?? {});
  const answer = async (right: boolean) => {
    const word = [...glosses.keys()].find((w) => screen.queryAllByText(w).length > 0)!;
    const options = screen.getAllByTestId(/^option-/);
    const isRight = (o: (typeof options)[number]) => within(o).queryByText(glosses.get(word)!) !== null;
    fireEvent.press(options.find((o) => isRight(o) === right)!);
    fireEvent.press(screen.getByTestId("session-check"));
    await waitFor(() => expect(screen.getByTestId("session-continue")).toBeOnTheScreen());
    fireEvent.press(screen.getByTestId("session-continue"));
  };
  await answer(false);
  expect(cardsNow()).toEqual([]);
  await answer(true);
  await waitFor(() => expect(cardsNow()).toHaveLength(1));
});
