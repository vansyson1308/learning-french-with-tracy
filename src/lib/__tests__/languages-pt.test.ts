/** Portuguese rules (P3d pt): number speller, spoken formats, Portugal's words, somebody else, labels. */
import { describe, expect, test } from "bun:test";

import { pt as rules, portuguesePortugalWords, portugueseNumber, spellPortugueseDigits } from "../languages/pt";
import { withoutOtherPeople } from "../languages/other-person";
import { gradeSpokenAttempt, normalizeSpoken } from "../speech/grader";

const accepts = (key: string, typed: string) => {
  const k = rules.normalizeLenient(key);
  const a = rules.normalizeLenient(typed);
  return a === k || rules.alignAnswerToKey!(a, k) === k;
};

describe("Portuguese number speller", () => {
  test("0–100 in Brazilian spelling, with e between tens and units", () => {
    const cases: [number, string][] = [
      [0, "zero"],
      [1, "um"],
      [3, "três"],
      [10, "dez"],
      [14, "quatorze"],
      [16, "dezesseis"],
      [17, "dezessete"],
      [19, "dezenove"],
      [20, "vinte"],
      [21, "vinte e um"],
      [35, "trinta e cinco"],
      [50, "cinquenta"],
      [66, "sessenta e seis"],
      [99, "noventa e nove"],
      [100, "cem"],
    ];
    for (const [n, word] of cases) expect(portugueseNumber(n)).toBe(word);
    expect(() => portugueseNumber(101)).toThrow(RangeError);
    expect(() => portugueseNumber(1.5)).toThrow(RangeError);
  });

  test("standalone digits are spelled; every other token is unchanged", () => {
    expect(spellPortugueseDigits("8")).toBe("oito");
    expect(spellPortugueseDigits("101")).toBe("101");
    expect(spellPortugueseDigits("oito")).toBe("oito");
  });
});

describe("Portuguese spoken number formats", () => {
  const same = (written: string, spoken: string) => expect([written, normalizeSpoken(written, rules)]).toEqual([written, normalizeSpoken(spoken, rules)]);

  test("clock times read as spoken; hours are feminine", () => {
    same("Às 8:00", "Às oito");
    same("Às 8:30", "Às oito e meia");
    same("Às 8h30", "Às oito e meia");
    same("Às 9:15", "Às nove e quinze");
    same("Às 2:30", "Às duas e meia");
    same("À 1:10", "À uma e dez");
    same("Às 21:00", "Às vinte e uma");
    same("São 22 horas.", "São vinte e duas horas.");
    same("São 2 horas.", "São duas horas.");
    same("É 1 hora.", "É uma hora.");
    same("das 9h às 18h", "das nove horas às dezoito horas");
  });

  test("amounts in reais read as spoken", () => {
    same("R$ 1", "um real");
    same("R$ 16", "dezesseis reais");
    same("R$ 5,50", "cinco reais e cinquenta");
    same("R$5,00", "cinco reais");
    same("Custa 3,20 reais", "Custa três reais e vinte");
  });

  test("Portugal's number words are the same numbers", () => {
    same("dezasseis", "dezesseis");
    same("dezassete", "dezessete");
    same("dezanove", "dezenove");
    same("catorze", "quatorze");
  });
});

describe("Portugal's words count for a typed answer (content/pt/VARIETY.md)", () => {
  test("the word and its own article", () => {
    expect(accepts("o ônibus", "o autocarro")).toBe(true);
    expect(accepts("Eu vou de trem.", "Eu vou de comboio")).toBe(true);
    expect(accepts("o banheiro", "a casa de banho")).toBe(true);
    expect(accepts("Onde fica o banheiro?", "Onde fica a casa de banho?")).toBe(true);
    expect(accepts("O leite está na geladeira.", "O leite está no frigorífico.")).toBe(true);
    expect(accepts("Estou no ponto de ônibus.", "Estou na paragem.")).toBe(true);
    expect(accepts("Vou ao banheiro.", "Vou à casa de banho.")).toBe(true);
    expect(accepts("o café da manhã", "o pequeno-almoço")).toBe(true);
    expect(accepts("o café da manhã", "o pequeno almoco")).toBe(true);
    expect(accepts("dois sorvetes", "dois gelados")).toBe(true);
    expect(accepts("o Vietnã", "o Vietname")).toBe(true);
    expect(accepts("dezesseis", "dezasseis")).toBe(true);
  });

  test("a wrong article stays wrong", () => {
    expect(accepts("o banheiro", "o casa de banho")).toBe(false);
    expect(accepts("a geladeira", "a frigorífico")).toBe(false);
    expect(accepts("o ônibus", "a autocarro")).toBe(false);
  });

  test("words that mean something else in Brazil count only for the Brazilian key", () => {
    expect(accepts("quero uma passagem", "quero um bilhete")).toBe(true);
    expect(accepts("quero uma passagem", "quero uma bilhete")).toBe(false);
    expect(accepts("o cardápio por favor", "a ementa por favor")).toBe(true);
    expect(accepts("o garçom", "o empregado de mesa")).toBe(true);
    expect(accepts("o aluguel", "a renda")).toBe(true);
    expect(accepts("o ingresso", "o bilhete")).toBe(false);
    expect(accepts("o dinheiro", "a renda")).toBe(false);
    expect(rules.alignWrittenToKey!("quero um bilhete", "uma passagem")).toBe("quero um bilhete");
  });

  test("only against a key that has the Brazilian word", () => {
    expect(accepts("gelado", "sorvete")).toBe(false);
    expect(accepts("a água gelada", "a água sorvete")).toBe(false);
    expect(accepts("o fato", "o terno")).toBe(false);
    expect(accepts("o carro", "o autocarro")).toBe(false);
    expect(accepts("o suco", "o consumo")).toBe(false);
  });

  test("free writing leaves gelado alone: the word is also ice-cold", () => {
    expect(rules.alignWrittenToKey!("quero um sumo", "quero um suco")).toBe("quero um suco");
    expect(rules.alignWrittenToKey!("quero cha gelado", "sorvete")).toBe("quero cha gelado");
  });

  test("every pair rewrites one word into a different one", () => {
    for (const [portugal, brazil] of portuguesePortugalWords()) {
      expect(portugal).not.toBe(brazil);
      expect(rules.normalizeLenient(portugal)).toBe(portugal);
      expect(rules.normalizeLenient(brazil)).toBe(brazil);
    }
  });

  test("dictation keeps the exact form", () => {
    expect(rules.normalizeStrict("O autocarro")).toBe("o autocarro");
  });
});

