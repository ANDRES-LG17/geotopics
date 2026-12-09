"""
Le Québec des MRC — étape 2 : les indicateurs par MRC.

    "C:\\Program Files\\QGIS 3.44.14\\bin\\python-qgis-ltr.bat" scripts/analysis/mrc-quebec-02-indicateurs.py

Tout se fait par **subdivision de recensement (= municipalité)**, puis se somme
par MRC géographique. Les taux sont recalculés à partir des effectifs, jamais
en faisant la moyenne de taux municipaux.

Jointure municipalité → MRC : par le SDA (`01-munic.gpkg`, champ `mrc`). Le
code d'une subdivision de recensement du Québec est « 24 » + le code
géographique à 5 chiffres du SDA (ex. 2401023 → 01023).

Écrit `10-travail/02-indicateurs-mrc.csv` (une ligne par MRC) et
`10-travail/02-diagnostic.txt` (ce qui n'a pas trouvé sa MRC).

Indicateurs (voir CONCEPT.md, « Indicateurs retenus (v1) ») :

- carte d'identité : population 2026 (décret), superficie terrestre (MAMH),
  densité, part en zone agricole (CPTAQ), population par âge (recensement
  2021), population 2016 et 2021 ;
- logement : % des ménages consacrant 30 % ou plus de leur revenu au
  logement (profil 2021) — défavorable si élevé ;
- emploi : taux d'emploi des 25 à 64 ans (tableau 98-10-0485-01) —
  défavorable si bas ;
- santé : à l'étape 3 (temps de route vers l'urgence).

Rangs sur 104 : rang 1 = le plus favorable. Tiers : 1–35 « le plus
favorable », 36–69 « du milieu », 70–104 « le moins favorable ».

« MRC semblables » : chaque MRC reçoit le groupe d'influence urbaine où vit
la plus grande part de sa population (classification des secteurs
statistiques de StatCan, par subdivision) : RMR ou AR ; ZIM forte ; ZIM
modérée ; ZIM faible ou nulle. La valeur des « semblables » est le taux
recalculé sur l'ensemble des MRC du groupe.
"""

import csv
import io
import os
import zipfile
from collections import defaultdict

import geopandas as gpd
import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PROJET = os.path.join(RAIZ, "geodata", "08-mrc-quebec")
BRUT = os.path.join(PROJET, "00-brut")
TRAVAIL = os.path.join(PROJET, "10-travail")
ALBERS_QC = "+proj=aea +lat_0=44 +lon_0=-68.5 +lat_1=60 +lat_2=46 +x_0=0 +y_0=0 +datum=NAD83 +units=m +no_defs"

PROFIL = os.path.join(BRUT, "statcan", "98-401-X2021020_fra_CSV.zip")
PROFIL_CSV = "98-401-X2021020_Francais_CSV_data.csv"
ACTIVITE = os.path.join(BRUT, "statcan", "98100485-fra.zip")
ATTRIBUTS = os.path.join(BRUT, "statcan", "2021_92-151_X.zip")

#: Caractéristiques du profil 2021 (ID_CARACTÉRISTIQUE → nom de colonne).
CARACT = {
    1: "pop2021",
    2: "pop2016",
    9: "age_0_14",
    14: "age_15_19",
    13: "age_15_64",
    24: "age_65_plus",
    1465: "men_total",  # ménages, revenu > 0, non agricoles, hors réserve (25 %)
    1467: "men_30plus",  # dont 30 % ou plus du revenu va au logement
}

#: Classification des secteurs statistiques (SACTYPE) → groupe « semblables ».
GROUPE_SAC = {
    "1": "RMR ou AR",
    "2": "RMR ou AR",
    "3": "RMR ou AR",
    "4": "ZIM forte",
    "5": "ZIM modérée",
    "6": "ZIM faible ou nulle",
    "7": "ZIM faible ou nulle",
    "8": "ZIM faible ou nulle",  # territoires hors ZIM
}


