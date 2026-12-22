/** P5f, a normal build (no EXPO_PUBLIC_TUTOR): no setting, no button, no screen and no request. */
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { SessionScreen } from "../src/components/session/session-screen";
import { ExplainHelp, TutorSettings, WritingHelp } from "../src/components/tutor/gate";
import type { SessionDefinition } from "../src/lib/session/types";
import { useProgress } from "../src/lib/store";

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const definition: SessionDefinition = {
  kind: "path", courseId: "en-vi", lessonId: "l", completion: "lesson", evidenceSource: "lesson", trackMistakes: true, allowUndo: false,
  steps: [{ type: "exercise", stepId: "e1", exercise: { type: "typeAnswer", id: "e1", mode: "produceTarget", prompt: "Cô ấy làm việc ở nhà máy.", answer: "She works in a factory.", alternatives: [] } }],
};
const realFetch = globalThis.fetch;
const fetchSpy = jest.fn();
beforeEach(() => {
  globalThis.fetch = fetchSpy as never;
  useProgress.setState({
    activeCourseId: "en-vi", onboardingDone: true, themePreference: "light", uiLanguage: "vi", activeDays: {}, reviewLog: [], encounters: [], trials: {}, learnerReady: true, grammar: {},
    courses: { "en-vi": { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards: {} } } as never,
  });
});
afterEach(() => {
  globalThis.fetch = realFetch;
  expect(fetchSpy).not.toHaveBeenCalled();
});

test("a wrong answer shows the app's own rule and no AI button", () => {
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SessionScreen definition={definition} targetLanguage="English" />
    </SafeAreaProvider>
  );
  fireEvent.changeText(screen.getByTestId("type-answer-input"), "She work in a factory.");
  fireEvent.press(screen.getByTestId("session-check"));
  expect(screen.getByTestId("rule-box")).toBeTruthy();
  expect(screen.queryByTestId("tutor-why")).toBeNull();
});

test("the profile has no AI setting, and the gate's components are empty", async () => {
  renderRouter("./src/app", { initialUrl: "/profile" });
  await waitFor(() => expect(screen.getByTestId("privacy-link")).toBeTruthy());
  expect(screen.queryByTestId("tutor-card")).toBeNull();
  expect([ExplainHelp, WritingHelp, TutorSettings].map((c) => (c as () => unknown)())).toEqual([null, null, null]);
});

test("the address of the screen leads home (Metro also leaves the file out of the build)", async () => {
  renderRouter("./src/app", { initialUrl: "/tutor" });
  await waitFor(() => expect(screen.getPathname()).not.toBe("/tutor"));
  expect(screen.queryByTestId("tutor-screen")).toBeNull();
});
