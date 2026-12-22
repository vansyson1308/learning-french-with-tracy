"""What counts for each point of the two DELF A1 messages (P5k), compared without accents.

A point is there when a fixed run of words is there (the first list), or when ONE sentence holds a word of every
group of a pattern: a kind of home + a word of moving in, a room + "there is". Rewritten that way after the second
answer review of 2026-12-22: a list of whole phrases refused one natural answer in five and took "J'ai acheté un gâteau".
"""

def words(text): return [w.strip() for w in text.replace("\n", ",").split(",") if w.strip()]
def pat(*groups, none=(), **flags): return {"all": [list(dict.fromkeys(g)) for g in groups], **({"none": list(none)} if none else {}), **flags}

DAYS = words("lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche")
WHEN = DAYS + words("ce soir, ce midi, demain, week-end, la semaine prochaine, aujourd'hui, heures, midi, le soir")
GREET = words("bonjour, bonsoir, salut, coucou, cher, chère, hello, chers, chères")
CLOSE = [*words("""à bientôt, à très bientôt, à plus, à plus tard, à tout à l'heure, à la semaine prochaine, à demain, à ce soir, bises, bise, grosses bises, bisous, gros bisous, je t'embrasse, je vous embrasse, amitiés, amicalement,
cordialement, bien cordialement, bien à toi, bien à vous, au revoir, bonne journée, bonne soirée, bonne semaine, bon week-end, bon dimanche, bon après-midi, bonne nuit, bon courage, passe une bonne, merci d'avance, ton ami, ton amie, votre ami, votre amie,
j'attends ta réponse, j'attends votre réponse, à très vite, à vite, salutations, on se voit bientôt, on se voit vite, te voir bientôt, te voir vite, te revoir bientôt, te lire bientôt, prends soin de toi, prenez soin de vous, porte-toi bien, mon amitié, biz, tchao, ciao ciao"""), *[f"à {d}" for d in DAYS]]
# The candidate's manual names "Salut" among the ways to say goodbye: it closes at the end of the letter, and opens at its top.
CLOSE_AT_END = [pat(words("salut, ciao, je t'attends, on t'attend, a+"), last=True)]

# --- a: the new home
HOMES = words("chambre en ville, appartement, apartement, appart, maison, studio, logement, immeuble, villa, chalet, duplex, colocation, chez moi")
OF_HOME = words("changé d'adresse, nouveau quartier, nouvelle adresse, nouvelle chambre")
HOME = words("""j'ai déménagé, nous avons déménagé, on a déménagé, je viens de déménager, nous venons de déménager, on vient de déménager, je déménage, nous déménageons, j'ai emménagé, nous avons emménagé, on a emménagé, je viens d'emménager, nous venons d'emménager, j'emménage, nous emménageons,
j'habite maintenant, maintenant j'habite, j'habite dans un, j'habite dans une, nous habitons dans, on habite dans, je vis dans, nous vivons dans, on vit dans, je vis maintenant, maintenant je vis, nouveau chez moi""") + OF_HOME
NOT_MOVED = words("je cherche, nous cherchons, on cherche, tu habites, vous habitez, je voudrais, j'aimerais, pour la maison, pour l'appartement, à la maison")
# Somebody else's new home is not the writer's news.
THEIR_HOME = [f"{who} {has}" for who in words("ma sœur, mon frère, mon ami, mon amie, mon cousin, ma cousine, ma mère, mon père, mon fils, ma fille, mon voisin, ma voisine, mon collègue, ma collègue") for has in ("a un", "a une", "a son")] + words("mes parents ont, mes amis ont, il a un, il a une, elle a un, elle a une, ils ont, elles ont, tu as un, tu as une")
HOME_S = [
    pat(words("j'ai pris, nous avons pris, on a pris, j'ai reçu, j'ai les clés"), HOMES, none=NOT_MOVED),
    pat(words("nouveau, nouvel, nouvelle, neuf, neuve"), HOMES, none=NOT_MOVED + THEIR_HOME),
    pat(words("""acheté, acheter, trouvé, de trouver, loué, je loue, nous louons, on loue, de louer, changé, changer, enfin, déménagé, emménagé, déménager, emménager, suis dans, sommes dans, est dans,
        j'ai un, j'ai une, j'ai maintenant, j'ai mon, nous avons un, nous avons une, on a un, on a une"""), HOMES, none=NOT_MOVED),
    pat(words("j'habite, nous habitons, on habite, je vis, nous vivons, on vit"), words("maintenant, depuis hier, depuis une semaine, depuis un mois, depuis peu, depuis 2, depuis le") + [f"depuis {d}" for d in DAYS])]

