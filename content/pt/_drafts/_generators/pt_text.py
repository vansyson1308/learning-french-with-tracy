"""Portuguese text tools of the pt-vi generators: which lexemes a sentence holds (Index) and which other sentences say the
same as a key (variants), so that a learner who answers naturally is not marked wrong.

variants(vi, pt) returns whole sentences; expand() writes out a hand alternative with choices in brackets. The rules (each one meaning-preserving for the Vietnamese prompt):
 - the subject pronoun eu / nós may be left out or said, você may be left out of a question, nós ⇄ a gente;
 - tu with its verb form for você (Portugal, parts of Brazil), teu / tua for seu / sua;
 - em um ⇄ num, de um ⇄ dum; meu pai ⇄ o meu pai (do meu, na minha …); Ana ⇄ a Ana (da Ana);
 - para o ⇄ pro, para a ⇄ pra, vou ao ⇄ vou para o; estou ⇄ tô; estou comendo ⇄ estou a comer;
 - me chamo ⇄ chamo-me ⇄ meu nome é; obrigado ⇄ obrigada and cansado ⇄ cansada when the Vietnamese does not say who speaks;
 - beber ⇄ tomar for uống; come ⇄ está comendo; fica ⇄ está ⇄ é for where a place is; às nove ⇄ às nove horas; tem ⇄ há; um X e um Y ⇄ um Y e um X; vou de táxi first or last; the place first or last;
 - quero X ⇄ queria X ⇄ X, por favor for cho tôi / tôi muốn; cachorro ⇄ cão, bicicleta ⇄ bike; eles ⇄ elas for họ;
 - the ways to ask for a thing (_requests); chị gái ⇄ irmã (mais velha); đã ⇄ (já); me levanto ⇄ levanto-me; (se) casar;
 - the question word first or last, the subject before or after the verb of a question about time; onde fica ⇄ cadê;
 - só before or after the verb; tem (uma) caneta; an order with or without por favor, vire ⇄ vira; vou ao ⇄ vou no when spoken;
 - é que after a question word; a question to a stranger with por favor (_polite); tu fala beside tu falas, falas bem;
 - trong: no ⇄ dentro do; có một: tem ⇄ existe; giá: o preço do … é; kia: aquele … ali; lắm: muito ⇄ bem, bastante, demais;
 - este ⇄ esse; por favor and a time phrase first or last; onde você mora ⇄ você mora onde; the ways to ask where and how much.
The words of Portugal (autocarro …) are the engine's work (src/lib/languages/pt.ts alignAnswerToKey), not this file's, and so are figures (30 = trinta).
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


# The short forms the engine writes out (SHORT_FORMS in src/lib/languages/pt.ts), in the lenient spelling.
SHORT = {"to": "estou", "tou": "estou", "ta": "esta", "tamos": "estamos", "tamo": "estamos", "pra": "para", "pras": "para as", "pro": "para o", "pros": "para os",
         "num": "em um", "numa": "em uma", "dum": "de um", "duma": "de uma", "ce": "voce", "vc": "voce", "ces": "voces", "vcs": "voces", "dagua": "de agua"}


def fold(s):
    """normalizeLenient (src/lib/languages/pt.ts): case, accents and punctuation do not count, tô is estou, pra is para."""
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if not unicodedata.combining(c)).replace("đ", "d")
    return re.sub(r"\s+", " ", " ".join(SHORT.get(w, w) for w in re.sub(r"[.,!?¿¡;:\"'«»“”…]", "", s).split())).strip()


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
          "desculpe": "desculpe", "entre": "entre", "sobre": "sobre", "gente": "a-gente", "sinto": "sentir", "passagem": "passagem", "senhores": "senhor", "bem": "bem", "bens": None, "tão": "tao", "vir": "vir", "melhoras": None}
ORDINAL = {"primeiro", "segundo", "terceiro", "quarto", "quinto", "sexto", "sétimo", "oitavo", "nono", "décimo"}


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
        # domingo, sumo: a rare verb has the form too, the course has only the noun
        self.first -= {f for f in self.first if f in self.forms and all(self.lex[s]["partOfSpeech"] != "verb" for s in self.forms[f])}
        self.past = {r["mot"].lower() for l in self._known(lex) for r in morph.get(l, []) if r["infoVer"].startswith("ind:pas") and "1,pl" not in r["infoVer"]}
        self.many = {l["lookupForm"].lower(): plurals[l["id"]].split(" ", 1)[1].lower() for l in lex if l["partOfSpeech"] == "noun" and " " not in l["lookupForm"] and plurals.get(l["id"], "—") != "—"}
        # Forms that are also another person's or a noun, where the rule would misfire at the start of a sentence.
        self.second.update({"é": "és", "tem": "tens", "vai": "vais", "quer": "queres", "está": "estás", "pode": "podes", "faz": "fazes", "foi": "foste"})

        self.tu = set(self.second.values()) - self.first - set(self.second)

    def _known(self, lex):
        if not hasattr(self, "_verbs"):
            self._verbs = {l["lookupForm"] for l in lex if l["partOfSpeech"] == "verb"}
        return self._verbs

    def sense(self, toks, i):
        """The lexemes the form toks[i] can be where it stands."""
        t, prev, nxt = toks[i], toks[i - 1] if i else "", toks[i + 1] if i + 1 < len(toks) else ""
        got = self.forms.get(t, set())
        if t == "conta" and prev in ("ela", "ele", "avô", "avó"):
            return {"contar"}
        if t in PREFER and (PREFER[t] is None or PREFER[t] in got):
            return {PREFER[t]} if PREFER[t] else set()
        if len(got) < 2:
            return got
        verb = {s for s in got if self.lex[s]["partOfSpeech"] == "verb"}
        if t == "como":  # I eat, or how / as: "Como vai?", "Tem como pagar?"
            eats = prev in ("eu", "não", "só", "nunca", "sempre", "também", "já") and nxt not in ("você", "se", "é", "vai") and not nxt.endswith("r")
            return got & ({"comer"} if eats else {"como"})
        if t == "leve":
            return got & verb if nxt in ("o", "a", "os", "as", "um", "uma") else got - verb
        if t in ("limpo", "limpa") and (prev in ("é", "está", "são", "porém", "mas", "muito", "e", "tão") and nxt not in ("o", "a", "um", "uma") or len(toks) == 1):
            return got - verb
        if t in ("andar", "andares") and (prev in ORDINAL or t == "andares"):
            return got - verb
        if t == "compras" or prev == "novo" or prev in ("tem", "tenho", "em", "sem", "com") and got - verb and t in ("ajuda", "cozinha", "compras", "trabalho"):
            return got - verb
        if t == "saia" and i == 0 and nxt in ("", "por"):
            return got & verb
        after_det = i > 0 and prev in DETERMINER
        return {s for s in got if (s in verb) != after_det} or got

    def ids(self, text):
        """The lexemes a Portuguese text surely holds: longest run first; a form of several lexemes counts only when its
        neighbour decides (after a determiner it is a noun, elsewhere a verb)."""
        # Names written with a capital inside a sentence are no words of the course (São Paulo, Rua das Flores, Lia).
        raw = [(m.group(), re.search(r"(^|[.!?:;|(\"“—–/])\s*$", text[:m.start()]) is not None) for m in re.finditer(r"[^\W\d_]+(?:-[^\W\d_]+)*|\d+", text)]
        names = {k for k, (w, starts) in enumerate(raw) if w[0].isupper() and (not starts and not any(self.lex[s]["lookupForm"][:1].isupper() for s in self.forms.get(w.lower(), ()))
                 or w == "Caio" or w == "São" and k + 1 < len(raw) and raw[k + 1][0][0].isupper())}
        toks, out, i = [w.lower() for w, _ in raw], set(), 0
        while i < len(toks):
            # "de segunda a sábado", "na segunda": the day, not the ordinal ("na segunda aula").
            day = {"segunda": "segunda-feira", "terça": "terca-feira", "quarta": "quarta-feira", "quinta": "quinta-feira", "sexta": "sexta-feira"}.get(toks[i])
            if day in self.lex and (i and toks[i - 1] in ("de", "na", "até", "a", "à", "toda", "nesta", "e", "ou") and (i + 1 == len(toks) or toks[i + 1] in ("a", "à", "às", "e", "ou", "até", "de", "eu", "não", "tem", "vou")) or toks[i + 1:i + 2] == ["a"] and toks[i + 2:i + 3] in (["sexta"], ["sábado"], ["domingo"], ["quinta"])):
                out.add(day)
                i += 1
                continue
            n = next((n for n in range(6, 1, -1) if tuple(toks[i:i + n]) in self.runs), 0)
            if n:
                out.add(self.runs[tuple(toks[i:i + n])])
            # The words inside a run are met too.
            for t in [toks[i]]:
                got = set() if i in names else self.sense(toks, i)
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
TIME = [t.split() for t in ("todo dia|por dia|toda semana|na próxima semana|semana que vem|na semana que vem|próxima semana|no mês que vem|aos domingos|aos sábados|no final de semana|nas férias|sábado|domingo|em fevereiro|em março|em abril|em junho|em agosto|hoje|amanhã|ontem|agora|sempre|de manhã|à tarde|à noite|de noite|todos os dias|às vezes|hoje à noite|amanhã de manhã|amanhã à noite|amanhã à tarde|ao meio-dia|no sábado|no domingo|na segunda|na terça|na quarta|na quinta|na sexta|na segunda-feira|na terça-feira|na quarta-feira|na quinta-feira|na sexta-feira|no fim de semana|para hoje|em janeiro|em julho|em maio|em dezembro").split("|")]
BARE = {"como", "come", "comem", "vendo", "vende", "vendem", "vendemos", "compro", "compra", "faço", "faz", "fazendo", "comendo", "vendendo", "comprar", "comer", "vender", "uso", "usa"}
# An order and its other form in use: vire (written norm) and vira (speech).
ORDER = {"vire": "vira", "abra": "abre", "feche": "fecha", "escreva": "escreve", "siga": "segue", "pare": "para", "espere": "espera", "olhe": "olha", "fale": "fala", "tome": "toma", "entre": "entra", "suba": "sobe", "desça": "desce", "traga": "traz", "venha": "vem", "leia": "lê", "ouça": "ouve", "repita": "repete", "assine": "assina", "preencha": "preenche", "coloque": "coloca", "ponha": "põe", "bote": "bota", "pegue": "pega"}
HOUR = "uma duas três quatro cinco seis sete oito nove dez onze".split()
PEOPLE = {"professor": "professora", "médico": "médica", "aluno": "aluna", "enfermeiro": "enfermeira", "amigo": "amiga", "amigos": "amigas", "cozinheiro": "cozinheira", "chefe": "chefe", "colega": "colega", "vendedor": "vendedora", "advogado": "advogada", "brasileiro": "brasileira", "vizinho": "vizinha", "engenheiro": "engenheira", "cachorro": "cachorra", "cão": "cachorra", "gato": "gata"}
SELF_ADJ = "cansado atrasado ocupado casado solteiro doente pronto perdido preocupado nervoso calmo nascido alto baixo magro gordo simpático atrasados cansados prontos sozinho novo velho obrigado".split()
GOING = {"vou", "vai", "vamos", "vão", "ir", "fui", "foi", "volto", "volta", "voltamos", "viajo", "viajar", "voltar", "chego"}


def _cap(toks):
    s = " ".join(toks)
    return s[:1].upper() + s[1:]


NUMBER = {w: i for i, w in enumerate("zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove vinte".split())} | {
    "trinta": 30, "quarenta": 40, "cinquenta": 50, "sessenta": 60, "setenta": 70, "oitenta": 80, "noventa": 90, "cem": 100, "mil": 1000, "duas": 2, "uma": 1}
VEHICLE = {"táxi", "bicicleta", "bike", "ônibus", "metrô", "trem", "carro", "moto", "barco", "avião"}
PLACES = {"hotel", "escola", "padaria", "banheiro", "museu", "teatro", "estação", "aeroporto", "farmácia", "banco", "saída", "entrada", "casa", "loja", "restaurante", "parque", "supermercado", "hospital", "trabalho", "praia", "festa"}
PREPOSITION = {"com", "para", "de", "em", "no", "na", "num", "numa", "ao", "à", "do", "da", "sobre"}
IN = {"no", "na", "nos", "nas", "num", "numa", "neste", "nesta", "nesse", "nessa", "em"}
# Two words for one thing, of one gender, that a Brazilian may use for each other.
SAME = {"só": ["somente", "apenas"], "wi-fi": ["wifi"], "porém": ["mas"], "mas": ["porém"], "cachorro": ["cão"], "cão": ["cachorro"], "bicicleta": ["bike"], "camiseta": ["t-shirt"], "avó": ["vó"], "avô": ["vô"], "devagar": ["lentamente"], "foto": ["fotografia"], "fotografia": ["foto"]}
DRINK = {"bebo": "tomo", "bebe": "toma", "bebem": "tomam", "bebemos": "tomamos", "beber": "tomar"}
DRINK |= {b: a for a, b in DRINK.items()}
# Runs of words that say the same.
PHRASE = [(a.split(), b.split()) for a, b in (x.split("=") for x in (
    "fim de semana=final de semana|todos os dias=todo dia|perto de=próximo de|perto da=próximo da|perto do=próximo do|ao lado de=do lado de|ao lado do=do lado do|ao lado da=do lado da|"
    "tenho saudade=tenho saudades|tenho saudade=estou com saudade|tenho saudade=estou com saudades|tenho saudade=sinto saudade|tenho saudade=sinto saudades|"
    "com dor de=com dores de|a que horas=que horas|na próxima semana=na semana que vem|na próxima semana=semana que vem").split("|"))]
PHRASE += [(b, a) for a, b in PHRASE]
BITCH = {"um": "uma", "nosso": "nossa", "meu": "minha", "o": "a"}
MARRY = {"caso", "casa", "casam", "casamos", "casei", "casou", "casaram", "casar"}
# Verbs of an activity: the Vietnamese present without đang is either the simple present or estar + gerund.
NAMES_F = {"Ana", "Julia", "Júlia", "Lan", "Mai", "Hoa", "Beatriz", "Rafaela", "Maria"}
NAMES = NAMES_F | {"Bruno", "Pedro", "Paulo", "Minh", "Nam", "Tuan"}
DOING = {}
for _inf in ("morar comer beber ler escrever correr vender aprender trabalhar estudar cozinhar cantar tomar ensinar falar nadar viajar dançar jogar brincar conversar usar procurar esperar limpar lavar chorar visitar fazer").split():
    _st, _th = _inf[:-2], _inf[-2]
    _ger = _st + ("a" if _th == "a" else "e") + "ndo"
    _pres = {"ler": ("leio", "lê", "leem"), "fazer": ("faço", "faz", "fazem")}.get(_inf, (_st + "o", _st + ("a" if _th == "a" else "e"), _st + ("a" if _th == "a" else "e") + "m"))
    for _form, _be in zip(_pres, ("estou", "está", "estão")):
        DOING[_form] = (_be, _ger)
LANGUAGES = {"português", "inglês", "vietnamita", "espanhol", "francês", "muito", "um"}
HABIT = {"diariamente", "todo", "todos", "toda", "sempre", "por", "nunca", "aos", "cada"}
TER = {"tenho", "tem", "temos", "têm", "ter"}
# Things one has or not: the article may go after ter (Você tem caneta?).
HAVE = {"reserva", "caneta", "carro", "bicicleta", "cartão", "passaporte", "mochila", "celular", "telefone", "internet", "elevador", "televisão"}
MONTHS = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()
COMES = {"corre", "mora", "moram", "vive", "vivem", "abre", "fecha", "canta", "sai", "chega", "passa", "começa", "termina", "encerra"}
OWN = {"bolsa", "chave", "mochila", "carteira", "celular", "passaporte"}
SETS_OFF = {"sai", "abre", "fecha", "começa", "chega", "parte", "é", "termina", "passa", "fica"}
OPENERS = {"não", "sim", "oi", "olá", "bom", "boa", "obrigado", "obrigada", "desculpe", "desculpa", "claro", "tchau"}


def _more(vi, t, ix):
    """The rules the answer list of 2026-12 asked for (review/answers/typed.jsonl): natural answers the first set refused."""
    low, n, v, out = [x.lower() for x in t], len(t), vi.lower(), []
    question = vi.rstrip().endswith("?")
    add = lambda *parts: out.append([x for p in parts for x in p])
    noun = lambda w: w in ix.forms and any(ix.lex[s]["partOfSpeech"] == "noun" for s in ix.forms[w])
    for a, b in PHRASE:
        k = next((k for k in range(n - len(a) + 1) if low[k:k + len(a)] == a), None)
        if k is not None and not (a == ["que", "horas"] and k and low[k - 1] == "a") and not (a[0] == "que" and not question):
            add(t[:k], b, t[k + len(a):])
    # chị gái / anh trai say who is older; the Portuguese may or may not
    for m, w, adj in (("chị gái", "irmã", "mais velha"), ("anh trai", "irmão", "mais velho"), ("em gái", "irmã", "mais nova"), ("em trai", "irmão", "mais novo")):
        if m in v and "anh chị em" not in v and "anh em" not in v and w in low and "mais" not in low:
            k = low.index(w)
            add(t[:k + 1], adj.split(), t[k + 1:])
    if "đã" in v and "já" not in low and not question:
        k = next((k for k, w in enumerate(low[:3]) if w in ix.past and w not in ("como",)), None)
        if k is not None and "não" not in low[:k]:
            add(t[:k], ["já"], t[k:])
    # me levanto ⇄ levanto-me, me desculpe ⇄ desculpe-me; pode me ajudar ⇄ pode ajudar-me
    for k in range(n - 1):
        if low[k] in ("me", "te", "se") and (k == 0 or low[k - 1] in ("eu", "ele", "ela", "nós", "você")) and k <= 1 and not question and low[k + 1] not in ("chamo", "vejo") and "-" not in low[k + 1] and not low[k + 1].endswith("ndo"):
            add(t[:k], [low[k + 1] + "-" + low[k]], t[k + 2:])
        if low[k] == "me" and k and low[k - 1] in ("pode", "posso", "quer", "poderia") and low[k + 1].endswith("r"):
            add(t[:k], [low[k + 1] + "-me"], t[k + 2:])
    # casar ⇄ casar-se
    if any(m in v for m in ("cưới", "kết hôn", "lấy vợ", "lấy chồng")):
        for k, w in enumerate(low):
            if w in MARRY and (k == 0 or low[k - 1] not in ("se", "me", "nos", "em", "de", "para")) and not (w == "casa" and k and low[k - 1] in DETERMINER | {"minha"}):
                add(t[:k], [{"caso": "me", "casei": "me", "casamos": "nos"}.get(w, "se")], t[k:])
            if w in ("se", "me", "nos") and k + 1 < n and low[k + 1] in MARRY:
                add(t[:k], t[k + 1:])
    # questions with the question word last, and the subject before or after the verb
    if question:
        if low in (["o", "que", "é", "isso"], ["o", "que", "é", "isto"]):
            add(["isso", "é", "o", "quê"])
            add(["que", "é", "isso"])
        for q in (["a", "que", "horas"], ["que", "horas"], ["quando"]):
            m = len(q)
            if low[:m] == q and n > m + 1:
                if low[m] in SETS_OFF and low[m + 1] in DETERMINER:
                    if low[m] != "é":
                        add(t[:m], t[m + 1:], t[m:m + 1])
                    add(t[m + 1:], t[m:m + 1], t[:m])
                elif low[-1] in SETS_OFF and low[m] in DETERMINER:
                    add(t[:m], t[-1:], t[m:-1])
                    add(t[m:], t[:m])
        if low[:3] == ["a", "que", "horas"] and n > 4:
            add(["quando"], t[3:])
        if low[0] == "onde" and low[1:2] in (["fica"], ["é"], ["está"]) and n > 3 and low[2] != "que":
            add(["cadê"], t[2:])
        if low[:2] == ["qual", "é"] and n > 3:
            add(t[:1], t[2:])
        if low[:2] == ["o", "que"] and low[-1] != "quê" and n > 3 and low[2] in ("você", "ele", "ela", "vocês"):
            add(t[2:], ["o", "quê"])
    # só before or after the verb; muito ⇄ bastante at the end
    for k in range(1, n - 1):
        if low[k] == "só" and (low[k - 1] in ix.first or low[k - 1] in DOING or low[k - 1] in TER) and low[k - 1] != "eu":
            add(t[:k - 1], [t[k]], [t[k - 1]], t[k + 1:])
        if low[k] == "só" and (low[k + 1] in ix.first or low[k + 1] in DOING or low[k + 1] in TER):
            add(t[:k], [t[k + 1]], [t[k]], t[k + 2:])
        if low[k] in TER and low[k + 1] in ("um", "uma") and k + 2 < n and low[k + 2] in HAVE and (k + 3 == n or low[k + 3] in IN | {"para", "com"}):
            add(t[:k + 1], t[k + 2:])
        # a noun without article after the verb: Vietnamese does not say how many
        if low[k + 1] in ix.many and low[k] in BARE and (k + 2 == n or low[k + 2] in IN | {"e", "para"}) and not re.search(r"\d|\b(một|hai|ba|bốn|này|đó|kia)\b", v):
            add(t[:k + 1], [ix.many[low[k + 1]]], t[k + 2:])
    if low[-1] == "muito" and n > 1 and "quá" not in v and low[-2] != "sinto":
        add(t[:-1], ["bastante"])
    # a polite word more or less with an order
    if low[0] in ORDER and not question:
        if low[-2:] == ["por", "favor"]:
            if not any(m in v for m in ("xin", "làm ơn", "ạ")):
                add(t[:-2])
        elif "favor" not in low:
            add(t, ["por", "favor"])
        add([ORDER[low[0]]], t[1:])
    ordered = any(m in v for m in ("cho tôi", "giúp tôi", "tôi muốn"))
    for i, w in enumerate(low):
        nxt, prev = low[i + 1] if i + 1 < n else None, low[i - 1] if i else None
        if w == "de" and nxt == "água" and prev in ("copo", "garrafa"):
            add(t[:i], ["d'água"], t[i + 2:])
        for x in SAME.get(w, ()):
            add(t[:i], [x], t[i + 1:])
        # con chó: the word for a female dog is cadela as well as cachorra
        if w == "cachorro" and prev in BITCH and not any(x in ADJ and x.endswith("o") for x in low[i + 1:i + 3]):
            k = i - 2 if i > 1 and low[i - 2] == "o" else i - 1
            add(t[:k], ["a"] if k < i - 1 else [], [BITCH[prev], "cadela"], t[i + 1:])
        if w in DRINK and "uống" in v and nxt:
            add(t[:i], [DRINK[w]], t[i + 1:])
        if w in DOING and nxt and nxt != "a" and not (w == "como" and (prev in ("tem", "há") or nxt.endswith("r"))) and not (w == "nada" and prev and prev not in ("ele", "ela", "eu", "você")) and not (i == 0 and DOING[w][0] == "está") and not (low[0] in IN and nxt in DETERMINER | set(POSS)) and prev not in {"não", "se", "me", "o", "a", "os", "as", "pro", "pra", "para", "ao"} | DETERMINER and not question and not HABIT & set(low) and not (w in ("falo", "fala", "falam") and nxt in LANGUAGES):
            add(t[:i], list(DOING[w]), t[i + 1:])
        # o hotel fica no centro ⇄ está, é; a chave está na bolsa ⇄ fica
        if not question and w in ("fica", "ficam") and nxt and (nxt in IN or nxt in ("perto", "longe", "ao", "à")):
            for x in ("está", "é") if w == "fica" else ("estão", "são"):
                if x in ("está", "estão") or PLACES & set(low[:i]):  # a festa é no parque, but never "a chave é na bolsa"
                    add(t[:i], [x], t[i + 1:])
        if not question and w in ("está", "estão") and nxt in IN and low[0] in ("o", "a", "os", "as") and not any(ix.lex[s]["topic"] in ("people", "family", "animals") for x in low[:i] for s in ix.forms.get(x, ())):
            add(t[:i], ["fica" if w == "está" else "ficam"], t[i + 1:])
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
    # no parque o cachorro corre ⇄ no parque corre o cachorro: the verb before its subject after a place or a time
    if not question and n > 4 and (low[0] in IN or low[:1] == ["às"] or low[:2] == ["de", "manhã"] or low[:2] == ["longe", "daqui"]) and low[-1] in COMES and "não" not in low:
        k = next((k for k in range(2, n - 1) if low[k] in DETERMINER | set(POSS) and noun(low[k + 1])), None)
        if k == 2 or k == 3 and low[2] in ("horas", "noite", "tarde"):
            add(t[:k], t[-1:], t[k:-1])
    if n > 4 and low[-2:] in (["à", "direita"], ["à", "esquerda"], ["longe", "daqui"], ["perto", "daqui"]) and low[-3] == "fica" and low[0] in DETERMINER and not question:
        for x in ("fica", "está"):
            add(t[-2:], [x], t[:-3])
    # em maio ⇄ no mês de maio; agora ⇄ neste momento, no momento
    for k in range(n - 1):
        if low[k] == "em" and low[k + 1] in MONTHS and "tháng" in v and "mês" not in low:
            add(t[:k], ["no", "mês", "de"], t[k + 1:])
    if "agora" in low and "momento" not in low and any(m in v for m in ("bây giờ", "lúc này", "đang")):
        k = low.index("agora")
        for x in (["neste", "momento"], ["no", "momento"]):
            add(t[:k], x, t[k + 1:])
    # a chave está na bolsa: Vietnamese leaves the owner out, and it is mostly the speaker
    if not question and not any(m in v for m in ("của", "này", "đó", "kia")) and not set(POSS) & set(low):
        for k, w in enumerate(low[:-1]):
            if w in ("a", "o", "na", "no") and low[k + 1] in OWN:
                mine = "minha" if w[-1] == "a" else "meu"
                add(t[:k], [{"na": "em", "no": "em"}.get(w, "")] if w in ("na", "no") else [], [mine], t[k + 1:])
    # a place at the end or first: tem um banco nesta rua ⇄ nesta rua tem um banco; o hotel fica no centro ⇄ no centro fica o hotel
    k = next((j for j in range(max(1, n - 3), n) if low[j] in IN and (low[j] != "em" or low[j:] == ["em", "casa"] or t[-1][:1].isupper())), None)
    if k is not None and not question and low[0] not in IN | {"porque", "e", "mas", "acho", "não"} and k > 1 and low[k + 1] not in HOUR and low[k - 1] not in ("dor", "dores", "quase") and low[1:2] != ["de"]:
        verb = low[k - 1]
        if verb in ("fica", "ficam", "mora", "moram", "vive", "vivem") and low[0] in DETERMINER and not {"não", "eu", "você", "que", "e"} & set(low):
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
    if question and low[:1] == ["onde"] and n > 2 and low[1] in ("fica", "é", "está") and low[2] != "que":
        add(t[2:], t[1:2], t[:1])
    if ordered:
        if low[-2:] == ["por", "favor"] and n > 3 and low[0] in ("um", "uma", "o", "a", "dois", "duas", "água"):
            for x in (["quero"], ["queria"], ["eu", "quero"], ["eu", "queria"]):
                add(x, t)
        if low[-2:] == ["por", "favor"] and n > 3 and not any(m in v for m in ("xin", "làm ơn", "ạ")):
            add(t[:-2])
        if low[0] == "quero" and n > 2 and low[1] in ("um", "uma", "o", "a", "dois", "duas") and low[-1] != "favor":
            add(t[1:], ["por", "favor"])
    _asked(t, low, n, v, question, add)
    if not question:
        _said(t, low, n, v, ix, noun, add)
    return out


# Question words, the longest first.
ASKING = [q.split() for q in "a que horas|que horas|onde|quando|quanto|como".split("|")]


def _asked(t, low, n, v, question, add):
    """é que after the question word (onde é que fica, a que horas é que abre, que horas que a loja abre)."""
    if not question or "é que" in " ".join(low) or low[0] == "qual":
        return
    q = next((q for q in ASKING if low[:len(q)] == q), None)
    if q and n > len(q) + 1 and low[len(q)] != "que":
        k = len(q)
        add(t[:k], ["é", "que"], t[k:])
        if low[k] in DETERMINER and q[-1] == "horas" or q == ["onde"] and low[k] in ("fica", "é", "está"):
            add(t[:k], ["que"], t[k:])


def _said(t, low, n, v, ix, noun, add):
    """Rules of the second answers pass (review/findings/a2-answers.jsonl) for statements."""
    # đang: estou em casa agora, estou comendo um ovo agora
    if "đang" in v and not {"agora", "momento"} & set(low) and any(w in ("estou", "está", "estão", "estamos") and i + 1 < n for i, w in enumerate(low)):
        add(t, ["agora"])
        add(["agora"], t)
    # hoje é meu primeiro dia ⇄ meu primeiro dia é hoje
    if low[:2] == ["hoje", "é"] and n > 3 and low[2] in set(POSS) | {"o", "a"}:
        add(t[2:], ["é", "hoje"])
    # giá: o preço do almoço é (de) trinta reais, o almoço está trinta reais
    if "giá" in v and "custa" in low and low[0] in ("o", "a"):
        k = low.index("custa")
        for x in (["é"], ["é", "de"]):
            add(["o", "preço", "do" if low[0] == "o" else "da"], t[1:k], x, t[k + 1:])
        add(t[:k], ["está"], t[k + 1:])
    for i, w in enumerate(low):
        nxt = low[i + 1] if i + 1 < n else None
        # aquele homem ali, aquele homem lá
        if w in ("aquele", "aquela") and nxt and noun(nxt) and "kia" in v and not {"ali", "lá"} & set(low):
            for x in ("ali", "lá"):
                add(t[:i + 2], [x], t[i + 2:])
        # trong: no banheiro ⇄ dentro do banheiro
        if w in ("no", "na", "nos", "nas") and "trong " in v and nxt and noun(nxt) and not any(ix.lex[s]["topic"] in ("time", "calendar") for s in ix.forms[nxt]) and "dentro" not in low:
            add(t[:i], ["dentro", "d" + w[1:]], t[i + 1:])
        if w in ("na", "no") and "trong " in v and nxt in POSS and i + 2 < n and noun(low[i + 2]) and "dentro" not in low:
            add(t[:i], ["dentro", "d" + w[1:]], t[i + 1:])
        # muito interessante ⇄ bem, bastante interessante, interessante demais
        if w == "muito" and nxt in ADJ and any(m in v for m in ("lắm", "rất", "quá")) and "não" not in low[:i]:
            for x in ("bem", "bastante"):
                add(t[:i], [x], t[i + 1:])
            if i + 2 == n:
                add(t[:i], t[i + 1:], ["demais"])
        if w == "demais" and i + 1 == n and i and low[i - 1] in DOING:
            add(t[:i], ["demasiado"])
        # o museu fecha às cinco ⇄ encerra
        if w == "fecha" and nxt in ("às", "aos") and "đóng cửa" in v:
            add(t[:i], ["encerra"], t[i + 1:])
        # preciso de ⇄ estou precisando de
        if w == "preciso" and nxt == "de":
            add(t[:i], ["estou", "precisando"], t[i + 1:])
        # tu falas bem ⇄ falas bem: the ending shows the person; você falls away in a compliment
        if w == "tu" and nxt in ix.tu and i == 0:
            add(t[1:])
        if w == "você" and i == 0 and v.rstrip().endswith("!") and nxt in DOING:
            add(t[1:])
    # existe uma escola no meu bairro
    if "có một" in v and {"tem", "há"} & {low[0], *(low[k] for k in range(1, n - 1) if low[k + 1] in ("um", "uma") and low[0] in IN)}:
        k = next(k for k in range(n) if low[k] in ("tem", "há"))
        if k + 1 < n and low[k + 1] in ("um", "uma") and any(x in IN for x in low[:k] + low[k + 1:]):
            add(t[:k], ["existe"], t[k + 1:])
    # vou de táxi, a way of going said first
    if n > 3 and low[-2] == "de" and low[-1] in VEHICLE and "e" not in low:
        add(t[-2:], t[:-2])


def _polite(vi, x):
    """A question to a stranger may carry por favor, at its end or its start."""
    low = x.lower().split()
    if not vi.rstrip().endswith("?") or {"favor", "você", "tu"} & set(low) or low[0] not in ("onde", "a", "que", "quanto", "cadê") or low[:2] == ["a", "gente"] or not any(m in vi.lower() for m in ("ở đâu", "mấy giờ", "bao nhiêu")):
        return []
    return [f"{x} por favor", f"Por favor {x[0].lower()}{x[1:]}"]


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
        elif j is not None and low[j] in ix.first and "eu" not in low and low[j] not in ("canto",):
            add(t[:i], ["eu"], t[i:])
        elif j is not None and low[j] in ix.plural1 and "nós" not in low and "chúng" in v:
            add(t[:i], ["nós"], t[i:])
    for i, w in enumerate(low):
        nxt = low[i + 1] if i + 1 < n else None
        prev = low[i - 1] if i else None
        # the subject goes after a time or place that stands first: no almoço (nós) conversamos
        if i > max(s, 0) and w in ("eu", "nós") and (k := verb_at(i + 1)) is not None and low[k] in (ix.first if w == "eu" else ix.plural1):
            add(t[:i], t[i + 1:])
        if w == "nós" and (k := verb_at(i + 1)) is not None and low[k] in ix.third_of_1p:
            add(t[:i], ["a", "gente"], t[i + 1:k], [ix.third_of_1p[low[k]]], t[k + 1:])
        if w == "você":
            if question and prev != "e" and prev not in ("com", "de", "para") and nxt:
                add(t[:i], t[i + 1:])
            k = verb_at(i + 1) if nxt and prev not in ix.first else None
            if k is not None:  # tu fala: most of Brazil says tu with the form of você
                add(t[:i], ["tu"], t[i + 1:])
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
            elif prev not in ("oi", "olá") and prev not in POSS and nxt not in ("senhora", "senhor"):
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
        if w in ("ao", "à", "aos", "às") and nxt not in ("meio-dia", "lado", "tarde", "noite", "vezes", "direita", "esquerda") and nxt not in HOUR and not (nxt or "").isdigit() and nxt not in ("domingo", "domingos", "sábado", "sábados") and any(x in GOING for x in low[max(0, i - 2):i]):
            add(t[:i], ["para", SPLIT[w][1]], t[i + 1:])
        if w == "a" and nxt and nxt not in ("gente", "pé") and prev in GOING and t[i + 1][:1].isupper():
            add(t[:i], ["para"], t[i + 1:])
        # estar
        if w in ("estou", "está", "estão") and nxt != "a":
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
        # a person's name with or without its article: a mãe do Bruno, a mãe de Bruno
        if w in ("de", "do", "da") and i > 0 and i + 1 < n and t[i + 1].strip(",.?!") in NAMES:
            f = "da" if t[i + 1].strip(",.?!") in NAMES_F else "do"
            if w in ("de", f):
                add(t[:i], [f if w == "de" else "de"], t[i + 1:])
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
                    if not any(re.search(r"(o|os)$", x) and (x in ADJ or low[i + j] in ("é", "são", "está", "estão")) for j, x in enumerate(low[i + 1:])):
                        add(t[:k + 1], new, t[i + 1:])
        if w in DEICTIC and nxt != "momento":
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
    bare = lambda ph, at: ph[0] in ("sábado", "domingo") and at > 0 and low[at - 1] in IN | {"o", "ao", "até", "de", "do"}
    for ph in TIME + [["às", h] for h in HOUR] + [["às", h, "horas"] for h in HOUR] + [["às", h, "e", "meia"] for h in HOUR] + [["até", "as", h] for h in HOUR]:
        m = len(ph)
        if n > m + 1 and low[-m:] == ph and not bare(ph, n - m) and (not question or low[0] == "vamos") and not (low[-m - 1:-m] and low[-m - 1] in ("ou", "e", "até", "é", "são", "de", "para", "com", "hoje", "amanhã") + (() if ph[0] == "por" else ("horas",)) + (("à",) if ph[0] == "às" else ())) and low[0] not in ("quando",):
            add(t[-m:], t[:-m])
        if n > m + 1 and low[:m] == ph and not question and low[m] not in ("e", "ou", "é", "de", "da", "à", "horas"):
            add(t[m:], t[:m])
        # eu falei ontem com ela; eu ontem falei com ela
        if not question and low[-m:] == ph and n > m + 2 and ph[0] in ("hoje", "ontem", "amanhã", "agora") and m == 1:
            k = next((k for k in range(1, n - m - 1) if low[k] in PREPOSITION and (low[k - 1] in ix.first or low[k - 1] in ix.past)), None)
            if k:
                add(t[:k], t[-m:], t[k:-m])
            if low[0] == "eu" and low[1] in ix.first:
                add(t[:1], t[-m:], t[1:-m])
        if not question and low[:m] == ph and m == 1 and ph[0] in ("hoje", "ontem", "amanhã", "agora") and low[1:2] == ["eu"] and n >= 3 and low[2] in ix.first:
            add(t[1:2], t[:1], t[2:])
    if low[-2:] == ["por", "favor"] and n > 2 and not OPENERS & set(low):
        add(t[-2:], t[:-2])
    if low[:2] == ["por", "favor"] and n > 2:
        add(t[2:], t[:2])
    # questions
    if question and low[0] in ("onde", "quando") and n > 2 and low[1:3] != ["é", "que"]:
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


def expand(x):
    """The forms a hand alternative with choices stands for: '(Me dá/Me dê) (uma/) água' → four sentences."""
    m = re.search(r"\(([^()]*)\)", x)
    if not m:
        return [re.sub(r"\s+([,.?!])", r"\1", re.sub(r"\s+", " ", x)).strip()]
    return list(dict.fromkeys(y for part in m.group(1).split("/") for y in expand(x[:m.start()] + part + x[m.end():])))


REQUEST = ["quero", "eu quero", "queria", "eu queria", "eu gostaria", "gostaria", "vou querer", "eu vou querer"]
ASK = ["me dá", "me dê", "me vê", "me traz", "me traga", "pode me dar", "pode me trazer", "você me dá", "você pode me dar", "poderia me dar", "dá-me", "dê-me", "traz-me", "traga-me"]


def _requests(vi, pt):
    """The ways to ask for a thing (cho tôi, tôi muốn): quero / queria / gostaria de / vou querer, and with cho tôi also
    me dá / me vê / me traz / pode me dar; por favor said or not. Not crossed with the other rules: at most 42 a sentence."""
    v, toks = vi.lower(), re.sub(r"[.,!?;:…]", " ", pt).split()
    low = [x.lower() for x in toks]
    if not any(m in v for m in ("cho tôi", "tôi muốn", "xin")) or "không" in v:
        return []
    polite = low[-2:] == ["por", "favor"]
    if polite:
        toks, low = toks[:-2], low[:-2]
    k = 1 if low[:1] == ["eu"] else 0
    asked = low[k:k + 1] in (["quero"], ["queria"])
    if asked:
        toks, low = toks[k + 1:], low[k + 1:]
    elif not (polite and low and (low[0] in ("um", "uma", "dois", "duas", "água", "meia", "meio", "o", "a", "meu", "minha"))):
        return []
    if not low or low[0] in ("que", "ser", "e") or {"pode", "poderia"} & set(low):
        return []
    drink = {"beber", "tomar"} if "uống" in v or set(low) & DRINKS else {"tomar"} if "sorvete" in low else set()
    act = low[0].endswith("r") and low[0] not in ("lugar",)
    if toks[0] not in NAMES:
        toks[0] = toks[0].lower()
    thing = " ".join(toks)
    out = [f"Por favor {thing}"] + ([] if any(m in v for m in ("xin", "làm ơn", "ạ")) else [thing[0].upper() + thing[1:]]) if polite and not asked else []
    need = "làm ơn" in v
    frames = REQUEST + (ASK if "cho tôi" in v and not act else [])
    for f in frames:
        what = thing
        if f.endswith("gostaria"):
            what = f"{SPLIT_DE.get(low[0], 'de ' + toks[0])} {' '.join(toks[1:])}".strip()
        for tail in ("",) if act else ("", " por favor"):
            if tail or not need or f in ("eu gostaria", "gostaria"):
                x = f"{f} {what}{tail}"
                out.append(x[0].upper() + x[1:])
    if act and low[0] in drink:
        out += [re.sub(rf"\b{low[0]}\b", x, y) for y in list(out) for x in sorted(drink - {low[0]})]
    if not act and drink and not any(x in low for x in ("mais", "cardápio")):
        out += [f"{f[0].upper()}{f[1:]} {x} {thing}{tail}" for f in ("quero", "eu quero", "queria", "eu queria", "eu gostaria de", "gostaria de") for x in sorted(drink) for tail in ("", " por favor")]
    return out + ([f"Por favor {f} {thing}" for f in ("quero", "eu quero", "queria")] if not act else [])


DRINKS = {"água", "café", "chá", "suco", "leite", "cerveja", "vinho", "refrigerante"}
SPLIT_DE = {"o": "do", "a": "da", "os": "dos", "as": "das"}


def dangling(vi, toks):
    """A statement that a moved phrase left without its end: "em fevereiro o carnaval é sempre", "agora em casa estou"."""
    low = [x.lower() for x in toks]
    said = [w for w in low if len(w) > 3]
    if len(low) - low.count("não") > 2 and any(said.count(w) > 1 for w in ("agora", "hoje", "sempre", "favor", "quero", "muito", "também")):
        return True
    if vi.rstrip().endswith("?") or len(low) < 3:
        return False
    if low[-1] == "sempre" and low[0] in ("às", "de", "no", "na", "aos"):
        return True
    if low[-1] in ("eu", "por") or low[-1] == "todo" and low[-2] not in ("corpo", "dia") or any(a == "por" and b == "que" for a, b in zip(low[1:], low[2:])):
        return True
    be = ("é", "são", "está", "estão", "estou", "fica", "ficam")
    return low[-1] in be + ("tem", "há", "de", "em", "com", "para", "e", "que") or low[-1] in ("sempre", "agora") and low[-2] in be


def variants(vi, pt, ix, cap=CAP, spoken=False):
    """Other fair renderings of the key, breadth first, one per lenient form. spoken: also what a Brazilian says and the
    written norm does not (vou no mercado)."""
    if not ADJ:
        for l in ix.lex.values():
            if l["partOfSpeech"] == "adjective":
                ADJ.update(adjective_forms(l["lookupForm"].lower()))
    # Sentences are varied one at a time: a rule must not see the end of one and the start of the next as one row.
    parts = [x for x in re.split(r"(?<=[.!?;]) +", pt.strip()) if x]
    if len(parts) > 1:
        each = [variants(vi, x, ix, max(8, cap // len(parts)), spoken) for x in parts]
        return [" ".join(parts[:i] + [y] + parts[i + 1:]) for i in range(len(parts)) for y in each[i]][:cap]
    # "Não, estou doente" answers no: the word stands apart, or a rule would make "eu não estou doente" of it.
    no = re.match(r"(Não)[,.] (?=.)", pt)
    if no:
        rest = pt[no.end():]
        return [f"{no.group(1)} {x[0].lower() + x[1:] if fold(x.split()[0]) not in NAMES else x}" for x in variants(vi, rest, ix, cap, spoken)]
    # Clauses with a comma are varied as one token row; punctuation is dropped (the grader ignores it).
    start = [w for w in re.sub(r"[.,!?;:…]", " ", pt).split()]
    if start and (start[0].lower() in ix.forms or len(start) > 1 and any(r[0] == start[0].lower() for r in ix.runs)) and start[0].lower() not in NAMES:
        start[0] = start[0].lower()
    seen, queue, out = {fold(pt)}, [start], []
    for x in _requests(vi, pt):
        if fold(x) not in seen:
            seen.add(fold(x))
            out.append(x)
    while queue and len(out) < cap:
        row = queue.pop(0)
        for x in _step(vi, row, ix) + _more(vi, row, ix):
            if not x or any(a.lower() == b.lower() for a, b in zip(x, x[1:])) or dangling(vi, x):
                continue
            f = fold(" ".join(x))
            if f not in seen:
                seen.add(f)
                queue.append(x)
                out.append(_cap(x))
    out = out[:cap]
    for x in [pt] + out[:12]:
        for y in _polite(vi, re.sub(r"[.,!?;:…]", "", x)):
            if fold(y) not in seen:
                seen.add(fold(y))
                out.append(y)
    if spoken:
        for x in [pt] + out:
            y = re.sub(r"\b([Vv]ou|[Vv]ai|[Vv]amos|[Vv]ão|ir|[Ff]ui|[Ff]oi) (ao|à|aos|às) (?!lado|pé|direita|esquerda|uma|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze)", lambda m: f"{m[1]} {dict(ao='no', à='na', aos='nos', às='nas')[m[2]]} ", x)
            if fold(y) not in seen:
                seen.add(fold(y))
                out.append(re.sub(r"[.,!?;:…]", "", y))
    # The pronoun stands before the verb after sempre, não, nunca, também: "sempre me levanto", in Portugal as well.
    out = [x for x in out if not re.search(r"\b(sempre|não|nunca|também)( (eu|ele|ela|você|nós))? \w+-(me|te|se|nos)\b", x.lower())]
    return out


def with_or_without_eu(vi, x, ix):
    """Eu desço / desço, in every accepted wording and not only in the first ones the rules reach."""
    t = re.sub(r"[.,!?;:…]", " ", x).split()
    low = [w.lower() for w in t]
    if "tôi" not in vi.lower() or not t or "e" in low[:2]:
        return []
    k = low.index("eu") if low.count("eu") == 1 else -1
    if 0 <= k < len(t) - 1 and (low[k + 1] in ix.first or low[k + 1] in ("não", "me")):
        return [_cap(t[:k] + t[k + 1:])] if low[k + 1] != "me" else []
    if k < 0 and low[0] in ix.first and not {"você", "ele", "ela", "nós", "gente"} & set(low[:3]):
        return [_cap(["eu", low[0]] + t[1:])]
    return []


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
