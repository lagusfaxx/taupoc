# TAUPOC Chile

Tienda en línea del distribuidor oficial de TAUPOC Swimwear en Chile: trajes de
competición homologados por World Aquatics, con inventario por talla y color.

Incluye tienda pública, checkout con Mercado Pago, cálculo de envíos configurable
y un panel de administración completo en español, pensado para operarse sin
conocimientos técnicos.

---

## Stack y por qué

| Pieza | Elección | Razón |
| --- | --- | --- |
| Framework | **Next.js 15** (App Router) | Un solo servicio sirve la tienda, la API y el panel: un contenedor, un despliegue en Coolify. SSR e ISR nativos para el SEO de fichas y blog. |
| Lenguaje | **TypeScript** | El modelo variante × talla × color es propenso a errores silenciosos; los tipos los atrapan en compilación. |
| Base de datos | **PostgreSQL + Prisma** | Stock por SKU, cupones y pedidos necesitan integridad referencial y transacciones. Prisma da migraciones versionadas y consultas tipadas. |
| Estilos | **Tailwind CSS** | Sistema de diseño propio con tokens, sin arrastrar una librería de componentes ajena a la identidad de la marca. |
| Pagos | **Mercado Pago Checkout Pro** | Es el estándar en Chile: crédito, débito y cuotas sin implementar PCI. |
| Autenticación | **JWT propio + bcrypt** | Sin dependencias en beta; control total de los roles cliente / equipo / administrador. |
| Imágenes | **sharp + volumen local** | Conversión a WEBP al subir. Sin depender de S3 ni de un servicio externo. |
| Correo | **Resend por API, con SMTP de respaldo** | La API va por HTTPS y evita el puerto 587, que varios proveedores bloquean. Sin proveedor configurado la tienda sigue vendiendo. |

Sin librería de gráficos: el gráfico de ventas del panel es SVG generado a mano,
para no cargar 100 kB extra de JavaScript en una pantalla interna.

---

## Puesta en marcha local

Requisitos: Node.js 22 y PostgreSQL 16.

```bash
npm install
cp .env.example .env          # completa DATABASE_URL y AUTH_SECRET
npx prisma migrate deploy     # crea la base y las tablas
npm run db:seed               # catálogo, envíos, cupones, blog y admin
npm run dev                   # http://localhost:3000
```

`migrate deploy` crea la base de datos si no existe, siempre que el usuario de la
conexión tenga permiso `CREATEDB`. Si tu Postgres te dio un usuario restringido,
créala antes con `createdb taupoc`. En Coolify no aplica: la imagen de Postgres ya
la crea a partir de `POSTGRES_DB`.

El seed carga el catálogo y el inventario del primer pedido: 4 productos, 306 SKU
y 48 unidades repartidas en 24 SKU (tallas 22 a 28, 2 unidades cada uno). Además
crea las tarifas de envío por zona, tres cupones y tres notas de blog, y genera
imágenes de producto provisionales con la identidad de marca mientras no haya
fotografía definitiva.

Es idempotente: puede volver a ejecutarse sin duplicar datos, y **no regenera las
imágenes de un producto que ya tiene alguna**, así que nunca pisa las fotografías
reales cargadas desde el panel.


### Comandos

```bash
npm run dev          # desarrollo
npm run build        # compilación de producción
npm run start        # servidor de producción
npm run typecheck    # verificación de tipos
npm run db:migrate   # aplicar migraciones
npm run db:seed      # poblar datos iniciales
npm run db:studio    # explorador visual de la base
```

---

## Despliegue en Coolify

1. **Crea el recurso.** En tu proyecto de Coolify, agrega un recurso de tipo
   *Docker Compose* apuntando a este repositorio. Coolify detecta
   `docker-compose.yml` y levanta la aplicación junto a su PostgreSQL.

