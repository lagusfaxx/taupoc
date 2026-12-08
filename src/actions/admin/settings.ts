'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { saveSettings } from '@/lib/settings';
import { parseCLP } from '@/lib/money';
import { clampPercent } from '@/lib/payment-methods';
import type { AdminState } from './products';

const schema = z.object({
  storeName: z.string().min(2, 'Ingresa el nombre de la tienda.'),
  tagline: z.string().optional(),
  contactEmail: z.string().email('Ingresa un correo válido.'),
  contactPhone: z.string().optional(),
  whatsapp: z.string().optional(),
  instagram: z.string().optional(),
  addressLine: z.string().optional(),
  logoUrl: z.string().optional(),
  logoHeight: z.string().optional(),
  shareImageUrl: z.string().optional(),
  logoHasName: z.string().optional(),

  freeShippingOver: z.string().optional(),
  lowStockThreshold: z.string().optional(),
  installmentsMax: z.string().optional(),
  announcementBar: z.string().optional(),
  announcementActive: z.string().optional(),
  catalogSplitByColor: z.string().optional(),
  reservationMinutes: z.string().optional(),
  backorderEnabled: z.string().optional(),
  backorderDays: z.string().optional(),
  dealPopupEnabled: z.string().optional(),
  transferReservationHours: z.string().optional(),

  mercadoPagoEnabled: z.string().optional(),
  mercadoPagoDiscount: z.string().optional(),
  transferEnabled: z.string().optional(),
  transferDiscount: z.string().optional(),
  transferInstructions: z.string().max(2000).optional(),

  gaMeasurementId: z.string().optional(),
  metaPixelId: z.string().trim().regex(/^\d*$/, 'Ingresa solo el ID numérico del píxel de Meta.').optional(),
  gtmId: z.string().optional(),

  notifyOrderEmail: z.string().optional(),
  notifyAdminNewOrder: z.string().optional(),
  notifyLowStock: z.string().optional(),

  cartRecoveryEnabled: z.string().optional(),
  cartRecoveryFirstHours: z.string().optional(),
  cartRecoverySecondHours: z.string().optional(),
  cartRecoveryCoupon: z.string().max(40).optional(),

  christmasEnabled: z.string().optional(),
  christmasHeadline: z.string().max(80).optional(),
  christmasSubtitle: z.string().max(220).optional(),
  christmasCoupon: z.string().max(40).optional(),
  christmasShipBy: z
    .string()
    .trim()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, 'La fecha límite de despacho debe ser AAAA-MM-DD.')
    .optional(),
  christmasSnow: z.string().optional(),

});

