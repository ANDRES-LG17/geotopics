"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { LabDefinition, LabMrcTheme } from "@/labs/types";
import type { Locale } from "@/i18n/routing";

/**
 * La carte du lab « Le Québec des MRC ».
 *
 * 104 MRC et territoires équivalents, peints par le TIERS de rang du thème
 * choisi (Santé, Logement, Emploi). Les cinq territoires du Nord, non classés,
 * sont hachurés. Survol : nom, valeur, rang. Clic : la carte zoome, dessine
 * les municipalités (chargées à la demande) et ouvre le panneau — mise en page
 * du schéma v2 (geodata/08-mrc-quebec/40-livrables/schema-panneau-v2.html) :
 * un fond crème continu, sans séparateur, trois chapitres en zigzag.
 *
 * Fichier à part de `LabMap` : rien des autres labs n'est touché.
 */

setWorkerUrl("/maplibre-gl-worker.mjs");

type ThemeId = LabMrcTheme["id"];
type Props = Record<string, unknown> & {
  code: string;
  nom: string;
  type: string;
  region: string;
  groupe: string;
  classee: boolean;
  pop2016: number;
  pop2021: number;
  pop2026: number;
  sup_terre_km2: number;
  densite: number;
  part_agricole: number;
  part_0_19: number;
  part_20_64: number;
  part_65_plus: number;
  n_municipalites: number;
};
type Feature = { type: "Feature"; geometry: { type: string; coordinates: unknown }; properties: Props };
type Meta = {
  quebec: Record<string, number>;
  classees: number;
  semblables: Record<string, Record<ThemeId, number>>;
};
type Donnees = { type: "FeatureCollection"; features: Feature[]; metadata: Meta };

const VIDE = { type: "FeatureCollection" as const, features: [] };

/**
 * Tiers de VALEUR, sans jugement : la carte montre l'ampleur de la mesure,
 * jamais une MRC « favorable » ou « défavorable » (décision du 2026-12-09).
 */
const TIERS = ["faible", "milieu", "eleve"] as const;
const TIERS_LIBELLE: Record<string, { fr: string; en: string }> = {
  eleve: { fr: "Parmi les valeurs les plus élevées", en: "Among the highest values" },
  milieu: { fr: "Valeurs intermédiaires", en: "Middle values" },
  faible: { fr: "Parmi les valeurs les plus faibles", en: "Among the lowest values" },
  non_classe: { fr: "Non classé", en: "Not ranked" },
};
/**
 * « 9ᵉ plus élevée sur 99 », ou depuis le bas dans la moitié inférieure
 * (« 12ᵉ plus faible sur 99 ») : on compte toujours depuis le bout le plus
 * proche, c'est ce qui se lit.
 */
const rangPhrase = (r: number, total: number, lang: Locale) => {
  const bas = r > total / 2;
  const n = bas ? total + 1 - r : r;
  const ord = lang === "fr" ? (n === 1 ? "1ʳᵉ" : `${n}ᵉ`) : rangTexte(n, lang);
  return lang === "fr" ? `${ord} plus ${bas ? "faible" : "élevée"} sur ${total}` : `${ord} ${bas ? "lowest" : "highest"} of ${total}`;
};

const GROUPE_LIBELLE: Record<string, { fr: string; en: string }> = {
  "RMR ou AR": { fr: "Agglomération (RMR ou AR)", en: "Urban area (CMA or CA)" },
  "ZIM forte": { fr: "Influence urbaine forte", en: "Strong urban influence" },
  "ZIM modérée": { fr: "Influence urbaine modérée", en: "Moderate urban influence" },
  "ZIM faible ou nulle": { fr: "Influence urbaine faible ou nulle", en: "Weak or no urban influence" },
};

