# Animations du panneau — prompts

Les quatre animations du panneau (voir `CONCEPT.md`, « Mise en page
retenue »). Elles sont de la même série visuelle que les bandeaux des labs 04
et 07 : même style plat, même grain, même lumière. Il n'y a **aucun
personnage** : le territoire est le sujet.

## 1 · En-tête — « le territoire rural »

Inspiration : une photo de campagne québécoise en automne (église blanche à
clocher, érables rouges et jaunes, champs vallonnés, route sinueuse, maisons
blanches aux toits foncés, montagnes bleutées). **La photo ne se joint pas au
générateur** : c'est une photo de banque d'images, protégée. On la décrit
avec des mots, et on ne reproduit pas sa composition exacte.

### Étape 1 — l'image (Gemini, « Nano Banana »)

Joindre **une seule image**, comme référence de style uniquement :
`geodata/04-velo-quebec-levis/00-brut/ia/bandeau-velo-ete-image.png`.

> Create a new illustration in EXACTLY the same art style as the attached
> image — use the attached image ONLY as a style reference (flat vector
> editorial illustration, soft flat color fields, no black outlines, simple
> soft shading, a subtle paper-grain texture, the same warm peach-apricot sky
> gradient, the same muted palette). Do not copy its content: no cyclist, no
> city, no street, no street lamps.
>
> Scene: a wide panoramic view of a rural village in Québec in autumn,
> seen from a gentle hillside, landscape format 16:9, no people, no cars, no
> text.
> - Sky (top 30%): warm peach-apricot gradient like the reference, with a few
>   long soft flat clouds in pale cream and dusty pink.
> - Far background: a low range of rounded mountains in dusty lavender-blue,
>   in two layers, the farther one paler.
> - Middle ground, upper-left third: a small white wooden church with a
>   charcoal roof and a slender pointed steeple, among a few white
>   farmhouses with dark charcoal roofs, nestled in maple trees.
> - Maple trees and hills: rounded tree crowns in rust orange, mustard
>   yellow, deep red and a few olive greens, with dark green spruce
>   silhouettes; rolling fields in olive and soft sage green, separated by
>   thin hedgerows.
> - A narrow grey country road winds gently from the middle of the image
>   toward the right edge, with a few thin wooden utility poles along it.
> - Foreground (bottom 35%): a simple, calm autumn meadow in sage and olive
>   green that fills the frame down to the bottom edge — no fade, no blank
>   or cream band. Keep the lower-left quarter especially quiet, plain
>   meadow with no objects (text will be placed there).
> - Composition: all important elements (church, village, road, mountains)
>   sit in the upper 60% of the image. Balanced, peaceful, inviting. No sun
>   disc, no birds, no animals, no signs, no logo.

**Contrôles avant d'animer** :
- le style est bien celui du cycliste (aplats, grain, ciel pêche, pas de
  contour noir) ;
- la scène remplit tout le cadre jusqu'au bord inférieur, **sans bande
  crème** : le fondu vers le panneau est fait en CSS ;
- le quart inférieur gauche est calme (prairie simple), sans être vide ;
- aucun texte, aucun personnage.

### Étape 1 bis — variante avec la photo comme référence de scène

L'auteur a préféré joindre la photo d'inspiration (image 1, la scène) **et**
le cycliste (image 2, le style). Le prompt demande de **réinterpréter** la
photo et non de la décalquer, pour limiter le risque d'œuvre dérivée. Le
texte complet est dans la conversation du 2026-12-01 ; il reprend les
consignes de l'étape 1 (ciel pêche, montagnes lavande, église dans le tiers
gauche, route vers la droite, avant-plan crème #FBF7F1, quart inférieur
gauche vide).

**Résultat v1 (2026-12-01)** : le style est bon, mais l'image manque de vie,
et le tiers inférieur est une **bande crème presque vide**. Le prompt la
demandait, et c'était une erreur : le fondu se fait déjà en CSS, la bande
gaspille un tiers de l'image, et Gemini la recopie dans les scènes qui
prennent l'en-tête comme référence. Le PNG d'origine n'a pas été téléchargé ;
`00-brut/ia/entete-territoire-image-v1.png` est la première image de la
vidéo v1 (`entete-territoire-v1.mp4`, obsolète).

### Étape 1 ter-a — retirer la bande crème (2026-12-08)

Joindre l'image v1 (de préférence le PNG d'origine, téléchargé depuis
l'historique Gemini ; sinon `entete-territoire-image-v1.png`) :

