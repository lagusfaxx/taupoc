'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { updateSettings } from '@/actions/admin/settings';
import type { AdminState } from '@/actions/admin/products';
import type { SiteSettings } from '@/lib/settings';
import { formatNumber } from '@/lib/money';
import { DEFAULT_META_PIXEL_ID } from '@/lib/meta-pixel';
import { cn } from '@/lib/utils';
import { Card } from './Card';
import { AdminTabs } from './AdminTabs';
import { Checkbox, Input, Textarea } from '@/components/ui/Field';
import { MediaField } from './MediaField';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-11 accent-bg px-8 font-display text-[11px] font-bold uppercase tracking-widest transition hover:brightness-110 disabled:opacity-50"
    >
      {pending ? 'Guardando…' : 'Guardar configuración'}
    </button>
  );
}

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, action] = useActionState<AdminState | null, FormData>(updateSettings, null);

  return (
    <form action={action}>
      {state ? (
        <p
          role="status"
          className={cn(
            'mb-5 border px-3.5 py-2.5 text-[13.5px]',
            state.ok
              ? 'border-signal-ok/40 bg-signal-ok/10 text-signal-ok'
              : 'border-signal-bad/40 bg-signal-bad/10 text-signal-bad',
          )}
        >
          {state.message}
        </p>
      ) : null}

      <AdminTabs
        keepMounted
        tabs={[
          {
            id: 'tienda',
            label: 'Tienda',
            content: (
              <div className="grid gap-5 xl:grid-cols-2">
                <Card title="Identidad">
                  <div className="space-y-4">
                    <MediaField
                      name="logoUrl"
                      label="Logo"
                      hint="PNG o SVG con fondo transparente"
                      defaultValue={settings.logoUrl}
                    />
                    <MediaField
                      name="shareImageUrl"
                      label="Imagen al compartir"
                      hint="1200 × 630 px"
                      defaultValue={settings.shareImageUrl}
                    />
                    <Checkbox
                      name="logoHasName"
                      label="El archivo del logo ya trae el nombre escrito"
                      defaultChecked={settings.logoHasName}
                    />
                    <Input
                      label="Alto del logo"
                      name="logoHeight"
                      type="number"
                      min={16}
                      max={80}
                      help="En píxeles, dentro del encabezado."
                      defaultValue={settings.logoHeight}
                    />
                    <Input label="Nombre de la tienda" name="storeName" required defaultValue={settings.storeName} />
                    <Input label="Bajada" name="tagline" defaultValue={settings.tagline} />
                    <Input label="Correo de contacto" name="contactEmail" type="email" required defaultValue={settings.contactEmail} />
                    <Input label="Teléfono" name="contactPhone" defaultValue={settings.contactPhone} />
                    <Input
                      label="WhatsApp"
                      name="whatsapp"
                      defaultValue={settings.whatsapp}
                      placeholder="+56955555555"
                      help="Con código de país, sin espacios."
                    />
                    <Input label="Instagram" name="instagram" defaultValue={settings.instagram} placeholder="taupoc.chile" />
                    <Input label="Dirección" name="addressLine" defaultValue={settings.addressLine} />
                  </div>
                </Card>

                <Card title="Comercial">
                  <div className="space-y-4">
                    <Input
                      label="Envío gratis sobre"
                      name="freeShippingOver"
                      defaultValue={settings.freeShippingOver ? formatNumber(settings.freeShippingOver) : ''}
                      placeholder="150.000"
                      help="Déjalo vacío para desactivar el envío gratis general."
                    />
                    <Input
                      label="Umbral de stock bajo"
                      name="lowStockThreshold"
                      type="number"
                      defaultValue={String(settings.lowStockThreshold)}
                      help="Cuando un SKU baja de esta cantidad aparece en las alertas."
                    />
                    <Input
                      label="Cuotas máximas"
                      name="installmentsMax"
                      type="number"
                      defaultValue={String(settings.installmentsMax)}
                      help="Se muestra en la ficha y se envía a Mercado Pago."
                    />
                    <Input
                      label="Reserva de stock al pagar (minutos)"
                      name="reservationMinutes"
                      type="number"
                      defaultValue={String(settings.reservationMinutes)}
                      help="Las tallas de un pedido se apartan mientras el cliente paga con Mercado Pago o PayPal. Si no paga en este plazo, vuelven a estar disponibles. Entre 5 y 120."
                    />
                    <Input
                      label="Reserva de stock por transferencia (horas)"
                      name="transferReservationHours"
                      type="number"
                      defaultValue={String(settings.transferReservationHours)}
                      help="Cuánto se apartan las tallas de un pedido que espera la transferencia. Confirmarla después igual descuenta el stock. Entre 1 y 168."
                    />
                    <Checkbox
                      name="backorderEnabled"
                      defaultChecked={settings.backorderEnabled}
                      label="Tallas agotadas: botón para pedirlas por WhatsApp"
                      help="Una talla sin stock no se muestra tachada: el cliente toca un botón y te escribe por WhatsApp con el producto, el color y la talla. Tú revisas con fábrica y cobras. Para no ofrecer una talla, apágala en el producto."
                    />
                    <Input
                      label="Plazo que se le dice al cliente (días)"
                      name="backorderDays"
                      type="number"
                      defaultValue={String(settings.backorderDays)}
                      help="Lo que tarda en llegar de fábrica. Entre 1 y 60."
                    />
                    <Input
                      label="Plazo de las tallas a pedido (días)"
                      name="backorderDays"
                      type="number"
                      defaultValue={String(settings.backorderDays)}
                      help="Lo que tarda en llegar de fábrica. Se le muestra al cliente antes de comprar. Entre 1 y 60."
                    />
                    <Textarea
                      label="Barra de anuncio"
                      name="announcementBar"
                      rows={2}
                      defaultValue={settings.announcementBar}
                      help="La franja de texto sobre el menú."
                    />
                    <Checkbox
                      name="announcementActive"
                      defaultChecked={settings.announcementActive}
                      label="Mostrar la barra de anuncio"
                    />
                    <Checkbox
                      name="dealPopupEnabled"
                      defaultChecked={settings.dealPopupEnabled}
                      label="Popup con la oferta por talla al entrar a la tienda"
                      help="Muestra en grande la mejor talla en oferta con stock (Productos → Ofertas por talla). Sale una vez por día por visitante. Sin ofertas vigentes no aparece."
                    />
                    <Checkbox
                      name="catalogSplitByColor"
                      defaultChecked={settings.catalogSplitByColor}
                      label="Publicar una ficha por color"
                      help="Cada color tiene su propia página, su propia tarjeta en el catálogo y su lugar en el sitemap. La dirección del modelo lleva al primer color. El inventario no se divide: se sigue administrando desde el mismo producto."
                    />
                  </div>
                </Card>
              </div>
            ),
          },
          {
            id: 'pagos',
            label: 'Pagos',
            content: (
              <div className="grid gap-5 xl:grid-cols-2">
                <Card
                  title="Mercado Pago"
                  description="Crédito, débito y cuotas. El pago se confirma solo, por el webhook."
                >
                  <div className="space-y-4">
                    <Checkbox
                      name="mercadoPagoEnabled"
                      defaultChecked={settings.mercadoPagoEnabled}
                      label="Ofrecer Mercado Pago en el checkout"
                    />
                    <Input
                      label="Descuento por pagar con Mercado Pago"
                      hint="%"
                      name="mercadoPagoDiscount"
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={String(settings.mercadoPagoDiscount)}
                      help="Sobre los productos, después del cupón. El despacho no se descuenta. 0 para no aplicar."
                    />
                  </div>
                </Card>

                <Card
                  title="Transferencia bancaria"
                  description="El pedido queda pendiente hasta que confirmas el abono desde el detalle del pedido."
                >
                  <div className="space-y-4">
                    <Checkbox
                      name="transferEnabled"
                      defaultChecked={settings.transferEnabled}
                      label="Ofrecer transferencia en el checkout"
                    />
                    <Input
                      label="Descuento por pagar con transferencia"
                      hint="%"
                      name="transferDiscount"
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={String(settings.transferDiscount)}
                      help="Sobre los productos, después del cupón. El despacho no se descuenta. 0 para no aplicar."
                    />
                    <Textarea
                      label="Datos para transferir"
                      name="transferInstructions"
                      rows={6}
                      defaultValue={settings.transferInstructions}
                      placeholder={'Banco Estado · Cuenta corriente\nN° 123456789\nRUT 76.123.456-7\nTAUPOC Chile SpA\npagos@taupoc.cl'}
                      help="Se muestran al cliente al terminar la compra y en el correo del pedido, junto al monto y el número de pedido."
                    />
                  </div>
                </Card>
              </div>
            ),
          },
          {
            id: 'analitica',
            label: 'Analítica',
            content: (
              <Card
                title="Google Analytics y Meta Pixel"
                description="Los campos de Google vacíos no cargan scripts. Meta usa el píxel de la tienda por defecto."
              >
                <div className="grid gap-4 lg:grid-cols-3">
                  <Input
                    label="Google Analytics 4"
                    name="gaMeasurementId"
                    defaultValue={settings.gaMeasurementId}
                    placeholder="G-XXXXXXXXXX"
                    help="ID de medición de GA4."
                  />
                  <Input
                    label="Google Tag Manager"
                    name="gtmId"
                    defaultValue={settings.gtmId}
                    placeholder="GTM-XXXXXXX"
                  />
                  <Input
                    label="Meta Pixel"
                    name="metaPixelId"
                    defaultValue={settings.metaPixelId}
                    placeholder={DEFAULT_META_PIXEL_ID}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    help={`Píxel predeterminado: ${DEFAULT_META_PIXEL_ID}. Puedes reemplazarlo con otro ID numérico; vacío usa el predeterminado.`}
                  />
                </div>
                <p className="mt-4 text-[12.5px] leading-relaxed text-chalk-faint">
                  Meta Pixel registra visitas, vistas de producto, búsquedas, productos agregados al carrito,
                  inicios de compra y compras con pago confirmado, con montos en CLP.
                  Comprueba la recepción en Administrador de eventos de Meta → Probar eventos.
                  Recuerda declarar el uso de cookies en la política de privacidad.
                </p>
              </Card>
            ),
          },
          {
            id: 'correos',
            label: 'Correos',
            content: (
              <Card
                title="Notificaciones por correo"
                description="El proveedor de envío se configura por variables de entorno."
              >
                <div className="space-y-4">
                  <Checkbox
                    name="notifyOrderEmail"
                    defaultChecked={settings.notifyOrderEmail}
                    label="Enviar al cliente los correos de pedido recibido, pago confirmado y despacho"
                  />
                  <Checkbox
                    name="notifyAdminNewOrder"
                    defaultChecked={settings.notifyAdminNewOrder}
                    label="Avisarnos por correo cada vez que se acredita un pago"
                  />
                  <Checkbox
                    name="notifyLowStock"
                    defaultChecked={settings.notifyLowStock}
                    label="Avisarnos cuando haya SKU bajo el umbral de stock (máximo una vez cada 12 horas)"
                  />
                </div>
                <p className="mt-5 border-l-2 accent-border bg-ink-800 px-4 py-3 text-[12.5px] leading-relaxed text-chalk-dim">
                  Las alertas internas llegan a la dirección definida en{' '}
                  <code className="font-mono">ADMIN_ALERT_EMAIL</code>. Sin proveedor configurado los
                  correos se registran en el log y la tienda sigue funcionando.
                </p>
              </Card>
            ),
          },
          {
            id: 'carritos',
            label: 'Carritos abandonados',
            content: (
              <Card
                title="Recuperar carritos abandonados"
                description="Se le escribe a quien dejó su correo (checkout, carrito, ruleta, newsletter o cuenta) y no terminó la compra."
              >
                <div className="space-y-4">
                  <Checkbox
                    name="cartRecoveryEnabled"
                    defaultChecked={settings.cartRecoveryEnabled}
                    label="Enviar recordatorios de carrito abandonado"
                    help="El correo trae los productos con su foto y un botón que abre el mismo carrito en cualquier dispositivo. Se deja de enviar si la persona compra, vacía el carrito o se da de baja."
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Primer recordatorio (horas sin actividad)"
                      name="cartRecoveryFirstHours"
                      type="number"
                      min={1}
                      max={72}
                      defaultValue={String(settings.cartRecoveryFirstHours)}
                      help="Entre 1 y 72. Una hora funciona bien: todavía se acuerda de lo que eligió."
                    />
                    <Input
                      label="Segundo recordatorio (horas sin actividad)"
                      name="cartRecoverySecondHours"
                      type="number"
                      min={0}
                      max={168}
                      defaultValue={String(settings.cartRecoverySecondHours)}
                      help="0 lo desactiva. Debe ser mayor que el primero."
                    />
                  </div>
                  <Input
                    label="Cupón del segundo recordatorio"
                    hint="opcional"
                    name="cartRecoveryCoupon"
                    defaultValue={settings.cartRecoveryCoupon}
                    placeholder="VUELVE5"
                    help="Código de un cupón ya creado en Cupones. Solo va en el segundo correo, para no enseñar a esperar el descuento."
                  />
                </div>
                <p className="mt-5 border-l-2 accent-border bg-ink-800 px-4 py-3 text-[12.5px] leading-relaxed text-chalk-dim">
                  Solo carritos de taupoc.cl con menos de 7 días. Los recordatorios salen con la tarea
                  programada de reservas (<code className="font-mono">/api/cron/reservas</code>) y también
                  con el tráfico normal de la tienda, como mucho cada 5 minutos.
                </p>
              </Card>
            ),
          },
          {
            id: 'navidad',
            label: 'Navidad',
            content: (
              <Card
                title="Temporada navideña"
                description="Barra de campaña con cupón y cuenta regresiva, portada navideña con guía de regalos y nieve sobre la tienda. Al apagarla, todo vuelve a como estaba."
              >
                <div className="space-y-4">
                  <Checkbox
                    name="christmasEnabled"
                    defaultChecked={settings.christmasEnabled}
                    label="Encender la estética de Navidad en taupoc.cl"
                    help="Mientras esté encendida, la barra de campaña reemplaza a la barra de anuncio y la portada navideña va sobre los bloques del inicio."
                  />
                  <Input
                    label="Titular del banner"
                    name="christmasHeadline"
                    maxLength={80}
                    defaultValue={settings.christmasHeadline}
                  />
                  <Textarea
                    label="Bajada del banner"
                    name="christmasSubtitle"
                    rows={2}
                    maxLength={220}
                    defaultValue={settings.christmasSubtitle}
                    help="Puedes usar {cupon} y {descuento}: se reemplazan por el código y el descuento del cupón."
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Cupón de la campaña"
                      hint="opcional"
                      name="christmasCoupon"
                      defaultValue={settings.christmasCoupon}
                      placeholder="NAVIDAD15"
                      help="Código de un cupón ya creado en Cupones. Solo se muestra mientras esté activo y vigente."
                    />
                    <Input
                      label="Último día para recibir antes del 24"
                      hint="opcional"
                      name="christmasShipBy"
                      type="date"
                      defaultValue={settings.christmasShipBy}
                      help="La barra cuenta los días que faltan. Pasada la fecha deja de decirlo."
                    />
                  </div>
                  <Checkbox
                    name="christmasSnow"
                    defaultChecked={settings.christmasSnow}
                    label="Nieve cayendo sobre la tienda"
                    help="Liviana y sin bloquear clics. No sale en carrito, checkout ni cuenta, ni a quien tiene activado reducir movimiento."
                  />
                </div>
              </Card>
            ),
          },
        ]}
      />

      <div className="sticky bottom-4 mt-5 flex items-center gap-4 border border-line bg-ink-900 p-4">
        <Submit />
        <p className="text-[12.5px] text-chalk-faint">
          Los cambios se aplican de inmediato en toda la tienda.
        </p>
      </div>
    </form>
  );
}
