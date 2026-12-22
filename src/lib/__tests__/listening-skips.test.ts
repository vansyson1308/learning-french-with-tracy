/**
 * QC 2026-12-22 §1.1, every course: a listening item the device cannot play leaves the score; the result says how many
 * were skipped and why; with no listening item answered nothing is said about listening and no full level is claimed.
 */
import { describe, expect, test } from "bun:test";

import { buildCheckpointAttempt } from "../assessment/checkpoint";
import { allObjectives, attainmentPolicy, checkpointFor, checkpointOrder, courseClaimableAt, objectiveFor } from "../assessment/content";
import { deriveA1Estimate } from "../assessment/estimate";
import { isListeningType, listeningSkipNotice, listeningSkips, placementListeningSkips } from "../assessment/listening-skips";
import type { ObjectiveLearnerState } from "../assessment/states";
import { allCourseProfiles, hasCapability } from "../course-profile";
import { examTracksFor } from "../exam/content";
import { examListeningSkips, itemResultsFor, scoreExam, sectionItems, skippedListening } from "../exam/engine";
import { emptySessionState, sessionReducer } from "../session/reducer";
import { buildCheckpointSessionDefinition } from "../session/sources";

const COURSES = allCourseProfiles().map((p) => p.id);
const WITH_CHECKPOINTS = COURSES.filter((c) => hasCapability(c, "checkpoints"));
const WITH_EXAM = COURSES.filter((c) => examTracksFor(c).length > 0);

describe("the notice", () => {
  test("none, some, all", () => {
    expect(listeningSkipNotice({ skipped: 0, answered: 0 })).toBe("none");
    expect(listeningSkipNotice({ skipped: 0, answered: 4 })).toBe("none");
    expect(listeningSkipNotice({ skipped: 2, answered: 1 })).toBe("some");
    expect(listeningSkipNotice({ skipped: 3, answered: 0 })).toBe("all");
  });
});

describe("placement", () => {
  const items = (["listeningComprehension", "dictation", "select"] as const).map((type) => ({ id: type, exercise: { type } }));
  test("an \"I don't know\" is no device that could not play the audio", () => {
    const start = sessionReducer(emptySessionState(), {
      type: "start",
      sessionId: "p",
      steps: items.map((i) => ({ type: "exercise", stepId: i.id, exercise: { type: i.exercise.type } as never })),
      retryPolicy: "none",
    });
    const idk = sessionReducer(start, { type: "skip", declaredUnknown: true });
    const device = sessionReducer(idk, { type: "skip" });
    expect(device.skipped).toEqual({ listeningComprehension: true, dictation: true });
    expect(device.declaredUnknown).toEqual({ listeningComprehension: true });
    const answers = { listeningComprehension: "audio_unavailable", dictation: "audio_unavailable", select: null } as const;
    expect(placementListeningSkips(items, answers, device.declaredUnknown!)).toEqual({ skipped: 1, answered: 0 });
    expect(placementListeningSkips(items, { ...answers, dictation: true }, { listeningComprehension: true })).toEqual({ skipped: 0, answered: 1 });
  });
});

describe("checkpoints without audio", () => {
  test("ko-vi is covered", () => {
    expect(WITH_CHECKPOINTS).toContain("ko-vi");
    expect(WITH_EXAM).toContain("ko-vi");
  });

  for (const courseId of WITH_CHECKPOINTS) {
    test(`${courseId}: only audio items carry listening objectives, and skipping them leaves nothing about listening`, () => {
      let listeningCheckpoints = 0;
      for (const id of checkpointOrder(courseId)) {
        const definition = buildCheckpointSessionDefinition(courseId, checkpointFor(courseId, id)!, 0);
        const steps = definition.steps.flatMap((s) => (s.type === "exercise" ? [s] : []));
        const audio = steps.filter((s) => isListeningType(s.exercise.type));
        for (const s of steps.filter((x) => !audio.includes(x))) {
          for (const o of definition.assessment!.itemObjectives[s.stepId] ?? []) expect(`${s.stepId} ${objectiveFor(courseId, o)?.category}`).not.toContain("spoken_reception");
        }
        const skipped = Object.fromEntries(audio.map((s) => [s.stepId, true]));
        const firstResults = Object.fromEntries(steps.filter((s) => !audio.includes(s)).map((s) => [s.stepId, true]));
        const skips = listeningSkips(definition.steps, firstResults, skipped);
        expect(skips).toEqual({ skipped: audio.length, answered: 0 });
        if (audio.length === 0) continue;
        listeningCheckpoints += 1;
        expect(listeningSkipNotice(skips)).toBe("all");
        const attempt = buildCheckpointAttempt({ plan: definition.assessment!, firstResults, startedAt: 0, completedAt: 0 });
        // Out of the score: neither counted nor wrong.
        expect(attempt.itemResults.length).toBe(steps.length - audio.length);
        expect(attempt.itemResults.every((r) => r.correct === true)).toBe(true);
        expect(attempt.objectiveResults.filter((r) => objectiveFor(courseId, r.objectiveId)?.category === "spoken_reception")).toEqual([]);
        // One answered item is a statement again, and the rest are still reported as skipped.
        const { [audio[0].stepId]: _first, ...rest } = skipped;
        expect(listeningSkips(definition.steps, { ...firstResults, [audio[0].stepId]: true }, rest)).toEqual({ skipped: audio.length - 1, answered: 1 });
      }
      expect(listeningCheckpoints).toBeGreaterThan(0);
    });

    test(`${courseId}: every other domain demonstrated is still no A1 estimate`, () => {
      const states: Record<string, ObjectiveLearnerState> = Object.fromEntries(
        allObjectives(courseId).filter((o) => o.category !== "spoken_reception").map((o) => [o.id, "demonstrated"])
      );
      const estimate = deriveA1Estimate({ policy: attainmentPolicy(courseId), states, courseClaimable: courseClaimableAt(courseId, "A1"), speechAvailable: true });
      expect(estimate.overall).toBe("incomplete");
      expect(estimate.missingDomains).toContain("spoken_reception");
      expect(estimate.domains.find((d) => d.domain === "spoken_reception")!.status).toBe("no_evidence");
    });
  }
});

