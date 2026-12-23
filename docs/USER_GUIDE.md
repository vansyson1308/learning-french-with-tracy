# User guide

Everything in this guide describes the app as it actually behaves in the current release; every section is walked on a release build before the guide is marked final (see the validation record in the repository, `docs/USER_GUIDE_VALIDATION.md`). A Vietnamese version of this guide is `docs/USER_GUIDE.vi.md` (website: `/vi/guide/`).

## 1. What the app is

Learning French with Tracy is a free language course app. It has nine full courses for Vietnamese speakers (English, French, Spanish, Portuguese, German, Italian, Japanese, Chinese, Korean) and French explained in English. It runs entirely on your phone: a learning path in six sections, a daily session that decides what to review, listening, reading, speaking, writing and short conversations, checkpoints, a starting-point check and an A1 capstone. There is no account, no advertising and no analytics. Seven older courses inherited from the open-source base, explained in English and simpler, stay under **Other courses** in the course picker.

## 2. Installation

- **iPhone:** from the App Store, or through a TestFlight invitation during testing. iOS 16.4 or later.
- **Android:** from Google Play, or through a closed-test link; a direct `.apk` from GitHub Releases is possible during testing (Android shows an "unknown app" warning for files that do not come from the store). Android 7.0 or later.

The download is about 110 MB and takes more space once installed. The app needs no permissions to install. The only permissions it ever asks for are the microphone and speech recognition, and only when you start a speaking exercise.

## 3. First launch

The first screen asks which course you want. French is the course this app is built around and comes in two editions: one explained in English (`fr-en`) and one explained in Vietnamese (`fr-vi`) — same French words, audio, lessons and checks, different explanation language; each card says which ("Explained in …"). When the app is in Vietnamese, the English course is already selected; when it is in English, French is. Tap the course you want. Then pick a **Daily XP goal** — 10, 20, 30 or 50 XP (a lesson is worth 15 XP, 20 when perfect) — and tap **Learn …** (the button names the course you selected). You land on the **Learn** tab. You can change the course later from Profile → Learning → **Switch**.

## 4. Choosing French

French and the eight other courses for Vietnamese speakers, Spanish (`es-vi`), German (`de-vi`), Italian (`it-vi`), Portuguese (`pt-vi`), Japanese (`ja-vi`), Chinese (`zh-vi`), Korean (`ko-vi`) and English (`en-vi`), are the courses with the full feature set: Today sessions, listening, speaking, writing, conversations, checkpoints, the starting-point check and the A1 capstone. Both French editions have it. Your French memory is shared between them: a word you review in one edition is the same memory card in the other, and the starting-point check and checkpoint results carry over — only lesson completion and XP are counted per edition. The other courses offer the learning path, practice of mistakes and word review.

### DELF A1 practice (`fr-vi` and `fr-en`)

