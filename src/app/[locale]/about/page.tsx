import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Container from "@/components/Container";
import GeodesicMark from "@/components/GeodesicMark";
import { PersonJsonLd } from "@/components/JsonLd";
import Reveal from "@/components/Reveal";
import { gallery } from "@/data/gallery";
import { toolbox } from "@/data/toolbox";
import { createPageMetadata } from "@/lib/metadata";
import { siteConfig } from "@/lib/site";
import type { Locale } from "@/i18n/routing";

/**
 * À propos — une page de marque personnelle, pas un CV.
 *
 * Principes retenus (guides de carrière universitaires, Esri, conseils en
 * marque personnelle, recherche du 2026-11-25) :
 *
 *   - Ouvrir sur une proposition de valeur en une à trois phrases : ce que
 *     j'apporte, pas ce que j'ai été. « Du centimètre au quartier » dit
 *     l'amplitude du profil — de l'arpentage à l'aménagement — d'un coup.
 *   - Une histoire courte (150–300 mots en tout) plutôt qu'une liste de
 *     postes : le recruteur lit vite et oublie les formules toutes faites.
 *   - Des capacités, chacune adossée à UNE preuve concrète et chiffrée quand
 *     c'est possible, tirée du CV maître — jamais inventée.
 *   - Une photo : un humain, pas une fiche. Et un appel clair à la fin.
 *
 * Le téléphone du CV n'apparaît pas ici : le site est public. Le parcours
 * détaillé reste sur LinkedIn.
 */

