/**
 * D-10 review pass 2 of ko-vi: an answer about somebody else does not answer a question about oneself (제 친구는 란이에요
 * for "say your name"), unless the task itself names that person. Languages without the data keep their results.
 */
import { describe, expect, test } from "bun:test";

import { createKoreanRules } from "../languages/ko";
import { languageRules } from "../languages";
import { withoutOtherPeople } from "../languages/other-person";
import { gradeSpokenAttempt } from "../speech/grader";
import { evaluateGuidedWriting } from "../writing/rubric";

const ko = createKoreanRules({ entries: ["저", "는", "제", "친구", "한국", "베트남", "사람", "이에요", "이고"].map((surface) => ({ surface })) });
const hear = (heard: string, concepts: string[][], variants: string[] = []) =>
  gradeSpokenAttempt({ finalTranscript: heard, alternatives: [] }, { acceptedVariants: variants, requiredConcepts: concepts }, ko).correct;

describe("speech", () => {
  test.each(["제 친구는 베트남 사람이에요", "제 동생은 베트남 사람이에요", "우리 언니는 베트남 사람이에요", "제 친구 는 베트남 사람이에요", "언니는 베트남 사람이에요", "형이 베트남 사람이에요", "제 친구 이름은 베트남 사람이에요"])("%s is not about me", (s) =>
    expect(hear(s, [["베트남 사람"]])).toBe(false)
  );
  test.each(["저는 베트남 사람이에요", "베트남 사람이에요", "제 친구는 한국 사람이에요. 저는 베트남 사람이에요", "제 친구는 한국 사람이고 저는 베트남 사람이에요"])("%s is", (s) =>
    expect(hear(s, [["베트남 사람"]])).toBe(true)
  );
  test("a task that names the person keeps its answers", () => {
    expect(hear("제 친구는 베트남 사람이에요", [["친구"], ["베트남 사람"]])).toBe(true);
    expect(hear("제 친구는 베트남 사람이에요", [["베트남 사람"]], ["친구는 베트남 사람이에요"])).toBe(true);
  });
});

describe("an answer that opens with no is no yes (D-10 audit)", () => {
  test.each(["아니요 저는 베트남 사람이에요", "아뇨, 베트남 사람이에요"])("%s is refused where a plain yes is an answer", (s) =>
    expect(hear(s, [["베트남 사람"]], ["네", "네, 맞아요"])).toBe(false)
  );
  test("it stays an answer where the item does not ask for a yes", () => {
    expect(hear("아니요, 저는 베트남 사람이에요", [["베트남 사람"]], ["베트남 사람이에요"])).toBe(true);
    expect(hear("네, 저는 베트남 사람이에요", [["베트남 사람"]], ["네"])).toBe(true);
  });
});

describe("a reason is no change of person", () => {
  const rest = (s: string) => withoutOtherPeople(s, ko, []).trim();
  test.each([
    ["제 동생이 아파서 약 좀 주세요", "약 좀 주세요"],
    ["친구가 베트남에서 왔어요", ""],
    ["형이 공장에서 일해요. 저는 학생이에요.", ". 저는 학생이에요."],
    ["친구가 오니까 못 가요", "못 가요"],
    ["저는 친구를 만나요", "저는 친구를 만나요"],
    ["제 이름은 남이에요", "제 이름은 남이에요"],
    ["친구하고 공원에 갔어요", "친구하고 공원에 갔어요"],
  ])("%s", (s, out) => expect(rest(s)).toBe(out));
});

describe("writing", () => {
  const evaluate = (text: string, extra: string[] = []) =>
    evaluateGuidedWriting({
      text,
      rules: ko,
      targetLanguage: "Korean",
      promptText: "",
      knownVocabulary: new Set("저는 제 친구는 란이에요 베트남 사람이에요 한국 만나서 반가워요".split(" ")),
      rubric: { requiredSlots: [{ id: "from", description: "from", variants: ["베트남 사람이에요", ...extra] }], minTokens: 1, maxTokens: 30 },
    } as never).verdict;
  test("the fact must be said of oneself", () => {
    expect(evaluate("제 친구는 베트남 사람이에요.")).toBe("does_not_meet_rubric");
    expect(evaluate("저는 베트남 사람이에요. 제 친구는 한국 사람이에요.")).toBe("meets_rubric");
    expect(evaluate("제 친구는 베트남 사람이에요.", ["친구 베트남 사람이에요"])).toBe("meets_rubric");
  });
});

test("no data, no change", () => {
  for (const code of ["fr", "en", "zh", "ja"]) expect(withoutOtherPeople("Mon ami est vietnamien", languageRules(code), [])).toBe("Mon ami est vietnamien");
});
