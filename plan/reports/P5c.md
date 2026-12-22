# P5c — Học từ bài đọc của riêng bạn

Ngày 2026-12-22 · nhánh `phase-5/importer` (tách từ `phase-5/story-retrieval`) · prompt `plan/prompts/P5c-own-text-importer.md`.

## Tóm tắt (tiếng Việt)

1. **Người học tự đưa bài vào.** Dán văn bản, hoặc mở tệp `.txt`, `.srt`, `.vtt`, `.epub` qua trình chọn tệp của máy. App không xin quyền đọc bộ nhớ và không gửi gì đi.
2. **App cho biết một con số, không phải trình độ:** "Bạn biết khoảng 82% số từ trong bài." Từ chưa học được gạch chân, từ gặp nhiều đứng trước trong danh sách.
3. **Đọc và chạm từ không bao giờ tạo thẻ.** Người học tự chọn từ rồi bấm học; mỗi từ chỉ có thẻ nhận diện.
4. **Từ app không có** chỉ thành từ ôn khi người học tự ghi nghĩa. Những từ này nằm riêng, không tính vào số từ hay ước lượng trình độ.
5. **Bài và từ tự thêm nằm trong bản sao lưu**, xóa được từng mục, tối đa 50 bài.
6. **Chưa làm được:** chưa chạy trên điện thoại hay máy ảo. Từ điển tiếng Pháp mới có 126 từ nên bài tiếng Pháp thường có rất nhiều từ "ngoài từ điển".

## What changed

- **Reading files** (`src/lib/own-text/`: `decode`, `zip`, `markup`, `epub`, `subtitles`, `sentences`, `import`). Own code, no new library. An EPUB is unpacked in memory with limits on size, number of files and compression ratio; scripts, styles and links are dropped; an encrypted book gets its own message. Text files: UTF-8, UTF-16, Windows-1258/1252 and the usual Asian encodings; damaged bytes in a UTF-8 file are shown as � and the reader says so. A text or a chapter over 200,000 characters is offered in parts.
- **Finding the word** (`tokens`, `words`, `forms`). The lexicon databases do not contain the written forms, so the compiler now writes one file per language, `src/content/forms/*.json` (about 540 KB in all, loaded on demand), from committed data (kaikki verb tables, the authored plural lists) and spelling rules for Spanish plurals and German umlauts. Korean uses rules (`src/lib/languages/ko-reading.ts`), which read 97.8 % of the forms kaikki lists. Checked against the reviewed word links of the stories in eight courses, the reader finds 98.4 to 100 % of 45,000 words; a test keeps it above 98 %. Every content file that existed before is byte-identical.
- **Storage** (`library`, `stored`, learner store schema 3). Tables `own_texts` and `own_words`, or one JSON document on web. Backups carry both with counts that are checked after an import. Persist v14 changes nothing in the settings blob; it exists so that an older app refuses a backup whose texts it would lose.
- **Screens.** `/text` (list, paste, file, parts, own words), `/text/[id]` (reader) and `/session/own`. The reader uses the story reader's sentence rows, word sheet, device voice and encounter notes. The way in is a card on the stories screen.
- **Evidence.** Picked words run through the word check of the stories. A word of the learner's own keeps its schedule inside its own record: it is never in the course's cards, word statistics, mistakes or review log, so no level estimate can count it.

## Decisions that differ from the prompt

- **Form files instead of a `forms` table in SQLite.** The databases stay byte-identical, web needs no second path, and a language is loaded only when a text is opened.
- **An ambiguous form counts as known when one of its words is known** (Spanish *casa*: house, or a form of *casar*). Both meanings are shown and nothing is chosen.
- **Numbers and function words are not counted** in the share, nor what is plainly a name. Other names (at the start of a sentence, and all names in German, Chinese, Japanese and Korean) and words outside the course make the figure lower; the note under the figure says so.
- **"Pick the first five" leaves ambiguous words out**, and the list says so beside them. The learner can still tick them.
- **Own words are not in Today.** Their review starts from the own-texts screen, which keeps them apart.
- **Learning is offered for eight words at a time**, as after a story.
- **The warning about another language is only a hint**, given from 30 words on when less than 30 % of them are recognised.

