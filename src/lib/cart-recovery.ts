import 'server-only';
import { randomBytes } from 'crypto';
import { prisma } from './db';
import { getSettings } from './settings';
import { mailTransport, sendCartReminder, type CartReminderLine } from './mail';
import { colorLabel } from './colors';
import { variantPrice } from './variant-price';

/*
 * Recuperación de carritos abandonados.
 *
 * El carrito vive en un cookie anónimo: sin correo no hay a quién escribirle.
 * Por eso el correo se captura en cuanto aparece (campo de correo del
 * checkout, cuadro "guárdame el carrito", ruleta, newsletter o cuenta) y se
 * guarda en el mismo `Cart`. Cada pocos minutos un barrido busca carritos con
 * productos, correo y sin actividad, y manda hasta dos recordatorios con un
 * enlace que reabre ese carrito en cualquier dispositivo.
 */

export type EmailSource = 'checkout' | 'carrito' | 'ruleta' | 'newsletter' | 'cuenta';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Valores especiales de `remindersSent` para cortar la secuencia:
 * 90 si ya compró, se agotó todo o se dio de baja antes; 99 si se dio de baja.
 */
export const REMINDERS_STOPPED = 90;
export const REMINDERS_OPTED_OUT = 99;

/** Ventana máxima: un carrito de hace más de una semana ya no se recuerda. */
const MAX_AGE_MS = 7 * 86_400_000;

/**
 * Guarda el correo en el carrito del token. No crea carritos: si el visitante
 * no tiene uno, no hay nada que recuperar. El correo del checkout manda sobre
 * los demás porque es el que la persona escribió para comprar.
 */
export async function attachEmailToCart(
  token: string | null,
  input: { email: string; firstName?: string | null; source: EmailSource; storefront?: string },
): Promise<boolean> {
  if (!token) return false;
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 200) return false;

  const cart = await prisma.cart.findUnique({
    where: { token },
    select: { id: true, email: true, emailSource: true },
  });
  if (!cart) return false;

  const keepPrevious = cart.email && cart.emailSource === 'checkout' && input.source !== 'checkout';
  const firstName = input.firstName?.trim().slice(0, 60) || undefined;
  await prisma.cart.update({
    where: { id: cart.id },
    data: keepPrevious
      ? { ...(firstName ? { firstName } : {}) }
      : {
          email,
          emailSource: input.source,
          emailCapturedAt: new Date(),
          ...(firstName ? { firstName } : {}),
          ...(input.storefront ? { storefront: input.storefront } : {}),
          // Un correo nuevo empieza su propia secuencia.
          ...(cart.email !== email ? { remindersSent: 0, lastReminderAt: null } : {}),
        },
  });
  return true;
}

/** El cliente movió el carrito: se reinicia el reloj de los recordatorios. */
export async function touchCart(cartId: string) {
  await prisma.cart
    .update({ where: { id: cartId }, data: { activityAt: new Date() } })
    .catch(() => null);
}

/**
 * Se vació el carrito porque se creó un pedido. Si llegó a recibir un
 * recordatorio, queda marcado como recuperado para medir el resultado.
 */
export async function markCartConverted(cartId: string, orderNumber?: string) {
  const cart = await prisma.cart.findUnique({ where: { id: cartId }, select: { remindersSent: true } });
  if (!cart) return;
  await prisma.cart.update({
    where: { id: cartId },
    data: {
      remindersSent: 0,
      lastReminderAt: null,
      ...(cart.remindersSent > 0 ? { recoveredAt: new Date(), recoveredOrder: orderNumber ?? null } : {}),
    },
  });
}

export async function isOptedOut(email: string): Promise<boolean> {
  return Boolean(await prisma.mailOptOut.findUnique({ where: { email: email.toLowerCase() } }));
}

/**
 * Baja de los recordatorios desde el enlace del correo. Devuelve el correo
 * dado de baja, o null si el enlace no corresponde a ningún carrito.
 */
