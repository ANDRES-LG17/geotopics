# Vidéos de carte — paramètres techniques

Registre des réglages utilisés pour les vidéos LinkedIn des labs, à affiner
d'un projet à l'autre. Le moteur est dans `lib.mjs`, la marche à suivre dans
`.claude/skills/video-mapa/SKILL.md`. Ici : **les chiffres**, et ce que chaque
vidéo nous a appris.

Quand un réglage change, on le corrige dans la section 2 et on note pourquoi
dans la section 5. Après chaque publication, on remplit la section 7 : ce sont
nos propres chiffres qui doivent, à terme, remplacer ceux des blogues.

---

## 1. Chaîne de fabrication

```
npm run video -- <lab-id> --base http://localhost:3123            # 4:5, français
npm run video -- <lab-id> --base http://localhost:3123 --format 16x9
npm run video -- <lab-id> --base http://localhost:3123 --lang en
npm run video -- <lab-id> --only compose                          # record | overlay | compose
```

| Étape | Ce qu'elle fait | Sortie |
|---|---|---|
| `record` | Pilote le vrai lab (`?video=1`) sous une horloge simulée, image par image | `.video-cache/<id>-<format>-<lang>/frames/*.jpg` + `timeline.json` |
| `overlay` | Rend les titres en HTML transparent, une image par état | `overlay/*.png` + `overlay.json` |
| `compose` | Recadre + titres (sharp), encode (ffmpeg) | `videos/<id>/<id>-<format>-<lang>.mp4` (+ `.webm` en 16:9) + `.webp` |

- Serveur : **un seul**, `HIDE_DRAFTS=1 next dev -p 3123` → toujours passer `--base http://localhost:3123` (le défaut du script est 3000).
- Le lab doit exposer sa carte avec `?video=1` : `window.__geoVideo = { map }`. Fait dans `LabMap.tsx` ; à ajouter dans tout autre composant de carte (ex. `MrcMap.tsx`).
- Durée d'un rendu : 5 à 10 min pour 30 s. Lancer en arrière-plan.

---

## 2. Réglages en vigueur

### Format et horloge

| Paramètre | Valeur | Où |
|---|---|---|
| Sortie LinkedIn | 1080 × 1350 (4:5) | `FORMATS["4x5"]` |
| Sortie blog | 1920 × 1080 (16:9), dsf 1,5 | `FORMATS["16x9"]` |
| Cadence | 30 images/s | `FPS` |
| Durée visée | ≈ 30 s (900 images) | scénario |
| Capture 4:5, mise en page bureau | fenêtre 1080 × 1350, dsf 2 | défaut |
| Capture 4:5, mise en page téléphone | fenêtre 540 × 675, dsf 4 | `capture` du scénario |
| Horloge | `page.clock` : +1/30 s entre deux captures | `step()` |
| Transitions CSS | ralenties ×0,1 (CDP `Animation.setPlaybackRate`) | `record()` |
| Courbe des mouvements | cubique entrée-sortie | `ease` |
| Navigateur | Chromium, GPU forcé (`--use-angle=d3d11`) | `record()` |

### Curseur

| Paramètre | Valeur |
|---|---|
| Image | le curseur SVG du lab s'il en a un, sinon un disque blanc cerclé `#104281` |
| Taille | 44 px dans une fenêtre de 1080 (min. 26 px) |
| Ombre | `drop-shadow(0 2px 4px rgba(0,0,0,.35))` |
| Onde au clic | anneau 3 px `#104281`, 0,5 s, jusqu'à ×2,6 |

### Titres (unités rapportées à 1080 px)

| Style | Titre | Sous-titre | Place |
|---|---|---|---|
| `hook` | 70, gras 700 | 40, 500, gris `#475569` | bas 8 % (ou haut 4 % avec `pos: "top"`), largeur 88 % |
| `lower` | 54, 700 | 34, 500 | idem |
| `end` | 84, 700 | 32 · surtitre 30 majuscules · URL 46 en pastille encre | plein cadre, voile `rgba(250,250,248,.9)` |