2. **Define las variables de entorno** en el panel de Coolify:

   | Variable | Descripción |
   | --- | --- |
   | `POSTGRES_PASSWORD` | Contraseña de la base de datos. |
   | `AUTH_SECRET` | Secreto de sesión. Genera uno con `openssl rand -base64 48`. |
   | `NEXT_PUBLIC_SITE_URL` | URL pública, ej. `https://taupoc.cl`. Sin barra final. |
   | `MP_MODE` | `test` o `live`. |
   | `MP_ACCESS_TOKEN` | Access token de Mercado Pago. |
   | `NEXT_PUBLIC_MP_PUBLIC_KEY` | Public key de Mercado Pago. |
   | `MP_WEBHOOK_SECRET` | Firma secreta del webhook (panel de MP → Webhooks). |
   | `RESEND_API_KEY` | Clave de Resend. Es la vía recomendada: va por HTTPS. |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Alternativa por SMTP, si no usas la API. |
   | `MAIL_FROM` | Remitente, ej. `TAUPOC Chile <pedidos@taupoc.cl>`. |
   | `ADMIN_ALERT_EMAIL` | Destino de alertas de pedidos y stock bajo. |
   | `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Credenciales del admin inicial. |
   | `RUN_SEED` | `true` en el primer despliegue para cargar el catálogo. |
   | `FORCE_SEED` | `true` vuelve a sembrar aunque ya haya catálogo, pisando lo editado. |

   `NEXT_PUBLIC_SITE_URL` y `NEXT_PUBLIC_MP_PUBLIC_KEY` se incrustan en el bundle
   del navegador durante la compilación, así que deben estar definidas **antes**
   de construir la imagen. Si las cambias, hay que reconstruir, no solo reiniciar.

3. **Qué se guarda y dónde.** Dos volúmenes, y ninguno depende del seed:

   | Volumen | Qué guarda |
   | --- | --- |
   | `taupoc-db` | Base de datos: catálogo, stock, pedidos, blog, ajustes y **las fotos y videos que se suben desde el panel**. |
   | `taupoc-uploads` | Las imágenes de relleno que generó el seed la primera vez. |

   Apagar el seed no borra nada: solo evita que vuelva a escribir encima. Lo
   único que borra fotos es eliminar un volumen.

4. **Configura los volúmenes.** El compose ya declara los dos: `taupoc-db`
   para la base y `taupoc-uploads` montado en `/app/public/uploads` para las
   imágenes de relleno del seed. Sin este último, esas imágenes se pierden en
   cada despliegue y el catálogo queda con los huecos hasta que se reemplacen
   por fotos reales.

5. **Dominio y TLS.** Asigna el dominio en Coolify al servicio `app`; el proxy y
   el certificado los gestiona él. El contenedor escucha en el `3000` y no
   publica ningún puerto en el host: el proxy llega por la red interna de Docker.
   Publicarlo choca con las demás aplicaciones del servidor. Si alguna vez
   necesitas acceso directo desde el host, agrega un `ports` con un puerto libre.

6. **Primer arranque.** Deja `RUN_SEED=true` en el primer despliegue para cargar
   el catálogo. Con catálogo ya cargado el seed no hace nada, así que dejarlo
   puesto no borra lo que edites desde el panel; para volver a sembrar hay que
   pedirlo con `FORCE_SEED=true`. El entrypoint aplica las migraciones
   automáticamente en cada arranque, así que los despliegues siguientes no
   requieren pasos manuales.

7. **Secretos sin `$`.** Docker Compose interpreta el signo `$` de los valores
   como una variable. Si una contraseña generada lo incluye, el despliegue avisa
   `The "xxx" variable is not set` y usa un valor distinto del que definiste.
   Genera los secretos sin `$` o escríbelo duplicado (`$$`).

8. **Webhook de Mercado Pago.** En el panel de Mercado Pago registra la URL
   `https://tu-dominio.cl/api/webhooks/mercadopago` para el evento de pagos, y
   copia la firma secreta a `MP_WEBHOOK_SECRET`.

La sonda de salud está en `/api/health` y verifica también la conexión a la base.

### Si el despliegue falla

**`port is already allocated`** — otra aplicación del servidor ya usa ese puerto.
El compose no publica ninguno; si lo agregaste, quítalo o usa uno libre.

**`P1000: Authentication failed`** con `Skipping initialization` en el log de la
base — `POSTGRES_PASSWORD` solo se aplica cuando el volumen se crea por primera
vez. Si la cambiaste después, el rol conserva la contraseña anterior. Se
resuelve de dos formas:

```bash
# Opción A: empezar de cero. Con RUN_SEED=true el catálogo se vuelve a cargar.
docker volume rm <proyecto>_taupoc-db

# Opción B: conservar los datos y cambiar la contraseña del rol.
docker exec -it <contenedor-db> \
  psql -U taupoc -d taupoc -c "ALTER USER taupoc WITH PASSWORD 'la-nueva';"
```

