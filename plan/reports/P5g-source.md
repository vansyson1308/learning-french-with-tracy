# P5g session A: the voice source

State 2026-12-22, branch `phase-5/ear-source`. Built: `.github/workflows/human-speech-source.yml`, `scripts/ear-source.ts`, `scripts/ear-word-times.py`, `scripts/ci/ear-download.sh` and `scripts/ci/fetch-large.sh`, the choices in `scripts/lib/ear/` (tests: `scripts/__tests__/ear-source.test.ts`). Nothing here has run on a GitHub runner yet; everything measured below was measured with the same commands on the development VM.

## Corpora

The hosts answered from this VM on 2026-12-22 (the milestone prompt assumed they would not): `www.openslr.org`, `openslr.trmal.net`, `openslr.elda.org`, `dl.fbaipublicfiles.com` (files only), `huggingface.co`. No connection: `us.openslr.org`. Refused by the proxy (403): `storage.googleapis.com/zeroth_project`, `github.com/goodatlas/zeroth`. After some 35 GB `openslr.elda.org` reset connections for a while and later sent about 1 MB/s per connection: a mirror can take hours. `scripts/ci/fetch.sh` starts again after a drop (curl cuts the partial file back before its own retries), so the archives now go through `scripts/ci/fetch-large.sh`, which goes on from the last byte.

| Corpus | Licence, and who says so | Size, date | Hash | Not known |
|---|---|---|---|---|
| Zeroth-Korean (ko) | "License: Attribution 4.0 International (CC BY 4.0)", <https://www.openslr.org/40/>. The project's GitHub README says the same of the audio (code: Apache-2.0). | 10,339,720,618 B, 20 Mar 2018 | sha256 `6e109897…40e5f`, hashed here; no checksum is published | the archive holds no licence or read-me file |
| AISHELL-3 (zh) | "License: Apache License v.2.0", <https://www.openslr.org/93/>; the publisher's dataset card on Hugging Face (`AISHELL/AISHELL-3`) says `apache-2.0` | 19,057,141,777 B, 18 Nov 2020 | sha256 `be2507d4…b0e0cc`, hashed here; no checksum is published | **see "Licence doubts"**: the archive's `ReadMe.txt` and `ChangeLog` say nothing about a licence |
| LibriSpeech dev-clean + test-clean (en) | "License: CC BY 4.0", <https://www.openslr.org/12/>; the archive's `LICENSE.TXT` says "Creative Commons Attribution 4.0 International License" | 337,926,286 B + 346,663,984 B, 3 Oct 2017 | sha256 computed; both published md5 sums match | nothing open |
| MLS (fr, de, es, it, pt; opus) | "License: CC BY 4.0", <https://www.openslr.org/94/> | 2.6 GB (pt) to 31 GB (de) | md5 published; **nobody has hashed it: no pin** | the archive's own licence file; for pt, which readers are European and which Brazilian |
| Common Voice (ja) | out, as in `plan/prompts/P5g-ear-lab.md` | | | |

Full pins are in `scripts/lib/ear/corpora.json`. Each says where it was computed ("development VM … no runner probe yet"). A runner probe prints `pinMatches` and should be run once before `extract`. **Registry:** the entries in `content/sources/registry.json` are postponed to the commit that brings clips, because nothing from a corpus is in the repository. `ATTRIBUTION.txt` in the artifact is the text for it: source, licence address, and the statement that the recordings were cut, levelled and re-encoded (CC BY 4.0, 3a); for an Apache-2.0 corpus a copy of the licence lies beside it (4a).

### Licence doubts
1. **AISHELL-3: not settled, so `extract` refuses it** (an artifact of a public repository is a publication; `probe` stays allowed). Read on 2026-12-22:
   - For Apache-2.0: OpenSLR; the publisher's dataset card on Hugging Face; the corpus paper at Interspeech 2021 (<https://www.isca-archive.org/interspeech_2021/shi21c_interspeech.pdf>): "The corpus is available online at openslr.org/93/ under Apache v2.0 license". The arXiv versions (<https://arxiv.org/abs/2010.11567>, v1 and v2) do not name a licence.
   - Against, or at least unclear: the publisher's open-data page (<https://opendata.aishelltech.com/>) offers AISHELL-2 and FFSVC2020 "ONLY … for research purposes. Any commercial usage is not allowed" and in the same text asks applicants to "comply with Apache License v2.0". It does not name AISHELL-3.
   - voxkitchen's documentation lists AISHELL-3 as CC BY-NC-ND 4.0 without a source; it looks like one label for the whole family.
   - Way out: a written answer from bd@aishelldata.com (draft in `plan/OWNER-FINAL-CHECKLIST.md`, section C; nobody waits for it), or a decision that the evidence above is enough. Either one is then recorded as `licenceSettled: true` with its source in `scripts/lib/ear/corpora.json`. Until then zh uses synthetic voices.
