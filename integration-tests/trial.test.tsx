/** P5j: the screen "Thử nghiệm của bạn", from the start to the result, and the file that may be shared. */
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { useProgress } from "../src/lib/store";
import { startTrial, type Arm, type Trials } from "../src/lib/trial/trial";

const mockShare = jest.fn(async (_name: string, _content: unknown, _title: string) => ({ ok: true }));
jest.mock("../src/lib/backup", () => ({ ...jest.requireActual("../src/lib/backup"), shareJson: (...args: [string, unknown, string]) => mockShare(...args) }));

const DAY = 86_400_000;
const trialWith = (right: [number, number], total: number): Trials => {
  const at = Date.now() - 9 * DAY;
  const words = Object.fromEntries(([0, 1] as Arm[]).flatMap((arm) => Array.from({ length: total }, (_, i) => [`zh:w:${arm}${i}`, { arm, at, group: "zh|noun|short", right: i < right[arm], answeredAt: at + 8 * DAY }])));
  return { predict: { ...startTrial("predict", at), words } };
};

function open(courseId: string, trials: Trials) {
  useProgress.setState({ activeCourseId: courseId, onboardingDone: true, themePreference: "light", uiLanguage: "vi", courses: {}, activeDays: {}, reviewLog: [], encounters: [], storyRecall: true, learnerReady: true, trials });
  renderRouter("./src/app", { initialUrl: "/trial" });
}

test("nothing runs until the learner starts it; one at a time", async () => {
  open("zh-vi", {});
  expect(await screen.findByTestId("trial-predict")).toBeTruthy();
  expect(useProgress.getState().trials).toEqual({});
  fireEvent.press(screen.getByTestId("trial-start-predict"));
  expect(screen.getByTestId("trial-status-predict")).toHaveTextContent(/Đang thu thập: cách A 0\/60 từ, cách B 0\/60 từ/);
  expect(screen.queryByTestId("trial-share-predict")).toBeNull();
  fireEvent.press(screen.getByTestId("trial-start-storyRecall"));
  expect(screen.getByTestId("trial-status-predict")).toHaveTextContent("Đã dừng trước khi đủ từ để so sánh.");
  fireEvent.press(screen.getByTestId("trial-stop-storyRecall"));
  expect(screen.getByTestId("trial-start-storyRecall")).toBeTruthy();
});

test("before 60 words of each way no share is shown; then a range, without a conclusion", async () => {
  open("zh-vi", trialWith([20, 59], 59));
  expect(await screen.findByTestId("trial-status-predict")).toHaveTextContent(/cách A 59\/60/);
  expect(screen.queryByText(/%/)).toBeNull();
});

test("an open result, a decided one, going back to way A, and the shared file", async () => {
  open("zh-vi", trialWith([48, 51], 60));
  expect(await screen.findByTestId("trial-status-predict")).toHaveTextContent("Chưa đủ dữ liệu để kết luận.");
  expect(screen.getByText(/Bạn nhớ 80 % số từ học theo cách A và 85 % theo cách B/)).toBeTruthy();
  fireEvent.press(screen.getByTestId("trial-stop-predict"));
  expect(screen.queryByTestId("trial-use-a-predict")).toBeNull();
  fireEvent.press(screen.getByTestId("trial-share-predict"));
  await waitFor(() => expect(mockShare).toHaveBeenCalled());
  const [name, content] = mockShare.mock.calls[0]!;
  expect(name).toBe("lingo-trial-predict.json");
  expect(content).toEqual({ trial: "predict", ordinary: { right: 48, total: 60 }, tried: { right: 51, total: 60 }, medianDays: [8, 8] });
});

test("when way A won, the learner may keep it", async () => {
  open("zh-vi", trialWith([57, 30], 60));
  expect(await screen.findByTestId("trial-status-predict")).toHaveTextContent("Cách A có vẻ hợp với bạn hơn.");
  expect(screen.getByText(/Kết luận này có thể sai/)).toBeTruthy();
  fireEvent.press(screen.getByTestId("trial-stop-predict"));
  fireEvent(screen.getByTestId("trial-use-a-predict"), "valueChange", true);
  expect(useProgress.getState().trials.predict!.ordinaryFromNow).toBe(true);
});

test("a course without enough words offers no trial", async () => {
  open("ko-en", {});
  expect(await screen.findByText("Khoá này chưa đủ từ để so sánh hai cách học.")).toBeTruthy();
});