> Edit this illustration. Keep everything that is already there exactly as
> it is — the peach sky and clouds, the lavender mountains, the church, the
> houses, the maple and spruce trees, the winding road, the utility poles,
> the fields, the colors, the flat vector style and the paper grain. Do not
> move or redraw any existing element.
>
> Change only the bottom of the image: remove the pale cream, almost blank
> area that covers the lower third, and continue the landscape down to the
> bottom edge. The foreground becomes a gently rolling autumn meadow in soft
> sage and olive green, slightly darker and warmer toward the bottom edge,
> with a few subtle tufts of tall golden grass and a scattering of tiny rust
> and mustard fallen leaves. Keep the lower-left quarter simple and quiet —
> plain meadow with no objects — because text will be placed over it.
>
> The whole frame must be filled edge to edge with the scene, with no blank,
> faded or cream band anywhere, especially at the bottom.

**Contrôle** : plus aucune zone crème ; le reste de l'image n'a pas bougé.

### Étape 1 ter-b — édition « un peu plus de vie, sans exagérer »

Joindre l'image obtenue à l'étape 1 ter-a :

> Edit this illustration. Keep EVERYTHING that is already there exactly as
> it is — the peach sky and clouds, the lavender mountains, the church, the
> houses, the maple trees, the winding road, the fields, the colors, the
> flat vector style and the quiet meadow foreground. Do not move or redraw
> any existing element, and do not add any cream or faded band.
>
> Add only these small, quiet details of rural life, in the same flat style
> and palette, small in scale, all within the middle band of the image (not
> in the bottom 35%, and nothing in the lower-left quarter):
> 1. A red barn with a white-trimmed gambrel roof and a pale grey silo, on
>    the right side, near the road, partly behind trees.
> 2. A few round hay bales scattered on the light green field on the right.
> 3. Thin dark wires connecting the existing utility poles along the road.
> 4. Faint parallel furrow lines on one or two fields, like ploughed or
>    harvested rows, in a slightly darker tone of the field color.
> 5. A small herd of four or five tiny grazing cows (black and white) on a
>    distant hillside, very small.
> 6. A narrow stream with a small wooden bridge where the road meets the
>    fields, the water in a soft pale blue.
> 7. A thin wisp of pale smoke rising from the chimneys of two houses.
> 8. A few white birch trunks among the maple trees near the church, and a
>    stack of firewood beside one farmhouse.
>
> Keep it calm and uncluttered: the details must read as gentle texture,
> not as new focal points. The church remains the main focal point. No
> people, no cars, no text.

Si c'est trop chargé, retirer d'abord les vaches et le ruisseau.

### Étape 2 — l'animation (Veo)

Joindre l'image validée (1 ter-b, ou 1 ter-a si les détails sont refusés).
**Après l'étape 1 ter-b, utiliser la version 2 ci-dessous**, qui anime aussi
les nouveaux détails ; après 1 ter-a seule, la version 1.

> Animate this flat illustration as a calm, seamless 10-second loop. Fixed
> camera: no zoom, no pan, no tilt, no cut. Keep the exact flat vector style,
> colors and grain; do not add or remove any element.
> Only these subtle ambient motions:
> - the clouds drift very slowly from left to right;
> - the maple tree crowns sway very gently in a light breeze;
> - a few small red and orange maple leaves float slowly down near the
>   trees, then disappear;
> - thin wisps of pale smoke rise slowly from the two chimneys;
> - the water of the stream shimmers very softly;
> - the tiny cows barely move, one lowers its head to graze;
> - once during the loop, a small V-shaped flock of Canada geese crosses the
>   sky slowly from right to left, entering and leaving the frame.
> The church, houses, barn, silo, road, poles, fields and mountains stay
> perfectly still. No people, no cars, no text. Slow, quiet and
> professional, like a living postcard.

Version 1, pour l'image sans édition :

> Animate this flat illustration as a calm, seamless 10-second loop. Fixed
> camera: no zoom, no pan, no tilt, no cut. Keep the exact flat vector style,
> colors and grain of the image; do not add or remove any element.
> Only these subtle ambient motions:
> - the clouds drift very slowly from left to right;
> - the maple tree crowns sway very gently in a light breeze;
> - a few small red and orange maple leaves detach and float slowly down in
>   the foreground, then disappear;
> - a thin wisp of pale smoke rises slowly from the chimney of one
>   farmhouse;
> - once during the loop, a small V-shaped flock of Canada geese crosses the
>   sky slowly from right to left, entering and leaving the frame.
> The church, houses, road, fields and mountains stay perfectly still.
> No people, no cars, no text. The motion must feel slow, quiet and
> professional, like a living postcard.

**Contrôles** :
- caméra parfaitement fixe ;
- rien qui scintille, ni les feuilles ni les poteaux ;
- les outardes entrent et sortent bien du cadre, pour que la boucle ne
  coupe pas un vol en deux ;
- le style ne dérive pas : pas de 3D, pas de photoréalisme.

### Une fois générée

Déposer dans `geodata/08-mrc-quebec/00-brut/ia/` :
`entete-territoire-image.png` et `entete-territoire.mp4`.

