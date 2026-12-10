import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';
import { formatCLP } from './money';
import { getSettings } from './settings';
import { isMediaUrl } from './media-url';
import type { PlantillaDePrueba } from './mail-kinds';
import { PAYMENT_METHOD_LABEL, type PaymentMethodId } from './payment-methods';

/**
 * Correo transaccional. Se elige el transporte en este orden:
 *
 *   1. API de Resend, si hay RESEND_API_KEY. Va por HTTPS, así que no depende
 *      del puerto 587 saliente, que varios proveedores bloquean.
 *   2. SMTP, si hay SMTP_HOST. Sirve para Resend y para cualquier otro.
 *   3. Consola. Sin transporte configurado el mensaje se registra y la compra
 *      sigue su curso: el correo nunca debe bloquear una venta.
 */

export type MailTransport = 'resend' | 'smtp' | 'none';

export function mailTransport(): MailTransport {
  if (process.env.RESEND_API_KEY) return 'resend';
  if (process.env.SMTP_HOST) return 'smtp';
  return 'none';
}

function mailFrom(): string {
  return process.env.MAIL_FROM || 'TAUPOC Chile <no-reply@taupoc.cl>';
}

let transporter: Transporter | null = null;

function smtpTransport(): Transporter {
  if (transporter) return transporter;
  const port = Number(process.env.SMTP_PORT ?? 587);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  });
  return transporter;
}

interface MailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  headers?: MailHeaders;
}

async function sendWithResend(opts: MailOptions): Promise<void> {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: mailFrom(),
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      ...(opts.text ? { text: opts.text } : {}),
      ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
      ...(opts.headers ? { headers: opts.headers } : {}),
    }),
  });

  if (!response.ok) {
    // El cuerpo de Resend explica el motivo: dominio sin verificar, clave
    // inválida, remitente no autorizado. Vale la pena registrarlo entero.
    const detail = await response.text().catch(() => '');
    throw new Error(`Resend respondió ${response.status}: ${detail.slice(0, 300)}`);
  }
}

export async function sendMail(opts: MailOptions) {
  const transport = mailTransport();

  if (transport === 'none') {
    console.info(`[mail:sin-transporte] → ${opts.to} · ${opts.subject}`);
    return { skipped: true as const };
  }

  try {
    if (transport === 'resend') await sendWithResend(opts);
    else await smtpTransport().sendMail({ from: mailFrom(), ...opts });
    return { skipped: false as const };
  } catch (error) {
    console.error(`[mail:error:${transport}]`, error);
    return { skipped: true as const, error };
  }
}

/** Cabecera para que Gmail y Outlook muestren su propio botón "Anular suscripción". */
export interface MailHeaders {
  [name: string]: string;
}

// ── Plantillas ────────────────────────────────────────────────

/*
 * Paleta espejo de `tailwind.config.ts`. Va duplicada a propósito: el correo
 * se arma con estilos en línea porque los clientes ignoran las hojas de
 * estilo, así que no puede leer los tokens de Tailwind.
 */
const INK = '#07090B';
const INK_900 = '#0B0E11';
const INK_800 = '#11151A';
const LINE = '#232A33';
const LINE_SOFT = '#1A2027';
const CHALK = '#F4F6F8';
const CHALK_DIM = '#B9C1CB';
const CHALK_FAINT = '#7C8795';
const ACCENT = '#00E0B8';
const OK = '#22C58B';
const WARN = '#F0A93B';
const BAD = '#F04B4B';

/** Nada de lo que viene de la base entra crudo al HTML del correo. */
function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface Brand {
  siteUrl: string;
  storeName: string;
  logoUrl: string;
  logoHeight: number;
  logoHasName: boolean;
  contactEmail: string;
}

async function brand(): Promise<Brand> {
  const s = await getSettings();
  return {
    siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, ''),
    storeName: s.storeName || 'TAUPOC Chile',
    logoUrl: s.logoUrl,
    logoHeight: s.logoHeight,
    logoHasName: s.logoHasName,
    contactEmail: s.contactEmail,
  };
}

