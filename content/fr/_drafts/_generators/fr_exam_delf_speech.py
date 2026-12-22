"""What a learner may say in the DELF A1 conversations (P5k): word lists for the concept slots.

Widened by class after the answer review of 2026-12-22: short replies to the question just asked, any
common job, town, nationality or language, and questions made with est-ce que, inversion or intonation.
"""

def both(*pairs): return [w for p in pairs for w in p.split("/")]
def words(text): return [w.strip() for w in text.replace("\n", ",").split(",") if w.strip()]
def uniq(items): return list(dict.fromkeys(items))

# --- names: the common Vietnamese surnames and given names, with and without marks. Forms that are French words (le, do, an, son…) are left out.
SURNAMES = words("nguyen, nguyễn, tran, trần, pham, phạm, hoang, hoàng, huynh, huỳnh, phan, vu, vũ, võ, dang, đặng, bui, bùi, đỗ, hồ, ngo, ngô, duong, dương, lý, lê, le thi, le van, dinh, đinh, trinh, trịnh, luong, lương, truong, trương")
GIVEN = words("""mai, lan, hoa, linh, huong, hương, tuan, tuấn, duc, đức, hung, hùng, nam, hải, anh, thao, thảo, trang, thuy, thủy, thúy, sơn, dung, dũng, quang, khanh, khánh, ngoc, ngọc, phuong, phương, tâm, binh, bình,
hien, hiền, yến, nhung, tung, tùng, thanh, hạnh, hanh, minh, hà, vân, trung, cuong, cường, thang, thắng, thu, giang, quynh, quỳnh, phuc, phúc, trinh, uyên, vy, nhi,
duy, khoa, kiên, kien, huy, bảo, bao, loan, ngân, ngan, oanh, tuyết, tuyet, thịnh, thinh, tín, trâm, tram, tiên, như, nga, hằng, hang, diệp, diep, châu, chau, cúc, đào, liên, lien, lộc, nghĩa, nghia, nguyên, nhật, phát, quân, quan, quyên, quyen, tú, tài, toàn, toan, trí, triết, việt, xuân, xuan, ý, phong, hậu, hau, khang, khôi, khoi, thư, thảo my, trúc, truc, lâm, đạt, dat""")
NAME_FRAMES = words("""je m'appelle, moi c'est, mon nom est, mon nom c'est, mon nom de famille est, mon nom de famille c'est, mon prénom est, mon prénom c'est, je me nomme, on m'appelle, appelez-moi, vous pouvez m'appeler""")

# --- nationalities (masculine/feminine) and countries
NATIONS = uniq(both("vietnamien/vietnamienne", "français/française", "anglais/anglaise", "américain/américaine", "canadien/canadienne", "australien/australienne", "chinois/chinoise", "japonais/japonaise", "coréen/coréenne", "thaïlandais/thaïlandaise",
    "allemand/allemande", "espagnol/espagnole", "italien/italienne", "portugais/portugaise", "indien/indienne", "irlandais/irlandaise", "écossais/écossaise", "britannique", "brésilien/brésilienne", "mexicain/mexicaine",
    "russe", "belge", "suisse", "néerlandais/néerlandaise", "polonais/polonaise", "philippin/philippine", "indonésien/indonésienne", "singapourien/singapourienne", "marocain/marocaine", "algérien/algérienne",
    "cambodgien/cambodgienne", "laotien/laotienne", "taïwanais/taïwanaise", "malaisien/malaisienne", "birman/birmane", "ukrainien/ukrainienne", "turc/turque", "suédois/suédoise", "norvégien/norvégienne", "danois/danoise", "finlandais/finlandaise",
    "tunisien/tunisienne", "sénégalais/sénégalaise", "camerounais/camerounaise", "ivoirien/ivoirienne", "malien/malienne", "congolais/congolaise", "égyptien/égyptienne", "libanais/libanaise", "syrien/syrienne", "iranien/iranienne", "afghan/afghane",
    "autrichien/autrichienne", "grec/grecque", "roumain/roumaine", "bulgare", "hongrois/hongroise", "tchèque", "serbe", "croate", "argentin/argentine", "chilien/chilienne", "colombien/colombienne", "péruvien/péruvienne", "cubain/cubaine",
    "népalais/népalaise", "bangladais/bangladaise", "pakistanais/pakistanaise", "mongol/mongole", "européen/européenne", "asiatique"))
