import Link from 'next/link';
import type { Metadata } from 'next';
import { getIntlCards } from '@/lib/intl-catalog';
import { intlMetadata, intlUrl } from '@/lib/intl-seo';
import { INTL_LANDING_LINKS, type IntlLanding } from '@/lib/intl-landings';
import { formatUsdCents } from '@/lib/fx';
import { jsonLd } from '@/lib/seo';
import { ProductGrid } from './ProductGrid';

export function intlLandingMetadata(landing: IntlLanding): Metadata {
  const metadata = intlMetadata({
    title: landing.title,
    description: landing.description,
    path: landing.path,
    clPath: landing.clPath,
  });
  if (!landing.countryCode || !metadata.alternates) return metadata;
  // La página de un país se declara también para ese país (es-MX, es-CO…).
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      languages: {
        ...(metadata.alternates.languages ?? {}),
        [`es-${landing.countryCode}`]: intlUrl(landing.path),
      },
    },
  };
}

/**
 * Página de aterrizaje de taupoc.lat: texto que responde la búsqueda, los
 * productos y un FAQ con el mismo texto que el JSON-LD. Cada tarjeta enlaza a
 * su ficha, así las fichas reciben enlaces desde páginas con contenido.
 */
export async function IntlLandingPage({ landing }: { landing: IntlLanding }) {
  const cards = landing.gender
    ? await getIntlCards({ gender: landing.gender, kind: 'SWIMSUIT' })
    : await Promise.all([
        getIntlCards({ gender: 'FEMALE', kind: 'SWIMSUIT' }),
        getIntlCards({ gender: 'MALE', kind: 'SWIMSUIT' }),
      ]).then(([women, men]) => [...women, ...men]);

  const prices = cards
    .filter((c) => c.available && c.priceCents != null)
    .map((c) => (c.sale?.all ? c.sale.priceCents : (c.priceCents as number)));
  const fromPrice = prices.length > 0 ? Math.min(...prices) : null;

  const crumbs = [
    { name: 'Inicio', href: '/' },
    ...(landing.parent ? [landing.parent] : []),
    { name: landing.h1, href: landing.path },
  ];

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: c.name,
          item: intlUrl(c.href),
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: landing.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      ...(cards.length > 0
        ? [
            {
              '@type': 'ItemList',
              name: landing.productsTitle,
              numberOfItems: cards.length,
              itemListElement: cards.slice(0, 20).map((c, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: intlUrl(c.href),
                name: `${c.productName} ${c.colorName}`,
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(graph)} />

      <nav aria-label="Ruta de navegación" className="mx-auto max-w-[1600px] px-4 pt-6 sm:px-8">
        <ol className="flex flex-wrap items-center gap-2 text-[13px] text-graphite-soft">
          {crumbs.slice(0, -1).map((c) => (
            <li key={c.href} className="flex items-center gap-2">
              <Link href={c.href} className="hover:text-graphite">
                {c.name}
              </Link>
              <span aria-hidden>/</span>
            </li>
          ))}
          <li className="text-graphite">{landing.h1}</li>
        </ol>
      </nav>

      <section className="mx-auto max-w-[1600px] px-4 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-16">
        <p className="text-[13px] text-graphite-soft">{landing.eyebrow}</p>
        <h1 className="mt-3 max-w-[18ch] text-[clamp(38px,6vw,88px)] leading-[0.95]">{landing.h1}</h1>
        <p className="mt-8 max-w-2xl text-[17px] leading-relaxed text-graphite-soft">{landing.intro}</p>
        {fromPrice != null ? (
          <p className="mt-4 text-[15px] text-graphite-soft">
            Desde <span className="text-graphite">{formatUsdCents(fromPrice)}</span> · Precios en dólares
          </p>
        ) : null}
      </section>

      {cards.length > 0 ? (
        <section className="mx-auto max-w-[1600px] px-4 pb-24 sm:px-8">
          <div className="mb-10 flex items-end justify-between gap-6">
            <h2 className="text-[clamp(28px,3.5vw,48px)] leading-none">{landing.productsTitle}</h2>
            <Link
              href="/catalogo"
              className="shrink-0 text-[15px] text-cobalt underline-offset-[6px] hover:underline"
            >
              Ver catálogo
            </Link>
          </div>
          <ProductGrid cards={cards.slice(0, 9)} priority={2} />
        </section>
      ) : null}

      <section className="mx-auto max-w-[1600px] px-4 pb-24 sm:px-8">
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          {landing.sections.map((section) => (
            <div key={section.title}>
              <h2 className="text-[clamp(24px,2.6vw,36px)] leading-tight">{section.title}</h2>
              {section.paragraphs.map((p) => (
                <p key={p} className="mt-4 text-[16px] leading-relaxed text-graphite-soft">
                  {p}
                </p>
              ))}
              {section.bullets ? (
                <ul className="mt-5 space-y-2 text-[15px] leading-relaxed text-graphite-soft">
                  {section.bullets.map((b) => (
                    <li key={b} className="border-t border-hairline pt-2">
                      {b}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1600px] px-4 pb-24 sm:px-8">
        <h2 className="text-[clamp(28px,3.5vw,48px)] leading-none">Preguntas frecuentes</h2>
        <dl className="mt-10 max-w-3xl border-t border-hairline">
          {landing.faq.map((f) => (
            <div key={f.q} className="border-b border-hairline py-5">
              <dt className="text-[17px] text-graphite">{f.q}</dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-graphite-soft">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-[1600px] px-4 sm:px-8">
        <h2 className="text-[22px] leading-none">También te puede servir</h2>
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-[15px]">
          {landing.related.map((href) => (
            <li key={href}>
              <Link href={href} className="text-cobalt underline-offset-[6px] hover:underline">
                {INTL_LANDING_LINKS[href] ?? href}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
