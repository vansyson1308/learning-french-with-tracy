/** P5d (reduced): "Nói theo", from the card in Practice to the last sentence, with and without a recording. */
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import * as Speech from "expo-speech";
import { AppState } from "react-native";

import { courseBundle } from "../src/lib/course-bundle";
import { deleteRecording, sweepSpeechCache } from "../src/lib/speech/speech-cache";
import { useProgress } from "../src/lib/store";

const mockCalls: string[] = [];
const mockAudio = { granted: true, prepareFails: false, stopFails: false, files: 0, finish: (() => {}) as () => void, prepare: Promise.resolve() };

jest.mock("expo-audio", () => {
  const React = jest.requireActual("react");
  const clip = (source: unknown) => (typeof source === "object" && source !== null && "uri" in source ? `own ${(source as { uri: string }).uri}` : "model");
  return {
    IOSOutputFormat: { MPEG4AAC: "aac " },
    AudioQuality: { HIGH: 96 },
    createAudioPlayer: () => ({ seekTo: jest.fn(), play: jest.fn(), pause: jest.fn(), replace: jest.fn() }),
    setAudioModeAsync: async (mode: { allowsRecording?: boolean }) => void mockCalls.push(mode.allowsRecording ? "mode record" : "mode play"),
    requestRecordingPermissionsAsync: async () => {
      mockCalls.push("ask");
      return { granted: mockAudio.granted };
    },
    useAudioPlayer: () =>
      React.useState(() => ({
        replace: (s: unknown) => mockCalls.push(`play ${clip(s)}`),
        play: () => {},
        pause: () => mockCalls.push("pause"),
        seekTo: () => {},
        setPlaybackRate: () => {},
        addListener: (_: string, heard: (status: { didJustFinish: boolean }) => void) => {
          mockAudio.finish = () => heard({ didJustFinish: true });
          return { remove: () => void (mockAudio.finish = () => {}) };
        },
      }))[0],
    useAudioPlayerStatus: () => ({ didJustFinish: false, playing: false, currentTime: 0, duration: 1, isLoaded: true }),
    useAudioRecorder: () => {
      React.useEffect(() => () => void mockCalls.push("release"), []);
      return React.useState(() => ({
        uri: null as string | null,
        async prepareToRecordAsync() {
          if (mockAudio.prepareFails) throw new Error("no microphone");
          await mockAudio.prepare;
          mockCalls.push("prepare");
        },
        record() {
          mockAudio.files += 1;
          this.uri = `file:///cache/Audio/recording-${mockAudio.files}.m4a`;
          mockCalls.push("record");
        },
        async stop() {
          if (mockAudio.stopFails) throw new Error("stop failed");
          mockCalls.push("stop");
        },
      }))[0];
    },
  };
});
jest.mock("../src/lib/speech/speech-cache", () => ({ ...jest.requireActual("../src/lib/speech/speech-cache"), deleteRecording: jest.fn(), sweepSpeechCache: jest.fn(() => 0) }));

let appState: ((next: string) => void)[] = [];

beforeEach(() => {
  jest.clearAllMocks();
  mockCalls.length = 0;
  Object.assign(mockAudio, { granted: true, prepareFails: false, stopFails: false, files: 0, prepare: Promise.resolve() });
  appState = [];
  jest.spyOn(AppState, "addEventListener").mockImplementation(((_: string, handler: (next: string) => void) => {
    appState.push(handler);
    return { remove: () => void (appState = appState.filter((h) => h !== handler)) };
  }) as never);
});
afterEach(() => jest.restoreAllMocks());

const units = (courseId: string) => courseBundle(courseId)!.pack.sections.flatMap((s) => s.units);
function open(courseId: string, unitsDone: number, url = "/shadowing", placementFloor = 0) {
  const completedLessons = Object.fromEntries(units(courseId).slice(0, unitsDone).flatMap((u) => u.lessons.map((l) => [l.id, true as const])));
  useProgress.setState({
    activeCourseId: courseId,
    onboardingDone: true,
    themePreference: "light",
    uiLanguage: "vi",
    courses: { [courseId]: { xp: 5, completedLessons, mistakes: [], wordStats: {}, srs: {}, cards: {} } },
    activeDays: {},
    reviewLog: [],
    encounters: [],
    learnerReady: true,
    trials: {},
    assessmentByTarget: { [courseId.split("-")[0]!]: { checkpointAttempts: [], placement: null, placementFloor } },
  });
  renderRouter("./src/app", { initialUrl: url });
}
/** The router's test renderer runs on fake timers. */
const pass = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
const finish = () => act(async () => mockAudio.finish());
const press = async (id: string) => {
  await act(async () => void fireEvent.press(screen.getByTestId(id)));
};
async function record(ms = 1500) {
  await press("shadow-record");
  await screen.findByTestId("shadow-stop");
  await pass(ms);
  await press("shadow-stop");
}
const storeNow = () => JSON.stringify(useProgress.getState());

