/** P5g: the ear lab from the short check to "before and after", with made-up clips; Practice and Today; what a label may say. */
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { earContrast, signedEarContrast } from "../src/lib/__tests__/helpers/ear-contrast";
import { probeSet, probeTrials } from "../src/lib/ear/checks";
import { EAR_DEFAULT, type EarRecord, type EarState } from "../src/lib/ear/progress";
import { BLOCK, SESSION_TRIALS_MIN } from "../src/lib/ear/training";
import type { EarContrast } from "../src/lib/ear/types";
import { useProgress } from "../src/lib/store";

const mockAudio = { finished: false, listeners: new Set<() => void>(), play: jest.fn(), pause: jest.fn(), replace: jest.fn() };
jest.mock("expo-audio", () => {
  const { useSyncExternalStore } = jest.requireActual("react") as typeof import("react");
  const player = { play: () => mockAudio.play(), pause: () => mockAudio.pause(), replace: (s: unknown) => mockAudio.replace(s), seekTo: jest.fn(), setPlaybackRate: jest.fn(), remove: jest.fn() };
  return {
    useAudioPlayer: () => player,
    useAudioPlayerStatus: () => {
      const didJustFinish = useSyncExternalStore(
        (l: () => void) => {
          mockAudio.listeners.add(l);
          return () => mockAudio.listeners.delete(l);
        },
        () => mockAudio.finished
      );
      return { playing: false, didJustFinish, currentTime: 0, duration: 1, isLoaded: true };
    },
    createAudioPlayer: () => player,
    setAudioModeAsync: async () => {},
  };
});

const mockContrast: { it: EarContrast } = { it: {} as EarContrast };
const mockSource = (key: string) => mockContrast.it.clips.findIndex((c) => c.key === key) + 1;
const mockSeed: { it?: number } = {};
jest.mock("../src/lib/ear/training", () => {
  const actual = jest.requireActual<typeof import("../src/lib/ear/training")>("../src/lib/ear/training");
  return { ...actual, startTraining: (...[contrast, options]: Parameters<typeof actual.startTraining>) => actual.startTraining(contrast, { ...options, seed: mockSeed.it ?? options.seed }) };
});
jest.mock("../src/lib/ear/content", () => ({
  earContrasts: () => [mockContrast.it],
  earContrast: (_course: string, id: string) => (id === mockContrast.it.id ? mockContrast.it : undefined),
  earSources: (_course: string, clips: { key: string }[]) => clips.map((c) => mockSource(c.key)),
}));
jest.mock("../src/lib/course-profile", () => {
  const actual = jest.requireActual("../src/lib/course-profile") as typeof import("../src/lib/course-profile");
  const withEar = (id: string) => ({ ...actual.courseProfile(id), capabilities: { ...actual.courseProfile(id).capabilities, ear: id === "ko-vi" } });
  return { ...actual, courseProfile: withEar, hasCapability: (id: string, cap: string) => (withEar(id).capabilities as Record<string, unknown>)[cap] === true };
});

function clipEnds() {
  for (const finished of [true, false]) {
    act(() => {
      mockAudio.finished = finished;
      mockAudio.listeners.forEach((l) => l());
    });
  }
}

const DAY = 86_400_000;
const ID = "ko.made-up";
const heard = (): EarContrast["clips"][number] => mockContrast.it.clips[(mockAudio.replace.mock.calls.at(-1)![0] as number) - 1]!;
/** The spelling of an option, as TalkBack gets it. */
const labelOf = (side: 0 | 1) => screen.getByTestId(`ear-option-${side}`).props.accessibilityLabel as string;
/** The side that shows what the player was given last. */
const rightSide = (): 0 | 1 => (labelOf(0).endsWith(`: ${heard().word}`) ? 0 : 1);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));

