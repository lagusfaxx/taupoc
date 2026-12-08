import 'server-only';
import { prisma } from './db';
import { DEFAULT_META_PIXEL_ID, resolveMetaPixelId } from './meta-pixel';

/**
 * Configuración editable desde el panel. Se guarda en la tabla Setting
 * como pares clave/valor JSON, para que el admin no dependa de variables
 * de entorno ni de un despliegue.
 */
export interface SiteSettings {
  // Identidad
  storeName: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  whatsapp: string;
  instagram: string;
  addressLine: string;
  // Logo subido desde el panel. Vacío usa la marca dibujada en SVG.
  logoUrl: string;
  // Alto del logo en el encabezado, en píxeles.
  logoHeight: number;
  // El archivo del logo ya trae el nombre escrito: no se repite al lado.
  logoHasName: boolean;
  // Imagen que se ve al compartir un enlace del sitio.
  shareImageUrl: string;
  /**
   * Logo de taupoc.lat. Vacío: se usa el de taupoc.cl pasado a negro, porque
   * esa tienda es clara y el logo de taupoc.cl es blanco.
   */
  intlLogoUrl: string;
  intlLogoHasName: boolean;

  // Comercial
  freeShippingOver: number | null;
  lowStockThreshold: number;
  installmentsMax: number;
  announcementBar: string;
  announcementActive: boolean;
  /**
   * Publica una ficha por color en vez de una por modelo.
   *
   * Con esto activo cada colorway tiene su página —`/producto/<modelo>-<color>`—
   * con su título, sus fotos, sus tallas y su stock, aparece como una tarjeta
   * propia en el catálogo y entra por separado al sitemap; la URL del modelo
   * redirige a la primera. En la base sigue siendo un solo `Product` con sus
   * colores, así que el inventario y los pedidos no se parten.
   */
  catalogSplitByColor: boolean;
  /**
   * Minutos que se aparta el stock de un pedido mientras el cliente paga con
   * Mercado Pago o PayPal. Si no paga en ese plazo, las tallas se liberan.
   */
  reservationMinutes: number;
  /** Horas que se aparta el stock de un pedido que espera una transferencia. */
  transferReservationHours: number;
  /**
   * Tallas a pedido: una talla agotada se ofrece con un botón de WhatsApp en
   * vez de mostrarse tachada. El equipo confirma a mano con fábrica.
   */
  backorderEnabled: boolean;
  /** Plazo que se le muestra al cliente, en días. */
  backorderDays: number;
  /**
   * Popup al entrar a la tienda con la mejor oferta por talla vigente. Sin
   * ninguna talla en oferta no aparece, aunque esté encendido.
   */
  dealPopupEnabled: boolean;

  // Medios de pago
  mercadoPagoEnabled: boolean;
  /** Porcentaje de descuento por pagar con Mercado Pago, de 0 a 100. */
  mercadoPagoDiscount: number;
  transferEnabled: boolean;
  /** Porcentaje de descuento por pagar con transferencia, de 0 a 100. */
  transferDiscount: number;
  /**
   * Datos de la cuenta para transferir: banco, tipo y número de cuenta, RUT,
   * titular y correo. Texto libre, se muestra tal cual al cliente.
   */
  transferInstructions: string;

  // Marketing / analítica
  gaMeasurementId: string;
  metaPixelId: string;
  gtmId: string;

  // Correos
  notifyOrderEmail: boolean;
  notifyAdminNewOrder: boolean;
  notifyLowStock: boolean;

  /**
   * Recordatorios de carrito abandonado a quien dejó su correo (checkout,
   * carrito, ruleta, newsletter o cuenta) y no terminó la compra.
   */
  cartRecoveryEnabled: boolean;
  /** Horas sin actividad antes del primer recordatorio. */
  cartRecoveryFirstHours: number;
  /** Horas sin actividad antes del segundo. 0 lo desactiva. */
  cartRecoverySecondHours: number;
  /** Cupón que se ofrece solo en el segundo recordatorio. Vacío: sin cupón. */
  cartRecoveryCoupon: string;

