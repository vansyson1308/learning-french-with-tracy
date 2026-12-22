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
hien, hiền, yến, nhung, tung, tùng, thanh, hạnh, hanh, minh, hà, vân, trung, cuong, cường, thang, thắng, thu, giang, quynh, quỳnh, phuc, phúc, trinh, uyên, vy, nhi""")
NAME_FRAMES = words("""je m'appelle, moi c'est, mon nom est, mon nom c'est, mon nom de famille est, mon nom de famille c'est, mon prénom est, mon prénom c'est, je me nomme, on m'appelle, appelez-moi, vous pouvez m'appeler""")

# --- nationalities (masculine/feminine) and countries
NATIONS = uniq(both("vietnamien/vietnamienne", "français/française", "anglais/anglaise", "américain/américaine", "canadien/canadienne", "australien/australienne", "chinois/chinoise", "japonais/japonaise", "coréen/coréenne", "thaïlandais/thaïlandaise",
    "allemand/allemande", "espagnol/espagnole", "italien/italienne", "portugais/portugaise", "indien/indienne", "irlandais/irlandaise", "écossais/écossaise", "britannique", "brésilien/brésilienne", "mexicain/mexicaine",
    "russe", "belge", "suisse", "néerlandais/néerlandaise", "polonais/polonaise", "philippin/philippine", "indonésien/indonésienne", "singapourien/singapourienne", "marocain/marocaine", "algérien/algérienne",
    "cambodgien/cambodgienne", "laotien/laotienne", "taïwanais/taïwanaise", "malaisien/malaisienne", "birman/birmane", "ukrainien/ukrainienne", "turc/turque", "suédois/suédoise", "norvégien/norvégienne", "danois/danoise", "finlandais/finlandaise",
    "tunisien/tunisienne", "sénégalais/sénégalaise", "camerounais/camerounaise", "ivoirien/ivoirienne", "malien/malienne", "congolais/congolaise", "égyptien/égyptienne", "libanais/libanaise", "syrien/syrienne", "iranien/iranienne", "afghan/afghane",
    "autrichien/autrichienne", "grec/grecque", "roumain/roumaine", "bulgare", "hongrois/hongroise", "tchèque", "serbe", "croate", "argentin/argentine", "chilien/chilienne", "colombien/colombienne", "péruvien/péruvienne", "cubain/cubaine",
    "népalais/népalaise", "pakistanais/pakistanaise", "mongol/mongole", "européen/européenne", "asiatique"))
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
JOB_FRAMES = words("""je travaille, j'étudie, j'enseigne, j'apprends, je fais des études, je fais mes études, mes études, je cherche un travail, je cherche du travail, je cherche un emploi, ma profession, mon métier, mon travail c'est, mon travail est, je ne travaille pas, je n'ai pas de travail, je n'ai pas d'emploi,
sans emploi, sans travail, au chômage, à la retraite, à la maison, en vacances, en congé, j'ai un restaurant, j'ai un magasin, j'ai une boutique, j'ai un salon, j'ai un commerce, j'ai un petit commerce, j'ai un café, j'ai une entreprise, j'ai une ferme, j'ai un petit magasin, j'ai un petit restaurant, je vends, je m'occupe, je garde, je conduis, je répare, je fabrique,
je fais du commerce, je fais le ménage, je fais des ménages, je vais à l'école, je vais à l'université, à l'université, à la fac, dans l'informatique, dans le commerce, dans le tourisme, dans la restauration""")

# --- languages
LANGS = words("""vietnamien, français, anglais, chinois, mandarin, cantonais, japonais, coréen, espagnol, allemand, italien, russe, portugais, thaï, laotien, lao, khmer, cambodgien, birman, malais, indonésien, tagalog, hmong, tày, cham, arabe, berbère, wolof, hindi, bengali, ourdou, turc, persan, néerlandais, polonais, ukrainien, roumain, hongrois, tchèque, grec, suédois, danois, norvégien""")

