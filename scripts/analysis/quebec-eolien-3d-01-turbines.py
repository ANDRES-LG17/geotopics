"""
Le Québec éolien en 3D — étape 1 : les éoliennes du Québec, prêtes pour ArcGIS Pro.

    "C:\\Program Files\\QGIS 3.44.14\\bin\\python-qgis-ltr.bat" scripts/analysis/quebec-eolien-3d-01-turbines.py

Lit la Base de données canadienne des éoliennes (RNCan, xlsx) et les MRC du
lab 08 (`public/data/mrc-quebec-v1.geojson`). Écrit
`geodata/10-eolien/30-export/quebec-eolien-3d-v1.gpkg`, avec quatre couches :

- `eoliennes` — une entité ponctuelle par éolienne : parc, année, date de mise
  en service (pour le temps dans ArcGIS), puissance, moyeu, rotor, hauteur
  totale, fabricant, modèle, MRC et région ;
- `parcs` — un point par parc, au centre de ses éoliennes, avec ses totaux ;
- `mrc` — les 104 MRC et TE, avec la puissance et le nombre d'éoliennes en
  2022 ;
- `mrc_annee` — une table, sans géométrie : la puissance cumulée par MRC et
  par année, de 1998 à 2022.

**Décisions** (voir geodata/10-eolien/CONCEPT.md) :

- seul le Québec est retenu. Les données s'arrêtent à la dernière mise en
  service connue de RNCan (2022), et les parcs postérieurs ne sont pas saisis ;
- une année double comme « 2013/2014 » garde la dernière. `annee_source`
  conserve le texte d'origine ;
- la date de mise en service est le 1er janvier de l'année, car RNCan ne donne
  que l'année ;
- hauteur totale = moyeu + rotor / 2 ;
- De l'Érable (50 éoliennes) n'a pas de hauteur de moyeu dans RNCan : 85 m,
  d'après le décret 159-2011 (40 éoliennes à 85 m, 10 à 98 m, non localisées).
  `moyeu_source` le signale ;
- une éolienne hors de toute MRC (trait de côte simplifié) est rattachée à la
  MRC la plus proche, et `mrc_jointure` vaut alors « plus proche ».
"""

import os
import re
from datetime import date

import geopandas as gpd
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PROJET = os.path.join(RAIZ, "geodata", "10-eolien")
BRUT = os.path.join(PROJET, "00-brut", "rncan", "Wind_Turbine_Database_fr.xlsx")
MRC = os.path.join(RAIZ, "public", "data", "mrc-quebec-v1.geojson")
SORTIE = os.path.join(PROJET, "30-export", "quebec-eolien-3d-v1.gpkg")

COLONNES = {
    "Province_Territoire": "province",
    "Nom du projet": "parc",
    "Identifiant d'éolienne": "id_eolienne",
    "Numéro d'éolienne": "no_eolienne",
    "Capacité nominale de l'éolienne (kW)": "puissance_kw",
    "Diamètre du rotor (m)": "rotor_m",
    "Hauteur du moyeu (m)": "moyeu_m",
    "Fabricant": "fabricant",
    "Modèle": "modele",
    "Mise en service": "annee_source",
    "Latitude": "lat",
    "Longitude": "lon",
}


def derniere_annee(valeur):
    annees = re.findall(r"\d{4}", str(valeur))
    return int(annees[-1]) if annees else None