describe("what is said of somebody else", () => {
  test("does not answer a question about oneself", () => {
    expect(withoutOtherPeople("Meu irmão mora em Huế.", rules, ["Moro em Huế"])).not.toContain("Huế");
    expect(withoutOtherPeople("A minha amiga é médica e eu sou professora.", rules, ["sou professora"])).toContain("eu sou professora");
    expect(withoutOtherPeople("A minha amiga é médica e eu sou professora.", rules, ["sou professora"])).not.toContain("médica");
    expect(withoutOtherPeople("Meus pais moram em Hanói.", rules, ["Moro em Hanói"])).not.toContain("Hanói");
  });

  test("a person who only goes along stays in the sentence", () => {
    const text = "Moro com meu irmão em Hanói.";
    expect(withoutOtherPeople(text, rules, ["Moro em Hanói"])).toBe(text);
    expect(withoutOtherPeople("Tenho um irmão e uma irmã.", rules, ["irmãos"])).toBe("Tenho um irmão e uma irmã.");
  });

  test("a task about that person keeps its answer", () => {
    const text = "Minha mãe trabalha no hospital.";
    expect(withoutOtherPeople(text, rules, ["minha mãe"])).toBe(text);
  });

  test("the speech grader uses it", () => {
    const spec = { acceptedVariants: ["Moro em Hanói."], requiredConcepts: [["Hanói"]] };
    expect(gradeSpokenAttempt({ finalTranscript: "meu irmão mora em Hanói", alternatives: [] }, spec, rules).correct).toBe(false);
    expect(gradeSpokenAttempt({ finalTranscript: "eu moro em Hanói", alternatives: [] }, spec, rules).correct).toBe(true);
  });
});

describe("Portuguese articles, yes and no, labels", () => {
  test("the article split handles the four definite articles", () => {
    expect(rules.splitArticle("o livro")).toEqual({ article: "o", bare: "livro" });
    expect(rules.splitArticle("as casas")).toEqual({ article: "as", bare: "casas" });
    expect(rules.splitArticle("os óculos")).toEqual({ article: "os", bare: "óculos" });
    expect(rules.splitArticle("obrigado")).toEqual({ bare: "obrigado" });
  });

  test("an answer that opens with não is not a yes", () => {
    const spec = { acceptedVariants: ["Sim.", "Sim, quero."], requiredConcepts: [["quero", "sim"]] };
    expect(gradeSpokenAttempt({ finalTranscript: "não quero", alternatives: [] }, spec, rules).correct).toBe(false);
    expect(gradeSpokenAttempt({ finalTranscript: "sim quero", alternatives: [] }, spec, rules).correct).toBe(true);
  });

  test("grammar labels name the persons Brazilians use", () => {
    expect(rules.grammarLabels?.persons["pre:1s"]).toBe("eu");
    expect(rules.grammarLabels?.persons["pre:3s"]).toBe("você, ele, ela");
    expect(rules.grammarLabels?.persons["pre:3p"]).toBe("vocês, eles, elas");
    expect(rules.grammarLabels?.presentTense).toBe("presente");
    expect(rules.grammarLabels?.articleGenders).toEqual({ o: "masculine", os: "masculine", um: "masculine", a: "feminine", as: "feminine", uma: "feminine" });
  });
});
