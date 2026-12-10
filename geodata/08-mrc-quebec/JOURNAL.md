# Journal — Le Québec des MRC

Lab : `mrc-quebec`. Le concept de référence est dans `CONCEPT.md`.

Ce qui a été fait, et **pourquoi**. Les gestes se retrouvent dans les fichiers ;
les décisions, non. C'est ici qu'on écrit les secondes.

Ce journal est la matière première de l'article : la section « ce qu'on a
supposé » s'écrit toute seule quand les hypothèses ont été notées au moment où
on les prenait.

---

## Question de départ

Pour chaque MRC du Québec, quels sont ses grands défis (démographie, économie,
territoire, connectivité), comparés au reste du Québec ?

## Zone d'étude et SCR

- **Emprise** : tout le Québec, MRC et territoires équivalents ;
- **SCR de travail** : une zone MTM ne couvre pas la province. Pour les
  surfaces, Albers conique équivalente Québec (NAD83), la projection de l'ISQ
  pour ses superficies (code EPSG à confirmer). EPSG:32198 (Lambert conforme)
  sert à l'affichage, jamais à mesurer une surface ;
- **SCR de sortie** : EPSG:4326, imposé par MapLibre.

Travailler en géographique fausse toute mesure. Reprojeter en entrée, une fois,
et n'en sortir qu'à l'export.

---

## 2026-12-01 — Cadrage

**Fait** — projet créé depuis le gabarit. Le concept est fixé comme point de
départ dans `CONCEPT.md` : une carte de tout le Québec par MRC, et un tableau
de bord au clic (fiche géographique, 3 grands défis, courbe de population,
indicateurs comparés au Québec). La maquette visuelle (limites réelles du SDA,
valeurs fictives) est sur https://claude.ai/artifact/RFDPvTxm1xMs7ZSKknv9bX.

**Pourquoi** — l'auteur veut une vue d'ensemble de la province, où un clic
donne l'information géographique et les données clés de la problématique
d'une MRC. Trois pistes ont été écartées en chemin : les cartes locales de
Beauce-Centre (rôle × risque, ponceaux), le récit en quatre étapes et « le
poids du territoire » en carte autonome. Les raisons sont dans `CONCEPT.md`.

**Hypothèse posée** — les défis suivent ceux de la plateforme 2026 de la FQM.
Si un indicateur n'existe pas en données ouvertes pour toutes les MRC, il sort
de la liste plutôt que d'être approximé.

**À vérifier** — les questions ouvertes de `CONCEPT.md`, avant tout
téléchargement.

## 2026-12-01 — Le découpage administratif

**Fait** — lu la page des cartes du découpage administratif (quebec.ca), le
guide et lexique 2025 du code géographique de l'ISQ, la page des couches du
MRNF, et inspecté le SDA `V2026-08` déjà sur disque. Tout est consigné dans
`DECOUPAGE-ADMINISTRATIF.md`.

**Pourquoi** — il fallait savoir ce qu'est « une MRC » avant de compter quoi
que ce soit.

**Hypothèse posée** — l'unité de la carte est la MRC géographique de l'ISQ :
104 entités, soit 87 MRC juridiques + 17 TE. C'est la seule qui couvre tout le
Québec. Si on retenait les MRC juridiques seules, les grandes villes et le
Nord disparaîtraient de la carte.

**Correction** — le SCR de travail annoncé plus haut (EPSG:32198, Lambert
conforme) ne convient pas aux surfaces. L'ISQ mesure en Albers équivalente
Québec. Le cadrage a été corrigé.

**À vérifier** — le nom du TE 993 ; les conditions de réutilisation des
tableaux de l'ISQ.

## 2026-12-01 — Le panneau et les trois préoccupations

**Fait** — maquette du panneau d'une MRC (artefact, tableau
`Panneau.dc.html`). Pondération des défis à partir du sondage Léger pour la FQM
(septembre 2026), d'un sondage Léger sur tout le Québec (avril 2026), de cinq
documents électoraux de MRC et de la plateforme 2026 de la FQM. Le détail est
dans `CONCEPT.md`.

