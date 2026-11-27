/**
 * Couvertures PROVISOIRES des projets — une par entrée de `content/entries/`.
 *
 *     node scripts/build-covers-provisoires.mjs
 *     → public/covers/<slug>-provisoire.webp   (1800 × 1200)
 *
 * Elles ne servent qu'à mettre au point la collection animée de l'accueil
 * avant d'avoir les vraies images. Rien d'inventé ne prétend être une donnée :
 * un dégradé de la palette du site et des courbes de niveau fictives, tirées
 * d'un relief de quelques collines gaussiennes.
 *
 * Paysage (3:2) et non portrait : la vignette de la collection montre l'image
 * deux fois plus large que son cadre (parallaxe), puis l'agrandit en bandeau.
 */

import { readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const RACINE = new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const ENTREES = join(RACINE, "content", "entries");
const SORTIE = join(RACINE, "public", "covers");
mkdirSync(SORTIE, { recursive: true });

const W = 1800;
const H = 1200;

/** Fonds : les seules teintes du site (vert de marque, sarcelle, encres). */
const FONDS = [
  ["#04241d", "#0e6f52", "#0f7d8c"],
  ["#052b33", "#0f7d8c", "#0a4a3a"],
  ["#101c18", "#1d3630", "#0e6f52"],
  ["#063a2b", "#0a4a3a", "#0f7d8c"],
  ["#06363a", "#0f7d8c", "#e0f0f2"],
  ["#052e24", "#0e6f52", "#e3f1ea"],
  ["#0e1a15", "#063a2b", "#0f7d8c"],
];

/** Générateur pseudo-aléatoire graine fixe : la même entrée redonne la même image. */
function alea(graine) {
  let s = graine >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
function graineDe(texte) {
  let h = 2166136261;
  for (const c of texte) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Relief fictif : somme de collines gaussiennes, sur une grille grossière. */
function relief(r) {
  const collines = Array.from({ length: 5 }, () => ({
    x: r() * W, y: r() * H, s: 180 + r() * 420, h: 0.4 + r(),
  }));
  return (x, y) => collines.reduce((z, c) => z + c.h * Math.exp(-((x - c.x) ** 2 + (y - c.y) ** 2) / (2 * c.s ** 2)), 0);
}

/** Courbes de niveau par marching squares, assemblées en segments SVG. */
function courbes(z, niveaux, pas = 12) {
  const nx = Math.ceil(W / pas) + 1;
  const ny = Math.ceil(H / pas) + 1;
  const v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = z(i * pas, j * pas);
  const traces = [];
  for (const n of niveaux) {
    let d = "";
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const a = v[j * nx + i], b = v[j * nx + i + 1], c = v[(j + 1) * nx + i + 1], e = v[(j + 1) * nx + i];
        const pts = [];
        const bord = (p, q, x0, y0, x1, y1) => {
          if ((p < n) !== (q < n)) {
            const t = (n - p) / (q - p);
            pts.push([(x0 + t * (x1 - x0)) * pas, (y0 + t * (y1 - y0)) * pas]);
          }
        };
        bord(a, b, i, j, i + 1, j);
        bord(b, c, i + 1, j, i + 1, j + 1);
        bord(e, c, i, j + 1, i + 1, j + 1);
        bord(a, e, i, j, i, j + 1);
        for (let k = 0; k + 1 < pts.length; k += 2) {
          d += `M${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}L${pts[k + 1][0].toFixed(1)} ${pts[k + 1][1].toFixed(1)}`;
        }
      }
    }
    traces.push({ n, d });
  }
  return traces;
}

const slugs = [...new Set(readdirSync(ENTREES).filter((f) => f.endsWith(".md")).map((f) => f.replace(/\.(fr|en)\.md$/, "")))].sort();

for (const [k, slug] of slugs.entries()) {
  const r = alea(graineDe(slug));
  const [c0, c1, c2] = FONDS[k % FONDS.length];
  const z = relief(r);
  const niveaux = Array.from({ length: 16 }, (_, i) => 0.08 + i * 0.075);
  const lignes = courbes(z, niveaux)
    .map(({ d }, i) => `<path d="${d}" stroke="#ffffff" stroke-opacity="${i % 4 === 0 ? 0.42 : 0.18}" stroke-width="${i % 4 === 0 ? 2.4 : 1.3}"/>`)
    .join("");
  const angle = Math.round(r() * 360);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="g" gradientTransform="rotate(${angle} .5 .5)">
        <stop offset="0" stop-color="${c0}"/><stop offset=".6" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
      </linearGradient>
      <radialGradient id="l" cx="${(0.2 + r() * 0.6).toFixed(2)}" cy="${(0.2 + r() * 0.5).toFixed(2)}" r=".7">
        <stop offset="0" stop-color="#ffffff" stop-opacity=".22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#g)"/>
    <rect width="${W}" height="${H}" fill="url(#l)"/>
    <g fill="none" stroke-linecap="round">${lignes}</g>
  </svg>`;

  const fichier = join(SORTIE, `${slug}-provisoire.webp`);
  await sharp(Buffer.from(svg)).webp({ quality: 78 }).toFile(fichier);
  console.log("  ", fichier);
}
