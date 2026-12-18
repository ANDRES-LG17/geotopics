# 10 — Le Québec éolien en 3D

**La question** : comment le Québec s'est-il couvert d'éoliennes depuis 1998,
et à quoi ressemblent-elles vues de près ?

**Le produit** : une carte 3D plein écran de 2 005 éoliennes dans 43 parcs, avec
une ligne du temps de 1998 à 2022 et quatre onglets : le temps, la taille, un
parc, où. Lab `quebec-eolien-3d`, en `labOnly` jusqu'à l'approbation de la carte.

---

## Où trouver quoi

| Fichier ou dossier | Contenu |
| --- | --- |
| `CONCEPT.md` | **La référence** : la question, le parti pris, les quatre onglets, les décisions |
| `JOURNAL.md` | Ce qui a été fait, jour par jour, et pourquoi |
| `SOURCES.md` | Une fiche par donnée : URL, licence, champs, limites |
| `00-brut/rncan/` | Base de données canadienne des éoliennes (xlsx), intacte |
| `15-saisie-manuelle/` | Vide : les parcs postérieurs à 2022 ne sont pas saisis pour l'instant |
| `40-livrables/boceto-v0.html` | Le boceto du 2026-12-16 : il s'ouvre tel quel dans un navigateur |
| `40-livrables/boceto-v0-gabarit.html` | Le même, sans les données (`__DATA__`) |

**Chaîne de travail (mixte)** : un script prépare les éoliennes, puis
**ArcGIS Pro** construit la scène 3D locale, publiée en scène web sur **ArcGIS
Online** (compte Laval). **GeoTopics** l'affiche avec le ArcGIS Maps SDK for
JavaScript et ses propres panneaux. Le script vivra dans
`scripts/analysis/quebec-eolien-3d-01-turbines.py`. Il exportera un GeoPackage
pour ArcGIS Pro dans `30-export/`. Le projet ArcGIS Pro (`.aprx`) ira dans
`20-sig/`.

## État (2026-12-16)

- [x] Concept arrêté (`CONCEPT.md`)
- [x] Boceto validé (référence visuelle)
- [x] Phase 0 : ArcGIS Pro 3.8 installé (licence Laval). L'expiration du compte Laval reste à demander : elle ne touche plus que Pro
- [x] Phase 1 : script de données et vérifications (`30-export/quebec-eolien-3d-v1.gpkg`)
- [x] Phase 2 : scène 3D dans ArcGIS Pro, puis couche et scène web publiées sur ArcGIS Location Platform (`geotopics-1`) ; clé API « GeoTopics »
- [x] Phase 3 : le lab dans GeoTopics, première version (`src/components/EolienMap.tsx`, en `labOnly`, non versionné)
- [ ] Phase 3 bis : panneaux, données et expérience utilisateur (voir `PASSATION-PANNEAUX.md`)
- [ ] Phase 4 : finitions, captures et vidéo de repli
- [ ] Phase 5, après l'approbation de la carte : article, vidéo, post
