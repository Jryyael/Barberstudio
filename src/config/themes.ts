import type { BarbershopProfile, ThemeConfig } from '../types';

export interface FontOption {
  name: string;
  category: 'serif' | 'sans-serif' | 'display';
  googleFamily: string;
  recommendedFor: 'heading' | 'body' | 'both';
  sampleLabel: string;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  config: Omit<ThemeConfig, 'heroTitle' | 'heroSubtitle' | 'slogan' | 'logoUrl' | 'heroImageUrl'>;
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  primaryColor: '#D4AF37',
  secondaryColor: '#18181B',
  backgroundColor: '#09090B',
  surfaceColor: '#121215',
  textColor: '#FAFAFA',
  fontHeading: 'Oswald',
  fontBody: 'Inter',
  borderRadius: '0.75rem',
  heroTitle: 'Estilo y Precisión en Cada Corte',
  heroSubtitle: 'Agenda tu cita en segundos con nuestros barberos expertos.',
  slogan: '',
  logoUrl: '',
  heroImageUrl: '',
};

export const THEME_FONTS: FontOption[] = [
  {
    name: 'Oswald',
    category: 'sans-serif',
    googleFamily: 'Oswald:wght@500;600;700',
    recommendedFor: 'heading',
    sampleLabel: 'Urbano / Clásico Condensado',
  },
  {
    name: 'Playfair Display',
    category: 'serif',
    googleFamily: 'Playfair+Display:wght@600;700;800',
    recommendedFor: 'heading',
    sampleLabel: 'Editorial / Elegante Serif',
  },
  {
    name: 'Cinzel',
    category: 'serif',
    googleFamily: 'Cinzel:wght@600;700;800',
    recommendedFor: 'heading',
    sampleLabel: 'Grecorromano / Imperial',
  },
  {
    name: 'Bebas Neue',
    category: 'display',
    googleFamily: 'Bebas+Neue',
    recommendedFor: 'heading',
    sampleLabel: 'Alto Impacto / Streetwear',
  },
  {
    name: 'Montserrat',
    category: 'sans-serif',
    googleFamily: 'Montserrat:wght@400;500;600;700;800',
    recommendedFor: 'both',
    sampleLabel: 'Geométrico Moderno',
  },
  {
    name: 'Poppins',
    category: 'sans-serif',
    googleFamily: 'Poppins:wght@400;500;600;700',
    recommendedFor: 'both',
    sampleLabel: 'Limpio / Amigable',
  },
  {
    name: 'Inter',
    category: 'sans-serif',
    googleFamily: 'Inter:wght@400;500;600;700;800',
    recommendedFor: 'body',
    sampleLabel: 'Legibilidad Premium UI',
  },
  {
    name: 'Roboto',
    category: 'sans-serif',
    googleFamily: 'Roboto:wght@400;500;700',
    recommendedFor: 'body',
    sampleLabel: 'Versátil / Directo',
  },
  {
    name: 'Space Grotesk',
    category: 'sans-serif',
    googleFamily: 'Space+Grotesk:wght@500;600;700',
    recommendedFor: 'both',
    sampleLabel: 'Vanguardia / Técnico',
  },
  {
    name: 'Lora',
    category: 'serif',
    googleFamily: 'Lora:wght@400;500;600;700',
    recommendedFor: 'body',
    sampleLabel: 'Vintage / Artesanal',
  },
];

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'classic-gold',
    name: 'Clásico Dorado & Negro',
    description: 'Estética imperial en oro antiguo y mármol oscuro.',
    config: {
      primaryColor: '#D4AF37',
      secondaryColor: '#18181B',
      backgroundColor: '#09090B',
      surfaceColor: '#121215',
      textColor: '#FAFAFA',
      fontHeading: 'Oswald',
      fontBody: 'Inter',
      borderRadius: '0.75rem',
    },
  },
  {
    id: 'urban-red',
    name: 'Urbano Rojo & Carbón',
    description: 'Contraste street-barber con acento carmesí intenso.',
    config: {
      primaryColor: '#EF4444',
      secondaryColor: '#1F1F25',
      backgroundColor: '#0A0A0C',
      surfaceColor: '#141418',
      textColor: '#F4F4F5',
      fontHeading: 'Bebas Neue',
      fontBody: 'Montserrat',
      borderRadius: '0.5rem',
    },
  },
  {
    id: 'minimal-wood',
    name: 'Minimalista Blanco & Madera',
    description: 'Tonos cálidos en nogal tostado y marfil luminoso.',
    config: {
      primaryColor: '#C89B6E',
      secondaryColor: '#292524',
      backgroundColor: '#171412',
      surfaceColor: '#221E1B',
      textColor: '#FAFAF9',
      fontHeading: 'Playfair Display',
      fontBody: 'Poppins',
      borderRadius: '1rem',
    },
  },
  {
    id: 'vintage-emerald',
    name: 'Vintage Verde Esmeralda',
    description: 'Sastrería clásica británica con verde esmeralda y crema.',
    config: {
      primaryColor: '#10B981',
      secondaryColor: '#132A23',
      backgroundColor: '#071410',
      surfaceColor: '#0D201A',
      textColor: '#ECFDF5',
      fontHeading: 'Cinzel',
      fontBody: 'Lora',
      borderRadius: '0.75rem',
    },
  },
];

