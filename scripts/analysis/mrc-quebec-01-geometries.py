"""
Le Québec des MRC — étape 1 : les géométries.

    "C:\\Program Files\\QGIS 3.44.14\\bin\\python-qgis-ltr.bat" scripts/analysis/mrc-quebec-01-geometries.py

Lit le SDA (MRNF) directement dans le zip de `00-brut/`, sans le décompresser,
et écrit dans `10-travail/` :

- `01-mrc-104.gpkg` — les 104 MRC géographiques (87 MRC + 17 TE). Le SDA en
  compte 106 : Minganie (981) et Le Golfe-du-Saint-Laurent (982) y sont
  chacune en deux morceaux, fusionnés ici sur `MRS_CO_MRC` ;
- `01-munic.gpkg` — les municipalités, territoires autochtones et TNO, avec
  le code de leur MRC géographique (`MUS_CO_MRC`, jamais les deux premiers
  chiffres du code municipal : voir DECOUPAGE-ADMINISTRATIF.md).

Les géométries restent à pleine résolution, en EPSG:4326, sans Z. La
simplification (qui doit garder les frontières communes) se fait ensuite avec
mapshaper : voir `mrc-quebec-01b-simplifier.sh`.

Contour des MRC : l'union de leurs municipalités, **sans les 52 TNO
aquatiques** (statut `G` : golfe, estuaire, grands lacs). Le polygone `mrc_s`
du SDA, lui, va jusqu'au milieu du fleuve.

Surfaces : en projection conique équivalente d'Albers pour le Québec (celle
de l'ISQ), jamais en Lambert conforme. Les lacs et rivières intérieurs y
restent : la superficie terrestre vient à l'étape suivante.

Dépendances : geopandas, shapely, pyproj — fournies par le Python de QGIS.
"""

import os

import geopandas as gpd
from shapely import force_2d

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PROJET = os.path.join(RAIZ, "geodata", "08-mrc-quebec")
SDA = "/vsizip/" + os.path.join(PROJET, "00-brut", "mrnf", "SDA.gpkg.zip").replace("\\", "/") + "/SDA.gpkg"
TRAVAIL = os.path.join(PROJET, "10-travail")

#: Albers équivalente pour le Québec, NAD83 (paramètres de l'ISQ).
ALBERS_QC = "+proj=aea +lat_0=44 +lon_0=-68.5 +lat_1=60 +lat_2=46 +x_0=0 +y_0=0 +datum=NAD83 +units=m +no_defs"

#: Le SDA porte un nom provisoire pour 993 ; ses municipalités (villages cris
#: et terres de catégorie I) en font le territoire d'Eeyou Istchee.
NOMS_CORRIGES = {"993": "Eeyou Istchee"}

#: Territoires nordiques et autochtones : inclus dans la carte, marqués comme
#: tels (décision du 2026-12-09).
NORDIQUES = {"991", "992", "993"}


#: Le polygone SDA des Îles-de-la-Madeleine (01023) couvre 33 900 km² de golfe
#: pour 187 km² de terre : on le découpe sur le trait de côte d'OSM.
COTE_ILES = os.path.join(PROJET, "00-brut", "osm", "coastline-iles-madeleine.json")
MRC_A_DECOUPER = {"01"}


def terre_iles():
    """Terre des Îles-de-la-Madeleine, depuis le trait de côte d'OSM
    (`natural=coastline`, Overpass, 2026-12-09). OSM trace la côte la terre à
    gauche : un anneau anti-horaire est une île, un anneau horaire un plan
    d'eau intérieur."""
    import json

    from shapely.geometry import LineString, Polygon
    from shapely.ops import linemerge, unary_union

    ways = json.load(open(COTE_ILES, encoding="utf-8"))["elements"]
    lignes = linemerge([LineString([(p["lon"], p["lat"]) for p in w["geometry"]]) for w in ways])
    lignes = list(getattr(lignes, "geoms", [lignes]))
    terre, eau = [], []
    for l in lignes:
        if not l.is_closed or len(l.coords) < 4:
            continue
        poly = Polygon(l.coords)
        (terre if poly.exterior.is_ccw else eau).append(poly)
    return unary_union(terre).difference(unary_union(eau)) if eau else unary_union(terre)


def type_mrc(de_ind: str) -> str:
    """MRC (87, avec ou sans territoires autochtones) ou TE (17)."""
    return "TE" if "géographique" in de_ind else "MRC"


