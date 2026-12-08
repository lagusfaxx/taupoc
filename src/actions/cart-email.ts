'use server';

import { z } from 'zod';
import { headers } from 'next/headers';
import { readCartToken } from '@/lib/cart';
import { attachEmailToCart } from '@/lib/cart-recovery';
import { rateLimit } from '@/lib/rate-limit';

const emailSchema = z.string().trim().toLowerCase().email().max(200);

async function allowed(scope: string): Promise<boolean> {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  return rateLimit(`${scope}:${ip}`, 20, 60_000);
}

/**
 * El checkout guarda el correo en cuanto el cliente sale del campo, antes de
 * pagar: si se arrepiente ahí, igual se le puede recordar el carrito. No
 * devuelve nada útil a propósito: es silencioso y nunca frena el checkout.
 */
export async function captureCheckoutEmail(input: {
  email: string;
  firstName?: string;
  storefront?: 'CL' | 'INTL';
}): Promise<void> {
  const email = emailSchema.safeParse(input.email);
  if (!email.success) return;
  if (!(await allowed('carrito-correo'))) return;
  await attachEmailToCart(await readCartToken(), {
    email: email.data,
    firstName: input.firstName,
    source: 'checkout',
    storefront: input.storefront === 'INTL' ? 'INTL' : 'CL',
  }).catch(() => false);
}

export interface SaveCartState {
  ok: boolean;
  message: string;
}

/** Cuadro "Guárdame el carrito" de la página del carrito. */
export async function saveCartEmail(_prev: SaveCartState | null, formData: FormData): Promise<SaveCartState> {
  if (formData.get('website')) return { ok: false, message: 'No pudimos guardarlo.' };
  const email = emailSchema.safeParse(formData.get('email'));
  if (!email.success) return { ok: false, message: 'Ingresa un correo válido.' };
  if (!(await allowed('carrito-guardar'))) {
    return { ok: false, message: 'Demasiados intentos. Espera un momento.' };
  }
  const saved = await attachEmailToCart(await readCartToken(), {
    email: email.data,
    source: 'carrito',
    storefront: 'CL',
  }).catch(() => false);
  return saved
    ? { ok: true, message: `Listo. Si no alcanzas a terminar, te mandamos el carrito a ${email.data}.` }
    : { ok: false, message: 'Tu carrito expiró. Vuelve a agregar los productos.' };
}
