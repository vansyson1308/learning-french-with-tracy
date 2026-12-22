/**
 * P5a through the real screens: the week ahead and the estimates, the way back after a pause (small, nothing counted),
 * the resting streak, and the fit of the schedule asked for by the learner.
 */
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import frPack from "../src/content/packs/fr-en.json";
import { addDays, dayString } from "../src/lib/dates";
import { serializeCardKey } from "../src/lib/learning/card-key";
import { itemIdForCourse } from "../src/lib/learning/engine";
import { FSRS_W } from "../src/lib/learning/fsrs-defaults";
import { FIT_ENGINE } from "../src/lib/learning/memory-fit";
import type { FsrsCardState } from "../src/lib/learning/scheduler";
import { useProgress } from "../src/lib/store";
import type { Pack } from "../src/lib/types";

const DAY = 86_400_000;
const pack = frPack as unknown as Pack;
const ids = [
  ...new Set(
    pack.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.flatMap((l) => l.exercises.flatMap((e) => (e.type === "match" ? e.pairs.map((p) => itemIdForCourse("fr-en", p.target)) : [])))))
  ),
].filter((id) => id.startsWith("fr:w:"));

const card = (dueInDays: number, stability: number): FsrsCardState => ({
  due: Date.now() + dueInDays * DAY,
  stability,
  difficulty: 5,
  scheduled_days: 3,
  learning_steps: 0,
  reps: 3,
  lapses: 0,
  state: "review",
  last_review: Date.now() - 4 * DAY,
});

function seed(due: number, away: number, extra: Record<string, unknown> = {}) {
  const cards = Object.fromEntries(ids.slice(0, due + 5).map((itemId, i) => [serializeCardKey({ itemId, skill: "recognize" }), i < due ? card(-1, 3) : card(2, 40)]));
  for (const itemId of ids.slice(0, due)) cards[serializeCardKey({ itemId, skill: "listen" })] = card(-1, 3);
  const days = [away, away + 1, away + 2].map((n) => dayString(addDays(new Date(), -n)));
  useProgress.setState({
    activeCourseId: "fr-en",
    onboardingDone: true,
    themePreference: "light",
    uiLanguage: "en",
    streak: 3,
    lastActiveDay: days[0]!,
    activeDays: Object.fromEntries(days.map((d) => [d, { xp: 5, lessons: 1, perfect: 0 }])),
    memoryFits: {},
    reviewLog: [],
    courses: { "fr-en": { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards, srsLegacy: {} } },
    ...extra,
  });
}

test("after a pause: a small first session, a resting streak, and no count of what waits", async () => {
  seed(25, 10);
  renderRouter("./src/app", { initialUrl: "/today" });
  await waitFor(() => expect(screen.getByTestId("today-back")).toBeOnTheScreen());
  expect(screen.getByText("Welcome back")).toBeOnTheScreen();
  expect(screen.getByTestId("today-preset-short").props.accessibilityState).toMatchObject({ selected: true });
  expect(screen.getByLabelText("10 reviews")).toBeOnTheScreen();
  expect(screen.getByLabelText("0 new words")).toBeOnTheScreen();
  expect(screen.getByText("The other words are spread over the next days.")).toBeOnTheScreen();
  expect(screen.getByText("Streak resting")).toBeOnTheScreen();
});

test("after a pause with little due: a welcome, and no promise of a small session", async () => {
  seed(2, 10);
  renderRouter("./src/app", { initialUrl: "/today" });
  await waitFor(() => expect(screen.getByText("Welcome back")).toBeOnTheScreen());
  expect(screen.queryByTestId("today-back")).toBeNull();
});

test("without a pause nothing of this shows", async () => {
  seed(12, 1);
  renderRouter("./src/app", { initialUrl: "/today" });
  await waitFor(() => expect(screen.getByText("Your session")).toBeOnTheScreen());
  expect(screen.queryByTestId("today-back")).toBeNull();
  expect(screen.getByTestId("today-preset-regular").props.accessibilityState).toMatchObject({ selected: true });
});

test("Practice: the week ahead, spread after a pause", async () => {
  seed(12, 1);
  renderRouter("./src/app", { initialUrl: "/practice" });
  await waitFor(() => expect(screen.getByTestId("review-outlook")).toBeOnTheScreen());
  expect(screen.getByLabelText("Today: 12 words")).toBeOnTheScreen();
  expect(screen.getByTestId("estimated-retention")).toHaveTextContent(/about \d+%/);
});

test("Practice after a pause: no day holds more than ten and the number due is not said", async () => {
  seed(25, 10);
  renderRouter("./src/app", { initialUrl: "/practice" });
  await waitFor(() => expect(screen.getByTestId("review-outlook")).toBeOnTheScreen());
  expect(screen.getByLabelText("Today: 10 words")).toBeOnTheScreen();
  expect(screen.queryByText(/25/)).toBeNull();
  // Each day has its whole name for a screen reader; nor is a listening or speaking backlog counted.
  const tomorrow = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][addDays(new Date(), 1).getDay()]!;
  expect(screen.getByLabelText(new RegExp(`^${tomorrow}: `))).toBeOnTheScreen();
  expect(screen.queryByText(/to recognize by ear|to say aloud\.$/)).toBeNull();
});

test("Profile: bands of memory, too few reviews to fit, and the way back to the default schedule", async () => {
  seed(12, 1);
  renderRouter("./src/app", { initialUrl: "/profile" });
  await waitFor(() => expect(screen.getByTestId("memory-card")).toBeOnTheScreen());
  expect(screen.getByLabelText("Still new: 12 words")).toBeOnTheScreen();
  expect(screen.getByLabelText("Good for months: 5 words")).toBeOnTheScreen();
  expect(screen.getByTestId("memory-fit-status")).toHaveTextContent("The default schedule is in use.");
  expect(screen.getByTestId("profile-streak-note")).toHaveTextContent(/off this week/);

  fireEvent.press(screen.getByTestId("memory-fit"));
  await waitFor(() => expect(screen.getByTestId("memory-fit-outcome")).toHaveTextContent(/Not enough data yet: it takes 400/));

  act(() => useProgress.setState({ memoryFits: { fr: { w: [...FSRS_W], engine: FIT_ENGINE, at: Date.now(), reviews: 500, checkedOn: 100, lossBefore: 0.4, lossAfter: 0.3 } } }));
  await waitFor(() => expect(screen.getByTestId("memory-fit-reset")).toBeOnTheScreen());
  fireEvent.press(screen.getByTestId("memory-fit-reset"));
  await waitFor(() => expect(screen.getByTestId("memory-fit-status")).toHaveTextContent("The default schedule is in use."));
});
