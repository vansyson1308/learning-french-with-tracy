"""Portuguese text tools of the pt-vi generators: which lexemes a sentence holds (Index) and which other sentences say the
same as a key (variants), so that a learner who answers naturally is not marked wrong.

variants(vi, pt) returns whole sentences. The rules (each one meaning-preserving for the Vietnamese prompt):
 - the subject pronoun eu / nós may be left out or said, você may be left out of a question, nós ⇄ a gente;
 - tu with its verb form for você (Portugal, parts of Brazil), teu / tua for seu / sua;
 - em um ⇄ num, de um ⇄ dum; meu pai ⇄ o meu pai (do meu, na minha …); Ana ⇄ a Ana (da Ana);
 - para o ⇄ pro, para a ⇄ pra, vou ao ⇄ vou para o; estou ⇄ tô; estou comendo ⇄ estou a comer;
 - me chamo ⇄ chamo-me ⇄ meu nome é; obrigado ⇄ obrigada and cansado ⇄ cansada when the Vietnamese does not say who speaks;
 - beber ⇄ tomar for uống; come ⇄ está comendo; fica ⇄ está ⇄ é for where a place is; às nove ⇄ às nove horas; dez ⇄ 10
   beside other words; tem ⇄ há; um X e um Y ⇄ um Y e um X; vou de táxi first or last; the place first or last;
 - quero X ⇄ queria X ⇄ X, por favor for cho tôi / tôi muốn; cachorro ⇄ cão, bicicleta ⇄ bike; eles ⇄ elas for họ;
 - este ⇄ esse; por favor and a time phrase first or last; onde você mora ⇄ você mora onde; the ways to ask where and how much.
The words of Portugal (autocarro …) are the engine's work (src/lib/languages/pt.ts alignAnswerToKey), not this file's.
Tested through the app's graders by scripts/__tests__/pt-answers.test.ts on content/pt/_drafts/review/answers/*.jsonl."""
import json, os, re, unicodedata

CAP = 160
FEM = {"o": "a", "os": "as"}


def load(root):
    staged = f"{root}/content/pt/_drafts/staged/content/pt"
    base = staged if os.path.exists(f"{staged}/lexicon/lexemes.json") else f"{root}/content/pt"
    lex = json.load(open(f"{base}/lexicon/lexemes.json", encoding="utf-8"))["lexemes"]
    plurals = json.load(open(f"{base}/lexicon/noun-plurals.json", encoding="utf-8"))["plurals"]
    morph = {v["lemma"]: v["rows"] for v in json.load(open(f"{root}/content/pt/lexicon/derived/morphology.json", encoding="utf-8"))["verbs"]}
    return lex, plurals, morph


def fold(s):
    """normalizeLenientLatin (src/lib/languages/base.ts): case, accents and punctuation do not count."""
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if not unicodedata.combining(c)).replace("đ", "d")
    return re.sub(r"\s+", " ", re.sub(r"[.,!?¿¡;:\"'«»“”…]", "", s)).strip()


def words(s):
    return re.findall(r"[^\W\d_]+(?:-[^\W\d_]+)*|\d+", s)


def adjective_forms(w):
    special = {"bom": ["bom", "boa", "bons", "boas"], "mau": ["mau", "má", "maus", "más"], "ruim": ["ruim", "ruins"], "jovem": ["jovem", "jovens"],
               "simples": ["simples"], "comum": ["comum", "comuns"], "alemão": ["alemão", "alemã", "alemães", "alemãs"], "marrom": ["marrom", "marrons"],
               "europeu": ["europeu", "europeia", "europeus", "europeias"], "inglês": ["inglês", "inglesa", "ingleses", "inglesas"]}
    if w in special:
        return special[w]
    if w.endswith("ês"):
        b = w[:-2] + "es"
        return [w, b + "a", b + "es", b + "as"]
    if w.endswith("ão"):
        return [w, w[:-2] + "ã", w[:-2] + "ões", w[:-2] + "ãs"]
    if w.endswith("o"):
        return [w, w[:-1] + "a", w + "s", w[:-1] + "as"]
    if w.endswith("or"):
        return [w, w + "a", w + "es", w + "as"]
    if w.endswith("vel"):
        return [w, w[:-2] + "eis"]
    if w.endswith("il"):
        return [w, w[:-2] + ("eis" if w in ("fácil", "difícil", "útil") else "is")]
    if w.endswith("l"):
        return [w, w[:-1] + "is"]
    if w[-1] in "rz":
        return [w, w + "es"]
    if w.endswith("m"):
        return [w, w[:-1] + "ns"]
    return [w, w + "s"]


DETERMINER = set("o a os as um uma uns umas meu minha seu sua nosso nossa meus minhas seus suas este esta esse essa aquele aquela do da dos das no na nos nas ao à aos às num numa "
                 "pelo pela muito muita outro outra todo toda de com sem dele dela bom boa primeiro primeira cada nenhum nenhuma algum alguma".split())
