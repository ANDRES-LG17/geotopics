import type { LabDefinition } from "./types";

/**
 * Le Québec des MRC : santé, logement, emploi dans les 104 MRC et territoires
 * équivalents.
 *
 * La carte peint le TIERS de valeur du thème choisi, dans la teinte de son
 * chapitre (santé terre cuite, logement ardoise, emploi olive) : plus foncé =
 * valeur plus élevée, sans jugement sur la MRC (décision du 2026-12-09). Les
 * cinq territoires du Nord, non classés, sont hachurés. Fond : Positron
 * d'OpenFreeMap recoloré en tons doux avec la palette du panneau, plat. Un clic zoome sur la
 * MRC, dessine ses municipalités et ouvre le panneau (schéma
 * geodata/08-mrc-quebec/40-livrables/schema-panneau-v2.html).
 *
 * Données : `scripts/analysis/mrc-quebec-0[1-4]-*.py` ; méthode dans
 * geodata/08-mrc-quebec/JOURNAL.md.
 */

const mrcQuebec: LabDefinition = {
  id: "mrc-quebec",
  sources: {},
  layers: [],
  view: { bounds: [-79.3, 45.0, -64.0, 49.2] },
  maxZoom: 12,

  mrc: {
    url: "/data/mrc-quebec-v1.geojson",
    municipalities: "/data/mrc-quebec-munic-v1/{code}.json",
    hospitals: "/data/mrc-quebec-urgences-v1.geojson",
    // Option A du tableau du 2026-12-09 : trait fin gris d'encre, du ton des
    // noms du fond.
    outline: { url: "/data/mrc-quebec-contour-v1.geojson", color: "#4f5a54" },
    inhabited: [-79.3, 45.0, -64.0, 49.2],
    all: [-79.9, 44.9, -57.0, 62.7],
    unranked: "#ece8e0",
    basemap: {
      url: "https://tiles.openfreemap.org/styles/positron",
      // Le style porte déjà le crédit OpenFreeMap / OpenMapTiles / OSM.
      // Fond plat, sans relief, en tons doux (décision du 2026-12-09, après
      // essai du relief et de tons plus vifs). L'eau tire vers le gris-vert
      // pour ne pas se confondre avec la rampe ardoise du logement.
      tint: {
        land: "#f4eee3",
        water: "#c9dad9",
        river: "#bcd0cf",
        wood: "#e9e7d3",
        urban: "#efe5d6",
        road: "#eacdb9",
        minorRoad: "#efe3d4",
        border: "#b9ab96",
        text: "#4f5a54",
        waterText: "#567677",
        halo: "#fbf7f1",
      },
    },
    header: {
      image: "/data/mrc-quebec-entete-v1.webp",
      alt: { fr: "Un village rural en automne, illustration", en: "A rural village in autumn, illustration" },
    },
    hint: {
      fr: "Survolez une MRC pour sa valeur ; cliquez pour ouvrir sa fiche.",
      en: "Hover over an RCM for its value; click to open its profile.",
    },
    themes: [
      {
        id: "sante",
        label: { fr: "Santé", en: "Health" },
        what: {
          fr: "de la population vit à plus de 30 min de route d'un hôpital avec urgence",
          en: "of the population lives more than a 30-min drive from a hospital with an emergency room",
        },
        color: "#a4532a",
        ramp: ["#f3d6c3", "#e09a72", "#a4532a"],
        question: {
          fr: "Population à plus de 30 min de route d'un hôpital avec urgence",
          en: "Population more than a 30-min drive from a hospital with an emergency room",
        },
        media: {
          webm: "/data/mrc-quebec-sante-v1.webm",
          mp4: "/data/mrc-quebec-sante-v1.mp4",
          poster: "/data/mrc-quebec-sante-v1.webp",
        },
      },
      {
        id: "logement",
        label: { fr: "Logement", en: "Housing" },
        what: {
          fr: "des ménages consacrent 30 % ou plus de leur revenu au logement",
          en: "of households spend 30% or more of their income on housing",
        },
        color: "#3b5f80",
        ramp: ["#dfe5ee", "#8aa1b8", "#3b5f80"],
        question: {
          fr: "Ménages consacrant 30 % ou plus de leur revenu au logement",
          en: "Households spending 30% or more of their income on housing",
        },
        media: {
          webm: "/data/mrc-quebec-logement-v1.webm",
          mp4: "/data/mrc-quebec-logement-v1.mp4",
          poster: "/data/mrc-quebec-logement-v1.webp",
        },
      },
      {
        id: "emploi",
        label: { fr: "Emploi", en: "Jobs" },
        what: { fr: "des 25 à 64 ans ont un emploi", en: "of people aged 25 to 64 have a job" },
        color: "#6d6a2c",
        ramp: ["#eeecd2", "#b9b46a", "#6d6a2c"],
        question: { fr: "Taux d'emploi des 25 à 64 ans", en: "Employment rate, ages 25 to 64" },
        media: {
          webm: "/data/mrc-quebec-emploi-v1.webm",
          mp4: "/data/mrc-quebec-emploi-v1.mp4",
          poster: "/data/mrc-quebec-emploi-v1.webp",
        },
      },
    ],
  },

  attribution: {
    fr: "MRNF — SDA et AQréseau+ ; MAMH — Répertoire des municipalités (décret 2026) ; MSSS — installations M02 et services au permis ; CPTAQ — zone agricole (Données Québec, CC-BY 4.0) · Statistique Canada, Recensement de 2021 (98-401-X2021020, 92-151-X, 98-10-0485-01) · côte des Îles-de-la-Madeleine © les contributeurs d’OpenStreetMap (ODbL)",
    en: "MRNF — SDA and AQréseau+; MAMH — Répertoire des municipalités (2026 decree); MSSS — M02 facilities and licensed services; CPTAQ — agricultural zone (Données Québec, CC-BY 4.0) · Statistics Canada, 2021 Census (98-401-X2021020, 92-151-X, 98-10-0485-01) · Magdalen Islands coastline © OpenStreetMap contributors (ODbL)",
  },

  note: {
    fr: "Santé : temps de route sur AQréseau+ vers le plus proche des 117 hôpitaux avec urgence au permis du MSSS (urgences des hôpitaux généraux, dont 2 à horaire réduit ; ni psychiatrie ni cliniques sans rendez-vous), vitesse de croisière par classe de route, sans congestion ; population au point des aires de diffusion (2021). Logement : ménages consacrant 30 % ou plus de leur revenu au logement (2021, hors réserves). Emploi : taux d'emploi des 25 à 64 ans (2021). Couleurs : tiers de valeur sur 99 MRC (plus foncé = plus élevé) ; les cinq territoires du Nord ne sont pas classés. Carte en Web Mercator : le Nord y paraît plus grand qu'il n'est.",
    en: "Health: driving time on AQréseau+ to the nearest of the 117 hospitals with an emergency room licensed by the MSSS (general hospitals, 2 with reduced hours; no psychiatric units or walk-in clinics), cruising speed by road class, no congestion; population at dissemination-area points (2021). Housing: households spending 30% or more of income on shelter (2021, excluding reserves). Jobs: employment rate, ages 25 to 64 (2021). Colours: value thirds over 99 RCMs (darker = higher); the five northern territories are not ranked. Web Mercator map: the North looks larger than it is.",
  },
};

export default mrcQuebec;
