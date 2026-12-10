import 'server-only';
import { randomBytes } from 'node:crypto';
import type { Coupon, EmailCampaign } from '@prisma/client';
import { prisma } from './db';
import { mailTransport, renderCampaignCL, sendMail, type CampaignMailContent } from './mail';
import { renderCampaignIntl } from './mail-intl';
import { getCurrentFx } from './fx-server';
import { formatCLP } from './money';
import { formatDate } from './utils';
import { getSettings } from './settings';
import { storeSiteUrl, type Storefront } from './storefront';

/*
 * Campañas de correo con cupón.
 *
 * Cada campaña es de una tienda y va a las listas que se marquen:
 *
 * - SUBSCRIBERS: dejaron su correo para recibir novedades (newsletter,
 *   ruleta, registro con "acepto promociones"). La ruleta de taupoc.lat los
 *   deja marcados como de esa tienda; el resto es de taupoc.cl.
 * - MARKETING_USERS: cuentas registradas con "acepto promociones".
 * - BUYERS: compraron con pago aprobado en esa tienda. No aceptaron
 *   promociones de forma explícita: el panel lo advierte.
 *
 * Quien se dio de baja (MailOptOut) no recibe nada, sea de la lista que sea,
 * y cada correo lleva su enlace de baja y la cabecera List-Unsubscribe.
 *
 * El envío va por tandas con pausa entre correos (Resend admite 2 por
 * segundo) y cada destinatario se reclama antes de mandarle, así el envío
 * en segundo plano y el cron nunca le escriben dos veces a la misma persona.
 */

export const AUDIENCES = ['SUBSCRIBERS', 'MARKETING_USERS', 'BUYERS'] as const;
export type Audience = (typeof AUDIENCES)[number];

const INTL_SUBSCRIBER_SOURCES = ['ruleta-lat'];

/** Correos de una lista, en minúsculas y sin repetir. */
async function audienceEmails(store: Storefront, audience: Audience): Promise<string[]> {
  if (audience === 'SUBSCRIBERS') {
    const rows = await prisma.newsletterSubscriber.findMany({
      where:
        store === 'INTL'
          ? { source: { in: INTL_SUBSCRIBER_SOURCES } }
          : { OR: [{ source: null }, { source: { notIn: INTL_SUBSCRIBER_SOURCES } }] },
      select: { email: true },
    });
    return rows.map((r) => r.email);
  }
  if (audience === 'MARKETING_USERS') {
    // Las cuentas se crean en taupoc.cl; son de .lat las que compraron allá.
    const rows = await prisma.user.findMany({
      where: {
        acceptsMarketing: true,
        role: 'CUSTOMER',
        ...(store === 'INTL'
          ? { orders: { some: { storefront: 'INTL' } } }
          : { NOT: { orders: { some: { storefront: 'INTL' }, none: { storefront: 'CL' } } } }),
      },
      select: { email: true },
    });
    return rows.map((r) => r.email);
  }
  const rows = await prisma.order.findMany({
    where: { storefront: store, paymentStatus: 'APPROVED' },
    select: { email: true },
    distinct: ['email'],
  });
  return rows.map((r) => r.email);
}

