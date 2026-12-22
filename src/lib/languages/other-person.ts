/**
 * D-10 review pass 2 (ko-vi): the part of an answer that is said of somebody else ("제 친구는 …", my friend …) does not
 * answer a question about oneself. Shared by the speech grader's concept slots and the writing rubric's slots; which
 * words open such a part, and which bring the sentence back to the speaker, is the plugin's data
 * (LanguageRules.otherPerson). Languages without the data get their text back unchanged.
 */
import type { LanguageRules } from "./types";

/**
 * `text` without its parts about other people: from an opening (제 친구는, 형이, 제 친구 이름은) to the end of the sentence or
 * to a word that returns to the speaker (저는). Behind a plain subject particle (형이) a word that closes a subordinate
 * clause ends the part too: 제 동생이 아파서 약 주세요 is the speaker's request. Unchanged when the task's own expected
 * texts name one of those people.
 */
export function withoutOtherPeople(text: string, rules: Pick<LanguageRules, "otherPerson">, expected: readonly string[]): string {
  const data = rules.otherPerson;
  if (data === undefined) return text;
  if (expected.some((t) => data.people.some((p) => t.includes(p)))) return text;
  const any = (list: readonly string[]) => [...list].sort((a, b) => b.length - a.length).join("|");
  const who = `(^|[\\s.,!?])(?:(?:${any(data.possessives)})\\s*)?(?:${any(data.people)})(?:\\s*(?:${any(data.attributes)}))?\\s*`;
  const end = `(?=[.!?\\n]|$|\\s(?:${any(data.returns)})(?=\\s))`;
  return text
    .replace(new RegExp(`${who}(?:${any(data.topics)})(?=\\s)[^.!?\\n]*?${end}`, "g"), "$1")
    .replace(new RegExp(`${who}(?:${any(data.subjects)})(?=\\s)[^.!?\\n]*?(?:${data.clauseEnd}(?=\\s)|${end})`, "g"), "$1");
}