def nombre(texte: str):
    """Valeur du recensement, ou None si supprimée (x, .., F…)."""
    try:
        return float(texte)
    except (TypeError, ValueError):
        return None


def lire_profil() -> pd.DataFrame:
    """Une ligne par subdivision, une colonne par caractéristique retenue."""
    lignes = defaultdict(dict)
    with zipfile.ZipFile(PROFIL) as z, z.open(PROFIL_CSV) as f:
        lecteur = csv.reader(io.TextIOWrapper(f, encoding="latin-1"))
        entete = next(lecteur)
        i_niv, i_code, i_id, i_val = 3, 2, 8, 11
        assert entete[i_val].startswith("C1_CHIFFRE_TOTAL"), entete[i_val]
        for r in lecteur:
            if r[i_niv] != "Subdivision de recensement":
                continue
            cid = int(r[i_id])
            if cid in CARACT:
                lignes[r[i_code]][CARACT[cid]] = nombre(r[i_val])
    df = pd.DataFrame.from_dict(lignes, orient="index")
    df.index.name = "sdr"
    return df


def lire_activite() -> pd.DataFrame:
    """Personnes occupées et population des 25 à 64 ans, par subdivision."""
    occ, tot = {}, {}
    with zipfile.ZipFile(ACTIVITE) as z, z.open("98100485.csv") as f:
        lecteur = csv.reader(io.TextIOWrapper(f, encoding="utf-8-sig"), delimiter=";")
        next(lecteur)
        for r in lecteur:
            if len(r) < 7 or not r[2].startswith("2021A000524") or r[4] != "25 à 64 ans":
                continue
            sdr = r[2][-7:]
            if r[3] == "Personnes occupées":
                occ[sdr] = nombre(r[6])
            elif r[3].startswith("Total - Situation"):
                tot[sdr] = nombre(r[6])
    return pd.DataFrame({"occ_25_64": pd.Series(occ), "pop_25_64": pd.Series(tot)}).rename_axis("sdr")


def lire_attributs():
    """Type de secteur statistique de chaque subdivision du Québec, et les aires
    de diffusion (point représentatif + population, somme de leurs îlots)."""
    sac, ad = {}, {}
    with zipfile.ZipFile(ATTRIBUTS) as z, z.open("2021_92-151_X.csv") as f:
        lecteur = csv.DictReader(io.TextIOWrapper(f, encoding="latin-1"))
        for r in lecteur:
            if r["PRUID_PRIDU"] != "24":
                continue
            sdr = r["CSDUID_SDRIDU"][-7:]
            sac[sdr] = r["SACTYPE_CSSGENRE"]
            a = ad.setdefault(r["DAUID_ADIDU"], [sdr, float(r["DARPLAT_ADLAT"]), float(r["DARPLONG_ADLONG"]), 0.0])
            a[3] += float(r["DBPOP2021_IDPOP2021"] or 0)
    ad = pd.DataFrame.from_dict(ad, orient="index", columns=["sdr", "lat", "lon", "pop2021"]).rename_axis("ad")
    return pd.Series(sac, name="sactype").rename_axis("sdr"), ad


def rattacher_orphelins(orphelins, ad, munic):
    """Subdivisions de 2021 disparues depuis (fusions, nouveaux codes) : on
    place leurs aires de diffusion dans les municipalités actuelles du SDA, et
    la subdivision va à la MRC où vit la plus grande part de sa population."""
    pts = ad[ad["sdr"].isin(orphelins)]
    pts = gpd.GeoDataFrame(pts, geometry=gpd.points_from_xy(pts["lon"], pts["lat"]), crs=4326)
    j = gpd.sjoin(pts, munic[["mrc", "geometry"]], how="left", predicate="within")
    poids = j.groupby(["sdr", "mrc"])["pop2021"].sum()
    return poids.groupby(level=0).idxmax().map(lambda t: t[1])


