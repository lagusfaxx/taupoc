import { NextResponse, type NextRequest } from 'next/server';
import { optOutByRecoveryToken } from '@/lib/cart-recovery';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ token: string }> };

/** "Anular suscripción" de Gmail/Outlook (RFC 8058): un POST sin interacción. */
export async function POST(_request: NextRequest, { params }: Ctx) {
  const { token } = await params;
  await optOutByRecoveryToken(token);
  return new NextResponse(null, { status: 200 });
}

/** Si alguien abre la URL en el navegador, se le muestra la página de baja. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { token } = await params;
  return NextResponse.redirect(new URL(`/carrito/baja/${encodeURIComponent(token)}`, process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin));
}
