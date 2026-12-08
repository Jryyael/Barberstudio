export type AppointmentStatus = 'pendiente' | 'confirmada' | 'completada' | 'cancelada';

export type StudioMode = 'individual' | 'barbershop';

export type BarberRole = 'Jefe / Master Barber' | 'Barbero';
export type BarberAccessRole = 'owner' | 'barber';

export interface BarberMember {
  id: string;
  barbershopId?: string;
  name: string;
  handle: string;
  phone?: string; // 10 dígitos para acceso en /login
  pin?: string; // 4 dígitos para acceso en /login
  role: BarberRole;
  accessRole?: BarberAccessRole;
  specialty: string;
  photoUrl?: string;
  active: boolean;
  openHour?: number; // ej. 10
  closeHour?: number; // ej. 20
  closedWeekdays?: number[]; // ej. [0]
}

export interface SaasSession {
  barberId: string;
  barberName: string;
  barberPhone: string;
  role: BarberAccessRole;
  barbershopId?: string;
  barbershopSlug: string;
  barbershopName: string;
  isSolo: boolean;
  loggedInAt: string;
}

export interface ServiceExtra {
  id: string;
  name: string;
  price: number;
  durationMinutes: number;
  description: string;
}

export interface BarberService {
  id: string;
  name: string;
  shortName: string;
  description: string;
  durationMinutes: number;
  price: number;
  currency: 'MXN';
  badge?: string;
  photos?: string[]; // Máximo 3 fotos por servicio
  includes: string[];
  requiresAddress?: boolean;
  excludedExtraIds?: string[];
}

export interface ThemeConfig {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  fontHeading: string;
  fontBody: string;
  borderRadius: string;
  heroTitle: string;
  heroSubtitle: string;
  slogan?: string;
  logoUrl: string;
  heroImageUrl: string;
}

export interface BarbershopProfile {
  id?: string;
  slug: string;
  mode: StudioMode;
  isSolo?: boolean;
  active?: boolean;
  businessName: string;
  sede: string;
  neighborhood?: string;
  address: string;
  googleMapsUrl?: string;
  coverImage?: string;
  logoImage?: string;
  themeConfig?: ThemeConfig;
  coordinates?: {
    lat: number;
    lng: number;
  };
  popularityScore?: number;
  phoneDisplay: string;
  studioInstagram: string;
  adminPin: string;
  barbers: BarberMember[];
  services: BarberService[];
  createdAt: string;
}

export type StudioProfile = BarbershopProfile;

export interface Appointment {
  id: string;
  folio: string;
  barbershopSlug: string;
  barbershopName?: string;
  serviceId: string;
  serviceName: string;
  barberId?: string;
  barberName?: string;
  extras: {
    id: string;
    name: string;
    price: number;
    durationMinutes: number;
  }[];
  basePrice: number;
  price: number;
  durationMinutes: number;
  modality: 'estudio' | 'domicilio';
  styleRequested?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm (24h)
  clientName: string;
  clientWhatsapp: string; // 10 digits
  address?: string;
  accessNote?: string;
  notes?: string;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateAppointmentInput {
  barbershopSlug: string;
  serviceId: string;
  barberId?: string;
  extraIds?: string[];
  styleRequested?: string;
  date: string;
  time: string;
  clientName: string;
  clientWhatsapp: string;
  address?: string;
  accessNote?: string;
  notes?: string;
}

export interface BlockedSlot {
  id: string;
  barbershopSlug: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm or "ALL_DAY"
  barberId?: string; // 'ALL' o id específico
  reason: string;
  createdAt: string;
}

export interface LoyaltyState {
  stamps: number; // 0 to targetStamps
  totalVisits: number;
  rewardsUnlocked: number;
  lastRewardCode?: string;
  history: {
    id: string;
    date: string;
    label: string;
    folio?: string;
  }[];
}

export type StyleCategory =
  | 'Todos'
  | 'Low Fade'
  | 'Mid Fade'
  | 'Taper'
  | 'Mullet'
  | 'Crop'
  | 'Barba & Ritual';

export type MaintenanceLevel = 'Bajo' | 'Medio' | 'Alto';

export type FaceShape = 'Ovalado' | 'Cuadrado' | 'Redondo' | 'Diamante';

export type HairTexture = 'Lacio' | 'Ondulado' | 'Rizado' | 'Grueso';

export type HairStyleIllustration =
  | 'low-fade'
  | 'mid-fade'
  | 'taper'
  | 'mullet'
  | 'crop'
  | 'beard-ritual';

export interface ChairOrderSpec {
  fadeType: string;
  height: string;
  topLength: string;
  contour: string;
  beardCare: string;
}

export interface HairStyleItem {
  id: string;
  name: string;
  category: Exclude<StyleCategory, 'Todos'>;
  estimatedMinutes: number;
  maintenance: MaintenanceLevel;
  retouchDays: number;
  retouchLabel: string;
  idealFaces: FaceShape[];
  idealTextures: HairTexture[];
  recommendedServiceId: string;
  tagline: string;
  description: string;
  proTip: string;
  chairSpec: ChairOrderSpec;
  illustration: HairStyleIllustration;
  popular?: boolean;
}

export interface CultureArticle {
  id: string;
  category: string;
  readTime: string;
  title: string;
  summary: string;
  content: string[];
  products: string[];
  authorHandle: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}
