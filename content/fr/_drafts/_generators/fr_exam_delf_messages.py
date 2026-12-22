"""What counts for each point of the two DELF A1 messages (P5k): runs of words, compared without accents.

Widened by class after the answer review of 2026-12-22 (moving in, buying, renting; every common way to invite).
"""

GREET = ["bonjour", "bonsoir", "salut", "coucou", "cher", "chère", "hello", "chers", "chères"]
CLOSE = ["à bientôt", "à très bientôt", "à plus", "à plus tard", "à tout à l'heure", "à la semaine prochaine", "à demain", *[f"à {d}" for d in ("lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche")],
         "bises", "bise", "grosses bises", "bisous", "gros bisous", "je t'embrasse", "je vous embrasse", "amitiés", "amicalement",
         "cordialement", "bien cordialement", "bien à toi", "bien à vous", "au revoir", "bonne journée", "bonne soirée", "bonne semaine", "passe une bonne", "merci d'avance", "ton ami", "ton amie", "votre ami", "votre amie", "j'attends ta réponse", "j'attends votre réponse", "à très vite", "à vite", "salutations"]

# --- a: the new home
_NEW = ["nouvel appartement", "nouveau appartement", "nouvelle maison", "nouvel appart", "nouveau logement", "nouvel immeuble", "nouveau studio", "nouvelle adresse", "nouveau chez moi", "nouvelle chambre", "nouveau quartier",
        "appartement est nouveau", "maison est nouvelle", "appartement nouveau", "maison nouvelle"]
_MOVED = [f"{who} {verb}" for verb in ("déménagé", "emménagé") for who in ("j'ai", "nous avons", "on a", "je viens de", "nous venons de", "on vient de")]
_MOVED = [m.replace("de emménagé", "d'emménager").replace("de déménagé", "de déménager") for m in _MOVED] + ["je déménage", "j'emménage", "nous déménageons", "nous emménageons", "je change de maison", "je change d'appartement", "j'ai changé d'appartement", "j'ai changé de maison"]
_GOT = ["j'ai acheté", "nous avons acheté", "on a acheté", "j'ai trouvé un", "j'ai trouvé une", "je loue", "nous louons", "on loue", "j'ai loué", "nous avons loué"]
_LIVE = ["j'habite maintenant", "maintenant j'habite", "j'habite dans un", "j'habite dans une", "nous habitons dans", "on habite dans", "je vis dans", "nous vivons dans", "on vit dans", "je vis maintenant", "maintenant je vis"]
HOME = _NEW + _MOVED + _GOT + _LIVE
DESCRIBE = ["il est", "elle est", "c'est", "il y a", "il a", "elle a", "est grand", "est grande", "est petit", "est petite", "est beau", "est belle", "est calme", "est joli", "est jolie", "j'ai une", "j'ai un grand", "j'ai deux", "j'ai trois", "avec une", "avec un", "avec deux", "avec trois", "près de", "près du",
            "à côté de", "à côté du", "pièces", "chambres", "balcon", "jardin", "au centre", "l'appartement est", "la maison est", "mon appartement est", "ma maison est", "il n'est pas", "elle n'est pas", "ce n'est pas", "il n'y a pas"]
_EAT = ["dîner", "manger", "déjeuner", "souper"]
INVITE = ["je t'invite", "je vous invite", "t'inviter", "vous inviter", "nous t'invitons", "nous vous invitons", "on t'invite", "on vous invite", "tu es invité", "tu es invitée", "vous êtes invités", "je t'attends", "je vous attends", "on t'attend", "nous t'attendons", "te recevoir", "t'accueillir", "ça te dit", "ça vous dit", "es tu libre pour", "tu es libre pour",
          "viens chez moi", "venir chez moi", "venez chez moi", "venez chez nous", "viens chez nous", "venir chez nous", "viens à la maison", "venir à la maison", "venez à la maison", "venir à mon", "passe à la maison", "passer à la maison", "passe chez moi", "passer chez moi", "viendras", "viens tu", "tu viens", "est ce que tu viens", "viens visiter", "viens voir", "venir voir", "venir visiter", "viens samedi", "viens dimanche", "viens vendredi",
          *[f"{v} venir" for v in ("tu peux", "vous pouvez", "peux tu", "pouvez vous", "tu veux", "veux tu", "vous voulez", "voulez vous", "tu voudrais", "voudrais tu", "tu pourrais", "pourrais tu")],
          *[f"{v} {e}" for e in _EAT for v in ("viens", "venir", "venez", "tu peux", "peux tu", "tu veux", "veux tu", "tu voudrais", "voudrais tu", "tu aimerais")],
          *[f"{e} {w}" for e in _EAT for w in ("avec moi", "avec nous", "chez moi", "chez nous", "à la maison", "ensemble")], "dînons ensemble", "mangeons ensemble"]

# --- b: ill, not in class
_COURSE = ["en classe", "en cours", "au cours", "à l'école", "à la classe", "à la leçon"]
ABSENT = ["je ne peux pas venir", "je ne peux pas aller", "je ne peux pas être", "je ne peux pas assister", "je peux pas venir", "je peux pas aller", "je ne peux pas participer", "je ne pourrai pas", "je ne viens pas", "je viens pas", "je ne vais pas venir", "je ne vais pas aller", "je ne viendrai pas", "je n'irai pas",
          *[f"{v} {c}" for v in ("je ne vais pas", "je vais pas", "je ne suis pas", "je ne serai pas", "je suis pas") for c in _COURSE], "je ne suis pas là", "je ne serai pas là", "je suis absent", "je suis absente", "je serai absent", "je serai absente", "je vais être absent", "je vais être absente", "je rate", "je vais rater", "je manque", "je vais manquer",
          "je reste à la maison", "je reste chez moi", "je dois rester", "je vais rester", "impossible de venir", "impossible pour moi de venir", "mon absence"]
HEALTH = ["je suis malade", "suis très malade", "suis un peu malade", "je suis tombé malade", "je suis tombée malade", "je me sens", "je ne me sens pas", "je vais mal", "je ne vais pas bien", "ça ne va pas", "ça va pas", "ça va mal", "mal à la", "mal à l'", "mal au", "mal aux", "mal partout", "j'ai très mal", "fièvre", "température", "rhume", "enrhumé", "enrhumée", "grippe", "covid", "angine", "gastro", "allergie", "migraine",
          "je tousse", "la toux", "je vomis", "nez qui coule", "nez bouché", "je suis fatigué", "je suis fatiguée", "suis très fatigué", "suis très fatiguée", "je dors mal", "je suis au lit", "je reste au lit", "j'ai froid", "j'ai très froid"]
HOMEWORK = ["devoirs", "le devoir", "un devoir", "un exercice", "l'exercice", "exercices", "quelle page", "quelles pages", "travail à la maison", "travail à faire", "le travail pour", "qu'est ce qu'il faut faire", "que faut il faire", "qu'est ce que je dois faire", "que dois je faire", "qu'est ce que nous devons faire", "qu'est ce qu'on doit faire", "m'envoyer la leçon", "la leçon à"]
NOT_ASKED = ["mes devoirs sont", "fait mes devoirs", "fini mes devoirs", "fait les devoirs", "fini les devoirs", "fait les exercices", "fini les exercices", "fait mes exercices", "fini mes exercices", "fais mes devoirs", "fais mes exercices"]
