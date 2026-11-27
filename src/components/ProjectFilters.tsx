import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CATEGORIES, type Category, type EntryMeta } from "@/lib/entries";
import { CATEGORY_PARAM, SEARCH_PARAM } from "./EntryFilters";

/**
 * Filtres de la collection — la version sobre de `EntryFilters`.
 *
 * Même mécanique, au caractère près : un `<form method="get">` dont l'URL
 * décrit toute la vue (`?category=gis&q=python`), qui fonctionne sans
 * JavaScript et que `FiltersAutoSubmit` soumet dès qu'on coche.
 *
 * Seul le dessin change. Plus de pastilles : des mots en petites capitales,
 * gris au repos, foncés et soulignés d'un trait vert quand ils sont actifs ;
 * le nombre de projets en exposant. La recherche se réduit à une loupe et à
 * un filet. Le total (« 7 entrées ») n'est plus affiché — il est déjà à côté
 * de « Tout » — mais reste annoncé aux lecteurs d'écran.
 */

// Le soulignement est une ombre portée vers l'intérieur et non une bordure :
// la règle globale `* { border-color: var(--line) }` (globals.css, hors
// couche) l'emporte sur les classes de couleur de bordure de Tailwind.
const ITEM =
  "inline-block pb-1.5 text-xs font-semibold uppercase tracking-[0.16em] transition-[color,box-shadow]";
const ON = "text-fg shadow-[inset_0_-2px_0_var(--brand)]";
const OFF = "text-fg-muted hover:text-fg hover:shadow-[inset_0_-2px_0_var(--line)]";

export default function ProjectFilters({
  entries,
  selected,
  search,
  resultsLabel,
  basePath = "/",
}: {
  /** Toutes les entrées, non filtrées : les compteurs annoncent le total. */
  entries: EntryMeta[];
  selected: Category[];
  search: string;
  /** « 7 entrées » — annoncé aux lecteurs d'écran après chaque filtrage. */
  resultsLabel: string;
  /** Page qui porte la collection (« / », ou l'aperçu de travail). */
  basePath?: string;
}) {
  const t = useTranslations("entry");
  const tf = useTranslations("filters");

  const countFor = (category: Category) =>
    entries.filter((e) => e.category === category).length;

  const present = CATEGORIES.filter((c) => countFor(c) > 0);
  const active = selected.length > 0 || search.length > 0;
  const reset = { pathname: basePath, hash: "projets" };

  return (
    <form method="get" action="#projets" data-filters>
      {/* Recherche à la suite des familles, pas rejetée à droite : la droite
          appartient à la sphère. */}
      <fieldset className="flex flex-wrap items-end gap-x-12 gap-y-5">
        <legend className="sr-only">{tf("legend")}</legend>

        <div className="flex flex-wrap items-end gap-x-6 gap-y-3 sm:gap-x-8">
          <Link
            href={reset}
            aria-current={active ? undefined : "page"}
            className={`${ITEM} ${active ? OFF : ON}`}
          >
            {t("filters.all")}
            <sup className="ml-1 text-[10px] font-medium tracking-normal opacity-70">
              {entries.length}
            </sup>
          </Link>

          {present.map((category) => {
            const checked = selected.includes(category);
            return (
              <label key={category} className="cursor-pointer select-none">
                <input
                  type="checkbox"
                  name={CATEGORY_PARAM}
                  value={category}
                  checked={checked}
                  readOnly
                  className="peer sr-only"
                />
                <span
                  className={`${ITEM} ${checked ? ON : OFF} peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-brand`}
                >
                  {t(`filters.${category}`)}
                  <sup className="ml-1 text-[10px] font-medium tracking-normal opacity-70">
                    {countFor(category)}
                  </sup>
                </span>
              </label>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 pb-1.5 text-fg-muted shadow-[inset_0_-1px_0_var(--line)] transition-[color,box-shadow] focus-within:text-fg focus-within:shadow-[inset_0_-1px_0_var(--brand)]">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="m13 13 4 4" strokeLinecap="round" />
            </svg>
            <span className="sr-only">{tf("searchLabel")}</span>
            <input
              type="search"
              name={SEARCH_PARAM}
              defaultValue={search}
              placeholder={tf("searchPlaceholder")}
              className="w-44 bg-transparent text-sm text-fg placeholder:text-fg-subtle focus:outline-none sm:w-52"
            />
          </label>

          {/* Retiré par `FiltersAutoSubmit` quand JavaScript est là. */}
          <button
            type="submit"
            data-filters-submit
            className="text-xs font-semibold uppercase tracking-[0.16em] text-brand hover:text-brand-ink"
          >
            {tf("apply")}
          </button>

          {active && (
            <Link
              href={reset}
              className="text-xs font-semibold uppercase tracking-[0.16em] text-fg-muted hover:text-brand"
            >
              {tf("clear")}
            </Link>
          )}
        </div>
      </fieldset>

      <p aria-live="polite" className="sr-only">
        {resultsLabel}
      </p>
    </form>
  );
}
