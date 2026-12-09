import type { Metadata } from 'next';
import Link from 'next/link';
import { getIntlCards } from '@/lib/intl-catalog';
import { intlMetadata } from '@/lib/intl-seo';
import { ProductGrid } from '@/components/intl/ProductGrid';
import { HeroCarousel } from '@/components/intl/HeroCarousel';
import { prisma } from '@/lib/db';
import { COUNTRIES } from '@/lib/international';
import { INTL_LANDING_LINKS, intlCountryPath } from '@/lib/intl-landings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = intlMetadata({
  title: 'TAUPOC — Trajes de competencia homologados World Aquatics',
  absoluteTitle: true,
  description:
    'Trajes de baño de competencia TAUPOC homologados por World Aquatics: jammers y knee suits con envío a ' +
    'México, Colombia, Venezuela, Ecuador, Perú, Argentina y toda Latinoamérica. Pago en dólares con PayPal.',
  path: '/',
  clPath: '/',
});

export default async function IntlHome() {
  const [men, women, banners] = await Promise.all([
    getIntlCards({ gender: 'MALE' }),
    getIntlCards({ gender: 'FEMALE' }),
    prisma.intlBanner.findMany({
      where: { active: true },
      orderBy: { position: 'asc' },
    }),
  ]);

  return (
    <>
      {banners.length > 0 ? (
        <div className="mb-20 sm:mb-28">
          {/* Los banners pueden no traer texto: el título de la página va igual, para buscadores y lectores de pantalla. */}
          <h1 className="sr-only">Trajes de competencia TAUPOC homologados World Aquatics</h1>
          <HeroCarousel slides={banners} />
        </div>
      ) : (
        <section className="mx-auto max-w-[1600px] px-4 pb-20 pt-12 sm:px-8 sm:pb-28 sm:pt-24">
          <h1 className="max-w-[13ch] text-[clamp(44px,8vw,128px)] leading-[0.95]">
            Trajes de competencia para nadar más rápido.
          </h1>
          <p className="mt-8 max-w-xl text-[17px] leading-relaxed text-graphite-soft">
            Jammers y knee suits homologados por World Aquatics, con envío a toda Latinoamérica y pago en
            dólares.
          </p>
        </section>
      )}

      <Collection
        id="hombre"
        title="Hombre"
        subtitle="Jammer"
        href="/catalogo?genero=hombre"
        cards={men}
        priority={2}
      />
      <Collection id="mujer" title="Mujer" subtitle="Knee suit" href="/catalogo?genero=mujer" cards={women} />

      <section className="mx-auto max-w-[1600px] px-4 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="text-[clamp(28px,3.5vw,48px)] leading-none">
              Trajes de baño de competencia para toda Latinoamérica
            </h2>
            <p className="mt-6 text-[16px] leading-relaxed text-graphite-soft">
              Jammers para hombre y knee suits para mujer homologados por World Aquatics, listos para torneos
              federados. Los enviamos por FedEx o DHL a cualquier país de la región: el envío se cotiza con tu
              dirección y pagas en dólares con PayPal.
            </p>
            <p className="mt-4 text-[16px] leading-relaxed text-graphite-soft">
              Traje de competencia, fast skin, malla de competición, vestido de baño o terno de baño: cambia el
              nombre según el país, el traje es el mismo.
            </p>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-[15px]">
              {[
                '/trajes-de-bano-de-competencia',
                '/traje-de-bano-de-competencia-hombre',
                '/traje-de-bano-de-competencia-mujer',
                '/fast-skin',
                '/trajes-homologados-world-aquatics',
              ].map((href) => (
                <li key={href}>
                  <Link href={href} className="text-cobalt underline-offset-[6px] hover:underline">
                    {INTL_LANDING_LINKS[href]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-[22px] leading-none">Envíos por país</h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-6 border-t border-hairline text-[15px]">
              {COUNTRIES.map((c) => (
                <li key={c.slug} className="border-b border-hairline">
                  <Link
                    href={intlCountryPath(c)}
                    className="flex min-h-11 items-center text-graphite underline-offset-[6px] hover:underline"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}

function Collection({
  id,
  title,
  subtitle,
  href,
  cards,
  priority = 0,
}: {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  cards: Awaited<ReturnType<typeof getIntlCards>>;
  priority?: number;
}) {
  if (cards.length === 0) return null;
  return (
    <section id={id} className="mx-auto max-w-[1600px] px-4 pb-28 sm:px-8">
      <div className="mb-10 flex items-end justify-between gap-6">
        <div>
          <h2 className="text-[clamp(32px,4.5vw,64px)] leading-none">{title}</h2>
          <p className="mt-3 text-[15px] text-graphite-soft">{subtitle}</p>
        </div>
        <Link href={href} className="shrink-0 text-[15px] text-cobalt underline-offset-[6px] hover:underline">
          Ver todo
        </Link>
      </div>
      <ProductGrid cards={cards.slice(0, 6)} priority={priority} />
    </section>
  );
}
