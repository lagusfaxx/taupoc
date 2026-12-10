import { NextResponse, type NextRequest } from 'next/server';
import { campaignClick } from '@/lib/campaigns';
import { getOrCreateCart } from '@/lib/cart';
import { prisma } from '@/lib/db';
import { storeFromHost, storeSiteUrl } from '@/lib/storefront';

export const dynamic = 'force-dynamic';

/**
 * Botón de una campaña: registra el clic, deja el cupón de la campaña en el
 * carrito de este navegador y lleva a la tienda. Solo el cupón de esa
 * campaña: el enlace no sirve para colar otro código.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const click = await campaignClick(token);
  const store = click?.store ?? storeFromHost(request.headers.get('host'));
  const target = new URL(`${storeSiteUrl(store)}${click?.path ?? '/'}`);
  if (click) {
    target.searchParams.set('utm_source', 'email');
    target.searchParams.set('utm_medium', 'campana');
    target.searchParams.set('utm_campaign', click.campaignId);
    if (click.couponCode) {
      const cart = await getOrCreateCart();
      await prisma.cart
        .update({ where: { id: cart.id }, data: { couponCode: click.couponCode, storefront: store } })
        .catch(() => null);
    }
  }
  return NextResponse.redirect(target);
}
