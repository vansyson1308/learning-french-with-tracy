/** P5g: the results of the ear lab in the store: written when due, kept in a backup, and read by nothing else. */
import { beforeEach, describe, expect, test } from "bun:test";

import { earContrast } from "./helpers/ear-contrast";
import { __registerCourseArtifactsForTests } from "../content-registry";
import { earContrast as offered, earContrasts, earSources } from "../ear/content";
import { EAR_DEFAULT, normalizeEar, type EarState } from "../ear/progress";
import { probeTrials } from "../ear/checks";
import { runInvariants } from "../persistence/backup-core";
import type { PersistedProgress } from "../persistence/migrations";
import { useProgress } from "../store";

const contrast = { ...earContrast(), id: "ko.made-up" };
const actions = () => useProgress.getState();
beforeEach(() => useProgress.setState({ ear: EAR_DEFAULT }));

describe("the store", () => {
  test("a diagnostic, a probe and a session are written once each, and change nothing beside them", () => {
    const { ear: _before, ...others } = useProgress.getState();
    actions().recordEarSession(contrast.id, { asked: Array(30).fill("k"), right: 20, mode: "blocks" });
    expect(useProgress.getState().ear).toEqual(EAR_DEFAULT);
    actions().recordEarDiagnosis(contrast.id, 6, 12);
    actions().recordEarDiagnosis(contrast.id, 12, 12);
    actions().recordEarProbe(contrast, "after", 20);
    actions().recordEarProbe(contrast, "before", 14);
    actions().recordEarSession(contrast.id, { asked: Array(30).fill("k"), right: 20, mode: "mixed" });
    actions().recordEarSession(contrast.id, { asked: Array(30).fill("k"), right: 29, mode: "mixed" });
    actions().markEarSuggested();
    const { ear, ...now } = useProgress.getState();
    expect(ear.contrasts[contrast.id]).toMatchObject({ diagnosis: { right: 6, total: 12 }, probes: { before: { right: 14, total: probeTrials(contrast).length } }, sessions: [{ trials: 30, right: 20, mode: "mixed" }] });
    expect(Object.keys(ear.contrasts[contrast.id]!.probes)).toEqual(["before"]);
    expect(ear.suggestedDay).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // XP, streak, cards, trials, the review log: untouched.
    expect(now).toEqual(others);
  });

  test("what is kept holds no clip, no word and no answer", () => {
    actions().recordEarDiagnosis(contrast.id, 6, 12);
    actions().recordEarProbe(contrast, "before", 14);
    actions().recordEarSession(contrast.id, { asked: contrast.clips.slice(0, 30).map((c) => c.key), right: 20, mode: "mixed" });
    const text = JSON.stringify(useProgress.getState().ear);
    for (const clip of contrast.clips) expect(text).not.toContain(clip.key);
    expect(text.length).toBeLessThan(400);
  });
});

describe("a backup", () => {
  const sound = (): EarState => ({ contrasts: { "ko.s-ss": { diagnosis: { at: 1, right: 6, total: 12 }, probes: {}, sessions: [{ at: 2, trials: 60, right: 40, mode: "blocks" }] } }, suggestedDay: "2026-12-22" });
  const problems = (ear: unknown) => runInvariants({ ...useProgress.getState(), ear } as unknown as PersistedProgress, new Date()).filter((p) => p.includes("ear lab"));

  test("sound results pass, damaged ones are refused, none at all is fine", () => {
    expect(problems(sound())).toEqual([]);
    expect(problems(undefined)).toEqual([]);
    for (const bad of [null, [], { contrasts: [] }, { contrasts: { "ko.s-ss": { probes: {}, sessions: [{ at: 2, trials: 10, right: 11, mode: "blocks" }] } } }, { contrasts: {}, suggestedDay: 5 }]) {
      expect({ bad, problems: problems(bad) }).toEqual({ bad, problems: ["invalid ear lab results"] });
    }
  });

  test("the normalizer for the migration keeps what is sound and is idempotent", () => {
    const mixed = { contrasts: { ...sound().contrasts, "ko.eo-o": { sessions: "?" } }, suggestedDay: 5 };
    const once = normalizeEar(mixed);
    expect(once).toEqual({ contrasts: sound().contrasts });
    expect(normalizeEar(once)).toEqual(once);
    expect(normalizeEar(undefined)).toEqual(EAR_DEFAULT);
  });
});

test("a course offers the contrasts of its artifacts, each clip with its bundled module; other courses offer none", () => {
  const clips = contrast.clips.slice(0, 3);
  __registerCourseArtifactsForTests("ko-ear-test", { ear: { contrasts: [contrast] }, earAssets: Object.fromEntries(clips.map((c, i) => [c.key, 100 + i])) });
  expect(earContrasts("ko-ear-test")).toEqual([contrast]);
  expect(offered("ko-ear-test", contrast.id)).toEqual(contrast);
  expect(offered("ko-ear-test", "ko.other")).toBeUndefined();
  expect(earSources("ko-ear-test", [...clips].reverse())).toEqual([102, 101, 100]);
  __registerCourseArtifactsForTests("ko-ear-test", null);
  expect(earContrasts("fr-vi")).toEqual([]);
});
