import {
  DEFAULT_BARBERSHOP_PROFILE,
  DEFAULT_PLACEHOLDER_IMAGES,
  GALLERY_LIMITS,
  INITIAL_BARBERSHOPS,
  SERVICES,
  STUDIO_CONFIG,
  countBarbershopPhotos,
  getExtraById,
  getServiceById,
  slugifyBarbershopName,
} from '../config/services';
import { normalizeThemeConfig } from '../config/themes';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Appointment,
  AppointmentStatus,
  BarberMember,
  BarberRole,
  BarberService,
  BarbershopProfile,
  BlockedSlot,
  CreateAppointmentInput,
  LoyaltyState,
  ServiceExtra,
  StudioProfile,
  ThemeConfig,
} from '../types';
import {
  addDaysISO,
  formatCurrencyMXN,
  formatDateHuman,
  formatTime12h,
  getLocalTodayISO,
  isPastDate,
  isPastTimeToday,
  isWeekdayClosed,
  parseLocalISODate,
  timeToMinutes,
} from '../utils/dateUtils';
import { resolveCoordinatesFromQuery } from '../utils/geoUtils';
import { parseInstagramInput } from '../utils/instagramUtils';

const STORAGE_KEYS = {
  BARBERSHOPS: 'barberstudio_barbershops_v2',
  APPOINTMENTS: 'barberstudio_appointments_v1',
  BLOCKED_SLOTS: 'barberstudio_blocked_slots_v1',
  LOYALTY: 'barberstudio_loyalty_v1',
  CLIENT_BOOKING_IDS: 'barberstudio_client_ids_v1',
  LAST_STYLE_RETOUCH: 'barberstudio_last_style_v1',
  SEEDED: 'barberstudio_seeded_v2',
} as const;

export const BOOKING_SYNC_EVENT = 'barberstudio:booking-sync';

interface DbBarbershopRow {
  id?: string | null;
  slug: string;
  mode: string | null;
  name?: string | null;
  is_solo?: boolean | null;
  active?: boolean | null;
  business_name: string | null;
  sede: string | null;
  neighborhood: string | null;
  address: string | null;
  google_maps_url?: string | null;
  cover_image: string | null;
  logo_image: string | null;
  theme_config?: Partial<ThemeConfig> | null;
  lat: number | null;
  lng: number | null;
  popularity_score: number | null;
  phone_display: string | null;
  studio_instagram: string | null;
  admin_pin: string | null;
  created_at: string | null;
}

interface DbBarberRow {
  id: string;
  barbershop_id?: string | null;
  barbershop_slug: string;
  name: string;
  handle: string;
  phone?: string | null;
  pin?: string | null;
  role: string;
  specialty: string;
  photo_url: string | null;
  avatar_url?: string | null;
  active: boolean;
  open_hour: number | null;
  close_hour: number | null;
  closed_weekdays: number[] | null;
  sort_order?: number | null;
}

interface DbBarberServiceRow {
  id: string;
  barbershop_slug: string;
  name: string;
  short_name: string;
  description: string;
  duration_minutes: number;
  price: number;
  currency: string | null;
  badge: string | null;
  photos: string[] | null;
  includes: string[] | null;
  requires_address: boolean | null;
  excluded_extra_ids: string[] | null;
  sort_order?: number | null;
}

interface DbAppointmentRow {
  id: string;
  folio: string;
  barbershop_slug: string;
  barbershop_name: string | null;
  service_id: string;
  service_name: string;
  barber_id: string | null;
  barber_name: string | null;
  extras: Appointment['extras'] | null;
  base_price: number;
  price: number;
  duration_minutes: number;
  modality: 'estudio' | 'domicilio' | null;
  style_requested: string | null;
  date: string;
  time: string;
  client_name: string;
  client_whatsapp: string;
  address: string | null;
  access_note: string | null;
  notes: string | null;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string | null;
}

interface DbBlockedSlotRow {
  id: string;
  barbershop_slug: string;
  date: string;
  time: string;
  barber_id: string | null;
  reason: string;
  created_at: string;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function safeReadJSON<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJSON<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(BOOKING_SYNC_EVENT, { detail: { key } }));
  } catch (err) {
    console.error('Error guardando en localStorage:', err);
  }
}

