import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Container from "./Container";
import { siteConfig } from "@/lib/site";

/**
 * Pied de page du portfolio : une bande vert sombre qui clôt la page.
 *
 * Ce que doit trouver un recruteur arrivé en bas : qui je suis, comment me
 * joindre, où me retrouver. Donc le nom en grand, le courriel en lien évident,
 * et trois grandes icônes — LinkedIn, GitHub, courriel — plutôt qu'une liste
 * de mots qu'on survole sans les lire.
 *
 * Pas de formulaire ni d'appel « engagez-moi » (règle du portfolio) : des
 * liens directs, comme sur une carte de visite.
 *
 * Fond `--brand-ink` (#063a2b) et texte blanc : contraste 12,8:1 pour le
 * blanc, ≥ 7:1 pour le blanc à 70 %. Le motif de courbes est celui des encarts
 * sombres du site (`.topo-pattern-on-dark`).
 */

const NAV = [
  { href: "/", key: "blog" },
  { href: "/about", key: "about" },
] as const;

/* Logos officiels, tracés de Simple Icons (CC0). */
const LINKEDIN_PATH =
  "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";
const GITHUB_PATH =
  "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";

function MailIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
      <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
    </svg>
  );
}

function BrandIcon({ path, className = "" }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/** Grande pastille ronde : 64 px, cible tactile largement au-delà des 44 px. */
const ROUND =
  "group flex flex-col items-center gap-3 rounded-2xl text-white/80 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
const DISC =
  "flex h-16 w-16 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20 transition-[background-color,color,transform] duration-300 group-hover:-translate-y-1 group-hover:bg-white group-hover:text-brand-ink motion-reduce:transition-none motion-reduce:group-hover:translate-y-0";

export default async function Footer() {
  const t = await getTranslations("footer");
  const tNav = await getTranslations("nav");

  // On n'affiche que les liens réellement renseignés dans siteConfig.
  const links = [
    { label: "LinkedIn", href: siteConfig.social.linkedin, icon: <BrandIcon path={LINKEDIN_PATH} className="h-7 w-7" />, external: true },
    { label: "GitHub", href: siteConfig.social.github, icon: <BrandIcon path={GITHUB_PATH} className="h-7 w-7" />, external: true },
    { label: t("emailLabel"), href: `mailto:${siteConfig.email}`, icon: <MailIcon className="h-7 w-7" />, external: false },
  ].filter((l): l is typeof l & { href: string } => Boolean(l.href));

  return (
    <footer className="relative mt-24 overflow-hidden bg-brand-ink text-white">
      <div aria-hidden="true" className="topo-pattern-on-dark absolute inset-0" />

      <Container className="relative py-16 sm:py-20">
        <div className="grid items-end gap-12 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
              {t("kicker")}
            </p>
            <p className="mt-4 text-4xl font-black leading-[0.95] tracking-[-0.03em] sm:text-6xl">
              {siteConfig.author}
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              {t("role")}
            </p>
            <a
              href={`mailto:${siteConfig.email}`}
              className="mt-8 inline-flex items-center gap-3 text-xl font-semibold tracking-tight text-white underline decoration-white/30 decoration-2 underline-offset-8 transition-colors hover:decoration-white sm:text-3xl"
            >
              <MailIcon className="h-6 w-6 shrink-0 text-white/70 sm:h-7 sm:w-7" />
              {siteConfig.email}
            </a>
          </div>

          <ul aria-label={t("linksLabel")} className="flex gap-6 sm:gap-8 lg:justify-end">
            {links.map(({ label, href, icon, external }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  aria-label={label}
                  className={ROUND}
                >
                  <span className={DISC}>{icon}</span>
                  <span aria-hidden="true" className="text-xs font-semibold uppercase tracking-[0.14em]">
                    {label}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Filet en ombre et non en bordure : la règle globale
            `* { border-color }` l'emporterait sur une couleur de bordure. */}
        <div className="mt-14 flex flex-col gap-5 pt-6 text-sm text-white/60 shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="font-bold tracking-tight text-white">
              Geo<span className="text-[#7fd1b0]">Topics</span>
            </Link>
            <nav aria-label={t("navHeading")}>
              <ul className="flex gap-5">
                {NAV.map(({ href, key }) => (
                  <li key={href}>
                    <Link href={href} className="transition-colors hover:text-white">
                      {tNav(key)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <p>
            © {new Date().getFullYear()} {siteConfig.author}. {t("rights")}
          </p>
        </div>
      </Container>
    </footer>
  );
}