export async function updateSettings(
  _prev: AdminState | null,
  formData: FormData,
): Promise<AdminState> {
  await requireAdmin();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'Revisa los datos.' };
  }
  const d = parsed.data;

  const freeShipping = (d.freeShippingOver ?? '').trim();

  const mercadoPagoEnabled = d.mercadoPagoEnabled === 'on';
  const transferEnabled = d.transferEnabled === 'on';
  const transferInstructions = d.transferInstructions?.trim() ?? '';
  if (!mercadoPagoEnabled && !transferEnabled) {
    return { ok: false, message: 'Deja al menos un medio de pago habilitado.' };
  }
  if (transferEnabled && !transferInstructions) {
    return { ok: false, message: 'Ingresa los datos de la cuenta para recibir transferencias.' };
  }

  const cartRecoveryFirstHours = Math.min(72, Math.max(1, Math.round(Number(d.cartRecoveryFirstHours ?? 1)) || 1));
  const secondRaw = Math.round(Number(d.cartRecoverySecondHours ?? 24));
  const cartRecoverySecondHours = secondRaw > 0 ? Math.min(168, Math.max(cartRecoveryFirstHours + 1, secondRaw)) : 0;
  const cartRecoveryCoupon = d.cartRecoveryCoupon?.trim().toUpperCase() ?? '';
  if (cartRecoveryCoupon && !(await prisma.coupon.findUnique({ where: { code: cartRecoveryCoupon } }))) {
    return { ok: false, message: `El cupón ${cartRecoveryCoupon} no existe. Créalo en Cupones o deja el campo vacío.` };
  }

  const christmasCoupon = d.christmasCoupon?.trim().toUpperCase() ?? '';
  if (christmasCoupon && !(await prisma.coupon.findUnique({ where: { code: christmasCoupon } }))) {
    return { ok: false, message: `El cupón ${christmasCoupon} no existe. Créalo en Cupones o deja el campo vacío.` };
  }

  await saveSettings({
    storeName: d.storeName.trim(),
    tagline: d.tagline?.trim() ?? '',
    contactEmail: d.contactEmail.trim(),
    contactPhone: d.contactPhone?.trim() ?? '',
    whatsapp: d.whatsapp?.trim() ?? '',
    instagram: d.instagram?.trim().replace('@', '') ?? '',
    addressLine: d.addressLine?.trim() ?? '',
    logoUrl: d.logoUrl?.trim() ?? '',
    logoHeight: Math.min(80, Math.max(16, Number(d.logoHeight ?? 28) || 28)),
    shareImageUrl: d.shareImageUrl?.trim() ?? '',
    logoHasName: d.logoHasName === 'on',

    freeShippingOver: freeShipping ? parseCLP(freeShipping) : null,
    lowStockThreshold: Math.max(0, Number(d.lowStockThreshold ?? 3) || 3),
    installmentsMax: Math.min(24, Math.max(1, Number(d.installmentsMax ?? 12) || 12)),
    announcementBar: d.announcementBar?.trim() ?? '',
    announcementActive: d.announcementActive === 'on',
    catalogSplitByColor: d.catalogSplitByColor === 'on',
    reservationMinutes: Math.min(120, Math.max(5, Math.round(Number(d.reservationMinutes ?? 15)) || 15)),
    backorderEnabled: d.backorderEnabled === 'on',
    backorderDays: Math.min(60, Math.max(1, Math.round(Number(d.backorderDays ?? 7)) || 7)),
    dealPopupEnabled: d.dealPopupEnabled === 'on',
    transferReservationHours: Math.min(168, Math.max(1, Math.round(Number(d.transferReservationHours ?? 24)) || 24)),

    mercadoPagoEnabled,
    mercadoPagoDiscount: clampPercent(Number(d.mercadoPagoDiscount ?? 0) || 0),
    transferEnabled,
    transferDiscount: clampPercent(Number(d.transferDiscount ?? 0) || 0),
    transferInstructions,

    gaMeasurementId: d.gaMeasurementId?.trim() ?? '',
    metaPixelId: d.metaPixelId?.trim() ?? '',
    gtmId: d.gtmId?.trim() ?? '',

    notifyOrderEmail: d.notifyOrderEmail === 'on',
    notifyAdminNewOrder: d.notifyAdminNewOrder === 'on',
    notifyLowStock: d.notifyLowStock === 'on',

    cartRecoveryEnabled: d.cartRecoveryEnabled === 'on',
    cartRecoveryFirstHours,
    cartRecoverySecondHours,
    cartRecoveryCoupon,

    christmasEnabled: d.christmasEnabled === 'on',
    christmasHeadline: d.christmasHeadline?.trim() ?? '',
    christmasSubtitle: d.christmasSubtitle?.trim() ?? '',
    christmasCoupon,
    christmasShipBy: d.christmasShipBy?.trim() ?? '',
    christmasSnow: d.christmasSnow === 'on',
  });

  revalidatePath('/', 'layout');
  revalidatePath('/admin/configuracion');
  // `catalogSplitByColor` cambia qué fichas se publican, y el sitemap se
  // regenera cada hora: sin esto el buscador seguiría viendo las anteriores.
  revalidatePath('/sitemap.xml');

  return { ok: true, message: 'Configuración guardada. Los cambios ya están en la tienda.' };
}