**Décisions de l'auteur** —
- le bloc « tous les indicateurs » est retiré, jugé trop chargé ;
- le panneau garde trois indicateurs, **les mêmes pour toutes les MRC** ;
- les trois thèmes sont la santé, le logement et l'emploi (rangs 1, 2 et 4 de
  la pondération) ;
- les services publics (rang 3, à deux points de l'emploi) sont écartés.

**Pourquoi** — les indicateurs prévus jusque-là (chemin par habitant, 65 ans
et plus, revenu médian) ne correspondaient pas à ce qui préoccupe la
population. Dans le sondage FQM, la santé arrive à 71 %, le logement à 43 % et
l'emploi à 28 %, alors que les infrastructures ne figurent pas parmi les cinq
priorités.

**Hypothèse posée** — les poids (40 % population rurale, 25 % MRC, 20 %
Québec, 15 % FQM) sont un choix d'auteur, à dire dans l'article. L'ordre des
deux premiers thèmes ne dépend pas des poids ; le troisième, si.

**À vérifier** — comment repérer les urgences dans le fichier M02 ; les
variables exactes du profil du recensement 2021 (dénominateurs du taux
d'effort et du taux d'emploi).

## 2026-12-01 — Le panneau devient une illustration

**Fait** — deux schémas du panneau, sans animation (`40-livrables/`). Le v1,
avec des cartes encadrées et des animations carrées de 112 px, a été écarté.
Le v2, « intégré », est retenu comme base.

**Décisions de l'auteur** —
- un design intégré, sans séparateurs marqués ;
- les animations donnent une touche artistique « pour tout public » ;
- l'objectif reste les recruteurs et les directions de MRC, mais le panneau
  ne doit pas ressembler à un rapport technique.

**Pourquoi** — la version encadrée se lisait comme un tableau de bord
administratif.

**Ordre de travail convenu** — d'abord la distribution et le format (fait),
ensuite le contenu de chaque scène, enfin le design fin et l'animation.

## 2026-12-01 — Les scènes animées : sans personnage

**Fait** —
- recherche sur la représentation des personnes en communication publique :
  directives du SCT sur la diversité, ONS, GOV.UK, guide de visualisation de
  l'UE, Borkin 2013, Bateman 2010, Data Humanism, Isotype ;
- six pistes proposées (A à F). Pour l'auteur, le personnage unique des labs
  04 et 07 fonctionnait, mais ne représentait qu'**un seul citoyen**.

**Décisions de l'auteur** — aucun personnage. Le territoire est le sujet :
des « cartes postales vivantes », dans le style plat des labs 04 et 07.
- **En-tête** : un village rural québécois en automne, inspiré d'une photo
  fournie par l'auteur. Image v1 obtenue : bonne, mais manque de vie. Une
  édition « plus de vie, sans exagérer » est proposée (grange, balles de
  foin, fils, sillons, vaches, ruisseau, fumée, bouleaux).
- **Santé** : S3, un panneau routier bleu « H » à un virage, la route qui se
  perd au loin, l'hôpital invisible (crépuscule, terre cuite). La croix rouge
  est exclue : c'est un emblème protégé.
- **Logement** : une rue de village au soir, des fenêtres qui s'allument,
  une maison en construction, un panneau à clé (bleu ardoise).
- **Emploi** : E2, un petit parc industriel au matin, stationnement plein,
  quai de chargement, chariot élévateur (olive).
- Écarté : une première version (hôpital lointain, scierie), jugée sans lien
  avec les indicateurs.

**Problème rencontré** — en prenant l'en-tête comme référence de style,
Gemini recopie la bande crème du bas. Les scènes doivent remplir tout le
cadre ; leur fondu est fait en CSS. La consigne et un prompt de correction
sont dans `40-livrables/PROMPTS-ANIMATIONS.md`.

**Droit d'auteur** — la photo d'inspiration vient probablement d'une banque
d'images. Le prompt demande une réinterprétation, pas un décalque. Une photo
personnelle ou sous licence libre serait plus sûre.

**Prochaine séance** —
1. valider l'image de l'en-tête (v1 ou version éditée), puis l'animer dans
   Veo ;
2. vérifier les trois images de scène (bande crème corrigée ?), puis les
   animer ;
3. déposer les fichiers dans `00-brut/ia/` (noms dans
   `PROMPTS-ANIMATIONS.md`) : je fais la boucle, le recadrage et la
   compression ;
4. ensuite, les questions ouvertes de `CONCEPT.md` : municipalités au clic,
   cadrages, « MRC semblables », vérifications de données (urgences dans le
   fichier M02, variables du recensement).

## 2026-12-08 — L'en-tête sans bande crème

**Fait** — la vidéo v1 de l'en-tête, retrouvée dans les téléchargements, est
rangée dans `00-brut/ia/` (`entete-territoire-v1.mp4`, avec sa première image
en PNG). Le PNG d'origine n'avait pas été téléchargé.

**Problème rencontré** — le tiers inférieur de l'image v1 est une bande crème
presque vide. Le prompt de l'étape 1 la demandait.

**Décision de l'auteur** — refaire l'en-tête correctement, sans bande : la
scène remplit tout le cadre, et le fondu vers le panneau est fait en CSS.
Ordre : retirer la bande (étape 1 ter-a), ajouter la vie (1 ter-b), animer
de nouveau dans Veo. La vidéo v1 est obsolète. Les trois scènes prennent
ensuite la nouvelle image comme référence.

**Pourquoi** — la bande gaspillait un tiers de l'image, doublait le fondu CSS
et se recopiait dans les scènes.

## 2026-12-08 — L'en-tête respire, sans vidéo

**Fait** — image sans bande obtenue (`entete-territoire-image.png`). La
vidéo Veo (864 × 496, 6 s) zoome vers l'église : la boucle saute. Essais dans
le schéma : un zoom continu à deux couches (le fondu se lit comme un
changement d'image), puis une « respiration ».

**Décision de l'auteur** — la respiration : l'image fixe s'approche puis
s'éloigne, de 1 à 1,15 en 14 s avec un léger glissement latéral (−2 %),
en CSS. Un premier réglage (1,08 en 20 s) ne se voyait pas. Pas de vidéo pour l'en-tête. Les
couches en parallaxe et le panorama latéral sont écartés : trop de ressources
pour un décor.

**Pourquoi** — l'en-tête doit attirer sans détourner l'attention du titre et
des chiffres. Une image qui bouge à peine ne gêne pas la lecture.

## 2026-12-08 — La scène Santé : l'ambulance qui arrive

**Critères de l'auteur** — on reconnaît la santé en une seconde ; ni
technique, ni froid, ni triste, ni flou ; aucune personne ; une seule image
pour les 104 MRC. Les trois scènes ne suivent pas forcément la même règle.

**Écarté** — le panneau « H » (froid, technique), l'isochrone dessinée sur le
territoire, la galerie avec stéthoscope, la nature morte, la carte soleil, et
la variante « une image par type de MRC » (trop d'images).

**Décision de l'auteur** — option L du tableau `40-livrables/tablero-sante.html`
(14 pistes) : l'ambulance en premier plan, en route vers l'hôpital visible au
loin. Le trajet et la destination. Image fixe, respiration en CSS, sans Veo.

**Précision de l'auteur (même jour)** — une vidéo en boucle, sans coupe, dans
le même style plat mais avec une caméra qui bouge en 3D : caméra derrière
l'ambulance → elle s'élève et montre l'hôpital très loin → elle vole vers
l'hôpital, l'ambulance arrive et s'arrête → elle repart, la caméra redescend
derrière elle, et la boucle reprend. Méthode : trois images clés (A derrière
l'ambulance, B vue aérienne, C l'arrivée), générées à partir de B pour que le
monde reste le même, puis trois clips Veo A→B, B→C, C→A. Boucle d'environ 8 s (3 + 3 + 2) : le
temps qu'on passe sur le bloc Santé, pas plus.

**Réalisation (même jour)** — ambulance repeinte aux couleurs du Québec (jaune
fluo, bande bleue, étoile bleue, sans texte ni logo). Les clips se génèrent en
chaîne : chacun part de la dernière image du précédent, sans image de fin
imposée, car forcer une image de fin trop différente produisait des coupes et
des déformations. Clip 1 entier (4 s) ; clip 2 coupé à l'image 56, avant que
l'ambulance ne se téléporte ; clip 3 en vue large, caméra lointaine.
Assemblage dans `10-travail/`, accéléré ×1,3, fondu de 0,6 s de la fin vers le
début : boucle de 7,4 s, `30-export/sante-boucle.{webm,mp4,webp}` (≈ 800 Ko).
Le départ de l'ambulance (clip 4) est remplacé par ce fondu.

**Hypothèse posée** — le paysage reste rural, alors que certaines MRC sont des
villes (Montréal, Laval…).

## 2026-12-08 — La scène Logement : la rue qui se construit

**Décision de l'auteur** — piste C du tableau `40-livrables/tablero-logement.html`,
précisée : une rue neuve d'un développement domiciliaire où chaque terrain est
à une étape plus avancée (piquets, fondation, charpente, maison blanche, maison
finie). La maison finie reprend le modèle québécois récent d'une photo fournie
par l'auteur (deux étages, déclin brun, colonne de pierre, fenêtres noires) —
réinterprétée, pas copiée. Parcourir la rue, c'est voir le quartier pousser.

**Première réalisation, refusée** — un travelling le long du trottoir (4 s,
prolongé et fondu) : l'auteur voulait voir les maisons se construire.

**Version retenue : maison par maison, sans fin** — vue frontale depuis le
trottoir d'en face, toutes les maisons du même modèle (comme dans un vrai
développement). Clip Y (4 s) : image de début E (maison finie + terrain vide),
image de fin S (deux maisons identiques), caméra presque fixe, la maison se
construit (dalle, charpente, toit, pare-air, revêtement, lumières). Clip X
(2,5 s, coupé à l'image 60) : la caméra glisse d'un terrain, de S à E. La
boucle Y + X se referme sans fondu (6,5 s).
`30-export/logement-boucle.{webm,mp4,webp}` (≈ 250–290 Ko).

**Leçons** — dans Higgsfield, il faut un modèle qui respecte l'image de fin ;
sans elle, Veo zoome et décale. Ne pas inverser début et fin : la maison se
construit, puis se défait. Un court fondu interne (~0,3 s, pare-air) est
accepté : dans un accéléré, il se lit comme le temps qui passe.

**Problème signalé par l'auteur** — les arbres d'arrière-plan ne correspondent
pas d'un passage à l'autre de la boucle Logement. À corriger à la prochaine
séance.

## 2026-12-09 — Logement v2, Emploi F4, panneau approuvé

**Logement v2** — la boucle se referme maintenant au pixel près. Deux images
Gemini d'un seul terrain (maison, puis terrain vide, obtenu par retouche de
la première et collé sur elle) forment une **tuile qui se répète** (période
1950 px, couture taillée au plus petit écart dans les érables). Les images E
et S sont des recadrages de la rue ; un seul clip Veo (construction, caméra
fixe, images de début et de fin imposées) ; le glissement d'un terrain se
fait au montage, sans IA. 6,4 s. `30-export/logement-boucle-v2.*`.

**Emploi** — deux tableaux (`tablero-emploi.html`, puis
`tablero-emploi-2.html`, 10 variantes de « la rue qui ouvre » et « l'usine qui
s'éveille »). Choix de l'auteur : **F4, l'usine en coupe**. Même méthode que
Logement : tuile de trois nefs, glissement latéral sans fin. Dans le panneau,
une boucle d'essai (glissement seul, 6 s) : `30-export/emploi-boucle-test.*`.
Reste : l'allumage des nefs, la scie et les boîtes, et une retouche de la
palette (le ciel est cyan, sans grain : hors série).

**Panneau** — les textes de Santé et Emploi sont alignés à droite, sans
chevaucher la scène. **Panneau approuvé par l'auteur.** Étape suivante : la
construction de la carte.

## 2026-12-09 — Carte, étapes 1 et 2 : sources et géométries

**Décisions de l'auteur** : territoires nordiques et autochtones inclus et
marqués ; municipalités au clic, TNO compris ; deux cadrages (Québec habité à
l'ouverture, bouton Tout le Québec) ; seuil santé de 30 min.

**Sources** (fiches dans `SOURCES.md`) : SDA du 2026-11-23 (la copie du
projet 03 est tronquée : retéléchargé), AQréseau+, répertoire MAMH (décret
2026), M02 et services au permis du MSSS (**115 urgences** CHSGS au
2026-12-01, toutes géolocalisées), zone agricole CPTAQ. StatCan refuse les
téléchargements automatisés : profil du recensement et attributs
géographiques à télécharger à la main.

**Géométries** (`scripts/analysis/mrc-quebec-01-geometries.py`, puis
`-01b-simplifier.sh`) : 106 entités → **104** (87 MRC + 17 TE) en fusionnant
981 et 982 ; le TE 993 est **Eeyou Istchee** (ses municipalités sont les
villages cris) ; 1 342 municipalités, toutes rattachées par `MUS_CO_MRC`.
Le MAMH code les municipalités par MRC *juridique* (code entre parenthèses)
et laisse vide celles des TE : la jointure passe toujours par le SDA.
**Correction après l'aperçu** (`40-livrables/apercu-carte-v0.html`) : le
polygone `mrc_s` du SDA va jusqu'au milieu du fleuve ; les deux rives se
touchaient et le Saint-Laurent disparaissait. Le contour des MRC est
maintenant l'union de leurs municipalités **sans les 52 TNO aquatiques**
(statut `G`, 103 000 km² : golfe, estuaire, grands lacs). Restent 1 290
municipalités et territoires. Simplification topologique avec mapshaper :
vue d'ensemble 427 Ko, communes 4,5 Mo en 104 fichiers.

## 2026-12-09 — Carte, étapes 3 et 4 : indicateurs et santé

**Indicateurs** (`scripts/analysis/mrc-quebec-02-indicateurs.py`) : tout par
subdivision de recensement, sommé par MRC, taux recalculés. 17 subdivisions
de 2021 n'ont plus de code au SDA (38 686 hab.) : rattachées par leurs aires
de diffusion ; total 2021 = 8 501 833, exact. Décret 2026 = 9 058 297.
Québec : logement 16,1 %, emploi 25–64 ans 76,9 %, 65 ans + 20,6 %.
Extrêmes : logement Montréal 24,0 % (103e), Pays-d'en-Haut 19,5 % ; emploi
Nouvelle-Beauce 85,5 % (1re), Haute-Gaspésie 60,3 % (104e).
**Problème** : le taux d'effort exclut réserves et logements de bande ;
Eeyou Istchee n'a pas de valeur, et le Nord sort « le plus favorable »
(Caniapiscau 0 %, Golfe 2,7 %, Kativik 3,8 %) parce que le logement y est
surtout social. À trancher : classer ou non les territoires nordiques.
Groupes « semblables » : RMR ou AR 50, ZIM modérée 27, faible ou nulle 18,
forte 9 — le premier est large.

**Santé** (`scripts/analysis/mrc-quebec-03-sante.py`) : Dijkstra
multi-sources sur AQréseau+ (394 906 nœuds, 41 composantes), vitesses de
croisière par classe de route, depuis les 115 urgences ; population au
point des aires de diffusion. **5,6 % du Québec (475 000 hab.) vit à plus
de 30 min** de l'urgence la plus proche. 0 % dans 19 MRC urbaines ;
100 % : Les Basques, Eeyou Istchee, Kativik. À trancher : les deux
« urgences – activités complémentaires » du permis (Trois-Pistoles,
Mont-Joli) sont écartées ; les hôpitaux du Nord (Chisasibi, Inuulitsivik,
Tulattavik) n'ont pas d'unité « Urgence » au permis. Limite connue : les
urgences hors Québec (Ottawa, Edmundston, Campbellton) ne comptent pas.

**Décisions de l'auteur** (même jour) : les deux urgences à horaire réduit
**comptent** (117 urgences ; Québec : 5,4 %, 460 000 hab.) ; les cinq
territoires du Nord (Jamésie, Kativik, Eeyou Istchee, Caniapiscau, Golfe)
**gardent leurs valeurs mais ne sont pas classés** — rangs sur 99, tiers
1–33 / 34–66 / 67–99, hachures sur la carte ; courbe de population
**2016–2021–2026** seulement.

**Export** (`scripts/analysis/mrc-quebec-04-export.py`) : rangs et tiers
centralisés ici pour les trois thèmes (santé : à égalité de %, le temps moyen
départage). `public/data/mrc-quebec-v1.geojson` (466 Ko, membre `metadata`
avec les valeurs du Québec et des groupes), `mrc-quebec-munic-v1/` (104
fichiers, chargés au clic), `mrc-quebec-urgences-v1.geojson`, et les
animations du panneau en `mrc-quebec-{entete,sante,logement,emploi}-v1.*`
(emploi = la version d'essai, palette à corriger).

**Correction** : le polygone SDA des Îles-de-la-Madeleine (01023) couvre
33 900 km² de golfe. Découpé sur le trait de côte d'OSM (Overpass,
`00-brut/osm/`) : 34 022 → 209 km². Aucune autre municipalité ne dépasse sa
superficie MAMH.

**Lab** `mrc-quebec` (`src/labs/mrc-quebec.ts`, `src/components/MrcMap.tsx`,
entrée `content/entries/mrc-quebec.*.md`, `labOnly`) : boutons Santé ·
Logement · Emploi, Québec habité / Tout le Québec, infobulle (valeur, rang),
urgences au thème Santé ; clic → zoom, municipalités, panneau du schéma v2
(téléphone : panneau qui monte du bas). Vérifié sur le port 3123, écran large
et téléphone, sans erreur.

## 2026-12-09 — Design final, étape 1 : fond et couleurs des thèmes

Tableaux dans le scratchpad (fond : 7 options, puis 6 variantes « plus vif »,
puis le changement de thème). **Décisions de l'auteur** :

- **Fond V3** : Positron d'OpenFreeMap recoloré avec la palette du panneau
  (terre couleur sable, bois olive, routes terre cuite, noms vert foncé) et relief
  ombré (Terrain Tiles, AWS) sous l'eau. L'eau passe au gris-vert (#aac6c6)
  pour ne pas se confondre avec la rampe ardoise du logement.
- **Une couleur par thème, plus foncé = valeur plus élevée** (option A) :
  rampe de trois tons dans la couleur du chapitre (santé terre cuite,
  logement ardoise, emploi olive). Au changement de thème, toute la carte
  change de teinte, en fondu.
- **Plus de « favorable / défavorable »** : l'auteur ne veut pas étiqueter les
  MRC. Rang neutre (1 = valeur la plus élevée, pour les trois thèmes), tiers
  `eleve` / `milieu` / `faible` ; légende en chiffres (« Moins de 5 % · 5 à
  18 % · Plus de 18 % ») sous les boutons, avec la question du thème ; pastille
  du panneau « Parmi les valeurs les plus élevées · 15ᵉ plus élevée sur 99 »
  (compté depuis le bas dans la moitié inférieure).

**Révision (même jour), après essai** : le relief et les tons vifs ne
fonctionnent pas en détail. Fond **plat, sans relief, en tons doux** (terre
#f4eee3, eau gris-vert #c9dad9, routes et noms atténués). La pastille du
panneau devenait trop grosse et paraissait posée par-dessus : elle se réduit à
un point de la couleur du tiers et au rang (« 15ᵉ / 99 ») ; la phrase complète
reste au survol.

**Contour de la province** (tableau de 6 options) : option A, **trait fin
gris d'encre** (#4f5a54, 1 à 1,8 px), du ton des noms du fond. Fusion des 104
MRC simplifiées avec mapshaper (`01b-contour.geojson` →
`public/data/mrc-quebec-contour-v1.geojson`, 159 Ko). Le trait suit aussi les
deux rives du Saint-Laurent et les grands lacs hors MRC (lac Saint-Jean) :
gardé tel quel.

**Nom des cadrages** : « Québec habité » laissait entendre que le reste est
inhabité. Remplacé par **« Québec méridional · Tout le Québec »** (*Southern
Québec · All of Québec*) : la vue d'ouverture s'arrête à 49,2° N, presque le
49ᵉ parallèle du Plan Nord.

**Note des territoires du Nord** (panneau), jugée obscure : remplacée par la
version courte « Territoire du Nord : chiffres affichés à titre indicatif,
sans rang. Ces mesures, conçues pour le sud du Québec, y décrivent mal la
réalité. » Le détail (réserves exclues, logement social, villages sans route,
hôpitaux du Nord absents du permis) reste pour la note de méthode et
l'article.

## 2026-12-09 — Mise en ligne, panneau qui défile, « hôpital avec urgence »

- **Ouverture centrée sur le Québec méridional** : marge haute réservée aux
  boutons et à la légende (`margeBase`, 130 px bureau, 200 px téléphone).
- **Publié** : commit `0fe2e34` (carte, données, scripts, notes), puis
  `4066789` (panneau qui défile + photo de couverture du carrousel,
  `public/covers/mrc-quebec-v1.webp`). **Crédit de la photo à confirmer** :
  origine inconnue (Wikimedia Commons ?) ; l'église est coupée par la carte
  verticale du carrousel (recadrer à droite si voulu).
- **Panneau** : défilement lent automatique 1,4 s après l'ouverture
  (28 px/s) pour montrer qu'il y a une suite ; arrêt définitif au premier
  geste (molette, toucher, clic, clavier, barre) ; rien si « animations
  réduites ».
- **« Urgence » → « hôpital avec urgence »** : un ami ne comprenait pas
  « urgence de quoi ». Ce sont les urgences des **hôpitaux généraux**
  (CHSGS) au permis du MSSS, pas un niveau de gravité ni des soins
  « complexes » (beaucoup de petits hôpitaux). Changé : question et texte du
  thème, légende, infobulle des points, note de méthode (« ni psychiatrie ni
  cliniques sans rendez-vous »), descriptions des entrées. **Pas encore
  committé.**
- **Vidéo LinkedIn, essai 1 (rejeté par l'auteur)** : mise en page téléphone
  540 × 675 — l'échelle est horrible, on perd toute l'information de la
  carte et l'esthétique travaillée. Détails et leçons dans
  `scripts/video/PARAMETRES-VIDEO.md` (section 5).

## Prochaine séance (après le 2026-12-09)

1. **Vidéo LinkedIn, essai 2** : **plein écran sur PC** (mise en page bureau),
   voir `scripts/video/PARAMETRES-VIDEO.md`, section 6. Committer ensuite le
   changement « hôpital avec urgence » avec le reste (l'auteur ne l'a pas
   encore demandé).
2. **Design final** de la carte et du panneau (la carte v1 fonctionne) :
   cadrage « Tout le Québec » trop petit, mini-carte de localisation et
   chef-lieu absents du panneau.
3. **Emploi** : palette, puis allumage des nefs ; remplacer
   `mrc-quebec-emploi-v1` par la version finale (publiée : la nouvelle sera
   `-v2`).
4. En suspens : l'en-tête rural pour les MRC urbaines ; la petite croix bleue
   sur l'hôpital de la boucle Santé ; un éventuel clip de départ de
   l'ambulance ; copier dans `00-brut/ia/` les images A et C v2 (ambulance
   jaune), restées dans les téléchargements. L'ambulance et l'hôpital se lisent partout ; le
décor d'automne garde la série visuelle de l'en-tête.

---

## Décisions structurantes

À reprendre presque telles quelles dans l'article :

| Décision | Raison | Conséquence si elle est fausse |
| --- | --- | --- |
| Tampon de 500 m plutôt que réseau réel | pas de données de voirie complètes | surestime l'accessibilité en zone coupée par une rivière |
| | | |

## Contrôles qualité

- [ ] géométries valides (Vecteur ▸ Outils de géométrie ▸ Vérifier la validité) ;
- [ ] pas de doublons ni d'entités vides ;
- [ ] SCR déclaré = SCR réel (superposer à un fond connu) ;
- [ ] totaux recoupés avec une source indépendante ;
- [ ] ordres de grandeur plausibles — une surface en m² au lieu de km² se voit
      tout de suite.