# A form of two lexemes that is nearly always the first one in A1 text.
PREFER = {"a": "a", "o": "o", "os": "os", "as": "as", "um": "um", "uma": "uma", "para": "para", "que": "que", "se": "se", "de": "de", "do": "do", "da": "da", "dos": "dos", "das": "das",
          "no": "no", "na": "na", "nas": "nas", "nos": "nos-preposition", "nós": "nos", "à": "a-preposition", "casa": "casa", "meu": "meu", "minha": "minha", "ela": "ela", "ele": "ele", "e": "e", "ou": "ou",
          "sala": "sala", "conta": "conta", "conto": "contar", "porta": "porta", "mesa": "mesa", "ano": "ano", "era": "ser", "vão": "ir", "vai": "ir", "vou": "ir", "são": "ser", "sou": "ser", "é": "ser", "me": "me", "te": "te",
          "segundo": "segundo", "sexta": "sexta-feira", "segunda": "segunda-feira", "terça": "terca-feira", "quarta": "quarta-feira", "quinta": "quinta-feira", "fala": "falar", "nada": "nada", "vamos": "vamos",
          "desculpe": "desculpe", "entre": "entre", "sobre": "sobre", "gente": "a-gente", "sinto": "sentir", "passagem": "passagem", "senhores": "senhor", "bem": "bem", "bens": None}


class Index:
    def __init__(self, lex, plurals, morph):
        self.lex = {l["id"][5:]: l for l in lex}
        self.forms, self.runs = {}, {}
        self.first, self.second, self.third, self.plural1, self.inf_of_ger, self.third_of_1p = set(), {}, set(), set(), {}, {}
        for l in lex:
            sid, pos, look = l["id"][5:], l["partOfSpeech"], l["lookupForm"].lower()
            if " " in look:
                self.runs[tuple(words(look))] = sid
                if pos == "noun" and plurals.get(l["id"], "—") != "—":
                    self.runs[tuple(words(plurals[l["id"]].split(" ", 1)[1].lower()))] = sid
                continue
            fs = {look}
            if pos == "noun" and plurals.get(l["id"], "—") != "—":
                fs.add(plurals[l["id"]].split(" ", 1)[1].lower())
            if pos == "adjective" or look in ("primeiro", "segundo", "terceiro", "muito", "pouco", "todo", "outro", "nenhum", "algum", "tanto", "mesmo", "seu", "sua", "meu", "minha", "nosso", "nossa"):
                fs |= set(adjective_forms(look)) | ({look + "s"} if look in ("seu", "sua", "meu", "minha") else set())
            if look in ("este", "esta", "esse", "essa", "aquele", "aquela", "cada", "qual", "quanto", "dele", "dela", "nossa", "outra"):
                fs |= {look + "s"} if look != "qual" else {"quais"}
                fs |= {c + look[1:] + s for c in ("n", "d") for s in ("", "s")} if look[0] == "e" else set()
                fs |= {c + look for c in ("n", "d")} if look[:2] == "aq" else set()
            if look == "nenhum":
                fs |= {"nenhuma"}
            if look in ("algum",):
                fs |= {"alguns"}
            if pos == "verb":
                fs |= {r["mot"].lower() for r in morph.get(look, []) if " " not in r["mot"] and "par:pas" not in r["infoVer"]}
            for f in fs:
                self.forms.setdefault(f, set()).add(sid)
        for lemma, rows in morph.items():
            cell = {}
            for r in rows:
                cell.setdefault(r["infoVer"], []).append(r["mot"].lower())
            self.first |= set(cell.get("ind:pre:1,sg", []) + cell.get("ind:pas:1,sg", [])[:1])
            self.plural1 |= set(cell.get("ind:pre:1,pl", []))
            for a, b in (("ind:pre:3,sg", "ind:pre:2,sg"), ("ind:pas:3,sg", "ind:pas:2,sg")):
                if cell.get(a) and cell.get(b) and lemma in self._known(lex):
                    self.second.setdefault(cell[a][0], cell[b][0])
            if cell.get("ind:pre:1,pl") and cell.get("ind:pre:3,sg"):
                self.third_of_1p.setdefault(cell["ind:pre:1,pl"][0], cell["ind:pre:3,sg"][0])
            if cell.get("ger"):
                self.inf_of_ger[cell["ger"][0]] = lemma
        self.first -= {"canto", "banho", "carro"}
        # Forms that are also another person's or a noun, where the rule would misfire at the start of a sentence.
        self.second.update({"é": "és", "tem": "tens", "vai": "vais", "quer": "queres", "está": "estás", "pode": "podes", "faz": "fazes", "foi": "foste"})

    def _known(self, lex):
        if not hasattr(self, "_verbs"):
            self._verbs = {l["lookupForm"] for l in lex if l["partOfSpeech"] == "verb"}
        return self._verbs

    def ids(self, text):
        """The lexemes a Portuguese text surely holds: longest run first; a form of several lexemes counts only when its
        neighbour decides (after a determiner it is a noun, elsewhere a verb)."""
        toks, out, i = [w.lower() for w in words(text)], set(), 0
        while i < len(toks):
            n = next((n for n in range(6, 1, -1) if tuple(toks[i:i + n]) in self.runs), 0)
            if n:
                out.add(self.runs[tuple(toks[i:i + n])])
            # The words inside a run are met too.
            for t in [toks[i]]:
                got = self.forms.get(t, set())
                if t in PREFER and (PREFER[t] is None or PREFER[t] in got):
                    got = {PREFER[t]} if PREFER[t] else set()
                if len(got) > 1:
                    after_det = i > 0 and toks[i - 1] in DETERMINER
                    kinds = {s: self.lex[s]["partOfSpeech"] for s in got}
                    got = {s for s in got if (kinds[s] == "verb") != after_det} or got
                if len(got) == 1:
                    out |= got
            i += 1
        return out


