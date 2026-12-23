"""Records of the pt-vi layers (readings, clips, speech items, writing tasks, scenarios): the shared fields, the lexemes a
text holds (pt_text.Index) and put(), which writes them to content/pt/_drafts/<step>/OUTPUT.jsonl. pt-pipeline.sh removes
the five files first; put() replaces records of the same id, so one generator can be run again on its own."""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pt_text  # noqa: E402

ROOT = sys.argv[1]
IX = pt_text.Index(*pt_text.load(ROOT))


def refs(text):
    return [f"pt:w:{s}" for s in sorted(IX.ids(text)) if not IX.lex[s].get("variety")]


def gl(surface, vi, en):
    return {"surface": surface, "gloss": {"vi": vi, "en": en}}


def reading(rid, kind, title, blocks, objs, glossary, units):
    text = " ".join(blocks)
    for x in glossary:
        if x["surface"].lower() not in text.lower():
            sys.exit(f"{rid}: glossary word {x['surface']} is not in the text")
    out = {"id": f"pt.read.{rid}", "kind": kind, "title": title, "blocks": [{"kind": "paragraph", "text": b} for b in blocks], "objectiveRefs": [f"pt.obj.{o}" for o in objs],
           "lexemeRefs": refs(text), "supportGlossary": glossary, "sourceRef": "original-project", "authoringSpec": {"informationUnits": units, "inferenceDemand": "locate"}}
    if title is None:
        del out["title"]
    return out


def clip(cid, kind, segs, objs, units=1):
    out = {"id": f"pt.clip.{cid}", "kind": kind, "segments": [{"speaker": s, "text": t} for s, t in segs], "objectiveRefs": [f"pt.obj.{o}" for o in objs], "lexemeRefs": refs(" ".join(t for _, t in segs)),
           "sourceRef": "original-project", "authoringSpec": {"informationUnits": units, "inferenceDemand": "locate"}, "scoredPlaybackPolicy": {"maxPlays": 2, "rate": 1}}
    return out


FW, AN, INFO, DI, NUM = "listening.familiar_words", "listening.announcements", "listening.short_info", "listening.short_dialogues", "numbers.0_100"


def put(step, rows):
    path = f"{ROOT}/content/pt/_drafts/{step}/OUTPUT.jsonl"
    os.makedirs(os.path.dirname(path), exist_ok=True)
    new = {r["id"] for r in rows}
    if len(new) != len(rows):
        sys.exit(f"{step}: an id is written twice")
    old = [json.loads(x) for x in open(path, encoding="utf-8")] if os.path.exists(path) else []
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.writelines(json.dumps(r, ensure_ascii=False) + "\n" for r in [o for o in old if o["id"] not in new] + rows)


def pair(vi, en):
    return {"vi": vi, "en": en}


def surface_ids(slugs):
    for x in slugs:
        if x not in IX.lex:
            sys.exit(f"no lexeme {x}")
    return [f"pt:w:{x}" for x in slugs]


# ---- what a free answer has to hold, shared by the lessons and the checks
VIETNAM = ["Vietnã", "Vietnam", "Vietname", "Viet Nam"]
# "I am from Vietnam": the country in any spelling and a word that makes it one's origin; living there is another sentence.
# "Falo vietnamita" and "sou casada com um vietnamita" say something else.
CITIZEN = ["sou vietnamita", "nacionalidade é vietnamita", "nacionalidade vietnamita", "somos vietnamitas"]
FROM = [VIETNAM + CITIZEN, ["sou", "venho", "vim", "nasci", "meu país é", "país é", "nacionalidade", "origem é"]]
FROM_NO = [f"{v} no {c}" for v in ("moro", "vivo", "trabalho", "morava") for c in VIETNAM]
THANKS = ["brigado", "brigada", "agradecido", "agradecida", "obrigado", "obrigada", "valeu", "agradeço", "obrigadão"]
# Saying yes to an offer.
ACCEPT = ["quero", "sim", "claro", "com certeza", "prazer", "aceito", "adoraria", "gostaria", "pode ser", "vamos", "posso", "está bem", "está bom", "tá bom", "tá bem", "tudo bem", "ótimo", "ótima", "legal", "boa ideia", "que bom", "beleza", "eu vou", "vou sim", "combinado", "perfeito", "bora", "por que não"]
# Saying goodbye; the forms with a day are the item's own.
GOODBYE = ["tchau", "até logo", "até mais", "até a próxima", "até a volta", "até a próxima semana", "até semana que vem", "até a semana que vem", "um beijão", "um abração", "fico à sua espera", "fico à tua espera", "saudades", "saudade", "até breve", "até já", "vejo você", "te vejo", "a gente se vê", "nos vemos", "adeus", "falou", "tenha um", "tenham um", "tenha uma", "tenham uma", "fui"]
CARD = ["cartão", "débito", "crédito", "maquininha", "maquininha de cartão", "multibanco"]
MINUTES = ["meia", "um quarto", "cinco", "dez", "quinze", "vinte", "trinta", "quarenta", "quarenta e cinco", "cinquenta"]


