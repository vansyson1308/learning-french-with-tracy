/** Plays a few bundled clips one after the other. Nothing plays unless a button asked for it, or after the app left the screen. */
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useEffect, useReducer } from "react";
import { AppState } from "react-native";

type Queue = { sources: readonly number[]; at: number } | null;
type Action = { type: "play"; sources: readonly number[] } | { type: "stop" } | { type: "ended" };

// A new object each time, so the same clip can be asked for twice.
function reduce(queue: Queue, action: Action): Queue {
  if (action.type === "play") return action.sources.length === 0 ? null : { sources: action.sources, at: 0 };
  if (action.type === "stop" || queue === null || queue.at + 1 >= queue.sources.length) return null;
  return { ...queue, at: queue.at + 1 };
}

/** `at`: how far the clip that plays has come, 0 to 1; `index`: which of the clips it is. */
export function useClips(): { play: (sources: readonly number[]) => void; stop: () => void; playing: boolean; index: number; at: number } {
  const [queue, dispatch] = useReducer(reduce, null);
  const player = useAudioPlayer(undefined, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    const source = queue?.sources[queue.at];
    if (source === undefined) player.pause();
    else {
      player.replace(source);
      player.play();
    }
  }, [player, queue]);

  useEffect(() => {
    if (status.didJustFinish) dispatch({ type: "ended" });
  }, [status.didJustFinish]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next !== "active") dispatch({ type: "stop" });
    });
    return () => sub.remove();
  }, []);

  return { play: (sources) => dispatch({ type: "play", sources }), stop: () => dispatch({ type: "stop" }), playing: queue !== null, index: queue?.at ?? 0, at: queue !== null && status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0 };
}