def main():
    brut = pd.read_excel(BRUT)
    df = brut[list(COLONNES)].rename(columns=COLONNES)
    df = df[df["province"].astype(str).str.startswith("Qu")].drop(columns="province").copy()

    df["annee_source"] = df["annee_source"].astype(str)
    df["annee"] = df["annee_source"].map(derniere_annee).astype("Int64")
    df["date_mes"] = df["annee"].map(lambda a: date(int(a), 1, 1) if pd.notna(a) else None)
    df["date_mes"] = pd.to_datetime(df["date_mes"])
    for c in ("puissance_kw", "rotor_m", "moyeu_m"):
        df[c] = pd.to_numeric(df[c], errors="coerce")
    # De l'Érable : moyeu absent de RNCan. Le décret 159-2011 donne 85 m pour 40
    # des 50 éoliennes et 98 m pour 10, sans dire lesquelles : 85 m pour toutes.
    df["moyeu_source"] = "RNCan"
    trou = df["moyeu_m"].isna() & (df["parc"] == "De l'Érable")
    df.loc[trou, "moyeu_m"] = 85.0
    df.loc[trou, "moyeu_source"] = "décret 159-2011 (85 m pour 40 sur 50, 98 m pour 10)"
    df["hauteur_totale_m"] = df["moyeu_m"] + df["rotor_m"] / 2

    eol = gpd.GeoDataFrame(df, geometry=gpd.points_from_xy(df["lon"], df["lat"]), crs="EPSG:4326")

    # --- jointure aux MRC (point dans polygone, sinon la plus proche)
    mrc = gpd.read_file(MRC)[["code", "nom", "region", "geometry"]]
    dans = gpd.sjoin(eol, mrc, how="left", predicate="within").drop(columns="index_right")
    dans = dans[~dans.index.duplicated()]
    hors = dans["code"].isna()
    dans["mrc_jointure"] = "dans"
    if hors.any():
        proj = "EPSG:32198"  # Québec Lambert : distances en mètres
        proche = gpd.sjoin_nearest(
            eol[hors].to_crs(proj), mrc.to_crs(proj), how="left"
        ).drop(columns="index_right")
        proche = proche[~proche.index.duplicated()]
        for c in ("code", "nom", "region"):
            dans.loc[hors, c] = proche[c]
        dans.loc[hors, "mrc_jointure"] = "plus proche"
    eol = dans.rename(columns={"code": "mrc_code", "nom": "mrc_nom"})

    # --- parcs
    g = eol.groupby("parc")
    parcs = pd.DataFrame({
        "n_eoliennes": g.size(),
        "puissance_mw": g["puissance_kw"].sum() / 1000,
        "annee_debut": g["annee"].min(),
        "annee_fin": g["annee"].max(),
        "hauteur_max_m": g["hauteur_totale_m"].max(),
        "fabricants": g["fabricant"].agg(lambda s: ", ".join(sorted(set(map(str, s))))),
        "modeles": g["modele"].agg(lambda s: ", ".join(sorted(set(map(str, s))))),
        "mrc_nom": g["mrc_nom"].agg(lambda s: s.mode().iat[0]),
        "region": g["region"].agg(lambda s: s.mode().iat[0]),
        "lon": g["lon"].mean(),
        "lat": g["lat"].mean(),
    }).reset_index()
    parcs = gpd.GeoDataFrame(parcs, geometry=gpd.points_from_xy(parcs["lon"], parcs["lat"]), crs="EPSG:4326")

    # --- MRC : total 2022 et cumul par année
    tot = eol.groupby("mrc_code").agg(n_eoliennes=("parc", "size"), puissance_mw=("puissance_kw", "sum"))
    tot["puissance_mw"] /= 1000
    mrc_out = mrc.merge(tot, left_on="code", right_index=True, how="left").fillna({"n_eoliennes": 0, "puissance_mw": 0})

    annees = range(1998, int(eol["annee"].max()) + 1)
    par_annee = eol.groupby(["mrc_code", "annee"])["puissance_kw"].sum().unstack(fill_value=0)
    par_annee = par_annee.reindex(columns=annees, fill_value=0).cumsum(axis=1) / 1000
    mrc_annee = par_annee.stack().rename("puissance_mw_cumul").reset_index()
    mrc_annee = mrc_annee[mrc_annee["puissance_mw_cumul"] > 0]

    # --- écriture
    if os.path.exists(SORTIE):
        os.remove(SORTIE)
    colonnes = ["parc", "id_eolienne", "no_eolienne", "annee", "annee_source", "date_mes",
                "puissance_kw", "moyeu_m", "moyeu_source", "rotor_m", "hauteur_totale_m", "fabricant", "modele",
                "mrc_code", "mrc_nom", "region", "mrc_jointure", "lon", "lat", "geometry"]
    eol[colonnes].to_file(SORTIE, layer="eoliennes", driver="GPKG")
    parcs.to_file(SORTIE, layer="parcs", driver="GPKG")
    mrc_out.to_file(SORTIE, layer="mrc", driver="GPKG")
    gpd.GeoDataFrame(mrc_annee).to_file(SORTIE, layer="mrc_annee", driver="GPKG")

    # --- contrôles
    print(f"Éoliennes au Québec : {len(eol)} (lignes RNCan Québec : {len(df)})")
    print(f"Parcs : {len(parcs)} · puissance totale : {eol['puissance_kw'].sum() / 1000:.1f} MW")
    print(f"Années : {eol['annee'].min()}–{eol['annee'].max()} · années doubles : "
          f"{(eol['annee_source'].str.contains('/')).sum()}")
    manque = {c: int(eol[c].isna().sum()) for c in ("annee", "puissance_kw", "moyeu_m", "rotor_m", "mrc_code")}
    print(f"Valeurs manquantes : {manque}")
    for _, r in eol[eol["mrc_jointure"] == "plus proche"].iterrows():
        print(f"Hors MRC, rattachée à la plus proche : {r['parc']} {r['id_eolienne']} → {r['mrc_nom']}")
    print(f"Hauteur totale : {eol['hauteur_totale_m'].min():.0f}–{eol['hauteur_totale_m'].max():.0f} m")
    print(f"Écrit : {SORTIE}")


if __name__ == "__main__":
    main()