/** El correo viaja fuera del sitio: toda ruta interna necesita el dominio. */
function absolute(siteUrl: string, url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

/**
 * Encabezado de marca.
 *
 * Si hay logo subido en el panel se usa ese; el texto alternativo repite el
 * nombre porque casi todos los clientes bloquean imágenes la primera vez, y
 * un encabezado vacío deja el correo sin identidad. Cuando el archivo ya
 * trae el nombre escrito (`logoHasName`) no se repite debajo.
 */
function logoBlock(b: Brand): string {
  if (b.logoUrl) {
    // Se pide al doble de alto para que no se vea borroso en pantallas retina.
    const src = absolute(b.siteUrl, isMediaUrl(b.logoUrl) ? `${b.logoUrl}?w=640` : b.logoUrl);
    const alto = Math.min(64, Math.max(18, b.logoHeight));
    return `<img src="${esc(src)}" alt="${esc(b.storeName)}" height="${alto}"
      style="display:block;border:0;outline:none;height:${alto}px;width:auto;max-width:100%;
             font-family:'Helvetica Neue',Arial,sans-serif;font-size:20px;font-weight:800;
             letter-spacing:.2em;color:${CHALK};">
      ${b.logoHasName ? '' : `<div style="font-size:19px;font-weight:800;letter-spacing:.22em;color:${CHALK};margin-top:10px;">TAUPOC</div>`}`;
  }
  return `<div style="font-size:22px;font-weight:800;letter-spacing:.22em;color:${CHALK};">TAUPOC</div>`;
}

function layout(opts: { title: string; preheader: string; body: string; brand: Brand; footer?: string }): string {
  const { title, preheader, body, brand: b } = opts;
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${INK};font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:${CHALK};-webkit-font-smoothing:antialiased;">
  <!-- Texto de vista previa: es lo que la bandeja muestra junto al asunto. -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${INK};padding:32px 16px;">
    <tr><td align="center">

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:${INK_900};border:1px solid ${LINE};">
        <!-- Filo de acento: la misma firma que corona el sitio. -->
        <tr><td style="height:3px;background:${ACCENT};line-height:3px;font-size:0;">&nbsp;</td></tr>

        <tr><td style="padding:30px 32px 26px;border-bottom:1px solid ${LINE};">
          ${logoBlock(b)}
          <div style="font-size:10px;letter-spacing:.24em;color:${ACCENT};margin-top:10px;text-transform:uppercase;">Chile · Distribuidor oficial</div>
        </td></tr>

        <tr><td style="padding:32px;font-size:15px;line-height:1.65;color:${CHALK_DIM};">${body}</td></tr>

        <tr><td style="padding:22px 32px;border-top:1px solid ${LINE};background:${INK};">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="font-size:12px;color:${CHALK_FAINT};line-height:1.7;">
              <a href="${b.siteUrl}/catalogo" style="color:${CHALK_DIM};text-decoration:none;">Catálogo</a>
              <span style="color:${LINE_SOFT};"> · </span>
              <a href="${b.siteUrl}/cuenta/pedidos" style="color:${CHALK_DIM};text-decoration:none;">Mis pedidos</a>
              <span style="color:${LINE_SOFT};"> · </span>
              <a href="${b.siteUrl}/contacto" style="color:${CHALK_DIM};text-decoration:none;">Contacto</a>
              <div style="margin-top:10px;">Trajes de competición homologados World Aquatics.</div>
              ${b.contactEmail ? `<div style="margin-top:4px;">Dudas: <a href="mailto:${esc(b.contactEmail)}" style="color:${ACCENT};text-decoration:none;">${esc(b.contactEmail)}</a></div>` : ''}
            </td>
          </tr></table>
        </td></tr>
      </table>

      <div style="max-width:560px;margin:16px auto 0;font-size:11px;line-height:1.6;color:#5A6470;text-align:center;">
        ${opts.footer ?? `Recibes este correo porque hiciste un pedido en
        <a href="${b.siteUrl}" style="color:#5A6470;">taupoc.cl</a>.`}
      </div>

    </td></tr>
  </table>
</body></html>`;
}

/** Antetítulo de color + titular. Abre todos los correos de pedido. */
function heading(eyebrow: string, color: string, title: string): string {
  return `<p style="margin:0 0 10px;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:${color};font-weight:700;">${esc(eyebrow)}</p>
    <p style="margin:0 0 16px;color:${CHALK};font-size:22px;line-height:1.25;font-weight:700;">${title}</p>`;
}

/** Recuadro para destacar un dato: seguimiento, dirección, motivo. */
function panel(label: string, inner: string, color = LINE): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;">
    <tr><td style="padding:16px 18px;background:${INK_800};border:1px solid ${color};">
      <div style="font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:${CHALK_FAINT};">${esc(label)}</div>
      <div style="margin-top:8px;color:${CHALK_DIM};font-size:14px;line-height:1.6;">${inner}</div>
    </td></tr></table>`;
}

function itemsTable(items: { productName: string; colorName: string; size: string; quantity: number; lineTotal: number }[]) {
  const rows = items
    .map(
      (i) => `<tr>
        <td valign="top" style="padding:12px 0;border-bottom:1px solid ${LINE_SOFT};">
          <div style="color:${CHALK};font-weight:600;font-size:14.5px;">${esc(i.productName)}</div>
          <div style="color:${CHALK_FAINT};font-size:12.5px;margin-top:3px;">${esc(i.colorName)} · Talla ${esc(i.size)} · ${i.quantity} u.</div>
        </td>
        <td align="right" valign="top" style="padding:12px 0 12px 16px;border-bottom:1px solid ${LINE_SOFT};color:${CHALK};white-space:nowrap;font-size:14.5px;">${formatCLP(i.lineTotal)}</td>
      </tr>`,
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 0;">
    <tr><td colspan="2" style="padding-bottom:10px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:${CHALK_FAINT};border-bottom:1px solid ${LINE};">Tu pedido</td></tr>
    ${rows}
  </table>`;
}

function totals(o: {
  subtotal: number;
  discountTotal: number;
  paymentDiscount?: number;
  paymentMethod?: PaymentMethodId;
  couponCode?: string | null;
  shippingTotal: number;
  total: number;
}) {
  const line = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:${strong ? '12px 0 0' : '5px 0'};color:${strong ? CHALK : CHALK_FAINT};font-weight:${strong ? 700 : 400};font-size:${strong ? '15px' : '13.5px'};${strong ? `border-top:1px solid ${LINE};` : ''}">${label}</td>
     <td align="right" style="padding:${strong ? '12px 0 0' : '5px 0'};color:${strong ? ACCENT : CHALK_DIM};font-weight:${strong ? 700 : 400};font-size:${strong ? '20px' : '13.5px'};white-space:nowrap;${strong ? `border-top:1px solid ${LINE};` : ''}">${value}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;">
    ${line('Subtotal', formatCLP(o.subtotal))}
    ${couponDiscount(o) > 0 ? line(o.couponCode ? `Descuento (${esc(o.couponCode)})` : 'Descuento', `-${formatCLP(couponDiscount(o))}`) : ''}
    ${o.paymentDiscount && o.paymentDiscount > 0 ? line(`Descuento ${esc(PAYMENT_METHOD_LABEL[o.paymentMethod ?? 'MERCADOPAGO'].toLowerCase())}`, `-${formatCLP(o.paymentDiscount)}`) : ''}
    ${line('Despacho', o.shippingTotal > 0 ? formatCLP(o.shippingTotal) : 'Gratis')}
    ${line('Total', formatCLP(o.total), true)}
  </table>`;
}

/** La parte del descuento que no viene del medio de pago. */
function couponDiscount(o: { discountTotal: number; paymentDiscount?: number }): number {
  return Math.max(0, o.discountTotal - (o.paymentDiscount ?? 0));
}

export interface OrderMailData {
  number: string;
  email: string;
  firstName?: string | null;
  subtotal: number;
  /** Cupón más medio de pago. */
  discountTotal: number;
  /** La parte de `discountTotal` que viene del medio de pago. */
  paymentDiscount?: number;
  paymentMethod?: PaymentMethodId;
  couponCode?: string | null;
  shippingTotal: number;
  total: number;
  shippingLabel?: string | null;
  isPickup: boolean;
  street?: string | null;
  streetNumber?: string | null;
  commune?: string | null;
  region?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  carrier?: string | null;
  items: { productName: string; colorName: string; size: string; quantity: number; lineTotal: number }[];
}

/**
 * Ajustes de un envío puntual.
 *
 * Existen para la prueba desde el panel: permite ver una plantilla sin
 * encender su bandera en Configuración y sin mandársela al cliente real.
 * En el flujo normal nadie los pasa y todo se comporta como siempre.
 */
export interface EnvioOpts {
  /** Ignora la bandera de Configuración que normalmente frena el envío. */
  force?: boolean;
  /** Reemplaza el destinatario que la plantilla elegiría. */
  to?: string;
}

/** Cómo llega el pedido: retiro coordinado o dirección de despacho. */
function deliveryBlock(order: OrderMailData): string {
  if (order.isPickup) {
    return panel('Retiro', esc(order.shippingLabel ?? 'Retiro coordinado en Santiago'));
  }
  const calle = [order.street, order.streetNumber].filter(Boolean).join(' ');
  const resto = [order.commune, order.region].filter(Boolean).join(', ');
  return panel('Despacho a', `${esc(calle)}${resto ? `<br>${esc(resto)}` : ''}${order.shippingLabel ? `<br><span style="color:${CHALK_FAINT};">${esc(order.shippingLabel)}</span>` : ''}`);
}

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;"><tr>
    <td style="background:${ACCENT};">
      <a href="${href}" style="display:inline-block;color:${INK};font-weight:700;letter-spacing:.1em;text-transform:uppercase;font-size:12.5px;padding:15px 30px;text-decoration:none;">${esc(label)}</a>
    </td></tr></table>`;
}

/** Saludo con el nombre si lo tenemos; si no, algo que no suene a formulario. */
function hola(order: OrderMailData): string {
  return order.firstName ? `Hola ${esc(order.firstName)}, ` : '';
}

// ── Correos del ciclo del pedido ──────────────────────────────

/**
 * Datos para transferir, con el monto y el número de pedido como referencia.
 * Es lo que el cliente necesita a mano para pagar: va arriba del detalle.
 */
function transferBlock(order: OrderMailData, instructions: string): string {
  const datos = esc(instructions.trim()).replace(/\r?\n/g, '<br>');
  return panel(
    'Datos para transferir',
    `<div style="color:${CHALK};">${datos || 'Te escribiremos con los datos de la cuenta.'}</div>
     <div style="margin-top:12px;">Monto exacto: <strong style="color:${ACCENT};">${formatCLP(order.total)}</strong></div>
     <div>En el comentario indica el pedido <strong style="color:${CHALK};">${esc(order.number)}</strong>.</div>`,
    ACCENT,
  );
}

export async function sendOrderPlaced(order: OrderMailData, opts?: EnvioOpts) {
  const s = await getSettings();
  if (!opts?.force && !s.notifyOrderEmail) return;
  const b = await brand();
  if (order.paymentMethod === 'TRANSFER') {
    const html = layout({
      title: `Pedido ${order.number}`,
      preheader: `${hola(order)}recibimos tu pedido ${order.number}. Transfiere ${formatCLP(order.total)} para completarlo.`,
      brand: b,
      body:
        heading('Pedido recibido', ACCENT, `Recibimos tu pedido <span style="color:${ACCENT};">${esc(order.number)}</span>`) +
        `<p style="margin:0;">${hola(order)}para completarlo transfiere el total a la cuenta de abajo. Apenas veamos el abono confirmamos el pago y preparamos tu envío.</p>` +
        transferBlock(order, s.transferInstructions) +
        itemsTable(order.items) +
        totals(order) +
        deliveryBlock(order) +
        button(`${b.siteUrl}/cuenta/pedidos`, 'Ver mi pedido'),
    });
    return await sendMail({ to: opts?.to ?? order.email, subject: `Pedido ${order.number} recibido · datos para transferir`, html });
  }
  const html = layout({
    title: `Pedido ${order.number}`,
    preheader: `${hola(order)}recibimos tu pedido ${order.number}. Estamos esperando la confirmación del pago.`,
    brand: b,
    body:
      heading('Pedido recibido', ACCENT, `Recibimos tu pedido <span style="color:${ACCENT};">${esc(order.number)}</span>`) +
      `<p style="margin:0;">${hola(order)}estamos esperando la confirmación del pago. Te escribimos apenas se acredite.</p>` +
      itemsTable(order.items) +
      totals(order) +
      deliveryBlock(order) +
      button(`${b.siteUrl}/cuenta/pedidos`, 'Ver mi pedido'),
  });
  return await sendMail({ to: opts?.to ?? order.email, subject: `Pedido ${order.number} recibido · TAUPOC Chile`, html });
}

export async function sendOrderPaid(order: OrderMailData, opts?: EnvioOpts) {
  const s = await getSettings();
  if (!opts?.force && !s.notifyOrderEmail) return;
  const b = await brand();
  const html = layout({
    title: `Pago confirmado ${order.number}`,
    preheader: `Pago acreditado. Ya estamos preparando el pedido ${order.number}.`,
    brand: b,
    body:
      heading('Pago acreditado', OK, `Tu pedido <span style="color:${ACCENT};">${esc(order.number)}</span> está confirmado`) +
      `<p style="margin:0;">${hola(order)}ya estamos preparando tu envío. Te avisamos de nuevo cuando salga, con el número de seguimiento.</p>` +
      itemsTable(order.items) +
      totals(order) +
      deliveryBlock(order) +
      button(`${b.siteUrl}/cuenta/pedidos`, 'Seguir mi pedido'),
  });
  return await sendMail({ to: opts?.to ?? order.email, subject: `Pago confirmado · Pedido ${order.number}`, html });
}

export async function sendOrderProcessing(order: OrderMailData, opts?: EnvioOpts) {
  const s = await getSettings();
  if (!opts?.force && !s.notifyOrderEmail) return;
  const b = await brand();
  const html = layout({
    title: `Pedido ${order.number} en preparación`,
    preheader: `Estamos armando tu pedido ${order.number}. Sale a despacho apenas quede listo.`,
    brand: b,
    body:
      heading('En preparación', ACCENT, `Estamos armando tu pedido <span style="color:${ACCENT};">${esc(order.number)}</span>`) +
      `<p style="margin:0;">${hola(order)}tu pedido ya está en nuestro mesón: revisamos talla y colorway uno por uno antes de embalar. Apenas salga te enviamos el seguimiento.</p>` +
      itemsTable(order.items) +
      deliveryBlock(order) +
      `<p style="margin:22px 0 0;font-size:13.5px;color:${CHALK_FAINT};">¿Necesitas cambiar la talla o la dirección? Escríbenos ahora, mientras el pedido siga en preparación.</p>` +
      button(`${b.siteUrl}/cuenta/pedidos`, 'Ver mi pedido'),
  });
  return await sendMail({ to: opts?.to ?? order.email, subject: `Pedido ${order.number} en preparación · TAUPOC Chile`, html });
}

export async function sendOrderShipped(order: OrderMailData, opts?: EnvioOpts) {
  const s = await getSettings();
  if (!opts?.force && !s.notifyOrderEmail) return;
  const b = await brand();
  const tracking = order.trackingNumber
    ? panel(
        `Seguimiento ${esc(order.carrier ?? '')}`.trim(),
        `<span style="font-family:'SF Mono',Consolas,monospace;font-size:19px;color:${ACCENT};letter-spacing:.06em;">${esc(order.trackingNumber)}</span>
         ${order.trackingUrl ? `<div style="margin-top:12px;"><a href="${esc(order.trackingUrl)}" style="color:${ACCENT};font-size:13px;text-decoration:none;font-weight:600;">Rastrear envío →</a></div>` : ''}`,
        ACCENT,
      )
    : '';
  const html = layout({
    title: `Pedido ${order.number} despachado`,
    preheader: `Tu pedido ${order.number} va en camino${order.trackingNumber ? ` · ${order.trackingNumber}` : ''}.`,
    brand: b,
    body:
      heading('En camino', ACCENT, `Tu pedido <span style="color:${ACCENT};">${esc(order.number)}</span> salió a despacho`) +
      `<p style="margin:0;">${hola(order)}tu pedido ya está en manos del transportista. El plazo va de 1 a 8 días hábiles según la región.</p>` +
      tracking +
      itemsTable(order.items) +
      deliveryBlock(order) +
      button(`${b.siteUrl}/cuenta/pedidos`, 'Ver detalle'),
  });
  return await sendMail({ to: opts?.to ?? order.email, subject: `Pedido ${order.number} despachado · TAUPOC Chile`, html });
}

export async function sendOrderDelivered(order: OrderMailData, opts?: EnvioOpts) {
  const s = await getSettings();
  if (!opts?.force && !s.notifyOrderEmail) return;
  const b = await brand();
  const html = layout({
    title: `Pedido ${order.number} entregado`,
    preheader: `Tu pedido ${order.number} fue entregado. Cuidado del traje y cambios de talla acá.`,
    brand: b,
    body:
      heading('Entregado', OK, `Tu pedido <span style="color:${ACCENT};">${esc(order.number)}</span> llegó`) +
      `<p style="margin:0 0 4px;">${hola(order)}esperamos que te quede perfecto. Dos cosas que alargan la vida del traje:</p>` +
      `<ul style="margin:12px 0 0;padding-left:20px;color:${CHALK_DIM};font-size:14px;line-height:1.7;">
         <li>Enjuágalo con agua fría apenas salgas del agua, sin retorcerlo.</li>
         <li>Sécalo a la sombra y en plano. Nunca en secadora ni al sol directo.</li>
       </ul>` +
      itemsTable(order.items) +
      `<p style="margin:22px 0 0;font-size:13.5px;color:${CHALK_FAINT};">¿La talla no calzó? Tienes 10 días para el cambio, con el traje sin uso y con etiqueta. <a href="${b.siteUrl}/devoluciones" style="color:${ACCENT};text-decoration:none;">Ver política de cambios</a></p>` +
      button(`${b.siteUrl}/catalogo`, 'Ver el catálogo'),
  });
  return await sendMail({ to: opts?.to ?? order.email, subject: `Pedido ${order.number} entregado · TAUPOC Chile`, html });
}

export async function sendOrderCancelled(order: OrderMailData, opts?: EnvioOpts) {
  const s = await getSettings();
  if (!opts?.force && !s.notifyOrderEmail) return;
  const b = await brand();
  const html = layout({
    title: `Pedido ${order.number} cancelado`,
    preheader: `Cancelamos tu pedido ${order.number}. Si alcanzaste a pagar, el reembolso va en camino.`,
    brand: b,
    body:
      heading('Cancelado', BAD, `Tu pedido <span style="color:${CHALK};">${esc(order.number)}</span> fue cancelado`) +
      `<p style="margin:0;">${hola(order)}dimos de baja este pedido y devolvimos las unidades al inventario.</p>` +
      panel(
        'Sobre tu dinero',
        `Si el pago alcanzó a acreditarse, el reembolso se hace por el mismo medio con que pagaste y lo verás reflejado en tu próximo estado de cuenta. Si el pago nunca se acreditó, no se te cobró nada.`,
        LINE,
      ) +
      itemsTable(order.items) +
      totals(order) +
      `<p style="margin:22px 0 0;font-size:13.5px;color:${CHALK_FAINT};">¿Fue un error o quieres retomarlo? Respóndenos este correo y lo vemos.</p>` +
      button(`${b.siteUrl}/contacto`, 'Escríbenos'),
  });
  return await sendMail({ to: opts?.to ?? order.email, subject: `Pedido ${order.number} cancelado · TAUPOC Chile`, html });
}

export async function sendOrderRefunded(order: OrderMailData, opts?: EnvioOpts) {
  const s = await getSettings();
  if (!opts?.force && !s.notifyOrderEmail) return;
  const b = await brand();
  const html = layout({
    title: `Reembolso del pedido ${order.number}`,
    preheader: `Emitimos el reembolso de ${formatCLP(order.total)} por tu pedido ${order.number}.`,
    brand: b,
    body:
      heading('Reembolsado', WARN, `Emitimos el reembolso de tu pedido <span style="color:${CHALK};">${esc(order.number)}</span>`) +
      `<p style="margin:0;">${hola(order)}ya devolvimos el pago por el mismo medio con que compraste.</p>` +
      panel(
        'Monto devuelto',
        `<span style="font-size:22px;font-weight:700;color:${ACCENT};">${formatCLP(order.total)}</span>
         <div style="margin-top:8px;color:${CHALK_FAINT};font-size:13px;">Según tu banco puede tardar entre 5 y 10 días hábiles en aparecer. Mercado Pago te envía su propio comprobante.</div>`,
        ACCENT,
      ) +
      itemsTable(order.items) +
      `<p style="margin:22px 0 0;font-size:13.5px;color:${CHALK_FAINT};">Si pasado ese plazo no lo ves reflejado, escríbenos con el número de pedido y lo revisamos contigo.</p>` +
      button(`${b.siteUrl}/contacto`, 'Escríbenos'),
  });
  return await sendMail({ to: opts?.to ?? order.email, subject: `Reembolso emitido · Pedido ${order.number}`, html });
}

/**
 * Cobro del envío de una devolución o cambio de talla. Lo dispara el panel al
 * crear el cobro; no depende de la bandera de correos de estado porque sin
 * este correo el cliente no tiene cómo pagar.
 */
export async function sendReturnFeeRequest(params: {
  number: string;
  email: string;
  firstName?: string | null;
  amount: number;
  label: string;
  reason?: string | null;
  payUrl: string;
}) {
  const b = await brand();
  const html = layout({
    title: `Envío de tu devolución · Pedido ${params.number}`,
    preheader: `Paga ${formatCLP(params.amount)} con Mercado Pago para gestionar tu devolución.`,
    brand: b,
    body:
      heading('Devolución', WARN, `Falta pagar el envío de tu devolución del pedido <span style="color:${CHALK};">${esc(params.number)}</span>`) +
      `<p style="margin:0;">${params.firstName ? `Hola ${esc(params.firstName)}, ` : ''}para seguir con tu devolución necesitamos que pagues el costo de envío.</p>` +
      (params.reason ? panel('Motivo', esc(params.reason)) : '') +
      panel(
        esc(params.label),
        `<span style="font-size:22px;font-weight:700;color:${ACCENT};">${formatCLP(params.amount)}</span>
         <div style="margin-top:8px;color:${CHALK_FAINT};font-size:13px;">Se paga con Mercado Pago: tarjeta, débito o saldo.</div>`,
        ACCENT,
      ) +
      button(params.payUrl, 'Pagar con Mercado Pago') +
      `<p style="margin:22px 0 0;font-size:13.5px;color:${CHALK_FAINT};">¿Dudas? Responde este correo y te ayudamos.</p>`,
  });
  return await sendMail({ to: params.email, subject: `Envío de tu devolución · Pedido ${params.number}`, html });
}

/** Aviso interno: el cliente pagó el envío de su devolución. */
export async function sendAdminReturnFeePaid(params: { number: string; email: string; amount: number; orderId: string }) {
  const s = await getSettings();
  const to = process.env.ADMIN_ALERT_EMAIL;
  if (!to || !s.notifyAdminNewOrder) return;
  const b = await brand();
  const html = layout({
    title: `Envío de devolución pagado · ${params.number}`,
    preheader: `${params.email} pagó ${formatCLP(params.amount)} por el envío de su devolución.`,
    brand: b,
    body:
      heading('Pago recibido', OK, `Pagaron el envío de la devolución del pedido <span style="color:${CHALK};">${esc(params.number)}</span>`) +
      panel('Monto', `<span style="font-size:20px;font-weight:700;color:${ACCENT};">${formatCLP(params.amount)}</span><div>${esc(params.email)}</div>`, OK) +
      button(`${b.siteUrl}/admin/pedidos/${params.orderId}`, 'Ver pedido'),
  });
  return await sendMail({ to, subject: `Envío de devolución pagado · ${params.number}`, html });
}

// ── Avisos internos ───────────────────────────────────────────

export async function sendAdminNewOrder(order: OrderMailData, opts?: EnvioOpts) {
  const s = await getSettings();
  const to = opts?.to ?? process.env.ADMIN_ALERT_EMAIL;
  if (!to || (!opts?.force && !s.notifyAdminNewOrder)) return;
  const b = await brand();
  const html = layout({
    title: `Nuevo pedido pagado ${order.number}`,
    preheader: `${order.number} · ${formatCLP(order.total)} · ${order.email}`,
    brand: b,
    body:
      heading('Nuevo pedido pagado', OK, `Pedido <span style="color:${ACCENT};">${esc(order.number)}</span>`) +
      panel('Cliente', esc(order.email)) +
      itemsTable(order.items) +
      totals(order) +
      deliveryBlock(order) +
      button(`${b.siteUrl}/admin/pedidos`, 'Abrir en el panel'),
  });
  await sendMail({ to, subject: `[TAUPOC] Pedido pagado ${order.number} · ${formatCLP(order.total)}`, html });
}

/** Aviso interno: entró un pedido por transferencia que hay que confirmar. */
export async function sendAdminTransferPending(order: OrderMailData, opts?: EnvioOpts) {
  const s = await getSettings();
  const to = opts?.to ?? process.env.ADMIN_ALERT_EMAIL;
  if (!to || (!opts?.force && !s.notifyAdminNewOrder)) return;
  const b = await brand();
  const html = layout({
    title: `Transferencia por confirmar ${order.number}`,
    preheader: `${order.number} · ${formatCLP(order.total)} · ${order.email}`,
    brand: b,
    body:
      heading('Transferencia por confirmar', WARN, `Pedido <span style="color:${ACCENT};">${esc(order.number)}</span>`) +
      `<p style="margin:0;">El cliente eligió pagar por transferencia. Cuando veas el abono de <strong style="color:${CHALK};">${formatCLP(order.total)}</strong>, confírmalo desde el detalle del pedido: ahí se descuenta el stock y se avisa al cliente.</p>` +
      panel('Cliente', esc(order.email)) +
      itemsTable(order.items) +
      totals(order) +
      deliveryBlock(order) +
      button(`${b.siteUrl}/admin/pedidos?metodo=TRANSFER&pago=PENDING`, 'Abrir en el panel'),
  });
  await sendMail({ to, subject: `[TAUPOC] Transferencia por confirmar ${order.number} · ${formatCLP(order.total)}`, html });
}

/**
 * Aviso interno: se confirmó el pago de un pedido cuyo stock ya no alcanzaba.
 * Pasa cuando el pago llega después de vencida la reserva y otra compra se
 * llevó la talla, o cuando se marca pagado desde el panel sin stock. No sale
 * en silencio porque hay que reembolsar o conseguir la prenda.
 */
export async function sendAdminOversold(
  order: { id: string; number: string; email: string },
  variants: { sku: string; stock: number; reserved: number }[],
) {
  const to = process.env.ADMIN_ALERT_EMAIL;
  if (!to || variants.length === 0) return;
  const b = await brand();
  const rows = variants
    .map(
      (v) => `<tr>
        <td style="padding:9px 0;border-bottom:1px solid ${LINE_SOFT};font-family:'SF Mono',Consolas,monospace;font-size:12.5px;color:${CHALK_DIM};">${esc(v.sku)}</td>
        <td align="right" style="padding:9px 0;border-bottom:1px solid ${LINE_SOFT};color:${BAD};font-weight:700;">${v.stock - v.reserved}</td>
      </tr>`,
    )
    .join('');
  const html = layout({
    title: `Pedido pagado sin stock ${order.number}`,
    preheader: `${order.number} quedó pagado pero faltan unidades.`,
    brand: b,
    body:
      heading('Pagado sin stock', BAD, `Pedido <span style="color:${ACCENT};">${esc(order.number)}</span>`) +
      `<p style="margin:0;">El pago de este pedido se confirmó, pero estas tallas ya no tenían unidades libres. La cifra es lo disponible después de descontarlo: un número negativo es lo que falta para cumplir con todos los pedidos. Contacta al cliente (${esc(order.email)}) para cambiar la talla o reembolsar.</p>` +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px;">${rows}</table>` +
      button(`${b.siteUrl}/admin/pedidos/${order.id}`, 'Abrir el pedido'),
  });
  await sendMail({ to, subject: `[TAUPOC] Pedido ${order.number} pagado sin stock`, html });
}

