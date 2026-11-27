import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CATEGORY_PARAM, SEARCH_PARAM } from "@/components/EntryFilters";
import FiltersAutoSubmit from "@/components/FiltersAutoSubmit";
import ProjectCollection from "@/components/ProjectCollection";
import ProjectFilters from "@/components/ProjectFilters";
import { getEntriesByLocale } from "@/lib/content";
import { createPageMetadata } from "@/lib/metadata";
import {
  filterEntries,
  readCategories,
  readSearch,
  type SearchParams,
} from "@/lib/entry-query";
import type { Locale } from "@/i18n/routing";

/**
 * L'accueil est le portfolio : la collection des projets, d'emblée.
 *
 * L'ancienne ouverture (« GeoTopics / Portfolio — … ») a disparu ; son fond
 * axonométrique et sa sphère géodésique sont passés dans la section des
 * projets (`ProjectCollection`), signée d'une ligne au-dessus du titre.
 *
 * L'état de la vue vit dans l'URL — `?category=gis&q=python` — et nulle part
 * ailleurs : la page est rendue sur le serveur à chaque combinaison, donc
 * partageable, indexable et utilisable sans JavaScript.
 *
 * Le formulaire de filtres renvoie vers `#projets` : l'ancre garde la
 * collection à l'écran après un filtrage.
 */

type Props = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });

  return createPageMetadata({
    locale,
    path: "/",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function HomePage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const query = await searchParams;
  const t = await getTranslations("home");
  const tNav = await getTranslations("nav");
  const tf = await getTranslations("filters");
  const te = await getTranslations("entry");

  const entries = getEntriesByLocale(locale);
  const categories = readCategories(query, CATEGORY_PARAM);
  const search = readSearch(query, SEARCH_PARAM);
  const visible = filterEntries(entries, categories, search);

  const items = visible.map((entry) => ({
    slug: entry.slug,
    href: `/blog/${entry.slug}`,
    title: entry.title,
    kicker: te(`filters.${entry.category}`),
    // Couverture provisoire tant que l'entrée n'a pas la sienne
    // (`scripts/build-covers-provisoires.mjs`).
    cover: entry.cover ?? `/covers/${entry.slug}-provisoire.webp`,
  }));

  return (
    // `scroll-mt-16` : l'en-tête collant (h-16) ne doit pas masquer le titre
    // quand on arrive par l'ancre.
    <div id="projets" className="scroll-mt-16">
      <ProjectCollection
        as="h1"
        items={items}
        title={tNav("blog")}
        eyebrow={t("eyebrow")}
        label={t("collectionLabel")}
        toolbar={
          <>
            <ProjectFilters
              entries={entries}
              selected={categories}
              search={search}
              resultsLabel={tf("results", { count: visible.length })}
            />
            <FiltersAutoSubmit />
          </>
        }
      />
    </div>
  );
}