2. **Voices are personal data** in some countries, whatever the copyright licence. The clips carry no name and no corpus id, only `v001`-style labels. AISHELL-3 gives age groups: A (under 14) is left out. **B is 14 to 25 and may include minors**, and it is most of the corpus (173 of 218 speakers); C and D (over 25) have 43. The choice takes C and D first and uses B only when a contrast misses the gate without it; the report then counts those speakers (`speakersWhoMayBeMinors`).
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

The commands of the workflow, on real recordings, on this VM (two cores). Times: Whisper small. Check: SenseVoice for ko and zh, two independent recognisers. **For English both are the same family (faster-whisper small finds the word, medium checks it), so an English pass is weaker evidence**; the report file says so in `recognisers.note`.

**Cut words**

| | Tried | QA begun | Passed | Stop rule |
|---|---|---|---|---|
| ko, new rules (313 of 939 recordings) | a third of 1,119 | 202 | 84 (42 %) | fires: whole sentences |
| en, old rules (a third) | 140 | 118 | 39 (33 %) | fires: whole sentences |
| zh, old rules (188 recordings) | 186 | 117 | 94 (80 %) | words are fine |

Typical failures in ko: a neighbour's syllable is left in (사람은 heard "낸 사람은"), or an ending is lost.

**Korean, full run of the fallback (whole sentences up to 32 syllables, 0.8 to 6 s) under the new gate.** Gate: 24 items, 6 speakers, 2 women and 2 men, and per category 6 items and 2 speakers.

| Contrast | Items (word / spelling as the wrong option) per category | Items | Clips | Speakers | QA passed | Bytes | Gate |
|---|---|---|---|---|---|---|---|
| plain / tense / aspirated | plain 24 (10 / 14), **tense 7 (1 / 6)**, aspirated 20 (3 / 17) | 51 | 79 | 8 (4 + 4) | 333 of 354 | 796 kB | meets, tense by one item |
| ㅅ / ㅆ | ㅅ 44 (3 / 41), ㅆ 21 (5 / 16) | 65 | 94 | 8 (4 + 4) | 296 of 313 | 919 kB | meets |
| ㅓ / ㅗ | ㅓ 28 (13 / 15), ㅗ 42 (6 / 36) | 70 | 96 | 8 (4 + 4) | 343 of 360 | 916 kB | meets |

Every category has all 8 speakers. In none of the 269 clips can the wrong option be read in the sentence. "Go" for ko (3 contrasts).

"Word" and "spelling" say what the wrong option is: a word that occurs in the corpus, or the target with only the contrasting sound swapped (소리가 / 쏘리가). Tense is the narrow place: only nine tense-initial words begin a short, usable sentence. This was one run on the pinned archive; the clips were deleted, the workflow run makes them again.

**What the tries cost.** The sentence filter takes 6,802 of 22,720 recordings (30 %). The number of tries did not have to be raised again: 1,671 recordings are read and 1,111 sentences tried (84 were longer than 6 s). On two shared cores: word times 21 minutes for a third of the sentences (about an hour for all), cutting and checking the sentences about 25 minutes. The workflow allows 120 and 90 minutes.

**English: supply only, both archives read.** Different words after the new rules, before any QA:

| Contrast | In the corpus | In the short sentences that would be tried | Gate (24) |
|---|---|---|---|
| ship / sheep | 43 | 28 | only if nearly all pass |
| think / tink | 20 | 11 | cannot pass |
| bad / bed | 31 | 18 | not with sentences |
| bag / back | 37 | 27 | only if nearly all pass |

So English "go" is not to be expected from dev-clean + test-clean; a larger LibriSpeech part would be needed, and it has no pin yet.

**Mandarin:** not measured under the new rules, and extract is refused (licence). The earlier projection used partners that no longer exist, so it is withdrawn.

