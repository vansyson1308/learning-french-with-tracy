/**
 * What is kept of the ear lab, and what comes next. Counts and days per contrast; no clip, no answer, no recording.
 * Nothing here is read by the review schedule, by XP, by a trial or by the level estimate.
 */
import { addDays, dayString } from "../dates";
import { DIAGNOSTIC_TRIALS, OFFER_BELOW, PROBE_TRIALS_MAX, probeSet, probeTrials } from "./checks";
import { SESSION_TRIALS, type TrainingMode, type TrainingState } from "./training";
import type { EarContrast } from "./types";

export type EarCheck = { at: number; right: number; total: number };
export type EarProbe = EarCheck & { set: number };
export type EarSession = { at: number; trials: number; right: number; mode: TrainingMode };
export const PROBE_KINDS = ["before", "after", "later"] as const;
export type ProbeKind = (typeof PROBE_KINDS)[number];
export type EarRecord = { diagnosis?: EarCheck; probes: Partial<Record<ProbeKind, EarProbe>>; sessions: EarSession[] };
export type EarState = { contrasts: Record<string, EarRecord>; /** Local day Today last suggested the lab. */ suggestedDay?: string };

export const EAR_DEFAULT: EarState = { contrasts: {} };
export const SESSIONS_TO_PROBE = 6;
export const SESSIONS_MAX = 9;
export const STOP_ABOVE = 0.9;
export const LATER_DAYS = 30;
export const SUGGEST_EVERY_DAYS = 7;

const share = (c: EarCheck) => c.right / c.total;
export const emptyRecord = (): EarRecord => ({ probes: {}, sessions: [] });
export const recordOf = (state: EarState, id: string): EarRecord => (Object.hasOwn(state.contrasts, id) ? state.contrasts[id]! : emptyRecord());
export const hearsIt = (diagnosis: EarCheck): boolean => share(diagnosis) >= OFFER_BELOW;

export function trainedOn(state: EarState, now: number): boolean {
  const today = dayString(new Date(now));
  return Object.values(state.contrasts).some((r) => r.sessions.some((s) => dayString(new Date(s.at)) === today));
}

export type EarStep =
  | { step: "diagnose" }
  /** The diagnostic found nothing to train; it can be taken again after LATER_DAYS. */
  | { step: "hearsIt" }
  | { step: "probe"; kind: ProbeKind }
  | { step: "train"; session: number }
  /** Today's session is done, or the probe waits for another day. */
  | { step: "tomorrow" }
  | { step: "waitLater"; from: number; /** Sessions 7 to 9 are open to those the probe leaves at 90 % or below. */ mayTrain: boolean }
  | { step: "finished" };

export function nextStep(state: EarState, id: string, now: number): EarStep {
  const record = recordOf(state, id);
  const { diagnosis, probes, sessions } = record;
  if (diagnosis === undefined) return { step: "diagnose" };
  if (hearsIt(diagnosis) && sessions.length === 0) {
    return now >= addDays(new Date(diagnosis.at), LATER_DAYS).getTime() ? { step: "diagnose" } : { step: "hearsIt" };
  }
  if (probes.later !== undefined) return { step: "finished" };
  if (probes.before === undefined) return { step: "probe", kind: "before" };
  if (share(probes.before) > STOP_ABOVE) return { step: "finished" };
  const today = trainedOn(state, now);
  if (sessions.length < SESSIONS_TO_PROBE) return today ? { step: "tomorrow" } : { step: "train", session: sessions.length + 1 };
  const last = sessions[sessions.length - 1]!;
  if (probes.after === undefined) return dayString(new Date(last.at)) === dayString(new Date(now)) ? { step: "tomorrow" } : { step: "probe", kind: "after" };
  const from = addDays(new Date(last.at), LATER_DAYS).getTime();
  if (now >= from) return { step: "probe", kind: "later" };
  return { step: "waitLater", from, mayTrain: !today && sessions.length < SESSIONS_MAX && share(probes.after) <= STOP_ABOVE };
}

export function sessionMode(record: EarRecord): TrainingMode {
  return record.sessions[record.sessions.length - 1]?.mode ?? "blocks";
}

const withRecord = (state: EarState, id: string, record: EarRecord): EarState => ({ ...state, contrasts: { ...state.contrasts, [id]: record } });

/** Each of these leaves the state alone when the step is not due, so a doubled tap or an old screen writes nothing. */
export function recordDiagnosis(state: EarState, id: string, right: number, total: number, now: number): EarState {
  if (nextStep(state, id, now).step !== "diagnose" || total === 0) return state;
  return withRecord(state, id, { ...recordOf(state, id), diagnosis: { at: now, right, total } });
}