COUNTRIES = words("""vietnam, viêt nam, viet nam, france, angleterre, états-unis, canada, australie, chine, japon, corée, thaïlande, allemagne, espagne, italie, portugal, inde, irlande, brésil, mexique, russie, belgique, pays-bas, pologne, philippines, indonésie, singapour,
maroc, algérie, cambodge, laos, taïwan, malaisie, birmanie, ukraine, turquie, suède, norvège, danemark, finlande, tunisie, sénégal, cameroun, côte d'ivoire, mali, congo, égypte, liban, syrie, iran, autriche, grèce, roumanie, hongrie, argentine, chili, colombie""")

# --- towns: large French towns, Vietnamese cities and provinces, a few neighbours
TOWNS = words("""paris, lyon, marseille, toulouse, nice, nantes, montpellier, strasbourg, bordeaux, lille, rennes, reims, toulon, grenoble, dijon, angers, brest, tours, clermont-ferrand, le mans, le havre, rouen, metz, nancy, caen, orléans, mulhouse, perpignan, besançon, limoges, amiens,
poitiers, la rochelle, pau, avignon, cannes, saint-étienne, aix-en-provence, annecy, versailles, évry, créteil, montreuil, saint-denis, bruxelles, genève, lausanne, montréal, québec,
hanoï, hanoi, ha noi, hà nội, saïgon, saigon, sài gòn, hô chi minh ville, ho chi minh ville, hô chi minh, ho chi minh, da nang, đà nẵng, hué, huê, hue, huế, hai phong, haïphong, hải phòng, can tho, cần thơ, nha trang, da lat, dalat, đà lạt, hoi an, hội an, vinh, ha long, hạ long, sapa, quy nhon, quy nhơn, vung tau, vũng tàu,
bien hoa, biên hòa, bac ninh, bắc ninh, nam dinh, nam định, thai binh, thái bình, thanh hoa, thanh hóa, nghe an, nghệ an, hai duong, hải dương, hung yen, hưng yên, thai nguyen, thái nguyên, phu quoc, phú quốc, buon ma thuot, buôn ma thuột, ninh binh, ninh bình, quang ninh, quảng ninh, bac giang, bắc giang, binh duong, bình dương, dong nai, đồng nai, long an, tien giang, tiền giang, ben tre, bến tre, phan thiet, phan thiết""")

# --- jobs and situations
JOBS = uniq(both("professeur/professeure", "prof", "enseignant/enseignante", "instituteur/institutrice", "infirmier/infirmière", "médecin", "docteur", "dentiste", "pharmacien/pharmacienne", "ingénieur/ingénieure", "informaticien/informaticienne", "développeur/développeuse", "programmeur/programmeuse",
    "cuisinier/cuisinière", "chef", "pâtissier/pâtissière", "boulanger/boulangère", "serveur/serveuse", "vendeur/vendeuse", "caissier/caissière", "commerçant/commerçante", "comptable", "secrétaire", "assistant/assistante", "employé/employée", "directeur/directrice", "manager", "patron/patronne",
    "avocat/avocate", "architecte", "journaliste", "traducteur/traductrice", "interprète", "guide", "chauffeur", "livreur/livreuse", "mécanicien/mécanicienne", "électricien/électricienne", "plombier", "maçon", "ouvrier/ouvrière", "technicien/technicienne", "agriculteur/agricultrice", "pêcheur",
    "coiffeur/coiffeuse", "esthéticienne", "couturier/couturière", "femme de ménage", "nounou", "baby-sitter", "aide-soignant/aide-soignante", "policier/policière", "pompier", "soldat", "militaire", "facteur/factrice", "bibliothécaire", "artiste", "musicien/musicienne", "chanteur/chanteuse", "photographe", "graphiste", "designer", "styliste",
    "chercheur/chercheuse", "scientifique", "banquier/banquière", "fonctionnaire", "agent", "gardien/gardienne", "sportif/sportive", "entrepreneur/entrepreneuse", "stagiaire", "apprenti/apprentie",
    "étudiant/étudiante", "lycéen/lycéenne", "élève", "retraité/retraitée", "femme au foyer", "homme au foyer", "mère au foyer", "père au foyer"))
