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


def reading(rid, kind, title, blocks, objs, glossary, units, reserved=False):
    text = " ".join(blocks)
    for x in glossary:
        if x["surface"].lower() not in text.lower():
            sys.exit(f"{rid}: glossary word {x['surface']} is not in the text")
    out = {"id": f"pt.read.{rid}", "kind": kind, "title": title, "blocks": [{"kind": "paragraph", "text": b} for b in blocks], "objectiveRefs": [f"pt.obj.{o}" for o in objs],
           "lexemeRefs": refs(text), "supportGlossary": glossary, "sourceRef": "original-project", "authoringSpec": {"informationUnits": units, "inferenceDemand": "locate"}}
    if reserved:
        out["reserved"] = True
    return out


def clip(cid, kind, segs, objs, units=1, reserved=False):
    out = {"id": f"pt.clip.{cid}", "kind": kind, "segments": [{"speaker": s, "text": t} for s, t in segs], "objectiveRefs": [f"pt.obj.{o}" for o in objs], "lexemeRefs": refs(" ".join(t for _, t in segs)),
           "sourceRef": "original-project", "authoringSpec": {"informationUnits": units, "inferenceDemand": "locate"}, "scoredPlaybackPolicy": {"maxPlays": 2, "rate": 1}}
    if reserved:
        out["reserved"] = True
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


def speech(slug, family, objs, kind, instruction, target, variants=(), facts=(), emoji=None, concepts=None, refused=None, reserved=False, vi=None):
    """One speech item and its model clip. instruction: (vi, en) or None for a repetition; vi: the Vietnamese of the target,
    which lets pt_text.variants add the regular renderings (without the pronoun, tu, a gente …)."""
    rep = kind == "repetition"
    bare = re.sub(r"[.!]$", "", target)
    accepted = [bare] + list(variants)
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
    return item, clip(clip_id, "word_phrase", [("A", target)], objs, reserved=reserved)


# ---- writing
GREET = ["oi", "olá", "bom dia", "boa tarde", "boa noite", "caro", "cara", "querido", "querida", "prezado", "prezada", "e aí"]
CLOSE = ["tchau", "até logo", "até sábado", "até domingo", "até amanhã", "até mais", "até lá", "até já", "até breve", "até", "um abraço", "abraços", "abraço", "um beijo", "beijos", "beijo", "obrigado", "obrigada", "atenciosamente", "cordialmente"]


def forms(*parts):
    """Every phrase made of one choice per part ('a|b' = a or b, '' = nothing): forms('moro|vivo', 'em Hanói')."""
    out = [""]
    for p in parts:
        out = [f"{a} {b}".strip() for a in out for b in p.split("|")]
    return list(dict.fromkeys(out))


def slot(sid, vi, en, variants, cue=False, repeatable=False, refused=None):
    s = {"id": sid, "description": pair(vi, en), "variants": list(dict.fromkeys(v.strip() for v in variants)), "cueProvided": cue}
    if repeatable:
        s["repeatable"] = True
    if refused:
        s["refused"] = refused
    return s


GREETING = slot("greeting", "lời chào", "a greeting", GREET, repeatable=True)
CLOSING = slot("closing", "lời chào kết hoặc cảm ơn", "a closing or thanks", CLOSE, repeatable=True)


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
def scenario(slug, family, objs, title, goal, steps, end, miss, voice="B", reserved=False):
    """A conversation: every step is the partner's line, a simpler wording of it, what the learner has to say (vi, en), the
    accepted answers, and the things a freer answer has to hold. A wrong answer brings the simpler wording once, then the
    conversation ends. Returns the scenario and its clips."""
    base, clips, nodes = f"ix_{slug}", [], {}

    def say(suffix, text):
        clips.append(clip(f"{base}_{suffix}", "message", [(voice, text)], objs, reserved=reserved))
        return f"pt.clip.{base}_{suffix}"

    nodes["t_miss"] = {"kind": "terminal", "id": "t_miss", "outcome": "goal_not_met", "text": miss, "clipId": say("miss", miss)}
    for i, step in enumerate(steps):
        line, simple, prompt, intent, variants, concepts = step[:6]
        refused = step[6] if len(step) > 6 else None
        nxt = f"p{i + 1}" if i + 1 < len(steps) else "t_ok"
        first, again = say(str(i), line), say(f"{i}_s", simple)
        seen, accepted = set(), []
        for v in variants:
            for x in [v] + pt_text.variants(prompt[0], v, IX, 40)[:8]:
                x = re.sub(r"[.!?]+$", "", x.strip())
                if pt_text.fold(x) not in seen:
                    seen.add(pt_text.fold(x))
                    accepted.append(x)
        expected = {"intent": intent, "acceptedVariants": accepted[:40], **({"requiredConcepts": concepts} if concepts else {}), **({"refusedConcepts": refused} if refused else {}), "next": nxt}
        nodes[f"p{i}"] = {"kind": "partner", "id": f"p{i}", "text": line, "clipId": first, "rephraseText": simple, "rephraseClipId": again, "next": f"l{i}"}
        nodes[f"l{i}"] = {"kind": "learner", "id": f"l{i}", "prompt": pair(*prompt), "expected": [expected], "noMatchNext": f"r{i}", "scored": True}
        nodes[f"r{i}"] = {"kind": "partner", "id": f"r{i}", "text": simple, "clipId": again, "next": f"l{i}b"}
        nodes[f"l{i}b"] = {"kind": "learner", "id": f"l{i}b", "prompt": pair(*prompt), "expected": [expected], "noMatchNext": "t_miss", "scored": False}
    nodes["t_ok"] = {"kind": "terminal", "id": "t_ok", "outcome": "goal_met", "text": end, "clipId": say("end", end)}
    return {"id": f"pt.scenario.{slug}", "title": pair(*title), "goal": pair(*goal), "taskFamily": family, "objectiveRefs": [f"pt.obj.{o}" for o in objs], "startNodeId": "p0", "nodes": nodes,
            "support": {"allowRepeat": True, "allowRephrase": True}, "reserved": reserved, "sourceRef": "original-project"}, clips
