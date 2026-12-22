/**
 * P5d (reduced): which sentences "Nói theo" offers. Only sentences the learner should understand: those of the units
 * they finished or were placed past (the course does not teach these again either), and those of stories they read to
 * the end, when every linked word has a card.
 *
 * The bundled clip is the model. The device voice reads where a course has no clips at all (Korean), and in a unit
 * without a single sentence clip (French from unit 6 on). Without such a voice the sentences with a clip remain.
 *
 * Nothing is stored. The day decides: every sentence belongs to one half of the days, by a hash of its text, so the
 * sentences of two days in a row differ however the list grows in between.
 */
import { memoByCourse } from "../content-registry";
import { courseBundle } from "../course-bundle";
import { courseProfile, hasCapability } from "../course-profile";
import { deviceVoiceListeningCourse } from "../reception/device-voice-listening";
import { hashSeed } from "../review-builder";
import { sentenceAudio, storyHasAudio, storyList } from "../stories/content";
import { metStory, type Encounter } from "../stories/encounters";
import { isKnownLexeme } from "../stories/selection";
import type { Exercise } from "../types";

export type ShadowSentence = {
  /** The text without case, spaces and punctuation: the same sentence twice in the course is one sentence. */
  key: string;
  text: string;
  native: string;
  /** The bundled clip; null: the device voice reads it. */
  source: number | null;
};

export const PER_SESSION = 8;
/** With fewer sentences, two days would be the same. */
export const MIN_SENTENCES = 6;
/** A day whose half holds fewer borrows from the other half. */
const MIN_PER_DAY = 3;
/** Letters of a sentence, spaces and punctuation left out. Longer ones do not stay in the ear of a beginner. */
const LETTERS = { alphabet: { min: 6, max: 45 }, characters: { min: 3, max: 18 } };
const MAX_WORDS = 10;

