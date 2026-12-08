import type { BarberService, BarbershopProfile, ServiceExtra } from '../types';

export const GALLERY_LIMITS = {
  MAX_PHOTOS_PER_BARBERSHOP: 16,
  MAX_PHOTOS_PER_SERVICE: 3,
} as const;

export const DEFAULT_PLACEHOLDER_IMAGES = {
  coverImage:
    'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1400&q=80',
  logoImage:
    'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=500&q=80',
  barberPortrait:
    'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=800&q=80',
  serviceGallery: [
    'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
  ],
} as const;

/**
 * Configuración oficial base de la plataforma BARBER STUDIO.
 */
export const STUDIO_CONFIG = {
  brandPlatformName: 'BARBER STUDIO',
  defaultSlug: 'soberanos',
  studioName: 'Soberanos Studio',
  sede: 'Santo Domingo Tehuantepec, Oaxaca, México',
  studioInstagram: '@soberanos.tehua',
  studioInstagramUrl: 'https://www.instagram.com/soberanos.tehua/',
  barberName: 'Jry Yael',
  barberHandle: '@jry_yael',
  barberInstagramUrl: 'https://www.instagram.com/jry_yael/',
  address:
    'Calle Josefa Ortiz de Domínguez, junto al Hotel Donaji, Barrio Laborio, Santo Domingo Tehuantepec, Oaxaca.',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Calle+Josefa+Ortiz+de+Dominguez+Hotel+Donaji+Barrio+Laborio+Santo+Domingo+Tehuantepec+Oaxaca',
  phoneDisplay: '971-149-2300',
  whatsappNumberE164: '529711492300',
  whatsappDirectUrl:
    'https://wa.me/529711492300?text=Hola%20Jry%2C%20vengo%20de%20BARBER%20STUDIO%20y%20quiero%20agendar%20o%20cotizar%20un%20corte.',
  whatsappOnlyNotice: 'Solo mensajes de WhatsApp (No llamadas)',
  barberAdminPin: '2026',
  schedule: {
    openHour: 9,
    closeHour: 21,
    closeMinutes: 21 * 60,
    slotStepMinutes: 30,
    closedWeekdays: [0] as number[],
    maxBookingDaysAhead: 30,
    timeSlots: [
      '09:00',
      '09:30',
      '10:00',
      '10:30',
      '11:00',
      '11:30',
      '12:00',
      '12:30',
      '13:00',
      '13:30',
      '14:00',
      '14:30',
      '15:00',
      '15:30',
      '16:00',
      '16:30',
      '17:00',
      '17:30',
      '18:00',
      '18:30',
      '19:00',
      '19:30',
      '20:00',
      '20:30',
    ],
  },
  loyalty: {
    targetStamps: 5,
    rewardTitle: 'Mascarilla Negra o Masaje Capilar Gratis',
    rewardSubtitle: 'Válido en tu 5ta visita en tu barbería favorita de BARBER STUDIO',
  },
} as const;

export const SERVICE_EXTRAS: ServiceExtra[] = [
  {
    id: 'extra-ritual-barba',
    name: 'Ritual de Barba + Toalla Caliente',
    price: 90,
    durationMinutes: 20,
    description: 'Perfilado a navaja, aromaterapia, toalla caliente e hidratación.',
  },
  {
    id: 'extra-mascarilla-negra',
    name: 'Mascarilla Negra (Carbón Activado)',
    price: 70,
    durationMinutes: 15,
    description: 'Limpieza facial profunda con vaporizador y peel-off.',
  },
  {
    id: 'extra-masaje-capilar',
    name: 'Masaje Capilar Relajante',
    price: 50,
    durationMinutes: 10,
    description: 'Masaje craneal descontracturante con tónico refrescante.',
  },
  {
    id: 'extra-diseno-greco',
    name: 'Diseño / Líneas Artísticas',
    price: 60,
    durationMinutes: 15,
    description: 'Trazos geométricos o freestyle limpio a navaja.',
  },
];