export async function optOutByRecoveryToken(token: string): Promise<string | null> {
  if (!/^[\w-]{10,64}$/.test(token)) return null;
  const cart = await prisma.cart.findUnique({
    where: { recoveryToken: token },
    select: { email: true, userId: true },
  });
  if (!cart) return null;
  let email = cart.email;
  if (!email && cart.userId) {
    email = (await prisma.user.findUnique({ where: { id: cart.userId }, select: { email: true } }))?.email ?? null;
  }
  if (!email) return null;
  const normalized = email.toLowerCase();
  await prisma.mailOptOut.upsert({ where: { email: normalized }, create: { email: normalized }, update: {} });
  await prisma.cart.updateMany({ where: { email: normalized }, data: { remindersSent: REMINDERS_OPTED_OUT } });
  return normalized;
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
}

function couponLabel(c: { type: string; value: number }): string {
  if (c.type === 'PERCENT') return `${c.value}% de descuento`;
  if (c.type === 'FREE_SHIPPING') return 'Envío gratis';
  return `$${c.value.toLocaleString('es-CL')} de descuento`;
}

/** El cupón del segundo correo, solo si sigue vigente. */
async function reminderCoupon(code: string, now: Date) {
  if (!code) return null;
  const c = await prisma.coupon.findUnique({ where: { code } });
  if (!c || !c.active) return null;
  if (c.startsAt && c.startsAt > now) return null;
  if (c.endsAt && c.endsAt < now) return null;
  if (c.maxUses != null && c.usedCount >= c.maxUses) return null;
  return { code: c.code, label: couponLabel(c) };
}

export interface ReminderRun {
  sent: number;
  skipped: number;
}

/**
 * Manda los recordatorios que correspondan ahora. Idempotente: cada envío
 * primero "reclama" el paso con una actualización condicional, así que dos
 * procesos a la vez no mandan el mismo correo dos veces.
 */
