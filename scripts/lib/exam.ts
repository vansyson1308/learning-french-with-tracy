/**
 * Exam tracks (P3d, format v2 since P3e): content/<lang>/exam/<track>.json —
 * the PUBLIC format of an exam (sections, tasks, timing, pass rule) with
 * ORIGINAL practice items in disjoint parallel forms, compiled per course
 * into `<root>/exam/<prefix>-exam-tracks.json`.
 *
 * Honesty rules enforced here (CLAUDE.md §3): results are an estimated
 * readiness ("mức sẵn sàng ước tính"), never a prediction of passing; the
 * format source and whether it was read in the official document are part
 * of the data and reach the learner.
 */

import { EXAM_POOL_FORMATS, examTrackSchema, type ExamTrack, type PackSource } from "../../content/schema";

import { examTrackPaths } from "./exam-bank";
import { missingNativeCodes, localizeAssessmentItem, pickNative } from "./native-text";
import { readJson, validateExercise, type ValidationResult } from "./pipeline";

/** Exercise types each section skill may administer. */
const TYPES_BY_SKILL: Record<string, readonly string[]> = {
  reading: ["readingComprehension", "select"],
  listening: ["listeningComprehension", "dictation"],
  writing: ["guidedWriting", "simpleForm"],
  speaking: ["speakProduction", "speakRepetition", "interactionScenario"],
  structures: ["fillBlank", "select", "articleSelect", "conjugationCloze", "typeAnswer"],
};
/** Exercise types each task format may use. */
const TYPES_BY_FORMAT: Record<string, readonly string[]> = {
  mcq3: ["readingComprehension", "listeningComprehension", "select"],
  mcq4: ["readingComprehension", "listeningComprehension", "select"],
  mcq2: ["readingComprehension", "listeningComprehension", "select"],
  pictureMcq: ["readingComprehension", "listeningComprehension", "select"],
  matchToPool: ["readingComprehension", "listeningComprehension"],
  completeFromPool: ["readingComprehension", "listeningComprehension"],
  form: ["simpleForm"],
  short_text: ["guidedWriting"],
  monologue: ["speakProduction", "speakRepetition"],
  conversation: ["interactionScenario"],
  cloze: ["fillBlank", "select", "articleSelect"],
  formCompletion: ["conjugationCloze", "typeAnswer", "fillBlank"],
};

/** Wording an exam track may never use about a learner's result (any native language). */
const FORBIDDEN_CLAIMS: readonly RegExp[] = [/sẽ đỗ/i, /chắc chắn đỗ/i, /đảm bảo đỗ/i, /will pass/i, /guarantee/i, /certif(y|ied|icate) (that )?you/i];
/** Every native text of the readiness block must say it is an ESTIMATE. */
const ESTIMATE_WORD: Record<string, RegExp> = { vi: /ước tính/i, en: /estimat/i };

export function examFileSlug(trackId: string): string {
  return trackId.split(".").pop()!.replace(/_/g, "-");
}

export function loadExamTracks(lang: string): ExamTrack[] {
  return examTrackPaths(lang).map((relPath) => examTrackSchema(lang).parse(readJson(relPath)));
}

