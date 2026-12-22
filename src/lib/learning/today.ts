/**
 * TODAY plan composer (Phase 3) — a pure function from explicit state to a
 * session plan. No store reads, no Math.random, no Date.now: same input +
 * same seed → the same plan, which is what makes the whole surface testable.
 *
 * Session shape (one course at a time; the course id drives ids and distractors):
 *   1. WARM-UP  due FSRS cards, most at-risk first — designated assessments
 *   2. NEW      teach card → immediate Fr→En retrieval (the new card's
 *               designated assessment), material drawn ONLY from the PATH
 *               frontier (first incomplete lesson), in authored order;
 *               then the DAILY NEW WORDS (P3e): up to the learner's daily
 *               number of syllabus lexemes whose unit is reached (teach +
 *               recognition probe, + a listening probe when a clip exists)
 *   3. MIXED    reinforcement in the other direction (En→Fr) — practice
 *   4. FINALE   a small match game — reinforcement, never FSRS evidence
 *
 * Budgets cap the SESSION, never the scheduler: due dates are read, never
 * rewritten, and the plan reports the remaining backlog honestly.
 */

import { contentString } from "../content-strings";
import { courseProfile } from "../course-profile";
import { dayString } from "../dates";
import { hashSeed, seededRng } from "../review-builder";
import type { ExerciseStep, PredictStep, SessionStep, TeachStep } from "../session/types";
import type {
  ListeningComprehensionExercise,
  MatchExercise,
  Pack,
  SelectExercise,
  SpeakProductionExercise,
  Word,
} from "../types";

import { contrastStep, type Confusion } from "./confusions";
import { pickDistractors, prepareDistractorPool, type DistractorPool } from "./distractors";
import { dueReviewQueue, type DueItem } from "./engine";
import { isCuratedItemId, surfaceFor } from "./ids";
import { isUnpicturedWord, withPictureCues } from "./picture-cues";
import type { Bridge } from "../bridge/content";
import { enrol, type Trial } from "../trial/trial";
import { trialWord } from "../trial/word";
import { meaningQuestion, PREDICT_MAX, PREDICT_SOUND_MAX, soundQuestion } from "../bridge/predict";
import type { FsrsCardState } from "./scheduler";

export type TodayPreset = "short" | "regular" | "long";

/** Learning-item budgets, not countdown timers (§30). */
export const TODAY_PRESETS: Record<
  TodayPreset,
  { minutes: number; review: number; newItems: number; mixed: number }
> = {
  short: { minutes: 5, review: 5, newItems: 3, mixed: 3 },
  regular: { minutes: 10, review: 10, newItems: 5, mixed: 5 },
  long: { minutes: 15, review: 15, newItems: 8, mixed: 8 },
};

/**
 * P5a: the first session after a pause. About five minutes, reviews only. With more words waiting than fit, those the
 * learner most likely still knows come first: they can be kept with one look, while a forgotten word loses nothing
 * more by waiting its turn.
 */
export const COMEBACK_BUDGET = { minutes: 5, review: 10, newItems: 0, mixed: 3 };
/** With fewer due words than this there is nothing to come back to: an ordinary short session. */
export const COMEBACK_MIN_DUE = 5;

/** Calibration constant for the honest duration estimate (§31). */
export const TODAY_STEP_SECONDS = 20;

export const TODAY_FINALE_MAX_PAIRS = 4;

