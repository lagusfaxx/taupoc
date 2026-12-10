'use server';

import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import {
  AUDIENCES,
  couponOffer,
  parseEmails,
  processCampaign,
  sendCampaignTest,
  startCampaign,
  type Audience,
} from '@/lib/campaigns';
import type { Storefront } from '@/lib/storefront';

export interface CampaignState {
  ok: boolean;
  message: string;
}

const schema = z.object({
  storefront: z.enum(['CL', 'INTL']),
  subject: z.string().trim().min(3, 'Escribe el asunto.').max(150, 'El asunto es muy largo.'),
  heading: z.string().trim().min(3, 'Escribe el título.').max(120, 'El título es muy largo.'),
  body: z.string().trim().min(10, 'Escribe el texto del correo.').max(5000, 'El texto es muy largo.'),
  couponId: z.string().optional(),
  ctaLabel: z.string().trim().min(2, 'Escribe el texto del botón.').max(40),
  ctaPath: z
    .string()
    .trim()
    .regex(/^\/(?!\/)[\w\-/?=&%.]*$/, 'El destino del botón debe ser una ruta de la tienda, ej. /catalogo.'),
});

/** Lee y valida el formulario; con `forSend` exige al menos una lista. */
async function readForm(formData: FormData, forSend: boolean) {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Revisa los datos.' } as const;
  const d = parsed.data;
  const audiences = formData
    .getAll('audiences')
    .map(String)
    .filter((a): a is Audience => (AUDIENCES as readonly string[]).includes(a));
  const manual = parseEmails(String(formData.get('manualEmails') ?? ''));
  if (manual.invalid.length)
    return { error: `Revisa estos correos: ${manual.invalid.slice(0, 5).join(', ')}.` } as const;
  if (manual.valid.length > 500) return { error: 'Escribe como máximo 500 correos a mano; para más, usa una lista.' } as const;
  if (forSend && audiences.length === 0 && manual.valid.length === 0)
    return { error: 'Escribe al menos un correo o marca una lista de destinatarios.' } as const;

  const coupon = d.couponId ? await prisma.coupon.findUnique({ where: { id: d.couponId } }) : null;
  if (d.couponId && !coupon) return { error: 'El cupón elegido ya no existe.' } as const;
  if (coupon) {
    const offer = await couponOffer(coupon, d.storefront as Storefront);
    if (!offer.ok) return { error: offer.reason } as const;
  }
  return {
    data: {
      storefront: d.storefront,
      subject: d.subject,
      heading: d.heading,
      body: d.body,
      couponId: coupon?.id ?? null,
      ctaLabel: d.ctaLabel,
      ctaPath: d.ctaPath,
      audiences,
      manualEmails: manual.valid,
    },
    coupon,
  } as const;
}

/** Manda la campaña tal cual a una sola dirección, para revisarla. */
export async function sendCampaignTestAction(_prev: CampaignState | null, formData: FormData): Promise<CampaignState> {
  const user = await requireAdmin();
  const to = z.string().trim().email().safeParse(formData.get('testEmail') || user.email);
  if (!to.success) return { ok: false, message: 'Escribe un correo válido para la prueba.' };
  const form = await readForm(formData, false);
  if ('error' in form) return { ok: false, message: form.error as string };
  const now = new Date();
  const result = await sendCampaignTest(
    {
      id: 'prueba',
      ...form.data,
      status: 'DRAFT',
      total: 0,
      sent: 0,
      failed: 0,
      clicks: 0,
      createdAt: now,
      startedAt: null,
      finishedAt: null,
      coupon: form.coupon,
    },
    to.data,
  );
  if (result.skipped)
    return {
      ok: false,
      message:
        'error' in result
          ? `El proveedor de correo rechazó el envío: ${String(result.error).slice(0, 200)}`
          : 'No hay proveedor de correo configurado (RESEND_API_KEY o SMTP).',
    };
  return { ok: true, message: `Prueba enviada a ${to.data}. Los enlaces de la prueba no aplican el cupón.` };
}

/** Crea la campaña, congela los destinatarios y la manda en segundo plano. */
export async function launchCampaign(_prev: CampaignState | null, formData: FormData): Promise<CampaignState> {
  await requireAdmin();
  if (formData.get('confirm') !== 'on')
    return { ok: false, message: 'Confirma que revisaste la prueba antes de enviar.' };
  const form = await readForm(formData, true);
  if ('error' in form) return { ok: false, message: form.error as string };
  const campaign = await prisma.emailCampaign.create({ data: form.data });
  const started = await startCampaign(campaign.id);
  if (!started.ok) {
    await prisma.emailCampaign.delete({ where: { id: campaign.id } }).catch(() => null);
    return { ok: false, message: started.message };
  }
  // Sigue después de responder; si el proceso se reinicia, el cron la retoma.
  after(() => processCampaign(campaign.id));
  revalidatePath('/admin/correos');
  return { ok: true, message: started.message };
}

export async function cancelCampaign(id: string) {
  await requireAdmin();
  await prisma.emailCampaign.updateMany({
    where: { id, status: 'SENDING' },
    data: { status: 'CANCELLED', finishedAt: new Date() },
  });
  revalidatePath('/admin/correos');
}
