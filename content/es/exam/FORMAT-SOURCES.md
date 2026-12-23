# DELE A1: official format sources

The `es.exam.dele_a1` track is modelled on the official 2020 documents. Every item is original, and nothing here copies an item from an official test.

## Read (2026-10-22, plan/prompts/P3e §1)

| Document | URL | Version |
|---|---|---|
| Guía de examen DELE A1 | https://agenda.cervantes.es/sites/default/files/DELE_A1_v2020_Guia-de-examen.pdf | 2020 |
| Especificaciones DELE A1 | https://agenda.cervantes.es/sites/default/files/Especificaciones_DELE_A1_2020.pdf | 2020 |
| DELE A1 exam page | https://examenes.cervantes.es/a1a2/a1_en.htm | live page then |

## Facts, as compared with the documents that day

| Section | Time | Tasks | Points |
|---|---|---|---|
| Reading | 45 min | T1: one text of 150–175 words, 5 questions with 3 options, the last with pictures. T2: nine texts of 20–30 words, 6 statements to match. T3: nine short advertisements, 6 people to match. T4: one text of 175–210 words, 8 questions with 3 options. | 25 |
| Listening | 25 min | Every recording is heard twice. T1: 5 short dialogues, 3 pictures each. T2: 5 announcements, 8 pictures. T3: a monologue, 8 beginnings and 11 endings. T4: a conversation of 160–185 words, 7 statements and 8 options. | 25 |
| Writing | 25 min | T1: a form, 15–25 words. T2: a postcard, e-mail or message, 30–40 words. | 25 |
| Speaking | 10 min, and 10 min to prepare | T1: monologue about oneself, 1–2 min. T2: monologue about one's surroundings, 2–3 min. T3: conversation about T1 and T2, with two questions by the candidate, 3–4 min. | 25 |

**Pass rule.** Reading and writing form one group, listening and speaking the other. Each group needs 30 of 50. A wrong answer costs nothing.

`content/es/exam/dele-a1.json` holds the same numbers, and the exam validator counts items and words against them.

## Newest-format check, 2026-12-22

- The institute is rebuilding its exam site. The old exam pages lead to https://cervantes.org/es/examenes/dele, which gives the dates of 2027 and says nothing of a new A1 format. A1 is offered in April, May and November 2027.
- The server of the two PDFs answered 503 that day, so they could **not** be read a second time. A web search found no newer A1 guide.
- **One number to look at again.** A summary sheet that a university keeps (https://ucm.es/data/cont/media/www/pag-93416/DELEEstructura2020.pdf) gives 20 minutes for A1 listening. The official guide read in October gave 25. The app follows the guide.
- Check the PDFs again before a release that changes the track, and give the new addresses in `formatSource` once the new site has them.
