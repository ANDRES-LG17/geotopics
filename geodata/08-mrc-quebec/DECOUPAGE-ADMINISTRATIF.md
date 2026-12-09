# Le découpage administratif du Québec — notes de référence

Ce qu'il faut savoir du découpage pour construire la carte des MRC. Consigné
le 2026-12-01.

**Sources consultées**

- Gouvernement du Québec (MAMH), *Cartes du découpage administratif du
  Québec* —
  https://www.quebec.ca/gouvernement/portrait-quebec/cartes-donnees-quebec/decoupage-administratif
  (dernière mise à jour de la page : 15 août 2024). Un index de cartes PDF,
  sans définitions ni dénombrements.
- ISQ, *Système du code géographique du Québec — Guide explicatif et
  lexique*, édition 2025 (juillet 2025) —
  https://statistique.quebec.ca/statistiques/divisions-territoriales/bulletins/guide-lexique-code-geo-2025.pdf
  C'est la source des définitions ci-dessous.
- ISQ, *Répertoire des divisions territoriales* —
  https://statistique.quebec.ca/statistiques/divisions-territoriales/index.html
  (mis à jour le 12 novembre 2026), et sa liste des MRC juridiques (août 2022).
- MRNF, *Couches des découpages administratifs* —
  https://mrnf.gouv.qc.ca/repertoire-geographique/couches-decoupages-administratifs/
- Le SDA déjà sur disque :
  `geodata/01-lac-saint-charles/10-travail/_decompresse/SDA.gpkg`, version
  `V2026-08` (champ `MRS_CO_VER`).

---

## 1. La hiérarchie

L'unité de base du système est la **municipalité**. Les divisions de rang
supérieur sont faites de municipalités entières, jamais fractionnées.

```
Municipalité (MUN) ──► MRC juridique (MRCJ) ──► MRC géographique (MRCG) ──► Région administrative (RA, 17)
                                                      ≈ Division de recensement (DR, StatCan)
```

- **Région administrative (RA)** : cadre de l'activité des ministères. Il y en
  a 17, codes `01` à `17`. Elle est composée de MRC.
- **Communauté métropolitaine (MET)** : il y en a deux, Montréal (CMM, code
  663) et Québec (CMQ, code 235). Elles ne couvrent pas tout le Québec.

## 2. MRC juridique, MRC géographique : d'où vient « 104 »

- **MRC juridique (MRCJ)** : « un territoire regroupant des municipalités et,
  dans certains cas, des territoires non organisés, sur lequel s'exerce une
  autorité fixée par une loi d'application générale ». Elle ne couvre qu'une
  partie du Québec. **87** MRCJ (liste ISQ d'août 2022 ; le SDA `V2026-08` en
  compte aussi 87 : 68 « Municipalité régionale de comté » et 19 « MRC
  (incluant les territoires autochtones) »).
- **MRC géographique (MRCG)**, créée par l'ISQ à des fins statistiques :
  « comprend les MRC au sens juridique et les territoires équivalents à une
  MRC, de même que les communautés amérindiennes et les villages nordiques
  situés dans le périmètre des MRC ou qui constituent des territoires
  équivalents ». Elle **couvre tout le Québec**.
- **87 MRCJ + 17 territoires équivalents (TE) = 104 MRCG.** C'est l'« ensemble
  des 104 MRC » des publications de l'ISQ.

**Décision pour le projet : l'unité de la carte est la MRC géographique
(104 entités).** C'est la seule qui couvre toute la province, et c'est celle
des statistiques de l'ISQ.

### Les 17 territoires équivalents (SDA `V2026-08`)

Dans le SDA, ce sont les entités où `MRS_DE_IND` vaut « Municipalité régionale
de comté géographique ».

| Code | Nom | RA |
| --- | --- | --- |
| 01 | Communauté maritime des Îles-de-la-Madeleine | 11 |
| 23 | Québec | 03 |
| 251 | Lévis | 12 |
| 36 | Shawinigan | 04 |
| 371 | Trois-Rivières | 04 |
| 43 | Sherbrooke | 05 |
| 58 | Longueuil | 16 |
| 65 | Laval | 13 |
| 66 | Montréal | 06 |
| 74 | Mirabel | 15 |
| 81 | Gatineau | 07 |
| 86 | Rouyn-Noranda | 08 |
| 90 | La Tuque | 04 |
| 941 | Saguenay | 02 |
| 991 | Jamésie | 10 |
| 992 | Administration régionale Kativik | 10 |
| 993 | « Nouveau toponyme à venir » | 10 |