export const SERVICES: BarberService[] = [
  {
    id: 'corte-clasico-fade',
    name: 'Corte Clásico / Fade de Precisión',
    shortName: 'Fade de Precisión',
    description:
      'Degradado limpio a navaja o shaver, texturizado superior acorde a tu cráneo y perfilado milimétrico de contornos.',
    durationMinutes: 45,
    price: 180,
    currency: 'MXN',
    badge: 'Más Pedido',
    photos: [
      'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
    ],
    includes: ['Diagnóstico rápido', 'Fade a cero o taper', 'Contornos a navaja', 'Styling final'],
  },
  {
    id: 'combo-jryy-vip',
    name: 'Combo Soberano (Corte + Ritual de Barba + Toalla Caliente)',
    shortName: 'Combo Soberano',
    description:
      'La experiencia insignia: corte de precisión más ritual completo de barba con aromaterapia y toalla caliente.',
    durationMinutes: 60,
    price: 280,
    currency: 'MXN',
    badge: 'VIP',
    photos: [
      'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1593702288056-7927b442d0fa?auto=format&fit=crop&w=900&q=80',
    ],
    excludedExtraIds: ['extra-ritual-barba'],
    includes: [
      'Corte / Fade completo',
      'Toalla caliente con aceites',
      'Perfilado de barba a navaja',
      'Bálsamo hidratante after-shave',
    ],
  },
  {
    id: 'corte-mascarilla-masaje',
    name: 'Corte + Mascarilla Negra (Limpieza Facial) + Masaje Relajante',
    shortName: 'Corte + Mascarilla Negra',
    description:
      'Renovación total: fade limpio combinado con detox facial de carbón activado y masaje craneal descontracturante.',
    durationMinutes: 60,
    price: 260,
    currency: 'MXN',
    badge: 'Detox Total',
    photos: [
      'https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1532710093739-9470acff878f?auto=format&fit=crop&w=900&q=80',
    ],
    excludedExtraIds: ['extra-mascarilla-negra', 'extra-masaje-capilar'],
    includes: [
      'Corte / Fade de precisión',
      'Mascarilla negra peel-off',
      'Vaporizador facial',
      'Masaje capilar relajante',
    ],
  },
  {
    id: 'servicio-domicilio-vip',
    name: 'Servicio a Domicilio (Fade VIP en Ciudad)',
    shortName: 'Fade VIP a Domicilio',
    description:
      'Llevamos la estación profesional hasta la puerta de tu casa con equipo sanitizado.',
    durationMinutes: 75,
    price: 380,
    currency: 'MXN',
    badge: 'A Domicilio',
    photos: [
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
    ],
    requiresAddress: true,
    includes: [
      'Traslado en zona local',
      'Equipo sanitizado profesional',
      'Corte + perfilado a navaja',
      'Acabado con productos premium',
    ],
  },
];

/**
 * Catálogo inicial precargado: 4 barberías completas usando exactamente la misma plantilla
 * (3 barberos con retrato + 3 servicios con 2-3 fotos cada uno <= 16 fotos totales).
 */
