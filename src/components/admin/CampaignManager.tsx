'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { cancelCampaign, launchCampaign, sendCampaignTestAction, type CampaignState } from '@/actions/admin/campaigns';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn, formatDateTime } from '@/lib/utils';

type Store = 'CL' | 'INTL';
type Audience = 'SUBSCRIBERS' | 'MARKETING_USERS' | 'BUYERS';

export interface CampaignRow {
  id: string;
  storefront: Store;
  subject: string;
  couponCode: string | null;
  audiences: string[];
  status: string;
  total: number;
  sent: number;
  failed: number;
  clicks: number;
  createdAt: string;
  finishedAt: string | null;
}

const AUDIENCE_INFO: Record<Audience, { label: string; help: string }> = {
  SUBSCRIBERS: {
    label: 'Suscriptores',
    help: 'Dejaron su correo para recibir novedades: newsletter, ruleta o registro.',
  },
  MARKETING_USERS: {
    label: 'Cuentas con "acepto promociones"',
    help: 'Clientes registrados que marcaron recibir promociones.',
  },
  BUYERS: {
    label: 'Compradores',
    help: 'Compraron con pago aprobado en esta tienda, pero no aceptaron promociones explícitamente.',
  },
};

const STORE_LABEL: Record<Store, string> = { CL: 'taupoc.cl', INTL: 'taupoc.lat' };

const STATUS: Record<string, { label: string; tone: 'ok' | 'warn' | 'bad' | 'info' | 'muted' }> = {
  DRAFT: { label: 'Borrador', tone: 'muted' },
  SENDING: { label: 'Enviando', tone: 'info' },
  SENT: { label: 'Enviada', tone: 'ok' },
  CANCELLED: { label: 'Cancelada', tone: 'warn' },
};

function Notice({ state }: { state: CampaignState | null }) {
  if (!state) return null;
  return (
    <p
      role="status"
      className={cn(
        'border px-3.5 py-2.5 text-[13px]',
        state.ok
          ? 'border-signal-ok/40 bg-signal-ok/10 text-signal-ok'
          : 'border-signal-bad/40 bg-signal-bad/10 text-signal-bad',
      )}
    >
      {state.message}
    </p>
  );
}

