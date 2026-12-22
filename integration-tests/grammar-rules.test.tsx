/** P5e on screen: a wrong answer names its rule, the sentence is written again at once, and the rule's own practice. */
import { fireEvent, render, screen } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { SessionScreen } from "../src/components/session/session-screen";
import { grammarFor } from "../src/lib/grammar/content";
import { isOpen, noteHits, type GrammarProgress } from "../src/lib/grammar/progress";
import { fsrsScheduler } from "../src/lib/learning/fsrs-adapter";
import type { SessionDefinition } from "../src/lib/session/types";
import { useProgress } from "../src/lib/store";
import type { Exercise } from "../src/lib/types";

const DAY = 86_400_000;
const RULE = "en:rule:third-person-s";
const e = (id: string, answer: string): Exercise => ({ type: "typeAnswer", id, mode: "produceTarget", prompt: `prompt ${id}`, answer, alternatives: [] });
const twice = (rules: string[]): GrammarProgress => rules.reduce((n, rule) => noteHits(n, [{ rule, ref: "a" }, { rule, ref: "b" }], Date.now() - DAY), {});

function world(courseId: string, grammar: GrammarProgress = {}, reps = 0) {
  const cards = Object.fromEntries(Object.keys(grammar).map((id) => [`${id}|recognize`, { ...fsrsScheduler.initialCard(Date.now() - 1), reps }]));
  useProgress.setState({
    activeCourseId: courseId, onboardingDone: true, themePreference: "light", uiLanguage: "vi", activeDays: {}, reviewLog: [], encounters: [], trials: {}, learnerReady: true, grammar,
    courses: { [courseId]: { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards } } as never,
  });
}
const session = (extra: Partial<SessionDefinition> = {}): SessionDefinition => ({
  kind: "path", courseId: "en-vi", lessonId: "l", completion: "lesson", evidenceSource: "lesson", trackMistakes: true, allowUndo: false,
  steps: [e("e1", "She works in a factory."), e("e2", "My brother lives in Hanoi.")].map((exercise) => ({ type: "exercise", stepId: exercise.id, exercise })),
  ...extra,
});
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const open = (definition: SessionDefinition) =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SessionScreen definition={definition} targetLanguage="English" />
    </SafeAreaProvider>
  );
const write = (text: string) => {
  fireEvent.changeText(screen.getByTestId("type-answer-input"), text);
  fireEvent.press(screen.getByTestId("session-check"));
};
const next = () => fireEvent.press(screen.getByTestId("session-continue"));
const hits = () => useProgress.getState().grammar[RULE]?.hits.length ?? 0;

test("the rule is shown with the Vietnamese beside it, written again at once, and gets its card at the second sentence", () => {
  world("en-vi");
  open(session());
  write("She work in a factory.");
  const rule = grammarFor("en-vi")!.byId.get(RULE)!;
  expect(screen.getByTestId("rule-box")).toHaveTextContent(new RegExp(rule.title));
  expect(screen.getByTestId("rule-contrast")).toHaveTextContent(new RegExp(rule.contrast!.native.slice(0, 12)));
  expect(hits()).toBe(0);
  next();
  expect(screen.getByTestId("rule-banner-repair")).toHaveTextContent(/She work in a factory\./);
  expect(hits()).toBe(1);
  write("She works in a factory.");
  expect(useProgress.getState().courses["en-vi"]!.mistakes.length).toBe(1);
  next();
  expect(useProgress.getState().grammar[RULE]!.fixedAt).toBeDefined();
  expect(screen.queryByTestId("rule-banner-repair")).toBeNull();
  write("My brother live in Hanoi.");
  next();
  expect(hits()).toBe(2);
  expect(useProgress.getState().courses["en-vi"]!.cards![`${RULE}|recognize`]!.reps).toBe(0);
  expect(JSON.stringify(useProgress.getState().grammar)).not.toContain("live in");
});

test("a rule about another right answer brings that answer; of two broken rules only the shown one is noted", () => {
  world("en-vi");
  const near = { ...e("n1", "I speak English."), alternatives: ["I am speaking English."] } as Exercise;
  open(session({ steps: [near, e("n2", "She has a cat.")].map((exercise) => ({ type: "exercise", stepId: exercise.id, exercise })) }));
  write("I speaking English.");
  expect(screen.getByTestId("rule-near")).toHaveTextContent(/I am speaking English\./);
  next();
  write("I speak English.");
  next();
  write("She have cat.");
  expect(screen.queryByTestId("rule-near")).toBeNull();
  next();
  write("She has a cat.");
  next();
  const notes = useProgress.getState().grammar;
  expect(Object.keys(notes).sort()).toEqual(["en:rule:be-needed", RULE]);
  expect(Object.values(notes).every((note) => !isOpen(note))).toBe(true);
});

