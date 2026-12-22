/**
 * Writing rubric engine battery (P9 §16-§19, §67, §77): the deterministic
 * tri-state grader for guided written production. Every case here is one
 * of the mandated attacks or requirements — none may be weakened.
 */
import { describe, expect, test } from "bun:test";
import { translateMessage } from "../i18n/translate";
import type { Message } from "../i18n/message";

import {
  evaluateGuidedWriting,
  evaluateSimpleForm,
  normalizeWritten,
  type WritingRubric,
} from "../writing/rubric";
import { languageRules } from "../languages";

/** Small stand-in for the compiled known-French vocabulary. */
const KNOWN = new Set(
  (
    "je tu il elle suis es est ai as a m appelle habite j et un une le la " +
    "les de d a au ans dans c ce bonjour merci oui non moi vingt deux trois " +
    "douze paris nice travaille aime chat chats"
  ).split(" ")
);

const rubric: WritingRubric = {
  requiredSlots: [
    {
      id: "name",
      description: "your name",
      variants: ["je m'appelle Marie", "je suis Marie"],
      cueProvided: true,
    },
    {
      id: "age",
      description: "your age",
      variants: ["j'ai vingt et un ans"],
      cueProvided: true,
    },
    {
      id: "city",
      description: "where you live",
      variants: ["j'habite à Paris", "j'habite Paris"],
      cueProvided: true,
    },
  ],
  minTokens: 6,
  maxTokens: 30,
  requireSentenceVerbs: ["m'appelle", "suis", "ai", "habite"],
};

const text = (ms: readonly Message[]) => ms.map((m) => translateMessage("en", m)).join(" ");


const PROMPT =
  "Introduce yourself in French. Name: Marie. Age: 21. City: Paris.";

function grade(text: string) {
  return evaluateGuidedWriting({ rules: languageRules("fr"), targetLanguage: "French", text, rubric, promptText: PROMPT, knownVocabulary: KNOWN });
}

describe("guided writing: a repeatable slot", () => {
  const closing = (repeatable?: boolean): WritingRubric => ({
    requiredSlots: [{ id: "closing", description: "a closing", variants: ["thank you", "best regards"], cueProvided: false, ...(repeatable === undefined ? {} : { repeatable }) }],
    minTokens: 2,
    maxTokens: 12,
  });
  const run = (text: string, slots: WritingRubric) =>
    evaluateGuidedWriting({
      rules: languageRules("en"),
      targetLanguage: "English",
      text,
      rubric: slots,
      promptText: "Write to Mr. Brown.",
      knownVocabulary: new Set(["thank", "you", "best", "regards"]),
    });

  test("two closings in a row are one way to end a letter", () => {
    expect(run("Thank you. Best regards", closing(true)).verdict).toBe("meets_rubric");
  });

  test("a slot not marked repeatable still fails as stuffing", () => {
    for (const rubric of [closing(), closing(false)]) {
      const r = run("Thank you. Best regards", rubric);
      expect(r.verdict).toBe("does_not_meet_rubric");
      expect(text(r.feedback)).toContain("a closing");
    }
  });
});

describe("guided writing: acceptance (§77)", () => {
  test("a valid guided response meets the rubric", () => {
    const r = grade("Je m'appelle Marie, j'ai 21 ans et j'habite à Paris.");
    expect(r.verdict).toBe("meets_rubric");
    expect(r.missingSlots).toEqual([]);
    expect(r.feedback).toEqual([]);
  });

  test("multiple valid variants pass (je suis / digits / no accents / different order)", () => {
    expect(grade("J'habite Paris. Je suis Marie. J'ai vingt et un ans.").verdict).toBe(
      "meets_rubric"
    );
    expect(grade("je suis marie j ai 21 ans j habite a paris").verdict).toBe(
      "meets_rubric"
    );
  });

  test("punctuation, apostrophe forms and NBSP never change the outcome", () => {
    expect(
      grade("Je m’appelle  Marie ! J’ai 21 ans… j’habite à Paris.").verdict
    ).toBe("meets_rubric");
  });

  test("accent variation is typing, not communication: 'a Paris' == 'à Paris'", () => {
    expect(normalizeWritten("à École", languageRules("fr"))).toBe("a ecole");
    expect(grade("Je m'appelle Marie, j'ai vingt et un ans, j'habite a Paris.").verdict).toBe(
      "meets_rubric"
    );
  });

  test("number forms: digits and words grade identically", () => {
    expect(normalizeWritten("21", languageRules("fr"))).toBe("vingt et un");
    expect(grade("Je m'appelle Marie. J'ai vingt et un ans. J'habite à Paris.").verdict).toBe(
      "meets_rubric"
    );
  });
});