export function CampaignManager({
  counts,
  coupons,
  campaigns,
  adminEmail,
  transportReady,
}: {
  counts: Record<Store, Record<Audience, number>>;
  coupons: { id: string; code: string; label: string; intlOk: boolean }[];
  campaigns: CampaignRow[];
  adminEmail: string;
  transportReady: boolean;
}) {
  const router = useRouter();
  const [store, setStore] = useState<Store>('CL');
  // Sin listas marcadas de entrada: escribir un correo y olvidar desmarcar
  // una lista no debe terminar en un envío masivo.
  const [audiences, setAudiences] = useState<Audience[]>([]);
  // Campos controlados: React vacía los no controlados al terminar una acción
  // del formulario, y después de la prueba hay que poder enviar lo mismo.
  const [fields, setFields] = useState({
    couponId: '',
    subject: '',
    heading: '',
    body: '',
    ctaLabel: 'Ver trajes',
    ctaPath: '/catalogo',
    testEmail: adminEmail,
    manualEmails: '',
  });
  const bind = (name: keyof typeof fields) => ({
    name,
    value: fields[name],
    onChange: (e: { target: { value: string } }) => setFields((f) => ({ ...f, [name]: e.target.value })),
  });
  const [confirmed, setConfirmed] = useState(false);
  const [testState, testAction, testPending] = useActionState(sendCampaignTestAction, null);
  const [sendState, sendAction, sendPending] = useActionState(launchCampaign, null);
  const [, startCancel] = useTransition();

  const manualCount = new Set(
    fields.manualEmails
      .split(/[\s,;]+/)
      .map((e) => e.trim().toLowerCase())
      .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)),
  ).size;
  const upTo = audiences.reduce((s, a) => s + counts[store][a], 0) + manualCount;
  const sending = campaigns.some((c) => c.status === 'SENDING');

  // Mientras alguna se envía, el avance se refresca solo.
  useEffect(() => {
    if (!sending) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [sending, router]);

  useEffect(() => {
    if (!sendState?.ok) return;
    router.refresh();
    setConfirmed(false);
  }, [sendState, router]);

  const toggle = (a: Audience) =>
    setAudiences((list) => (list.includes(a) ? list.filter((x) => x !== a) : [...list, a]));

  return (
    <div className="space-y-10">
      {!transportReady ? (
        <p className="border border-signal-warn/40 bg-signal-warn/10 px-3.5 py-2.5 text-[13px] text-signal-warn">
          No hay proveedor de correo configurado (RESEND_API_KEY o SMTP): no se puede enviar nada.
        </p>
      ) : null}

      <form className="space-y-6 border border-line bg-ink-800 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Tienda"
            name="storefront"
            value={store}
            onChange={(e) => {
              setStore(e.target.value as Store);
              // Un cupón de envío gratis solo para .cl no se ofrece en .lat.
              setFields((f) => ({ ...f, couponId: '' }));
            }}
            help="Cada tienda tiene sus listas, su diseño de correo y sus enlaces."
          >
            <option value="CL">taupoc.cl · pesos</option>
            <option value="INTL">taupoc.lat · dólares</option>
          </Select>
          <Select label="Cupón" {...bind('couponId')} help="Queda aplicado al entrar desde el botón del correo.">
            <option value="">Sin cupón</option>
            {coupons
              .filter((c) => store === 'CL' || c.intlOk)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.label}
                </option>
              ))}
          </Select>
        </div>

        <Textarea
          label="Enviar a estos correos"
          hint="opcional"
          {...bind('manualEmails')}
          rows={2}
          placeholder="cliente@ejemplo.com"
          help="Para un cliente puntual o unos pocos: separa los correos con comas o saltos de línea. Se suman a las listas que marques abajo."
        />

        <fieldset>
          <legend className="mb-3 text-[13px] text-chalk-dim">
            Listas de {STORE_LABEL[store]} <span className="text-chalk-faint">(opcional)</span>
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(AUDIENCE_INFO) as Audience[]).map((a) => (
              <div key={a} className="border border-line bg-ink-900 p-3.5">
                <Checkbox
                  name="audiences"
                  value={a}
                  checked={audiences.includes(a)}
                  onChange={() => toggle(a)}
                  label={
                    <span>
                      <span className="text-chalk">{AUDIENCE_INFO[a].label}</span>{' '}
                      <span className="text-chalk-faint">· {counts[store][a]}</span>
                    </span>
                  }
                />
                <p className="mt-2 text-[12px] leading-relaxed text-chalk-faint">{AUDIENCE_INFO[a].help}</p>
              </div>
            ))}
          </div>
          {audiences.includes('BUYERS') ? (
            <p className="mt-3 text-[12.5px] text-signal-warn">
              Los compradores no pidieron promociones: escribirles seguido aumenta los reclamos y el riesgo de caer en spam.
              Úsalo para algo puntual y relevante.
            </p>
          ) : null}
          <p className="mt-3 text-[12.5px] text-chalk-faint">
            Quien se dio de baja no recibe nada. Los repetidos entre listas reciben un solo correo.
          </p>
        </fieldset>

        <div className="grid gap-4">
          <Input label="Asunto" {...bind('subject')} required maxLength={150} placeholder="15 % en tu próximo traje de competencia" />
          <Input label="Título del correo" {...bind('heading')} required maxLength={120} placeholder="Tu próximo torneo, con 15 % menos" />
          <Textarea
            label="Texto"
            {...bind('body')}
            required
            rows={6}
            placeholder={'Hola,\n\nSe vienen los torneos de verano y te dejamos un descuento para tu traje.'}
            help="Separa los párrafos con una línea en blanco. El cupón, sus condiciones y el enlace de baja se agregan solos."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Texto del botón" {...bind('ctaLabel')} required maxLength={40} />
            <Input
              label="El botón lleva a"
              {...bind('ctaPath')}
              required
              help="Una ruta de la tienda, ej. /catalogo o /traje-de-bano-de-competencia-mujer."
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-line pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Input label="Enviar prueba a" {...bind('testEmail')} type="email" className="sm:min-w-[280px]" />
            <Button type="submit" formAction={testAction} variant="outline" disabled={testPending || !transportReady}>
              {testPending ? 'Enviando prueba…' : 'Enviar prueba'}
            </Button>
          </div>
          <Notice state={testState} />
        </div>

        <div className="space-y-3 border-t border-line pt-5">
          <Checkbox
            name="confirm"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            label="Revisé la prueba: el texto, el cupón y los enlaces están bien." />
          <Button
            type="submit"
            formAction={sendAction}
            disabled={sendPending || !transportReady || upTo === 0}
          >
            {sendPending
              ? 'Preparando…'
              : audiences.length === 0
                ? `Enviar a ${upTo} ${upTo === 1 ? 'persona' : 'personas'}`
                : `Enviar a hasta ${upTo} personas`}
          </Button>
          <Notice state={sendState} />
        </div>
      </form>

      <section>
        <h2 className="mb-4 font-display text-[18px] text-chalk">Campañas enviadas</h2>
        {campaigns.length === 0 ? (
          <p className="text-[14px] text-chalk-faint">Todavía no hay campañas.</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {campaigns.map((c) => {
              const st = STATUS[c.status] ?? STATUS.DRAFT;
              const done = c.sent + c.failed;
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-x-8 gap-y-3 py-4 text-[13px]">
                  <div className="min-w-[240px] flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-[14px] text-chalk">
                      {c.subject} <Badge tone={st.tone}>{st.label}</Badge>
                    </p>
                    <p className="mt-1 text-chalk-faint">
                      {STORE_LABEL[c.storefront]} · {c.couponCode ?? 'sin cupón'} · {formatDateTime(c.createdAt)}
                    </p>
                  </div>
                  <div className="min-w-[110px]">
                    <p className="text-chalk">
                      {done} / {c.total}
                    </p>
                    <p className="text-chalk-faint">enviados{c.failed ? ` · ${c.failed} fallaron` : ''}</p>
                  </div>
                  <div className="min-w-[90px]">
                    <p className="text-chalk">{c.clicks}</p>
                    <p className="text-chalk-faint">
                      clics{c.sent ? ` · ${Math.round((c.clicks / c.sent) * 100)} %` : ''}
                    </p>
                  </div>
                  {c.status === 'SENDING' ? (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        if (confirm('¿Detener el envío? Los que ya recibieron el correo no se pueden deshacer.'))
                          startCancel(() => cancelCampaign(c.id));
                      }}
                    >
                      Detener
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