Le code 993 porte un nom provisoire dans le SDA. Il faut l'identifier dans la
liste des MRCG de l'ISQ (probablement le territoire d'Eeyou Istchee) avant de
l'afficher.

### Particularités du SDA (`mrc_s`)

- **106 entités pour 104 MRC** : Minganie (981) et Le Golfe-du-Saint-Laurent
  (982) sont chacune en deux morceaux. Il faut fusionner sur `MRS_CO_MRC`
  avant tout calcul.
- Champs utiles : `MRS_CO_MRC` (code), `MRS_NM_MRC` (nom), `MRS_DE_IND`
  (type), `MRS_CO_REG` / `MRS_NM_REG` (région), `MRS_CO_VER` (version).
- La couche `munic_s` compte 1 343 entités (municipalités locales, territoires
  autochtones, TNO). Champs utiles : `MUS_CO_GEO` (code à 5 chiffres),
  `MUS_NM_MUN`, `MUS_CO_DES` (statut), `MUS_CO_MRC`, `MUS_CO_REG`,
  `MUS_NM_AGG`, `MUS_CO_COM`, `MUS_VA_SUP`.
- Mise à jour mensuelle, précision ±4 m, licence CC-BY 4.0. Échelles 1/20 000
  (GPKG, SHP, FGDB) et 1/100 000 (SHP, FGDB), plus des services WMS et REST.

## 3. Les municipalités

- **Trois catégories** : municipalité locale ; territoire autochtone
  (« habité, actuellement ou potentiellement, par une communauté […]
  autochtone ») ; territoire non organisé (TNO, « non érigé en municipalité
  locale, sous la juridiction d'une MRC ou d'un territoire équivalent »).
- **Code géographique à 5 chiffres** : les 2 premiers reprennent le code de la
  MRC, et les 3 derniers forment :
  - `000`–`799` : municipalités locales ;
  - `800`–`899` : territoires autochtones ;
  - `900`–`999` : TNO.
- **Piège** : pour les MRC à code à 3 chiffres (251, 371, 941, 981…), les deux
  premiers chiffres du code municipal ne correspondent plus au code de la MRC
  (le guide parle d'un « décalage »). La jointure se fait donc sur
  `MUS_CO_MRC`, jamais en coupant le code municipal.
- **Statuts** (`MUS_CO_DES`) :
  - municipalités locales : V ville, M municipalité, P paroisse, CT canton,
    CU cantons unis, VL village, VN village nordique, VC village cri, VK
    village naskapi, GR gouvernement régional ;
  - territoires autochtones : R réserve indienne, EI établissement
    amérindien, TC terres réservées aux Cris, TI terres de catégorie I pour
    les Inuits, TK terres réservées aux Naskapis ;
  - TNO : NO territoire non organisé, G TNO géographique, non officiel et
    surtout aquatique.

## 4. Superficie et population, selon l'ISQ

- **Superficie terrestre** : calculée par l'ISQ, qui retire l'eau avec la GRHQ
  et mesure dans la **projection conique équivalente d'Albers pour le Québec
  (NAD83)**. **Conséquence : une densité se calcule sur la superficie
  terrestre ISQ ou en Albers, jamais en Lambert conforme (EPSG:32198), qui
  déforme les surfaces.**
- **Population** : l'ISQ estime chaque année la population de chaque
  municipalité ; celle d'une MRC est la somme de ses municipalités. Le
  répertoire donne aussi la population au dernier recensement.

## 5. Statistique Canada : la division de recensement ≠ la MRC

Au Québec, la **division de recensement (DR)** correspond à la MRC, mais
StatCan ne peut pas dépasser 99 DR par province. Avec 104 MRC, **certaines DR
regroupent plusieurs MRC**. Un indicateur pris au recensement par DR n'est donc
pas toujours disponible MRC par MRC. Il vaut mieux préférer les données de
l'ISQ par MRCG, ou agréger les subdivisions de recensement (SDR, qui
correspondent aux municipalités).

