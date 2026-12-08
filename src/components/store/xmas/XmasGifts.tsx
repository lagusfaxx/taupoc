import Link from 'next/link';
import { LANDINGS } from '@/lib/landings';
import { IconArrow } from '@/components/ui/Icons';
import { Gift } from './Ornaments';

const IDEAS = [
  { href: LANDINGS.mujer.path, title: 'Para ella', text: 'Knee suits y trajes de competencia mujer', tone: 'from-xmas-red/30' },
  { href: LANDINGS.hombre.path, title: 'Para él', text: 'Jammers homologados', tone: 'from-xmas-pine/40' },
  { href: LANDINGS.juveniles.path, title: 'Para los más chicos', text: 'Trajes juveniles desde talla 20', tone: 'from-xmas-gold/25' },
  { href: LANDINGS.gorro.path, title: 'Detalle de regalo', text: 'Gorros de competencia', tone: 'from-xmas-red/30' },
];

/** Guía de regalos: cuatro accesos por destinatario, bajo la portada navideña. */
export function XmasGifts() {
  return (
    <section aria-label="Ideas de regalo" className="border-b border-line bg-ink-900">
      <div className="container py-10 lg:py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="font-display text-[11px] font-semibold uppercase tracking-mega text-xmas-gold">Guía de regalos</p>
            <h2 className="mt-2 font-display text-[24px] leading-none text-chalk lg:text-[30px]">¿A quién le regalas?</h2>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {IDEAS.map((idea) => (
            <li key={idea.href}>
              <Link
                href={idea.href}
                className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-[8px] border border-line bg-gradient-to-br ${idea.tone} to-ink-800 p-4 transition-colors hover:border-xmas-gold/60 lg:p-5`}
              >
                <Gift className="h-7 w-7 text-xmas-gold transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110" />
                <span className="mt-8 block">
                  <span className="block font-display text-[17px] uppercase leading-tight text-chalk lg:text-[20px]">
                    {idea.title}
                  </span>
                  <span className="mt-1.5 flex items-center justify-between gap-2 text-[13px] leading-snug text-chalk-dim">
                    {idea.text}
                    <IconArrow className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
