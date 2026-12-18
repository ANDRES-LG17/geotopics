# Journal — Le Québec éolien en 3D

Ce qui a été fait, et **pourquoi**. Les gestes se retrouvent dans les fichiers ;
les décisions, non. C'est ici qu'on les écrit.

---

## Question de départ

Comment le Québec s'est-il couvert d'éoliennes depuis 1998, et à quoi
ressemblent-elles vues de près ?

## Zone d'étude et SCR

- **Emprise** : le Québec, de 45,2° N à 61,7° N (Nunavik) ;
- **SCR de travail** : EPSG:4326 suffit. Il n'y a aucune mesure de distance ni
  de surface, seulement une jointure point dans polygone ;
- **SCR de sortie** : EPSG:4326, imposé par MapLibre.

---

## 2026-12-15

**Fait** — Plusieurs idées comparées. Retenue : une carte 3D dans GeoTopics. Un
premier boceto 3D a été fait sur la Seigneurie de Beaupré : 164 éoliennes
réelles, relief Terrarium, three.js.

**Pourquoi** — Pas de compte ArcGIS Online, et peu de temps à y consacrer.
MapLibre est déjà dans le site.

## 2026-12-16

**Fait** — Les analyses qui reprennent les méthodes des études d'impact ont été
écartées : surfaces touchées, distances, visibilité. Le choix s'est porté sur
une information générale en quatre onglets. Boceto v0 de tout le Québec fait et
validé : 2 005 éoliennes, 43 parcs, jointure aux MRC du lab 08. Dossier
organisé, `CONCEPT.md` écrit.

**Pourquoi** — Une imprécision de méthode sur un sujet d'expert coûte plus
qu'elle ne rapporte. Une vue d'ensemble juste et bien faite montre le savoir-faire
3D et web sans prêter le flanc.

**Hypothèse posée** — Les parcs postérieurs à 2022 ne sont pas saisis. La carte
s'arrête à 2022 et doit le dire.

**À vérifier** — Les conditions d'usage de l'imagerie Esri, les hauteurs de
référence et les foyers équivalents (voir `CONCEPT.md`).

**Fait (suite)** — Choix d'une chaîne mixte : ArcGIS Pro → ArcGIS Online
(compte Laval) → GeoTopics avec le SDK JavaScript d'ArcGIS. Phase 1 : le script
`scripts/analysis/quebec-eolien-3d-01-turbines.py` écrit
`30-export/quebec-eolien-3d-v1.gpkg`, avec les couches `eoliennes`, `parcs`, `mrc`
et `mrc_annee`.

**Contrôles** — 2 005 éoliennes = 2 005 lignes RNCan ; 43 parcs ; 3 933,1 MW ;
de 1998 à 2022 ; aucune valeur manquante après correction ; hauteurs totales de
79 à 200 m.

**Hypothèse posée** — De l'Érable : moyeu de 85 m pour les 50 éoliennes
(décret 159-2011 : 40 à 85 m, 10 à 98 m non localisées). L'erreur possible est
de 13 m sur 10 éoliennes.

**À vérifier** — Une scène publique de l'organisation Laval, chargée par le SDK
dans GeoTopics, affiche-t-elle le fond Esri sans clé ? La documentation ne
tranche pas : à tester dès que la scène sera publiée. Sinon, on garde les
couches ArcGIS Online et on prend un autre fond, par exemple les orthophotos
ouvertes du Québec.

**Fait (phase 2)** — ArcGIS Pro 3.8 installé (licence Advanced, session Laval ;
il a fallu ajouter .NET Desktop Runtime 10). Le script
`scripts/analysis/quebec-eolien-3d-02-scene.py` crée
`20-sig/quebec-eolien-3d.gdb` et `20-sig/quebec-eolien-3d.aprx` : une scène
locale en Web Mercator, le fond World Imagery, les éoliennes avec le temps
activé sur `date_mes`, et les MRC graduées sur `puissance_mw`.

**À la main dans ArcGIS Pro**, car arcpy ne le permet pas :

1. Relief : clic droit sur « Ground » → *Add Elevation Source* → ArcGIS Online
   → « Terrain 3D » (Esri) ;
2. glisser « Éoliennes » des *2D Layers* vers les *3D Layers* ;
3. symbole : style web Esri « Infrastructure »
   (id 470621a329ce4cc4b0737530287763de), symbole `Wind_Turbine` ;
4. taille réelle : *Vary symbology by attribute* → *Size* →
   `hauteur_totale_m`, en mètres.