export const INITIAL_BARBERSHOPS: BarbershopProfile[] = [
  {
    slug: 'soberanos',
    mode: 'barbershop',
    isSolo: false,
    active: true,
    businessName: 'Soberanos Studio',
    sede: 'Santo Domingo Tehuantepec, Oaxaca, México',
    neighborhood: 'Barrio Laborio',
    address:
      'Calle Josefa Ortiz de Domínguez, junto al Hotel Donaji, Barrio Laborio, Santo Domingo Tehuantepec, Oaxaca.',
    coverImage:
      'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1400&q=80',
    logoImage:
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=500&q=80',
    coordinates: { lat: 16.3238, lng: -95.2412 },
    popularityScore: 99,
    phoneDisplay: '971-149-2300',
    studioInstagram: '@soberanos.tehua',
    adminPin: '2026',
    barbers: [
      {
        id: 'sob-jry',
        name: 'Jry Yael',
        handle: '@jry_yael',
        phone: '9711492300',
        pin: '2026',
        role: 'Jefe / Master Barber',
        accessRole: 'owner',
        specialty: 'Skin Fade, Visagismo & Ritual Imperial',
        photoUrl:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 10,
        closeHour: 20,
        closedWeekdays: [0],
      },
      {
        id: 'sob-mateo',
        name: 'Mateo Villalobos',
        handle: '@mateo_fade',
        phone: '9711492301',
        pin: '1111',
        role: 'Barbero',
        accessRole: 'barber',
        specialty: 'Low Drop Fade & Textura Tijera',
        photoUrl:
          'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 10,
        closeHour: 20,
        closedWeekdays: [0],
      },
      {
        id: 'sob-diego',
        name: 'Diego Castellanos',
        handle: '@diego_razor',
        phone: '9711492302',
        pin: '2222',
        role: 'Barbero',
        accessRole: 'barber',
        specialty: 'Barba Clásica, Taper & Toalla Caliente',
        photoUrl:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 11,
        closeHour: 20,
        closedWeekdays: [0],
      },
    ],
    services: SERVICES.slice(0, 3).map((s) => ({ ...s, includes: [...s.includes] })),
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    slug: 'seoul-fade-club',
    mode: 'barbershop',
    businessName: 'Seoul Fade Club',
    sede: 'Gangnam, Seúl, Corea del Sur',
    neighborhood: 'Gangnam District',
    address: '428 Teheran-ro, Gangnam-gu, Seúl, Corea del Sur.',
    coverImage:
      'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1400&q=80',
    logoImage:
      'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=500&q=80',
    coordinates: { lat: 37.5045, lng: 127.049 },
    popularityScore: 95,
    phoneDisplay: '971-149-2300',
    studioInstagram: '@seoulfadeclub',
    adminPin: '2026',
    barbers: [
      {
        id: 'sfc-minjun',
        name: 'Min-Jun Park',
        handle: '@minjun_kbarber',
        role: 'Jefe / Master Barber',
        specialty: 'K-Barber Two-Block & Down Perm',
        photoUrl:
          'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 10,
        closeHour: 20,
        closedWeekdays: [0],
      },
      {
        id: 'sfc-jihoon',
        name: 'Ji-Hoon Kim',
        handle: '@jihoon_twoblock',
        role: 'Barbero',
        specialty: 'Shadow Perm & Drop Taper',
        photoUrl:
          'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 10,
        closeHour: 20,
        closedWeekdays: [0],
      },
      {
        id: 'sfc-seoyeon',
        name: 'Seo-Yeon Lee',
        handle: '@seoyeon_perm',
        role: 'Barbero',
        specialty: 'Asymmetrical Crop & Styling Mate',
        photoUrl:
          'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 11,
        closeHour: 20,
        closedWeekdays: [0],
      },
    ],
    services: [
      {
        id: 'sfc-twoblock',
        name: 'K-Barber Two-Block + Textura',
        shortName: 'Two-Block K-Barber',
        description:
          'Corte coreano de capas limpias con volumen superior natural y laterales suaves.',
        durationMinutes: 50,
        price: 320,
        currency: 'MXN',
        badge: 'Más Pedido',
        photos: [
          'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80',
        ],
        includes: ['Diagnóstico K-Style', 'Two-Block tijera', 'Styling con volumen'],
      },
      {
        id: 'sfc-downperm',
        name: 'Down Perm + Low Taper',
        shortName: 'Down Perm + Taper',
        description:
          'Control direccional lateral para cabello rebelde combinado con taper limpio en patillas.',
        durationMinutes: 60,
        price: 420,
        currency: 'MXN',
        badge: 'VIP',
        photos: [
          'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
        ],
        includes: ['Down Perm lateral', 'Low Taper a navaja', 'Secado direccional'],
      },
      {
        id: 'sfc-skincare',
        name: 'Ritual Coreano Skin Care + Fade',
        shortName: 'K-Ritual + Fade',
        description:
          'Degradado de precisión acompañado de vaporización facial, mascarilla detox y masaje.',
        durationMinutes: 60,
        price: 390,
        currency: 'MXN',
        badge: 'Detox Total',
        photos: [
          'https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1532710093739-9470acff878f?auto=format&fit=crop&w=900&q=80',
        ],
        includes: ['Fade limpio', 'Limpieza facial K-Care', 'Masaje craneal'],
      },
    ],
    createdAt: '2026-01-02T00:00:00.000Z',
  },
  {
    slug: 'tsar-blade-moscow',
    mode: 'barbershop',
    businessName: 'Tsar & Blade Barbershop',
    sede: 'Tverskaya, Moscú, Rusia',
    neighborhood: 'Tverskoy District',
    address: 'Tverskaya St 14, Tverskoy District, Moscú, Rusia.',
    coverImage:
      'https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=1400&q=80',
    logoImage:
      'https://images.unsplash.com/photo-1593702288056-7927b442d0fa?auto=format&fit=crop&w=500&q=80',
    coordinates: { lat: 55.7617, lng: 37.6088 },
    popularityScore: 93,
    phoneDisplay: '971-149-2300',
    studioInstagram: '@tsarblade.msk',
    adminPin: '2026',
    barbers: [
      {
        id: 'tbm-alexei',
        name: 'Alexei Volkov',
        handle: '@alexei_tsar',
        role: 'Jefe / Master Barber',
        specialty: 'Corte Imperial & Navaja Libre',
        photoUrl:
          'https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 10,
        closeHour: 20,
        closedWeekdays: [0],
      },
      {
        id: 'tbm-dmitri',
        name: 'Dmitri Sokolov',
        handle: '@dmitri_blade',
        role: 'Barbero',
        specialty: 'Executive Contour & Scissor Cut',
        photoUrl:
          'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 10,
        closeHour: 20,
        closedWeekdays: [0],
      },
      {
        id: 'tbm-maksim',
        name: 'Maksim Morozov',
        handle: '@maksim_shave',
        role: 'Barbero',
        specialty: 'Ritual de Barba & Toalla Caliente',
        photoUrl:
          'https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 11,
        closeHour: 20,
        closedWeekdays: [0],
      },
    ],
    services: [
      {
        id: 'tbm-imperial',
        name: 'Corte Imperial Clásico',
        shortName: 'Corte Imperial',
        description:
          'Técnica tradicional europea con tijera sobre peine y degradado elegante en nuca.',
        durationMinutes: 45,
        price: 290,
        currency: 'MXN',
        badge: 'Más Pedido',
        photos: [
          'https://images.unsplash.com/photo-1593702288056-7927b442d0fa?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
        ],
        includes: ['Tijera clásica', 'Perfilado a navaja', 'Tónico tónico capilar'],
      },
      {
        id: 'tbm-ritual',
        name: 'Ritual del Zar (Corte + Barba a Navaja + Toalla)',
        shortName: 'Ritual del Zar',
        description:
          'Sesión insignia moscovita: corte estructurado, doble toalla caliente, espuma de sándalo y navaja.',
        durationMinutes: 60,
        price: 410,
        currency: 'MXN',
        badge: 'VIP',
        photos: [
          'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80',
        ],
        includes: ['Corte completo', 'Toalla caliente doble', 'Barba a navaja'],
      },
      {
        id: 'tbm-barba',
        name: 'Modelado de Barba & Vaporización',
        shortName: 'Modelado de Barba',
        description:
          'Definición geométrica de mandíbula con vaporizador de ozono, aceites y bálsamo.',
        durationMinutes: 40,
        price: 220,
        currency: 'MXN',
        badge: 'Barba Pro',
        photos: [
          'https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=900&q=80',
        ],
        includes: ['Vaporización', 'Perfilado simétrico', 'Aceite esencial'],
      },
    ],
    createdAt: '2026-01-03T00:00:00.000Z',
  },
  {
    slug: 'madrid-navaja-estilo',
    mode: 'barbershop',
    businessName: 'Madrid Navaja & Estilo',
    sede: 'Salamanca, Madrid, España',
    neighborhood: 'Barrio de Salamanca',
    address: 'Calle de Serrano 68, Barrio de Salamanca, Madrid, España.',
    coverImage:
      'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=1400&q=80',
    logoImage:
      'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=500&q=80',
    coordinates: { lat: 40.4296, lng: -3.6869 },
    popularityScore: 91,
    phoneDisplay: '971-149-2300',
    studioInstagram: '@madridnavaja.es',
    adminPin: '2026',
    barbers: [
      {
        id: 'mne-carlos',
        name: 'Carlos Mendoza',
        handle: '@carlos_navaja',
        role: 'Jefe / Master Barber',
        specialty: 'Degradado Español & Barba Tradicional',
        photoUrl:
          'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 10,
        closeHour: 20,
        closedWeekdays: [0],
      },
      {
        id: 'mne-javier',
        name: 'Javier Ortega',
        handle: '@javier_fade',
        role: 'Barbero',
        specialty: 'Mid Skin Fade & French Crop',
        photoUrl:
          'https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 10,
        closeHour: 20,
        closedWeekdays: [0],
      },
      {
        id: 'mne-alejandro',
        name: 'Alejandro Ruiz',
        handle: '@ale_estilo',
        role: 'Barbero',
        specialty: 'Burst Mullet & Visagismo',
        photoUrl:
          'https://images.unsplash.com/photo-1531891437562-4301cf35b7e4?auto=format&fit=crop&w=800&q=80',
        active: true,
        openHour: 11,
        closeHour: 20,
        closedWeekdays: [0],
      },
    ],
    services: [
      {
        id: 'mne-degradado',
        name: 'Degradado Español + Tijera',
        shortName: 'Degradado Español',
        description:
          'Transición limpia con máquina y acabado artesanal a tijera adaptado a tu estilo.',
        durationMinutes: 45,
        price: 250,
        currency: 'MXN',
        badge: 'Más Pedido',
        photos: [
          'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=900&q=80',
        ],
        includes: ['Lavado rápido', 'Fade de precisión', 'Peinado profesional'],
      },
      {
        id: 'mne-barba',
        name: 'Arreglo de Barba Tradicional + Toalla',
        shortName: 'Barba Tradicional',
        description:
          'Ritual madrileño con toalla caliente, rebaje progresivo y perfilado a navaja española.',
        durationMinutes: 40,
        price: 190,
        currency: 'MXN',
        badge: 'Clásico',
        photos: [
          'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1593702288056-7927b442d0fa?auto=format&fit=crop&w=900&q=80',
        ],
        includes: ['Toalla aromática', 'Navaja tradicional', 'Bálsamo hidratante'],
      },
      {
        id: 'mne-salamanca',
        name: 'Experiencia Salamanca Completa',
        shortName: 'Experiencia Salamanca',
        description:
          'Combo completo de corte de autor, arreglo de barba, mascarilla negra y masaje capilar.',
        durationMinutes: 60,
        price: 360,
        currency: 'MXN',
        badge: 'VIP',
        photos: [
          'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1532710093739-9470acff878f?auto=format&fit=crop&w=900&q=80',
          'https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=900&q=80',
        ],
        includes: ['Corte + Barba', 'Mascarilla detox', 'Masaje capilar'],
      },
    ],
    createdAt: '2026-01-04T00:00:00.000Z',
  },
];

export const DEFAULT_BARBERSHOP_PROFILE: BarbershopProfile = INITIAL_BARBERSHOPS[0];

export function getServiceById(
  id: string,
  servicesList: BarberService[] = SERVICES
): BarberService | undefined {
  return servicesList.find((service) => service.id === id) || SERVICES.find((s) => s.id === id);
}

export function getExtraById(id: string): ServiceExtra | undefined {
  return SERVICE_EXTRAS.find((extra) => extra.id === id);
}

export function slugifyBarbershopName(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
}

export function countBarbershopPhotos(
  profile: Pick<BarbershopProfile, 'coverImage' | 'logoImage' | 'barbers' | 'services'>
): number {
  const coverCount = profile.coverImage?.trim() ? 1 : 0;
  const logoCount = profile.logoImage?.trim() ? 1 : 0;
  const barberPhotos = profile.barbers.filter((b) => Boolean(b.photoUrl?.trim())).length;
  const servicePhotos = profile.services.reduce(
    (sum, s) => sum + (Array.isArray(s.photos) ? s.photos.filter((p) => Boolean(p?.trim())).length : 0),
    0
  );
  return coverCount + logoCount + barberPhotos + servicePhotos;
}
