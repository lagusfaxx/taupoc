'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { getOrCreateCart, readCartToken } from '@/lib/cart';
import { touchCart } from '@/lib/cart-recovery';
import { evaluateCoupon } from '@/lib/pricing';
import { getSession } from '@/lib/auth';
import { sweepExpiredReservations } from '@/lib/reservations';
import type { MetaEventData } from '@/lib/meta-pixel';
import { unitPriceOf, variantPrice } from '@/lib/variant-price';

export interface CartActionState {
  ok: boolean;
  message: string;
  /** Se usa para animar el ícono del carrito tras agregar. */
  added?: boolean;
  /**
   * Unidades que quedaron en el carrito. Viaja en la respuesta para que el
   * contador del encabezado se actualice con este número y no dependa de que
   * el refresco del servidor llegue a tiempo.
   */
  count?: number;
  /** Datos del incremento real, con el precio confirmado por el servidor. */
  analytics?: MetaEventData;
}

const MAX_PER_LINE = 10;

const addSchema = z.object({
  variantId: z.string().min(1, 'Selecciona una talla.'),
  quantity: z.coerce.number().int().min(1).max(MAX_PER_LINE).default(1),
});

export async function addToCart(
  _prev: CartActionState | null,
  formData: FormData,
): Promise<CartActionState> {
  const parsed = addSchema.safeParse({
    variantId: formData.get('variantId'),
    quantity: formData.get('quantity') ?? 1,
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Selecciona una talla.' };
  }

  // Una reserva vencida no debe dejar una talla como agotada.
  await sweepExpiredReservations();
  const variant = await prisma.variant.findUnique({
    where: { id: parsed.data.variantId },
    include: { product: { select: { status: true, name: true, basePrice: true } }, color: { select: { name: true } } },
  });

  if (!variant || !variant.active || variant.product.status !== 'ACTIVE') {
    return { ok: false, message: 'Ese producto no está disponible.' };
  }

  const available = Math.max(0, variant.stock - variant.reserved);
  if (available <= 0) {
    return { ok: false, message: 'Esa talla está agotada. Avísanos y te contamos cuándo repone.' };
  }

  const cart = await getOrCreateCart();
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
  });

  const desired = (existing?.quantity ?? 0) + parsed.data.quantity;
  const quantity = Math.min(desired, available, MAX_PER_LINE);

  if (existing && quantity === existing.quantity) {
    return {
      ok: false,
      message: `Solo quedan ${available} unidades de la talla ${variant.size} en ${variant.color.name}.`,
    };
  }

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
    create: { cartId: cart.id, variantId: variant.id, quantity },
    update: { quantity },
  });

  await touchCart(cart.id);

  // Registro para la demanda de tallas: qué se agrega aunque después no se compre.
  const added = quantity - (existing?.quantity ?? 0);
  if (added > 0) {
    await prisma.cartEvent
      .create({ data: { variantId: variant.id, cartId: cart.id, quantity: added } })
      .catch(() => null);
  }

  // Solo la página del carrito. Invalidar el layout entero volvía a montar la
  // ficha del producto, y con ella se perdía el estado de la acción: el
  // producto entraba al carrito pero en pantalla no pasaba nada hasta
  // recargar. El contador del encabezado se actualiza con `count`.
  revalidatePath('/carrito');

  return {
    ok: true,
    added: true,
    count: await countUnits(cart.id),
    ...(quantity > (existing?.quantity ?? 0) ? {
      analytics: {
        content_ids: [variant.productId],
        content_name: variant.product.name,
        content_type: 'product',
        contents: [{
          id: variant.productId,
          quantity: quantity - (existing?.quantity ?? 0),
          item_price: unitPriceOf(variant, variant.product.basePrice),
        }],
        value: (quantity - (existing?.quantity ?? 0)) * (unitPriceOf(variant, variant.product.basePrice)),
        currency: 'CLP',
      },
    } : {}),
    message: `${variant.product.name} · ${variant.color.name} · Talla ${variant.size} agregado.`,
  };
}

/** Unidades en un carrito, para devolverlas junto con la acción. */
async function countUnits(cartId: string): Promise<number> {
  const total = await prisma.cartItem.aggregate({
    where: { cartId },
    _sum: { quantity: true },
  });
  return total._sum.quantity ?? 0;
}

export async function updateCartItem(itemId: string, quantity: number): Promise<CartActionState> {
  const token = await readCartToken();
  if (!token) return { ok: false, message: 'Tu carrito expiró.' };

  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cart: { token } },
    include: { variant: true },
  });
  if (!item) return { ok: false, message: 'No encontramos ese producto en tu carrito.' };

  await touchCart(item.cartId);

  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: item.id } });
    revalidatePath('/carrito');
    revalidatePath('/', 'layout');
    return { ok: true, message: 'Producto eliminado.' };
  }

  const available = Math.max(0, item.variant.stock - item.variant.reserved);
  const next = Math.min(quantity, available, MAX_PER_LINE);

  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: next } });
  revalidatePath('/carrito');
  revalidatePath('/', 'layout');

  if (next < quantity) {
    return { ok: false, message: `Solo quedan ${available} unidades disponibles.` };
  }
  return { ok: true, message: 'Carrito actualizado.' };
}

export async function removeCartItem(itemId: string): Promise<CartActionState> {
  return updateCartItem(itemId, 0);
}

export async function applyCoupon(
  _prev: CartActionState | null,
  formData: FormData,
): Promise<CartActionState> {
  const code = String(formData.get('code') ?? '').trim().toUpperCase();
  const token = await readCartToken();
  if (!token) return { ok: false, message: 'Tu carrito está vacío.' };

  const cart = await prisma.cart.findUnique({
    where: { token },
    include: { items: { include: { variant: { include: { product: true } } } } },
  });
  if (!cart || cart.items.length === 0) {
    return { ok: false, message: 'Agrega productos antes de aplicar un cupón.' };
  }

  if (!code) {
    await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    revalidatePath('/carrito');
    revalidatePath('/checkout');
    return { ok: true, message: 'Cupón quitado.' };
  }

  const session = await getSession();
  const evaluation = await evaluateCoupon(
    code,
    cart.items.map((i) => {
      const pricing = variantPrice(i.variant, i.variant.product.basePrice);
      return {
        productId: i.variant.productId,
        unitPrice: pricing.price,
        quantity: i.quantity,
        onSale: pricing.percent != null,
      };
    }),
    session?.email,
  );

  if (!evaluation.ok) {
    return { ok: false, message: evaluation.reason ?? 'El cupón no es válido.' };
  }

  await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: code, activityAt: new Date() } });
  revalidatePath('/carrito');
  revalidatePath('/checkout');
  const conOferta = cart.items.some((i) => variantPrice(i.variant, i.variant.product.basePrice).percent != null);
  return {
    ok: true,
    message: conOferta
      ? `Cupón ${code} aplicado. No incluye las tallas en oferta: es oferta o cupón.`
      : `Cupón ${code} aplicado.`,
  };
}
