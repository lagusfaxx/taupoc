import Link from 'next/link';
import { mediaSrcSet } from '@/lib/media-url';
import { IntlCartLink } from './CartLink';
import { IconInstagram, IconMail } from '@/components/ui/Icons';
import { COUNTRIES } from '@/lib/international';
import { INTL_LANDING_LINKS, intlCountryPath } from '@/lib/intl-landings';

const GUIDES = [
  '/trajes-de-bano-de-competencia',
  '/traje-de-bano-de-competencia-hombre',
  '/traje-de-bano-de-competencia-mujer',
  '/fast-skin',
  '/trajes-homologados-world-aquatics',
];

/*
 * Marco de taupoc.lat: la marca a la izquierda, tres palabras de navegación
 * y nada más. La interfaz se aparta para que mande la fotografía.
 */

const NAV = [
  { href: '/catalogo?genero=hombre', label: 'Hombre', className: '' },
  { href: '/catalogo?genero=mujer', label: 'Mujer', className: '' },
  // En teléfono no cabe: Hombre y Mujer ya llevan al catálogo.
  { href: '/catalogo', label: 'Catálogo', className: 'hidden sm:list-item' },
];

export interface IntlLogo {
  src: string;
  height: number;
  /** El logo de taupoc.cl es blanco: en esta tienda clara se pasa a negro. */
  darken: boolean;
  /** El archivo ya trae el nombre: no se repite al lado. */
  hasName: boolean;
}

function Brand({ logo }: { logo?: IntlLogo | null }) {
  const name = (
    <span className="font-editorial text-[19px] font-semibold tracking-[0.18em] text-graphite">
      TAUPOC
    </span>
  );
  if (!logo?.src) return name;
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo.src}
        srcSet={mediaSrcSet(logo.src)}
        sizes={`${logo.height * 6}px`}
        alt={logo.hasName ? 'TAUPOC' : ''}
        style={{ height: logo.height, filter: logo.darken ? 'brightness(0)' : undefined }}
        className="w-auto max-w-[200px] object-contain"
      />
      {logo.hasName ? null : name}
    </span>
  );
}

export function IntlHeader({
  cartCount = 0,
  logo,
}: {
  cartCount?: number;
  logo?: IntlLogo | null;
}) {
  return (
    // Fijo arriba, como en taupoc.cl: el carrito queda siempre a la vista.
    <header className="sticky top-0 z-50 bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-6 px-4 sm:h-20 sm:px-8">
        <Link href="/" aria-label="TAUPOC, inicio" className="shrink-0">
          <Brand logo={logo} />
        </Link>
        <nav aria-label="Principal">
          <ul className="flex items-center gap-5 text-[15px] text-graphite sm:gap-8">
            {NAV.map((item) => (
              <li key={item.href} className={item.className}>
                <Link href={item.href} className="underline-offset-[6px] hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <IntlCartLink initial={cartCount} />
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function IntlFooter({
  instagram,
  contactEmail,
}: {
  instagram: string;
  contactEmail: string;
}) {
  return (
    <footer className="mt-32 bg-paper">
      <div className="mx-auto max-w-[1600px] px-4 py-12 text-[13px] text-graphite-soft sm:px-8">
        <nav aria-label="Guías y envíos por país" className="mb-10 grid gap-8 sm:grid-cols-2">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
            {GUIDES.map((href) => (
              <li key={href}>
                <Link href={href} className="hover:text-graphite hover:underline">
                  {INTL_LANDING_LINKS[href]}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
            {COUNTRIES.map((c) => (
              <li key={c.slug}>
                <Link href={intlCountryPath(c)} className="hover:text-graphite hover:underline">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p>
          TAUPOC · Trajes de competencia homologados World Aquatics · Envíos a toda Latinoamérica
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px]">
          <Link
            href="/venta-por-mayor"
            className="inline-flex min-h-11 items-center underline-offset-4 hover:text-graphite hover:underline"
          >
            Venta por mayor
          </Link>
          {instagram ? (
            <a
              href={`https://instagram.com/${instagram.replace('@', '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:text-graphite hover:underline"
              aria-label="Instagram"
            >
              <IconInstagram className="h-5 w-5" /> Instagram
            </a>
          ) : null}
          {contactEmail ? (
            <a
              href={`mailto:${contactEmail}`}
              className="inline-flex min-h-11 items-center gap-2 break-all underline-offset-4 hover:text-graphite hover:underline"
            >
              <IconMail className="h-5 w-5 shrink-0" /> {contactEmail}
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
