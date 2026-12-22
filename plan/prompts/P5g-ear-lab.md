# P5g — Phòng luyện tai (perceptual training with many human voices)

Read `plan/11-BREAKTHROUGHS.md` §1, `plan/research/EVIDENCE.md` E1–E10, `plan/authoring/briefs/<lang>-vi.md` (known difficulties), `scripts/lib/audio-*.ts`, `.github/workflows/audio.yml`, `release/ASSET_DELIVERY.md`. Branches `phase-5/ear-source`, then `phase-5/ear-lab`. Feature behind a capability flag.

## Session A — the voice source (a spike with a stop rule)
A dispatch workflow `human-speech-source.yml` (the cloud VM cannot reach these hosts and has 30 GB of disk; the runner can). Use `scripts/ci/fetch.sh`, pinned size and hash, `timeout-minutes`, and extract from the stream only what is needed.
1. Corpora, licence read on the source page and recorded in `content/sources/registry.json`:
   - ko: Zeroth-Korean, <https://www.openslr.org/40/>, CC BY 4.0, 10 GB
   - zh: AISHELL-3, <https://www.openslr.org/93/>, Apache-2.0, 19 GB
   - en: LibriSpeech dev/test-clean first (small; confirm licence on its OpenSLR page), then MLS
   - fr, de, es, it, pt: MLS, <https://www.openslr.org/94/>, CC BY 4.0
   - ja: none found clean. Common Voice is CC0 but its download page forbids re-sharing the dataset and needs an account, so it is **out** unless the owner gets a written answer. Use the Kokoro voices already allowlisted, labelled synthetic (E8).
2. For each contrast, find words or short phrases said by many speakers; word times from Whisper (already in the audit); cut with margins, level, encode with the existing Opus recipe; ASR must hear the target; reject clipped, noisy or overlapping clips.
3. No voice cloning, no speaker names or ids in the app beyond the attribution the licence asks for.
4. Report `content/reports/ear-source.json`: per contrast, items, speakers, women and men, pass rate, bytes.

**Go:** at least 3 contrasts in ko and 2 in zh, each with ≥ 24 items and ≥ 6 speakers (≥ 2 women, ≥ 2 men), after QA. **Stop rule:** if words cut from sentences fail QA in more than half the cases, train on the whole short utterance and ask which word was in it; if that fails too, ship only the synthetic-voice version for en, zh and ja, and write why.
Also measure, for ko only: how many Zeroth sentences are ≥ 95 % covered by the A1–A2 course words. If there are 100 or more, open a follow-up to give ko-vi bundled, gradable listening without a paid voice (checklist B2).

## Session B — the engine (`src/lib/ear/`, pure, tested first)
- Data: `content/<lang>/ear/contrasts.json`: id, the categories with a Vietnamese explanation, items (target, foil, clips by speaker), held-out flags. First lists are hypotheses from the briefs; the diagnostic decides what a learner trains. Suggested: ko plain/tense/aspirated, ㅅ/ㅆ, ㅓ/ㅗ; zh tone 2/3, 1/4, zh-ch-sh/z-c-s; en final consonants, /ɪ iː/, /θ t/, /æ ɛ/; ja long/short vowels, small っ, pitch; fr nasal vowels, y/u; de ü/u, ö/o, ich/ach; es r/rr; it double consonants; pt open/closed vowels.
- **Diagnostic:** 12 trials per contrast, no feedback. Offer only contrasts below 85 %.
- **Training:** identification (hear one, choose the category). A session is one contrast, about 60 trials, never more than 10 minutes, at most one a day. Speakers in blocks of 10 until 80 % over the last 20 trials, then mixed; under 60 %, back to blocks.
- **Feedback:** at once. Correct: a short sign. Wrong: replay the clip, the same speaker's other category if it exists, the clip again. Never only a colour.
- **Held out:** one woman and one man plus 20 % of the items never appear in training. A probe without feedback before, after session 6, and 30 days later. The learner sees **the probe** result, per contrast, as "trước → sau".
- Stop offering a contrast after 9 sessions or when the probe passes 90 %; say plainly if it did not improve.
- Results never touch FSRS, XP-based claims or the CEFR estimate (extend the import-graph test). Persisted shape: numbered migration, fixture, backup round trip.

## Session C — screens and content
A card in Luyện tập and at most one suggestion a week in Today. Vietnamese explanations of where the tongue and the breath go, one screen per contrast, written with `STYLE-vi.md` and reviewed under D-10. Attribution in Licences. Audio inside the language's 12 MB budget. Works with sound off by saying it needs sound. TalkBack labels must not give the answer.

## Definition of Done
Source report and registry committed; engine tests including a simulated weak and a simulated strong learner; Maestro flow for one contrast on both API levels; honest wording checked against E3 and E8; `docs/USER_GUIDE.md`, `KNOWN_LIMITATIONS.md`, report `plan/reports/P5g.md`; every check green.
