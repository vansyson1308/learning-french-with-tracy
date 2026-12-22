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
 * clause ends the part too: 제 동생이 아파서 약 주세요 is the speaker's request. Unchanged when one of the task's own
 * expected texts speaks of such a person (여동생이 두 명 있어요, 언니 투이예요) — not when a person only goes along (친구하고
 * 살아요) or the letters stand inside another word (호아이고). The people one works with (민수 씨는, 그 사람은, 반장님이) are
 * others too, except in a task that speaks to the listener (선생님은 어디에 사세요?).
 */
export function withoutOtherPeople(text: string, rules: Pick<LanguageRules, "otherPerson">, expected: readonly string[]): string {
  const data = rules.otherPerson;
  if (data === undefined) return text;
  const any = (list: readonly string[]) => [...list].sort((a, b) => b.length - a.length).join("|");
  const toListener = new RegExp(data.addressing);
  const people = data.colleagues !== undefined && !expected.some((t) => toListener.test(t)) ? `${any(data.people)}|${data.colleagues}` : any(data.people);
  const spokenOf = new RegExp(`(?:^|\\s)(?:${people})(?:\\s*(?:${any(data.attributes)}))?(?:${any([...data.topics, ...data.subjects])}|${data.copula})?(?=[\\s.,!?]|$)`);
  if (expected.some((t) => spokenOf.test(t))) return text;
  const who = `(^|[\\s.,!?])(?:(?:${any(data.possessives)})\\s*)?(?:${people})(?:\\s*(?:${any(data.attributes)}))?\\s*`;
  const end = `(?=[.!?\\n]|$|\\s(?:${any(data.returns)})(?=\\s))`;
  return text
    .replace(new RegExp(`${who}(?:${any(data.topics)})(?=\\s)[^.!?\\n]*?${end}`, "g"), "$1")
    .replace(new RegExp(`${who}(?:${any(data.subjects)})(?=\\s)[^.!?\\n]*?(?:${data.clauseEnd}(?=\\s)|${end})`, "g"), "$1");
}