JOB_FRAMES = words("""je tiens un, je tiens une, je gère, formation, études, des cours, en formation, en apprentissage, en stage, en master, en licence, au lycée, à l'école, je m'occupe de, je travaille, j'étudie, j'enseigne, j'apprends, je fais des études, je fais mes études, mes études, je cherche un travail, je cherche du travail, je cherche un emploi, ma profession, mon métier, mon travail c'est, mon travail est, je ne travaille pas, je n'ai pas de travail, je n'ai pas d'emploi,
sans emploi, sans travail, au chômage, à la retraite, à la maison, en vacances, en congé, j'ai un restaurant, j'ai un magasin, j'ai une boutique, j'ai un salon, j'ai un commerce, j'ai un petit commerce, j'ai un café, j'ai une entreprise, j'ai une ferme, j'ai un petit magasin, j'ai un petit restaurant, je vends, je m'occupe, je garde, je conduis, je répare, je fabrique,
je fais du commerce, je fais le ménage, je fais des ménages, je vais à l'école, je vais à l'université, à l'université, à la fac, dans l'informatique, dans le commerce, dans le tourisme, dans la restauration""")

# --- languages
LANGS = words("""vietnamien, français, anglais, chinois, mandarin, cantonais, japonais, coréen, espagnol, allemand, italien, russe, portugais, thaï, laotien, lao, khmer, cambodgien, birman, malais, indonésien, tagalog, hmong, tày, cham, arabe, berbère, wolof, hindi, bengali, ourdou, turc, persan, néerlandais, polonais, ukrainien, roumain, hongrois, tchèque, grec, suédois, danois, norvégien""")

# --- leisure: what one likes doing, as an infinitive, a noun or a sentence
REGIONS = words("bretagne, normandie, provence, alsace, lorraine, bourgogne, corse, île-de-france, occitanie, auvergne, picardie, savoie")
# Where one lives: a preposition of place or a kind of place. "J'habite avec mon mari" says who, not where.
PLACE = TOWNS + COUNTRIES + REGIONS + words("""à, au, aux, en, dans, près, chez, ici, loin, sur, rue, avenue, boulevard, place, centre-ville, village, ville, campagne, montagne, quartier, arrondissement, banlieue, nord, sud, est de, ouest, foyer, résidence, cité universitaire""")
# "Dans un restaurant." after "Vous travaillez ?": a place of work alone is an answer.
IN = words("dans un, dans une, dans le, dans la, au, à la, à l', chez un, chez une, pour une, pour un")
WORKPLACES = words("""restaurant, café, bar, hôtel, usine, banque, bureau, magasin, boutique, supermarché, hôpital, clinique, pharmacie, école, université, lycée, collège, crèche, entreprise, société, salon, garage, ferme, boulangerie, marché, poste, mairie, cuisine d'un restaurant, atelier, chantier, librairie, laboratoire, agence, cabinet, maison de retraite, nettoyage, coiffeur""")
LEISURE = words("""rien de spécial, je ne fais rien, je fais rien, lire, dormir, cuisiner, voyager, danser, chanter, nager, courir, marcher, jouer, regarder, écouter, dessiner, jardiner, bricoler, pêcher, sortir, rester, visiter, manger, boire, étudier, apprendre, peindre, écrire, téléphoner, discuter, rencontrer, inviter,
voir, faire, aller, me promener, me reposer, passer du temps, rendre visite, faire du, faire de la, faire les courses, faire la cuisine,
sport, sports, musique, cinéma, football, foot, tennis, badminton, vélo, natation, yoga, piscine, lecture, livres, films, séries, télé, télévision, jeux vidéo, jeux, shopping, magasins, marché, parc, plage, mer, montagne, campagne, nature, randonnée, cuisine, jardin, jardinage, danse, guitare, piano, photo, photos, voyages, promenades, restaurant, café,
avec ma famille, avec mes amis, avec des amis, avec mes enfants, avec mon mari, avec ma femme, en famille, entre amis, je travaille le samedi, je travaille le dimanche, je travaille le week-end, je travaille aussi""")

