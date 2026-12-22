/**
 * P5c: the plural forms of a German noun from the notation of content/de/lexicon/noun-plurals.json: "-e", "¨" (umlaut),
 * "¨-er", "-" (unchanged), "—" (none), or the whole word when it is irregular. The dative takes -n unless the plural
 * ends in -n or -s.
 */
const UMLAUT: Record<string, string> = { a: "ä", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü" };

export function germanPluralForms(singular: string, note: string): string[] {
  if (note === "—") return [];
  let plural = note;
  if (!/^\p{Lu}/u.test(note)) {
    let stem = singular;
    if (note.startsWith("¨")) {
      // The last a, o, u or au of the stem: Apfel → Äpfel, Haus → Häuser, Bahnhof → Bahnhöfe.
      const at = [...stem.matchAll(/au|[aou]/gi)].pop()?.index;
      if (at === undefined) return [];
      stem = stem.slice(0, at) + UMLAUT[stem[at]!]! + stem.slice(at + 1);
    }
    plural = stem + note.replace(/^¨?-?/, "");
  }
  return /[ns]$/.test(plural) ? [plural] : [plural, `${plural}n`];
}

const SEPARABLE = /^(ab|an|auf|aus|ein|mit|vor|zu|zurück|nach|weg|los)(?=.{4,}$)/;
const INSEPARABLE = /^(über|unter|be|ver|er|ent|zer)(?=.{4,}$)/;

/**
 * P5c: forms of a verb the kaikki dump has no table for: a prefixed verb takes those of its base (abfahren: abfährt,
 * abgefahren), any other is a weak verb and takes the regular endings (schicken: schickt, schickte, geschickt).
 */
export function germanVerbForms(lemma: string, rowsOf: (lemma: string) => { mot: string }[]): string[] {
  const prefix = (SEPARABLE.exec(lemma) ?? INSEPARABLE.exec(lemma))?.[1];
  if (prefix !== undefined) {
    const base = lemma.slice(prefix.length);
    const stated = rowsOf(base).map((r) => r.mot).filter((m) => !/\s/.test(m));
    const forms = stated.length >= 4 ? stated : germanVerbForms(base, rowsOf);
    // An inseparable prefix takes the place of ge-: überwiesen, vermietet.
    return SEPARABLE.test(lemma) ? [...forms.map((f) => prefix + f), `${prefix}zu${base}`] : forms.map((f) => prefix + f.replace(/^ge(?=.*(?:t|en)$)/, ""));
  }
  const stem = lemma.replace(/e?n$/, "");
  const e = /(?:[td]|[^lrh][mn])$/.test(stem) ? "e" : "";
  const present = [`${stem}e`, `${stem}${e}${/[sßxz]$/.test(stem) ? "t" : "st"}`, `${stem}${e}t`];
  const past = ["te", "test", "ten", "tet"].map((x) => stem + e + x);
  return [...present, ...past, `${/ier$/.test(stem) || INSEPARABLE.test(lemma) ? "" : "ge"}${stem}${e}t`, `${lemma}d`];
}
