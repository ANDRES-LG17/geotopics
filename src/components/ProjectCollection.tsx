"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import Globe from "./Globe";
import { VEIL_FLAG } from "./VeilReveal";

/**
 * La collection des projets : une bande de vignettes qu'on fait glisser.
 *
 * Adaptée de « Collect — Moving collection » (ejemplo_portafolio.txt) au
 * dessin du site : fond, polices et couleurs restent les nôtres ; seul le
 * mécanisme est repris.
 *
 *   - La bande est sans fin : la liste est rendue trois fois et la position
 *     est ramenée dans un cycle, d'où le saut invisible.
 *   - On la tire à la souris, au doigt ou au pavé tactile ; relâchée, elle
 *     file sur son élan puis freine (inertie).
 *   - Chaque image est deux fois plus large que son cadre et glisse en sens
 *     inverse de la bande : une parallaxe, donc de la profondeur.
 *   - Au clic, l'image choisie grandit (1,4 s), les voisines s'écartent, et
 *     LA VILLE PREND VIE : le dessin axonométrique du fond se fond dans une
 *     vidéo dont la première image est ce même dessin, au même cadrage. Les
 *     rues se tracent, les courbes de niveau s'effacent devant la vraie
 *     montagne, les bâtiments se construisent — « de la conception à la
 *     réalité ». Le contenu de la section s'efface pour la laisser voir, puis
 *     on part DIRECTEMENT sur la page du projet, où la ville glisse vers la
 *     gauche et découvre la carte (`VeilReveal`).
 *
 * Une seule boucle d'animation, pilotée par un état dans une ref (aucun rendu
 * React par image). Elle ne tourne que si quelque chose bouge, et jamais hors
 * de l'écran ni dans un onglet caché.
 *
 * Chaque vignette reste un vrai lien : sans JavaScript, au clic molette ou
 * avec Ctrl/Cmd, le navigateur fait ce qu'il fait d'habitude. Les deux copies
 * qui servent au bouclage sont cachées aux lecteurs d'écran et au clavier.
 *
 * Mouvement réduit : pas d'inertie, pas de parallaxe, pas d'agrandissement —
 * le clic ouvre le projet tout de suite.
 *
 * Étape 1 : bureau et tablette (≥ 768 px). Sous 768 px, une simple liste
 * verticale en attendant l'étape 2.
 */

export type CollectionItem = {
  slug: string;
  /** Chemin sans langue — « /blog/velo-quebec-levis ». */
  href: string;
  title: string;
  /** Famille de travaux, au-dessus du titre. */
  kicker: string;
  cover: string;
};

/** Durées de l'ouverture (ms). L'agrandissement est celui de la référence. */
const EXPAND_MS = 1400;
/**
 * La ville qui prend vie — vidéo générée (Higgsfield) à partir du dessin
 * source (`assets/scene-source.png`), encodée depuis
 * `assets/transition/ville-realite-1.mp4` : 6 s, 1344 × 768, sans son.
 * Chargée au premier survol de la bande, jamais avant.
 */
const CITY = {
  webm: "/topo/ville-realite-v1.webm",
  mp4: "/topo/ville-realite-v1.mp4",
  /** La dernière image de la vidéo : la ville finie, reprise par `VeilReveal`. */
  still: "/topo/ville-realite-v1-fin.webp",
};

/**
 * Le dessin source fait 1376 × 768 ; la vidéo en garde le centre, 1344 × 768
 * (16 px rognés de chaque côté, mesuré : écart moyen 9/255 à ce décalage,
 * contre 25 à ± 2 px). Ces trois nombres placent la vidéo exactement sur le
 * fond.
 */
const DRAW_W = 1376;
const DRAW_H = 768;
const CITY_CROP_X = 16;
const CITY_W = 1344;

/** La vidéo apparaît par-dessus le fond (même dessin, pleine encre). */
const CITY_IN_MS = 500;
/** Lue à partir de 0,3 s, deux fois plus vite, jusqu'à sa dernière image. */
const CITY_FROM = 0.3;
const CITY_RATE = 2;
/**
 * Départ vers le projet AVANT la fin de la vidéo : la page arrive pendant que
 * la ville finit de se construire, et la reprend sur sa dernière image. Mesuré
 * avant ce réglage : 0,85 s d'image figée entre la fin de la vidéo et le
 * glissement (pause de la vidéo, chargement de la page, délai d'entrée).
 * `CITY_LEAD` est en secondes de vidéo — 0,6 s à vitesse 2, soit 0,3 s réelle.
 */
