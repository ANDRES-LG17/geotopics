"""
Le Québec des MRC — étape 3 : santé, accès à l'urgence en voiture.

    "C:\\Program Files\\QGIS 3.44.14\\bin\\python-qgis-ltr.bat" scripts/analysis/mrc-quebec-03-sante.py

Indicateur : % de la population (recensement 2021) qui vit à plus de 30 minutes
de route de l'urgence la plus proche. Défavorable si élevé.

Méthode :

- urgences : les 117 installations dont le permis compte une unité
  « Urgence » de mission CHSGS (extraction MSSS la plus récente) — dont 2
  « Urgence – activités complémentaires », à horaire réduit (Trois-Pistoles,
  Mont-Joli), retenues par décision de l'auteur —, placées par leurs
  coordonnées du fichier M02 ;
- réseau : AQréseau+ (AQ_ROUTES), sans les tronçons projetés, fermés ni les
  rues piétonnes ; les deux sens toujours ; vitesse de croisière fixée par
  classe de route (VITESSES, plus bas) — pas de congestion, pas d'attente aux
  traversiers ;
- population : le point représentatif de chaque aire de diffusion, avec la
  somme de ses îlots (`02-aires-diffusion.csv`) ; le bout entre ce point et
  la route la plus proche compte à 30 km/h, distance × 1,3 ;
- un seul Dijkstra multi-sources (scipy) depuis toutes les urgences.

Écrit `10-travail/03-sante-ad.csv` (temps par aire de diffusion) et
`10-travail/03-sante-mrc.csv` (une ligne par MRC).
"""

import os

import geopandas as gpd
import numpy as np
import pandas as pd
import pyogrio
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PROJET = os.path.join(RAIZ, "geodata", "08-mrc-quebec")
BRUT = os.path.join(PROJET, "00-brut")
TRAVAIL = os.path.join(PROJET, "10-travail")
SCR = 3798  # NAD83 / Québec Lambert, celui d'AQréseau+

SEUIL_MIN = 30

#: Vitesse de croisière (km/h) par classe de route (ClsRte).
VITESSES = {
    "Autoroute": 95,
    "Nationale": 75,
    "Régionale": 70,
    "Collectrice": 60,
    "Artère": 45,
    "Collectrice municipale": 40,
    "Locale": 35,
    "Accès aux ressources": 45,
    "Accès aux ressources et aux localités isolées": 60,
    "Sans classe": 30,
    "Liaison maritime": 15,
}
#: Caractéristiques qui priment sur la classe.
VITESSES_CARACT = {"Bretelle": 50, "Carrefour giratoire": 25}
EXCLUS_CARACT = {"Projetée", "Fermée"}
EXCLUS_CLASSE = {"Rue piétonne"}

ACCES_KMH, ACCES_DETOUR = 30, 1.3
MIN_COMPOSANTE = 50  # nœuds : on n'accroche rien à un bout de chemin isolé


def urgences() -> pd.DataFrame:
    cap = pd.read_csv(
        os.path.join(BRUT, "msss", "Capacites_et_Services_par_installations_depuis_2024-04-01.csv"),
        encoding="utf-8-sig", dtype=str,
    )
    cap = cap[cap["date_extraction"] == cap["date_extraction"].max()]
    u = cap[(cap["mct_capacite_service_installation"] == "CHSGS")
            & cap["unite_mesure_installation"].isin(["Urgence", "Urgence - activités complémentaires"])]
    reduit = set(u.loc[u["unite_mesure_installation"] != "Urgence", "code_installation"])
    codes = set(u["code_installation"])
    inst = pd.read_csv(os.path.join(BRUT, "msss", "installationscsv.csv"), encoding="utf-8-sig", dtype=str)
    inst = inst[inst["INSTAL_COD"].isin(codes)].drop_duplicates("INSTAL_COD")
    assert len(inst) == len(codes) == 117, (len(inst), len(codes))
    return pd.DataFrame({
        "code": inst["INSTAL_COD"].values,
        "nom": inst["INSTAL_NOM"].values,
        "horaire_reduit": inst["INSTAL_COD"].isin(reduit).values,
        "lon": inst["LONGITUDE"].astype(float).values,
        "lat": inst["LATITUDE"].astype(float).values,
    })


def reseau():
    """Arêtes (u, v, minutes) et coordonnées des nœuds, en EPSG:3798."""
    src = "/vsizip/" + os.path.join(BRUT, "mrnf", "AQreseau_GPKG.zip").replace("\\", "/") + "/AQreseau.gpkg"
    r = pyogrio.read_dataframe(src, layer="AQ_ROUTES", columns=["ClsRte", "CaractRte"])
    n0 = len(r)
    r = r[~r["CaractRte"].isin(EXCLUS_CARACT) & ~r["ClsRte"].isin(EXCLUS_CLASSE)]
    r = r[r.geometry.notna() & ~r.geometry.is_empty]
    r = r.explode(index_parts=False).reset_index(drop=True)
    v = r["CaractRte"].map(VITESSES_CARACT).fillna(r["ClsRte"].map(VITESSES)).fillna(30)
    minutes = (r.length / 1000) / v * 60

    coords = r.geometry.get_coordinates()
    idx = coords.index.values
    debut = coords.groupby(idx).head(1).to_numpy()
    fin = coords.groupby(idx).tail(1).to_numpy()
    ext = np.round(np.vstack([debut, fin]), 0).astype(np.int64)
    cles, inv = np.unique(ext, axis=0, return_inverse=True)
    inv = inv.ravel()
    u, w = inv[: len(r)], inv[len(r):]
    print(f"Tronçons : {n0:,} lus, {len(r):,} gardés ; nœuds : {len(cles):,}")
    return u, w, minutes.to_numpy(), cles.astype(float)


