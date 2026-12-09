# Sources — Le Québec des MRC

Une fiche par jeu de données, **remplie au moment du téléchargement**. L'URL
exacte et la licence sont introuvables six mois plus tard, et c'est précisément
au moment de publier qu'on en a besoin : le champ `attribution` du lab doit dire
la vérité.

---

## <Nom du jeu de données>

| | |
| --- | --- |
| **Fournisseur** | Données Québec / MERN / Ville de … / StatCan |
| **URL** | https://… (la page, et le lien direct si différent) |
| **Téléchargé le** | AAAA-MM-JJ |
| **Millésime** | année ou date de la donnée elle-même — pas celle du téléchargement |
| **Licence** | CC-BY 4.0 / Licence ouverte Québec / … |
| **Attribution exigée** | la formule imposée par la licence, mot pour mot |
| **Redistribution** | autorisée / interdite / dérivés seulement |
| **Fichier** | `00-brut/fournisseur/nom-original.zip` |
| **SCR d'origine** | EPSG:32187, EPSG:4326, … |

**Champs utilisés** — ceux qui comptent, avec leur signification réelle (celle
du dictionnaire de données, pas celle qu'on devine) :

- `NOM_CHAMP` — …
- `NOM_CHAMP` — …

**Limites connues** — ce que cette donnée ne dit pas, ce qu'elle approxime, ce
qui manque. C'est ce paragraphe qui nourrit le `note` du lab et la section
honnête de l'article.

---

Toutes les fiches ci-dessous : téléchargées le **2026-12-09** ; licence
**CC-BY 4.0** ([licence de Données Québec](https://www.donneesquebec.ca/licence/)),
redistribution des dérivés autorisée avec attribution. Les liens directs ont
été lus dans l'API de Données Québec (`package_show`).

## Système sur les découpages administratifs (SDA) 1/20 000

| | |
| --- | --- |
| **Fournisseur** | MRNF, via Données Québec |
| **URL** | https://www.donneesquebec.ca/recherche/dataset/decoupages-administratifs — direct : https://diffusion.mern.gouv.qc.ca/diffusion/RGQ/Vectoriel/Theme/Local/SDA_20k/GPKG/SDA.gpkg.zip |
| **Millésime** | 2026-11-23 (date du GPKG dans l'archive) |
| **Attribution** | « Ministère des Ressources naturelles et des Forêts — Système sur les découpages administratifs (SDA), 1/20 000 » |
| **Fichier** | `00-brut/mrnf/SDA.gpkg.zip` (100 Mo, SHA-256 `0e46a4b4…`) ; structure : `00-brut/mrnf/Structure_physique_SDA20k.pdf` |
| **SCR d'origine** | NAD83 géographique (EPSG:4269), géométries avec Z |

Couches : `mrc_s` (106 entités), `munic_s` (1 342), `regio_s` (18), `arron_s`
(41), et leurs lignes `_l`. **Attention** : la copie du projet 03
(`03-deserts-acces/00-brut/mrnf/SDA.gpkg.zip`, 24 Mo) est **tronquée**,
illisible ; ne pas la réutiliser.

## AQréseau+ — réseau routier (Adresses Québec)

| | |
| --- | --- |
| **Fournisseur** | MRNF, Adresses Québec, via Données Québec |
| **URL** | https://www.donneesquebec.ca/recherche/dataset/adresses-quebec — direct : https://diffusion.mern.gouv.qc.ca/Diffusion/RGQ/Vectoriel/Carte_Topo/Local/AQReseau/OGC(GPKG)/AQreseau_GPKG.zip |
| **Millésime** | 2026-11-22 |
| **Attribution** | « Ministère des Ressources naturelles et des Forêts — Adresses Québec, AQréseau+ » |
| **Fichier** | `00-brut/mrnf/AQreseau_GPKG.zip` (77 Mo, SHA-256 `9d3ceb0e…`) |
| **SCR d'origine** | NAD83 / Québec Lambert (EPSG:3798) |

Couche `AQ_ROUTES`, 506 931 tronçons. Sert au calcul du temps de route vers
l'urgence la plus proche. AQréseau+ est en voie d'être remplacé par le RQTT.

## Répertoire des municipalités du Québec (MAMH)

| | |
| --- | --- |
| **Fournisseur** | Ministère des Affaires municipales et de l'Habitation, via Données Québec |
| **URL** | https://www.donneesquebec.ca/recherche/dataset/repertoire-des-municipalites-du-quebec — directs : https://donneesouvertes.affmunqc.net/repertoire/MUN.csv et https://donneesouvertes.affmunqc.net/repertoire/MRC_CM_Arg.csv |
| **Millésime** | mis à jour le 2026-12-09 ; population = **décret 2026** (n° 1499-2025, 17 déc. 2025) |
| **Attribution** | « Ministère des Affaires municipales et de l'Habitation — Répertoire des municipalités du Québec » |
| **Fichiers** | `00-brut/mamh/MUN.csv` (SHA-256 `e68942b3…`), `00-brut/mamh/MRC_CM_Arg.csv` (`f276621a…`), UTF-8 avec BOM |

Champs : `mcode`, `munnom`, `mrc` (code de MRC), `regadm`, `mpopul`
(population décrétée), `msuperf` / `msupft`. Le décret ne sert pas au suivi
historique (le MAMH renvoie à l'ISQ) : il ne donne que le point 2026 de la
courbe.

## Installations du réseau de la santé (M02) et services autorisés au permis

| | |
| --- | --- |
| **Fournisseur** | Ministère de la Santé et des Services sociaux, via Données Québec |
| **URL** | https://www.donneesquebec.ca/recherche/dataset/fichiers-cartographiques-m02-des-installations-et-etablissements et https://www.donneesquebec.ca/recherche/dataset/e442a663-e069-4209-a4ba-7bd60f6c5fb4 |
| **Millésime** | installations : 2026-12-08 ; capacités et services : extraction du **2026-12-01** |
| **Attribution** | « Ministère de la Santé et des Services sociaux — Fichiers cartographiques M02 ; Répartition des capacités et des services autorisés au permis par installation » |
| **Fichiers** | `00-brut/msss/installationscsv.csv` (`8cefa4b7…`), `Installations.zip` (`b84f6e57…`), `Capacites_et_Services_par_installations_depuis_2024-04-01.csv` (28 Mo, `bd88fa55…`), fiches techniques en PDF |
| **SCR d'origine** | CSV : `LONGITUDE` / `LATITUDE` en degrés décimaux |

**Urgences retenues** : les lignes de l'extraction la plus récente où
`mct_capacite_service_installation` = `CHSGS` et `unite_mesure_installation`
= `Urgence` (115) ou `Urgence - activités complémentaires` (2 : CSSS de La
Mitis à Mont-Joli et Centre multiservices de Trois-Pistoles, à horaire
réduit, retenues par décision de l'auteur le 2026-12-09) → **117
installations**, toutes retrouvées dans le fichier M02 par
`code_installation` = `INSTAL_COD`. Écartées : les urgences de CHPSY
(psychiatrie, 5) et l'« urgence sociale » des CRJDA (3). Les hôpitaux du
Nord (Chisasibi, Inuulitsivik, Tulattavik) n'ont pas d'unité « Urgence » au
permis.

**Limites** : une urgence au permis n'est pas forcément ouverte 24 h sur 24 ;
les fermetures temporaires (été, manque de personnel) n'y figurent pas.

## Zone agricole transposée au Cadastre du Québec (CPTAQ)

| | |
| --- | --- |
| **Fournisseur** | Commission de protection du territoire agricole du Québec, via Données Québec |
| **URL** | https://www.donneesquebec.ca/recherche/dataset/zone-agricole-transposee — direct : https://carto.cptaq.gouv.qc.ca/data/shapefiles/ZA_transposee.zip |
| **Millésime** | 2026-05-01 (date des fichiers) |
| **Attribution** | « Commission de protection du territoire agricole du Québec — Zone agricole transposée au Cadastre du Québec » |
| **Fichier** | `00-brut/cptaq/ZA_transposee.zip` (35 Mo, `e7798c5f…`) ; mise en garde : `A_Lire_zone_agricole_transposee.pdf` |

**Limites** : la transposition au cadastre rénové ne concorde pas toujours
avec la compilation cadastrale officielle ; suffisant pour une part de
territoire à l'échelle d'une MRC.

## Statistique Canada — recensement de 2021

Licence : [Licence ouverte de Statistique Canada](https://www.statcan.gc.ca/fr/reference/licence),
redistribution autorisée. Attribution : « Source : Statistique Canada,
Recensement de la population de 2021 » (+ le numéro du produit). Le site
refuse les téléchargements automatisés (HTTP 403) : les deux premiers
fichiers ont été téléchargés par l'auteur dans un navigateur, le 2026-12-09 ;
le troisième vient de l'API des tableaux (WDS, `getFullTableDownloadCSV`),
qui, elle, répond.

### Profil du recensement, 2021 : subdivisions de recensement, Québec (98-401-X2021020)

| | |
| --- | --- |
| **URL** | https://www150.statcan.gc.ca/n1/fr/catalogue/98-401-X2021020 |
| **Millésime** | recensement du 11 mai 2021 ; revenus 2020 ; fichier du 2023-01-13 |
| **Fichier** | `00-brut/statcan/98-401-X2021020_fra_CSV.zip` (49 Mo, SHA-256 `1c9e612a…`) ; CSV en Latin-1, 650 Mo décompressé, une ligne par subdivision × caractéristique |

**Caractéristiques utilisées** (`ID_CARACTÉRISTIQUE`, colonne
`C1_CHIFFRE_TOTAL`) :

- 1 `Population, 2021` ; 2 `Population, 2016` ;
- 9 `0 à 14 ans`, 14 `15 à 19 ans`, 13 `15 à 64 ans`, 24 `65 ans et plus`
  → 0–19 = 9 + 14 ; 20–64 = 13 − 14 ;
- 1465 `Total – Ménages propriétaires et locataires dont le revenu total du
  ménage est supérieur à zéro, dans les logements privés non agricoles, hors
  réserve…` (dénominateur) et 1467 `30 % ou plus du revenu est consacré aux
  frais de logement` (numérateur), données-échantillon (25 %).

**Limites** : les données-échantillon sont arrondies (multiples de 5) et
supprimées dans les très petites subdivisions ; le taux d'effort exclut les
réserves et les logements agricoles. On somme les effectifs par MRC avant de
calculer le taux.

### Fichier des attributs géographiques, recensement de 2021 (92-151-X)

| | |
| --- | --- |
| **URL** | https://www150.statcan.gc.ca/n1/fr/catalogue/92-151-X |
| **Fichier** | `00-brut/statcan/2021_92-151_X.zip` (9,8 Mo, `918aa850…`) ; CSV Latin-1, une ligne par **îlot de diffusion** (tout le Canada) |

Champs : `CSDUID_SDRIDU` (subdivision), `SACTYPE_CSSGENRE` (classification
des secteurs statistiques : RMR/AR, puis zones d'influence métropolitaine
forte, modérée, faible, nulle), `DAUID_ADIDU` et `DARPLAT_ADLAT` /
`DARPLONG_ADLONG` (point représentatif de l'aire de diffusion),
`DBPOP2021_IDPOP2021` (population de l'îlot). Sert aux « MRC semblables »
(ZIM) et à placer la population pour le calcul d'accès aux urgences.

### Situation d'activité selon l'âge et le genre (tableau 98-10-0485-01)

| | |
| --- | --- |
| **URL** | https://www150.statcan.gc.ca/t1/tbl1/fr/tv.action?pid=9810048501 — direct : https://www150.statcan.gc.ca/n1/tbl/csv/98100485-fra.zip |
| **Millésime** | recensement de 2021 (25 %) ; fichier du 2023-11-07 |
| **Fichier** | `00-brut/statcan/98100485-fra.zip` (7 Mo, `3637f850…`) ; CSV UTF-8, séparateur `;` |

Le profil ne donne la situation d'activité que pour les 15 ans et plus ; ce
tableau la donne par âge pour chaque subdivision (1 282 au Québec). Retenu :
`Âge` = `25 à 64 ans`, `Situation d'activité` = `Personnes occupées` et
`Total - Situation d'activité`, genre total → taux d'emploi recalculé par MRC.

## Trait de côte des Îles-de-la-Madeleine (OpenStreetMap)

| | |
| --- | --- |
| **Fournisseur** | contributeurs d'OpenStreetMap, via l'API Overpass |
| **Requête** | `way["natural"="coastline"](47.15,-62.3,47.85,-61.3); out geom;` |
| **Téléchargé le** | 2026-12-09 |
| **Licence** | ODbL 1.0 — « © les contributeurs d'OpenStreetMap » |
| **Fichier** | `00-brut/osm/coastline-iles-madeleine.json` (2,5 Mo) |

Sert seulement à découper le polygone SDA des Îles-de-la-Madeleine, qui
couvre le golfe. Cité dans l'attribution du lab.

## Abandonné

- **Population 2001–2011** : la courbe du panneau s'en tient à 2016, 2021
  et au décret 2026 (décision du 2026-12-09).

---

## Vérification avant publication

- [ ] la redistribution du dérivé est permise par chaque licence ci-dessus ;
- [ ] `attribution` du lab reprend les formules exigées ;
- [ ] le millésime apparaît dans l'entrée — une carte sans date ment par omission ;
- [ ] aucune donnée personnelle ni adresse précise dans l'export.