type Props = { params: Promise<{ locale: Locale }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });

  return createPageMetadata({
    locale,
    path: "/about",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

/**
 * Portrait, recadré en 4:5 (1200 × 1500).
 * Source : assets/about/PRINCIPAL.jpeg → public/about/andres-lozada-v1.webp.
 */
const PHOTO: string | null = "/about/andres-lozada-v1.webp";

/**
 * Six capacités génériques, valables dans plusieurs domaines, choisies d'après
 * ce que demandent les employeurs au Québec, au Canada et en Amérique du Nord
 * (recherche du 2026-11-25) : des données fiables, l'analyse, l'automatisation
 * (SQL, Python, ETL, API), la communication — première compétence citée dans
 * les offres SIG —, le profil « hybride » qui relie technique et métier, et
 * l'adaptation, IA comprise. Aucune référence au CV : le parcours est sur
 * LinkedIn.
 */
/** Deux bandes : terrain et SIG en haut, code et ingénierie en bas. */
const TOOL_ROWS = [
  [...toolbox.acquisition, ...toolbox.gis],
  [...toolbox.dev, ...toolbox.cad],
];

const SKILLS = ["data", "analysis", "automation", "communication", "bridge", "learning"] as const;

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("about");

  return (
    <>
      <PersonJsonLd jobTitle={t("role")} />

      {/* Ouverture : la proposition de valeur à gauche, le portrait à droite,
          sur le même dessin axonométrique que la page des projets. */}
      <section className="relative overflow-clip">
        <div aria-hidden="true" className="topo-pattern absolute inset-0" />
        <Container className="relative grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
          <div>
            <h1 className="text-5xl font-black leading-[0.92] tracking-[-0.04em] text-fg sm:text-7xl">
              {t("headline")}
            </h1>
            <p className="mt-5 text-lg font-semibold tracking-tight text-brand sm:text-xl">
              {t("subline")}
            </p>
            <p className="mt-8 max-w-xl text-lg leading-relaxed font-medium text-fg sm:text-xl">
              {t("lede")}
            </p>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-fg-muted">
              {t("story")}
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
            {/* Le liseré décalé reprend la sphère du site : un cadre, pas une
                vignette de réseau social. */}
            <div aria-hidden="true" className="absolute -inset-3 translate-x-4 translate-y-4 rounded-[2rem] bg-brand-soft" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-brand-ink">
              {PHOTO ? (
                // eslint-disable-next-line @next/next/no-img-element -- portrait déjà au format web ; l'optimiseur n'apporte rien ici.
                <img src={PHOTO} alt={t("photoAlt")} className="h-full w-full object-cover" />
              ) : (
                <div className="topo-pattern-on-dark flex h-full w-full flex-col items-center justify-center gap-4 text-white/70">
                  <GeodesicMark className="h-24 w-24 text-white/50" />
                  <span className="text-xs font-semibold uppercase tracking-[0.18em]">
                    {t("photoPending")}
                  </span>
                </div>
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* Quelques photos (terrain, congrès, à-côtés) qui défilent lentement,
          en petit, entre le portrait et les capacités : un visage humain, sans
          titre ni commande, qui ne prend pas le pas sur le texte. La liste est
          répétée six fois (la boucle glisse de trois copies, ce qui couvre
          les écrans larges) ; les copies sont masquées aux lecteurs d'écran.
          Le survol met en pause (globals.css, `.photo-band`). */}
      <div role="region" aria-label={t("galleryLabel")} className="photo-band mt-4 sm:mt-8">
        <ul className="photo-band-track">
          {[0, 1, 2, 3, 4, 5].map((copy) =>
            gallery.map((photo) => (
              <li
                key={`${photo.id}-${copy}`}
                aria-hidden={copy > 0 || undefined}
                className={`h-28 shrink-0 overflow-hidden rounded-xl bg-brand-soft sm:h-36 ${photo.orientation === "portrait" ? "aspect-[4/5]" : "aspect-[3/2]"}`}
              >
                {photo.src ? (
                  // eslint-disable-next-line @next/next/no-img-element -- vignettes déjà au format web.
                  <img
                    src={photo.src}
                    alt={copy > 0 ? "" : (photo.alt?.[locale] ?? "")}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand/45">
                    <GeodesicMark className="h-8 w-8 sm:h-10 sm:w-10" />
                    <span className="text-[9px] font-semibold uppercase tracking-[0.16em] sm:text-[10px]">
                      {t("photoPending")}
                    </span>
                  </div>
                )}
              </li>
            )),
          )}
        </ul>
      </div>

      <Container className="pb-8">
        {/* Les capacités, en cartes : le titre se lit en trois secondes, la
            phrase dit comment, les étiquettes portent les mots-clés que
            cherchent les recruteurs. */}
        <Reveal>
          <section className="mt-12 sm:mt-16">
            <h2 className="text-3xl font-black tracking-[-0.03em] text-fg sm:text-4xl">
              {t("skillsHeading")}
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-fg-muted">{t("skillsIntro")}</p>

            <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {SKILLS.map((key, i) => (
                <li
                  key={key}
                  className="group flex flex-col rounded-2xl border border-line bg-surface p-6 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(6,58,43,0.35)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-7"
                >
                  <span aria-hidden="true" className="text-3xl font-black tracking-tight text-brand/30 transition-colors duration-300 group-hover:text-brand">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-4 text-xl font-bold leading-snug tracking-tight text-fg">
                    {t(`skills.${key}.title`)}
                  </h3>
                  <p className="mt-3 leading-relaxed text-fg-muted">{t(`skills.${key}.text`)}</p>
                  <ul className="mt-auto flex flex-wrap gap-2 pt-6">
                    {(t.raw(`skills.${key}.tags`) as string[]).map((tag) => (
                      <li key={tag} className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">
                        {tag}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>

        <Reveal>
          {/* La boîte à outils : la barre défilante du projet Viksiom, à
              l'identique (styles dans globals.css, `.marquee`), sur deux
              bandes en sens contraires. Chaque bande contient sa liste deux
              fois ; la seconde copie est masquée aux lecteurs d'écran. */}
          <section className="mt-24 text-center">
            <h2 className="mb-[18px] text-sm font-semibold text-fg-subtle">
              {t("toolboxHeading")}
            </h2>
            <div className="space-y-4">
              {TOOL_ROWS.map((tools, r) => (
                <div key={r} className="marquee">
                  <div className="marquee-track" data-direction={r === 1 ? "right" : "left"}>
                    {tools.map((tool) => (
                      <span key={tool}>{tool}</span>
                    ))}
                    {tools.map((tool) => (
                      <span key={`${tool}-2`} aria-hidden="true">
                        {tool}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </Reveal>

        {/* L'appel : le parcours complet, à un seul endroit. Le courriel et
            les réseaux sont juste en dessous, dans le pied de page. */}
        {siteConfig.social.linkedin && (
          <Reveal>
            <div className="mt-20">
              <a
                href={siteConfig.social.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 rounded-full bg-brand px-7 py-4 text-base font-semibold text-white transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-brand-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand motion-reduce:hover:translate-y-0"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
                {t("linkedinCta")}
              </a>
            </div>
          </Reveal>
        )}
      </Container>
    </>
  );
}