const ENDS = /[.!?。！？…]["»”]?$/;

const keyOf = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
const wordsOf = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const lengthOf = (s: Pick<ShadowSentence, "key">) => [...s.key].length;

/** Whether this is a sentence to say after a model: neither a single word nor too long. */
export function fitsShadowing(text: string, script: string): boolean {
  const spaced = script === "latin" || script === "hangul";
  const { min, max } = script === "latin" ? LETTERS.alphabet : LETTERS.characters;
  const letters = [...keyOf(text)].length;
  if (letters < min || letters > max) return false;
  if (!spaced) return true;
  const words = wordsOf(text);
  // Two words are a sentence only with its full stop ("Gracias, señora."), not "das Wochenende".
  return words <= MAX_WORDS && (words > 2 || (words === 2 && ENDS.test(text)));
}

/**
 * The sentence an exercise asks about and its meaning. Exercises whose prompt may be an instruction are left out, and
 * for the device voice the word-bank ones: their text has no commas, so the voice would not pause.
 */
function sentenceOf(e: Exercise, deviceVoice: boolean): { text: string; native: string } | null {
  switch (e.type) {
    case "fillBlank":
      return { text: e.audioTarget ?? complete(e.sentence, e.options[e.correct]!), native: e.translation };
    case "typeAnswer":
      return e.mode === "translate" && e.audioTarget ? { text: e.audioTarget, native: e.answer } : null;
    case "wordBank":
      return deviceVoice || !e.audioTarget ? null : { text: e.audioTarget, native: e.direction === "nativeToTarget" ? e.prompt : e.answer.join(" ") };
    case "conjugationCloze":
      return { text: complete(e.sentence, e.answer), native: e.translation };
    default:
      return null;
  }
}

/** The sentence of a gap, without the space that keeps "L' ___" apart. */
const complete = (sentence: string, answer: string) => sentence.replace("___", answer).replace(/(\p{L}['’]) (?=\p{L})/gu, "$1");

type LessonSentence = ShadowSentence & { exerciseId: string };
/** `first`: the place of the first lesson in the whole course, which is how a placement counts. */
type UnitSentences = { first: number; lessons: string[]; sentences: LessonSentence[] };

/** Every unit with the sentences of its exercises; a sentence with its punctuation comes before the same one without. */
const unitsOf = memoByCourse<UnitSentences[]>((courseId) => {
  const bundle = courseBundle(courseId);
  if (!bundle) return [];
  const profile = courseProfile(courseId);
  const deviceVoice = deviceVoiceListeningCourse(courseId);
  const audioCourse = profile.audioCourseId ?? courseId;
  let first = 0;
  return bundle.pack.sections.flatMap((section) =>
    section.units.map((unit) => {
      const found = unit.lessons.flatMap((lesson) =>
        lesson.exercises.flatMap((e): LessonSentence[] => {
          const s = sentenceOf(e, deviceVoice);
          if (!s || !fitsShadowing(s.text, profile.script)) return [];
          return [{ ...s, key: keyOf(s.text), source: bundle.audio[`${audioCourse}:${s.text}`] ?? null, exerciseId: e.id }];
        })
      );
      const clips = found.filter((s) => s.source !== null);
      const sentences = deviceVoice || clips.length === 0 ? found : clips;
      first += unit.lessons.length;
      return { first: first - unit.lessons.length, lessons: unit.lessons.map((l) => l.id), sentences: sentences.sort((a, b) => Number(ENDS.test(b.text)) - Number(ENDS.test(a.text))) };
    })
  );
});

export type LearnerSoFar = {
  completedLessons: Record<string, true>;
  /** Lessons before this place in the course were cleared by the placement; 0: none. */
  placementFloor: number;
  mistakes: readonly { exerciseId: string }[];
  cards?: Record<string, unknown>;
  encounters: readonly Encounter[];
};

export const shadowingOffered = (courseId: string): boolean => hasCapability(courseId, "fsrs");

/** The sentences of this learner, each once. Those that wait among the mistakes are left out, unless too few remain. */
export function shadowPool(courseId: string, learner: LearnerSoFar): ShadowSentence[] {
  if (!shadowingOffered(courseId)) return [];
  const { script } = courseProfile(courseId);
  const deviceVoice = deviceVoiceListeningCourse(courseId);
  const out = new Map<string, ShadowSentence>();
  const add = ({ key, text, native, source }: ShadowSentence) => {
    const known = out.get(key);
    if (!known || (known.source === null && source !== null)) out.set(key, { key, text, native, source });
  };
  const wrong = new Set(learner.mistakes.map((m) => m.exerciseId));
  const waiting: ShadowSentence[] = [];
  for (const unit of unitsOf(courseId)) {
    if (unit.lessons.length === 0 || !unit.lessons.every((id, i) => learner.completedLessons[id] || unit.first + i < learner.placementFloor)) continue;
    for (const s of unit.sentences) if (wrong.has(s.exerciseId)) waiting.push(s); else add(s);
  }
  for (const story of storyList(courseId)) {
    if (!deviceVoice && !storyHasAudio(courseId, story)) continue;
    if (!metStory(learner.encounters, courseId, story)) continue;
    for (const s of story.sentences) {
      if (!fitsShadowing(s.text, script)) continue;
      if (s.pieces.some((p) => p[1] && !isKnownLexeme(learner.cards, p[1]))) continue;
      add({ key: keyOf(s.text), text: s.text, native: s.translation, source: sentenceAudio(courseId, s) });
    }
  }
  const enough = () => (deviceVoice ? out.size : withClip([...out.values()]).length) >= MIN_SENTENCES;
  for (const s of waiting) if (!enough()) add(s);
  return [...out.values()];
}

const withClip = (pool: readonly ShadowSentence[]) => pool.filter((s) => s.source !== null);

/** The sentences this device can say. Too few with a clip and no voice: all of them, and the screen asks for the voice. */
export function playable(pool: readonly ShadowSentence[], hasVoice: boolean): readonly ShadowSentence[] {
  const clips = withClip(pool);
  return hasVoice || clips.length < MIN_SENTENCES ? pool : clips;
}

/** Whole days since 1970 of a local day key (YYYY-MM-DD): two days in a row always differ by one. */
const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);

/**
 * The sentences of a day, short ones first; none when there are fewer than MIN_SENTENCES. A half with more than a
 * session's worth moves on by one session every second day, so all of it comes round.
 */
export function shadowSession(pool: readonly ShadowSentence[], day: string): ShadowSentence[] {
  if (pool.length < MIN_SENTENCES) return [];
  const number = dayNumber(day);
  const mixed = pool.map((s) => ({ s, hash: hashSeed(s.key) })).sort((a, b) => a.hash - b.hash || (a.s.key < b.s.key ? -1 : 1));
  const today = (h: number) => ((h >>> 7) + number) % 2 === 0;
  const half = mixed.filter((x) => today(x.hash));
  const from = half.length > PER_SESSION ? (Math.floor(number / 2) * PER_SESSION) % half.length : 0;
  const chosen = [...half.slice(from), ...half.slice(0, from)].slice(0, PER_SESSION);
  for (const x of mixed) if (chosen.length < MIN_PER_DAY && !today(x.hash)) chosen.push(x);
  return chosen.map((x) => x.s).sort((a, b) => lengthOf(a) - lengthOf(b) || (a.key < b.key ? -1 : 1));
}

export type ListenFor = "rhythm" | "pauses" | "melody";

/** What to listen for: how a question ends, where a sentence with a comma pauses, otherwise rhythm and melody in turn. */
export function listenFor(text: string, index: number): ListenFor {
  if (/[?？]\s*$/.test(text)) return "melody";
  if (/[,，、;:]\s*\S/.test(text)) return "pauses";
  return index % 2 === 0 ? "rhythm" : "melody";
}