The **DELF A1 practice** card on the Practice tab follows the public format of the DELF A1 tout public (France Éducation international):
- Listening (Compréhension de l'oral): about 20 minutes, 5 exercises; every recording plays twice;
- Reading (Compréhension des écrits): 30 minutes, 4 exercises;
- Writing (Production écrite): 30 minutes, a form with ten fields and a message of at least 40 words;
- Speaking (Production orale): about 7 minutes after 10 minutes of preparation, 3 parts.

It works like the DELE card: **Practise one part**, or a **timed mock** with two parallel forms. Each part carries 25 points. The format asks for at least 50 of 100 points and at least 5 in every part. Results show an **estimated readiness**.

Good to know:
- Two paper formats are in use. The app follows the one where every listening and reading answer is ticked.
- The questions are in your language; in the real exam they are in French.
- The course teaches 126 words, so the papers use many words beyond it. Their meaning appears after you answer.
- The form is marked field by field, 1 point each. For the message, the app only looks for the points of the task, the greeting, the closing and the length; it cannot tell whether your French is correct. A message of fewer than 20 words earns 0, as in the real exam. A message off the subject earns almost nothing.
- In Speaking, the app plays the examiner and looks for the words an answer needs. Each part is shared out over its turns: a turn you answer at the first try earns its share, and if the app does not understand you twice, the examiner goes on. It does not mark pronunciation or grammar. Part 2 has four word cards; the real exam has six.

The practice is not issued by France Éducation international and does not predict a result; every question is original to the course.

### Spanish for Vietnamese speakers (`es-vi`) and DELE A1 practice

`es-vi` teaches the Spanish of Spain to A1 — the main Latin-American words (boleto, jugo, carro…) are always accepted and shown as notes — with the same six-section structure as French; every explanation, question and piece of feedback is in Vietnamese. The older `es-en` course stays under **Other courses** in the course picker so earlier progress is kept, but it is no longer offered at first launch. While the course's Vietnamese is still being reviewed, the Learn tab shows the label **Bản beta — nội dung đang được duyệt** (beta — content under review); it disappears once the review is signed.

The **DELE A1 practice** card on the Practice tab follows the public DELE A1 format of 2020 (Instituto Cervantes): Reading (45 min, 4 tasks), Listening (25 min, 4 tasks), Writing (25 min, a form and a short text) and Speaking (about 10 min, 3 tasks). Some tasks match several questions to one lettered list of texts or answers (A–I), as in the real exam. **Practise one part** is untimed with feedback after each answer; the **timed mock** runs two parallel forms, A and B — a retake gets the other one. When a part's time is up, it ends and the questions you didn't reach count as not answered. Results show each part's points, the two score groups (Reading + Writing, Listening + Speaking), each needing 30 of 50 points, and an **estimated readiness**. It is not a real exam score, is not issued by Instituto Cervantes and does not predict a result; every question is original to the course. **Practise the words from these questions** starts an ordinary vocabulary review (recorded in your memory cards) over the words of the questions you missed. Without speech recognition on the device the Speaking part is skipped and the result says there is not enough data for an estimate.

### German for Vietnamese speakers (`de-vi`) and Goethe A1 practice

`de-vi` teaches standard German (Germany) to A1 with the same six-section structure; Austrian and Swiss forms appear only as notes. Every explanation, question and piece of feedback is in Vietnamese. Nouns are always taught with their article and plural (der Tisch, die Tische). The course teaches the nominative and accusative explicitly; before Section 4 the dative appears only in fixed phrases such as *mit dem Bus* or *in der Schule*. The older `de-en` course stays under **Other courses** so earlier progress is kept, but it is no longer offered at first launch. While the course is being reviewed, the Learn tab shows **Bản beta — nội dung đang được duyệt** (beta — content under review).

The **Goethe A1 practice** card on the Practice tab follows the official format of the Goethe-Zertifikat A1: Start Deutsch 1:
- Hören, about 20 min, 3 parts, 15 questions;
- Lesen, 25 min, 3 parts, 15 questions;
- Schreiben, 20 min: a form and a short message;
- Sprechen, about 15 min, 3 parts.

It works like the DELE card: **Practise one part** or a **timed mock** with two parallel forms. Results convert each part's points to a total out of 100, as the real exam does; the real exam needs 60. They show an **estimated readiness**.

The app differs from the real exam in two places:
- the real Sprechen is a group exam, and the app simulates it one to one;
- Teil 1 leaves out spelling and repeating a number.

As in the real exam, Hören Teil 1 and 3 play each recording twice and Teil 2 only once.

The practice is not issued by the Goethe-Institut and does not predict a result; every question is original to the course.

### Italian for Vietnamese speakers (`it-vi`) and CILS A1 practice

`it-vi` teaches standard Italian to A1 with the same six-section structure. Every explanation, question and piece of feedback is in Vietnamese. Nouns are taught with their article and plural (il libro, i libri); the course drills elision, the choice of *essere* or *avere* with agreement, tu and Lei, and double consonants (*sete / sette*). The older `it-en` course stays under **Other courses** so earlier progress is kept, but it is no longer offered at first launch. While the course is being reviewed, the Learn tab shows **Bản beta — nội dung đang được duyệt** (beta — content under review).

The **CILS A1 practice** card on the Practice tab models the format of the CILS A1 standard module of the Università per Stranieri di Siena. Speaking is reduced to guided questions with the app as examiner. The practice is not issued by the university and does not predict a result; every question is original to the course.

### Portuguese, Japanese, Chinese and Korean for Vietnamese speakers

`pt-vi`, `ja-vi`, `zh-vi` and `ko-vi` teach to A1 with the same six sections, and every explanation is in Vietnamese. Each has its own practice paper on the Practice tab: an A1 paper in Brazilian Portuguese modelled on ACESSO, JLPT N5, HSK 1 and HSK 2, and TOPIK I. Their questions are original to the courses. None of them is the official test or predicts its result, and each card says what differs from the real paper. JLPT, HSK and TOPIK levels are not CEFR levels. The Korean course has no recorded sound: your phone's Korean voice reads it, and without that voice the listening parts are skipped. While a course is being reviewed, the Learn tab shows **Bản beta — nội dung đang được duyệt** (beta — content under review).

### English for Vietnamese speakers (`en-vi`) and level 2 practice

`en-vi` teaches American English to A1 with the same six-section structure. Every explanation, question and piece of feedback is in Vietnamese. Spelling, sound and vocabulary are American and the course voices are American, but British English is not a mistake: *colour*, *centre* and *a flat* (for *an apartment*) count in what you type. The course works on what Vietnamese speakers most often miss: final sounds, -s and -ed, articles, and do and does in questions. While the course is being reviewed, the Learn tab shows **Bản beta — nội dung đang được duyệt** (beta — content under review).

The **Luyện đề đánh giá năng lực tiếng Anh bậc 2** card on the Practice tab models the format that Decision 1481/QĐ-BGDĐT of the Ministry of Education and Training sets for level 2 (A2) tests for adults: listening, reading, writing and speaking. It is above what this A1 course teaches, so it is there to show you the format: finishing the course does not prepare you for it. Words above A1 have a Vietnamese meaning when you tap them. This is not VSTEP, which covers levels 3 to 5. The practice is not issued by the Ministry and does not predict a result; every question is original to the course, and the decision has no sample paper, so the question types within each part are the course's own design.

## 5. Starting-point check (placement)

If you have studied French before, the Learn tab shows **Studied French before? Find your starting point**. The check is short (a few minutes), adapts to your answers, and offers **I don't know** on every question — use it; it is never punished twice. At the end you see the course position the app suggests, with **Start here** or **Start from the beginning**. Lessons before your starting point are marked *Cleared by your placement check. Review any time.* You can redo or reset the check from Profile → **Your French goals**.

## 6. Learn (the path)

The Learn tab shows the path: sections, units and lesson nodes. The current lesson is the one you can tap; earlier ones can be replayed; later ones are locked. A screen reader announces each node's state (*Completed. Practice again.*, *Locked. Complete earlier lessons first.*, *Cleared by your placement check. Review any time.*). Each unit has a guidebook (the book icon, labelled *<unit> guidebook*) explaining its grammar in plain language.

## 7. Sections and units

1. **Section 1: Beginner** — units *Basics 1*, *Greetings*, *Food*, *Animals*, *Travel*.
2. **Section 2: Building blocks** — *Gender & Articles*, *High-Yield Verbs*, *Cognates & False Friends*, *Numbers 0–100*, *Connected French* (liaison and elision).
3. **Section 3: Understand everyday French** — *Écoute !*, *Messages & panneaux*, *Annonces & consignes*, *Petits dialogues*, *Petites histoires* (listening and reading).
4. **Section 4: Speak your first French** — *Dis bonjour !*, *Je me présente*, *Les chiffres à voix haute*, *Décris-le !*.
5. **Section 5: Write everyday French** — *Écris qui tu es*, *Des phrases simples*, *Petits messages*, *Formulaires et messages*.
6. **Section 6: Talk with someone** — *Premiers échanges*, *Au café, au magasin*, *Trouver son chemin*, *Faire des projets* (conversations with a partner voice).

Each section ends with a **checkpoint** (section 6 leads to the A1 capstone).

## 8. Lesson exercise types

- **Choose** the meaning (tap one of four options; a speaker button plays the French).
- **Arrange the words** into a sentence from a word bank.
- **Match** pairs of words.
- **Type** the translation (accents are accepted with or without diacritics; typos in small words are marked).
- **Fill the blank** in a sentence.
- French-specific: **choose the article** (le/la/l'/les), **conjugate** a verb in a cloze, **number** drills, and concept cards that explain a rule before you practise it.
- Listening and reading exercises (section 3), speaking (section 4), writing (section 5) and conversation (section 6) — described below.

Tap **Check** to grade an answer, **Continue** to move on. Multiple-choice answers appear in a different order each time you sit a lesson (the same order if you reopen it the same day), so a position is never the clue. Wrong answers come back later in the same lesson until you get them right. **I don't know** appears only in the starting-point check and on steps that need audio or the microphone (**Skip this step**); ordinary lesson exercises are always answered. At the end you see a summary: reviews, new words, streak and XP.

## 9. Vocabulary

Practice → **Open vocabulary** (also the Learn tab header) opens the vocabulary browser. Filter by **All / Learned / Not yet / Nouns / Verbs / Expressions**, sort by **Course order**, or search in the language you learn or the language of the explanations. Each word shows its meaning, article and gender, pronunciation, an example sentence, and a memory-strength bar.

## 10. Rich dictionary

Every French word in the course has an entry: part of speech, gender, pronunciation (from the Lexique lexical database), an example sentence with translation, and confusable words to keep apart. Tap a word inside a reading passage to open its entry.

## 11. Memory: how review works

The app schedules review with a spaced-repetition algorithm (FSRS). Every word, sound and phrase you meet has a memory card; each time you answer, the card's next review date moves — sooner when you struggled, later when you knew it. You never rate yourself; your answers are the evidence. The strength bar on a word shows how likely you are to remember it right now.

**See the schedule.** Practice shows how many words come up in each of the next seven days and how much of what you have reviewed the app estimates you remember right now. When many words are waiting, it spreads them over the coming days, about ten a day. After an answer, **Why now** says when you last saw the word, the estimated chance that you still remembered it, and when it comes back. A word's detail shows when you last reviewed it and the same estimate. Profile → **Word memory** groups your words by how long they stay easy to recall: under 7 days, under 30, under 90, and longer. These numbers are estimates of the review schedule. They say nothing about your language level.

**A schedule fitted to you.** The default schedule comes from the review histories of many people. Once you have 400 reviews made at least a day after the one before, Profile → **Fit to my memory** works out a schedule from your own history, on your device, in about two seconds. The app keeps it only if it predicts your latest reviews, set aside as a check, clearly better than the default, and it never moves far from the default. Reviews already planned keep their dates. If the default stays, you can ask again after some more reviews. **Back to the default schedule** undoes it: words the default schedule would ask sooner move to that earlier day. Each language has its own.

**Other sentences.** A word you are learning keeps the sentence you learned it with. Once the app estimates that you remember it for three weeks or more, the panel after an answer changes to other sentences from the stories, and only those in which you know every other word of the course's list. Names and small words outside that list may appear.

**Two words mixed up.** If you choose the same wrong word twice and the two words look alike (German *Wein* and *Bein*), one more question in Today puts them side by side. It is practice and does not change any review date.

## 12. Today

The **Today** tab builds one session from what your memory needs: reviews that are due first (most at risk first), then new material from your current unit, then mixed practice, then a short matching finale. Choose a **Session length** — 5, 10 or 15 minutes — and tap **Start today's session**. On a device that can record, a **Can't speak now** switch appears above the button: turn it on and speaking reviews are left out of that session and stay due.

**After a break.** If you have been away for more than three days, and at least five words are waiting, Today opens with a small session (the 5-minute length): about five minutes, the words you most probably still know first, and nothing new. The other words are spread over the next days. For a week, the app does not count the words that waited.

In French, `es-vi`, `de-vi`, `it-vi`, `pt-vi`, `ja-vi`, `zh-vi`, `ko-vi` and `en-vi`, Today also brings **new words a day** from the course's word list — only from units you have reached, in the order the course teaches them. Set how many under Profile → Learning → **New words a day** (0–15, default 5; 0 turns it off).

Below the session, **Story for today** suggests a short graded story (see *Read & listen* in section 20). It only suggests a story with at most 10 words that are new to you. Until one exists, the card says how many more words to learn first. If you looked up a word in a story although you know it well, Today asks it first from the next day on, at most three such words. Looking a word up is not counted as a mistake.

**Which Portuguese?** The Portuguese course for Vietnamese speakers teaches Brazilian Portuguese, in text and in sound. Words from Portugal are shown in notes and accepted when you type them. The A1 practice in that course borrows the structure of ACESSO, but ACESSO itself is held in European Portuguese: if you plan to take it, practise with audio from Portugal as well.

**A guess before a new word.** In the courses for Vietnamese speakers, some new words look like a word you already have: through Hán-Việt in Korean, Japanese and Chinese, or through English in German, Spanish, Italian, French and Portuguese. Before such a word is taught, Today may show it in a sentence and ask you to guess the meaning. The card then says whether the likeness holds, is only near, or is a trap. A guess gives no points and is not remembered; the word is taught next as usual. **I don't know yet** is always a fine answer.

**A second language.** When you start another course, words you remember in the first can help. If six or more words of the new course share both origin and meaning with words you remember, Today shows **words you nearly know**: look through them and try up to six. A word you get right first time counts as known and comes back for review; the others are taught as new words. If words of the other language are due, Today also offers **Keep … warm**, a review of at most five of them; it leaves out words that mean the same as today's new words. Turn it off under Profile → **Keep the other language warm**. If you close the app in the middle of that review, it opens in the other course; switch back from the course picker.

**Your own trial.** In Profile you can compare two ways of learning on your own words: guessing a word before it is taught, reviewing a word inside a story, or meeting a word in a new sentence. The app offers only comparisons for which the course has enough words. When you start one, the app splits your words into two groups at random; each group is taught one way, and both ways are good teaching. A word counts only when you answer it again after at least 7 days, so a result usually takes months, and a trial ends after a year. The app can see only large differences, so often there is no conclusion. The result stays on the phone; if you share it, the file holds counts only. You can stop at any time.

## 13. Review

Practice → **Review words**, **Review listening** and **Review speaking** each open a review session for that skill. In a review you can tap **Undo this review** right after answering if you tapped the wrong thing. Skipped speaking reviews stay due.

**Mistakes you often make.** When a wrong answer breaks one of the grammar rules the app knows, it shows the rule. If the rule is about another right answer, closer to yours than the one shown, you see that answer too. With it comes the Vietnamese beside the target language where the mistake comes from Vietnamese. You then make the sentence again at once. This does not change your result. When you break the same rule in two different sentences, it appears under Practice → **Mistakes you often make**, and it is ready for a first review from the next day. Today takes up new rules one at a time, so with several rules a review can come some days later. Under Practice you can read each rule with examples and practise it whenever you like. A new rule is practised on its own; once three rules have been reviewed twice, they come mixed. That feels harder, because you have to see for yourself which rule a sentence needs. The app keeps which rule you broke and when, not what you wrote.

## 14. Listening practice

Listening exercises play a recorded clip (**Play audio**, then **Play again**). Tap **Slow** for a slowed replay. In practice you can replay as often as you like; in scored checks the number of plays is limited and shown. Answer the comprehension question, then **Check**.

**Ear lab.** Some courses have sounds that are easy to mix up. Where the app has enough clips for them, Practice shows the card **Ear lab**; a course without clips has no card. You need sound; headphones help. For each pair of sounds:

1. A **short check** of 12 questions: you hear a word or a sentence and choose the spelling that matches the sound. In a sentence a bar shows where to listen; the sentence itself appears only after your answer, in training. The app does not say right or wrong. With 85 % or more right there is nothing to train, and the app says so.
2. **How to tell them apart**: where tongue and breath go, compared with sounds you know.
3. A longer **check before training**, then **sessions** of about 60 questions, at most 10 minutes, one a day. You start with one voice at a time; when you do well, the voices are mixed. After a mistake the app plays the clip, another one with the other sound, and the clip again. Sessions with fewer than 20 questions are not counted.
4. After six sessions the same **check again**, and once more 30 days later. The app compares before and after, and says so when there is no progress or when the difference can be luck. The last check is one more number for you, without a verdict.

In the checks before and after training, every question has a voice or a word that is not used in training. Not both: many questions use a word you did train, said by a new voice. The result tells you how many questions have a new voice and how many a new word. The short check at the start uses clips from the training. The label **Computer voice** means the clips were not spoken by people. Hearing the sounds better does not by itself improve your pronunciation. Nothing here changes your reviews, points or estimated level. If a check showed that you mix sounds up, Today may remind you, at most once a week.

## 15. Speaking practice

Speaking exercises come in two kinds: **repeat after the model** (you hear a model clip and say it back) and **say it yourself** (you get a situation and facts, and produce the sentence). Tap **Record your answer**, speak, tap **Stop recording**. The app shows *I heard: …* with what your device's recogniser understood, and either *Sounds right — check to continue!* or *Not quite. Try again, or check what you have.* You can **Play back my recording** before you decide. You have two attempts; then the model answer is shown.

### Shadowing

Practice → **Shadowing** is for saying sentences after a model, as often as you like. It opens once you have finished one or two units, in the courses with a review schedule; if the starting-point check placed you further on, it is open at once or after that.

1. Tap **Hear the model**. A short line above the sentence says what to listen for: the rhythm, the pauses or the melody of the whole sentence.
2. Tap the microphone, say the sentence, tap again to stop. The app then plays the model and your recording, one after the other. **Hear both again** repeats this.
3. Say it again, or go on to the **Next sentence**. You decide.

There is no score. We measured whether the app could judge single sounds and it would have been wrong too often, so it does not try. This practice gives no XP and does not change your reviews or your level estimate.

A session has up to eight sentences that you have already met: from units you finished or were placed past, and from stories you read to the end. Tomorrow brings another set. In the Korean course your device's own voice reads the model. In French it reads sentences from unit 6 on, if your device has an offline French voice; without one you get the sentences with a recorded clip.

No speech recognition runs here. The recording stays on your device and is deleted when you record again, go on, close the screen or leave the app. If you do not allow the microphone, or the device cannot record, you can still hear the model and say the sentence; you just cannot hear yourself.

## 16. Microphone permission

The first speaking exercise asks for **microphone** and **speech recognition** permission; Shadowing asks for the microphone only, when you first tap its microphone button. If you decline, the exercise shows **Allow microphone**, or **Open Settings** when the system will no longer ask; every speaking step also offers **Skip this step**.

- iPhone: Settings → Privacy & Security → Microphone, and Settings → Privacy & Security → Speech Recognition.
- Android: Settings → Apps → Learning French with Tracy → Permissions → Microphone.

## 17. Device and network speech behaviour

Recognition is done by your device's system service, not by the app. Before your first attempt the app checks whether your device has an on-device model for the language you learn. If it does not, you see this notice (here for French): *Speech recognition is provided by your device's system service. Without an offline French model it may use the internet to recognize what you say. This app itself never uploads or stores your recording — and you can always skip speaking.* Tap **Got it** to continue or skip. The app deletes the temporary recording of each attempt when the step ends and keeps no transcripts.

## 18. Writing practice

Practice → **Practice writing** (and section 5 lessons) gives guided writing tasks: a short instruction plus the facts to use (for example a name, a city, a time). Type your French in **Your French answer** and tap **Check**. Feedback names exactly what is missing ("You included a greeting, but not the time") or what to change; it never scores grammar it cannot check. Form tasks show labelled fields (Prénom, Âge, Ville…) — write just the fact in each box. Open practice tasks (*Write freely in French*) accept any French about the topic.

## 19. Conversation practice

Practice → **Have a conversation** starts a short spoken exchange with a partner voice: greet, order, ask the way, buy a ticket. Each of your turns is recorded like a speaking exercise; the partner answers what you said. If you did not understand, tap **Hear it again** or, except in the French courses for now, say so in the language you are learning ("Can you say that again, please?"): that is help, not an answer, and costs nothing. If the partner did not understand, it rephrases once; **Skip this step** moves on. The transcript of the exchange stays on screen so you can read back what was said.

## 20. Reading

Reading passages (section 3) are short notices, messages and texts. Tap any word to see its meaning. Answer the comprehension questions; in checkpoints the passage stays visible while you answer.

### Read & listen (graded stories)

French, `es-vi`, `de-vi`, `it-vi`, `pt-vi`, `ja-vi`, `zh-vi`, `ko-vi` and `en-vi` include short stories (150–400 words) written almost entirely with words the course teaches. Each also has a few very short stories (two to seven) that use only the words of the first three units, for your first days. These are read aloud with your phone's voice. Open them from Practice → **Read & listen**, or from **Story for today** on the Today tab. The list puts first the story with **3–6 words that are new to you**, worked out from the words you have already learned; each story shows its level (1–4) and how many of its words are new to you.

In the reader:
- **Listen** plays the story sentence by sentence and highlights the sentence being read; the speaker button on a line plays from there.
- A story without bundled audio is read along in your phone's own voice, marked **Device voice**. It works offline and its quality depends on the phone. If the phone has no offline voice for the language, you see the text only, with a one-line hint: install that language's offline voice in Android settings (*Text-to-speech output*), then come back to the story. The app downloads nothing itself.
- **Tap a word** for its meaning; the story's new words are underlined. **Learn this word** adds any other word to the word check at the end.
- **Tap a sentence number** for its translation.
- **I've read it** opens three questions about the story (feedback only — nothing is scored or stored).
- **Check the new words** runs a short check: each new word is shown once, then asked once. This check and the questions inside the text (below) update your review schedule; reading, listening and looking words up never do.

**Questions inside a story.** If a word of the story is due for review and you probably still know it, a small card after its sentence asks what the word means. Your answer counts as a review of that word. You can skip the card and read on: then nothing is recorded. The voice stops at the end of that sentence, never inside it; **Keep listening** goes on. There is at most one question in eight sentences and five in a story, none on your first reading of a hard story, and none about a word whose meaning you have already opened. A due word you have probably forgotten is not asked: its meaning stands under the sentence, and the word stays due. **Stop asking in stories** on the card, or Profile → **Ask about words in stories**, turns both off.

Among stories at your level the easier ones come first; within the same level, the one with more words due for review. A story you read in the last seven days waits behind the others.

### Your own texts

Practice → **Read & listen** → **Read something of your own** opens texts you bring yourself, in every course that has stories. Paste a text, or open a `.txt`, `.srt`, `.vtt` or `.epub` file. A book or a very long text is added one chapter or part at a time. A book locked with DRM cannot be opened.

- **What you know:** a line such as *You know about 82% of the words in this text.* It counts words that are in your reviews. Numbers and small grammar words are left out. Names and words outside the course can make the figure lower. It is an estimate about this text, not about your level.
- **Tap a word** for its meaning. Underlined words are not learned yet; words on grey are being learned. If a form can belong to two words, you see both. Reading and tapping never add a word to your reviews.
- **Word links are found by spelling and can be wrong.** Where the sentence speaks for another word (*la comida*, the food, is no form of *comer* there), the app says that it is not sure, and you can write down the meaning yourself.
- **Words to learn** lists the unknown words, the ones used most in the text first. Tick up to eight and tap **Learn**: each is shown once and asked once, and then comes back in your reviews.
- **Words the app does not have:** write the meaning yourself and save. You review these words in **Your own texts** → **Words you added**. They count neither as words of the course nor in the level estimate.
- **Listen** uses your phone's offline voice, as for a story without bundled audio.
- **Next page** marks the page as read and keeps your place. The bin deletes a text or a word; words you learned from the course's list stay.

Texts stay on your device and are part of the backups you make. Limits: 50 texts, 200,000 characters each, files up to 5 MB, books up to 30 MB. If a few characters of a file are damaged, the app says so and shows � in their place. If a file shows wrong letters, save it again as UTF-8.

## 21. Checkpoints

Each section ends with a checkpoint (Learn tab, after the last lesson; *Finish this section's lessons to unlock*). Checkpoints are scored: option order is shuffled every time, listening clips have limited plays, and the speaking checkpoint needs the microphone (**Got it — start the check** after the permission notice). Results show which goals you demonstrated; you can retake a checkpoint after the cooling-off period shown on the results screen.

## 22. A1 capstone

After section 6 the **A1 check** (Profile → Your French goals → **Take the A1 check**) combines listening, reading, speaking, writing and conversation items. It needs speech recognition; on a device or platform without it the capstone screen says so before you start.

## 23. CEFR-aligned A1 estimate

Profile → **Your French goals** shows five skill areas — listening, reading, speaking, writing, interaction — with how many of the required goals you have demonstrated in checkpoints (for example *Listening 1/3*), and an overall line: *Demonstrated across all five skills* or *Not complete yet*. A goal counts only when a scored checkpoint shows it; the capstone alone never completes a skill.

## 24. Why it is not official certification

The estimate is what this course's own checks observed. It is not an official CEFR examination, not certified and not recognised by any authority; an official level comes only from an accredited examination. The Goals screen says this in its own words under **What this estimate is and is not**.

## 25. Goals screen

Besides the estimate, the Goals screen lets you **Find your starting point** / **Retake the check**. When your starting point is above the beginning of the path it also offers **Reset starting point** (with a confirmation: *Keep it* or *Reset*); otherwise it reads *Starting from the beginning.* Resetting the starting point never deletes completed lessons or review history.

## 26. XP, streak and activity

Profile shows **Day streak**, **Course XP**, **Today's XP**, **To review**, **Lessons done** and **Words learned**, plus a seven-day activity strip. A day counts for the streak when you complete a lesson or a Today session (local calendar day). Two days off a week do not end it. After a longer pause the streak **rests**: your last run stays on the page, and a new one starts when you continue. The app sends no notifications. Profile also shows how many of the last 30 days you practised and how many goals you have shown in checkpoints. Practice sessions give a smaller fixed XP and never count as completed lessons.

## 27. Backup export

Profile → Data → **Export progress** (*Save a backup file of everything.*) creates a backup file and opens the system share sheet — save it to Files/Drive or send it to yourself. The file contains your progress for every course in two parts — your settings, scores and check results, and your spaced-repetition cards with their review history; it contains no recordings, transcripts or personal identifiers. Unsaved review history from a session you are in the middle of is written out first, so the file is complete.

## 28. Backup import / restore

Profile → Data → **Import progress** (*Restore from a backup file.*) → pick the file → confirm **Import**. The app checks the file completely before touching your current progress; if anything is wrong it says why and your current progress is unchanged. A backup made by a newer version of the app is refused rather than guessed at. Backups made by older versions (before the local database) import normally. Before an import replaces anything, the app saves a copy of your current progress as `progress-before-import-<date>.json` in its own documents folder; if the import cannot be verified afterwards, your previous progress is put back automatically and the screen says so.

## 29. Data and privacy

Everything lives on your device: a local database holds your cards and review history, a settings store holds everything else. The first time a version with the local database starts over older progress, it moves your history across once and keeps a copy of the old progress as `progress-before-v4-<date>.json` in the app's documents folder. The app makes no network requests of its own, has no account, no analytics and no advertising. Speaking uses your device's system recogniser (see section 17). Deleting the app deletes all its data. The full policy is under Profile → **Privacy** and on the website. No AI checks or explains your work: the app finds and explains mistakes with rules that are part of it.

## 30. Accessibility

Every control has a screen-reader label and state; correct and incorrect answers are marked with a symbol and text, not colour alone; text follows the system size (reading passages up to 200%); dark mode follows the system or your choice under Profile → **Appearance** (*Device / Light / Dark*). Speaking steps are always skippable. See the accessibility statement on the website for the current status per feature.

The app's own language — every screen, button, hint and message — is Vietnamese or English: Profile → **App language** (*Device / Tiếng Việt / English*). *Device* follows your phone's language (Vietnamese on a Vietnamese phone, English otherwise). Course content (word meanings, questions, guidebooks) keeps the language the course was written in. French comes in both languages.

## 31. Offline usage

Lessons, Today, vocabulary, listening clips, reading, writing and checkpoints work without any connection.

## 32. What may still require network

- Speech recognition on devices without an on-device model for the language you learn (section 17).
- Downloading an offline text-to-speech voice in Android settings, if you want to hear stories that have no bundled audio (section 20). The app itself never fetches it.
- Installing and updating the app from the store.
- Opening the website links (Privacy, Support) from the Profile screen.

## 33. Troubleshooting

- **No sound:** check the silent switch and volume; make sure Bluetooth audio is routed where you expect; tap **Play again**.
- **Microphone unavailable:** allow the microphone and speech recognition in Settings (section 16); restart the exercise.
- **Speech recognition unavailable:** the platform has no recogniser (for example the web version). Use **Skip this step**; speaking reviews stay due.
- **Speech recognition needs internet:** the app told you your device has no offline model for the language you learn. Connect, or skip speaking.
- **Wrong recognition:** speak slower and closer to the microphone, in a quiet place; say only the sentence asked for; check *I heard: …* and retry.
- **Can't speak now:** in Today, tap **Can't speak now** before starting; speaking reviews are left for later.
- **No review due:** learn a new lesson on the path; Today will have material tomorrow.
- **Placement reset:** Profile → Your French goals → Reset starting point.
- **Backup import fails:** use a file created by Export progress; do not edit it; a truncated or newer-version file is refused and nothing changes.
- **Large text or layout issue:** every screen scrolls; if a control is unreachable at your text size, report it with the accessibility template.
- **Android sideload warning:** expected for a file not installed from Google Play.
- **Privacy questions:** Profile → Privacy, or the Support page.

## 34. Reset and placement behaviour

Resetting your starting point clears only the placement result (the "cleared" markers on the path); completed lessons, XP, streak and review cards stay. To start completely fresh, delete and reinstall the app (export a backup first if you might want it back).

## 35. Licenses and attributions

Profile → **Licenses & attributions** (*Software notices and data sources.*) names the sources: the Lingo Lessons base (MIT), Lexique 4 lexical data (CC BY-SA 4.0), the FSRS scheduler (ts-fsrs, MIT), and — under **Audio** — the recordings, the voices and the speech engines behind the bundled audio, each with its license. The full list, with the build tools, is `ATTRIBUTIONS.md` in the repository.

## 36. Support and contact

The Support page on the website has the FAQ and the contact routes; bug reports go to GitHub Issues with templates for bugs, audio or speech problems, accessibility issues and corrections of a course. The support email is duymank250997@gmail.com (it may change in a later version; the Support page always shows the current one). Never send voice recordings.
