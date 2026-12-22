# Portuguese variety — pt-vi (P3d)

**Production model: Brazilian Portuguese (português do Brasil).** Every target-language text the course models uses the Brazilian form: lesson prompts and options, sentences, readings, clip transcripts, speech targets, model answers, conversation partner lines, checkpoint, placement and exam-practice items. The reason is the voice rule of D-12: no two clean European Portuguese voices exist, and text and audio must be one variety (`plan/authoring/pt-plan.md`). The two course voices, Kokoro `pm_alex` and `pf_dora`, are Brazilian, and so is the `pt-en` pack.

**Portugal's forms are correct Portuguese.** A learner who types one has not made a mistake. The exam at A1, ACESSO, is European, so the course names the differences that matter there.

## The differences that matter at A1

### Words

A row with a lexeme is shown as a note on the teach card of the Brazilian word ("Ở Bồ Đào Nha: o autocarro") and accepted wherever a learner types an answer.

| Brazil (taught) | Portugal (accepted, shown as a note) | Lexeme |
|---|---|---|
| o ônibus | o autocarro | `pt:w:autocarro` → `pt:w:onibus` |
| o trem | o comboio | `pt:w:comboio` → `pt:w:trem` |
| o sobrenome | o apelido | none: in Brazil *o apelido* is a nickname, so the two never stand for each other; the exam note says it |
| o endereço | a morada | none; the exam note says it |
| o CEP | o código postal | none; the exam note says it |
| o térreo | o rés-do-chão | none; the exam note says it |
| entender | perceber | none: in Brazil *perceber* is to notice; the exam note says it |
| o celular | o telemóvel | `pt:w:telemovel` → `pt:w:celular` |
| o café da manhã | o pequeno-almoço | `pt:w:pequeno-almoco` → `pt:w:cafe-da-manha` |
| o banheiro | a casa de banho | `pt:w:casa-de-banho` → `pt:w:banheiro` |
| o suco | o sumo | `pt:w:sumo` → `pt:w:suco` |
| a geladeira | o frigorífico | `pt:w:frigorifico` → `pt:w:geladeira` |
| a xícara | a chávena | `pt:w:chavena` → `pt:w:xicara` |
| o ponto de ônibus | a paragem | `pt:w:paragem` → `pt:w:ponto-de-onibus` |
| o açougue | o talho | `pt:w:talho` → `pt:w:acougue` |
| o sorvete | o gelado | none: *gelado* is also the everyday word for ice-cold, which the course uses; typed answers accept it |
| o esporte | o desporto | `pt:w:desporto` → `pt:w:esporte` |
| a passagem (train, plane) | o bilhete | none: *o bilhete* is a word of both countries (in Brazil a metro ticket, a note); typed answers accept it |
| o cardápio | a ementa | none; typed answers accept it |
| o garçom | o empregado (de mesa) | none; typed answers accept it |
| a calça | as calças | none; an item lists *as calças* itself when it asks for the word |
| o aluguel | a renda | none: in Brazil *a renda* is income; typed answers accept it |
| a moça | a rapariga | none: *rapariga* is offensive in much of Brazil, so it is never shown; a typed answer accepts it |

`o sumo` is the one word the inherited `pt-en` pack teaches in Portugal's form. That pack keeps its bytes; `pt-vi` teaches *o suco*.

### Spelling

Accents that differ (*econômico / económico*, *o bebê / o bebé*, *o quilômetro / o quilómetro*) never decide a typed answer: the lenient comparison folds accents. These pairs differ in letters and are accepted the same way as words: *dezesseis / dezasseis*, *dezessete / dezassete*, *dezenove / dezanove*, *quatorze / catorze*, *a equipe / a equipa*, *o registro / o registo*, *a recepção / a receção*, *o Vietnã / o Vietname*. Dictation asks for the form that was read out, so there the exact form counts.

### Grammar

