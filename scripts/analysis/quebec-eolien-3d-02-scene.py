"""
Le Québec éolien en 3D — étape 2 : le projet ArcGIS Pro et sa scène locale.

    "C:\\Program Files\\ArcGIS\\Pro\\bin\\Python\\Scripts\\propy.bat" scripts/analysis/quebec-eolien-3d-02-scene.py

Il faut ArcGIS Pro (arcpy), avec une session ouverte sur le portail. Le script
lit `30-export/quebec-eolien-3d-v1.gpkg` (étape 1) et écrit dans
`geodata/10-eolien/20-sig/` :

- `quebec-eolien-3d.gdb` — les couches `eoliennes`, `parcs` et `mrc` en
  géodatabase fichier, ce qu'ArcGIS Online publie le mieux ;
- `quebec-eolien-3d.aprx` — le projet, avec une scène locale « Le Québec
  éolien » : fond imagerie, relief du monde, éoliennes avec le temps activé
  (champ `date_mes`) et MRC graduées par puissance installée.

Le symbole 3D des éoliennes (Wind_Turbine, style Esri « Infrastructure ») se
pose à la main dans ArcGIS Pro, de même que la taille réelle selon
`hauteur_totale_m`. arcpy n'expose pas les symboles de styles web. La marche à
suivre est dans geodata/10-eolien/JOURNAL.md.

Relancer le script recrée tout : le projet existant est écrasé.
"""

import os
import shutil

import arcpy

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PROJET = os.path.join(RAIZ, "geodata", "10-eolien")
GPKG = os.path.join(PROJET, "30-export", "quebec-eolien-3d-v1.gpkg")
SIG = os.path.join(PROJET, "20-sig")
GDB = os.path.join(SIG, "quebec-eolien-3d.gdb")
APRX = os.path.join(SIG, "quebec-eolien-3d.aprx")
VIERGE = r"C:\Program Files\ArcGIS\Pro\Resources\ArcToolBox\Services\routingservices\data\Blank.aprx"

COUCHES = {  # couche du GeoPackage → (classe d'entités, nom affiché)
    "eoliennes": ("eoliennes", "Éoliennes"),
    "parcs": ("parcs", "Parcs éoliens"),
    "mrc": ("mrc", "MRC — puissance installée (MW)"),
}
WEB_MERCATOR = arcpy.SpatialReference(3857)


def main():
    arcpy.env.overwriteOutput = True

    # --- géodatabase
    if os.path.exists(GDB):
        shutil.rmtree(GDB)
    arcpy.management.CreateFileGDB(SIG, os.path.basename(GDB))
    for couche, (classe, _) in COUCHES.items():
        arcpy.conversion.ExportFeatures(os.path.join(GPKG, f"main.{couche}"), os.path.join(GDB, classe))
        print(f"  {classe} : {arcpy.management.GetCount(os.path.join(GDB, classe))[0]} entités")

    # --- projet et scène locale
    if os.path.exists(APRX):
        os.remove(APRX)
    arcpy.mp.ArcGISProject(VIERGE).saveACopy(APRX)
    aprx = arcpy.mp.ArcGISProject(APRX)
    aprx.homeFolder = SIG
    aprx.defaultGeodatabase = GDB
    for m in aprx.listMaps():
        aprx.deleteItem(m)
    scene = aprx.createMap("Le Québec éolien", "SCENE")  # SCENE = scène locale
    scene.spatialReference = WEB_MERCATOR
    try:
        scene.addBasemap("Imagery")
    except Exception as e:  # le fond se choisit aussi à la main
        print(f"  fond non ajouté : {e}")

    # MRC d'abord (dessous), puis parcs et éoliennes
    for classe in ("mrc", "parcs", "eoliennes"):
        lyr = scene.addDataFromPath(os.path.join(GDB, COUCHES[classe][0]))
        lyr.name = COUCHES[classe][1]

    lyrs = {l.name: l for l in scene.listLayers()}

    # éoliennes : temps sur la date de mise en service
    eol = lyrs[COUCHES["eoliennes"][1]]
    try:
        eol.enableTime(startTimeField="date_mes")
        print("  temps activé sur date_mes")
    except Exception as e:
        print(f"  temps non activé : {e}")

    # MRC : classes graduées sur la puissance
    mrc = lyrs[COUCHES["mrc"][1]]
    sym = mrc.symbology
    if hasattr(sym, "renderer"):
        sym.updateRenderer("GraduatedColorsRenderer")
        sym.renderer.classificationField = "puissance_mw"
        sym.renderer.breakCount = 5
        rampes = aprx.listColorRamps("Oranges*")
        if rampes:
            sym.renderer.colorRamp = rampes[0]
        mrc.symbology = sym
        mrc.transparency = 45

    aprx.save()
    print("Couches de la scène :")
    for l in scene.listLayers():
        print(f"  - {l.name}")
    print(f"Écrit : {APRX}")


if __name__ == "__main__":
    main()
