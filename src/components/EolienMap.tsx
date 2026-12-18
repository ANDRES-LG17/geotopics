"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import esriConfig from "@arcgis/core/config";
import WebScene from "@arcgis/core/WebScene";
import SceneView from "@arcgis/core/views/SceneView";
import FeatureLayer from "@arcgis/core/layers/FeatureLayer";
import FeatureFilter from "@arcgis/core/layers/support/FeatureFilter";
import Extent from "@arcgis/core/geometry/Extent";
import Point from "@arcgis/core/geometry/Point";
import * as reactiveUtils from "@arcgis/core/core/reactiveUtils";
import "@arcgis/core/assets/esri/themes/light/view.css";
import type { LabDefinition, LabEolienConfig } from "@/labs/types";
import type { Locale } from "@/i18n/routing";

/**
 * La carte du lab « Le Québec éolien en 3D ».
 *
 * La scène web vient d'ArcGIS Location Platform. Elle a été préparée dans
 * ArcGIS Pro, puis montée dans Scene Viewer : éoliennes `Wind_Turbine` d'Esri à
 * leur hauteur réelle, relief Terrain3D, imagerie. Le SDK JavaScript d'ArcGIS
 * l'affiche, et ce composant ajoute trois choses par-dessus :
 * - des points colorés par époque, pour voir les parcs de loin (à l'échelle
 *   réelle, une éolienne disparaît au-delà de quelques kilomètres) ;
 * - le nom des parcs, sur une ligne de rappel ;
 * - les MRC colorées par puissance installée, à l'onglet « Les régions ».
 *
 * Le panneau (trois onglets : la taille, les parcs, les régions), la ligne du
 * temps et la fenêtre « À propos de la carte » sont ceux de la maquette
 * `geodata/10-eolien/40-livrables/maquette-panneaux/index.html`. Leurs chiffres
 * sont calculés ici, à partir des mêmes couches hébergées : aucune donnée n'est
 * copiée dans le site.
 *
 * Fichier à part de `LabMap` : rien des autres labs n'est touché.
 */

type Onglet = "taille" | "parc" | "ou";
type Eolienne = {
  parc: string;
  annee: number;
  kw: number;
  h: number;
  rotor: number;
  mrc: string;
  mrcNom: string;
  region: string;
  lon: number;
  lat: number;
};
type Parc = {
  nom: string;
  n: number;
  mw: number;
  y0: number;
  y1: number;
  hmax: number;
  fabricants: string;
  modeles: string;
  mrc: string;
  region: string;
  /** Emprise des éoliennes du parc `[ouest, sud, est, nord]`. */
  bbox: [number, number, number, number];
  /** L'éolienne la plus proche du centre du parc : la caméra s'y pose. */
  coeur: [number, number];
};
type Bulle = { x: number; y: number; titre: string; lignes: string[]; parc: string };

/**
 * Les formateurs de nombres, créés une fois par langue et par précision :
 * `toLocaleString` en recrée un à chaque appel, et la lecture en fait des
 * milliers (compteur à chaque image, listes à chaque année).
 */
const formats = new Map<string, Intl.NumberFormat>();
const fmt = (v: number, lang: Locale, d = 0) => {
  const k = `${lang}:${d}`;
  let f = formats.get(k);
  if (!f) {
    f = new Intl.NumberFormat(lang === "fr" ? "fr-CA" : "en-CA", { minimumFractionDigits: d, maximumFractionDigits: d });
    formats.set(k, f);
  }
  return f.format(v);
};

/** Paliers de puissance par MRC (MW) pour l'onglet « Les régions ». */
const PALIERS: Array<{ min: number; max: number; color: string }> = [
  { min: 0.001, max: 50, color: "#fde3c8" },
  { min: 50, max: 150, color: "#f7b27a" },
  { min: 150, max: 300, color: "#e87a3c" },
  { min: 300, max: 100000, color: "#b4441c" },
];

/**
 * Foyers par MW : gouvernement du Québec, 31 mars 2026, 140 000 foyers pour
 * 2 × 400 MW (méthode dans « À propos de la carte »).
 */
const FOYERS_PAR_MW = 175;
const COMMUNIQUE =
  "https://www.quebec.ca/nouvelles/actualites/details/lenergie-moteur-economique-pour-nos-regions-lancement-du-plus-grand-chantier-eolien-au-quebec-et-au-canada-69501";
