'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { addToCart, type CartActionState } from '@/actions/cart';
import { registerSizeInterest, type InterestState } from '@/actions/size-interest';
import { formatCLP, installment } from '@/lib/money';
import { cn, readableOn } from '@/lib/utils';
import { colorLabel } from '@/lib/colors';
import { backorderLead } from '@/lib/backorder';
import { Price } from '@/components/ui/Price';
import { RatingSummary } from '@/components/ui/Stars';
import { SaleBadge, SaleCountdown } from './SaleBadge';
import { announceCart, flyToCart } from './CartLink';
import { ProductGallery, type GalleryImage } from './ProductGallery';
import { MetaEvent, useMetaPixel } from './MetaPixel';
import { useStorePrefs } from './StorePrefs';
import { SizeChart, type SizeChartRowData } from './SizeChart';
import { IconBell, IconCheck, IconExternal, IconShield, IconTruck, IconWhatsapp } from '@/components/ui/Icons';

export interface ViewVariant {
  id: string;
  size: string;
  sku: string;
  available: number;
  /** Lo que se cobra hoy, con la oferta de la talla si tiene. */
  price: number;
  /** Precio sin la oferta. Igual a `price` si la talla no está en oferta. */
  regularPrice: number;
  /** Descuento vigente de la talla, o null. */
  salePercent: number | null;
  /** Fin de la oferta (ISO), o null si no tiene término. */
  saleEndsAt: string | null;
  /** Quedan pocas: el stock bajó del umbral de urgencia de la talla. */
  scarce: boolean;
  /** Agotada: se ofrece a pedido por WhatsApp; el equipo confirma a mano antes de cobrar. */
  whatsappOrder?: boolean;
}

export interface ViewColor {
  id: string;
  name: string;
  code: string | null;
  slug: string;
  hex: string;
  accentHex: string;
  stripCode: string | null;
  stripHex: string | null;
  images: GalleryImage[];
  variants: ViewVariant[];
}

export interface ProductViewData {
  id: string;
  slug: string;
  name: string;
  modelCode: string;
  subtitle: string | null;
  lineName: string | null;
  lineSlug: string | null;
  /** Sello de gama, solo en la línea superior. Ej. "Serie Élite". */
  lineTierLabel: string | null;
  /** Si la página trae el comparador entre líneas más abajo. */
  comparable: boolean;
  genderLabel: string;
  gender: 'MALE' | 'FEMALE' | 'UNISEX';
  basePrice: number;
  approvalCode: string | null;
  approvalBody: string;
  approvalYear: number | null;
  approvalVerifyUrl: string | null;
  comingSoon: boolean;
  /** Un accesorio no lleva homologación, tabla de tallas ni notas de calce. */
  esAccesorio: boolean;
  fitNotes: string | null;
  fitOffset: number;
  colors: ViewColor[];
  /**
   * Cada color tiene ficha propia: el selector navega a `/producto/<modelo>-<color>`
   * en vez de cambiar el color dentro de esta página.
   */
  colorPages?: boolean;
  sizeChart: SizeChartRowData[];
  fallbackImages: GalleryImage[];
  /** Días que tarda una talla a pedido; `null` si la tienda no vende a pedido. */
  backorderDays: number | null;
  /** Número al que se piden las tallas a pedido; vacío si no aplica. */
  whatsappPhone: string;
  installmentsMax: number;
  freeShippingOver: number | null;
  rating: { average: number; count: number };
}

function AddButton({
  disabled,
  comingSoon,
  pending,
}: {
  disabled: boolean;
  comingSoon: boolean;
  pending: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={disabled || pending || comingSoon}
      className={cn(
        'h-14 w-full accent-bg font-display text-[13px] font-bold uppercase tracking-widest',
        'transition-all duration-200 ease-tech clip-notch-sm',
        'hover:brightness-110 active:brightness-95',
        'disabled:cursor-not-allowed disabled:bg-ink-600 disabled:text-chalk-faint',
      )}
    >
      {comingSoon
        ? 'Próximamente'
        : pending
          ? 'Agregando…'
          : disabled
            ? 'Selecciona una talla'
            : 'Agregar al carrito'}
    </button>
  );
}

/**
 * Fila de colores con el nombre del colorway y su vivo.
 *
 * Se monta dos veces —una por punto de quiebre— porque en el teléfono tiene
 * que quedar junto a la galería y en el escritorio junto a la talla, y son
 * columnas distintas de la grilla. Solo una está visible a la vez.
 */