def main() -> None:
    urg = urgences()
    u, w, minutes, noeuds = reseau()
    n = len(noeuds)
    g = coo_matrix((minutes + 1e-6, (u, w)), shape=(n, n)).tocsr()
    nc, lab = connected_components(g, directed=False)
    taille = np.bincount(lab)
    ok = taille[lab] >= MIN_COMPOSANTE
    print(f"Composantes : {nc:,} ; la plus grande : {taille.max():,} nœuds ; nœuds accrochables : {ok.sum():,}")
    arbre = cKDTree(noeuds[ok])
    id_ok = np.flatnonzero(ok)

    pu = gpd.GeoSeries(gpd.points_from_xy(urg["lon"], urg["lat"]), crs=4326).to_crs(SCR)
    d_u, i_u = arbre.query(np.c_[pu.x, pu.y])
    urg["accroche_m"] = d_u.round(0)
    sources = np.unique(id_ok[i_u])
    print(f"Urgences accrochées au réseau : distance max {d_u.max():.0f} m ({urg.loc[d_u.argmax(), 'nom']})")

    temps = dijkstra(g, directed=False, indices=sources, min_only=True)

    ad = pd.read_csv(os.path.join(TRAVAIL, "02-aires-diffusion.csv"), dtype={"ad": str, "sdr": str})
    pa = gpd.GeoDataFrame(ad, geometry=gpd.points_from_xy(ad["lon"], ad["lat"]), crs=4326).to_crs(SCR)
    d_a, i_a = arbre.query(np.c_[pa.geometry.x, pa.geometry.y])
    acces = d_a * ACCES_DETOUR / 1000 / ACCES_KMH * 60
    ad["acces_m"] = d_a.round(0)
    ad["minutes"] = temps[id_ok[i_a]] + acces

    # Aire de diffusion → MRC : le point dans le contour (le plus proche s'il tombe à l'eau).
    mrc = gpd.read_file(os.path.join(TRAVAIL, "01-mrc-104.gpkg")).to_crs(SCR)
    j = gpd.sjoin_nearest(pa[["geometry"]], mrc[["code", "geometry"]], how="left")
    ad["mrc"] = j[~j.index.duplicated()]["code"].values

    urg.to_csv(os.path.join(TRAVAIL, "03-urgences.csv"), index=False, encoding="utf-8")
    ad.drop(columns="geometry", errors="ignore").round(2).to_csv(os.path.join(TRAVAIL, "03-sante-ad.csv"), index=False, encoding="utf-8")

    ad["loin"] = np.where(ad["minutes"] > SEUIL_MIN, ad["pop2021"], 0)
    ad["pt"] = ad["pop2021"] * np.where(np.isfinite(ad["minutes"]), ad["minutes"], np.nan)
    s = ad.groupby("mrc").agg(pop=("pop2021", "sum"), loin=("loin", "sum"), pt=("pt", "sum"),
                              pop_route=("pt", "count"))
    sans_route = ad[~np.isfinite(ad["minutes"])].groupby("mrc")["pop2021"].sum()
    s["pop_sans_route"] = sans_route.reindex(s.index).fillna(0)
    s["sante"] = 100 * s["loin"] / s["pop"]
    s["minutes_moy"] = s["pt"] / (s["pop"] - s["pop_sans_route"])
    # Les rangs se font à l'export (étape 4), pour les trois thèmes à la fois.
    s = s.drop(columns=["pt", "pop_route"])
    s.index.name = "code"

    ind = pd.read_csv(os.path.join(TRAVAIL, "02-indicateurs-mrc.csv"), dtype={"code": str}).set_index("code")
    g = ind[["groupe"]].join(s[["pop", "loin"]]).groupby("groupe").sum()
    s["sante_semblables"] = (100 * g["loin"] / g["pop"]).reindex(ind.loc[s.index, "groupe"]).values
    s.round(3).to_csv(os.path.join(TRAVAIL, "03-sante-mrc.csv"), encoding="utf-8")

    tot = ad["pop2021"].sum()
    print(f"Québec : {100 * ad['loin'].sum() / tot:.2f} % de la population à plus de {SEUIL_MIN} min "
          f"({ad['loin'].sum():,.0f} / {tot:,.0f}) ; sans route vers une urgence : "
          f"{ad.loc[~np.isfinite(ad['minutes']), 'pop2021'].sum():,.0f}")
    print(f"Accès aire de diffusion → route : médiane {np.median(d_a):.0f} m, 99e centile {np.percentile(d_a, 99):.0f} m")
    t = s.join(ind[["nom"]])
    print(t.sort_values(["sante", "minutes_moy"])[["nom", "pop", "sante", "minutes_moy", "pop_sans_route"]].tail(25).to_string())


if __name__ == "__main__":
    main()