const CITY_END = 6.0;
const CITY_LEAD = 0.6;
/** Filet de sécurité si la vidéo cale (réseau lent) : on part quand même. */
const LEAVE_MAX_MS = 3400;
/** Le contenu (titre, filtres, vignettes, photo) s'efface : la ville seule. */
const CONTENT_OUT_FROM = 900;
const CONTENT_OUT_MS = 500;

/** Le fond : `scene-v3`, plein derrière les vignettes, éteint sur les 15 % du bas. */
const TOPO_IMAGE =
  'image-set(url("/topo/scene-v3.avif") type("image/avif"), url("/topo/scene-v3.webp") type("image/webp"))';

/**
 * Cadre du dessin : toute la section, comme la vidéo — ainsi la ville se pose
 * trait pour trait sur le fond, sans agrandissement qui la rendrait floue. Sur
 * téléphone, la liste est très haute : une hauteur fixe évite d'agrandir le
 * dessin jusqu'au flou.
 */
const TOPO_BOX = "absolute inset-x-0 top-0 h-[720px] md:h-full";

/**
 * Défilement continu de la bande, en px/s (vers la gauche). Absent de la
 * référence, demandé par l'auteur : la collection vit d'elle-même. Il
 * s'arrête sous la souris (pour viser une vignette), au focus clavier et
 * pendant qu'on tire ; jamais en mouvement réduit.
 */
const DRIFT_PX_S = 38;

/** Sous ce nombre de projets, une bande sans fin se répéterait à l'œil nu. */
const MIN_LOOP = 4;

/** Décalage vertical, en part de la largeur de vignette (7 % de sa hauteur 4:3). */
const OFFSET_Y = [-0.07 * (4 / 3), 0.07 * (4 / 3), 0];

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const quartOut = (p: number) => 1 - (1 - p) ** 4;
const quartInOut = (p: number) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2);

type Expansion = {
  k: number;
  href: string;
  t0: number;
  x0: number;
  y0: number;
  w0: number;
  shift0: number;
  pushed: boolean;
};