export async function sendLowStockAlert(
  items: { sku: string; productName: string; colorName: string; size: string; stock: number }[],
  opts?: EnvioOpts,
) {
  const s = await getSettings();
  const to = opts?.to ?? process.env.ADMIN_ALERT_EMAIL;
  if (!to || (!opts?.force && !s.notifyLowStock) || items.length === 0) return;
  const b = await brand();
  const rows = items
    .map(
      (i) => `<tr>
        <td style="padding:9px 0;border-bottom:1px solid ${LINE_SOFT};font-family:'SF Mono',Consolas,monospace;font-size:12.5px;color:${CHALK_DIM};">${esc(i.sku)}</td>
        <td style="padding:9px 0;border-bottom:1px solid ${LINE_SOFT};color:${CHALK_DIM};font-size:13.5px;">${esc(i.productName)} · ${esc(i.colorName)} · T${esc(i.size)}</td>
        <td align="right" style="padding:9px 0;border-bottom:1px solid ${LINE_SOFT};color:${i.stock === 0 ? BAD : WARN};font-weight:700;">${i.stock}</td>
      </tr>`,
    )
    .join('');
  const html = layout({
    title: 'Alerta de stock bajo',
    preheader: `${items.length} SKU bajo el umbral de reposición.`,
    brand: b,
    body:
      heading('Inventario', WARN, `${items.length} SKU bajo el umbral`) +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px;">${rows}</table>` +
      button(`${b.siteUrl}/admin/inventario`, 'Reponer stock'),
  });
  await sendMail({ to, subject: `[TAUPOC] ${items.length} SKU con stock bajo`, html });
}

