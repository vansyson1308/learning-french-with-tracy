# Evidence ledger

One row per claim a feature rests on. A feature may not enter the queue without a row here. Strength:
**A** meta-analysis or several controlled studies · **B** one controlled study close to our case · **C** indirect, small, or no control group · **–** no evidence found (say so).
Source of rows E1–E43: Undermind deep searches R1–R6, 2026-12-22, workspace <https://app.undermind.ai/projects/31b55add-5389-4604-83ac-8af8c4115fe3>. Rows come from the search reports, checked against the abstracts of the papers behind E4, E5, E7–E9, E11–E17, E20, E22–E24 and E25–E43; two report statements were stronger than the paper and were corrected (E20, E23). Before a number appears in the app or in store text, open the paper itself.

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

## R4 — From A1 to C2 through input

| # | Claim | Strength | Source | What we do with it |
|---|---|---|---|---|
| E25 | Extensive reading helps every skill, small to medium effects; more when the choice of texts is guided and something checks that you read | A | [Sangers 2025](https://doi.org/10.1007/s10648-025-10068-6) | Offer a short list of fitting stories, not the whole shelf; keep the comprehension check |
| E26 | A corpus model puts 9,000 words through novels at about **2 hours a day for 3 years** | C (a model, English) | [Green 2022](https://doi.org/10.64152/10125/67424) | C1–C2 is a matter of years and volume. Never suggest otherwise; the app must lead the learner out to real books and audio |
| E27 | Comprehension rises steadily with the share of known words; there is no cliff at 95 or 98 % | B (661 readers) | [Schmitt 2011](https://doi.org/10.1111/J.1540-4781.2011.01146.X) | Rank stories by coverage as a slope, never lock one |
| E28 | Glosses raise learning (45 % against 27 % right after, 33 % against 20 % later); glosses in the mother tongue and with choices work best | A | [Yanagisawa 2020](https://doi.org/10.1017/S0272263119000688) | Vietnamese gloss on tap; try a two-choice gloss |
| E29 | Over 39 weeks, listening with and without the text built listening; reading alone did not | B (69 students) | [Chang 2019](https://doi.org/10.1177/0033688217751468) | Each story ends with one listen without text |
| E30 | More encounters of a word in generated texts, more words learned (1, 3, 6 times; 80 students) | B | [Teng 2026](https://doi.org/10.64152/10125/67545) | From A2, plan ≥ 6 encounters of each target word across stories |
| – | A learner taken from A1 to C1–C2 by input or an app alone | – | not found in R4 | The ladder of `plan/10` is a bet: say "đồng hành tới C2", not "đạt C2" |

## R5 — Speaking and grammar without a partner

| # | Claim | Strength | Source | What we do with it |
|---|---|---|---|---|
| E31 | To produce, learners must practise producing; comprehension practice alone is not better for production | A | [Shintani 2015](https://doi.org/10.1093/APPLIN/AMU067) | Every grammar point ends in a typed or spoken answer |
| E32 | Mixing grammar points costs errors during practice and wins a week later, above all for weaker learners | B | [Nakata 2019](https://doi.org/10.1111/MODL.12581) | Mix rules in review; tell the learner that more mistakes now is normal |
| E33 | Spacing helps (medium to large); for rules used in speech 3-day gaps beat 7-day gaps | A / B | [Kim 2022](https://doi.org/10.1111/lang.12479), [Suzuki 2017](https://doi.org/10.1111/LANG.12236) | A new rule card comes back within about 3 days at first |
| E34 | Correcting early beat correcting at the end | B (pupils) | [Fu 2020](https://doi.org/10.1017/S0272263120000388) | Correct at once, then ask for the right form again |
| E35 | Explaining how the **mother tongue** says it helped speech, still 6 weeks later | B (English speakers, French) | [McManus 2019](https://doi.org/10.1111/MODL.12567) | Rule cards show the Vietnamese way next to the target way |
| E36 | Shadowing helps fluency, rhythm and being understood; unclear for single sounds; mostly tested on controlled speech | B (44 studies, weak designs) | [Whitworth 2025](https://doi.org/10.1080/29984475.2025.2546827) | Good for P5d practice; claim fluency at most |
| E37 | Pronunciation feedback right 66 % of the time helped as much as 100 %; 33 % did not | B (30 learners, one study) | [Silpachai 2024](https://doi.org/10.64152/10125/73582) | P5d: no sound gets feedback unless our scorer is right ≥ 75 % for it; otherwise only model and shadowing |
| E38 | Telling the same story six times in a row gives fewer pauses but slower, copied speech; little after a week | B | [Suzuki 2021](https://doi.org/10.1017/S0272263121000358) | At most three repeats, then a new picture |

## R6 — Staying, and honest progress

| # | Claim | Strength | Source | What we do with it |
|---|---|---|---|---|
| E39 | Adults who last also pause more often, and come back sooner (3,670 users) | B (observational) | [Hwang 2024](https://doi.org/10.1017/S0272263124000354) | Pausing is normal: a warm way back, a small first session, nothing "lost" |
| E40 | App-timed notifications raised practice and it fell when they stopped; the study's authors warn of dependence | B (150 adults, 9 weeks) | [Aliakbari 2026](https://doi.org/10.61838/kman.aitech.4724) | Only reminders the learner sets, off by default |
| E41 | Over six months, how often and how far in the course went with gains more than total minutes | B (observational) | [Sudina 2023](https://doi.org/10.1075/jsls.00021.plo) | Show days and course progress, not minutes; no "X giờ = trình độ Y" |
| E42 | 12 weeks of an app at about 10 minutes a day gave measurable gains, speech included | B (54 learners, no control group) | [Loewen 2020](https://doi.org/10.1111/flan.12454) | 10 minutes a day is a fair default goal |
| E43 | Repeating sentences you hear tracks general proficiency (r = .66) | A | [Kostromitina 2021](https://doi.org/10.1017/S0272263121000395) | Candidate for a monthly speaking check; needs a test of the phone's recogniser first |

## R7 — Asking again, and other ways to keep a conversation going

| # | Claim | Strength | Source | What we do with it |
|---|---|---|---|---|
| E44 | A 12-week course that taught conversation strategies raised oral test scores; the class without them did not improve significantly | B (62 women, Japan) | [Nakatani 2005](https://doi.org/10.1111/J.0026-7902.2005.00266.X) | Asking again belongs in every role play, not in one lesson |
| E45 | Teaching set phrases for clarifying made learners say them more, **not** discuss better; the control group gained most | B (one university) | [Benson 2013](https://doi.org/10.14746/SSLLT.2013.3.2.5) | Never count repair phrases as progress; claim only "bạn hỏi lại được", not "nghe hiểu tốt hơn" |
| E46 | Sorting out a word in talk helps to understand it; to **say** it later, learners must also produce it in that talk | B | [de la Fuente 2002](https://doi.org/10.1017/S0272263102001043) | After the partner repeats or simplifies, the learner answers aloud; the turn is not passed on |
| E47 | At home with a voice assistant, learners mostly gave up when it did not understand them | B (14 students, 2 months) | [Dizon 2020](https://doi.org/10.29140/jaltcall.v16n2.273) | A failed turn always offers a next step on screen; never a dead end |

## R8 — Address terms: Vietnamese as the starting point

| # | Claim | Strength | Source | What we do with it |
|---|---|---|---|---|
| E48 | Vietnamese learners of Korean differ from native speakers in 7 of 10 address situations, most in public places; living in Korea helps only partly | B (questionnaire) | [Cao Xuan Anh Tu 2026](https://doi.org/10.31827/eklc.2026.20.1.2) | Teach how to call a stranger, a waiter, a clerk as its own point; contrast with "anh/chị ơi" |
| E49 | Speakers of languages with several words for "you" find the French system **harder**, not easier | C (perceived difficulty, 102 learners) | [Dewaele 2006](https://www.semanticscholar.org/paper/8cbea524d532c330207619e2535337d9adc0ec36) | Do not tell learners that Vietnamese makes *tu/vous* or speech levels easy |
| E50 | Teaching politeness works, with a large average effect (29 studies, 1,898 learners); longer teaching works better | A (effects depend on the kind of test) | [Ren 2022](https://doi.org/10.1093/applin/amac055) | Spread speech levels over the whole course |
| E51 | High beginners in Korean improved in honorifics after writing e-mails with corrections, still at the delayed test; alone or in pairs made no difference | B (32 learners, no untaught group) | [Cho 2019](https://doi.org/10.1515/APPLIREV-2018-0075) | Writing tasks to a professor or a clerk with form feedback are worth keeping; no partner needed |
| – | Whether Vietnamese speakers have an advantage in learning politeness | – | not found in R8 | Make no such claim |

## R9 — Showing learners their own results (P5j)

| # | Claim | Strength | Source | What we do with it |
|---|---|---|---|---|
| E52 | Learners who saw that recall had worked better for them after 7 days chose it more often later | B (two experiments; only those who had benefited) | [Hui 2021](https://doi.org/10.1007/s10648-021-09604-x) | The reason to build P5j; whether they then learn more was not shown |
| E53 | Spacing was better for 90 % of learners, and 72 % believed that cramming had been better | B | [Kornell 2009](https://doi.org/10.1002/ACP.1537) | Feeling is a poor judge: show counts, not impressions |
| E54 | People notice a large difference between two methods in their own results, hardly a small one | B | [Rivers 2022](https://doi.org/10.1080/09658211.2022.2120204) | Give the counts of each way side by side; say when nothing can be concluded |
| E55 | A plain explanation changed beliefs as much as one's own results did | B | [Rivers 2023](https://doi.org/10.3390/jintelligence11070147) | A trial is an option for the curious, never the only way to give advice |
| E56 | Learners think guessing first is worse than reading, even after repeated experience, until they are shown the results | B (five experiments) | [Pan 2023](https://doi.org/10.3758/s13421-022-01392-1) | "Đoán trước khi học" is a good first question for a trial |
| E57 | In health, single-person trials did not lower stress more than usual care, and many people did not choose what their own trial recommended | B (212 adults) | [Goodwin 2026](https://doi.org/10.3390/jpm16010023) | P5j promises an answer, not better learning |

## Ideas the evidence killed (do not reopen without new evidence)
- A graph- or embedding-based scheduler to replace FSRS (E19).
- Counting story reading as a correct review: nothing was answered, so nothing was observed.
- "Quizzing inside a story makes you remember more than reading it" (E20).
- "Cognate awareness" lessons as text to read (E13).
- App-timed notifications, minutes as a measure of progress, and any hours-to-level table (E40, E41).
- "Học hết app là đạt C2" (E26).
- "Người Việt có thanh điệu nên học tiếng Trung dễ" as a design assumption or marketing line (E7).
- "Người Việt quen xưng hô nên học kính ngữ dễ" (E48, E49).
- Counting asked-again phrases as a skill (E45).