# --- family
FAMILY = uniq(both("frère/frères", "sœur/sœurs", "enfant/enfants", "fils", "fille/filles", "garçon/garçons", "mari", "femme", "parents", "mère", "père", "maman", "papa", "famille", "célibataire", "marié/mariée", "divorcé/divorcée", "séparé/séparée", "veuf/veuve", "jumeaux/jumelles", "neveu/neveux", "nièce/nièces",
    "grand-mère/grand-père", "grands-parents", "petits-enfants", "petit-fils/petite-fille", "beau-frère/belle-sœur", "beaux-parents", "belle-mère/beau-père", "belle-famille", "cousin/cousine", "cousins/cousines", "oncle/tante", "bébé/bébés", "copain/copine", "compagnon/compagne", "fiancé/fiancée", "personnes",
    "je vis seul/je vis seule", "j'habite seul/j'habite seule", "tout seul/toute seule")) + [f"nous sommes {n}" for n in range(2, 13)] + [f"on est {n}" for n in range(2, 13)]

# --- questions. STRONG: only a question or a request has these. ASK: also words a statement can hold, so a statement about oneself is refused.
STRONG = words("""est-ce que, qu'est-ce que, quel, quelle, quels, quelles, votre, vos, c'est quoi, vous avez, avez-vous, vous aimez, aimez-vous, vous faites, faites-vous, vous allez, allez-vous, vous jouez, jouez-vous, vous habitez, habitez-vous, vous prenez, prenez-vous, vous mangez, mangez-vous,
vous connaissez, connaissez-vous, vous partez, partez-vous, vous préférez, préférez-vous, tu as, as-tu, tu aimes, aimes-tu, tu fais, fais-tu""")
ASK = STRONG + words("vous, tu, ton, ta, tes, combien, où, comment, quand, à quelle heure, qui, pourquoi, thé ou café, café ou thé")
STATEMENT = words("je, j', ma, mon, mes, vous êtes un, vous êtes une")

CHILDREN = words("enfant, enfants, fils, fille, filles, garçon, garçons, bébé, bébés, père, mère, papa, maman, parent, parents, famille, petits-enfants")
SPORT = words("""sport, sports, sportif, sportive, football, foot, tennis, vélo, nager, nagez, natation, piscine, courir, courez, course, marcher, marchez, marche, randonnée, yoga, badminton, basket, volley, rugby, judo, karaté, boxe, golf, ping-pong, ski, skier, skiez, surf, danse, danser, dansez, gym, gymnastique, fitness, musculation, salle de sport, match, matchs, stade, équipe, jouez au, jouez-vous au, jouer au""")
HOUSE = words("""maison, maisons, appartement, appartements, studio, logement, immeuble, chez vous, habitez, habitez-vous, habiter, vivez, vivez-vous, chambre, chambres, pièces, cuisine, salon, jardin, balcon, terrasse, quartier, étage, étages, loyer, propriétaire, locataire, adresse, votre rue, votre ville, votre village""")
MUSIC = words("""musique, musiques, chanson, chansons, chanteur, chanteurs, chanteuse, chanteuses, chanter, chantez, guitare, piano, violon, flûte, batterie, instrument, instruments, concert, concerts, radio, jazz, rock, rap, pop, classique, opéra, danser, dansez, danse, groupe, karaoké, écoutez-vous, vous écoutez, écouter""")
PETS = words("""animal, animaux, chat, chats, chaton, chien, chiens, chienne, oiseau, oiseaux, poisson, poissons, lapin, lapins, cheval, chevaux, tortue, tortues, hamster, hamsters, souris, vache, poule, poules, perroquet, zoo""")
COOKING = words("""spécialité, spécialités, épices, épicé, cuisine, cuisines, cuisiner, cuisinez, cuisinez-vous, cuisinier, cuisinière, plat, plats, recette, recettes, repas, manger, mangez, mangez-vous, préparez, préparer, gâteau, gâteaux, dessert, desserts, restaurant, restaurants, nourriture, soupe, pizza, dîner, dînez, déjeuner, déjeunez,
phở, pho, nem, nems, riz, poisson, viande, légumes, légume, pâtes, fromage, fromages, pain, salade, crêpes, frites, sushi, sushis, curry, épicé, sucré, cuit, cuire""")
HOLIDAYS = words("""vacances, voyage, voyages, voyager, voyagez, cet été, l'été, partez, partez-vous, partir, plage, mer, montagne, campagne, hôtel, camping, avion, touriste, tourisme, congés, pays, à l'étranger, juillet, août, en été, en hiver, noël, visiter, visitez, visitez-vous, vous connaissez, connaissez-vous, vous allez au, vous allez en, vous allez aux, vous allez à, allez-vous au, allez-vous en, allez-vous à, vous allez où, où allez-vous""")
BREAKFAST = words("petit déjeuner, petits déjeuners, déjeunez, petit-déjeunez, croissant, croissants")
BREAKFAST_FOOD = words("pain, tartine, tartines, café, thé, lait, chocolat, jus, jus d'orange, croissant, croissants, céréales, œuf, œufs, confiture, beurre, fruits, yaourt, miel")
EATING = words("mangez, mangez-vous, manger, buvez, buvez-vous, boire, prenez, prenez-vous, prendre")