export async function sendQuoteRequestAlert(
  q: {
    kind?: 'CLUB' | 'STORE';
    clubName: string;
    contactName: string;
    email: string;
    phone: string;
    athletes?: number | null;
    message: string;
  },
  opts?: EnvioOpts,
) {
  const to = opts?.to ?? process.env.ADMIN_ALERT_EMAIL;
  if (!to) return;
  const b = await brand();
  const store = q.kind === 'STORE';
  const tipo = store ? 'Cotización mayorista' : 'Cotización de club';
  const unidad = store ? 'Unidades' : 'Nadadores';
  const html = layout({
    title: store ? 'Nueva cotización mayorista' : 'Nueva cotización de club',
    preheader: `${q.clubName} · ${q.athletes ?? '—'} ${unidad.toLowerCase()}`,
    brand: b,
    body:
      heading(tipo, ACCENT, esc(q.clubName)) +
      panel(
        'Contacto',
        `${esc(q.contactName)}<br>
         <a href="mailto:${esc(q.email)}" style="color:${ACCENT};text-decoration:none;">${esc(q.email)}</a> · ${esc(q.phone)}<br>
         <span style="color:${CHALK_FAINT};">${unidad}: ${esc(q.athletes ?? '—')}</span>`,
      ) +
      `<div style="margin:20px 0 0;padding:16px 18px;border-left:2px solid ${ACCENT};background:${INK_800};color:${CHALK_DIM};font-size:14px;line-height:1.65;white-space:pre-wrap;">${esc(q.message)}</div>` +
      button(`${b.siteUrl}/admin/cotizaciones`, 'Ver cotizaciones'),
  });
  await sendMail({ to, subject: `[TAUPOC] ${tipo} · ${q.clubName}`, html });
}

