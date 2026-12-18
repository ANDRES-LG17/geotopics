# Passation — panneaux, données et expérience utilisateur

Document de reprise pour la prochaine session, rédigé le 2026-12-16. Il décrit
l'état du lab `quebec-eolien-3d` à la fin de la première version. Le chantier
suivant porte sur **les panneaux, les données qu'ils montrent et l'expérience
utilisateur**.

Les autres documents à lire : `CONCEPT.md` (le quoi et le pourquoi),
`JOURNAL.md` (les décisions datées et les pièges), `README.md` (les phases).

---

## 1. Où en est-on

La chaîne fonctionne de bout en bout :

1. Les données RNCan sont préparées par
   `scripts/analysis/quebec-eolien-3d-01-turbines.py`, qui écrit
   `30-export/quebec-eolien-3d-v1.gpkg`.
2. La scène est montée dans ArcGIS Pro : `20-sig/quebec-eolien-3d.aprx`.
3. La couche hébergée et la scène web vivent sur ArcGIS Location Platform,
   organisation `geotopics-1`.
4. Le lab GeoTopics les affiche avec le SDK JavaScript d'ArcGIS
   (`@arcgis/core` 5.2).

> **Mise à jour 2026-12-16 (soir)** : le chantier se fait dans la maquette
> `40-livrables/maquette-panneaux/index.html`. Ce qui est validé et ce qui reste
> à faire sont dans `JOURNAL.md`, section « maquette des panneaux ». Le
> composant ne change pas tant que la maquette n'est pas déclarée
> « complètement terminée ». Les sections 5 et 7 ci-dessous décrivent
> l'état d'avant la maquette.

Le lab est visible en local à
`http://localhost:3123/fr/blog/quebec-eolien-3d`. L'entrée est en `labOnly`,
**rien n'est versionné** (aucun commit), et la carte n'est pas encore
approuvée.

---

## 2. Les noms des éléments de l'interface

Ces noms sont à utiliser dans la conversation et dans le code.

| Nom | Où à l'écran | Classe CSS | Contenu |
| --- | --- | --- | --- |
| **le panneau** | à gauche, sur toute la hauteur au-dessus de la ligne du temps | `.eol-panneau` | en-tête, onglets, corps |
| ↳ l'en-tête | haut du panneau | `.eol-panneau header` | surtitre « Lab · données ouvertes RNCan », titre, sous-titre |
| ↳ les onglets | sous l'en-tête | `.onglets` | 1 Le temps · 2 La taille · 3 Un parc · 4 Où |
| ↳ le corps | partie qui défile | `.corps` | le contenu de l'onglet, puis « Méthode et sources » (repliable) |
| **la ligne du temps** | barre en bas, sur toute la largeur | `.eol-temps` | bouton ▶, année en grand, histogramme, curseur, compteur |
| ↳ le bouton lecture | à gauche de la ligne | `.lire` | ▶ / ❚❚, une année toutes les 0,8 s |
| ↳ l'histogramme | au-dessus du curseur | `.histo svg` | éoliennes mises en service par année, colorées par époque ; clic sur une barre = cette année |
| ↳ le curseur | sous l'histogramme | `.histo input` | 1998 → 2022 |
| ↳ le compteur | à droite | `.compteur` | éoliennes et MW à l'année choisie |
| **la bulle** | au point cliqué | `.eol-bulle` | parc, année, hauteur, modèle, puissance, « Voir le parc → » |
| **la pastille d'échelle** | en haut, au centre | `.eol-echelle` | « Éoliennes à l'échelle réelle · modèle 3D Esri », en vue rapprochée |
| les boutons de navigation | en haut à droite | widgets Esri | zoom, déplacer / pivoter, boussole |

Sur un téléphone (moins de 768 px), le panneau devient un tiroir en bas
(46 % de la hauteur) et la ligne du temps passe au-dessus de lui, sans
compteur.

---

## 3. Le code

Tout le lab tient dans quatre fichiers :

| Fichier | Rôle |
| --- | --- |
| `src/components/EolienMap.tsx` | la carte, les deux panneaux, la bulle, le CSS (constante `CSS` en fin de fichier) |
| `src/labs/quebec-eolien-3d.ts` | la configuration : portail, identifiant de la scène, URL du service, années, époques et couleurs, bâtiments de référence, crédits, note de méthode |
| `src/labs/types.ts` | le type `LabEolienConfig` |
| `src/components/LabEmbed.tsx` | aiguillage : `lab.eolien` → `EolienMap` |

Repères dans `EolienMap.tsx`, à retrouver par leurs commentaires :