Revisa además que el secreto no lleve un `$` sin escapar: Compose lo interpreta
como variable y guarda un valor distinto del que definiste, que es la causa más
frecuente de que la contraseña "correcta" no funcione.

La imagen se construye sin acceso a la base de datos: todas las páginas que leen
datos se renderizan en cada solicitud, lo que además garantiza que el stock que ve
el cliente sea siempre el real. El contenedor aplica sus propias migraciones al
arrancar, de modo que un despliegue nuevo no requiere ningún paso manual.

### Ambiente de pruebas de Mercado Pago

Con `MP_MODE=test` y credenciales `TEST-…` no se realizan cobros reales y el
checkout muestra un aviso visible. Usa las tarjetas de prueba de Mercado Pago
para simular pagos aprobados, pendientes y rechazados.

Para cobrar de verdad hacen falta tres cambios juntos, en el panel de Mercado
Pago → *Tus integraciones → Credenciales de producción*:

| Variable | Valor |
| --- | --- |
| `MP_MODE` | `live` |
| `MP_ACCESS_TOKEN` | El access token de producción (empieza con `APP_USR-`). |
| `NEXT_PUBLIC_MP_PUBLIC_KEY` | La public key de producción (`APP_USR-`). |
| `MP_WEBHOOK_SECRET` | La firma del webhook de producción. |

`NEXT_PUBLIC_MP_PUBLIC_KEY` viaja al navegador y se incrusta al compilar, así
que hay que **reconstruir la imagen**, no solo reiniciar el contenedor. El
webhook de producción se registra aparte del de pruebas: son dos URLs iguales
pero con firmas distintas.

---

## Arquitectura

```
src/
  app/
    (store)/            Tienda pública: home, catálogo, ficha, carrito,
                        checkout, cuenta, marca, clubes, blog, ayuda
    admin/              Panel de administración
    api/
      webhooks/         Webhook de Mercado Pago
      admin/export/     Exportación a CSV
      health/           Sonda de salud
  actions/              Server actions (carrito, checkout, cuenta, panel)
  components/
    ui/                 Primitivas del sistema de diseño
    store/              Componentes de la tienda
    admin/              Componentes del panel
  lib/                  Dominio: catálogo, carrito, precios, envíos,
                        inventario, pedidos, Mercado Pago, correo, SEO
prisma/
  schema.prisma         Modelo de datos
  seed.ts               Datos iniciales
  migrations/           Migraciones versionadas
```

### Decisiones que conviene conocer

**El dinero es entero.** El peso chileno no usa decimales: todos los montos se
guardan y calculan como enteros. `formatCLP()` los presenta como `$139.900`.

**El stock se descuenta cuando el pago se acredita, no al hacer checkout.** Un
carrito abandonado nunca bloquea inventario. Lo hace el webhook de Mercado Pago,
que además es idempotente: la misma notificación puede llegar varias veces.

**El costo de envío se recalcula en el servidor.** El cliente elige una opción,
pero `resolveShippingOption()` vuelve a calcular el precio antes de crear el
pedido. Nunca se confía en lo que llega del navegador.

**Los pedidos guardan una copia de los datos.** Nombre de producto, color, talla,
SKU y precio quedan congelados en `OrderItem`. Si mañana cambia el catálogo, el
historial de ventas no se altera.

**Un producto con ventas no se borra: se archiva.** Lo mismo con los cupones ya
usados. El historial tiene que seguir siendo legible.

**Todo el inventario deja rastro.** Cada cambio de stock genera un
`InventoryMovement` con el motivo y quién lo hizo. Es lo que permite cuadrar lo
vendido en el stand del torneo con lo vendido online.

**Las fotos y videos del panel se guardan en la base de datos.** El contenedor
se reemplaza en cada despliegue, así que un archivo escrito en disco desaparece
salvo que haya un volumen montado. En la base entra además en el respaldo. Se
sirven desde `/api/media/<id>`: como el identificador se genera al subir y no se
reutiliza, la dirección nunca cambia de contenido y se cachea para siempre —y
por eso reemplazar el logo se ve al instante, sin caché vieja de por medio.