**Symbologie finale dans Pro** — Les variables visuelles de taille ne
fonctionnent pas : soit les éoliennes sont étirées, soit leur taille est en
points écran. Le script `scripts/analysis/quebec-eolien-3d-02b-symbologie.py`
pose donc un rendu par valeurs uniques, une classe par hauteur (21 classes). La
largeur et la profondeur sont mises à l'échelle avec la hauteur, et
`useRealWorldSymbolSizes` est activé sur la couche et sur le symbole.

**Bloqué** — Le compte Laval n'a pas le droit de publier (« Your account does
not have publishing privileges »).

**Fait (phase 3)** — Compte gratuit ArcGIS Location Platform, organisation
`geotopics-1`, utilisateur `andres_lozada_8`. La géodatabase zippée
(`30-export/quebec-eolien-3d-gdb.zip`) a été téléversée depuis le navigateur et
publiée comme couche hébergée « Le Québec éolien — données » (eoliennes, parcs,
mrc). Dans Scene Viewer, la scène web « Le Québec éolien en 3D » combine :
style *3D Object* `Wind Turbine` (Infrastructure), taille = `hauteur_totale_m`
en m, fond Imagery, sol Terrain3D. Elle est encore privée.

**Pourquoi** — Publier depuis le navigateur ne touche pas à la licence Pro, qui
dépend de la session Laval. Le portfolio ne dépend plus de l'université.

**Contrôle** — Vue rapprochée en Gaspésie : les éoliennes tombent sur les
plateformes et les chemins de l'imagerie.

**Accès public** — La scène est publique. La couche hébergée ne peut pas
l'être : le partage « Everyone » est grisé sur Location Platform, même sans
édition. L'accès passe donc par une clé API.

- Identifiant « GeoTopics » : *Public application*, accès aux éléments limité à
  la scène et à la couche, privilège *Basemaps*.
- Referrers : `https://geotopics.vercel.app` et `http://localhost:3123`.
- La clé est dans `.env.local`, sous `NEXT_PUBLIC_ARCGIS_API_KEY`. Ce fichier
  n'est pas versionné. La clé expire en décembre 2027.

Deux pièges :

- Un changement d'accès aux éléments ou de referrers ne s'applique qu'à une
  clé régénérée.
- Le CDN met en cache les requêtes par URL. Pour tester les referrers, il faut
  donc une URL unique à chaque essai.

**Contrôle via la clé** — 2 005 éoliennes, 43 parcs, 104 MRC, 3 933,1 MW,
hauteur maximale de 200,125 m. Avec un referrer étranger, la requête est
refusée (498).

**Fond** — Le fond « Imagery » de la scène passe par `ibasemaps-api` : sans
clé, il répond « Token Required ». Dans GeoTopics, il faut donc soit la clé,
soit `services.arcgisonline.com/.../World_Imagery`, qui est public.

**Fait (phase 4)** — Le lab `quebec-eolien-3d` est en ligne en local, en
`labOnly`. Il comprend :

- `src/components/EolienMap.tsx` ;
- `src/labs/quebec-eolien-3d.ts` ;
- le type `LabEolienConfig` ;
- les entrées `content/entries/quebec-eolien-3d.{fr,en}.md`.

Le SDK `@arcgis/core` 5.2 charge la scène web par son identifiant. Le
composant y ajoute :

- des points colorés par époque, visibles de loin ;
- le nom des parcs, sur une ligne de rappel ;
- les MRC colorées par MW selon l'année. Le renderer porte une expression
  Arcade avec un dictionnaire code → MW, regénéré à chaque année.

Le panneau a quatre onglets et une ligne du temps. Ses chiffres sont calculés
à partir des couches hébergées : aucune donnée n'est copiée dans le site.

**Pièges** :

- Le service impose des échelles limites : 1:724 000 au minimum pour les
  éoliennes, 1:170 000 au maximum pour les MRC. Il faut les annuler,
  sinon rien ne s'affiche dans la vue d'ensemble.
- `maxRecordCount` vaut 2 000, pour 2 005 éoliennes : les requêtes se font par
  pages.
- Un parc est vu à 1:16 000, avec une inclinaison de 74°, centré sur
  l'éolienne la plus proche du centre. De plus loin, les modèles 3D ne se
  lisent pas.

**Décisions** :

- Les foyers équivalents sont retirés : aucune source sûre.
- Bâtiments de référence : hauteur architecturale du CTBUH (Château Frontenac,
  77 m ; édifice Marie-Guyart, 126,5 m).
- Époques : 1998–2009, 2010–2015 et 2016–2022. L'année 2010 ne compte que
  deux éoliennes ; 2011 en compte 106.

**À faire avant la mise en ligne** :