Je m'occupe ensuite de :
- la boucle sans couture ;
- le recadrage pour le bandeau de 480 × 260, en gardant la bande haute :
  export 960 × 520 pour les écrans à haute densité ;
- la compression en WebM + MP4 + image fixe WebP, environ 600 Ko visés ;
- le fondu vers le fond du panneau, fait en CSS (masque) et non dans la
  vidéo.

## 2 · 3 · 4 — Santé, Logement, Emploi

Ce qui vaut pour les trois scènes :
- **Référence de style** : joindre l'image de l'en-tête validée
  (`00-brut/ia/entete-territoire-image*.png`). Les quatre scènes sont ainsi du
  même lieu et de la même série.
- **Format 16:9** : la scène est recadrée en **carré central** sur écran
  large, et en bande large sur téléphone. Le sujet va **au centre** ; les
  bords restent simples, puisque le fondu tombe dessus.
- **Couleur et moment du jour par thème** : santé au crépuscule en terre
  cuite, logement le soir en bleu ardoise, emploi le matin en olive.
- Aucune personne visible, aucun texte.
- **Pas de bande crème en bas.** L'image de l'en-tête se fond en crème dans
  sa partie basse, et Gemini le recopie. Les scènes, elles, doivent remplir
  tout le cadre, d'un bord à l'autre : leur fondu est fait en CSS. Ajouter à
  la fin de chaque prompt d'image :

  > Important: unlike the reference image, do NOT fade the bottom of the
  > image to cream. Fill the whole frame edge to edge with the scene, down to
  > the bottom edge, with no blank or faded band anywhere.

  Pour corriger une image déjà générée (en joignant cette image) :

  > Edit this illustration. Keep everything exactly as it is, but remove the
  > pale cream fade at the bottom: extend the scene down to the bottom edge
  > instead, continuing the existing ground naturally (grass, roadside,
  > sidewalk or parking lot, in the same colors and flat style). The whole
  > frame must be filled edge to edge with the scene, with no blank or faded
  > band anywhere.

Choix de l'auteur (2026-12-01) : **S3** (panneau routier « H ») et **E2**
(petit parc industriel). Écartés : la carte illustrée à trajet pointillé
(S1), l'ambulance de nuit (S2), le village à 8 h du matin (E1), les objets du
travail (E3), et une première version (hôpital lointain, scierie) jugée sans
lien avec les indicateurs.

### 2 · Santé — « L, l'ambulance qui arrive » (retenu le 2026-12-08)

Choisi sur le tableau `tablero-sante.html` après l'abandon de S3. Image fixe,
animée en CSS (respiration), sans Veo. Joindre `entete-territoire-image.png` :

> Use the attached illustration ONLY as a style and world reference: same
> flat vector editorial style, same paper grain, no black outlines, same
> muted autumn palette, same Québec landscape. Do not copy its composition.
>
> Create a new 16:9 illustration, no people, no words, no numbers, no logo,
> no cross symbol: an ambulance on its way to the regional hospital, on a
> calm late afternoon in autumn.
> - Middle ground, left of center: a white ambulance (generic boxy
>   ambulance, plain white body with a single warm terracotta stripe, a
>   small light bar on the roof, unlit) driving along a two-lane road, seen
>   in three-quarter view, heading toward the distance.
> - The road winds from the ambulance toward the center of the image.
> - In the distance, at the center, on a gentle hill at the edge of a small
>   town: the hospital, a simple modern low building in white and warm
>   grey with many small windows softly lit in warm yellow. It is clearly
>   visible and reachable: the destination.
> - Around: rolling fields, maple trees in rust, mustard and deep red,
>   dark spruce.
> - Light and palette: warm golden late-afternoon light, sky in terracotta,
>   apricot and dusty rose, long soft shadows. Reassuring, not dramatic.
> - Composition: the ambulance and the hospital are the two clear subjects,
>   both in the left two thirds of the image; the right third stays calm
>   and simple (fields, sky). The bottom fifth is plain road shoulder and
>   grass, with no important detail.
>
> Important: do NOT fade the bottom of the image to cream. Fill the whole
> frame edge to edge with the scene, down to the bottom edge, with no blank
> or faded band anywhere.

### 2 · Santé — « S3, le panneau H » (abandonné)

Image (Gemini), en joignant l'image de l'en-tête :

