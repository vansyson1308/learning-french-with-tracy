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

describe("Portuguese figures in a typed sentence", () => {
  test("a figure counts for the number word of the key, in its gender", () => {
    expect(accepts("Eu comi uma maçã.", "Eu comi 1 maçã")).toBe(true);
    expect(accepts("A casa tem um quarto.", "A casa tem 1 quarto")).toBe(true);
    expect(accepts("Quero duas passagens.", "Quero 2 passagens")).toBe(true);
    expect(accepts("Eu só tenho dez reais.", "Eu só tenho R$ 10")).toBe(true);
    expect(accepts("Tenho vinte e um anos.", "Tenho 21 anos")).toBe(true);
    expect(accepts("O chefe chega às nove horas.", "O chefe chega às 9h")).toBe(true);
    expect(accepts("O almoço custa trinta reais.", "O almoço custa 30 reais")).toBe(true);
  });

  test("another figure does not, and a key that is only a number asks for the word", () => {
    expect(accepts("Eu comi uma maçã.", "Eu comi 2 maçãs")).toBe(false);
    expect(accepts("Tenho vinte e um anos.", "Tenho 22 anos")).toBe(false);
    expect(accepts("quarenta e oito", "48")).toBe(false);
    expect(accepts("uma", "1")).toBe(false);
  });

  test("a transcript's kg is quilo", () => {
    expect(normalizeSpoken("1 kg de tomate", rules)).toBe("um quilo de tomate");
    expect(normalizeSpoken("meio kg de carne", rules)).toBe("meio quilo de carne");
    expect(normalizeSpoken("2 kg de arroz", rules)).toBe("dois quilos de arroz");
  });
});

describe("Portuguese negation in a transcript without commas", () => {
  const said = (text: string, slots: string[][], refused: string[] = []) =>
    gradeSpokenAttempt({ finalTranscript: text, alternatives: [] }, { acceptedVariants: ["Sou eu."], requiredConcepts: slots, refusedConcepts: refused }, rules).correct;

  test("a second verb, eu, só, a question word or por favor opens a new clause", () => {
    expect(said("não é sexta é quinta-feira", [["quinta", "quinta feira"]])).toBe(true);
    expect(said("não entendi pode repetir", [["pode repetir"]])).toBe(true);
    expect(said("não sou brasileiro sou do Vietnã", [["sou"], ["do Vietnã"]])).toBe(true);
    expect(said("não eu trabalho num hospital", [["trabalho"], ["hospital"]])).toBe(true);
    expect(said("não trabalho em casa trabalho num restaurante", [["trabalho"], ["restaurante"]])).toBe(true);
    expect(said("não falo muito só um pouco", [["um pouco"]])).toBe(true);
    expect(said("não conheço a cidade onde fica a farmácia", [["onde"], ["farmácia"]])).toBe(true);
    expect(said("não é longe então obrigado", [["obrigado"]])).toBe(true);
  });

  test("the verb right after não, its pronoun and what follows it stay negated", () => {
    expect(said("não é quinta-feira", [["quinta", "quinta feira"]])).toBe(false);
    expect(said("não tenho três irmãos", [["três irmãos"]])).toBe(false);
    expect(said("eu não me chamo Lan", [["chamo"], ["Lan"]])).toBe(false);
    expect(said("não quero ir ao trabalho", [["trabalho"]])).toBe(false);
    expect(said("não acho que é bonito", [["bonito"]])).toBe(false);
    expect(said("não só ida", [["só ida"]])).toBe(false);
    expect(said("não obrigado", [["obrigado"]])).toBe(false);
  });
});

describe("Portuguese short forms of speech (audit of 2026-12)", () => {
  const same = (short: string, full: string) => {
    expect([short, normalizeSpoken(short, rules)]).toEqual([short, normalizeSpoken(full, rules)]);
    expect([short, accepts(full, short)]).toEqual([short, true]);
  };

  test("tô, tá, tamos, pra, pro, num and cê are the words they stand for, with or without the accent", () => {
    same("Tô com vinte e cinco anos", "Estou com vinte e cinco anos");
    same("to com fome", "estou com fome");
    same("O chuveiro tá quebrado", "O chuveiro está quebrado");
    same("ta bom", "está bom");
    same("Tamos em casa", "Estamos em casa");
    same("Eles tão comendo", "Eles estão comendo");
    same("Vou pro trabalho", "Vou para o trabalho");
    same("É pra você", "É para você");
    same("Moro numa casa", "Moro em uma casa");
    same("Um copo d'água", "Um copo de água");
    same("Cê fala bem", "Você fala bem");
  });

  test("tão is so, except before a gerund or a place", () => {
    expect(accepts("Ela é estão bonita", "Ela é tão bonita")).toBe(false);
    expect(normalizeSpoken("é tão bonita", rules)).toBe("é tão bonita");
    expect(accepts("Os livros estão na mesa", "Os livros tão na mesa")).toBe(true);
  });

  test("dictation and conjugation keep what was said", () => {
    expect(rules.normalizeStrict("tá bom")).toBe("tá bom");
  });
});

describe("where por favor stands in a typed request", () => {
  test("first or last is one request, and it is still a part of the answer", () => {
    expect(accepts("Um café, por favor.", "Por favor, um café")).toBe(true);
    expect(accepts("Por favor, feche a conta.", "Feche a conta, por favor")).toBe(true);
    expect(accepts("Um café, por favor.", "Um café")).toBe(false);
    expect(accepts("Um café, por favor.", "Por favor, um chá")).toBe(false);
    expect(accepts("Um café, por favor.", "Por favor um café por favor")).toBe(false);
  });
  test("a price with its centavos written as zeros", () => {
    expect(accepts("O almoço custa trinta reais.", "O almoço custa R$ 30,00")).toBe(true);
    expect(accepts("O almoço custa trinta reais.", "O almoço custa R$ 30,50")).toBe(false);
    expect(accepts("O almoço custa trinta reais.", "O almoço custa R$ 3,00")).toBe(false);
  });
});

describe("Portuguese clock times in a typed sentence", () => {
  test("10:00, 10h00, 10h and 10 horas are one time", () => {
    for (const time of ["10:00", "10h00", "10h", "10 h", "10 horas"]) expect([time, accepts("O banco abre às dez horas.", `O banco abre às ${time}`)]).toEqual([time, true]);
    for (const time of ["10:00", "10h"]) expect([time, accepts("O banco abre às dez.", `O banco abre às ${time}`)]).toEqual([time, true]);
    expect(accepts("O museu fecha às cinco e meia.", "O museu fecha às 5:30")).toBe(true);
    expect(accepts("Às nove e quinze.", "Às 9h15")).toBe(true);
    expect(accepts("Às duas horas.", "Às 2:00")).toBe(true);
  });

  test("another time is another time", () => {
    expect(accepts("O banco abre às dez.", "O banco abre às 10:30")).toBe(false);
    expect(accepts("O banco abre às dez.", "O banco abre às 1:00")).toBe(false);
    expect(accepts("O museu fecha às cinco e meia.", "O museu fecha às 5:00")).toBe(false);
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
