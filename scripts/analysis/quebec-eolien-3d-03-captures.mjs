// Captures du lab « Le Québec éolien en 3D », pour vérifier le rendu sans
// ouvrir le navigateur à la main.
//
//   node scripts/analysis/quebec-eolien-3d-03-captures.mjs [dossier] [base]
//
// Le serveur de prévisualisation doit tourner (HIDE_DRAFTS=1 next dev -p 3123).
// Sorties : vue d'ensemble, chaque onglet, une année passée, un parc vu de
// près, l'anglais et le format téléphone. La console du navigateur est
// affichée à la fin, sans les avertissements connus du SDK.
//
// Le carte graphique est utilisée (ANGLE / D3D11) : SceneView exige WebGL2.
import { chromium } from "playwright";

const out = process.argv[2] ?? "geodata/10-eolien/40-livrables/captures";
const base = process.argv[3] ?? "http://localhost:3123";
const IGNORER = /big-integer|ibasemaps-api.*layers|Failed to load web scene|status of 404/;

const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"],
});
const journal = [];

async function ouvrir(chemin, vp = { width: 1440, height: 900 }) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: vp.width < 500 ? 2 : 1 });
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type()) && !IGNORER.test(m.text())) journal.push(`[${m.type()}] ${m.text()}`.slice(0, 300));
  });
  page.on("pageerror", (e) => journal.push(`[pageerror] ${e.message}`.slice(0, 300)));
  await page.goto(`${base}${chemin}`, { waitUntil: "domcontentloaded", timeout: 180000 });
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }).catch(() => {});
  await page.waitForSelector(".eol-panneau", { timeout: 120000 });
  await page.waitForTimeout(7000);
  return page;
}
const calme = (page) => page.waitForFunction(() => !window.__eolVue?.updating, null, { timeout: 60000 }).catch(() => {});
const onglet = (page, txt) => page.locator(".eol-panneau .onglets button", { hasText: txt }).first().click();

const p = await ouvrir("/fr/blog/quebec-eolien-3d");
await p.screenshot({ path: `${out}/01-temps.png` });
await onglet(p, "La taille");
await p.waitForTimeout(800);
await p.screenshot({ path: `${out}/02-taille.png` });
await onglet(p, "Où");
await p.waitForTimeout(4000);
await p.screenshot({ path: `${out}/03-ou.png` });
await onglet(p, "Le temps");
await p.locator(".eol-temps input").fill("2008");
await p.waitForTimeout(3000);
await p.screenshot({ path: `${out}/04-annee-2008.png` });
await p.locator(".eol-temps input").fill("2022");
await onglet(p, "Un parc");
await p.locator(".eol-panneau .liste button", { hasText: "Rivière-du-Moulin" }).first().click();
await p.waitForTimeout(6000);
await calme(p);
await p.waitForTimeout(2000);
await p.screenshot({ path: `${out}/05-parc.png` });
await p.close();

const en = await ouvrir("/en/blog/quebec-eolien-3d");
await en.screenshot({ path: `${out}/06-en.png` });
await en.close();

const tel = await ouvrir("/fr/blog/quebec-eolien-3d", { width: 390, height: 844 });
await tel.screenshot({ path: `${out}/07-telephone.png` });
await tel.close();

await browser.close();
console.log(journal.join("\n") || "(console propre)");
console.log(`captures : ${out}`);