# --- leisure: what one likes doing, as an infinitive, a noun or a sentence
LEISURE = words("""lire, dormir, cuisiner, voyager, danser, chanter, nager, courir, marcher, jouer, regarder, écouter, dessiner, jardiner, bricoler, pêcher, sortir, rester, visiter, manger, boire, étudier, apprendre, peindre, écrire, téléphoner, discuter, rencontrer, inviter,
voir, faire, aller, me promener, me reposer, passer du temps, rendre visite, faire du, faire de la, faire les courses, faire la cuisine,
sport, sports, musique, cinéma, football, foot, tennis, badminton, vélo, natation, yoga, piscine, lecture, livres, films, séries, télé, télévision, jeux vidéo, jeux, shopping, magasins, marché, parc, plage, mer, montagne, campagne, nature, randonnée, cuisine, jardin, jardinage, danse, guitare, piano, photo, photos, voyages, promenades, restaurant, café,
avec ma famille, avec mes amis, avec des amis, avec mes enfants, avec mon mari, avec ma femme, en famille, entre amis, je travaille le samedi, je travaille le dimanche, je travaille le week-end, je travaille aussi""")

# --- family
FAMILY = uniq(both("frère/frères", "sœur/sœurs", "enfant/enfants", "fils", "fille/filles", "garçon/garçons", "mari", "femme", "parents", "mère", "père", "maman", "papa", "famille", "célibataire", "marié/mariée", "divorcé/divorcée", "séparé/séparée", "veuf/veuve", "jumeaux/jumelles", "neveu/neveux", "nièce/nièces",
    "grand-mère/grand-père", "grands-parents", "petits-enfants", "petit-fils/petite-fille", "beau-frère/belle-sœur", "beaux-parents", "belle-mère/beau-père", "belle-famille", "cousin/cousine", "cousins/cousines", "oncle/tante", "bébé/bébés", "copain/copine", "compagnon/compagne", "fiancé/fiancée", "personnes",
    "je vis seul/je vis seule", "j'habite seul/j'habite seule", "tout seul/toute seule")) + [f"nous sommes {n}" for n in range(2, 13)] + [f"on est {n}" for n in range(2, 13)]

# --- questions. STRONG: only a question or a request has these. ASK: also words a statement can hold, so a statement about oneself is refused.
STRONG = words("""est-ce que, qu'est-ce que, quel, quelle, quels, quelles, votre, vos, c'est quoi, vous avez, avez-vous, vous aimez, aimez-vous, vous faites, faites-vous, vous allez, allez-vous, vous jouez, jouez-vous, vous habitez, habitez-vous, vous prenez, prenez-vous, vous mangez, mangez-vous,
vous partez, partez-vous, vous préférez, préférez-vous, tu as, as-tu, tu aimes, aimes-tu, tu fais, fais-tu""")
ASK = STRONG + words("vous, tu, ton, ta, tes, combien, où, comment, quand, à quelle heure, qui, pourquoi, thé ou café, café ou thé")
STATEMENT = words("je, j', ma, mon, mes, vous êtes un, vous êtes une")