const fmt = (v: number, lang: Locale, d = 0) =>
  v.toLocaleString(lang === "fr" ? "fr-CA" : "en-CA", { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (v: number | null | undefined, lang: Locale) =>
  v === null || v === undefined || Number.isNaN(v) ? "n.d." : `${fmt(v, lang, v < 10 && v > 0 ? 1 : 0)}${lang === "fr" ? " %" : "%"}`;
const rangTexte = (r: number, lang: Locale) =>
  lang === "fr" ? (r === 1 ? "1ᵉʳ" : `${r}ᵉ`) : `${r}${["th", "st", "nd", "rd"][r % 100 > 10 && r % 100 < 14 ? 0 : r % 10 < 4 ? r % 10 : 0]}`;

/** Bornes des tiers d'un thème : le minimum des tiers `milieu` et `eleve`. */
function bornes(d: Donnees, t: ThemeId): [number, number] {
  const min = (tiers: string) =>
    Math.min(...d.features.filter((f) => f.properties[`${t}_tiers`] === tiers).map((f) => f.properties[t] as number));
  return [min("milieu"), min("eleve")];
}

/** Emprise d'une géométrie GeoJSON. */
function emprise(geom: { coordinates: unknown }): [[number, number], [number, number]] {
  let w = 180, s = 90, e = -180, n = -90;
  const marcher = (c: unknown) => {
    const a = c as unknown[];
    if (typeof a[0] === "number") {
      const [x, y] = a as number[];
      w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y);
    } else a.forEach(marcher);
  };
  marcher(geom.coordinates);
  return [[w, s], [e, n]];
}

/** Hachures pour les territoires non classés : fines diagonales sur fond clair. */
function hachures(fond: string, trait: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  const g = c.getContext("2d")!;
  g.fillStyle = fond;
  g.fillRect(0, 0, 16, 16);
  g.strokeStyle = trait;
  g.lineWidth = 2;
  g.beginPath();
  for (const k of [-16, 0, 16]) {
    g.moveTo(k, 16);
    g.lineTo(k + 16, 0);
  }
  g.stroke();
  return g.getImageData(0, 0, 16, 16);
}

export default function MrcMap({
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
  const cfg = lab.mrc!;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [donnees, setDonnees] = useState<Donnees | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "erreur">("chargement");
  const [theme, setTheme] = useState<ThemeId>("sante");
  const themeRef = useRef<ThemeId>("sante");
  const [vue, setVue] = useState<"habite" | "tout">("habite");
  const vueRef = useRef<"habite" | "tout">("habite");
  const [choix, setChoix] = useState<string | null>(null);
  const [bulle, setBulle] = useState<{ x: number; y: number; titre: string; ligne?: string } | null>(null);
  const choisirRef = useRef<(code: string | null) => void>(() => {});

  const parCode = useMemo(() => {
    const m = new Map<string, Feature>();
    donnees?.features.forEach((f) => m.set(f.properties.code, f));
    return m;
  }, [donnees]);

  // Échap ferme le panneau.
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") choisirRef.current(null);
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const b = cfg.inhabited;
    /**
     * Marge de la vue d'ensemble : les boutons et la légende occupent le haut
     * de la carte. Sans cette réserve, le Québec méridional se centre sur le
     * cadre entier et son nord passe sous la légende.
     */
    const margeBase = () =>
      container.clientWidth < 640
        ? { top: 200, bottom: 16, left: 12, right: 12 }
        : { top: 130, bottom: 30, left: 30, right: 30 };
    const map = new MapLibreMap({
      container,
      clickTolerance: 6,
      style: cfg.basemap.url,
      bounds: [[b[0], b[1]], [b[2], b[3]]],
      fitBoundsOptions: { padding: margeBase() },
      maxZoom: lab.maxZoom,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: { compact: true, ...(cfg.basemap.attribution ? { customAttribution: cfg.basemap.attribution[lang] } : {}) },
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.touchZoomRotate.disableRotation();

    let detruit = false;
    let survol: string | null = null;
    let choisi: string | null = null;
    const communes = new Map<string, unknown>();
    let donneesLocales: Donnees | null = null;

    /** Marge du cadrage : le panneau couvre la droite (écran large) ou le bas (téléphone). */
    const marge = () => {
      const large = container.clientWidth >= 768;
      if (!choisi) return margeBase();
      return large
        ? { top: 40, bottom: 40, left: 40, right: Math.min(480, container.clientWidth * 0.45) + 40 }
        : { top: 30, bottom: container.clientHeight * 0.58 + 20, left: 20, right: 20 };
    };
    const cadrer = (bb: [[number, number], [number, number]]) =>
      map.fitBounds(bb, { padding: marge(), duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900 });
    const cadrerBase = () => {
      const v = vueRef.current === "habite" ? cfg.inhabited : cfg.all;
      cadrer([[v[0], v[1]], [v[2], v[3]]]);
    };

    choisirRef.current = (code) => {
      choisi = code;
      setChoix(code);
      if (!map.getSource("mrc")) return;
      map.setFilter("mrc-choisie", ["==", ["get", "code"], code ?? ""]);
      map.setPaintProperty("mrc-remplissage", "fill-opacity", code
        ? ["case", ["==", ["get", "code"], code], 0.95, 0.4]
        : ["case", ["boolean", ["feature-state", "survol"], false], 1, 0.88]);
      const src = map.getSource("communes") as unknown as { setData: (d: unknown) => void };
      if (!code) {
        src.setData(VIDE);
        cadrerBase();
        return;
      }
      const f = donneesLocales?.features.find((x) => x.properties.code === code);
      if (f) cadrer(emprise(f.geometry));
      src.setData(VIDE);
      const deja = communes.get(code);
      if (deja) src.setData(deja);
      else
        fetch(cfg.municipalities.replace("{code}", code))
          .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
          .then((fc) => {
            communes.set(code, fc);
            if (choisi === code) src.setData(fc);
          })
          .catch(() => {});
    };

    const peindreTheme = () => {
      if (!map.getSource("mrc")) return;
      const t = themeRef.current;
      const rampe = cfg.themes.find((x) => x.id === t)!.ramp;
      map.setPaintProperty("mrc-remplissage", "fill-color", [
        "match",
        ["get", `${t}_tiers`],
        "faible", rampe[0],
        "milieu", rampe[1],
        "eleve", rampe[2],
        cfg.unranked,
      ]);
      map.setLayoutProperty("urgences", "visibility", t === "sante" ? "visible" : "none");
    };
    (map as unknown as { __peindre?: () => void }).__peindre = peindreTheme;
    (map as unknown as { __cadrerBase?: () => void }).__cadrerBase = cadrerBase;

    /**
     * Le fond : Positron recoloré avec la palette du panneau (couche par
     * couche, selon son type et son nom), sans pictogrammes ni écussons, et
     * un relief ombré glissé sous l'eau.
     */
    const teindre = () => {
      const P = cfg.basemap.tint;
      const peindre = (id: string, prop: string, v: unknown) => {
        try {
          map.setPaintProperty(id, prop as Parameters<typeof map.setPaintProperty>[1], v as Parameters<typeof map.setPaintProperty>[2]);
        } catch {
          /* propriété absente de cette couche : on passe */
        }
      };
      for (const l of map.getStyle().layers ?? []) {
        const { id, type } = l;
        if (type === "background") peindre(id, "background-color", P.land);
        else if (type === "fill" && /water/.test(id)) peindre(id, "fill-color", P.water);
        else if (type === "line" && /waterway|river/.test(id)) peindre(id, "line-color", P.river);
        else if (type === "fill" && /wood|forest|park|grass|landcover|wetland|scrub/.test(id)) {
          peindre(id, "fill-color", P.wood);
          peindre(id, "fill-opacity", 1);
        } else if (type === "fill" && /landuse|residential|building/.test(id)) peindre(id, "fill-color", P.urban);
        else if (type === "line" && /boundary|admin/.test(id)) peindre(id, "line-color", P.border);
        else if (type === "line" && /highway|road|street|tunnel|bridge|path|rail/.test(id))
          peindre(id, "line-color", /motorway|trunk|major|primary/.test(id) ? P.road : P.minorRoad);
        else if (type === "symbol" && "layout" in l && l.layout && "text-field" in l.layout) {
          peindre(id, "text-color", /water/.test(id) ? P.waterText : P.text);
          peindre(id, "text-halo-color", P.halo);
        }
        if (type === "symbol" && /poi|shield/.test(id)) map.setLayoutProperty(id, "visibility", "none");
      }
      const r = cfg.basemap.relief;
      if (r) {
        map.addSource("relief", { type: "raster-dem", tiles: [r.tiles], encoding: "terrarium", tileSize: 256, maxzoom: 13 });
        const eau = map.getStyle().layers?.find((l) => /water/.test(l.id))?.id;
        map.addLayer(
          {
            id: "relief",
            type: "hillshade",
            source: "relief",
            paint: {
              "hillshade-shadow-color": r.shadow,
              "hillshade-highlight-color": r.highlight,
              "hillshade-accent-color": r.accent,
              "hillshade-exaggeration": r.exaggeration,
            },
          },
          eau,
        );
      }
    };

    const poser = (d: Donnees) => {
      // Les données passent SOUS les noms de lieux du fond : ils restent lisibles.
      const avant = map.getStyle().layers?.find((l) => l.type === "symbol")?.id;
      const ajouter: typeof map.addLayer = (couche) => map.addLayer(couche, avant);
      map.addImage("hachures", hachures(cfg.unranked, "#cfc6b6"));
      map.addSource("mrc", { type: "geojson", data: d as unknown as GeoJSON.FeatureCollection, promoteId: "code" });
      ajouter({
        id: "mrc-remplissage",
        type: "fill",
        source: "mrc",
        paint: {
          "fill-color": cfg.unranked,
          "fill-color-transition": { duration: 500, delay: 0 },
          "fill-opacity": ["case", ["boolean", ["feature-state", "survol"], false], 1, 0.88],
        },
      });
      ajouter({
        id: "mrc-hachures",
        type: "fill",
        source: "mrc",
        filter: ["==", ["get", "classee"], false],
        paint: { "fill-pattern": "hachures", "fill-opacity": 0.9 },
      });
      map.addSource("communes", { type: "geojson", data: VIDE, promoteId: "code" });
      ajouter({
        id: "communes-remplissage",
        type: "fill",
        source: "communes",
        paint: { "fill-color": "#ffffff", "fill-opacity": ["case", ["boolean", ["feature-state", "survol"], false], 0.35, 0] },
      });
      ajouter({
        id: "communes-trait",
        type: "line",
        source: "communes",
        paint: { "line-color": "#4d5a53", "line-width": 0.7, "line-opacity": 0.75 },
      });
      ajouter({
        id: "mrc-trait",
        type: "line",
        source: "mrc",
        paint: { "line-color": "#fbf7f1", "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.6, 8, 1.4] },
      });
      if (cfg.outline) {
        map.addSource("contour", { type: "geojson", data: cfg.outline.url });
        ajouter({
          id: "contour",
          type: "line",
          source: "contour",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": cfg.outline.color, "line-width": ["interpolate", ["linear"], ["zoom"], 4, 1, 9, 1.8] },
        });
      }
      ajouter({
        id: "mrc-survol",
        type: "line",
        source: "mrc",
        paint: {
          "line-color": "#0e1a15",
          "line-width": 1.4,
          "line-opacity": ["case", ["boolean", ["feature-state", "survol"], false], 0.9, 0],
        },
      });
      ajouter({
        id: "mrc-choisie",
        type: "line",
        source: "mrc",
        filter: ["==", ["get", "code"], ""],
        paint: { "line-color": "#0e1a15", "line-width": 2.4 },
      });
      map.addSource("urgences", { type: "geojson", data: cfg.hospitals });
      map.addLayer({
        id: "urgences",
        type: "circle",
        source: "urgences",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 2.2, 9, 5],
          "circle-color": ["case", ["get", "horaire_reduit"], "#ffffff", "#a4532a"],
          "circle-stroke-color": ["case", ["get", "horaire_reduit"], "#a4532a", "#ffffff"],
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 4, 0.8, 9, 1.6],
        },
      });
      peindreTheme();
      setEtat("pret");
    };

    const enSurvol = (code: string | null) => {
      if (survol === code) return;
      if (survol) map.setFeatureState({ source: "mrc", id: survol }, { survol: false });
      survol = code;
      if (survol) map.setFeatureState({ source: "mrc", id: survol }, { survol: true });
    };
    let communeSurvol: string | number | null = null;

    map.on("mousemove", (e) => {
      if (!map.getSource("mrc")) return;
      const urg = themeRef.current === "sante" ? map.queryRenderedFeatures(e.point, { layers: ["urgences"] }) : [];
      const com = choisi ? map.queryRenderedFeatures(e.point, { layers: ["communes-remplissage"] }) : [];
      const mrc = map.queryRenderedFeatures(e.point, { layers: ["mrc-remplissage"] });
      const p = mrc[0]?.properties as Props | undefined;
      enSurvol(p && p.code !== choisi ? p.code : null);
      if (communeSurvol !== null) map.setFeatureState({ source: "communes", id: communeSurvol }, { survol: false });
      communeSurvol = null;
      map.getCanvas().style.cursor = p && p.code !== choisi ? "pointer" : "";

      if (urg.length) {
        const u = urg[0].properties as { nom: string; horaire_reduit: boolean };
        setBulle({
          x: e.point.x, y: e.point.y, titre: u.nom,
          ligne: u.horaire_reduit ? (lang === "fr" ? "Urgence à horaire réduit" : "Emergency room, reduced hours") : (lang === "fr" ? "Urgence" : "Emergency room"),
        });
      } else if (com.length && p?.code === choisi) {
        const c = com[0];
        if (c.id !== undefined) {
          communeSurvol = c.id;
          map.setFeatureState({ source: "communes", id: c.id }, { survol: true });
        }
        setBulle({ x: e.point.x, y: e.point.y, titre: String(c.properties?.nom ?? "") });
      } else if (p) {
        const t = themeRef.current;
        const v = p[t] as number | null;
        const r = p[`${t}_rang`] as number | null;
        const nom = cfg.themes.find((x) => x.id === t)!.label[lang];
        setBulle({
          x: e.point.x, y: e.point.y, titre: p.nom,
          ligne: `${nom} ${pct(v, lang)} · ${r ? rangPhrase(r, donneesLocales?.metadata.classees ?? 99, lang) : lang === "fr" ? "non classé" : "not ranked"}`,
        });
      } else setBulle(null);
    });
    map.on("mouseout", () => {
      enSurvol(null);
      setBulle(null);
    });
    map.on("click", (e) => {
      if (!map.getSource("mrc")) return;
      const mrc = map.queryRenderedFeatures(e.point, { layers: ["mrc-remplissage"] });
      const p = mrc[0]?.properties as Props | undefined;
      if (p && p.code !== choisi) {
        enSurvol(null);
        setBulle(null);
        choisirRef.current(p.code);
      }
    });

    let carteChargee = false;
    map.on("load", () => {
      carteChargee = true;
      teindre();
      if (donneesLocales && !map.getSource("mrc")) poser(donneesLocales);
    });
    fetch(cfg.url)
      .then((r) => (r.ok ? (r.json() as Promise<Donnees>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (detruit) return;
        donneesLocales = d;
        setDonnees(d);
        if (carteChargee && !map.getSource("mrc")) poser(d);
      })
      .catch(() => {
        if (!detruit) setEtat("erreur");
      });

    return () => {
      detruit = true;
      mapRef.current = null;
      map.remove();
    };
  }, [lab, cfg, lang]);

  useEffect(() => {
    themeRef.current = theme;
    (mapRef.current as unknown as { __peindre?: () => void } | null)?.__peindre?.();
  }, [theme]);

  const changerVue = (v: "habite" | "tout") => {
    vueRef.current = v;
    setVue(v);
    if (choix) choisirRef.current(null);
    else (mapRef.current as unknown as { __cadrerBase?: () => void } | null)?.__cadrerBase?.();
  };

  const f = choix ? parCode.get(choix) : undefined;
  const themeCfg = cfg.themes.find((t) => t.id === theme)!;

  return (
    <div className={`flex min-h-0 flex-col ${fill ? "h-full flex-1" : ""}`}>
      <style>{CSS}</style>
      <div className={`relative min-h-0 overflow-hidden rounded-xl border border-line ${fill ? "flex-1" : "h-[520px] sm:h-[640px]"}`}>
        <div ref={containerRef} role="region" aria-label={label} className="h-full w-full" />

        {/*
          Thème, cadrage et légende, ensemble en haut à gauche : la légende
          change sous le doigt qui vient de changer de thème.
        */}
        <div className="absolute left-2 top-2 z-10 flex max-w-[calc(100%-4rem)] flex-col items-start gap-2 sm:left-3 sm:top-3">
          <div className="flex flex-wrap items-center gap-2">
            <div role="radiogroup" aria-label={lang === "fr" ? "Thème" : "Theme"} className="mrc-pastilles">
              {cfg.themes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={theme === t.id}
                  onClick={() => setTheme(t.id)}
                  className={theme === t.id ? "on" : ""}
                  style={theme === t.id ? { background: t.color } : undefined}
                >
                  {t.label[lang]}
                </button>
              ))}
            </div>
            <div role="radiogroup" aria-label={lang === "fr" ? "Cadrage" : "Extent"} className="mrc-pastilles discret">
              {(["habite", "tout"] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={vue === v} onClick={() => changerVue(v)} className={vue === v ? "on" : ""}>
                  {v === "habite" ? (lang === "fr" ? "Québec méridional" : "Southern Québec") : lang === "fr" ? "Tout le Québec" : "All of Québec"}
                </button>
              ))}
            </div>
          </div>
          {donnees && (
            <div className={`mrc-legende ${choix ? "cachee-tel" : ""}`} aria-live="polite">
              <p className="q" style={{ color: themeCfg.color }}>{themeCfg.question[lang]}</p>
              <div className="s">
                {TIERS.map((k, i) => {
                  const [b1, b2] = bornes(donnees, theme);
                  const n = (v: number) => fmt(Math.round(v), lang);
                  const pc = lang === "fr" ? " %" : "%";
                  const txt =
                    i === 0
                      ? `${lang === "fr" ? "Moins de" : "Under"} ${n(b1)}${pc}`
                      : i === 1
                        ? `${n(b1)} ${lang === "fr" ? "à" : "to"} ${n(b2)}${pc}`
                        : `${lang === "fr" ? "Plus de" : "Over"} ${n(b2)}${pc}`;
                  return (
                    <span key={k}>
                      <i style={{ background: themeCfg.ramp[i] }} />
                      {txt}
                    </span>
                  );
                })}
                <span>
                  <i className="hach" />
                  {lang === "fr" ? "Nord, non classé" : "North, not ranked"}
                </span>
                {theme === "sante" && (
                  <span>
                    <i className="pt" />
                    {lang === "fr" ? "Urgence" : "Emergency room"}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {etat !== "pret" && (
          <p className="pointer-events-none absolute inset-x-0 top-1/2 z-10 m-0 text-center text-sm text-fg-muted">
            {etat === "erreur" ? errorLabel : lang === "fr" ? "Chargement des MRC…" : "Loading the RCMs…"}
          </p>
        )}
        {etat === "pret" && !choix && (
          <p className="pointer-events-none absolute bottom-9 right-3 z-10 m-0 hidden max-w-[16rem] rounded-lg bg-[#fbf7f1]/90 px-3 py-2 text-xs leading-snug text-[#4a5a52] shadow-sm sm:block">
            {cfg.hint[lang]}
          </p>
        )}

        {bulle && (
          <div className="mrc-bulle" style={{ left: bulle.x + 14, top: bulle.y + 14 }}>
            <b>{bulle.titre}</b>
            {bulle.ligne && <span>{bulle.ligne}</span>}
          </div>
        )}

        {f && donnees && (
          <Panneau key={f.properties.code} f={f} donnees={donnees} cfg={cfg} lang={lang} attribution={lab.attribution[lang]} note={lab.note?.[lang]} fermer={() => choisirRef.current(null)} />
        )}
      </div>
    </div>
  );
}

function Panneau({
  f,
  donnees,
  cfg,
  lang,
  attribution,
  note,
  fermer,
}: {
  f: Feature;
  donnees: Donnees;
  cfg: NonNullable<LabDefinition["mrc"]>;
  lang: Locale;
  attribution: string;
  note?: string;
  fermer: () => void;
}) {
  const p = f.properties;
  const q = donnees.metadata.quebec;
  const total = donnees.metadata.classees;
  const reduit = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fr = lang === "fr";
  const sembl = donnees.metadata.semblables[p.groupe];

  // Courbe : 2016, 2021 (recensements), 2026 (décret).
  const serie = [
    { an: 2016, v: p.pop2016 },
    { an: 2021, v: p.pop2021 },
    { an: 2026, v: p.pop2026 },
  ];
  const vmin = Math.min(...serie.map((s) => s.v));
  const vmax = Math.max(...serie.map((s) => s.v));
  const y = (v: number) => (vmax === vmin ? 45 : 78 - ((v - vmin) / (vmax - vmin)) * 64);
  const x = (an: number) => 14 + ((an - 2016) / 10) * 400;
  const variation = p.pop2016 ? (100 * (p.pop2026 - p.pop2016)) / p.pop2016 : 0;

  // Défilement lent à l'ouverture, pour montrer qu'il y a une suite plus bas.
  // Le moindre geste (molette, toucher, clic, clavier, barre de défilement)
  // l'arrête net et rend la main. Rien si « animations réduites ».
  const panneauRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = panneauRef.current;
    if (!el || reduit) return;
    const VITESSE = 28; // px par seconde
    const GESTES = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    let pos = el.scrollTop;
    let raf = 0;
    let depart = 0;
    let avant = 0;
    let fini = false;
    const arreter = () => {
      if (fini) return;
      fini = true;
      cancelAnimationFrame(raf);
      clearTimeout(depart);
      for (const t of GESTES) el.removeEventListener(t, arreter);
    };
    const pas = (t: number) => {
      if (fini) return;
      // L'utilisateur a bougé la barre lui-même : on s'efface.
      if (Math.abs(el.scrollTop - Math.round(pos)) > 2) return arreter();
      pos += (avant ? Math.min(t - avant, 50) : 0) * (VITESSE / 1000);
      avant = t;
      const bas = el.scrollHeight - el.clientHeight;
      if (pos >= bas) {
        el.scrollTop = bas;
        return arreter();
      }
      el.scrollTop = pos;
      raf = requestAnimationFrame(pas);
    };
    for (const t of GESTES) el.addEventListener(t, arreter, { passive: true });
    depart = window.setTimeout(() => {
      pos = el.scrollTop;
      raf = requestAnimationFrame(pas);
    }, 1400);
    return arreter;
  }, [reduit]);

  return (
    <aside ref={panneauRef} className="mrc-panneau" aria-label={p.nom}>
      <div className="scene hero">
        <img className="zoom" src={cfg.header.image} alt={cfg.header.alt[lang]} />
      </div>
      <div className="hero-text">
        <button type="button" className="back" onClick={fermer}>
          ← {fr ? "Tout le Québec" : "All of Québec"}
        </button>
        <h2>{p.nom}</h2>
        <span className="sub">
          {p.type === "TE" ? (fr ? "Territoire équivalent · " : "Equivalent territory · ") : ""}
          {p.region} · {fmt(p.n_municipalites, lang)} {fr ? "municipalités" : "municipalities"}
        </span>
      </div>

      <div className="identity">
        <div className="facts">
          <div className="fact"><b>{fmt(p.pop2026, lang)}</b><span>{fr ? "habitants en 2026" : "residents in 2026"}</span></div>
          <div className="fact"><b>{fmt(p.sup_terre_km2, lang)}</b><span>{fr ? "km² de terre" : "km² of land"}</span></div>
          <div className="fact"><b>{fmt(p.densite, lang, p.densite < 10 ? 1 : 0)}</b><span>{fr ? "hab./km²" : "per km²"} · Québec {fmt(q.densite, lang, 1)}</span></div>
          <div className="fact"><b>{fmt(p.part_agricole, lang)}{fr ? " %" : "%"}</b><span>{fr ? "en zone agricole" : "in the farm zone"}</span></div>
        </div>
        <div className="agebar">
          <div className="bar">
            <span style={{ width: `${p.part_0_19}%`, background: "#9fd0ca" }} />
            <span style={{ width: `${p.part_20_64}%`, background: "#4aa5b0" }} />
            <span style={{ width: `${p.part_65_plus}%`, background: "#e7a27a" }} />
          </div>
          <small>
            {fr ? "0–19 ans" : "0–19"} {pct(p.part_0_19, lang)} · {fr ? "20–64 ans" : "20–64"} {pct(p.part_20_64, lang)} ·{" "}
            <b>{fr ? "65 ans et plus" : "65 and over"} {pct(p.part_65_plus, lang)}</b> (Québec {pct(q.part_65_plus, lang)})
          </small>
        </div>
        <div className="meta"><span>{GROUPE_LIBELLE[p.groupe]?.[lang] ?? p.groupe}</span></div>
      </div>

      <div className="chapter-title">
        <h3>{fr ? "Ce qui préoccupe les régions" : "What concerns the regions"}</h3>
        <p>{fr ? "La santé, le logement, l'emploi : les mêmes trois mesures pour toutes les MRC." : "Health, housing, jobs: the same three measures for every RCM."}</p>
      </div>

      {cfg.themes.map((t, i) => {
        const v = p[t.id] as number | null;
        const r = p[`${t.id}_rang`] as number | null;
        const cle = (p[`${t.id}_tiers`] as string) ?? "non_classe";
        const tiers = TIERS_LIBELLE[cle] ?? TIERS_LIBELLE.non_classe;
        const teinte = t.ramp[TIERS.indexOf(cle as (typeof TIERS)[number])];
        const valeurs = donnees.features
          .filter((g) => g.properties.classee && typeof g.properties[t.id] === "number")
          .map((g) => g.properties[t.id] as number);
        const lo = Math.min(...valeurs), hi = Math.max(...valeurs);
        const pos = (w: number) => `${Math.max(0, Math.min(100, (100 * (w - lo)) / (hi - lo || 1)))}%`;
        const cote = i % 2 === 0 ? "left" : "right";
        return (
          <div key={t.id}>
            <div className={`chap ${cote}`}>
              <div className={`scene s-${t.id}`}>
                {reduit ? (
                  <img src={t.media.poster} alt="" />
                ) : (
                  <video autoPlay muted loop playsInline aria-hidden="true" poster={t.media.poster}>
                    <source src={t.media.webm} type="video/webm" />
                    <source src={t.media.mp4} type="video/mp4" />
                  </video>
                )}
              </div>
              <div className="txt">
                <span className="kicker" style={{ color: t.color }}>{t.label[lang]}</span>
                <div className="big">{pct(v, lang)}</div>
                <div className="what">{t.what[lang]}</div>
                <div className="cmp">
                  Québec {pct(q[t.id], lang)}
                  {sembl && <> · {fr ? "MRC semblables" : "Similar RCMs"} {pct(sembl[t.id], lang)}</>}
                </div>
                {/* Pastille brève : le tiers en couleur, le rang ; la phrase complète au survol. */}
                <span
                  className="pill"
                  style={{ color: t.color }}
                  title={`${tiers[lang]}${r ? ` · ${rangPhrase(r, total, lang)}` : ""}`}
                >
                  {teinte && <i style={{ background: teinte }} />}
                  {r ? `${rangTexte(r, lang)} / ${total}` : tiers[lang]}
                </span>
              </div>
            </div>
            <div className="strip" aria-hidden="true">
              {valeurs.map((w, k) => <s key={k} style={{ left: pos(w) }} />)}
              <em style={{ left: pos(q[t.id]) }} />
              {typeof v === "number" && p.classee && <i style={{ left: pos(v) }} />}
            </div>
          </div>
        );
      })}
      {!p.classee && (
        <p className="nord">
          {fr
            ? "Territoire du Nord : chiffres affichés à titre indicatif, sans rang. Ces mesures, conçues pour le sud du Québec, y décrivent mal la réalité."
            : "Northern territory: figures shown for reference only, without a rank. These measures, designed for southern Québec, describe the reality there poorly."}
        </p>
      )}

      <div className="curve">
        <div className="curve-titre">
          {fmt(p.pop2026, lang)} {fr ? "habitants" : "residents"},{" "}
          {fr
            ? `${variation >= 0 ? "en hausse" : "en baisse"} de ${fmt(Math.abs(variation), lang, 1)} % depuis 2016`
            : `${variation >= 0 ? "up" : "down"} ${fmt(Math.abs(variation), lang, 1)}% since 2016`}
        </div>
        <svg viewBox="0 0 428 96" aria-hidden="true">
          <polyline points={serie.map((s) => `${x(s.an)},${y(s.v)}`).join(" ")} fill="none" stroke="#0e6f52" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {serie.map((s) => (
            <g key={s.an}>
              <circle cx={x(s.an)} cy={y(s.v)} r="4" fill={s.an === 2026 ? "#fbf7f1" : "#0e6f52"} stroke="#0e6f52" strokeWidth="2" />
              <text x={x(s.an)} y="94" fontSize="10" fill="#8a8f8c" textAnchor="middle">{s.an}</text>
            </g>
          ))}
        </svg>
        <small>{fr ? "2016 et 2021 : recensements ; 2026 : décret de population (point creux)." : "2016 and 2021: censuses; 2026: population decree (hollow point)."}</small>
      </div>

      <details className="foot">
        <summary>{fr ? "Méthode et sources" : "Method and sources"}</summary>
        {note && <p>{note}</p>}
        <p>{attribution}</p>
      </details>
    </aside>
  );
}

