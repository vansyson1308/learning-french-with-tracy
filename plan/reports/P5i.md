# P5i — Truyện là ôn tập

Ngày 2026-12-22 · nhánh `phase-5/story-retrieval` · prompt `plan/prompts/P5i-story-retrieval.md`.

## Tóm tắt (tiếng Việt)

1. **Ôn từ ngay trong truyện.** Từ đến hạn mà có lẽ người học còn nhớ thì được hỏi ngay sau câu chứa từ đó. Từ đã yếu thì app hiện nghĩa, không hỏi. Cứ tám câu có nhiều nhất một câu hỏi, cả truyện nhiều nhất năm; có thể bỏ qua, và một chạm là tắt hẳn.
2. **Đọc, nghe, tra nghĩa không bao giờ tính là ôn.** Chúng được lưu riêng, tối đa 500 mục, có trong bản sao lưu.
3. **Chọn truyện theo từ đến hạn**, truyện dễ hơn trước, và truyện vừa đọc trong tuần thì xếp sau. Từ đã nhớ lâu mà vẫn phải tra nghĩa thì được hỏi trước ở phiên Hôm nay của ngày sau.
4. **Từ đã nhớ lâu được gặp trong câu khác**, chỉ gồm những từ người học đã biết.
5. **Hai từ viết giống nhau bị nhầm hai lần** thì có một câu đặt chúng cạnh nhau.
6. **Phản biện tìm ra một lỗi đáng kể và đã sửa:** liên kết từ trong truyện đi theo mặt chữ, nên có câu hỏi "Sie" (ngài, anh, chị) mà đáp án lại là "cô ấy". Giờ app chỉ hỏi khi nghĩa của từ có mặt trong bản dịch của chính câu đó.
7. **Chưa làm được:** chưa chạy trên điện thoại hay máy ảo; thời gian đọc chỉ là ước tính, chưa bấm giờ với người học.

## What changed

- **Encounters** (`src/lib/stories/encounters.ts`, `record.ts`). Four kinds; passive ones are sentence ranges. Persist v13 with fixture, migration and backup tests. `inTextEvidence` accepts only an in-text answer by type, and a store test shows that the other three change no card and no log entry.
- **Questions** (`recall.ts`, `recall-card.tsx`, the reader). A due, reviewed `recognize` card with predicted recall of at least 0.7 under the learner's own weights. Both players take a set of stops and wait at the start of the next sentence. A question disappears once the learner has seen the answer.
- **One mutation per card.** An answered word is left out of the word check after the story, so its card moves once.
- **Choice of story** (`selection.ts`) and **Today** (`lookedUp`, at most 3). Without due or looked-up words both are what they were; the Today and scheduler goldens did not change.
- **Other sentences** (`other-sentence.ts`). The panel after an answer is the only place that shows one single sentence of a known word; word detail already shows all of them.
- **Mixed-up words** (`confusions.ts`). `ReviewLogEntry.chosen` holds the id of the wrong word. The log stores entries as JSON, so no SQL change was needed; undo and backup are tested.

- **The sense of a word** (`sense.ts`). A word is asked, shown or used as an example only where one of its meanings stands in the sentence's own translation, and never when it is a grammar word or shares its spelling with another word of the course. That leaves 44–75 % of the (story, word) pairs, depending on the course. In a sample of 306 passing spots, one was clearly another word (`十` inside 十二月).

## Decisions that differ from the prompt

- **Hard stories keep their old order.** Due words move stories only in the "right level" and "easy" groups. Among hard stories the closest one stays first.
- **Reading time also limits questions.** The first version reached an estimated 1.44 in the shortest stories, so a time budget now limits questions and shown meanings together.
- **Look-alike is judged by spelling only.** The `confusables` in the French lexicon are pairs of meaning (monnaie/argent), and E23 found no gain for those.
- **A word looked up or answered in a story in the last 20 hours is not asked in one again**, nor by Today; and a story read to the end in that time asks nothing.
- **The band goes before the number of due words** where words are still missing, and a story read in the last seven days waits behind the other readable ones.

## Independent review

No P0, three P1, nine P2. All are fixed, except that the overlap of near-synonyms among the options of any question ("sớm" / "sớm, chẳng bao lâu") is older than this branch and stays.

- P1: questions scored against a homograph (see "The sense of a word"); a look-up answered by Today two minutes later doubled a word's interval; a word answered and then tapped was asked again.
- P2: a learner's own pause was taken for the wait at a question; contrast pairs with two right answers; look-alikes too loose; long, hard stories won by their number of due words; a translation seen was forgotten on reopening; looked-up words took places of due ones after a break; two sentences in the guide and the policy promised more than the code does.

The reviewer's 60-day simulation, run again after the fixes: the longest run of one suggested story fell to 1 day (en-vi, fr-en), 2 (zh-vi) and 7 (ko-vi, 39 without the seven-day rule); no question on a card that was not due.

## Gates

`gates.sh full` (typecheck, lint, i18n, golden, unit, integration, content, audio, identity) and `gates.sh web` (export, no-diagnostics, entry budget, browser smoke, guide walk) all pass locally on `25f94cdf`; the pull request lists the CI results. Not run: a device or a screen reader.

Reading time (estimate, not measured with people): at most 1.3 in all stories of nine courses, with 100 words a minute, 8 s a question and 2 s a shown meaning (`story-recall.test.ts`). Against the length of the bundled audio alone, 53 of 128 stories pass 1.3 if every question is answered, and the worst reaches 1.53.

A scripted browser run of a web export (390 × 844, Spanish story with bundled audio, not committed): the voice waited after 2.9 s for a sentence of 2.6 s, and again after 47.3 s for sentences of 44.7 s; the question scrolled into view; the encounters and one review were stored; no page error. The same flow with the device voice and with no voice runs in jest (`integration-tests/story-recall.test.tsx`).

## Left for the owner

A look at the question card on a real phone, with a screen reader and with large text.