export function recordProbe(state: EarState, contrast: EarContrast, kind: ProbeKind, right: number, now: number): EarState {
  const step = nextStep(state, contrast.id, now);
  if (step.step !== "probe" || step.kind !== kind) return state;
  const trials = probeTrials(contrast);
  const record = recordOf(state, contrast.id);
  return withRecord(state, contrast.id, { ...record, probes: { ...record.probes, [kind]: { at: now, right, total: trials.length, set: probeSet(trials) } } });
}

export function recordSession(state: EarState, id: string, done: Pick<TrainingState, "asked" | "right" | "mode">, now: number): EarState {
  const step = nextStep(state, id, now);
  if (step.step !== "train" && !(step.step === "waitLater" && step.mayTrain)) return state;
  const record = recordOf(state, id);
  return withRecord(state, id, { ...record, sessions: [...record.sessions, { at: now, trials: done.asked.length, right: done.right, mode: done.mode }] });
}

/**
 * Before against after: the one comparison that may say "better". The check a month later is shown as a count, because a
 * second chance to be called better would be a second chance for luck (8.6 % instead of 5 % for somebody who guesses).
 * "better" only when luck alone would seldom do it; "maybe" is up, but not by more than luck can.
 */
export type EarVerdict = "better" | "maybe" | "none" | "notComparable";
const Z = 1.645;

export function verdictOf(before: EarProbe, after: EarProbe): EarVerdict {
  if (before.set !== after.set || before.total !== after.total) return "notComparable";
  const n = before.total;
  const gain = (after.right - before.right) / n;
  if (gain <= 0) return "none";
  const pooled = (after.right + before.right) / (2 * n);
  const error = Math.sqrt((2 * pooled * (1 - pooled)) / n);
  return gain >= Z * error ? "better" : "maybe";
}

/** One contrast Today may name: a diagnostic said there is something to train, and there is a step to take now. */
export function suggestion(state: EarState, offered: readonly string[], now: number): string | null {
  const today = dayString(new Date(now));
  // A day still to come was written by a clock that ran ahead; it would keep Today silent until then.
  if (state.suggestedDay !== undefined && state.suggestedDay < today && state.suggestedDay > dayString(addDays(new Date(now), -SUGGEST_EVERY_DAYS))) return null;
  if (trainedOn(state, now)) return null;
  const due = offered.filter((id) => {
    const { step } = nextStep(state, id, now);
    return recordOf(state, id).diagnosis !== undefined && (step === "probe" || step === "train");
  });
  // The weakest first.
  return due.sort((a, b) => share(recordOf(state, a).diagnosis!) - share(recordOf(state, b).diagnosis!))[0] ?? null;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const isTime = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const isCheck = (v: unknown, max: number): v is EarCheck => isObject(v) && isTime(v.at) && isCount(v.total, max) && v.total > 0 && isCount(v.right, v.total);
const isProbe = (v: unknown): v is EarProbe => isCheck(v, PROBE_TRIALS_MAX) && isCount((v as EarProbe).set, 0xffffffff);
const isSession = (v: unknown): v is EarSession =>
  isObject(v) && isTime(v.at) && isCount(v.trials, SESSION_TRIALS) && v.trials > 0 && isCount(v.right, v.trials) && (v.mode === "blocks" || v.mode === "mixed");
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isId = (id: string) => /^[a-z]{2}\.[a-z0-9-]+$/.test(id);

function isRecord(v: unknown): v is EarRecord {
  if (!isObject(v) || !isObject(v.probes) || !Array.isArray(v.sessions) || v.sessions.length > SESSIONS_MAX) return false;
  const probes = v.probes;
  return (
    (v.diagnosis === undefined || isCheck(v.diagnosis, DIAGNOSTIC_TRIALS)) &&
    v.sessions.every(isSession) &&
    Object.keys(probes).every((k) => (PROBE_KINDS as readonly string[]).includes(k) && isProbe(probes[k]))
  );
}

export const isEarState = (v: unknown): v is EarState =>
  isObject(v) && isObject(v.contrasts) && Object.entries(v.contrasts).every(([id, r]) => isId(id) && isRecord(r)) && (v.suggestedDay === undefined || isDay(v.suggestedDay));

/** Keeps every part that is sound; a damaged contrast is dropped alone. */
export function normalizeEar(v: unknown): EarState {
  if (!isObject(v)) return EAR_DEFAULT;
  const contrasts = isObject(v.contrasts) ? Object.fromEntries(Object.entries(v.contrasts).filter(([id, r]) => isId(id) && isRecord(r))) : {};
  return { contrasts: contrasts as Record<string, EarRecord>, ...(isDay(v.suggestedDay) ? { suggestedDay: v.suggestedDay } : {}) };
}