HOWMUCH = words("combien, les prix, vos prix, vos tarifs, les tarifs, votre prix, votre tarif, quels tarifs, quels prix, est-ce cher, est-ce que c'est cher, l'addition, quel est le prix, quel prix, le prix, je vous dois, le tarif, quel tarif, coûte, payer")

# --- frames and refusals of the interview
OTHERS = [f"{p} {w}" for p, ws in (
    ("mon", "mari frère fils père copain ami amie oncle cousin bébé professeur prof voisin collègue patron chef médecin chien chat"),
    ("ma", "femme sœur fille mère copine famille tante cousine grand-mère professeure prof voisine collègue patronne amie"),
    ("mes", "parents enfants amis amies frères sœurs filles fils cousins voisins collègues professeurs"),
    ("un", "ami copain voisin collègue professeur"), ("une", "amie copine voisine collègue professeure"), ("des", "amis amies voisins collègues"),
    ("notre", "professeur voisin voisine"), ("le", "professeur voisin"), ("la", "professeure voisine")) for w in ws.split()] + ["il s'appelle", "elle s'appelle", "il est", "elle est", "ils sont", "elles sont", "il a", "elle a"]
OTHERS_LIVE = [f"{o} {v}" for o in OTHERS if o.split()[0] in ("mon", "ma", "mes", "notre", "un", "une") for v in ("habite", "vit", "travaille", "est", "habitent", "vivent", "travaillent", "sont")] + words("il est, elle est, ils sont, elles sont, il a, elle a")
# Somebody else does or likes it: "mon frère aime", "il joue". A person one does something with ("avec mon mari") is no subject.
THIRD_DOES = [f"{o} {v}" for o in OTHERS if o.split()[0] in ("mon", "ma", "un", "une", "notre", "le", "la") and len(o.split()) == 2 for v in words("aime, adore, préfère, fait, joue, regarde, va, écoute, lit, dort, cuisine, nage, court, chante, danse, voyage, travaille, reste, sort, est, a, veut")] \
    + [f"{o} {v}" for o in OTHERS if o.split()[0] in ("mes", "des") for v in words("aiment, adorent, préfèrent, font, jouent, regardent, vont, écoutent, lisent, dorment, cuisinent, nagent, courent, chantent, dansent, voyagent, travaillent, restent, sortent, sont, ont, veulent")] \
    + [f"{p} {v}" for p in ("il", "elle") for v in words("aime, adore, préfère, joue, regarde, va, écoute, lit, dort, cuisine, nage, court, chante, danse, voyage, travaille, reste, sort, est, a, veut, fait du, fait de la, fait des, fait la, fait les")] \
    + [f"{p} {v}" for p in ("ils", "elles") for v in words("aiment, adorent, préfèrent, font, jouent, regardent, vont, écoutent, lisent, dorment, cuisinent, nagent, courent, chantent, dansent, voyagent, travaillent, restent, sortent, sont, ont, veulent")]
