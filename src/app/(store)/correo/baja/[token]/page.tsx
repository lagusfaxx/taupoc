import type { Metadata } from 'next';
import { optOutByCampaignToken } from '@/lib/campaigns';
import { buildMetadata } from '@/lib/seo';
import { ButtonLink } from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildMetadata({
  title: 'Promociones desactivadas',
  path: '/correo/baja',
  noIndex: true,
});

/** Baja de las promociones. Se aplica al abrir el enlace, sin pedir otro clic. */
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const email = await optOutByCampaignToken((await params).token);
  return (
    <div className="container py-20 lg:py-28">
      <div className="mx-auto max-w-lg text-center">
        <h1 className="font-display text-[28px] leading-tight tracking-tightest text-chalk sm:text-[34px]">
          {email ? 'Listo, no te mandaremos más promociones' : 'Enlace no válido'}
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-chalk-dim">
          {email
            ? `${email} no va a recibir más promociones ni recordatorios. Los correos de tus pedidos siguen llegando como siempre.`
            : 'Este enlace ya no existe. Si sigues recibiendo correos, escríbenos desde Contacto.'}
        </p>
        <div className="mt-8">
          <ButtonLink href="/catalogo">Ver catálogo</ButtonLink>
        </div>
      </div>
    </div>
  );
}