POSS = {"meu": "o", "minha": "a", "meus": "os", "minhas": "as", "seu": "o", "sua": "a", "seus": "os", "suas": "as", "nosso": "o", "nossa": "a", "nossos": "os", "nossas": "as", "teu": "o", "tua": "a"}
JOIN = {("de", "o"): "do", ("de", "a"): "da", ("de", "os"): "dos", ("de", "as"): "das", ("em", "o"): "no", ("em", "a"): "na", ("em", "os"): "nos", ("em", "as"): "nas", ("a", "o"): "ao", ("a", "a"): "à", ("a", "os"): "aos", ("a", "as"): "às", ("por", "o"): "pelo", ("por", "a"): "pela"}
SPLIT = {v: k for k, v in JOIN.items()}
NAMES = {"ana": "a", "lan": "a", "carla": "a", "maria": "a", "julia": "a", "júlia": "a", "hoa": "a", "mai": "a", "linh": "a", "paulo": "o", "bruno": "o", "pedro": "o", "minh": "o", "nam": "o", "marcos": "o", "rita": "a", "davi": "o", "tiago": "o", "beatriz": "a"}
DEICTIC = {}
for _a, _b in (("est", "ess"), ("dest", "dess"), ("nest", "ness")):
    for _e in ("e", "a", "es", "as"):
        DEICTIC[_a + _e], DEICTIC[_b + _e] = _b + _e, _a + _e
DEICTIC.update({"isto": "isso", "isso": "isto", "disto": "disso", "disso": "disto"})
TIME = [t.split() for t in ("hoje|amanhã|ontem|agora|sempre|de manhã|à tarde|à noite|de noite|todos os dias|às vezes|hoje à noite|amanhã de manhã|amanhã à noite|amanhã à tarde|ao meio-dia|no sábado|no domingo|na segunda|na terça|na quarta|na quinta|na sexta|na segunda-feira|na terça-feira|na quarta-feira|na quinta-feira|na sexta-feira|no fim de semana|em janeiro|em julho|em maio|em dezembro").split("|")]
HOUR = "uma duas três quatro cinco seis sete oito nove dez onze".split()
PEOPLE = {"professor": "professora", "médico": "médica", "aluno": "aluna", "enfermeiro": "enfermeira", "amigo": "amiga", "amigos": "amigas", "cozinheiro": "cozinheira", "vendedor": "vendedora", "advogado": "advogada", "brasileiro": "brasileira", "vizinho": "vizinha", "engenheiro": "engenheira"}
SELF_ADJ = "cansado atrasado ocupado casado solteiro doente pronto perdido preocupado nervoso calmo nascido alto baixo magro gordo simpático atrasados cansados prontos sozinho novo velho obrigado".split()
GOING = {"vou", "vai", "vamos", "vão", "ir", "fui", "foi", "volto", "volta", "voltamos", "viajo", "viajar", "voltar", "chego"}


def _cap(toks):
    s = " ".join(toks)
    return s[:1].upper() + s[1:]


NUMBER = {w: i for i, w in enumerate("zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove vinte".split())} | {
    "trinta": 30, "quarenta": 40, "cinquenta": 50, "sessenta": 60, "setenta": 70, "oitenta": 80, "noventa": 90, "cem": 100, "mil": 1000, "duas": 2, "uma": 1}
