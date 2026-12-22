/**
 * Story read-along playback (P5b): a pure machine over the story's
 * sentence clips. "Listen" plays the sentences in order from the current
 * one, each sentence highlighted while it plays; tapping a sentence's play
 * button jumps there; the end of the last sentence stops at the top.
 * Backgrounding pauses. Learning mode only — no play caps, nothing scored.
 * P5i: after a sentence in `stops` (one that is followed by a question) playback waits at the start of the next
 * sentence: it never stops inside a sentence, and one tap goes on.
 */

export type StoryPlaybackState = {
  /** Sentence being played (or paused on); null = stopped. */
  index: number | null;
  playing: boolean;
  /** The whole story played through at least once. */
  finishedOnce: boolean;
  /** Playback stopped by itself after this sentence, for its question; a pause of the learner never sets it. */
  waitsAfter?: number;
};

export type StoryPlaybackEvent =
  | { type: "play" }
  | { type: "playFrom"; index: number }
  | { type: "pause" }
  | { type: "sentenceEnded" }
  | { type: "appBackground" };

export const initialStoryPlayback: StoryPlaybackState = { index: null, playing: false, finishedOnce: false };

const NO_STOPS: ReadonlySet<number> = new Set();

export function storyPlaybackReducer(count: number, stops: ReadonlySet<number> = NO_STOPS) {
  return (state: StoryPlaybackState, event: StoryPlaybackEvent): StoryPlaybackState => {
    if (count <= 0) return state;
    switch (event.type) {
      case "play":
        return { ...state, index: state.index ?? 0, playing: true, waitsAfter: undefined };
      case "playFrom":
        return event.index >= 0 && event.index < count ? { ...state, index: event.index, playing: true, waitsAfter: undefined } : state;
      case "pause":
      case "appBackground":
        return state.playing ? { ...state, playing: false } : state;
      case "sentenceEnded": {
        if (state.index === null || !state.playing) return state;
        const next = state.index + 1;
        if (next >= count) return { index: null, playing: false, finishedOnce: true };
        return stops.has(state.index) ? { ...state, index: next, playing: false, waitsAfter: state.index } : { ...state, index: next };
      }
    }
  };
}
