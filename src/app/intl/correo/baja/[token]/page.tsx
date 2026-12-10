import type { Metadata } from 'next';
import Link from 'next/link';
import { optOutByCampaignToken } from '@/lib/campaigns';
import { intlMetadata } from '@/lib/intl-seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = intlMetadata({
  title: 'Promociones desactivadas',
  description: 'No vas a recibir más promociones de TAUPOC.',
  path: '/correo/baja',
  noIndex: true,
});

/** Baja de las promociones de taupoc.lat. Se aplica al abrir el enlace. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const email = await optOutByCampaignToken((await params).token);
  return (
    <section className="mx-auto max-w-[1600px] px-4 pb-16 pt-16 sm:px-8 sm:pt-24">
      <h1 className="max-w-[16ch] text-[clamp(36px,5vw,64px)] leading-[0.95]">
        {email ? 'Listo, no te mandaremos más promociones' : 'Enlace no válido'}
      </h1>
      <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-graphite-soft">
        {email
          ? `${email} no va a recibir más promociones. Los correos de tus pedidos siguen llegando como siempre.`
          : 'Este enlace ya no existe. Si sigues recibiendo correos, escríbenos por WhatsApp.'}
      </p>
      <Link href="/catalogo" className="mt-8 inline-block text-[15px] text-cobalt underline-offset-[6px] hover:underline">
        Ver catálogo
      </Link>
    </section>
  );
}