- ajouter `NEXT_PUBLIC_ARCGIS_API_KEY` dans les variables d'environnement de
  Vercel, puis refaire un build ;
- tester `next build` : le SDK est lourd ;
- relire la version mobile.

---

## 2026-12-16 (soir) — maquette des panneaux

On règle le design dans une maquette autonome, sans toucher au composant :
`40-livrables/maquette-panneaux/index.html`. Elle contient les données figées du
gpkg et un fond `fond-carte.jpg`. Ouvrir ce fichier directement, sans serveur.
L'état est dans l'adresse, par exemple `#tl=b&onglet=taille&an=2022`.

**Règle** : `src/components/EolienMap.tsx` ne change pas tant que la maquette
n'est pas déclarée « complètement terminée ». Un portage prématuré a été annulé
le jour même : le composant est revenu à sa version d'avant.

Validé dans la maquette :

- **Ligne du temps (proposition B)**
  - Elle commence à droite du panneau, qui descend jusqu'en bas.
  - Lecture continue : la durée d'une année vaut `380 + 820·√(n/max)` ms, et
    240 ms pour une année vide.
  - Les barres comptent les éoliennes, en remplissage CSS.
  - L'année défile comme un odomètre et le compteur compte, avec
    « +N en {année} ».
  - La frise se pilote à la souris et au clavier (`role="slider"`).
- **En-tête du panneau**
  - Un bandeau de 150 px est réservé à une animation, à venir.
  - Le titre « Le Québec éolien » est suivi du bouton « i ».
  - L'œil « Lab · données ouvertes RNCan » est retiré.
- **Fenêtre « À propos de la carte »** (bouton « i », `<dialog>` natif)
  - Elle regroupe tous les textes de méthode et d'aide, pour garder le panneau
    le plus propre possible.
  - Sections : utiliser la carte, ce que produit le vent, la taille, les
    données, la chaîne, les sources.
- **Onglet 1, « Ce que produit le vent »**
  - Deux grands chiffres : les foyers équivalents (MW × 175) et l'électricité
    par an (MW × 8 760 h × 35 %), arrondis à deux chiffres.
  - Le CO₂ évité et le coût sont écartés : méthode trop fragile (réseau
    québécois à ~99 % renouvelable, prix des contrats non publics).
- **Onglet 2, « La taille »**
  - Silhouette du Château Frontenac seule, avec des traits intérieurs.
  - Quatre éoliennes jalons réalistes (1998, 2006, 2013, 2022) qui poussent du
    sol quand la ligne du temps atteint leur année.
  - Grille en mètres et repère pointillé à 77 m.
  - Phrase : « Une éolienne de {année} : X Château(x) Frontenac ».
  - Trois lignes au format « conclusion en gras, explication dessous » :
    1. 2,5 fois plus haute (79 m → 200 m) ;
    2. 5 fois plus d'électricité (environ 130 → 700 foyers par éolienne) ;
    3. 5 fois moins d'éoliennes pour la même électricité : un parc de 75
       éoliennes en 1998 n'en compterait plus que 14 avec celles de 2022, donc
       moins de place au sol.
- **Onglet 3, « Un parc »**
  - La fiche garde sa table et ajoute « Foyers (équivalent) ≈ … ».
  - Fabricant et modèle sont retirés : ils ne parlent pas au grand public, et le
    modèle reste dans la bulle d'une éolienne.
  - Une fiche plus riche a été essayée puis refusée : lieu, ménages de la MRC,
    rang, part, étendue. Trop de texte.

**Foyers équivalents : la décision du 2026-12-16 est renversée.** On a
maintenant une source sûre : le gouvernement du Québec, communiqué du
31 mars 2026, compte 140 000 foyers pour les deux parcs Des Neiges
(2 × 400 MW), soit 175 foyers par MW. Le ratio est vérifié sur la page.

**Piège sur les données** : la colonne `men_total` des indicateurs du projet 08
n'est pas le total des ménages. Elle compte les ménages ayant un revenu, non
agricoles et hors réserve (échantillon 25 %). Le total des ménages privés est
la caractéristique 50 du profil du recensement 2021 (données intégrales) :
3 748 785 au Québec.

**Reste à faire dans la maquette**

- Onglet 2 :
  - il dépasse d'environ 65 px à 1440×900 ;
  - le bouton « Voir la plus haute en 3D » est caché ;
  - piste proposée : retirer ce bouton et la phrase au-dessus du dessin ;
  - non décidé.
- Onglet 3 : la liste ne suit pas la ligne du temps. Pistes proposées, non
  choisies : liste filtrée par année, flèches ‹ › entre les fiches.
