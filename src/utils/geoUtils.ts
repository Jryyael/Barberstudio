export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface KnownZone {
  label: string;
  coords: GeoCoordinates;
  keywords: string[];
}

/**
 * Zonas y colonias principales de Santo Domingo Tehuantepec, Oaxaca
 * para cálculo de proximidad cuando el usuario ingresa su ubicación manual o usa GPS.
 */
export const TEHUANTEPEC_ZONES: KnownZone[] = [
  {
    label: 'Barrio Laborio',
    coords: { lat: 16.3238, lng: -95.2412 },
    keywords: ['laborio', 'donaji', 'josefa'],
  },
  {
    label: 'Col. Centro',
    coords: { lat: 16.3264, lng: -95.2391 },
    keywords: ['centro', 'zocalo', 'parque', '5 de mayo', 'hidalgo'],
  },
  {
    label: 'Barrio Santa Cruz',
    coords: { lat: 16.3189, lng: -95.2468 },
    keywords: ['santa cruz', 'tagolaba'],
  },
  {
    label: 'Barrio Guichivere',
    coords: { lat: 16.3289, lng: -95.2439 },
    keywords: ['guichivere', 'guichibere'],
  },
  {
    label: 'Barrio Jalisco',
    coords: { lat: 16.3304, lng: -95.2345 },
    keywords: ['jalisco'],
  },
  {
    label: 'Col. Benito Juárez',
    coords: { lat: 16.3342, lng: -95.2478 },
    keywords: ['benito juarez', 'juarez', 'crucero'],
  },
  {
    label: 'Barrio Lieza / La Soledad',
    coords: { lat: 16.3212, lng: -95.2356 },
    keywords: ['lieza', 'soledad', 'san juanico'],
  },
];

export const DEFAULT_CENTER_COORDS: GeoCoordinates = { lat: 16.3264, lng: -95.2391 };

/**
 * Fórmula de Haversine para calcular la distancia real en kilómetros entre 2 puntos GPS.
 */
export function haversineDistanceKm(a: GeoCoordinates, b: GeoCoordinates): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

export function formatDistanceLabel(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.max(50, Math.round((distanceKm * 1000) / 10) * 10);
    return `A ${meters}m`;
  }
  return `A ${distanceKm.toFixed(1)} km`;
}

/**
 * Resuelve coordenadas aproximadas a partir de calle o colonia ingresada manualmente.
 */
export function resolveCoordinatesFromQuery(query: string): {
  coords: GeoCoordinates;
  matchedLabel: string;
} {
  const normalized = query
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  for (const zone of TEHUANTEPEC_ZONES) {
    if (zone.keywords.some((kw) => normalized.includes(kw))) {
      return { coords: zone.coords, matchedLabel: zone.label };
    }
  }

  return { coords: DEFAULT_CENTER_COORDS, matchedLabel: 'Centro de Tehuantepec' };
}

export function buildLatLngGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function isValidGoogleMapsLink(url: string): boolean {
  const clean = url.trim().toLowerCase();
  if (!clean) return false;
  return (
    clean.includes('maps.app.goo.gl') ||
    clean.includes('goo.gl/maps') ||
    clean.includes('google.com/maps') ||
    clean.includes('maps.google.')
  );
}

/**
 * Extrae coordenadas lat/lng si el link pegado de Google Maps las contiene (@lat,lng o ?q=lat,lng).
 */
export function extractCoordsFromGoogleMapsUrl(url: string): GeoCoordinates | null {
  const match =
    url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ||
    url.match(/[?&](?:q|ll|center)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export interface NominatimReverseResult {
  address: string;
  city: string;
  neighborhood: string;
}

/**
 * Consulta la API pública de Nominatim (OpenStreetMap) para convertir lat/lng en dirección legible.
 */
export async function reverseGeocodeNominatim(
  lat: number,
  lng: number
): Promise<NominatimReverseResult> {
  try {
    const endpoint = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
      lat.toFixed(6)
    )}&lon=${encodeURIComponent(lng.toFixed(6))}&accept-language=es&addressdetails=1`;

    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!response.ok) {
      throw new Error(`Nominatim HTTP ${response.status}`);
    }
    const data = (await response.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
    };
    const addr = data.address || {};
    const road = [addr.road, addr.house_number].filter(Boolean).join(' ').trim();
    const suburb = addr.neighbourhood || addr.suburb || addr.quarter || addr.residential || '';
    const city =
      addr.city || addr.town || addr.village || addr.municipality || addr.state || '';
    const country = addr.country || '';

    const shortParts = [road, suburb, city].filter(Boolean);
    const shortAddress =
      shortParts.length > 0
        ? shortParts.join(', ')
        : data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

    const cityLabel = [city, addr.state, country].filter(Boolean).join(', ');

    return {
      address: shortAddress,
      city: cityLabel,
      neighborhood: suburb,
    };
  } catch {
    return {
      address: `Ubicación GPS (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
      city: '',
      neighborhood: '',
    };
  }
}