ROOMS = words("""chambre, chambres, cuisine, salon, séjour, salle, salles, balcon, balcons, jardin, terrasse, garage, étage, étages, pièce, pièces, fenêtre, fenêtres, quartier, rue, vue, ascenseur, cave, parking, piscine, bureau, meubles, toilettes, douche, voisins, mètres carrés, m2, cour, toit, porte, lumière, espace, beaucoup de place, mur, murs, sol, lit, lits, canapé, frigo, machine à laver, wifi, wi-fi, entrée, couloir, placard, placards, chauffage""")
AROUND = words("parc, école, écoles, magasin, magasins, supermarché, boulangerie, arbre, arbres, fleurs, lac, métro, gare, plage, mer, forêt, rivière, restaurants, cafés, tram")
LOOKS = words("""grand, grande, petit, petite, beau, bel, belle, joli, jolie, calme, tranquille, clair, claire, moderne, vieux, vieille, vieil, ancien, ancienne, confortable, lumineux, lumineuse, propre, cher, chère, spacieux, spacieuse, agréable, magnifique, ensoleillé, ensoleillée, meublé, meublée,
    bruyant, bruyante, pratique, blanc, blanche, bleu, bleue, jaune, vert, verte, rouge, mignon, mignonne, neuf, neuve, simple, sombre, froid, froide, chaud, chaude, carrés""")
NICE = words("super, génial, géniale, parfait, parfaite, sympa, idéal, idéale, comme un rêve")
PLACES = words("dans le centre, dans la rue, au nord, au sud, près, à côté, au centre, centre-ville, loin, en face, au premier, au rez-de-chaussée, au bord, minutes de, minutes du, minutes à pied")
IT_IS = words("il est, elle est, c'est, il n'est pas, elle n'est pas, ce n'est pas, ils sont, elles sont, il fait")
HAS = words("il y a, y a, il n'y a pas, il a, elle a, on a, j'ai, nous avons, nous n'avons pas, je n'ai pas, est, sont, avec, maison a, appartement a, studio a, immeuble a, logement a, donne sur, avons")
NOT_HOME = words("""au lit, cuisine vietnamienne, cuisine française, la cuisine pour, fait la cuisine, faire la cuisine, je cuisine, est-ce que, mon frère, ma sœur, mon mari, ma femme, mon fils, ma fille, mon ami, mon amie, mon chat, mon chien""")
DESCRIBE = words("deux chambres, trois chambres, quatre chambres, deux pièces, trois pièces, quatre pièces, grand jardin, petit jardin, grand balcon, petit balcon, près de, près du, à côté de, à côté du, au centre")
DESCRIBE_S = [pat(HAS, ROOMS, none=NOT_HOME), pat(words("il y a, on voit, je vois, nous voyons"), AROUND, words("devant, derrière, à côté, près, en face, autour, dans la rue, dans le quartier, de la fenêtre, du balcon")), pat(HOMES, LOOKS + PLACES + NICE), pat(IT_IS, LOOKS + PLACES + ROOMS, none=NOT_HOME + words("il fait beau, il fait froid, il fait chaud, malade, au lit"))]

MEAL = words("dîner, dîne, dînes, dînons, dînez, manger, mange, mangeons, mangez, déjeuner, déjeune, déjeunons, souper, repas, fête, soirée, apéro, apéritif, crémaillère, boire un verre, prendre un verre, prendre un café, boire un café, boire un thé, barbecue, pizza, pizzas, phở, pho, nem, nems, raclette, crêpes, gâteau, un plat, spécialité, spécialités")
WITH_YOU = words("""tu viens, viens tu, viens, venir, venez, vous venez, passer, passe, passez, tu veux, veux tu, vous voulez, voulez-vous, tu voudrais, tu aimerais, tu peux, peux-tu, vous pouvez, pouvez-vous, tu pourrais, avec toi, avec vous, pour toi, pour vous, t'attends, vous attends,
    libre, libres, disponible, disponibles, ça te va, ça vous va, d'accord pour, tu es là, t'invite, vous invite, invité, invitée, invités, ça te dit, dînons, mangeons, déjeunons""")