async function optedOut(): Promise<Set<string>> {
  const rows = await prisma.mailOptOut.findMany({ select: { email: true } });
  return new Set(rows.map((r) => r.email.toLowerCase()));
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Correos escritos a mano, separados por comas, espacios o saltos de línea. */
export function parseEmails(text: string): { valid: string[]; invalid: string[] } {
  const parts = text
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const valid = [...new Set(parts.filter((e) => EMAIL.test(e)))];
  return { valid, invalid: parts.filter((e) => !EMAIL.test(e)) };
}

/** Destinatarios finales: las listas y los correos a mano, sin repetidos ni bajas. */
export async function resolveRecipients(
  store: Storefront,
  audiences: Audience[],
  manual: string[] = [],
): Promise<string[]> {
  const [lists, out] = await Promise.all([Promise.all(audiences.map((a) => audienceEmails(store, a))), optedOut()]);
  const all = new Set<string>();
  for (const list of [...lists, manual])
    for (const raw of list) {
      const email = raw.trim().toLowerCase();
      if (EMAIL.test(email) && !out.has(email)) all.add(email);
    }
  return [...all].sort();
}

/** Tamaño de cada lista y del total sin repetidos, para el formulario. */
export async function audienceCounts(store: Storefront) {
  const out = await optedOut();
  const lists = await Promise.all(AUDIENCES.map((a) => audienceEmails(store, a)));
  const clean = lists.map((l) => new Set(l.map((e) => e.trim().toLowerCase()).filter((e) => !out.has(e))));
  return Object.fromEntries(AUDIENCES.map((a, i) => [a, clean[i].size])) as Record<Audience, number>;
}

/** Cómo se anuncia el cupón en el correo de cada tienda, o el motivo por el que no sirve. */
export async function couponOffer(
  coupon: Coupon,
  store: Storefront,
): Promise<{ ok: true; label: string; terms: string[] } | { ok: false; reason: string }> {
  if (!coupon.active) return { ok: false, reason: `El cupón ${coupon.code} está inactivo.` };
  if (coupon.endsAt && coupon.endsAt < new Date()) return { ok: false, reason: `El cupón ${coupon.code} está vencido.` };
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses)
    return { ok: false, reason: `El cupón ${coupon.code} ya alcanzó su límite de usos.` };
  if (store === 'INTL' && coupon.type === 'FREE_SHIPPING' && !coupon.intlFreeShipping)
    return {
      ok: false,
      reason: `El cupón ${coupon.code} es de envío gratis solo para taupoc.cl. Márcalo "También en taupoc.lat" en Cupones.`,
    };

  const fx = store === 'INTL' ? await getCurrentFx() : null;
  if (store === 'INTL' && !fx && (coupon.type === 'FIXED' || coupon.minSubtotal))
    return { ok: false, reason: 'No hay tipo de cambio vigente para mostrar los montos en dólares.' };
  const money = (clp: number) =>
    store === 'INTL' ? `US$ ${Math.ceil(clp / (fx as { clpPerUsd: number }).clpPerUsd)}` : formatCLP(clp);

  const label =
    coupon.type === 'PERCENT'
      ? `${coupon.value} % de descuento`
      : coupon.type === 'FIXED'
        ? `${money(coupon.value)} de descuento`
        : store === 'INTL' && coupon.intlShippingCapUsd != null
          ? `Envío gratis hasta US$ ${coupon.intlShippingCapUsd}`
          : 'Envío gratis';
  const terms = [
    ...(coupon.minSubtotal ? [`Compra mínima ${money(coupon.minSubtotal)}`] : []),
    ...(coupon.endsAt ? [`Válido hasta el ${formatDate(coupon.endsAt)}`] : []),
    ...(coupon.perUserLimit === 1 ? ['Un uso por persona'] : []),
    'Se suma a los precios de oferta',
  ];
  return { ok: true, label, terms };
}

export function campaignParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);
}

type CampaignWithCoupon = EmailCampaign & { coupon: Coupon | null };

/** Contenido de la campaña para un destinatario (sus enlaces llevan su token). */
export async function campaignContent(campaign: CampaignWithCoupon, token: string): Promise<CampaignMailContent> {
  const store = campaign.storefront as Storefront;
  const site = storeSiteUrl(store);
  const offer = campaign.coupon ? await couponOffer(campaign.coupon, store) : null;
  return {
    subject: campaign.subject,
    heading: campaign.heading,
    paragraphs: campaignParagraphs(campaign.body),
    coupon:
      campaign.coupon && offer?.ok ? { code: campaign.coupon.code, label: offer.label, terms: offer.terms } : null,
    ctaLabel: campaign.ctaLabel,
    ctaUrl: `${site}/api/campanas/c/${token}`,
    unsubscribeUrl: `${site}/correo/baja/${token}`,
  };
}