export async function sendCartReminders(now = new Date()): Promise<ReminderRun> {
  const settings = await getSettings();
  const result: ReminderRun = { sent: 0, skipped: 0 };
  if (!settings.cartRecoveryEnabled || mailTransport() === 'none') return result;

  const steps = [settings.cartRecoveryFirstHours, settings.cartRecoverySecondHours].filter((h) => h > 0);
  if (steps.length === 0) return result;
  const firstDue = new Date(now.getTime() - steps[0] * 3_600_000);

  const carts = await prisma.cart.findMany({
    where: {
      storefront: 'CL',
      remindersSent: { lt: steps.length },
      activityAt: { lt: firstDue, gt: new Date(now.getTime() - MAX_AGE_MS) },
      items: { some: {} },
      OR: [{ email: { not: null } }, { userId: { not: null } }],
    },
    orderBy: { activityAt: 'asc' },
    take: 40,
    include: {
      items: {
        orderBy: { createdAt: 'asc' },
        include: {
          variant: {
            include: {
              color: true,
              product: { include: { images: { orderBy: { sortOrder: 'asc' } } } },
            },
          },
        },
      },
    },
  });
  if (carts.length === 0) return result;

  const userIds = [...new Set(carts.map((c) => c.userId).filter((id): id is string => Boolean(id)))];
  const users = userIds.length
    ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true, name: true } })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  for (const cart of carts) {
    const step = cart.remindersSent; // 0 → primer correo
    const hours = steps[step];
    if (hours == null || cart.activityAt.getTime() > now.getTime() - hours * 3_600_000) continue;
    // Entre un correo y el siguiente, al menos la diferencia entre ambos plazos:
    // un carrito viejo no recibe los dos seguidos.
    if (step > 0 && cart.lastReminderAt) {
      const gap = (hours - steps[step - 1]) * 3_600_000;
      if (cart.lastReminderAt.getTime() > now.getTime() - gap) continue;
    }

    const user = cart.userId ? userMap.get(cart.userId) : undefined;
    const email = (cart.email ?? user?.email ?? '').toLowerCase();
    if (!email) continue;

    const stop = () =>
      prisma.cart.update({ where: { id: cart.id }, data: { remindersSent: REMINDERS_STOPPED } }).then(() => {
        result.skipped++;
      });

    if (await isOptedOut(email)) {
      await stop();
      continue;
    }

    // Compró después de dejar el carrito (otro dispositivo, otra sesión).
    const bought = await prisma.order.findFirst({
      where: { email, createdAt: { gt: cart.activityAt } },
      select: { id: true },
    });
    if (bought) {
      await stop();
      continue;
    }

    const lines: CartReminderLine[] = [];
    let subtotal = 0;
    for (const item of cart.items) {
      const v = item.variant;
      const p = v.product;
      const available = Math.max(0, v.stock - v.reserved);
      if (!v.active || p.status !== 'ACTIVE' || available <= 0) continue;
      const quantity = Math.min(item.quantity, available);
      const price = variantPrice(v, p.basePrice).price;
      const image =
        p.images.find((i) => i.colorId === v.colorId) ?? p.images.find((i) => i.isPrimary) ?? p.images[0] ?? null;
      lines.push({
        productName: p.name,
        colorName: colorLabel(v.color),
        size: v.size,
        quantity,
        lineTotal: price * quantity,
        imageUrl: image?.url ?? null,
        lowStock: available <= Math.max(1, settings.lowStockThreshold),
      });
      subtotal += price * quantity;
    }
    // Todo se agotó: un recordatorio de algo que no se puede comprar solo molesta.
    if (lines.length === 0) {
      await stop();
      continue;
    }

    const recoveryToken = cart.recoveryToken ?? randomBytes(18).toString('base64url');
    const claimed = await prisma.cart.updateMany({
      where: { id: cart.id, remindersSent: step },
      data: { remindersSent: step + 1, lastReminderAt: now, recoveryToken },
    });
    if (claimed.count === 0) continue;

    const coupon = step === 1 ? await reminderCoupon(settings.cartRecoveryCoupon, now) : null;
    const base = siteUrl();
    const utm = `utm_source=email&utm_medium=recordatorio&utm_campaign=carrito-${step + 1}`;
    const sent = await sendCartReminder({
      to: email,
      firstName: cart.firstName ?? user?.name?.split(' ')[0] ?? null,
      step: step + 1,
      lines,
      subtotal,
      recoverUrl: `${base}/carrito/recuperar/${recoveryToken}?${utm}${coupon ? `&cupon=${encodeURIComponent(coupon.code)}` : ''}`,
      unsubscribeUrl: `${base}/carrito/baja/${recoveryToken}`,
      oneClickUrl: `${base}/api/carrito/baja/${recoveryToken}`,
      coupon,
    });
    if (sent.skipped) {
      // Falló el proveedor: se devuelve el paso para reintentar en el próximo barrido.
      await prisma.cart.updateMany({
        where: { id: cart.id, remindersSent: step + 1 },
        data: { remindersSent: step, lastReminderAt: cart.lastReminderAt },
      });
      result.skipped++;
      continue;
    }
    result.sent++;
  }

  return result;
}

let lastRun = 0;
let running: Promise<ReminderRun> | null = null;

/**
 * Para el tráfico normal de la tienda y la tarea programada: como mucho una
 * vez cada 5 minutos por proceso, sin romper nada si falla.
 */
export function sweepCartReminders(): Promise<ReminderRun | null> {
  if (running) return running;
  if (Date.now() - lastRun < 5 * 60_000) return Promise.resolve(null);
  lastRun = Date.now();
  running = sendCartReminders()
    .catch((error) => {
      console.error('[carritos:recordatorios]', error);
      return { sent: 0, skipped: 0 };
    })
    .finally(() => {
      running = null;
    });
  return running;
}