def lire_mamh() -> pd.DataFrame:
    """Population décrétée 2026 et superficie terrestre, par code géographique."""
    df = pd.read_csv(os.path.join(BRUT, "mamh", "MUN.csv"), encoding="utf-8-sig", dtype=str)
    return pd.DataFrame(
        {
            "pop2026": pd.to_numeric(df["mpopul"], errors="coerce"),
            "sup_terre_km2": pd.to_numeric(df["msupft"], errors="coerce"),
        }
    ).set_index(df["mcode"].str.zfill(5))


def part_agricole(mrc: gpd.GeoDataFrame) -> pd.Series:
    """km² de zone agricole (CPTAQ) dans chaque MRC, mesurés en Albers."""
    za = gpd.read_file("/vsizip/" + os.path.join(BRUT, "cptaq", "ZA_transposee.zip").replace("\\", "/") + "/zone_agricole_s.shp")
    # La couche couvre tout le territoire municipalisé, en deux classes.
    za = za[za["zonage"] == "Zone agricole"].to_crs(ALBERS_QC)
    za["geometry"] = za.buffer(0)
    inter = gpd.overlay(za[["geometry"]], mrc.to_crs(ALBERS_QC)[["code", "geometry"]], how="intersection", keep_geom_type=True)
    return (inter.area / 1e6).groupby(inter["code"]).sum()


def rangs(valeurs: pd.Series, eleve_est_favorable: bool) -> pd.DataFrame:
    r = valeurs.rank(ascending=not eleve_est_favorable, method="min")
    tiers = pd.cut(r, bins=[0, 35, 69, 104], labels=["le plus favorable", "du milieu", "le moins favorable"])
    return pd.DataFrame({"rang": r.astype("Int64"), "tiers": tiers})


