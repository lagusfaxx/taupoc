import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { adoptCartToken } from '@/lib/cart';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Enlace del correo de carrito abandonado: reabre ese carrito en este
 * navegador y, si el correo traía cupón, lo deja aplicado. Los utm_* pasan
 * tal cual al carrito para que la analítica atribuya la visita al correo.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const url = request.nextUrl;
  // Detrás del proxy `nextUrl` trae el host interno (:3000): se redirige al dominio público.
  const target = new URL('/carrito', process.env.NEXT_PUBLIC_SITE_URL || url.origin);
  for (const [key, value] of url.searchParams) {
    if (key.startsWith('utm_')) target.searchParams.set(key, value);
  }

  const cart = /^[\w-]{10,64}$/.test(token)
    ? await prisma.cart.findUnique({ where: { recoveryToken: token }, select: { id: true, token: true } })
    : null;
  if (!cart) return NextResponse.redirect(target);

  await adoptCartToken(cart.token);

  const coupon = url.searchParams.get('cupon')?.trim().toUpperCase();
  if (coupon && /^[A-Z0-9_-]{2,40}$/.test(coupon)) {
    // Solo el cupón configurado para los recordatorios: el enlace no sirve
    // para colar otro código.
    const { getSettings } = await import('@/lib/settings');
    const settings = await getSettings();
    if (coupon === settings.cartRecoveryCoupon) {
      await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: coupon } }).catch(() => null);
    }
  }

  target.searchParams.set('recuperado', '1');
  return NextResponse.redirect(target);
}