export async function sendPasswordReset(email: string, resetUrl: string) {
  const b = await brand();
  const html = layout({
    title: 'Restablecer contraseña',
    preheader: 'El enlace para crear tu nueva contraseña vence en 1 hora.',
    brand: b,
    body:
      heading('Tu cuenta', ACCENT, 'Restablecer tu contraseña') +
      `<p style="margin:0;">Recibimos una solicitud para cambiar tu contraseña. El enlace vence en 1 hora.</p>` +
      button(resetUrl, 'Crear nueva contraseña') +
      `<p style="margin:24px 0 0;font-size:13px;color:${CHALK_FAINT};">Si no fuiste tú, ignora este correo: tu contraseña actual sigue vigente.</p>`,
  });
  await sendMail({ to: email, subject: 'Restablecer contraseña · TAUPOC Chile', html });
}

// ── Envío de prueba desde el panel ────────────────────────────

/**
 * Pedido ficticio para ver una plantilla sin tener que comprar de verdad.
 *
 * Lleva dos líneas, descuento y despacho gratis a propósito: así se ven de
 * una vez todas las filas del bloque de totales, que con un pedido simple
 * quedarían ocultas.
 */
// ── Carrito abandonado ────────────────────────────────────────

export interface CartReminderLine {
  productName: string;
  colorName: string;
  size: string;
  quantity: number;
  lineTotal: number;
  imageUrl: string | null;
  /** Quedan pocas: se avisa sin inventar urgencia. */
  lowStock: boolean;
}

