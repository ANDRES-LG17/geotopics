"""
Le Québec des MRC — étape 4 : rangs, tiers et export pour le lab.

    "C:\\Program Files\\QGIS 3.44.14\\bin\\python-qgis-ltr.bat" scripts/analysis/mrc-quebec-04-export.py

Lit `02-indicateurs-mrc.csv`, `03-sante-mrc.csv`, `03-urgences.csv`, les
contours simplifiés (`01b-*`) et écrit dans `public/data/` :

- `mrc-quebec-v1.geojson` — les 104 MRC et TE, toutes les valeurs du panneau,
  et un membre `metadata` (valeurs du Québec, des groupes « semblables ») ;
- `mrc-quebec-munic-v1/<code>.json` — les municipalités d'une MRC, chargées
  au clic ;
- `mrc-quebec-urgences-v1.geojson` — les 117 urgences ;
- `mrc-quebec-contour-v1.geojson` — le contour de la province (étape 1b).

**Rangs** (décision de l'auteur, 2026-12-09) : les cinq territoires du Nord
(Jamésie, Kativik, Eeyou Istchee, Caniapiscau, Golfe-du-Saint-Laurent)
gardent leurs valeurs mais ne sont pas classés — le recensement y mesure mal
le logement (logement social, réserves exclues) et le permis du MSSS ne donne
pas d'unité « Urgence » à leurs hôpitaux. Les 99 autres sont classées.

**Rang neutre** (décision du 2026-12-09) : rang 1 = la valeur la plus ÉLEVÉE,
pour les trois thèmes ; tiers `eleve` (1–33), `milieu` (34–66), `faible`
(67–99). La carte ne dit pas « favorable » : elle montre l'ampleur de la
mesure. Santé : à égalité de % (souvent 0 %), le temps moyen le plus long
passe devant.
"""

import json
import os
import shutil

import pandas as pd

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TRAVAIL = os.path.join(RAIZ, "geodata", "08-mrc-quebec", "10-travail")
PUBLIC = os.path.join(RAIZ, "public", "data")
VERSION = "v1"

NON_CLASSES = {"991", "992", "993", "972", "982"}
#: Statuts du SDA qui ne sont pas des municipalités (TNO, réserves, terres réservées).
PAS_MUNICIPALITE = {"NO", "R", "TI", "EI", "TC", "TK"}

#: Thème → colonnes de tri (décroissant : rang 1 = valeur la plus élevée).
THEMES = {
    "sante": ["sante", "minutes_moy"],
    "logement": ["logement"],
    "emploi": ["emploi"],
}


def classer(t: pd.DataFrame) -> None:
    classees = t[~t.index.isin(NON_CLASSES)]
    n = len(classees)
    for theme, cols in THEMES.items():
        ok = classees[classees[theme].notna()]
        ordre = ok.sort_values(cols, ascending=False).index
        t[f"{theme}_rang"] = pd.Series(range(1, len(ordre) + 1), index=ordre).reindex(t.index).astype("Int64")
        t[f"{theme}_tiers"] = pd.cut(t[f"{theme}_rang"].astype(float), bins=[0, n / 3, 2 * n / 3, n],
                                     labels=["eleve", "milieu", "faible"]).astype(object)
        t.loc[t[f"{theme}_rang"].isna(), f"{theme}_tiers"] = "non_classe"
    t["classee"] = ~t.index.isin(NON_CLASSES)
    t.attrs["n_classees"] = n


def arrondi(v, d=1):
    if v is None or (isinstance(v, float) and pd.isna(v)) or v is pd.NA:
        return None
    if isinstance(v, (bool,)):
        return v
    try:
        return round(float(v), d)
    except (TypeError, ValueError):
        return v