> Use the attached illustration ONLY as a style and world reference: same
> flat vector editorial style, same paper grain, no black outlines, same
> muted autumn palette, same rural Québec landscape. Do not copy its
> composition.
>
> Create a new 16:9 illustration, no visible people, no words, no numbers,
> no logo: a standard blue rectangular hospital road sign with a large white
> "H" pictogram and a white arrow pointing along the road, mounted on a
> simple post, standing in the CENTER of the image at a bend of an empty
> two-lane rural road. Beyond the sign, the road keeps winding far away
> through autumn hills — maple trees in rust, mustard and deep red, dark
> spruce, a few utility poles with thin wires — and disappears over a
> distant crest, so the hospital is NOT visible: it is far away.
> Light and palette: dusk, sky in warm terracotta, apricot and dusty rose,
> long soft shadows.
> Composition: the sign is the clear main subject, in the central area,
> large enough to be read at small size; the outer edges of the frame (left,
> right, bottom) stay simple and calm — soft hills, sky, plain roadside
> grass.

Animation (Veo) :

> Animate this flat illustration as a calm, seamless 10-second loop. Fixed
> camera: no zoom, no pan, no cut. Keep the exact style, colors and grain;
> do not add or remove any element.
> Only subtle ambient motions: the clouds drift very slowly; a few red and
> orange leaves fall near the trees; the tiny headlights of a single distant
> car travel slowly along the far section of the road and disappear over the
> crest. The road sign stays perfectly still and sharp. No visible people,
> no text. Quiet and professional.

### 3 · Logement — « dónde vivir »

Image (Gemini), en joignant l'image de l'en-tête :

> Use the attached illustration ONLY as a style and world reference: same
> flat vector editorial style, same paper grain, no black outlines, same
> muted palette, same rural Québec village. Do not copy its composition.
>
> Create a new 16:9 illustration, no people, no text, no logo: the main
> street of a small Québec village at early evening in autumn. A short row of
> traditional wooden houses in soft varied colors (cream, sage, muted red,
> slate blue), with steep roofs, dormer windows, front porches (galeries) and
> one exterior staircase. Between two houses, a new house under
> construction: a light wooden frame with a few roof trusses. In front of
> one house, a small blank wooden sign on a post showing only a simple key
> pictogram. Maple trees in rust and mustard, fallen leaves on the sidewalk,
> the white church steeple far in the background.
> Light and palette: evening, sky in slate blue fading to pale lavender near
> the horizon; some windows warmly lit in soft yellow, others still dark.
> Composition: the row of houses and the house under construction form the
> main subject, in the CENTRAL area; the outer edges of the frame (left,
> right, bottom) stay simple and calm — sky, a plain sidewalk, a soft lawn.

Animation (Veo) :

> Animate this flat illustration as a calm, seamless 10-second loop. Fixed
> camera: no zoom, no pan, no cut. Keep the exact style, colors and grain; do
> not add or remove any element.
> Only subtle ambient motions: one by one, two or three dark windows light up
> softly in warm yellow, then the loop returns gently to the start; the small
> key sign sways very slightly; thin smoke rises from one chimney; a few
> leaves drift across the sidewalk; the clouds drift very slowly. The houses
> and the construction frame stay perfectly still. No people, no text. Quiet
> and professional.

### 4 · Emploi — « E2, le parc industriel »

Image (Gemini), en joignant l'image de l'en-tête :

> Use the attached illustration ONLY as a style and world reference: same
> flat vector editorial style, same paper grain, no black outlines, same
> muted autumn palette, same rural Québec landscape. Do not copy its
> composition.
>
> Create a new 16:9 illustration, no visible people, no words, no numbers,
> no logo: a small industrial park on the edge of a rural Québec town, on a
> working morning in autumn. Two or three simple modern industrial buildings
> with metal cladding in muted colors (warm grey, sage, rust), large loading
> doors open with warm light inside, one semi-trailer truck backed up to a
> loading dock, a few stacks of wooden pallets, and a parking lot FULL of
> small cars — the place is busy. Around it, autumn maple trees in rust and
> mustard and dark spruce; beyond, rolling fields and the white church
> steeple of the village in the distance.
> Light and palette: morning, sky in soft olive-gold and pale cream, gentle
> light, a light morning haze.
> Composition: the buildings, the loading dock and the full parking lot form
> the main subject, in the CENTRAL area; the outer edges of the frame (left,
> right, bottom) stay simple and calm — sky, a plain lawn, the edge of the
> parking lot.

Animation (Veo) :

> Animate this flat illustration as a calm, seamless 10-second loop. Fixed
> camera: no zoom, no pan, no cut. Keep the exact style, colors and grain;
> do not add or remove any element.
> Only subtle ambient motions: pale steam rises slowly from a roof vent; a
> small forklift moves slowly in and out of an open loading door carrying a
> pallet (its driver not detailed); the warm light inside the doors stays
> steady; the morning haze drifts gently; a small flock of birds crosses the
> sky once, entering and leaving the frame. The buildings, truck and parked
> cars stay perfectly still. No visible people, no text. Quiet and
> professional.

### Une fois générées

Déposer dans `geodata/08-mrc-quebec/00-brut/ia/` :
`scene-{sante,logement,emploi}-image.png` et `scene-{sante,logement,emploi}.mp4`.
