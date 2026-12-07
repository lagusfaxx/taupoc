import Link from 'next/link';
import { getSettings } from '@/lib/settings';
import { getHiddenLinkFilter } from '@/lib/catalog';
import { Logo } from '@/components/ui/Logo';
import { IconInstagram, IconWhatsapp } from '@/components/ui/Icons';

const COLUMNS = [
  {
    title: 'Competición',
    links: [
      { label: 'Fast skin de competencia', href: '/fast-skin' },
      { label: 'Trajes de baño de competencia', href: '/trajes-de-bano-de-competencia' },
      { label: 'Competencia mujer — knee suits', href: '/traje-de-bano-de-competencia-mujer' },
      { label: 'Competencia hombre — jammers', href: '/traje-de-bano-de-competencia-hombre' },
      { label: 'Niñas, niños y juveniles', href: '/trajes-de-competencia-juveniles' },
      { label: 'Natación máster', href: '/traje-de-competencia-natacion-master' },
      { label: 'Gorros de competencia', href: '/gorro-de-natacion-de-competencia' },
      { label: 'Precios', href: '/precio-traje-de-competencia' },
      { label: 'R-SKIN o VEL-SKIN', href: '/lineas' },
      { label: 'Ver todo', href: '/catalogo' },
    ],
  },
  {
    title: 'Ayuda',
    links: [
      { label: 'Guía de tallas', href: '/guia-de-tallas' },
      { label: 'Cómo ponerse el traje', href: '/como-ponerse-un-traje-de-competencia' },
      { label: 'Cómo cuidar el traje', href: '/como-cuidar-un-traje-de-competencia' },
      { label: 'Retiro en Santiago', href: '/trajes-de-competencia-santiago' },
      { label: 'Envíos y plazos', href: '/envios' },
      { label: 'Compras desde fuera de Chile', href: 'https://taupoc.lat' },
      { label: 'Cambios y devoluciones', href: '/devoluciones' },
      { label: 'Cómo elegir la talla', href: '/blog/como-elegir-la-talla-de-tu-traje-de-competicion' },
      { label: 'Contacto', href: '/contacto' },
    ],
  },
  {
    title: 'TAUPOC Chile',
    links: [
      { label: 'La marca', href: '/marca' },
      { label: 'Homologación World Aquatics', href: '/trajes-homologados-world-aquatics' },
      { label: 'Clubes y equipos', href: '/clubes' },
      { label: 'Venta por mayor', href: '/venta-por-mayor' },
      { label: 'Blog', href: '/blog' },
      { label: 'Términos y condiciones', href: '/terminos' },
    ],
  },
];

export async function Footer() {
  const [settings, isHidden] = await Promise.all([getSettings(), getHiddenLinkFilter()]);
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-ink-900">
      <div className="container py-12 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_repeat(3,1fr)] lg:gap-10">
          <div>
            <Logo src={settings.logoUrl} height={settings.logoHeight} withName={!settings.logoHasName} />
            <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-chalk-faint">
              Distribuidor oficial de TAUPOC Swimwear en Chile. Trajes de competición homologados por
              World Aquatics, con despacho a todo el país.
            </p>

            <div className="mt-6 flex items-center gap-2">
              {settings.whatsapp ? (
                <a
                  href={`https://wa.me/${settings.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="flex h-10 w-10 items-center justify-center border border-line text-chalk-dim transition-colors hover:accent-border hover:accent-text"
                >
                  <IconWhatsapp className="h-[18px] w-[18px]" />
                </a>
              ) : null}
              {settings.instagram ? (
                <a
                  href={`https://instagram.com/${settings.instagram.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-10 w-10 items-center justify-center border border-line text-chalk-dim transition-colors hover:accent-border hover:accent-text"
                >
                  <IconInstagram className="h-[18px] w-[18px]" />
                </a>
              ) : null}
            </div>

            <dl className="mt-7 space-y-1.5 text-[13px] text-chalk-faint">
              <div className="flex gap-2">
                <dt className="sr-only">Correo</dt>
                <dd>
                  <a href={`mailto:${settings.contactEmail}`} className="hover:text-chalk">
                    {settings.contactEmail}
                  </a>
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="sr-only">Teléfono</dt>
                <dd>{settings.contactPhone}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="sr-only">Dirección</dt>
                <dd>{settings.addressLine}</dd>
              </div>
            </dl>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="eyebrow mb-4">{col.title}</h2>
              <ul className="space-y-2.5">
                {col.links.filter((link) => !isHidden(link.href)).map((link) => (
                  <li key={link.href + link.label}>
                    <Link href={link.href} className="text-[14px] text-chalk-dim transition-colors hover:text-chalk">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

      </div>

      <div className="border-t border-line-soft">
        <div className="container flex flex-col gap-3 py-6 text-[12px] text-chalk-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {settings.storeName}. Todos los derechos reservados.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="font-display text-[10px] uppercase tracking-widest">
              Pagos procesados por Mercado Pago
            </span>
            <Link href="/terminos" className="hover:text-chalk">Términos</Link>
            <Link href="/privacidad" className="hover:text-chalk">Privacidad</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