test("hear, say, hear both in turn; nothing is asked, recorded or stored before and after", async () => {
  open("es-vi", 6);
  expect(await screen.findByTestId("shadow-progress")).toHaveTextContent("Câu 1 trên 8");
  const before = storeNow();
  expect(mockCalls.filter((c) => c !== "mode play")).toEqual([]);

  await press("shadow-hear-model");
  expect(mockCalls).toContain("play model");
  expect(screen.getByTestId("shadow-status")).toHaveTextContent("Đang phát: câu mẫu");

  mockCalls.length = 0;
  await press("shadow-record");
  await screen.findByTestId("shadow-stop");
  // The model is silent before the microphone opens, and the permission is asked at this tap.
  expect(mockCalls[0]).toBe("pause");
  expect(mockCalls.filter((c) => c !== "pause")).toEqual(["ask", "mode record", "prepare", "record"]);
  expect(screen.getByTestId("shadow-hear-model")).toBeDisabled();
  // The clock changes every second: a screen reader must not read it into the recording.
  expect(screen.getByTestId("shadow-clock").props.accessibilityLiveRegion).toBeUndefined();
  expect(screen.queryByTestId("shadow-status")).toBeNull();
  expect(screen.getByTestId("shadow-next")).toBeDisabled();

  await pass(1500);
  mockCalls.length = 0;
  await press("shadow-stop");
  await waitFor(() => expect(screen.getByTestId("shadow-status")).toHaveTextContent("Đang phát: câu mẫu"));
  expect(mockCalls).toEqual(["stop", "mode play", "play model"]);
  await finish();
  expect(screen.getByTestId("shadow-status")).toHaveTextContent("Đang phát: giọng của bạn");
  expect(mockCalls.at(-1)).toBe("play own file:///cache/Audio/recording-1.m4a");
  await finish();
  expect(screen.getByTestId("shadow-status")).toHaveTextContent("");

  // The learner judges: no figure anywhere.
  expect(screen.getByTestId("shadow-compare")).toHaveTextContent(/Bạn tự quyết/);
  expect(screen.queryByText(/%|điểm|đúng|sai/)).toBeNull();

  mockCalls.length = 0;
  await press("shadow-hear-both");
  expect(mockCalls.filter((c) => c.startsWith("play"))).toEqual(["play model"]);
  expect(storeNow()).toBe(before);
});

test("one file at a time: deleted at the next attempt, at the next sentence and on leaving", async () => {
  open("es-vi", 6);
  await screen.findByTestId("shadow-progress");
  await record();
  await screen.findByTestId("shadow-compare");
  await press("shadow-record");
  expect(deleteRecording).toHaveBeenCalledWith("file:///cache/Audio/recording-1.m4a");
  await screen.findByTestId("shadow-stop");
  await pass(1500);
  await press("shadow-stop");
  await screen.findByTestId("shadow-compare");
  await press("shadow-next");
  expect(deleteRecording).toHaveBeenCalledWith("file:///cache/Audio/recording-2.m4a");
  expect(screen.getByTestId("shadow-progress")).toHaveTextContent("Câu 2 trên 8");
  expect(screen.queryByTestId("shadow-compare")).toBeNull();

  await record();
  await screen.findByTestId("shadow-compare");
  jest.mocked(sweepSpeechCache).mockClear();
  screen.unmount();
  expect(deleteRecording).toHaveBeenCalledWith("file:///cache/Audio/recording-3.m4a");
  expect(sweepSpeechCache).toHaveBeenCalled();
});