VEHICLE = {"táxi", "bicicleta", "bike", "ônibus", "metrô", "trem", "carro", "moto", "barco", "avião"}
PLACES = {"hotel", "escola", "padaria", "banheiro", "museu", "teatro", "estação", "aeroporto", "farmácia", "banco", "saída", "entrada", "casa", "loja", "restaurante", "parque", "supermercado", "hospital", "trabalho", "praia", "festa"}
IN = {"no", "na", "nos", "nas", "num", "numa", "neste", "nesta", "nesse", "nessa", "em"}
# Two words for one thing, of one gender, that a Brazilian may use for each other.
SAME = {"cachorro": ["cão"], "cão": ["cachorro"], "bicicleta": ["bike"], "camiseta": ["t-shirt"], "avó": ["vó"], "avô": ["vô"], "devagar": ["lentamente"]}
DRINK = {"bebo": "tomo", "bebe": "toma", "bebem": "tomam", "bebemos": "tomamos", "beber": "tomar"}
DRINK |= {b: a for a, b in DRINK.items()}
# Verbs of an activity: the Vietnamese present without đang is either the simple present or estar + gerund.
DOING = {}
for _inf, _stem in (("comer", "com"), ("beber", "beb"), ("ler", "l"), ("escrever", "escrev"), ("correr", "corr")):
    DOING |= {{"ler": "leio"}.get(_inf, _stem + "o"): ("estou", _stem + "endo"), {"ler": "lê"}.get(_inf, _stem + "e"): ("está", _stem + "endo"), {"ler": "leem"}.get(_inf, _stem + "em"): ("estão", _stem + "endo")}
for _stem in ("trabalh", "estud", "cozinh", "cant", "tom"):
    DOING |= {_stem + "o": ("estou", _stem + "ando"), _stem + "a": ("está", _stem + "ando"), _stem + "am": ("estão", _stem + "ando")}


