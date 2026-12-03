import type { CultureArticle, HairStyleItem } from '../types';

export const HAIR_STYLES_CATALOG: HairStyleItem[] = [
  {
    id: 'low-drop-fade',
    name: 'Low Drop Fade Texturizado',
    category: 'Low Fade',
    estimatedMinutes: 45,
    maintenance: 'Medio',
    retouchDays: 21,
    retouchLabel: 'Cada 3 semanas',
    idealFaces: ['Ovalado', 'Diamante', 'Cuadrado'],
    idealTextures: ['Ondulado', 'Grueso', 'Lacio'],
    recommendedServiceId: 'corte-clasico-fade',
    tagline: 'Caída curva detrás de la oreja + volumen natural arriba',
    description:
      'Degradado bajo que sigue la línea natural del cráneo cayendo hacia la nuca. Conserva peso en los laterales superiores para dar una silueta limpia y elegante.',
    proTip:
      'Usa polvo texturizante o arcilla mate con el cabello seco para levantar capas sin brillo grasoso.',
    chairSpec: {
      fadeType: 'Low Drop Fade en 0.5 o cero limpio sin línea marcada',
      height: 'Bajo — caída curva detrás de la oreja hacia la nuca',
      topLength: 'Largo medio (4-5 cm) texturizado con tijera dentada',
      contour: 'Cerquillo natural limpio y patillas en punta suave',
      beardCare: 'Conexión difuminada en patilla; perfilado recto si usas barba',
    },
    illustration: 'low-fade',
    popular: true,
  },
  {
    id: 'mid-skin-fade',
    name: 'Mid Skin Fade Navaja',
    category: 'Mid Fade',
    estimatedMinutes: 45,
    maintenance: 'Alto',
    retouchDays: 14,
    retouchLabel: 'Cada 2 semanas',
    idealFaces: ['Ovalado', 'Redondo', 'Cuadrado'],
    idealTextures: ['Lacio', 'Grueso', 'Ondulado'],
    recommendedServiceId: 'corte-clasico-fade',
    tagline: 'Contraste brutal a cero con shaver y transición sin líneas',
    description:
      'El clásico urbano de alto impacto. Comienza a la altura de la sien con transición milimétrica hasta piel y parte superior versátil para peinar hacia atrás o al frente.',
    proTip: 'Retoca cada 10-14 días para mantener la navaja fresca y los contornos marcados.',
    chairSpec: {
      fadeType: 'Skin Fade a cero con shaver y transición comprimida',
      height: 'Medio — justo a la altura de la sien y hueso occipital',
      topLength: 'Medio-corto (3-4 cm) con dirección hacia adelante o pompadour ligero',
      contour: 'Frente y sienes definidos a navaja con ángulo marcado',
      beardCare: 'Desvanecido invertido en patilla; línea de cuello a dos dedos',
    },
    illustration: 'mid-fade',
    popular: true,
  },
  {
    id: 'burst-mullet-mx',
    name: 'Modern Burst Mullet',
    category: 'Mullet',
    estimatedMinutes: 50,
    maintenance: 'Medio',
    retouchDays: 21,
    retouchLabel: 'Cada 3 semanas',
    idealFaces: ['Ovalado', 'Diamante', 'Cuadrado'],
    idealTextures: ['Ondulado', 'Rizado', 'Grueso'],
    recommendedServiceId: 'asesoria-imagen-corte',
    tagline: 'Burst fade lateral en arco con caída trasera rebelde y con textura',
    description:
      'El rey del streetwear actual en México: limpio alrededor de las orejas mediante un degradado radial (burst) mientras deja textura viva en coronilla y nuca.',
    proTip: 'Aplica Sea Salt Spray en húmedo y seca con difusor o dedos para activar ondas y rizos.',
    chairSpec: {
      fadeType: 'Burst Fade radial limpio alrededor de la oreja',
      height: 'Arco lateral compacto respetando densidad en nuca',
      topLength: 'Capas desconectadas (5-7 cm) con textura atrás en nuca',
      contour: 'Contorno natural en frente, nuca en V suave o texturizada',
      beardCare: 'Barba corta de 3-5 mm conectada en arco con la patilla',
    },
    illustration: 'mullet',
    popular: true,
  },
  {
    id: 'blowout-taper',
    name: 'Blowout Taper Fade',
    category: 'Taper',
    estimatedMinutes: 45,
    maintenance: 'Bajo',
    retouchDays: 24,
    retouchLabel: 'Cada 3-4 semanas',
    idealFaces: ['Cuadrado', 'Redondo', 'Ovalado'],
    idealTextures: ['Rizado', 'Ondulado', 'Grueso'],
    recommendedServiceId: 'corte-clasico-fade',
    tagline: 'Patillas y nuca limpias sin perder densidad lateral',
    description:
      'Ideal si no quieres rapar todo el costado. Solo se desvanece la zona de patillas y nuca con contornos cuadrados súper afilados a navaja.',
    proTip:
      'Crema hidratante ligera o leave-in para mantener la forma y evitar frizz en climas cálidos como el Istmo.',
    chairSpec: {
      fadeType: 'Low Taper Fade solo en patillas y nuca a cero',
      height: 'Compacto en zona baja manteniendo volumen lateral completo',
      topLength: 'Volumen amplio arriba (5-8 cm) respetando rizo u onda natural',
      contour: 'Cuadrados traseros y sienes bien definidas a navaja',
      beardCare: 'Degradado suave en patilla; bigote y mejillas perfilados',
    },
    illustration: 'taper',
  },
  {
    id: 'french-crop-textured',
    name: 'French Crop + Mid Taper',
    category: 'Crop',
    estimatedMinutes: 45,
    maintenance: 'Bajo',
    retouchDays: 24,
    retouchLabel: 'Cada 3-4 semanas',
    idealFaces: ['Ovalado', 'Cuadrado', 'Diamante'],
    idealTextures: ['Lacio', 'Grueso', 'Ondulado'],
    recommendedServiceId: 'corte-clasico-fade',
    tagline: 'Fleco corto frontal recto o texturizado, cero complicaciones',
    description:
      'Corte europeo adaptado al estilo callejero: puntas trabajadas con tijera de entresacar para textura instantánea y fleco definido que enmarca la mirada.',
    proTip:
      'Despierta, aplica una pizca de cera mate en las yemas y despeina hacia adelante en 30 segundos.',
    chairSpec: {
      fadeType: 'Mid Taper o Low Fade limpio conectado a los laterales',
      height: 'Medio-bajo para conservar estructura compacta',
      topLength: 'Corto texturizado (3 cm) peinado al frente con fleco recto/dentado',
      contour: 'Fleco marcado limpio a tijera o navaja ligera',
      beardCare: 'Barba de 3 días o perfilado geométrico ligero',
    },
    illustration: 'crop',
  },
  {
    id: 'combo-barba-ritual',
    name: 'Skin Fade + Ritual de Barba JRYY',
    category: 'Barba & Ritual',
    estimatedMinutes: 60,
    maintenance: 'Alto',
    retouchDays: 14,
    retouchLabel: 'Cada 2 semanas',
    idealFaces: ['Redondo', 'Ovalado', 'Cuadrado'],
    idealTextures: ['Lacio', 'Ondulado', 'Grueso', 'Rizado'],
    recommendedServiceId: 'combo-jryy-vip',
    tagline: 'Conexión perfecta entre degradado, pómulos definidos y toalla caliente',
    description:
      'Pensado para proyectar mandíbula fuerte y presencia impecable. Incluye degradado conectado a la barba, vapor/toalla caliente, perfilado a navaja e hidratación.',
    proTip:
      'Cepilla la barba hacia abajo con cepillo de cerdas de jabalí y usa 3 gotas de aceite antes de dormir.',
    chairSpec: {
      fadeType: 'Mid o High Skin Fade con transición continua hacia la barba',
      height: 'Medio-alto equilibrado según forma craneal',
      topLength: 'Largo controlado (3-5 cm) con textura o peinado clásico lateral',
      contour: 'Cerquillo frontal nítido y ángulos marcados a navaja',
      beardCare: 'Ritual completo: toalla caliente, rebaje uniforme, pómulos a navaja y línea a 2 dedos',
    },
    illustration: 'beard-ritual',
    popular: true,
  },
];

