# Sources — Le Québec éolien en 3D

Une fiche par jeu de données, **remplie au moment du téléchargement**.

---

## Base de données canadienne des éoliennes

| | |
| --- | --- |
| **Fournisseur** | Ressources naturelles Canada (CanmetÉNERGIE Ottawa) |
| **URL** | https://open.canada.ca/data/fr/dataset/79fdad93-9025-49ad-ba16-c26d718cc070 · fichier : https://ftp.cartes.canada.ca/pub/nrcan_rncan/Wind-energy_Energie-eolienne/wind_turbines_database/Wind_Turbine_Database_fr.xlsx |
| **Téléchargé le** | 2026-12-15 |
| **Millésime** | Dernière éolienne québécoise mise en service : 2022 (fiche modifiée le 2025-11-28) |
| **Licence** | Licence du gouvernement ouvert – Canada |
| **Attribution exigée** | « Contient des informations visées par la Licence du gouvernement ouvert – Canada. » (à confirmer sur la fiche) |
| **Redistribution** | autorisée |
| **Fichier** | `00-brut/rncan/Wind_Turbine_Database_fr.xlsx` |
| **SCR d'origine** | latitude et longitude en degrés décimaux (NAD83 ou WGS84 : à confirmer) |

**Champs utilisés** :

- `Province_Territoire` — filtre « Québec » ;
- `Nom du projet` — le parc ;
- `Mise en service` — année. Parfois « 2013/2014 » : on garde la dernière ;
- `Hauteur du moyeu (m)` et `Diamètre du rotor (m)` — pour la hauteur totale :
  moyeu + rotor / 2 ;
- `Capacité nominale de l'éolienne (kW)`, `Fabricant`, `Modèle` ;
- `Latitude`, `Longitude`.

**Limites connues** — Rien après 2022 pour le Québec : les parcs récents
manquent. Les années sont celles du parc, pas forcément de chaque éolienne.

---

## MRC et régions

Réutilisé du lab 08 : `public/data/mrc-quebec-v1.geojson` (champs `nom` et
`region`). Sources et licence dans `geodata/08-mrc-quebec/SOURCES.md`.

---

## Relief : Terrarium (AWS Open Data)

Tuiles `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`,
environ 30 m. Licence et attribution à recopier depuis la page du registre AWS
« Terrain Tiles » (SRTM, GMTED, NED, ETOPO1… : chaque source a sa mention).

---

## Fond de carte : à décider

L'imagerie Esri World Imagery, utilisée dans le boceto, exige vraisemblablement
un compte développeur ArcGIS, gratuit, avec une clé. La mention « Powered by
Esri » est obligatoire, et la collecte systématique des tuiles est interdite.

---

## Vérification avant publication

- [ ] la redistribution du dérivé est permise par chaque licence ci-dessus ;
- [ ] `attribution` du lab reprend les formules exigées ;
- [ ] le millésime (2022) apparaît sur la carte et dans l'entrée ;
- [ ] aucune donnée personnelle dans l'export.