def main() -> None:
    ind = pd.read_csv(os.path.join(TRAVAIL, "02-indicateurs-mrc.csv"), dtype={"code": str, "region_code": str}).set_index("code")
    ind = ind.drop(columns=[c for c in ind.columns if c.endswith(("_rang", "_tiers"))])
    sante = pd.read_csv(os.path.join(TRAVAIL, "03-sante-mrc.csv"), dtype={"code": str}).set_index("code")
    t = ind.join(sante[["loin", "sante", "minutes_moy", "pop_sans_route", "sante_semblables"]])
    assert len(t) == 104 and t["sante"].notna().all()
    classer(t)

    # Nombre de municipalités, depuis les fichiers communaux.
    dossier = os.path.join(TRAVAIL, "01b-munic")
    n_mun = {}
    for code in t.index:
        fc = json.load(open(os.path.join(dossier, f"{code}.json"), encoding="utf-8"))
        n_mun[code] = sum(f["properties"]["statut"] not in PAS_MUNICIPALITE for f in fc["features"])
    t["n_municipalites"] = pd.Series(n_mun)

    tot = t[["men_30plus", "men_total", "occ_25_64", "pop_25_64", "loin", "pop2021", "age_65_plus", "pop2026", "sup_terre_km2"]].sum()
    quebec = {
        "sante": round(100 * tot["loin"] / tot["pop2021"], 1),
        "logement": round(100 * tot["men_30plus"] / tot["men_total"], 1),
        "emploi": round(100 * tot["occ_25_64"] / tot["pop_25_64"], 1),
        "part_65_plus": round(100 * tot["age_65_plus"] / tot["pop2021"], 1),
        "densite": round(tot["pop2026"] / tot["sup_terre_km2"], 1),
        "pop2026": int(tot["pop2026"]),
    }

    champs = {
        "nom": None, "type": None, "region": None, "groupe": None, "classee": None,
        "pop2016": 0, "pop2021": 0, "pop2026": 0, "sup_terre_km2": 0, "densite": 1,
        "part_agricole": 0, "part_0_19": 0, "part_20_64": 0, "part_65_plus": 0,
        "n_municipalites": 0,
        "sante": 1, "sante_rang": 0, "sante_tiers": None, "sante_semblables": 1, "minutes_moy": 0,
        "logement": 1, "logement_rang": 0, "logement_tiers": None, "logement_semblables": 1,
        "emploi": 1, "emploi_rang": 0, "emploi_tiers": None, "emploi_semblables": 1,
    }

    geo = json.load(open(os.path.join(TRAVAIL, "01b-mrc-simplifie.geojson"), encoding="utf-8"))
    for f in geo["features"]:
        code = f["properties"]["code"]
        r = t.loc[code]
        p = {"code": code}
        for k, d in champs.items():
            v = r[k]
            if d is None:
                p[k] = None if (not isinstance(v, bool) and pd.isna(v)) else (bool(v) if k == "classee" else str(v))
            else:
                v = arrondi(v, d)
                p[k] = int(v) if (v is not None and d == 0) else v
        f["properties"] = p
    geo["metadata"] = {
        "version": VERSION,
        "quebec": quebec,
        "classees": int(t.attrs["n_classees"]),
        "non_classees": sorted(NON_CLASSES),
        "semblables": {
            g: {th: round(float(t.loc[t["groupe"] == g, f"{th}_semblables"].iloc[0]), 1) for th in THEMES}
            for g in sorted(t["groupe"].dropna().unique())
        },
    }
    os.makedirs(PUBLIC, exist_ok=True)
    sortie = os.path.join(PUBLIC, f"mrc-quebec-{VERSION}.geojson")
    json.dump(geo, open(sortie, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

    dest = os.path.join(PUBLIC, f"mrc-quebec-munic-{VERSION}")
    os.makedirs(dest, exist_ok=True)
    for nom in os.listdir(dossier):
        fc = json.load(open(os.path.join(dossier, nom), encoding="utf-8"))
        for f in fc["features"]:
            f["properties"] = {k: f["properties"][k] for k in ("code", "nom", "statut")}
        json.dump(fc, open(os.path.join(dest, nom), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

    shutil.copyfile(os.path.join(TRAVAIL, "01b-contour.geojson"), os.path.join(PUBLIC, f"mrc-quebec-contour-{VERSION}.geojson"))

    urg = pd.read_csv(os.path.join(TRAVAIL, "03-urgences.csv"), dtype={"code": str})
    fc = {"type": "FeatureCollection", "features": [
        {"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(u.lon, 5), round(u.lat, 5)]},
         "properties": {"nom": u.nom.title(), "horaire_reduit": bool(u.horaire_reduit)}}
        for u in urg.itertuples()]}
    json.dump(fc, open(os.path.join(PUBLIC, f"mrc-quebec-urgences-{VERSION}.geojson"), "w", encoding="utf-8"),
              ensure_ascii=False, separators=(",", ":"))

    taille = os.path.getsize(sortie) / 1024
    print(f"{sortie} : {taille:.0f} Ko ; Québec {quebec}")
    print(f"Classées : {t.attrs['n_classees']} ; semblables : {geo['metadata']['semblables']}")
    cols = ["nom", "sante", "sante_rang", "logement", "logement_rang", "emploi", "emploi_rang"]
    print(t.sort_values("sante_rang")[cols].head(4).to_string())
    print(t[~t["classee"]][cols + ["sante_tiers"]].to_string())
    print(t["sante_tiers"].value_counts().to_dict(), t["logement_tiers"].value_counts().to_dict())


if __name__ == "__main__":
    main()
