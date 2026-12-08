import Link from 'next/link';
import type { ChristmasCampaign } from '@/lib/christmas';
import { Gift, Snowflake } from './Ornaments';

/**
 * Barra de anuncio de Navidad: reemplaza a la de siempre mientras dura la
 * campaña. Cupón vigente y cuenta regresiva de despacho, en una sola línea.
 */
export function XmasBar({ campaign }: { campaign: ChristmasCampaign }) {
  const { coupon, daysLeft, shipByLabel } = campaign;

  const quedan = daysLeft === 1 ? 'queda 1 día' : `quedan ${daysLeft} días`;
  // En el celular la barra dice lo justo: el plazo completo no cabe en una línea.
  const plazo =
    daysLeft == null ? null : daysLeft === 0 ? (
      'Último día para recibir antes del 24'
    ) : (
      <>
        <span className="hidden md:inline">Compra hasta el {shipByLabel} y llega antes del 24 · {quedan}</span>
        <span className="md:hidden">Llega antes del 24 · {quedan}</span>
      </>
    );

  const partes = [
    coupon ? (
      <span key="c">
        Cupón <strong className="font-bold text-xmas-gold">{coupon.code}</strong> · {coupon.label}
      </span>
    ) : (
      <span key="c">Navidad TAUPOC · Regalos para nadadores</span>
    ),
    plazo ? <span key="p">{plazo}</span> : null,
  ].filter(Boolean);

  return (
    <div className="relative bg-xmas-red-deep">
      <div aria-hidden className="xmas-ribbon h-[3px] w-full opacity-90" />
      <Link
        href="/catalogo"
        className="group container flex min-h-9 items-center justify-center gap-2.5 py-1.5 text-center font-display text-[10.5px] font-medium uppercase tracking-widest text-chalk transition hover:text-white"
      >
        <Snowflake className="hidden h-3.5 w-3.5 shrink-0 text-xmas-gold sm:block" />
        <span className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5">
          {partes.map((p, i) => (
            <span key={i} className="flex items-center gap-3">
              {i > 0 ? <span aria-hidden className="text-xmas-gold/70">✦</span> : null}
              {p}
            </span>
          ))}
        </span>
        <Gift className="hidden h-3.5 w-3.5 shrink-0 text-xmas-gold transition-transform group-hover:-rotate-12 sm:block" />
      </Link>
    </div>
  );
}