async function sendOne(campaign: CampaignWithCoupon, to: string, token: string) {
  const content = await campaignContent(campaign, token);
  const { html, text } =
    campaign.storefront === 'INTL' ? await renderCampaignIntl(content) : await renderCampaignCL(content);
  const settings = await getSettings();
  const site = storeSiteUrl(campaign.storefront as Storefront);
  return sendMail({
    to,
    subject: content.subject,
    html,
    text,
    ...(settings.contactEmail ? { replyTo: settings.contactEmail } : {}),
    headers: {
      'List-Unsubscribe': `<${site}/api/campanas/baja/${token}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  });
}

export function newToken(): string {
  return randomBytes(18).toString('base64url');
}

/** Prueba: la campaña tal cual, a una sola dirección, sin tocar las listas. */
export async function sendCampaignTest(campaign: CampaignWithCoupon, to: string) {
  return sendOne(campaign, to, 'prueba');
}

/** Congela los destinatarios y deja la campaña lista para mandarse. */
export async function startCampaign(id: string): Promise<{ ok: boolean; message: string; total?: number }> {
  if (mailTransport() === 'none')
    return { ok: false, message: 'No hay proveedor de correo configurado (RESEND_API_KEY o SMTP).' };
  const campaign = await prisma.emailCampaign.findUnique({ where: { id } });
  if (!campaign || campaign.status !== 'DRAFT') return { ok: false, message: 'La campaña ya se envió.' };
  const emails = await resolveRecipients(
    campaign.storefront as Storefront,
    campaign.audiences as Audience[],
    campaign.manualEmails,
  );
  if (emails.length === 0)
    return {
      ok: false,
      message: campaign.manualEmails.length
        ? 'No hay a quién enviar: los correos escritos se dieron de baja de las promociones.'
        : 'Las listas elegidas no tienen destinatarios.',
    };
  await prisma.$transaction([
    prisma.emailCampaignRecipient.createMany({
      data: emails.map((email) => ({ campaignId: id, email, token: newToken() })),
      skipDuplicates: true,
    }),
    prisma.emailCampaign.update({
      where: { id },
      data: { status: 'SENDING', total: emails.length, startedAt: new Date() },
    }),
  ]);
  const out = await optedOut();
  const skipped = campaign.manualEmails.filter((e) => out.has(e));
  return {
    ok: true,
    message:
      `Enviando a ${emails.length} ${emails.length === 1 ? 'persona' : 'personas'}.` +
      (skipped.length ? ` No se envió a ${skipped.join(', ')}: se dio de baja de las promociones.` : ''),
    total: emails.length,
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Pausa entre correos: Resend admite 2 por segundo en su plan base. */
const PAUSE_MS = 600;
/** Un reclamo más viejo que esto quedó a medias (el proceso se cayó): se reintenta. */
const STALE_CLAIM_MS = 10 * 60_000;

/**
 * Manda los pendientes de una campaña hasta terminarla o hasta `budgetMs`.
 * Se puede llamar varias veces a la vez: cada destinatario se reclama con un
 * update condicionado antes de mandarle.
 */
export async function processCampaign(id: string, budgetMs = 10 * 60_000): Promise<void> {
  const deadline = Date.now() + budgetMs;
  const campaign = await prisma.emailCampaign.findUnique({ where: { id }, include: { coupon: true } });
  if (!campaign || campaign.status !== 'SENDING') return;

  await prisma.emailCampaignRecipient.updateMany({
    where: { campaignId: id, status: 'CLAIMED', sentAt: { lt: new Date(Date.now() - STALE_CLAIM_MS) } },
    data: { status: 'PENDING', sentAt: null },
  });

  while (Date.now() < deadline) {
    const fresh = await prisma.emailCampaign.findUnique({ where: { id }, select: { status: true } });
    if (fresh?.status !== 'SENDING') return; // cancelada
    const batch = await prisma.emailCampaignRecipient.findMany({
      where: { campaignId: id, status: 'PENDING' },
      take: 25,
      orderBy: { email: 'asc' },
    });
    if (batch.length === 0) break;
    for (const r of batch) {
      if (Date.now() >= deadline) return;
      const claimed = await prisma.emailCampaignRecipient.updateMany({
        where: { id: r.id, status: 'PENDING' },
        data: { status: 'CLAIMED', sentAt: new Date() },
      });
      if (claimed.count === 0) continue;
      const out = await prisma.mailOptOut.findUnique({ where: { email: r.email } });
      if (out) {
        await prisma.emailCampaignRecipient.update({ where: { id: r.id }, data: { status: 'SKIPPED' } });
        continue;
      }
      const result = await sendOne(campaign, r.email, r.token);
      // Sin transporte sendMail no manda y devuelve skipped: también es una falla.
      const failed = result.skipped;
      const error = 'error' in result ? String(result.error) : 'Sin proveedor de correo.';
      await prisma.$transaction([
        prisma.emailCampaignRecipient.update({
          where: { id: r.id },
          data: failed
            ? { status: 'FAILED', error: error.slice(0, 300) }
            : { status: 'SENT', sentAt: new Date() },
        }),
        prisma.emailCampaign.update({
          where: { id },
          data: failed ? { failed: { increment: 1 } } : { sent: { increment: 1 } },
        }),
      ]);
      await sleep(PAUSE_MS);
    }
  }

  const left = await prisma.emailCampaignRecipient.count({
    where: { campaignId: id, status: { in: ['PENDING', 'CLAIMED'] } },
  });
  if (left === 0) {
    await prisma.emailCampaign.updateMany({
      where: { id, status: 'SENDING' },
      data: { status: 'SENT', finishedAt: new Date() },
    });
  }
}

/** Para el cron: retoma las campañas que quedaron enviándose (reinicio, despliegue). */
export async function sweepCampaigns(budgetMs = 50_000): Promise<number> {
  const sending = await prisma.emailCampaign.findMany({ where: { status: 'SENDING' }, select: { id: true } });
  const deadline = Date.now() + budgetMs;
  for (const c of sending) {
    const left = deadline - Date.now();
    if (left <= 0) break;
    await processCampaign(c.id, left);
  }
  return sending.length;
}

/** Baja de las promociones desde el enlace de una campaña. */
export async function optOutByCampaignToken(token: string): Promise<string | null> {
  if (!/^[\w-]{10,64}$/.test(token)) return null;
  const r = await prisma.emailCampaignRecipient.findUnique({ where: { token }, select: { email: true } });
  if (!r) return null;
  await prisma.mailOptOut.upsert({ where: { email: r.email }, create: { email: r.email }, update: {} });
  return r.email;
}

/** Clic en el botón: lo registra y devuelve a dónde ir y qué cupón dejar aplicado. */
export async function campaignClick(
  token: string,
): Promise<{ store: Storefront; path: string; couponCode: string | null; campaignId: string } | null> {
  if (!/^[\w-]{10,64}$/.test(token)) return null;
  const r = await prisma.emailCampaignRecipient.findUnique({
    where: { token },
    include: { campaign: { include: { coupon: { select: { code: true } } } } },
  });
  if (!r) return null;
  if (!r.clickedAt) {
    await prisma.$transaction([
      prisma.emailCampaignRecipient.update({ where: { id: r.id }, data: { clickedAt: new Date() } }),
      prisma.emailCampaign.update({ where: { id: r.campaignId }, data: { clicks: { increment: 1 } } }),
    ]);
  }
  return {
    store: r.campaign.storefront as Storefront,
    path: r.campaign.ctaPath,
    couponCode: r.campaign.coupon?.code ?? null,
    campaignId: r.campaignId,
  };
}