def main() -> None:
    mrc = gpd.read_file(SDA, layer="mrc_s")
    mrc["geometry"] = force_2d(mrc.geometry)
    assert len(mrc) == 106, len(mrc)

    mrc = mrc.dissolve(
        by="MRS_CO_MRC",
        aggfunc={"MRS_NM_MRC": "first", "MRS_DE_IND": "first", "MRS_CO_REG": "first", "MRS_NM_REG": "first", "MRS_CO_VER": "first"},
        as_index=False,
    )
    assert len(mrc) == 104, len(mrc)

    # Les municipalités d'abord : le contour des MRC se construit avec elles.
    mun = gpd.read_file(SDA, layer="munic_s")
    mun["geometry"] = force_2d(mun.geometry)
    m = gpd.GeoDataFrame(
        {
            "code": mun["MUS_CO_GEO"],
            "nom": mun["MUS_NM_MUN"],
            "statut": mun["MUS_CO_DES"],
            "mrc": mun["MUS_CO_MRC"],
        },
        geometry=mun.geometry,
        crs=mun.crs,
    )
    sans_mrc = m[~m["mrc"].isin(mrc["MRS_CO_MRC"])]
    # Les 52 « TNO aquatiques » (statut G) couvrent le golfe, l'estuaire et
    # quelques grands lacs (103 000 km²) : avec eux, les MRC des deux rives se
    # touchent au milieu du fleuve et le Saint-Laurent disparaît de la carte.
    aquatiques = m[m["statut"] == "G"]
    m = m[(m["statut"] != "G") & m["mrc"].isin(mrc["MRS_CO_MRC"])].copy()

    a_couper = m["mrc"].isin(MRC_A_DECOUPER)
    terre = gpd.GeoSeries([terre_iles()], crs=4326).to_crs(m.crs).iloc[0]
    avant = m.loc[a_couper].to_crs(ALBERS_QC).area.sum() / 1e6
    m.loc[a_couper, "geometry"] = m.loc[a_couper].geometry.intersection(terre)
    apres = m.loc[a_couper].to_crs(ALBERS_QC).area.sum() / 1e6
    print(f"Îles-de-la-Madeleine découpées sur la côte : {avant:,.0f} → {apres:,.0f} km²")

    contours = m.dissolve(by="mrc", as_index=False)[["mrc", "geometry"]]
    mrc = mrc.drop(columns="geometry").merge(contours, left_on="MRS_CO_MRC", right_on="mrc")
    assert len(mrc) == 104, len(mrc)

    out = gpd.GeoDataFrame(
        {
            "code": mrc["MRS_CO_MRC"],
            "nom": [NOMS_CORRIGES.get(c, n) for c, n in zip(mrc["MRS_CO_MRC"], mrc["MRS_NM_MRC"])],
            "type": mrc["MRS_DE_IND"].map(type_mrc),
            "nordique": mrc["MRS_CO_MRC"].isin(NORDIQUES),
            "region_code": mrc["MRS_CO_REG"],
            "region": mrc["MRS_NM_REG"],
            "version_sda": mrc["MRS_CO_VER"],
        },
        geometry=mrc["geometry"],
        crs=m.crs,
    )
    out["superficie_km2"] = (out.to_crs(ALBERS_QC).area / 1e6).round(1)
    out = out.to_crs(4326).sort_values("code").reset_index(drop=True)
    out.to_file(os.path.join(TRAVAIL, "01-mrc-104.gpkg"), layer="mrc", driver="GPKG")

    m = m.to_crs(4326).sort_values(["mrc", "code"]).reset_index(drop=True)
    m.to_file(os.path.join(TRAVAIL, "01-munic.gpkg"), layer="munic", driver="GPKG")

    print(f"MRC : {len(out)}  ({(out['type'] == 'MRC').sum()} MRC + {(out['type'] == 'TE').sum()} TE, {out.nordique.sum()} nordiques)")
    print(f"Municipalités : {len(m)} rattachées ({len(aquatiques)} TNO aquatiques retirés), {len(sans_mrc)} sans MRC géographique")
    if len(sans_mrc):
        print(sans_mrc[["code", "nom", "statut", "mrc"]].to_string())
    print(f"Superficie, eaux du golfe et de l'estuaire retirées (Albers) : {out.superficie_km2.sum():,.0f} km²")
    print(out.nlargest(3, "superficie_km2")[["code", "nom", "superficie_km2"]].to_string())


if __name__ == "__main__":
    main()