describe("guided writing: rejection with named reasons (§67/§77)", () => {
  test("a missing fact is named in feedback", () => {
    const r = grade("Je m'appelle Marie et j'habite à Paris.");
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(r.missingSlots.map((m) => m.id)).toEqual(["age"]);
    expect(text(r.feedback)).toContain("your age");
    expect(text(r.feedback)).toContain("your name"); // the "included X but not Y" shape
  });

  test("a wrong fact (wrong number) is a missing slot, not a lucky pass", () => {
    const r = grade("Je m'appelle Marie, j'ai douze ans, j'habite à Paris.");
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(r.missingSlots.map((m) => m.id)).toEqual(["age"]);
  });

  test("wrong person never passes a first-person task", () => {
    const r = grade("Il s'appelle Marie, il a vingt et un ans, il habite à Paris.");
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(r.missingSlots.length).toBe(3);
  });

  test("prompt-copy attack: echoing the given facts is not writing", () => {
    const r = grade("Marie 21 Paris");
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(text([r.feedback[0]])).toContain("don't copy the prompt");
  });

  test("too-short responses get the honest length feedback", () => {
    const r = grade("Je suis Marie");
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(text(r.feedback)).toContain("at least 6 words");
  });

  test("keyword-stuffed over-length paste does not pass", () => {
    const padding = Array(30).fill("paris").join(" ");
    const r = grade(`Je m'appelle Marie j'ai 21 ans j'habite à Paris ${padding}`);
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(text(r.feedback)).toContain("short and simple");
  });

  test("verb morphology: a task demanding a clause rejects a verbless list", () => {
    const verbless: WritingRubric = {
      ...rubric,
      requiredSlots: [rubric.requiredSlots[2]],
      minTokens: 2,
      requireSentenceVerbs: ["habite"],
    };
    const r = evaluateGuidedWriting({ rules: languageRules("fr"), targetLanguage: "French",
      text: "moi à Paris",
      rubric: verbless,
      promptText: PROMPT,
      knownVocabulary: KNOWN,
    });
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(text(r.feedback)).toContain("complete sentence");
    expect(text(r.feedback)).toContain("habite");
  });

  test("an irrelevant French response fails on slots, in French-learner terms", () => {
    const r = grade("J'aime le chat et je travaille à Nice avec deux chats.");
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(r.missingSlots.length).toBe(3);
    expect(text(r.feedback)).toContain("Don't forget");
  });
});

