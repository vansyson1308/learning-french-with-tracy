# The A1 exam practice (Brazilian Portuguese): sources of its structure

The track `pt.exam.a1_brasil` borrows the structure of ACESSO from the pages of the exam board only. It is not preparation
for ACESSO by itself, and no text of the app calls it that. Every text and question is original; nothing
here copies or paraphrases an item of an official paper.

**Why this structure.** Celpe-Bras, the Brazilian exam, has no A1: its certificates start at Intermediário
([Inep, Perguntas frequentes](https://www.gov.br/inep/pt-br/acesso-a-informacao/perguntas-frequentes/celpe-bras)). The only public A1 exam of Portuguese for adults
that we found is ACESSO, by CAPLE (Centro de Avaliação e Certificação de Português Língua Estrangeira, Universidade de Lisboa).
**Variety.** We found no page of CAPLE that names a variety as a rule. We infer European Portuguese: the board is the University of
Lisbon, and the texts and recordings of its CIPLE sample are European. The pages do not say how a Brazilian form is marked, so the
app does not say either. The course and its audio are Brazilian (D-12, `content/pt/VARIETY.md`). So the title of the track says
"Brazilian Portuguese", the Practice card and the first sentence of the description say that ACESSO is held in European Portuguese,
the description lists the words and forms that differ, and the track is `formatFidelity: "partial"`.

**Nationality.** Perguntas Frequentes: Portuguese nationality asks for at least CIPLE (A2). The description says so in one line,
because a learner may choose ACESSO for that purpose by mistake.

## Read (2026-12-22; the ACESSO page also on 2026-10-31)

| Document | URL | Version | Read |
|---|---|---|---|
| ACESSO, Certificado de Acesso ao Português | https://caple.letras.ulisboa.pt/exame/1/acesso | live page | yes: full text |
| Normas para a realização dos exames | https://caple.letras.ulisboa.pt/pagina/3/normas-para-a-realizacao-dos-exames | live page | yes |
| Perguntas Frequentes | https://caple.letras.ulisboa.pt/pagina/2/faq | live page | yes; its link to sample papers (`/pages/view/27`) answers 404 |
| Recursos | https://caple.letras.ulisboa.pt/pagina/49/recursos | live page | yes: a bibliography, no paper |
| CIPLE (A2) sample: reading and writing, listening, key | https://caple.letras.ulisboa.pt/files/exemplos/CIPLE_CL_PIE.pdf, `CIPLE_CO.pdf`, `CIPLE_CHAVE.pdf` | undated | yes: for the kinds of question only |
| ACESSO sample paper | none is linked; `files/exemplos/ACESSO_*.pdf` answers 404 | | **no: not published where we looked** |

## Facts

| Part | Time | Weight | What the page says |
|---|---|---|---|
| Compreensão da Leitura | 20 min | 20 % | shares one 40-minute slot with writing |
| Produção e Interação Escritas | 20 min | 15 % | filling in forms with personal information; very simple, short, informal texts |
| Compreensão do Oral | 25 min | 35 % | |
| Produção e Interação Orais | 8 to 10 min for a pair (the timetable says 10 to 15) | 30 % | two candidates where possible, filmed; starts with personal identification, then other topics |

- **Scale.** Muito Bom 85–100 %, Bom 70–84 %, Suficiente 55–69 %. Below 55 % the result is Insuficiente. No page states a minimum for a part.
- **Rules.** From 16 years. No dictionaries and no telephones. Missing a part annuls the exam (Normas, point 15).
- **Not published for ACESSO:** the number of items, the kinds of question, how often a recording is played, the points inside a part.
- **CIPLE (A2), the board's nearest sample.** Reading has 20 items: matching sentences with messages, notices with a/b/c, matching two columns, a longer text with a/b/c. Writing has a message (25–35 words) and an e-mail (60–80). Listening has 25 items; every text is heard twice; part 1 is a/b/c, part 2 matches sentences with places.

## App consequences

- **Four sections** with the published minutes and with the weights as points (20 + 15 + 35 + 30 = 100). `passRule`: 55 of 100 in total and every part taken. No minimum for a part is invented.
- **The course's own design**, and named as such in the description: 10 reading items, 2 writing tasks, 11 listening items, 2 conversations; three options; two plays; the split of points inside a part.
- **Writing** has the two things the page names: a form, and a short informal message.
- **Speaking** starts with personal identification as the page says. The real exam puts two candidates together; the app plays the examiner for one (`simulatedIndividually`).
- **Marks inside a task.** A share per field of the form and per turn of a conversation answered at the first try; a message without
  the task's points, or under eight words, earns nothing. The course's own rule: the pages say nothing about it.
- **Length.** Our recordings are short messages and dialogues; 25 minutes for 11 items leaves more time than the real paper probably does.
- **Language of the questions.** They are in Vietnamese; the real paper is in Portuguese. The description says that the real one is very likely harder.
- **No copying.** CAPLE reserves all rights in its papers.
- Read the pages again before a release that changes the track, and look for an ACESSO sample.
