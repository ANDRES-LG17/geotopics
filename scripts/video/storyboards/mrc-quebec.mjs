/**
 * Vidéo du lab « Le Québec des MRC » — essai 3, ~26 s, LinkedIn 4:5.
 *
 * Mise en page BUREAU, fenêtre 1080 × 1350 (échelle A) : la carte en plein
 * écran, caméra à plat. Tableau validé le 2026-12-10 :
 *
 *   tout le Québec (Nord compris), sans fiche → Québec méridional, la fiche de
 *   Les Etchemins s'ouvre → saut d'échelle dans la MRC (municipalités) → saut
 *   vers Montréal (Logement) → saut vers La Nouvelle-Beauce (Emploi) → zoom de
 *   montage sur la fiche → retour au Québec, les trois thèmes → carte finale
 *   sur tout le Québec en Santé (raccord avec la première image).
 *
 * Un saut = la caméra recule (0,6 s), la carte change de thème, clic sur la
 * MRC suivante (sans curseur), puis plongée sur elle (0,7 s).
 *
 * Chiffres : calculés depuis le GeoJSON du lab ou lus dans la fiche, jamais
 * écrits à la main. Essai court : VIDEO_TEST=1 (s'arrête après Montréal).
 */

const TOUT = [[-79.9, 44.9], [-57.0, 62.7]];
const MERID = [[-79.3, 45.0], [-64.0, 49.2]];
// Un point À L'INTÉRIEUR de chaque MRC (le centre de l'emprise de Montréal tombe sur Laval).
const MRC = {
  etch: { nom: "Les Etchemins", clic: [-70.4, 46.35] },
  mtl: { nom: "Montréal", clic: [-73.6, 45.52] },
  nb: { nom: "La Nouvelle-Beauce", clic: [-71.03, 46.45] },
};
const C = { sante: "#a4532a", logement: "#3b5f80", emploi: "#6d6a2c" };
const PANNEAU = ".mrc-panneau";
const CARTE_EMPLOI = ".mrc-panneau .corps > .chap:nth-child(6)";
// La fiche s'arrête 400 px au-dessus du bas : la place des titres.
const FICHE_BAS = 400;
// Zone libre pour la MRC : à gauche de la fiche (480 px), au-dessus du titre.
const PAD_MRC = { top: 170, bottom: 440, left: 60, right: 560 };
const PAD_TOUT = { top: 130, bottom: 330, left: 10, right: 10 };
const PAD_MERID = { top: 150, bottom: 380, left: 10, right: 10 };
const TEST = process.env.VIDEO_TEST === "1";

/**
 * « 3 sur 4 », « 1 sur 17 » : la fréquence naturelle la plus simple. Sous
 * 50 % : « 1 sur d » au plus près ; sinon le plus petit dénominateur à
 * 1,5 point près. Au-delà de 1,5 point d'écart : erreur, on ne force pas.
 */
function frequence(p) {
  let r = null;
  if (p < 50) r = { n: 1, d: Math.round(100 / p) };
  else for (let d = 2; d <= 12 && !r; d++) for (let n = 1; n < d && !r; n++) if (Math.abs((100 * n) / d - p) <= 1.5) r = { n, d };
  if (!r || Math.abs((100 * r.n) / r.d - p) > 1.5) throw new Error(`Pas de fréquence simple pour ${p} %`);
  return r;
}