AT_HOME = words("chez moi, chez nous, à la maison, avec moi, avec nous, ensemble, avec toi, avec vous, mon appartement, ma maison, notre maison, notre appartement, mon studio") + WHEN
NOT_INVITING = words("je viens, je vais, je veux venir, tu viens de, tu viens du, tu viens d', je viens de manger, je viens de dîner")
# A bare "tu viens ?" or "je t'invite samedi" invites to the home the letter is about, unless it names somewhere else.
COME = [*words("""tu viens, viens-tu, viens, venez, vous venez, viendras, viendrez, je t'invite, je vous invite, t'inviter, vous inviter, nous t'invitons, nous vous invitons, on t'invite, on vous invite, tu es invité, tu es invitée, vous êtes invités,
je t'attends, je vous attends, on t'attend, nous t'attendons, ça te dit, ça vous dit, tu veux passer, veux-tu passer, tu peux passer, peux-tu passer"""),
    *[f"{v} venir" for v in ("tu peux", "vous pouvez", "peux-tu", "pouvez-vous", "tu veux", "veux-tu", "vous voulez", "voulez-vous", "tu voudrais", "voudrais-tu", "tu pourrais", "pourrais-tu")]]
ELSEWHERE = [f"{v} {to}" for v in ("viens", "venez", "venir", "viendras", "viendrez", "invite", "inviter", "passer", "invitons", "attends", "avec moi", "avec nous", "samedi", "dimanche", "demain", "vendredi", "ce soir") for to in ("au", "aux", "à la", "à l'")] \
    + words("""cinéma, parc, piscine, café, restaurant, plage, marché, concert, musée, théâtre, stade, match, bibliothèque, montagne, magasin, magasins, école, en cours, en classe, en france, en ville, en vacances, en voyage, au vietnam, à paris, à hanoï, gare, bowling, zoo, foot, football, tennis, vélo, film, promenade, shopping""")
INVITE = words("""viens chez moi, venir chez moi, venez chez moi, venez chez nous, viens chez nous, venir chez nous, viens à la maison, venir à la maison, venez à la maison, venir à mon appartement, venir dans mon, passe à la maison, passer à la maison, passe chez moi, passer chez moi,
te recevoir, t'accueillir, t'inviter à dîner, t'inviter à manger, vous inviter à dîner, t'inviter chez, t'invite chez, t'invite à dîner, t'invite à manger, viens visiter mon, viens visiter ma, venir visiter mon, venir visiter ma, viens voir mon, viens voir ma, venir voir mon, venir voir ma""")
INVITE_S = [
    pat(["on"], MEAL, words("ensemble, chez moi, chez nous, avec toi, avec vous")),
    pat(WITH_YOU, MEAL, AT_HOME),
    pat(words("tu manges, tu dînes, vous mangez, vous dînez"), words("avec moi, avec nous, chez moi, chez nous")),
    pat(COME, none=NOT_INVITING + ELSEWHERE),
    pat(COME, MEAL + HOMES + words("chez nous, rue, avenue, boulevard, adresse"), none=NOT_INVITING),
    pat(words("je fais, on fait, nous faisons, j'organise, nous organisons, on organise, je prépare, nous préparons, on prépare, il y a"), MEAL, WHEN + AT_HOME)]

# --- b: ill, not in class
COURSE = words("cours, classe, école, leçon")
TODAY = words("aujourd'hui, ce matin, ce soir, cet après-midi, demain, là, avec vous, avec toi")
NOT_ABSENT = words("je ne sais pas, je ne comprends pas, tu ne, vous ne, pas bien, pas mal, ça ne va pas, pas en forme, pas de problème")
I_AM_NOT = [words("ne, n', pas"), words("je, moi, j'ai, impossible")]
ABSENT = words("""je ne peux pas venir, je ne pourrai pas venir, je ne viens pas, je viens pas, je ne vais pas venir, je ne viendrai pas, je n'irai pas, je ne suis pas là, je ne serai pas là, je suis absent, je suis absente, je serai absent, je serai absente, je vais être absent, je vais être absente,
je rate, je vais rater, je manque, je vais manquer, je reste à la maison, je reste chez moi, je dois rester, je vais rester, je suis resté, je suis restée, impossible de venir, impossible pour moi de venir, mon absence, pas de cours pour moi, pas de classe pour moi, pas d'école pour moi""")
ABSENT_S = [
    pat(*I_AM_NOT, words("venir, viens, vais, aller, venu, venue, allé, allée, viendrai, irai, assister, participer, suivre, être, serai, suis"), COURSE, none=NOT_ABSENT, negated=True),
    pat(*I_AM_NOT, words("venir, viens, venu, venue, viendrai, être là, suis là, serai là, étudier, travailler"), TODAY, none=NOT_ABSENT, negated=True),
    pat(words("je suis, je reste, rester, je resterai, je serai"), words("à la maison, chez moi, au lit, à l'hôpital, dans mon lit"))]