**Las imágenes se optimizan; los videos no se recodifican.** De cada imagen se
generan versiones en AVIF y WEBP en cinco anchos, en segundo plano y guardadas
aparte: el original nunca se toca y, si algo falla, se sirve tal cual. Un video
se valida (formato, códec, índice al inicio, peso) y se sirve por tramos, pero
se descarga como se subió: recodificarlo necesitaría ffmpeg en la imagen. Por
eso el panel avisa cuando un video pasa de 8 MB o viene en H.265.

**Las tarifas de envío viven en la base de datos.** El admin crea zonas, couriers
y reglas por peso o por monto sin tocar código ni volver a desplegar.

---

## Panel de administración

- **Resumen** — ventas del día, semana y mes, gráfico de 30 días, pedidos por
  preparar y SKU bajo el umbral de stock.
- **Pedidos** — filtros, detalle, cambio de estado con sincronía de inventario,
  carga de seguimiento con aviso automático al cliente, notas internas,
  reembolsos y packing slip imprimible.
- **Productos** — alta, edición, duplicado y archivado; **matriz visual de stock
  talla × color** editable como planilla, con relleno por fila y por columna;
  carga de imágenes con drag & drop y asignación por color; tabla de tallas y
  ficha técnica editables.
- **Inicio** — bloques que arman la portada en el orden que se quiera: banners
  de una o varias láminas —fotos y videos mezclados, pasando solos—, franjas de
  productos elegidos a mano, tarjetas de acceso, bloques de texto. Cada bloque se sube, se baja, se duplica, se oculta o se
  borra. Las fotos y los videos se suben arrastrándolos o pegando una dirección.
- **Inventario** — ajuste rápido de cualquier SKU, filtros por agotado y stock bajo.
- **Clientes** — historial de compras, talla habitual, gestión de permisos.
- **Envíos** — zonas por región, tarifas por courier, precio fijo o por peso o
  monto, envío gratis por umbral, retiro en tienda y entrega en torneo.
- **Cupones** — porcentaje, monto fijo o envío gratis, con límites por monto
  mínimo, fechas, usos totales, usos por cliente y productos específicos.
- **Cotizaciones** — solicitudes de clubes con seguimiento de estado.
- **Blog** — editor markdown con portada, etiquetas y campos SEO.
- **Reportes** — ingresos, productos, tallas y colores más vendidos, ventas por
  región y uso de cupones, por período.
- **Ajustes** — logo, identidad, umbral de envío gratis, cuotas, barra de anuncio,
  portada, Google Analytics, Google Tag Manager, Meta Pixel y notificaciones.
- **Carritos abandonados** — ver la sección siguiente.
- **Exportación a CSV** en pedidos, productos, inventario, clientes,
  cotizaciones y ventas, con separador y codificación compatibles con Excel en
  español.

### Carritos abandonados

El carrito vive en un cookie anónimo, así que la tienda captura el correo en
cuanto aparece y lo guarda en el mismo carrito:

- **Checkout**: al salir del campo de correo o de nombre, antes de pagar.
- **Carrito**: cuadro "¿Lo terminas después?" para quien no tiene cuenta.
- **Ruleta y newsletter**: si la persona tiene productos en el carrito.
- **Cuenta**: el carrito de un cliente con sesión ya usa su correo.

Con el correo, la tienda manda hasta dos recordatorios (por defecto a la hora y
a las 24 horas sin actividad) con los productos, sus fotos y un botón que abre
ese mismo carrito en cualquier dispositivo. El segundo puede llevar un cupón que
queda aplicado al abrir el enlace. Se detiene solo si la persona compra (en
cualquier dispositivo), vacía el carrito, se agota todo o se da de baja; la baja
funciona con un clic y con el botón "Anular suscripción" de Gmail.

Se configura en **Ajustes → Carritos abandonados** y se mide en **Reportes →
Carritos abandonados** (con correo, recordados, recuperados). Los recordatorios
salen con la tarea programada `/api/cron/reservas` y con el tráfico de la
tienda, como mucho cada 5 minutos. Requieren proveedor de correo configurado.

### Meta Pixel

El píxel `1302438768639889` está instalado por defecto con el código base oficial
en el HTML inicial de la tienda: se inicializa y envía `PageView` antes de la
hidratación de React. El respaldo `noscript` usa el mismo ID. El panel de
administración queda fuera de la medición.

En **Ajustes → Analítica** puedes reemplazarlo con otro ID numérico; un valor
vacío usa el píxel predeterminado. Las configuraciones antiguas con un valor
inválido también usan el predeterminado. El ID se lee en cada solicitud,
sin fijarlo durante la compilación.

