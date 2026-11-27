/**
 * Outils que j'utilise au quotidien, affichés sur la page « À propos ».
 *
 * Tirés du CV maître (cv_masteR.txt) : seulement des outils réellement
 * employés en poste ou dans les projets de ce portfolio. Présentés comme une
 * boîte à outils et non comme une grille de compétences : le parcours détaillé
 * vit sur LinkedIn, à un seul endroit.
 */
export const TOOL_GROUPS = ["acquisition", "gis", "dev", "cad"] as const;
export type ToolGroup = (typeof TOOL_GROUPS)[number];

export const toolbox: Record<ToolGroup, string[]> = {
  acquisition: ["LiDAR", "GNSS / GPS", "Drone", "POSPac", "RiPROCESS", "BayesStripAlign"],
  gis: ["ArcGIS Pro", "QGIS", "PostGIS", "FME", "ArcGIS Online", "StoryMaps"],
  dev: ["Python", "GeoPandas", "SQL", "React", "MapLibre GL JS", "R"],
  cad: ["AutoCAD", "Civil 3D", "ReCap Pro", "BricsCAD", "Global Mapper"],
};
