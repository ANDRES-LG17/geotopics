# Concept — Le Québec des MRC

**Statut** : point de départ validé le 2026-12-01. Les spécificités de la carte
restent à décider (voir « Questions ouvertes »). Ce fichier est la référence du
projet : on le met à jour à chaque décision, et le détail daté va dans
`JOURNAL.md`.

**Identifiant** : `mrc-quebec` — dossier `geodata/08-mrc-quebec/`, lab
`src/labs/mrc-quebec.ts`, entrée `content/entries/mrc-quebec.{fr,en}.md`.

---

## En une phrase

Une carte de **tout le Québec et de ses MRC** ; un clic sur une MRC ouvre un
**tableau de bord** : sa fiche géographique et les données clés de ses défis,
toujours comparées au reste du Québec.

## Pourquoi cette carte

- Le site est un portfolio pour décrocher un poste en géomatique au Québec. La
  **FQM** (Fédération québécoise des municipalités) est une cible : plus de
  1 050 municipalités et MRC membres, surtout rurales, et un service de
  géomatique dans sa direction Ingénierie, infrastructures et adaptation aux
  changements climatiques.
- Les défis montrés reprennent ceux que la FQM a mis sur la table en 2026
  (plateforme électorale « Faire du Québec, le Québec de toutes les régions »,
  communiqués de juillet et novembre 2026) : déclin démographique, déficit
  d'entretien des infrastructures (49,6 G$), couverture cellulaire, logement,
  emplois publics en région, forêt.
- **Règle anti-consultant** : la carte se présente comme une analyse du
  territoire faite avec des données ouvertes, jamais comme « des services pour
  la FQM ». La FQM est citée comme source des questions, pas comme cliente.

## Le parcours du lecteur

1. **Ouverture** — tout le Québec, ses MRC et territoires équivalents (TE).
   Un menu choisit l'indicateur qui colore la carte.
2. **Survol** — nom de la MRC et valeur de l'indicateur affiché.
3. **Clic** — la carte zoome sur la MRC et y dessine ses municipalités (et son
   chef-lieu) ; le tableau de bord s'ouvre à droite.
4. **Retour** — un bouton « ← Tout le Québec » revient à la vue d'ensemble.

## La carte

- Fond : aucun ou très discret (règle des labs : les données portent la
  lecture).
- Coloration par l'indicateur choisi, classes calculées dans le script. Les
  effectifs (population) ne se peignent pas en aplat : cercles proportionnels.
  Les taux, si.
- Municipalités chargées **à la demande**, pour la MRC choisie seulement
  (`select.onDemand` existe déjà dans `LabDefinition`).
