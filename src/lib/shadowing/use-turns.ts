/**
 * P5d (reduced): the model sentence and the learner's own recording, one after the other, with a single player: the two
 * can never sound together. The model is the bundled clip, or the installed device voice in a course that uses it.
 */
import { useAudioPlayer, type AudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import { useEffect, useEffectEvent, useState } from "react";
import { AppState } from "react-native";

import { DEVICE_VOICE_RATE, type DeviceVoice } from "../stories/read-along";

export type Turn = { who: "model"; clip: number } | { who: "model"; text: string; voice: DeviceVoice } | { who: "own"; uri: string };

export type Turns = {
  /** Whose turn sounds now. */
  playing: "model" | "own" | null;
  /** The device voice is listed but cannot speak (its data was never downloaded). */
  voiceFailed: boolean;
  play: (turns: Turn[]) => void;
  stop: () => void;
};

export function useTurns(): Turns {
  const [queue, setQueue] = useState<Turn[]>([]);
  const [voiceFailed, setVoiceFailed] = useState(false);
  const player = useAudioPlayer(null);
  const turn = queue[0];

  const next = useEffectEvent(() => setQueue((q) => q.slice(1)));
  const fail = useEffectEvent(() => {
    setVoiceFailed(true);
    setQueue([]);
  });

  useEffect(() => {
    if (!turn) return;
    let current = true;
    if ("voice" in turn) {
      Speech.speak(turn.text, {
        language: turn.voice.language,
        voice: turn.voice.identifier,
        rate: DEVICE_VOICE_RATE,
        onDone: () => void (current && next()),
        onError: () => void (current && fail()),
      });
      return () => {
        current = false;
        void Speech.stop();
      };
    }
    const ended = player.addListener("playbackStatusUpdate", (status) => {
      if (current && status.didJustFinish) next();
    });
    player.replace("clip" in turn ? turn.clip : { uri: turn.uri });
    player.play();
    return () => {
      current = false;
      ended.remove();
      pause(player);
    };
  }, [player, turn]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") setQueue([]);
    });
    return () => sub.remove();
  }, []);

  // A new array every time, so that a second tap starts from the beginning.
  const play = (turns: Turn[]) => setQueue(turns.map((t) => ({ ...t })));
  // At once, not with the next render: the microphone may open right after.
  const stop = () => {
    void Speech.stop();
    pause(player);
    setQueue([]);
  };
  return { playing: turn?.who ?? null, voiceFailed, play, stop };
}

function pause(player: AudioPlayer): void {
  try {
    player.pause();
  } catch {
    // The screen closed and the player is already released.
  }
}