function open(url: string, contrasts: Record<string, EarRecord> = {}, courseId = "ko-vi", over: Partial<EarContrast> = {}) {
  mockContrast.it = { ...earContrast(["plain", "tense"]), id: ID, name: "Âm thường, âm căng", categories: [{ id: "plain", label: "âm thường" }, { id: "tense", label: "âm căng" }], explain: { intro: "Lời mở đầu.", points: [{ category: "plain", text: "Cổ họng thả lỏng." }, { category: "tense", text: "Cổ họng siết lại." }], listenFor: "Nghe hơi." }, ...over };
  mockAudio.replace.mockClear();
  useProgress.setState({ activeCourseId: courseId, onboardingDone: true, themePreference: "light", uiLanguage: "vi", courses: {}, activeDays: {}, reviewLog: [], encounters: [], trials: {}, learnerReady: true, ear: { contrasts } });
  renderRouter("./src/app", { initialUrl: url });
}
const kept = () => useProgress.getState().ear.contrasts[ID];
const probe = (right: number, at: number) => ({ at, right, total: probeTrials(mockOf()).length, set: probeSet(probeTrials(mockOf())) });
const mockOf = (): EarContrast => ({ ...earContrast(["plain", "tense"]), id: ID });

test("a weak ear: check without feedback, explanation, the check before, and a first session", async () => {
  open(`/ear/${ID}`);
  expect(await screen.findByText("Kiểm tra ngắn (12 câu)")).toBeTruthy();
  // The explanation says what to listen for: not before the check.
  expect(screen.queryByTestId("ear-open-explain")).toBeNull();
  press("ear-start");
  for (let i = 0; i < 12; i++) {
    expect(screen.getByText(`Câu ${i + 1}/12`)).toBeTruthy();
    expect(heard().heldOut).toBeUndefined();
    expect([labelOf(0), labelOf(1)].sort().join(" ")).not.toMatch(/đúng/i);
    const side = rightSide();
    press(`ear-option-${i % 2 === 0 ? side : 1 - side}`);
    expect(screen.queryByTestId("ear-feedback")).toBeNull();
  }
  expect(kept()!.diagnosis).toMatchObject({ right: 6, total: 12 });
  expect(screen.getByText("Cổ họng siết lại.")).toBeTruthy();
  press("ear-example-tense");
  expect(heard().category).toBe("tense");
  expect(heard().heldOut).toBeUndefined();
  press("ear-explain-done");

  expect(screen.getByText("Kiểm tra trước khi luyện (24 câu)")).toBeTruthy();
  press("ear-start");
  for (let i = 0; i < 24; i++) {
    expect(heard().heldOut).toBeDefined();
    press(`ear-option-${rightSide() === 0 && i % 3 === 0 ? 1 : rightSide()}`);
  }
  expect(kept()!.probes.before!.total).toBe(24);
  expect(screen.getByTestId("ear-said")).toHaveTextContent("Đã lưu kết quả của bạn.");
  expect(screen.getByText("Buổi luyện 1/6")).toBeTruthy();

  press("ear-start");
  const voice = heard().voice;
  // A mistake: both sounds, then the one asked, and the right spelling in words and with an icon.
  const asked = heard();
  const wrong = (1 - rightSide()) as 0 | 1;
  mockAudio.replace.mockClear();
  press(`ear-option-${wrong}`);
  expect(screen.getByTestId("ear-feedback")).toHaveTextContent(new RegExp(`Chưa đúng. Bạn vừa nghe: ${asked.word}`));
  expect(labelOf(wrong)).toMatch(/, chưa đúng$/);
  clipEnds();
  clipEnds();
  const played = mockAudio.replace.mock.calls.map(([s]) => mockContrast.it.clips[(s as number) - 1]!);
  expect(played.map((c) => c.category)).toEqual([asked.category, asked.foil.category, asked.category]);
  expect(new Set(played.map((c) => c.voice))).toEqual(new Set([voice]));
  clipEnds();
  expect(mockAudio.replace).toHaveBeenCalledTimes(3);
  press("ear-next");
  for (let i = 1; i < SESSION_TRIALS_MIN; i++) {
    if (i < BLOCK) expect(heard().voice).toBe(voice);
    press(`ear-option-${rightSide()}`);
    expect(screen.getByTestId("ear-feedback")).toHaveTextContent("Đúng rồi");
    press("ear-next");
  }
  press("ear-stop");
  expect(kept()!.sessions).toMatchObject([{ trials: SESSION_TRIALS_MIN, right: SESSION_TRIALS_MIN - 1 }]);
  expect(screen.getByTestId("ear-said")).toHaveTextContent(`Xong buổi luyện: đúng ${SESSION_TRIALS_MIN - 1}/${SESSION_TRIALS_MIN} câu.`);
  // One session a day.
  expect(screen.getByTestId("ear-status")).toHaveTextContent("Hôm nay vậy là đủ. Mỗi ngày chỉ cần một buổi.");
  expect(screen.queryByTestId("ear-start")).toBeNull();
});