function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${random}`;
}

function generateUniqueFolio(existing: Appointment[]): string {
  const used = new Set(existing.map((a) => a.folio));
  for (let i = 0; i < 25; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const folio = `BS-${num}`;
    if (!used.has(folio)) return folio;
  }
  return `BS-${Date.now().toString().slice(-4)}`;
}

function mapProfileToDbShop(profile: BarbershopProfile): DbBarbershopRow {
  const isSolo = Boolean(profile.isSolo ?? profile.mode === 'individual');
  return {
    ...(profile.id ? { id: profile.id } : {}),
    slug: profile.slug,
    mode: isSolo ? 'individual' : 'barbershop',
    name: profile.businessName,
    is_solo: isSolo,
    active: profile.active !== false,
    business_name: profile.businessName,
    sede: profile.sede,
    neighborhood: profile.neighborhood || null,
    address: profile.address,
    google_maps_url: profile.googleMapsUrl || null,
    cover_image: profile.coverImage || DEFAULT_PLACEHOLDER_IMAGES.coverImage,
    logo_image: profile.logoImage || DEFAULT_PLACEHOLDER_IMAGES.logoImage,
    theme_config: normalizeThemeConfig(profile.themeConfig, profile),
    lat: profile.coordinates?.lat ?? null,
    lng: profile.coordinates?.lng ?? null,
    popularity_score: profile.popularityScore ?? 80,
    phone_display: profile.phoneDisplay,
    studio_instagram: profile.studioInstagram,
    admin_pin: profile.adminPin,
    created_at: profile.createdAt,
  };
}

function mapBarberToDbRow(
  slug: string,
  barber: BarberMember,
  sortOrder: number,
  barbershopId?: string
): DbBarberRow {
  const cleanPhone = (barber.phone || '').replace(/\D/g, '').slice(0, 10);
  const cleanPin = (barber.pin || '').replace(/\D/g, '').slice(0, 4);
  const isOwner =
    barber.accessRole === 'owner' ||
    barber.role === 'Jefe / Master Barber' ||
    sortOrder === 0;
  return {
    id: barber.id,
    ...(barbershopId || barber.barbershopId
      ? { barbershop_id: barbershopId || barber.barbershopId }
      : {}),
    barbershop_slug: slug,
    name: barber.name,
    handle: barber.handle,
    phone: cleanPhone || null,
    pin: cleanPin || null,
    role: isOwner ? 'owner' : 'barber',
    specialty: barber.specialty,
    photo_url: barber.photoUrl || null,
    avatar_url: barber.photoUrl || null,
    active: barber.active,
    open_hour: barber.openHour ?? 10,
    close_hour: barber.closeHour ?? 20,
    closed_weekdays: barber.closedWeekdays ?? [0],
    sort_order: sortOrder,
  };
}

function mapServiceToDbRow(
  slug: string,
  service: BarberService,
  sortOrder: number
): DbBarberServiceRow {
  return {
    id: service.id,
    barbershop_slug: slug,
    name: service.name,
    short_name: service.shortName,
    description: service.description,
    duration_minutes: service.durationMinutes,
    price: service.price,
    currency: service.currency,
    badge: service.badge || null,
    photos: service.photos || [],
    includes: service.includes || [],
    requires_address: Boolean(service.requiresAddress),
    excluded_extra_ids: service.excludedExtraIds || [],
    sort_order: sortOrder,
  };
}

function mapAppointmentToDbRow(appt: Appointment): DbAppointmentRow {
  return {
    id: appt.id,
    folio: appt.folio,
    barbershop_slug: appt.barbershopSlug,
    barbershop_name: appt.barbershopName || null,
    service_id: appt.serviceId,
    service_name: appt.serviceName,
    barber_id: appt.barberId || null,
    barber_name: appt.barberName || null,
    extras: appt.extras || [],
    base_price: appt.basePrice,
    price: appt.price,
    duration_minutes: appt.durationMinutes,
    modality: appt.modality,
    style_requested: appt.styleRequested || null,
    date: appt.date,
    time: appt.time,
    client_name: appt.clientName,
    client_whatsapp: appt.clientWhatsapp,
    address: appt.address || null,
    access_note: appt.accessNote || null,
    notes: appt.notes || null,
    status: appt.status,
    created_at: appt.createdAt,
    updated_at: appt.updatedAt || null,
  };
}

function mapDbAppointmentToModel(row: DbAppointmentRow): Appointment {
  return {
    id: row.id,
    folio: row.folio,
    barbershopSlug: row.barbershop_slug,
    barbershopName: row.barbershop_name || undefined,
    serviceId: row.service_id,
    serviceName: row.service_name,
    barberId: row.barber_id || undefined,
    barberName: row.barber_name || undefined,
    extras: Array.isArray(row.extras) ? row.extras : [],
    basePrice: Number(row.base_price) || 0,
    price: Number(row.price) || 0,
    durationMinutes: Number(row.duration_minutes) || 45,
    modality: row.modality || (row.address ? 'domicilio' : 'estudio'),
    styleRequested: row.style_requested || undefined,
    date: row.date,
    time: row.time,
    clientName: row.client_name,
    clientWhatsapp: row.client_whatsapp,
    address: row.address || undefined,
    accessNote: row.access_note || undefined,
    notes: row.notes || undefined,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at || undefined,
  };
}

function mapDbBlockedToModel(row: DbBlockedSlotRow): BlockedSlot {
  return {
    id: row.id,
    barbershopSlug: row.barbershop_slug,
    date: row.date,
    time: row.time,
    barberId: row.barber_id || 'ALL',
    reason: row.reason,
    createdAt: row.created_at,
  };
}

function mapDbRowsToProfiles(
  shopRows: DbBarbershopRow[],
  barberRows: DbBarberRow[],
  serviceRows: DbBarberServiceRow[]
): BarbershopProfile[] {
  return shopRows.map((shop) => {
    const shopBarbers: BarberMember[] = barberRows
      .filter((b) => b.barbershop_slug === shop.slug || (shop.id && b.barbershop_id === shop.id))
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((b, idx) => {
        const isOwner =
          b.role === 'owner' || b.role === 'Jefe / Master Barber' || idx === 0;
        return {
          id: b.id,
          barbershopId: b.barbershop_id || shop.id || undefined,
          name: b.name,
          handle: b.handle,
          phone: b.phone || undefined,
          pin: b.pin || undefined,
          role: (isOwner ? 'Jefe / Master Barber' : 'Barbero') as BarberRole,
          accessRole: isOwner ? 'owner' : 'barber',
          specialty: b.specialty,
          photoUrl: b.avatar_url || b.photo_url || undefined,
          active: Boolean(b.active),
          openHour: b.open_hour ?? 10,
          closeHour: b.close_hour ?? 20,
          closedWeekdays: Array.isArray(b.closed_weekdays) ? b.closed_weekdays : [0],
        };
      });

    const shopServices: BarberService[] = serviceRows
      .filter((s) => s.barbershop_slug === shop.slug)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((s) => ({
        id: s.id,
        name: s.name,
        shortName: s.short_name,
        description: s.description,
        durationMinutes: Number(s.duration_minutes) || 45,
        price: Math.max(0, Number(s.price) || 0),
        currency: 'MXN',
        badge: s.badge || undefined,
        photos: Array.isArray(s.photos) ? s.photos : [],
        includes: Array.isArray(s.includes) ? s.includes : [],
        requiresAddress: Boolean(s.requires_address),
        excludedExtraIds: Array.isArray(s.excluded_extra_ids) ? s.excluded_extra_ids : undefined,
      }));

    const isSolo = Boolean(shop.is_solo ?? shop.mode === 'individual');

    return normalizeBarbershopProfile({
      id: shop.id || undefined,
      slug: shop.slug,
      mode: isSolo ? 'individual' : 'barbershop',
      isSolo,
      active: typeof shop.active === 'boolean' ? shop.active : true,
      businessName: shop.name || shop.business_name || undefined,
      sede: shop.sede || undefined,
      neighborhood: shop.neighborhood || undefined,
      address: shop.address || undefined,
      googleMapsUrl: shop.google_maps_url || undefined,
      coverImage: shop.cover_image || undefined,
      logoImage: shop.logo_image || undefined,
      themeConfig: shop.theme_config ? normalizeThemeConfig(shop.theme_config) : undefined,
      coordinates:
        typeof shop.lat === 'number' && typeof shop.lng === 'number'
          ? { lat: shop.lat, lng: shop.lng }
          : undefined,
      popularityScore: shop.popularity_score ?? 80,
      phoneDisplay: shop.phone_display || undefined,
      studioInstagram: shop.studio_instagram || undefined,
      adminPin: shop.admin_pin || undefined,
      barbers: shopBarbers.length > 0 ? shopBarbers : undefined,
      services: shopServices.length > 0 ? shopServices : undefined,
      createdAt: shop.created_at || undefined,
    });
  });
}

export function getNextOpenDate(fromIso: string): string {
  let cursor = fromIso;
  for (let i = 0; i < 14; i++) {
    if (!isWeekdayClosed(cursor, STUDIO_CONFIG.schedule.closedWeekdays)) {
      return cursor;
    }
    cursor = addDaysISO(cursor, 1);
  }
  return fromIso;
}

export function getHeadBarber(profile: StudioProfile): BarberMember {
  return (
    profile.barbers.find((b) => b.role === 'Jefe / Master Barber' && b.active) ||
    profile.barbers.find((b) => b.active) ||
    profile.barbers[0] ||
    DEFAULT_BARBERSHOP_PROFILE.barbers[0]
  );
}

export function getActiveBarbers(profile: StudioProfile): BarberMember[] {
  if (profile.mode === 'individual') {
    return [getHeadBarber(profile)];
  }
  const actives = profile.barbers.filter((b) => b.active);
  return actives.length > 0 ? actives : [getHeadBarber(profile)];
}

export function buildGoogleMapsUrl(
  target: string | Pick<BarbershopProfile, 'googleMapsUrl' | 'coordinates' | 'address' | 'businessName'>
): string {
  if (typeof target === 'string') {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(target)}`;
  }
  if (target.googleMapsUrl?.trim()) {
    const raw = target.googleMapsUrl.trim();
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  }
  if (
    target.coordinates &&
    Number.isFinite(target.coordinates.lat) &&
    Number.isFinite(target.coordinates.lng)
  ) {
    return `https://www.google.com/maps?q=${target.coordinates.lat.toFixed(
      6
    )},${target.coordinates.lng.toFixed(6)}`;
  }
  const query = `${target.businessName ? `${target.businessName}, ` : ''}${target.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildProfileWhatsAppDirectUrl(profile: StudioProfile): string {
  const digits = profile.phoneDisplay.replace(/\D/g, '');
  const e164 = digits.length === 10 ? `52${digits}` : digits || STUDIO_CONFIG.whatsappNumberE164;
  const head = getHeadBarber(profile);
  const msg = `Hola ${head.name.split(' ')[0]}, vengo de BARBER STUDIO (${profile.businessName}) y quiero agendar o cotizar un corte.`;
  return `https://wa.me/${e164}?text=${encodeURIComponent(msg)}`;
}

export function buildInstagramUrl(handleOrUrl: string): string {
  return parseInstagramInput(handleOrUrl).url;
}

export function formatInstagramHandle(handleOrUrl: string): string {
  return parseInstagramInput(handleOrUrl).handle;
}

