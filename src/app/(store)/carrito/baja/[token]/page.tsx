import type { Metadata } from 'next';
import { optOutByRecoveryToken } from '@/lib/cart-recovery';
import { buildMetadata } from '@/lib/seo';
import { ButtonLink } from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildMetadata({
  title: 'Recordatorios desactivados',
  path: '/carrito/baja',
  noIndex: true,
});

/**
 * Baja de los recordatorios de carrito. Se aplica al abrir el enlace: pedir
 * un segundo clic para darse de baja es justo lo que no hay que hacer.
 */
export default async function UnsubscribePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const email = await optOutByRecoveryToken(token);

  return (
    <div className="container py-20 lg:py-28">
      <div className="mx-auto max-w-lg text-center">
        <h1 className="font-display text-[28px] leading-tight tracking-tightest text-chalk sm:text-[34px]">
          {email ? 'Listo, no te escribiremos más' : 'Enlace no válido'}
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-chalk-dim">
          {email
            ? 'No vas a recibir más recordatorios de carrito. Los correos de tus pedidos siguen llegando como siempre.'
            : 'Este enlace ya no existe. Si sigues recibiendo recordatorios, escríbenos desde Contacto.'}
        </p>
        <div className="mt-8">
          <ButtonLink href="/catalogo">Ver catálogo</ButtonLink>
        </div>
      </div>
    </div>
  );
}
