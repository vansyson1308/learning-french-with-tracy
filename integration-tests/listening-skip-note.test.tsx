/**
 * QC 2026-12-22 §1.1: the result screens say how many listening items were skipped and why; with none answered they
 * also say that listening and the whole level are not judged. Without a skip nothing is shown.
 */
import { render, screen } from "@testing-library/react-native";
import React from "react";

import { CheckpointResults } from "../src/components/assessment/checkpoint-results";
import { ExamResults } from "../src/components/exam/exam-results";
import { examTracksFor } from "../src/lib/exam/content";
import { examListeningSkips, itemResultsFor } from "../src/lib/exam/engine";
import type { CheckpointAttempt } from "../src/lib/assessment/types";

const attempt: CheckpointAttempt = {
  checkpointId: "ko.checkpoint.x",
  checkpointVersion: 1,
  startedAt: 0,
  completedAt: 0,
  itemResults: [{ itemId: "a", correct: true }],
  objectiveResults: [],
  overallCorrectShare: 1,
};

const checkpoint = (skipped: number, answered: number) => (
  <CheckpointResults courseId="ko-vi" attempt={attempt} checkpointTitle="Kiểm tra" listening={{ skipped, answered }} targetLanguage="Korean" onDone={() => {}} />
);

describe("listening skipped for lack of a voice", () => {
  test("checkpoint: all skipped", async () => {
    await render(checkpoint(4, 0));
    expect(screen.getByTestId("listening-skip-note")).toBeTruthy();
    expect(screen.getByText(/\b4\b.*Korean/)).toBeTruthy();
    expect(screen.getByTestId("listening-not-judged")).toBeTruthy();
  });

  test("checkpoint: some skipped, none skipped", async () => {
    const view = await render(checkpoint(2, 1));
    expect(screen.getByTestId("listening-skip-note")).toBeTruthy();
    expect(screen.queryByTestId("listening-not-judged")).toBeNull();
    await view.rerender(checkpoint(0, 3));
    expect(screen.queryByTestId("listening-skip-note")).toBeNull();
  });

  test("TOPIK mock without a Korean voice: reading only, the count, no band", async () => {
    const track = examTracksFor("ko-vi")[0];
    const form = track.forms[0];
    const listening = new Set(track.sections.filter((s) => s.skill === "listening").map((s) => s.id));
    const heard = track.items.filter((i) => form.itemIds.includes(i.id) && listening.has(i.sectionId)).map((i) => i.id);
    const read = form.itemIds.filter((id) => !heard.includes(id));
    const skipped = Object.fromEntries(heard.map((id) => [id, true]));
    const itemResults = itemResultsFor(read, Object.fromEntries(read.map((id) => [id, true])));
    await render(
      <ExamResults track={track} mode="mock" formId={form.formId} itemResults={itemResults} listening={examListeningSkips(track, skipped, itemResults)} targetLanguage="Korean" onDone={() => {}} />
    );
    expect(screen.getByText(new RegExp(`\\b${heard.length}\\b.*Korean`))).toBeTruthy();
    expect(screen.getByTestId("listening-not-judged")).toBeTruthy();
    expect(screen.getByText(track.readiness.incomplete)).toBeTruthy();
    for (const band of track.readiness.bands) expect(screen.queryByText(band.label)).toBeNull();
  });

  test("TOPIK mock with one listening item answered: no listening points, no band", async () => {
    const track = examTracksFor("ko-vi")[0];
    const form = track.forms[0];
    const section = track.sections.find((s) => s.skill === "listening")!;
    const heard = track.items.filter((i) => form.itemIds.includes(i.id) && i.sectionId === section.id).map((i) => i.id);
    const skipped = Object.fromEntries(heard.slice(1).map((id) => [id, true]));
    const itemResults = itemResultsFor(form.itemIds, Object.fromEntries(form.itemIds.filter((id) => !skipped[id]).map((id) => [id, true])), undefined, skipped);
    await render(
      <ExamResults track={track} mode="mock" formId={form.formId} itemResults={itemResults} listening={examListeningSkips(track, skipped, itemResults)} targetLanguage="Korean" onDone={() => {}} />
    );
    expect(screen.queryByTestId(`exam-section-score-${section.id}`)).toBeNull();
    expect(screen.getByTestId(`exam-section-too-few-${section.id}`)).toBeTruthy();
    expect(screen.getByText(track.readiness.incomplete)).toBeTruthy();
  });
});