describe("guided writing: the insufficiently_scorable floor (§17/§67/§77)", () => {
  test("an empty response is unscorable, never wrong", () => {
    const r = grade("   ");
    expect(r.verdict).toBe("insufficiently_scorable");
  });

  test("an English sentence containing the French keywords NEVER passes", () => {
    const r = grade("My name is Marie and I live happily in Paris with friends");
    expect(r.verdict).toBe("insufficiently_scorable");
    expect(text([r.feedback[0]])).toContain("French");
  });

  test("French/English mixture below the floor is unscorable, above it grades normally", () => {
    expect(grade("Well basically my answer is je suis Marie you know").verdict).toBe(
      "insufficiently_scorable"
    );
    expect(
      grade("Je m'appelle Marie, j'ai 21 ans, j'habite à Paris, ok").verdict
    ).toBe("meets_rubric");
  });

  test("tri-state determinism: identical input → identical full evaluation", () => {
    const a = grade("Je m'appelle Marie et j'habite à Paris.");
    const b = grade("Je m'appelle Marie et j'habite à Paris.");
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
});

describe("simple form evaluation (§77)", () => {
  const fields = [
    { id: "prenom", label: "First name", slotId: "name" },
    { id: "age", label: "Age", slotId: "age" },
    { id: "ville", label: "City", slotId: "city" },
  ];
  const formRubric: WritingRubric = {
    requiredSlots: [
      { id: "name", description: "your name", variants: ["Marie"], cueProvided: true },
      { id: "age", description: "your age", variants: ["vingt et un"], cueProvided: true },
      { id: "city", description: "your city", variants: ["Paris"], cueProvided: true },
    ],
    minTokens: 2,
    maxTokens: 20,
  };

  test("a correctly filled form meets the rubric (digits accepted)", () => {
    const r = evaluateSimpleForm({ rules: languageRules("fr"), targetLanguage: "French",
      values: { prenom: "Marie", age: "21", ville: "paris" },
      fields,
      rubric: formRubric,
    });
    expect(r.verdict).toBe("meets_rubric");
  });

  test("an empty form is unscorable; a partial form names the missing fields", () => {
    expect(
      evaluateSimpleForm({ rules: languageRules("fr"), targetLanguage: "French", values: {}, fields, rubric: formRubric }).verdict
    ).toBe("insufficiently_scorable");
    const r = evaluateSimpleForm({ rules: languageRules("fr"), targetLanguage: "French",
      values: { prenom: "Marie", age: "", ville: "" },
      fields,
      rubric: formRubric,
    });
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(text(r.feedback)).toContain("Age");
    expect(text(r.feedback)).toContain("City");
  });

  test("a wrong field is named, not silently failed", () => {
    const r = evaluateSimpleForm({ rules: languageRules("fr"), targetLanguage: "French",
      values: { prenom: "Marie", age: "douze", ville: "Paris" },
      fields,
      rubric: formRubric,
    });
    expect(r.verdict).toBe("does_not_meet_rubric");
    expect(text(r.feedback)).toBe("Check the “Age” field.");
  });
});

describe("a form field as a whole value (LanguageRules.formFieldWhole)", () => {
  const fields = [
    { id: "address", label: "주소", slotId: "address" },
    { id: "phone", label: "전화번호", slotId: "phone" },
  ];
  const slots = (address: string[], phone: string[]) => ({
    requiredSlots: [
      { id: "address", description: "địa chỉ", variants: address, cueProvided: true },
      { id: "phone", description: "số điện thoại", variants: phone, cueProvided: true },
    ],
    minTokens: 1,
    maxTokens: 30,
  });
  const verdict = (code: string, rubric: WritingRubric, address: string, phone: string) =>
    evaluateSimpleForm({ rules: languageRules(code), targetLanguage: "X", values: { address, phone }, fields, rubric }).verdict;

  test("ko: anything beside a listed value fails; the listed polite frame, spacing and separators do not matter", () => {
    const rubric = slots(["안산", "안산이에요", "안산입니다"], ["010-1234-5678"]);
    for (const [address, phone] of [["안산", "010-1234-5678"], ["안산이에요.", "01012345678"], [" 안산 입니다", "010 1234 5678"]] as const) {
      expect(verdict("ko", rubric, address, phone)).toBe("meets_rubric");
    }
    for (const [address, phone] of [["안산 아니에요 수원", "010-1234-5678"], ["안산 수원", "010-1234-5678"], ["안산에는", "010-1234-5678"], ["안산", "010-1234-5678-9"], ["안산", "3 010-1234-5678"]] as const) {
      expect(verdict("ko", rubric, address, phone)).toBe("does_not_meet_rubric");
    }
  });

  test("other languages keep finding the value inside the field (22 años, leer y nadar, Mr Tran)", () => {
    for (const code of ["fr", "en", "de", "es", "it", "ja", "zh", "vi"]) expect(languageRules(code).formFieldWhole).toBeUndefined();
    expect(verdict("es", slots(["leer", "nadar"], ["22"]), "leer, nadar y cocinar", "22 años")).toBe("meets_rubric");
  });
});

describe("P5k: a slot realized by meaning groups in one sentence", () => {
  const slot = (sentences: NonNullable<WritingRubric["requiredSlots"][number]["sentences"]>): WritingRubric => ({
    requiredSlots: [{ id: "s", description: "a point", variants: ["je déménage"], cueProvided: false, sentences }],
    minTokens: 2,
    maxTokens: 60,
  });
  const has = (text: string, r: WritingRubric) =>
    evaluateGuidedWriting({ rules: languageRules("fr"), targetLanguage: "French", text, rubric: r, promptText: "Écrivez à Camille", knownVocabulary: KNOWN }).matchedSlotIds.includes("s");
  const home = slot([{ all: [["acheté", "trouvé"], ["maison", "appartement"]], none: ["je cherche"] }]);

  test("every group in one sentence, in any order; the fixed variants still count", () => {
    expect(has("Une maison ! Oui, j'ai trouvé une maison à Paris.", home)).toBe(true);
    expect(has("La maison ? Nous avons acheté.", home)).toBe(false);
    expect(has("J'ai trouvé un chat.", home)).toBe(false);
    expect(has("Bonjour, je déménage.", home)).toBe(true);
  });

  test("a `none` run and a denied group refuse the sentence", () => {
    expect(has("J'ai trouvé un chat et je cherche une maison.", home)).toBe(false);
    expect(has("Je n'ai pas acheté la maison.", home)).toBe(false);
  });

  test("`negated` wants the denial itself; `last` looks at the end of the text only", () => {
    const absent = slot([{ all: [["pas"], ["venir"]], negated: true }]);
    expect(has("Je ne peux pas venir.", absent)).toBe(true);
    expect(has("Je peux venir.", absent)).toBe(false);
    const bye = slot([{ all: [["salut"]], last: true }]);
    expect(has("Bonjour Paul. J'habite à Paris. J'ai un chat. Salut ! Marie", bye)).toBe(true);
    expect(has("Salut Paul. J'habite à Paris. J'ai un chat. Merci ! Marie", bye)).toBe(false);
    expect(has("Salut Paul ! Merci", bye)).toBe(false);
  });
});