export const CULTURE_ARTICLES: CultureArticle[] = [
  {
    id: 'calor-istmo-fade',
    category: 'Cuidado en Clima Cálido',
    readTime: '3 min',
    title: 'Cómo hacer que tu Fade y tu Styling duren en el calor de Tehuantepec',
    summary:
      'El sol y la humedad derriten ceras brillantes baratas. Descubre qué fórmulas mate resisten todo el día sin tapar poros.',
    content: [
      'En zonas de calor intenso como el Istmo de Tehuantepec, las pomadas con base petrolato o alto brillo tienden a derretirse con el sudor y aplastar el volumen después de dos horas.',
      'La jugada ganadora es usar pre-stylers ligeros como Sea Salt Spray sobre cabello ligeramente húmedo y sellar con arcilla mate (Matte Clay) o polvo texturizante únicamente en raíces.',
      'Además, lavar el cabello con agua tibia-fría y aplicar protector solar o gorra transpirable cuando estés bajo el sol directo evita irritación en la piel recién rasurada con shaver.',
    ],
    products: ['Arcilla Mate (Matte Clay)', 'Polvo Texturizante Voluminizador', 'Shampoo sin sulfatos'],
    authorHandle: '@jry_yael',
  },
  {
    id: 'ritual-barba-navaja',
    category: 'Barba & Ritual',
    readTime: '4 min',
    title: 'La regla de los dos dedos: dónde marcar la línea del cuello de tu barba',
    summary:
      'El error #1 al rasurarse en casa es subir demasiado la línea del cuello. Aprende la proporción exacta de barbería profesional.',
    content: [
      'Coloca dos dedos justo encima de tu nuez de Adán y traza una curva suave hacia detrás de las orejas siguiendo la sombra natural de tu mandíbula.',
      'Cortar más arriba elimina el soporte visual de la quijada y crea un efecto de papada cuando bajas la mirada.',
      'Antes de pasar la navaja en casa o en el estudio, la toalla caliente abre el poro y ablanda el vello grueso, reduciendo vellos enterrados y enrojecimiento.',
    ],
    products: ['Aceite para barba de jojoba y argán', 'Bálsamo calmante After-Shave', 'Cepillo de jabalí'],
    authorHandle: '@jryyndustyes',
  },
  {
    id: 'visagismo-craneo',
    category: 'Visagismo & Cultura',
    readTime: '3 min',
    title: '¿Low, Mid o High Fade? El secreto está en la forma de tu cabeza y remolinos',
    summary:
      'No todos los degradados favorecen igual. Entiende cómo equilibrar rostro redondo, cuadrado o alargado antes de pedir tu corte.',
    content: [
      'Si tienes rostro redondo o cachetes marcados, un Mid Fade o High Taper con algo de altura arriba alarga visualmente la cara y estiliza el perfil.',
      'Si tu rostro es alargado o diamante, evita rapar demasiado alto: un Low Drop Fade o Taper conserva estructura lateral para no estirar de más tus facciones.',
      'En BARBER STUDIO siempre revisamos tus remolinos en coronilla antes de tocar la máquina para que el corte se acomode solo al crecer.',
    ],
    products: ['Asesoría de Visagismo en silla', 'Crema moldeadora flexible'],
    authorHandle: '@jry_yael',
  },
  {
    id: 'cultura-jryy',
    category: 'Cultura BARBER STUDIO',
    readTime: '2 min',
    title: 'Más que un corte: por qué la barbería es el punto de encuentro del barrio',
    summary:
      'Del ritual clásico de toalla caliente a la nueva ola urbana en Oaxaca y todo México: disciplina, detalle y comunidad.',
    content: [
      'La barbería moderna mexicana fusiona la vieja escuela de la navaja libre con la precisión milimétrica del degradado contemporáneo.',
      'Una buena sesión no es salir rápido: es desconectarte 45 minutos del ruido, escuchar buena música, cuidar tu piel y salir con la seguridad al 100%.',
      'Por eso nació BARBER STUDIO: elevar el estándar local sin perder la esencia cercana del barrio.',
    ],
    products: ['Mascarilla Negra Carbón Activado', 'Tónico refrescante capilar'],
    authorHandle: '@jryyndustyes',
  },
];

export function formatChairSpecNote(style: HairStyleItem): string {
  const s = style.chairSpec;
  return [
    `[Configuración en silla: ${style.name}]`,
    `• Desvanecido: ${s.fadeType}`,
    `• Altura: ${s.height}`,
    `• Largo arriba: ${s.topLength}`,
    `• Contorno/Cerquillo: ${s.contour}`,
    `• Barba: ${s.beardCare}`,
  ].join('\n');
}