CHILDREN = words("enfant, enfants, fils, fille, filles, garçon, garçons, bébé, bébés, père, mère, papa, maman, parent, parents, famille, petits-enfants")
SPORT = words("""sport, sports, sportif, sportive, football, foot, tennis, vélo, nager, nagez, natation, piscine, courir, courez, course, marcher, marchez, marche, randonnée, yoga, badminton, basket, volley, rugby, judo, karaté, boxe, golf, ping-pong, ski, skier, skiez, surf, danse, danser, dansez, gym, gymnastique, fitness, musculation, salle de sport, match, matchs, stade, équipe, jouez au, jouez-vous au, jouer au""")
HOUSE = words("""maison, maisons, appartement, appartements, studio, logement, immeuble, chez vous, habitez, habitez-vous, habiter, vivez, vivez-vous, chambre, chambres, pièces, cuisine, salon, jardin, balcon, terrasse, quartier, étage, loyer, propriétaire, locataire""")
MUSIC = words("""musique, musiques, chanson, chansons, chanteur, chanteurs, chanteuse, chanteuses, chanter, chantez, guitare, piano, violon, flûte, batterie, instrument, instruments, concert, concerts, radio, jazz, rock, rap, pop, classique, opéra, danser, dansez, danse, groupe, karaoké, écoutez-vous, vous écoutez, écouter""")
PETS = words("""animal, animaux, chat, chats, chaton, chien, chiens, chienne, oiseau, oiseaux, poisson, poissons, lapin, lapins, cheval, chevaux, tortue, tortues, hamster, hamsters, souris, vache, poule, poules, perroquet, zoo""")
COOKING = words("""cuisine, cuisines, cuisiner, cuisinez, cuisinez-vous, cuisinier, cuisinière, plat, plats, recette, recettes, repas, manger, mangez, mangez-vous, préparez, préparer, gâteau, gâteaux, dessert, desserts, restaurant, restaurants, nourriture, soupe, pizza, dîner, dînez, déjeuner, déjeunez""")
HOLIDAYS = words("""vacances, voyage, voyages, voyager, voyagez, cet été, l'été, partez, partez-vous, partir, plage, mer, montagne, campagne, hôtel, camping, avion, touriste, tourisme, congés""")
BREAKFAST = words("petit déjeuner, petits déjeuners, déjeunez, petit-déjeunez, croissant, croissants")
BREAKFAST_FOOD = words("pain, tartine, tartines, café, thé, lait, chocolat, jus, jus d'orange, croissant, croissants, céréales, œuf, œufs, confiture, beurre, fruits, yaourt, miel")
EATING = words("mangez, mangez-vous, manger, buvez, buvez-vous, boire, prenez, prenez-vous, prendre")

HOWMUCH = words("combien, l'addition, quel est le prix, quel prix, le prix, je vous dois, le tarif, quel tarif, coûte, payer")

# --- frames and refusals of the interview
OTHERS = [f"{p} {w}" for p, ws in (("mon", "mari frère fils père copain ami"), ("ma", "femme sœur fille mère copine famille"), ("mes", "parents enfants amis frères sœurs")) for w in ws.split()] + ["il s'appelle", "elle s'appelle"]
STATES = words("""fatigué, fatiguée, malade, content, contente, heureux, heureuse, triste, marié, mariée, célibataire, divorcé, divorcée, désolé, désolée, prêt, prête, grand, grande, petit, petite, jeune, vieux, vieille, gentil, gentille, timide, seul, seule, stressé, stressée, bien, d'accord, sûr, sûre, perdu, perdue, venu, venue, allé, allée,
né, née, à, au, aux, en, dans, de, du, d', chez, ici, là, avec, pour, très, trop, un peu, je ne comprends pas, je ne sais pas""")
WEST = words("john, peter, david, michael, james, robert, paul, mark, tom, thomas, william, daniel, alex, chris, kevin, brian, jack, ben, sam, george, anna, anne, mary, marie, sarah, emma, kate, lisa, laura, maria, susan, julie, sophie, linda, karen, jane, emily, lucy, helen, julia")
NOT_COMING = words("je viens de manger, je viens de finir, je viens de travailler, je viens d'arriver, je viens de commencer, je viens de dormir, je viens de parler, je viens de rentrer, je viens de partir, je viens du travail, je viens du bureau, je viens du restaurant, je viens du marché, je viens de l'école, je viens de la maison, je viens de chez, je viens en, je viens à")
NOT_LEISURE = words("""je ne sais pas, je ne comprends pas, je comprends pas, je sais pas, je n'aime pas, j'aime pas, je m'appelle, je suis, j'habite, je vis, j'ai, je viens de, je viens du, je travaille, je parle vietnamien, je parle français, je parle anglais, je voudrais, je ne peux pas, je m'excuse""")

# --- people: accepted, refused, for one intent after the other: (one accepted answer, the slots, the refused runs)
AGES = [f"j'ai {n} ans" for n in range(5, 100)]
