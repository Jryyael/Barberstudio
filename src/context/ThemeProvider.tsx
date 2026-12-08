import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_THEME_CONFIG,
  THEME_FONTS,
  buildGoogleFontsUrl,
  getContrastTextColor,
  hexToRgbString,
  normalizeThemeConfig,
} from '../config/themes';
import type { BarbershopProfile, ThemeConfig } from '../types';

interface ThemeContextValue {
  theme: ThemeConfig;
  effectiveTheme: ThemeConfig;
  isLivePreviewActive: boolean;
  setPreviewTheme: (next: ThemeConfig | null) => void;
  preloadAllFonts: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME_CONFIG,
  effectiveTheme: DEFAULT_THEME_CONFIG,
  isLivePreviewActive: false,
  setPreviewTheme: () => {},
  preloadAllFonts: () => {},
});

const GOOGLE_FONT_LINK_ID = 'barber-dynamic-google-fonts';
const GOOGLE_FONT_ALL_LINK_ID = 'barber-catalog-google-fonts';

function injectGoogleFontLink(id: string, href: string): void {
  if (typeof document === 'undefined' || !href) return;
  let link = document.getElementById(id) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  if (link.href !== href) {
    link.href = href;
  }
}

export function applyThemeCssVariables(theme: ThemeConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const headingOption = THEME_FONTS.find((f) => f.name === theme.fontHeading);
  const bodyOption = THEME_FONTS.find((f) => f.name === theme.fontBody);

  root.style.setProperty('--brand-primary', theme.primaryColor);
  root.style.setProperty('--brand-primary-rgb', hexToRgbString(theme.primaryColor));
  root.style.setProperty('--brand-primary-contrast', getContrastTextColor(theme.primaryColor));
  root.style.setProperty('--brand-secondary', theme.secondaryColor);
  root.style.setProperty('--brand-secondary-rgb', hexToRgbString(theme.secondaryColor));
  root.style.setProperty('--brand-bg', theme.backgroundColor);
  root.style.setProperty('--brand-surface', theme.surfaceColor);
  root.style.setProperty('--brand-text', theme.textColor);
  root.style.setProperty('--brand-text-rgb', hexToRgbString(theme.textColor));
  root.style.setProperty('--brand-radius', theme.borderRadius);
  root.style.setProperty(
    '--font-heading',
    `"${theme.fontHeading}", ${headingOption?.category || 'sans-serif'}`
  );
  root.style.setProperty(
    '--font-body',
    `"${theme.fontBody}", ${bodyOption?.category || 'sans-serif'}`
  );

  const fontUrl = buildGoogleFontsUrl([theme.fontHeading, theme.fontBody]);
  injectGoogleFontLink(GOOGLE_FONT_LINK_ID, fontUrl);
}

interface ThemeProviderProps {
  activeShop?: BarbershopProfile;
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ activeShop, children }) => {
  const [previewTheme, setPreviewTheme] = useState<ThemeConfig | null>(null);

  // Limpiar live preview al cambiar de barbería
  useEffect(() => {
    setPreviewTheme(null);
  }, [activeShop?.slug]);

  const savedTheme = useMemo<ThemeConfig>(() => {
    if (!activeShop) return DEFAULT_THEME_CONFIG;
    return normalizeThemeConfig(activeShop.themeConfig, activeShop);
  }, [activeShop]);

  const effectiveTheme = useMemo<ThemeConfig>(() => {
    return previewTheme ? normalizeThemeConfig(previewTheme, activeShop) : savedTheme;
  }, [previewTheme, savedTheme, activeShop]);

  useEffect(() => {
    applyThemeCssVariables(effectiveTheme);
  }, [effectiveTheme]);

  const preloadAllFonts = () => {
    const allUrl = buildGoogleFontsUrl(THEME_FONTS.map((f) => f.name));
    injectGoogleFontLink(GOOGLE_FONT_ALL_LINK_ID, allUrl);
  };

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: savedTheme,
      effectiveTheme,
      isLivePreviewActive: Boolean(previewTheme),
      setPreviewTheme,
      preloadAllFonts,
    }),
    [savedTheme, effectiveTheme, previewTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
