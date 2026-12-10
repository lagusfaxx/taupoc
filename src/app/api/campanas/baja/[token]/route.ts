import { NextResponse, type NextRequest } from 'next/server';
import { optOutByCampaignToken } from '@/lib/campaigns';
import { storeFromHost, storeSiteUrl } from '@/lib/storefront';

export const dynamic = 'force-dynamic';

/** Baja en un clic desde el botón del cliente de correo (List-Unsubscribe-Post). */
export async function POST(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await optOutByCampaignToken(token);
  return new NextResponse(null, { status: 204 });
}

/** Abierto en el navegador: lleva a la página de baja de su tienda. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const store = storeFromHost(request.headers.get('host'));
  return NextResponse.redirect(`${storeSiteUrl(store)}/correo/baja/${encodeURIComponent(token)}`);
}