export interface CartReminderData {
  to: string;
  firstName: string | null;
  /** 1 o 2. */
  step: number;
  lines: CartReminderLine[];
  subtotal: number;
  recoverUrl: string;
  unsubscribeUrl: string;
  /** Recibe el POST de "Anular suscripción" de Gmail y Outlook. */
  oneClickUrl?: string;
  coupon: { code: string; label: string } | null;
}

function cartLinesBlock(b: Brand, lines: CartReminderLine[]): string {
  const rows = lines
    .map((l) => {
      const img = l.imageUrl
        ? `<img src="${esc(absolute(b.siteUrl, isMediaUrl(l.imageUrl) ? `${l.imageUrl}?w=160` : l.imageUrl))}" width="64" height="64" alt=""
             style="display:block;width:64px;height:64px;object-fit:cover;border:1px solid ${LINE};background:${INK_800};">`
        : `<div style="width:64px;height:64px;background:${INK_800};border:1px solid ${LINE};"></div>`;
      return `<tr>
        <td width="64" style="padding:12px 14px 12px 0;border-bottom:1px solid ${LINE_SOFT};vertical-align:top;">${img}</td>
        <td style="padding:12px 0;border-bottom:1px solid ${LINE_SOFT};vertical-align:top;">
          <div style="color:${CHALK};font-size:14px;font-weight:600;">${esc(l.productName)}</div>
          <div style="color:${CHALK_FAINT};font-size:12.5px;margin-top:3px;">${esc(l.colorName)} · Talla ${esc(l.size)}${l.quantity > 1 ? ` · ×${l.quantity}` : ''}</div>
          ${l.lowStock ? `<div style="color:${WARN};font-size:12px;margin-top:4px;">Quedan pocas unidades en esta talla</div>` : ''}
        </td>
        <td align="right" style="padding:12px 0 12px 12px;border-bottom:1px solid ${LINE_SOFT};vertical-align:top;color:${CHALK};font-size:14px;white-space:nowrap;">${formatCLP(l.lineTotal)}</td>
      </tr>`;
    })
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 8px;">${rows}</table>`;
}