test("closing the screen while it records stops the recorder and deletes the file", async () => {
  open("es-vi", 6);
  await screen.findByTestId("shadow-progress");
  await press("shadow-record");
  await screen.findByTestId("shadow-stop");
  mockCalls.length = 0;
  screen.unmount();
  await act(async () => {});
  // Stopped before the recorder is released: afterwards it could not be, and a browser would go on recording.
  expect(mockCalls.filter((c) => ["stop", "release", "mode play"].includes(c))).toEqual(["stop", "release", "mode play"]);
  expect(deleteRecording).toHaveBeenCalledWith("file:///cache/Audio/recording-1.m4a");
});

test("closing the screen before the microphone is ready leaves nothing running", async () => {
  open("es-vi", 6);
  await screen.findByTestId("shadow-progress");
  let ready = () => {};
  mockAudio.prepare = new Promise<void>((resolve) => (ready = resolve));
  await press("shadow-record");
  screen.unmount();
  await act(async () => ready());
  expect(mockCalls.at(-1)).toBe("mode play");
  expect(mockCalls).not.toContain("record");
});

test("a finished recording goes with the background, not with a glance at the notifications", async () => {
  open("es-vi", 6);
  await screen.findByTestId("shadow-progress");
  await record();
  await screen.findByTestId("shadow-compare");
  await act(async () => appState.forEach((h) => h("inactive")));
  expect(screen.getByTestId("shadow-compare")).toBeTruthy();
  await act(async () => appState.forEach((h) => h("background")));
  expect(deleteRecording).toHaveBeenCalledWith("file:///cache/Audio/recording-1.m4a");
  expect(screen.queryByTestId("shadow-compare")).toBeNull();
});

test("the start of the app sweeps what a killed app left", async () => {
  open("es-vi", 0, "/practice");
  await screen.findByTestId("practice-shadowing-card");
  expect(sweepSpeechCache).toHaveBeenCalled();
});

test("going to the background ends the recording and deletes it; the permission dialog does not", async () => {
  open("es-vi", 6);
  await screen.findByTestId("shadow-progress");
  await press("shadow-record");
  await screen.findByTestId("shadow-stop");
  await act(async () => appState.forEach((h) => h("background")));
  expect(mockCalls.filter((c) => c === "stop")).toHaveLength(1);
  expect(deleteRecording).toHaveBeenCalledWith("file:///cache/Audio/recording-1.m4a");
  expect(screen.queryByTestId("shadow-compare")).toBeNull();
  expect(screen.getByTestId("shadow-record")).toBeEnabled();
  await record();
  expect(await screen.findByTestId("shadow-compare")).toBeTruthy();
});

test("a recording stops by itself after 20 seconds", async () => {
  open("es-vi", 6);
  await screen.findByTestId("shadow-progress");
  await press("shadow-record");
  await screen.findByTestId("shadow-stop");
  await pass(21_000);
  expect(await screen.findByTestId("shadow-compare")).toBeTruthy();
});

test.each([
  ["denied", { granted: false }, /App chưa được dùng micrô\. Bạn vẫn nghe câu mẫu và nói theo được/],
  ["failed", { prepareFails: true }, /Máy không ghi âm được/],
])("no recording (%s): said plainly, and the practice goes on without one's own voice", async (problem, setup, text) => {
  Object.assign(mockAudio, setup);
  open("es-vi", 6);
  await screen.findByTestId("shadow-progress");
  await press("shadow-record");
  expect(await screen.findByTestId(`shadow-${problem}`)).toHaveTextContent(text);
  expect(screen.queryByTestId("shadow-settings") !== null).toBe(problem === "denied");
  expect(screen.queryByTestId("shadow-hear-both")).toBeNull();
  await press("shadow-hear-model");
  expect(mockCalls.at(-1)).toBe("play model");
  await press("shadow-next");
  expect(screen.getByTestId("shadow-progress")).toHaveTextContent("Câu 2 trên 8");
});

test("a tap by mistake is not a recording", async () => {
  open("es-vi", 6);
  await screen.findByTestId("shadow-progress");
  await record(200);
  expect(await screen.findByTestId("shadow-short")).toBeTruthy();
  expect(deleteRecording).toHaveBeenCalledWith("file:///cache/Audio/recording-1.m4a");
  await record();
  expect(await screen.findByTestId("shadow-compare")).toBeTruthy();
});