/** Styles du panneau (schéma v2) et des commandes de la carte. */
const CSS = `
.mrc-pastilles { display: flex; gap: 2px; padding: 3px; border-radius: 999px; background: rgba(251,247,241,.95); box-shadow: 0 1px 4px rgba(0,0,0,.15); }
.mrc-pastilles button { border: 0; background: none; border-radius: 999px; padding: 6px 13px; font-size: 13px; font-weight: 600; color: #4a5a52; cursor: pointer; transition: background .4s, color .4s; }
.mrc-pastilles button.on { background: #0e1a15; color: #fff; }
.mrc-pastilles.discret button { font-size: 12px; padding: 5px 11px; font-weight: 500; }
.mrc-pastilles.discret button.on { background: #e3ddd2; color: #0e1a15; }
.mrc-legende { max-width: 30rem; background: rgba(251,247,241,.95); border-radius: 12px; padding: 8px 12px 9px; font-size: 11.5px; color: #4a5a52; box-shadow: 0 1px 4px rgba(0,0,0,.15); }
.mrc-legende .q { margin: 0 0 6px; font-size: 12.5px; font-weight: 700; line-height: 1.3; transition: color .4s; }
.mrc-legende .s { display: flex; flex-wrap: wrap; gap: 4px 12px; }
.mrc-legende span { display: inline-flex; align-items: center; gap: 5px; }
.mrc-legende i { transition: background .4s; }
.mrc-legende i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; }
.mrc-legende i.hach { background: repeating-linear-gradient(135deg, #ece8e0 0 3px, #cfc6b6 3px 5px); }
.mrc-legende i.pt { width: 8px; height: 8px; border-radius: 999px; background: #a4532a; box-shadow: 0 0 0 1.5px #fff; }
.mrc-bulle { position: absolute; z-index: 20; pointer-events: none; background: #0e1a15; color: #fff; font-size: 12px; line-height: 1.35; padding: 6px 9px; border-radius: 7px; max-width: 260px; }
.mrc-bulle b, .mrc-bulle span { display: block; }
.mrc-bulle span { color: #cfd8d3; }

.mrc-panneau { position: absolute; z-index: 15; right: 10px; top: 10px; bottom: 10px; width: min(480px, 45%); overflow-y: auto; overscroll-behavior: contain;
  background: #fbf7f1; border-radius: 18px; box-shadow: 0 10px 40px rgba(20,30,25,.18); color: #1d2421; }
.mrc-panneau .scene { position: relative; }
.mrc-panneau .hero { height: 260px; overflow: hidden; background: linear-gradient(180deg, #f8d6b3 0%, #eab08a 45%, #8fa36b 70%, #6f8a57 100%);
  -webkit-mask-image: linear-gradient(180deg, #000 55%, transparent 100%); mask-image: linear-gradient(180deg, #000 55%, transparent 100%); }
.mrc-panneau .hero .zoom { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center top;
  transform-origin: 37% 50%; animation: mrc-respire 14s ease-in-out infinite alternate; will-change: transform; }
@keyframes mrc-respire { from { transform: scale(1) translateX(0); } to { transform: scale(1.15) translateX(-2%); } }
@media (prefers-reduced-motion: reduce) { .mrc-panneau .hero .zoom { animation: none; } }
.mrc-panneau .hero-text { position: relative; margin-top: -92px; padding: 0 26px; z-index: 3; }
.mrc-panneau .back { border: 0; background: none; padding: 0; font-size: 13px; font-weight: 600; color: #0e6f52; cursor: pointer; }
.mrc-panneau h2 { margin: 6px 0 2px; font-size: 40px; line-height: 1; font-weight: 900; letter-spacing: -.02em; }
.mrc-panneau .sub { font-size: 14px; color: #4a5a52; }
.mrc-panneau .identity { padding: 22px 26px 6px; }
.mrc-panneau .facts { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 10px; }
.mrc-panneau .fact b { display: block; font-size: 22px; font-weight: 800; letter-spacing: -.01em; }
.mrc-panneau .fact span { font-size: 11.5px; color: #6b7570; line-height: 1.25; display: block; }
.mrc-panneau .agebar { margin-top: 16px; }
.mrc-panneau .agebar .bar { display: flex; height: 8px; border-radius: 999px; overflow: hidden; gap: 2px; }
.mrc-panneau .agebar small { display: block; margin-top: 6px; font-size: 11.5px; color: #6b7570; }
.mrc-panneau .meta { margin-top: 14px; font-size: 12px; color: #6b7570; }
.mrc-panneau .chapter-title { padding: 26px 26px 4px; }
.mrc-panneau .chapter-title h3 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -.01em; }
.mrc-panneau .chapter-title p { margin: 4px 0 0; font-size: 13px; color: #6b7570; }
.mrc-panneau .chap { position: relative; display: grid; grid-template-columns: 210px minmax(0,1fr); align-items: center; min-height: 210px; margin-top: 8px; }
.mrc-panneau .chap.right { grid-template-columns: minmax(0,1fr) 210px; }
.mrc-panneau .chap .scene { height: 210px; }
.mrc-panneau .chap.left .scene { -webkit-mask-image: linear-gradient(90deg, #000 60%, transparent 100%); mask-image: linear-gradient(90deg, #000 60%, transparent 100%); }
.mrc-panneau .chap.right .scene { -webkit-mask-image: linear-gradient(270deg, #000 60%, transparent 100%); mask-image: linear-gradient(270deg, #000 60%, transparent 100%); order: 2; }
.mrc-panneau .chap .scene video, .mrc-panneau .chap .scene img { display: block; width: 100%; height: 100%; object-fit: cover; }
.mrc-panneau .chap .txt { padding: 0 22px 0 12px; z-index: 2; text-align: right; }
.mrc-panneau .chap.right .txt { padding: 0 4px 0 26px; margin-right: -28px; order: 1; text-align: left; }
.mrc-panneau .kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
.mrc-panneau .big { font-size: 46px; line-height: 1; font-weight: 900; letter-spacing: -.03em; margin: 4px 0 2px; }
.mrc-panneau .what { font-size: 13px; color: #34413b; line-height: 1.35; }
.mrc-panneau .cmp { font-size: 12px; color: #6b7570; margin-top: 6px; }
.mrc-panneau .pill { display: inline-flex; align-items: center; gap: 5px; margin-top: 6px; font-size: 11px; font-weight: 700; letter-spacing: .01em; cursor: help; }
.mrc-panneau .pill i { width: 8px; height: 8px; border-radius: 999px; flex: none; }
.mrc-panneau .strip { position: relative; height: 14px; margin: 10px 26px 0; }
.mrc-panneau .strip::before { content: ""; position: absolute; left: 0; right: 0; top: 6px; height: 2px; background: rgba(0,0,0,.08); border-radius: 2px; }
.mrc-panneau .strip s { position: absolute; top: 5px; width: 4px; height: 4px; margin-left: -2px; border-radius: 999px; background: rgba(14,26,21,.18); }
.mrc-panneau .strip i { position: absolute; top: 1px; width: 12px; height: 12px; margin-left: -6px; border-radius: 999px; background: #0e1a15; box-shadow: 0 0 0 2px #fbf7f1; }
.mrc-panneau .strip em { position: absolute; top: 0; width: 2px; height: 14px; background: #3f9ba6; }
.mrc-panneau .s-sante { background: linear-gradient(160deg, #f6d4bf 0%, #e9a987 50%, #c97b5e 100%); }
.mrc-panneau .s-logement { background: linear-gradient(200deg, #dfe7ef 0%, #b9c9d8 50%, #8aa1b8 100%); }
.mrc-panneau .s-emploi { background: linear-gradient(160deg, #e8e2c4 0%, #c8bd84 50%, #8f9a5f 100%); }
.mrc-panneau .nord { margin: 18px 26px 0; font-size: 12px; line-height: 1.45; color: #6b7570; }
.mrc-panneau .curve { padding: 30px 26px 8px; }
.mrc-panneau .curve-titre { font-size: 13px; font-weight: 700; margin-bottom: 6px; }
.mrc-panneau .curve svg { display: block; width: 100%; height: auto; }
.mrc-panneau .curve small { display: block; margin-top: 4px; font-size: 11px; color: #8a8f8c; }
.mrc-panneau .foot { padding: 8px 26px 26px; font-size: 12px; color: #6b7570; line-height: 1.45; }
.mrc-panneau .foot summary { cursor: pointer; font-weight: 600; }

/* Téléphone : le panneau monte du bas ; chaque chapitre, la scène pleine largeur puis le texte. */
@media (max-width: 767px) {
  .mrc-legende.cachee-tel { display: none; }
  .mrc-panneau { left: 0; right: 0; bottom: 0; top: auto; width: auto; height: 58%; border-radius: 18px 18px 0 0; }
  .mrc-panneau .hero { height: 200px; }
  .mrc-panneau .hero-text { margin-top: -80px; padding: 0 18px; }
  .mrc-panneau h2 { font-size: 32px; }
  .mrc-panneau .identity { padding: 18px 18px 6px; }
  .mrc-panneau .facts { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .mrc-panneau .chapter-title { padding: 22px 18px 4px; }
  .mrc-panneau .chap, .mrc-panneau .chap.right { grid-template-columns: 1fr; min-height: 0; }
  .mrc-panneau .chap .scene { height: 180px; order: 0 !important;
    -webkit-mask-image: linear-gradient(180deg, #000 60%, transparent 100%) !important; mask-image: linear-gradient(180deg, #000 60%, transparent 100%) !important; }
  .mrc-panneau .chap .txt, .mrc-panneau .chap.right .txt { order: 1; text-align: left; padding: 0 18px; margin: -10px 0 0; }
  .mrc-panneau .strip { margin: 10px 18px 0; }
  .mrc-panneau .curve, .mrc-panneau .foot { padding-left: 18px; padding-right: 18px; }
}
`;
