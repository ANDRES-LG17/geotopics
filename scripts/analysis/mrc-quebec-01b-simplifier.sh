#!/usr/bin/env bash
# Le Québec des MRC — étape 1b : simplifier les géométries pour le web.
#
#   bash scripts/analysis/mrc-quebec-01b-simplifier.sh
#
# Entrées : 10-travail/01-mrc-104.gpkg et 01-munic.gpkg (étape 1).
# Sorties :
#   10-travail/01b-mrc-simplifie.geojson   les 104 MRC, vue d'ensemble
#   10-travail/01b-contour.geojson         le contour de la province (fusion)
#   10-travail/01b-munic/<mrc>.geojson     les municipalités, un fichier par MRC
#
# mapshaper simplifie en gardant la topologie : les frontières communes entre
# voisines restent identiques, il n'y a ni trou ni chevauchement. Les valeurs
# des indicateurs s'ajoutent à l'étape suivante ; la copie dans 30-export/ se
# fait à l'export final.
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
T="$RAIZ/geodata/08-mrc-quebec/10-travail"
OGR="/c/Program Files/QGIS 3.44.14/bin/ogr2ogr.exe"
MS="npx -y mapshaper@0.6"

"$OGR" -f GeoJSON -overwrite "$T/01-mrc-104.geojson" "$T/01-mrc-104.gpkg" mrc
"$OGR" -f GeoJSON -overwrite "$T/01-munic.geojson" "$T/01-munic.gpkg" munic

# Vue d'ensemble : forte simplification (tout le Québec tient en ~1 Mo).
$MS "$T/01-mrc-104.geojson" \
  -simplify weighted 1.2% keep-shapes \
  -clean \
  -o "$T/01b-mrc-simplifie.geojson" precision=0.0001 format=geojson

# Contour extérieur de la province : la fusion des 104 MRC simplifiées. Même
# géométrie que leurs bords, donc le trait tombe exactement dessus.
$MS "$T/01b-mrc-simplifie.geojson" -dissolve   -o "$T/01b-contour.geojson" precision=0.0001 format=geojson

# Municipalités : simplification plus légère (on les voit de près), puis un
# fichier par MRC, chargé à la demande au clic.
mkdir -p "$T/01b-munic"
$MS "$T/01-munic.geojson" \
  -simplify weighted 6% keep-shapes \
  -clean \
  -split mrc \
  -o "$T/01b-munic/" precision=0.0001 format=geojson

rm "$T/01-mrc-104.geojson" "$T/01-munic.geojson"
ls -l "$T/01b-mrc-simplifie.geojson"
du -sh "$T/01b-munic"
ls "$T/01b-munic" | wc -l
