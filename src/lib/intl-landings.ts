import type { Gender } from '@prisma/client';
import { COUNTRIES, type Country } from './international';

/**
 * Páginas de aterrizaje de taupoc.lat.
 *
 * La tienda tenía solo inicio, catálogo y fichas: Google la mostraba casi
 * únicamente a quien buscaba la marca. Estas páginas responden las búsquedas
 * del rubro en cada país, con el vocabulario de cada uno ("malla" en
 * Argentina, "vestido de baño" en Colombia, "terno" en Ecuador), texto
 * visible, sus productos y un FAQ que va igual en el JSON-LD.
 *
 * Las de tema usan la misma ruta que su par de taupoc.cl, para enlazarse con
 * hreflang es-CL ↔ es-419. Las de país conservan la ruta que tenían en
 * taupoc.cl (/envios-internacionales/…), que ahora redirige acá página a
 * página: lo que Google ya conocía de ellas no se pierde.
 *
 * Ningún título ni descripción dice "Chile" (ver intl-seo.ts). Precios,
 * plazos y tarifas no se escriben acá: los precios salen de la base y el
 * envío lo cotiza el checkout con la dirección real.
 */

export interface IntlLandingSection {
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface IntlLanding {
  path: string;
  /** Página equivalente en taupoc.cl, para hreflang. */
  clPath?: string;
  /** Sin la marca: la agrega la plantilla. */
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  intro: string;
  /** Sin género salen los trajes de hombre y mujer. */
  gender?: Gender;
  productsTitle: string;
  sections: IntlLandingSection[];
  faq: { q: string; a: string }[];
  related: string[];
  parent?: { name: string; href: string };
  /** Código ISO del país al que habla la página, para hreflang es-XX. */
  countryCode?: string;
}

export const INTL_COUNTRIES_PATH = '/envios-internacionales';

export function intlCountryPath(c: Country): string {
  return `${INTL_COUNTRIES_PATH}/${c.slug}`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const SHIPPING_FAQ = {
  q: '¿Cuánto cuesta el envío?',
  a:
    'Depende de la ciudad, el código postal y el peso del pedido. Se cotiza en línea con tu dirección y ves el ' +
    'precio y el plazo de cada paquetería antes de pagar.',
};

const PAYMENT_FAQ = {
  q: '¿Cómo pago?',
  a:
    'En dólares estadounidenses con PayPal: con tu cuenta PayPal o con una tarjeta de crédito o débito ' +
    'internacional, sin crear cuenta en la tienda.',
};

const APPROVED_FAQ = {
  q: '¿Sirven para torneos federados?',
  a:
    'Sí. Los modelos de competición TAUPOC están en la lista de trajes aprobados de World Aquatics, la que ' +
    'exigen las federaciones nacionales y los torneos internacionales. Cada ficha muestra el código de ' +
    'aprobación del modelo.',
};

const TOPIC_LINKS = [
  '/trajes-de-bano-de-competencia',
  '/traje-de-bano-de-competencia-hombre',
  '/traje-de-bano-de-competencia-mujer',
  '/fast-skin',
  '/trajes-homologados-world-aquatics',
];

export const INTL_LANDINGS = {
  competencia: {
    path: '/trajes-de-bano-de-competencia',
    clPath: '/trajes-de-bano-de-competencia',
    title: 'Trajes de baño de competencia homologados World Aquatics',
    description:
      'Trajes de baño de competencia TAUPOC para hombre y mujer, homologados por World Aquatics. Jammers y ' +
      'knee suits con envío a México, Colombia, Perú, Argentina y toda Latinoamérica. Pago en dólares.',
    eyebrow: 'Natación de competencia',
    h1: 'Trajes de baño de competencia',
    intro:
      'Jammers para hombre y knee suits para mujer, hechos para competir: tejido técnico de compresión, baja ' +
      'absorción de agua y homologación World Aquatics. Los enviamos a cualquier país de Latinoamérica y pagas ' +
      'en dólares con PayPal.',
    productsTitle: 'Trajes de competencia disponibles',
    sections: [
      {
        title: 'Qué es un traje de competencia',
        paragraphs: [
          'Un traje de competencia —también llamado fast skin, traje técnico o bañador de competición— comprime ' +
            'el músculo, reduce la vibración y deja pasar menos agua que un traje de entrenamiento. El resultado ' +
            'es menos resistencia al avance y un cuerpo más estable en el agua.',
          'Se usa solo para competir: es más ajustado, más delicado y dura menos que un traje de entrenamiento.',
        ],
      },
      {
        title: 'Jammer o knee suit',
        paragraphs: [
          'El jammer es el traje de competencia de hombre: va de la cintura a la rodilla. El knee suit es el de ' +
            'mujer: cubre del hombro a la rodilla, con espalda abierta o cerrada según el modelo.',
          'Son los dos cortes más largos que permite el reglamento de World Aquatics para piscina.',
        ],
      },
      {
        title: 'Homologación World Aquatics',
        paragraphs: [
          'Para usar un traje en un torneo federado tiene que estar en la lista de trajes aprobados de World ' +
            'Aquatics (antes FINA). Todos los modelos de competición TAUPOC lo están y su código de aprobación ' +
            'aparece en cada ficha.',
        ],
      },
      {
        title: 'Cómo elegir la talla',
        paragraphs: [
          'El traje de competencia se usa más ajustado que uno de entrenamiento. Cada ficha trae la tabla de ' +
            'tallas con cintura, cadera y estatura; si quedas entre dos, escríbenos por WhatsApp antes de comprar.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Qué diferencia hay entre un traje de competencia y uno de entrenamiento?',
        a:
          'El de competencia comprime más, absorbe menos agua y está homologado para torneos. El de entrenamiento ' +
          'es más resistente al cloro y al uso diario, pero no da la misma hidrodinámica.',
      },
      APPROVED_FAQ,
      PAYMENT_FAQ,
      SHIPPING_FAQ,
      {
        q: '¿El precio incluye impuestos de importación?',
        a:
          'No. Si tu país cobra impuestos o aranceles de importación, los cobra la aduana o la paquetería al ' +
          'entregar el pedido.',
      },
    ],
    related: [
      '/traje-de-bano-de-competencia-hombre',
      '/traje-de-bano-de-competencia-mujer',
      '/fast-skin',
      INTL_COUNTRIES_PATH,
    ],
  },

  hombre: {
    path: '/traje-de-bano-de-competencia-hombre',
    clPath: '/traje-de-bano-de-competencia-hombre',
    gender: 'MALE',
    title: 'Jammer de competencia hombre homologado World Aquatics',
    description:
      'Jammers de competencia para hombre TAUPOC, homologados por World Aquatics. Traje de baño de natación ' +
      'de la cintura a la rodilla, con envío a toda Latinoamérica y pago en dólares.',
    eyebrow: 'Hombre',
    h1: 'Jammer de competencia para hombre',
    intro:
      'El jammer es el traje de baño de competencia de hombre: va de la cintura a la rodilla, comprime cuádriceps ' +
      'y glúteos y deja pasar muy poca agua. Los jammers TAUPOC están homologados por World Aquatics para nadar ' +
      'cualquier torneo federado.',
    productsTitle: 'Jammers de competencia',
    sections: [
      {
        title: 'Por qué un jammer',
        paragraphs: [
          'Comparado con un slip o un bañador de entrenamiento, el jammer reduce la resistencia en muslos y ' +
            'cadera y mantiene la posición del cuerpo más alta en el agua. Es el corte que usa la gran mayoría de ' +
            'los nadadores en finales y torneos.',
        ],
      },
      {
        title: 'Talla y ajuste',
        paragraphs: [
          'La talla del jammer se elige por la cintura. Debe quedar firme, sin arrugas y sin que el elástico ' +
            'marque: si al ponértelo cuesta subirlo por los muslos, va bien. Cada ficha tiene su tabla de tallas.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Qué es un jammer?',
        a:
          'Es el traje de baño de competencia de hombre, de la cintura a la rodilla. Es el corte más largo que ' +
          'permite World Aquatics para hombres en piscina.',
      },
      {
        q: '¿Cómo sé mi talla de jammer?',
        a:
          'Mide tu cintura y búscala en la tabla de la ficha. Si estás entre dos tallas, la más chica comprime ' +
          'más; escríbenos y te ayudamos a elegir.',
      },
      APPROVED_FAQ,
      PAYMENT_FAQ,
    ],
    related: ['/traje-de-bano-de-competencia-mujer', '/fast-skin', '/trajes-homologados-world-aquatics', INTL_COUNTRIES_PATH],
  },

  mujer: {
    path: '/traje-de-bano-de-competencia-mujer',
    clPath: '/traje-de-bano-de-competencia-mujer',
    gender: 'FEMALE',
    title: 'Traje de baño de competencia mujer (knee suit) homologado',
    description:
      'Knee suits TAUPOC: traje de baño de competencia para mujer, homologado por World Aquatics. Del hombro a ' +
      'la rodilla, con envío a toda Latinoamérica y pago en dólares.',
    eyebrow: 'Mujer',
    h1: 'Traje de baño de competencia para mujer',
    intro:
      'El knee suit es el traje de competencia de mujer: cubre del hombro a la rodilla, comprime tronco y muslos ' +
      'y reduce la resistencia al avance. Los knee suits TAUPOC están homologados por World Aquatics y llegan a ' +
      'cualquier país de Latinoamérica.',
    productsTitle: 'Knee suits de competencia',
    sections: [
      {
        title: 'Espalda abierta o cerrada',
        paragraphs: [
          'La espalda abierta da más libertad de hombros y se pone más fácil; la cerrada comprime más la zona ' +
            'lumbar. Las dos están permitidas por World Aquatics: elige según tu estilo y comodidad.',
        ],
      },
      {
        title: 'Talla y ajuste',
        paragraphs: [
          'El knee suit se elige por busto, cadera y estatura. Ponérselo toma varios minutos y es normal: un ' +
            'traje de competencia que entra fácil está grande. Cada ficha tiene su tabla de tallas.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Qué es un knee suit?',
        a:
          'Es el traje de baño de competencia de mujer que va del hombro a la rodilla. Es el corte más largo ' +
          'permitido por World Aquatics para mujeres en piscina.',
      },
      {
        q: '¿Cuánto tiempo toma ponerse un knee suit?',
        a:
          'Entre 5 y 15 minutos la primera vez. Hay que subirlo de a poco, con las yemas de los dedos y sin ' +
          'tirar con las uñas.',
      },
      APPROVED_FAQ,
      PAYMENT_FAQ,
    ],
    related: ['/traje-de-bano-de-competencia-hombre', '/fast-skin', '/trajes-homologados-world-aquatics', INTL_COUNTRIES_PATH],
  },

  fastSkin: {
    path: '/fast-skin',
    clPath: '/fast-skin',
    title: 'Fast skin de competencia (fastskin) hombre y mujer',
    description:
      'Fast skin de competencia homologado World Aquatics: jammers y knee suits TAUPOC con envío a toda ' +
      'Latinoamérica y pago en dólares con PayPal.',
    eyebrow: 'Fast skin',
    h1: 'Fast skin de competencia',
    intro:
      'En gran parte de Latinoamérica se le dice "fast skin" a cualquier traje de baño técnico de competencia. ' +
      'Los jammers y knee suits TAUPOC son eso: tejido de compresión, baja absorción de agua y homologación ' +
      'World Aquatics para competir.',
    productsTitle: 'Fast skins disponibles',
    sections: [
      {
        title: 'Qué hace un fast skin',
        paragraphs: [
          'Comprime los músculos, reduce la vibración y repele el agua, así el nadador se desliza con menos ' +
            'resistencia. Por eso se reserva para competir y no para entrenar.',
        ],
      },
      {
        title: 'Cuánto dura',
        paragraphs: [
          'Bien cuidado —enjuagado en agua fría después de cada uso y secado a la sombra— un traje de ' +
            'competencia rinde una temporada completa de torneos.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Fast skin es una marca?',
        a:
          'Fastskin es el nombre de una línea de Speedo, pero en muchos países se usa para cualquier traje técnico ' +
          'de competencia. TAUPOC no es esa línea: es otra marca de trajes de competencia homologados.',
      },
      APPROVED_FAQ,
      PAYMENT_FAQ,
      SHIPPING_FAQ,
    ],
    related: ['/trajes-de-bano-de-competencia', '/traje-de-bano-de-competencia-hombre', '/traje-de-bano-de-competencia-mujer', INTL_COUNTRIES_PATH],
  },

  homologados: {
    path: '/trajes-homologados-world-aquatics',
    clPath: '/trajes-homologados-world-aquatics',
    title: 'Trajes homologados World Aquatics (ex FINA) para natación',
    description:
      'Trajes de natación homologados por World Aquatics (ex FINA) para torneos federados: jammers y knee suits ' +
      'TAUPOC con código de aprobación y envío a toda Latinoamérica.',
    eyebrow: 'World Aquatics',
    h1: 'Trajes homologados World Aquatics',
    intro:
      'Para nadar un torneo federado el traje tiene que estar en la lista de aprobados de World Aquatics, la ' +
      'federación internacional que antes se llamaba FINA. Todos los trajes de competición TAUPOC lo están.',
    productsTitle: 'Trajes con homologación vigente',
    sections: [
      {
        title: 'Qué controla la homologación',
        paragraphs: [
          'World Aquatics revisa el corte, el espesor, la flotabilidad y la permeabilidad del tejido. Un traje ' +
            'aprobado lleva una etiqueta con el logo de World Aquatics y un código que se puede buscar en su lista ' +
            'oficial.',
        ],
        bullets: [
          'Hombre: de la cintura hasta la rodilla como máximo.',
          'Mujer: sin cubrir el cuello ni pasar de los hombros, hasta la rodilla como máximo.',
          'Sin cierres ni elementos que ayuden a flotar.',
        ],
      },
      {
        title: 'Cómo verificar un traje',
        paragraphs: [
          'Cada ficha de la tienda muestra el código de aprobación del modelo. Con ese código puedes buscarlo en ' +
            'la lista pública de World Aquatics.',
        ],
      },
    ],
    faq: [
      {
        q: '¿World Aquatics es lo mismo que FINA?',
        a: 'Sí. FINA cambió su nombre a World Aquatics en 2022; las homologaciones siguen vigentes con el nuevo nombre.',
      },
      {
        q: '¿Necesito traje homologado para un torneo máster o escolar?',
        a:
          'En torneos federados y másters sí. En torneos escolares depende del reglamento de cada organizador, ' +
          'pero un traje homologado sirve siempre.',
      },
      PAYMENT_FAQ,
      SHIPPING_FAQ,
    ],
    related: ['/trajes-de-bano-de-competencia', '/fast-skin', INTL_COUNTRIES_PATH],
  },
} satisfies Record<string, IntlLanding>;

/** Página de cada país, con su vocabulario. */
export function intlCountryLanding(c: Country): IntlLanding {
  const otros = c.alsoSearched.join(' o ');
  return {
    path: intlCountryPath(c),
    countryCode: c.code,
    title: `${cap(c.term)} en ${c.name} · Homologado World Aquatics`,
    description:
      `${cap(c.termPlural)} TAUPOC homologados por World Aquatics con envío ${c.toName}: jammers para hombre y ` +
      `knee suits para mujer. Pago en dólares con PayPal, entrega en ${c.cities[0]} y todo ${c.name}.`,
    eyebrow: `Envíos ${c.toName}`,
    h1: `${cap(c.term)} con envío ${c.toName}`,
    intro:
      `Jammers para hombre y knee suits para mujer TAUPOC, homologados por World Aquatics, con entrega en ` +
      `${c.cities.join(', ')} y cualquier ciudad de ${c.name}. Si buscas ${c.term}, ${otros} o un fast skin ` +
      'para tu próximo torneo, compras acá mismo: el envío se cotiza con tu dirección y pagas en dólares.',
    productsTitle: `${cap(c.termPlural)} con envío ${c.toName}`,
    parent: { name: 'Envíos por país', href: INTL_COUNTRIES_PATH },
    sections: [
      {
        title: `Cómo llega tu pedido ${c.toName}`,
        paragraphs: [
          `Al elegir ${c.name} en el checkout cotizamos el envío con las paqueterías internacionales que ` +
            `despachan ${c.toName} (FedEx y DHL, según tu dirección). Ves cada opción con su precio y plazo ` +
            'antes de pagar, y el número de seguimiento te llega por correo cuando despachamos.',
        ],
        bullets: [
          'Busca tu dirección o escríbela con tu código postal.',
          'Elige la paquetería: la más económica viene marcada.',
          'Paga con PayPal, con tu cuenta o con tarjeta.',
        ],
      },
      {
        title: 'Precio en dólares',
        paragraphs: [
          `Todos los precios están en dólares estadounidenses y se cobran con PayPal: no necesitas una tarjeta ` +
            `especial ni cuenta en la tienda para comprar desde ${c.name}.`,
        ],
      },
      {
        title: `${cap(c.term)} homologado para competir`,
        paragraphs: [
          `Los modelos de competición TAUPOC están en la lista de aprobados de World Aquatics, la que aplica la ` +
            `federación de natación de ${c.name} en sus torneos. El código de aprobación está en cada ficha.`,
          'Jammer para hombre, de la cintura a la rodilla; knee suit para mujer, del hombro a la rodilla.',
        ],
      },
      {
        title: 'Impuestos y aduana',
        paragraphs: [
          `El precio del envío no incluye impuestos ni aranceles de importación de ${c.name}. Si corresponden, ` +
            'los cobra la aduana o la paquetería al entregar, según las reglas del país.',
        ],
      },
    ],
    faq: [
      {
        q: `¿Hacen envíos ${c.toName}?`,
        a:
          `Sí, con FedEx o DHL a ${c.cities.join(', ')} y cualquier ciudad de ${c.name}. En el checkout eliges ` +
          `${c.name} y ves las opciones para tu dirección.`,
      },
      { q: `¿Cuánto cuesta el envío ${c.toName}?`, a: SHIPPING_FAQ.a },
      { q: `¿Cómo pago desde ${c.name}?`, a: PAYMENT_FAQ.a },
      {
        q: `¿El ${c.term} sirve para torneos en ${c.name}?`,
        a:
          'Sí. Los modelos de competición TAUPOC están aprobados por World Aquatics, el reglamento que siguen las ' +
          'federaciones nacionales. El código de cada modelo aparece en su ficha.',
      },
      {
        q: '¿Tengo que pagar impuestos al recibirlo?',
        a:
          `Puede ser. Los impuestos y aranceles los define ${c.name} y los cobra la aduana o la paquetería en la ` +
          'entrega. No están incluidos en el precio.',
      },
    ],
    related: [
      INTL_COUNTRIES_PATH,
      ...COUNTRIES.filter((o) => o.slug !== c.slug)
        .slice(0, 4)
        .map(intlCountryPath),
      '/traje-de-bano-de-competencia-hombre',
      '/traje-de-bano-de-competencia-mujer',
    ],
  };
}

export const INTL_COUNTRIES_LANDING: IntlLanding = {
  path: INTL_COUNTRIES_PATH,
  title: 'Trajes de baño de competencia con envío a Latinoamérica',
  description:
    'Trajes de baño de competencia TAUPOC homologados por World Aquatics con envío a México, Colombia, ' +
    'Venezuela, Ecuador, Perú, Argentina y toda Latinoamérica. Pago en dólares con PayPal.',
  eyebrow: 'Envíos por país',
  h1: 'Trajes de competencia con envío a toda Latinoamérica',
  intro:
    'Jammers y knee suits TAUPOC homologados por World Aquatics, con entrega en México, Colombia, Ecuador, ' +
    'Perú, Argentina y el resto de Latinoamérica. El envío se cotiza con tu dirección y pagas en dólares.',
  productsTitle: 'Trajes de competencia con envío internacional',
  sections: [
    {
      title: 'Cómo comprar',
      paragraphs: [
        'En el checkout eliges tu país, buscas tu dirección y cotizamos el envío con las paqueterías ' +
          'internacionales que llegan a tu ciudad.',
      ],
      bullets: [
        'Envío por FedEx o DHL, con número de seguimiento.',
        'Pago en dólares con PayPal: cuenta PayPal o tarjeta internacional.',
        'Ves el precio y el plazo de cada paquetería antes de pagar.',
      ],
    },
    {
      title: 'Cómo se dice en cada país',
      paragraphs: ['Es el mismo traje; cambia el nombre:'],
      bullets: COUNTRIES.map((c) => `${c.name}: ${c.term}`),
    },
  ],
  faq: [
    {
      q: '¿A qué países envían?',
      a:
        'A toda Latinoamérica y a otros países donde operan FedEx y DHL. En el checkout eliges tu país y ves las ' +
        'opciones para tu dirección.',
    },
    { q: '¿En qué moneda pago?', a: 'En dólares estadounidenses, con PayPal. Antes de pagar ves el total exacto.' },
    {
      q: '¿El envío incluye impuestos de importación?',
      a: 'No. Si tu país los cobra, los cobra la aduana o la paquetería al entregar el pedido.',
    },
  ],
  related: [...COUNTRIES.map(intlCountryPath), ...TOPIC_LINKS],
};

/** Todas las páginas de aterrizaje, para el sitemap. */
export function allIntlLandings(): IntlLanding[] {
  return [...Object.values(INTL_LANDINGS), INTL_COUNTRIES_LANDING, ...COUNTRIES.map(intlCountryLanding)];
}

/** Texto de los enlaces entre páginas. */
export const INTL_LANDING_LINKS: Record<string, string> = {
  '/trajes-de-bano-de-competencia': 'Trajes de competencia',
  '/traje-de-bano-de-competencia-hombre': 'Jammer de hombre',
  '/traje-de-bano-de-competencia-mujer': 'Traje de competencia de mujer',
  '/fast-skin': 'Fast skin',
  '/trajes-homologados-world-aquatics': 'Homologación World Aquatics',
  [INTL_COUNTRIES_PATH]: 'Envíos por país',
  ...Object.fromEntries(COUNTRIES.map((c) => [intlCountryPath(c), `${cap(c.term)} en ${c.name}`])),
};