export function buildBarbershopShareUrl(slug: string): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/${slug}`;
  }
  return `/${slug}`;
}

function normalizeBarbershopProfile(raw: Partial<BarbershopProfile>): BarbershopProfile {
  const cleanSlug =
    slugifyBarbershopName(raw.slug || raw.businessName || '') || STUDIO_CONFIG.defaultSlug;
  const rawBarbers =
    Array.isArray(raw.barbers) && raw.barbers.length > 0
      ? raw.barbers
      : DEFAULT_BARBERSHOP_PROFILE.barbers;

  const rawServices =
    Array.isArray(raw.services) && raw.services.length > 0
      ? raw.services
      : DEFAULT_BARBERSHOP_PROFILE.services;

  const resolvedCoords =
    raw.coordinates ||
    resolveCoordinatesFromQuery(`${raw.neighborhood || ''} ${raw.address || ''}`).coords;

  const cleanPin = (raw.adminPin || STUDIO_CONFIG.barberAdminPin).replace(/\D/g, '').slice(0, 4);
  const isSolo = Boolean(raw.isSolo ?? raw.mode === 'individual');
  const studioDigits = (raw.phoneDisplay || '').replace(/\D/g, '').slice(0, 10);

  return {
    ...(raw.id ? { id: raw.id } : {}),
    slug: cleanSlug,
    mode: isSolo ? 'individual' : 'barbershop',
    isSolo,
    active: typeof raw.active === 'boolean' ? raw.active : true,
    businessName: raw.businessName?.trim() || DEFAULT_BARBERSHOP_PROFILE.businessName,
    sede: raw.sede?.trim() || DEFAULT_BARBERSHOP_PROFILE.sede,
    neighborhood: raw.neighborhood?.trim() || undefined,
    address: raw.address?.trim() || DEFAULT_BARBERSHOP_PROFILE.address,
    googleMapsUrl: raw.googleMapsUrl?.trim() || undefined,
    coverImage: raw.coverImage?.trim() || DEFAULT_PLACEHOLDER_IMAGES.coverImage,
    logoImage: raw.logoImage?.trim() || DEFAULT_PLACEHOLDER_IMAGES.logoImage,
    themeConfig: normalizeThemeConfig(raw.themeConfig, {
      businessName: raw.businessName?.trim() || DEFAULT_BARBERSHOP_PROFILE.businessName,
      coverImage: raw.coverImage?.trim() || DEFAULT_PLACEHOLDER_IMAGES.coverImage,
      logoImage: raw.logoImage?.trim() || DEFAULT_PLACEHOLDER_IMAGES.logoImage,
    }),
    coordinates: resolvedCoords,
    popularityScore: typeof raw.popularityScore === 'number' ? raw.popularityScore : 80,
    phoneDisplay: raw.phoneDisplay?.trim() || DEFAULT_BARBERSHOP_PROFILE.phoneDisplay,
    studioInstagram:
      raw.studioInstagram !== undefined
        ? parseInstagramInput(raw.studioInstagram).storedValue
        : '',
    adminPin: cleanPin.length === 4 ? cleanPin : STUDIO_CONFIG.barberAdminPin,
    barbers: rawBarbers.map((b, idx) => {
      const isOwner =
        b.accessRole === 'owner' || b.role === 'Jefe / Master Barber' || idx === 0;
      const bPhone = (b.phone || '').replace(/\D/g, '').slice(0, 10);
      const bPin = (b.pin || '').replace(/\D/g, '').slice(0, 4);
      return {
        id: b.id || `barber-${idx + 1}`,
        barbershopId: b.barbershopId || raw.id,
        name: b.name?.trim() || (idx === 0 ? STUDIO_CONFIG.barberName : `Barbero ${idx + 1}`),
        handle: b.handle?.trim() || `@barbero${idx + 1}`,
        phone: bPhone || (idx === 0 && studioDigits.length === 10 ? studioDigits : undefined),
        pin:
          bPin.length === 4
            ? bPin
            : idx === 0
            ? cleanPin.length === 4
              ? cleanPin
              : STUDIO_CONFIG.barberAdminPin
            : undefined,
        role: isOwner ? 'Jefe / Master Barber' : 'Barbero',
        accessRole: isOwner ? 'owner' : 'barber',
        specialty: b.specialty?.trim() || 'Fade & Barba',
        photoUrl: b.photoUrl?.trim() || DEFAULT_PLACEHOLDER_IMAGES.barberPortrait,
        active: typeof b.active === 'boolean' ? b.active : true,
        openHour: typeof b.openHour === 'number' ? b.openHour : 10,
        closeHour: typeof b.closeHour === 'number' ? b.closeHour : 20,
        closedWeekdays: Array.isArray(b.closedWeekdays) ? b.closedWeekdays : [0],
      };
    }),
    services: rawServices.map((s) => ({
      ...s,
      price: Math.max(0, Number(s.price) || 0),
      durationMinutes: Math.max(15, Number(s.durationMinutes) || 45),
      photos: Array.isArray(s.photos)
        ? s.photos.filter((p) => Boolean(p?.trim())).slice(0, GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE)
        : [],
      includes: Array.isArray(s.includes) ? s.includes : [],
    })),
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

function normalizeAppointment(raw: Appointment, shops: BarbershopProfile[]): Appointment {
  const slug = raw.barbershopSlug || STUDIO_CONFIG.defaultSlug;
  const shop = shops.find((b) => b.slug === slug) || DEFAULT_BARBERSHOP_PROFILE;
  const head = getHeadBarber(shop);
  return {
    ...raw,
    barbershopSlug: slug,
    barbershopName: raw.barbershopName || shop.businessName,
    barberId: raw.barberId || head.id,
    barberName: raw.barberName || head.name,
    extras: Array.isArray(raw.extras) ? raw.extras : [],
    basePrice: typeof raw.basePrice === 'number' ? raw.basePrice : raw.price,
    modality: raw.modality || (raw.address ? 'domicilio' : 'estudio'),
  };
}

function normalizeBlockedSlot(raw: BlockedSlot): BlockedSlot {
  return {
    ...raw,
    barbershopSlug: raw.barbershopSlug || STUDIO_CONFIG.defaultSlug,
    barberId: raw.barberId || 'ALL',
  };
}

function validateBarbershopProfile(profile: BarbershopProfile): void {
  if (profile.businessName.trim().length < 3) {
    throw new Error('Ingresa un nombre válido para la barbería (mínimo 3 caracteres).');
  }
  if (profile.phoneDisplay.replace(/\D/g, '').length !== 10) {
    throw new Error('El WhatsApp del estudio debe tener exactamente 10 dígitos.');
  }
  if (profile.address.trim().length < 4) {
    throw new Error('Ingresa una dirección o referencia válida para el estudio.');
  }
  if (!/^\d{4}$/.test(profile.adminPin)) {
    throw new Error('El PIN de administrador debe tener exactamente 4 dígitos numéricos.');
  }
  const head = profile.barbers[0];
  if (!head || head.name.trim().length < 2) {
    throw new Error('Ingresa el nombre del barbero principal.');
  }
  if (profile.barbers.some((b) => b.name.trim().length < 2)) {
    throw new Error('Ningún barbero puede quedar con el nombre vacío.');
  }
  if (profile.barbers.filter((b) => b.active).length < 1) {
    throw new Error('Debes mantener al menos 1 barbero activo en el estudio.');
  }
  if (profile.services.length < 1) {
    throw new Error('Debes mantener al menos 1 servicio registrado.');
  }
  for (const svc of profile.services) {
    if (!svc.name.trim()) {
      throw new Error('Todos los servicios deben tener un nombre válido.');
    }
    if (!Number.isFinite(svc.price) || svc.price < 0) {
      throw new Error(`El precio de "${svc.name}" debe ser numérico mayor o igual a 0.`);
    }
    if ((svc.photos?.length || 0) > GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE) {
      throw new Error(
        `El servicio "${svc.name}" supera el máximo de ${GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE} fotos.`
      );
    }
  }
  if (countBarbershopPhotos(profile) > GALLERY_LIMITS.MAX_PHOTOS_PER_BARBERSHOP) {
    throw new Error(
      `Límite actual de galería alcanzado: ${GALLERY_LIMITS.MAX_PHOTOS_PER_BARBERSHOP}/${GALLERY_LIMITS.MAX_PHOTOS_PER_BARBERSHOP} fotos. Elimina una foto existente para subir una nueva.`
    );
  }
}

function ensureSeedData(): void {
  if (!isBrowser()) return;

  const existingShops = safeReadJSON<BarbershopProfile[]>(STORAGE_KEYS.BARBERSHOPS, []);
  if (existingShops.length === 0) {
    safeWriteJSON(STORAGE_KEYS.BARBERSHOPS, INITIAL_BARBERSHOPS);
  } else {
    let changed = false;
    const upgraded = existingShops.map((shop) => {
      const seedMatch = INITIAL_BARBERSHOPS.find((init) => init.slug === shop.slug);
      if (seedMatch && (!shop.coverImage || !shop.logoImage)) {
        changed = true;
        return {
          ...shop,
          coverImage: shop.coverImage || seedMatch.coverImage,
          logoImage: shop.logoImage || seedMatch.logoImage,
        };
      }
      return shop;
    });
    const missingInitials = INITIAL_BARBERSHOPS.filter(
      (init) => !upgraded.some((s) => s.slug === init.slug)
    );
    if (missingInitials.length > 0 || changed) {
      safeWriteJSON(STORAGE_KEYS.BARBERSHOPS, [...missingInitials, ...upgraded]);
    }
  }

  const alreadySeeded = window.localStorage.getItem(STORAGE_KEYS.SEEDED);
  if (alreadySeeded) return;

  const today = getLocalTodayISO();
  const nextOpen = getNextOpenDate(today);
  const tomorrowOpen = getNextOpenDate(addDaysISO(nextOpen, 1));
  const yesterday = addDaysISO(today, -1);
  const head = DEFAULT_BARBERSHOP_PROFILE.barbers[0];

  const demoAppointments: Appointment[] = [
    {
      id: 'seed-1',
      folio: 'BS-4182',
      barbershopSlug: STUDIO_CONFIG.defaultSlug,
      barbershopName: DEFAULT_BARBERSHOP_PROFILE.businessName,
      serviceId: SERVICES[1].id,
      serviceName: SERVICES[1].name,
      barberId: head.id,
      barberName: head.name,
      extras: [],
      basePrice: SERVICES[1].price,
      price: SERVICES[1].price,
      durationMinutes: SERVICES[1].durationMinutes,
      modality: 'estudio',
      styleRequested: 'Mid Skin Fade Navaja',
      date: nextOpen,
      time: '11:30',
      clientName: 'Diego Castellanos',
      clientWhatsapp: '9711248890',
      notes: 'Perfilado marcado en frente',
      status: 'confirmada',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'seed-2',
      folio: 'BS-6039',
      barbershopSlug: STUDIO_CONFIG.defaultSlug,
      barbershopName: DEFAULT_BARBERSHOP_PROFILE.businessName,
      serviceId: SERVICES[0].id,
      serviceName: SERVICES[0].name,
      barberId: DEFAULT_BARBERSHOP_PROFILE.barbers[1]?.id || head.id,
      barberName: DEFAULT_BARBERSHOP_PROFILE.barbers[1]?.name || head.name,
      extras: [
        {
          id: 'extra-mascarilla-negra',
          name: 'Mascarilla Negra (Carbón Activado)',
          price: 70,
          durationMinutes: 15,
        },
      ],
      basePrice: SERVICES[0].price,
      price: SERVICES[0].price + 70,
      durationMinutes: SERVICES[0].durationMinutes + 15,
      modality: 'estudio',
      styleRequested: 'Blowout Taper Fade',
      date: tomorrowOpen,
      time: '17:30',
      clientName: 'Erick Matus',
      clientWhatsapp: '9711834421',
      notes: 'Solo rebajar puntas arriba',
      status: 'pendiente',
      createdAt: new Date(Date.now() - 43200000).toISOString(),
    },
    {
      id: 'seed-3',
      folio: 'BS-2950',
      barbershopSlug: STUDIO_CONFIG.defaultSlug,
      barbershopName: DEFAULT_BARBERSHOP_PROFILE.businessName,
      serviceId: SERVICES[2].id,
      serviceName: SERVICES[2].name,
      barberId: head.id,
      barberName: head.name,
      extras: [],
      basePrice: SERVICES[2].price,
      price: SERVICES[2].price,
      durationMinutes: SERVICES[2].durationMinutes,
      modality: 'estudio',
      styleRequested: 'French Crop + Mid Taper',
      date: yesterday,
      time: '18:00',
      clientName: 'Mateo Villalobos',
      clientWhatsapp: '9711093312',
      status: 'completada',
      createdAt: new Date(Date.now() - 172800000).toISOString(),
    },
  ];

  safeWriteJSON(STORAGE_KEYS.APPOINTMENTS, demoAppointments);
  window.localStorage.setItem(STORAGE_KEYS.SEEDED, '1');
}

async function seedInitialShopsInSupabase(): Promise<void> {
  if (!isSupabaseConfigured() || !supabase) return;

  const shopRows = INITIAL_BARBERSHOPS.map(mapProfileToDbShop);
  const barberRows = INITIAL_BARBERSHOPS.flatMap((shop) =>
    shop.barbers.map((b, idx) => mapBarberToDbRow(shop.slug, b, idx))
  );
  const serviceRows = INITIAL_BARBERSHOPS.flatMap((shop) =>
    shop.services.map((s, idx) => mapServiceToDbRow(shop.slug, s, idx))
  );

  await supabase.from('barbershops').upsert(shopRows, { onConflict: 'slug' });
  if (barberRows.length > 0) {
    await supabase.from('barbers').upsert(barberRows, { onConflict: 'id' });
  }
  if (serviceRows.length > 0) {
    await supabase.from('barber_services').upsert(serviceRows, { onConflict: 'id' });
  }
}

async function resolveUniqueSlug(baseSlug: string, existingLocal: BarbershopProfile[]): Promise<string> {
  const taken = new Set(existingLocal.map((b) => b.slug));

  if (isSupabaseConfigured() && supabase) {
    try {
      const { data } = await supabase
        .from('barbershops')
        .select('slug')
        .ilike('slug', `${baseSlug}%`);
      if (Array.isArray(data)) {
        for (const row of data) {
          if (row && typeof row.slug === 'string') {
            taken.add(row.slug.toLowerCase());
          }
        }
      }
    } catch {
      // Usa el conjunto local como respaldo
    }
  }

  if (!taken.has(baseSlug)) return baseSlug;
  let suffix = 2;
  while (taken.has(`${baseSlug}-${suffix}`) && suffix < 999) {
    suffix += 1;
  }
  return `${baseSlug}-${suffix}`;
}

const OPTIONAL_SHOP_COLS = [
  'id',
  'name',
  'is_solo',
  'active',
  'google_maps_url',
  'theme_config',
] as const;

const OPTIONAL_BARBER_COLS = ['barbershop_id', 'phone', 'pin', 'avatar_url'] as const;

async function syncShopRelationsInSupabase(profile: BarbershopProfile): Promise<BarbershopProfile> {
  if (!isSupabaseConfigured() || !supabase) return profile;

  let shopPayload: Record<string, unknown> = { ...mapProfileToDbShop(profile) };
  let persistedShopId: string | undefined = profile.id;

  for (let attempt = 0; attempt <= OPTIONAL_SHOP_COLS.length; attempt++) {
    const res = await supabase
      .from('barbershops')
      .upsert(shopPayload, { onConflict: 'slug' })
      .select('slug, id')
      .maybeSingle();

    if (!res.error) {
      if (res.data && typeof (res.data as { id?: string }).id === 'string') {
        persistedShopId = (res.data as { id: string }).id;
      }
      break;
    }

    const msg = res.error.message;
    const missingCol = OPTIONAL_SHOP_COLS.find(
      (col) => col in shopPayload && msg.includes(col)
    );
    if (missingCol) {
      const nextPayload = { ...shopPayload };
      delete nextPayload[missingCol];
      shopPayload = nextPayload;
      continue;
    }
    throw new Error(msg);
  }

  const barberIds = profile.barbers.map((b) => b.id);
  const { data: existingBarbers } = await supabase
    .from('barbers')
    .select('id')
    .eq('barbershop_slug', profile.slug);
  const staleBarberIds = (existingBarbers || [])
    .map((r) => r.id as string)
    .filter((id) => !barberIds.includes(id));

  if (staleBarberIds.length > 0) {
    await supabase.from('barbers').delete().in('id', staleBarberIds);
  }

  if (profile.barbers.length > 0) {
    let barberPayloads: Record<string, unknown>[] = profile.barbers.map((b, idx) => ({
      ...mapBarberToDbRow(profile.slug, b, idx, persistedShopId),
    }));

    for (let attempt = 0; attempt <= OPTIONAL_BARBER_COLS.length; attempt++) {
      const barberRes = await supabase
        .from('barbers')
        .upsert(barberPayloads, { onConflict: 'id' });
      if (!barberRes.error) break;

      const msg = barberRes.error.message;
      const missingCol = OPTIONAL_BARBER_COLS.find(
        (col) => barberPayloads.some((r) => col in r) && msg.includes(col)
      );
      if (missingCol) {
        barberPayloads = barberPayloads.map((row) => {
          const next = { ...row };
          delete next[missingCol];
          return next;
        });
        continue;
      }
      throw new Error(msg);
    }
  }

  const serviceIds = profile.services.map((s) => s.id);
  const { data: existingServices } = await supabase
    .from('barber_services')
    .select('id')
    .eq('barbershop_slug', profile.slug);
  const staleServiceIds = (existingServices || [])
    .map((r) => r.id as string)
    .filter((id) => !serviceIds.includes(id));

  if (staleServiceIds.length > 0) {
    await supabase.from('barber_services').delete().in('id', staleServiceIds);
  }

  if (profile.services.length > 0) {
    const serviceRows = profile.services.map((s, idx) => mapServiceToDbRow(profile.slug, s, idx));
    const svcRes = await supabase
      .from('barber_services')
      .upsert(serviceRows, { onConflict: 'id' });
    if (svcRes.error) {
      throw new Error(svcRes.error.message);
    }
  }

  return persistedShopId
    ? {
        ...profile,
        id: persistedShopId,
        barbers: profile.barbers.map((b) => ({ ...b, barbershopId: persistedShopId })),
      }
    : profile;
}

export interface SlotAvailability {
  time: string;
  available: boolean;
  reason?: 'ocupado' | 'bloqueado' | 'pasado' | 'cerrado' | 'sin_tiempo';
  blockNote?: string;
}

export interface StyleRetouchMemory {
  styleName: string;
  retouchDays: number;
  retouchLabel: string;
  serviceId: string;
  savedAt: string;
}

export const bookingService = {
  subscribe(listener: () => void): () => void {
    if (!isBrowser()) return () => {};
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || Object.values(STORAGE_KEYS).includes(e.key as never)) {
        listener();
      }
    };
    const handleCustom = () => listener();
    window.addEventListener('storage', handleStorage);
    window.addEventListener(BOOKING_SYNC_EVENT, handleCustom);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(BOOKING_SYNC_EVENT, handleCustom);
    };
  },

  subscribeRealtime(onCloudChange: () => void): () => void {
    if (!isSupabaseConfigured() || !supabase) return () => {};

    const channel = supabase
      .channel('barberstudio-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'barbershops' }, onCloudChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'barbers' }, onCloudChange)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'barber_services' },
        onCloudChange
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, onCloudChange)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blocked_slots' },
        onCloudChange
      )
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  },

  /**
   * Consulta Supabase en tiempo real para sincronizar barberías, barberos, servicios, citas y bloqueos.
   * Si la tabla 'barbershops' está vacía, precarga las 4 barberías iniciales automáticamente.
   * Siempre sincroniza el resultado hacia localStorage como caché local.
   */
  async hydrateFromSupabase(slug?: string): Promise<{
    synced: boolean;
    barbershops: BarbershopProfile[];
  }> {
    ensureSeedData();

    if (!isSupabaseConfigured() || !supabase) {
      return { synced: false, barbershops: this.getBarbershops() };
    }

    try {
      const shopQuery = slug
        ? supabase.from('barbershops').select('*').eq('slug', slug)
        : supabase.from('barbershops').select('*').order('popularity_score', { ascending: false });

      const barbersQuery = slug
        ? supabase.from('barbers').select('*').eq('barbershop_slug', slug)
        : supabase.from('barbers').select('*');

      const servicesQuery = slug
        ? supabase.from('barber_services').select('*').eq('barbershop_slug', slug)
        : supabase.from('barber_services').select('*');

      const appointmentsQuery = slug
        ? supabase.from('appointments').select('*').eq('barbershop_slug', slug)
        : supabase.from('appointments').select('*');

      const blockedQuery = slug
        ? supabase.from('blocked_slots').select('*').eq('barbershop_slug', slug)
        : supabase.from('blocked_slots').select('*');

      const [shopsRes, barbersRes, servicesRes, apptsRes, blocksRes] = await Promise.all([
        shopQuery,
        barbersQuery,
        servicesQuery,
        appointmentsQuery,
        blockedQuery,
      ]);

      if (shopsRes.error) {
        throw new Error(shopsRes.error.message);
      }

      let shopRows = (shopsRes.data || []) as DbBarbershopRow[];
      let barberRows = (barbersRes.data || []) as DbBarberRow[];
      let serviceRows = (servicesRes.data || []) as DbBarberServiceRow[];

      // Si toda la plataforma en Supabase está vacía, sembramos las 4 barberías iniciales
      if (!slug && shopRows.length === 0) {
        await seedInitialShopsInSupabase();
        const [reShops, reBarbers, reServices] = await Promise.all([
          supabase.from('barbershops').select('*'),
          supabase.from('barbers').select('*'),
          supabase.from('barber_services').select('*'),
        ]);
        shopRows = (reShops.data || []) as DbBarbershopRow[];
        barberRows = (reBarbers.data || []) as DbBarberRow[];
        serviceRows = (reServices.data || []) as DbBarberServiceRow[];
      }

      const remoteProfiles = mapDbRowsToProfiles(shopRows, barberRows, serviceRows);

      if (remoteProfiles.length > 0) {
        const localShops = this.getBarbershops();
        const mergedShops = slug
          ? [
              ...localShops.filter((s) => s.slug !== slug),
              ...remoteProfiles,
            ]
          : remoteProfiles;

        safeWriteJSON(STORAGE_KEYS.BARBERSHOPS, mergedShops);
      }

      if (!apptsRes.error && Array.isArray(apptsRes.data)) {
        const remoteAppts = (apptsRes.data as DbAppointmentRow[]).map(mapDbAppointmentToModel);
        if (slug) {
          const localOthers = safeReadJSON<Appointment[]>(STORAGE_KEYS.APPOINTMENTS, []).filter(
            (a) => a.barbershopSlug !== slug
          );
          safeWriteJSON(STORAGE_KEYS.APPOINTMENTS, [...localOthers, ...remoteAppts]);
        } else {
          safeWriteJSON(STORAGE_KEYS.APPOINTMENTS, remoteAppts);
        }
      }

      if (!blocksRes.error && Array.isArray(blocksRes.data)) {
        const remoteBlocks = (blocksRes.data as DbBlockedSlotRow[]).map(mapDbBlockedToModel);
        if (slug) {
          const localOtherBlocks = safeReadJSON<BlockedSlot[]>(
            STORAGE_KEYS.BLOCKED_SLOTS,
            []
          ).filter((b) => b.barbershopSlug !== slug);
          safeWriteJSON(STORAGE_KEYS.BLOCKED_SLOTS, [...localOtherBlocks, ...remoteBlocks]);
        } else {
          safeWriteJSON(STORAGE_KEYS.BLOCKED_SLOTS, remoteBlocks);
        }
      }

      return { synced: true, barbershops: this.getBarbershops() };
    } catch (err) {
      console.warn('Sincronización con Supabase omitida, usando caché localStorage:', err);
      return { synced: false, barbershops: this.getBarbershops() };
    }
  },

  getBarbershops(): BarbershopProfile[] {
    ensureSeedData();
    const list = safeReadJSON<Partial<BarbershopProfile>[]>(
      STORAGE_KEYS.BARBERSHOPS,
      INITIAL_BARBERSHOPS
    );
    return list.map(normalizeBarbershopProfile);
  },

  getBarbershopBySlug(slug: string): BarbershopProfile | undefined {
    const clean = slugifyBarbershopName(slug);
    return this.getBarbershops().find((b) => b.slug === clean);
  },

  async createBarbershop(input: Omit<BarbershopProfile, 'createdAt'>): Promise<{
    profile: BarbershopProfile;
    syncedToCloud: boolean;
  }> {
    const existing = this.getBarbershops();
    const baseSlug = slugifyBarbershopName(input.slug || input.businessName);
    if (baseSlug.length < 2) {
      throw new Error('Ingresa un nombre válido para generar la URL única de tu barbería.');
    }

    const uniqueSlug = await resolveUniqueSlug(baseSlug, existing);
    const enrichedServices = (
      input.services.length > 0 ? input.services : SERVICES.slice(0, 2)
    ).map((svc, idx) => ({
      ...svc,
      id: `svc-${uniqueSlug}-${idx + 1}`,
      photos:
        svc.photos && svc.photos.length > 0
          ? svc.photos.slice(0, GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE)
          : [
              DEFAULT_PLACEHOLDER_IMAGES.serviceGallery[
                idx % DEFAULT_PLACEHOLDER_IMAGES.serviceGallery.length
              ],
            ],
    }));

    const baseBarbers: BarberMember[] =
      input.barbers && input.barbers.length > 0
        ? input.barbers
        : [
            {
              id: `barber-${uniqueSlug}-1`,
              name: `${input.businessName.trim()} (Titular)`,
              handle: `@${uniqueSlug}`,
              role: 'Jefe / Master Barber',
              specialty: 'Fade, Visagismo & Barba',
              photoUrl: DEFAULT_PLACEHOLDER_IMAGES.barberPortrait,
              active: true,
              openHour: 10,
              closeHour: 20,
              closedWeekdays: [0],
            },
          ];

    const normalized = normalizeBarbershopProfile({
      ...input,
      slug: uniqueSlug,
      barbers: baseBarbers.map((b, idx) => ({
        ...b,
        id: b.id.includes(uniqueSlug) ? b.id : `barber-${uniqueSlug}-${idx + 1}`,
      })),
      services: enrichedServices,
      createdAt: new Date().toISOString(),
    });

    // Preservar PIN exacto antes de normalizar para validar longitud 4 dígitos real
    const rawPinDigits = (input.adminPin || '').replace(/\D/g, '');
    if (rawPinDigits.length !== 4) {
      throw new Error('El PIN de administrador debe tener exactamente 4 dígitos numéricos.');
    }
    normalized.adminPin = rawPinDigits;

    validateBarbershopProfile(normalized);

    let syncedToCloud = false;
    let savedProfile = normalized;
    if (isSupabaseConfigured() && supabase) {
      savedProfile = await syncShopRelationsInSupabase(normalized);
      syncedToCloud = true;
    }

    const next = [...existing, savedProfile];
    safeWriteJSON(STORAGE_KEYS.BARBERSHOPS, next);
    return { profile: savedProfile, syncedToCloud };
  },

  async updateBarbershop(profile: BarbershopProfile): Promise<{
    profile: BarbershopProfile;
    syncedToCloud: boolean;
  }> {
    const existing = this.getBarbershops();
    const normalized = normalizeBarbershopProfile(profile);

    const rawPinDigits = (profile.adminPin || '').replace(/\D/g, '');
    if (rawPinDigits.length !== 4) {
      throw new Error('El PIN de administrador debe tener exactamente 4 dígitos numéricos.');
    }
    normalized.adminPin = rawPinDigits;

    validateBarbershopProfile(normalized);

    let syncedToCloud = false;
    let savedProfile = normalized;
    if (isSupabaseConfigured() && supabase) {
      savedProfile = await syncShopRelationsInSupabase(normalized);
      syncedToCloud = true;
    }

    const exists = existing.some((b) => b.slug === savedProfile.slug);
    const next = exists
      ? existing.map((b) => (b.slug === savedProfile.slug ? savedProfile : b))
      : [...existing, savedProfile];

    safeWriteJSON(STORAGE_KEYS.BARBERSHOPS, next);
    return { profile: savedProfile, syncedToCloud };
  },

  async updateThemeConfig(
    barbershopSlug: string,
    themeInput: ThemeConfig
  ): Promise<{ profile: BarbershopProfile; syncedToCloud: boolean }> {
    const existing = this.getBarbershops();
    const current = existing.find((b) => b.slug === barbershopSlug);
    if (!current) {
      throw new Error('Barbería no encontrada.');
    }

    const normalizedTheme = normalizeThemeConfig(themeInput, current);
    const nextLogo = normalizedTheme.logoUrl || current.logoImage || DEFAULT_PLACEHOLDER_IMAGES.logoImage;
    const nextCover =
      normalizedTheme.heroImageUrl || current.coverImage || DEFAULT_PLACEHOLDER_IMAGES.coverImage;

    const updatedProfile = normalizeBarbershopProfile({
      ...current,
      logoImage: nextLogo,
      coverImage: nextCover,
      themeConfig: {
        ...normalizedTheme,
        logoUrl: nextLogo,
        heroImageUrl: nextCover,
      },
    });

    if (countBarbershopPhotos(updatedProfile) > GALLERY_LIMITS.MAX_PHOTOS_PER_BARBERSHOP) {
      throw new Error(
        `Límite actual de galería alcanzado: ${GALLERY_LIMITS.MAX_PHOTOS_PER_BARBERSHOP}/${GALLERY_LIMITS.MAX_PHOTOS_PER_BARBERSHOP} fotos.`
      );
    }

    let syncedToCloud = false;
    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase
        .from('barbershops')
        .update({
          theme_config: updatedProfile.themeConfig,
          logo_image: updatedProfile.logoImage || null,
          cover_image: updatedProfile.coverImage || null,
        })
        .eq('slug', updatedProfile.slug);

      if (error) {
        throw new Error(
          `Supabase rechazó el guardado del tema (${error.message}). Verifica que exista la columna theme_config y la política RLS de UPDATE.`
        );
      }
      syncedToCloud = true;
    }

    const next = existing.map((b) => (b.slug === updatedProfile.slug ? updatedProfile : b));
    safeWriteJSON(STORAGE_KEYS.BARBERSHOPS, next);
    return { profile: updatedProfile, syncedToCloud };
  },

  async saveBarber(
    barbershopSlug: string,
    barber: BarberMember
  ): Promise<{ profile: BarbershopProfile; syncedToCloud: boolean }> {
    const shop = this.getBarbershopBySlug(barbershopSlug);
    if (!shop) {
      throw new Error('Barbería no encontrada.');
    }
    const exists = shop.barbers.some((b) => b.id === barber.id);
    const updatedBarbers = exists
      ? shop.barbers.map((b) => (b.id === barber.id ? barber : b))
      : [...shop.barbers, barber];

    return this.updateBarbershop({ ...shop, barbers: updatedBarbers });
  },

  async deleteBarber(
    barbershopSlug: string,
    barberId: string
  ): Promise<{ profile: BarbershopProfile; syncedToCloud: boolean }> {
    const shop = this.getBarbershopBySlug(barbershopSlug);
    if (!shop) {
      throw new Error('Barbería no encontrada.');
    }
    if (shop.barbers.length <= 1) {
      throw new Error('Debe existir al menos 1 barbero en el estudio.');
    }
    const updatedBarbers = shop.barbers.filter((b) => b.id !== barberId);
    return this.updateBarbershop({ ...shop, barbers: updatedBarbers });
  },

  async saveService(
    barbershopSlug: string,
    service: BarberService
  ): Promise<{ profile: BarbershopProfile; syncedToCloud: boolean }> {
    const shop = this.getBarbershopBySlug(barbershopSlug);
    if (!shop) {
      throw new Error('Barbería no encontrada.');
    }
    const exists = shop.services.some((s) => s.id === service.id);
    const updatedServices = exists
      ? shop.services.map((s) => (s.id === service.id ? service : s))
      : [...shop.services, service];

    return this.updateBarbershop({ ...shop, services: updatedServices });
  },

  async deleteService(
    barbershopSlug: string,
    serviceId: string
  ): Promise<{ profile: BarbershopProfile; syncedToCloud: boolean }> {
    const shop = this.getBarbershopBySlug(barbershopSlug);
    if (!shop) {
      throw new Error('Barbería no encontrada.');
    }
    if (shop.services.length <= 1) {
      throw new Error('Tu barbería debe tener al menos 1 servicio activo.');
    }
    const updatedServices = shop.services.filter((s) => s.id !== serviceId);
    return this.updateBarbershop({ ...shop, services: updatedServices });
  },

  getAppointments(barbershopSlug?: string): Appointment[] {
    ensureSeedData();
    const shops = this.getBarbershops();
    const list = safeReadJSON<Appointment[]>(STORAGE_KEYS.APPOINTMENTS, []).map((a) =>
      normalizeAppointment(a, shops)
    );
    const filtered = barbershopSlug ? list.filter((a) => a.barbershopSlug === barbershopSlug) : list;
    return [...filtered].sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return a.time.localeCompare(b.time);
    });
  },

  getClientAppointments(barbershopSlug?: string): Appointment[] {
    const clientIds = new Set(safeReadJSON<string[]>(STORAGE_KEYS.CLIENT_BOOKING_IDS, []));
    return this.getAppointments(barbershopSlug)
      .filter((a) => clientIds.has(a.id))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  getActiveClientAppointment(barbershopSlug?: string): Appointment | null {
    const today = getLocalTodayISO();
    const clientList = this.getClientAppointments(barbershopSlug);
    return (
      clientList.find(
        (a) =>
          (a.status === 'pendiente' || a.status === 'confirmada') &&
          a.date >= today &&
          !isPastTimeToday(a.date, a.time, 0)
      ) || null
    );
  },

  getBlockedSlots(barbershopSlug?: string): BlockedSlot[] {
    ensureSeedData();
    const list = safeReadJSON<BlockedSlot[]>(STORAGE_KEYS.BLOCKED_SLOTS, []).map(
      normalizeBlockedSlot
    );
    return barbershopSlug ? list.filter((b) => b.barbershopSlug === barbershopSlug) : list;
  },

  getLoyaltyState(): LoyaltyState {
    return safeReadJSON<LoyaltyState>(STORAGE_KEYS.LOYALTY, {
      stamps: 0,
      totalVisits: 0,
      rewardsUnlocked: 0,
      history: [],
    });
  },

  getLastStyleMemory(): StyleRetouchMemory | null {
    return safeReadJSON<StyleRetouchMemory | null>(STORAGE_KEYS.LAST_STYLE_RETOUCH, null);
  },

  saveStyleMemory(memory: StyleRetouchMemory): void {
    safeWriteJSON(STORAGE_KEYS.LAST_STYLE_RETOUCH, memory);
  },

  isSingleBarberFree(
    barber: BarberMember,
    weekday: number,
    slotStart: number,
    slotEnd: number,
    appointments: Appointment[],
    blocks: BlockedSlot[]
  ): {
    free: boolean;
    reason?: 'ocupado' | 'bloqueado' | 'cerrado' | 'sin_tiempo';
    blockNote?: string;
  } {
    const closedWeekdays = barber.closedWeekdays || STUDIO_CONFIG.schedule.closedWeekdays;
    if (closedWeekdays.includes(weekday)) {
      return { free: false, reason: 'cerrado', blockNote: 'Día de descanso' };
    }

    const openMinutes = (barber.openHour ?? 10) * 60;
    const closeMinutes = (barber.closeHour ?? 20) * 60 + 30;
    if (slotStart < openMinutes || slotEnd > closeMinutes) {
      return { free: false, reason: 'sin_tiempo', blockNote: 'Fuera de horario del barbero' };
    }

    const stepMinutes = STUDIO_CONFIG.schedule.slotStepMinutes;

    const overlappingBlock = blocks.find((b) => {
      const appliesToBarber = !b.barberId || b.barberId === 'ALL' || b.barberId === barber.id;
      if (!appliesToBarber) return false;
      if (b.time === 'ALL_DAY') return true;
      const bStart = timeToMinutes(b.time);
      const bEnd = bStart + stepMinutes;
      return slotStart < bEnd && slotEnd > bStart;
    });

    if (overlappingBlock) {
      return {
        free: false,
        reason: 'bloqueado',
        blockNote: overlappingBlock.reason || 'Horario bloqueado',
      };
    }

    const overlappingAppt = appointments.find((appt) => {
      if (appt.barberId !== barber.id) return false;
      const apptStart = timeToMinutes(appt.time);
      const apptEnd = apptStart + (appt.durationMinutes || 45);
      return slotStart < apptEnd && slotEnd > apptStart;
    });

    if (overlappingAppt) {
      return {
        free: false,
        reason: 'ocupado',
        blockNote: `Ocupado (${formatTime12h(overlappingAppt.time)})`,
      };
    }

    return { free: true };
  },

  findAvailableBarberForSlot(
    barbershopSlug: string,
    date: string,
    time: string,
    durationMinutes: number,
    requestedBarberId?: string,
    ignoreAppointmentId?: string
  ): BarberMember | null {
    const profile = this.getBarbershopBySlug(barbershopSlug) || DEFAULT_BARBERSHOP_PROFILE;
    const activeBarbers = getActiveBarbers(profile);
    const appointments = this.getAppointments(barbershopSlug).filter(
      (a) => a.date === date && a.status !== 'cancelada' && a.id !== ignoreAppointmentId
    );
    const blocks = this.getBlockedSlots(barbershopSlug).filter((b) => b.date === date);
    const weekday = parseLocalISODate(date).getDay();
    const slotStart = timeToMinutes(time);
    const slotEnd = slotStart + durationMinutes;

    if (requestedBarberId && requestedBarberId !== 'ANY') {
      const target = activeBarbers.find((b) => b.id === requestedBarberId);
      if (!target) return null;
      const check = this.isSingleBarberFree(
        target,
        weekday,
        slotStart,
        slotEnd,
        appointments,
        blocks
      );
      return check.free ? target : null;
    }

    for (const member of activeBarbers) {
      const check = this.isSingleBarberFree(
        member,
        weekday,
        slotStart,
        slotEnd,
        appointments,
        blocks
      );
      if (check.free) return member;
    }

    return null;
  },

  getAvailableSlotsForDate(
    barbershopSlug: string,
    date: string,
    durationMinutes = 45,
    ignoreAppointmentId?: string,
    requestedBarberId?: string
  ): SlotAvailability[] {
    const profile = this.getBarbershopBySlug(barbershopSlug) || DEFAULT_BARBERSHOP_PROFILE;
    const activeBarbers = getActiveBarbers(profile);
    const head = getHeadBarber(profile);

    const appointments = this.getAppointments(barbershopSlug).filter(
      (a) => a.date === date && a.status !== 'cancelada' && a.id !== ignoreAppointmentId
    );
    const blocks = this.getBlockedSlots(barbershopSlug).filter((b) => b.date === date);
    const studioFullDayBlock = blocks.find(
      (b) => b.time === 'ALL_DAY' && (!b.barberId || b.barberId === 'ALL')
    );
    const closedDay = isWeekdayClosed(date, STUDIO_CONFIG.schedule.closedWeekdays);
    const pastDate = isPastDate(date);
    const weekday = parseLocalISODate(date).getDay();

    const candidateBarbers =
      profile.mode === 'individual'
        ? [head]
        : requestedBarberId && requestedBarberId !== 'ANY'
        ? activeBarbers.filter((b) => b.id === requestedBarberId)
        : activeBarbers;

    const minOpenHour = Math.min(...candidateBarbers.map((b) => b.openHour ?? 10));
    const maxCloseHour = Math.max(...candidateBarbers.map((b) => b.closeHour ?? 20));
    const relevantSlots = STUDIO_CONFIG.schedule.timeSlots.filter((t) => {
      const mins = timeToMinutes(t);
      return mins >= minOpenHour * 60 && mins <= maxCloseHour * 60;
    });

    return relevantSlots.map((time) => {
      if (closedDay) {
        return { time, available: false, reason: 'cerrado', blockNote: 'Cerrado los domingos' };
      }
      if (pastDate || isPastTimeToday(date, time)) {
        return { time, available: false, reason: 'pasado' };
      }
      if (studioFullDayBlock) {
        return {
          time,
          available: false,
          reason: 'bloqueado',
          blockNote: studioFullDayBlock.reason || 'Día bloqueado por el estudio',
        };
      }

      const slotStart = timeToMinutes(time);
      const slotEnd = slotStart + durationMinutes;

      let lastBlockReason: 'ocupado' | 'bloqueado' | 'cerrado' | 'sin_tiempo' = 'ocupado';
      let lastNote: string | undefined;

      for (const member of candidateBarbers) {
        const res = this.isSingleBarberFree(
          member,
          weekday,
          slotStart,
          slotEnd,
          appointments,
          blocks
        );
        if (res.free) {
          return { time, available: true };
        }
        if (res.reason) lastBlockReason = res.reason;
        if (res.blockNote) lastNote = res.blockNote;
      }

      return {
        time,
        available: false,
        reason: lastBlockReason,
        blockNote: lastNote,
      };
    });
  },

  hasAvailableSlotToday(barbershopSlug: string): boolean {
    const today = getLocalTodayISO();
    if (isWeekdayClosed(today, STUDIO_CONFIG.schedule.closedWeekdays)) return false;
    const slots = this.getAvailableSlotsForDate(barbershopSlug, today, 45);
    return slots.some((s) => s.available);
  },

  isSlotAvailable(
    barbershopSlug: string,
    date: string,
    time: string,
    durationMinutes: number,
    ignoreAppointmentId?: string,
    requestedBarberId?: string
  ): {
    ok: boolean;
    error?: string;
  } {
    const profile = this.getBarbershopBySlug(barbershopSlug) || DEFAULT_BARBERSHOP_PROFILE;
    if (!date || !time) {
      return { ok: false, error: 'Selecciona una fecha y horario válidos.' };
    }
    if (isPastDate(date)) {
      return { ok: false, error: 'No se pueden agendar citas en fechas pasadas.' };
    }
    if (isWeekdayClosed(date, STUDIO_CONFIG.schedule.closedWeekdays)) {
      return { ok: false, error: `${profile.businessName} descansa los domingos.` };
    }
    if (isPastTimeToday(date, time)) {
      return { ok: false, error: 'Ese horario de hoy ya pasó. Elige otro bloque.' };
    }

    const slots = this.getAvailableSlotsForDate(
      barbershopSlug,
      date,
      durationMinutes,
      ignoreAppointmentId,
      requestedBarberId
    );
    const match = slots.find((s) => s.time === time);
    if (!match || !match.available) {
      if (match?.reason === 'sin_tiempo') {
        return {
          ok: false,
          error: `Tu sesión dura ${durationMinutes} min y excede el horario del barbero. Elige otro bloque.`,
        };
      }
      return {
        ok: false,
        error:
          'Este horario o uno de los bloques consecutivos requeridos ya está ocupado o bloqueado.',
      };
    }

    return { ok: true };
  },

  resolveExtras(
    barbershopSlug: string,
    serviceId: string,
    extraIds: string[] = []
  ): ServiceExtra[] {
    const profile = this.getBarbershopBySlug(barbershopSlug);
    const service = getServiceById(serviceId, profile?.services);
    const excluded = new Set(service?.excludedExtraIds || []);
    const uniqueIds = Array.from(new Set(extraIds));
    return uniqueIds
      .filter((id) => !excluded.has(id))
      .map((id) => getExtraById(id))
      .filter((item): item is ServiceExtra => Boolean(item));
  },

  async createAppointment(input: CreateAppointmentInput): Promise<{
    appointment: Appointment;
    loyalty: LoyaltyState;
    syncedToCloud: boolean;
  }> {
    if (isSupabaseConfigured() && supabase) {
      await this.hydrateFromSupabase(input.barbershopSlug);
    }

    const profile = this.getBarbershopBySlug(input.barbershopSlug);
    if (!profile) {
      throw new Error('La barbería seleccionada no existe.');
    }

    const service = getServiceById(input.serviceId, profile.services);
    if (!service) {
      throw new Error('El servicio seleccionado no existe.');
    }

    const cleanName = input.clientName.trim();
    const cleanPhone = input.clientWhatsapp.replace(/\D/g, '');
    if (cleanName.length < 3) {
      throw new Error('Ingresa tu nombre completo (mínimo 3 caracteres).');
    }
    if (cleanPhone.length !== 10) {
      throw new Error('El número de WhatsApp debe tener exactamente 10 dígitos.');
    }
    if (service.requiresAddress) {
      if (!input.address || input.address.trim().length < 8) {
        throw new Error('Ingresa la colonia/calle y referencias para el servicio a domicilio.');
      }
      if (!input.accessNote || input.accessNote.trim().length < 4) {
        throw new Error('Ingresa una nota de acceso (fachada, portón o indicaciones).');
      }
    }

    const resolvedExtras = this.resolveExtras(profile.slug, service.id, input.extraIds);
    const extrasPrice = resolvedExtras.reduce((acc, ex) => acc + ex.price, 0);
    const extrasMinutes = resolvedExtras.reduce((acc, ex) => acc + ex.durationMinutes, 0);
    const totalPrice = service.price + extrasPrice;
    const totalDuration = service.durationMinutes + extrasMinutes;

    const availability = this.isSlotAvailable(
      profile.slug,
      input.date,
      input.time,
      totalDuration,
      undefined,
      input.barberId
    );
    if (!availability.ok) {
      throw new Error(availability.error || 'Horario no disponible.');
    }

    const assignedBarber =
      this.findAvailableBarberForSlot(
        profile.slug,
        input.date,
        input.time,
        totalDuration,
        input.barberId
      ) || getHeadBarber(profile);

    const existingAll = this.getAppointments();
    const appointment: Appointment = {
      id: generateId('APT'),
      folio: generateUniqueFolio(existingAll),
      barbershopSlug: profile.slug,
      barbershopName: profile.businessName,
      serviceId: service.id,
      serviceName: service.name,
      barberId: assignedBarber.id,
      barberName: assignedBarber.name,
      extras: resolvedExtras.map((e) => ({
        id: e.id,
        name: e.name,
        price: e.price,
        durationMinutes: e.durationMinutes,
      })),
      basePrice: service.price,
      price: totalPrice,
      durationMinutes: totalDuration,
      modality: service.requiresAddress ? 'domicilio' : 'estudio',
      styleRequested: input.styleRequested?.trim() || undefined,
      date: input.date,
      time: input.time,
      clientName: cleanName,
      clientWhatsapp: cleanPhone,
      address: service.requiresAddress ? input.address?.trim() : undefined,
      accessNote: service.requiresAddress ? input.accessNote?.trim() : undefined,
      notes: input.notes?.trim() || undefined,
      status: 'pendiente',
      createdAt: new Date().toISOString(),
    };

    let syncedToCloud = false;
    if (isSupabaseConfigured() && supabase) {
      const { error: insertError } = await supabase
        .from('appointments')
        .insert(mapAppointmentToDbRow(appointment));
      if (insertError) {
        throw new Error(`No se pudo registrar en la nube: ${insertError.message}`);
      }
      syncedToCloud = true;
    }

    const nextAppointments = [...existingAll, appointment];
    safeWriteJSON(STORAGE_KEYS.APPOINTMENTS, nextAppointments);

    const clientIds = safeReadJSON<string[]>(STORAGE_KEYS.CLIENT_BOOKING_IDS, []);
    safeWriteJSON(STORAGE_KEYS.CLIENT_BOOKING_IDS, [appointment.id, ...clientIds.slice(0, 29)]);

    const loyalty = this.addLoyaltyStamp(
      `Cita ${appointment.folio} (${profile.businessName}) — ${service.shortName}`,
      appointment.folio
    );
    return { appointment, loyalty, syncedToCloud };
  },

  async rescheduleAppointment(
    appointmentId: string,
    newDate: string,
    newTime: string
  ): Promise<{ appointment: Appointment; syncedToCloud: boolean }> {
    const currentLocal = this.getAppointments().find((a) => a.id === appointmentId);
    if (!currentLocal) {
      throw new Error('No se encontró la cita que deseas reagendar.');
    }

    if (isSupabaseConfigured() && supabase) {
      await this.hydrateFromSupabase(currentLocal.barbershopSlug);
    }

    const existing = this.getAppointments();
    const current = existing.find((a) => a.id === appointmentId);
    if (!current) {
      throw new Error('No se encontró la cita que deseas reagendar.');
    }
    if (current.status === 'cancelada' || current.status === 'completada') {
      throw new Error('Solo se pueden reagendar citas pendientes o confirmadas.');
    }

    const availability = this.isSlotAvailable(
      current.barbershopSlug,
      newDate,
      newTime,
      current.durationMinutes,
      current.id,
      current.barberId
    );
    if (!availability.ok) {
      throw new Error(availability.error || 'El nuevo horario no está disponible.');
    }

    const updatedAt = new Date().toISOString();
    let syncedToCloud = false;
    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase
        .from('appointments')
        .update({
          date: newDate,
          time: newTime,
          status: 'pendiente',
          updated_at: updatedAt,
        })
        .eq('id', appointmentId);
      if (error) {
        throw new Error(`Error al reagendar en la nube: ${error.message}`);
      }
      syncedToCloud = true;
    }

    const updatedAppt: Appointment = {
      ...current,
      date: newDate,
      time: newTime,
      status: 'pendiente',
      updatedAt,
    };

    const nextList = existing.map((a) => (a.id === appointmentId ? updatedAppt : a));
    safeWriteJSON(STORAGE_KEYS.APPOINTMENTS, nextList);
    return { appointment: updatedAppt, syncedToCloud };
  },

  async cancelClientAppointment(appointmentId: string): Promise<{
    appointment: Appointment;
    syncedToCloud: boolean;
  }> {
    const existing = this.getAppointments();
    const current = existing.find((a) => a.id === appointmentId);
    if (!current) {
      throw new Error('No se encontró la cita.');
    }
    if (current.status === 'cancelada') {
      return { appointment: current, syncedToCloud: false };
    }

    const updatedAt = new Date().toISOString();
    let syncedToCloud = false;
    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase
        .from('appointments')
        .update({ status: 'cancelada', updated_at: updatedAt })
        .eq('id', appointmentId);
      if (error) {
        throw new Error(`No se pudo cancelar en la nube: ${error.message}`);
      }
      syncedToCloud = true;
    }

    const cancelled: Appointment = {
      ...current,
      status: 'cancelada',
      updatedAt,
    };

    const nextList = existing.map((a) => (a.id === appointmentId ? cancelled : a));
    safeWriteJSON(STORAGE_KEYS.APPOINTMENTS, nextList);

    const loyalty = this.getLoyaltyState();
    const hasStampForFolio = loyalty.history.some((h) => h.folio === current.folio);
    if (hasStampForFolio && loyalty.stamps > 0) {
      const nextLoyalty: LoyaltyState = {
        ...loyalty,
        stamps: Math.max(0, loyalty.stamps - 1),
        totalVisits: Math.max(0, loyalty.totalVisits - 1),
        history: [
          {
            id: generateId('CNC'),
            date: getLocalTodayISO(),
            label: `Cancelación ${current.folio} (turno liberado)`,
          },
          ...loyalty.history.filter((h) => h.folio !== current.folio).slice(0, 9),
        ],
      };
      safeWriteJSON(STORAGE_KEYS.LOYALTY, nextLoyalty);
    }

    return { appointment: cancelled, syncedToCloud };
  },

  async updateAppointmentStatus(
    id: string,
    status: AppointmentStatus
  ): Promise<{ appointments: Appointment[]; syncedToCloud: boolean }> {
    const updatedAt = new Date().toISOString();
    let syncedToCloud = false;
    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase
        .from('appointments')
        .update({ status, updated_at: updatedAt })
        .eq('id', id);
      if (error) {
        throw new Error(`No se pudo actualizar estado en Supabase: ${error.message}`);
      }
      syncedToCloud = true;
    }

    const existing = this.getAppointments();
    const updated = existing.map((item) =>
      item.id === id ? { ...item, status, updatedAt } : item
    );
    safeWriteJSON(STORAGE_KEYS.APPOINTMENTS, updated);
    return { appointments: updated, syncedToCloud };
  },

  async deleteAppointment(
    id: string
  ): Promise<{ appointments: Appointment[]; syncedToCloud: boolean }> {
    let syncedToCloud = false;
    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('appointments').delete().eq('id', id);
      if (error) {
        throw new Error(`No se pudo eliminar en Supabase: ${error.message}`);
      }
      syncedToCloud = true;
    }

    const existing = this.getAppointments();
    const updated = existing.filter((item) => item.id !== id);
    safeWriteJSON(STORAGE_KEYS.APPOINTMENTS, updated);
    return { appointments: updated, syncedToCloud };
  },

  async toggleBlockedSlot(
    barbershopSlug: string,
    date: string,
    time: string,
    reason: string,
    barberId: string = 'ALL'
  ): Promise<{ blockedSlots: BlockedSlot[]; action: 'added' | 'removed'; syncedToCloud: boolean }> {
    const existingAll = this.getBlockedSlots();
    const match = existingAll.find(
      (b) =>
        b.barbershopSlug === barbershopSlug &&
        b.date === date &&
        b.time === time &&
        (b.barberId || 'ALL') === barberId
    );
    if (match) {
      const res = await this.removeBlockedSlot(match.id);
      return { blockedSlots: res.blockedSlots, action: 'removed', syncedToCloud: res.syncedToCloud };
    }
    const res = await this.addBlockedSlot(barbershopSlug, date, time, reason, barberId);
    return { blockedSlots: res.blockedSlots, action: 'added', syncedToCloud: res.syncedToCloud };
  },

  async addBlockedSlot(
    barbershopSlug: string,
    date: string,
    time: string,
    reason: string,
    barberId: string = 'ALL'
  ): Promise<{ blockedSlots: BlockedSlot[]; syncedToCloud: boolean }> {
    const existingAll = this.getBlockedSlots();
    const alreadyExists = existingAll.some(
      (b) =>
        b.barbershopSlug === barbershopSlug &&
        b.date === date &&
        b.time === time &&
        (b.barberId || 'ALL') === barberId
    );
    if (alreadyExists) {
      throw new Error('Ese horario o día ya se encuentra bloqueado.');
    }

    const block: BlockedSlot = {
      id: generateId('BLK'),
      barbershopSlug,
      date,
      time,
      barberId,
      reason: reason.trim() || 'Bloqueo manual del barbero',
      createdAt: new Date().toISOString(),
    };

    let syncedToCloud = false;
    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('blocked_slots').insert({
        id: block.id,
        barbershop_slug: block.barbershopSlug,
        date: block.date,
        time: block.time,
        barber_id: block.barberId || 'ALL',
        reason: block.reason,
        created_at: block.createdAt,
      });
      if (error) {
        throw new Error(`No se pudo guardar bloqueo en Supabase: ${error.message}`);
      }
      syncedToCloud = true;
    }

    const next = [...existingAll, block];
    safeWriteJSON(STORAGE_KEYS.BLOCKED_SLOTS, next);
    return { blockedSlots: next, syncedToCloud };
  },

  async removeBlockedSlot(
    id: string
  ): Promise<{ blockedSlots: BlockedSlot[]; syncedToCloud: boolean }> {
    let syncedToCloud = false;
    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('blocked_slots').delete().eq('id', id);
      if (error) {
        throw new Error(`No se pudo eliminar bloqueo en Supabase: ${error.message}`);
      }
      syncedToCloud = true;
    }

    const existing = this.getBlockedSlots();
    const next = existing.filter((b) => b.id !== id);
    safeWriteJSON(STORAGE_KEYS.BLOCKED_SLOTS, next);
    return { blockedSlots: next, syncedToCloud };
  },

  addLoyaltyStamp(label: string, folio?: string): LoyaltyState {
    const current = this.getLoyaltyState();
    const target = STUDIO_CONFIG.loyalty.targetStamps;
    const nextRaw = current.stamps + 1;
    const reachedReward = nextRaw >= target;
    const nextStamps = Math.min(nextRaw, target);

    const updated: LoyaltyState = {
      stamps: nextStamps,
      totalVisits: current.totalVisits + 1,
      rewardsUnlocked:
        reachedReward && current.stamps < target
          ? current.rewardsUnlocked + 1
          : current.rewardsUnlocked,
      lastRewardCode:
        reachedReward && !current.lastRewardCode
          ? `VIP-BS-${Math.floor(1000 + Math.random() * 9000)}`
          : current.lastRewardCode,
      history: [
        {
          id: generateId('STP'),
          date: getLocalTodayISO(),
          label,
          folio,
        },
        ...current.history.slice(0, 14),
      ],
    };

    safeWriteJSON(STORAGE_KEYS.LOYALTY, updated);
    return updated;
  },

  redeemLoyaltyReward(): LoyaltyState {
    const current = this.getLoyaltyState();
    if (current.stamps < STUDIO_CONFIG.loyalty.targetStamps) {
      throw new Error(
        `Necesitas ${STUDIO_CONFIG.loyalty.targetStamps} sellos para canjear tu premio VIP.`
      );
    }
    const updated: LoyaltyState = {
      ...current,
      stamps: 0,
      lastRewardCode: undefined,
      history: [
        {
          id: generateId('RDM'),
          date: getLocalTodayISO(),
          label: `Canje VIP: ${STUDIO_CONFIG.loyalty.rewardTitle}`,
        },
        ...current.history.slice(0, 14),
      ],
    };
    safeWriteJSON(STORAGE_KEYS.LOYALTY, updated);
    return updated;
  },

  buildWhatsAppBookingUrl(appointment: Appointment): string {
    const profile =
      this.getBarbershopBySlug(appointment.barbershopSlug) || DEFAULT_BARBERSHOP_PROFILE;
    const head = getHeadBarber(profile);
    const digits = profile.phoneDisplay.replace(/\D/g, '');
    const e164 = digits.length === 10 ? `52${digits}` : digits || STUDIO_CONFIG.whatsappNumberE164;

    const extrasText =
      appointment.extras.length > 0
        ? appointment.extras.map((e) => `${e.name} (+${formatCurrencyMXN(e.price)})`).join(', ')
        : 'Sin extras';

    const modalityText =
      appointment.modality === 'domicilio'
        ? 'Servicio a Domicilio'
        : `En estudio (${profile.businessName} — ${profile.address})`;

    const lines = [
      `Hola ${head.handle}, confirmo mi cita en *${profile.businessName}*:`,
      ``,
      `• *Folio:* ${appointment.folio}`,
      `• *Cliente:* ${appointment.clientName}`,
      `• *WhatsApp:* ${appointment.clientWhatsapp}`,
      `• *Barbero asignado:* ${appointment.barberName || head.name}`,
      `• *Servicio:* ${appointment.serviceName}`,
      `• *Extras:* ${extrasText}`,
      appointment.styleRequested ? `• *Estilo:* ${appointment.styleRequested}` : null,
      `• *Fecha:* ${formatDateHuman(appointment.date)}`,
      `• *Hora:* ${formatTime12h(appointment.time)} (${appointment.durationMinutes} min aprox.)`,
      `• *Modalidad:* ${modalityText}`,
      appointment.address ? `• *Dirección / Colonia:* ${appointment.address}` : null,
      appointment.accessNote ? `• *Nota de acceso:* ${appointment.accessNote}` : null,
      `• *Total estimado:* ${formatCurrencyMXN(appointment.price)}`,
      appointment.notes ? `• *Especificación en silla / Notas:* ${appointment.notes}` : null,
      ``,
      `_(Enviado desde BARBER STUDIO — Recordatorio: Solo mensajes de WhatsApp, no llamadas)_`,
    ].filter((line): line is string => line !== null);

    const encoded = encodeURIComponent(lines.join('\n'));
    return `https://wa.me/${e164}?text=${encoded}`;
  },
};
