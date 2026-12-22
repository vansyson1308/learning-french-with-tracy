/**
 * D-10 review of ko-vi (2026-12-22): the speaker button of an exercise whose audio IS the answer (native → target) is
 * not on screen until the answer is judged; where the audio is the question, it is there from the start. All courses.
 */
import { render, screen } from "@testing-library/react-native";
import React from "react";

import { Select } from "../src/components/exercises/select";
import { TypeAnswer } from "../src/components/exercises/type-answer";
import { WordBank } from "../src/components/exercises/word-bank";
import type { SelectExercise, TypeAnswerExercise, WordBankExercise } from "../src/lib/types";

const speaker = () => screen.queryByLabelText(/play audio/i);
const noop = () => {};

const select = (mode: SelectExercise["mode"]): SelectExercise => ({ type: "select", id: "t-e1", mode, prompt: "p", audioTarget: "une pomme", options: [{ text: "une pomme" }, { text: "un pain" }], correct: 0 });
const bank = (direction: WordBankExercise["direction"]): WordBankExercise => ({ type: "wordBank", id: "t-e2", direction, prompt: "p", audioTarget: "une pomme", tokens: ["une", "pomme"], answer: ["une", "pomme"] });
const typed = (mode: TypeAnswerExercise["mode"]): TypeAnswerExercise => ({ type: "typeAnswer", id: "t-e3", mode, prompt: "p", audioTarget: "une pomme", answer: "une pomme", alternatives: [] });

const cases = [
  ["select nativeToTarget", true, (s: "none" | "correct") => <Select exercise={select("nativeToTarget")} answer={0} onAnswer={noop} status={s} targetLanguage="French" />],
  ["select targetToNative", false, (s: "none" | "correct") => <Select exercise={select("targetToNative")} answer={0} onAnswer={noop} status={s} targetLanguage="French" />],
  ["wordBank nativeToTarget", true, (s: "none" | "correct") => <WordBank exercise={bank("nativeToTarget")} answer={[0, 1]} onAnswer={noop} status={s} />],
  ["wordBank targetToNative", false, (s: "none" | "correct") => <WordBank exercise={bank("targetToNative")} answer={[0, 1]} onAnswer={noop} status={s} />],
  ["typeAnswer produceTarget", true, (s: "none" | "correct") => <TypeAnswer exercise={typed("produceTarget")} answer="une pomme" onAnswer={noop} status={s} targetLanguage="French" />],
  ["typeAnswer translate", false, (s: "none" | "correct") => <TypeAnswer exercise={typed("translate")} answer="apple" onAnswer={noop} status={s} targetLanguage="French" />],
] as const;

describe("the speaker button never reads the answer before it is judged", () => {
  test.each(cases)("%s", (_name, reveals, element) => {
    render(element("none"));
    if (reveals) expect(speaker()).toBeNull();
    else expect(speaker()).toBeOnTheScreen();
    screen.unmount();
    render(element("correct"));
    expect(speaker()).toBeOnTheScreen();
  });
});