def _more(vi, t, ix):
    """The rules the answer list of 2026-12 asked for (review/answers/typed.jsonl): natural answers the first set refused."""
    low, n, v, out = [x.lower() for x in t], len(t), vi.lower(), []
    question = vi.rstrip().endswith("?")
    add = lambda *parts: out.append([x for p in parts for x in p])
    noun = lambda w: w in ix.forms and any(ix.lex[s]["partOfSpeech"] == "noun" for s in ix.forms[w])
    ordered = any(m in v for m in ("cho tôi", "giúp tôi", "tôi muốn"))
    for i, w in enumerate(low):
        nxt, prev = low[i + 1] if i + 1 < n else None, low[i - 1] if i else None
        if w == "de" and nxt == "água" and prev in ("copo", "garrafa"):
            add(t[:i], ["d'água"], t[i + 2:])
        for x in SAME.get(w, ()):
            add(t[:i], [x], t[i + 1:])
        if w in DRINK and "uống" in v and nxt:
            add(t[:i], [DRINK[w]], t[i + 1:])
        if w in DOING and nxt and prev != "não" and not question and "todo" not in low and "todos" not in low and "sempre" not in low and "por" not in low and not noun(w) | (prev in ("o", "a", "um", "uma")) and "nunca" not in low:
            add(t[:i], list(DOING[w]), t[i + 1:])
        # o hotel fica no centro ⇄ está, é; a chave está na bolsa ⇄ fica
        if not question and w in ("fica", "ficam") and nxt and (nxt in IN or nxt in ("perto", "longe", "ao", "à")):
            for x in ("está", "é") if w == "fica" else ("estão", "são"):
                if x in ("está", "estão") or PLACES & set(low[:i]):  # a festa é no parque, but never "a chave é na bolsa"
                    add(t[:i], [x], t[i + 1:])
        if not question and w in ("está", "estão") and nxt in IN and low[0] in ("o", "a", "os", "as"):
            add(t[:i], ["fica" if w == "está" else "ficam"], t[i + 1:])
        # numbers in figures, beside other words
        if w in NUMBER and w not in ("um", "uma", "zero") and n > 2 and prev != "e" and not (i + 2 < n and nxt == "e" and low[i + 2] in NUMBER):
            add(t[:i], [str(NUMBER[w])], t[i + 1:])
        if w in NUMBER and 20 <= NUMBER[w] < 100 and nxt == "e" and i + 2 < n and NUMBER.get(low[i + 2], 99) < 10 and n > 4:
            add(t[:i], [str(NUMBER[w] + NUMBER[low[i + 2]])], t[i + 3:])
        # às nove ⇄ às nove horas, são duas ⇄ são duas horas
        if w in HOUR and prev in ("às", "são", "quase"):
            if nxt is None or nxt not in ("horas", "e", "da", "em") and prev == "às":
                add(t[:i + 1], ["horas"], t[i + 1:])
            if nxt == "horas" and (i + 2 == n or low[i + 2] not in ("e",)):
                add(t[:i + 1], t[i + 2:])
        # um cachorro e um gato ⇄ um gato e um cachorro
        if w == "e" and i >= 2 and i + 2 < n and low[i - 2] in DETERMINER and noun(low[i - 1]) and low[i + 1] in DETERMINER and noun(low[i + 2]) and (i + 3 == n or i == 2):
            add(t[:i - 2], t[i + 1:i + 3], ["e"], t[i - 2:i], t[i + 3:])
        if w == "e" and i >= 2 and i + 2 == n and noun(low[i - 1]) and noun(low[i + 1]) and low[i - 2] not in DETERMINER:
            add(t[:i - 1], [t[i + 1]], ["e"], [t[i - 1]])
        # vou ao aeroporto de táxi ⇄ vou de táxi ao aeroporto; vou de táxi ⇄ ando de táxi
        if w == "de" and nxt in VEHICLE and i:
            start = next((j for j in range(i) if low[j] in ("vou", "vai", "vamos", "vão")), None)
            if start is not None:
                if i > start + 1 and i + 2 == n:
                    add(t[:start + 1], t[i:i + 2], t[start + 1:i])
                elif i == start + 1 and i + 2 < n:
                    add(t[:i], t[i + 2:], t[i:i + 2])
                elif n == i + 2 and low[start] in ("vou", "vai"):
                    add(t[:start], ["ando" if low[start] == "vou" else "anda"], t[i:])
        if w == "desculpe" and nxt != "me" and prev != "me":
            add(t[:i], ["me", w], t[i + 1:])
        if w in ("desculpe", "desculpa"):
            add(t[:i], ["desculpa" if w == "desculpe" else "desculpe"], t[i + 1:])
        if w == "eles" and i == 0 and "họ" in v and not any(x in ADJ and re.search(r"os?$", x) for x in low[1:]):
            add(["elas"], t[1:])
            add(t[1:])
    # a place at the end or first: tem um banco nesta rua ⇄ nesta rua tem um banco; o hotel fica no centro ⇄ no centro fica o hotel
    k = next((j for j in range(max(1, n - 3), n) if low[j] in IN and (low[j] != "em" or low[j:] == ["em", "casa"])), None)
    if k is not None and not question and low[0] not in IN | {"porque", "e", "mas", "acho", "não"} and k > 1 and low[1:2] != ["de"]:
        verb = low[k - 1]
        if verb in ("fica", "ficam") and low[0] in DETERMINER:
            add(t[k:], [t[k - 1]], t[:k - 1])
        elif verb not in ("fica", "ficam", "está", "estão", "estou", "tá", "tão", "tô", "estamos", "é", "são", "mora", "moram", "moro", "vive", "vivo", "vivem", "chego", "chega", "vou", "vai", "não", "e", "entrar"):
            add(t[k:], t[:k])
    if low[-1] == "aqui" and n > 2 and not question and low[0] in DETERMINER:
        add(t[-1:], t[:-1])
        add(t[-1:], t[-2:-1], t[:-2])
    if n > 4 and low[-3] in ("depois", "antes") and low[-2] in ("do", "da") and not question:
        add(t[-3:], t[:-3])
    if low[-1] == "aqui" and n > 2 and low[0] in ("escreva", "preencha", "assine", "coloque", "falta", "tem", "há"):
        add(t[:1], t[-1:], t[1:-1])
    if low[0] == "tem" and n > 1 and "você" not in v and low[1] not in ("você", "ele", "ela", "certeza"):
        add(["há"], t[1:])
    if question and low[:1] == ["onde"] and n > 2 and low[1] in ("fica", "é", "está"):
        add(t[2:], t[1:2], t[:1])
    if ordered:
        if low[-2:] == ["por", "favor"] and n > 3 and low[0] in ("um", "uma", "o", "a", "dois", "duas", "água"):
            for x in (["quero"], ["queria"], ["eu", "quero"], ["eu", "queria"]):
                add(x, t)
        if low[-2:] == ["por", "favor"] and n > 3 and not any(m in v for m in ("xin", "làm ơn", "ạ")):
            add(t[:-2])
        if low[0] == "quero" and n > 2 and low[1] in ("um", "uma", "o", "a", "dois", "duas") and low[-1] != "favor":
            add(t[1:], ["por", "favor"])
    return out