| | Brazil (taught) | Portugal (note) |
|---|---|---|
| "bạn" | *você* with the third-person verb: *você fala* | *tu* among friends: *tu falas*; *você* can sound distant |
| "các bạn" | *vocês falam* | *vocês falam* |
| happening now | *estou comendo* | *estou a comer* |
| object pronoun | before the verb: *Me chamo Lan.* | after it: *Chamo-me Lan.* |
| possessive | *meu pai* or *o meu pai* | *o meu pai* |
| "tôi có / có cái gì" | *tem um banco aqui* (spoken), *há* | *há um banco aqui* |

*Tu* also lives in parts of Brazil (the south, the northeast, Rio), often with the verb form of *você*: *tu fala, tu vai*. *Tu falas* is the written standard and Portugal's form. *Você* is the only model of the course. The concept card `pt:concept:persons` says this once; the paradigm tables carry the *tu* form (`pre:2s`) for recognition and no *vós*. Neither *tu falas* nor *tu fala* is ever wrong in a free answer: the rules in `pt_text.py` add both to every typed item with *você*, and in a compliment the pronoun may fall away (*Falas bem*).

### Two usages inside Brazil

- *Vou no mercado* (ir + em) is general educated speech; school and the written norm want *ao* or *para o*. It is accepted in speech items, conversations and free typed translations, refused where the contraction is the point and in dictation and tiles, and never a model.
- *casar* and *casar-se*, *saudade* and *saudades*, *a mãe do Bruno* and *a mãe de Bruno* are equal: the course models the first of each and accepts both.

A learner may answer *Chamo-me Lan* or *estou a comer*: the lessons list these as accepted alternatives. No engine rewrites grammar.

### Sound (what the learner will hear in this course)

*ti* and *di*, and final *te* and *de*, sound close to Vietnamese "chi" and to the j of English "jeans" in much of Brazil (*tia*, *dia*, *noite*); final *-l* sounds like "u" (*Brasil*, *hotel*). In Portugal *t* and *d* stay hard and weak vowels almost disappear. The app plays Brazilian audio only and says so.

## If a learner plans to take ACESSO (the exam note)

The A1 practice (`pt.exam.a1_brasil`) is in Brazilian Portuguese and borrows only the structure of ACESSO, which is held in European Portuguese. Its description gives the learner the words of forms, signs and shops in both varieties: *apelido, morada, código postal, rés-do-chão, telemóvel, autocarro, comboio, paragem, bilhete, pequeno-almoço, casa de banho, ementa, empregado, sumo, frigorífico, talho, desporto, perceber*; and the forms *tu falas, estou a comer, chamo-me, há*. More words that a learner in Portugal meets and the course does not teach: *os correios* (o correio), *a camisola* (o suéter; in Brazil a nightdress), *a T-shirt* (a camiseta), *o fato* (o terno; in Brazil a fact), *a propina* (the tuition fee; in Brazil a bribe). CAPLE does not say how a Brazilian form is marked, so the app does not say that it is safe or that it is wrong.

## How the rule is enforced

- `content/pt/lexicon/lexemes.json` marks Portugal's lexemes with `variety: { region: "portugal", equivalent }`. `scripts/lib/variety.ts` rejects such a form in any model text of `pt-vi`; accepted-answer lists are exempt.
- `src/lib/languages/pt.ts` (`alignAnswerToKey`) rewrites a typed Portuguese-of-Portugal word to the Brazilian one, article included, only when the key has the Brazilian word. *O fato* (Brazil: the fact; Portugal: the suit) is not in the list, because the words mean different things.
- A regional lexeme is never a syllabus word and never a daily new word.

## Adding a pair

Add the regional row to `content/pt/_drafts/_generators/core-pt.txt`, the pair to `PORTUGAL_WORDS` in `src/lib/languages/pt.ts` and the row above, then run `content/pt/_drafts/_generators/pt-pipeline.sh`.