- Onglet 4 « Où » : rien n'est encore revu.
- L'animation du bandeau : planche de croquis d'abord.
- Questions ouvertes :
  - renommer l'onglet 1 (« Le temps ») ?
  - le titre sur l'animation ou dessous ?

## 2026-12-17 — maquette terminée, portage, bandeau et effets

La section précédente est en partie dépassée : voici l'état final.

**Derniers changements dans la maquette**

- L'onglet « Le temps » est retiré. Il reste trois onglets : 1 La taille,
  2 Les parcs (ex « Un parc »), 3 Les régions (ex « Où »).
- Les régions :
  - titre « Où sont les éoliennes » ;
  - phrase « En {année}, deux régions produisent X % de l'électricité éolienne
    du Québec : la … et le … », avec l'article de chaque région ;
  - légende « Sur la carte : MW installés par MRC », puis le titre « Par région »
    au-dessus de la liste.
- Le bandeau :
  - illustration générée dans Higgsfield à partir d'une photo aérienne d'un
    parc (style plat des autres labs), pales qui tournent ;
  - recadrée en 5:2 (760 × 304) ;
  - les 2 dernières images sont coupées pour que la boucle se referme sans
    saut ;
  - fichiers `entete.webm` / `entete.mp4` dans le dossier de la maquette.

**Maquette déclarée terminée, puis portée** dans `src/components/EolienMap.tsx`
(lab toujours labOnly, rien de commité).

- Le bandeau est servi depuis `public/data/quebec-eolien-3d-entete-v1.{webm,mp4,webp}`
  et déclaré dans la config du lab (`eolien.header`). L'affiche `.webp` est
  montrée seule si l'on réduit les animations.
- Le `<dialog>` reçoit `margin: auto` : la remise à zéro du site lui retirait
  son centrage.
- Vérifié sur la scène réelle, en FR et en EN : chiffres identiques à la
  maquette, lecture de 1998 à 2022, fenêtre « i » centrée.
- Ouvert après le portage :
  - l'onglet 1 dépasse d'environ 118 px (la carte réelle fait 78vh) ;
  - au téléphone, le corps du panneau n'a qu'environ 111 px.

**Apparition des éoliennes pendant la lecture**

- Essai 1, une pluie de points (comme les lieux du lab vélo) : elle marchait,
  mais elle est jugée hors sujet.
- Sept effets comparés sur
  `40-livrables/maquette-panneaux/planche-effets.html`. Fond = capture propre
  de la scène, éoliennes à leur place réelle, rythme de la lecture.
- Retenu, « 4 + 5 », maintenant dans le lab :
  - chaque éolienne d'une année nouvelle s'allume : petit éclat blanc et anneau
    discret à la couleur de l'époque (11 px au plus ; à 22 px, l'anneau
    ressemblait à une explosion) ;
  - des filets de vent traversent la carte d'ouest en est pendant la lecture.
- Technique :
  - tout est dessiné sur un canevas par-dessus la scène ; la couche de points
    prend le relais à la fin de l'année ;
  - les positions à l'écran ne sont recalculées que si la caméra bouge.
- Rien ne s'anime au retour en arrière, à un saut, de près, ni si l'on réduit
  les animations. Un pas d'un an à la main allume les éoliennes, sans le vent.

---

## Décisions structurantes

| Décision | Raison | Conséquence si elle est fausse |
| --- | --- | --- |
| Information générale, sans analyse d'impact | Ne pas refaire des méthodes normées | — |
| Données arrêtées à 2022 (RNCan) | Temps de saisie | Parcs récents absents |
| Éoliennes agrandies à zoom moyen, avec une étiquette | Lisibilité | Aucune si l'étiquette reste |
| Foyers équivalents = MW × 175 (gouv. Québec, 31 mars 2026) | Source publique et vérifiée | Ordre de grandeur, pas une consommation réelle |
| Panneaux réglés dans la maquette avant le composant | Itérer vite sans réécrire le lab | — |
| Trois onglets (la taille, les parcs, les régions), sans « Le temps » | La ligne du temps porte déjà l'histoire | — |
| Effets de lecture dessinés sur un canevas, pas dans la scène ArcGIS | Léger, sans risque pour la scène | Pas d'occultation par le relief (négligeable de loin) |

## Contrôles qualité

- [ ] 2 005 éoliennes au Québec dans l'export = nombre de lignes de RNCan ;
- [ ] puissance totale recoupée avec une source indépendante (≈ 3 900 MW en 2022) ;
- [ ] chaque éolienne a un parc, une année et une MRC ;
- [x] positions vérifiées visuellement : elles tombent sur les chemins d'accès.