/** Recordatorio de carrito abandonado. No mira `notifyOrderEmail`: tiene su propia bandera. */
export async function sendCartReminder(data: CartReminderData) {
  const b = await brand();
  const saludo = data.firstName ? `Hola ${esc(data.firstName)},` : 'Hola,';
  const first = data.step <= 1;
  const subject = first
    ? 'Tu talla te está esperando'
    : data.coupon
      ? `Tu carrito sigue guardado · ${data.coupon.label}`
      : 'Tu carrito sigue guardado';
  const title = first ? 'Dejaste algo en el carrito' : 'Tu carrito sigue guardado';
  const intro = first
    ? 'Guardamos los trajes que elegiste. Las tallas no quedan apartadas hasta que pagas, así que si las quieres, mejor no esperar mucho.'
    : 'Tus productos siguen en el carrito, pero el stock por talla es corto y puede agotarse.';

  const couponBlock = data.coupon
    ? panel(
        'Para ti',
        `<span style="color:${CHALK};">${esc(data.coupon.label)}</span> con el código
         <strong style="color:${ACCENT};letter-spacing:.12em;font-size:16px;">${esc(data.coupon.code)}</strong>.
         Ya va aplicado al abrir el carrito desde este correo.`,
        ACCENT,
      )
    : '';

  const body =
    heading(first ? 'Carrito guardado' : 'Último aviso', first ? ACCENT : WARN, title) +
    `<p style="margin:0 0 6px;">${saludo}</p><p style="margin:0;">${intro}</p>` +
    cartLinesBlock(b, data.lines) +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
       <td style="padding:8px 0;color:${CHALK_FAINT};font-size:13px;">Subtotal</td>
       <td align="right" style="padding:8px 0;color:${CHALK};font-size:16px;font-weight:700;">${formatCLP(data.subtotal)}</td>
     </tr></table>` +
    couponBlock +
    button(data.recoverUrl, 'Volver a mi carrito') +
    `<p style="margin:18px 0 0;font-size:13px;color:${CHALK_FAINT};">¿Dudas con la talla? Responde este correo o revisa la
       <a href="${b.siteUrl}/guia-de-tallas" style="color:${ACCENT};text-decoration:none;">guía de tallas</a>.</p>`;

  const footer = `Recibes este correo porque dejaste tu correo con productos en el carrito de
    <a href="${b.siteUrl}" style="color:#5A6470;">taupoc.cl</a>.
    <a href="${esc(data.unsubscribeUrl)}" style="color:#5A6470;">No quiero más recordatorios</a>.`;

  const text =
    `${data.firstName ? `Hola ${data.firstName},` : 'Hola,'}\n\n${intro}\n\n` +
    data.lines.map((l) => `· ${l.productName} · ${l.colorName} · Talla ${l.size} ×${l.quantity} — ${formatCLP(l.lineTotal)}`).join('\n') +
    `\n\nSubtotal: ${formatCLP(data.subtotal)}\n` +
    (data.coupon ? `\n${data.coupon.label} con el código ${data.coupon.code}.\n` : '') +
    `\nVolver a mi carrito: ${data.recoverUrl}\n\nNo quiero más recordatorios: ${data.unsubscribeUrl}\n`;

  return await sendMail({
    to: data.to,
    subject,
    html: layout({ title: subject, preheader: intro, body, brand: b, footer }),
    text,
    ...(b.contactEmail ? { replyTo: b.contactEmail } : {}),
    headers: {
      'List-Unsubscribe': `<${data.oneClickUrl ?? data.unsubscribeUrl}>`,
      ...(data.oneClickUrl ? { 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : {}),
    },
  });
}

function pedidoDeMuestra(destino: string): OrderMailData {
  return {
    number: 'TP-PRUEBA',
    email: destino,
    firstName: 'Camila',
    subtotal: 189900,
    discountTotal: 19000,
    shippingTotal: 0,
    total: 170900,
    shippingLabel: 'Chilexpress Express · 1 a 3 días hábiles',
    isPickup: false,
    street: 'Av. Providencia',
    streetNumber: '1234',
    commune: 'Providencia',
    region: 'Metropolitana',
    carrier: 'Chilexpress',
    trackingNumber: '992847100238',
    trackingUrl: 'https://www.chilexpress.cl/seguimiento',
    items: [
      { productName: 'Knee Suit Vortex Pro', colorName: 'Negro / Aqua', size: '26', quantity: 1, lineTotal: 129900 },
      { productName: 'Gorra Silicona Race', colorName: 'Aqua', size: 'U', quantity: 2, lineTotal: 60000 },
    ],
  };
}


/** El mismo pedido de muestra, pagado por transferencia con 5 % de descuento. */
function transferenciaDeMuestra(order: OrderMailData): OrderMailData {
  const paymentDiscount = Math.round(((order.subtotal - order.discountTotal) * 5) / 100);
  return {
    ...order,
    paymentMethod: 'TRANSFER',
    paymentDiscount,
    discountTotal: order.discountTotal + paymentDiscount,
    total: order.total - paymentDiscount,
  };
}

/**
 * Manda una plantilla a la dirección que se indique.
 *
 * Va con `force` para que se pueda revisar el diseño aunque la bandera de
 * Configuración esté apagada, y con `to` para que nunca salga al correo de
 * un cliente. Devuelve si el transporte llegó a intentarlo: sin proveedor
 * configurado `sendMail` no envía nada y conviene decirlo en pantalla.
 */
export async function sendTestMail(
  kind: PlantillaDePrueba,
  to: string,
): Promise<{ enviado: boolean }> {
  if (mailTransport() === 'none') return { enviado: false };

  const order = pedidoDeMuestra(to);
  const opts: EnvioOpts = { force: true, to };

  switch (kind) {
    case 'placed': await sendOrderPlaced(order, opts); break;
    case 'paid': await sendOrderPaid(order, opts); break;
    case 'processing': await sendOrderProcessing(order, opts); break;
    case 'shipped': await sendOrderShipped(order, opts); break;
    case 'delivered': await sendOrderDelivered(order, opts); break;
    case 'cancelled': await sendOrderCancelled(order, opts); break;
    case 'refunded': await sendOrderRefunded(order, opts); break;
    case 'admin': await sendAdminNewOrder(order, opts); break;
    case 'placed-transfer':
      await sendOrderPlaced(transferenciaDeMuestra(order), opts);
      break;
    case 'admin-transfer':
      await sendAdminTransferPending(transferenciaDeMuestra(order), opts);
      break;
    case 'lowstock':
      await sendLowStockAlert(
        [
          { sku: 'VTX-26-NEG', productName: 'Knee Suit Vortex Pro', colorName: 'Negro / Aqua', size: '26', stock: 1 },
          { sku: 'VTX-28-NEG', productName: 'Knee Suit Vortex Pro', colorName: 'Negro / Aqua', size: '28', stock: 0 },
        ],
        opts,
      );
      break;
    case 'quote':
      await sendQuoteRequestAlert(
        {
          clubName: 'Club Natación Ejemplo',
          contactName: 'Camila Rojas',
          email: 'entrenador@ejemplo.cl',
          phone: '+56 9 1234 5678',
          athletes: 18,
          message: 'Necesitamos trajes para el equipo juvenil antes del nacional.',
        },
        opts,
      );
      break;
    case 'cart':
    case 'cart-2': {
      const b = await brand();
      await sendCartReminder({
        to,
        firstName: 'Camila',
        step: kind === 'cart' ? 1 : 2,
        lines: order.items.map((i) => ({ ...i, imageUrl: null, lowStock: i.size === '26' })),
        subtotal: order.subtotal,
        recoverUrl: `${b.siteUrl}/carrito`,
        unsubscribeUrl: `${b.siteUrl}/carrito/baja/prueba`,
        coupon: kind === 'cart-2' ? { code: 'VUELVE5', label: '5% de descuento' } : null,
      });
      break;
    }
    case 'reset': {
      const b = await brand();
      await sendPasswordReset(to, `${b.siteUrl}/cuenta/restablecer?token=prueba`);
      break;
    }
  }

  return { enviado: true };
}

/**
 * Correo libre con la identidad de la tienda: respuesta a una cotización,
 * aviso puntual a un cliente, lo que haga falta fuera de las plantillas.
 *
 * El contenido llega como texto plano —se respetan los saltos de línea— o
 * como HTML ya armado. Con `branded` en falso el HTML sale tal cual, sin
 * encabezado ni pie, para quien quiera controlar el diseño completo.
 */
export async function sendCustomMail(opts: {
  to: string;
  subject: string;
  content: string;
  format: 'text' | 'html';
  title?: string;
  eyebrow?: string;
  replyTo?: string;
  branded?: boolean;
}) {
  const inner =
    opts.format === 'html'
      ? opts.content
      : `<div style="white-space:pre-wrap;">${esc(opts.content)}</div>`;

  let html = inner;
  if (opts.branded !== false) {
    const b = await brand();
    html = layout({
      title: opts.subject,
      preheader: opts.format === 'text' ? opts.content.slice(0, 140) : opts.subject,
      brand: b,
      body: (opts.title ? heading(opts.eyebrow ?? b.storeName, ACCENT, esc(opts.title)) : '') + inner,
    });
  }

  return await sendMail({
    to: opts.to,
    subject: opts.subject,
    html,
    ...(opts.format === 'text' ? { text: opts.content } : {}),
    ...(opts.replyTo ? { replyTo: opts.replyTo } : {}),
  });
}

// ── Campañas ──────────────────────────────────────────────────

/** Contenido de una campaña ya armado: cada tienda lo pinta con su marca. */
export interface CampaignMailContent {
  subject: string;
  heading: string;
  paragraphs: string[];
  coupon: { code: string; label: string; terms: string[] } | null;
  ctaLabel: string;
  ctaUrl: string;
  unsubscribeUrl: string;
}

export function campaignText(c: CampaignMailContent): string {
  return (
    `${c.heading}\n\n${c.paragraphs.join('\n\n')}\n\n` +
    (c.coupon
      ? `${c.coupon.label} con el código ${c.coupon.code}.\n${c.coupon.terms.map((t) => `· ${t}`).join('\n')}\n\n`
      : '') +
    `${c.ctaLabel}: ${c.ctaUrl}\n\nNo quiero recibir más promociones: ${c.unsubscribeUrl}\n`
  );
}

/** Campaña de taupoc.cl, con la marca y el diseño oscuro de los demás correos. */
export async function renderCampaignCL(c: CampaignMailContent): Promise<{ html: string; text: string }> {
  const b = await brand();
  const couponBlock = c.coupon
    ? panel(
        'Tu cupón',
        `<span style="color:${CHALK};">${esc(c.coupon.label)}</span> con el código
         <strong style="color:${ACCENT};letter-spacing:.12em;font-size:18px;">${esc(c.coupon.code)}</strong>.
         Se aplica solo al entrar desde este correo.` +
          (c.coupon.terms.length
            ? `<div style="margin-top:8px;font-size:12px;color:${CHALK_FAINT};">${c.coupon.terms.map(esc).join(' · ')}</div>`
            : ''),
        ACCENT,
      )
    : '';
  const body =
    heading(b.storeName, ACCENT, esc(c.heading)) +
    c.paragraphs.map((p) => `<p style="margin:0 0 14px;">${esc(p)}</p>`).join('') +
    couponBlock +
    button(c.ctaUrl, c.ctaLabel);
  const footer = `Recibes este correo porque te suscribiste o compraste en
    <a href="${b.siteUrl}" style="color:#5A6470;">taupoc.cl</a>.
    <a href="${esc(c.unsubscribeUrl)}" style="color:#5A6470;">No quiero recibir más promociones</a>.`;
  return {
    html: layout({ title: c.subject, preheader: c.paragraphs[0] ?? c.heading, body, brand: b, footer }),
    text: campaignText(c),
  };
}
