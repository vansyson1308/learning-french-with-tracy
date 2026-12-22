# P5g session A: the voice source

State 2026-12-22, branch `phase-5/ear-source`. Built: `.github/workflows/human-speech-source.yml`, `scripts/ear-source.ts`, `scripts/ear-word-times.py`, `scripts/ci/ear-download.sh`, the choices in `scripts/lib/ear/` (tests: `scripts/__tests__/ear-source.test.ts`). Nothing here has run on a GitHub runner yet; everything measured below was measured with the same commands on the development VM.

## Corpora

The hosts answered from this VM on 2026-12-22 (the milestone prompt assumed they would not): `www.openslr.org`, `openslr.trmal.net`, `openslr.elda.org`, `dl.fbaipublicfiles.com` (files only), `huggingface.co`. No connection: `us.openslr.org`. Refused by the proxy (403): `storage.googleapis.com/zeroth_project`, `github.com/goodatlas/zeroth`. After some 35 GB `openslr.elda.org` reset connections for a while; the downloader then goes on to the next mirror.

| Corpus | Licence, and who says so | Size, date | Hash | Not known |
|---|---|---|---|---|
| Zeroth-Korean (ko) | "License: Attribution 4.0 International (CC BY 4.0)", <https://www.openslr.org/40/>. The project's GitHub README says the same of the audio (code: Apache-2.0). | 10,339,720,618 B, 20 Mar 2018 | sha256 `6e109897…40e5f`, hashed here; no checksum is published | the archive holds no licence or read-me file |
| AISHELL-3 (zh) | "License: Apache License v.2.0", <https://www.openslr.org/93/>; the publisher's dataset card on Hugging Face (`AISHELL/AISHELL-3`) says `apache-2.0` | 19,057,141,777 B, 18 Nov 2020 | sha256 `be2507d4…b0e0cc`, hashed here; no checksum is published | **see "Licence doubts"**: the archive's `ReadMe.txt` and `ChangeLog` say nothing about a licence; the publisher's own site could not be read |
| LibriSpeech dev-clean + test-clean (en) | "License: CC BY 4.0", <https://www.openslr.org/12/>; the archive's `LICENSE.TXT` says "Creative Commons Attribution 4.0 International License" | 337,926,286 B + 346,663,984 B, 3 Oct 2017 | sha256 computed; both published md5 sums match | nothing open |
| MLS (fr, de, es, it, pt; opus) | "License: CC BY 4.0", <https://www.openslr.org/94/> | 2.6 GB (pt) to 31 GB (de) | md5 published; **nobody has hashed it: no pin** | the archive's own licence file; for pt, which readers are European and which Brazilian |
| Common Voice (ja) | out, as in `plan/prompts/P5g-ear-lab.md` | | | |

Full pins are in `scripts/lib/ear/corpora.json`. Each says where it was computed ("development VM … no runner probe yet"). A runner probe prints `pinMatches` and should be run once before `extract`. No entry went into `content/sources/registry.json`: nothing from a corpus is in the repository yet. The entry and the attribution belong in the commit that brings the clips (`ATTRIBUTION.txt` in the artifact is the text, with the statement that the recordings were cut, levelled and re-encoded, which CC BY 4.0 asks for).

### Licence doubts
1. **AISHELL-3.** The two places the publisher controls or feeds (OpenSLR, Hugging Face) say Apache-2.0. A third party's documentation (voxkitchen) lists it as CC BY-NC-ND 4.0 without a source, and other AISHELL corpora are offered for academic use only. `www.aishelltech.com` shows its terms by script and did not load. Before clips ship: a person reads the terms on that site, or writes to the publisher. If they differ from OpenSLR, zh has no human source.
2. **Voices are personal data** in some countries, whatever the copyright licence. The clips carry no name and no corpus id, only `v001`-style labels. AISHELL-3 includes speakers under 14 (age group A); the reader leaves them out.
3. **Zeroth's `AUDIO_INFO` contains real names.** The code drops the column when it reads the file; the probe never prints that file.

## Korean: sentences covered by the course (checklist B2)

Question: how many Zeroth sentences are at least 95 % covered by the A1–A2 course words? 3,004 distinct sentences, 995 course words, tokens split and particles removed with `src/lib/languages/ko.ts`. The repository has no Korean lemmatiser, so there are three counts:

| Rule | ≥ 95 % | ≥ 90 % | ≥ 80 % |
|---|---|---|---|
| the app's own token match | **2** | 4 | 55 |
| strict: known form plus known particles or endings | **1** | 4 | 17 |
| upper bound: any ending on a known stem | **19** | 78 | 393 |

Even the upper bound is far under 100. Zeroth is news prose (and the few high scorers are mostly spelled-out numbers): it cannot give ko-vi its bundled listening. No follow-up opened.

## What the real recordings showed

The commands of the workflow, on real recordings, on this VM. Times: Whisper small. Check: SenseVoice.

**Cut words**

