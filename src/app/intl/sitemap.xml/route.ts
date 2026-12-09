import { getIntlCards } from '@/lib/intl-catalog';
import { storeSiteUrl } from '@/lib/storefront';
import { allIntlLandings } from '@/lib/intl-landings';

export const dynamic = 'force-dynamic';

/**
 * Sitemap de taupoc.lat (el middleware lleva /sitemap.xml a esta ruta). Cada
 * página que también existe en taupoc.cl declara su par con hreflang, igual
 * que en el HTML.
 */
export async function GET() {
  const lat = storeSiteUrl('INTL');
  const cl = storeSiteUrl('CL');
  const cards = await getIntlCards().catch(() => []);
  // Cada ruta con su par en taupoc.cl (null si allá no existe).
  const pages = new Map<string, string | null>([
    ['/', '/'],
    ['/catalogo', '/catalogo'],
    ['/venta-por-mayor', '/venta-por-mayor'],
    ...allIntlLandings().map((l) => [l.path, l.clPath ?? null] as [string, string | null]),
    ...cards.map((c) => [c.href, c.href] as [string, string | null]),
  ]);
  const esc = (s: string) => s.replace(/&/g, '&amp;');
  const body = [...pages]
    .map(([p, clPath]) =>
      [
        '  <url>',
        `    <loc>${esc(lat + p)}</loc>`,
        ...(clPath
          ? [
              `    <xhtml:link rel="alternate" hreflang="es-419" href="${esc(lat + p)}"/>`,
              `    <xhtml:link rel="alternate" hreflang="es-CL" href="${esc(cl + clPath)}"/>`,
              `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(lat + p)}"/>`,
            ]
          : []),
        '  </url>',
      ].join('\n'),
    )
    .join('\n');
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    body +
    '\n</urlset>\n';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
