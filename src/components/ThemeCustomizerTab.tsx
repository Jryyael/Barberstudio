import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Loader2,
  Palette,
  RotateCcw,
  Sparkles,
  Type,
  Upload,
} from 'lucide-react';
import {
  BORDER_RADIUS_OPTIONS,
  DEFAULT_THEME_CONFIG,
  THEME_FONTS,
  THEME_PRESETS,
  getContrastTextColor,
  normalizeHexColor,
  normalizeThemeConfig,
} from '../config/themes';
import { useTheme } from '../context/ThemeProvider';
import { bookingService } from '../services/bookingService';
import { uploadBarberMedia } from '../services/storageService';
import type { BarbershopProfile, ThemeConfig, ToastMessage } from '../types';
import { SmartImage } from './SmartImage';

interface ThemeCustomizerTabProps {
  studioProfile: BarbershopProfile;
  onProfileUpdated: (profile: BarbershopProfile) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

const ColorField: React.FC<ColorFieldProps> = ({ label, value, onChange }) => {
  const safeHex = normalizeHexColor(value, '#D4AF37');
  return (
    <div className="rounded-xl bg-[#18181D] border border-white/10 p-3 space-y-2">
      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA]">
        {label}
      </label>
      <div className="flex items-center gap-2.5">
        <input
          type="color"
          aria-label={label}
          value={safeHex}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-10 h-10 rounded-lg border border-white/20 bg-transparent cursor-pointer shrink-0 p-0.5"
        />
        <input
          type="text"
          value={value}
          maxLength={7}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          onBlur={(e) => onChange(normalizeHexColor(e.target.value, safeHex))}
          placeholder="#D4AF37"
          className="w-full rounded-lg bg-[#09090B] border border-white/15 focus:border-[#D4AF37] px-2.5 py-2 text-xs font-mono text-white focus:outline-none"
        />
      </div>
    </div>
  );
};