export const BORDER_RADIUS_OPTIONS = [
  { label: 'Recto', value: '0.25rem' },
  { label: 'Clásico', value: '0.75rem' },
  { label: 'Suave', value: '1rem' },
  { label: 'Redondeado', value: '1.5rem' },
] as const;

export function normalizeHexColor(input: string | undefined, fallback: string): string {
  const clean = (input || '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(clean)) return clean.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(clean)) {
    const [, r, g, b] = clean;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgbString(hex: string): string {
  const safe = normalizeHexColor(hex, '#D4AF37').slice(1);
  const r = parseInt(safe.slice(0, 2), 16);
  const g = parseInt(safe.slice(2, 4), 16);
  const b = parseInt(safe.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export function getContrastTextColor(hex: string): string {
  const safe = normalizeHexColor(hex, '#D4AF37').slice(1);
  const r = parseInt(safe.slice(0, 2), 16);
  const g = parseInt(safe.slice(2, 4), 16);
  const b = parseInt(safe.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.56 ? '#09090B' : '#FAFAFA';
}

export function buildGoogleFontsUrl(fonts: string[]): string {
  const uniqueNames = Array.from(new Set(fonts.filter(Boolean)));
  const families = uniqueNames
    .map((name) => THEME_FONTS.find((f) => f.name === name)?.googleFamily)
    .filter((f): f is string => Boolean(f));

  if (families.length === 0) return '';
  return `https://fonts.googleapis.com/css2?${families
    .map((f) => `family=${f}`)
    .join('&')}&display=swap`;
}

export function normalizeThemeConfig(
  raw?: Partial<ThemeConfig> | null,
  profileFallback?: Pick<Partial<BarbershopProfile>, 'logoImage' | 'coverImage' | 'businessName'>
): ThemeConfig {
  const source = raw || {};
  return {
    primaryColor: normalizeHexColor(source.primaryColor, DEFAULT_THEME_CONFIG.primaryColor),
    secondaryColor: normalizeHexColor(source.secondaryColor, DEFAULT_THEME_CONFIG.secondaryColor),
    backgroundColor: normalizeHexColor(
      source.backgroundColor,
      DEFAULT_THEME_CONFIG.backgroundColor
    ),
    surfaceColor: normalizeHexColor(source.surfaceColor, DEFAULT_THEME_CONFIG.surfaceColor),
    textColor: normalizeHexColor(source.textColor, DEFAULT_THEME_CONFIG.textColor),
    fontHeading:
      THEME_FONTS.find((f) => f.name === source.fontHeading)?.name ||
      DEFAULT_THEME_CONFIG.fontHeading,
    fontBody:
      THEME_FONTS.find((f) => f.name === source.fontBody)?.name || DEFAULT_THEME_CONFIG.fontBody,
    borderRadius: source.borderRadius?.trim() || DEFAULT_THEME_CONFIG.borderRadius,
    heroTitle:
      source.heroTitle?.trim() ||
      profileFallback?.businessName?.trim() ||
      DEFAULT_THEME_CONFIG.heroTitle,
    heroSubtitle: source.heroSubtitle?.trim() || DEFAULT_THEME_CONFIG.heroSubtitle,
    slogan: source.slogan?.trim() || '',
    logoUrl: source.logoUrl?.trim() || profileFallback?.logoImage?.trim() || '',
    heroImageUrl: source.heroImageUrl?.trim() || profileFallback?.coverImage?.trim() || '',
  };
}