La navegación reutiliza el píxel ya inicializado y evita duplicar la visita al
hidratar. Registra `PageView` en cada navegación, `ViewContent` al abrir una
ficha, `Search` al buscar, `AddToCart` después de agregar unidades correctamente
e `InitiateCheckout` al abrir el checkout con productos. Los importes se envían
como pesos enteros con moneda `CLP`; los identificadores de contenido corresponden
al ID del producto en la tienda.

`Purchase` se envía en el resultado del checkout cuando el servidor confirma
`APPROVED`, con el total del pedido y un identificador estable para evitar
duplicados al recargar. Si el retorno se adelanta al webhook, la página consulta
el estado cada cinco segundos durante un minuto. La deduplicación se conserva
en ese navegador; con almacenamiento bloqueado solo dura durante la carga actual.
Los pagos que se acreditan después de ese plazo requieren volver a abrir el
resultado. Esta integración usa eventos de navegador; no envía Conversion API.

Para comprobarlo tras desplegar, abre **Administrador de eventos de Meta →
Probar eventos**, visita la tienda y recorre el flujo. Un pedido pendiente o
rechazado no debe producir `Purchase`. Evita instalar el mismo píxel también
desde Google Tag Manager para que no se dupliquen los eventos. Los bloqueadores
del navegador pueden impedir la recepción. Las pruebas locales del envío se
ejecutan con `npm run test:meta`.

### Avisos masivos y vista del cliente

En **Pedidos**, selecciona hasta 25 pedidos de cualquier estado y redacta un
correo con **Asunto** y **Mensaje**. Puedes escribir texto o pegar HTML, revisar
la vista previa y pulsar **Enviar correo**. Se manda un mensaje individual al
correo de cada pedido; no se aplican plantillas según el estado ni se modifica
el pedido o su inventario. El resultado muestra los envíos aceptados y fallidos,
y los aceptados quedan en el historial. Reenviar genera otro correo.
Requiere Resend o SMTP configurado en el despliegue. La aceptación del proveedor
no garantiza entrega en la bandeja de entrada.

En el detalle del pedido, **Ver seguimiento como cliente** abre la misma pantalla
que ve el comprador. Solo administradores y personal pueden consultar pedidos
ajenos; los clientes conservan acceso exclusivamente a los suyos. Las notas
internas y los registros de envío de correos no aparecen en el historial público.

---

## Servidor MCP: Claude administra la tienda