- Police : Geist 400–700. Encre `#14261f`.
- Carte des titres : blanc 95 %, rayon 24, ombre douce, filet gauche de 10 dans la couleur `accent` (défaut `#c84a12`).
- Fondu d'entrée et de sortie : 0,3 s, avec une montée de 24 px. Le premier titre (t = 0) est là d'emblée.
- Style `apple` (depuis l'essai 2 des MRC) : pas de carte, voile crème dégradé en bas (`rgba(244,238,227,.93)`), surtitre 30 en capitales à la couleur du thème, titre 92 gras, sous-titre 36. Les mots montent un à un (0,08 s d'écart, 0,4 s chacun), le sous-titre après.
- Durée d'une scène : 4 à 6 s ; crochet 3 à 3,5 s ; carte finale 5 s.

### Règles de contenu (depuis la recherche de décembre 2026, section 3)

| Règle | Pourquoi |
|---|---|
| La première image est le message : carte en marche + titre crochet | 1,7 s par contenu en moyenne sur mobile (Meta) |
| Titre crochet de **8 mots au plus**, lisible en moins de 2 s | idem ; texte recompressé par LinkedIn |
| **Le chiffre clé avant 10 s** | l'attention chute après 10 s (LinkedIn) |
| Titres incrustés, toujours ; aucune voix | 79 % des vidéos vues sans le son (LinkedIn) |
| Durée 20 à 30 s | < 30 s pour la notoriété (LinkedIn) ; < 1 min vue à 52 % en moyenne (Wistia) |
| Vertical 4:5, 1080 × 1350 | LinkedIn recommande le vertical ; le 4:5 occupe le fil sans être recadré |
| Affiche = première image (`poster: 0`) | la vignette doit déjà porter le crochet |
| Carte finale : l'adresse du site écrite en grand | le lien du post est pénalisé ; on peut taper l'adresse |

### Règles du post

| Règle | Pourquoi |
|---|---|
| Première ligne : un chiffre ou une affirmation, < 60 caractères ; pas de question | seules 2 lignes avant « voir plus » ; question en ouverture −11 % (blogue) |
| Français natif du Québec ; post anglais à part, pas de post bilingue | public francophone ; un post bilingue s'encombre |
| **2 ou 3 mots-clics** | 3 et plus : moins d'impressions (567 000 posts) |
| Lien dans le premier commentaire, pas dans le texte | lien dans le texte : −19 à −27 % de portée (1,3 M et 900 000 posts) ; le commentaire coûte moins, sans certitude |
| Finir par une **question fermée** (oui / non, A ou B) | 2,7 × plus de commentaires (blogue) |
| Répondre aux commentaires dans la première heure | la première heure pèse dans la diffusion (plusieurs sources) |
| Publier du mardi au jeudi, 10 h–12 h ou fin d'après-midi (heure de l'Est), puis vérifier avec nos statistiques | aucune donnée propre au Québec |
| Rester sur un sujet : la géomatique au Québec | le modèle de classement de LinkedIn (360Brew) apprend du profil et de l'historique |

### Encodage

| Fichier | Réglage |
|---|---|
| Images brutes | JPEG q92 |
| Images composées | Lanczos3, JPEG q94, 4:4:4 |
| `.mp4` | H.264, `-preset slow -crf 18`, yuv420p, `+faststart` |
| `.webm` (16:9 seulement) | VP9, `-crf 34 -b:v 0`, `-row-mt 1` |
| Affiche `.webp` | q85, à l'instant `poster` du scénario (s) |

---

## 3. Ce que dit la recherche (décembre 2026)

Quinze recherches, sources classées par fiabilité. La plupart des chiffres sur
LinkedIn viennent d'éditeurs d'outils : on les lit comme des tendances.

🟢 source officielle ou revue par les pairs · 🟡 tiers, grand échantillon · 🟠 blogue d'éditeur

### Rétention

