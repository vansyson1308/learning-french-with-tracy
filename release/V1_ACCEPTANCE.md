# v1.0 acceptance

What the v1.0 candidate must meet (`plan/prompts/00-MASTER-PROMPT-v2.md`) and what was found. The tables between the markers are measured by `bun scripts/v1-acceptance.ts --write`; everything below them is written by hand, with the run or the file that shows it. Nothing here is a result from a real phone.

<!-- measured:start -->
| Course | Lessons | A1 words | A1 claim gate | Exam track (format sources) | Stories | Audio | Review |
|---|---|---|---|---|---|---|---|
| fr-vi | 108 | 126 | passed | fr.exam.delf_a1 (recorded) | 16 | 4.8 MB | AI review recorded, waits for the owner |
| es-vi | 109 | 627 | passed | es.exam.dele_a1 (recorded) | 52 | 9.5 MB | AI review recorded; beta label until the owner accepts |
| de-vi | 108 | 690 | passed | de.exam.goethe_a1 (recorded) | 57 | 9.5 MB | AI review recorded; beta label until the owner accepts |
| it-vi | 108 | 735 | passed | it.exam.cils_a1 (recorded) | 46 | 10.3 MB | AI review recorded; beta label until the owner accepts |
| pt-vi | 108 | 864 | passed | pt.exam.a1_brasil (recorded) | 41 | 7.8 MB | AI review recorded; beta label until the owner accepts |
| ja-vi | 108 | 726 | passed | ja.exam.jlpt_n5 (recorded) | 45 | 8.9 MB | AI review recorded; beta label until the owner accepts |
| zh-vi | 108 | 725 | passed | zh.exam.hsk_1, zh.exam.hsk_2 (recorded) | 42 | 9.5 MB | AI review recorded; beta label until the owner accepts |
| ko-vi | 108 | 783 | passed | ko.exam.topik_i (recorded) | 45 | 1.8 MB | AI review recorded; beta label until the owner accepts |
| en-vi | 108 | 750 | passed | en.exam.bac2_qd1481 (recorded) | 46 | 9.5 MB | AI review recorded; beta label until the owner accepts |

| Condition | Measured | |
|---|---|---|
| Nine courses from Vietnamese | 9 of 9 | ok |
| A1 may be claimed (claim gate) | 9 of 9 | ok |
| Exam track | 9 of 9 | ok |
| Stories | 9 of 9 | ok |
| Audio at most 12.0 MB a language, 88.0 MB in all | 71.6 MB | ok |
| No open P0 or P1 in KNOWN_LIMITATIONS.md | Open P0: none. Open P1: none. | ok |
<!-- measured:end -->

## Features

Shown by automatic tests in every pull request. "Emulator" names the flow of the Device acceptance suite that also opens it; the rest has not run on Android. Nobody has used any of it on a phone.

| Feature | Shown by | Emulator | Limits |
|---|---|---|---|
| Daily words, reviews first | `daily-words.test.ts` | today, offline today | |
| Graded stories with sound, tap for the meaning, due words asked in the story | `story-reading`, `story-recall`, `story-read-along` tests | stories | Korean stories use the phone's voice |
| The review schedule can be seen (FSRS) | `memory-view`, `memory-strength`, `fsrs-fit` tests | practice screen | |
| Your own reading: text, subtitles, EPUB | `own-text-import`, `own-text-library`, `own-text-words` tests | none | file picker is for the owner's walk, step 8 |
| Grammar from your own mistakes | `grammar-detect`, `grammar-answers`, `grammar-practice` tests, neighbour test | none | silent when it is not sure |
| Pronunciation | `shadowing.test.ts`, P5d report | shadowing | **Changed from the plan.** The app does not judge single sounds: measured on 1,126 recordings, only S and F reached 75 % right verdicts. "Nói theo" lets the learner compare by ear, in every course |
| Ear lab | `ear-engine`, `ear-store` tests | ear | English and Korean; the voices of the other languages did not pass |
| Hán-Việt readings for ja, zh, ko; words close to English | `hanviet`, `bridge-predict` tests | none | |
| Trying two ways of learning on yourself | `trial` tests | none | |
| AI tutor | `tutor-seam`, `tutor-remote` tests | none | **Not in the release build.** Stronger than "off by default": waits for the owner's terms with a provider (checklist C4) |

## Quality gates

