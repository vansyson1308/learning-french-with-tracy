# Evidence ledger

One row per claim a feature rests on. A feature may not enter the queue without a row here. Strength:
**A** meta-analysis or several controlled studies · **B** one controlled study close to our case · **C** indirect, small, or no control group · **–** no evidence found (say so).
Source of rows E1–E24: Undermind deep searches R1–R3, 2026-12-22, workspace <https://app.undermind.ai/projects/31b55add-5389-4604-83ac-8af8c4115fe3>. Rows come from the search reports, checked against the abstracts of the papers behind E4, E5, E7–E9, E11–E17, E20 and E22–E24; two report statements were stronger than the paper and were corrected (E20, E23). Before a number appears in the app or in store text, open the paper itself.

## R1 — Training the ear (high-variability phonetic training)

| # | Claim | Strength | Source | What we do with it |
|---|---|---|---|---|
| E1 | Many voices + feedback improves perception: g ≈ 0.7–0.9 over 79 studies; about 13 points on new items and voices; mostly kept after 2.3 months on average | A | [Uchihara 2025](https://doi.org/10.1017/S0272263125100879) | Build it |
| E2 | Typical dose 5 voices, 9 sessions, 5 h; gains level off near 400 min | A (cross-study) | same | Cap the programme per contrast; never sell "more is better" |
| E3 | Transfer to production is smaller; not significant on untrained items; weak long-term evidence | A | [Uchihara 2024](https://doi.org/10.1017/s0142716424000195) | Never show a listening score as a pronunciation score |
| E4 | More voices is not always better: 4–6 is a sound setting; weak listeners do better with voices in blocks, strong ones mixed | A/B | [Zhang 2025](https://doi.org/10.1044/2024_JSLHR-24-00599), [Perrachione 2011](https://doi.org/10.1121/1.3593366) | Start in blocks, mix when accuracy holds, go back when it drops |
| E5 | Six 10-min sessions over 15 days beat the same time massed | B | [Saito 2025](https://doi.org/10.1017/S0272263125101447) | One short session a day at most |
| E6 | Vietnamese learners improved Korean consonants in five sessions with six human voices (+14.2 / +17.6 / +6.2 points by level); ㅅ–ㅆ resisted | B, our exact learners | [Hwang 2023](https://doi.org/10.13064/ksss.2023.15.4.017) | Korean is the best-supported contrast set; score each contrast separately |
| E7 | A tonal mother tongue does not by itself make new tones easy: Mandarin listeners did better than Vietnamese and English listeners at identifying new tones | B | [Chin 2023](https://doi.org/10.1121/10.0023130) | Diagnose; do not assume Vietnamese speakers can skip tones |
| E8 | Synthetic voices as training material: one study, 13 learners, no control group | C | [Zhu 2026](https://doi.org/10.22158/wjer.v13n5p1) | Prefer **human** recordings; synthetic only where no clean corpus exists, and labelled |
| E9 | Auditory feedback, above all target and non-target together, beat a visual mark; gains were on trained words | B | [Lee & Lyster 2016](https://doi.org/10.1111/LANG.12167) | Feedback = replay both, then the target |
| E10 | Adaptive noise level helped transfer in a small study | C | [Leong 2018](https://doi.org/10.1371/journal.pone.0204888) | Later option, not in the first version |

## R2 — The bridge between languages

| # | Claim | Strength | Source | What we do with it |
|---|---|---|---|---|
| E11 | In reading, estimated learning was .39 for cognates, .25 for other words, .13 for false friends; context helps false friends most | B (other languages) | [Silva 2026](https://doi.org/10.1017/s0272263126101831) | False friends always appear in a sentence, never as a bare pair |
| E12 | Teaching sound/spelling correspondences gave +10–11 points on **new** cognates, still there after 3 weeks | B (Swiss pupils, de–en) | [Hicks 2021](https://doi.org/10.1177/13621688211047353) | Teach rules through examples and test on unseen words |
| E13 | Telling learners about cognates adds nothing by itself | B | [Otwinowska 2020](https://doi.org/10.1111/lang.12390), E11 | No lecture cards. Practice: predict, then check |
| E14 | Sino-Korean and Sino-Vietnamese finals correspond regularly over 1,800 characters | B (descriptive) | [Do 2026](https://doi.org/10.17296/korbil.2026..104.93) | Derive our own table and publish its exceptions |
| E15 | 18.8 % of same-form Japanese/Sino-Vietnamese two-character words differ in part of speech | B (descriptive) | [Chen 2025](https://doi.org/10.18369/waccs.2025.8.2.105) | Every link carries meaning match **and** part-of-speech match |
| E16 | Vietnamese learners of Japanese already guess through Hán-Việt, most at low levels | C (survey) | [Thân 2019](https://doi.org/10.25073/2525-2445/vnufs.4424) | Build on a habit they have |
| E17 | Learning a word in a new language slows recall of the same word in an older foreign language | B | [Mickan 2020](https://doi.org/10.1016/j.cognition.2020.104218), [2023](https://doi.org/10.1177/17470218231181380) | "Giữ ấm": a few reviews of the older language; never the same meaning back to back in two languages |
| E18 | Two foreign languages at once need not cost the first (one trial, zh speakers, en + de, AI tutor) | B | [Sun 2026](https://doi.org/10.1080/09588221.2026.2643290) | Allow two courses; do not promise faster |
| – | A controlled test of Hán-Việt teaching with Vietnamese adults | – | not found in R2 | Our chance to learn something new: measure it (P5j) |

## R3 — Beyond the isolated flashcard

| # | Claim | Strength | Source | What we do with it |
|---|---|---|---|---|
| E19 | Content-aware schedulers predict the next answer better, but have not shown better learning: against FSRS, similar post-test scores | B | [Shu 2024](https://doi.org/10.48550/arXiv.2402.12291), [Zylich 2021](https://doi.org/10.1145/3448139.3448153) | **Keep FSRS-6.** No graph scheduler |
| E20 | Meeting a known-ish word in a story helps retention against not meeting it. Having to recall it there was **no better** than an informative context: worse when recall often failed, equal once feedback was added | B | [van den Broek 2022](https://doi.org/10.1111/cogs.13135) | Prompt only when recall is likely to succeed, always with feedback; otherwise let the context teach. The gain we claim is honest evidence and fewer separate card reviews, not better memory |
| E21 | Incidental learning from input is real but modest: 9–18 % of target words right after, 6–17 % later | A | [Webb 2023, web search, not Undermind](https://cambridge.org/core/services/aop-cambridge-core/content/view/S0261444822000507) | Stories add to the daily words; they do not replace them |
| E22 | Recognising and producing transfer only in part | B | [Bernardi 2024](https://doi.org/10.1080/09658211.2024.2397043) | Keep separate cards per skill (we already do) |
| E23 | Contrasting words that **look** alike helps (words alike in meaning: no gain). Related words cause more mix-ups, and spacing did not remove that | B | [Baxter 2022](https://doi.org/10.1016/j.learninstruc.2022.101582), [Nakata 2018](https://doi.org/10.1017/S0272263118000219) | A contrast exercise when the log shows a real confusion; no blanket "similar" penalty |
| E24 | Different contexts give a small later benefit, slow the first learning, and may hurt weaker learners | B | [Pagán 2019](https://doi.org/10.1111/cogs.12705), [Oikawa 2026](https://doi.org/10.1017/s0272263126101818) | Same sentence while a word is new; other sentences only once the card is stable |

## Ideas the evidence killed (do not reopen without new evidence)
- A graph- or embedding-based scheduler to replace FSRS (E19).
- Counting story reading as a correct review: nothing was answered, so nothing was observed.
- "Quizzing inside a story makes you remember more than reading it" (E20).
- "Cognate awareness" lessons as text to read (E13).
- "Người Việt có thanh điệu nên học tiếng Trung dễ" as a design assumption or marketing line (E7).