| Constat | Fiabilité | Source |
|---|---|---|
| 79 % des vidéos du fil LinkedIn sont vues sans le son | 🟢 | [LinkedIn, 2021](https://business.linkedin.com/content/dam/me/business/en-us/amp/marketing-solutions/pdf/Fundamental_Strategies_Video_Ads_LinkedIn_EMEA-Research_24Feb2021.pdf) |
| Montrer l'essentiel dans les 10 premières secondes ; moins de 30 s pour la notoriété (étude interne 2018) | 🟢 | [LinkedIn Ads](https://business.linkedin.com/advertise/ads/sponsored-content/video-ads/tips) |
| 1,7 s passée par contenu sur mobile ; rappel significatif dès 0,25 s | 🟢 | [Facebook IQ, 2016](https://2.gy-118.workers.dev/:443/https/www.facebook.com/business/news/insights/capturing-attention-feed-video-creative) |
| Une « vue » LinkedIn = plus de 2 s ; durée moyenne de visionnage par vidéo | 🟢 | [Aide LinkedIn](https://www.linkedin.com/help/linkedin/answer/a548372), [Digiday](https://digiday.com/media/why-linkedin-is-spotlighting-the-average-watch-time-metric-to-support-its-video-push/) |
| Vidéos < 1 min : vues à 52 % de leur durée en moyenne (13 M vidéos) | 🟡 | [Wistia 2026](https://www.wistia.com/state-of-video) |

### Portée et format

| Constat | Fiabilité | Source |
|---|---|---|
| Limites : 10–60 images/s, jusqu'à 4096 × 2304, 5 Go, 15 min. Débit maximal non confirmé | 🟢 | [Aide LinkedIn](https://www.linkedin.com/help/linkedin/answer/a548372) |
| Classement par un grand modèle (360Brew) qui apprend de l'historique de chaque membre | 🟢 | [arXiv 2501.16450](https://arxiv.org/abs/2501.16450) |
| Profils personnels : la vidéo atteint 0,86 × la portée habituelle de l'auteur ; les documents PDF font mieux | 🟡 | [AuthoredUp](https://authoredup.com/blog/best-performing-content-on-linkedin) |
| Vidéos de 30–60 s : 0,95 × la portée médiane ; plus de 3 min : 1,21 × (portée, pas rétention) | 🟡 | [AuthoredUp](https://authoredup.com/blog/linkedin-video-posts) |
| Lien dans le texte : −18,8 % (1,3 M posts) à −26,5 % (900 000 posts) ; lien en commentaire ≈ −16 %, contesté | 🟡 | [Dataslayer](https://www.dataslayer.ai/blog/linkedin-algorithm-february-2026-whats-working-now) et synthèses |
| Engagement moyen de la vidéo native : 5 à 6 % ; documents 6,6 à 7,4 % | 🟠 | [Socialinsider](https://www.socialinsider.io/social-media-benchmarks/linkedin) |

### Engagement et croissance

| Constat | Fiabilité | Source |
|---|---|---|
| 3 mots-clics ou plus : moins d'impressions (567 000 posts) ; LinkedIn en suggère 3 à 5 | 🟡/🟠 | [MagicPost](https://magicpost.in/blog/linkedin-hashtag-generator-are-hashtags-still-useful-on-linkedin) |
| Un enregistrement pèse plus qu'un « j'aime » ; les réponses entre commentateurs élargissent la portée | 🟠 | [AuthoredUp](https://authoredup.com/blog/linkedin-algorithm) |
| Questions fermées : 2,7 × plus de commentaires | 🟠 | AuthoredUp |
| Accroche par un chiffre ou une affirmation ; question en ouverture −11 % | 🟠 | [MagicPost](https://magicpost.in/blog/linkedin-algorithm-2026) |
| Meilleures heures B2B : mardi–jeudi 10 h–12 h, ou fin d'après-midi ; à valider sur son public | 🟡/🟠 | [Buffer, 4,8 M posts](https://buffer.com/resources/best-time-to-post-on-linkedin/), [eClincher](https://www.eclincher.com/articles/best-time-to-post-on-linkedin-for-b2b-financial-services-2026) |
| Recherche d'emploi en géomatique : publier chaque projet du portfolio et le lier depuis le profil | 🟢 | [Esri](https://www.esri.com/about/newsroom/arcuser/gis-portfolio/) |
| Sous-titres : incrustés pour le fil muet ; fichier SRT possible (bureau seulement) | 🟢 | [Aide LinkedIn](https://www.linkedin.com/help/linkedin/answer/93997) |

**Ce qu'on n'a pas trouvé :** aucune donnée propre au Québec ou au public
francophone, rien sur les vidéos de cartes en particulier, et pas le rapport
complet de Richard van der Blom (payant). D'où la section 7.

---

## 4. Vidéos faites

| | Vélo Québec–Lévis | Trois modes | MRC du Québec |
|---|---|---|---|
| Date | 2026-11-10 | 2026-11-17 | 2026-12-09 (essai 1, rejeté) · **2026-12-10 (essai 2)** |
| Scénario | `storyboards/velo-quebec-levis.mjs` | `storyboards/modes-quebec-levis.mjs` | `storyboards/mrc-quebec.mjs` |
| Page filmée | `/lab-preview/velo-quebec-levis` | `/fr/blog/modes-quebec-levis` | `/fr/blog/mrc-quebec`, carte passée en plein écran par CSS |
| Capture | 1080 × 1350, dsf 2 (bureau) | 540 × 675, dsf 4 (téléphone) | essai 2 : 1080 × 1350, dsf 2 (bureau, « échelle A ») |
| Durée | 30,0 s | 29,7 s | 35,3 s (1 059 images) |
| Titres | en bas, 7 | en haut, 6 | style `apple` (5) + carte finale |
| Accent | `#c84a12` (défaut) | `#14261f` | `#14261f` ; surtitres à la couleur du thème |
| Affiche | 0,6 s | 1,2 s | 0 s (première image) |
| Masqué à l'image | bouton « N » de Next | + crédit de la carte, ligne des sources | en-tête du site, crédit, sources, zoom ±, cadrage, aide |
| Poids | 10,7 Mo (2,8 Mb/s) | 14,7 Mo (4,0 Mb/s) | 23,2 Mo (5,3 Mb/s) |

---

## 5. Ce que chaque vidéo nous a appris

**Avant le vélo — la première vidéo publiée.** Les outils arrivaient trop tard :
le public avait défilé avant de voir la carte calculer. D'où la règle : la
première image montre déjà la carte en marche, avec le titre crochet.

**Vélo (2026-11-10).**
- Les données chargées au premier usage (vues, hiver, lieux) se préchargent dans `setup`, hors caméra : sinon un « — » apparaît à l'image.
- Les chiffres des titres se lisent dans le panneau (`v.text`) au moment de la capture, jamais à la main.

**Trois modes (2026-11-17).**
- Quand le propos est en bas de l'image (les trois animations), les titres montent en haut (`pos: "top"`) et la caméra se décale vers le nord.
- La mise en page téléphone (540 × 675 en 4×) garde les animations grandes, pour la même sortie 1080 × 1350.
- La caméra suit le curseur quand il traverse (vers Lévis) : sinon le point sort du réseau ou passe sous le crédit.
- Ligne des sources retirée de la vidéo à la demande de l'auteur ; les sources vont dans le post.
- Débit plus élevé (4 Mb/s) : trois vidéos animées dans l'image coûtent cher.

**MRC du Québec, essai 1 (2026-12-09) — rejeté par l'auteur.**
- **La mise en page téléphone ne convient pas à une carte de province** : à 540 px, la fiche couvre la moitié basse, la caméra zoome sur la MRC choisie, et l'on perd toute l'information de la carte et l'esthétique travaillée (fond, couleurs, contour). Ce qui marchait pour les trois modes (des animations sous la carte) ne vaut pas ici. **Pour une carte d'ensemble : mise en page bureau, plein écran.**
- Le bouton « ← Tout le Québec » remonte hors de vue quand la fiche a défilé : le clic du curseur tombait à côté, la fiche est restée ouverte et la scène « les 104 MRC » n'a montré que La Nouvelle-Beauce. Fermer avec **Échap**, ou remonter la fiche avant de viser le bouton.
- Après la fermeture, la caméra revient en 0,9 s : viser un bouton seulement après (le curseur est ancré en coordonnées géographiques).
- **Panne du moteur corrigée** : l'enregistrement s'est figé à 11 s. Le `setTimeout` de secours du calage des vidéos suit l'horloge simulée et ne part jamais ; une vidéo encore en chargement bloquait tout. Correctif dans `lib.mjs` : on n'attend pas une vidéo déjà en cours de calage (`v.seeking`), et garde-fou de 3 s en temps réel côté Node.
- Rythme de l'enregistrement : ≈ 2,8 images/s (924 images en 324 s) ; 10 min au total avec titres et encodage.

**MRC du Québec, essai 2 (2026-12-10).**
- **Échelle** : trois fenêtres testées en images fixes (1080 × 1350, 864 × 1080, 768 × 960 CSS). L'auteur a pris **1080 × 1350** : la carte y est la plus belle, la fiche illisible au téléphone. Règle : **l'esthétique d'abord** ; le détail chiffré passe par de grands titres, la fiche reste une texture. Qui veut les chiffres va sur la carte.
- **Un seul plan continu**, sans coupe : vue d'ensemble → vol incliné (pitch 45–52°) vers une MRC → changement de thème en plein vol (toute la carte change de couleur, transition de 0,5 s du lab) → fiche → retour à l'ensemble. Fin sur le thème du début : la boucle LinkedIn raccorde.
- **Le récit vient des données** : la 1re MRC de chaque thème (Les Etchemins santé, Montréal logement, La Nouvelle-Beauce emploi), et Etchemins / Montréal en miroir.
- **Fréquences naturelles** (« 3 habitants sur 4 », « 1 sur 17 ») calculées par le scénario, à 1,5 point près, sinon erreur.
- Mise en relief d'une MRC : `fill-opacity` 1 pour elle, 0,45 pour les autres (transition 0,7 s), trait `mrc-choisie`.
- Après le clic, `map.stop()` : la caméra du lab ne plonge pas dans la MRC, le scénario garde la région à gauche de la fiche.
- Fiche raccourcie à l'image (`bottom: 400px`) pendant son titre, pour ne pas passer sous le voile.
- **Panne de vitesse corrigée** : `page.evaluate(() => map.jumpTo(c))` renvoyait la carte, que Playwright sérialisait vers Node à chaque image (1 à 2 s par image). Toujours entre accolades. Rythme : **5,6 images/s** (1 059 images en 188 s).
- Rejet du crochet « Un Québec. Trois réalités. » : trop publicitaire. Retenu, sur proposition : « Les écarts régionaux, MRC par MRC ». Ton professionnel, d'analyste.

**MRC du Québec, essai 3 (2026-12-10) — remplace l'essai 2, jugé trop lent.**
- **Transitions trop lentes, inclinaison refusée** : caméra à plat ; un « saut d'échelle » de 1,3 s entre deux MRC. La caméra recule (0,6 s), la carte change de thème, clic sans curseur sur la MRC suivante, puis plongée (0,7 s). 26,3 s au total (789 images, 143 s d'enregistrement), 10,9 Mo.
- **La fiche ouverte presque tout du long** : les chiffres se voient dans la carte même. On plonge jusqu'à l'échelle de la MRC, avec ses **municipalités** (noms et limites). Le lab les dessine au clic, et le scénario les précharge.
- **Ouverture sur tout le Québec**, Nord hachuré compris, sans fiche. La fiche apparaît en descendant vers le Québec méridional. La carte finale revient à tout le Québec en Santé, ce qui raccorde la boucle.
- **Cadrage du recul** : la MRC visée en bas à gauche de la zone libre (x 260, y 880), pas au centre. Les MRC visées sont au sud, et centrées l'image montrait surtout les États-Unis. Règle de l'auteur : **tout dans le Québec**.
- Point de clic : un point à l'intérieur de la MRC, pas le centre de l'emprise (celui de Montréal tombe sur Laval). Un clic qui tombe sous la fiche ne sélectionne rien.
- `compose` : recadrage borné à l'image après arrondi (un zoom de montage collé au bord en sortait d'un pixel, `bad extract area`).

---

## 6. Points propres au lab MRC (à vérifier avant de filmer)

**Essai 2, à faire (demande de l'auteur) : plein écran sur PC.**
- Capture en mise en page **bureau** (défaut `FORMATS["4x5"]`, fenêtre 1080 × 1350, dsf 2) — ou une fenêtre plus large recadrée en 4:5 : à tester avec un tableau de 2–3 images fixes **avant** de lancer un rendu complet (10 min).
- Carte « plein écran » : masquer l'en-tête du site et la ligne des sources dans la vidéo, la carte prend toute la fenêtre ; garder le fond, les couleurs et le contour lisibles à l'échelle de la province.
- La fiche s'ouvre à droite (largeur min(480 px, 45 %)) : vérifier qu'elle ne mange pas la carte en 4:5 ; zoom de montage (`v.zoom`) sur la fiche quand le chiffre compte, puis retour plein cadre.
- Fermer la fiche par **Échap** avant la scène « les 104 MRC ».
- Le titre santé dit maintenant « hôpital avec urgence » (scénario déjà mis à jour).
- Scénario actuel : `storyboards/mrc-quebec.mjs` (La Nouvelle-Beauce : 49 % / 8,2 % / 86 %, 1ʳᵉ sur 99 pour l'emploi). À reprendre pour la mise en page bureau.

**Constats permanents :**

- `MrcMap.tsx` expose la carte avec `?video=1` (au `load`), comme `LabMap.tsx`.
- Pas de curseur SVG propre : le disque blanc de repli s'affiche. Envisager un disque à la couleur du thème.
- Le panneau défile seul 1,4 s après l'ouverture, trop lentement pour 30 s : le scénario le fait défiler lui-même, image par image (le défilement automatique s'efface dès qu'il voit bouger la barre).
- Les trois vidéos du panneau (santé, logement, emploi) sont calées sur l'horloge par `step()`. Emploi est encore la boucle d'essai.
- Les chiffres à citer sont dans le panneau (rang, valeur, moyenne du Québec) et dans `metadata.quebec` du GeoJSON.

---

## 7. Résultats après publication

À relever dans les statistiques LinkedIn du post, **à 48 h puis à 7 jours**.
C'est ce tableau qui dira, pour notre public, ce qui marche.

| Mesure | Vélo | Trois modes | MRC |
|---|---|---|---|
| Date et heure de publication | | | |
| Impressions | | | |
| Vues (> 2 s) | | | |
| Durée moyenne de visionnage | | | |
| Visionnage complet (moyenne ÷ durée) | | | |
| Réactions / commentaires / republications | | | |
| Enregistrements | | | |
| Visites du profil | | | |
| Nouveaux abonnés | | | |
| Clics vers le site (premier commentaire) | | | |
| Crochet utilisé (1re ligne du post) | | | |

---

## 8. Pistes à affiner

- Débit cible pour LinkedIn : rester sous ~15 Mo pour 30 s ?
- Accent des titres : couleur du thème filmé plutôt qu'une valeur fixe ?
- Fondu de 0,3 s : assez visible sur téléphone ?
- Version anglaise : jamais encore produite.
- Un carrousel PDF (format le plus engageant) en complément de la vidéo ?
- Fichier SRT en plus des titres incrustés, pour l'accessibilité ?
- Durée : tester 20 s contre 30 s quand la section 7 aura quelques lignes.