## After the review

A fresh reviewer found links and figures that said more than we know. Changed, each with a test that failed before:

- Korean: 나는, 나도, 봄에 and the like are the pronoun or the noun again, 입은 and 배는 show both readings, and 하고 standing alone is 하다.
- Japanese: 132 words that are no verbs had verb forms (もう → もいます). The compiler now looks at the part of speech; a test checks every language. こと, とき, もの, 子ども and 友だち are read as words.
- A form that is only a verb in our lexicon is no verb after an article: *un bus* is a word we do not have, *la comida* is marked as unsure and the learner can write its own meaning.
- Files: one bad byte no longer turns a UTF-8 file into wrong letters; Big5, book pages in another encoding and Vietnamese files in Windows-1258 are recognised; rolling captions say each line once; two files that took 23 and 30 seconds take under half a second.
- Storage: a damaged own-text record costs only itself, never the cards or the backup. Look-ups in own texts have a cap of their own (200), so they push out no story notes. A word of the learner's own does not hide a course word.
- The reader says that words are found by spelling and that a meaning can be wrong.
- Two snapshot suites depended on when the icon font had loaded; they now wait for it. No snapshot changed.

Still open: Japanese nouns of two kana inside a longer stretch of kana (ねこが), nouns missing from our lexicon that stand without an article (Spanish *compra*), Mac Roman, ISO-2022-JP, TCVN3 and VNI files.

## Portuguese (added with pt-vi)

The reader works in pt-vi. `pt-morph.ts` adds what the endings miss: *fáceis*, *vendedora*, *comprá-lo*, *tá*. In the course's own stories it finds over 98 % of the linked words, like the other languages.

## Gates

On `fb2f8156`, in the cloud session, 2026-12-22:

- `gates.sh full`: green (types, lint, i18n, goldens, unit, integration, content drift, audio baseline, identity). The run before it failed in one integration snapshot, through a first attempt at the icon font fix that was taken back.
- `gates.sh web`: green (release export, no diagnostics, entry budget, browser smoke, user-guide walk).

The commit after it changes only the wording of the privacy policy and documents; types, lint, i18n, goldens and the unit tests were run again on it.

No phone and no emulator.

Tests: words and forms for en, fr, es, de, it, ja, zh and ko, and Portuguese through its plugin only; hostile files (UTF-16, Windows-1258, a 5 MB file, zip bombs, scripts in XHTML, tags in subtitles, empty text, text in another language); backup round trip and the v13 fixture; the screens through the real router (`integration-tests/own-text.test.tsx`).

A scripted browser run of a web export (390 × 844, Spanish, Vietnamese labels, not committed) went through pasting, reading, an ambiguous form, a word of the learner's own, learning and review without a page error. A file of 200,000 characters was open after half a second on the build machine; a phone will take longer.

## Found on the way

In the German stories some lower-case words are linked to the noun of the same spelling: "macht" to *die Macht* in 14 places ("Oma macht den Herd an"), "glaube" to *der Glaube*, "weg" to *der Weg* and "morgen" to *der Morgen* in 4 each, "mal" to *das Mal* in 3. Their word sheet shows the wrong meaning, and an answer about them counts for the wrong word. This branch does not change story content.

## Left for the owner

One walk on a real phone (`plan/OWNER-FINAL-CHECKLIST.md`, D): picking a file from Files and Drive, the device voice, the keyboard over the meaning field, speed with a long text, large text size.

**Merging:** another branch may also use persist v14. Whichever comes second must take v15; the own-text step has no effect on the data, so moving it is safe.
