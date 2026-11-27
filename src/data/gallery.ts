/**
 * Photos de la bande qui défile sur la page « À propos » : terrain, congrès
 * et à-côtés.
 *
 * Sources : assets/about/galerie/<n>.png (retouchées dans Higgsfield à partir
 * de assets/about/<n>.jpeg) → public/about/galerie/<id>-v1.webp, en 960 × 640
 * (paysage) ou 512 × 640 (portrait). L'ordre alterne les trois photos de
 * conférence avec les autres, pour que la boucle n'en montre jamais deux
 * de suite.
 */
export type GalleryPhoto = {
  id: string;
  orientation: "portrait" | "landscape";
  src: string | null;
  alt: { fr: string; en: string } | null;
};

const photo = (id: string, orientation: GalleryPhoto["orientation"], fr: string, en: string): GalleryPhoto => ({
  id,
  orientation,
  src: `/about/galerie/${id}-v1.webp`,
  alt: { fr, en },
});

export const gallery: GalleryPhoto[] = [
  photo(
    "conference-auditoire",
    "landscape",
    "En présentation devant un auditoire, une carte SIG projetée sur deux écrans",
    "Presenting to an audience, a GIS map projected on two screens",
  ),
  photo(
    "affiche-cag-2024",
    "portrait",
    "Devant mon affiche au congrès de l'Association canadienne des géographes, 2024",
    "Beside my poster at the Canadian Association of Geographers conference, 2024",
  ),
  photo(
    "conference-analyse",
    "landscape",
    "En conférence, une jointure de données et sa table attributaire à l'écran",
    "Speaking at a conference, a data join and its attribute table on screen",
  ),
  photo(
    "terrain-montagne",
    "landscape",
    "Sur le terrain, en montagne, face à une vallée",
    "In the field, in the mountains, overlooking a valley",
  ),
  photo(
    "conference-sig",
    "landscape",
    "En conférence, montrant une carte d'occupation du sol",
    "Speaking at a conference, pointing to a land-use map",
  ),
  photo(
    "badge-cag-carleton",
    "portrait",
    "Mon badge du congrès de l'Association canadienne des géographes, à l'Université Carleton",
    "My Canadian Association of Geographers conference badge, at Carleton University",
  ),
  photo(
    "atelier-carte",
    "landscape",
    "Lecture d'une carte en atelier, les mains sur le plan",
    "Reading a map together in a workshop",
  ),
];