test("a good ear is told so and is not asked to train; a check left half-way leaves nothing", async () => {
  open(`/ear/${ID}`);
  await screen.findByTestId("ear-start");
  press("ear-start");
  press(`ear-option-${rightSide()}`);
  expect(useProgress.getState().ear).toEqual({ contrasts: {} });
  for (let i = 1; i < 12; i++) press(`ear-option-${rightSide()}`);
  expect(screen.getByTestId("ear-status")).toHaveTextContent("Bạn nghe các âm này tốt rồi, không cần luyện.");
  expect(screen.queryByTestId("ear-start")).toBeNull();
});

test("a session left with the close button is kept when it was long enough, and forgotten when not", async () => {
  const now = Date.now();
  const ready: EarRecord = { diagnosis: { at: now - DAY, right: 6, total: 12 }, probes: { before: probe(12, now - DAY) }, sessions: [] };
  open(`/ear/${ID}`, { [ID]: ready });
  await screen.findByTestId("ear-start");
  press("ear-start");
  press("ear-option-0");
  press("ear-stop");
  expect(kept()!.sessions).toEqual([]);
  expect(screen.getByTestId("ear-said")).toHaveTextContent("Buổi luyện dưới 20 câu không được tính.");
  press("ear-start");
  for (let i = 0; i < SESSION_TRIALS_MIN; i++) {
    press("ear-option-0");
    press("ear-next");
  }
  screen.unmount();
  expect(kept()!.sessions).toHaveLength(1);
});

const sessions = (now: number) => Array.from({ length: 6 }, (_, i) => ({ at: now - (40 - i) * DAY, trials: 60, right: 45, mode: "mixed" as const }));

test.each([
  [12, 22, "Bạn phân biệt các âm này tốt hơn trước."],
  [12, 14, "Có thể bạn đã nghe tốt hơn, nhưng chênh lệch nhỏ như vậy cũng có thể do may rủi."],
  [12, 12, "Chưa thấy tiến bộ. Có những âm luyện rồi vẫn khó nghe."],
])("before %i, after %i: says what the numbers allow, and which voices and words were new", async (before, after, verdict) => {
  const now = Date.now();
  open(`/ear/${ID}`, { [ID]: { diagnosis: { at: now - 50 * DAY, right: 6, total: 12 }, probes: { before: probe(before, now - 50 * DAY), after: probe(after, now - 20 * DAY) }, sessions: sessions(now) } }, "ko-vi", { synthetic: true, probe: { voices: ["f"], questions: 24, newVoice: 24, newWord: 8 } });
  expect(await screen.findByTestId("ear-verdict")).toHaveTextContent(verdict);
  expect(screen.getByText(`Trước: ${before}/24`)).toBeTruthy();
  expect(screen.getByTestId("ear-scope")).toHaveTextContent("Bài kiểm tra có 24 câu. Trong đó 24 câu do giọng bạn chưa luyện cùng đọc (nữ: 1, nam: 0). Có 8 câu dùng từ bạn chưa luyện.");
  expect(screen.getByText("Kết quả này nói về khả năng nghe, không nói về phát âm.")).toBeTruthy();
  expect(screen.getByTestId("ear-synthetic")).toHaveTextContent("Giọng máy");
  // The last session is 35 days old: the last check is due.
  expect(screen.getByText("Kiểm tra sau 30 ngày (24 câu)")).toBeTruthy();
});

test("a month later: one more count and no second verdict", async () => {
  const now = Date.now();
  open(`/ear/${ID}`, { [ID]: { diagnosis: { at: now - 80 * DAY, right: 6, total: 12 }, probes: { before: probe(12, now - 80 * DAY), after: probe(14, now - 40 * DAY), later: probe(22, now - DAY) }, sessions: sessions(now) } });
  expect(await screen.findByTestId("ear-verdict")).toHaveTextContent("Có thể bạn đã nghe tốt hơn, nhưng chênh lệch nhỏ như vậy cũng có thể do may rủi.");
  expect(screen.getByText("Lần cuối: 22/24")).toBeTruthy();
  expect(screen.getByTestId("ear-later-note")).toHaveTextContent("Lần kiểm tra cuối, khoảng một tháng sau, chỉ để bạn tham khảo. Nhận xét ở trên chỉ so sánh trước và sau khi luyện.");
});