`/api/mcp` expone la tienda como servidor [MCP](https://modelcontextprotocol.io),
para que Claude edite productos, precios y stock, cambie estados, responda
cotizaciones, mande correos y lea las estadísticas conversando.

**Activarlo.** Define `MCP_TOKEN` en Coolify (genera uno con
`openssl rand -hex 32`, mínimo 24 caracteres) y redespliega. Sin esa variable el
endpoint responde 503 y no hace nada.

**Conectarlo a Claude.**

- **claude.ai / app de Claude** — *Ajustes → Conectores → Agregar conector
  personalizado*, con la URL `https://taupoc.cl/api/mcp/<MCP_TOKEN>`. El token va
  en la URL porque los conectores personalizados no permiten fijar cabeceras.
- **Claude Code** —
  `claude mcp add --transport http taupoc https://taupoc.cl/api/mcp --header "Authorization: Bearer <MCP_TOKEN>"`.

Quien tenga el token administra la tienda completa: trátalo como la clave del
admin. Para revocarlo, cambia `MCP_TOKEN` y redespliega.

| Herramienta | Qué hace |
| --- | --- |
| `resumen_tienda`, `estadisticas` | Ventas del día, semana y mes; por periodo: ingresos, ticket promedio, ventas diarias, productos, tallas, colores, regiones, cupones, embudo y comparación con el periodo anterior. |
| `buscar_productos`, `ver_producto` | Catálogo y ficha completa con cada SKU, su stock y su precio. |
| `editar_producto` | Cualquier campo: nombre, descripción, precio, estado, SEO, ficha técnica, homologación. |
| `cambiar_precio` | Precios en lote, por producto o por SKU, absolutos o en porcentaje. |
| `cambiar_estado_producto` | Publicar, borrador, próximamente o archivar, en lote. |
| `inventario`, `cambiar_stock`, `movimientos_inventario` | Stock bajo y agotado; ajustes absolutos o relativos con motivo; historial. |
| `buscar_pedidos`, `ver_pedido`, `cambiar_estado_pedido`, `cargar_seguimiento`, `nota_pedido` | Pedidos con las mismas reglas del panel: el stock se mueve y el cliente recibe su correo. |
| `listar_cotizaciones`, `responder_cotizacion`, `actualizar_cotizacion` | Responde al club por correo con el diseño de la tienda y deja la respuesta en la nota interna. |
| `enviar_correo` | Correo libre a una o varias direcciones, en texto o HTML, con o sin la marca. |
| `buscar_clientes`, `listar_cupones` | Clientes con lo que han comprado; cupones y sus usos. |
| `describir_esquema`, `consulta_sql` | Cualquier otra pregunta, con SQL de solo lectura. |
| `ver_bitacora` | Todo lo que cambió el servidor MCP, con sus argumentos. |
| `packing_slips_pendientes`, `imprimir_packing_slips`, `cola_impresion`, `cancelar_impresion` | Packing slips en PDF de los pedidos por preparar, enviados a la impresora de la tienda (ver abajo). |

Los cambios se aplican al instante, sin pedir confirmación. Cada uno queda en la
tabla `McpLog`, y los de stock y pedidos además en sus historiales, firmados
como `Claude (MCP)`. Reembolsar dinero en Mercado Pago y borrar datos siguen
siendo solo del panel.

### Imprimir packing slips en la impresora de la tienda

`imprimir_packing_slips` arma en PDF el packing slip (el mismo de
*Pedido → Packing slip*) de cada pedido pagado por preparar que todavía no se
imprimió, y lo deja en una cola (`PrintJob`). Un agente que corre en el PC con
la impresora la revisa cada pocos segundos y lo imprime. Es el mismo agente que
imprime las etiquetas de Mercado Libre de Wacaco, así que basta con decirle a
Claude *"imprime las etiquetas pendientes de TAUPOC y Mercado Libre"*.

1. Define `PRINT_AGENT_TOKEN` en Coolify (`openssl rand -hex 32`, distinto de
   `MCP_TOKEN`) y redespliega. Sin esa variable las herramientas de impresión
   quedan apagadas.
2. Instala el agente en el PC: está en el repositorio de Wacaco, carpeta
   `print-agent/`, con sus instrucciones.

Un pedido cuenta como impreso cuando su packing slip salió por esta vía;
imprimir no cambia su estado. El agente usa `GET /api/print-agent/jobs`,
`GET /api/print-agent/jobs/<id>` (PDF) y `POST /api/print-agent/jobs/<id>`
(resultado), con `Authorization: Bearer <PRINT_AGENT_TOKEN>`.

---

## Correos transaccionales

Se envían automáticamente al cliente: pedido recibido, pago confirmado y pedido
despachado con número de seguimiento. Al equipo: pedido pagado, alerta de stock
bajo (máximo una vez cada 12 horas) y nueva cotización de club.

El transporte se elige en este orden:

1. **Resend por API** si existe `RESEND_API_KEY`.
2. **SMTP** si existe `SMTP_HOST`. Resend también funciona por esta vía: host
   `smtp.resend.com`, usuario `resend`, contraseña la API key.
3. **Log del servidor** si no hay ninguno configurado. La tienda sigue vendiendo:
   el correo nunca bloquea una venta.

El dominio de `MAIL_FROM` tiene que estar verificado en Resend (Domains → Add
Domain, y cargar los registros DNS). Sin eso el envío falla con 403 y el motivo
queda registrado en el log. El panel muestra en *Ajustes* qué transporte está
activo.

---

## SEO

Metadatos y Open Graph por página, sitemap dinámico que incluye productos y notas,
`robots.txt` que excluye panel, carrito y checkout, y datos estructurados de
schema.org: `Product` con `AggregateOffer` y el código de homologación, `Article`,
`FAQPage`, `HowTo`, `BreadcrumbList` e `ItemList`.

Las combinaciones de filtros del catálogo se marcan `noindex` para no generar
contenido duplicado.

---

## Accesibilidad y rendimiento

Navegación completa por teclado, foco visible, etiquetas ARIA en controles
interactivos, regiones `aria-live` en el selector de talla y el carrito, y
respeto por `prefers-reduced-motion`.

Las imágenes se sirven en AVIF y WEBP mediante `next/image` con tamaños
responsivos. Los scripts de analítica se cargan después de la interacción.

### Crear pedido

**Pedidos → Crear pedido** permite seleccionar variantes, incluso desactivadas o
sin stock, cantidades, cliente, entrega, descuento y estado inicial: pendiente,
pagado o en preparación. El servidor toma los precios del catálogo y guarda las
mismas copias de producto, color, talla, SKU y precio que el checkout habitual.

Los pedidos pagados o en preparación descuentan stock, incluso por debajo de
cero. El déficit queda visible en el inventario para planificar reposición. Un
pendiente descuenta al confirmar pago. Los cambios de estado y sus movimientos
son atómicos; reintentos del mismo formulario no duplican el pedido. Cancelar o
reembolsar devuelve el compromiso una sola vez. Un pedido creado desde el panel
no realiza un cobro ni genera una preferencia de Mercado Pago.

El correo inicial corresponde al estado elegido; los cambios posteriores usan
las plantillas habituales. Requiere Resend/SMTP y notificaciones habilitadas.
El historial registra aceptación por el proveedor, omisión o error; aceptación
no garantiza entrega. No es necesario configurar Meta Pixel para estas métricas.

**Despliegue:** ejecutar `npx prisma migrate deploy` antes de iniciar la nueva
versión. La migración agrega la clave de reintento, el método de pago manual y
reconstruye el compromiso de inventario de los pedidos existentes.

**Pruebas:** con una base local separada cuyo nombre empiece por `taupoc_test`,
aplicar las migraciones y ejecutar `node --conditions=react-server --import tsx
--test tests/admin-orders.test.ts`, pasando su `DATABASE_URL`. Comprueba stock,
reintentos, estados, correos simulados, ventas por talla y confirmación de
transferencias con cupones. Para el navegador: `node --import tsx
tests/browser-admin-orders.mts`, con `DATABASE_URL` local y `TEST_BASE_URL`
apuntando al servidor de prueba, sin credenciales externas de pagos ni correo.

### Cupones en taupoc.lat

El carrito y el checkout de `.lat` aceptan los códigos de porcentaje y monto fijo de `.cl`, sin
duplicar cupones ni migrar datos. Vigencia, productos permitidos y usos son
compartidos; el límite por cliente se verifica con el correo de la compra,
también para invitados. Se contabiliza el uso al confirmar el pago.

- Porcentaje: se aplica sobre los precios finales en USD de los productos elegibles.
- Monto fijo: su valor en CLP se convierte a USD con el tipo de cambio vigente,
  al centavo más cercano y limitado al subtotal elegible. No lleva margen,
  ajuste de IVA ni redondeo comercial de productos.
- Compra mínima: se convierte de CLP a USD, redondeada hacia arriba al centavo.
- Envío gratis: exclusivo de `.cl`. En `.lat` se rechaza con un aviso, también si
  el código ya estaba guardado en el carrito. El envío internacional se cobra según
  la tarifa de Envía; los impuestos de importación quedan a cargo del comprador.

El servidor reevalúa el cupón y el envío antes de crear el pedido. Si el total
cambió, devuelve el resumen actualizado y exige una nueva confirmación; un
cupón vencido no se elimina silenciosamente para cobrar más. PayPal recibe el
total exacto en centavos USD. El pedido guarda el cupón y los importes equivalentes
en CLP para reportes. Un total de cero no se envía a PayPal.

Pruebas con una base **local y separada** cuyo nombre empiece por `taupoc_test`,
con migraciones aplicadas y `DATABASE_URL` exportada:

```bash
node --conditions=react-server --import tsx --test tests/intl-coupons.test.ts tests/fx.test.ts
npm run build
node --import tsx tests/browser-intl-coupons.mts
```

La prueba de navegador inicia su propio Next en el puerto 3118, usa Chromium
en `/usr/bin/chromium` y simula Envía, PayPal y correo sin solicitudes externas.
Comprueba aplicación, eliminación, persistencia y cantidades en el carrito,
visualización móvil, rechazo de cupones vencidos o agotados por cliente,
confirmación de cambios de total, rechazo del envío gratis en `.lat`, el importe enviado a PayPal
y que repetir el retorno no duplique usos ni movimientos de stock. Las capturas
y el registro del servidor quedan en el directorio temporal indicado al terminar.

### Plazos de envío por localidad en taupoc.lat

Al entrar a cualquier página de `.lat`, el navegador solicita permiso de ubicación
una vez por sesión. Mapbox Geocoding v6 identifica país, localidad, provincia y
código postal. El visitante puede cambiar la localidad desde la franja bajo el
menú, buscarla con Mapbox o completar los campos manualmente. Si rechaza el permiso,
el sitio sigue funcionando y permite elegir una localidad. Sin código postal no
se inventa uno: se pide completarlo antes de consultar el plazo.

Los productos disponibles muestran el plazo real informado por Envía para esa
localidad y su peso. Se elige la tarifa más económica que informe un plazo en días,
se identifica el servicio en la ficha y se aclara que el tránsito cuenta desde el
despacho y puede variar por aduana. Un producto agotado o próximo a llegar no promete
una fecha. Sin cotización o sin plazo del courier se muestra «plazo por confirmar».

Reutiliza `NEXT_PUBLIC_MAPBOX_TOKEN` (variable de compilación), `ENVIA_API_KEY`,
`ENVIA_MODE`, las paqueterías y la bodega ya configuradas. El token público de Mapbox
debe permitir `https://taupoc.lat`. Se necesita HTTPS para la geolocalización, salvo
localhost. Sin token de Mapbox queda disponible la selección manual.

La localidad permanece en `sessionStorage`; no se guardan coordenadas ni dirección
particular en la base de datos. La dirección del checkout la confirma el comprador.
Las consultas se agrupan por peso facturable y se reutilizan durante 10 minutos,
con límite de solicitudes. Solo se consulta la tarifa: no se crean guías ni pedidos.
El pie internacional muestra Instagram y correo desde los mismos ajustes de `.cl`.
No requiere migraciones.

Pruebas con `DATABASE_URL` de una base local separada `taupoc_test…`:

```bash
node --conditions=react-server --import tsx --test tests/delivery-location.test.ts tests/product-delivery.test.ts
NEXT_PUBLIC_MAPBOX_TOKEN=pk.test-only-local npm run build
node --import tsx tests/browser-intl-delivery.mts
```

El token de la última compilación es **solo para pruebas locales**: Mapbox y Envía
se simulan y se bloquean las conexiones externas del navegador. El despliegue debe
compilar con el token público real configurado. La prueba usa el puerto 3119,
comprueba entradas por las distintas páginas, Panamá, cambios de ciudad, permiso
rechazado, código postal faltante, errores de proveedores, caché, móvil y enlaces
de contacto compartidos; deja capturas en el directorio temporal indicado al terminar.

---

## Estadísticas y analítica propia

El panel trae dos vistas para llevar la tienda:

- **Resumen** (`/admin`): qué atender hoy (transferencias por confirmar, pedidos
  por despachar, cotizaciones, stock bajo), ventas e ingresos comparados con los
  30 días anteriores, visitas, conversión, carritos abandonados y el embudo de
  compra.
- **Estadísticas** (`/admin/reportes`): embudo y origen del tráfico, rendimiento
  por producto (visitas → carrito → venta), clientes nuevos y recurrentes, medios
  de pago y tasa de aprobación, días y horas de compra, cobertura de inventario
  y el desglose por talla, color, región y cupón.

Las visitas las mide la propia tienda (tabla `SiteEvent`, ruta `/api/t`): sin
cookies, sin servicios externos y sin guardar IP. Se excluyen los bots y el
equipo con sesión iniciada. Empieza a contar desde el despliegue; antes de esa
fecha el embudo no tiene datos. Para distinguir campañas, los enlaces de los
anuncios deben llevar `utm_source` y `utm_campaign`.

---

## Tallas a pedido

Con **Ajustes → Tallas agotadas: botón para pedirlas por WhatsApp** activo, una
talla sin stock de un producto publicado no se muestra tachada: dice "a pedido"
y al tocarla abre WhatsApp con el producto, el color, la talla y el SKU ya
escritos, junto con el plazo configurado (7 días por defecto).

Nada es automático: el equipo revisa a mano si la fábrica tiene la talla y
recién entonces cobra, registrando el pedido con *Nuevo pedido* en el panel. El
carrito sigue rechazando la talla agotada y el stock de bodega no se toca.

Una talla **apagada** en el producto no se ofrece. Sin número de WhatsApp en
Ajustes, las tallas agotadas vuelven al aviso por correo. Solo en taupoc.cl.