test("a mistake no rule explains shows no rule and asks for nothing extra", () => {
  world("en-vi");
  open(session());
  write("I drink tea.");
  expect(screen.queryByTestId("rule-box")).toBeNull();
  next();
  expect(screen.getByTestId("exercise-e2")).toBeTruthy();
});

test.each([
  ["a checkpoint", { kind: "checkpoint", completion: "checkpoint", retryPolicy: "none" }],
  ["an exam", { kind: "checkpoint", completion: "exam", retryPolicy: "none" }],
  ["a diagnostic", { feedbackPolicy: "minimal" }],
] as [string, Partial<SessionDefinition>][])("%s says nothing about rules and notes nothing", (_name, extra) => {
  world("en-vi");
  open(session(extra));
  write("She work in a factory.");
  expect(screen.queryByTestId("rule-box")).toBeNull();
  next();
  expect(screen.getByTestId("exercise-e2")).toBeTruthy();
  expect(useProgress.getState().grammar).toEqual({});
});

test("Practice leads to the rules; the review does not name the rule before the answer, and it moves its card", async () => {
  world("en-vi", twice([RULE]));
  renderRouter("./src/app", { initialUrl: "/rules" });
  expect(await screen.findByTestId("rule-third-person-s")).toHaveTextContent(/She work in a factory\./);
  expect(screen.getByTestId("rule-status-third-person-s")).toHaveTextContent("Chưa viết đúng lại từ lần sai gần nhất · Đến lúc ôn");
  expect(screen.queryByTestId("concept-card")).toBeNull();
  fireEvent.press(screen.getByTestId("rule-more-third-person-s"));
  expect(screen.getByTestId("concept-card")).toBeTruthy();
  fireEvent.press(screen.getByTestId("rules-practise"));
  const rule = grammarFor("en-vi")!.byId.get(RULE)!;
  expect(await screen.findByTestId("rule-banner-block")).not.toHaveTextContent(new RegExp(rule.title));
  write(rule.examples[0]!.right);
  expect(useProgress.getState().courses["en-vi"]!.cards![`${RULE}|recognize`]!.reps).toBe(1);
  next();
  expect(useProgress.getState().grammar[RULE]!.fixedAt).toBeDefined();
  expect(await screen.findByTestId("rule-banner-block")).toHaveTextContent(new RegExp(rule.title));
});

test("three known rules come mixed, with one line that says why it feels harder; tiles where nothing is typed", async () => {
  world("ja-vi", twice(grammarFor("ja-vi")!.rules.slice(0, 3).map((r) => r.id)), 2);
  renderRouter("./src/app", { initialUrl: "/lesson/rules" });
  expect(await screen.findByTestId("rule-mix-note")).toHaveTextContent(/khó hơn, vì phải tự nhận ra/);
  expect(screen.getAllByTestId("wordbank-token").length).toBeGreaterThan(2);
  fireEvent.press(screen.getAllByTestId("wordbank-token")[0]!);
  fireEvent.press(screen.getByTestId("session-check"));
  // Wrong in some other way: the rule of the sentence is explained all the same.
  expect(screen.getByTestId("rule-box")).toBeTruthy();
  next();
  expect(screen.getByTestId("rule-banner-repair")).toBeTruthy();
});

test("the preview of Today counts the sentences of a due rule", async () => {
  world("en-vi", twice([RULE]));
  renderRouter("./src/app", { initialUrl: "/today" });
  expect(await screen.findByLabelText("2 lượt ôn")).toBeTruthy();
});

test("the card in Practice: nothing yet, then how many rules are open; a course without rules has no card", async () => {
  world("en-vi");
  renderRouter("./src/app", { initialUrl: "/practice" });
  expect(await screen.findByTestId("practice-rules-card")).toHaveTextContent(/Khi bạn sai cùng một quy tắc ở hai câu khác nhau/);
  screen.unmount();
  world("en-vi", twice([RULE]));
  renderRouter("./src/app", { initialUrl: "/practice" });
  expect(await screen.findByTestId("practice-rules-card")).toHaveTextContent(/1 quy tắc chưa được viết đúng lại/);
  fireEvent.press(screen.getByTestId("practice-rules"));
  expect(await screen.findByTestId("rules-screen")).toBeTruthy();
  screen.unmount();
  world("pt-en");
  renderRouter("./src/app", { initialUrl: "/practice" });
  expect(await screen.findByTestId("practice-mistakes")).toBeTruthy();
  expect(screen.queryByTestId("practice-rules-card")).toBeNull();
});