def main() -> None:
    mrc = gpd.read_file(os.path.join(TRAVAIL, "01-mrc-104.gpkg"))
    munic = gpd.read_file(os.path.join(TRAVAIL, "01-munic.gpkg"))
    sdr_mrc = pd.Series(munic["mrc"].values, index="24" + munic["code"], name="mrc").rename_axis("sdr")
    code_mrc = pd.Series(munic["mrc"].values, index=munic["code"], name="mrc")

    profil = lire_profil()
    activite = lire_activite()
    sac, ad = lire_attributs()
    ad.to_csv(os.path.join(TRAVAIL, "02-aires-diffusion.csv"), encoding="utf-8")
    mamh = lire_mamh()

    diag = []

    # Recensement → MRC
    rec = profil.join(activite, how="outer").join(sac, how="left")
    rec = rec.join(sdr_mrc, how="left")
    orphelins = rec[rec["mrc"].isna()]
    places = rattacher_orphelins(set(orphelins.index), ad, munic)
    rec.loc[places.index, "mrc"] = places
    diag.append(f"Subdivisions de 2021 sans code dans le SDA actuel : {len(orphelins)} "
                f"(population 2021 : {orphelins['pop2021'].sum():,.0f}), rattachées par leurs aires de diffusion")
    diag.extend(f"  {i}  pop2021={r.pop2021:,.0f} -> MRC {places.get(i)}" for i, r in orphelins.iterrows())
    perdus = rec[rec["mrc"].isna()]
    diag.append(f"Subdivisions restées sans MRC : {len(perdus)} (pop 2021 : {perdus['pop2021'].sum():,.0f})")
    rec = rec[rec["mrc"].notna()]

    sommes = rec.groupby("mrc")[list(CARACT.values()) + ["occ_25_64", "pop_25_64"]].sum(min_count=1)

    # Groupe d'influence urbaine : là où vit la plus grande part de la population.
    rec["groupe"] = rec["sactype"].map(GROUPE_SAC)
    pop_groupe = rec.groupby(["mrc", "groupe"])["pop2021"].sum().unstack(fill_value=0)
    groupe = pop_groupe.idxmax(axis=1).rename("groupe")

    # MAMH → MRC (le MAMH code par MRC juridique : on passe par le SDA)
    mamh = mamh.join(code_mrc, how="left")
    sans = mamh[mamh["mrc"].isna()]
    diag.append(f"Municipalités du MAMH sans correspondance SDA : {len(sans)} (pop 2026 : {sans['pop2026'].sum():,.0f})")
    mamh_mrc = mamh.groupby("mrc")[["pop2026", "sup_terre_km2"]].sum(min_count=1)
    couverts = set(mamh.index[mamh["mrc"].notna()])
    absents = munic[~munic["code"].isin(couverts)]
    diag.append(f"Unités du SDA absentes du MAMH (réserves, TNO…) : {len(absents)} ; statuts {absents['statut'].value_counts().to_dict()}")

    za_km2 = part_agricole(mrc)

    t = mrc.drop(columns="geometry").set_index("code")
    t = t.join(sommes).join(groupe).join(mamh_mrc).join(za_km2.rename("za_km2"))
    t["za_km2"] = t["za_km2"].fillna(0)

    # Superficie terrestre : MAMH ; sinon (TNO, réserves absents du MAMH) on
    # complète avec l'Albers du SDA, qui garde les lacs. Écart noté.
    t["sup_terre_km2"] = t["sup_terre_km2"].fillna(t["superficie_km2"])
    t["densite"] = t["pop2026"] / t["sup_terre_km2"]
    t["part_agricole"] = 100 * t["za_km2"] / t["sup_terre_km2"]

    t["age_0_19"] = t["age_0_14"] + t["age_15_19"]
    t["age_20_64"] = t["age_15_64"] - t["age_15_19"]
    t["part_0_19"] = 100 * t["age_0_19"] / t["pop2021"]
    t["part_20_64"] = 100 * t["age_20_64"] / t["pop2021"]
    t["part_65_plus"] = 100 * t["age_65_plus"] / t["pop2021"]

    t["logement"] = 100 * t["men_30plus"] / t["men_total"]
    t["emploi"] = 100 * t["occ_25_64"] / t["pop_25_64"]

    for col, favorable_si_eleve in (("logement", False), ("emploi", True)):
        rg = rangs(t[col], favorable_si_eleve)
        t[f"{col}_rang"] = rg["rang"]
        t[f"{col}_tiers"] = rg["tiers"]
        # Les « semblables » : taux recalculé sur le groupe
        num, den = {"logement": ("men_30plus", "men_total"), "emploi": ("occ_25_64", "pop_25_64")}[col]
        g = t.groupby("groupe")[[num, den]].sum()
        t[f"{col}_semblables"] = (100 * g[num] / g[den]).reindex(t["groupe"]).values

    quebec = {
        "logement": 100 * t["men_30plus"].sum() / t["men_total"].sum(),
        "emploi": 100 * t["occ_25_64"].sum() / t["pop_25_64"].sum(),
        "part_65_plus": 100 * t["age_65_plus"].sum() / t["pop2021"].sum(),
        "densite": t["pop2026"].sum() / t["sup_terre_km2"].sum(),
    }

    t.round(4).to_csv(os.path.join(TRAVAIL, "02-indicateurs-mrc.csv"), encoding="utf-8")
    diag.insert(0, "Québec : " + ", ".join(f"{k} = {v:.2f}" for k, v in quebec.items()))
    diag.append(f"Valeurs manquantes : logement {t['logement'].isna().sum()}, emploi {t['emploi'].isna().sum()}, pop2026 {t['pop2026'].isna().sum()}")
    diag.append("Groupes : " + t["groupe"].value_counts().to_dict().__repr__())
    diag.append(f"Population : 2021 = {t['pop2021'].sum():,.0f} ; 2026 (décret) = {t['pop2026'].sum():,.0f}")
    open(os.path.join(TRAVAIL, "02-diagnostic.txt"), "w", encoding="utf-8").write("\n".join(diag) + "\n")
    print("\n".join(diag[:12]))
    cols = ["nom", "groupe", "pop2026", "densite", "part_agricole", "part_65_plus", "logement", "logement_rang", "emploi", "emploi_rang"]
    print(t.sort_values("logement_rang")[cols].head(5).to_string())
    print(t.sort_values("emploi_rang")[cols].tail(5).to_string())


if __name__ == "__main__":
    main()