export type TodayPlanInput = {
  /** The course being composed — resolves stable ids and lexicon metadata. */
  courseId: string;
  pack: Pack;
  completedLessons: Record<string, true>;
  cards: Record<string, FsrsCardState> | undefined;
  preset: TodayPreset;
  /** P5a: the first session after a pause (see COMEBACK_BUDGET). Omitted = the plan as before. */
  comeback?: boolean;
  seed: number;
  now: number;
  /**
   * Accepted placement floor (§87-88): the frontier — and therefore new-word
   * introduction — starts at this global lesson index. Lessons before it are
   * placement-cleared: open for review, never the frontier. 0 = no floor.
   */
  placementFloor?: number;
  /**
   * Sessionable listen-card stimuli (P7 §134-137): itemId → clipId for
   * lexemes whose single-word clip has a bundled asset. Passed in (never
   * read here) so the composer stays pure; empty/omitted disables the
   * listening share entirely — exactly the pre-Phase-7 plan.
   */
  listenClips?: Record<string, string>;
  /**
   * Sessionable speak-card probes (P8 §17): lexemeId → prebuilt elicited
   * production exercise. Passed in (never read here) so the composer stays
   * pure; empty/omitted — no speaking content, no capability, or the
   * learner said "Can't speak now" — composes a fully silent session.
   */
  speakExercises?: Record<string, SpeakProductionExercise>;
  /**
   * P3e daily new words: syllabus candidates in delivery order (unlocked,
   * not yet carded — src/lib/learning/daily-words.ts) and how many a day
   * the learner wants (0–15). Omitted = no daily stream (the pre-P3e plan).
   */
  dailyWords?: { itemId: string; word: Word }[];
  dailyNewWords?: number;
  /**
   * P3e: every syllabus lexeme as a Word — renders due cards of words that
   * came from the daily stream (not in the pack) and widens distractors.
   */
  lexiconWords?: Word[];
  /**
   * P5h: what the learner has through Hán-Việt or English, and the words of other courses they hold: a guess comes
   * before a bridged new word. Omitted (every course without a bridge) = the plan as before.
   */
  bridge?: Bridge | null;
  heldElsewhere?: ReadonlySet<string>;
  /** P5j: the trial of the guess, while it runs or once the learner decided against the guess. */
  predictTrial?: Trial;
  /** P5i: well-known words looked up in a story since their last review: asked first, due or not. */
  lookedUp?: readonly string[];
  /** Due words looked up within the last hours: they wait in the backlog. */
  justLookedUp?: ReadonlySet<string>;
  /** P5i: two look-alike words the learner mixed up twice: one more exercise with both (confusions.ts). */
  confusion?: Confusion | null;
  /** P5e: sentences of due grammar rules the learner keeps breaking (grammar/practice.ts). They are no word reviews. */
  ruleSteps?: readonly ExerciseStep[];
};

export type TodayPlan = {
  /** P5a: this is the small first session after a pause. */
  comeback?: true;
  steps: SessionStep[];
  /** Warm-up reviews included in this session (listening included). */
  reviewCount: number;
  /** P5e: sentences about due grammar rules. Beside reviewCount, which counts words. */
  ruleCount?: number;
  /** Listening reviews among reviewCount (bounded share, P7 §135). */
  listenCount: number;
  /** Speaking reviews among reviewCount (bounded share, P8 §17). */
  speakCount: number;
  /** New words taught (each = teach + immediate assessment), daily words included. */
  newCount: number;
  /** Of newCount: words from the daily-words stream (P3e). */
  dailyCount: number;
  /** All currently due cards, before budgeting (all skills). */
  backlogTotal: number;
  /** Due cards that did NOT fit this session's budget. */
  backlogRemaining: number;
  /** Honest estimate from the actual composed step count. */
  estimatedMinutes: number;
};

/** Listening's bounded slice of the review budget: at most a third (§135). */
export function todayListenBudget(reviewBudget: number): number {
  return Math.floor(reviewBudget / 3);
}

/**
 * Speaking's bounded slice (P8 §17): at most a QUARTER of the review
 * budget, and listening + speaking together never exceed HALF — reading
 * recall stays the session's core, and a learner who cannot speak or
 * listen right now loses at most those slices.
 */
export function todaySpeakBudget(reviewBudget: number, listenTaken: number): number {
  return Math.max(
    0,
    Math.min(Math.floor(reviewBudget / 4), Math.floor(reviewBudget / 2) - listenTaken)
  );
}

type Item = { itemId: string; word: Word };

