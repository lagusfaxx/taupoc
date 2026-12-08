import Image from 'next/image';
import type { ChristmasCampaign } from '@/lib/christmas';
import { getFeatured } from '@/lib/catalog';
import { ButtonLink } from '@/components/ui/Button';
import { IconArrow } from '@/components/ui/Icons';
import { Bauble, Gift, Sparkle } from './Ornaments';
import { CopyCoupon } from './CopyCoupon';

const SPARKLES = [
  { top: '12%', left: '6%', size: 14, delay: '0s' },
  { top: '70%', left: '3%', size: 9, delay: '.8s' },
  { top: '22%', left: '46%', size: 10, delay: '1.4s' },
  { top: '82%', left: '52%', size: 12, delay: '.4s' },
  { top: '8%', left: '92%', size: 11, delay: '1.9s' },
];

/**
 * Portada de Navidad: va antes de los bloques del panel mientras la campaña
 * está encendida, así no hay que rearmar el inicio para la temporada.
 */
export async function XmasHero({ campaign }: { campaign: ChristmasCampaign }) {
  const [destacado] = await getFeatured(1).catch(() => []);
  const foto = destacado?.colors.find((c) => c.imageUrl)?.imageUrl ?? destacado?.fallbackImage ?? null;

  return (
    <section aria-label="Navidad TAUPOC" className="xmas-night relative overflow-hidden border-b border-line">
      <div aria-hidden className="xmas-ribbon absolute inset-x-0 top-0 h-1.5" />

      {/* Esferas colgando del borde superior */}
      <div aria-hidden className="pointer-events-none absolute right-[4%] top-0 z-10 hidden gap-5 lg:flex lg:right-[6%]">
        <Bauble color="#C8102E" className="h-24 w-10 origin-top animate-swing lg:h-28" />
        <Bauble color="#E9C46A" className="h-32 w-10 origin-top animate-swing [animation-delay:.6s] lg:h-40" />
        <Bauble color="#0F6B43" className="h-20 w-10 origin-top animate-swing [animation-delay:1.2s] lg:h-24" />
      </div>
      <div aria-hidden className="pointer-events-none absolute left-[38%] top-0 hidden lg:block">
        <Bauble color="#0F6B43" className="h-20 w-8 origin-top animate-swing [animation-delay:.3s]" />
      </div>

      {SPARKLES.map((s, i) => (
        <Sparkle
          key={i}
          className="pointer-events-none absolute animate-twinkle text-xmas-gold"
          style={{ top: s.top, left: s.left, width: s.size, height: s.size, animationDelay: s.delay }}
        />
      ))}

      <div className="container relative grid items-center gap-10 py-14 lg:grid-cols-[1.15fr_1fr] lg:py-20">
        <div className="max-w-xl animate-rise-in">
          <p className="inline-flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-mega text-xmas-gold">
            <Gift className="h-4 w-4" />
            Navidad TAUPOC
          </p>
          <h2 className="mt-4 font-display text-[40px] leading-[0.95] text-chalk sm:text-[54px] lg:text-[68px]">
            <span className="xmas-gold-text">{campaign.headline}</span>
          </h2>
          {campaign.subtitle ? (
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-chalk-dim">{campaign.subtitle}</p>
          ) : null}

          {campaign.coupon ? (
            <div className="mt-7">
              <CopyCoupon code={campaign.coupon.code} label={campaign.coupon.label} />
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="/catalogo" variant="solid" size="lg" className="bg-xmas-red text-white hover:bg-xmas-red-deep active:bg-xmas-red-deep">
              Ver regalos
              <IconArrow className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="/guia-de-tallas" variant="outline" size="lg">
              Guía de tallas
            </ButtonLink>
          </div>

          {campaign.daysLeft != null ? (
            <p className="mt-6 flex items-center gap-2 text-[13px] text-chalk-dim">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-xmas-gold" />
              {campaign.daysLeft === 0
                ? 'Hoy es el último día para recibir antes del 24.'
                : `Compra hasta el ${campaign.shipByLabel} y llega antes de Navidad.`}
              {' '}Cambio de talla después de las fiestas.
            </p>
          ) : (
            <p className="mt-6 text-[13px] text-chalk-faint">Cambio de talla después de las fiestas.</p>
          )}
        </div>

        {foto ? (
          <div className="relative mx-auto hidden w-full max-w-[460px] lg:block">
            <div aria-hidden className="absolute -inset-6 rounded-full bg-xmas-red/25 blur-3xl" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[10px] border border-xmas-gold/30 shadow-lift">
              <Image src={foto} alt={destacado?.name ?? ''} fill sizes="(max-width: 1024px) 90vw, 40vw" className="object-cover" priority />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
              {/* Moño de regalo en la esquina */}
              <div aria-hidden className="absolute inset-y-0 left-[16%] w-3 bg-xmas-red/90 shadow-[0_0_0_1px_rgba(0,0,0,.2)]" />
              <div aria-hidden className="absolute inset-x-0 top-[14%] h-3 bg-xmas-red/90 shadow-[0_0_0_1px_rgba(0,0,0,.2)]" />
              <Gift className="absolute left-[16%] top-[14%] h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-xmas-red p-2.5 text-xmas-gold shadow-lift" />
              {destacado ? (
                <p className="absolute inset-x-0 bottom-0 p-5 font-display text-[18px] uppercase leading-tight text-chalk">
                  {destacado.name}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
