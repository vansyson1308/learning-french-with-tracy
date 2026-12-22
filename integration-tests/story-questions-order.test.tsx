/** D-10 of ko-vi, 2026-12-22: authored story keys rotate in a fixed pattern, so the options are drawn in a new order at each reading. */
import { fireEvent, render, screen } from "@testing-library/react-native";
import React from "react";

import { StoryQuestions } from "../src/components/story/story-questions";

const questions = [
  { prompt: "Q1", options: ["a0", "a1", "a2"], answer: 0 },
  { prompt: "Q2", options: ["b0", "b1", "b2"], answer: 1 },
  { prompt: "Q3", options: ["c0", "c1", "c2"], answer: 2 },
] as unknown as React.ComponentProps<typeof StoryQuestions>["questions"];

const shownOrder = () => screen.getAllByTestId(/^story-question-option-/).map((o) => o.props.testID.slice(-1)).join("");

afterEach(() => jest.restoreAllMocks());

test("another reading, another order; the right answer stays right", async () => {
  const seen = new Set<string>();
  for (let opened = 1; opened <= 12; opened++) {
    jest.spyOn(Date, "now").mockReturnValue(opened * 1000);
    const onDone = jest.fn();
    const view = await render(<StoryQuestions questions={questions} onDone={onDone} />);
    let order = "";
    for (const answer of [0, 1, 2]) {
      order += shownOrder() + " ";
      await fireEvent.press(screen.getByTestId(`story-question-option-${answer}`));
      expect(shownOrder()).toBe(order.trim().split(" ").pop());
      await fireEvent.press(screen.getByTestId("story-question-next"));
    }
    expect(onDone).toHaveBeenCalledWith(3);
    seen.add(order);
    await view.unmount();
  }
  expect(seen.size).toBeGreaterThan(8);
});