### Calibration
(Measured with the rules of the first version.) Whisper's word boundaries come early. A third of the Korean sentences (292 words tried), the boundary moved by a fixed time:

| Shift | Passed / attempted |
|---|---|
| 0 | 34 / 120 |
| **0.06 s** (kept) | **40 / 139** |
| 0.12 s | 36 / 140 |
| 0.18 s | 19 / 138 |

No setting comes near one half, so for Korean the stop rule's answer does not hang on this number. "Attempted" leaves out words that could not be located or that have no pause where one is needed: they are listed as `notCut` and do not count as QA failures.

## Rules the choices follow
- **The wrong option** is a word where one exists (ko: a word of the corpus; zh: a course word with exactly that pinyin; en: the other word of a listed pair, otherwise the item is dropped). Otherwise it is the target with only the contrasting sound swapped, in the language's own spelling. It never differs elsewhere, and it is never readable anywhere in the sentence, across word borders too; both are checked at the choice and again at the report.
- **Korean**, first syllable of a word only. A stop counts only after silence or at the sentence start (between vowels a plain stop is voiced, after an obstruent or the ending -(으)ㄹ it is tense), and the same rule holds for all three series, so that position gives nothing away. ㅅ/ㅆ also after a vowel or a nasal. 속, 소리, 수, 시간, 술, 살, 새, 손, 상, 솜씨 behind another word need a measured pause (표준 발음법 28항: tense without a written sign). A vowel-initial word is out after a coda that links on. A list of words usually said otherwise than written (버스, 서비스, 없다, 좀 …) is excluded; **that list is ours and no Korean has read it.**
- **Mandarin**: AISHELL-3 labels tones as said. A word counts only if it is said in its dictionary tones; 一 and 不, neutral tones and erhua are never the target; no option that sandhi would make sound like the target (mei3 you3), none with a syllable Mandarin lacks. zh-ch-sh / z-c-s only from speakers labelled "north".
- **English**: a small list of minimal pairs, without marry / merry (one sound for many Americans). Final t/d not before a vowel, h, y, t, d or th; after n or l only at the end of the sentence.
- **Sentences** about crime, violence, death, sex or the politics of the day, and those that name politicians or presenters, are not used; no personal name is a target word (`scripts/lib/ear/unfit.ts`; our own lists, wide on purpose and not complete). I read the 176 chosen Korean sentences. No named politician is left, but about six do not belong in a course: the verdict on a company vice-president and a military case, each with a surname (조 전 부사장, 곽 중사), armed men in Iraq, a warship, a demand for an apology from Japan, a remark on Black and Hispanic people. A few come from religious texts (Bible, creator), which the decision did not name. **The filter reduces the reading, it does not replace it**: `clips.json` now carries every sentence, and session B reads them before a clip ships. (An AI read them, not a Korean speaker.)
- An **item** is one distinct word on one side of a contrast; ten clips of one word are one item. This is the strict reading of "≥ 24 items".

## For session B
- Ask "cách viết nào khớp với âm bạn nghe", not "từ nào": most wrong options are spellings, not words. `clips.json` says which (`foil.real`). "Real" means "occurs in the corpus", so a few real words are counted as spellings (서리가).
- An unusual spelling (샇아놓은, 앂습니까) can be ruled out by a learner who reads Korean well, without listening. Start with the items that have a real word.
- In a whole sentence the grammar can give the answer (것 or 곳, 자기 or 차기).
- The recogniser prefers real words. "ASR heard it" says the clip is clear, not that the contrast is audible. A person who speaks the language should hear a sample before clips ship.
- The clips of whole sentences are news prose: a learner at A1 will not understand them. That is fine for the ear, and wrong for a listening exercise.

## Still open
1. **No runner has executed the workflow.** Its steps, the free disk and the run time are untested there. Order: probe ko (`pinMatches: true`), then extract ko.
2. The tense words are one item above the limit: a runner whose recogniser decides two words differently can miss the gate.
3. AISHELL-3's licence (above), before any zh extract. English needs a larger corpus.
4. A Korean speaker listens to a sample and reads the exclusion lists in `scripts/lib/ear/korean.ts` and `unfit.ts`.
5. Are sentences from religious texts wanted?
6. MLS: probe first; readers and contrast words are not written.
