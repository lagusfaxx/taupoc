import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { buildMetadata } from '@/lib/seo';
import { audienceCounts } from '@/lib/campaigns';
import { mailTransport } from '@/lib/mail';
import { formatCLP } from '@/lib/money';
import { PageHeader } from '@/components/admin/PageHeader';
import { CampaignManager } from '@/components/admin/CampaignManager';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = buildMetadata({ title: 'Panel — Correos', noIndex: true });

export default async function AdminCampaignsPage() {
  const user = await requireAdmin();
  const now = new Date();
  const [cl, intl, coupons, campaigns] = await Promise.all([
    audienceCounts('CL'),
    audienceCounts('INTL'),
    prisma.coupon.findMany({
      where: { active: true, OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.emailCampaign.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { coupon: { select: { code: true } } },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Correos con cupón"
        description="Manda una promoción a tus listas de taupoc.cl o taupoc.lat. Primero envíate una prueba; el envío sigue solo aunque cierres esta página."
      />
      <CampaignManager
        counts={{ CL: cl, INTL: intl }}
        adminEmail={user.email}
        transportReady={mailTransport() !== 'none'}
        coupons={coupons
          .filter((c) => c.maxUses == null || c.usedCount < c.maxUses)
          .map((c) => ({
            id: c.id,
            code: c.code,
            label:
              c.type === 'PERCENT'
                ? `${c.value} %`
                : c.type === 'FIXED'
                  ? formatCLP(c.value)
                  : c.intlFreeShipping
                    ? 'Envío gratis (.cl y .lat)'
                    : 'Envío gratis (solo .cl)',
            intlOk: c.type !== 'FREE_SHIPPING' || c.intlFreeShipping,
          }))}
        campaigns={campaigns.map((c) => ({
          id: c.id,
          storefront: c.storefront === 'INTL' ? 'INTL' : 'CL',
          subject: c.subject,
          couponCode: c.coupon?.code ?? null,
          audiences: c.audiences,
          status: c.status,
          total: c.total,
          sent: c.sent,
          failed: c.failed,
          clicks: c.clicks,
          createdAt: c.createdAt.toISOString(),
          finishedAt: c.finishedAt?.toISOString() ?? null,
        }))}
      />
    </>
  );
}
