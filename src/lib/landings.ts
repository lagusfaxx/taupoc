import type { Gender } from '@prisma/client';

/**
 * Páginas de aterrizaje para las búsquedas que la tienda no cubría.
 *
 * La gente en Chile no busca "traje de competición": busca "traje de baño de
 * competencia", "para mujer", "para niña". El catálogo con filtros no puede
 * posicionar esas consultas (los filtros van con noindex), así que cada
 * intención tiene su página propia, con texto visible, sus productos y un FAQ
 * que se muestra igual que en el JSON-LD.
 *
 * Todo dato que dependa de la tienda —precios, tallas, códigos— se arma en la
 * plantilla desde la base; acá solo va el texto que no cambia.
 */

export interface LandingSection {
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LandingFaq {
  q: string;
  a: string;
}

export interface Landing {
  path: string;
  /** Título para el `<title>`, sin la marca: la agrega la plantilla del sitio. */
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  intro: string;
  /** Productos que se muestran. Sin género salen todos los trajes. */
  gender?: Gender;
  /** Solo las tallas juveniles: la grilla muestra lo que tiene stock en ellas. */
  sizes?: string[];
  productsTitle: string;
  sections: LandingSection[];
  faq: LandingFaq[];
  /** Enlaces a las otras páginas del grupo, para que se encuentren entre sí. */
  related: string[];
  /** Línea bajo el precio "Desde"; por defecto habla del despacho en Chile. */
  priceNote?: string;
  /** Página padre en la miga de pan, entre Inicio y esta. */
  parent?: { name: string; href: string };
}

export const LANDINGS = {
  // En Chile "fast skin" es el nombre común del traje de competencia: la gente
  // cree que así se llama el traje y lo busca escrito de varias formas. La
  // página habla en esos términos; la mención a Speedo queda solo en el FAQ,
  // para no presentar TAUPOC como su línea Fastskin.
  fastSkin: {
    path: '/fast-skin',
    title: 'Fast skin (fastskin) de competencia hombre y mujer',
    description:
      'Fast skin de competencia homologado World Aquatics: jammers y knee suits TAUPOC con stock en ' +
      'Chile. Tallas 20 a 36.',
    eyebrow: 'Fast skin',
    h1: 'Fast skin: trajes de competencia homologados',
    intro:
      'Fast skin, fastskin o fas skin: así se le dice en Chile al traje de baño de competencia, el jammer de ' +
      'hombre y el knee suit de mujer que se usan para competir. Acá tienes fast skins TAUPOC homologados ' +
      'por World Aquatics, con stock en Chile y el código de aprobación de cada modelo a la vista.',
    productsTitle: 'Fast skins disponibles',
    sections: [
      {
        title: 'Qué es un fast skin',
        paragraphs: [
          'Fast skin significa "piel rápida". Es un traje de competencia de tejido técnico, de baja absorción ' +
            'de agua y con costuras termoselladas, que comprime la musculatura y ordena la posición del cuerpo ' +
            'en el agua. El resultado es menos arrastre en cada brazada y en cada vuelta.',
          'Nadadores, entrenadores y apoderados le dicen fast skin a todos los trajes de competencia, sea cual ' +
            'sea la marca. Lo que define si un fast skin sirve para un torneo federado no es el nombre sino que ' +
            'el modelo esté en la lista de trajes aprobados de World Aquatics.',
        ],
      },
      {
        title: 'Fast skin hombre y fast skin mujer',
        paragraphs: ['La norma de World Aquatics define hasta dónde puede cubrir el traje:'],
        bullets: [
          'Fast skin hombre: el jammer, de la cintura a la rodilla.',
          'Fast skin mujer: el knee suit, cubre el torso sin pasar del hombro ni de la rodilla.',
          'Sin cierres, broches ni piezas rígidas, y sin aportar flotación.',
        ],
      },
      {
        title: 'Fast skin o traje de entrenamiento',
        paragraphs: [
          'Un traje de entrenamiento es de poliéster y aguanta el cloro de todos los días. Un fast skin pierde ' +
            'compresión con el uso, así que se reserva para las carreras: bien cuidado rinde entre 25 y 30 ' +
            'carreras.',
        ],
      },
      {
        title: 'Tech suit, traje técnico, malla de competición: otros nombres',
        paragraphs: [
          'Según el país y el club, el mismo traje se llama de muchas formas. En todos los casos se habla de ' +
            'un traje de compresión homologado para competir:',
        ],
        bullets: [
          'Tech suit o traje técnico de natación, como le dicen entrenadores y nadadores federados.',
          'Traje de compresión o traje de carrera.',
          'Bañador de competición (España) o malla de competición (Argentina y Uruguay).',
          'Enterizo de competencia, knee o "traje largo" para el de mujer; jammer o "short de competencia" ' +
            'para el de hombre.',
        ],
      },
      {
        title: 'Cómo elegir la talla de un fast skin',
        paragraphs: [
          'Mide cintura y cadera y búscalas en la guía de tallas: la talla de la tabla es la que compras. ' +
            'Un fast skin queda ajustado y cuesta ponérselo; eso es normal.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Qué es un fast skin?',
        a:
          'Es como se le dice al traje de natación de competencia: un traje de compresión de tejido técnico, ' +
          'homologado por World Aquatics, que se usa solo para competir.',
      },
      {
        q: '¿Se escribe fast skin o fastskin?',
        a:
          'Se usan las dos, y también fas skin o fass skin. Todas se refieren a lo mismo: el traje de baño de ' +
          'competencia de compresión.',
      },
      {
        q: '¿Fast skin es una marca?',
        a:
          'El nombre viene de la línea Fastskin de Speedo, pero hoy se usa para cualquier traje de competencia. ' +
          'Los trajes TAUPOC son fast skins de otra marca, también homologados por World Aquatics.',
      },
      {
        q: '¿Cuánto dura un fast skin?',
        a:
          'Entre 25 y 30 carreras si se usa solo para competir, se enjuaga en agua fría y se seca a la sombra, ' +
          'extendido.',
      },
      {
        q: '¿Puedo competir en un torneo federado con un fast skin TAUPOC?',
        a:
          'Sí. Cada modelo tiene su código de homologación publicado en la ficha, y puedes verificarlo en la ' +
          'lista oficial de trajes aprobados de World Aquatics.',
      },
    ],
    related: [
      '/traje-de-bano-de-competencia-hombre',
      '/traje-de-bano-de-competencia-mujer',
      '/trajes-de-competencia-juveniles',
      '/como-ponerse-un-traje-de-competencia',
      '/trajes-homologados-world-aquatics',
      '/precio-traje-de-competencia',
      '/como-cuidar-un-traje-de-competencia',
    ],
  },

  competencia: {
    path: '/trajes-de-bano-de-competencia',
    title: 'Trajes de baño de competencia en Chile',
    description:
      'Trajes de baño de competencia homologados por World Aquatics para hombre y mujer. Tallas 20 a 36, ' +
      'despacho a todo Chile.',
    eyebrow: 'Competencia',
    h1: 'Trajes de baño de competencia homologados',
    intro:
      'Un traje de baño de competencia no es un traje de entrenamiento más apretado: es una prenda técnica ' +
      'de compresión, aprobada por World Aquatics, que se usa solo en carrera. Acá tienes los modelos que ' +
      'tenemos en stock en Chile, para hombre y para mujer, con su código de homologación a la vista.',
    productsTitle: 'Trajes de competencia disponibles',
    sections: [
      {
        title: 'Qué hace distinto a un traje de competencia',
        paragraphs: [
          'Los trajes de carrera —también llamados fast skin, traje técnico o traje de compresión— están ' +
            'hechos con tejido de baja absorción de agua y costuras termoselladas. Comprimen la musculatura ' +
            'y ordenan la posición del cuerpo en el agua, lo que reduce el arrastre en cada brazada.',
          'Por eso quedan ajustados aunque elijas tu talla de la tabla, y ponérselos toma unos minutos.',
        ],
      },
      {
        title: 'Jammer para hombre, knee suit para mujer',
        paragraphs: [
          'La norma de World Aquatics define la cobertura. En hombre el traje va del ombligo a la rodilla: es ' +
            'el jammer. En mujer cubre el torso sin pasar del hombro ni de la rodilla: es el knee suit, o ' +
            'traje de pierna larga.',
        ],
        bullets: [
          'Jammer: cintura a rodilla, sin piezas rígidas ni cierres.',
          'Knee suit: espalda abierta o cerrada según el modelo, largo hasta la rodilla.',
          'Ambos sirven para piscina corta, piscina larga y la mayoría de las pruebas de aguas abiertas.',
        ],
      },
      {
        title: 'Por qué importa la homologación',
        paragraphs: [
          'En un campeonato federado el juez árbitro puede revisar el traje antes de la partida. Si el modelo ' +
            'no aparece en la lista pública de trajes aprobados de World Aquatics, el nadador no larga. Todos ' +
            'los trajes de esta página tienen su código de aprobación publicado en la ficha.',
        ],
      },
      {
        title: 'Marcas de trajes de baño de competencia',
        paragraphs: [
          'En la lista de World Aquatics hay modelos de muchas marcas: arena, Speedo, TYR, Mizuno, Jaked, Finis ' +
            'y TAUPOC, entre otras. Lo que importa no es la marca sino que el modelo exacto esté aprobado, que ' +
            'la talla sea la correcta y que puedas reponerlo durante la temporada. TAUPOC usa tejido técnico ' +
            'italiano y construcción termosellada, y nosotros somos su distribuidor oficial en Chile.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Cuánto dura un traje de baño de competencia?',
        a:
          'Bien cuidado, un traje de competición rinde entre 25 y 30 carreras. Se usa solo para competir, ' +
          'se enjuaga en agua fría después de cada uso y se seca a la sombra.',
      },
      {
        q: '¿Qué talla de traje de competencia compro?',
        a:
          'Mide cintura, cadera y estatura y busca la fila que te corresponde en la guía de tallas: esa es tu ' +
          'talla. Si quedas entre dos, escríbenos y te confirmamos.',
      },
      {
        q: '¿Puedo usar un traje de competencia para entrenar?',
        a:
          'No conviene. El tejido de compresión pierde sus propiedades con el cloro y el uso continuo. Para ' +
          'entrenar se usa un traje de poliéster resistente al cloro y el de competencia se guarda para la carrera.',
      },
      {
        q: '¿Hacen envíos a regiones?',
        a:
          'Sí, despachamos a todo Chile. En Santiago también puedes retirar sin costo o recibirlo en el torneo.',
      },
    ],
    related: [
      '/fast-skin',
      '/traje-de-bano-de-competencia-mujer',
      '/traje-de-bano-de-competencia-hombre',
      '/trajes-de-competencia-juveniles',
      '/como-ponerse-un-traje-de-competencia',
      '/trajes-homologados-world-aquatics',
      '/precio-traje-de-competencia',
      '/trajes-de-competencia-santiago',
      '/gorro-de-natacion-de-competencia',
    ],
  },

  mujer: {
    path: '/traje-de-bano-de-competencia-mujer',
    title: 'Traje de baño de competencia mujer — knee suit',
    description:
      'Knee suits de competencia para mujer homologados por World Aquatics. Tallas 20 a 36, también para ' +
      'niñas y juveniles. Envío a todo Chile.',
    eyebrow: 'Competencia mujer',
    h1: 'Traje de baño de competencia para mujer',
    intro:
      'El traje de competencia femenino —el fast skin de mujer— es el knee suit: cubre el torso y llega hasta la rodilla, con ' +
      'tejido de compresión y costuras termoselladas. Todos los modelos de esta página están homologados ' +
      'por World Aquatics y se pueden usar en cualquier campeonato federado.',
    gender: 'FEMALE',
    productsTitle: 'Knee suits de competencia para mujer',
    sections: [
      {
        title: 'Cómo elegir un knee suit',
        paragraphs: [
          'Lo primero es la talla, no el color. Busca tus medidas en la guía de tallas y compra esa talla. Con ' +
            'la talla correcta el traje no forma pliegues en la espalda ni deja entrar agua por las piernas al ' +
            'tirarse.',
          'Después mira el corte de la espalda y los tirantes. Un traje de espalda abierta da más movilidad de ' +
            'hombros; uno de espalda cerrada comprime más el torso.',
        ],
      },
      {
        title: 'Para niñas y juveniles',
        paragraphs: [
          'Las tallas parten en la 20, pensada para una estatura de 120 cm, así que también sirven para niñas ' +
            'que empiezan a competir en categorías infantiles y juveniles. En un primer traje de carrera ' +
            'recomendamos bajar solo una talla: la compresión cuesta más a esa edad.',
        ],
      },
      {
        title: 'Cuándo usarlo',
        paragraphs: [
          'Solo en competencia. El tejido técnico se desgasta con el cloro, así que para entrenar usa un traje ' +
            'de entrenamiento y guarda el knee suit para las pruebas que importan.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Qué es un knee suit?',
        a:
          'Es el traje de competencia femenino de pierna larga: cubre el torso y llega hasta la rodilla. Es el ' +
          'largo máximo que permite World Aquatics para mujeres.',
      },
      {
        q: '¿Cuánto me demoro en ponerme un knee suit?',
        a:
          'La primera vez, entre 10 y 15 minutos. Se sube por tramos cortos, con las palmas abiertas y las ' +
          'uñas cortas o con guantes de algodón para no dañar el tejido.',
      },
      {
        q: '¿Sirve para una niña de 10 a 12 años?',
        a:
          'Sí: según la tabla oficial, la talla 20 es para unos 120 cm de estatura, la 22 para 130 cm y la 24 ' +
          'para 140 cm. Revisa pecho, cintura y cadera en la guía de tallas antes de comprar.',
      },
      {
        q: '¿Puedo cambiar la talla?',
        a:
          'Sí, tienes 10 días corridos desde que lo recibes, con el traje sin uso y con su etiqueta. En la ' +
          'Región Metropolitana el cambio es sin costo.',
      },
    ],
    related: [
      '/fast-skin',
      '/trajes-de-bano-de-competencia',
      '/traje-de-bano-de-competencia-hombre',
      '/trajes-de-competencia-juveniles',
      '/como-ponerse-un-traje-de-competencia',
      '/traje-de-competencia-natacion-master',
      '/precio-traje-de-competencia',
    ],
  },

  hombre: {
    path: '/traje-de-bano-de-competencia-hombre',
    title: 'Traje de baño de competencia hombre — jammer',
    description:
      'Jammers de competencia para hombre homologados por World Aquatics. Tallas 20 a 36 con stock en Chile ' +
      'y despacho a todo el país.',
    eyebrow: 'Competencia hombre',
    h1: 'Traje de baño de competencia para hombre',
    intro:
      'En natación masculina el traje de competencia —el fast skin de hombre— es el jammer: va de la cintura a la rodilla, comprime ' +
      'la musculatura y reduce el arrastre. Todos los modelos de esta página están homologados por World ' +
      'Aquatics y tienen stock en Chile.',
    gender: 'MALE',
    productsTitle: 'Jammers de competencia para hombre',
    sections: [
      {
        title: 'Jammer de competencia o de entrenamiento',
        paragraphs: [
          'Un jammer de entrenamiento es de poliéster y aguanta el cloro de todos los días. El de competencia ' +
            'usa tejido técnico de baja absorción y costuras termoselladas: pesa menos mojado, comprime y está ' +
            'aprobado por World Aquatics para campeonatos federados.',
        ],
      },
      {
        title: 'La talla correcta',
        paragraphs: [
          'Mide tu cintura y busca la fila que te corresponde en la guía de tallas: esa es tu talla. El jammer ' +
            'queda ajustado y cuesta subirlo por los muslos; es lo esperable en un traje de compresión.',
        ],
      },
      {
        title: 'Para juveniles',
        paragraphs: [
          'La talla 20 es para unos 120 cm de estatura, así que también sirve para nadadores infantiles y ' +
            'juveniles que empiezan a competir.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Qué es un jammer?',
        a:
          'Es el traje de competencia masculino que va de la cintura a la rodilla. Es el largo máximo que ' +
          'permite World Aquatics para hombres.',
      },
      {
        q: '¿Cuántas carreras dura un jammer de competencia?',
        a:
          'Entre 25 y 30 carreras si se usa solo para competir, se enjuaga en agua fría y se seca a la sombra.',
      },
      {
        q: '¿Puedo cambiar la talla?',
        a:
          'Sí, tienes 10 días corridos desde que lo recibes, con el traje sin uso y con su etiqueta. En la ' +
          'Región Metropolitana el cambio es sin costo.',
      },
    ],
    related: [
      '/fast-skin',
      '/trajes-de-bano-de-competencia',
      '/traje-de-bano-de-competencia-mujer',
      '/trajes-de-competencia-juveniles',
      '/como-ponerse-un-traje-de-competencia',
      '/traje-de-competencia-natacion-master',
      '/precio-traje-de-competencia',
    ],
  },

  juveniles: {
    path: '/trajes-de-competencia-juveniles',
    title: 'Trajes de competencia para niñas, niños y juveniles',
    description:
      'Trajes de baño de competencia para niñas, niños y juveniles desde 120 cm de estatura. Homologados ' +
      'World Aquatics, tallas 20 a 24.',
    eyebrow: 'Infantil y juvenil',
    h1: 'Trajes de competencia para niñas, niños y juveniles',
    intro:
      'Las primeras competencias federadas piden lo mismo que las de adultos: un traje homologado por World ' +
      'Aquatics. Nuestras tallas parten en la 20, para estaturas desde 120 cm, así que los nadadores ' +
      'infantiles y juveniles pueden competir con el mismo traje que los adultos.',
    sizes: ['20', '22', '24'],
    productsTitle: 'Con stock en tallas 20 a 24',
    sections: [
      {
        title: 'Cuándo comprar el primer traje de competencia',
        paragraphs: [
          'Cuando el nadador ya compite en campeonatos federados y las pruebas se deciden por décimas. Antes ' +
            'de eso, un buen traje de entrenamiento es suficiente.',
          'Para un primer traje de carrera recomendamos bajar solo una talla respecto de la talla de cuerpo: a ' +
            'esa edad la compresión cuesta más y un traje demasiado chico se rompe al ponerlo.',
        ],
      },
      {
        title: 'Tallas juveniles',
        paragraphs: [
          'Estatura de referencia según la tabla oficial de TAUPOC. Lo que define la talla son las medidas: ' +
            'revisa la guía de tallas para pecho, cintura y cadera.',
        ],
        bullets: [
          'Talla 20 (3XS): estatura de 120 cm, cintura de 50 a 55 cm.',
          'Talla 22 (2XS): estatura de 130 cm, cintura de 55 a 60 cm.',
          'Talla 24 (XS): estatura de 140 cm, cintura de 60 a 65 cm.',
        ],
      },
      {
        title: 'Para apoderados',
        paragraphs: [
          'Un traje de competencia se usa solo en carrera, se enjuaga en agua fría y se seca a la sombra. Así ' +
            'dura una temporada completa. Si el club compra para varios nadadores, tenemos precios por volumen ' +
            'desde 10 unidades.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Desde qué edad se usa un traje de competencia?',
        a:
          'No hay una edad fija: depende de la estatura y de si el nadador ya compite. La talla 20 está pensada ' +
          'para unos 120 cm de estatura.',
      },
      {
        q: '¿Los trajes juveniles están homologados?',
        a:
          'Sí. La homologación de World Aquatics es por modelo, y vale para todas sus tallas, incluidas las ' +
          'juveniles.',
      },
      {
        q: '¿Qué pasa si el traje le queda chico?',
        a:
          'Tienes 10 días corridos para cambiar la talla, con el traje sin uso y con su etiqueta. En la ' +
          'Región Metropolitana el cambio es sin costo.',
      },
    ],
    related: [
      '/traje-de-bano-de-competencia-mujer',
      '/traje-de-bano-de-competencia-hombre',
      '/trajes-de-bano-de-competencia',
      '/clubes',
      '/trajes-homologados-world-aquatics',
      '/como-cuidar-un-traje-de-competencia',
    ],
  },

  ponerse: {
    path: '/como-ponerse-un-traje-de-competencia',
    title: 'Cómo ponerse un traje de baño de competencia',
    description:
      'Paso a paso para ponerse un traje de competencia sin romperlo: preparación, piernas, cadera y torso. ' +
      'Tiempos y errores comunes.',
    eyebrow: 'Guía',
    h1: 'Cómo ponerse un traje de baño de competencia',
    intro:
      'La mayoría de los trajes de competencia se rompen al ponérselos, no nadando. Un traje de compresión ' +
      'bien elegido cuesta ponérselo: es normal que tome entre 10 y 15 minutos la primera vez. Estos son los ' +
      'pasos para hacerlo sin dañar el tejido.',
    productsTitle: 'Trajes de competencia',
    sections: [
      {
        title: 'Antes de empezar',
        paragraphs: ['Prepárate con tiempo: no lo hagas en el último llamado a la cámara de llamados.'],
        bullets: [
          'Uñas cortas o guantes de algodón: las uñas rompen el bonding de las costuras.',
          'Piel seca: con la piel mojada el tejido se pega y cuesta más subirlo.',
          'Siéntate: ponérselo de pie y sin apoyo termina en tirones.',
        ],
      },
      {
        title: 'Paso a paso',
        paragraphs: [
          'Entra con una pierna a la vez, sin apuro. Sube el tejido con las palmas abiertas, en tramos de unos ' +
            'cinco centímetros, alternando pierna derecha e izquierda. Nunca tires desde el borde ni desde las ' +
            'costuras.',
          'Cuando el borde de la pierna llegue a su lugar —justo sobre la rodilla— sigue con la cadera y la ' +
            'cintura. En el knee suit, sube el torso de a poco y pasa un brazo a la vez por los tirantes.',
          'Al final, acomoda el tejido desde abajo hacia arriba para eliminar pliegues. Un pliegue es agua que ' +
            'entra y arrastre que suma.',
        ],
      },
      {
        title: 'Errores comunes',
        paragraphs: ['Lo que más rompe trajes:'],
        bullets: [
          'Tirar del borde de la pierna o de los tirantes.',
          'Ponérselo apurado, de pie y sin apoyo.',
          'Comprar una talla más chica que la de la tabla.',
          'Lavarlo con agua caliente o secarlo al sol.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Cuánto se demora uno en ponerse un traje de competencia?',
        a:
          'Entre 10 y 15 minutos la primera vez. Con práctica se hace más rápido, pero siempre conviene ' +
          'hacerlo con tiempo antes de la prueba.',
      },
      {
        q: '¿Es normal que cueste tanto ponérselo?',
        a:
          'Sí. Un traje de compresión queda ajustado aunque sea tu talla. Tómate el tiempo y sube el tejido de a ' +
          'poco con las palmas abiertas.',
      },
      {
        q: '¿Cómo se cuida después de la carrera?',
        a:
          'Enjuágalo en agua fría sin jabón, sécalo a la sombra, extendido. Así rinde entre 25 y 30 ' +
          'carreras.',
      },
    ],
    related: [
      '/fast-skin',
      '/guia-de-tallas',
      '/trajes-de-bano-de-competencia',
      '/traje-de-bano-de-competencia-mujer',
      '/traje-de-bano-de-competencia-hombre',
      '/como-cuidar-un-traje-de-competencia',
      '/traje-de-competencia-natacion-master',
    ],
  },
  // "Traje homologado FINA" sigue siendo la búsqueda más común: la federación
  // se llama World Aquatics desde diciembre de 2022, pero nadie lo busca así.
  homologados: {
    path: '/trajes-homologados-world-aquatics',
    title: 'Trajes homologados FINA / World Aquatics',
    description:
      'Qué es un traje homologado FINA / World Aquatics y cómo verificar su código en la lista de aprobados. ' +
      'Jammers y knee suits aprobados en Chile.',
    eyebrow: 'Homologación',
    h1: 'Trajes homologados World Aquatics (ex FINA)',
    intro:
      'Para competir en un torneo federado el traje tiene que estar en la lista de trajes aprobados de World ' +
      'Aquatics, la federación internacional que hasta 2022 se llamaba FINA. Por eso muchos todavía lo buscan ' +
      'como "traje homologado FINA" o "FINA approved". Todos los trajes de competencia que vendemos están ' +
      'aprobados y su código está publicado en la ficha.',
    productsTitle: 'Trajes aprobados con stock en Chile',
    sections: [
      {
        title: 'FINA o World Aquatics: es lo mismo',
        paragraphs: [
          'En diciembre de 2022 la FINA cambió su nombre a World Aquatics. El reglamento de trajes de baño y la ' +
            'lista de modelos aprobados siguieron igual. Un traje con la etiqueta "FINA Approved" o "World ' +
            'Aquatics Approved" está homologado mientras su código siga en la lista vigente.',
        ],
      },
      {
        title: 'Qué exige el reglamento',
        paragraphs: ['Desde 2010 las reglas de trajes para competencias en piscina son estas:'],
        bullets: [
          'Hombre: del ombligo hasta la rodilla como máximo. Es el jammer.',
          'Mujer: sin cubrir cuello ni hombros y sin pasar de la rodilla. Es el knee suit.',
          'Solo tejido textil: los trajes de poliuretano o neopreno de piscina quedaron prohibidos.',
          'Sin cierres ni piezas que ayuden a flotar.',
          'Una sola pieza por nadador, sin capas superpuestas.',
        ],
      },
      {
        title: 'Cómo verificar si un traje está homologado',
        paragraphs: [
          'Cada modelo aprobado tiene un código único que aparece en la etiqueta del traje y en la lista pública ' +
            'de World Aquatics. Busca ese código en la lista: si aparece con la marca y el modelo correctos, el ' +
            'traje es válido para competir.',
          'En nuestras fichas el código está a la vista: el R-SKIN Jammer es TA146514 y el R-SKIN Knee Suit es ' +
            'TA224135. Desconfía de un traje "de competencia" que no muestre su código: puede ser una réplica o un ' +
            'traje de entrenamiento con apariencia técnica.',
        ],
      },
      {
        title: 'Qué pasa si compites con un traje no aprobado',
        paragraphs: [
          'El juez árbitro puede revisar los trajes antes de la partida. Con un traje que no está en la lista el ' +
            'nadador no larga o su marca no se valida. En torneos escolares, máster o infantiles las bases pueden ' +
            'tener reglas propias: revísalas antes de comprar.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Qué significa que un traje esté homologado FINA?',
        a:
          'Que el modelo fue aprobado por World Aquatics (ex FINA) y aparece en su lista pública de trajes. Solo ' +
          'esos trajes se pueden usar en competencias que siguen su reglamento.',
      },
      {
        q: '¿Dónde veo el código de homologación de mi traje?',
        a:
          'En la etiqueta del traje, junto al logo de aprobación. En nuestra tienda también está en la ficha de ' +
          'cada modelo.',
      },
      {
        q: '¿Un traje homologado sirve para cualquier torneo en Chile?',
        a:
          'Sirve para las competencias que siguen el reglamento de World Aquatics, que son la gran mayoría. Si el ' +
          'torneo tiene bases propias, por ejemplo categorías infantiles, revisa qué permiten.',
      },
      {
        q: '¿El gorro también tiene que estar homologado?',
        a:
          'No. La homologación aplica al traje de baño. El gorro y los lentes son libres, salvo publicidad o ' +
          'diseños que las bases del torneo restrinjan.',
      },
    ],
    related: [
      '/trajes-de-bano-de-competencia',
      '/fast-skin',
      '/traje-de-bano-de-competencia-mujer',
      '/traje-de-bano-de-competencia-hombre',
      '/precio-traje-de-competencia',
    ],
  },

  precio: {
    path: '/precio-traje-de-competencia',
    title: 'Precio de traje de competencia y fast skin',
    description:
      'Cuánto cuesta un traje de competencia en Chile, qué explica el precio y cómo pagarlo en cuotas. ' +
      'Jammers y knee suits homologados con stock.',
    eyebrow: 'Precios',
    h1: 'Precio de un traje de competencia en Chile',
    intro:
      'Un traje de competencia homologado cuesta bastante más que uno de entrenamiento, y con razón: es una ' +
      'prenda técnica de compresión hecha para pocas carreras importantes. Acá tienes los precios actuales de ' +
      'nuestros jammers y knee suits, qué hay detrás de ese valor y cómo sacarle el máximo.',
    productsTitle: 'Precios actuales',
    priceNote: 'Precio en pesos chilenos, IVA incluido · Hasta en cuotas con Mercado Pago',
    sections: [
      {
        title: 'Qué explica el precio de un fast skin',
        paragraphs: ['Tres cosas hacen la diferencia con un traje común:'],
        bullets: [
          'Tejido técnico de baja absorción de agua y alta compresión, que mantiene su forma mojado.',
          'Construcción termosellada: costuras pegadas en vez de cosidas, que no rozan ni dejan entrar agua.',
          'Homologación de World Aquatics: el modelo pasa por pruebas y queda en la lista de trajes aprobados.',
        ],
      },
      {
        title: 'Jammer o knee suit: por qué cuestan distinto',
        paragraphs: [
          'El knee suit de mujer cubre el torso y las piernas, lleva más tejido, más paneles y tirantes, así que ' +
            'siempre cuesta más que el jammer de hombre, que va de la cintura a la rodilla.',
        ],
      },
      {
        title: 'Precio por carrera',
        paragraphs: [
          'Bien cuidado, un traje de competencia rinde entre 25 y 30 carreras. Si lo usas solo en los torneos ' +
            'importantes, te dura una temporada completa o más. Usarlo para entrenar es la forma más rápida de ' +
            'perder lo que pagaste.',
        ],
      },
      {
        title: 'Trajes de competencia baratos: qué revisar',
        paragraphs: [
          'Un traje muy por debajo del precio normal puede ser una réplica, un modelo de entrenamiento o uno ' +
            'que no está homologado. Antes de comprar revisa que tenga código de aprobación de World Aquatics y ' +
            'que el vendedor pueda cambiarte la talla si no te queda.',
          'Para pagar menos sin arriesgar: atento a las ofertas por talla de la tienda, a los cupones de ' +
            'temporada y a la compra por equipo si eres de un club.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Cuánto cuesta un traje de competencia en Chile?',
        a:
          'Los precios actuales de cada modelo están arriba, con IVA incluido. El knee suit de mujer cuesta más ' +
          'que el jammer de hombre porque lleva más tejido y construcción.',
      },
      {
        q: '¿Se puede pagar en cuotas?',
        a:
          'Sí. Con Mercado Pago puedes pagar con crédito en cuotas, débito o saldo. También aceptamos ' +
          'transferencia cuando está habilitada en el checkout.',
      },
      {
        q: '¿Tienen descuento para clubes o equipos?',
        a: 'Sí. Para compras por equipo cotiza desde la página de clubes y te preparamos un precio por volumen.',
      },
      {
        q: '¿El despacho tiene costo?',
        a:
          'Depende de la región y del monto: sobre cierto monto el envío es gratis. En Santiago puedes retirar ' +
          'sin costo en Providencia o recibirlo en el torneo.',
      },
    ],
    related: [
      '/fast-skin',
      '/trajes-homologados-world-aquatics',
      '/clubes',
      '/como-cuidar-un-traje-de-competencia',
      '/guia-de-tallas',
    ],
  },

  master: {
    path: '/traje-de-competencia-natacion-master',
    title: 'Traje de competencia para natación máster',
    description:
      'Trajes de competencia homologados para nadadores máster: jammer y knee suit en tallas adultas, cómo ' +
      'elegir talla y ponérselo sin romperlo. Stock en Chile.',
    eyebrow: 'Natación máster',
    h1: 'Trajes de competencia para natación máster',
    intro:
      'La natación máster en Chile crece cada temporada, y con ella los nadadores adultos que vuelven a ' +
      'competir. Un traje de competencia homologado se nota también a los 40 o a los 60: mejor posición en el ' +
      'agua y menos arrastre en las pruebas que entrenaste todo el año.',
    productsTitle: 'Trajes para nadadores máster',
    sections: [
      {
        title: '¿Vale la pena un fast skin en máster?',
        paragraphs: [
          'Sí, sobre todo en los torneos que marcan tu temporada. La compresión sostiene la cadera alta y ordena ' +
            'el cuerpo en la brazada, algo que en nadadores adultos, con menos horas de agua, ayuda todavía más.',
          'En los campeonatos máster que siguen el reglamento de World Aquatics también se exige traje ' +
            'aprobado. Revisa las bases de cada torneo.',
        ],
      },
      {
        title: 'Elegir la talla con cuerpo adulto',
        paragraphs: [
          'Usa la tabla con tus medidas de cintura, cadera y estatura, no con tu talla de ropa. Si quedas entre ' +
            'dos tallas y buscas comodidad para pruebas largas, escríbenos: te ayudamos a decidir.',
        ],
        bullets: [
          'Tallas adultas del 26 al 36.',
          'El traje queda ajustado aunque sea tu talla: es la compresión trabajando.',
          'Pruébatelo en seco y sin apuro, con las uñas cortas.',
        ],
      },
      {
        title: 'Ponérselo con menos flexibilidad',
        paragraphs: [
          'Siéntate, sube el tejido de a poco con las palmas abiertas y nunca tires de los bordes. Reserva 15 ' +
            'minutos antes de la prueba. En el knee suit, pide ayuda para subir los tirantes al final.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Hay trajes de competencia en tallas grandes?',
        a: 'Sí, el jammer y el knee suit llegan hasta la talla 36. Revisa la guía de tallas con tus medidas.',
      },
      {
        q: '¿Puedo competir en máster con un traje de entrenamiento?',
        a:
          'Sí, un traje de entrenamiento siempre está permitido. Lo que se restringe es el traje técnico no ' +
          'aprobado. El de competencia te da ventaja en las pruebas que más te importan.',
      },
      {
        q: '¿Cuánto me va a durar si compito pocas veces al año?',
        a:
          'Un traje bien cuidado rinde entre 25 y 30 carreras. Con pocos torneos al año, te dura varias ' +
          'temporadas si lo enjuagas en agua fría y lo secas a la sombra.',
      },
    ],
    related: [
      '/fast-skin',
      '/como-ponerse-un-traje-de-competencia',
      '/guia-de-tallas',
      '/traje-de-bano-de-competencia-mujer',
      '/traje-de-bano-de-competencia-hombre',
    ],
  },

  cuidado: {
    path: '/como-cuidar-un-traje-de-competencia',
    title: 'Cómo lavar y cuidar un traje de competencia',
    description:
      'Cómo lavar, secar y guardar un traje de baño de competencia para que dure 25 a 30 carreras. Lo que lo ' +
      'daña: cloro, agua caliente, sol y uso en entrenamiento.',
    eyebrow: 'Cuidado',
    h1: 'Cómo cuidar un traje de competencia',
    intro:
      'Un fast skin no se gasta por las carreras sino por cómo se trata entre una y otra. Con estos cuidados ' +
      'un traje de competencia rinde entre 25 y 30 carreras sin perder compresión.',
    productsTitle: 'Trajes de competencia',
    parent: { name: 'Trajes de competencia', href: '/trajes-de-bano-de-competencia' },
    sections: [
      {
        title: 'Después de cada carrera',
        paragraphs: ['Cinco minutos al salir de la piscina hacen la diferencia:'],
        bullets: [
          'Enjuágalo en agua fría y sin jabón, apenas te lo saques.',
          'No lo estrujes ni lo retuerzas: presiónalo suave con una toalla.',
          'Sécalo extendido, a la sombra, lejos de estufas y del sol directo.',
          'Guárdalo seco, sin doblar los paneles, en una bolsa que respire.',
        ],
      },
      {
        title: 'Lo que lo daña',
        paragraphs: [
          'El cloro, el agua caliente y el sol rompen las fibras elásticas. Por eso no se lava en lavadora, no se ' +
            'usa en la ducha caliente ni en el jacuzzi, y no se usa para entrenar.',
          'Las uñas y los anillos son la otra causa de daño: un rasguño al ponérselo puede abrir el tejido.',
        ],
      },
      {
        title: 'Cuándo cambiarlo',
        paragraphs: [
          'Cuando el tejido se ve brillante o translúcido, cuando deja de comprimir igual o cuando se abre una ' +
            'costura termosellada. Ahí ya no rinde como traje de competencia y pasa a ser uno de entrenamiento.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Cuánto dura un traje de competencia?',
        a: 'Entre 25 y 30 carreras con buen cuidado. Usado para entrenar, mucho menos.',
      },
      {
        q: '¿Se puede lavar en lavadora?',
        a: 'No. Solo enjuague a mano en agua fría, sin jabón ni detergente.',
      },
      {
        q: '¿Puedo usarlo en la mañana y en la tarde del mismo torneo?',
        a: 'Sí. Enjuágalo entre jornadas y déjalo secar a la sombra, extendido.',
      },
      {
        q: '¿Qué hago si se rompe la primera vez que lo uso?',
        a:
          'Escríbenos con fotos. Revisamos si es una falla de fabricación y, si corresponde, lo cambiamos según ' +
          'nuestra política de cambios.',
      },
    ],
    related: [
      '/como-ponerse-un-traje-de-competencia',
      '/fast-skin',
      '/precio-traje-de-competencia',
      '/guia-de-tallas',
    ],
  },

  santiago: {
    path: '/trajes-de-competencia-santiago',
    title: 'Trajes de competencia en Santiago',
    description:
      'Traje de baño de competencia en Santiago: retiro sin costo en Providencia o entrega en el torneo. ' +
      'Despacho a todo Chile.',
    eyebrow: 'Santiago',
    h1: 'Trajes de competencia en Santiago',
    intro:
      'Si nadas en Santiago no tienes que esperar un despacho: compra online y retira sin costo en nuestra ' +
      'oficina de Providencia, o pide que te lo entreguemos en el stand del próximo torneo. Para regiones ' +
      'despachamos a todo Chile.',
    productsTitle: 'Disponibles para retiro en Santiago',
    priceNote: 'Retiro sin costo en Providencia · Despacho a todo Chile',
    sections: [
      {
        title: 'Cómo retirar en Santiago',
        paragraphs: [
          'Elige el retiro en el checkout y paga online. Te contactamos para confirmar el horario y pasas a ' +
            'buscarlo a nuestra oficina de Providencia, sin costo.',
        ],
      },
      {
        title: 'Entrega en el torneo',
        paragraphs: [
          'En los torneos donde tenemos stand puedes elegir recibir tu traje ahí. Es la opción para el que ' +
            'necesita el traje para competir esa misma semana. Elige la opción en el checkout y coordinamos.',
        ],
      },
      {
        title: 'Asesoría de talla antes de comprar',
        paragraphs: [
          'Escríbenos por WhatsApp con tus medidas y te confirmamos la talla antes de pagar. Si igual no te ' +
            'queda, puedes cambiarla.',
        ],
      },
      {
        title: 'Despacho a regiones',
        paragraphs: [
          'Enviamos a todo Chile con Chilexpress, Starken y Correos de Chile: Valparaíso, Viña del Mar, ' +
            'Concepción, La Serena, Antofagasta, Temuco, Puerto Montt y el resto del país. Los plazos se ven ' +
            'en la página de envíos.',
        ],
      },
    ],
    faq: [
      {
        q: '¿Tienen tienda física en Santiago?',
        a:
          'Vendemos online con retiro sin costo en nuestra oficina de Providencia. Compras en la web, te ' +
          'contactamos para confirmar el horario y pasas a buscarlo.',
      },
      {
        q: '¿Puedo probarme el traje antes de comprarlo?',
        a:
          'Te ayudamos a elegir la talla con tus medidas antes de pagar, y si no te queda puedes cambiarla. ' +
          'Revisa las condiciones en cambios y devoluciones.',
      },
      {
        q: '¿Cuánto se demora en llegar a regiones?',
        a: 'Depende de la región y del courier. Los plazos de cada zona están en la página de envíos.',
      },
    ],
    related: [
      '/trajes-de-bano-de-competencia',
      '/envios',
      '/guia-de-tallas',
      '/clubes',
      '/precio-traje-de-competencia',
    ],
  },

  gorro: {
    path: '/gorro-de-natacion-de-competencia',
    title: 'Gorro de natación de competencia',
    description:
      'Gorro de natación de competencia TAUPOC, de perfil domo y sin arrugas. Talla única, en blanco y negro. ' +
      'Despacho a todo Chile.',
    eyebrow: 'Gorros',
    h1: 'Gorro de natación de competencia',
    intro:
      'El gorro es la parte del equipo que más se olvida y la primera que toca el agua en cada salida y cada ' +
      'vuelta. Un gorro de competencia queda liso sobre la cabeza, sin arrugas que generen arrastre, y sujeta ' +
      'los lentes en el clavado.',
    gender: 'UNISEX',
    productsTitle: 'Gorros de competencia',
    priceNote: 'Talla única · Despacho a todo Chile',
    sections: [
      {
        title: 'Gorro de entrenamiento o de competencia',
        paragraphs: [
          'El gorro de entrenamiento se busca resistente y cómodo. El de competencia busca forma: un perfil domo ' +
            'que se ajusta liso a la cabeza, sin pliegues ni bordes que frenen.',
        ],
      },
      {
        title: 'Cómo ponerse el gorro de competencia',
        paragraphs: ['Para que quede liso y no se salga en la salida:'],
        bullets: [
          'Moja el pelo o usa un gorro de tela debajo si tienes pelo largo.',
          'Ábrelo con las dos manos y póntelo de adelante hacia atrás.',
          'Muchos nadadores usan dos gorros: los lentes van entre ambos y no se mueven en el clavado.',
        ],
      },
    ],
    faq: [
      {
        q: '¿El gorro tiene que estar homologado?',
        a: 'No. La homologación de World Aquatics aplica al traje de baño, no al gorro ni a los lentes.',
      },
      {
        q: '¿Qué talla es?',
        a: 'Talla única para adultos y juveniles.',
      },
      {
        q: '¿Cómo lo cuido?',
        a: 'Enjuágalo en agua fría, sécalo a la sombra y guárdalo seco. Evita el sol directo y las superficies calientes.',
      },
    ],
    related: [
      '/trajes-de-bano-de-competencia',
      '/fast-skin',
      '/trajes-homologados-world-aquatics',
      '/como-cuidar-un-traje-de-competencia',
    ],
  },
} satisfies Record<string, Landing>;

/** Nombre corto de cada página para los enlaces cruzados. */
export const LANDING_LINKS: Record<string, string> = {
  '/fast-skin': 'Fast skin de competencia',
  '/trajes-de-bano-de-competencia': 'Trajes de baño de competencia',
  '/traje-de-bano-de-competencia-mujer': 'Traje de competencia mujer',
  '/traje-de-bano-de-competencia-hombre': 'Traje de competencia hombre',
  '/trajes-de-competencia-juveniles': 'Trajes juveniles e infantiles',
  '/como-ponerse-un-traje-de-competencia': 'Cómo ponerse el traje',
  '/trajes-homologados-world-aquatics': 'Trajes homologados World Aquatics (FINA)',
  '/precio-traje-de-competencia': 'Precio de un traje de competencia',
  '/traje-de-competencia-natacion-master': 'Trajes para natación máster',
  '/como-cuidar-un-traje-de-competencia': 'Cómo cuidar el traje',
  '/trajes-de-competencia-santiago': 'Trajes de competencia en Santiago',
  '/gorro-de-natacion-de-competencia': 'Gorro de natación de competencia',
  '/envios': 'Envíos y plazos',
  '/guia-de-tallas': 'Guía de tallas',
  '/clubes': 'Clubes y equipos',
};