def _step(vi, t, ix):
    """Every sentence one rule away from the token list t (tokens keep their case)."""
    low = [x.lower() for x in t]
    out = []
    n = len(t)
    v = vi.lower()
    question = vi.rstrip().endswith("?")
    who = any(m in v for m in ("(nam", "(nữ", "nữ nói", "nam nói", "là nữ", "là nam"))
    add = lambda *parts: out.append([x for p in parts for x in p])
    # leading words that may stand before the subject
    s = 0
    while s < n and low[s] in ("sim", "não", "oi", "desculpe", "obrigado", "obrigada", "hoje", "amanhã", "ontem", "agora", "então", "e", "mas", "porque", "quando") and not (low[s] == "não" and s + 1 < n and low[s + 1] in ix.first | ix.plural1 | {"me"}):
        s += 1
    verb_at = lambda i: next((j for j in range(i, min(i + 4, n)) if low[j] not in ("não", "me", "nos", "se", "também", "sempre", "só", "já", "nunca")), None)
    # eu / nós / a gente / você
    for i in {s, 0}:
        if i >= n:
            continue
        j = verb_at(i)
        if low[i] == "eu" and (k := verb_at(i + 1)) is not None and low[k] in ix.first:
            add(t[:i], t[i + 1:])
        elif low[i] == "nós" and (k := verb_at(i + 1)) is not None and low[k] in ix.plural1 | {"vamos"}:
            add(t[:i], t[i + 1:])
        elif j is not None and low[j] in ix.first and low[i] != "eu" and low[j] not in ("canto",):
            add(t[:i], ["eu"], t[i:])
        elif j is not None and low[j] in ix.plural1 and low[i] != "nós" and "chúng" in v:
            add(t[:i], ["nós"], t[i:])
    for i, w in enumerate(low):
        nxt = low[i + 1] if i + 1 < n else None
        prev = low[i - 1] if i else None
        if w == "nós" and (k := verb_at(i + 1)) is not None and low[k] in ix.third_of_1p:
            add(t[:i], ["a", "gente"], t[i + 1:k], [ix.third_of_1p[low[k]]], t[k + 1:])
        if w == "você":
            if question and prev != "e" and prev not in ("com", "de", "para") and nxt:
                add(t[:i], t[i + 1:])
            k = verb_at(i + 1) if nxt else None
            if k is not None and low[k] in ix.second:
                mid = ["te" if x.lower() == "se" else x for x in t[i + 1:k]]
                rest = [{"seu": "teu", "sua": "tua", "seus": "teus", "suas": "tuas"}.get(x.lower(), x) for x in t[k + 1:]]
                add(t[:i], ["tu"], mid, [ix.second[low[k]]], rest)
            elif prev == "e":
                add(t[:i], ["tu"], t[i + 1:])
        if w in ("seu", "sua") and "tu" not in low and "você" not in low and "của ông" not in v and "của bà" not in v:
            add(t[:i], ["teu" if w == "seu" else "tua"], t[i + 1:])
        # possessive with or without its article
        if w in POSS and nxt:
            art = POSS[w]
            if prev in ("o", "a", "os", "as") and prev == art and not (i > 1 and low[i - 2] in ("todo", "toda", "todos", "todas")):
                add(t[:i - 1], t[i:])
            elif prev in SPLIT and SPLIT[prev][1] == art:
                add(t[:i - 1], [SPLIT[prev][0]], t[i:])
            elif (prev, art) in JOIN:
                add(t[:i - 1], [JOIN[(prev, art)]], t[i:])
            elif prev not in ("oi", "olá") and prev not in POSS:
                add(t[:i], [art], t[i:])
        # a name with or without its article (never when it is called: Oi, Ana)
        if w in NAMES and prev not in ("oi", "olá", "tchau", "dia", "tarde", "noite", "chamo", "chama", "é", "sim", "não", "obrigado", "obrigada", "desculpe") and not (i == n - 1 and question and i > 0 and prev not in ("de", "com", "para", "e")):
            art = NAMES[w]
            if prev == art and prev in ("o", "a"):
                add(t[:i - 1], t[i:])
            elif prev in SPLIT and SPLIT[prev][1] == art and prev in ("do", "da"):
                add(t[:i - 1], ["de"], t[i:])
            elif prev == "de":
                add(t[:i - 1], [JOIN[("de", art)]], t[i:])
            elif prev in (None, "com", "para", "e", "conheço", "vejo"):
                add(t[:i], [art], t[i:])
        if w in ("em", "de") and nxt in ("um", "uma", "uns", "umas"):
            add(t[:i], [("n" if w == "em" else "d") + nxt], t[i + 2:])
        if w in ("num", "numa"):
            add(t[:i], ["em", w[1:]], t[i + 1:])
        # para
        if w == "para":
            if nxt in ("o", "os"):
                add(t[:i], ["pr" + nxt], t[i + 2:])
            elif nxt in ("a", "as"):
                add(t[:i], ["pr" + nxt], t[i + 2:])
            else:
                add(t[:i], ["pra"], t[i + 1:])
            if any(x in GOING for x in low[max(0, i - 3):i]) and nxt not in (None, "casa", "mim"):
                if ("a", nxt) in JOIN:
                    add(t[:i], [JOIN[("a", nxt)]], t[i + 2:])
                elif nxt not in ix.inf_of_ger.values():
                    add(t[:i], ["a"], t[i + 1:])
        if w in ("ao", "à", "aos", "às") and nxt not in ("meio-dia", "lado", "tarde", "noite", "vezes", "direita", "esquerda") and nxt not in HOUR and any(x in GOING for x in low[max(0, i - 2):i]):
            add(t[:i], ["para", SPLIT[w][1]], t[i + 1:])
        if w == "a" and nxt and nxt not in ("gente", "pé") and prev in GOING and t[i + 1][:1].isupper():
            add(t[:i], ["para"], t[i + 1:])
        # estar
        if w in ("estou", "está", "estão"):
            add(t[:i], [{"estou": "tô", "está": "tá", "estão": "tão"}[w]], t[i + 1:])
            if nxt in ix.inf_of_ger:
                add(t[:i + 1], ["a", ix.inf_of_ger[nxt]], t[i + 2:])
        # names of people
        if w == "me" and nxt == "chamo":
            add(t[:i], ["chamo-me"], t[i + 2:]) if (i == 0 or prev != "eu") else None
            add(t[:i] if prev != "eu" else t[:i - 1], ["meu", "nome", "é"], t[i + 2:])
            add(t[:i] if prev != "eu" else t[:i - 1], ["sou"], t[i + 2:])
        if w == "nome" and nxt == "é" and prev == "meu" and not question:
            add(t[:i - 1] if low[max(0, i - 2)] not in ("o",) else t[:i - 2], ["me", "chamo"], t[i + 2:])
        if w in ("ele", "ela") and low[i + 1:i + 3] == ["se", "chama"]:
            add(t[:i], ["o", "nome", "del" + w[2:], "é"], t[i + 3:])
            add(t[:i + 1], ["chama-se"], t[i + 3:])
        # the speaker's gender, when the Vietnamese does not tell
        if not who:
            if w in ("obrigado", "obrigada"):
                add(t[:i], ["obrigada" if w == "obrigado" else "obrigado"], t[i + 1:])
            self_talk = (low[max(0, verb_at(0) or 0)] in ix.first | ix.plural1 or "você" in low or "eu" in low) and not any(p in low for p in ("ele", "ela", "que"))
            if self_talk and prev in ("estou", "sou", "está", "é", "estamos", "somos", "muito", "tô", "tá", "um", "pouco", "tão", "és", "estás", "bem", "fui", "és"):
                for m in (SELF_ADJ, PEOPLE):
                    if w in m and not (prev in ("um",) and w not in PEOPLE):
                        fem = PEOPLE.get(w) or re.sub(r"o(s?)$", r"a\1", w)
                        if fem != w and (i == 0 or prev != "um"):
                            add(t[:i], [fem], t[i + 1:])
            if w in PEOPLE and not any(m in v for m in (" nam", " nữ", "trai", "gái", "ông", "bà", "anh ấy", "cô ấy")):
                back = {"um": "uma", "meu": "minha", "meus": "minhas", "o": "a", "os": "as", "seu": "sua", "dois": "duas", "do": "da", "nosso": "nossa", "muitos": "muitas", "ao": "à"}
                if prev in back:
                    k = i - 1
                    new = [PEOPLE[w]]
                    while k >= 0 and low[k] in back:
                        new.insert(0, back[low[k]])
                        k -= 1
                    # an adjective or a name after the person would have to follow: only when nothing after it agrees
                    if not any(re.search(r"(o|os)$", x) and x in ADJ for x in low[i + 1:]):
                        add(t[:k + 1], new, t[i + 1:])
        if w in DEICTIC:
            add(t[:i], [DEICTIC[w]], t[i + 1:])
        if w == "moro" or w == "mora" or w == "moram" or w == "moramos":
            add(t[:i], [{"moro": "vivo", "mora": "vive", "moram": "vivem", "moramos": "vivemos"}[w]], t[i + 1:])
        if w in ("bonito", "bonita", "bonitos", "bonitas"):
            add(t[:i], [w.replace("bonit", "lind")], t[i + 1:])
        if re.fullmatch(r"(segunda|terça|quarta|quinta|sexta)", w) and prev in ("na", "a", "é", "até", "de", "da"):
            add(t[:i], [w + "-feira"], t[i + 1:])
        if re.fullmatch(r"(segunda|terça|quarta|quinta|sexta)-feira", w):
            add(t[:i], [w[:-6]], t[i + 1:])
        if w == "que" and prev == "o" and i == 1 and question and nxt != "é":
            add(t[:i + 1], ["é", "que"], t[i + 1:])
        if w == "então" and i == 0:
            continue
    # time phrases and por favor, first or last
    for ph in TIME + [["às", h] for h in HOUR] + [["às", h, "horas"] for h in HOUR] + [["às", h, "e", "meia"] for h in HOUR]:
        m = len(ph)
        if n > m + 1 and low[-m:] == ph and (not question or low[0] == "vamos") and not (low[-m - 1:-m] and low[-m - 1] in ("ou", "e", "até", "é", "são", "de", "para", "com", "hoje", "amanhã", "horas")) and low[0] not in ("quando",):
            add(t[-m:], t[:-m])
        if n > m + 1 and low[:m] == ph and not question and low[m] not in ("e", "ou", "é", "de", "à", "horas"):
            add(t[m:], t[:m])
    if low[-2:] == ["por", "favor"] and n > 2:
        add(t[-2:], t[:-2])
    if low[:2] == ["por", "favor"] and n > 2:
        add(t[2:], t[:2])
    # questions
    if question and low[0] in ("onde", "quando") and n > 2:
        if low[:2] == ["onde", "fica"]:
            for alt in ("é", "está"):
                add(t[:1], [alt], t[2:])
        if low[1] in ("você", "ele", "ela", "tu", "vocês", "eles", "o", "a"):
            add(t[1:], t[:1])
            add(t[:1], ["é", "que"], t[1:])
    if question and low[:2] == ["quanto", "custa"] and n > 2:
        add(["quanto", "é"], t[2:])
        add(t[2:], ["custa", "quanto"])
    if question and low[:2] == ["quanto", "é"] and n > 2:
        add(["quanto", "custa"], t[2:])
    if question and low[:2] == ["qual", "é"] and low[-1] == "nome":
        add(["como", "você", "se", "chama"])
    if question and low == ["como", "você", "se", "chama"]:
        add(["qual", "é", "o", "seu", "nome"])
        add(["qual", "o", "seu", "nome"])
    if low[0] in ("tem", "há") and n > 1:
        add(["há" if low[0] == "tem" else "tem"], t[1:]) if low[0] == "há" or low[1] in ("um", "uma", "muito", "muita", "muitos", "muitas", "dois", "duas", "três") else None
    if low[:1] == ["quero"] or low[:2] == ["eu", "quero"]:
        if any(m in v for m in ("cho tôi", "tôi muốn")):
            k = low.index("quero")
            add(t[:k], ["queria"], t[k + 1:])
    return out


