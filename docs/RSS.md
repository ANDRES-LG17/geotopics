# Flujo RSS

El sitio genera un flujo RSS por idioma:

- `/fr/rss.xml` (francés) y `/en/rss.xml` (inglés), sobre el dominio de
  `siteConfig.url` (`src/lib/site.ts`; por defecto https://geotopics.vercel.app)

Código: `src/app/[locale]/rss.xml/route.ts`.

## Qué contiene

Una entrada por proyecto publicado de `content/entries/`: título, enlace,
descripción, fecha y categoría. Se actualiza solo al publicar un proyecto
nuevo; no hay que tocar nada.

## Para qué sirve

1. **Publicar en LinkedIn automáticamente.** LinkedIn no permite publicar desde
   el sitio, pero Buffer, Zapier o Make pueden vigilar el flujo y crear un post
   con el enlace cada vez que aparece un proyecto. LinkedIn muestra entonces la
   vista previa (imagen Open Graph) de la entrada.
2. **Seguir el sitio** desde un lector RSS (Feedly, Inoreader…). El flujo está
   declarado en `src/app/[locale]/layout.tsx`, así que los lectores lo
   encuentran solos.

## Estado (2026-11-27)

- Sigue activo, pero **no está conectado a ninguna automatización**.
- **Se quitó el enlace "RSS" del pie de página**: no le aporta nada a un
  reclutador. Para volver a mostrarlo, añadir en `src/components/Footer.tsx`,
  dentro de la `<ul>` de navegación, un `<li>` con
  `<a href={`/${locale}/rss.xml`}>RSS</a>` (y recuperar `getLocale()`).
