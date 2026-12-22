/** P5f, a build with EXPO_PUBLIC_TUTOR=1: opt-in per provider, the two buttons, the badge, the errors and the kill switch. */
import "./tutor-flag-on";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { SessionScreen } from "../src/components/session/session-screen";
import { tutorClient } from "../src/components/tutor/surface";
import type { SessionDefinition } from "../src/lib/session/types";
import { useProgress } from "../src/lib/store";
import type { Exercise } from "../src/lib/types";
import { writingTasks } from "../src/lib/writing/content";

const mockBox: { value: string | null; stuck: boolean } = { value: null, stuck: false };
jest.mock("../src/lib/tutor/vault", () => ({
  deviceVault: () => ({
    read: async () => mockBox.value,
    write: async (value: string) => {
      if (mockBox.stuck) throw new Error("keystore");
      mockBox.value = value;
    },
    clear: async () => {
      if (mockBox.stuck) throw new Error("keystore");
      mockBox.value = null;
    },
  }),
}));

const KEY = "test-key-not-real";
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const GOOD = { explanation: "Cô ấy là một người khác nên động từ thêm s.", example_wrong: "He live here.", example_right: "He lives here." };
const reply = (value: unknown, status = 200) => ({ ok: status === 200, status, text: async () => JSON.stringify({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(value) }] }) });
const fetchSpy = jest.fn();
const realFetch = globalThis.fetch;

const typed: Exercise = { type: "typeAnswer", id: "e1", mode: "produceTarget", prompt: "Cô ấy làm việc ở nhà máy.", answer: "She works in a factory.", alternatives: [] };
const session = (exercise: Exercise, extra: Partial<SessionDefinition> = {}): SessionDefinition => ({
  kind: "path", courseId: "en-vi", lessonId: "l", completion: "lesson", evidenceSource: "lesson", trackMistakes: true, allowUndo: false,
  steps: [{ type: "exercise", stepId: exercise.id, exercise }],
  ...extra,
});
const open = (definition: SessionDefinition) =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SessionScreen definition={definition} targetLanguage="English" />
    </SafeAreaProvider>
  );
const wrongAnswer = () => {
  fireEvent.changeText(screen.getByTestId("type-answer-input"), "She work in a factory.");
  fireEvent.press(screen.getByTestId("session-check"));
};
const turnOn = () => act(async () => void (await tutorClient.turnOn({ vendor: "anthropic", baseUrl: "", model: "claude-opus-5-6", key: KEY })));

beforeEach(async () => {
  fetchSpy.mockReset();
  mockBox.stuck = false;
  globalThis.fetch = fetchSpy as never;
  await act(async () => void (await tutorClient.turnOff()));
  useProgress.setState({
    activeCourseId: "en-vi", onboardingDone: true, themePreference: "light", uiLanguage: "vi", activeDays: {}, reviewLog: [], encounters: [], trials: {}, learnerReady: true, grammar: {},
    courses: { "en-vi": { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards: {} } } as never,
  });
});
afterAll(() => {
  globalThis.fetch = realFetch;
});

test("until the learner turns it on there is no button and no request", () => {
  open(session(typed));
  wrongAnswer();
  expect(screen.getByTestId("rule-box")).toBeTruthy();
  expect(screen.queryByTestId("tutor-why")).toBeNull();
  expect(fetchSpy).not.toHaveBeenCalled();
});

test.each([
  ["vi", /Những gì rời khỏi máy bạn/, /Ai nhận/, /Ai trả tiền/, /Cách dừng/, /hãy dùng một cái tên tự đặt/, /không dành cho người tiêu dùng cá nhân/],
  ["en", /What leaves your phone/, /Who gets it/, /Who pays/, /How to stop/, /use an invented name/, /not for private consumers/],
] as const)("the opt-in screen says what, to whom, who pays and how to stop (%s)", async (lang, ...facts) => {
  useProgress.setState({ uiLanguage: lang });
  renderRouter("./src/app", { initialUrl: "/tutor" });
  await waitFor(() => expect(screen.getByTestId("tutor-vendor-anthropic")).toBeTruthy());
  fireEvent.press(screen.getByTestId("tutor-vendor-anthropic"));
  for (const fact of facts) expect(screen.getByTestId("tutor-disclosure")).toHaveTextContent(fact);
  expect(screen.getByTestId("tutor-disclosure")).toHaveTextContent(/api\.anthropic\.com/);
  expect(screen.queryByTestId("tutor-address")).toBeNull();
});