ADJ = set()


def variants(vi, pt, ix, cap=CAP):
    """Other fair renderings of the key, breadth first, one per lenient form."""
    if not ADJ:
        for l in ix.lex.values():
            if l["partOfSpeech"] == "adjective":
                ADJ.update(adjective_forms(l["lookupForm"].lower()))
    # "Não, estou doente" answers no: the word stands apart, or a rule would make "eu não estou doente" of it.
    no = re.match(r"(Não)[,.] (?=.)", pt)
    if no:
        rest = pt[no.end():]
        return [f"{no.group(1)} {x[0].lower() + x[1:] if fold(x.split()[0]) not in NAMES else x}" for x in variants(vi, rest, ix, cap)]
    # Two sentences or clauses with a comma are varied as one token row; punctuation is dropped (the grader ignores it).
    start = [w for w in re.sub(r"[.,!?;:…]", " ", pt).split()]
    if start and (start[0].lower() in ix.forms or len(start) > 1 and any(r[0] == start[0].lower() for r in ix.runs)) and start[0].lower() not in NAMES:
        start[0] = start[0].lower()
    seen, queue, out = {fold(pt)}, [start], []
    while queue and len(out) < cap:
        row = queue.pop(0)
        for x in _step(vi, row, ix) + _more(vi, row, ix):
            if not x or any(a.lower() == b.lower() for a, b in zip(x, x[1:])):
                continue
            f = fold(" ".join(x))
            if f not in seen:
                seen.add(f)
                queue.append(x)
                out.append(_cap(x))
    return out[:cap]


