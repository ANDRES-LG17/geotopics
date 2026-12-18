"""
Le Québec éolien en 3D — étape 2b : la taille réelle des éoliennes dans la scène.

    "C:\\Program Files\\ArcGIS\\Pro\\bin\\Python\\Scripts\\propy.bat" scripts/analysis/quebec-eolien-3d-02b-symbologie.py geodata\\10-eolien\\20-sig\\quebec-eolien-3d.aprx

À lancer ArcGIS Pro fermé, APRÈS avoir posé à la main le symbole Wind_Turbine
(style web Esri « Infrastructure ») sur la couche « Éoliennes » (étape 2).

**Éoliennes : une classe par hauteur totale.** Il y a 21 valeurs distinctes,
de 79 à 200 m. Chaque classe porte le modèle Wind_Turbine avec une taille fixe
égale à la hauteur, en mètres réels (sur la couche ET sur le symbole). Le
modèle a `dominantSizeAxis3D = Z` : la taille est sa hauteur.

Pourquoi pas une variable visuelle de taille ? Deux essais du 2026-12-16 :
- type « Expression » : les trois axes sont étirés, d'où des mâts énormes et
  des pales en éventail ;
- type « Gradué » sur l'axe vertical : les proportions sont bonnes, mais la
  taille reste en points d'écran, d'où des éoliennes géantes en vue éloignée.

**Parcs** : un simple point. **MRC** : seulement celles qui ont des éoliennes.
"""

import copy
import os
import sys

import arcpy

aprx = arcpy.mp.ArcGISProject(sys.argv[1])
m = aprx.listMaps()[0]
L = {l.name: l for l in m.listLayers()}
eol = next(l for n, l in L.items() if n.endswith("oliennes") and not n.startswith("Parcs"))
parcs = next(l for n, l in L.items() if n.startswith("Parcs"))
mrc = next(l for n, l in L.items() if n.startswith("MRC"))

# --- le symbole Wind_Turbine posé à la main (moteur de rendu simple ou déjà par valeurs)
c = eol.getDefinition("V3")
r = c.renderer
if type(r).__name__ == "CIMSimpleRenderer":
    modele = r.symbol
else:
    modele = r.groups[0].classes[0].symbol
assert type(modele.symbol.symbolLayers[0]).__name__ == "CIMglTFMarker3D", "poser d'abord Wind_Turbine"

# --- moteur de rendu par valeurs uniques sur la hauteur, construit en CIM
# (updateRenderer ne prend pas sur une couche 3D)
def cim(nom):
    return arcpy.cim.CreateCIMObjectFromClassName(nom, "V3")


COUCHE = modele.symbol.symbolLayers[0]
RAPPORT_L, RAPPORT_P = COUCHE.width / COUCHE.size, COUCHE.depth / COUCHE.size


def mise_a_l_echelle(marqueur, hauteur):
    """Hauteur = `size` ; la largeur et la profondeur ne suivent pas seules
    (`isRestricted` est faux) : on les garde dans les proportions du modèle,
    sinon l'éolienne est écrasée."""
    marqueur.size = hauteur
    marqueur.width = hauteur * RAPPORT_L
    marqueur.depth = hauteur * RAPPORT_P


RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GDB = os.path.join(RAIZ, "geodata", "10-eolien", "20-sig", "quebec-eolien-3d.gdb", "eoliennes")
hauteurs = sorted({row[0] for row in arcpy.da.SearchCursor(GDB, ["hauteur_totale_m"])})
r = cim("CIMUniqueValueRenderer")
r.fields = ["hauteur_totale_m"]
groupe = cim("CIMUniqueValueGroup")
groupe.heading = "Hauteur totale"
classes = []
for h in hauteurs:
    valeur = cim("CIMUniqueValue")
    valeur.fieldValues = [repr(h) if h != int(h) else str(int(h))]
    classe = cim("CIMUniqueValueClass")
    classe.values = [valeur]
    classe.label = f"{h:.0f} m"
    classe.visible = True
    s = copy.deepcopy(modele)
    s.symbol.useRealWorldSymbolSizes = True
    mise_a_l_echelle(s.symbol.symbolLayers[0], h)
    classe.symbol = s
    classes.append(classe)
groupe.classes = classes
r.groups = [groupe]
r.useDefaultSymbol = True
r.defaultLabel = "Autre"
r.defaultSymbol = copy.deepcopy(modele)
r.defaultSymbol.symbol.useRealWorldSymbolSizes = True
mise_a_l_echelle(r.defaultSymbol.symbol.symbolLayers[0], 120)
c = eol.getDefinition("V3")
c.renderer = r
c.useRealWorldSymbolSizes = True
eol.setDefinition(c)

# --- parcs : un simple point, pas d'éolienne
sym = parcs.symbology
if hasattr(sym, "renderer"):
    sym.updateRenderer("SimpleRenderer")
    sym.renderer.symbol.applySymbolFromGallery("Circle", 0)
    sym.renderer.symbol.size = 6
    parcs.symbology = sym

# --- MRC : seulement celles qui ont des éoliennes
mrc.definitionQuery = "puissance_mw > 0"

aprx.save()

# --- contrôle
c = eol.getDefinition("V3")
n = sum(len(g.classes) for g in c.renderer.groups)
tailles = sorted(cl.symbol.symbol.symbolLayers[0].size for g in c.renderer.groups for cl in g.classes)
print(f"ok : {n} classes, tailles {tailles[0]}–{tailles[-1]} m, unités réelles : "
      f"{c.useRealWorldSymbolSizes}/{c.renderer.groups[0].classes[0].symbol.symbol.useRealWorldSymbolSizes}")
