import Link from 'next/link';
import type { ChristmasCampaign } from '@/lib/christmas';

/**
 * Barra de anuncio en rojo navideño: reemplaza a la de siempre mientras dura
 * la temporada, con la misma tipografía y el mismo alto.
 */
export function XmasBar({ campaign }: { campaign: ChristmasCampaign }) {
  const { barText, daysLeft, shipByLabel } = campaign;
  const plazo =
    daysLeft == null
      ? null
      : daysLeft === 0
        ? 'Hoy es el último día para recibir antes del 24'
        : `Llega antes del 24 comprando hasta el ${shipByLabel}`;

  if (!barText && !plazo) return null;

  return (
    <Link href="/catalogo" className="block bg-xmas-red transition hover:bg-xmas-red-deep">
      <p className="container flex min-h-8 flex-wrap items-center justify-center gap-x-3 py-1.5 text-center font-display text-[10.5px] font-semibold uppercase tracking-widest text-white">
        {barText ? <span>{barText}</span> : null}
        {barText && plazo ? (
          <span aria-hidden className="hidden text-white/50 md:inline">
            |
          </span>
        ) : null}
        {plazo ? <span className="hidden font-medium text-white/85 md:inline">{plazo}</span> : null}
      </p>
    </Link>
  );
}