test("opt in, in order: read, type the key, agree, turn on; another address asks again; then off deletes the key", async () => {
  renderRouter("./src/app", { initialUrl: "/tutor" });
  await waitFor(() => expect(screen.getByTestId("tutor-vendor-openai")).toBeTruthy());
  fireEvent.press(screen.getByTestId("tutor-vendor-openai"));
  fireEvent(screen.getByTestId("tutor-agree"), "valueChange", true);
  fireEvent.changeText(screen.getByTestId("tutor-address"), "https://llm.example.org/v1");
  expect(screen.getByTestId("tutor-agree").props.value).toBe(false);
  expect(screen.getByTestId("tutor-disclosure")).toHaveTextContent(/llm\.example\.org/);
  await act(async () => void fireEvent.press(screen.getByTestId("tutor-turn-on")));
  expect(mockBox.value).toBeNull();

  fireEvent(screen.getByTestId("tutor-agree"), "valueChange", true);
  await act(async () => void fireEvent.press(screen.getByTestId("tutor-turn-on")));
  expect(screen.getByTestId("tutor-problem")).toHaveTextContent(/nhập đủ khóa/);
  fireEvent.changeText(screen.getByTestId("tutor-key"), KEY);
  await act(async () => void fireEvent.press(screen.getByTestId("tutor-turn-on")));
  expect(screen.getByTestId("tutor-on")).toHaveTextContent(/llm\.example\.org/);
  expect(mockBox.value).toContain(KEY);
  // The key is in the secure store only: not on the screen, not in the learner's data.
  expect(JSON.stringify(screen.toJSON())).not.toContain(KEY);
  expect(JSON.stringify(useProgress.getState())).not.toContain(KEY);

  await act(async () => void fireEvent.press(screen.getByTestId("tutor-turn-off")));
  expect(mockBox.value).toBeNull();
  expect(screen.queryByTestId("tutor-on")).toBeNull();
  expect(fetchSpy).not.toHaveBeenCalled();
});

test("Tại sao?: one request on a press, the badge, the caveat, and nothing of it in the results", async () => {
  await turnOn();
  fetchSpy.mockResolvedValue(reply(GOOD));
  open(session(typed));
  wrongAnswer();
  const before = JSON.stringify(useProgress.getState());
  expect(fetchSpy).not.toHaveBeenCalled();
  await act(async () => void fireEvent.press(screen.getByTestId("tutor-why-ask")));
  expect(fetchSpy).toHaveBeenCalledTimes(1);
  const [url, init] = fetchSpy.mock.calls[0];
  expect(url).toBe("https://api.anthropic.com/v1/messages");
  expect(init).toMatchObject({ method: "POST", redirect: "error", credentials: "omit" });
  expect(screen.getByTestId("tutor-why-answer")).toHaveTextContent(/động từ thêm s.*Sai: He live here\..*Đúng: He lives here\..*AI có thể sai/s);
  expect(screen.getByTestId("tutor-badge")).toHaveTextContent(/Anthropic · claude-opus-5-6/);
  expect(screen.getByTestId("rule-box")).toBeTruthy();
  expect(JSON.stringify(useProgress.getState())).toBe(before);
});

test("a refused key and an unusable answer say so, and only a press asks again", async () => {
  await turnOn();
  fetchSpy.mockResolvedValueOnce(reply({}, 401)).mockResolvedValueOnce(reply({ explanation: "Câu \"She works in a factory\" sai vì thừa s." }));
  open(session(typed));
  wrongAnswer();
  await act(async () => void fireEvent.press(screen.getByTestId("tutor-why-ask")));
  expect(screen.getByTestId("tutor-why-failed")).toHaveTextContent(/không nhận khóa/);
  expect(fetchSpy).toHaveBeenCalledTimes(1);
  await act(async () => void fireEvent.press(screen.getByTestId("tutor-why-ask")));
  expect(screen.getByTestId("tutor-why-failed")).toHaveTextContent(/không qua được phần kiểm tra/);
  expect(screen.queryByText(/thừa s/)).toBeNull();
  expect(fetchSpy).toHaveBeenCalledTimes(2);
});