test("to the end, without XP, streak or review", async () => {
  open("es-vi", 6);
  await screen.findByTestId("shadow-progress");
  const before = storeNow();
  for (let i = 0; i < 8; i++) await press("shadow-next");
  expect(screen.getByTestId("shadow-done")).toBeTruthy();
  expect(storeNow()).toBe(before);
  await press("shadow-again");
  expect(screen.getByTestId("shadow-progress")).toHaveTextContent("Câu 1 trên 8");
});

test("Korean speaks with the device voice; without one the screen says how to get it", async () => {
  open("ko-vi", 6);
  expect(await screen.findByTestId("shadow-no-voice")).toHaveTextContent(/Chưa có giọng đọc tiếng Hàn trên máy/i);
  expect(screen.queryByTestId("shadow-hear-model")).toBeNull();
  screen.unmount();

  jest.mocked(Speech.getAvailableVoicesAsync).mockResolvedValue([{ identifier: "ko-kr-x-local", name: "ko-local", language: "ko-KR", quality: "Default" }] as never);
  open("ko-vi", 6);
  await press((await screen.findByTestId("shadow-hear-model")).props.testID);
  const [text, options] = jest.mocked(Speech.speak).mock.calls.at(-1)!;
  expect(text).toMatch(/[가-힣]/);
  expect(options).toMatchObject({ language: "ko-KR", voice: "ko-kr-x-local" });
  expect(screen.getByTestId("shadow-status")).toHaveTextContent("Đang phát: câu mẫu");
  await act(async () => (options!.onDone as () => void)());
  expect(screen.getByTestId("shadow-status")).toHaveTextContent("");
  // Listed, but its data was never downloaded.
  await press("shadow-hear-model");
  await act(async () => (jest.mocked(Speech.speak).mock.calls.at(-1)![1]!.onError as (e: Error) => void)(new Error("no data")));
  expect(screen.getByTestId("shadow-no-voice")).toBeTruthy();
  jest.mocked(Speech.getAvailableVoicesAsync).mockResolvedValue([]);
});

test("French: placed at unit 6 it is open at once; later units use the device voice, and without one the clips remain", async () => {
  const floor = units("fr-vi").slice(0, 5).flatMap((u) => u.lessons).length;
  open("fr-vi", 0, "/practice", floor);
  expect(await screen.findByTestId("practice-shadowing")).toBeEnabled();
  screen.unmount();

  open("fr-vi", 10);
  for (let i = 0; i < 8; i++) {
    expect(await screen.findByTestId("shadow-hear-model")).toBeTruthy();
    expect(screen.queryByTestId("shadow-no-voice")).toBeNull();
    await press("shadow-next");
  }
  screen.unmount();

  jest.mocked(Speech.getAvailableVoicesAsync).mockResolvedValue([{ identifier: "fr-fr-x-local", name: "fr-local", language: "fr-FR", quality: "Default" }] as never);
  jest.mocked(Speech.speak).mockClear();
  open("fr-vi", 10);
  for (let i = 0; i < 8; i++) {
    await screen.findByTestId("shadow-progress");
    await press("shadow-hear-model");
    await press("shadow-next");
  }
  expect(jest.mocked(Speech.speak).mock.calls.length).toBeGreaterThan(0);
  expect(jest.mocked(Speech.speak).mock.calls[0]![1]).toMatchObject({ language: "fr-FR", voice: "fr-fr-x-local" });
  jest.mocked(Speech.getAvailableVoicesAsync).mockResolvedValue([]);
});

test("Practice offers it once a unit or two are done, and not in a basic pack", async () => {
  open("es-vi", 0, "/practice");
  expect(await screen.findByTestId("practice-shadowing")).toBeDisabled();
  expect(screen.getByText("Mở ra khi bạn học xong một hoặc hai chương.")).toBeTruthy();
  screen.unmount();
  open("es-vi", 1, "/practice");
  await press((await screen.findByTestId("practice-shadowing")).props.testID);
  expect(await screen.findByTestId("shadow-screen")).toBeTruthy();
  screen.unmount();
  open("pt-en", 2, "/practice");
  await screen.findByTestId("practice-review-words");
  expect(screen.queryByTestId("practice-shadowing-card")).toBeNull();
});