export default {
  id: "mrc-quebec",
  path: "/fr/blog/mrc-quebec",
  poster: 0,
  accent: "#14261f",
  // Pas de `capture` : fenêtre du format, 1080 × 1350 en 2× (bureau).

  async run(v) {
    const { page } = v;
    const map = (fn, arg) => page.evaluate(fn, arg);
    let D; // chiffres et vues

    await v.setup(async () => {
      await page.addStyleTag({
        content: [
          "header.sticky,figcaption{display:none!important}",
          ".maplibregl-ctrl-attrib,.maplibregl-ctrl-top-right,.mrc-pastilles.discret{display:none!important}",
          "p.pointer-events-none.absolute.bottom-9{display:none!important}",
          // La carte occupe toute la fenêtre.
          ".rounded-xl.border-line:has(.maplibregl-map){position:fixed!important;inset:0!important;z-index:9999!important;height:auto!important;border-radius:0!important;border:0!important}",
          "html,body{overflow:hidden!important}",
          `.mrc-panneau{bottom:${FICHE_BAS}px!important}`,
        ].join(""),
      });
      await page.waitForFunction(() => window.__geoVideo.map.getSource("mrc"));

      // Chiffres et vues, depuis les données du lab.
      D = await map(async ({ TOUT, MERID, MRC, PAD }) => {
        const m = window.__geoVideo.map;
        m.resize();
        const d = await (await fetch("/data/mrc-quebec-v1.geojson")).json();
        const emprise = (f) => {
          let w = 180, s = 90, e = -180, n = -90;
          const mar = (c) => (typeof c[0] === "number" ? ((w = Math.min(w, c[0])), (e = Math.max(e, c[0])), (s = Math.min(s, c[1])), (n = Math.max(n, c[1]))) : c.forEach(mar));
          mar(f.geometry.coordinates);
          return [[w, s], [e, n]];
        };
        const vue = (bb, pad) => {
          const c = m.cameraForBounds(bb, { padding: pad });
          return { center: [c.center.lng, c.center.lat], zoom: c.zoom, pitch: 0, bearing: 0 };
        };
        // Vue de recul du saut : zoom 6,4, la MRC visée en bas à gauche de la
        // zone libre (x 260, y 880). Les MRC visées sont au sud : centrées,
        // l'image montrait surtout les États-Unis ; ainsi le Québec la remplit.
        const recul = (ll) => {
          m.jumpTo({ center: ll, zoom: 6.4 });
          const p = m.project(ll);
          const c = m.unproject([p.x + (m.getCanvas().clientWidth / 2 - 260), p.y + (m.getCanvas().clientHeight / 2 - 880)]);
          return { center: [c.lng, c.lat], zoom: 6.4, pitch: 0, bearing: 0 };
        };
        const out = { quebec: d.metadata.quebec, classees: d.metadata.classees, vues: { tout: vue(TOUT, PAD.tout), merid: vue(MERID, PAD.merid) } };
        for (const [k, o] of Object.entries(MRC)) {
          const f = d.features.find((x) => x.properties.nom === o.nom);
          out[k] = f.properties;
          out.vues[k] = vue(emprise(f), PAD.mrc);
          out.vues[`${k}Recul`] = recul(o.clic);
        }
        return out;
      }, { TOUT, MERID, MRC, PAD: { tout: PAD_TOUT, merid: PAD_MERID, mrc: PAD_MRC } });

      // Préchargement des tuiles de chaque vue, hors caméra.
      for (const vue of Object.values(D.vues)) {
        await v.jump(vue);
        for (let i = 0; i < 80; i++) {
          await page.clock.runFor(200);
          if (await map(() => window.__geoVideo.map.areTilesLoaded())) break;
          await new Promise((r) => setTimeout(r, 150));
        }
      }
      // Préchargement des trois fiches et de leurs municipalités, puis fermeture.
      for (const k of ["etch", "mtl", "nb"]) {
        await v.jump(D.vues[`${k}Recul`]);
        await page.clock.runFor(300);
        await v.at(MRC[k].clic);
        await v.click();
        await page.clock.runFor(1500);
        await page.waitForLoadState("networkidle");
        await page.clock.runFor(1200);
      }
      await v.key("Escape");
      await page.clock.runFor(2500);
      await v.hideCursor();
      await page.mouse.move(40, 110); // sur la légende : aucune bulle de survol
      await v.jump(D.vues.tout);
      await page.clock.runFor(800);
    });

    const theme = (label) =>
      map((l) => { [...document.querySelectorAll(".mrc-pastilles:not(.discret) button")].find((b) => b.textContent === l).click(); }, label);
    /** Clic sans curseur sur la MRC, puis la caméra du lab s'efface devant celle du scénario. */
    const choisir = async (k) => {
      const p = await map((ll) => {
        const m = window.__geoVideo.map, r = m.getCanvas().getBoundingClientRect(), q = m.project(ll);
        return { x: r.left + q.x, y: r.top + q.y };
      }, MRC[k].clic);
      await page.mouse.click(p.x, p.y);
      await map(() => { window.__geoVideo.map.stop(); });
      await page.mouse.move(900, 300); // sur la fiche : aucune bulle
      // Le défilement automatique de la fiche s'arrête : c'est le scénario qui la mène.
      await map((s) => { document.querySelector(s)?.dispatchEvent(new WheelEvent("wheel")); }, PANNEAU);
    };
    /** Défilement de la fiche jusqu'au bas de la carte du thème i, image par image. */
    const defiler = async (i, sec) => {
      const { de, a } = await map(([s, i]) => {
        const el = document.querySelector(s), c = el.querySelectorAll(".chap")[i];
        return { de: el.scrollTop, a: Math.max(0, c.offsetTop + c.offsetHeight - el.clientHeight + 16) };
      }, [PANNEAU, i]);
      const n = Math.max(1, Math.round(sec * 30));
      for (let j = 1; j <= n; j++) {
        const x = j / n, k = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        await map(([s, y]) => { document.querySelector(s).scrollTop = y; }, [PANNEAU, de + (a - de) * k]);
        await v.wait(1 / 30);
      }
    };

    // ── 0–2,4 s · CROCHET : tout le Québec, Nord compris ; puis la caméra descend.
    v.caption("apple", { fr: "Les écarts régionaux,<br>MRC par MRC" }, { fr: "Accès aux urgences · logement · emploi" }, 2.4);
    await v.wait(1.3);
    await v.camera(D.vues.merid, 1.1);
    await v.wait(1.1);

    // ── 2,4–3,8 s · La fiche de Les Etchemins s'ouvre ; saut dans la MRC.
    await choisir("etch");
    await v.wait(0.5);
    await v.camera(D.vues.etch, 0.8);
    await v.wait(0.8);

    // ── 3,8–7,4 s · SANTÉ.
    const fs = frequence(D.etch.sante);
    const fois = Math.round(D.etch.sante / D.quebec.sante);
    console.log(`  santé : ${D.etch.sante} % → ${fs.n} sur ${fs.d} ; ${fois} × Québec (${D.quebec.sante} %) ; rang ${D.etch.sante_rang}`);
    v.caption("apple", { fr: `${fs.n} habitants sur ${fs.d}` },
      { fr: `à plus de 30 min de route d'une urgence.<br>${fois} fois la moyenne du Québec.` }, 3.6,
      { kicker: { fr: `Santé · ${MRC.etch.nom}` }, color: C.sante });
    await v.wait(3.6);

    // ── 7,4–8,7 s · SAUT vers Montréal ; la carte vire à l'ardoise.
    await v.camera(D.vues.mtlRecul, 0.6);
    await v.wait(0.1);
    await theme("Logement");
    await v.wait(0.5);
    await choisir("mtl");
    await v.camera(D.vues.mtl, 0.7);
    await v.wait(0.7);

    // ── 8,7–12,3 s · LOGEMENT.
    const fl = frequence(D.mtl.logement);
    const fe = frequence(D.etch.logement);
    console.log(`  logement : Montréal ${D.mtl.logement} % → ${fl.n} sur ${fl.d} (rang ${D.mtl.logement_rang}) ; Etchemins ${D.etch.logement} % → 1 sur ${fe.d}`);
    v.caption("apple", { fr: `${fl.n} ménage sur ${fl.d}` },
      { fr: `consacre 30 % ou plus de son revenu au logement.<br>${MRC.etch.nom} : ${fe.n} sur ${fe.d}.` }, 3.6,
      { kicker: { fr: `Logement · ${MRC.mtl.nom}` }, color: C.logement });
    await v.wait(3.6);

    if (TEST) {
      v.caption("end", { fr: "Trouvez votre MRC" }, { fr: "Andrés Lozada — géomatique, Québec" }, 2,
        { kicker: { fr: "Carte interactive" }, url: "geotopics.vercel.app" });
      await v.wait(2);
      return;
    }

    // ── 12,3–13,6 s · SAUT vers La Nouvelle-Beauce ; la carte vire à l'olive.
    await v.camera(D.vues.nbRecul, 0.6);
    await v.wait(0.1);
    await theme("Emploi");
    await v.wait(0.5);
    await choisir("nb");
    await v.camera(D.vues.nb, 0.7);
    await defiler(2, 0.7);

    // ── 13,6–17,2 s · EMPLOI.
    const big = await map((s) => [...document.querySelectorAll(`${s} .big`)].map((e) => e.textContent), PANNEAU);
    console.log(`  emploi : ${D.nb.emploi} % (fiche : ${big[2]}), rang ${D.nb.emploi_rang} sur ${D.classees}`);
    const rang = D.nb.emploi_rang === 1 ? "1<sup>re</sup>" : `${D.nb.emploi_rang}<sup>e</sup>`;
    v.caption("apple", { fr: `${rang} sur ${D.classees}` },
      { fr: `${big[2]} des 25–64 ans ont un emploi.` }, 3.6,
      { kicker: { fr: `Emploi · ${MRC.nb.nom}` }, color: C.emploi });
    await v.wait(3.6);

    // ── 17,2–18,6 s · ZOOM DE MONTAGE sur la carte Emploi de la fiche.
    await v.zoom(CARTE_EMPLOI, 0.5, { top: 40, bottom: 40, left: 40, right: 40 });
    await v.wait(1.0);
    await v.zoom("full", 0.4);
    await v.wait(0.4);

    // ── 18,6–22 s · RETOUR au Québec méridional, fiche fermée ; les trois thèmes.
    await v.key("Escape");
    await map(() => { window.__geoVideo.map.stop(); });
    await v.camera(D.vues.merid, 1.0);
    await v.wait(0.2);
    v.caption("apple", { fr: "104 MRC.<br>Trois indicateurs." }, { fr: "Une carte pour comparer les territoires." }, 3.2);
    await v.wait(0.8);
    await theme("Santé");
    await v.wait(0.6);
    await theme("Logement");
    await v.wait(0.6);
    await theme("Emploi");
    await v.wait(0.6);

    // ── 22–26,5 s · CARTE FINALE : tout le Québec en Santé, comme la première image.
    await v.camera(D.vues.tout, 1.0);
    await theme("Santé");
    await v.wait(0.4);
    v.caption("end", { fr: "Trouvez votre MRC", en: "Find your RCM" },
      { fr: "Andrés Lozada — géomatique, Québec", en: "Andrés Lozada — geomatics, Québec" }, 4.6,
      { kicker: { fr: "Carte interactive", en: "Interactive map" }, url: "geotopics.vercel.app" });
    await v.wait(4.6);
  },
};