/** Arrondi à deux chiffres significatifs : ce sont des estimations. */
const deuxChiffres = (v: number) => {
  if (v <= 0) return 0;
  const p = 10 ** (Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
};

/** Article devant le nom d'une région (« la Gaspésie… », « le Bas-Saint-Laurent », « l'Estrie »). */
const ARTICLES: Record<string, string> = {
  "Gaspésie–Îles-de-la-Madeleine": "la",
  "Bas-Saint-Laurent": "le",
  "Capitale-Nationale": "la",
  "Chaudière-Appalaches": "la",
  Montérégie: "la",
  Estrie: "l'",
  "Centre-du-Québec": "le",
  "Saguenay–Lac-Saint-Jean": "le",
  "Nord-du-Québec": "le",
};
const avecArticle = (r: string) => (ARTICLES[r] ? (ARTICLES[r] === "l'" ? `l'${r}` : `${ARTICLES[r]} ${r}`) : r);

/** Échelle (1:n) en deçà de laquelle les modèles 3D s'affichent. */
const ECHELLE_3D = 400000;

/**
 * Caméra de départ : la vue d'ensemble du Québec. Sans elle, la vue s'ouvre sur
 * le point de vue enregistré dans la scène web (au ras du sol, en Gaspésie) et
 * charge imagerie, relief et modèle 3D d'un lieu que personne ne voit, avant le
 * saut vers l'ensemble. Le `goTo` final ajuste ensuite au format de l'écran.
 */
const CAMERA_DEPART = { position: { longitude: -67, latitude: 41.91, z: 778000 }, tilt: 38, heading: 0 };

/** Toutes les lignes d'une couche, par pages (le service en rend 2 000 au plus). */
async function toutLire(layer: FeatureLayer, outFields: string[]) {
  const lignes: Record<string, unknown>[] = [];
  for (let start = 0; ; ) {
    const r = await layer.queryFeatures({ where: "1=1", outFields, returnGeometry: false, start, num: 2000 });
    r.features.forEach((f) => lignes.push(f.attributes));
    start += r.features.length;
    if (!r.features.length || (!r.exceededTransferLimit && r.features.length < 2000)) break;
  }
  return lignes;
}

function epoque(cfg: LabEolienConfig, annee: number) {
  return cfg.eras.findIndex((e) => annee <= e.until);
}

export default function EolienMap({
  lab,
  label,
  errorLabel,
  locale: lang,
  fill = false,
}: {
  lab: LabDefinition;
  label: string;
  errorLabel: string;
  locale: Locale;
  fill?: boolean;
}) {
  const cfg = lab.eolien!;
  const fr = lang === "fr";
  const [y0, y1] = cfg.years;

  const conteneurRef = useRef<HTMLDivElement | null>(null);
  const corpsRef = useRef<HTMLDivElement | null>(null);
  const infoRef = useRef<HTMLDialogElement | null>(null);
  const vueRef = useRef<SceneView | null>(null);
  // Sans clé, inutile d'attendre la scène : le service refuserait la couche.
  const [etat, setEtat] = useState<"chargement" | "pret" | "erreur">(() =>
    process.env.NEXT_PUBLIC_ARCGIS_API_KEY ? "chargement" : "erreur",
  );
  const [eoliennes, setEoliennes] = useState<Eolienne[]>([]);
  const [parcs, setParcs] = useState<Parc[]>([]);
  const [annee, setAnnee] = useState(y1);
  const [onglet, setOnglet] = useState<Onglet>("taille");
  const [parcChoisi, setParcChoisi] = useState<string | null>(null);
  const [lecture, setLecture] = useState(false);
  const [bulle, setBulle] = useState<Bulle | null>(null);
  const [proche, setProche] = useState(false);

  // Ce que les effets lisent sans redémarrer la scène.
  const filtresRef = useRef<(an: number, anime?: boolean) => void>(() => {});
  const ventRef = useRef<(actif: boolean) => void>(() => {});
  const toileRef = useRef<HTMLCanvasElement | null>(null);
  const mrcRef = useRef<(an: number, visible: boolean) => void>(() => {});
  const allerRef = useRef<(cible: Parc | null) => void>(() => {});

  // Lu une fois, au montage : pas à chaque rendu.
  const [reduit] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ---------------------------------------------------------------- la scène
  useEffect(() => {
    const conteneur = conteneurRef.current;
    if (!conteneur) return;
    const cle = process.env.NEXT_PUBLIC_ARCGIS_API_KEY;
    if (!cle) return;
    esriConfig.apiKey = cle;
    esriConfig.portalUrl = cfg.portalUrl;

    const scene = new WebScene({ portalItem: { id: cfg.webscene } });
    const large = () => conteneur.clientWidth >= 768;
    const marges = () =>
      large()
        ? { left: Math.min(400, conteneur.clientWidth * 0.4) + 10, bottom: 120, top: 10, right: 10 }
        : { left: 0, bottom: conteneur.clientHeight * 0.5, top: 0, right: 0 };

    const vue = new SceneView({
      container: conteneur,
      map: scene,
      qualityProfile: "high",
      camera: CAMERA_DEPART,
      popupEnabled: false,
      padding: marges(),
      ui: { components: ["zoom", "navigation-toggle", "compass"] },
      environment: {
        atmosphereEnabled: true,
        starsEnabled: false,
        lighting: { type: "sun", date: new Date("2022-09-15T16:30:00Z"), directShadowsEnabled: true },
      },
    });
    vueRef.current = vue;
    // Accès pour la mise au point et les captures vidéo (comme `__geoVideo`).
    (window as unknown as { __eolVue?: SceneView }).__eolVue = vue;
    // Le panneau occupe la gauche : les boutons de navigation passent à droite.
    vue.ui.move(["zoom", "navigation-toggle", "compass"], "top-right");
    let detruit = false;
    let rafEffets = 0;

    const [o, s, e, n] = cfg.overview;
    const ensemble = new Extent({ xmin: o, ymin: s, xmax: e, ymax: n, spatialReference: { wkid: 4326 } });

    allerRef.current = (p) => {
      if (p) {
        // Au cœur du parc, assez près pour que les éoliennes se lisent en 3D :
        // un grand parc s'étend sur 20 km, on n'en montre qu'une partie.
        const petit = p.n <= 6;
        vue
          .goTo(
            { center: p.coeur, scale: petit ? 9000 : 16000, tilt: 74, heading: 25 },
            { duration: reduit ? 0 : 4200, easing: "cubic-in-out" },
          )
          .catch(() => {});
      } else {
        vue.goTo({ target: ensemble, tilt: 38, heading: 0 }, { duration: reduit ? 0 : 2200, easing: "cubic-in-out" }).catch(() => {});
      }
    };

    const surRedim = () => {
      vue.padding = marges();
    };
    window.addEventListener("resize", surRedim);

    (async () => {
      // Points par époque, de loin.
      let bas = y0 - 1;
      const points = new FeatureLayer({
        url: `${cfg.service}/0`,
        title: fr ? "Éoliennes (points)" : "Wind turbines (points)",
        outFields: ["parc", "annee", "hauteur_totale_m", "modele", "puissance_kw"],
        // Le service impose une échelle minimale (1:724 000) : on l'annule,
        // sinon les points disparaissent dans la vue d'ensemble.
        minScale: 0,
        maxScale: 60000,
        popupEnabled: false,
        elevationInfo: { mode: "relative-to-ground" },
        renderer: {
          type: "class-breaks",
          field: "annee",
          classBreakInfos: cfg.eras.map((era) => {
            const info = {
              minValue: bas + 1,
              maxValue: era.until,
              label: era.label[lang],
              symbol: {
                type: "point-3d" as const,
                symbolLayers: [
                  {
                    type: "icon" as const,
                    size: 6,
                    resource: { primitive: "circle" as const },
                    material: { color: era.color },
                    outline: { color: [20, 20, 20, 0.55], size: 0.6 },
                  },
                ],
              },
            };
            bas = era.until;
            return info;
          }),
        },
      });

      // Les données du panneau partent tout de suite, en parallèle avec la
      // scène : les éoliennes par la couche de points (même service, couche 0),
      // les parcs par la couche 1.
      const donnees = Promise.all([
        toutLire(points, ["parc", "annee", "puissance_kw", "hauteur_totale_m", "rotor_m", "mrc_code", "mrc_nom", "region", "lon", "lat"]),
        toutLire(new FeatureLayer({ url: `${cfg.service}/1` }), ["*"]),
      ]);
      // L'erreur éventuelle remonte plus bas, quand on les attend.
      donnees.catch(() => {});

      await vue.when();
      await scene.loadAll();
      if (detruit) return;

      const trouver = (titre: string) => scene.allLayers.find((l) => l.title === titre) as FeatureLayer | undefined;
      const eolLayer = trouver("Eoliennes");
      const parcsLayer = trouver("Parcs");
      const mrcLayer = trouver("Mrc");
      if (!eolLayer || !parcsLayer || !mrcLayer) throw new Error("Couches introuvables dans la scène web.");

      // Les modèles 3D, de près seulement : de loin, les points prennent le relais.
      eolLayer.minScale = ECHELLE_3D;
      eolLayer.outFields = ["parc", "annee", "hauteur_totale_m", "modele", "puissance_kw"];

      scene.add(points);

      // Le nom des parcs, sur une ligne de rappel.
      parcsLayer.renderer = {
        type: "simple",
        symbol: {
          type: "point-3d",
          symbolLayers: [{ type: "icon", size: 0, resource: { primitive: "circle" }, material: { color: [0, 0, 0, 0] } }],
        },
      } as unknown as FeatureLayer["renderer"];
      parcsLayer.labelingInfo = [
        {
          labelExpressionInfo: { expression: "$feature.parc" },
          labelPlacement: "above-center",
          minScale: 1800000,
          maxScale: 0,
          symbol: {
            type: "label-3d",
            symbolLayers: [
              {
                type: "text",
                material: { color: "#1d2421" },
                halo: { color: [251, 247, 241, 0.95], size: 1.4 },
                size: 10,
                font: { weight: "bold" },
              },
            ],
            verticalOffset: { screenLength: 46, maxWorldLength: 4000, minWorldLength: 80 },
            callout: { type: "line", size: 0.8, color: [251, 247, 241, 0.95], border: { color: [20, 30, 25, 0.35] } },
          },
        },
      ] as unknown as FeatureLayer["labelingInfo"];
      parcsLayer.labelsVisible = true;
      parcsLayer.popupEnabled = false;
      parcsLayer.outFields = ["*"];

      // MRC : colorées par puissance installée, à l'onglet « Les régions ».
      mrcLayer.visible = false;
      // Même chose pour les MRC (le service les coupe sous 1:170 000).
      mrcLayer.minScale = 0;
      mrcLayer.maxScale = 0;
      mrcLayer.opacity = 0.62;
      mrcLayer.popupEnabled = false;

      // ------------------------------------------------ les données du panneau
      const [lignes, lignesParcs] = await donnees;
      if (detruit) return;
      const eols: Eolienne[] = lignes.map((a) => ({
        parc: a.parc as string,
        annee: Number(a.annee),
        kw: Number(a.puissance_kw),
        h: Number(a.hauteur_totale_m),
        rotor: Number(a.rotor_m),
        mrc: a.mrc_code as string,
        mrcNom: a.mrc_nom as string,
        region: a.region as string,
        lon: Number(a.lon),
        lat: Number(a.lat),
      }));
      const lesParcs: Parc[] = lignesParcs.map((a) => {
        const nom = a.parc as string;
        const t = eols.filter((x) => x.parc === nom);
        const mx = t.reduce((v, x) => v + x.lon, 0) / t.length;
        const my = t.reduce((v, x) => v + x.lat, 0) / t.length;
        const c = t.reduce((a, b) => (Math.hypot(b.lon - mx, b.lat - my) < Math.hypot(a.lon - mx, a.lat - my) ? b : a));
        return {
          nom,
          n: Number(a.n_eoliennes),
          mw: Number(a.puissance_mw),
          y0: Number(a.annee_debut),
          y1: Number(a.annee_fin),
          hmax: Number(a.hauteur_max_m),
          fabricants: String(a.fabricants ?? ""),
          modeles: String(a.modeles ?? ""),
          mrc: String(a.mrc_nom ?? ""),
          region: String(a.region ?? ""),
          bbox: [
            Math.min(...t.map((x) => x.lon)),
            Math.min(...t.map((x) => x.lat)),
            Math.max(...t.map((x) => x.lon)),
            Math.max(...t.map((x) => x.lat)),
          ],
          coeur: [c.lon, c.lat],
        };
      });

      const [lvEol, lvPoints, lvParcs] = await Promise.all([
        vue.whenLayerView(eolLayer),
        vue.whenLayerView(points),
        vue.whenLayerView(parcsLayer),
      ]);
      if (detruit) return;

      // ------------------------------------------------ la mise en service et le vent
      // Quand la ligne du temps avance d'un an, chaque éolienne de l'année
      // s'allume à sa place : un petit éclat blanc, puis un anneau discret, à
      // la couleur de l'époque, qui s'ouvre et s'éteint. Pendant la lecture,
      // des filets de vent traversent la carte d'ouest en est. Tout est dessiné
      // sur un canevas par-dessus la scène, aux places exactes des points de
      // la couche (même taille, même couleur) ; l'année finie, la couche les
      // montre à son tour. Choisi sur la planche
      // `geodata/10-eolien/40-livrables/maquette-panneaux/planche-effets.html` (« 4 + 5 »).
      const toile = toileRef.current;
      const ALLUMAGE = 800; // éclat et anneau d'une éolienne (ms)
      const PRES = 60000; // en deçà, la couche de points n'est plus dessinée : rien ne s'allume
      const parAnAllume: Record<number, Eolienne[]> = {};
      for (const x of eols) (parAnAllume[x.annee] ??= []).push(x);
      const maxParAn = Math.max(1, ...Object.values(parAnAllume).map((t) => t.length));
      type Feu = { pt: Point; c: string; retard: number; x: number; y: number };
      let annees: Array<{ an: number; debut: number; fin: number; feux: Feu[] }> = [];
      let cible = y1;
      // Les positions à l'écran ne se recalculent que si la caméra a bougé.
      let camera = 0, cameraVue = -1;
      reactiveUtils.watch(() => vue.camera, () => camera++);
      // Le vent : des filets en coordonnées écran, actifs pendant la lecture, puis qui s'effacent.
      type Filet = { x: number; y0: number; v: number; ph: number; trace: Array<[number, number]> };
      let filets: Filet[] = [];
      let vent = false, forceVent = 0, avantVent = 0;
      const facile = (k: number) => 1 - (1 - k) ** 3;
      const retour = (k: number) => 1 + 2.9 * (k - 1) ** 3 + 1.9 * (k - 1) ** 2; // « ease-out back »
      const borne = (v: number) => Math.min(1, Math.max(0, v));
      // La couche de points attend la fin de la plus ancienne année en cours.
      const filtrePoints = () => {
        const an = annees.length ? Math.min(...annees.map((a) => a.an)) - 1 : cible;
        (lvPoints as unknown as { filter: FeatureFilter }).filter = new FeatureFilter({ where: `annee <= ${an}` });
      };
      const dessiner = (now: number) => {
        rafEffets = 0;
        if (!toile || detruit) return;
        const ctx = toile.getContext("2d");
        if (!ctx) return;
        const dpr = window.devicePixelRatio || 1;
        const w = toile.clientWidth, h = toile.clientHeight;
        if (toile.width !== Math.round(w * dpr) || toile.height !== Math.round(h * dpr)) {
          toile.width = Math.round(w * dpr);
          toile.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const avant = annees.length;
        annees = annees.filter((a) => now < a.fin);
        if (annees.length !== avant) filtrePoints();

        // Le vent : il monte en 0,4 s au départ de la lecture et s'efface en 0,8 s à l'arrêt.
        const dt = Math.min(50, avantVent ? now - avantVent : 16);
        avantVent = now;
        forceVent = borne(forceVent + (vent ? dt / 400 : -dt / 800));
        if (forceVent > 0) {
          if (filets.length === 0) {
            filets = Array.from({ length: 30 }, () => ({ x: Math.random() * w, y0: Math.random() * h, v: 0.09 + Math.random() * 0.08, ph: Math.random() * 6, trace: [] }));
          }
          ctx.lineCap = "round";
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = "#ffffff";
          for (const f of filets) {
            f.x += f.v * dt;
            if (f.x > w + 60) {
              f.x = -60;
              f.y0 = Math.random() * h;
              f.trace = [];
            }
            f.trace.push([f.x, f.y0 + Math.sin(f.x / 90 + f.ph) * 10]);
            if (f.trace.length > 22) f.trace.shift();
            for (let i = 1; i < f.trace.length; i++) {
              ctx.globalAlpha = (i / f.trace.length) * 0.45 * forceVent;
              ctx.beginPath();
              ctx.moveTo(f.trace[i - 1][0], f.trace[i - 1][1]);
              ctx.lineTo(f.trace[i][0], f.trace[i][1]);
              ctx.stroke();
            }
          }
          ctx.globalAlpha = 1;
        } else {
          filets = [];
        }

        // La mise en service : éclat, anneau, puis le point.
        if (annees.length && vue.scale > PRES) {
          const recalculer = cameraVue !== camera;
          cameraVue = camera;
          for (const a of annees) {
            for (const f of a.feux) {
              const k = Math.min(1, (now - a.debut - f.retard) / ALLUMAGE);
              if (k <= 0) continue;
              if (recalculer || Number.isNaN(f.x)) {
                const s = vue.toScreen(f.pt);
                f.x = s ? s.x : NaN;
                f.y = s ? s.y : NaN;
              }
              if (Number.isNaN(f.x)) continue;
              ctx.globalAlpha = (1 - k) * 0.7;
              ctx.strokeStyle = f.c;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(f.x, f.y, 4 + 7 * facile(k), 0, 2 * Math.PI);
              ctx.stroke();
              const p = borne(k / 0.35);
              if (k < 0.3) {
                ctx.globalAlpha = (1 - k / 0.3) * 0.6;
                ctx.fillStyle = "#ffffff";
                ctx.beginPath();
                ctx.arc(f.x, f.y, 3 * p + 2, 0, 2 * Math.PI);
                ctx.fill();
              }
              ctx.globalAlpha = 1;
              ctx.beginPath();
              ctx.arc(f.x, f.y, Math.max(0, 4 * retour(p)), 0, 2 * Math.PI);
              ctx.fillStyle = f.c;
              ctx.fill();
              ctx.lineWidth = 0.8;
              ctx.strokeStyle = "rgba(20,20,20,.55)";
              ctx.stroke();
            }
          }
        }
        if (annees.length || forceVent > 0) rafEffets = requestAnimationFrame(dessiner);
      };
      const relancer = () => {
        if (!rafEffets) {
          avantVent = 0;
          rafEffets = requestAnimationFrame(dessiner);
        }
      };

      ventRef.current = (actif) => {
        vent = actif;
        if (actif) relancer();
      };

      filtresRef.current = (an, anime = false) => {
        const ou = `annee <= ${an}`;
        (lvEol as unknown as { filter: FeatureFilter }).filter = new FeatureFilter({ where: ou });
        (lvParcs as unknown as { filter: FeatureFilter }).filter = new FeatureFilter({ where: `annee_debut <= ${an}` });
        cible = an;
        // Retour en arrière ou saut : rien ne s'allume, les années en cours s'arrêtent.
        if (!anime) annees = [];
        const t = anime && toile && vue.scale > PRES ? (parAnAllume[an] ?? []) : [];
        if (t.length) {
          // Les éoliennes s'allument au hasard dans l'année, plus étalées les années chargées
          // (comme la lecture, qui y reste plus longtemps).
          const etalement = 200 + 500 * Math.sqrt(t.length / maxParAn);
          const sol = vue.groundView.elevationSampler;
          const debut = performance.now();
          annees.push({
            an,
            debut,
            fin: debut + etalement + ALLUMAGE,
            feux: t.map((x) => {
              const p = new Point({ longitude: x.lon, latitude: x.lat });
              return { pt: sol?.queryElevation(p) ?? p, c: cfg.eras[Math.max(0, epoque(cfg, x.annee))].color, retard: Math.random() * etalement, x: NaN, y: NaN };
            }),
          });
        }
        filtrePoints();
        if (annees.length) relancer();
        else if (forceVent === 0 && toile) {
          cancelAnimationFrame(rafEffets);
          rafEffets = 0;
          toile.getContext("2d")?.clearRect(0, 0, toile.width, toile.height);
        }
      };

      mrcRef.current = (an, visible) => {
        mrcLayer.visible = visible;
        if (!visible) return;
        const parMrc: Record<string, number> = {};
        for (const x of eols) if (x.annee <= an) parMrc[x.mrc] = (parMrc[x.mrc] ?? 0) + x.kw / 1000;
        mrcLayer.renderer = {
          type: "class-breaks",
          valueExpression: `var d = ${JSON.stringify(parMrc)}; var k = $feature.code; return IIf(HasKey(d, k), d[k], 0);`,
          defaultSymbol: { type: "simple-fill", color: [0, 0, 0, 0], outline: { color: [255, 255, 255, 0.35], width: 0.5 } },
          classBreakInfos: PALIERS.map((p) => ({
            minValue: p.min,
            maxValue: p.max,
            symbol: { type: "simple-fill", color: p.color, outline: { color: [255, 255, 255, 0.6], width: 0.6 } },
          })),
        } as unknown as FeatureLayer["renderer"];
      };

      // Clic : une éolienne (point ou modèle) ouvre une bulle.
      vue.on("click", async (ev) => {
        const r = await vue.hitTest(ev, { include: [eolLayer, points] });
        const hit = r.results.find((x) => x.type === "graphic") as { graphic: { attributes: Record<string, unknown> } } | undefined;
        if (!hit) {
          setBulle(null);
          return;
        }
        const a = hit.graphic.attributes;
        setBulle({
          x: ev.x,
          y: ev.y,
          titre: String(a.parc),
          parc: String(a.parc),
          lignes: [
            `${fr ? "Mise en service" : "Commissioned"} : ${a.annee}`,
            `${fr ? "Hauteur en bout de pale" : "Tip height"} : ${fmt(Number(a.hauteur_totale_m), lang)} m`,
            `${a.modele} · ${fmt(Number(a.puissance_kw) / 1000, lang, 1)} MW`,
          ],
        });
      });
      vue.on("drag", () => setBulle(null));

      reactiveUtils.watch(
        () => vue.scale,
        (sc) => setProche(sc < ECHELLE_3D),
        { initial: true },
      );

      await vue.goTo({ target: ensemble, tilt: 38, heading: 0 }, { animate: false });
      setEoliennes(eols);
      setParcs(lesParcs);
      filtresRef.current(y1);
      setEtat("pret");
    })().catch((err) => {
      console.error(err);
      if (!detruit) setEtat("erreur");
    });

    return () => {
      detruit = true;
      cancelAnimationFrame(rafEffets);
      window.removeEventListener("resize", surRedim);
      vue.destroy();
      vueRef.current = null;
    };
    // La scène se monte une fois ; la langue ne change pas sans recharger la page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Un parc choisi plus bas dans la liste : on remonte à sa fiche.
  useEffect(() => {
    corpsRef.current?.scrollTo({ top: 0, behavior: reduit ? "auto" : "smooth" });
  }, [parcChoisi, onglet, reduit]);

  // ---------------------------------------------------------------- l'année
  // Un an de plus (lecture, flèche, glisser) : les éoliennes de l'année s'allument.
  // Au départ de la lecture, la première année s'allume aussi. Sinon (retour,
  // saut, animations réduites), elles apparaissent d'un coup.
  const anPrecRef = useRef(annee);
  const allumerDepartRef = useRef(false);
  useEffect(() => {
    if (etat !== "pret") return;
    const anime = !reduit && (annee === anPrecRef.current + 1 || allumerDepartRef.current);
    allumerDepartRef.current = false;
    anPrecRef.current = annee;
    filtresRef.current(annee, anime);
  }, [annee, etat, reduit]);

  // Le vent souffle sur la carte pendant la lecture (sauf animations réduites).
  useEffect(() => {
    if (etat !== "pret") return;
    ventRef.current(lecture && !reduit);
  }, [lecture, etat, reduit]);

  useEffect(() => {
    if (etat !== "pret") return;
    mrcRef.current(annee, onglet === "ou");
  }, [annee, onglet, etat]);

  // ---------------------------------------------------------------- chiffres
  const parAn = useMemo(() => {
    const t: Array<{ n: number; mw: number }> = [];
    for (let a = y0; a <= y1; a++) {
      const en = eoliennes.filter((x) => x.annee === a);
      t.push({ n: en.length, mw: en.reduce((s, x) => s + x.kw, 0) / 1000 });
    }
    return t;
  }, [eoliennes, y0, y1]);
  const maxN = Math.max(1, ...parAn.map((p) => p.n));

  const stats = useMemo(() => {
    const en = eoliennes.filter((x) => x.annee <= annee);
    const mw = en.reduce((s, x) => s + x.kw, 0) / 1000;
    const regions: Record<string, number> = {};
    const mrcs: Record<string, { nom: string; region: string; mw: number }> = {};
    for (const x of en) {
      regions[x.region] = (regions[x.region] ?? 0) + x.kw / 1000;
      const m = (mrcs[x.mrc] ??= { nom: x.mrcNom, region: x.region, mw: 0 });
      m.mw += x.kw / 1000;
    }
    return {
      n: en.length,
      mw,
      regions: Object.entries(regions).sort((a, b) => b[1] - a[1]),
      mrcs: Object.values(mrcs).sort((a, b) => b.mw - a.mw),
    };
  }, [eoliennes, annee]);

  const epoques = useMemo(
    () => cfg.eras.map((era, i) => ({ ...era, debut: i === 0 ? y0 : cfg.eras[i - 1].until + 1 })),
    [cfg.eras, y0],
  );

  // Château Frontenac (hauteur architecturale, CTBUH) : le repère de l'onglet « La taille ».
  const hChateau = cfg.references[0].height;

  const taille = useMemo(() => {
    if (!eoliennes.length) return null;
    const annees = [...new Set(eoliennes.map((x) => x.annee))].sort((a, b) => a - b);
    const premiere = annees[0], derniere = annees[annees.length - 1];
    // Une éolienne par époque : la plus haute de l'année qui marque l'époque.
    const jalons = [premiere, 2006, 2013, derniere].map((an) => {
      const t = eoliennes.filter((x) => x.annee === an).sort((a, b) => b.h - a.h)[0];
      return { an, h: t.h, rotor: t.rotor, parc: t.parc };
    });
    const plusHaute = [...eoliennes].sort((a, b) => b.h - a.h)[0];
    // « Ce que l'on gagne » : le parc de la première éolienne jalon contre celui de la dernière.
    // Puissance d'une éolienne = puissance du parc cette année-là ÷ nombre d'éoliennes.
    const parc = (j: { parc: string; an: number }) => {
      const t = eoliennes.filter((x) => x.parc === j.parc && x.annee === j.an);
      return { n: t.length, mw: t.reduce((s, x) => s + x.kw, 0) / 1000 };
    };
    const j0 = jalons[0], j1 = jalons[jalons.length - 1];
    const p0 = parc(j0), p1 = parc(j1);
    const mw0 = p0.mw / p0.n, mw1 = p1.mw / p1.n;
    // Éoliennes de la dernière année pour la puissance du premier parc.
    const n1 = Math.round(p0.mw / mw1);
    const gains = {
      an0: j0.an,
      an1: j1.an,
      h0: j0.h,
      h1: j1.h,
      haute: j1.h / j0.h,
      elec: Math.round(mw1 / mw0),
      foyers0: deuxChiffres(mw0 * FOYERS_PAR_MW),
      foyers1: deuxChiffres(mw1 * FOYERS_PAR_MW),
      n0: p0.n,
      n1,
      moins: Math.round(p0.n / n1),
    };
    return { jalons, plusHaute, gains };
  }, [eoliennes]);

  const ere = (an: number) => cfg.eras[Math.max(0, epoque(cfg, an))];
  const parcsTries = useMemo(() => [...parcs].sort((a, b) => b.mw - a.mw), [parcs]);
  const fiche = parcChoisi ? parcs.find((p) => p.nom === parcChoisi) : null;

  // ---------------------------------------------------------------- la lecture
  // La tête de lecture avance en continu ; chaque année dure selon le nombre
  // d'éoliennes mises en service (une année vide passe vite).
  const teteRef = useRef<HTMLDivElement | null>(null);
  const faitRef = useRef<HTMLDivElement | null>(null);
  const barresRef = useRef<HTMLDivElement | null>(null);
  const anneeRef = useRef(annee);
  const departRef = useRef(false);
  const [survol, setSurvol] = useState<number | null>(null);
  const N = y1 - y0 + 1;

  useEffect(() => {
    anneeRef.current = annee;
  }, [annee]);

  /** Position de l'année `t` (décimale) sur la frise, en % de sa largeur. */
  const pos = (t: number) => ((t - y0 + 0.5) / N) * 100;
  const placer = (t: number) => {
    const x = `${pos(t)}%`;
    if (teteRef.current) teteRef.current.style.left = x;
    if (faitRef.current) faitRef.current.style.width = x;
  };

  // Hors lecture, la tête glisse jusqu'à l'année choisie.
  useEffect(() => {
    if (!lecture) placer(annee);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [annee, lecture, etat]);

  useEffect(() => {
    if (!lecture) return;
    if (reduit) {
      const t = window.setInterval(() => {
        const a = anneeRef.current + 1;
        anneeRef.current = a;
        setAnnee(a);
        if (a >= y1) setLecture(false);
      }, 800);
      return () => window.clearInterval(t);
    }
    const tete = teteRef.current, fait = faitRef.current;
    if (!tete || !fait) return;
    const duree = (an: number) => {
      const n = parAn[an - y0]?.n ?? 0;
      return n ? 380 + 820 * Math.sqrt(n / maxN) : 240;
    };
    // Tout le parcours est connu d'avance : des points [instant (ms), année].
    // Au départ d'une relecture, une courte pause : la tête attend à la fin,
    // les barres se vident, puis elle repart du début.
    const debut = anneeRef.current;
    const pause = departRef.current ? 380 : 0;
    const points: Array<[number, number]> = pause ? [[0, y1], [pause, y1], [pause, debut]] : [[0, debut]];
    let total = pause;
    for (let a = debut; a < y1; a++) {
      total += duree(a + 1);
      points.push([total, a + 1]);
    }
    const anneeA = (ms: number) => {
      if (ms >= total) return y1;
      let i = points.length - 2;
      while (i > 0 && points[i][0] > ms) i--;
      const [m0, a0] = points[i], [m1, a1] = points[i + 1];
      return m1 > m0 ? a0 + ((ms - m0) / (m1 - m0)) * (a1 - a0) : a1;
    };

    // La tête et la piste avancent par `transform`, animées par le navigateur
    // hors du thread principal : elles restent fluides même quand le SDK
    // bloque ce thread (lecture GPU à chaque année, environ 80 ms). La tête
    // prend la largeur de la frise, pour qu'un % de translation soit un % de la frise.
    tete.style.left = "0";
    tete.style.width = "100%";
    fait.style.width = "100%";
    const options: KeyframeAnimationOptions = { duration: total, fill: "forwards", easing: "linear" };
    const animTete = tete.animate(points.map(([ms, a]) => ({ offset: ms / total, transform: `translateX(${pos(a)}%)` })), options);
    const animFait = fait.animate(points.map(([ms, a]) => ({ offset: ms / total, transform: `scaleX(${pos(a) / 100})` })), options);

    // L'année affichée suit l'horloge de l'animation.
    let raf = 0;
    const suivre = () => {
      const ms = Number(animTete.currentTime ?? 0);
      if (ms >= total) {
        setAnnee(y1);
        setLecture(false);
        return;
      }
      const an = Math.round(anneeA(ms));
      if (ms >= pause && an !== anneeRef.current) {
        anneeRef.current = an;
        setAnnee(an);
      }
      raf = requestAnimationFrame(suivre);
    };
    raf = requestAnimationFrame(suivre);

    return () => {
      cancelAnimationFrame(raf);
      // La tête reste où l'animation l'a laissée, sans transition, puis glisse
      // jusqu'à l'année choisie (effet « Hors lecture » ci-dessus).
      const t = anneeA(Math.min(total, Number(animTete.currentTime ?? total)));
      tete.style.transition = fait.style.transition = "none";
      tete.style.width = "";
      tete.style.left = `${pos(t)}%`;
      fait.style.width = `${pos(t)}%`;
      animTete.cancel();
      animFait.cancel();
      void tete.offsetWidth;
      tete.style.transition = fait.style.transition = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lecture]);

  const lancer = () => {
    if (lecture) return setLecture(false);
    departRef.current = annee >= y1;
    if (departRef.current) {
      allumerDepartRef.current = true;
      anneeRef.current = y0;
      setAnnee(y0);
    }
    setLecture(true);
  };

  const choisirAnnee = (an: number) => {
    setLecture(false);
    setAnnee(Math.min(y1, Math.max(y0, an)));
  };
  const indice = (clientX: number) => {
    const r = barresRef.current!.getBoundingClientRect();
    return Math.min(N - 1, Math.max(0, Math.floor(((clientX - r.left) / r.width) * N)));
  };
  const clavier = (e: React.KeyboardEvent) => {
    const k = e.key;
    let a: number | null = null;
    if (k === "ArrowRight" || k === "ArrowUp") a = annee + 1;
    else if (k === "ArrowLeft" || k === "ArrowDown") a = annee - 1;
    else if (k === "Home") a = y0;
    else if (k === "End") a = y1;
    else if (k === " ") {
      e.preventDefault();
      return lancer();
    }
    if (a === null) return;
    e.preventDefault();
    choisirAnnee(a);
  };

  const choisirOnglet = (o: Onglet) => {
    setOnglet(o);
    setBulle(null);
    if (o !== "parc" && parcChoisi) {
      setParcChoisi(null);
      allerRef.current(null);
    }
  };

  const ouvrirParc = (nom: string | null) => {
    setBulle(null);
    setParcChoisi(nom);
    setOnglet("parc");
    if (!nom) return allerRef.current(null);
    const p = parcs.find((x) => x.nom === nom);
    if (!p) return;
    if (annee < p.y1) choisirAnnee(y1);
    allerRef.current(p);
  };

  // « La taille » : la dernière éolienne jalon atteinte par la ligne du temps.
  const jalon = taille ? (taille.jalons.filter((j) => j.an <= annee).pop() ?? taille.jalons[0]) : null;
  const fois = jalon ? jalon.h / hChateau : 0;

  // « Les régions » : part des deux premières régions. L'électricité estimée est
  // proportionnelle aux MW : la part en puissance est aussi la part en électricité.
  const deux = stats.regions.length > 1;
  const part = stats.mw ? (100 * (stats.regions[0]?.[1] ?? 0) + 100 * (stats.regions[1]?.[1] ?? 0)) / stats.mw : 0;
  const tetes = stats.regions.slice(0, 2).map((r) => (fr ? avecArticle(r[0]) : r[0]));

  const dAn = parAn[annee - y0]?.n ?? 0;
  const vSurvol = survol === null ? null : parAn[survol];

  return (
    <div className={`eol relative w-full overflow-hidden rounded-xl bg-[#0d1418] ${fill ? "h-full" : "h-[78vh] min-h-[520px]"}`} aria-label={label}>
      <style>{CSS}</style>
      <div ref={conteneurRef} className="absolute inset-0" />
      {/* Mise en service et vent : par-dessus la scène, sous les panneaux, sans capter la souris. */}
      <canvas ref={toileRef} className="eol-effets" aria-hidden="true" />

      {etat !== "pret" && (
        <p className="eol-attente">
          {etat === "erreur" ? errorLabel : fr ? "Chargement de la scène 3D…" : "Loading the 3D scene…"}
        </p>
      )}

      {etat === "pret" && (
        <>
          {/* ------------------------------------------------------ panneau */}
          <aside className="eol-panneau" aria-label={fr ? "Le Québec éolien" : "Québec wind power"}>
            {/* Bandeau : un parc éolien illustré, les pales tournent en boucle ; l'affiche seule si l'on réduit les animations. */}
            <div className="hero" aria-hidden="true">
              {reduit ? (
                // eslint-disable-next-line @next/next/no-img-element -- image d'affiche statique, déjà optimisée
                <img src={cfg.header.poster} alt="" className="anim" />
              ) : (
                <video className="anim" autoPlay muted loop playsInline preload="auto" poster={cfg.header.poster}>
                  <source src={cfg.header.webm} type="video/webm" />
                  <source src={cfg.header.mp4} type="video/mp4" />
                </video>
              )}
            </div>
            <header>
              <button
                type="button"
                className="info"
                aria-haspopup="dialog"
                aria-label={fr ? "À propos de la carte" : "About the map"}
                title={fr ? "À propos de la carte" : "About the map"}
                onClick={() => infoRef.current?.showModal()}
              >
                <svg viewBox="0 0 14 14" aria-hidden="true">
                  <circle cx="7" cy="3.2" r="1.25" />
                  <rect x="5.9" y="5.6" width="2.2" height="6.4" rx="1.1" />
                </svg>
              </button>
              <h2>{fr ? "Le Québec éolien" : "Québec wind power"}</h2>
              <span className="sub">
                {fr ? `${fmt(eoliennes.length, lang)} éoliennes en 3D, à l'échelle · ${y0}–${y1}` : `${fmt(eoliennes.length, lang)} wind turbines in 3D, to scale · ${y0}–${y1}`}
              </span>
            </header>
            <nav className="onglets" role="tablist">
              {(
                [
                  ["taille", fr ? "La taille" : "Size"],
                  ["parc", fr ? "Les parcs" : "Wind farms"],
                  ["ou", fr ? "Les régions" : "Regions"],
                ] as Array<[Onglet, string]>
              ).map(([id, txt], i) => (
                <button key={id} role="tab" aria-selected={onglet === id} className={onglet === id ? "on" : ""} onClick={() => choisirOnglet(id)}>
                  <i>{i + 1}</i>
                  {txt}
                </button>
              ))}
            </nav>

            <div className="corps" ref={corpsRef}>
              {onglet === "taille" && taille && jalon && (
                <>
                  <h3>{fr ? "Des éoliennes toujours plus grandes" : "Ever-taller turbines"}</h3>
                  <p>
                    {fr ? (
                      <>
                        Une éolienne de {jalon.an} : <b>{fmt(fois, lang, 1)} Château{fois >= 2 ? "x" : ""} Frontenac</b>.
                      </>
                    ) : (
                      <>
                        A {jalon.an} turbine: <b>{fmt(fois, lang, 1)}× the Château Frontenac</b>.
                      </>
                    )}
                  </p>
                  <Silhouettes jalons={taille.jalons} annee={annee} hChateau={hChateau} lang={lang} ere={ere} />
                  {/* Ce que l'on gagne en grandissant : la conclusion en gras, l'explication dessous. */}
                  <div className="gains">
                    {fr ? (
                      <>
                        <div>
                          <b>{fmt(taille.gains.haute, lang, 1)} fois plus haute.</b> Une éolienne de {taille.gains.an1} mesure {fmt(taille.gains.h1, lang)} m ; en{" "}
                          {taille.gains.an0}, {fmt(taille.gains.h0, lang)} m.
                        </div>
                        <div>
                          <b>{fmt(taille.gains.elec, lang)} fois plus d&apos;électricité.</b> Une seule éolienne de {taille.gains.an1} alimente environ{" "}
                          {fmt(taille.gains.foyers1, lang)} foyers ; en {taille.gains.an0}, environ {fmt(taille.gains.foyers0, lang)}.
                        </div>
                        <div>
                          <b>{fmt(taille.gains.moins, lang)} fois moins d&apos;éoliennes pour la même électricité.</b> Un parc de {fmt(taille.gains.n0, lang)}{" "}
                          éoliennes en {taille.gains.an0} n&apos;en compterait plus que {fmt(taille.gains.n1, lang)} avec celles de {taille.gains.an1} : moins
                          de place au sol.
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <b>{fmt(taille.gains.haute, lang, 1)} times taller.</b> A {taille.gains.an1} turbine stands {fmt(taille.gains.h1, lang)} m tall; in{" "}
                          {taille.gains.an0}, {fmt(taille.gains.h0, lang)} m.
                        </div>
                        <div>
                          <b>{fmt(taille.gains.elec, lang)} times more electricity.</b> A single {taille.gains.an1} turbine powers about{" "}
                          {fmt(taille.gains.foyers1, lang)} homes; in {taille.gains.an0}, about {fmt(taille.gains.foyers0, lang)}.
                        </div>
                        <div>
                          <b>{fmt(taille.gains.moins, lang)} times fewer turbines for the same electricity.</b> A wind farm of {fmt(taille.gains.n0, lang)}{" "}
                          turbines in {taille.gains.an0} would need only {fmt(taille.gains.n1, lang)} of the {taille.gains.an1} ones: less land used.
                        </div>
                      </>
                    )}
                  </div>
                  <button type="button" className="action" onClick={() => ouvrirParc(taille.plusHaute.parc)}>
                    {fr ? "Voir la plus haute en 3D →" : "See the tallest in 3D →"}
                  </button>
                </>
              )}

              {onglet === "parc" && (
                <>
                  {fiche && (
                    <div className="fiche">
                      <button type="button" className="retour" onClick={() => ouvrirParc(null)}>
                        ← {fr ? "Tous les parcs" : "All wind farms"}
                      </button>
                      <h3>{fiche.nom}</h3>
                      <span className="lieu">
                        {fiche.mrc} · {fiche.region}
                      </span>
                      <dl>
                        <dt>{fr ? "Éoliennes" : "Turbines"}</dt>
                        <dd>{fmt(fiche.n, lang)}</dd>
                        <dt>{fr ? "Puissance" : "Capacity"}</dt>
                        <dd>{fmt(fiche.mw, lang, fiche.mw < 10 ? 1 : 0)} MW</dd>
                        <dt>{fr ? "Foyers (équivalent)" : "Homes (equivalent)"}</dt>
                        <dd>≈ {fmt(deuxChiffres(fiche.mw * FOYERS_PAR_MW), lang)}</dd>
                        <dt>{fr ? "Mise en service" : "Commissioned"}</dt>
                        <dd>{fiche.y0 === fiche.y1 ? fiche.y0 : `${fiche.y0}–${fiche.y1}`}</dd>
                        <dt>{fr ? "Hauteur max." : "Max. height"}</dt>
                        <dd>{fmt(fiche.hmax, lang)} m</dd>
                      </dl>
                    </div>
                  )}
                  <h3>{fr ? `Les ${parcs.length} parcs, par puissance` : `The ${parcs.length} wind farms, by capacity`}</h3>
                  <ul className="liste">
                    {parcsTries.map((p) => (
                      <li key={p.nom}>
                        <button type="button" className={p.nom === parcChoisi ? "on" : ""} onClick={() => ouvrirParc(p.nom)}>
                          <span className="nom">
                            {p.nom} <small>{p.y0}</small>
                          </span>
                          <span className="val">{fmt(p.mw, lang, p.mw < 10 ? 1 : 0)} MW</span>
                          <span className="barre" style={{ width: `${(p.mw / parcsTries[0].mw) * 100}%`, background: ere(p.y0).color }} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {onglet === "ou" && (
                <>
                  <h3>{fr ? "Où sont les éoliennes" : "Where the turbines are"}</h3>
                  {stats.regions.length > 0 && (
                    <p>
                      {fr ? (
                        <>
                          En {annee},{" "}
                          <b>
                            {deux ? "deux régions produisent" : "une région produit"} {fmt(part, lang)} % de l&apos;électricité éolienne du Québec
                          </b>{" "}
                          : {tetes.join(" et ")}.
                        </>
                      ) : (
                        <>
                          In {annee},{" "}
                          <b>
                            {deux ? "two regions produce" : "one region produces"} {fmt(part, lang)}% of Québec&apos;s wind electricity
                          </b>
                          : {tetes.join(" and ")}.
                        </>
                      )}
                    </p>
                  )}
                  <div className="legende">
                    <span className="q">{fr ? "Sur la carte : MW installés par MRC" : "On the map: MW installed per RCM"}</span>
                    {PALIERS.map((p, i) => (
                      <span key={p.min}>
                        <i style={{ background: p.color }} />
                        {i === PALIERS.length - 1 ? `${fr ? "plus de" : "over"} ${p.min}` : `${i === 0 ? 0 : p.min}–${p.max}`}
                      </span>
                    ))}
                  </div>
                  <h4>{fr ? "Par région" : "By region"}</h4>
                  <ul className="liste regions">
                    {stats.regions.map(([r, v]) => (
                      <li key={r}>
                        <div>
                          <span className="nom">{r}</span>
                          <span className="val">{fmt(v, lang)} MW</span>
                          <span className="barre" style={{ width: `${(v / stats.regions[0][1]) * 100}%`, background: "#e87a3c" }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                  <h4>{fr ? "Les cinq MRC en tête" : "The top five RCMs"}</h4>
                  <ol className="top">
                    {stats.mrcs.slice(0, 5).map((m) => (
                      <li key={m.nom}>
                        <span>{m.nom}</span>
                        <b>{fmt(m.mw, lang)} MW</b>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>
          </aside>

          {/* ------------------------------------------------ ligne du temps */}
          <div className={`eol-temps${lecture ? "" : " glisse"}`}>
            <button type="button" className="lire" onClick={lancer} aria-label={lecture ? "Pause" : fr ? "Lancer" : "Play"}>
              {lecture ? (
                <svg viewBox="0 0 14 14" aria-hidden="true">
                  <rect x="2.5" y="1.5" width="3.4" height="11" rx="1" />
                  <rect x="8.1" y="1.5" width="3.4" height="11" rx="1" />
                </svg>
              ) : (
                <svg viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M3.5 1.8v10.4a.6.6 0 0 0 .9.5l8.3-5.2a.6.6 0 0 0 0-1L4.4 1.3a.6.6 0 0 0-.9.5Z" />
                </svg>
              )}
            </button>
            <Odometre an={annee} anime={!reduit} />
            <div
              className="frise"
              role="slider"
              tabIndex={0}
              aria-label={fr ? "Année de mise en service" : "Commissioning year"}
              aria-valuemin={y0}
              aria-valuemax={y1}
              aria-valuenow={annee}
              aria-valuetext={`${annee} : ${fmt(stats.n, lang)} ${fr ? "éoliennes" : "turbines"}`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                choisirAnnee(y0 + indice(e.clientX));
              }}
              onPointerMove={(e) => {
                const i = indice(e.clientX);
                if (e.currentTarget.hasPointerCapture(e.pointerId)) choisirAnnee(y0 + i);
                if (e.pointerType === "mouse") setSurvol(i);
              }}
              onPointerLeave={() => setSurvol(null)}
              onKeyDown={clavier}
            >
              <div className="barres" ref={barresRef}>
                {parAn.map((p, i) => {
                  const a = y0 + i;
                  return (
                    <div
                      key={a}
                      className={`col${p.n ? "" : " vide"}${a <= annee ? " passe" : ""}${a === annee ? " cur" : ""}`}
                      style={{ ["--c" as string]: ere(a).color, ["--h" as string]: `${(p.n / maxN) * 100}%` }}
                    >
                      <span className="fantome" />
                      <span className="plein" />
                      <span className="point" />
                      <span className="val">{p.n ? fmt(p.n, lang) : ""}</span>
                    </div>
                  );
                })}
              </div>
              <div className="piste">
                <div className="fait" ref={faitRef} />
              </div>
              <div className="tete" ref={teteRef} />
              <div className="eres">
                {epoques.map((e) => (
                  <div
                    key={e.until}
                    className={`ere${annee >= e.debut && annee <= e.until ? " on" : ""}`}
                    style={{ ["--c" as string]: e.color, flex: e.until - e.debut + 1 }}
                  >
                    <div className="txt">
                      <b>{e.debut}</b>
                      <i>{e.label[lang]}</i>
                    </div>
                  </div>
                ))}
              </div>
              <span className="fin">{y1}</span>
              {survol !== null && vSurvol && (
                <div className="infobulle" style={{ left: `clamp(70px, ${((survol + 0.5) / N) * 100}%, calc(100% - 70px))` }}>
                  <b>{y0 + survol}</b> ·{" "}
                  {vSurvol.n
                    ? `${fmt(vSurvol.n, lang)} ${fr ? "éoliennes" : "turbines"} · ${fmt(vSurvol.mw, lang)} MW`
                    : fr
                      ? "aucune mise en service"
                      : "none commissioned"}
                </div>
              )}
            </div>
            <div className="compteur">
              <Compteur n={stats.n} mw={stats.mw} ms={reduit ? 0 : 450} lang={lang} />
              <span className={`delta${dAn ? "" : " zero"}`} style={{ ["--c" as string]: ere(annee).color }}>
                {dAn ? (
                  <>
                    <i />+{fmt(dAn, lang)} {fr ? "en" : "in"} {annee}
                  </>
                ) : fr ? (
                  `aucune en ${annee}`
                ) : (
                  `none in ${annee}`
                )}
              </span>
            </div>
          </div>

          {/* ---------------------------------------------- à propos de la carte */}
          {/* Dialog natif : Échap, focus et fond gérés par le navigateur ; un clic sur le fond ferme. */}
          <dialog
            ref={infoRef}
            className="eol-info"
            aria-labelledby="eol-info-titre"
            onClick={(e) => {
              if (e.target === e.currentTarget) infoRef.current?.close();
            }}
          >
            <div className="tete-info">
              <h2 id="eol-info-titre">{fr ? "À propos de la carte" : "About the map"}</h2>
              <button type="button" className="fermer" aria-label={fr ? "Fermer" : "Close"} onClick={() => infoRef.current?.close()}>
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2 2l8 8M10 2l-8 8" />
                </svg>
              </button>
            </div>
            <div className="contenu">
              <section>
                <h3>{fr ? "Utiliser la carte" : "Using the map"}</h3>
                <ul>
                  {fr ? (
                    <>
                      <li>▶ Lancez la ligne du temps en bas : les parcs apparaissent année par année.</li>
                      <li>Zoomez sur un parc : les points font place aux éoliennes en 3D, à leur hauteur réelle.</li>
                      <li>Clic droit et glisser pour tourner autour d&apos;un parc.</li>
                    </>
                  ) : (
                    <>
                      <li>▶ Play the timeline below: wind farms appear year by year.</li>
                      <li>Zoom in on a wind farm: the dots give way to 3D turbines at their real height.</li>
                      <li>Right-click and drag to orbit a wind farm.</li>
                    </>
                  )}
                </ul>
              </section>
              <section>
                <h3>{fr ? "Ce que produit le vent" : "What the wind produces"}</h3>
                <dl>
                  <dt>{fr ? "Énergie" : "Energy"}</dt>
                  <dd>
                    {fr
                      ? "Puissance installée × 8 760 h × 35 %. Le facteur d'utilisation de 35 % est la valeur de référence d'Hydro-Québec et de la Régie de l'énergie."
                      : "Installed capacity × 8,760 h × 35%. The 35% capacity factor is the reference value used by Hydro-Québec and the Régie de l'énergie."}
                  </dd>
                  <dt>{fr ? "Foyers" : "Homes"}</dt>
                  <dd>
                    {fr
                      ? `${FOYERS_PAR_MW} foyers par MW : le ratio du gouvernement du Québec, qui compte 140 000 foyers pour les deux parcs Des Neiges de 400 MW (`
                      : `${FOYERS_PAR_MW} homes per MW: the Québec government's ratio, which counts 140,000 homes for the two 400 MW Des Neiges wind farms (`}
                    <a href={COMMUNIQUE} target="_blank" rel="noopener noreferrer">
                      {fr ? "communiqué du 31 mars 2026" : "news release, March 31, 2026"}
                    </a>
                    ).
                  </dd>
                </dl>
                <p>{fr ? "Ce sont des estimations, arrondies à deux chiffres." : "These are estimates, rounded to two significant figures."}</p>
              </section>
              <section>
                <h3>{fr ? "La taille" : "Size"}</h3>
                <p>
                  {fr ? "Bâtiments de référence : hauteur architecturale du CTBUH (" : "Reference buildings: CTBUH architectural height ("}
                  {cfg.references.map((r) => `${r.name[lang]} ${fmt(r.height, lang, r.height % 1 ? 1 : 0)} m`).join(", ")}).
                </p>
                <p>
                  {fr
                    ? `Ce que l'on gagne : la puissance d'une éolienne est celle de son parc divisée par le nombre d'éoliennes ; les foyers suivent le même ratio que plus haut (${FOYERS_PAR_MW} par MW). « Même énergie » : autant de puissance que Le Nordais (Cap-Chat, 75 éoliennes, 1998) avec des éoliennes de 2022 ; une fondation par éolienne.`
                    : `What is gained: a turbine's capacity is its wind farm's capacity divided by its number of turbines; homes use the same ratio as above (${FOYERS_PAR_MW} per MW). "Same electricity": as much capacity as Le Nordais (Cap-Chat, 75 turbines, 1998) with 2022 turbines; one foundation per turbine.`}
                </p>
              </section>
              {lab.note && (
                <section>
                  <h3>{fr ? "Les données" : "The data"}</h3>
                  <p>{lab.note[lang]}</p>
                </section>
              )}
              <section>
                <h3>{fr ? "La chaîne" : "The pipeline"}</h3>
                <p>
                  {fr
                    ? "ArcGIS Pro (préparation, symbologie 3D) → ArcGIS Location Platform (couche hébergée et scène web) → SDK JavaScript d'ArcGIS dans ce site."
                    : "ArcGIS Pro (preparation, 3D symbology) → ArcGIS Location Platform (hosted layer and web scene) → ArcGIS Maps SDK for JavaScript in this site."}
                </p>
              </section>
              <section>
                <h3>Sources</h3>
                <ul>
                  {lab.attribution[lang].split(" · ").map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </section>
            </div>
          </dialog>

          {proche && <span className="eol-echelle">{fr ? "Éoliennes à l'échelle réelle · modèle 3D Esri" : "Turbines at real scale · Esri 3D model"}</span>}

          {bulle && (
            <div className="eol-bulle" style={{ left: bulle.x + 12, top: bulle.y + 12 }}>
              <b>{bulle.titre}</b>
              {bulle.lignes.map((l) => (
                <span key={l}>{l}</span>
              ))}
              <button type="button" onClick={() => ouvrirParc(bulle.parc)}>
                {fr ? "Voir le parc →" : "See the wind farm →"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Une valeur affichée qui compte jusqu'à sa cible (ms = 0 : sans animation). */
function useCompte(cible: number, ms: number) {
  const [v, setV] = useState(cible);
  const vRef = useRef(cible);
  useEffect(() => {
    const v0 = vRef.current, t0 = performance.now();
    let raf = 0;
    const f = (now: number) => {
      const k = ms ? Math.min(1, (now - t0) / ms) : 1;
      vRef.current = v0 + (cible - v0) * (1 - (1 - k) ** 3);
      setV(vRef.current);
      if (k < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [cible, ms]);
  return v;
}

/**
 * Le compteur de la ligne du temps, qui compte jusqu'à sa nouvelle valeur.
 * Composant à part : son animation redessine ces deux lignes à chaque image,
 * pas toute la carte (c'était la cause des saccades pendant la lecture).
 */
function Compteur({ n, mw, ms, lang }: { n: number; mw: number; ms: number; lang: Locale }) {
  const nVu = useCompte(n, ms);
  const mwVu = useCompte(mw, ms);
  return (
    <>
      <b>{fmt(nVu, lang)}</b>
      <span className="tot">
        {lang === "fr" ? "éoliennes" : "turbines"} · {fmt(mwVu, lang)} MW
      </span>
    </>
  );
}

/** L'année de la ligne du temps : l'ancienne sort, la nouvelle entre (vers le haut si l'on avance). */
function Odometre({ an, anime }: { an: number; anime: boolean }) {
  const [vu, setVu] = useState<{ an: number; avant: number | null; sens: number }>({ an, avant: null, sens: 0 });
  if (vu.an !== an) setVu({ an, avant: anime ? vu.an : null, sens: Math.sign(an - vu.an) });
  return (
    <div className="an">
      {vu.avant !== null && (
        <span key={`s${vu.avant}-${vu.an}`} className="sort" style={{ ["--d" as string]: vu.sens > 0 ? -1 : 1 }}>
          {vu.avant}
        </span>
      )}
      <span key={vu.an} className={vu.avant !== null ? "entre" : undefined} style={{ ["--d" as string]: vu.sens > 0 ? 1 : -1 }}>
        {vu.an}
      </span>
    </div>
  );
}

// ------------------------------------------------------------ « La taille »
// Le Château Frontenac en silhouette, puis les quatre éoliennes jalons, qui
// poussent depuis le sol quand la ligne du temps atteint leur année. Tout est
// en mètres (y vers le haut), converti en unités du dessin par un repère.
type Repere = { E: number; X: (x: number) => number; Y: (y: number) => number };
type Pt = [number, number];
const repere = (cx: number, sol: number, E: number): Repere => ({ E, X: (x) => +(cx + x * E).toFixed(2), Y: (y) => +(sol - y * E).toFixed(2) });
const sPts = (m: Repere, a: Pt[]) => a.map(([x, y]) => `${m.X(x)},${m.Y(y)}`).join(" ");
const sP = (m: Repere, a: Pt[], cls = "s-bat") => `<polygon class="${cls}" points="${sPts(m, a)}"/>`;
const sL = (m: Repere, a: Pt[]) => `<polyline class="s-det" points="${sPts(m, a)}"/>`;
const sR = (m: Repere, x0: number, y0: number, x1: number, y1: number, cls?: string) =>
  sP(m, [[x0, y0], [x0, y1], [x1, y1], [x1, y0]], cls);

/** Le Château, de l'arrière vers l'avant : chaque pièce cache celles d'avant. */
function chateau(m: Repere) {
  const etages = (x0: number, x1: number, a: number, b: number, pas: number) => {
    let s = "";
    for (let y = a; y <= b; y += pas) s += sL(m, [[x0, y], [x1, y]]);
    return s;
  };
  const corps = (x0: number, x1: number, h: number, pas = 5) => sR(m, x0, 0, x1, h) + etages(x0, x1, 6, h - 4, pas);
  const tourelle = (x0: number, x1: number, h: number, pointe: number) => corps(x0, x1, h) + sP(m, [[x0 - 1, h], [(x0 + x1) / 2, pointe], [x1 + 1, h]]);
  let s = sR(m, -71, 50, -68, 66); // cheminée
  s += corps(-75, -58, 40) + sP(m, [[-76, 40], [-66.5, 62], [-57, 40]]) + sL(m, [[-66.5, 62], [-66.5, 42]]);
  s += corps(-58, -14, 36) + sP(m, [[-58, 36], [-55, 44], [-17, 44], [-14, 36]]);
  for (const x of [-50, -41, -32, -23]) s += sP(m, [[x - 3, 43], [x, 49], [x + 3, 43]]);
  s += corps(12, 50, 30) + sP(m, [[12, 30], [15, 38], [47, 38], [50, 30]]);
  for (const x of [34, 46]) s += sP(m, [[x - 2.5, 37], [x, 42], [x + 2.5, 37]]);
  s += corps(50, 62, 34) + sP(m, [[49, 34], [55.5, 47], [63, 34]]);
  s += tourelle(-21, -14, 38, 50) + tourelle(21, 29, 34, 45) + tourelle(38, 44, 32, 42);
  s += corps(-12, 12, 56, 4.5) + sL(m, [[-4, 0], [-4, 56]]) + sL(m, [[4, 0], [4, 56]]);
  s += sP(m, [[-11.5, 56], [0, 77], [11.5, 56]]) + sL(m, [[0, 77], [0, 57]]);
  for (const y of [59, 65]) s += sP(m, [[-2, y], [0, y + 4], [2, y]]);
  s += tourelle(-14, -9, 63, 71) + tourelle(9, 14, 63, 71);
  return s;
}

/**
 * Une éolienne vue de face : socle, mât tubulaire ombré avec sa porte, nacelle,
 * nez, trois pales au profil d'aile (corde maximale près du pied), bouts de pale
 * à la couleur de l'époque.
 */
function eolienne(m: Repere, j: { h: number; rotor: number }, c: string) {
  const d = j.rotor, r = d / 2, hub = j.h - r;
  const bw = Math.max(2.2, d * 0.03), tw = Math.max(1.3, d * 0.016);
  let s = sR(m, -bw * 1.9, 0, bw * 1.9, 1.4, "t-socle");
  s += sP(m, [[-bw, 0], [-tw, hub], [tw, hub], [bw, 0]], "t-mat");
  s += sR(m, -bw * 0.28, 1.4, bw * 0.28, 1.4 + Math.max(2.4, d * 0.03), "t-porte");
  s += `<rect class="t-mat" x="${m.X(-d * 0.042)}" y="${m.Y(hub + d * 0.034)}" width="${(d * 0.084 * m.E).toFixed(2)}" height="${(d * 0.062 * m.E).toFixed(2)}" rx="${(d * 0.012 * m.E).toFixed(2)}"/>`;
  // Profil de pale, de l'axe (0) au bout (1) : bord d'attaque (+) et bord de fuite (−), en fraction du rayon.
  const attaque: Pt[] = [[0.03, 0.022], [0.08, 0.024], [0.18, 0.03], [0.5, 0.022], [0.85, 0.012], [1, 0.004]];
  const fuite: Pt[] = [[1, -0.004], [0.85, -0.02], [0.5, -0.04], [0.22, -0.058], [0.12, -0.045], [0.08, -0.024], [0.03, -0.022]];
  const bout: Pt[] = [[0.88, 0.0105], [1, 0.004], [1, -0.004], [0.88, -0.018]];
  for (const a of [90, 210, 330]) {
    const t = (a * Math.PI) / 180, dx = Math.cos(t), dy = Math.sin(t);
    const pt = ([k, o]: Pt): Pt => [dx * r * k - dy * r * o, hub + dy * r * k + dx * r * o];
    s += sP(m, [...attaque, ...fuite].map(pt), "t-pale") + sP(m, bout.map(pt), "t-bout");
  }
  s += `<circle class="t-nez" cx="${m.X(0)}" cy="${m.Y(hub)}" r="${Math.max(1.2, d * 0.026 * m.E).toFixed(2)}"/>`;
  return `<g style="--c:${c}">${s}</g>`;
}

function Silhouettes({
  jalons,
  annee,
  hChateau: CH,
  lang,
  ere,
}: {
  jalons: Array<{ an: number; h: number; rotor: number }>;
  annee: number;
  hChateau: number;
  lang: Locale;
  ere: (an: number) => { color: string };
}) {
  const W = 336, E = 0.74, sol = 22 + 210 * E, H = sol + 16;
  const xs = [150, 191, 236, 277];
  // Rien n'est visible au premier rendu : à l'ouverture de l'onglet, les éoliennes poussent.
  const [monte, setMonte] = useState(false);
  useEffect(() => {
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setMonte(true));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, []);
  const mc = repere(64, sol, E);
  const vu = (an: number) => (monte && an <= annee ? " vu" : "");
  return (
    <svg
      className="silhouettes"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={lang === "fr" ? "Hauteurs comparées : le Château Frontenac et les éoliennes" : "Compared heights: the Château Frontenac and the turbines"}
    >
      <defs>
        <linearGradient id="t-g-mat" x1="0" x2="1">
          <stop offset="0" stopColor="#cfcbc2" />
          <stop offset=".38" stopColor="#f7f5f1" />
          <stop offset="1" stopColor="#aaa59b" />
        </linearGradient>
        <radialGradient id="t-g-nez" cx=".35" cy=".35" r=".75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#a9a49a" />
        </radialGradient>
      </defs>
      {/* Grille en mètres et repère pointillé à la hauteur du Château. */}
      {[50, 100, 150, 200].map((v) => (
        <line key={v} className="s-grid" x1={0} x2={W} y1={sol - v * E} y2={sol - v * E} />
      ))}
      <line className="s-ref" x1={0} x2={W} y1={sol - CH * E} y2={sol - CH * E} />
      <line className="s-sol" x1={0} x2={W} y1={sol} y2={sol} />
      <g dangerouslySetInnerHTML={{ __html: chateau(mc) }} />
      {jalons.map((j, i) => (
        <g
          key={j.an}
          className={`jalon${vu(j.an)}`}
          style={{ transformOrigin: `${xs[i]}px ${sol}px` }}
          dangerouslySetInnerHTML={{ __html: eolienne(repere(xs[i], sol, E), j, ere(j.an).color) }}
        />
      ))}
      {/* Les textes par-dessus les pales. */}
      {[50, 100, 150, 200].map((v) => (
        <text key={v} className="axe" x={W - 2} y={sol - v * E - 2}>
          {v} m
        </text>
      ))}
      <text className="val" x={64} y={mc.Y(CH) - 4}>
        {fmt(CH, lang)} m
      </text>
      <text className="nom" x={64} y={sol + 11}>
        Château Frontenac
      </text>
      {jalons.map((j, i) => {
        const m = repere(xs[i], sol, E);
        return (
          <g key={j.an} className={`jalon-txt${vu(j.an)}`}>
            <text className="mult" x={xs[i]} y={m.Y(j.h) - 14}>
              ×{fmt(j.h / CH, lang, 1)}
            </text>
            <text className="val" x={xs[i]} y={m.Y(j.h) - 4}>
              {fmt(j.h, lang)} m
            </text>
            <text className="nom" x={xs[i]} y={sol + 11}>
              {j.an}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const MONO = "var(--font-mono), ui-monospace, monospace";
const CSS = `
.eol { font-family: var(--font-sans), ui-sans-serif, system-ui, sans-serif; }
.eol .esri-view .esri-view-surface--inset-outline:focus::after { outline: none; }
.eol-effets { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 5; pointer-events: none; }
.eol-attente { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; margin: 0; color: rgba(255,255,255,.7); font-size: 14px; pointer-events: none; }
.eol button { font-family: inherit; }

/* ------------------------------------------------ le panneau (descend jusqu'en bas) */
.eol-panneau { position: absolute; z-index: 15; left: 10px; top: 10px; bottom: 26px; width: min(380px, 40%); display: flex; flex-direction: column;
  background: rgba(251,247,241,.97); border-radius: 18px; box-shadow: 0 10px 40px rgba(10,20,15,.35); color: #1d2421; overflow: hidden; }
/* En-tête : le bandeau animé (vidéo en boucle), puis le titre sur le crème. */
.eol-panneau .hero { position: relative; flex: none; height: 150px; overflow: hidden; background: linear-gradient(180deg, #f8d6b3 0%, #eab08a 45%, #8fa36b 70%, #6f8a57 100%); }
.eol-panneau .hero .anim { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.eol-panneau header { position: relative; padding: 16px 56px 10px 22px; }
/* Le bouton « i » : mode d'emploi, méthode et sources, dans une fenêtre. */
.eol-panneau .info { position: absolute; top: 18px; right: 18px; display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 1px solid rgba(14,26,21,.18); border-radius: 50%;
  background: #fff; color: #4a5a52; cursor: pointer; transition: background .2s, color .2s, border-color .2s; }
.eol-panneau .info:hover { background: #0e1a15; border-color: #0e1a15; color: #fff; }
.eol-panneau .info:focus-visible { outline: 2px solid #0e1a15; outline-offset: 2px; }
.eol-panneau .info svg { width: 14px; height: 14px; fill: currentColor; }
.eol-panneau h2 { margin: 0; font-size: 30px; line-height: 1.05; font-weight: 600; letter-spacing: -.03em; }
.eol-panneau .sub { display: block; margin-top: 5px; font-size: 12.5px; color: #4a5a52; }
.eol-panneau .onglets { display: flex; gap: 2px; margin: 4px 14px 6px; padding: 3px; border-radius: 999px; background: #ece6db; }
.eol-panneau .onglets button { flex: 1; border: 0; background: none; border-radius: 999px; padding: 7px 4px; font-size: 12.5px; font-weight: 600; color: #4a5a52; cursor: pointer; transition: background .35s, color .35s; white-space: nowrap; }
.eol-panneau .onglets button i { font-style: normal; font-size: 10.5px; opacity: .55; margin-right: 4px; font-family: ${MONO}; }
.eol-panneau .onglets button.on { background: #0e1a15; color: #fff; }
.eol-panneau .corps { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 8px 22px 18px; font-size: 13.5px; line-height: 1.5; }
.eol-panneau h3 { margin: 10px 0 6px; font-size: 17px; font-weight: 600; letter-spacing: -.01em; }
.eol-panneau h4 { margin: 18px 0 6px; font-size: 13px; font-weight: 600; }
.eol-panneau p { margin: 6px 0; }
/* « La taille » : ce que l'on gagne — trois lignes dans une carte, la conclusion en gras puis l'explication. */
.eol-panneau .gains { margin: 8px 0 10px; padding: 4px 14px; background: #fff; border: 1px solid rgba(14,26,21,.12); border-radius: 12px; }
.eol-panneau .gains div { padding: 8px 0; font-size: 12px; line-height: 1.4; color: #4a5a52; }
.eol-panneau .gains div + div { border-top: 1px solid #efe9de; }
.eol-panneau .gains b { display: block; font-size: 15px; line-height: 1.25; font-weight: 600; letter-spacing: -.01em; color: #1d2421; }
.eol-panneau .action { display: block; width: 100%; margin: 6px 0 4px; border: 0; border-radius: 10px; padding: 10px 12px; background: #0e1a15; color: #fff; font-size: 13px; font-weight: 600; text-align: left; cursor: pointer; }
.eol-panneau .action:hover { background: #1f3a2f; }
.eol-panneau .silhouettes { display: block; width: 100%; height: auto; margin: 4px 0; }
.eol-panneau .silhouettes text { font-size: 9px; text-anchor: middle; fill: #4a5a52; paint-order: stroke; stroke: #f6f3ee; stroke-width: 3px; stroke-linejoin: round; }
.eol-panneau .silhouettes text.val { font-weight: 700; fill: #1d2421; }
.eol-panneau .silhouettes text.axe { text-anchor: end; font-size: 8px; fill: #9aa19d; }
.eol-panneau .silhouettes text.nom { font-size: 8.5px; }
.eol-panneau .silhouettes text.mult { font-size: 8.5px; font-weight: 500; fill: #6b726e; font-variant-numeric: tabular-nums; }
.silhouettes .s-grid { stroke: #e4ddd0; stroke-dasharray: 2 3; }
.silhouettes .s-ref { stroke: #b9ae9c; stroke-dasharray: 3 3; }
.silhouettes .s-sol { stroke: #9aa19d; }
/* Château : silhouette pleine, traits clairs à l'intérieur. */
.silhouettes .s-bat { fill: #c9bba2; stroke: #ab9d84; stroke-width: .6; stroke-linejoin: round; }
.silhouettes .s-det { fill: none; stroke: #f4efe6; stroke-opacity: .75; stroke-width: .5; }
/* Éoliennes : blanc cassé ombré, contour fin, bouts de pale à la couleur de l'époque. */
.silhouettes .t-mat { fill: url(#t-g-mat); stroke: #8e928c; stroke-width: .4; }
.silhouettes .t-socle { fill: #b7b1a6; }
.silhouettes .t-porte { fill: #8e928c; }
.silhouettes .t-pale { fill: #f3f1ec; stroke: #8e928c; stroke-width: .45; stroke-linejoin: round; }
.silhouettes .t-bout { fill: var(--c); }
.silhouettes .t-nez { fill: url(#t-g-nez); stroke: #8e928c; stroke-width: .4; }
/* Chaque éolienne jalon pousse depuis le sol quand la ligne du temps atteint son année. */
.silhouettes .jalon { transform: scaleY(0); opacity: 0; transition: transform .7s cubic-bezier(.2,.8,.2,1), opacity .3s; }
.silhouettes .jalon.vu { transform: scaleY(1); opacity: 1; }
.silhouettes .jalon-txt { opacity: 0; transition: opacity .3s; }
.silhouettes .jalon-txt.vu { opacity: 1; transition: opacity .4s .45s; }
.eol-panneau .liste { list-style: none; margin: 4px 0; padding: 0; }
.eol-panneau .liste button, .eol-panneau .liste li > div { position: relative; display: grid; grid-template-columns: 1fr auto; gap: 2px 8px; width: 100%; border: 0; background: none; padding: 6px 8px 8px; border-radius: 8px; text-align: left; font: inherit; font-size: 12.5px; color: inherit; }
.eol-panneau .liste button { cursor: pointer; }
.eol-panneau .liste button:hover, .eol-panneau .liste button.on { background: #fff; }
.eol-panneau .liste .nom small { color: #9aa19d; font-size: 10.5px; margin-left: 3px; }
.eol-panneau .liste .val { font-variant-numeric: tabular-nums; color: #4a5a52; }
.eol-panneau .liste .barre { grid-column: 1 / -1; height: 4px; border-radius: 999px; }
.eol-panneau .fiche { background: #fff; border: 1px solid rgba(14,26,21,.12); border-radius: 12px; padding: 12px 14px; margin: 6px 0 12px; }
.eol-panneau .fiche h3 { margin: 6px 0 0; font-size: 22px; letter-spacing: -.02em; }
.eol-panneau .fiche .lieu { display: block; font-size: 12px; color: #7d8682; }
.eol-panneau .fiche dl { display: grid; grid-template-columns: auto 1fr; gap: 3px 12px; margin: 10px 0 8px; font-size: 12.5px; }
.eol-panneau .fiche dt { color: #7d8682; }
.eol-panneau .fiche dd { margin: 0; text-align: right; font-weight: 600; }
.eol-panneau .retour { border: 0; background: none; padding: 0; font-size: 12.5px; font-weight: 500; color: #0e6f52; cursor: pointer; }
.eol-panneau .legende { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 10px 0; font-size: 11.5px; color: #4a5a52; }
.eol-panneau .legende .q { width: 100%; font-weight: 600; color: #1d2421; }
.eol-panneau .legende span { display: inline-flex; align-items: center; gap: 5px; }
.eol-panneau .legende i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; }
.eol-panneau .top { margin: 0; padding-left: 18px; font-size: 12.5px; list-style: decimal; }
.eol-panneau .top li { padding: 2px 0; }
.eol-panneau .top li span { margin-right: 6px; }
.eol-panneau .top li b { font-weight: 600; font-variant-numeric: tabular-nums; }

/* ------------------------------------------------ « À propos de la carte » */
/* margin: auto rend au dialog son centrage, que la remise à zéro du site lui retire. */
.eol-info { margin: auto; width: min(520px, calc(100vw - 32px)); max-height: min(80vh, 640px); padding: 0; border: 0; border-radius: 16px; background: #fbf7f1; color: #1d2421;
  box-shadow: 0 20px 60px rgba(10,20,15,.35); font-family: var(--font-sans), ui-sans-serif, system-ui, sans-serif; overflow: hidden; }
.eol-info[open] { display: flex; flex-direction: column; animation: eol-info-entre .22s cubic-bezier(.2,.8,.2,1); }
.eol-info::backdrop { background: rgba(14,26,21,.45); backdrop-filter: blur(2px); }
@keyframes eol-info-entre { from { opacity: 0; transform: translateY(8px) scale(.98); } }
.eol-info .tete-info { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 16px 12px 22px; border-bottom: 1px solid #ece6db; }
.eol-info h2 { margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -.01em; }
.eol-info .fermer { flex: none; display: grid; place-items: center; width: 30px; height: 30px; padding: 0; border: 0; border-radius: 50%; background: #ece6db; color: #1d2421; cursor: pointer; }
.eol-info .fermer:hover { background: #e0d8ca; }
.eol-info .fermer svg { width: 12px; height: 12px; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.eol-info .contenu { overflow-y: auto; overscroll-behavior: contain; padding: 4px 22px 20px; font-size: 13px; line-height: 1.55; color: #4a5a52; }
.eol-info section + section { border-top: 1px solid #efe9de; }
.eol-info h3 { margin: 16px 0 6px; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #7d8682; }
.eol-info p { margin: 4px 0 14px; }
.eol-info dl { display: grid; grid-template-columns: auto 1fr; gap: 8px 14px; margin: 6px 0 10px; }
.eol-info dt { font-weight: 600; color: #1d2421; }
.eol-info dd { margin: 0; }
.eol-info ul { margin: 4px 0 14px; padding-left: 16px; list-style: disc; }
.eol-info li { margin: 3px 0; }
.eol-info a { color: #0e6f52; text-decoration: underline; }

/* ------------------------------------------------ la ligne du temps (à droite du panneau) */
.eol-temps { position: absolute; z-index: 15; left: calc(min(380px, 40%) + 20px); right: 10px; bottom: 26px; height: 92px; display: flex; align-items: center; gap: 16px; padding: 0 22px 0 16px;
  background: rgba(251,247,241,.97); border-radius: 18px; box-shadow: 0 10px 40px rgba(10,20,15,.35); color: #1d2421;
  --hl: 13px;  /* place de l'étiquette au-dessus de la barre */
  --hb: 36px;  /* hauteur des barres */ }
.eol-temps .lire { flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 999px; border: 0; background: #0e1a15; color: #fff; cursor: pointer; transition: background .2s, transform .15s; }
.eol-temps .lire:hover { background: #1f3a2f; }
.eol-temps .lire:active { transform: scale(.94); }
.eol-temps .lire:focus-visible { outline: 2px solid #0e1a15; outline-offset: 3px; }
.eol-temps .lire svg { width: 14px; height: 14px; fill: currentColor; }
.eol-temps .an { position: relative; flex: none; width: 92px; height: 40px; overflow: hidden; font-size: 34px; line-height: 40px; font-weight: 600; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
.eol-temps .an span { position: absolute; left: 0; top: 0; }
.eol-temps .an .entre { animation: eol-an-entre .3s cubic-bezier(.2,.8,.2,1) both; }
.eol-temps .an .sort { animation: eol-an-sort .3s cubic-bezier(.4,0,.6,1) both; }
@keyframes eol-an-entre { from { transform: translateY(calc(var(--d) * 100%)); opacity: 0; } }
@keyframes eol-an-sort { to { transform: translateY(calc(var(--d) * 100%)); opacity: 0; } }

.eol-temps .frise { position: relative; flex: 1; height: calc(var(--hl) + var(--hb) + 30px); cursor: pointer; touch-action: none; outline: none; container: eol-frise / inline-size; }
.eol-temps .frise:focus-visible { box-shadow: 0 0 0 3px #fbf7f1, 0 0 0 5px #0e1a15; border-radius: 6px; }
.eol-temps .barres { position: absolute; left: 0; right: 0; top: var(--hl); height: var(--hb); display: flex; }
.eol-temps .col { position: relative; flex: 1; }
.eol-temps .col::before { content: ""; position: absolute; left: 1px; right: 1px; top: calc(-1 * var(--hl)); bottom: -4px; border-radius: 5px; background: rgba(14,26,21,.055); opacity: 0; transition: opacity .15s; }
.eol-temps .col:hover::before { opacity: 1; }
.eol-temps .col .fantome, .eol-temps .col .plein { position: absolute; bottom: 0; left: 50%; width: min(14px, 46%); height: max(2px, var(--h)); border-radius: 2px 2px 0 0; transform-origin: bottom; }
.eol-temps .col .fantome { background: color-mix(in srgb, var(--c) 28%, #fbf7f1); transform: translateX(-50%); }
.eol-temps .col .plein { background: var(--c); transform: translateX(-50%) scaleY(0); transition: transform .55s cubic-bezier(.2,.8,.2,1); }
.eol-temps .col.passe .plein { transform: translateX(-50%) scaleY(1); }
.eol-temps .col.vide .fantome, .eol-temps .col.vide .plein { display: none; }
.eol-temps .col .point { display: none; position: absolute; bottom: 0; left: 50%; width: 3px; height: 3px; margin-left: -1.5px; border-radius: 50%; background: #cfc7b9; transition: background .3s; }
.eol-temps .col.vide .point { display: block; }
.eol-temps .col.vide.passe .point { background: var(--c); }
.eol-temps .col .val { position: absolute; left: 50%; bottom: calc(max(2px, var(--h)) + 3px); transform: translateX(-50%); font-family: ${MONO}; font-size: 9.5px; font-weight: 500; line-height: 1; color: #1d2421; white-space: nowrap; opacity: 0; transition: opacity .2s; pointer-events: none; }
.eol-temps .col.cur .val { opacity: 1; }

.eol-temps .piste { position: absolute; left: 0; right: 0; top: calc(var(--hl) + var(--hb) + 4px); height: 2px; border-radius: 2px; background: #e2dbcf; }
.eol-temps .piste .fait { position: absolute; left: 0; top: 0; bottom: 0; width: 0; border-radius: 2px; background: #0e1a15; transform-origin: left center; }
.eol-temps .tete { position: absolute; left: 0; top: var(--hl); width: 0; height: calc(var(--hb) + 5px); pointer-events: none; }
.eol-temps .tete::before { content: ""; position: absolute; left: -.5px; top: -2px; bottom: 0; width: 1px; background: rgba(14,26,21,.28); }
.eol-temps .tete::after { content: ""; position: absolute; left: -6px; bottom: -6px; width: 12px; height: 12px; border-radius: 50%; background: #0e1a15; box-shadow: 0 0 0 2.5px #fbf7f1, 0 1px 4px rgba(0,0,0,.25); }
.eol-temps.glisse .tete { transition: left .28s cubic-bezier(.2,.8,.2,1); }
.eol-temps.glisse .piste .fait { transition: width .28s cubic-bezier(.2,.8,.2,1); }

.eol-temps .eres { position: absolute; left: 0; right: 0; top: calc(var(--hl) + var(--hb) + 13px); display: flex; }
.eol-temps .ere { position: relative; min-width: 0; padding-top: 5px; font-family: ${MONO}; font-size: 9.5px; line-height: 1.2; color: #9aa19d; transition: color .3s; }
.eol-temps .ere::before { content: ""; position: absolute; left: 0; right: 3px; top: 0; height: 2px; border-radius: 2px; background: var(--c); opacity: .4; transition: opacity .3s; }
.eol-temps .ere .txt { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.eol-temps .ere:last-child .txt { margin-right: 32px; }  /* place pour l'année de fin */
.eol-temps .ere b { font-weight: 500; color: #4a5a52; margin-right: 6px; }
.eol-temps .ere i { font-style: normal; }
.eol-temps .ere.on { color: #1d2421; }
.eol-temps .ere.on::before { opacity: 1; }
/* Frise trop étroite pour les trois noms entiers : les époques ne gardent que leur année de début. */
@container eol-frise (max-width: 720px) { .eol-temps .ere i { display: none; } }
.eol-temps .fin { position: absolute; right: 0; top: calc(var(--hl) + var(--hb) + 18px); font-family: ${MONO}; font-size: 9.5px; line-height: 1.2; color: #4a5a52; }

.eol-temps .infobulle { position: absolute; bottom: calc(100% + 8px); z-index: 2; transform: translateX(-50%); background: #0e1a15; color: #fff; font-size: 11.5px; padding: 5px 9px; border-radius: 7px; white-space: nowrap; pointer-events: none; box-shadow: 0 4px 14px rgba(0,0,0,.25); }
.eol-temps .infobulle b { font-variant-numeric: tabular-nums; }

.eol-temps .compteur { flex: none; width: 150px; text-align: right; }
.eol-temps .compteur b { display: block; font-size: 24px; line-height: 1.15; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.eol-temps .compteur span { display: block; font-size: 12px; color: #4a5a52; font-variant-numeric: tabular-nums; }
.eol-temps .compteur .delta { margin-top: 2px; color: #1d2421; font-weight: 500; }
.eol-temps .compteur .delta i { display: inline-block; width: 7px; height: 7px; margin-right: 5px; border-radius: 50%; vertical-align: 1px; background: var(--c); }
.eol-temps .compteur .delta.zero { color: #9aa19d; font-weight: 400; }

.eol-echelle { position: absolute; z-index: 14; top: 12px; left: 50%; transform: translateX(-50%); background: rgba(14,26,21,.82); color: #fff; font-size: 11.5px; padding: 5px 10px; border-radius: 999px; pointer-events: none; }
.eol-bulle { position: absolute; z-index: 20; background: #0e1a15; color: #fff; font-size: 12px; line-height: 1.4; padding: 8px 10px; border-radius: 8px; max-width: 260px; box-shadow: 0 6px 20px rgba(0,0,0,.3); }
.eol-bulle b, .eol-bulle span { display: block; }
.eol-bulle span { color: #cfd8d3; }
.eol-bulle button { margin-top: 6px; border: 0; background: none; padding: 0; color: #9fe0bf; font-size: 12px; font-weight: 600; cursor: pointer; }

@media (prefers-reduced-motion: reduce) {
  .eol-temps *, .eol-temps *::before, .eol-temps *::after,
  .silhouettes .jalon, .silhouettes .jalon-txt { transition: none !important; animation: none !important; }
  .eol-info[open] { animation: none; }
}

@media (max-width: 767px) {
  .eol-panneau { left: 6px; right: 6px; top: auto; bottom: 6px; width: auto; height: 46%; border-radius: 14px; }
  .eol-panneau .hero { height: 88px; }
  .eol-panneau header { padding: 10px 48px 6px 16px; }
  .eol-panneau .info { top: 10px; right: 12px; }
  .eol-panneau h2 { font-size: 22px; }
  .eol-panneau .onglets button { font-size: 11.5px; }
  .eol-temps { left: 6px; right: 6px; bottom: calc(46% + 12px); height: 74px; gap: 10px; padding: 0 12px 0 10px; border-radius: 14px; --hl: 11px; --hb: 26px; }
  .eol-temps .lire { width: 34px; height: 34px; }
  .eol-temps .an { width: 60px; height: 30px; line-height: 30px; font-size: 24px; }
  .eol-temps .compteur { display: none; }
  .eol-temps .ere i { display: none; }
  .eol-temps .col .val { font-size: 8.5px; }
}
`;
