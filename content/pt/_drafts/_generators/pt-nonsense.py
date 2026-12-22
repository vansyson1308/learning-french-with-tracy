"""Broken sentences among everything pt-vi accepts. Flags two finite verbs without a connector (2V), a statement that ends in a
word that asks for more (END), an article or a preposition before a verb (DET, PREP), a word said twice (REP) and a fronted "de" (START).
A flagged sentence that was read and is good stands in review/flagged-read.txt; one that is not there stops the pipeline: read it,
then tighten the rule that made it (pt_text.py) or add it with `accept`.
usage: python3 -I content/pt/_drafts/_generators/pt-nonsense.py <repo root> [accept]
"""
import glob, json, os, re, sys

root = sys.argv[1]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pt_text as T

ix = T.Index(*T.load(root))
B = f"{root}/content/pt/_drafts/"
READ = B + "review/flagged-read.txt"
S = {}


def walk(o, prompt=""):
    if isinstance(o, dict):
        prompt = o.get("prompt") or prompt
        for k in ("alternatives", "acceptedVariants"):
            for a in (o.get(k) or []) if o.get("direction") != "targetToNative" else []:
                S.setdefault(a if isinstance(a, str) else " ".join(a), prompt)
        for v in o.values():
            walk(v, prompt)
    elif isinstance(o, list):
        for v in o:
            walk(v, prompt)


for f in sorted(glob.glob(B + "staged/content/**/*.json", recursive=True)):
    if "lexicon" not in f:
        with open(f, encoding="utf-8") as h:
            walk(json.load(h))
with open(f"{root}/content/pt/lexicon/derived/morphology.json", encoding="utf-8") as h:
    m = json.load(h)["verbs"]
known={l['lookupForm'].lower() for l in ix.lex.values() if l['partOfSpeech']=='verb'}
FIN=set()
for v in m:
    if v['lemma'] in known:
        for r in v['rows']:
            if r['infoVer'].split(':')[0] in('ind','sub','imp') and r['infoVer'].split(':')[1][:3] in('pre','pas','imp') and ' ' not in r['mot']: FIN.add(r['mot'].lower())
FIN|={'tô','tá','tão','é','és','está','estou','são','sou','somos','estás','põe','quer','queres'}
FIN-={'para','casa','como','uma','fale','sala','conta','nada','dança','sobre','entre','cedo','caro','cara','este','visto','comida','bebida','sinto','porta','amo','segundo','desse','banho','compras','compra','volta','ajuda','sente','limpo','limpa','livre','vista','viagem','jogo','trabalho','estudo','uso','preço','perto','desculpe','desculpa','acordo','almoço','passe','ir','ser','for','foram','fora','trás','dias','tão','cor','era','vira','nota','troco','pesca','praia','leve','rua','minha','meia','segunda','quarta','sexta','quinta','canto','selo','corte','parte','pare','bem','são','sua','suas','ria','via','vias','vale','dê','deu','dá','gosto','porto','falta','cansado','sentido','ido'}|set(x for x in('dá','deu','dê','são'))
FIN|={'dá','são'}
CONN={'que','e','mas','porque','se','quando','onde','como','ou','então','por','cadê','quem','porém','quanto','sim','não','também','qual','oi','olá','obrigado','obrigada','desculpe','certo','né'}
END={'é','está','são','estão','estou','tô','tá','fica','ficam','tem','de','do','da','o','a','os','as','um','uma','em','no','na','com','para','pra','pro','que','e','mas','muito','meu','minha','seu','sua','ao','à','às','sempre','há','num','numa','nem','se','me','te','por'}


def flags(s,q):
    w=[x.lower() for x in T.words(s)]; f=[]
    v=[i for i,x in enumerate(w) if x in FIN]
    for a,b in zip(v,v[1:]):
        mid=w[a+1:b]
        if not set(mid)&CONN and not re.search(r'[.!?,;]',s): f.append('2V'); break
    if not q and w[-1] in END and not(w[-1]=='sempre' and w[-2] not in('é','está')): f.append('END')
    for a,b in zip(w,w[1:]):
        if a in('o','a','os','as','um','uma','meu','minha','do','da','no','na','num','numa','ao') and (b in FIN and b not in('pode','vai') or b in('o','os','um','uma','de','em','no','na')): f.append('DET')
        if a in('de','em','com','para','pra') and b in FIN: f.append('PREP')
        if a==b: f.append('REP')
    if w[0] in('de','que','da','do') : f.append('START')
    return f


found = {s: flags(s, "?" in p or "?" in s) for s, p in S.items() if s.strip()}
found = {s: f for s, f in found.items() if f}
if sys.argv[2:] == ["accept"]:
    with open(READ, "w", encoding="utf-8", newline="\n") as h:
        h.writelines(s + "\n" for s in sorted(found))
with open(READ, encoding="utf-8") as h:
    read = set(h.read().split("\n"))
new = {s: f for s, f in found.items() if s not in read}
for s, f in new.items():
    print(f"flagged, not read yet: {s!r} {','.join(dict.fromkeys(f))}", file=sys.stderr)
print(f"{len(S)} accepted sentences, {len(found)} flagged, {len(new)} not read yet")
sys.exit(1 if new else 0)