def layer_texts(clips, readings, scenarios):
    """What a learner hears, reads and says in each clip, reading and conversation (one answer per turn)."""
    said = lambda s: [n["expected"][0]["acceptedVariants"][0] for n in s["nodes"].values() if n["kind"] == "learner"]
    return ({c["id"]: " ".join(s["text"] for s in c["segments"]) for c in clips}, {r["id"]: " ".join(b["text"] for b in r["blocks"]) for r in readings},
            {s["id"]: " ".join([n.get("text", "") for n in s["nodes"].values()] + said(s)) for s in scenarios})


def shown_and_text(e, clip, read, talk):
    """The word forms the exercise shows with a meaning, and every Portuguese text the learner has to understand or make."""
    t, pairs, text = e["type"], [], []
    if t == "match":
        pairs = [(p["target"], p["native"]) for p in e["pairs"]]
        text = [p["target"] for p in e["pairs"]]
    elif t == "select":
        key = e["options"][e["correct"]]["text"]
        pairs = [(e["prompt"], key)] if e["mode"] == "targetToNative" else [(key, e["prompt"])] if e["mode"] == "nativeToTarget" else []
        text = [e["prompt"] if e["mode"] == "targetToNative" else key]
    elif t == "articleSelect":
        text = [e.get("audioTarget") or e["noun"]]
    elif t in ("fillBlank", "conjugationCloze"):
        text = [e["sentence"].replace("___", e["options"][e["correct"]] if t == "fillBlank" else e["answer"])]
    elif t == "wordBank":
        text = [" ".join(e["answer"]) if e["direction"] == "nativeToTarget" else e["prompt"]]
    elif t in ("typeAnswer", "dictation"):
        text = [e["answer"]]
    elif t in ("speakRepetition", "speakProduction"):
        text = [e["target"]]
    elif t in ("guidedWriting", "simpleForm"):
        text = e["modelAnswers"][:1]
    else:
        text = [clip.get(e.get("clipId"), ""), read.get(e.get("readingId"), ""), talk.get(e.get("scenarioId"), "")]
    return pairs, " . ".join(text)
