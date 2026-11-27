"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * La sortie de la transition, à l'arrivée sur la page d'un projet.
 *
 * La collection de l'accueil (`ProjectCollection`) ouvre un projet en faisant
 * prendre vie au dessin du fond : la vidéo se termine sur la ville construite.
 * Ici, cette même image reprend la scène, au pixel près, puis glisse vers la
 * gauche et découvre la page — comme le voile de la référence (« veil exits
 * over 800ms after 450ms »).
 *
 * La collection laisse dans `sessionStorage` la position de la vidéo à
 * l'écran ; l'image s'y replace exactement, donc la ville ne bouge pas d'une
 * page à l'autre. Sans cette marque — lien partagé, rechargement, retour
 * arrière —, pas de voile.
 *
 * `useLayoutEffect` : le voile doit être posé avant la première peinture,
 * sinon la page apparaît une image avant d'être recouverte.
 */

export const VEIL_FLAG = "geotopics:veil";

/** La dernière image de la vidéo : la ville finie. */
const CITY_STILL = "/topo/ville-realite-v1-fin.webp";
/**
 * Aucun délai : la ville glisse dès son arrivée. La référence attend 450 ms,
 * mais ici la vidéo vient de finir — toute attente se lit comme un blocage.
 */
const EXIT_MS = 850;
/** Départ franc, arrivée douce : le mouvement prolonge celui de la vidéo. */
const EXIT_EASE = "cubic-bezier(0.55, 0, 0.25, 1)";
/** Hauteur de l'en-tête (h-16) : le voile commence dessous. */
const HEADER_PX = 64;

type Rect = { x: number; y: number; w: number; h: number };

export default function VeilReveal() {
  const [rect, setRect] = useState<Rect | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    let r: Rect | null = null;
    try {
      const raw = sessionStorage.getItem(VEIL_FLAG);
      sessionStorage.removeItem(VEIL_FLAG);
      const p = raw ? JSON.parse(raw) : null;
      if (p && [p.x, p.y, p.w, p.h].every(Number.isFinite)) r = p;
    } catch {
      // Stockage indisponible ou marque illisible : pas de voile.
    }
    if (!r || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- l'état dépend du stockage de session, lisible seulement côté client, et doit précéder la première peinture.
    setRect(r);
  }, []);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!rect || !el) return;
    const anim = el.animate(
      [{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(-101%,0,0)" }],
      { duration: EXIT_MS, easing: EXIT_EASE, fill: "forwards" },
    );
    anim.onfinish = () => setRect(null);
    return () => anim.cancel();
  }, [rect]);

  if (!rect) return null;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      // Sous l'en-tête (z-40), au-dessus de la carte (z-30). Fond blanc : celui
      // de l'accueil autour de la ville.
      // `will-change` : le voile a sa propre couche dès la première image, et le
      // glissement tourne sur le processeur graphique même pendant que la
      // carte se charge sur le fil principal.
      className="pointer-events-none fixed inset-x-0 top-16 bottom-0 z-[35] overflow-hidden bg-surface [will-change:transform]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- image préchargée par l'accueil ; l'optimiseur de Next en ferait un autre fichier à télécharger. */}
      <img
        src={CITY_STILL}
        alt=""
        // Déjà en cache (préchargée par l'accueil) : décodée avant la première
        // peinture, elle ne laisse jamais voir un blanc.
        decoding="sync"
        className="absolute max-w-none"
        style={{ left: rect.x, top: rect.y - HEADER_PX, width: rect.w, height: rect.h }}
      />
    </div>
  );
}