/** Words of a target-language string (punctuation-only tokens dropped). */
export function wordCount(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

export type ExamStimulus = { texts: string[]; blocks: string[]; maxPlays?: number; use?: string };

export type ExamRefs = {
  objectiveIds: Set<string>;
  readings: Map<string, ExamStimulus>;
  clips: Map<string, ExamStimulus>;
  speechIds: Set<string>;
  writingIds: Set<string>;
  scenarioIds: Set<string>;
  /** P4c: the target's lexeme ids, which item lexemeRefs must resolve to (absent = no item may carry lexemeRefs). */
  lexemeIds?: Set<string>;
};

function nativeRecords(track: ExamTrack): { where: string; record: Record<string, string> }[] {
  const out: { where: string; record: Record<string, string> }[] = [
    { where: `${track.id}.title`, record: track.title },
    { where: `${track.id}.description`, record: track.description },
    { where: `${track.id}.formatSource.note`, record: track.formatSource.note },
    { where: `${track.id}.readiness.incomplete`, record: track.readiness.incomplete },
    { where: `${track.id}.readiness.disclaimer`, record: track.readiness.disclaimer },
  ];
  for (const s of track.sections) {
    out.push({ where: `${track.id}/${s.id}.title`, record: s.title });
    for (const t of s.tasks) {
      out.push({ where: `${track.id}/${s.id}/${t.id}.title`, record: t.title }, { where: `${track.id}/${s.id}/${t.id}.instruction`, record: t.instruction });
    }
  }
  for (const g of track.passRule.groups ?? []) out.push({ where: `${track.id}/${g.id}.title`, record: g.title });
  if (track.passRule.total) out.push({ where: `${track.id}/passRule.total.title`, record: track.passRule.total.title });
  for (const b of track.readiness.bands) {
    out.push({ where: `${track.id}/${b.id}.label`, record: b.label }, { where: `${track.id}/${b.id}.message`, record: b.message });
  }
  return out;
}

type Options = { text: string; emoji?: string }[];

/** Is `phrase` a contiguous run of whole words in `text`? Case-folded, punctuation ignored. */
function containsWords(text: string, phrase: string): boolean {
  const words = (s: string) => (s.toLowerCase().match(/[\p{L}\p{M}\p{N}'’-]+/gu) ?? []).join(" ");
  const run = words(phrase);
  return run.length > 0 && ` ${words(text)} `.includes(` ${run} `);
}

/** A gloss shown before the answer must not hand over the keyed answer: neither its surface nor its translation may be in the correct option. */
function glossLeaks(glossary: readonly { surface: string; gloss: Record<string, string> }[], correct: string): string[] {
  return glossary.flatMap((g) => [
    ...(containsWords(correct, g.surface) ? [`glossary surface "${g.surface}" is in the correct option ("${correct}")`] : []),
    ...(Object.values(g.gloss).some((text) => containsWords(correct, text)) ? [`the gloss of "${g.surface}" is in the correct option ("${correct}")`] : []),
  ]);
}

/** Structure, honesty, references, format and parallel-form rules of one exam track. */
export function validateExamTrackData(input: { track: ExamTrack; lang: string; pack: PackSource; refs: ExamRefs; nativeCodes: readonly string[] }): ValidationResult {
  const { track, refs } = input;
  const errors: string[] = [];
  const err = (m: string) => errors.push(`exam ${track.id}: ${m}`);

  if (track.language !== input.lang) err(`language "${track.language}" ≠ content/${input.lang}/`);
  // D-12: a partial track tells the learner that its question types are the course's own design.
  if (track.formatFidelity === "partial") {
    for (const code of input.nativeCodes) {
      if (!track.description[code]?.trim()) err(`formatFidelity "partial" needs a description in ${code} that says what is the course's own design`);
    }
  }
  if (track.formatSource.checkedAgainstOfficialGuide) {
    if (!track.formatSource.references.some((r) => r.retrieved !== undefined)) err("checkedAgainstOfficialGuide needs a retrieval date on the document(s) actually read");
    if (track.formatSource.checkedBy === undefined || track.formatSource.checkedAt === undefined) err("checkedAgainstOfficialGuide needs checkedBy and checkedAt");
  }

  // Sections, tasks and the pass rule.
  const sections = new Map(track.sections.map((s) => [s.id, s]));
  if (sections.size !== track.sections.length) err("duplicate section id");
  for (const s of track.sections) {
    if (new Set(s.tasks.map((t) => t.id)).size !== s.tasks.length) err(`${s.id}: duplicate task id`);
    if (s.skill === "listening" && s.playsPerRecording === undefined) err(`${s.id}: a listening section declares playsPerRecording`);
    const pointed = s.tasks.filter((t) => t.points !== undefined).length;
    if (pointed !== 0 && pointed !== s.tasks.length) err(`${s.id}: task points must be set on every task of the section or on none`);
    for (const t of s.tasks) {
      const pool = EXAM_POOL_FORMATS.includes(t.format);
      if (pool && (t.poolSize === undefined || t.poolSize <= t.itemsPerForm)) err(`${s.id}/${t.id}: ${t.format} needs a poolSize larger than itemsPerForm`);
      if (!pool && t.poolSize !== undefined) err(`${s.id}/${t.id}: poolSize only applies to pool formats`);
      if (t.pointsPerField && (t.format !== "form" || t.points === undefined)) err(`${s.id}/${t.id}: pointsPerField needs a form task with points`);
      if (t.pointsPerTurn && t.format !== "conversation") err(`${s.id}/${t.id}: pointsPerTurn needs a conversation task`);
      if (t.noPointsBelowWords !== undefined && (t.format !== "short_text" || t.points === undefined)) err(`${s.id}/${t.id}: noPointsBelowWords needs a short_text task with points`);
      if (t.offSubjectRule && (t.format !== "short_text" || t.points === undefined)) err(`${s.id}/${t.id}: offSubjectRule needs a short_text task with points`);
      if (t.answerWords && s.skill !== "writing") err(`${s.id}/${t.id}: answerWords only applies to writing tasks`);
      if (t.playsPerRecording !== undefined && s.skill !== "listening") err(`${s.id}/${t.id}: playsPerRecording only applies to listening parts`);
      if (t.speakingMinutes && s.skill !== "speaking") err(`${s.id}/${t.id}: speakingMinutes only applies to speaking tasks`);
      if (t.skill !== undefined && s.skill !== "reading" && s.skill !== "structures") err(`${s.id}/${t.id}: a task's own skill applies only inside a reading or structures section`);
      for (const band of [t.stimulusWords, t.answerWords]) if (band && band.min > band.max) err(`${s.id}/${t.id}: word band min > max`);
    }
    const partMinutes = s.tasks.reduce((n, t) => n + (t.minutes ?? 0), 0);
    if (partMinutes > s.minutes) err(`${s.id}: its parts' minutes (${partMinutes}) exceed the section's ${s.minutes}`);
    if (s.simulatedIndividually && s.skill !== "speaking") err(`${s.id}: simulatedIndividually only applies to a speaking section`);
  }
  // Every section counts towards some rule: a group, its own minimum, or the total.
  const covered = new Set<string>(track.passRule.total ? track.sections.map((s) => s.id) : []);
  const minimumOf = new Set<string>();
  for (const m of track.passRule.sectionMinimums ?? []) {
    const s = sections.get(m.section);
    if (!s) err(`sectionMinimums: unknown section ${m.section}`);
    else if (m.min > s.maxPoints) err(`sectionMinimums: ${m.section} min ${m.min} exceeds its maxPoints (${s.maxPoints})`);
    if (minimumOf.has(m.section)) err(`sectionMinimums: ${m.section} is listed twice`);
    minimumOf.add(m.section);
    covered.add(m.section);
  }
  if (track.passRule.total) {
    const max = track.sections.reduce((n, s) => n + s.maxPoints, 0);
    if (track.passRule.total.min > max) err(`total: min ${track.passRule.total.min} exceeds the exam's maximum (${max})`);
  }
  const grouped = new Map<string, string>();
  for (const g of track.passRule.groups ?? []) {
    let sum = 0;
    for (const sid of g.sections) {
      const s = sections.get(sid);
      if (!s) {
        err(`${g.id}: unknown section ${sid}`);
        continue;
      }
      if (grouped.has(sid)) err(`section ${sid} is in groups ${grouped.get(sid)} and ${g.id}`);
      grouped.set(sid, g.id);
      sum += s.maxPoints;
    }
    if (g.min > sum) err(`${g.id}: min ${g.min} exceeds the group's maximum (${sum})`);
  }
  for (const s of track.sections) if (!grouped.has(s.id) && !covered.has(s.id)) err(`section ${s.id} belongs to no pass-rule group`);

  // Readiness: ordered bands ending at 0, estimate wording, no pass claims.
  const bands = track.readiness.bands;
  for (let i = 1; i < bands.length; i++) {
    if (bands[i].minGroupShare >= bands[i - 1].minGroupShare) err(`readiness bands must be ordered by strictly decreasing minGroupShare (${bands[i].id})`);
  }
  if (bands[bands.length - 1]?.minGroupShare !== 0) err("the last readiness band must start at minGroupShare 0");
  const records = nativeRecords(track);
  for (const { where, record } of records) {
    for (const [code, text] of Object.entries(record)) {
      for (const pattern of FORBIDDEN_CLAIMS) if (pattern.test(text)) err(`${where} (${code}) claims a result: "${text.match(pattern)?.[0]}"`);
    }
  }
  for (const record of [track.readiness.disclaimer, ...bands.map((b) => b.label)]) {
    for (const [code, text] of Object.entries(record)) {
      const word = ESTIMATE_WORD[code];
      if (word && !word.test(text)) err(`readiness text (${code}) must say it is an estimate: "${text}"`);
    }
  }
  errors.push(...missingNativeCodes(records, input.nativeCodes).map((m) => `exam ${track.id}: ${m}`));

  // Items.
  const itemIds = new Set<string>();
  const byId = new Map(track.items.map((i) => [i.id, i]));
  for (const item of track.items) {
    if (itemIds.has(item.id)) err(`duplicate item id ${item.id}`);
    itemIds.add(item.id);
    errors.push(...missingNativeCodes((item.glossary ?? []).map((g) => ({ where: `${item.id}.glossary.${g.surface}`, record: g.gloss })), input.nativeCodes).map((m) => `exam ${track.id}: ${m}`));
    const section = sections.get(item.sectionId);
    if (!section) {
      err(`${item.id}: unknown section ${item.sectionId}`);
      continue;
    }
    const task = section.tasks.find((t) => t.id === item.taskId);
    if (!task) {
      err(`${item.id}: unknown task ${item.sectionId}/${item.taskId}`);
      continue;
    }
    const e = item.exercise as { type: string; options?: Options; gradeTargets?: unknown; objectiveTargets?: unknown; modelAnswers?: string[] } & Record<string, unknown>;
    // P4c: a task of a combined section (JLPT 言語知識（文法）・読解) assesses its own skill.
    const skill = task.skill ?? section.skill;
    if (!TYPES_BY_SKILL[skill].includes(e.type)) err(`${item.id}: ${e.type} cannot assess ${skill}`);
    if (!TYPES_BY_FORMAT[task.format].includes(e.type)) err(`${item.id}: ${e.type} is not a ${task.format} item`);
    const options = Array.isArray(e.options) ? e.options : null;
    if (!track.glossaryAfterAnswer && (skill === "reading" || skill === "listening") && options && typeof e.correct === "number") {
      for (const message of glossLeaks(item.glossary ?? [], options[e.correct]?.text ?? "")) err(`${item.id}: ${message}`);
    }
    for (const lid of item.lexemeRefs ?? []) {
      if (!refs.lexemeIds?.has(lid)) err(`${item.id}: unknown lexeme ${lid}`);
    }
    if ((task.format === "mcq3" || task.format === "pictureMcq") && options && options.length !== 3) err(`${item.id}: ${task.format} items offer exactly 3 options (the public format)`);
    if (task.format === "mcq4" && options && options.length !== 4) err(`${item.id}: mcq4 items offer exactly 4 options (the public format)`);
    if (task.format === "mcq2" && options && options.length !== 2) err(`${item.id}: mcq2 items offer exactly 2 options (the public format)`);
    if (task.format === "pictureMcq" && options && options.some((o) => !o.emoji)) err(`${item.id}: pictureMcq options are pictures — every option needs an emoji`);
    if (EXAM_POOL_FORMATS.includes(task.format) && options && options.length !== task.poolSize) err(`${item.id}: ${task.format} items offer the task's whole pool (${task.poolSize} options), got ${options.length}`);
    if (e.gradeTargets !== undefined) err(`${item.id}: exam items must not carry lexical gradeTargets`);
    if (e.objectiveTargets !== undefined) err(`${item.id}: put objective mapping on the ITEM, not inside the exercise payload`);
    for (const oid of item.objectiveTargets) if (!refs.objectiveIds.has(oid)) err(`${item.id}: unknown objective ${oid}`);
    const stimulus = (key: "readingId" | "clipId", known: Map<string, ExamStimulus>) => {
      const value = e[key];
      if (typeof value !== "string") return null;
      const found = known.get(value);
      if (!found) err(`${item.id}: unknown ${key} ${value}`);
      else if (found.use !== "exam") err(`${item.id}: ${value} is not an exam stimulus (use: "exam")`);
      return found ?? null;
    };
    const stim = stimulus("readingId", refs.readings) ?? stimulus("clipId", refs.clips);
    // The clip's scored policy is the product cap (§67: 2); an exam part may only play it as often or less.
    const plays = task.playsPerRecording ?? section.playsPerRecording;
    if (stim && plays !== undefined && typeof e.clipId === "string" && stim.maxPlays !== undefined && stim.maxPlays < plays) {
      err(`${item.id}: clip ${e.clipId as string} plays at most ${stim.maxPlays}× — the part plays each recording ${plays}×`);
    }
    // QC 2026-10-29 §1.5: a points-weighted message part is scored by its rubric — greeting first, closing last, guided points between.
    if (task.format === "short_text" && task.points !== undefined && e.type === "guidedWriting") {
      const slots = (e.rubric as { requiredSlots?: unknown[] } | undefined)?.requiredSlots ?? [];
      if (slots.length < 3) err(`${item.id}: a points-weighted message needs ≥ 3 rubric slots (greeting first, closing last, the guided points between)`);
    }
    if (stim && task.stimulusWords) {
      const units = task.stimulusWords.per === "block" ? stim.blocks : stim.texts;
      for (const text of units) {
        const n = wordCount(text);
        if (n < task.stimulusWords.min || n > task.stimulusWords.max) err(`${item.id}: stimulus text of ${n} words is outside the format's ${task.stimulusWords.min}–${task.stimulusWords.max}`);
      }
    }
    if (task.answerWords && Array.isArray(e.modelAnswers)) {
      for (const answer of e.modelAnswers) {
        const n = wordCount(answer.replace(/\|/g, " "));
        if (n < task.answerWords.min || n > task.answerWords.max) err(`${item.id}: model answer of ${n} words is outside the format's ${task.answerWords.min}–${task.answerWords.max}`);
      }
    }
    for (const [key, known] of [["speechItemId", refs.speechIds], ["writingTaskId", refs.writingIds], ["scenarioId", refs.scenarioIds]] as const) {
      const value = e[key];
      if (typeof value === "string" && !known.has(value)) err(`${item.id}: unknown ${key} ${value}`);
    }
    validateExercise(input.pack.id, item.exercise, (m) => err(`${item.id}: ${m}`), input.pack.targetCode);
  }

  // Parallel forms: disjoint, complete, each a full administration of the format.
  const formIds = new Set<string>();
  const placed = new Map<string, string>();
  for (const form of track.forms) {
    if (formIds.has(form.formId)) err(`duplicate form id ${form.formId}`);
    formIds.add(form.formId);
    const perTask = new Map<string, typeof track.items>();
    for (const id of form.itemIds) {
      const item = byId.get(id);
      if (!item) {
        err(`form ${form.formId}: item ${id} is not in the bank`);
        continue;
      }
      if (placed.has(id)) err(`item ${id} is in forms ${placed.get(id)} and ${form.formId} — parallel forms are disjoint`);
      placed.set(id, form.formId);
      const key = `${item.sectionId}/${item.taskId}`;
      perTask.set(key, [...(perTask.get(key) ?? []), item]);
    }
    for (const s of track.sections) {
      for (const t of s.tasks) {
        const rows = perTask.get(`${s.id}/${t.id}`) ?? [];
        if (rows.length !== t.itemsPerForm) err(`form ${form.formId}: ${s.id}/${t.id} has ${rows.length} item(s), the format needs ${t.itemsPerForm}`);
        if (!EXAM_POOL_FORMATS.includes(t.format) || rows.length === 0) continue;
        // One shared pool per task and form; each option keys at most one item.
        const poolOf = (i: (typeof rows)[number]) => JSON.stringify((i.exercise as { options?: Options }).options ?? []);
        if (new Set(rows.map(poolOf)).size !== 1) err(`form ${form.formId}: ${s.id}/${t.id} items must share one pool`);
        const keys = rows.map((i) => (i.exercise as { correct?: number }).correct);
        if (new Set(keys).size !== keys.length) err(`form ${form.formId}: ${s.id}/${t.id} reuses a pool option as the key of two items`);
      }
    }
  }
  for (const item of track.items) if (!placed.has(item.id)) err(`${item.id} appears in no form — dead bank item`);

  return { errors, warnings: [] };
}

/** Lexemes an item exercises (for weak-area practice): its stimulus's lexeme refs. */
export type ExamLexemeSources = {
  readings: Map<string, string[]>;
  clips: Map<string, string[]>;
  speech: Map<string, string[]>;
  writing: Map<string, string[]>;
};

function itemLexemes(exercise: Record<string, unknown>, sources: ExamLexemeSources, own: readonly string[] = []): string[] {
  const pick = (key: string, map: Map<string, string[]>) => (typeof exercise[key] === "string" ? (map.get(exercise[key] as string) ?? []) : []);
  return [...new Set([...own, ...pick("readingId", sources.readings), ...pick("clipId", sources.clips), ...pick("speechItemId", sources.speech), ...pick("writingTaskId", sources.writing)])].sort();
}

/** Compiled runtime artifact: every track of a target, native text resolved for one course. */
export function compileExamTracksArtifact(tracks: ExamTrack[], lang: string, nativeCode: string, sources: ExamLexemeSources): string {
  const text = (r: Record<string, string>, where: string) => pickNative(r, nativeCode, where);
  const compiled = tracks.map((track) => ({
    id: track.id,
    trackVersion: track.trackVersion,
    name: track.name,
    level: track.level,
    ...(track.formatFidelity !== undefined ? { formatFidelity: track.formatFidelity } : {}),
    ...(track.glossaryAfterAnswer !== undefined ? { glossaryAfterAnswer: track.glossaryAfterAnswer } : {}),
    title: text(track.title, `${track.id}.title`),
    ...(track.cardNote !== undefined ? { cardNote: text(track.cardNote, `${track.id}.cardNote`) } : {}),
    description: text(track.description, `${track.id}.description`),
    formatSource: {
      publisher: track.formatSource.publisher,
      references: track.formatSource.references,
      checkedAgainstOfficialGuide: track.formatSource.checkedAgainstOfficialGuide,
      ...(track.formatSource.checkedBy !== undefined ? { checkedBy: track.formatSource.checkedBy } : {}),
      ...(track.formatSource.checkedAt !== undefined ? { checkedAt: track.formatSource.checkedAt } : {}),
      note: text(track.formatSource.note, `${track.id}.formatSource.note`),
    },
    sections: track.sections.map((s) => ({
      id: s.id,
      skill: s.skill,
      title: text(s.title, `${track.id}/${s.id}.title`),
      minutes: s.minutes,
      ...(s.preparationMinutes !== undefined ? { preparationMinutes: s.preparationMinutes } : {}),
      maxPoints: s.maxPoints,
      ...(s.playsPerRecording !== undefined ? { playsPerRecording: s.playsPerRecording } : {}),
      ...(s.simulatedIndividually ? { simulatedIndividually: true } : {}),
      tasks: s.tasks.map((t) => ({
        id: t.id,
        title: text(t.title, `${track.id}/${s.id}/${t.id}.title`),
        instruction: text(t.instruction, `${track.id}/${s.id}/${t.id}.instruction`),
        format: t.format,
        itemsPerForm: t.itemsPerForm,
        ...(t.poolSize !== undefined ? { poolSize: t.poolSize } : {}),
        ...(t.speakingMinutes !== undefined ? { speakingMinutes: t.speakingMinutes } : {}),
        ...(t.points !== undefined ? { points: t.points } : {}),
        ...(t.pointsPerField !== undefined ? { pointsPerField: t.pointsPerField } : {}),
        ...(t.pointsPerTurn !== undefined ? { pointsPerTurn: t.pointsPerTurn } : {}),
        ...(t.noPointsBelowWords !== undefined ? { noPointsBelowWords: t.noPointsBelowWords } : {}),
        ...(t.offSubjectRule !== undefined ? { offSubjectRule: t.offSubjectRule } : {}),
        ...(t.playsPerRecording !== undefined ? { playsPerRecording: t.playsPerRecording } : {}),
        ...(t.minutes !== undefined ? { minutes: t.minutes } : {}),
      })),
    })),
    passRule: {
      groups: (track.passRule.groups ?? []).map((g) => ({
        id: g.id,
        title: text(g.title, `${track.id}/${g.id}.title`),
        sections: g.sections,
        min: g.min,
        max: g.sections.reduce((n, sid) => n + (track.sections.find((s) => s.id === sid)?.maxPoints ?? 0), 0),
      })),
      ...(track.passRule.sectionMinimums
        ? { sectionMinimums: track.passRule.sectionMinimums.map((m) => ({ sectionId: m.section, min: m.min, max: track.sections.find((s) => s.id === m.section)?.maxPoints ?? 0 })) }
        : {}),
      ...(track.passRule.total
        ? { total: { title: text(track.passRule.total.title, `${track.id}/passRule.total.title`), min: track.passRule.total.min, max: track.sections.reduce((n, s) => n + s.maxPoints, 0) } }
        : {}),
      ...(track.passRule.everySectionTaken ? { everySectionTaken: true } : {}),
    },
    readiness: {
      bands: track.readiness.bands.map((b) => ({ id: b.id, minGroupShare: b.minGroupShare, label: text(b.label, `${track.id}/${b.id}.label`), message: text(b.message, `${track.id}/${b.id}.message`) })),
      incomplete: text(track.readiness.incomplete, `${track.id}.readiness.incomplete`),
      disclaimer: text(track.readiness.disclaimer, `${track.id}.readiness.disclaimer`),
    },
    items: track.items.map((item) => {
      const localized = localizeAssessmentItem(item as unknown as { id: string; exercise: Record<string, unknown>; exerciseNative?: Record<string, Record<string, string>> }, track.exerciseNativeCode, nativeCode) as unknown as typeof item;
      return {
        id: item.id,
        itemVersion: item.itemVersion,
        sectionId: item.sectionId,
        taskId: item.taskId,
        exercise: localized.exercise,
        objectiveTargets: item.objectiveTargets,
        lexemeRefs: itemLexemes(item.exercise as Record<string, unknown>, sources, item.lexemeRefs),
        ...(item.glossary ? { glossary: item.glossary.map((g) => ({ surface: g.surface, gloss: text(g.gloss, `${item.id}.glossary.${g.surface}`) })) } : {}),
      };
    }),
    forms: track.forms,
  }));
  return `${JSON.stringify({ version: 1, language: lang, tracks: compiled }, null, 2)}\n`;
}