  // Temporada navideña
  /** Enciende la estética de Navidad: barra, portada, regalos y nieve. */
  christmasEnabled: boolean;
  /** Titular del banner navideño de la portada. */
  christmasHeadline: string;
  /** Bajada del banner. {cupon} y {descuento} se reemplazan al mostrarlo. */
  christmasSubtitle: string;
  /** Cupón que promociona la campaña. Vacío: el banner no muestra cupón. */
  christmasCoupon: string;
  /**
   * Último día (AAAA-MM-DD, hora de Chile) para comprar y recibir antes del
   * 24. La barra cuenta los días que faltan; pasado ese día lo deja de decir.
   */
  christmasShipBy: string;
  /** Nieve cayendo sobre la tienda. Se apaga sola con movimiento reducido. */
  christmasSnow: boolean;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  storeName: 'TAUPOC Chile',
  tagline: 'Distribuidor oficial en Chile',
  contactEmail: 'hola@taupoc.cl',
  contactPhone: '+56 9 0000 0000',
  whatsapp: '+56900000000',
  instagram: 'taupoc.chile',
  addressLine: 'Santiago, Chile',
  logoUrl: '',
  logoHeight: 28,
  logoHasName: false,
  shareImageUrl: '',
  intlLogoUrl: '',
  intlLogoHasName: false,

  freeShippingOver: 120000,
  lowStockThreshold: 1,
  installmentsMax: 12,
  // {envio_gratis} se reemplaza por el umbral vigente al renderizar.
  announcementBar: 'Despacho a todo Chile · Envío gratis sobre {envio_gratis}',
  announcementActive: true,
  catalogSplitByColor: true,
  reservationMinutes: 15,
  transferReservationHours: 24,
  backorderEnabled: true,
  backorderDays: 7,
  dealPopupEnabled: true,

  mercadoPagoEnabled: true,
  mercadoPagoDiscount: 0,
  transferEnabled: false,
  transferDiscount: 0,
  transferInstructions: '',

  gaMeasurementId: '',
  metaPixelId: DEFAULT_META_PIXEL_ID,
  gtmId: '',

  notifyOrderEmail: true,
  notifyAdminNewOrder: true,
  notifyLowStock: true,

  cartRecoveryEnabled: true,
  cartRecoveryFirstHours: 1,
  cartRecoverySecondHours: 24,
  cartRecoveryCoupon: '',

  christmasEnabled: false,
  christmasHeadline: 'Regala velocidad esta Navidad',
  christmasSubtitle: 'Trajes homologados World Aquatics para la competencia del próximo año.',
  christmasCoupon: '',
  christmasShipBy: '',
  christmasSnow: true,
};

const SETTINGS_KEY = 'site';

let cache: { data: SiteSettings; at: number } | null = null;
const TTL_MS = 15_000;

export async function getSettings(): Promise<SiteSettings> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;
  try {
    const row = await prisma.setting.findUnique({ where: { key: SETTINGS_KEY } });
    const stored = (row?.value ?? {}) as Partial<SiteSettings>;
    const data = { ...DEFAULT_SETTINGS, ...stored, metaPixelId: resolveMetaPixelId(stored.metaPixelId) };
    cache = { data, at: Date.now() };
    return data;
  } catch {
    // La base puede no estar lista durante el build; no es un error fatal.
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  const current = await getSettings();
  const next = {
    ...current,
    ...patch,
    metaPixelId: resolveMetaPixelId(patch.metaPixelId ?? current.metaPixelId),
  };
  await prisma.setting.upsert({
    where: { key: SETTINGS_KEY },
    create: { key: SETTINGS_KEY, value: next as object },
    update: { value: next as object },
  });
  cache = { data: next, at: Date.now() };
  return next;
}

export function invalidateSettings() {
  cache = null;
}