function ColorPicker({
  colors,
  activeId,
  onPick,
  hrefFor,
  className,
}: {
  colors: ViewColor[];
  activeId: string | undefined;
  onPick: (id: string) => void;
  /** Con fichas por color cada muestra es un enlace a la ficha de ese color. */
  hrefFor?: (color: ViewColor) => string;
  className?: string;
}) {
  if (colors.length <= 1) return null;
  const color = colors.find((c) => c.id === activeId) ?? colors[0];

  return (
    <fieldset className={className}>
      <legend className="mb-3 flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-display text-[11px] font-semibold uppercase tracking-widest text-chalk-dim">
          Color
        </span>
        <span className="text-[13px] text-chalk">
          {color?.name}
          {color?.code ? (
            <span className="ml-1.5 font-mono text-[12px] text-chalk-faint">{color.code}</span>
          ) : null}
          {color?.stripCode ? (
            <span className="ml-2 text-chalk-faint">
              · Vivo{' '}
              {color.stripHex ? (
                <span
                  className="mr-1 inline-block h-2.5 w-2.5 translate-y-[1px] border border-line-bright"
                  style={{ background: color.stripHex }}
                  aria-hidden
                />
              ) : null}
              <span className="font-mono text-[12px]">{color.stripCode}</span>
            </span>
          ) : null}
        </span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => {
          const stock = c.variants.reduce((s, v) => s + v.available, 0);
          const selected = c.id === color?.id;
          const etiqueta = `Color ${colorLabel(c)}${stock === 0 ? ' (agotado)' : ''}`;
          const titulo = `${colorLabel(c)}${c.stripCode ? ` · vivo ${c.stripCode}` : ''}`;
          const clase = cn(
            'relative block h-10 w-10 border-2 transition-all duration-150',
            selected ? 'border-chalk' : 'border-line hover:border-chalk-faint',
          );
          const tachado =
            stock === 0 ? (
              <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                {/* Sin bajar la opacidad: atenuar el swatch falsearía el
                    colorway, y el código del fabricante es parte de la ficha. */}
                <span className="h-px w-[135%] rotate-45 bg-ink shadow-[0_0_0_1px_rgba(244,246,248,0.65)]" />
              </span>
            ) : null;

          if (hrefFor) {
            return (
              <Link
                key={c.id}
                href={hrefFor(c)}
                aria-current={selected ? 'page' : undefined}
                aria-label={etiqueta}
                title={titulo}
                className={clase}
                style={{ background: c.hex }}
              >
                {tachado}
              </Link>
            );
          }

          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onPick(c.id)}
              aria-pressed={selected}
              aria-label={etiqueta}
              title={titulo}
              className={clase}
              style={{ background: c.hex }}
            >
              {tachado}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Pregunta sobre una talla agotada o apagada. Un clic en "Sí" ya cuenta como
 * demanda; el correo es opcional, para avisar cuando vuelva.
 */
function SizeInterestPanel({
  variant,
  onClose,
  whatsapp,
}: {
  variant: ViewVariant | null;
  onClose: () => void;
  /** Talla a pedido: el enlace de WhatsApp con el mensaje escrito y el plazo. */
  whatsapp?: { href: string; lead: string; onAsk: () => void } | null;
}) {
  const [porCorreo, setPorCorreo] = useState(false);
  const [estado, setEstado] = useState<InterestState | null>(null);
  // pregunta → (correo, si no hay sesión) → listo
  const [paso, setPaso] = useState<'pregunta' | 'correo' | 'listo'>('pregunta');
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (!variant) return null;

  async function enviar(correo?: string) {
    if (!variant || enviando) return;
    setEnviando(true);
    try {
      const r = await registerSizeInterest(variant.id, correo);
      if (r.needEmail) {
        // Con sesión iniciada no se pide nada; sin ella el correo es obligatorio.
        setPaso('correo');
        setEstado(null);
        return;
      }
      setEstado(r);
      if (r.ok) setPaso('listo');
    } catch {
      setEstado({ ok: false, message: 'No se pudo registrar. Inténtalo de nuevo.' });
    } finally {
      setEnviando(false);
    }
  }

  // A pedido: la venta se cierra por WhatsApp, donde el equipo confirma con
  // fábrica antes de cobrar. El aviso por correo queda como segunda opción.
  if (whatsapp && !porCorreo) {
    return (
      <div className="mt-3 border border-line bg-ink-800 p-4 animate-rise-in">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold leading-snug text-chalk">
              Talla {variant.size} a pedido
            </p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-chalk-dim">
              No está en bodega, pero la traemos de fábrica en {whatsapp.lead}. Escríbenos y te confirmamos
              la disponibilidad antes de que pagues.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-m-2 flex h-10 w-10 shrink-0 items-center justify-center text-[15px] text-chalk-faint hover:text-chalk"
          >
            ✕
          </button>
        </div>

        <a
          href={whatsapp.href}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            whatsapp.onAsk();
            // Queda en la demanda de tallas del panel aunque no deje correo.
            void registerSizeInterest(variant.id).catch(() => null);
          }}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2.5 rounded-[4px] bg-[#25D366] font-display text-[12.5px] font-bold uppercase tracking-widest text-[#07090B] transition hover:brightness-110"
        >
          <IconWhatsapp className="h-5 w-5" />
          Pedir talla {variant.size} por WhatsApp
        </a>

        <button
          type="button"
          onClick={() => setPorCorreo(true)}
          className="mt-3 text-[12.5px] text-chalk-faint underline underline-offset-4 hover:text-chalk"
        >
          Prefiero que me avisen por correo cuando vuelva
        </button>
      </div>
    );
  }

  return (
    <div className="mt-3 border border-line bg-ink-800 p-4 animate-rise-in">
      <div className="flex items-start justify-between gap-3">
        <p className="pt-0.5 text-[14px] leading-snug text-chalk">
          {paso === 'correo' ? (
            <>Déjanos tu correo y te avisamos cuando vuelva la talla <strong>{variant.size}</strong>.</>
          ) : (
            <>La talla <strong>{variant.size}</strong> está agotada. ¿Te interesa esta talla?</>
          )}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="-m-2 flex h-10 w-10 shrink-0 items-center justify-center text-[15px] text-chalk-faint hover:text-chalk"
        >
          ✕
        </button>
      </div>

      {paso === 'pregunta' ? (
        <div className="mt-3 grid grid-cols-[1fr_auto] gap-2 sm:flex">
          <button
            type="button"
            onClick={() => enviar()}
            disabled={enviando}
            className="h-11 accent-bg px-5 font-display text-[12px] font-bold uppercase tracking-widest clip-notch-sm disabled:opacity-60"
          >
            {enviando ? 'Enviando…' : 'Sí, me interesa'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-11 border border-line px-5 font-display text-[12px] font-bold uppercase tracking-widest text-chalk-dim"
          >
            No
          </button>
        </div>
      ) : paso === 'correo' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            enviar(email);
          }}
          className="mt-3 flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@correo.cl"
            aria-label="Correo para avisarte de la reposición"
            autoComplete="email"
            inputMode="email"
            // 16px en el teléfono: con menos, iOS hace zoom al enfocar.
            className="h-11 min-w-0 flex-1 border border-line bg-ink-900 px-3 text-[16px] text-chalk sm:text-[13.5px] placeholder:text-chalk-faint"
          />
          <button
            type="submit"
            disabled={enviando || !email.trim()}
            className="h-11 shrink-0 accent-bg px-5 font-display text-[12px] font-bold uppercase tracking-widest clip-notch-sm disabled:opacity-50"
          >
            {enviando ? 'Enviando…' : 'Avísame'}
          </button>
        </form>
      ) : null}

      {estado ? (
        <p
          role="status"
          className={cn('mt-2.5 text-[13px]', estado.ok ? 'text-signal-ok' : 'text-signal-bad')}
        >
          {estado.message}
        </p>
      ) : null}
    </div>
  );
}

