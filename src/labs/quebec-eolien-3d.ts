import type { LabDefinition } from "./types";

/**
 * Le Québec éolien en 3D : les 2 005 éoliennes du Québec (1998–2022), à
 * l'échelle, sur le relief.
 *
 * Chaîne mixte :
 * - ArcGIS Pro prépare les données ;
 * - la scène web est publiée sur ArcGIS Location Platform (organisation
 *   `geotopics-1`) ;
 * - `EolienMap` l'affiche avec le SDK JavaScript d'ArcGIS, sous les panneaux du
 *   site : la taille, les parcs, les régions.
 *
 * Information générale seulement, sans analyse d'impact (CONCEPT.md).
 * Données : `scripts/analysis/quebec-eolien-3d-01-turbines.py` ; méthode dans
 * geodata/10-eolien/JOURNAL.md.
 */

const quebecEolien3d: LabDefinition = {
  id: "quebec-eolien-3d",
  sources: {},
  layers: [],
  view: { bounds: [-72.6, 45.0, -61.4, 50.2] },

  eolien: {
    portalUrl: "https://geotopics-1.maps.arcgis.com",
    webscene: "43384710d12a4c469fc474326821f106",
    service:
      "https://services9.arcgis.com/92vou8JADX7Eyb3q/arcgis/rest/services/Le_Qu%C3%A9bec_%C3%A9olien_%E2%80%94_donn%C3%A9es/FeatureServer",
    years: [1998, 2022],
    eras: [
      { until: 2009, color: "#7cc4e8", label: { fr: "Les pionniers", en: "The pioneers" } },
      { until: 2015, color: "#f2b544", label: { fr: "Le grand chantier", en: "The big build-out" } },
      { until: 2022, color: "#ef6a3a", label: { fr: "Moins, mais plus grandes", en: "Fewer, but taller" } },
    ],
    // Une seule convention : la hauteur architecturale du CTBUH.
    references: [
      { name: { fr: "Château Frontenac", en: "Château Frontenac" }, height: 77 },
      { name: { fr: "Édifice Marie-Guyart", en: "Marie-Guyart Building" }, height: 126.5 },
    ],
    referencesSource: {
      fr: "Bâtiments : hauteur architecturale (CTBUH).",
      en: "Buildings: architectural height (CTBUH).",
    },
    overview: [-72.6, 45.0, -61.4, 50.2],
    // Illustration générée (Higgsfield), aspas en boucle : maquette-panneaux/entete.*.
    header: {
      webm: "/data/quebec-eolien-3d-entete-v1.webm",
      mp4: "/data/quebec-eolien-3d-entete-v1.mp4",
      poster: "/data/quebec-eolien-3d-entete-v1.webp",
    },
  },

  attribution: {
    fr: "Ressources naturelles Canada — Base de données canadienne des éoliennes (Licence du gouvernement ouvert – Canada) · MRC : MRNF, SDA (Données Québec, CC-BY 4.0) · Imagerie et relief : Esri, Maxar, Earthstar Geographics et la communauté des utilisateurs SIG · Modèle 3D d'éolienne : Esri",
    en: "Natural Resources Canada — Canadian Wind Turbine Database (Open Government Licence – Canada) · RCMs: MRNF, SDA (Données Québec, CC-BY 4.0) · Imagery and elevation: Esri, Maxar, Earthstar Geographics and the GIS user community · 3D wind turbine model: Esri",
  },

  note: {
    fr: "Éoliennes en service au Québec selon RNCan, de 1998 à 2022 : les parcs mis en service après 2022 n'y sont pas. Hauteur en bout de pale = hauteur du moyeu + rayon du rotor. Années doubles (« 2013/2014 ») : la dernière est retenue. De l'Érable : moyeu de 85 m supposé pour les 50 éoliennes (décret 159-2011). Une éolienne de Saint-Robert-Bellarmin, hors de toute MRC, est rattachée au Granit. Aucune analyse d'impact.",
    en: "Wind turbines in service in Québec according to NRCan, 1998 to 2022: wind farms commissioned after 2022 are not included. Tip height = hub height + rotor radius. Double years (\"2013/2014\"): the later one is kept. De l'Érable: an 85 m hub is assumed for all 50 turbines (decree 159-2011). One Saint-Robert-Bellarmin turbine, outside every RCM, is assigned to Le Granit. No impact analysis.",
  },
};

export default quebecEolien3d;
