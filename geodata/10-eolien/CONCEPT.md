# Concept — Le Québec éolien en 3D

Lab `quebec-eolien-3d`. Concept arrêté le 2026-12-16, à partir du boceto
`40-livrables/boceto-v0.html`.

## La question

Comment le Québec s'est-il couvert d'éoliennes depuis 1998, et à quoi
ressemblent-elles vues de près ?

## Le parti pris

Ce lab donne de l'**information générale** sur le parc éolien québécois : où,
quand, combien, de quelle taille. Il ne fait **aucune analyse d'impact**. On ne
mesure ni les surfaces touchées, ni les distances réglementaires, ni la
visibilité : ces analyses appartiennent aux études d'impact, avec leurs méthodes
normées. Ce lab ne cherche pas à les refaire. Les seules sources sont des
données ouvertes.

Ce qui le distingue des cartes existantes : la carte de RNCan et celle de The
Wind Power sont en 2D. Nous n'avons trouvé aucune carte publique en 3D des parcs
québécois (recherche du 2026-12-15).

## Le produit

Une carte plein écran en 3D : relief, éoliennes modélisées à l'échelle avec des
pales qui tournent. S'y ajoutent un panneau à quatre onglets et une ligne du
temps en bas.

| Onglet | Ce qu'on voit | Ce qu'on retient |
| --- | --- | --- |
| **1 · Le temps** | Une ligne du temps de 1998 à 2022, avec ▶. Les points apparaissent année par année et, de près, les éoliennes se lèvent en 3D. Compteurs : éoliennes, MW, foyers équivalents | Trois époques : les pionniers (1998–2009), le grand chantier (2012–2015, + 1 188 éoliennes), puis moins d'éoliennes mais plus grandes (2016–2022) |
| **2 · La taille** | Une éolienne par époque, comparée au Château Frontenac et à l'édifice Marie-Guyart | De 79 m à 200 m en bout de pale. Le diamètre moyen du rotor passe de 48 m à 138 m, et la surface balayée est multipliée par 8 |
| **3 · Un parc** | La liste des 43 parcs par puissance. Un clic fait voler la caméra jusqu'au parc en 3D et ouvre sa fiche | Éoliennes, MW, années, hauteur max., fabricant, MRC, foyers équivalents |
| **4 · Où** | Les MRC colorées par MW installés, suivant la ligne du temps, avec un classement par région | En 2012, 87 % de la puissance se trouve en Gaspésie et dans le Bas-Saint-Laurent |

## Données

- **Éoliennes** : Base de données canadienne des éoliennes (RNCan). Elle compte
  2 005 éoliennes au Québec, dans 43 parcs, de 1998 à 2022. Champs utilisés :
  position, mise en service, hauteur du moyeu, diamètre du rotor, puissance,
  fabricant et modèle.
- **MRC et régions** : `public/data/mrc-quebec-v1.geojson` du lab 08, pour la
  jointure spatiale.
- **Relief** : tuiles Terrarium (AWS Open Data), environ 30 m.
- **Fond** : à décider (voir plus bas).

## Décisions

| Décision | Raison | Conséquence si elle est fausse |
| --- | --- | --- |
| Information générale, sans analyse d'impact | Ne pas refaire, en moins bien, des méthodes normées | — |
| RNCan seulement, données jusqu'en 2022 | Coût en temps de la saisie manuelle des parcs récents | Les parcs mis en service après 2022 (p. ex. Apuiat) manquent : à dire clairement sur la carte |
| Éoliennes agrandies à zoom moyen, avec une étiquette | À l'échelle réelle, elles sont invisibles à plus de 5 km | Aucune, tant que l'étiquette est affichée |
| **Chaîne mixte ArcGIS → GeoTopics** (2026-12-16) : données et scène 3D préparées dans **ArcGIS Pro**, publiées en scène web sur **ArcGIS Online** (compte Université Laval), affichées dans GeoTopics avec le **ArcGIS Maps SDK for JavaScript** et les panneaux et animations du site | Montrer ArcGIS Pro, ArcGIS Online et le développement web dans un même projet | Si le compte Laval ferme, la scène disparaît et le lab casse : garder des captures et une vidéo de repli, et le script de données pour tout reconstruire |
| Le boceto MapLibre + three.js n'est qu'une référence visuelle | Remplacé par la chaîne ArcGIS | — |

## À vérifier ou à décider

- [x] **Fond de carte dans GeoTopics.** Le compte Laval n'a pas le droit de
      publier. Tout est donc passé sur un compte gratuit ArcGIS Location
      Platform (`geotopics-1`) : la scène est publique, la couche est lue par
      clé API (voir JOURNAL.md).
- [ ] Date d'expiration du compte ArcGIS Online Laval (à demander à « Licences
      DTI »). Elle ne touche plus que la licence ArcGIS Pro.
- [x] Hauteurs de référence. Château Frontenac : 80 m pour la tour centrale
      (77 m selon le CTBUH). Édifice Marie-Guyart : 132 m (126,5 m selon le
      CTBUH). Convention retenue : la hauteur architecturale du CTBUH (77 m et
      126,5 m), citée sous le graphique.
- [x] Foyers équivalents : mesure retirée, faute de source simple et sûre.
- [x] Années « 2013/2014 » (502 éoliennes) : on garde la dernière, et
      `annee_source` conserve le texte d'origine.
- [x] Éolienne hors MRC : Saint-Robert-Bellarmin SRB35, à la frontière du Maine,
      rattachée à Le Granit.
- [x] Moyeu absent pour De l'Érable (50 éoliennes) : 85 m d'après le décret
      159-2011, signalé par `moyeu_source`.
- [ ] Version mobile.