export function ProductView({
  product,
  initialColorSlug,
  initialSizes,
}: {
  product: ProductViewData;
  /** Color con el que abre la ficha, cuando el enlace ya trae uno elegido. */
  initialColorSlug?: string | null;
  /** Tallas filtradas en el catálogo, en orden de preferencia. */
  initialSizes?: string[];
}) {
  const router = useRouter();
  const track = useMetaPixel();
  const inicial =
    product.colors.find((c) => c.slug === initialColorSlug) ?? product.colors[0] ?? null;
  const [colorId, setColorId] = useState(inicial?.id ?? '');
  // Un accesorio de talla única no obliga a elegir nada: se preselecciona
  // para que el botón de compra quede activo de entrada.
  const unicaVariante =
    product.esAccesorio && inicial?.variants.length === 1 ? (inicial.variants[0] ?? null) : null;
  // Si se llega desde el catálogo filtrado por talla, esa talla queda elegida.
  const tallaFiltrada =
    (initialSizes ?? [])
      .map((size) => inicial?.variants.find((v) => v.size === size && v.available > 0))
      .find(Boolean) ?? null;
  const [variantId, setVariantId] = useState<string | null>(
    unicaVariante?.id ?? tallaFiltrada?.id ?? null,
  );
  const tallaElegida = product.colors.flatMap((c) => c.variants).find((v) => v.id === variantId)?.size;
  const hrefDeColor = product.colorPages
    ? (c: ViewColor) =>
        `/producto/${product.slug}-${c.slug}${tallaElegida ? `?talla=${encodeURIComponent(tallaElegida)}` : ''}`
    : undefined;
  const [state, setState] = useState<CartActionState | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Talla agotada sobre la que se preguntó "¿Te interesa esta talla?".
  const [interesId, setInteresId] = useState<string | null>(null);
  // Se pidió aviso con el color agotado: la pista de las tallas se destaca.
  const [resaltarAviso, setResaltarAviso] = useState(false);

  /**
   * La acción se llama a mano en vez de pasarla como `action` del formulario.
   *
   * Con `useActionState` el botón se quedaba en "Agregando…" y el mensaje no
   * aparecía nunca, aunque el producto sí entrara al carrito: la respuesta de
   * la acción arrastra el árbol revalidado del servidor y, hasta que ese
   * árbol termina de aplicarse, la transición sigue pendiente. Llamándola
   * así, la respuesta se usa apenas llega y el refresco del servidor va por
   * su cuenta.
   */
  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (enviando) return;

    const datos = new FormData(event.currentTarget);

    // La medida se toma antes de esperar al servidor: mientras la acción
    // viaja, el visitante puede desplazarse y el vuelo saldría de otro lugar.
    // Hay una galería para el teléfono y otra para escritorio: vuela la visible.
    const fuente =
      [...document.querySelectorAll<HTMLElement>('[data-fly-source]')].find((el) => el.offsetParent !== null) ?? null;
    const caja = fuente?.getBoundingClientRect();
    const origen = caja
      ? { x: caja.x, y: caja.y, width: caja.width, height: caja.height }
      : undefined;
    const imagen = fuente?.querySelector('img')?.currentSrc ?? images[0]?.url ?? null;

    setEnviando(true);
    try {
      const resultado = await addToCart(null, datos);
      setState(resultado);
      if (resultado.ok) {
        if (resultado.analytics) track('AddToCart', resultado.analytics);
        if (origen) flyToCart({ origin: origen, imageUrl: imagen });
        if (typeof resultado.count === 'number') {
          announceCart(resultado.count, { origin: origen, imageUrl: imagen });
        }
      }
      if (resultado.ok) router.refresh();
    } catch {
      setState({ ok: false, message: 'No se pudo agregar. Inténtalo de nuevo.' });
    } finally {
      setEnviando(false);
    }
  }
  const liveRef = useRef<HTMLParagraphElement>(null);
  const compraRef = useRef<HTMLDivElement>(null);
  const [barraVisible, setBarraVisible] = useState(false);

  const color = useMemo(
    () => product.colors.find((c) => c.id === colorId) ?? product.colors[0],
    [colorId, product.colors],
  );

  const variant = useMemo(
    () => color?.variants.find((v) => v.id === variantId) ?? null,
    [color, variantId],
  );

  const accent = color?.accentHex ?? '#00E0B8';
  const images = color?.images.length ? color.images : product.fallbackImages;
  // Rebaja pareja: todas las tallas del color con el mismo descuento (como
  // una rebaja de temporada). Entonces es el precio del modelo, no una oferta
  // de tallas sueltas, y se muestra rebajado desde antes de elegir talla.
  const variantes = color?.variants ?? [];
  const pareja =
    variantes.length > 0 &&
    variantes[0].salePercent != null &&
    variantes.every((v) => v.salePercent === variantes[0].salePercent);
  const muestra =
    !variant && pareja ? [...variantes].sort((a, b) => a.price - b.price)[0] : null;
  const ofertaVista = variant ?? muestra;
  const price = ofertaVista?.price ?? product.basePrice;
  const regularPrice = ofertaVista?.regularPrice ?? product.basePrice;
  const enOferta = ofertaVista?.salePercent != null && price < regularPrice;
  // Tallas en oferta del color a la vista con stock: si no se eligió talla, la
  // ficha las anuncia para llevar al cliente directo a ellas.
  const tallasEnOferta = pareja ? [] : variantes.filter((v) => v.salePercent != null && v.available > 0);
  const { transferDiscount } = useStorePrefs();
  const transferPrice = transferDiscount > 0 ? Math.round(price * (1 - transferDiscount / 100)) : null;

  const colorStock = color?.variants.reduce((s, v) => s + v.available, 0) ?? 0;
  // Hay tallas que se piden por WhatsApp en este color.
  const telefono = product.whatsappPhone.replace(/\D/g, '');
  const colorWsp = Boolean(telefono && color?.variants.some((v) => v.whatsappOrder));
  // Sin stock y sin tallas a pedido: lo único que queda es pedir el aviso.
  const sinNada = colorStock === 0 && !colorWsp;
  function enlaceWsp(v: ViewVariant) {
    const texto =
      `Hola, quiero pedir a fábrica el ${product.name}` +
      `${color ? ` en ${colorLabel(color)}` : ''}, talla ${v.size} (SKU ${v.sku}). ` +
      '¿Me confirman si está disponible?';
    return `https://wa.me/${telefono}?text=${encodeURIComponent(texto)}`;
  }
  const lead = product.backorderDays ? backorderLead(product.backorderDays) : '';

  // Al cambiar de color se conserva la talla si sigue existiendo con stock.
  useEffect(() => {
    setInteresId(null);
    setResaltarAviso(false);
    if (!color) return;
    const current = color.variants.find((v) => v.id === variantId);
    if (current) return;
    const previousSize = product.colors
      .flatMap((c) => c.variants)
      .find((v) => v.id === variantId)?.size;
    const match = previousSize
      ? color.variants.find((v) => v.size === previousSize && v.available > 0)
      : null;
    setVariantId(match?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colorId]);

  // En el teléfono la foto ocupa casi toda la primera pantalla, así que el
  // botón de compra queda lejos. Mientras no se vea, una barra fija lo
  // reemplaza abajo.
  useEffect(() => {
    const objetivo = compraRef.current;
    if (!objetivo || typeof IntersectionObserver === 'undefined') return;
    const observador = new IntersectionObserver(
      ([entrada]) => setBarraVisible(!entrada.isIntersecting),
      { threshold: 0 },
    );
    observador.observe(objetivo);
    return () => observador.disconnect();
  }, []);

  function selectSize(size: string) {
    const match = color?.variants.find((v) => v.size === size);
    if (match && match.available > 0) setVariantId(match.id);
  }

  return (
    <div
      className="grid gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-0 xl:gap-x-20"
      style={{ ['--accent' as string]: accent, ['--accent-contrast' as string]: readableOn(accent) }}
    >
      <MetaEvent event="ViewContent" eventKey={`${product.id}:${initialColorSlug ?? ''}`} data={{
        content_ids: [product.id],
        content_name: product.name,
        content_type: 'product',
        value: inicial?.variants[0]?.price ?? product.basePrice,
        currency: 'CLP',
      }} />
      <div className="order-1 lg:sticky lg:top-24 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
        <ProductGallery images={images} colorName={color?.name ?? ''} productName={product.name} />
      </div>

      {/* Nombre y precio. En el teléfono van pegados bajo la foto, que tiene
          el alto limitado para que se alcancen a ver sin bajar. */}
      <div className="order-2 lg:col-start-2 lg:row-start-1">
        {/* Encabezado */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {product.lineName ? (
            <span className="eyebrow-accent">{product.lineName}</span>
          ) : null}
          {product.lineTierLabel ? (
            <span className="accent-border accent-text border px-2 py-1 font-display text-[9.5px] font-semibold uppercase tracking-mega">
              {product.lineTierLabel}
            </span>
          ) : null}
          <span className="font-display text-[10px] uppercase tracking-mega text-chalk-faint">
            {product.genderLabel} · {product.modelCode}
          </span>
        </div>

        {/* En el teléfono el precio comparte renglón con el nombre: así los dos
            caben en la primera pantalla, pegados a la foto. */}
        <div className="mt-2 flex items-start justify-between gap-4 lg:mt-3 lg:block">
          <h1 className="min-w-0 text-balance font-display text-[24px] leading-[1.05] tracking-tightest text-chalk sm:text-[42px] lg:leading-[1.02]">
            {product.name}
          </h1>
          <span className="flex shrink-0 flex-col items-end lg:hidden">
            <Price amount={price} size="lg" className={cn('text-[24px] leading-[1.05]', enOferta && 'text-signal-bad')} />
            {enOferta ? <s className="text-[13px] text-chalk-faint">{formatCLP(regularPrice)}</s> : null}
          </span>
        </div>
        {product.subtitle ? (
          <p className="mt-2.5 hidden text-[15px] text-chalk-dim lg:block">{product.subtitle}</p>
        ) : null}

        {/* Con dos líneas casi idénticas en la foto, quien entra necesita un
            atajo a la comparación antes de mirar el precio. */}
        {product.comparable ? (
          <a
            href="#comparar"
            className="mt-3 hidden items-center gap-1.5 text-[13px] text-chalk-dim underline underline-offset-4 transition-colors hover:text-chalk lg:inline-flex"
          >
            ¿En qué se diferencia de la otra línea?
          </a>
        ) : null}

        {product.rating.count > 0 ? (
          <a
            href="#opiniones"
            className="mt-2.5 flex w-fit items-center gap-2 text-chalk-dim transition-colors hover:text-chalk lg:mt-3"
          >
            <RatingSummary average={product.rating.average} count={product.rating.count} size="md" />
            <span className="text-[12.5px] underline underline-offset-4">Ver opiniones</span>
          </a>
        ) : null}

        {/* Precio: el normal, el de transferencia si hay descuento, y las cuotas. */}
        <div className="mt-3 lg:mt-7">
          <span className="hidden items-baseline gap-3 lg:flex">
            <Price amount={price} size="lg" className={cn('text-[38px] leading-none', enOferta && 'text-signal-bad')} />
            {enOferta ? (
              <>
                <s className="text-[18px] text-chalk-faint">{formatCLP(regularPrice)}</s>
                <SaleBadge percent={ofertaVista!.salePercent!} className="self-center" />
              </>
            ) : null}
          </span>
          {enOferta && ofertaVista ? (
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold text-signal-bad">
              <span className="lg:hidden">
                <SaleBadge percent={ofertaVista.salePercent!} />
              </span>
              <span>Ahorras {formatCLP(regularPrice - price)}</span>
              {ofertaVista.saleEndsAt ? (
                <>
                  <span aria-hidden className="text-chalk-faint">·</span>
                  <SaleCountdown endsAt={ofertaVista.saleEndsAt} />
                </>
              ) : null}
              <span className="w-full text-[11.5px] font-normal text-chalk-faint">
                Precio de oferta · no acumulable con cupones
              </span>
            </p>
          ) : !variant && tallasEnOferta.length > 0 && !product.comingSoon ? (
            <button
              type="button"
              onClick={() => {
                const mejor = [...tallasEnOferta].sort((a, b) => (b.salePercent ?? 0) - (a.salePercent ?? 0))[0];
                setInteresId(null);
                setVariantId(mejor.id);
                document.getElementById('tallas')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="mt-2.5 flex w-full items-center gap-2 rounded-[6px] border border-signal-bad/50 bg-signal-bad/10 px-3.5 py-2 text-left text-[13px] text-chalk transition-colors hover:bg-signal-bad/20"
            >
              <SaleBadge percent={Math.max(...tallasEnOferta.map((v) => v.salePercent ?? 0))} />
              <span>
                {new Set(tallasEnOferta.map((v) => v.salePercent)).size > 1 ? 'Hasta ese descuento en' : 'Solo en'}{' '}
                {tallasEnOferta.length === 1 ? 'la talla' : 'las tallas'}{' '}
                <strong>{tallasEnOferta.map((v) => v.size).join(', ')}</strong>
                {tallasEnOferta.some((v) => v.scarce) ? ' · quedan pocas' : ''}
              </span>
            </button>
          ) : null}
          {transferPrice != null && !product.comingSoon ? (
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-[6px] border border-line bg-ink-900 px-3.5 py-2 text-[14px] text-chalk-dim lg:mt-3 lg:py-2.5">
              <strong className="font-display text-[20px] font-bold tracking-tight text-chalk">
                {formatCLP(transferPrice)}
              </strong>
              con transferencia
              <span className="rounded-[3px] accent-bg px-1.5 py-0.5 font-display text-[11px] font-bold">
                −{transferDiscount}%
              </span>
            </p>
          ) : null}
          {product.installmentsMax > 1 ? (
            <p className="mt-2.5 hidden text-[13.5px] text-chalk-dim lg:block">
              Hasta {product.installmentsMax} cuotas de{' '}
              <strong className="text-chalk">{formatCLP(installment(price, product.installmentsMax))}</strong>{' '}
              con Mercado Pago
            </p>
          ) : null}
        </div>
      </div>

      {/* El relleno de abajo deja libre lo que tapa la barra de compra. Es
          fijo a propósito: si dependiera de si la barra se ve, aparecer
          movería el botón que el observador vigila, eso la escondería, y el
          movimiento volvería a mostrarla. */}
      <div className="order-3 pb-24 lg:col-start-2 lg:row-start-2 lg:pb-0">
        {/* En el teléfono el encabezado va compacto bajo la foto; el subtítulo
            y las cuotas quedan acá, junto a la compra. */}
        <div className="lg:hidden">
          {product.subtitle ? <p className="text-[14.5px] text-chalk-dim">{product.subtitle}</p> : null}
          {product.installmentsMax > 1 ? (
            <p className="mt-1.5 text-[13.5px] text-chalk-dim">
              Hasta {product.installmentsMax} cuotas de{' '}
              <strong className="text-chalk">{formatCLP(installment(price, product.installmentsMax))}</strong>{' '}
              con Mercado Pago
            </p>
          ) : null}
        </div>
        <form id="compra" onSubmit={enviar} className="mt-6 lg:mt-8">
          <input type="hidden" name="variantId" value={variant?.id ?? ''} />
          <input type="hidden" name="quantity" value="1" />

          {/* Selector de color, junto a la talla. */}
          <ColorPicker
            colors={product.colors}
            activeId={color?.id}
            onPick={setColorId}
            hrefFor={hrefDeColor}
            className="mb-7"
          />

          {/* Selector de talla — el punto de mayor fricción del rubro */}
          <fieldset id="tallas" className="scroll-mt-24">
            <legend className="mb-3 flex w-full items-center justify-between gap-3">
              <span className="font-display text-[11px] font-semibold uppercase tracking-widest text-chalk-dim">
                {unicaVariante ? 'Presentación' : 'Talla'}
                {variant && !unicaVariante ? <span className="ml-1.5 text-chalk">· {variant.size}</span> : null}
              </span>
              {product.esAccesorio ? null : (
                <SizeChart
                  rows={product.sizeChart}
                  gender={product.gender}
                  productName={product.name}
                  onPickSize={selectSize}
                />
              )}
            </legend>

            {unicaVariante ? (
              <p className="border border-line bg-ink-800 px-4 py-3 text-[13.5px] text-chalk-dim">
                Talla única
              </p>
            ) : (
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
              {color?.variants.map((v) => {
                const selected = v.id === variant?.id;
                const out = v.available <= 0;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      if (out) {
                        setInteresId(v.id);
                        return;
                      }
                      setInteresId(null);
                      setVariantId(v.id);
                    }}
                    aria-pressed={out ? v.id === interesId : selected}
                    aria-label={`Talla ${v.size}${out ? (v.whatsappOrder && telefono ? `, a pedido por WhatsApp, ${lead}` : ' agotada, avísame cuando vuelva') : v.scarce ? `, quedan ${v.available}` : ''}${!out && v.salePercent ? `, en oferta ${v.salePercent}% de descuento` : ''}`}
                    className={cn(
                      'relative flex h-12 items-center justify-center border font-display text-[15px] font-semibold tracking-wide transition-all duration-150',
                      selected
                        ? 'accent-border accent-text bg-ink-800'
                        : out
                          ? v.id === interesId
                            ? v.whatsappOrder && telefono
                              ? 'border-chalk-faint bg-ink-800 text-chalk'
                              : 'border-dashed border-chalk-faint text-chalk-dim'
                            : v.whatsappOrder && telefono
                              ? 'border-line text-chalk-dim hover:border-chalk-faint hover:text-chalk'
                              : 'border-dashed border-line text-chalk-faint/70 hover:border-chalk-faint hover:text-chalk-dim'
                          : 'border-line text-chalk hover:border-chalk-faint',
                    )}
                  >
                    {v.size}
                    {!out && v.salePercent && !pareja ? (
                      <span
                        className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[2px] bg-signal-sale px-1 py-px font-display text-[8.5px] font-bold leading-none tracking-wide text-white"
                        aria-hidden
                      >
                        −{v.salePercent}%
                      </span>
                    ) : null}
                    {out && v.whatsappOrder && telefono ? (
                      <span
                        className="absolute inset-x-0 bottom-[3px] text-center font-sans text-[8.5px] font-medium normal-case leading-none tracking-normal text-signal-info"
                        aria-hidden
                      >
                        a pedido
                      </span>
                    ) : out ? (
                      <>
                        <span className="absolute inset-x-1 top-1/2 h-px -translate-y-1/2 rotate-[-20deg] bg-line" aria-hidden />
                        <IconBell className="absolute right-0.5 top-0.5 h-3 w-3 accent-text" />
                      </>
                    ) : v.scarce ? (
                      <span
                        className="absolute inset-x-0 bottom-[3px] text-center font-sans text-[8.5px] font-semibold normal-case leading-none tracking-normal text-signal-warn"
                        aria-hidden
                      >
                        {v.available === 1 ? 'última' : `quedan ${v.available}`}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            )}

            {!interesId && !unicaVariante && colorWsp && telefono ? (
              <p
                className={cn(
                  'mt-3 flex items-start gap-2 border px-3 py-2.5 text-[13px] leading-snug transition-colors',
                  resaltarAviso ? 'accent-border bg-ink-800 text-chalk' : 'border-line-soft text-chalk-dim',
                )}
              >
                <IconWhatsapp className="mt-px h-4 w-4 shrink-0 text-[#25D366]" />
                <span>
                  Las tallas <strong className="text-chalk">a pedido</strong> no están en bodega: tócala y
                  pídela por WhatsApp. Te confirmamos la disponibilidad y llega en {lead}.
                </span>
              </p>
            ) : null}



            {!interesId && !unicaVariante && color?.variants.some((v) => v.available <= 0 && !(v.whatsappOrder && telefono)) ? (
              <p
                className={cn(
                  'mt-3 flex items-start gap-2 border px-3 py-2.5 text-[13px] leading-snug transition-colors',
                  resaltarAviso
                    ? 'accent-border accent-text bg-ink-800'
                    : 'border-line-soft text-chalk-dim',
                )}
              >
                <IconBell className="mt-px h-4 w-4 shrink-0 accent-text" />
                <span>
                  ¿No está tu talla? <strong className="text-chalk">Toca una talla agotada</strong> y te
                  avisamos cuando vuelva.
                </span>
              </p>
            ) : null}

            {interesId ? (
              <SizeInterestPanel
                key={interesId}
                variant={color?.variants.find((v) => v.id === interesId) ?? null}
                onClose={() => setInteresId(null)}
                whatsapp={(() => {
                  const v = color?.variants.find((x) => x.id === interesId);
                  return v?.whatsappOrder && telefono
                    ? {
                        href: enlaceWsp(v),
                        lead,
                        onAsk: () => track('Contact', { content_ids: [product.id], content_name: product.name }),
                      }
                    : null;
                })()}
              />
            ) : null}

            {/* Estado de stock en vivo */}
            <p ref={liveRef} aria-live="polite" className="mt-3 min-h-[20px] text-[13px]">
              {variant ? (
                variant.scarce ? (
                  <span className="inline-flex flex-wrap items-center gap-2 font-semibold text-signal-warn">
                    <span className="relative flex h-2 w-2" aria-hidden>
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal-warn opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-signal-warn" />
                    </span>
                    {variant.available === 1
                      ? `¡Última unidad en talla ${variant.size}!`
                      : `¡Quedan solo ${variant.available} en talla ${variant.size}!`}
                    <span className="font-normal text-chalk-faint">
                      {color ? colorLabel(color) : ''} · SKU {variant.sku}
                    </span>
                  </span>
                ) : (
                  <span className="text-signal-ok">
                    {variant.available} unidades disponibles · SKU {variant.sku}
                  </span>
                )
              ) : sinNada ? (
                <span className="text-chalk-faint">
                  {colorWsp
                    ? 'Sin stock en bodega: elige tu talla y pídela por WhatsApp.'
                    : 'Este color está agotado por ahora.'}
                </span>
              ) : (
                <span className="text-chalk-faint">
                  {product.esAccesorio
                    ? 'Selecciona una opción.'
                    : 'Selecciona tu talla.'}
                </span>
              )}
            </p>
          </fieldset>

          <div ref={compraRef} className="mt-6 space-y-3">
            {sinNada && !product.comingSoon && !unicaVariante ? (
              // Con el color agotado el botón de compra era un callejón sin
              // salida; ahora lleva a pedir la talla.
              <button
                type="button"
                onClick={() => {
                  setResaltarAviso(true);
                  document.getElementById('tallas')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className="flex h-14 w-full items-center justify-center gap-2 border border-line-bright font-display text-[13px] font-bold uppercase tracking-widest text-chalk clip-notch-sm"
              >
                {colorWsp ? <IconWhatsapp className="h-4 w-4" /> : <IconBell className="h-4 w-4" />}
                {colorWsp ? 'Elige tu talla para pedirla' : 'Avísame cuando vuelva'}
              </button>
            ) : (
              <AddButton
                disabled={!variant}
                comingSoon={product.comingSoon}
                pending={enviando}
              />
            )}

            {state ? (
              <p
                role="status"
                className={cn(
                  'flex items-start gap-2 border px-3.5 py-3 text-[13.5px] animate-rise-in',
                  state.ok
                    ? 'border-signal-ok/40 bg-signal-ok/10 text-signal-ok'
                    : 'border-signal-bad/40 bg-signal-bad/10 text-signal-bad',
                )}
              >
                {state.ok ? <IconCheck className="mt-0.5 h-4 w-4 shrink-0" /> : null}
                <span className="flex-1">{state.message}</span>
                {state.ok ? (
                  <Link href="/carrito" className="shrink-0 font-semibold underline underline-offset-2">
                    Ir al carrito
                  </Link>
                ) : null}
              </p>
            ) : null}
          </div>
        </form>

        {/* Homologación: va después de la compra. Es el argumento que cierra
            la decisión, pero quien entra busca primero precio, color y talla. */}
        {product.approvalCode && !product.esAccesorio ? (
          <div className="mt-8 border accent-border bg-ink-900">
            <div className="flex items-start gap-3.5 p-4">
              <IconShield className="mt-0.5 h-6 w-6 shrink-0 accent-text" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[10px] font-semibold uppercase tracking-mega accent-text">
                  Homologado {product.approvalBody}
                  {product.approvalYear ? ` · ${product.approvalYear}` : ''}
                </p>
                <p className="mt-1.5 break-all font-mono text-[17px] font-medium leading-none tracking-wider text-chalk">
                  {product.approvalCode}
                </p>
                {product.approvalVerifyUrl ? (
                  <a
                    href={product.approvalVerifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 font-display text-[11px] font-semibold uppercase tracking-widest accent-text underline underline-offset-4"
                  >
                    Verificar en el registro oficial
                    <IconExternal className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {/* Barra de compra del teléfono */}
        {!product.comingSoon ? (
          <div
            // El botón de WhatsApp sube cuando esta barra está a la vista.
            data-buy-bar
            aria-hidden={!barraVisible}
            className={cn(
              'fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/95 backdrop-blur',
              'transition-transform duration-300 ease-tech lg:hidden',
              barraVisible ? 'translate-y-0' : 'pointer-events-none translate-y-full',
            )}
          >
            <div className="container flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline gap-2 truncate font-display text-[17px] leading-none text-chalk">
                  <span className={cn(enOferta && 'text-signal-bad')}>{formatCLP(price)}</span>
                  {enOferta ? <s className="font-sans text-[12px] text-chalk-faint">{formatCLP(regularPrice)}</s> : null}
                  {enOferta ? <SaleBadge percent={ofertaVista!.salePercent!} className="px-1.5 py-0.5" /> : null}
                </p>
                <p className="mt-1 truncate text-[12px] text-chalk-faint">
                  {variant
                    ? `Talla ${variant.size} · ${color ? colorLabel(color) : ''}`
                    : sinNada
                      ? colorWsp
                        ? 'A pedido por WhatsApp'
                        : 'Agotado · te avisamos'
                      : 'Elige tu talla'}
                </p>
              </div>

              {variant ? (
                <button
                  type="submit"
                  form="compra"
                  className="h-12 shrink-0 accent-bg px-6 font-display text-[12px] font-bold uppercase tracking-widest clip-notch-sm"
                >
                  Agregar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (sinNada) setResaltarAviso(true);
                    document.getElementById('tallas')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="h-12 shrink-0 border border-line-bright px-6 font-display text-[12px] font-bold uppercase tracking-widest text-chalk clip-notch-sm"
                >
                  {sinNada ? 'Avísame' : 'Ver tallas'}
                </button>
              )}
            </div>
          </div>
        ) : null}

        {/* Garantías de compra */}
        <ul className="mt-8 grid gap-2.5 sm:grid-cols-2">
          {[
            {
              icon: IconTruck,
              title:
                product.freeShippingOver && price >= product.freeShippingOver
                  ? 'Este producto va con envío gratis'
                  : product.freeShippingOver
                    ? `Envío gratis sobre ${formatCLP(product.freeShippingOver)}`
                    : 'Despacho a todo Chile',
              text: 'A todo Chile en 1 a 8 días hábiles. Retiro sin costo en Santiago o entrega en torneo.',
            },
            {
              icon: IconCheck,
              title: product.esAccesorio ? 'Cambio o devolución' : 'Cambio de talla sin costo',
              text: product.esAccesorio
                ? 'Dentro de 10 días, sin uso y con su empaque original.'
                : 'Dentro de 10 días, con el traje sin uso y con etiqueta.',
              href: '/devoluciones',
            },
            {
              icon: IconShield,
              title: 'Pago seguro',
              text: 'Crédito, débito y cuotas con Mercado Pago, o transferencia bancaria.',
            },
          ].map((item) => (
            <li key={item.title} className="flex items-start gap-3 rounded-[6px] border border-line bg-ink-900 p-3.5 last:sm:col-span-2">
              <item.icon className="mt-0.5 h-5 w-5 shrink-0 accent-text" />
              <div>
                <p className="text-[13.5px] font-semibold leading-snug text-chalk">{item.title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-chalk-dim">
                  {item.text}{' '}
                  {item.href ? (
                    <Link href={item.href} className="underline underline-offset-2 hover:text-chalk">
                      Ver política
                    </Link>
                  ) : null}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