const task = () => writingTasks("en-vi")[0]!;
const writing = (): Exercise => ({ type: "guidedWriting", id: "w1", writingMode: "guided", instruction: task().instruction, rubric: task().rubric, modelAnswers: task().modelAnswers } as Exercise);
const writeText = () => {
  fireEvent.changeText(screen.getByTestId("writing-input"), "I am Lan and I like tea very much.");
  fireEvent.press(screen.getByTestId("session-check"));
};

test("Gợi ý: after the app's own check of a text, never as a score", async () => {
  await turnOn();
  fetchSpy.mockResolvedValue(reply({ hints: [{ quote: "I like tea", hint: "Câu này ổn, bạn có thể nói thêm lý do." }] }));
  open(session(writing()));
  expect(screen.queryByTestId("tutor-hints")).toBeNull();
  writeText();
  await act(async () => void fireEvent.press(screen.getByTestId("tutor-hints-ask")));
  expect(screen.getByTestId("tutor-hints-answer")).toHaveTextContent(/“I like tea”.*không phải là điểm/s);
});

test("a scored check has no AI button", async () => {
  await turnOn();
  open(session(writing(), { kind: "checkpoint", completion: "checkpoint", retryPolicy: "none" }));
  writeText();
  expect(screen.queryByTestId("tutor-hints")).toBeNull();
  expect(fetchSpy).not.toHaveBeenCalled();
});

test("the profile's switch: off leads to the opt-in screen, on is the kill switch", async () => {
  renderRouter("./src/app", { initialUrl: "/profile" });
  await waitFor(() => expect(screen.getByTestId("tutor-card")).toBeTruthy());
  await turnOn();
  expect(screen.getByTestId("tutor-card")).toHaveTextContent(/api\.anthropic\.com/);
  await act(async () => void fireEvent(screen.getByTestId("tutor-switch"), "valueChange", false));
  expect(mockBox.value).toBeNull();
  expect(screen.getByTestId("tutor-card")).toHaveTextContent(/Đang tắt/);
  fireEvent(screen.getByTestId("tutor-switch"), "valueChange", true);
  await waitFor(() => expect(screen.getPathname()).toBe("/tutor"));
  expect(mockBox.value).toBeNull();
});

test("a key the phone will not delete is named in the profile and on the screen, and can be deleted there later", async () => {
  renderRouter("./src/app", { initialUrl: "/profile" });
  await waitFor(() => expect(screen.getByTestId("tutor-card")).toBeTruthy());
  await turnOn();
  mockBox.stuck = true;
  await act(async () => void fireEvent(screen.getByTestId("tutor-switch"), "valueChange", false));
  expect(screen.getByTestId("tutor-key-left")).toHaveTextContent(/khóa của bạn vẫn còn trong máy/);
  expect(mockBox.value).not.toBeNull();
  mockBox.stuck = false;
  await act(async () => void fireEvent.press(screen.getByTestId("tutor-delete-key")));
  expect(mockBox.value).toBeNull();
  expect(screen.queryByTestId("tutor-key-left")).toBeNull();
});

test("a text that is too long is not sent, and the learner is told", async () => {
  await turnOn();
  open(session(writing()));
  fireEvent.changeText(screen.getByTestId("writing-input"), "I am Lan and I like tea. ".repeat(30));
  fireEvent.press(screen.getByTestId("session-check"));
  await act(async () => void fireEvent.press(screen.getByTestId("tutor-hints-ask")));
  expect(screen.getByTestId("tutor-hints-failed")).toHaveTextContent(/600 ký tự nên chưa có gì được gửi/);
  expect(fetchSpy).not.toHaveBeenCalled();
});

test("the privacy screen shows the policy of this build", async () => {
  renderRouter("./src/app", { initialUrl: "/privacy" });
  await waitFor(() => expect(screen.getByTestId("privacy-policy")).toHaveTextContent(/2\.0.*Trợ giúp bằng AI/s));
});