export const ThemeCustomizerTab: React.FC<ThemeCustomizerTabProps> = ({
  studioProfile,
  onProfileUpdated,
  onNotify,
}) => {
  const { setPreviewTheme, preloadAllFonts } = useTheme();
  const [draft, setDraft] = useState<ThemeConfig>(() =>
    normalizeThemeConfig(studioProfile.themeConfig, studioProfile)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logoUrl' | 'heroImageUrl' | null>(null);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    preloadAllFonts();
  }, [preloadAllFonts]);

  useEffect(() => {
    setDraft(normalizeThemeConfig(studioProfile.themeConfig, studioProfile));
  }, [studioProfile]);

  useEffect(() => {
    return () => {
      setPreviewTheme(null);
    };
  }, [setPreviewTheme]);

  const applyDraftUpdate = (patch: Partial<ThemeConfig>) => {
    setSaveError('');
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      setPreviewTheme(next);
      return next;
    });
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    applyDraftUpdate({ ...preset.config });
  };

  const handleResetDefault = () => {
    const resetTheme = normalizeThemeConfig(
      {
        ...DEFAULT_THEME_CONFIG,
        heroTitle: studioProfile.businessName,
        logoUrl: studioProfile.logoImage || '',
        heroImageUrl: studioProfile.coverImage || '',
      },
      studioProfile
    );
    setSaveError('');
    setDraft(resetTheme);
    setPreviewTheme(resetTheme);
    onNotify({
      type: 'info',
      title: 'Vista previa restablecida',
      description: 'Presiona "Guardar Cambios" para aplicar los valores por defecto.',
    });
  };

  const handleUploadImage = async (field: 'logoUrl' | 'heroImageUrl', file?: File) => {
    if (!file) return;
    setUploadingField(field);
    setSaveError('');
    try {
      const { url, source } = await uploadBarberMedia(file, {
        slug: studioProfile.slug,
        category: field === 'logoUrl' ? 'logo' : 'cover',
        maxDimension: field === 'heroImageUrl' ? 1200 : 600,
      });
      applyDraftUpdate({ [field]: url });
      onNotify({
        type: 'success',
        title: field === 'logoUrl' ? 'Logotipo cargado' : 'Portada cargada',
        description:
          source === 'supabase'
            ? 'Subido a Supabase Storage. Guarda cambios para publicar.'
            : 'Optimizado localmente. Guarda cambios para publicar.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la imagen.';
      setSaveError(msg);
      onNotify({ type: 'error', title: 'Error cargando imagen', description: msg });
    } finally {
      setUploadingField(null);
    }
  };

  const handleSaveTheme = async () => {
    if (isSaving || uploadingField) return;
    setIsSaving(true);
    setSaveError('');

    try {
      const { profile: updated, syncedToCloud } = await bookingService.updateThemeConfig(
        studioProfile.slug,
        draft
      );
      setPreviewTheme(null);
      onProfileUpdated(updated);
      onNotify({
        type: 'success',
        title: syncedToCloud
          ? '✓ Apariencia y marca guardadas en la nube'
          : '✓ Apariencia y marca guardadas localmente',
        description: `Los cambios de /b/${updated.slug} ya están publicados para tus clientes.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar la apariencia en Supabase.';
      setSaveError(msg);
      onNotify({
        type: 'error',
        title: 'No se pudieron guardar los cambios',
        description: msg,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const primaryContrast = getContrastTextColor(draft.primaryColor);
  const activePreset = THEME_PRESETS.find(
    (p) =>
      p.config.primaryColor.toUpperCase() === draft.primaryColor.toUpperCase() &&
      p.config.backgroundColor.toUpperCase() === draft.backgroundColor.toUpperCase()
  );

  return (
    <div className="space-y-6">
      {/* 1. Live Preview en tiempo real */}
      <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/35 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
            <Eye className="w-4 h-4 text-[#D4AF37]" />
            <span>Vista Previa en Vivo (Refleja al instante en tu sitio)</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-300">
            Live Preview Activo
          </span>
        </div>

        {/* Mini tarjeta interactiva usando exactamente las variables del borrador */}
        <div
          className="overflow-hidden border transition-all"
          style={{
            backgroundColor: draft.backgroundColor,
            color: draft.textColor,
            borderColor: `${draft.primaryColor}55`,
            borderRadius: draft.borderRadius,
            fontFamily: `"${draft.fontBody}", sans-serif`,
          }}
        >
          <div className="relative h-28 sm:h-32 overflow-hidden">
            <SmartImage
              src={draft.heroImageUrl || studioProfile.coverImage}
              alt="Preview portada"
              fallbackLabel={studioProfile.businessName}
            />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to top, ${draft.backgroundColor} 5%, rgba(0,0,0,0.35) 100%)`,
              }}
            />
            {draft.slogan?.trim() && (
              <span
                className="absolute top-2.5 left-3 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest"
                style={{
                  backgroundColor: draft.secondaryColor,
                  color: draft.primaryColor,
                  borderRadius: draft.borderRadius,
                  border: `1px solid ${draft.primaryColor}55`,
                }}
              >
                {draft.slogan}
              </span>
            )}
          </div>

          <div className="px-4 pb-4 -mt-8 relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-3">
              <div
                className="w-16 h-16 rounded-full p-0.5 shrink-0 overflow-hidden"
                style={{ backgroundColor: draft.primaryColor }}
              >
                <div
                  className="w-full h-full rounded-full overflow-hidden"
                  style={{ backgroundColor: draft.surfaceColor }}
                >
                  <SmartImage
                    src={draft.logoUrl || studioProfile.logoImage}
                    alt="Preview logo"
                    fallbackLabel={studioProfile.businessName.slice(0, 2)}
                  />
                </div>
              </div>
              <div className="min-w-0">
                <p
                  className="text-lg sm:text-xl font-bold uppercase leading-tight truncate"
                  style={{
                    color: draft.primaryColor,
                    fontFamily: `"${draft.fontHeading}", sans-serif`,
                  }}
                >
                  {studioProfile.businessName}
                </p>
                <p
                  className="text-xs sm:text-sm font-semibold truncate"
                  style={{
                    color: draft.textColor,
                    fontFamily: `"${draft.fontHeading}", sans-serif`,
                  }}
                >
                  {draft.heroTitle || 'Estilo y Precisión en Cada Corte'}
                </p>
                <p className="text-[11px] opacity-80 line-clamp-1">
                  {draft.heroSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                className="px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider shadow-sm"
                style={{
                  backgroundColor: draft.primaryColor,
                  color: primaryContrast,
                  borderRadius: draft.borderRadius,
                }}
              >
                Agendar Cita
              </div>
              <div
                className="px-3 py-2 text-xs font-bold border"
                style={{
                  backgroundColor: draft.surfaceColor,
                  color: draft.textColor,
                  borderColor: `${draft.primaryColor}55`,
                  borderRadius: draft.borderRadius,
                }}
              >
                Catálogo
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Paletas Predefinidas de 1 Clic */}
      <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/25 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          <span>1. Paletas Predefinidas de 1 Clic</span>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          {THEME_PRESETS.map((preset) => {
            const isSelected = activePreset?.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`text-left rounded-xl p-3.5 border transition-all flex items-start justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#18181D] border-[#D4AF37] shadow-gold-sm'
                    : 'bg-[#121216] border-white/10 hover:border-[#D4AF37]/50'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-bold text-[#F5EFE0] truncate">
                      {preset.name}
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />}
                  </div>
                  <p className="text-[11px] text-[#A1A1AA]">{preset.description}</p>
                  <p className="text-[10px] text-[#D4AF37] font-mono">
                    {preset.config.fontHeading} + {preset.config.fontBody}
                  </p>
                </div>
                <div className="flex items-center -space-x-1.5 shrink-0 pt-0.5">
                  {[
                    preset.config.primaryColor,
                    preset.config.backgroundColor,
                    preset.config.surfaceColor,
                    preset.config.textColor,
                  ].map((hex, i) => (
                    <span
                      key={`${preset.id}-swatch-${i}`}
                      className="w-5 h-5 rounded-full border border-white/25"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Selectores de Color Personalizados y Bordes */}
      <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/25 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
          <Palette className="w-4 h-4 text-[#D4AF37]" />
          <span>2. Colores Personalizados &amp; Estilo de Bordes</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <ColorField
            label="Color Principal (Botones y Acentos)"
            value={draft.primaryColor}
            onChange={(hex) => applyDraftUpdate({ primaryColor: hex })}
          />
          <ColorField
            label="Color Secundario"
            value={draft.secondaryColor}
            onChange={(hex) => applyDraftUpdate({ secondaryColor: hex })}
          />
          <ColorField
            label="Fondo Principal"
            value={draft.backgroundColor}
            onChange={(hex) => applyDraftUpdate({ backgroundColor: hex })}
          />
          <ColorField
            label="Tarjetas y Superficies"
            value={draft.surfaceColor}
            onChange={(hex) => applyDraftUpdate({ surfaceColor: hex })}
          />
          <ColorField
            label="Color de Texto"
            value={draft.textColor}
            onChange={(hex) => applyDraftUpdate({ textColor: hex })}
          />

          <div className="rounded-xl bg-[#18181D] border border-white/10 p-3 space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA]">
              Redondez de Tarjetas y Botones
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {BORDER_RADIUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => applyDraftUpdate({ borderRadius: opt.value })}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                    draft.borderRadius === opt.value
                      ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37]'
                      : 'bg-[#09090B] text-[#E4E4E7] border-white/10 hover:border-[#D4AF37]/50'
                  }`}
                >
                  {opt.label} ({opt.value})
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Selector de Tipografías (Google Fonts) */}
      <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/25 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
          <Type className="w-4 h-4 text-[#D4AF37]" />
          <span>3. Tipografías de Marca (Google Fonts en Tiempo Real)</span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase text-[#A1A1AA]">
              Fuente para Títulos (Headings)
            </label>
            <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
              {THEME_FONTS.map((font) => {
                const active = draft.fontHeading === font.name;
                return (
                  <button
                    key={`h-${font.name}`}
                    type="button"
                    onClick={() => applyDraftUpdate({ fontHeading: font.name })}
                    className={`text-left px-3 py-2 rounded-xl border transition-all ${
                      active
                        ? 'bg-[#18181D] border-[#D4AF37] text-[#F3E5AB]'
                        : 'bg-[#121216] border-white/10 text-[#E4E4E7] hover:border-[#D4AF37]/40'
                    }`}
                  >
                    <p
                      className="text-sm font-bold leading-tight truncate"
                      style={{ fontFamily: `"${font.name}", ${font.category}` }}
                    >
                      {font.name}
                    </p>
                    <p className="text-[10px] text-[#A1A1AA] truncate">{font.sampleLabel}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase text-[#A1A1AA]">
              Fuente para Textos (Body)
            </label>
            <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
              {THEME_FONTS.map((font) => {
                const active = draft.fontBody === font.name;
                return (
                  <button
                    key={`b-${font.name}`}
                    type="button"
                    onClick={() => applyDraftUpdate({ fontBody: font.name })}
                    className={`text-left px-3 py-2 rounded-xl border transition-all ${
                      active
                        ? 'bg-[#18181D] border-[#D4AF37] text-[#F3E5AB]'
                        : 'bg-[#121216] border-white/10 text-[#E4E4E7] hover:border-[#D4AF37]/40'
                    }`}
                  >
                    <p
                      className="text-sm font-semibold leading-tight truncate"
                      style={{ fontFamily: `"${font.name}", ${font.category}` }}
                    >
                      {font.name}
                    </p>
                    <p className="text-[10px] text-[#A1A1AA] truncate">{font.sampleLabel}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Muestra tipográfica en vivo */}
        <div
          className="rounded-xl p-3.5 border border-white/10 space-y-1"
          style={{ backgroundColor: draft.surfaceColor, color: draft.textColor }}
        >
          <p
            className="text-lg sm:text-xl font-bold uppercase tracking-wide"
            style={{ fontFamily: `"${draft.fontHeading}", sans-serif`, color: draft.primaryColor }}
          >
            {studioProfile.businessName} — {draft.fontHeading}
          </p>
          <p className="text-xs sm:text-sm opacity-90" style={{ fontFamily: `"${draft.fontBody}", sans-serif` }}>
            Así se verán las descripciones de tus cortes, precios y confirmaciones usando{' '}
            <strong>{draft.fontBody}</strong>.
          </p>
        </div>
      </div>

      {/* 5. Editor de Textos e Imágenes */}
      <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/25 p-4 space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
          <ImageIcon className="w-4 h-4 text-[#D4AF37]" />
          <span>4. Textos del Hero, Logotipo y Portada</span>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
              Título Principal del Hero
            </label>
            <input
              type="text"
              value={draft.heroTitle}
              onChange={(e) => applyDraftUpdate({ heroTitle: e.target.value })}
              placeholder="Estilo y Precisión en Cada Corte"
              className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
              Slogan / Etiqueta Superior (Opcional)
            </label>
            <input
              type="text"
              value={draft.slogan || ''}
              onChange={(e) => applyDraftUpdate({ slogan: e.target.value })}
              placeholder="Ej. Alta Barbería desde 2020"
              className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
              Subtítulo / Descripción del Estudio
            </label>
            <input
              type="text"
              value={draft.heroSubtitle}
              onChange={(e) => applyDraftUpdate({ heroSubtitle: e.target.value })}
              placeholder="Agenda tu cita en segundos con nuestros barberos expertos."
              className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-1">
          {/* Subida / URL Logotipo */}
          <div className="rounded-xl bg-[#18181D] border border-white/12 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F3E5AB]">Logotipo de Marca</span>
              <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#09090B] border border-[#D4AF37]/40 hover:border-[#D4AF37] text-[11px] font-bold text-[#F3E5AB]">
                {uploadingField === 'logoUrl' ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Upload className="w-3 h-3" />
                )}
                <span>{uploadingField === 'logoUrl' ? 'Subiendo...' : 'Subir Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={Boolean(uploadingField)}
                  className="sr-only"
                  onChange={(e) => {
                    void handleUploadImage('logoUrl', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#D4AF37] bg-[#09090B]">
                <SmartImage
                  src={draft.logoUrl || studioProfile.logoImage}
                  alt="Logo"
                  fallbackLabel={studioProfile.businessName.slice(0, 2)}
                />
              </div>
            </div>
            <input
              type="url"
              value={draft.logoUrl.startsWith('data:') ? '' : draft.logoUrl}
              onChange={(e) => applyDraftUpdate({ logoUrl: e.target.value })}
              placeholder={
                draft.logoUrl.startsWith('data:')
                  ? 'Logo optimizado cargado'
                  : 'O pega URL pública del logotipo'
              }
              className="w-full rounded-lg bg-[#09090B] border border-white/10 px-2.5 py-1.5 text-[11px] text-white"
            />
          </div>

          {/* Subida / URL Portada */}
          <div className="rounded-xl bg-[#18181D] border border-white/12 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F3E5AB]">Imagen de Portada (Hero)</span>
              <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#09090B] border border-[#D4AF37]/40 hover:border-[#D4AF37] text-[11px] font-bold text-[#F3E5AB]">
                {uploadingField === 'heroImageUrl' ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Upload className="w-3 h-3" />
                )}
                <span>{uploadingField === 'heroImageUrl' ? 'Subiendo...' : 'Subir Portada'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={Boolean(uploadingField)}
                  className="sr-only"
                  onChange={(e) => {
                    void handleUploadImage('heroImageUrl', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <div className="aspect-[16/7] w-full rounded-lg overflow-hidden border border-[#D4AF37]/30 bg-[#09090B]">
              <SmartImage
                src={draft.heroImageUrl || studioProfile.coverImage}
                alt="Portada"
                fallbackLabel={studioProfile.businessName}
              />
            </div>
            <input
              type="url"
              value={draft.heroImageUrl.startsWith('data:') ? '' : draft.heroImageUrl}
              onChange={(e) => applyDraftUpdate({ heroImageUrl: e.target.value })}
              placeholder={
                draft.heroImageUrl.startsWith('data:')
                  ? 'Portada optimizada cargada'
                  : 'O pega URL pública de la portada'
              }
              className="w-full rounded-lg bg-[#09090B] border border-white/10 px-2.5 py-1.5 text-[11px] text-white"
            />
          </div>
        </div>
      </div>

      {saveError && (
        <p role="alert" className="text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5">
          {saveError}
        </p>
      )}

      {/* Acciones Finales */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={handleResetDefault}
          disabled={isSaving || Boolean(uploadingField)}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#09090B] border border-white/15 hover:border-white/40 text-xs font-bold text-[#E4E4E7] disabled:opacity-50"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restablecer por defecto</span>
        </button>

        <button
          type="button"
          onClick={() => void handleSaveTheme()}
          disabled={isSaving || Boolean(uploadingField)}
          className="gold-shimmer min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm shadow-gold disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin relative z-10" />
              <span className="relative z-10">Guardando en Supabase...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 relative z-10" />
              <span className="relative z-10">Guardar Cambios</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
