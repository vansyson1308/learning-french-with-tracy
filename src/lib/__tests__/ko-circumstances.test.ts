/** D-10 second recheck (ko-vi, refix-c): what may stand inside a run, around a whole answer, and what a slot refuses. */
import { describe, expect, test } from "bun:test";

import { ko } from "../languages/ko";
import { gradeSpokenAttempt } from "../speech/grader";
import { evaluateGuidedWriting, type WritingSlot } from "../writing/rubric";

const words = [
  "저", "는", "호아", "예요", "공장", "에서", "일해요", "안산", "에", "살아요", "친구", "하고", "룸메이트", "수원", "민수", "씨", "내일", "오늘", "쉬어도", "돼요", "월요일", "금요일", "부터", "까지", "아침",
  "저녁", "하루", "여덟", "시간", "배", "가", "아파요", "어제", "갑자기", "식당", "제", "베트남", "아홉", "여섯", "다섯", "시",
];
const rules = ko.withLexicon!({ entries: words.map((surface, i) => ({ id: `ko:w:t${i}`, surface })) } as unknown as Parameters<NonNullable<typeof ko.withLexicon>>[0]);

const says = (heard: string, concepts: string[][], variants = ["모릅니다"]) =>
  gradeSpokenAttempt({ finalTranscript: heard, alternatives: [] }, { acceptedVariants: variants, requiredConcepts: concepts }, rules).correct;
const writes = (text: string, slots: Partial<WritingSlot>[]) =>
  evaluateGuidedWriting({
    rules,
    targetLanguage: "Korean",
    text,
    promptText: "",
    knownVocabulary: new Set(words),
    rubric: { requiredSlots: slots.map((s, i) => ({ id: `s${i}`, description: "", cueProvided: false, repeatable: true, variants: [], ...s })), minTokens: 1, maxTokens: 60 },
  }).verdict === "meets_rubric";

describe("circumstances inside a run", () => {
  test("since when, from when to when, how long and with whom", () => {
    for (const heard of ["공장에서 오후에 일해요", "공장에서 월요일부터 금요일까지 일해요", "공장에서 하루에 여덟 시간 일해요", "공장에서 제 친구들하고 같이 일해요"]) expect([heard, says(heard, [["공장에서 일해요"]])]).toEqual([heard, true]);
    for (const heard of ["배가 어제부터 아파요", "배가 갑자기 아파요", "배가 오늘 아침부터 아파요"]) expect([heard, says(heard, [["배 아파요"]])]).toEqual([heard, true]);
  });
  test("clock spans, how long, how often, and which friends", () => {
    for (const heard of [
      "공장에서 여덟 시부터 다섯 시까지 일해요", "공장에서 아침 아홉 시부터 저녁 여섯 시까지 일해요", "공장에서 일 년째 일해요", "공장에서 2년 동안 일해요", "공장에서 주말마다 일해요",
      "공장에서 남자 친구랑 일해요", "공장에서 친한 친구하고 일해요", "공장에서 반장님하고 일해요",
    ]) expect([heard, says(heard, [["공장에서 일해요"]])]).toEqual([heard, true]);
    for (const heard of ["배가 이틀 전부터 아파요", "배가 삼 일 전부터 아파요", "배가 되게 아파요"]) expect([heard, says(heard, [["배 아파요"]])]).toEqual([heard, true]);
  });
  test("never another place or another person", () => {
    for (const heard of ["공장 옆 식당에서 일해요", "공장에서 친구가 일해요", "공장에서 안 일해요"]) expect([heard, says(heard, [["공장에서 일해요"]])]).toEqual([heard, false]);
  });
  test("in writing too", () => {
    const city = [{ variants: ["안산에 살아요"] }];
    expect(writes("안산에 베트남 친구하고 살아요.", city)).toBe(true);
    expect(writes("안산에 룸메이트하고 같이 살아요.", city)).toBe(true);
    expect(writes("안산에 친구가 살아요.", city)).toBe(false);
  });
});

test("a whole spoken answer may close with thanks", () => {
  expect(says("월요일입니다. 감사합니다", [["없는말"]], ["월요일입니다"])).toBe(true);
  expect(says("어서 오세요. 월요일입니다", [["없는말"]], ["월요일입니다"])).toBe(true);
});

test("a name variant with 주세요 does not make a colleague the listener", () => {
  const slots = [{ variants: ["호아예요", "호아라고 불러 주세요"] }, { variants: ["수원에 살아요"] }];
  expect(writes("저는 호아예요. 수원에 살아요.", slots)).toBe(true);
  expect(writes("저는 호아예요. 민수 씨는 수원에 살아요.", slots)).toBe(false);
});

describe("refused runs of a writing slot", () => {
  const rest = [{ variants: ["쉬어도 돼요", "오늘하고 내일 쉬어도 돼요"], refused: ["내일 쉬어도"] }];
  test("the slot's words said of another day do not count", () => {
    expect(writes("쉬어도 돼요?", rest)).toBe(true);
    expect(writes("오늘 쉬어도 돼요?", rest)).toBe(true);
    expect(writes("내일 쉬어도 돼요?", rest)).toBe(false);
  });
  test("a variant that holds the refused run and more counts, and so does another occurrence", () => {
    expect(writes("오늘하고 내일 쉬어도 돼요?", rest)).toBe(true);
    expect(writes("오늘 쉬어도 돼요? 내일도 쉬어도 돼요?", rest)).toBe(true);
  });
});
