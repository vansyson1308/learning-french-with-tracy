/**
 * P5i through the real reader: questions about due words with bundled audio, with the device voice and with no audio;
 * the voice waits at the end of the sentence; ignoring, looking up and switching off; the word check leaves out what
 * was answered; the sentence of a stable word and the two mixed-up words in the panel.
 */
import { act, fireEvent, render, screen, userEvent, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import { PostAnswerPanel } from "../src/components/session/post-answer-panel";
import { lexemeMetaFor } from "../src/lib/learning/lexicon-index";
import type { FsrsCardState } from "../src/lib/learning/scheduler";
import { storyAudioSourceFor, storyList } from "../src/lib/stories/content";
import { planStoryRecall } from "../src/lib/stories/recall";
import { forgetSeen } from "../src/lib/stories/seen";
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
type SpeakOptions = { onDone?: () => void };
const Speech = jest.requireMock("expo-speech") as { speak: jest.Mock<void, [string, SpeakOptions]>; stop: jest.Mock; getAvailableVoicesAsync: jest.Mock };

/** The clip of the current sentence plays to its end. */
function clipEnds() {
  for (const finished of [true, false]) {
    act(() => {
      mockAudio.finished = finished;
      mockAudio.listeners.forEach((l) => l());
    });
  }
}

const DAY = 86_400_000;
const strong = (): FsrsCardState => ({ due: Date.now() - 1, stability: 10, difficulty: 5, scheduled_days: 10, learning_steps: 0, reps: 3, lapses: 0, state: "review", last_review: Date.now() - 11 * DAY });

function open(courseId: string, source: "bundled" | "device-voice", make: () => FsrsCardState = strong) {
  const story = storyList(courseId).find((s) => storyAudioSourceFor(courseId, s) === source && s.tokens >= 140)!;
  const cards = Object.fromEntries(story.lexemes.map((id) => [`${id}|recognize`, make()]));
  useProgress.setState({
    activeCourseId: courseId,
    onboardingDone: true,
    themePreference: "light",
    courses: { [courseId]: { xp: 0, completedLessons: {}, mistakes: [], wordStats: {}, cards } } as never,
    activeDays: {},
    reviewLog: [],
    encounters: [],
    storyRecall: true,
    learnerReady: true,
  });
  const { asks, glosses } = planStoryRecall({ courseId, story, cards, encounters: [], now: Date.now(), enabled: true });
  renderRouter("./src/app", { initialUrl: `/story/${story.id}` });
  return { story, asks, glosses, cards };
}

async function choose(courseId: string, ask: { sentence: number; lexeme: string }, right: boolean) {
  const gloss = lexemeMetaFor(courseId, ask.lexeme)!.gloss;
  const options = [0, 1, 2, 3].map((i) => screen.getByTestId(`story-ask-${ask.sentence + 1}-option-${i}`));
  const at = options.findIndex((o) => (o.children[0] as { props: { children: string } }).props.children === gloss);
  expect(at).toBeGreaterThanOrEqual(0);
  await userEvent.press(options[right ? at : (at + 1) % 4]!);
}
const kinds = () => useProgress.getState().encounters.map((e) => e.kind);

beforeEach(() => {
  forgetSeen();
  mockAudio.play.mockClear();
  mockAudio.replace.mockClear();
  Speech.speak.mockClear();
  Speech.getAvailableVoicesAsync.mockReset();
  Speech.getAvailableVoicesAsync.mockImplementation(async () => []);
});

test("with bundled audio: the clip plays to its end, the story waits, an answer is one review, one tap goes on", async () => {
  const { story, asks, cards } = open("es-vi", "bundled");
  const ask = asks[0]!;
  await waitFor(() => expect(screen.getByTestId(`story-ask-${ask.sentence + 1}`)).toBeOnTheScreen());
  await userEvent.press(screen.getByTestId("story-listen"));
  for (let i = 0; i < ask.sentence; i++) {
    clipEnds();
    expect(screen.queryByTestId(`story-ask-${ask.sentence + 1}-resume`)).toBeNull();
  }
  mockAudio.play.mockClear();
  clipEnds(); // the end of the sentence with the question
  expect(screen.getByTestId(`story-ask-${ask.sentence + 1}-resume`)).toBeOnTheScreen();
  expect(mockAudio.play).not.toHaveBeenCalled();
  // The text after the question stays readable.
  expect(screen.getByTestId(`story-sentence-${story.sentences.length}`)).toBeOnTheScreen();

  await choose("es-vi", ask, true);
  const feedback = screen.getByTestId(`story-ask-${ask.sentence + 1}-feedback`);
  expect(feedback).toHaveTextContent(new RegExp(story.sentences[ask.sentence]!.translation.slice(0, 10).replace(/[.?]/g, ".")));
  let state = useProgress.getState();
  expect(state.reviewLog).toHaveLength(1);
  expect(state.reviewLog[0]).toMatchObject({ source: "story", srsRole: "assessment", correct: true, cardKey: `${ask.lexeme}|recognize` });
  expect(state.reviewLog[0]!.mutation).toBeDefined();
  expect(Object.keys(cards).filter((k) => state.courses["es-vi"]!.cards![k] !== cards[k])).toEqual([`${ask.lexeme}|recognize`]);

  await userEvent.press(screen.getByTestId(`story-ask-${ask.sentence + 1}-resume`));
  expect(mockAudio.play).toHaveBeenCalled();
  await userEvent.press(screen.getByTestId("story-finish-reading"));
  state = useProgress.getState();
  expect(state.encounters.map(({ at: _at, courseId: _c, story: _s, ...e }) => e)).toEqual([
    { kind: "in-text-answer", sentence: ask.sentence, lexeme: ask.lexeme, correct: true },
    { kind: "passive-listen", from: 0, to: ask.sentence },
    { kind: "passive-read", from: 0, to: story.sentences.length - 1 },
  ]);
  expect(state.reviewLog).toHaveLength(1);
});

test("with the device voice: the question waits after the sentence is spoken; left alone it records nothing", async () => {
  Speech.getAvailableVoicesAsync.mockImplementation(async () => [{ identifier: "ko-kr-x-kob-local", name: "ko-kr-x-kob-local", language: "ko-KR", quality: "Default" }]);
  const course = ["ko-vi", "de-vi", "es-vi"].find((c) => storyList(c).some((s) => storyAudioSourceFor(c, s) === "device-voice" && s.tokens >= 140))!;
  expect(course).toBe("ko-vi");
  const { story, asks } = open(course, "device-voice");
  const ask = asks[0]!;
  await waitFor(() => expect(screen.getByTestId("story-play")).toBeOnTheScreen());
  await userEvent.press(screen.getByTestId("story-play"));
  const spoken = () => Speech.speak.mock.calls.length;
  for (let i = 0; i <= ask.sentence; i++) act(() => Speech.speak.mock.calls[spoken() - 1]![1].onDone?.());
  expect(Speech.speak.mock.calls[spoken() - 1]![0]).toBe(story.sentences[ask.sentence]!.text);
  await userEvent.press(screen.getByTestId(`story-ask-${ask.sentence + 1}-resume`));
  expect(Speech.speak.mock.calls[spoken() - 1]![0]).toBe(story.sentences[ask.sentence + 1]!.text);
  await userEvent.press(screen.getByTestId("story-finish-reading"));
  expect(useProgress.getState().reviewLog).toEqual([]);
  expect(kinds()).toEqual(["passive-listen", "passive-read"]);
});

test("with no audio: a wrong answer shows the meaning, looking a word up takes its question away", async () => {
  const { asks } = open("ko-vi", "device-voice");
  expect(asks.length).toBeGreaterThan(1);
  await waitFor(() => expect(screen.getByTestId("story-device-voice-hint")).toBeOnTheScreen());
  await choose("ko-vi", asks[0]!, false);
  expect(screen.getByTestId(`story-ask-${asks[0]!.sentence + 1}-feedback`)).toHaveTextContent(new RegExp(lexemeMetaFor("ko-vi", asks[0]!.lexeme)!.gloss.slice(0, 3)));
  expect(useProgress.getState().reviewLog[0]).toMatchObject({ correct: false, source: "story" });

  await userEvent.press(screen.getAllByTestId(`story-word-${asks[1]!.lexeme}`)[0]!);
  expect(screen.queryByTestId(`story-ask-${asks[1]!.sentence + 1}`)).toBeNull();
  expect(kinds()).toEqual(["in-text-answer", "gloss-tap"]);
  // A word answered in the text needs no second check: no "learn this word" on its sheet.
  await userEvent.press(screen.getAllByTestId(`story-word-${asks[0]!.lexeme}`)[0]!);
  expect(screen.getByTestId("story-word-sheet")).toBeOnTheScreen();
  expect(screen.queryByTestId("story-learn-word")).toBeNull();
  // Opening it after the answer is not a look-up.
  expect(kinds()).toEqual(["in-text-answer", "gloss-tap"]);
  expect(useProgress.getState().reviewLog).toHaveLength(1);
});

test("a translation once seen keeps its question away when the story is opened again", async () => {
  const { story, asks } = open("es-vi", "bundled");
  const id = `story-ask-${asks[0]!.sentence + 1}`;
  await waitFor(() => expect(screen.getByTestId(id)).toBeOnTheScreen());
  await userEvent.press(screen.getByTestId(`story-translate-${asks[0]!.sentence + 1}`));
  expect(screen.queryByTestId(id)).toBeNull();
  screen.unmount();
  renderRouter("./src/app", { initialUrl: `/story/${story.id}` });
  await waitFor(() => expect(screen.getByTestId("story-text")).toBeOnTheScreen());
  expect(screen.queryByTestId(id)).toBeNull();
});

test("one tap stops the questions; a weak word is shown its meaning and stays due", async () => {
  const { asks } = open("es-vi", "bundled");
  await waitFor(() => expect(screen.getByTestId(`story-ask-${asks[0]!.sentence + 1}`)).toBeOnTheScreen());
  await userEvent.press(screen.getByTestId(`story-ask-${asks[0]!.sentence + 1}-off`));
  expect(screen.queryAllByTestId(/^story-ask-/)).toEqual([]);
  expect(useProgress.getState().storyRecall).toBe(false);
  screen.unmount();

  const weak = open("es-vi", "bundled", () => ({ ...strong(), stability: 0.5, last_review: Date.now() - 90 * DAY }));
  expect(weak.asks).toEqual([]);
  await waitFor(() => expect(screen.getAllByTestId(/^story-gloss-/)).toHaveLength(weak.glosses.length));
  expect(weak.glosses.length).toBeGreaterThan(0);
  await userEvent.press(screen.getByTestId("story-finish-reading"));
  expect(useProgress.getState().reviewLog).toEqual([]);
  expect(useProgress.getState().courses["es-vi"]!.cards).toEqual(weak.cards);
});


test("the setting is in Profile where the course has stories", async () => {
  open("es-vi", "bundled");
  screen.unmount();
  renderRouter("./src/app", { initialUrl: "/profile" });
  const toggle = await screen.findByTestId("story-recall-switch");
  expect(toggle).toHaveProp("value", true);
  fireEvent(toggle, "valueChange", false);
  expect(useProgress.getState().storyRecall).toBe(false);
});

describe("after an answer", () => {
  const stable = () => ({ ...strong(), stability: 40, due: Date.now() + DAY });

  test("a stable word shows another sentence than the time before, a newer word its own", async () => {
    const { story } = open("es-vi", "bundled", stable);
    screen.unmount();
    const itemId = story.lexemes.find((id) => story.sentences.some((s) => s.pieces.filter((p) => p[1]).length > 2 && s.pieces.some((p) => p[1] === id)) && lexemeMetaFor("es-vi", id)?.example)!;
    const own = lexemeMetaFor("es-vi", itemId)!.example!.es!;
    const shown = () => {
      render(<PostAnswerPanel courseId="es-vi" itemId={itemId} correct />);
      const text = (screen.getByTestId("panel-example").props as { children: string }).children;
      screen.unmount();
      return text;
    };
    expect(shown()).toBe(own);
    useProgress.setState({ reviewLog: [{ courseId: "es-vi", cardKey: `${itemId}|recognize` }] as never });
    expect(shown()).not.toBe(own);
    useProgress.setState((s) => ({ courses: { "es-vi": { ...s.courses["es-vi"]!, cards: { [`${itemId}|recognize`]: strong() } } } }));
    expect(shown()).toBe(own);
  });

  test("two words mixed up stand side by side with their meanings", () => {
    render(<PostAnswerPanel courseId="es-vi" itemId="es:w:hombre" correct contrastWith="es:w:hombro" />);
    const both = screen.getByTestId("panel-contrast");
    for (const id of ["es:w:hombre", "es:w:hombro"]) {
      expect(both).toHaveTextContent(new RegExp(lexemeMetaFor("es-vi", id)!.surface));
      expect(both).toHaveTextContent(new RegExp(lexemeMetaFor("es-vi", id)!.gloss.split(/[(,]/)[0]!.trim()));
    }
  });
});
