/** "Yes, but I can't come" is no yes: LanguageRules.agreement, every course language. */
import { describe, expect, test } from "bun:test";

import { languageRules } from "../languages";
import { gradeSpokenAttempt } from "../speech/grader";

const CASES: Record<string, { yes: string[]; refuse: string[]; accept: string[]; other: [concept: string, answer: string] }> = {
  en: { yes: ["yes", "sure"], refuse: ["Yes, but I can't", "Sure, but I don't want to go"], accept: ["Yes, why not", "Yes, no problem"], other: ["by card", "Yes. I can't pay cash. Can I pay by card?"] },
  de: { yes: ["ja", "gern"], refuse: ["Ja, aber ich kann nicht", "Ja, ich habe keine Zeit"], accept: ["Ja, kein Problem", "Ja, warum nicht"], other: ["am Montag", "Ja, ich kann nicht heute, aber am Montag"] },
  fr: { yes: ["oui", "d'accord"], refuse: ["Oui, mais je ne peux pas", "Oui, je n'ai pas le temps"], accept: ["Oui, pourquoi pas", "Oui, pas de problème"], other: ["lundi", "Oui, je ne peux pas demain, mais lundi"] },
  es: { yes: ["sí", "claro"], refuse: ["Sí, pero no puedo", "Claro, pero no tengo tiempo"], accept: ["Sí, no hay problema", "Sí, por qué no"], other: ["el lunes", "Sí, no puedo mañana, pero el lunes"] },
  it: { yes: ["sì", "certo"], refuse: ["Sì, ma non posso", "Certo, ma non ho tempo"], accept: ["Sì, non c'è problema", "Sì, perché no"], other: ["lunedì", "Sì, non posso domani, ma lunedì"] },
  pt: { yes: ["sim", "claro"], refuse: ["Sim, mas não posso", "Claro, mas não tenho tempo"], accept: ["Sim, sem problema", "Sim, por que não"], other: ["segunda", "Sim, não posso amanhã, mas segunda"] },
  ja: { yes: ["はい", "いい"], refuse: ["はい、食べません", "はい、行けません"], accept: ["はい、わかりました", "はい、問題ありません"], other: ["月曜日", "はい、明日は行けません。月曜日はどうですか"] },
  ko: { yes: ["네", "좋아요"], refuse: ["네, 못 가요", "좋아요. 그런데 시간이 없어요"], accept: ["네, 문제없어요", "네, 알겠어요"], other: ["월요일에", "네, 내일은 못 가요. 월요일에 만나요"] },
  zh: { yes: ["好的", "可以"], refuse: ["好的，我不吃", "可以，可是我没时间"], accept: ["好的，没问题", "可以，没关系"], other: ["星期一", "好的，明天我不去。星期一可以吗"] },
};

describe("yes together with a refusal", () => {
  for (const [code, c] of Object.entries(CASES)) {
    const holds = (concepts: string[], said: string) =>
      gradeSpokenAttempt({ finalTranscript: said, alternatives: [] }, { acceptedVariants: [c.yes[0]!], requiredConcepts: [concepts] }, languageRules(code)).correct;
    test(code, () => {
      for (const said of c.refuse) expect([said, holds(c.yes, said)]).toEqual([said, false]);
      for (const said of c.accept) expect([said, holds(c.yes, said)]).toEqual([said, true]);
      // Only the yes is hollow: what else the answer says still counts.
      expect(holds([c.other[0]], c.other[1])).toBe(true);
    });
  }
});