test("sentences read by people: letters on the buttons, a place to listen at, and the words only after the answer", async () => {
  // A session's seed is the clock: a fixed one here, so that every run asks the same questions.
  mockSeed.it = 1;
  const now = Date.now();
  const signed = signedEarContrast(["plain", "tense"]);
  open(`/ear/${ID}`, { [ID]: { diagnosis: { at: now - DAY, right: 6, total: 12 }, probes: { before: { at: now - DAY, right: 12, total: 24, set: 1 } }, sessions: [] } }, "ko-vi", { clips: signed.clips });
  await screen.findByTestId("ear-start");
  press("ear-start");
  const compared: string[] = [];
  for (let i = 0; i < 4; i++) {
    const asked = heard();
    expect(screen.getByText("Nghe âm tiết ở chỗ đánh dấu: đó là âm nào?")).toBeTruthy();
    expect(screen.getByTestId("ear-place")).toHaveTextContent(/^Chú ý phần (đầu|giữa|cuối) câu\.$/);
    expect([labelOf(0), labelOf(1)].map((l) => l.replace(/^.*: /, "")).sort()).toEqual(["PLAIN, âm thường", "TENSE, âm căng"]);
    expect(screen.queryByText(new RegExp(asked.word))).toBeNull();
    mockAudio.replace.mockClear();
    press(`ear-option-${labelOf(0).includes(asked.sign!) ? 1 : 0}`);
    expect(screen.getByTestId("ear-feedback")).toHaveTextContent(new RegExp(`Bạn vừa nghe: ${asked.word}`));
    clipEnds();
    clipEnds();
    // Both sounds between two hearings of the one asked, and the text of both.
    const played = mockAudio.replace.mock.calls.map(([s]) => mockContrast.it.clips[(s as number) - 1]!);
    expect(played.map((c) => c.category)).toEqual([asked.category, asked.foil.category, asked.category]);
    expect(played[2]).toBe(asked);
    expect(screen.getByTestId("ear-sentence")).toHaveTextContent(new RegExp(`${asked.sentence!}.*Để so sánh: ${played[1]!.word}.*${played[1]!.sentence!}`));
    compared.push(played[1]!.key);
    clipEnds();
    press("ear-next");
  }
  expect(new Set(compared).size).toBeGreaterThan(2);
  mockSeed.it = undefined;
});

test("the list and the Practice card show only where the course has clips", async () => {
  open("/ear");
  expect(await screen.findByTestId(`ear-contrast-${ID}`)).toHaveTextContent(/Chưa kiểm tra/);
  screen.unmount();
  open("/practice");
  expect(await screen.findByTestId("practice-ear")).toBeTruthy();
  screen.unmount();
  open("/practice", {}, "zh-vi");
  expect(await screen.findByTestId("practice-review-words")).toBeTruthy();
  expect(screen.queryByTestId("practice-ear")).toBeNull();
});

test("Today names a contrast after a check said so, on one day a week", async () => {
  const now = Date.now();
  const weak: EarRecord = { diagnosis: { at: now - DAY, right: 6, total: 12 }, probes: {}, sessions: [] };
  open("/today");
  await screen.findByTestId("today-streak");
  expect(screen.queryByTestId("today-ear")).toBeNull();
  expect(useProgress.getState().ear).toEqual(EAR_DEFAULT);
  screen.unmount();
  open("/today", { [ID]: weak });
  expect(await screen.findByTestId("today-ear")).toHaveTextContent(/Âm thường, âm căng: bài kiểm tra cho thấy/);
  const shown = useProgress.getState().ear as EarState;
  expect(shown.suggestedDay).toBeDefined();
  screen.unmount();
  open("/today", { [ID]: weak });
  const yesterday = new Date(now - DAY);
  act(() => {
    useProgress.setState({ ear: { ...shown, suggestedDay: `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}` } });
  });
  await waitFor(() => expect(screen.queryByTestId("today-ear")).toBeNull());
});
