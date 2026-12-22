# speech — ingest report (pt-vi)

Records: 56 · schema-valid: 56 · failed: 0 · validator errors after merge: 8

## Records

- ✅ line 1 `pt.speak.k_rep_ola`
- ✅ line 2 `pt.speak.k_greet`
- ✅ line 3 `pt.speak.k_bye`
- ✅ line 4 `pt.speak.k_rep_licenca`
- ✅ line 5 `pt.speak.k_pass`
- ✅ line 6 `pt.speak.k_sorry`
- ✅ line 7 `pt.speak.k_thanks`
- ✅ line 8 `pt.speak.k_rep_repetir`
- ✅ line 9 `pt.speak.k_repeat`
- ✅ line 10 `pt.speak.k_understand`
- ✅ line 11 `pt.speak.l_rep_name`
- ✅ line 12 `pt.speak.l_name`
- ✅ line 13 `pt.speak.l_from`
- ✅ line 14 `pt.speak.l_rep_live`
- ✅ line 15 `pt.speak.l_live`
- ✅ line 16 `pt.speak.l_age`
- ✅ line 17 `pt.speak.l_speak`
- ✅ line 18 `pt.speak.l_work`
- ✅ line 19 `pt.speak.l_rep_like`
- ✅ line 20 `pt.speak.l_like`
- ✅ line 21 `pt.speak.m_rep_dez`
- ✅ line 22 `pt.speak.m_price`
- ✅ line 23 `pt.speak.m_children`
- ✅ line 24 `pt.speak.m_kilo`
- ✅ line 25 `pt.speak.m_rep_meia`
- ✅ line 26 `pt.speak.m_time`
- ✅ line 27 `pt.speak.m_bus`
- ✅ line 28 `pt.speak.m_day`
- ✅ line 29 `pt.speak.n_rep_grande`
- ✅ line 30 `pt.speak.n_house`
- ✅ line 31 `pt.speak.n_cat`
- ✅ line 32 `pt.speak.n_car`
- ✅ line 33 `pt.speak.n_mother`
- ✅ line 34 `pt.speak.n_rep_quartos`
- ✅ line 35 `pt.speak.n_flat`
- ✅ line 36 `pt.speak.n_room`
- ✅ line 37 `pt.speak.cp4_evening`
- ✅ line 38 `pt.speak.cp4_thanks`
- ✅ line 39 `pt.speak.cp4_water`
- ✅ line 40 `pt.speak.cp4_name`
- ✅ line 41 `pt.speak.cp4_live`
- ✅ line 42 `pt.speak.cp4_job`
- ✅ line 43 `pt.speak.cp4_time`
- ✅ line 44 `pt.speak.cp4_price`
- ✅ line 45 `pt.speak.cp4_family`
- ✅ line 46 `pt.speak.cp4_dog`
- ✅ line 47 `pt.speak.cp4_city`
- ✅ line 48 `pt.speak.cp4_tree`
- ✅ line 49 `pt.speak.cap_time`
- ✅ line 50 `pt.speak.cap_price`
- ✅ line 51 `pt.speak.cap_sisters`
- ✅ line 52 `pt.speak.cap_day`
- ✅ line 53 `pt.speak.pl_shop`
- ✅ line 54 `pt.speak.pl_bye`
- ✅ line 55 `pt.speak.pl_apples`
- ✅ line 56 `pt.speak.pl_time`

## Validator errors (fix these records and ingest again)

- speech: pt.speak.l_name: prompt text "Bạn là Minh. Hãy nói tên của bạn." exposes the target answer "Minh" before the attempt
- speech: pt.speak.l_name: prompt text "You are Minh. Say your name." exposes the target answer "Minh" before the attempt
- speech: pt.speak.l_name: prompt text "Minh" exposes the target answer "Minh" before the attempt
- speech: pt.speak.l_live: prompt text "Curitiba" exposes the target answer "Curitiba" before the attempt
- speech: pt.speak.cp4_name: prompt text "Bạn là Lan. Hãy nói tên của bạn." exposes the target answer "Lan" before the attempt
- speech: pt.speak.cp4_name: prompt text "You are Lan. Say your name." exposes the target answer "Lan" before the attempt
- speech: pt.speak.cp4_name: prompt text "Lan" exposes the target answer "Lan" before the attempt
- speech: pt.speak.cp4_live: prompt text "Santos" exposes the target answer "Santos" before the attempt

## Written

- content/pt/speech/items.json