- **Projection** : MapLibre impose Web Mercator, qui gonfle le Nord (Nunavik
  environ 2,2 fois plus grand à 62° N qu'à 46° N). Le défaut probable est une
  vue « Tout le Québec » plus une vue « Québec habité » (axe du
  Saint-Laurent), avec une phrase dans la note de méthode.

## Le tableau de bord (panneau d'une MRC)

Structure **décidée le 2026-12-01**. La maquette est le tableau
`Panneau.dc.html` de l'artefact. Dans l'ordre de lecture :

1. **Retour** « ← Tout le Québec ».
2. **En-tête** — nom, région administrative, nombre de municipalités,
   chef-lieu, degré d'influence urbaine, mini-carte de localisation.
3. **Carte d'identité** — population 2026, superficie terrestre, densité, part
   en zone agricole, et une barre : **la population par âge** (0–19 ans,
   20–64 ans, 65 ans et plus, avec la part des 65 ans et plus au Québec).
   Choisie le 2026-12-01 parmi cinq options (fichier
   `40-livrables/maquette-options-barre.html`). Elle remplace la barre
   « influence urbaine », jugée incompréhensible.
4. **Les trois préoccupations des régions** — santé, logement, emploi. Ce sont
   **les mêmes trois indicateurs pour toutes les MRC**, ce qui permet de
   comparer deux MRC carte par carte. Chaque carte donne la valeur de la MRC,
   celle du Québec, celle des MRC semblables, le rang sur 104, une étiquette
   de tiers (le moins favorable, du milieu, le plus favorable) et une bande de
   104 points (une par MRC) où la MRC et la moyenne du Québec sont marquées.
5. **Population 2016 → 2026** — recensements de 2016 et 2021, puis le décret
   de population de 2026 (point creux). Pas de projection : celles de l'ISQ ne
   sont pas de libre usage. 2001–2011 abandonnés le 2026-12-09.
6. **Méthode et sources** — repliées.

### Mise en page retenue : « intégrée » (schéma v2, 2026-12-01)

Schéma de référence : `40-livrables/schema-panneau-v2.html`. Le panneau ne
doit pas se lire comme un rapport technique : il vise aussi bien les
recruteurs et les directions de MRC que le grand public.

- **Aucun séparateur** : un seul fond continu, crème chaud, sans bordure, sans
  carte, sans filet. L'espace et la typographie font la hiérarchie.
- **Quatre animations, les mêmes pour toutes les MRC**, sans personnage :
  des « cartes postales vivantes » du territoire (en-tête : village rural en
  automne ; santé : panneau « H » sur une route qui se perd au loin ;
  logement : rue de village au soir ; emploi : petit parc industriel au
  matin). Prompts : `40-livrables/PROMPTS-ANIMATIONS.md`. Même série visuelle
  que le lab 07 (illustration plate, Gemini puis Veo, 1280 × 720, 24 i/s, 10 s,
  boucle, WebM + MP4 + image fixe WebP) :
  1. **En-tête**, 480 × 260 : la scène s'efface vers le bas, et le nom de la
     MRC, en très grand, chevauche le fondu ;
  2. **Santé**, 3. **Logement**, 4. **Emploi** : scènes de 210 × 210, fondues
     vers le texte, **côtés alternés** (gauche, droite, gauche). Le sujet de
     chaque scène se place du côté opposé au fondu.
- **Le chiffre d'abord** : un grand chiffre, puis une phrase complète (« 18 %
  de la population vit à plus de 30 min d'une urgence »), Québec et MRC
  semblables, et le rang en mots (« Parmi les moins favorables · 71ᵉ / 104 »).
  La bande de 104 points reste, plus discrète.
- **Une couleur par thème**, reprise par sa scène : santé terre cuite,
  logement bleu ardoise, emploi olive.
- **Carte d'identité en typographie** : quatre chiffres en ligne, sans boîtes,
  et une barre d'âge fine.
- **Téléphone** : chaque scène passe en pleine largeur (360 × 180), fondue
  vers le bas, avec le texte dessous ; pas de zigzag.
- Les animations se chargent à l'ouverture du panneau. Avec « réduire les
  animations », seule l'image fixe s'affiche ; elles restent décoratives pour
  les lecteurs d'écran.

Abandonné le 2026-12-01 : le bloc « tous les indicateurs », jugé trop chargé,
et les « 3 grands défis » propres à chaque MRC, choisis automatiquement parmi
ses pires rangs.

Ce qui existe déjà dans `LabPanelConfig` : chiffre principal avec rang et
moyenne, courbe, synthèse, méthode. Ce qui manque : les trois cartes avec
leur bande de 104 points, l'étiquette de tiers, la barre d'influence urbaine
et la mini-carte de localisation.

## Les trois préoccupations : comment elles ont été choisies

Les trois thèmes sortent d'une pondération de quatre sources. Le plus de poids
va à ce que dit la population.

| Source | Poids | Note de chaque défi (0–100) |
| --- | --- | --- |
| Sondage Léger pour la FQM, 1 503 résidents de municipalités de moins de 100 000 habitants, 10–16 sept. 2026 (Q10 : thèmes à prioriser) | 40 % | % de mentions, ramené à 100 pour le premier |
| Documents électoraux 2026 de MRC (Table des MRC du Centre-du-Québec, Papineau, MRC de l'Estrie, Avignon, La Matapédia) | 25 % | part des 5 documents qui citent le thème |
| Sondage Léger, tout le Québec, avril 2026 | 20 % | % de mentions, ramené à 100 pour le premier |
| Plateforme électorale 2026 de la FQM | 15 % | 100 si priorité principale, 60 si mentionnée |

Résultat (sur 100) :

| Rang | Défi | Note |
| --- | --- | --- |
| 1 | Santé et services de proximité | 70 |
| 2 | Logement : accès et abordabilité | 63 |
| 3 | Services publics (école, garde…) | 46 |
| 4 | Économie, emploi, main-d'œuvre | 44 |
| 5 | Infrastructures (chemins, eau) | 20 |
| 6 | Environnement et climat | 19 |
| 7 | Coût de la vie, taxes | 17 |
| 8 | Démographie, vieillissement, immigration | 15 |
| 8 | Transport collectif | 15 |
| 8 | Fardeau administratif, autonomie municipale | 15 |
| 11 | Couverture cellulaire et internet | 14 |

La santé et le logement restent en tête quels que soient les poids. Les rangs 3
et 4 sont presque à égalité. **L'auteur a retenu santé, logement et emploi
(rangs 1, 2 et 4)**. Les chiffres clés du sondage FQM : santé 71 %, logement
43 %, services publics 32 %, emploi 28 %, environnement 24 % ; 40 % jugent que
les services publics se sont détériorés en 4 ans ; 49 % disent que le manque de
main-d'œuvre freine leur région.

## Indicateurs retenus (v1) — données de libre usage seulement

Aucune donnée de l'ISQ en v1 : sa réutilisation demande une autorisation.

**Carte d'identité (descriptive, sans classement)**

| Indicateur | Source | Licence |
| --- | --- | --- |
| Région, municipalités, chef-lieu | SDA (MRNF) | CC-BY 4.0 |
| Superficie terrestre | SDA + GRHQ, calculée en Albers | CC-BY 4.0 |
| Population 2026 | Répertoire des municipalités (MAMH), décret de population | CC-BY 4.0 |
| Densité | population ÷ superficie terrestre | — |
| Zone agricole (% du territoire) | CPTAQ | CC-BY 4.0 |
| Population par âge (0–19, 20–64, 65 et plus) | Profil du recensement 2021, subdivisions de recensement, sommé par MRC | Licence ouverte StatCan |
| Influence urbaine (étiquette de l'en-tête et groupe des « MRC semblables » seulement) | Zones d'influence métropolitaine (StatCan) agrégées par MRC | Licence ouverte StatCan |
| Courbe de population | Recensements 2016 et 2021 (StatCan) + décret 2026 (MAMH) | ouvertes |

**Les trois préoccupations (classées sur 99 : les cinq territoires du Nord ne sont pas classés)**

| Défi | Indicateur | Est défavorable si… | Source |
| --- | --- | --- | --- |
| Santé | % de la population à plus de 30 min en voiture d'une urgence | élevé | 117 urgences CHSGS au permis du MSSS (dont 2 à horaire réduit), placées par le fichier M02 (CC-BY 4.0) + réseau routier (AQréseau+) + population des aires de diffusion |
| Logement | % des ménages consacrant 30 % ou plus de leur revenu au logement | élevé | Profil du recensement 2021, subdivisions de recensement (StatCan, 98-401-X2021020) |
| Emploi | Taux d'emploi des 25 à 64 ans | bas | Tableau 98-10-0485-01, recensement 2021, subdivisions de recensement (StatCan) |

Le recensement se prend par subdivision (= municipalité), puis se somme par
MRC. On évite ainsi les divisions de recensement qui regroupent plusieurs MRC.
Les taux sont recalculés à partir des effectifs, jamais en faisant la moyenne
des taux municipaux.

Écartés de la v1 : la projection 2051 et l'indice de vitalité économique (ISQ,
pas de libre usage), les zones inondables (cartographie incomplète), la
couverture cellulaire (difficile à mesurer, gardée pour une v2), le chemin
municipal par habitant, les 65 ans et plus, le revenu médian et la richesse
foncière.

## Architecture technique (réalisée le 2026-12-09)

```
geodata/08-mrc-quebec/00-brut/          ← téléchargements intacts + SOURCES.md
scripts/analysis/mrc-quebec-01-geometries.py   ← 104 MRC, municipalités (sans TNO aquatiques)
scripts/analysis/mrc-quebec-01b-simplifier.sh  ← mapshaper, topologie gardée
scripts/analysis/mrc-quebec-02-indicateurs.py  ← recensement, MAMH, CPTAQ → par MRC
scripts/analysis/mrc-quebec-03-sante.py        ← Dijkstra multi-sources vers les urgences
scripts/analysis/mrc-quebec-04-export.py       ← rangs, tiers, export
public/data/mrc-quebec-v1.geojson       ← 104 MRC + valeurs + metadata (466 Ko)
public/data/mrc-quebec-munic-v1/<code>.json   ← municipalités, au clic
public/data/mrc-quebec-urgences-v1.geojson    ← 117 urgences
src/labs/mrc-quebec.ts                  ← thèmes, couleurs, textes
src/components/MrcMap.tsx               ← carte et panneau (schéma v2)
```

Pièges connus, détaillés dans `DECOUPAGE-ADMINISTRATIF.md` :

- les surfaces (densité, part agricole) se calculent en **Albers équivalente
  Québec** ou sur la superficie terrestre de l'ISQ, jamais en Lambert
  conforme ;
- la jointure municipalité → MRC passe par `MUS_CO_MRC`, pas par les deux
  premiers chiffres du code municipal ;
- les divisions de recensement de StatCan ne sont pas toujours une MRC (99 DR
  au plus pour 104 MRC).

Tout est calculé une fois, dans le script ; le site ne sert que du statique.
Sortie en EPSG:4326, coordonnées à 4 décimales, bloc `metadata` dans chaque
GeoJSON. Simplification avec préservation de la topologie (pas de trous entre
MRC voisines).

Note : le SDA sert déjà aux projets 01, 03 et 04. D'après
`geodata/README.md`, il a sa place dans `_commun/referentiels/` — à proposer,
pas à faire sans accord.

## Règles du projet

- **La carte d'abord, l'article à la fin** : l'entrée reste `labOnly: true`
  tant que la carte n'est pas approuvée ; le brouillon d'article attend dans
  `40-livrables/`.
- **Un seul serveur** : `HIDE_DRAFTS=1 next dev` sur le port 3123.
- **Français d'abord** (fr-CA), anglais en second.
- **Changements minimaux**, une étape à la fois, avec accord à chaque étape.

## Questions ouvertes (les spécificités)

- [x] Liste des indicateurs : voir « Indicateurs retenus (v1) » (2026-12-01).
- [x] Les trois préoccupations : santé, logement, emploi, fixes pour toutes
      les MRC (2026-12-01).
- [x] Santé : **117 urgences** (unité « Urgence » CHSGS au permis, dont les
      2 « activités complémentaires » à horaire réduit) ; seuil de **30 min**
      (2026-12-09).
- [x] Coloration de la carte (2026-12-01) : trois boutons **Santé ·
      Logement · Emploi**, Santé à l'ouverture. Chaque bouton peint le même
      indicateur que la carte du panneau, en **trois tiers** (35 MRC environ
      chacun) aux mêmes couleurs : orange = le moins favorable, gris = le
      milieu, turquoise = le plus favorable. Infobulle : nom, valeur, rang sur
      99. Maquette : `40-livrables/maquette-page.html`.
- [x] TE et territoires nordiques et autochtones (Kativik, Eeyou Istchee,
      Jamésie) : **inclus, marqués comme tels** (2026-12-09). Avec Caniapiscau
      et Le Golfe-du-Saint-Laurent, ces cinq territoires **gardent leurs
      valeurs mais ne sont pas classés** (hachures) : le recensement y mesure
      mal le logement et le permis du MSSS n'y donne pas d'urgence.
- [x] Les « 3 grands défis » choisis automatiquement par MRC : abandonnés au
      profit de trois indicateurs fixes.
- [x] Municipalités au clic : **oui, TNO compris**, chargées à la demande
      (2026-12-09).
- [x] Classes : tiers sur 99 (rangs 1–33, 34–66, 67–99), communs à la carte
      et au panneau. Les teintes exactes restent à valider (contraste,
      daltonisme).
- [x] Cadrages : **deux vues** — ouverture sur le « Québec méridional »
      (jusqu'à 49,2° N), bouton « Tout le Québec » (2026-12-09 ; d'abord
      nommée « Québec habité », abandonné : le Nord aussi est habité).
- [ ] **Design final** de la page (carte, commandes, légende, panneau) : en
      cours depuis le 2026-12-09.
- [x] Unité d'analyse : **la MRC géographique de l'ISQ, 104 entités** (87 MRC
      juridiques + 17 territoires équivalents). Les 106 entités du SDA se
      ramènent à 104 en fusionnant Minganie et Le Golfe-du-Saint-Laurent sur
      `MRS_CO_MRC`. Détail dans `DECOUPAGE-ADMINISTRATIF.md`.
- [x] Identifier le TE 993 : **Eeyou Istchee** (villages cris et terres de
      catégorie I).
- [x] Typologie ISQ : remplacée par une classification maison tirée des
      zones d'influence métropolitaine de StatCan (libre usage). Elle sert à
      l'étiquette du panneau et au groupe des « MRC semblables ».
- [x] ISQ : pas de libre usage, donc aucune donnée ISQ en v1.
- [x] « MRC semblables » : le groupe d'influence urbaine où vit la majorité
      de la population (RMR ou AR 50 MRC, ZIM forte 9, modérée 27, faible ou
      nulle 18) ; valeur = taux recalculé sur le groupe. Le groupe « RMR ou
      AR » est large : à revoir si besoin.

## Maquette

Maquette visuelle, limites réelles et valeurs fictives :
https://claude.ai/artifact/RFDPvTxm1xMs7ZSKknv9bX (privée). Elle montre une
version antérieure, avec six boutons et une fiche simple ; elle est à mettre à
jour avec le tableau de bord ci-dessus.

## Pistes écartées, et pourquoi

- **Rôle d'évaluation × zones inondables (Beauce-Centre)** et **inventaire des
  ponceaux par LiDAR** : trop locales pour servir de point d'entrée. Elles
  restent possibles plus tard, comme zooms sur une MRC.
- **Récit en quatre étapes** (machine du temps, jeunes qui partent, poids du
  territoire, tableau des défis) et **« le poids du territoire »** en carte
  autonome : jugés peu convaincants le 2026-12-01. Le chemin par habitant
  reste un indicateur candidat du tableau de bord.
