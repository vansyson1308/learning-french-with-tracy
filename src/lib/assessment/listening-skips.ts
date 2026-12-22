/**
 * QC 2026-12-22 §1.1: listening items skipped because the device cannot play them (no voice for the course's language,
 * no audio). They leave the score — session/reducer.ts records a skip as no first result — and the result says how
 * many were skipped and why. With no listening item answered the app says nothing about listening and nothing about a
 * full level: a checkpoint has no listening objective to report (only audio items carry them, pinned by the test), an
 * exam sitting gets no readiness band (exam/engine.ts scoreExam), the A1 estimate stays incomplete (estimate.ts).
 */
import type { Exercise } from "../types";

const LISTENING_TYPES: ReadonlySet<Exercise["type"]> = new Set<Exercise["type"]>(["listeningComprehension", "dictation"]);

export function isListeningType(type: Exercise["type"]): boolean {
  return LISTENING_TYPES.has(type);
}

export type ListeningSkips = { skipped: number; answered: number };

type Step = { type: string; stepId: string; exercise?: { type: Exercise["type"] } };

/** Listening items of a finished session: how many were skipped and how many were answered. */
export function listeningSkips(
  steps: readonly Step[],
  firstResults: Readonly<Record<string, boolean>>,
  skipped: Readonly<Record<string, boolean>>
): ListeningSkips {
  const ids = steps.filter((s) => s.type === "exercise" && s.exercise !== undefined && isListeningType(s.exercise.type)).map((s) => s.stepId);
  return {
    skipped: ids.filter((id) => skipped[id] === true).length,
    answered: ids.filter((id) => skipped[id] !== true && firstResults[id] !== undefined).length,
  };
}

/** Which sentence the result shows: none, some items left out, or no statement about listening at all. */
export function listeningSkipNotice(s: ListeningSkips): "none" | "some" | "all" {
  if (s.skipped === 0) return "none";
  return s.answered === 0 ? "all" : "some";
}