| Gate | Result | Run |
|---|---|---|
| CI on `main`: types, lint, unit tests in five time zones, integration tests, content, goldens, LanguageTool, web end-to-end | @@CI@@ | @@CIRUN@@ |
| Device acceptance on `main`: Android emulator, API 34 and API 30 | @@DA@@ | @@DARUN@@ |
| Upgrade from RC3 with learner data; export, wipe, import | @@UP@@ | the `backup` and `core` lanes of the same run |
| Open P0 or P1 | none | `KNOWN_LIMITATIONS.md` |
| Beta labels | eight courses still carry one | they go when the owner ticks each review (`plan/OWNER-FINAL-CHECKLIST.md`); French has none |

What these gates cannot see: no person has listened to the bundled voices, no native speaker has read the courses (every review was made by AI), and no screen reader has been tried.

## Budgets

| Budget | Limit | Measured | How |
|---|---|---|---|
| Size on an arm64 phone | 150 MB | @@AAB@@ | base and arm64 parts of the unsigned Play bundle, `android-play-aab.yml` @@AABRUN@@ |
| Audio of one language | 12.0 MB | largest: Italian, 10.3 MB | `content/reports/audio-size.json` |
| Audio of all languages | 88.0 MB | 71.6 MB | same |
| First download on the web | 4.5 MB | 4.14 MB | `gates.sh web`, entry bundle |
| Cold start | 3.5 s | @@COLD@@ | emulator, API 34, `am start -W` |

## Store

| Task of P6a | State |
|---|---|
| Name and identity | Unchanged and passing `release:identity`. A new name is decision D-3, the owner's; after the first upload the package id can never change |
| Listing in Vietnamese and English | `PLAY_STORE_LISTING_V1.md`, held to Google's limits and to the courses in the app by a test |
| Pictures and feature graphic | `store/android/`, from emulator run @@PICRUN@@ |
| Data safety, privacy policy, permissions | "No data collected"; checked against `PRIVACY_INVENTORY.md` |
| Closed test | 14-day plan, guide for testers and feedback forms in Vietnamese |
| Build path | unsigned bundle from GitHub, signed by the owner (`PLAY_SIGNING.md`). Nothing has been signed or uploaded |
| Play account, signing, testers | **owner** |

## Đi thử trên điện thoại (chủ dự án, khoảng 30 phút)

Chưa ai làm phần này. Cài bản v1.0 đè lên bản cũ, bật **chế độ máy bay**, rồi đi lần lượt. Ghi ĐẠT hoặc LỖI kèm ảnh.

| # | Việc | Đạt khi |
|---|---|---|
| 1 | Mở app sau khi cài đè | Mở trong khoảng 3 giây; chuỗi ngày, điểm và thẻ ôn còn nguyên |
| 2 | Bộ chọn khoá | Đủ chín khoá từ tiếng Việt; tên khoá không bị cắt |
| 3 | Khoá Anh hoặc Pháp: bài 1 | Nghe được, nghe chậm được, trả lời xong có nhận xét |
| 4 | Khoá Nhật và Trung: bài 1 | Chữ hiện rõ, cách đọc hiện dưới chữ |
| 5 | Khoá Hàn: bài 1 | Có tiếng (giọng của máy); nếu máy không có giọng Hàn, app nói rõ |
| 6 | Hôm nay: một phiên | Ôn trước, từ mới sau; chạm "Vì sao hỏi lúc này" có giải thích |
| 7 | Một truyện ngắn | Chạm từ hiện nghĩa; có câu hỏi về từ đến hạn trong truyện |
| 8 | Đọc bài của riêng bạn | Dán được một đoạn báo; mở được một tệp `.srt` từ máy |
| 9 | Phòng luyện tai | Phân biệt được nút, nghe rõ, kết thúc có kết quả |
| 10 | Cố ý trả lời sai ngữ pháp | App nêu một quy tắc, hoặc im lặng; không nêu sai quy tắc |
| 11 | Bài nói | Hỏi quyền micrô khi chạm; máy không có gói ngoại tuyến thì báo và cho bỏ qua |
| 12 | Nói theo | Nghe mẫu, thu, nghe lại cả hai; rời màn hình thì bản thu mất |
| 13 | Thi thử: một phần | Đồng hồ chạy, phần nghe phát đúng số lần, có kết quả ước tính |
| 14 | Xuất tiến độ, xoá dữ liệu app, nhập lại | Mọi thứ trở lại, kể cả bài đọc của bạn |
| 15 | Cỡ chữ lớn nhất của Android, chế độ tối | Không chữ nào bị cắt ở ba tab chính |
| 16 | Cài đặt → Ứng dụng | Ghi lại dung lượng |