describe("exam sittings without audio", () => {
  for (const courseId of WITH_EXAM) {
    for (const track of examTracksFor(courseId)) {
      const listening = track.sections.filter((s) => s.skill === "listening");
      if (listening.length === 0) continue;
      const form = track.forms[0];
      const audio = new Set(listening.flatMap((s) => sectionItems(track, s.id, form.formId).map((i) => i.id)));
      const all = Object.fromEntries(form.itemIds.map((id) => [id, true]));
      const read = Object.fromEntries(form.itemIds.filter((id) => !audio.has(id)).map((id) => [id, true]));
      const skipAll = Object.fromEntries([...audio].map((id) => [id, true]));

      test(`${track.id}: all listening skipped — counted, no listening points, no readiness band`, () => {
        const rows = itemResultsFor(form.itemIds, read, undefined, skipAll);
        expect(examListeningSkips(track, skipAll, rows)).toEqual({ skipped: audio.size, answered: 0 });
        const score = scoreExam(track, rows);
        for (const s of listening) expect(score.sections.find((x) => x.id === s.id)!.points).toBeNull();
        expect(score.complete).toBe(false);
        expect(score.band).toBeNull();
        // The same sitting with sound has a band.
        const full = scoreExam(track, itemResultsFor(form.itemIds, all));
        expect(full.band).not.toBeNull();
      });

      test(`${track.id}: skipped items and items the clock ran out on, none answered — still no listening result`, () => {
        const ids = sectionItems(track, listening[0].id, form.formId).map((i) => i.id);
        const rows = itemResultsFor(ids, {}, undefined, { [ids[0]]: true });
        expect(rows).toEqual([]);
        // Without a skip, running out of time is an unanswered section as before.
        expect(itemResultsFor(ids, {}).length).toBe(ids.length);
      });

      test(`${track.id}: one listening item answered — the rest are reported as skipped, not as wrong`, () => {
        const ids = sectionItems(track, listening[0].id, form.formId).map((i) => i.id);
        const skipped = Object.fromEntries(ids.slice(1).map((id) => [id, true]));
        const rows = itemResultsFor(ids, { [ids[0]]: true }, undefined, skipped);
        expect(rows).toEqual([{ itemId: ids[0], correct: true }]);
        expect(examListeningSkips(track, skipped, rows)).toEqual({ skipped: ids.length - 1, answered: 1 });
        // One right answer is no listening score: 1 of 30 is not 100/100 (refuter, 2026-12-22).
        const score = scoreExam(track, [...rows, ...itemResultsFor(form.itemIds.filter((id) => !ids.includes(id)), all)]);
        const section = score.sections.find((x) => x.id === listening[0].id)!;
        expect(section).toMatchObject({ administered: 1, correct: 1, points: null });
        expect(score.band).toBeNull();
      });

      test(`${track.id}: from half of the listening items on, the answered ones are the score`, () => {
        const ids = sectionItems(track, listening[0].id, form.formId).map((i) => i.id);
        const half = Math.ceil(ids.length / 2);
        const at = (n: number) => {
          const skipped = Object.fromEntries(ids.slice(n).map((id) => [id, true]));
          return scoreExam(track, itemResultsFor(ids, Object.fromEntries(ids.slice(0, n).map((id) => [id, true])), undefined, skipped)).sections.find((x) => x.id === listening[0].id)!.points;
        };
        expect(at(half - 1)).toBeNull();
        expect(at(half)).not.toBeNull();
      });

      test(`${track.id}: one skip, then time up — only the one was skipped`, () => {
        const ids = sectionItems(track, listening[0].id, form.formId).map((i) => i.id);
        expect(examListeningSkips(track, { [ids[0]]: true }, itemResultsFor(ids, {}, undefined, { [ids[0]]: true }))).toEqual({ skipped: 1, answered: 0 });
      });

      test(`${track.id}: only listening leaves the score — a skipped speaking or reading item stays unanswered`, () => {
        const every = Object.fromEntries(form.itemIds.map((id) => [id, true]));
        const left = Object.keys(skippedListening(track, every));
        expect(new Set(left)).toEqual(new Set(track.items.filter((i) => listening.some((s) => s.id === i.sectionId) && form.itemIds.includes(i.id)).map((i) => i.id)));
      });
    }
  }
});