export default function ProjectCollection({
  items,
  title,
  label,
  toolbar,
  eyebrow,
  as: Heading = "h2",
}: {
  items: CollectionItem[];
  title: string;
  /** Petite ligne au-dessus du titre — qui signe le portfolio. */
  eyebrow?: string;
  /** `h1` quand la collection ouvre la page. */
  as?: "h1" | "h2";
  /** Nom accessible de la bande (comment s'en servir). */
  label: string;
  /** Filtres et compteur, posés à droite du titre. */
  toolbar?: ReactNode;
}) {
  const router = useRouter();
  const n = items.length;
  const loop = n >= MIN_LOOP;
  const copies = loop ? 3 : 1;
  const slots = Array.from({ length: n * copies }, (_, k) => ({
    k,
    item: items[k % n],
    // La copie du milieu est la seule « réelle » : les deux autres ne servent
    // qu'au bouclage.
    real: !loop || Math.floor(k / n) === 1,
    oy: OFFSET_Y[(k % n) % 3],
  }));

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const overlayImgRef = useRef<HTMLImageElement>(null);
  const cityRef = useRef<HTMLVideoElement>(null);
  const topoRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLLIElement | null)[]>([]);
  const frameRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);

  /** Le clic d'une vignette, branché par l'effet (il a besoin de sa fermeture). */
  const clickRef = useRef<(e: MouseEvent<HTMLAnchorElement>, k: number, href: string) => void>(
    () => {},
  );
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const track = trackRef.current;
    const overlay = overlayRef.current;
    const overlayImg = overlayImgRef.current;
    const city = cityRef.current;
    const topo = topoRef.current;
    const head = headRef.current;
    const globe = globeRef.current;
    if (!section || !stage || !track || !overlay || !overlayImg || !city || !topo || !head || !globe) return;

    /**
     * Charge la vidéo — au premier survol de la bande, pas avant : 1,5 Mo
     * que seul celui qui s'apprête à cliquer doit payer. L'image finale est
     * préchargée aussi, pour que la page du projet l'ait déjà.
     */
    let armed = false;
    function arm() {
      if (armed) return;
      armed = true;
      city!.src = city!.canPlayType('video/webm; codecs="vp9"') ? CITY.webm : CITY.mp4;
      city!.preload = "auto";
      city!.load();
      new Image().src = CITY.still;
    }

    /**
     * Cadre le fond ET la vidéo d'une seule échelle. La vidéo étant un peu
     * plus étroite que le dessin, c'est elle qui doit couvrir la largeur : un
     * `cover` du seul dessin laisserait un liseré blanc de chaque côté pendant
     * la transition. Le fond prend donc la même échelle et le même décalage,
     * et les deux se superposent trait pour trait.
     */
    function placeCity() {
      const bw = topo!.offsetWidth;
      const bh = topo!.offsetHeight;
      const s = Math.max(bw / CITY_W, bh / DRAW_H);
      const left = (bw - CITY_W * s) / 2 - CITY_CROP_X * s;
      const top = (bh - DRAW_H * s) / 2;
      topo!.style.backgroundSize = `${DRAW_W * s}px ${DRAW_H * s}px`;
      topo!.style.backgroundPosition = `${left}px ${top}px`;
      city!.style.left = `${left + CITY_CROP_X * s}px`;
      city!.style.top = `${top}px`;
      city!.style.width = `${CITY_W * s}px`;
      city!.style.height = `${DRAW_H * s}px`;
    }

    function startCity() {
      const go = () => {
        city!.currentTime = CITY_FROM;
        city!.playbackRate = CITY_RATE;
        city!.play().catch(() => {});
      };
      if (city!.readyState >= 1) go();
      else city!.addEventListener("loadedmetadata", go, { once: true });
    }

    const count = n * copies;
    const st = {
      W: 0,
      H: 0,
      cw: 0,
      gap: 0,
      lefts: new Array<number>(count).fill(0),
      shifts: new Array<number>(count).fill(0),
      offset: 0,
      target: 0,
      velocity: 0,
      down: false,
      dragging: false,
      moved: false,
      startX: 0,
      lastX: 0,
      lastT: 0,
      visible: false,
      hover: false,
      focused: false,
      hidden: document.visibilityState === "hidden",
      reduced: false,
      exp: null as Expansion | null,
      raf: 0,
      last: 0,
    };

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    st.reduced = motion.matches;

    function measure() {
      st.W = section!.clientWidth;
      st.H = section!.clientHeight;
      const f = frameRefs.current.find((el) => el && el.offsetWidth > 0);
      st.cw = f ? f.offsetWidth : 0;
      st.gap = parseFloat(getComputedStyle(track!).columnGap) || 0;
      for (let k = 0; k < count; k++) st.lefts[k] = cardRefs.current[k]?.offsetLeft ?? 0;
      placeCity();
      render(performance.now());
    }

    function render(now: number) {
      const { W, H, cw, gap } = st;
      if (!cw) return;
      const step = cw + gap;

      let tx = 0;
      if (loop) {
        const cycle = step * n;
        const wrapped = ((st.offset % cycle) + cycle) % cycle;
        tx = -cycle - wrapped + 0.27 * W;
        track!.style.transform = `translate3d(${tx}px,0,0)`;
      }

      const exp = st.exp;
      const e = exp ? quartOut(clamp01((now - exp.t0) / EXPAND_MS)) : 0;
      const selCenter = exp ? tx + st.lefts[exp.k] + cw / 2 : 0;

      for (let k = 0; k < count; k++) {
        const center = tx + st.lefts[k] + cw / 2;
        const shift = st.reduced ? 0 : clamp(-0.25 * (center - W / 2), -0.45 * cw, 0.45 * cw);
        st.shifts[k] = shift;
        const img = imgRefs.current[k];
        if (img) img.style.transform = `translate3d(${shift}px,0,0)`;

        const card = cardRefs.current[k];
        if (card) {
          const dx = exp && k !== exp.k ? (center < selCenter ? -1 : 1) * 0.5 * W * e : 0;
          card.style.transform = dx ? `translate3d(${dx}px,0,0)` : "";
        }
      }

      if (exp) {
        const x1 = 0.075 * W;
        const y1 = 0.19 * H;
        const w1 = 0.85 * W;
        const h1 = 0.61 * H;
        const h0 = exp.w0 * (4 / 3);
        const w = exp.w0 + (w1 - exp.w0) * e;
        overlay!.style.left = `${exp.x0 + (x1 - exp.x0) * e}px`;
        overlay!.style.top = `${exp.y0 + (y1 - exp.y0) * e}px`;
        overlay!.style.width = `${w}px`;
        overlay!.style.height = `${h0 + (h1 - h0) * e}px`;
        // L'image part exactement comme dans la vignette (deux fois plus
        // large, décalée par la parallaxe) et finit au cadre, en `cover` :
        // jamais étirée.
        overlayImg!.style.width = `${w * (2 - e)}px`;
        overlayImg!.style.transform = `translate3d(${(1 - e) * (-0.5 * exp.w0 + exp.shift0)}px,0,0)`;

        // La ville prend vie : la vidéo (même dessin, pleine encre) monte sur
        // le fond pâle, qui s'efface sous elle.
        const t = now - exp.t0;
        const c = quartOut(clamp01(t / CITY_IN_MS));
        city!.style.opacity = String(c);
        topo!.style.opacity = String(0.14 * (1 - c));
        // Puis le contenu s'efface : il ne reste que la ville qui se construit.
        const out = 1 - quartInOut(clamp01((t - CONTENT_OUT_FROM) / CONTENT_OUT_MS));
        head!.style.opacity = String(out);
        globe!.style.opacity = String(out);
        stage!.style.opacity = String(out);
        overlay!.style.opacity = String(out);
        // La vidéo n'est jamais mise en pause : elle finit seule sur la ville
        // construite, l'image que reprend la page suivante.
        const nearEnd = city!.currentTime >= CITY_END - CITY_LEAD || city!.ended;
        if (!exp.pushed && (nearEnd || t >= LEAVE_MAX_MS)) {
          exp.pushed = true;
          // La page du projet reprend la ville et la fait glisser. Elle reçoit
          // sa position à l'écran : l'image ne bouge pas d'une page à l'autre.
          try {
            const r = city!.getBoundingClientRect();
            sessionStorage.setItem(
              VEIL_FLAG,
              JSON.stringify({ x: r.left, y: r.top, w: r.width, h: r.height }),
            );
          } catch {
            // Stockage indisponible : la page arrivera simplement sans voile.
          }
          routerRef.current.push(exp.href);
        }
      }
    }

    function frame(now: number) {
      const dt = Math.min(64, now - st.last);
      st.last = now;

      if (loop) {
        if (!st.dragging) {
          if (st.reduced) {
            st.velocity = 0;
          } else {
            st.target += st.velocity * clamp(dt, 8, 32) * 1.7;
            st.velocity *= Math.pow(0.91, dt / 16.667);
            if (Math.abs(st.velocity) < 0.002) st.velocity = 0;
          }
        }
        if (drifting()) st.target += (DRIFT_PX_S * dt) / 1000;
        st.offset = st.reduced ? st.target : st.offset + (st.target - st.offset) * 0.18;
        if (Math.abs(st.target - st.offset) < 0.05) st.offset = st.target;
      }

      render(now);

      const busy =
        drifting() ||
        st.dragging ||
        st.velocity !== 0 ||
        st.offset !== st.target ||
        (st.exp !== null && !st.exp.pushed);
      st.raf = busy && st.visible && !st.hidden ? requestAnimationFrame(frame) : 0;
    }

    function drifting() {
      return loop && !st.reduced && !st.dragging && !st.hover && !st.focused && !st.exp;
    }

    function kick() {
      if (st.raf || !st.visible || st.hidden) return;
      st.last = performance.now();
      st.raf = requestAnimationFrame(frame);
    }

    function stop() {
      if (st.raf) cancelAnimationFrame(st.raf);
      st.raf = 0;
    }

    /** Retour à l'état de repos — au retour arrière depuis la page du projet. */
    function reset() {
      if (st.exp) {
        const f = frameRefs.current[st.exp.k];
        if (f) f.style.visibility = "";
      }
      st.exp = null;
      overlay!.style.display = "none";
      city!.pause();
      city!.style.opacity = "0";
      topo!.style.opacity = "";
      head!.style.opacity = "";
      globe!.style.opacity = "";
      stage!.style.opacity = "";
      overlay!.style.opacity = "";
      for (const card of cardRefs.current) if (card) card.style.transform = "";
      render(performance.now());
    }

    /* --- Tirer la bande --------------------------------------------------- */

    function onPointerDown(e: PointerEvent) {
      if (!loop || st.exp || (e.pointerType === "mouse" && e.button !== 0)) return;
      st.down = true;
      st.dragging = false;
      st.moved = false;
      st.velocity = 0;
      st.startX = st.lastX = e.clientX;
      st.lastT = performance.now();
    }

    function onPointerMove(e: PointerEvent) {
      if (!st.down) return;
      if (!st.dragging) {
        // Un seuil, sinon un clic un peu tremblé deviendrait un glissement.
        if (Math.abs(e.clientX - st.startX) < 5) return;
        st.dragging = true;
        st.moved = true;
        stage!.setPointerCapture(e.pointerId);
      }
      const now = performance.now();
      const dx = st.lastX - e.clientX;
      st.target += dx;
      st.velocity = 0.65 * st.velocity + (0.35 * dx) / Math.max(8, now - st.lastT);
      st.lastX = e.clientX;
      st.lastT = now;
      kick();
    }

    function onPointerUp(e: PointerEvent) {
      if (!st.down) return;
      st.down = false;
      if (st.dragging && stage!.hasPointerCapture(e.pointerId)) stage!.releasePointerCapture(e.pointerId);
      st.dragging = false;
      kick();
    }

    /** Pavé tactile : seul le défilement horizontal pousse la bande. */
    function onWheel(e: WheelEvent) {
      if (!loop || st.exp || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      st.target += e.deltaX;
      kick();
    }

    /* --- Clavier ---------------------------------------------------------- */

    const realLinks = () =>
      Array.from(stage!.querySelectorAll<HTMLAnchorElement>("a[data-real]"));

    /** Amène la vignette `i` (copie du milieu) au point d'ancrage de la bande. */
    function align(i: number) {
      if (!loop) return;
      const step = st.cw + st.gap;
      const cycle = step * n;
      let d = (((i * step - st.target) % cycle) + cycle) % cycle;
      if (d > cycle / 2) d -= cycle;
      st.target += d;
      st.velocity = 0;
      kick();
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (st.exp) return;
      const links = realLinks();
      const at = links.indexOf(document.activeElement as HTMLAnchorElement);
      const i = at < 0 ? 0 : (at + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
      e.preventDefault();
      links[i]?.focus({ preventScroll: true });
      align(i);
    }

    /* --- Pause du défilement continu ------------------------------------- */

    function onPointerEnter(e: PointerEvent) {
      arm();
      if (e.pointerType === "mouse") st.hover = true;
    }

    /**
     * Page du projet préchargée dès que la souris (ou le focus) se pose sur
     * sa vignette : au clic, elle est déjà là, et la ville glisse sans
     * attendre le réseau. Une seule demande par projet.
     */
    const prefetched = new Set<string>();
    function onPointerOver(e: Event) {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-href]");
      const href = a?.dataset.href;
      if (!href || prefetched.has(href)) return;
      prefetched.add(href);
      routerRef.current.prefetch(href);
    }

    function onPointerLeave(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      st.hover = false;
      kick();
    }

    function onFocusOut(e: FocusEvent) {
      if (stage!.contains(e.relatedTarget as Node | null)) return;
      st.focused = false;
      kick();
    }

    function onFocusIn(e: FocusEvent) {
      arm();
      st.focused = true;
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-real]");
      // Au clavier seulement : un clic donne aussi le focus, et la bande ne
      // doit pas bouger sous la souris au moment où on clique.
      if (!a || !a.matches(":focus-visible")) return;
      align(Number(a.dataset.index));
    }

    /* --- Ouvrir un projet ------------------------------------------------- */

    clickRef.current = (e, k, href) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (st.moved || Math.abs(st.velocity) > 0.15 || st.exp) {
        e.preventDefault();
        st.moved = false;
        return;
      }
      if (st.reduced) return; // le lien fait son travail, sans mise en scène

      e.preventDefault();
      arm();
      routerRef.current.prefetch(href);

      const f = frameRefs.current[k];
      if (!f) return;
      const fr = f.getBoundingClientRect();
      const sr = section!.getBoundingClientRect();
      st.velocity = 0;
      st.target = st.offset;
      st.exp = {
        k,
        href,
        t0: performance.now(),
        x0: fr.left - sr.left,
        y0: fr.top - sr.top,
        w0: fr.width,
        shift0: st.shifts[k],
        pushed: false,
      };
      overlayImg!.src = items[k % n].cover;
      overlay!.style.display = "block";
      f.style.visibility = "hidden";
      placeCity();
      startCity();
      render(performance.now());
      kick();
    };

    /* --- Cycle de vie ----------------------------------------------------- */

    const io = new IntersectionObserver(([entry]) => {
      st.visible = entry.isIntersecting;
      if (st.visible) kick();
      else stop();
    });
    io.observe(stage);

    const ro = new ResizeObserver(measure);
    ro.observe(section);

    function onVisibility() {
      st.hidden = document.visibilityState === "hidden";
      if (st.hidden) stop();
      else kick();
    }

    function onMotion() {
      st.reduced = motion.matches;
      render(performance.now());
      kick();
    }

    function onPageShow(e: PageTransitionEvent) {
      if (e.persisted) reset();
    }

    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerup", onPointerUp);
    stage.addEventListener("pointercancel", onPointerUp);
    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("keydown", onKeyDown);
    stage.addEventListener("focusin", onFocusIn);
    stage.addEventListener("focusout", onFocusOut);
    stage.addEventListener("pointerenter", onPointerEnter);
    stage.addEventListener("pointerover", onPointerOver);
    stage.addEventListener("focusin", onPointerOver);
    stage.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    window.addEventListener("pageshow", onPageShow);
    measure();

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerup", onPointerUp);
      stage.removeEventListener("pointercancel", onPointerUp);
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("keydown", onKeyDown);
      stage.removeEventListener("focusin", onFocusIn);
      stage.removeEventListener("focusout", onFocusOut);
      stage.removeEventListener("pointerenter", onPointerEnter);
      stage.removeEventListener("pointerover", onPointerOver);
      stage.removeEventListener("focusin", onPointerOver);
      stage.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      window.removeEventListener("pageshow", onPageShow);
      clickRef.current = () => {};
    };
  }, [items, n, loop, copies]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="projets-titre"
      // Largeur de vignette réservée en CSS, avant tout JavaScript : 29 % de
      // la largeur (22 % sur grand écran), plafonnée pour que la vignette et
      // son nom tiennent dans la hauteur de l'écran. Aucun saut au chargement.
      className="relative overflow-clip [--cw:min(29vw,calc((100svh_-_4rem)*0.32))] min-[1100px]:[--cw:min(22vw,calc((100svh_-_4rem)*0.32))]"
    >
      {/* Le fond de l'ancienne ouverture (le dessin axonométrique), sur TOUTE
          la section : les vignettes glissent par-dessus. `scene-v3` ne
          s'éteint que sur les 15 % du bas, sous les noms. */}
      <div
        ref={topoRef}
        className={`topo-pattern ${TOPO_BOX}`}
        style={{ backgroundImage: TOPO_IMAGE }}
        aria-hidden="true"
      />

      {/* La ville qui prend vie, posée sur le fond au même cadrage
          (`placeCity`). Invisible et sans source tant qu'on n'a pas survolé
          la bande. Bureau seulement : sur téléphone, pas d'agrandissement. */}
      <video
        ref={cityRef}
        aria-hidden="true"
        muted
        playsInline
        preload="none"
        className="pointer-events-none absolute hidden max-w-none md:block"
        style={{ opacity: 0 }}
      />

      {/* La sphère géodésique de l'ouverture, à droite du titre, qui sort de
          l'écran. Sur téléphone, derrière le titre et pâlie. Sous la bande
          dans l'empilement : une vignette qui passe devant la couvre. */}
      <div
        ref={globeRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-6 right-[-17vw] w-[48vw] opacity-25 sm:top-8 sm:right-[-8vw] sm:w-[36vw] sm:opacity-40 lg:right-[-2vw] lg:w-[22vw] lg:max-w-[360px] lg:opacity-100"
      >
        <Globe strokeRatio={0.0016} className="w-full text-brand" />
      </div>

      <div ref={headRef} className="relative px-[6%] pt-12 sm:pt-16">
        {eyebrow && (
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-fg-muted sm:text-sm">
            {eyebrow}
          </p>
        )}
        <Heading
          id="projets-titre"
          className="text-[14vw] font-black leading-[0.85] tracking-[-0.045em] text-fg min-[1100px]:text-[10vw]"
        >
          {title}
        </Heading>
        {toolbar && <div className="mt-8 sm:mt-10">{toolbar}</div>}
      </div>

      {/* Bureau et tablette : la bande. */}
      <div
        ref={stageRef}
        role="group"
        aria-roledescription="carrousel"
        aria-label={label}
        className={`relative hidden h-[calc(var(--cw)*4/3*1.14+10.5rem)] touch-pan-y select-none overflow-clip md:block ${loop ? "cursor-grab active:cursor-grabbing" : ""}`}
      >
        <ul
          ref={trackRef}
          // Survol (ou focus clavier) d'une vignette : les autres se
          // désaturent, la visée se lit avant le clic. Un filtre et non une
          // opacité : une vignette transparente laisserait voir le dessin du
          // fond à travers elle.
          className={`relative flex gap-[3vw] pt-[calc(var(--cw)*4/3*0.07+2.75rem)] [will-change:transform] [&>li]:transition-[filter] [&>li]:duration-300 [&:has(a:hover)>li:not(:has(a:hover))]:[filter:grayscale(0.85)_brightness(1.18)] [&:has(a:focus-visible)>li:not(:has(a:focus-visible))]:[filter:grayscale(0.85)_brightness(1.18)] ${loop ? "" : "justify-center"}`}
        >
          {slots.map(({ k, item, real, oy }) => (
            <li
              key={k}
              ref={(el) => {
                cardRefs.current[k] = el;
              }}
              aria-hidden={real ? undefined : true}
              className="w-[var(--cw)] shrink-0"
            >
              <Link
                href={item.href}
                draggable={false}
                tabIndex={real ? undefined : -1}
                data-real={real ? "" : undefined}
                data-index={k % n}
                data-href={item.href}
                onClick={(e) => clickRef.current(e, k, item.href)}
                className="group block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
                style={{ transform: `translateY(calc(var(--cw) * ${oy}))` }}
              >
                <div
                  ref={(el) => {
                    frameRefs.current[k] = el;
                  }}
                  // La vignette visée se soulève, avec une ombre verte.
                  className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-brand-ink transition-[translate,box-shadow] duration-300 ease-out group-hover:-translate-y-2.5 group-hover:shadow-[0_22px_44px_-14px_rgba(6,58,43,0.55)] group-focus-visible:-translate-y-2.5 group-focus-visible:shadow-[0_22px_44px_-14px_rgba(6,58,43,0.55)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- l'image est déplacée à chaque image d'animation ; l'optimiseur de Next n'apporte rien ici. */}
                  <img
                    ref={(el) => {
                      imgRefs.current[k] = el;
                    }}
                    src={item.cover}
                    alt=""
                    draggable={false}
                    decoding="async"
                    className="absolute top-0 left-[-50%] h-full w-[200%] max-w-none object-cover [will-change:transform]"
                  />
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                  {item.kicker}
                </p>
                {/* Jusqu'à trois lignes équilibrées (`text-balance`) : aucun
                    titre n'est tronqué, et la bande réserve la place
                    (hauteur + 10.5rem). */}
                <p className="mt-1.5 line-clamp-3 text-lg font-semibold leading-snug tracking-[-0.01em] text-balance text-fg transition-colors duration-300 group-hover:text-brand group-focus-visible:text-brand">
                  {item.title}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Téléphone (étape 2 à venir) : une liste simple. */}
      <ul className="grid gap-10 px-[6%] pt-8 pb-14 md:hidden">
        {items.map((item) => (
          <li key={item.slug}>
            <Link
              href={item.href}
              className="block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-brand-ink">
                {/* eslint-disable-next-line @next/next/no-img-element -- même image que la bande. */}
                <img src={item.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                {item.kicker}
              </p>
              <p className="mt-1.5 text-lg font-semibold leading-snug tracking-[-0.01em] text-balance text-fg">{item.title}</p>
            </Link>
          </li>
        ))}
      </ul>

      {/* L'image qui grandit, puis le voile : posés sur toute la section. */}
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute z-10 hidden overflow-hidden rounded-2xl bg-brand-ink"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- copie de la vignette choisie. */}
        <img
          ref={overlayImgRef}
          alt=""
          className="absolute top-0 left-0 h-full max-w-none object-cover"
        />
      </div>
    </section>
  );
}