def wrong_minutes(hour):
    """'nove e meia', 'nove horas e quinze': the hour alone was asked for."""
    return [f"{h} e {m}" for h in (hour, f"{hour} horas") for m in MINUTES] + [f"{hour} horas e {m}" for m in ["um minuto", "uma", "dois", "três", "quatro", "seis", "sete", "oito", "nove"]] + [f"para as {hour}", f"vinte e {hour}", f"trinta e {hour}"] + [f"{m} para" for m in ("cinco", "dez", "quinze", "vinte", "um quarto")]


# "Quarenta reais e noventa": another price than the one on the card.
CENTS = ["cinco", "dez", "quinze", "vinte", "vinte e cinco", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa", "noventa e nove"]


def wrong_cents(amount):
    return [f"{amount} reais e {c}" for c in CENTS] + [f"{amount} e {c}" for c in CENTS] + ([f"{amount} e {u}" for u in ["um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"]] if amount.endswith("nta") else [])


# "Meu pai tem duas irmãs" does not say how many the speaker has.
def others_have(*what):
    return [f"{p} tem {w}" for w in what for p in ("pai", "mãe", "marido", "esposa", "mulher", "amigo", "amiga", "irmão", "irmã", "filho", "filha", "namorado", "namorada", "professor", "professora", "ele", "ela", "você")] + [f"{p} {w}" for w in what for p in ("tinha", "têm")]


def clock(hour, evening):
    """The concepts and the refusals of 'it is nine o'clock': clock('nove', 'vinte e uma')."""
    return {"concepts": [[f"são {hour}", f"{hour} horas", f"{hour} em ponto", f"{hour} da", f"{evening} horas", f"são {evening}"]], "refused": wrong_minutes(hour) + [f"{hour} e {u}" for u in ["um", "uma", "dois", "duas"] + UNITS[2:]] + [f"{evening} {m}" for m in [f"e {x}" for x in MINUTES] + (["e um", "e uma", "e dois", "e duas"] + [f"e {x}" for x in UNITS[2:]] if evening == "vinte" else [])]}


# A form and its natural neighbours: who may say "posso pagar" may say "poderia pagar" and "consigo pagar".
NEIGHBOURS = {"posso": ["poderia", "podia", "podemos", "poderíamos", "consigo", "conseguiria", "gostaria de", "queria"], "beber": ["tomar"], "tomar": ["beber"], "bebo": ["tomo"], "tomo": ["bebo"],
              "livre": ["disponível", "à disposição"], "estou livre": ["estou disponível"], "com certeza": ["certamente", "com prazer", "sem problema", "sem problemas", "ok", "tranquilo"], "doente": ["gripe", "um resfriado"]}


def wider(xs):
    return list(dict.fromkeys(list(xs) + [y for x in xs for y in NEIGHBOURS.get(x, ())]))


UNITS = ["um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"]


def whole_number(concepts):
    """"dois filhos" is not "vinte e dois filhos": the refusals for concepts that open with a number of one digit."""
    said = [c for group in concepts for c in group]
    one = [c for c in said if c.split()[0] in UNITS + ["uma", "duas"] and not any(o.endswith(f" e {c}") for o in said)]
    return [f"{t} e {c}" for c in one for t in ("vinte", "trinta", "quarenta", "cinquenta")]


def digits(xs):
    """'1 irmã', '2 irmãs' beside uma and duas: the graders spell a lone digit in the masculine."""
    out = []
    for x in xs:
        out.append(x)
        if re.search(r"\bduas\b|^uma\b", x) and not re.search(r"\b(uma|duas) horas?\b", x):  # "2 horas" is read as duas horas already
            out.append(re.sub(r"^uma\b", "1", re.sub(r"\bduas\b", "2", x)))
    return out


def third(xs):
    """The things said about somebody else, once also behind ele and ela: a task about a third person names one in its
    expected texts, so that the graders do not leave out "Ela trabalha num hospital" (languages/other-person.ts)."""
    return list(xs) + [f"{p} {xs[0]}" for p in ("ele", "ela")]


def speech(slug, family, objs, kind, instruction, target, variants=(), facts=(), emoji=None, concepts=None, refused=None, reserved=False, vi=None):
    """One speech item and its model clip. instruction: (vi, en) or None for a repetition; vi: the Vietnamese of the target,
    which lets pt_text.variants add the regular renderings (without the pronoun, tu, a gente …)."""
    rep = kind == "repetition"
    if not rep and not concepts:
        sys.exit(f"{slug}: a production item needs concepts, or only the listed sentences pass")
    concepts = concepts and [digits(wider(slot_)) for slot_ in concepts]
    bare = re.sub(r"[.!]$", "", target)
    accepted = [bare] + list(variants)
    # "Say that the cat is white": the picture shows it, so "Ele é branco" names it well enough.
    shown = re.match(r"(O|A|Os|As) \w+ (é|está|são|estão) ", bare)
    if not rep and shown and kind == "picture_prompt":
        accepted.insert(1, {"O": "Ele", "A": "Ela", "Os": "Eles", "As": "Elas"}[shown[1]] + bare[shown.start(2) - 1:])
    if concepts:
        refused = list(refused or []) + whole_number(concepts) or None
    if not rep:
        for base in [bare] + list(variants)[:3]:
            accepted += pt_text.variants(vi, base, IX, 60)[:10] if vi else []
    seen, out = set(), []
    for v in accepted:
        k = pt_text.fold(v)
        if k not in seen:
            seen.add(k)
            out.append(re.sub(r"[.!]$", "", v))
    prompt = {"instruction": pair(*(instruction or ("Nghe, rồi tự nói lại.", "Listen, then say it yourself.")))}
    if facts:
        prompt["cueFacts"] = [{"label": pair(a, b), "value": v} for a, b, v in facts]
    if emoji:
        prompt["cueEmoji"] = emoji
    lex = refs(target)
    clip_id = f"model_{slug}"
    item = {"id": f"pt.speak.{slug}", "taskFamily": family, "elicitationType": kind, "prompt": prompt, "target": target, "acceptedVariants": out[:24], "objectiveRefs": [f"pt.obj.{o}" for o in objs],
            "lexemeRefs": lex, "evidenceLexemeRefs": [] if rep else lex, "assistancePolicy": {"allowContextualBias": rep, "revealTargetAfterAttempts": None if rep or reserved else 2},
            "scoredEligibility": not rep, "modelAudioRef": f"pt.clip.{clip_id}", "recognitionLocale": "pt-BR", "allowedAttempts": 2, "reserved": reserved, "sourceRef": "original-project"}
    if concepts:
        item["requiredConcepts"] = concepts
    if refused:
        item["refusedConcepts"] = refused
    return item, clip(clip_id, "word_phrase", [("A", target)], objs)


# ---- writing
GREET = ["fala", "opa", "oi", "oii", "oiii", "oie", "alô", "salve", "olá", "bom dia", "boa tarde", "boa noite", "caro", "cara", "querido", "querida", "prezado", "prezada", "e aí"]
CLOSE = [f"até {d}" for d in ("segunda", "terça", "quarta", "quinta", "sexta")] + [f"até {d} feira" for d in ("segunda", "terça", "quarta", "quinta", "sexta")] + ["a gente se vê", "nos vemos", "nos vemos lá", "te vejo lá", "te vejo", "vejo você", "a gente se encontra", "tchau", "até logo", "até sábado", "até domingo", "até amanhã", "até mais", "até lá", "até já", "até breve", "até", "um abraço", "abraços", "abraço", "abração", "saudades", "saudade", "fico à sua espera", "fico à tua espera", "beijão", "beijinho", "beijinhos", "bjs", "bj", "abs", "saudações", "cumprimentos", "com carinho", "te espero", "espero você", "espero por você", "nos falamos", "a gente se fala", "até a próxima", "fica bem", "fique bem", "se cuida", "um beijo", "beijos", "beijo", "obrigado", "obrigada", "valeu", "falou", "a gente conversa", "me escreve", "me escreva", "me responde", "me responda", "me avisa", "me avise", "me liga", "me ligue", "atenciosamente", "cordialmente"]


def forms(*parts):
    """Every phrase made of one choice per part ('a|b' = a or b, '' = nothing): forms('moro|vivo', 'em Hanói')."""
    out = [""]
    for p in parts:
        out = [f"{a} {b}".strip() for a in out for b in p.split("|")]
    return list(dict.fromkeys(out))


def pattern(*groups, none=(), **flags):
    """One sentence that holds a wording of every group and none of `none` (WritingSentencePatternSchema)."""
    return {"all": [list(dict.fromkeys(g)) for g in groups], **({"none": list(none)} if none else {}), **flags}


def slot(sid, vi, en, variants, cue=False, repeatable=True, refused=None, sentences=None):
    """repeatable: the wordings of a slot are one fact, so a note may say it twice ("Vamos ao bar? O bar é bom.")."""
    # estar + gerund also as Portugal says it: está trabalhando, está a trabalhar
    variants = list(variants) + [re.sub(r"\b(est\w+) (\w+)ndo\b", r"\1 a \2r", v) for v in variants if re.search(r"\best\w+ \w+ndo\b", v)]
    s = {"id": sid, "description": pair(vi, en), "variants": list({pt_text.fold(v): v for v in reversed(digits([v.strip() for v in variants]))}.values())[::-1], "cueProvided": cue}
    if repeatable:
        s["repeatable"] = True
    if refused:
        s["refused"] = refused
    if sentences:
        s["sentences"] = sentences
    return s


GREETING = slot("greeting", "lời chào", "a greeting", GREET, repeatable=True)
# A note may open with the bare name: "Pedro, o trem sai às nove."
GREETING_TO = lambda name: slot("greeting", "lời chào", "a greeting", GREET + [name], cue=True, repeatable=True)
CLOSING = slot("closing", "lời chào cuối tin nhắn hoặc lời cảm ơn", "a closing or thanks", CLOSE, repeatable=True)


NAME = lambda n: slot("name", "tên của bạn", "your name", forms("me chamo|chamo me|me chamam de|nome é|eu sou|eu sou a|eu sou o|sou a|sou o|sou", n) + [f"{n} é meu nome", f"{n} é o meu nome"], repeatable=True)
AGE = lambda n: slot("age", "tuổi của bạn", "your age", [f"tenho {n} anos", f"{n} anos", f"idade é {n}", f"tenho {n}"], repeatable=True, refused=[f"{n} filhos", f"{n} reais"])
COUNTRY = slot("from", "bạn đến từ đâu", "where you are from", forms("sou|venho|vim|eu sou|cheguei", "do vietnã|do vietnam|do vietname|do viet nam|de hanói|de huế") + ["vietnamita"] + forms("nasci no|país é o|de hanói no|de huế no", "vietnã|vietnam|vietname") + forms("nasci em|sou de|venho de|vim de", "hanói|huế|saigon|da nang", "vietnã|vietnam|vietname|no vietnã|no vietnam"), repeatable=True)


def CITY(c, article=None):
    """article: the city's own article ('o' Recife), used beside the bare name."""
    joined = {"o": f"|no {c}|na cidade do {c}|aqui no {c}|perto do {c}"}.get(article, "")
    return slot("city", "thành phố bạn sống", "the city you live in", forms("moro|vivo|estou morando|moro agora|vivo agora|agora estou|estou agora|moramos|vivemos", f"em {c}|na cidade de {c}|aqui em {c}|perto de {c}{joined}") + [f"minha cidade é {c}", f"minha cidade agora é {c}"], repeatable=True)


def writing(slug, family, objs, instruction, slots, model, facts=(), size=(3, 30), verbs=None, fields=None, reserved=False):
    rubric = {"requiredSlots": slots, "minTokens": size[0], "maxTokens": size[1]}
    if verbs:
        rubric["requireSentenceVerbs"] = verbs
    t = {"id": f"pt.write.{slug}", "taskFamily": family, "mode": "guided", "instruction": pair(*instruction)}
    if facts:
        t["cueFacts"] = [{"label": pair(a, b), "value": v} for a, b, v in facts]
    if fields:
        t["formFields"] = [{"id": a, "label": b, "slotId": c} for a, b, c in fields]
    t.update({"rubric": rubric, "modelAnswers": [model], "objectiveRefs": [f"pt.obj.{o}" for o in objs], "lexemeRefs": refs(model), "scoredEligibility": reserved, "reserved": reserved, "sourceRef": "original-project"})
    return t


# ---- conversations
def scenario(slug, family, objs, title, goal, steps, end, miss, voice="B", reserved=False, goes_on=False):
    """A conversation: every step is the partner's line, a simpler wording of it, what the learner has to say (vi, en), the
    accepted answers, and the things a freer answer has to hold. A wrong answer brings the simpler wording once, then the
    conversation ends; goes_on: an examiner asks the next question, so that one turn never costs the rest. Returns the scenario
    and its clips."""
    base, clips, nodes = f"ix_{slug}", [], {}

    def say(suffix, text):
        clips.append(clip(f"{base}_{suffix}", "message", [(voice, text)], objs))
        return f"pt.clip.{base}_{suffix}"

    nodes["t_miss"] = {"kind": "terminal", "id": "t_miss", "outcome": "goal_not_met", "text": miss, "clipId": say("miss", miss)}
    for i, step in enumerate(steps):
        line, simple, prompt, intent, variants, concepts = step[:6]
        refused = step[6] if len(step) > 6 else None
        if not concepts:
            sys.exit(f"{slug}/l{i}: a step needs concepts, or only the listed sentences pass")
        concepts = [digits(wider(slot_)) for slot_ in concepts]
        refused = list(refused or []) + whole_number(concepts) or None
        nxt = f"p{i + 1}" if i + 1 < len(steps) else "t_ok"
        first, again = say(str(i), line), say(f"{i}_s", simple)
        seen, accepted = set(), []
        for v in variants:
            for x in [v] + [y for y in pt_text.variants(prompt[0], v, IX, 40) if "tu" not in pt_text.fold(y).split()][:3]:  # one form of address in a conversation
                x = re.sub(r"[.!?]+$", "", x.strip())
                if pt_text.fold(x) not in seen:
                    seen.add(pt_text.fold(x))
                    accepted.append(x)
        expected = {"intent": intent, "acceptedVariants": accepted[:30], **({"requiredConcepts": concepts} if concepts else {}), **({"refusedConcepts": refused} if refused else {}), "next": nxt}
        # A looser reading of the same answer, which refuses what answers another question: (one variant, concepts, refused).
        wide = [{"intent": f"{intent}_{k + 2}", "acceptedVariants": [say_], "requiredConcepts": [digits(wider(c)) for c in need], "refusedConcepts": no, "next": nxt} for k, (say_, need, no) in enumerate(step[7] if len(step) > 7 else [])]
        nodes[f"p{i}"] = {"kind": "partner", "id": f"p{i}", "text": line, "clipId": first, "rephraseText": simple, "rephraseClipId": again, "next": f"l{i}"}
        nodes[f"l{i}"] = {"kind": "learner", "id": f"l{i}", "prompt": pair(*prompt), "expected": [expected, *wide], "noMatchNext": f"r{i}", "scored": True}
        nodes[f"r{i}"] = {"kind": "partner", "id": f"r{i}", "text": simple, "clipId": again, "next": f"l{i}b"}
        nodes[f"l{i}b"] = {"kind": "learner", "id": f"l{i}b", "prompt": pair(*prompt), "expected": [expected, *wide], "noMatchNext": nxt if goes_on and nxt != "t_ok" else "t_miss", "scored": False}
    nodes["t_ok"] = {"kind": "terminal", "id": "t_ok", "outcome": "goal_met", "text": end, "clipId": say("end", end)}
    return {"id": f"pt.scenario.{slug}", "title": pair(*title), "goal": pair(*goal), "taskFamily": family, "objectiveRefs": [f"pt.obj.{o}" for o in objs], "startNodeId": "p0", "nodes": nodes,
            "support": {"allowRepeat": True, "allowRephrase": True}, "reserved": reserved, "sourceRef": "original-project"}, clips
