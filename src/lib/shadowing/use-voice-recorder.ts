/**
 * P5d (reduced): one recording of the learner's own voice, to hear beside the model. It is made by the phone's plain
 * recorder (expo-audio), not by the speech recogniser: the learner compares, so no text is needed. Nothing is sent to a
 * speech service, a pause does not end the recording, and it works for a language the recogniser does not know.
 *
 * The microphone opens only after a tap, and the permission is asked at that tap (on the web even looking up the
 * permission would ask, so nothing is looked up before). There is one file at a time. It is deleted when a new
 * recording starts, when the sentence changes, when the app goes to the background and when the screen closes; the sweep
 * at the start of the app takes what a killed app left.
 */
import { AudioQuality, IOSOutputFormat, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, type RecordingOptions } from "expo-audio";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AppState } from "react-native";

import { restorePlaybackAudioMode, stopSpeechPlayback } from "../audio";
import { deleteRecording, sweepSpeechCache } from "../speech/speech-cache";

/** A voice, in one channel. */
const VOICE: RecordingOptions = {
  extension: ".m4a",
  sampleRate: 44100,
  numberOfChannels: 1,
  bitRate: 64000,
  android: { outputFormat: "mpeg4", audioEncoder: "aac" },
  ios: { outputFormat: IOSOutputFormat.MPEG4AAC, audioQuality: AudioQuality.HIGH },
  web: { mimeType: "audio/webm", bitsPerSecond: 64000 },
};
/** The longest sentence takes about five seconds. */
export const RECORDING_MAX_MS = 20_000;
/** Under this, it was a tap by mistake. */
export const RECORDING_MIN_MS = 500;

export type RecorderPhase = "idle" | "starting" | "recording" | "stopping";
/** Why there is no recording after an attempt. */
export type RecorderProblem = "denied" | "failed" | "short";
type State = { phase: RecorderPhase; startedAt: number; uri: string | null; problem: RecorderProblem | null };
const IDLE: State = { phase: "idle", startedAt: 0, uri: null, problem: null };

export type VoiceRecorder = {
  phase: RecorderPhase;
  /** The recording to hear, until the next one or the next sentence. */
  uri: string | null;
  problem: RecorderProblem | null;
  elapsedMs: number;
  start: () => void;
  stop: () => void;
  /** Ends an attempt and deletes its file. */
  discard: () => void;
};

export function useVoiceRecorder(onReady: (uri: string) => void): VoiceRecorder {
  const [state, setState] = useState<State>(IDLE);
  const [elapsedMs, setElapsedMs] = useState(0);
  // The truth between two renders: a double tap, or a permission answered after the screen has closed.
  const now = useRef<State & { attempt: number }>({ ...IDLE, attempt: 0 });
  const failed = useRef(false);
  /** The recorder has let go of the last attempt; it refuses a new one before. */
  const free = useRef<Promise<unknown>>(Promise.resolve());
  const recorder = useAudioRecorder(VOICE, (status) => {
    if (status.hasError) failed.current = true;
  });

  const become = (next: State) => {
    now.current = { ...next, attempt: now.current.attempt };
    setState(next);
  };

  /** Ends a recording nobody will hear. */
  const abandon = () => {
    free.current = recorder
      .stop()
      .catch(() => {})
      .then(() => deleteOne(recorder.uri))
      .then(restorePlaybackAudioMode);
    return free.current;
  };

  const discard = () => {
    const { phase, uri } = now.current;
    now.current.attempt += 1;
    deleteOne(uri);
    if (phase === "recording") void abandon();
    become(IDLE);
  };

  const start = async () => {
    if (now.current.phase !== "idle") return;
    discard();
    const { attempt } = now.current;
    const current = () => now.current.attempt === attempt;
    failed.current = false;
    become({ ...IDLE, phase: "starting" });
    try {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!current()) return;
      if (!granted) return become({ ...IDLE, problem: "denied" });
      stopSpeechPlayback();
      await free.current;
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await recorder.prepareToRecordAsync();
      if (!current()) return void abandon();
      recorder.record();
      setElapsedMs(0);
      become({ ...IDLE, phase: "recording", startedAt: Date.now() });
    } catch {
      await abandon();
      if (current()) become({ ...IDLE, problem: "failed" });
    }
  };

  const stop = async () => {
    const { phase, attempt, startedAt } = now.current;
    if (phase !== "recording") return;
    become({ ...now.current, phase: "stopping" });
    let uri: string | null = null;
    try {
      await recorder.stop();
      uri = recorder.uri;
    } catch {
      failed.current = true;
    }
    // The player must not start while the phone is still set to record: it would be very quiet on an iPhone.
    await restorePlaybackAudioMode();
    if (now.current.attempt !== attempt) return deleteOne(uri);
    const problem = Date.now() - startedAt < RECORDING_MIN_MS ? "short" : failed.current || !uri ? "failed" : null;
    if (problem) {
      deleteOne(uri);
      return become({ ...IDLE, problem });
    }
    become({ ...IDLE, uri });
    onReady(uri!);
  };

  const background = useEffectEvent(() => {
    // Not while the permission is asked: its dialog also sends the app to the background.
    if (now.current.phase === "recording") discard();
  });
  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next !== "active") background();
    });
    return () => sub.remove();
  }, []);

  const tick = useEffectEvent((startedAt: number) => {
    const ms = Date.now() - startedAt;
    setElapsedMs(ms);
    if (ms >= RECORDING_MAX_MS) void stop();
  });
  useEffect(() => {
    if (state.phase !== "recording") return;
    const timer = setInterval(() => tick(state.startedAt), 250);
    return () => clearInterval(timer);
  }, [state.phase, state.startedAt]);

  const leave = useEffectEvent(() => {
    const { phase, uri } = now.current;
    now.current.attempt += 1;
    deleteOne(uri);
    // The recorder is released with the screen; the file of an unfinished recording is taken by the sweep.
    sweepSpeechCache();
    if (phase !== "idle") void restorePlaybackAudioMode();
  });
  useEffect(() => () => leave(), []);

  return { phase: state.phase, uri: state.uri, problem: state.problem, elapsedMs, start: () => void start(), stop: () => void stop(), discard };
}

/** In a browser the recording is a blob in memory, not a file. */
function deleteOne(uri: string | null | undefined): void {
  if (uri?.startsWith("blob:")) URL.revokeObjectURL(uri);
  else deleteRecording(uri);
}