## 6. Deux classements de l'ISQ utiles au tableau de bord

### Typologie des MRC selon l'influence métropolitaine (TYPOMRC)

Les 104 MRCG sont réparties en 6 classes. Le critère : où vit plus de 50 % de
la population, avec des temps de route calculés sur le réseau d'Adresses
Québec et des seuils de population inspirés de l'OCDE.

| Code | Classe | Catégorie |
| --- | --- | --- |
| 1 | Zone métropolitaine de grande taille (RMR > 1,5 M) | métropolitaine |
| 2 | Zone métropolitaine de taille moyenne (RMR 250 001 – 1,5 M) | métropolitaine |
| 3 | À proximité d'une zone métropolitaine (< 60 min d'une RMR > 250 000) | non métropolitaine |
| 4 | À proximité ou au sein d'une zone urbaine (< 60 min d'une RMR/AR de 50 001 à 250 000) | non métropolitaine |
| 5 | Éloignée (1 h à 3 h d'une RMR/AR > 50 000) | non métropolitaine |
| 6 | Très éloignée (plus de 3 h), classe propre à l'ISQ | non métropolitaine |

Elle est actualisée à chaque recensement, donc tous les cinq ans.

**Usages possibles** : l'étiquette dans l'en-tête du panneau (« MRC éloignée
d'une zone urbaine ») ; une **comparaison avec les MRC du même type** plutôt
qu'avec la seule moyenne du Québec (comparer la Haute-Gaspésie à Laval n'a pas
de sens) ; et, peut-être, la coloration par défaut de la carte.

### Zones d'influence métropolitaine (ZIM)

Elles classent chaque municipalité en 7 niveaux (StatCan) :

1. dans une RMR ;
2. dans une AR avec secteurs de recensement ;
3. dans une AR sans secteurs de recensement ;
4. influence forte ;
5. influence modérée ;
6. influence faible ;
7. aucune influence.

Elles pourraient colorer les municipalités quand on zoome sur une MRC.

## 7. Les cartes PDF du MAMH (page quebec.ca, mise à jour le 15 août 2024)

| Carte | Format | Lien |
| --- | --- | --- |
| Découpage municipal, MRC, RA, agglomérations et communautés métropolitaines — Québec méridional | 36 × 54 po, 14,46 Mo | https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/affaires-municipales/publications/cartes/province/province.pdf |
| Découpage et caractère des MRC (MRC, agglomérations, municipalités exerçant certaines compétences de MRC) | 25 × 26 po, 11,27 Mo | https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/affaires-municipales/publications/cartes/mrc/MRC_caractere.pdf |
| Communauté métropolitaine de Montréal (CM663) | 11 × 17 po, 11,01 Mo | https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/affaires-municipales/publications/cartes/cm/663.pdf |
| Communauté métropolitaine de Québec (CM235) | 11 × 17 po, 1,29 Mo | https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/affaires-municipales/publications/cartes/cm/235.pdf |
| Atlas régionaux (statut des MRC, municipalités et populations), un PDF par région | 8,5 × 11 po | `https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/affaires-municipales/publications/cartes/region/NN.pdf`, où `NN` = `01` à `17` |

Les autres liens de la page : la carte interactive des découpages (MRNF), les
circonscriptions électorales provinciales (Élections Québec) et le Répertoire
des divisions territoriales (ISQ).

Le PDF « caractère des MRC » n'a pas pu être lu (plus de 10 Mo). C'est la
référence à consulter pour le statut exact de chaque TE (agglomération, ville
exerçant certaines compétences de MRC…).

## 8. Licences : un point à vérifier

- SDA (MRNF) : **CC-BY 4.0**, réutilisation libre avec attribution.
- Le guide de l'ISQ porte la mention : « Toute reproduction autre qu'à des fins
  de consultation personnelle est interdite sans l'autorisation du
  gouvernement du Québec. » Cette mention vise le document. **Les conditions
  de réutilisation des tableaux de données de l'ISQ (population, projections,
  typologie) sont à vérifier avant de les retenir**, puisque le projet
  n'utilise que des données de libre usage. Certaines séries de l'ISQ sont
  aussi publiées sur Données Québec, sous une licence explicite.