- **« la scène »** : création de la `SceneView` et ajout des couches :
  - les points par époque, visibles de loin (au-delà de 1:60 000) ;
  - le nom des parcs, sur une ligne de rappel ;
  - les MRC colorées par MW.

  On y trouve aussi les fonctions `filtresRef` (filtre par année),
  `mrcRef` (rendu des MRC selon l'année) et `allerRef` (vol de la caméra).
- **« les données du panneau »** : lecture des couches hébergées par pages.
  Le service rend 2 000 lignes au plus, pour 2 005 éoliennes.
- **« l'année »** : effets de l'année et de la lecture.
- **« chiffres »** : `stats` (année en cours), `epoques` et `taille`, en
  `useMemo`.
- **le JSX** : `.eol-panneau`, puis `.eol-temps`, puis la bulle.
- `Silhouettes` : le graphique de l'onglet « La taille ».

`window.__eolVue` donne accès à la `SceneView` pour les tests et pour une
future vidéo.

### Tester

```
HIDE_DRAFTS=1 npx next dev -p 3123                       # un seul serveur, port 3123
node scripts/analysis/quebec-eolien-3d-03-captures.mjs    # 7 captures + console
```

Les captures vont dans `40-livrables/captures/` : chaque onglet, l'année 2008,
un parc vu de près, l'anglais et le téléphone. Celles du 2026-12-16 y sont
déjà : c'est l'état de départ.

---

## 4. Les données disponibles pour les panneaux

Le service d'entités est déclaré dans `src/labs/quebec-eolien-3d.ts`. On le lit
avec la clé API (voir § 6).

**Couche 0 — `eoliennes`** (2 005 lignes) : `parc`, `id_eolienne`,
`no_eolienne`, `annee`, `annee_source`, `date_mes`, `puissance_kw`, `moyeu_m`,
`moyeu_source`, `rotor_m`, `hauteur_totale_m`, `fabricant`, `modele`,
`mrc_code`, `mrc_nom`, `region`, `mrc_jointure`, `lon`, `lat`.

**Couche 1 — `parcs`** (43 lignes) : `parc`, `n_eoliennes`, `puissance_mw`,
`annee_debut`, `annee_fin`, `hauteur_max_m`, `fabricants`, `modeles`,
`mrc_nom`, `region`, `lon`, `lat`.

**Couche 2 — `mrc`** (104 lignes) : `code`, `nom`, `region`, `n_eoliennes`,
`puissance_mw`, avec leur géométrie.

Le panneau ne lit aujourd'hui qu'une partie de ces champs. Restent inutilisés :
`moyeu_m`, `fabricant` par éolienne, `modele` (sauf dans la bulle) et
`date_mes`.

Repères chiffrés, contrôlés :

- 2 005 éoliennes, 43 parcs, 3 933,1 MW ;
- hauteur de 79 à 200,125 m ;
- grand chantier de 2012 à 2015 : 1 188 éoliennes ;
- en 2022, 60 % de la puissance se trouve en Gaspésie–Îles-de-la-Madeleine et
  dans le Bas-Saint-Laurent ;
- diamètre moyen du rotor : de 48 m (1998) à 138 m (2022), soit une surface
  balayée multipliée par 8,2.

Années sans mise en service : 2000–2003, 2017 et 2019. L'année 2010 ne compte
que 2 éoliennes.

---

## 5. Ce que montre chaque onglet aujourd'hui

1. **Le temps** : une phrase (« En AAAA, le Québec compte N éoliennes dans P
   parcs »), deux tuiles (MW, éoliennes) et les trois époques. Pour chaque
   époque : éoliennes, MW, hauteur maximale. Un encadré d'aide termine
   l'onglet.
2. **La taille** :
   - une phrase de 79 m à 200 m ;
   - le graphique des silhouettes : Château Frontenac 77 m, Marie-Guyart
     126,5 m, puis une éolienne pour 1998, 2006, 2013 et 2022 ;
   - deux tuiles : diamètre du rotor, surface balayée ;
   - un bouton « Voir les plus hautes en 3D », qui vole vers Des Cultures ;
   - la source des hauteurs (CTBUH).
3. **Un parc** : une fiche en haut si un parc est choisi (éoliennes, MW,
   années, hauteur max., fabricant, modèle, MRC, région), puis la liste des 43
   parcs par puissance, avec une barre colorée par époque. Un clic fait voler
   la caméra au cœur du parc, à 1:16 000, avec une inclinaison de 74°.
4. **Où** :
   - une phrase sur les deux premières régions ;
   - la légende des MRC en 4 paliers (0–50, 50–150, 150–300, plus de
     300 MW) ;
   - la liste des régions avec des barres ;
   - les cinq MRC en tête.

   Les MRC ne s'affichent sur la carte que dans cet onglet.

---

## 6. Comptes, clé et pièges

- **ArcGIS Pro** : licence du compte Université Laval. Ce compte n'a pas le
  droit de publier.
- **ArcGIS Location Platform** (gratuit), utilisateur `andres_lozada_8`,
  organisation `geotopics-1` :
  - scène web publique, identifiant `43384710d12a4c469fc474326821f106` ;
  - couche hébergée « Le Québec éolien — données », privée, car le partage
    public est interdit pour une couche de ce type de compte.
- **Clé API**, identifiant « GeoTopics » :
  - réglée en *Public application*, avec accès à la scène et à la couche, et
    le privilège *Basemaps* ;
  - referrers : `https://geotopics.vercel.app` et `http://localhost:3123` ;
  - rangée dans `.env.local` sous `NEXT_PUBLIC_ARCGIS_API_KEY` (fichier non
    versionné) ; elle expire vers décembre 2027.
  - **Une modification des referrers ou de l'accès aux éléments n'agit
    qu'après « Regenerate API key ».**
- **Échelles limites du service** : 1:724 000 au minimum pour les éoliennes,
  1:170 000 au maximum pour les MRC. Elles sont annulées dans le code. Ne pas
  les remettre, sinon rien ne s'affiche dans la vue d'ensemble.
- **Le CDN met en cache les requêtes par URL.** Pour tester les referrers, il
  faut une URL unique à chaque essai.
- **Messages sans gravité** dans la console :
  - « big-integer field » ;
  - un 404 sur `ibasemaps-api …/layers` ;
  - « Failed to load web scene » au premier montage en développement
    (React monte le composant deux fois).

---

## 7. Points faibles observés (à discuter, rien n'est décidé)

Ces points viennent des captures du 2026-12-16. Ce sont des pistes, pas des
consignes.

**Le panneau**

- Il est toujours ouvert et couvre 40 % de la carte. Il ne se replie pas.
- L'onglet « Le temps » ne bouge pas pendant la lecture : la liste des
  époques ne réagit pas à l'année, sauf les deux tuiles.
- Dans « Un parc », la liste de 43 parcs est longue. Il n'y a ni recherche, ni
  tri, ni parc précédent / suivant. La fiche ne dit rien de la place du parc
  dans l'ensemble (rang, part des MW).
- Dans « Où », on ne peut pas cliquer une MRC sur la carte, et les régions de
  la liste ne sont pas cliquables. Le titre « Où l'on a construit » est vague.
- « La taille » : le graphique est petit et l'étiquette du bouton est longue.
  Il n'y a pas de lien entre la silhouette d'une époque et un parc.
- Pas de survol : il faut cliquer pour voir une éolienne.
- « Méthode et sources » se trouve tout en bas de chaque onglet.

**La ligne du temps**

- Les barres de l'histogramme sont basses et le curseur les touche.
- La lecture ne fait pas bouger la caméra. Les années vides (2000–2003, 2017,
  2019) passent au même rythme que les autres.
- Aucun repère des trois époques sur la ligne elle-même.

**L'ensemble**

- Le chargement n'affiche qu'un texte : « Chargement de la scène 3D… ».
- Au téléphone, le tiroir prend la moitié de l'écran et les boutons Esri
  restent sur la carte.
- L'en-tête du site reste visible au-dessus de la carte : à comparer avec le
  lab des MRC.

---

## 8. Règles à respecter dans la suite

- **Information générale, aucune analyse d'impact** : ni surfaces touchées,
  ni distances réglementaires, ni visibilité (CONCEPT.md).
- Ne pas nommer l'employeur visé sur le site.
- **Planche d'esquisses avant le code** pour tout changement visuel. Se mettre
  d'accord sur le concept d'abord, puis faire peu d'itérations.
- **Changements minimaux** : faire ce qui est demandé, et demander avant
  toute correction annexe.
- **Un seul serveur**, sur le port 3123, avec `HIDE_DRAFTS=1`. Le relancer
  après une modification des messages.
- **La carte d'abord, l'article ensuite** : le lab reste `labOnly` tant que
  la carte n'est pas approuvée.
- Textes du site en français d'abord, avec l'anglais à côté (`fr ? … : …`
  dans le composant).

## 9. Avant la mise en ligne (plus tard)

- Ajouter `NEXT_PUBLIC_ARCGIS_API_KEY` dans les variables d'environnement de
  Vercel. La valeur est intégrée au moment du build.
- Lancer `next build` pour valider : le SDK pèse environ 118 Mo dans
  `node_modules`.
- Retirer `labOnly` quand la carte et l'article seront approuvés, puis
  committer.