| | Tried | QA begun | Passed | Stop rule |
|---|---|---|---|---|
| ko (a third of the words) | 292 | 139 | 40 (29 %) | fires: whole sentences |
| en (a third) | 140 | 118 | 39 (33 %) | fires: whole sentences |
| zh (the 188 recordings that could be read, tone and sibilant words) | 186 | 117 | 94 (80 %) | words are fine |

Typical failures in ko: a neighbour's syllable is left in (사람은 heard "낸 사람은"), or an ending is lost. In en the clips are under half a second. The other word of the pair was heard only rarely.

**Whole short sentences (the fallback)**: ko 606 of 635 passed (95 %), en 141 of 161 (88 %).

**Korean, full run of the fallback on real recordings** (207 + 181 + 256 sentences, up to 26 syllables):

| Contrast | Items | Clips | Speakers | Bytes | Gate (24 items, 6 speakers, 2 + 2) |
|---|---|---|---|---|---|
| ㅅ / ㅆ | 43 | 58 | 8 (4 + 4) | 514 kB | meets |
| ㅓ / ㅗ | 69 | 90 | 8 (4 + 4) | 816 kB | meets |
| plain / tense / aspirated | 15 | 23 | 7 (4 + 3) | 207 kB | **does not** |

The third fails on supply, not on quality: short sentences begin with only six different tense-initial words. After that run the limit was raised to 32 syllables (84 % of such recordings stay under 6 s) and more sentences are tried. **Projection, not a measurement** (transcripts and the pass rates above, 20 random draws):

| Contrast | Projected items | Gate |
|---|---|---|
| ko plain / tense / aspirated | 26 to 36 | likely, not certain |
| ko ㅅ/ㅆ, ㅓ/ㅗ | 49 to 67 | measured above |
| zh tone 2/3 | 26 to 36 | likely, not certain |
| zh tone 1/4 | 41 to 57 | likely |
| zh zh-ch-sh / z-c-s | 8 to 14 | no: the course has too few such words in one frame |
| en, all four | 0 to 17 | no: dev-clean + test-clean are too small; a larger LibriSpeech part or MLS English would be needed |

So "go" (3 in ko, 2 in zh) is likely but has **not** been shown; the extract runs decide. If ko plain/tense/aspirated still falls short, the next source of words is stops after a vowel, where a plain stop is voiced. That is a different sound to train, so it is a decision for session B and not a silent change.

### Calibration
Whisper's word boundaries come early. A third of the Korean sentences (292 words tried), the boundary moved by a fixed time:

| Shift | Passed / attempted |
|---|---|
| 0 | 34 / 120 |
| **0.06 s** (kept) | **40 / 139** |
| 0.12 s | 36 / 140 |
| 0.18 s | 19 / 138 |

No setting comes near one half, so for Korean the stop rule's answer does not hang on this number. "Attempted" leaves out words that could not be located or that have no pause where one is needed: they are listed as `notCut` and do not count as QA failures.

## Rules the choices follow
- **Korean**, first syllable of a word only. A stop counts only after silence or at the sentence start (between vowels a plain stop is voiced, after an obstruent or the ending -(으)ㄹ it is tense), and the same rule holds for all three series, so that position gives nothing away. ㅅ/ㅆ also after a vowel, a nasal or ㄹ that is not the ending. A vowel-initial word is out after a coda that links on. A list of words usually said otherwise than written (버스, 서비스, 없다, 좀 …) is excluded; **that list is ours and no Korean has read it.**
- **Mandarin**: AISHELL-3 labels tones as said. A word counts only if the target syllable is said in its dictionary tone; third tones before a third tone, 一 and 不, neutral tones and erhua are out. zh-ch-sh / z-c-s only from speakers labelled "north".
- **English**: a small list of minimal pairs; final t/d only before a consonant or a pause.
- An **item** is one distinct word on one side of a contrast; ten clips of one word are one item. This is the strict reading of "≥ 24 items".

## For session B
- In a whole sentence the grammar can give the answer (것 or 곳, 자기 or 차기). Ask which word was in it, but expect context to help a learner who knows Korean; prefer the pairs marked `minimal`.
- The recogniser prefers real words. "ASR heard it" says the clip is clear, not that the contrast is audible. A person who speaks the language should hear a sample before clips ship.
- The clips of whole sentences are news prose: a learner at A1 will not understand them. That is fine for the ear, and wrong for a listening exercise.
- Pairs are mostly near-minimal (same consonant series or vowel, another rest). `clips.json` says which are minimal.

## Still open
1. Probe on a runner (`pinMatches: true` for ko, zh, en), then extract ko, zh, en. No runner has executed the workflow; its steps, the free disk and the run time are untested there.
2. AISHELL-3's terms (above), before any zh clip is committed.
3. A Korean and a Mandarin speaker listen to a sample; a Korean reads the exclusion list in `scripts/lib/ear/korean.ts`.
4. MLS: probe first, readers and contrast words are not written.