export function shuffle<T>(items: T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function packWords(pack: Pack): Word[] {
  const seen = new Map<string, Word>();
  for (const section of pack.sections)
    for (const unit of section.units)
      for (const word of unit.words)
        if (!seen.has(word.target)) seen.set(word.target, word);
  return [...seen.values()];
}

/**
 * The PATH frontier: the first lesson the learner has not completed at or
 * after the placement floor (§35, §87-88). Placement-cleared lessons before
 * the floor stay open for review but are never the frontier — TODAY must
 * not re-introduce what the learner placed past.
 */
export function pathFrontierLesson(
  pack: Pack,
  completedLessons: Record<string, true>,
  floorIndex = 0
): { lessonId: string; gradeTargetIds: string[] } | null {
  let globalIndex = -1;
  for (const section of pack.sections)
    for (const unit of section.units)
      for (const lesson of unit.lessons) {
        globalIndex += 1;
        if (globalIndex < floorIndex) continue;
        if (completedLessons[lesson.id]) continue;
        const ids: string[] = [];
        for (const exercise of lesson.exercises) {
          // Grammar drills (articleSelect) carry no gradeTargets by design.
          const targets = "gradeTargets" in exercise ? exercise.gradeTargets ?? [] : [];
          for (const id of targets) if (!ids.includes(id)) ids.push(id); // authored order, deduped
        }
        return { lessonId: lesson.id, gradeTargetIds: ids };
      }
  return null;
}

/**
 * Deterministic select builder shared by all TODAY exercises (§41): four
 * unique options where the pool permits, shuffled answer position,
 * distractors never equal to (or displaying like) the answer.
 */
export function buildSelect(args: {
  courseId: string;
  id: string;
  word: Word;
  pool: readonly Word[] | DistractorPool;
  rng: () => number;
  direction: "targetToNative" | "nativeToTarget";
}): SelectExercise | null {
  const { courseId, word, pool, rng, direction } = args;
  const display = (w: Word) => (direction === "targetToNative" ? w.native : w.target);
  const answerText = display(word);

  // Smart engine (Phase 4): confusables → same POS+topic → same band →
  // same POS → safe fallback, same-gender preference for nouns (in
  // production the option surfaces carry articles — a lone gender would
  // leak the answer). Deterministic under the session rng.
  // Recognition options all carry their word's emoji (an emoji only on the
  // answer would give it away); production options are plain target text.
  const withEmoji = direction === "targetToNative";
  const distractorWords = pickDistractors({
    courseId,
    word,
    pool,
    rng,
    direction,
  });
  const distractors = distractorWords.map((w) => (withEmoji ? { text: display(w), emoji: w.emoji } : { text: display(w) }));
  if (distractors.length === 0) return null;

  // QC 2026-10-30 §2.1: distinct pictures or none (kinship words: none).
  const unpictured = [word, ...distractorWords].some((w) => isUnpicturedWord(courseId, w));
  const options = withPictureCues(
    shuffle(
      [
        withEmoji ? { text: answerText, emoji: word.emoji } : { text: answerText },
        ...distractors,
      ],
      rng
    ),
    unpictured
  );
  return {
    type: "select",
    id: args.id,
    mode: direction,
    // The Select renders `prompt` as the asked word (titles come from the
    // mode): show the target for recognition, the native for production.
    prompt: direction === "targetToNative" ? word.target : word.native,
    audioTarget: word.target,
    options,
    correct: options.findIndex((o) => o.text === answerText),
  };
}

/**
 * Route-facing wrapper: derives the deterministic seed from the state
 * snapshot + local day + preset (§46 — same state, same day, same preset →
 * the same plan), with lint-friendly time defaults. Tests use
 * composeTodaySession directly with explicit values.
 */
export function composeTodayFromSnapshot(args: {
  courseId: string;
  pack: Pack;
  completedLessons: Record<string, true>;
  cards: Record<string, FsrsCardState> | undefined;
  preset: TodayPreset;
  comeback?: boolean;
  placementFloor?: number;
  listenClips?: Record<string, string>;
  speakExercises?: Record<string, SpeakProductionExercise>;
  dailyWords?: { itemId: string; word: Word }[];
  dailyNewWords?: number;
  lexiconWords?: Word[];
  bridge?: Bridge | null;
  heldElsewhere?: ReadonlySet<string>;
  predictTrial?: Trial;
  lookedUp?: readonly string[];
  /** Due words looked up within the last hours: they wait in the backlog. */
  justLookedUp?: ReadonlySet<string>;
  confusion?: Confusion | null;
  ruleSteps?: readonly ExerciseStep[];
  day?: string;
  now?: number;
}): TodayPlan {
  const now = args.now ?? Date.now();
  const day = args.day ?? dayString(new Date(now));
  // The seed and the plan read the same due queues: computed once (D-15 §7).
  const queues = dueQueues(args.courseId, args.cards, now);
  const dueKeys = [...queues.recognize, ...queues.listen, ...queues.speak]
    .map((d) => `${d.key}@${d.dueAt}`)
    .join(",");
  const frontier = pathFrontierLesson(args.pack, args.completedLessons, args.placementFloor ?? 0);
  const seed = hashSeed(`${day}|${args.preset}|${frontier?.lessonId ?? "-"}|${dueKeys}`);
  return composeWithQueues({
    courseId: args.courseId,
    pack: args.pack,
    completedLessons: args.completedLessons,
    cards: args.cards,
    listenClips: args.listenClips,
    speakExercises: args.speakExercises,
    dailyWords: args.dailyWords,
    dailyNewWords: args.dailyNewWords,
    lexiconWords: args.lexiconWords,
    bridge: args.bridge,
    heldElsewhere: args.heldElsewhere,
    predictTrial: args.predictTrial,
    lookedUp: args.lookedUp,
    justLookedUp: args.justLookedUp,
    confusion: args.confusion,
    ruleSteps: args.ruleSteps,
    preset: args.preset,
    comeback: args.comeback,
    seed,
    now,
    placementFloor: args.placementFloor,
  }, queues);
}

type DueQueues = { recognize: DueItem[]; listen: DueItem[]; speak: DueItem[] };

function dueQueues(courseId: string, cards: Record<string, FsrsCardState> | undefined, now: number): DueQueues {
  return {
    recognize: dueReviewQueue(courseId, cards, now),
    listen: dueReviewQueue(courseId, cards, now, "listen"),
    speak: dueReviewQueue(courseId, cards, now, "speak"),
  };
}

export function composeTodaySession(input: TodayPlanInput): TodayPlan {
  return composeWithQueues(input, dueQueues(input.courseId, input.cards, input.now));
}

/**
 * P5h: the guess before a new word, at most PREDICT_MAX a session. It draws from its own random stream, so a plan
 * without a bridge is the plan it was.
 */
type Guess = { step: PredictStep | null; trial?: ExerciseStep["trial"] };

function predictorFor(input: TodayPlanInput, pool: DistractorPool): (item: Item) => Guess {
  const none: Guess = { step: null };
  const { bridge, courseId } = input;
  if (!bridge || (input.predictTrial?.endedAt !== undefined && input.predictTrial.ordinaryFromNow)) return () => none;
  let trial = input.predictTrial?.endedAt === undefined ? input.predictTrial : undefined;
  const rng = seededRng(hashSeed(`predict|${input.seed}`));
  const holds = (id: string) => input.heldElsewhere?.has(id) === true || input.cards?.[`${id}|recognize`] !== undefined;
  const usedRules = new Set<string>();
  let count = 0;
  return ({ itemId, word }) => {
    if (count >= PREDICT_MAX) return none;
    const mix = <T>(items: T[]) => shuffle(items, rng);
    const question =
      meaningQuestion({
        courseId,
        itemId,
        word,
        bridge,
        holds,
        distractors: bridge.links[itemId] === undefined ? [] : pickDistractors({ courseId, word, pool, rng, direction: "targetToNative", count: 6 }).map((w) => w.native),
        shuffle: mix,
      }) ?? (usedRules.size < PREDICT_SOUND_MAX ? soundQuestion({ itemId, bridge, holds, shuffle: mix, used: usedRules }) : null);
    if (question === null) return none;
    if (question.kind === "sound") usedRules.add(question.rule.id);
    count += 1;
    const step: PredictStep = { type: "predict", stepId: `today-predict-${itemId}`, itemId, question, phase: "new" };
    // P5j: a word that could have a guess goes to an arm; the other arm is taught without one.
    const eligible = trial ? trialWord(courseId, itemId) : null;
    if (!trial || !eligible) return { step };
    trial = enrol(trial, [eligible], input.now);
    const arm = trial.words[itemId]?.arm;
    if (arm === undefined) return { step };
    return { step: arm === 1 ? step : null, trial: { id: "predict", word: { ...eligible, arm } } };
  };
}

function composeWithQueues(input: TodayPlanInput, queues: DueQueues): TodayPlan {
  const rng = seededRng(input.seed);
  const packPool = packWords(input.pack);
  // Syllabus lexemes (P3e) render daily-word cards and widen distractors;
  // pack words keep precedence (their authored emoji and gloss).
  const packSurfaces = new Set(packPool.map((w) => w.target));
  const extra = [...(input.lexiconWords ?? []), ...(input.dailyWords ?? []).map((d) => d.word)];
  const extraBySurface = new Map(extra.filter((w) => !packSurfaces.has(w.target)).map((w) => [w.target, w]));
  const words = [...packPool, ...extraBySurface.values()];
  const wordBySurface = new Map(words.map((w) => [w.target, w]));
  // Every distractor pick of the session draws from this one pool: resolve
  // its lexicon metadata once (D-15 §7 — a C2 syllabus is ~12,000 words).
  const pool = prepareDistractorPool(input.courseId, words);
  const steps: SessionStep[] = [];
  // Only words that can be asked count: a small session of none would be an empty one.
  const idOf = (key: string) => key.slice(0, key.lastIndexOf("|"));
  const askable =
    queues.recognize.filter((d) => wordBySurface.has(d.surface)).length +
    queues.listen.filter((d) => input.listenClips?.[idOf(d.key)] !== undefined && wordBySurface.has(d.surface)).length +
    queues.speak.filter((d) => input.speakExercises?.[idOf(d.key)] !== undefined).length;
  const comeback = input.comeback === true && askable >= COMEBACK_MIN_DUE;
  const budgets = comeback ? COMEBACK_BUDGET : TODAY_PRESETS[input.preset];

  // ---- 1. WARM-UP: most at-risk due cards, capped by budget only --------
  // Listening takes a BOUNDED share (≤ a third, P7 §135): reading recall
  // stays the session's core, and a listener without working audio loses at
  // most that slice (each listening step also carries the skip escape).
  const listenClips = input.listenClips ?? {};
  // Backlog honesty: EVERY due listen card counts, sessionable or not — a
  // card whose clip asset is not bundled stays due and stays visible.
  const allListenDue = queues.listen;
  const listenQueue = allListenDue.filter(
    (d) => listenClips[d.key.slice(0, d.key.lastIndexOf("|"))] !== undefined
  );
  const listenItems: Item[] = [];
  for (const due of listenQueue) {
    if (listenItems.length >= todayListenBudget(budgets.review)) break;
    const word = wordBySurface.get(due.surface);
    if (!word) continue;
    listenItems.push({ itemId: due.key.slice(0, due.key.lastIndexOf("|")), word });
  }

  // Speaking takes its own bounded share (P8 §17) — sessionable only when
  // the route provided a production exercise for the due lexeme; every due
  // speak card still counts toward the honest backlog.
  const speakExercises = input.speakExercises ?? {};
  const allSpeakDue = queues.speak;
  const speakBudget = todaySpeakBudget(budgets.review, listenItems.length);
  const speakPicks: { itemId: string; exercise: SpeakProductionExercise }[] = [];
  for (const due of allSpeakDue) {
    if (speakPicks.length >= speakBudget) break;
    const itemId = due.key.slice(0, due.key.lastIndexOf("|"));
    const exercise = speakExercises[itemId];
    if (!exercise) continue;
    speakPicks.push({ itemId, exercise: { ...exercise, id: `today-speak-${itemId}` } });
  }

  const dueQueue = comeback ? [...queues.recognize].reverse() : queues.recognize;
  const warmupItems: Item[] = [];
  for (const itemId of input.lookedUp ?? []) {
    if (warmupItems.length + listenItems.length + speakPicks.length >= budgets.review) break;
    if (!isCuratedItemId(input.courseId, itemId) || !input.cards?.[`${itemId}|recognize`]) continue;
    // After a break the few reviews belong to words that are due.
    if (comeback && !dueQueue.some((d) => d.key === `${itemId}|recognize`)) continue;
    const surface = surfaceFor(input.courseId, itemId);
    const word = surface === undefined ? undefined : wordBySurface.get(surface);
    if (word) warmupItems.push({ itemId, word });
  }
  const lookedUp = new Set(warmupItems.map((i) => `${i.itemId}|recognize`));
  const dueLookedUp = dueQueue.filter((d) => lookedUp.has(d.key)).length;
  for (const due of dueQueue) {
    if (warmupItems.length + listenItems.length + speakPicks.length >= budgets.review) break;
    if (lookedUp.has(due.key)) continue;
    const word = wordBySurface.get(due.surface);
    if (!word) continue; // unrenderable stays safely in the backlog
    const itemId = due.key.slice(0, due.key.lastIndexOf("|"));
    if (input.justLookedUp?.has(itemId)) continue;
    warmupItems.push({ itemId, word });
  }
  for (const item of warmupItems) {
    const exercise = buildSelect({
      courseId: input.courseId,
      id: `today-review-${item.itemId}`,
      word: item.word,
      pool,
      rng,
      direction: "targetToNative",
    });
    if (!exercise) continue;
    steps.push({
      type: "exercise",
      stepId: exercise.id,
      exercise,
      evidence: { itemId: item.itemId, srsRole: "assessment" },
      phase: "warmup",
    } satisfies ExerciseStep);
  }
  let listenCount = 0;
  for (const item of listenItems) {
    const distractors = pickDistractors({
      courseId: input.courseId,
      word: item.word,
      pool,
      rng,
      direction: "targetToNative",
    }).map((w) => ({ text: w.native }));
    if (distractors.length === 0) continue;
    const options = shuffle([{ text: item.word.native }, ...distractors], rng);
    const exercise: ListeningComprehensionExercise = {
      type: "listeningComprehension",
      id: `today-listen-${item.itemId}`,
      clipId: listenClips[item.itemId],
      question: contentString(courseProfile(input.courseId).nativeCode, "whatDoYouHear"),
      options,
      correct: options.findIndex((o) => o.text === item.word.native),
    };
    steps.push({
      type: "exercise",
      stepId: exercise.id,
      exercise,
      evidence: { itemId: item.itemId, skill: "listen", srsRole: "assessment" },
      phase: "warmup",
    } satisfies ExerciseStep);
    listenCount += 1;
  }
  let speakCount = 0;
  for (const pick of speakPicks) {
    steps.push({
      type: "exercise",
      stepId: pick.exercise.id,
      exercise: pick.exercise,
      evidence: { itemId: pick.itemId, skill: "speak", srsRole: "assessment" },
      phase: "warmup",
    } satisfies ExerciseStep);
    speakCount += 1;
  }
  const reviewCount = steps.length;

  // ---- 2. NEW: PATH frontier only, authored order (§34-40) --------------
  const frontier = pathFrontierLesson(
    input.pack,
    input.completedLessons,
    input.placementFloor ?? 0
  );
  const newItems: Item[] = [];
  for (const id of frontier?.gradeTargetIds ?? []) {
    if (newItems.length >= budgets.newItems) break;
    if (!isCuratedItemId(input.courseId, id)) continue; // fail closed on bad content
    if (input.cards?.[`${id}|recognize`]) continue; // already has a card
    const surface = surfaceFor(input.courseId, id);
    const word = surface === undefined ? undefined : wordBySurface.get(surface);
    if (!word) continue; // must be renderable from course data
    if (newItems.some((n) => n.itemId === id)) continue;
    newItems.push({ itemId: id, word });
  }
  // P3e daily new words: after the frontier's own words, up to the learner's
  // daily number, never a word already carded or already taught above.
  const dailyLimit = Math.max(0, Math.min(15, Math.round(comeback ? 0 : (input.dailyNewWords ?? 0))));
  const dailyItems: Item[] = [];
  for (const candidate of input.dailyWords ?? []) {
    if (dailyItems.length >= dailyLimit) break;
    if (input.cards?.[`${candidate.itemId}|recognize`]) continue;
    if (newItems.some((n) => n.itemId === candidate.itemId || n.word.target === candidate.word.target)) continue;
    if (dailyItems.some((n) => n.itemId === candidate.itemId)) continue;
    dailyItems.push(candidate);
  }
  const dailyIds = new Set(dailyItems.map((d) => d.itemId));
  newItems.push(...dailyItems);
  const predict = predictorFor(input, pool);
  for (const item of newItems) {
    const guess = predict(item);
    if (guess.step !== null) steps.push(guess.step);
    steps.push({
      type: "teach",
      stepId: `today-teach-${item.itemId}`,
      itemId: item.itemId,
      word: item.word,
      phase: "new",
    } satisfies TeachStep);
    const exercise = buildSelect({
      courseId: input.courseId,
      id: `today-new-${item.itemId}`,
      word: item.word,
      pool,
      rng,
      direction: "targetToNative", // easiest first retrieval (§40)
    });
    if (exercise) {
      steps.push({
        type: "exercise",
        stepId: exercise.id,
        exercise,
        evidence: { itemId: item.itemId, srsRole: "assessment" },
        phase: "new",
        ...(guess.trial ? { trial: guess.trial } : {}),
      });
    }
    // A daily word with a bundled word clip also gets its listening probe.
    const clipId = dailyIds.has(item.itemId) ? listenClips[item.itemId] : undefined;
    if (clipId !== undefined) {
      const distractors = pickDistractors({ courseId: input.courseId, word: item.word, pool, rng, direction: "targetToNative" }).map((w) => ({ text: w.native }));
      if (distractors.length > 0) {
        const options = shuffle([{ text: item.word.native }, ...distractors], rng);
        steps.push({
          type: "exercise",
          stepId: `today-new-listen-${item.itemId}`,
          exercise: {
            type: "listeningComprehension",
            id: `today-new-listen-${item.itemId}`,
            clipId,
            question: contentString(courseProfile(input.courseId).nativeCode, "whatDoYouHear"),
            options,
            correct: options.findIndex((o) => o.text === item.word.native),
          },
          evidence: { itemId: item.itemId, skill: "listen", srsRole: "assessment" },
          phase: "new",
        });
      }
    }
  }

  // ---- 3. MIXED: other-direction reinforcement, practice only (§42) -----
  const mixedPoolItems = [...newItems, ...warmupItems].slice(0, budgets.mixed);
  let mixedSteps: ExerciseStep[] = [];
  for (const item of mixedPoolItems) {
    const exercise = buildSelect({
      courseId: input.courseId,
      id: `today-mixed-${item.itemId}`,
      word: item.word,
      pool,
      rng,
      direction: "nativeToTarget",
    });
    if (!exercise) continue;
    mixedSteps.push({
      type: "exercise",
      stepId: exercise.id,
      exercise,
      evidence: { itemId: item.itemId, srsRole: "practice" },
      phase: "mixed",
    });
  }
  mixedSteps = shuffle(mixedSteps, rng);
  // §47: keep an item's mixed step away from its immediately-preceding
  // assessment when the pool allows.
  const lastStep = steps[steps.length - 1];
  const lastItemId =
    lastStep?.type === "exercise" ? lastStep.evidence?.itemId : undefined;
  if (
    mixedSteps.length > 1 &&
    lastItemId !== undefined &&
    mixedSteps[0].evidence?.itemId === lastItemId
  ) {
    const swap = mixedSteps.findIndex((s) => s.evidence?.itemId !== lastItemId);
    if (swap > 0) [mixedSteps[0], mixedSteps[swap]] = [mixedSteps[swap], mixedSteps[0]];
  }
  steps.push(...mixedSteps);
  if (input.confusion && steps.length > 0) {
    const [target, chosen] = [input.confusion.target, input.confusion.chosen].map((id) => wordBySurface.get(surfaceFor(input.courseId, id) ?? ""));
    if (target && chosen) steps.push(contrastStep(input.confusion, { target, chosen }, input.seed));
  }

  steps.push(...(input.ruleSteps ?? []).map((step) => ({ ...step, phase: "mixed" as const })));

  // ---- 4. FINALE: small match game, reinforcement only (§44) ------------
  const sessionItems = [...newItems, ...warmupItems];
  const uniqueByNative = new Map<string, Item>();
  for (const item of sessionItems) {
    if (!uniqueByNative.has(item.word.native)) uniqueByNative.set(item.word.native, item);
  }
  const finaleItems = shuffle([...uniqueByNative.values()], rng).slice(
    0,
    TODAY_FINALE_MAX_PAIRS
  );
  if (finaleItems.length >= 2) {
    const finale: MatchExercise = {
      type: "match",
      id: "today-finale",
      pairs: finaleItems.map((item) => ({
        target: item.word.target,
        native: item.word.native,
      })),
    };
    steps.push({
      type: "exercise",
      stepId: finale.id,
      exercise: finale,
      phase: "finale",
    });
  }

  return {
    steps,
    ...(comeback ? { comeback } : {}),
    reviewCount,
    ...(input.ruleSteps?.length ? { ruleCount: input.ruleSteps.length } : {}),
    listenCount,
    speakCount,
    newCount: newItems.length,
    dailyCount: dailyItems.length,
    backlogTotal: dueQueue.length + allListenDue.length + allSpeakDue.length,
    backlogRemaining: Math.max(
      0,
      dueQueue.length -
        (warmupItems.length - lookedUp.size + dueLookedUp) +
        allListenDue.length -
        listenItems.length +
        allSpeakDue.length -
        speakPicks.length
    ),
    estimatedMinutes:
      steps.length === 0
        ? 0
        : Math.max(1, Math.round((steps.length * TODAY_STEP_SECONDS) / 60)),
  };
}