STATES = words("""fatigué, fatiguée, malade, content, contente, heureux, heureuse, triste, marié, mariée, célibataire, divorcé, divorcée, désolé, désolée, prêt, prête, grand, grande, petit, petite, jeune, vieux, vieille, gentil, gentille, timide, beau, belle, joli, jolie, riche, pauvre, gros, grosse, mince, blond, blonde, brun, brune, intelligent, intelligente, sympa, calme, sérieux, sérieuse, amoureux, amoureuse, étranger, étrangère, assis, assise, debout, seul, seule, stressé, stressée, bien, d'accord, sûr, sûre, perdu, perdue, venu, venue, allé, allée,
né, née, à, au, aux, en, dans, de, du, d', chez, ici, là, avec, pour, très, trop, un peu, je ne comprends pas, je ne sais pas""")
WEST = words("john, peter, david, michael, james, robert, paul, mark, tom, thomas, william, daniel, alex, chris, kevin, brian, jack, ben, sam, george, anna, anne, mary, marie, sarah, emma, kate, lisa, laura, maria, susan, julie, sophie, linda, karen, jane, emily, lucy, helen, julia")
NOT_COMING = words("je suis de bonne, je suis de mauvaise, je suis de retour, je suis de la famille, je viens de la gare, je viens de la famille, je viens de manger, je viens de finir, je viens de travailler, je viens d'arriver, je viens de commencer, je viens de dormir, je viens de parler, je viens de rentrer, je viens de partir, je viens du travail, je viens du bureau, je viens du restaurant, je viens du marché, je viens de l'école, je viens de la maison, je viens de chez, je viens en, je viens à")
NOT_LEISURE = words("""j'aime mon, j'aime ma, j'aime mes, j'adore mon, j'adore ma, j'adore mes, je ne sais pas, je ne comprends pas, je comprends pas, je sais pas, je n'aime pas, j'aime pas, je m'appelle, je suis, j'habite, je vis, j'ai, je viens de, je viens du, je travaille, je parle vietnamien, je parle français, je parle anglais, je voudrais, je ne peux pas, je m'excuse""")

# --- people: accepted, refused, for one intent after the other: (one accepted answer, the slots, the refused runs)
AGES = [f"j'ai {n} {y}" for n in range(5, 100) for y in ("ans", "an")]
YEARS = ["ans"] + [f"{n} an" for n in range(5, 100)]  # "dix-neuf an": sounds the same, so typing or the recogniser may drop the s
BARE_AGES = [f"{start}{n}" for n in range(5, 100) for start in ("", "j'ai ", "moi ")]  # a whole answer only: "vingt heures" is no age
NOT_AGE = ["d'études", "ans de", "d'expérience", "de travail"]

# --- the two shops
MINE = words("je déteste, je vends, j'ai des fleurs, j'ai perdu, s'appelle, sont belles, sont jolies, est belle, est joli, je n'aime pas, dans le jardin, dans mon jardin")
FLOWERS = words("bouquet, bouquets, fleur, fleurs, roses, rose, tulipes, tulipe, tournesols, orchidée, orchidées, marguerites")
CHEAP = [f"{f} pas {how}" for f in ("bouquet", "bouquets", "fleurs", "roses", "tulipes") for how in ("cher", "chères", "chers", "trop cher", "trop chères", "trop chers", "très cher", "très chères")]
BIKES = words("vélo, vélos, bicyclette, bicyclettes, vtt, vélos électriques")
NOT_HIRE = words("j'ai deux vélos, mes deux vélos, nos deux vélos, je vends, j'ai perdu, à vélo, cassé, cassés, j'ai acheté, acheter")
LATE = [f"à {n} heures" for n in range(16, 24)] + [f"jusqu'à {n} heures" for n in range(16, 24)] + ["l'après-midi", "le soir", "au soir", "à ce soir", "à la fermeture"]
EARLY = [f"de {n} heures" for n in range(7, 12)] + ["le matin", "du matin", "matin"]
WHOLE_DAY = words("journée, un jour, le jour entier, tout le jour, du matin au soir, tout le samedi, samedi entier, 24 heures, jusqu'au soir, jusqu'à ce soir, jusqu'à la fermeture") + [f"jusqu'à {n} heures" for n in range(17, 24)]
CARD = words("cb, carte, carte bancaire, carte bleue, acceptez les cartes, prenez les cartes, les cartes bancaires")
NO_CARD = words("oublié, perdu, ne marche pas, ne fonctionne pas, je voudrais une carte, une carte de, une carte pour, une petite carte, carte postale, cartes postales, en espèces, en liquide")
HERE = [f"{h}{rest}" for h in ("voilà", "voici", "tenez") for rest in ("", " s'il vous plaît", " monsieur", " madame", " merci")]  # a whole answer only: "voilà mon adresse" pays nothing
CASH = words("espèces, espèce, liquide, cash, billet, billets, de l'argent, l'argent, la monnaie, des pièces") + [f"{h} {n}" for h in ("voilà", "voici", "tenez") for n in ("30", "40", "50", "30 euros", "vos 30 euros", "les 30 euros")]