ILL = words("malade, fatigué, fatiguée, enrhumé, enrhumée, fiévreux, fiévreuse, faible, épuisé, épuisée, mal, pas bien, pas en forme")
SIGNS = words("""mal, fièvre, température, rhume, grippe, toux, covid, angine, gastro, allergie, migraine, infection, vomi, froid, chaud, frissons, vertiges, nausée, nausées, le nez, la gorge, sommeil, bronchite""")
HEALTH = words("""fièvre, rhume, grippe, covid, angine, gastro, bronchite, migraine, je suis malade, je suis tombé malade, je suis tombée malade, je me sens, je ne me sens pas, je vais mal, je ne vais pas bien, ça ne va pas, ça va pas, ça va mal, mal à la, mal à l', mal au, mal aux, mal partout, je tousse, la toux, je vomis, nez qui coule, nez bouché,
je dors mal, je suis au lit, je reste au lit, fait mal, tête tourne, pas faim, pas d'appétit, pas d'énergie, pas de force, pas en forme, je ne suis pas bien, je ne suis pas très bien, pas très bien, pas dormi, ne dors pas, dors beaucoup, dors tout le temps, dors toute la journée, mon nez coule""")
SOMEBODY = words("ma mère, mon père, mon frère, ma sœur, mon mari, ma femme, mon fils, ma fille, mon ami, mon amie, il, elle, mon bébé, mon chat, mon chien")
NOT_ME = [f"{p} a {x}" for p in SOMEBODY for x in words("mal à la, mal à l', mal au, mal aux, mal partout, de la fièvre, un rhume, la grippe, le covid, une angine, une migraine")] + ["tu as mal"]
HEALTH_S = [pat(words("je suis, je me sens, je suis tombé, je suis tombée"), ILL), pat(words("j'ai"), SIGNS, none=words("j'ai mal compris")),
    pat(words("j'ai pris, je prends, je dois prendre"), words("médicament, médicaments, un cachet, du sirop")),
    pat(words("je vais, je suis allé, je suis allée, j'ai vu, je dois aller, je dois voir, j'ai rendez-vous"), words("médecin, docteur, à l'hôpital, à la pharmacie, aux urgences"))]

TASK = words("devoirs, devoir, exercice, exercices, leçon, page, pages, travail à la maison, travail à faire, le travail pour, le travail à")
ASKING = words("""quel, quels, quelle, quelles, qu'est-ce, que dois, quoi, est-ce que, y a-t-il, il y a, tu peux, peux-tu, tu pourrais, pourrais-tu, vous pouvez, pouvez-vous, tu as, as-tu, vous avez, avez-vous, sais-tu, dis-moi, donne-moi, envoie-moi, écris-moi, donner, envoyer, m'envoyer, me dire, me donner, m'aider,
    s'il te plaît, s'il vous plaît, on a, avons-nous, nous avons, faut-il, savoir, connaître, a donné, donne, combien""")
TO_DO = words("""faire quoi, quoi faire, dois faire, doit faire, devons faire, faut faire, à faire, faut-il faire, dois-je faire, dois étudier, doit étudier, faut étudier, dois apprendre, doit apprendre, devons apprendre, faut apprendre, faut-il apprendre, faut-il étudier, doit réviser, dois réviser, faut réviser, dois lire, doit lire, étudier quoi, apprendre quoi""")
HOMEWORK = words("""quels devoirs, quels sont les devoirs, et les devoirs, pour les devoirs, les devoirs pour, les devoirs de, quelle page, quelles pages, qu'est-ce qu'il faut faire, que faut-il faire, qu'est-ce que je dois faire, que dois-je faire, qu'est-ce que nous devons faire, qu'est-ce qu'on doit faire, m'envoyer la leçon""")
NOT_ASKED = words("""mes devoirs sont, fait mes devoirs, fini mes devoirs, fait les devoirs, fini les devoirs, fait les exercices, fini les exercices, fait mes exercices, fini mes exercices, fais mes devoirs, fais mes exercices, tes devoirs, tes exercices, j'aime les devoirs""")
HOMEWORK_S = [pat(TASK, ASKING, none=NOT_ASKED), pat(TO_DO, words("quoi, que, quel, quelle, quels, qu'est-ce, ce qu'on, ce que, ce qu'il"), none=NOT_ASKED)]
