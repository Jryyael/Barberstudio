import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ImagePlus,
  Instagram,
  KeyRound,
  Loader2,
  Plus,
  Scissors,
  Sparkles,
  Store,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_PLACEHOLDER_IMAGES,
  GALLERY_LIMITS,
  STUDIO_CONFIG,
  countBarbershopPhotos,
  slugifyBarbershopName,
} from '../config/services';
import { bookingService } from '../services/bookingService';
import { uploadBarberMedia } from '../services/storageService';
import type {
  BarberMember,
  BarberService,
  BarbershopProfile,
  StudioMode,
  ToastMessage,
} from '../types';
import { formatPhone10 } from '../utils/dateUtils';
import { TEHUANTEPEC_ZONES, resolveCoordinatesFromQuery } from '../utils/geoUtils';
import { parseInstagramInput } from '../utils/instagramUtils';
import { LocationSelectorField } from './LocationPickerModal';
import { SmartImage } from './SmartImage';

interface StudioSetupFormProps {
  mode: 'create' | 'edit';
  profile?: BarbershopProfile;
  initialSlugHint?: string;
  onSaved: (saved: BarbershopProfile) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}

const BADGE_PRESETS = ['', 'Más Pedido', 'VIP', 'Detox Total', 'Visagismo', 'A Domicilio'];

function sanitizeSlugWhileTyping(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 42);
}

function buildEmptyCreateDraft(initialSlugHint?: string): Omit<BarbershopProfile, 'createdAt'> {
  const cleanHint = initialSlugHint ? slugifyBarbershopName(initialSlugHint) : '';
  return {
    slug: cleanHint,
    mode: 'individual',
    businessName: cleanHint
      ? cleanHint.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : '',
    sede: 'Tehuantepec, Oaxaca',
    neighborhood: 'Col. Centro',
    address: '',
    googleMapsUrl: '',
    coverImage: DEFAULT_PLACEHOLDER_IMAGES.coverImage,
    logoImage: DEFAULT_PLACEHOLDER_IMAGES.logoImage,
    phoneDisplay: '',
    studioInstagram: '',
    adminPin: '',
    barbers: [],
    services: [],
  };
}

export const StudioSetupForm: React.FC<StudioSetupFormProps> = ({
  mode,
  profile,
  initialSlugHint,
  onSaved,
  onNotify,
}) => {
  const [draft, setDraft] = useState<Omit<BarbershopProfile, 'createdAt'>>(() =>
    mode === 'edit' && profile ? profile : buildEmptyCreateDraft(initialSlugHint)
  );
  const [isSlugTouched, setIsSlugTouched] = useState<boolean>(Boolean(initialSlugHint));
  const [galleryLimitNotice, setGalleryLimitNotice] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [servicePhotoUrlInputs, setServicePhotoUrlInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (mode === 'edit' && profile) {
      setDraft(profile);
    }
  }, [mode, profile]);

  const totalPhotosUsed = countBarbershopPhotos(draft);
  const maxPhotos = GALLERY_LIMITS.MAX_PHOTOS_PER_BARBERSHOP;
  const photoUsagePct = Math.min(100, Math.round((totalPhotosUsed / maxPhotos) * 100));
  const limitMessage = `Límite actual de galería alcanzado: ${maxPhotos}/${maxPhotos} fotos. Elimina una foto existente para subir una nueva.`;

  const checkCanAddPhoto = (delta: number): boolean => {
    if (totalPhotosUsed + delta > maxPhotos) {
      setGalleryLimitNotice(limitMessage);
      onNotify({
        type: 'warning',
        title: `Galería al límite (${maxPhotos}/${maxPhotos})`,
        description: limitMessage,
      });
      return false;
    }
    setGalleryLimitNotice('');
    return true;
  };

  const handleModeChange = (nextMode: StudioMode) => {
    setDraft((prev) => {
      const nextIsSolo = nextMode === 'individual';
      if (mode === 'edit' && nextMode === 'barbershop' && prev.barbers.length < 2) {
        return {
          ...prev,
          mode: nextMode,
          isSolo: false,
          barbers: [
            prev.barbers[0],
            {
              id: `barber-${Date.now().toString(36)}`,
              name: 'Barbero Auxiliar 1',
              handle: '@barber_team1',
              phone: '',
              pin: '',
              role: 'Barbero',
              accessRole: 'barber',
              specialty: 'Taper, Crop & Perfilado',
              photoUrl: totalPhotosUsed < maxPhotos ? DEFAULT_PLACEHOLDER_IMAGES.barberPortrait : '',
              active: true,
              openHour: 10,
              closeHour: 20,
              closedWeekdays: [0],
            },
          ],
        };
      }
      return { ...prev, mode: nextMode, isSolo: nextIsSolo };
    });
  };

  const handleBusinessNameChange = (value: string) => {
    setDraft((prev) => ({
      ...prev,
      businessName: value,
      slug: mode === 'create' && !isSlugTouched ? slugifyBarbershopName(value) : prev.slug,
    }));
  };

  const updateBarber = (index: number, patch: Partial<BarberMember>) => {
    setDraft((prev) => ({
      ...prev,
      barbers: prev.barbers.map((b, i) => (i === index ? { ...b, ...patch } : b)),
    }));
  };

  const handleBarberPhotoUpload = async (index: number, file?: File) => {
    if (!file) return;
    const currentHadPhoto = Boolean(draft.barbers[index]?.photoUrl?.trim());
    if (!currentHadPhoto && !checkCanAddPhoto(1)) return;

    const targetSlug = draft.slug || slugifyBarbershopName(draft.businessName) || 'studio';
    setUploadingTarget(`barber-${index}`);
    try {
      const { url, source } = await uploadBarberMedia(file, {
        slug: targetSlug,
        category: 'barber',
        maxDimension: 900,
      });
      updateBarber(index, { photoUrl: url });
      onNotify({
        type: 'success',
        title: 'Foto de barbero actualizada',
        description:
          source === 'supabase' ? 'Guardada en Supabase Storage.' : 'Optimizada y guardada localmente.',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'No se pudo cargar la imagen',
        description: err instanceof Error ? err.message : 'Intenta con otra imagen.',
      });
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleBrandImageUpload = async (field: 'coverImage' | 'logoImage', file?: File) => {
    if (!file) return;
    const hadPhoto = Boolean(draft[field]?.trim());
    if (!hadPhoto && !checkCanAddPhoto(1)) return;

    const targetSlug = draft.slug || slugifyBarbershopName(draft.businessName) || 'studio';
    setUploadingTarget(field);
    try {
      const { url, source } = await uploadBarberMedia(file, {
        slug: targetSlug,
        category: field === 'coverImage' ? 'cover' : 'logo',
        maxDimension: 900,
      });
      setDraft((prev) => ({ ...prev, [field]: url }));
      onNotify({
        type: 'success',
        title:
          field === 'coverImage' ? 'Foto de portada actualizada' : 'Logo del estudio actualizado',
        description:
          source === 'supabase' ? 'Guardado en Supabase Storage.' : 'Optimizado y guardado localmente.',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'No se pudo cargar la imagen',
        description: err instanceof Error ? err.message : 'Intenta con otra imagen.',
      });
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleAddBarber = () => {
    const nextNum = draft.barbers.length + 1;
    const canAttachDefaultPhoto = totalPhotosUsed + 1 <= maxPhotos;
    setDraft((prev) => ({
      ...prev,
      mode: 'barbershop',
      isSolo: false,
      barbers: [
        ...prev.barbers,
        {
          id: `barber-${Date.now().toString(36)}`,
          name: `Barbero ${nextNum}`,
          handle: `@barber_${nextNum}`,
          phone: '',
          pin: '',
          role: 'Barbero',
          accessRole: 'barber',
          specialty: 'Fade Clásico & Barba',
          photoUrl: canAttachDefaultPhoto ? DEFAULT_PLACEHOLDER_IMAGES.barberPortrait : '',
          active: true,
          openHour: 10,
          closeHour: 20,
          closedWeekdays: [0],
        },
      ],
    }));
  };

  const handleRemoveBarber = (index: number) => {
    if (draft.barbers.length <= 1) {
      onNotify({ type: 'warning', title: 'Debe existir al menos 1 barbero en el estudio' });
      return;
    }
    setDraft((prev) => ({
      ...prev,
      barbers: prev.barbers.filter((_, i) => i !== index),
    }));
  };

  const updateService = (serviceId: string, patch: Partial<BarberService>) => {
    setDraft((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === serviceId ? { ...s, ...patch } : s)),
    }));
  };

  const handleAddService = () => {
    const nextIdx = draft.services.length + 1;
    const canAttachPhoto = totalPhotosUsed + 1 <= maxPhotos;
    const newSvc: BarberService = {
      id: `svc-${Date.now().toString(36)}`,
      name: `Servicio Personalizado ${nextIdx}`,
      shortName: `Servicio ${nextIdx}`,
      description: 'Corte o ritual personalizado con atención premium.',
      durationMinutes: 45,
      price: 200,
      currency: 'MXN',
      badge: 'Nuevo',
      photos: canAttachPhoto ? [DEFAULT_PLACEHOLDER_IMAGES.serviceGallery[0]] : [],
      includes: ['Diagnóstico', 'Acabado a navaja'],
    };
    setDraft((prev) => ({
      ...prev,
      services: [...prev.services, newSvc],
    }));
  };

  const handleDeleteService = (serviceId: string) => {
    if (draft.services.length <= 1) {
      onNotify({
        type: 'warning',
        title: 'Mínimo un servicio',
        description: 'Tu barbería debe tener al menos 1 servicio activo.',
      });
      return;
    }
    setDraft((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== serviceId),
    }));
  };

  const handleAddServicePhotoFile = async (serviceId: string, file?: File) => {
    if (!file) return;
    const svc = draft.services.find((s) => s.id === serviceId);
    if (!svc) return;
    const currentPhotos = svc.photos || [];
    if (currentPhotos.length >= GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE) {
      onNotify({
        type: 'warning',
        title: `Máximo ${GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE} fotos por servicio`,
        description: 'Elimina una foto de este servicio para subir otra.',
      });
      return;
    }
    if (!checkCanAddPhoto(1)) return;

    const targetSlug = draft.slug || slugifyBarbershopName(draft.businessName) || 'studio';
    setUploadingTarget(`service-${serviceId}`);
    try {
      const { url, source } = await uploadBarberMedia(file, {
        slug: targetSlug,
        category: 'service',
        maxDimension: 900,
      });
      updateService(serviceId, { photos: [...currentPhotos, url] });
      onNotify({
        type: 'success',
        title: 'Foto agregada al servicio',
        description:
          source === 'supabase' ? 'Guardada en Supabase Storage.' : 'Optimizada y guardada localmente.',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Error cargando foto',
        description: err instanceof Error ? err.message : 'Archivo no válido.',
      });
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleAddServicePhotoUrl = (serviceId: string) => {
    const rawUrl = (servicePhotoUrlInputs[serviceId] || '').trim();
    if (!rawUrl) return;
    const svc = draft.services.find((s) => s.id === serviceId);
    if (!svc) return;
    const currentPhotos = svc.photos || [];
    if (currentPhotos.length >= GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE) {
      onNotify({
        type: 'warning',
        title: `Máximo ${GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE} fotos por servicio`,
      });
      return;
    }
    if (!checkCanAddPhoto(1)) return;

    updateService(serviceId, { photos: [...currentPhotos, rawUrl] });
    setServicePhotoUrlInputs((prev) => ({ ...prev, [serviceId]: '' }));
    onNotify({ type: 'success', title: 'URL de foto agregada' });
  };

  const handleRemoveServicePhoto = (serviceId: string, photoIdx: number) => {
    const svc = draft.services.find((s) => s.id === serviceId);
    if (!svc) return;
    const nextPhotos = (svc.photos || []).filter((_, i) => i !== photoIdx);
    updateService(serviceId, { photos: nextPhotos });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || uploadingTarget) return;
    setError('');

    const cleanSlug = draft.slug.replace(/^-+|-+$/g, '');
    if (cleanSlug.length < 2) {
      setError('Ingresa una URL única válida (mínimo 2 letras o números, ej. imperio-fade).');
      return;
    }
    if (draft.businessName.trim().length < 3) {
      setError('Ingresa el nombre de la barbería (mínimo 3 caracteres).');
      return;
    }
    if (draft.phoneDisplay.replace(/\D/g, '').length !== 10) {
      setError('El WhatsApp oficial debe tener exactamente 10 dígitos numéricos.');
      return;
    }
    if (draft.address.trim().length < 4) {
      setError('Usa GPS, el mapa o escribe una dirección/referencia corta de tu local.');
      return;
    }
    const cleanPin = draft.adminPin.replace(/\D/g, '');
    if (cleanPin.length !== 4) {
      setError('El PIN de administrador debe tener exactamente 4 dígitos numéricos.');
      return;
    }

    if (mode === 'edit') {
      const head = draft.barbers[0];
      if (!head?.name.trim() || draft.barbers.some((b) => !b.name.trim())) {
        setError('Todos los barberos deben tener un nombre válido (no vacío).');
        return;
      }
      for (const svc of draft.services) {
        if (!svc.name.trim()) {
          setError('Todos los servicios deben tener un nombre.');
          return;
        }
        if (!Number.isFinite(Number(svc.price)) || Number(svc.price) < 0) {
          setError(`El precio de "${svc.name}" debe ser un número válido (>= 0).`);
          return;
        }
      }
      if (totalPhotosUsed > maxPhotos) {
        setGalleryLimitNotice(limitMessage);
        setError(limitMessage);
        return;
      }
    }

    const resolvedCoords =
      draft.coordinates ||
      resolveCoordinatesFromQuery(`${draft.neighborhood || ''} ${draft.address}`).coords;
    const parsedIg = parseInstagramInput(draft.studioInstagram);

    setIsSaving(true);
    try {
      const payload = {
        ...draft,
        slug: cleanSlug,
        studioInstagram: parsedIg.storedValue,
        adminPin: cleanPin,
        coordinates: resolvedCoords,
        googleMapsUrl: draft.googleMapsUrl?.trim() || undefined,
        services:
          mode === 'edit'
            ? draft.services.map((s) => ({
                ...s,
                price: Math.max(0, Number(s.price) || 0),
                shortName: s.shortName.trim() || s.name.slice(0, 24),
              }))
            : [],
        barbers: mode === 'edit' ? draft.barbers : [],
      };

      const result =
        mode === 'create'
          ? await bookingService.createBarbershop(payload)
          : await bookingService.updateBarbershop({
              ...payload,
              createdAt: profile?.createdAt || new Date().toISOString(),
            });

      onSaved(result.profile);
      onNotify({
        type: 'success',
        title:
          mode === 'create'
            ? `¡${result.profile.businessName} ya está en línea!`
            : result.syncedToCloud
            ? '✓ Cambios guardados en la nube'
            : '✓ Cambios guardados localmente',
        description: `URL activa: /b/${result.profile.slug}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo guardar la barbería.';
      setError(msg);
      onNotify({ type: 'error', title: 'Error al guardar', description: msg });
    } finally {
      setIsSaving(false);
    }
  };

  const cleanPhone = draft.phoneDisplay.replace(/\D/g, '').slice(0, 10);
  const instagramPreview = parseInstagramInput(draft.studioInstagram);

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {mode === 'create' ? (
          <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/35 px-4 py-3 flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
            <p className="text-xs text-[#E4E4E7] leading-relaxed">
              <strong className="text-[#F3E5AB]">Registro Express en 1 paso:</strong> abre tu
              sucursal en segundos. Adentro de tu panel podrás subir tu logo, portada, barberos y
              servicios cuando gustes.
            </p>
          </div>
        ) : (
          /* Medidor de Galería (solo dentro del Panel Admin para editar) */
          <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/40 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-extrabold uppercase tracking-wider text-[#F3E5AB]">
                <ImagePlus className="w-4 h-4 text-[#D4AF37]" />
                <span>
                  Espacio de Galería: {totalPhotosUsed} / {maxPhotos} fotos usadas
                </span>
              </span>
              <span className="text-[11px] text-[#A1A1AA]">
                Máx. {GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE} por servicio • Portada, logo, barberos y
                servicios
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#18181D] border border-white/10 overflow-hidden">
              <div
                className="h-full bg-gold-imperial transition-all duration-300"
                style={{ width: `${photoUsagePct}%` }}
              />
            </div>
            {(galleryLimitNotice || totalPhotosUsed >= maxPhotos) && (
              <div className="flex items-start gap-2 pt-1 text-xs text-[#F3E5AB]">
                <AlertTriangle className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>{galleryLimitNotice || limitMessage}</span>
              </div>
            )}
          </div>
        )}

        {/* 1. Tipo de Cuenta */}
        <div className="space-y-2.5">
          <label className="block text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
            1. Tipo de Cuenta
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleModeChange('individual')}
              className={`text-left rounded-2xl p-4 border transition-all flex items-start gap-3 ${
                draft.mode === 'individual'
                  ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37] shadow-gold'
                  : 'bg-[#09090B] text-[#E4E4E7] border-white/[0.14] hover:border-[#D4AF37]/50'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  draft.mode === 'individual'
                    ? 'bg-[#09090B] text-[#D4AF37]'
                    : 'bg-[#18181D] text-[#D4AF37]'
                }`}
              >
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="font-heading text-base uppercase tracking-wider leading-none">
                  Barbero Independiente
                </p>
                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    draft.mode === 'individual' ? 'text-[#09090B]/80' : 'text-[#A1A1AA]'
                  }`}
                >
                  Trabajas por tu cuenta con agenda directa para tus clientes.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('barbershop')}
              className={`text-left rounded-2xl p-4 border transition-all flex items-start gap-3 ${
                draft.mode === 'barbershop'
                  ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37] shadow-gold'
                  : 'bg-[#09090B] text-[#E4E4E7] border-white/[0.14] hover:border-[#D4AF37]/50'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  draft.mode === 'barbershop'
                    ? 'bg-[#09090B] text-[#D4AF37]'
                    : 'bg-[#18181D] text-[#D4AF37]'
                }`}
              >
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="font-heading text-base uppercase tracking-wider leading-none">
                  Barbería / Sucursal con Equipo
                </p>
                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    draft.mode === 'barbershop' ? 'text-[#09090B]/80' : 'text-[#A1A1AA]'
                  }`}
                >
                  Múltiples barberos con calendarios individuales.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* 2. Datos Esenciales de Apertura */}
        <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/25 p-4 space-y-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
            <Store className="w-4 h-4 text-[#D4AF37]" />
            <span>2. Identidad, Contacto y Acceso</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
                Nombre de la Barbería / Marca *
              </label>
              <input
                type="text"
                value={draft.businessName}
                onChange={(e) => handleBusinessNameChange(e.target.value)}
                placeholder="Ej. Imperio Fade Studio"
                className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
                URL Única (/b/tu-barberia) *
              </label>
              <div className="flex items-center rounded-xl bg-[#18181D] border border-white/15 focus-within:border-[#D4AF37] px-3 py-2.5">
                <span className="text-xs text-[#D4AF37] font-mono mr-1">/b/</span>
                <input
                  type="text"
                  disabled={mode === 'edit'}
                  value={draft.slug}
                  onFocus={() => setIsSlugTouched(true)}
                  onChange={(e) => {
                    setIsSlugTouched(true);
                    setDraft((prev) => ({
                      ...prev,
                      slug: sanitizeSlugWhileTyping(e.target.value),
                    }));
                  }}
                  placeholder="mi-barberia"
                  className="w-full bg-transparent text-sm text-white font-mono placeholder:text-zinc-600 focus:outline-none disabled:opacity-70"
                />
              </div>
              {mode === 'create' && (
                <p className="text-[10px] text-[#A1A1AA] mt-1 font-mono truncate">
                  {draft.slug
                    ? `Link público: /b/${draft.slug}`
                    : 'Escribe tu identificador personalizado (ej. soberanos-centro)'}
                </p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
                Colonia / Zona (Cercanía)
              </label>
              <select
                value={draft.neighborhood || 'Col. Centro'}
                onChange={(e) => setDraft({ ...draft, neighborhood: e.target.value })}
                className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white focus:outline-none"
              >
                {TEHUANTEPEC_ZONES.map((z) => (
                  <option key={z.label} value={z.label}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
                Ciudad / Estado *
              </label>
              <input
                type="text"
                value={draft.sede}
                onChange={(e) => setDraft({ ...draft, sede: e.target.value })}
                placeholder="Ej. Tehuantepec, Oaxaca"
                className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
                WhatsApp / Teléfono (10 dígitos) *
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={12}
                value={formatPhone10(cleanPhone)}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    phoneDisplay: formatPhone10(e.target.value.replace(/\D/g, '').slice(0, 10)),
                  })
                }
                placeholder="971-149-2300"
                className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1 flex items-center gap-1">
                <KeyRound className="w-3 h-3 text-[#D4AF37]" />
                <span>PIN de Acceso Admin (4 dígitos) *</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={draft.adminPin}
                onChange={(e) =>
                  setDraft({ ...draft, adminPin: e.target.value.replace(/\D/g, '').slice(0, 4) })
                }
                placeholder="Ej. 2026"
                className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white font-mono placeholder:text-zinc-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1 flex items-center gap-1.5">
                <Instagram className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Instagram (@usuario o link completo — opcional)</span>
              </label>
              <input
                type="text"
                value={draft.studioInstagram}
                onChange={(e) => setDraft({ ...draft, studioInstagram: e.target.value })}
                placeholder="@soberanos_studio o https://www.instagram.com/soberanos_studio"
                className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
              />
              {instagramPreview.handle && instagramPreview.url && (
                <p className="text-[11px] text-[#F3E5AB] mt-1 flex flex-wrap items-center gap-1.5">
                  <span>Mostrará:</span>
                  <strong className="text-white">{instagramPreview.handle}</strong>
                  <span className="text-[#A1A1AA]">→</span>
                  <span className="font-mono text-[10px] text-[#A1A1AA] truncate">
                    {instagramPreview.url}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Selector Inteligente de Ubicación & Google Maps */}
          <LocationSelectorField
            address={draft.address}
            neighborhood={draft.neighborhood}
            sede={draft.sede}
            coordinates={draft.coordinates}
            googleMapsUrl={draft.googleMapsUrl}
            onNotify={onNotify}
            onChange={(patch) =>
              setDraft((prev) => ({
                ...prev,
                address: patch.address,
                ...(patch.neighborhood !== undefined ? { neighborhood: patch.neighborhood } : {}),
                ...(patch.sede ? { sede: patch.sede } : {}),
                ...(patch.coordinates ? { coordinates: patch.coordinates } : {}),
                ...(patch.googleMapsUrl !== undefined
                  ? { googleMapsUrl: patch.googleMapsUrl }
                  : {}),
              }))
            }
          />

          {/* Portada Visual y Logo del Estudio (solo dentro de Panel Admin para edición) */}
          {mode === 'edit' && (
            <div className="pt-3 border-t border-white/[0.1] space-y-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#D4AF37]">
                Portada del Local &amp; Logo Circular (se muestran arriba en móvil)
              </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {/* Foto de portada */}
              <div className="rounded-xl bg-[#18181D] border border-white/12 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#F3E5AB]">Foto de Portada</span>
                  <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#09090B] border border-[#D4AF37]/40 hover:border-[#D4AF37] text-[11px] font-bold text-[#F3E5AB]">
                    <Upload className="w-3 h-3" />
                    <span>Subir Portada</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        void handleBrandImageUpload('coverImage', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <div className="aspect-[16/7] w-full rounded-lg overflow-hidden border border-[#D4AF37]/30 bg-[#09090B]">
                  <SmartImage src={draft.coverImage} alt="Vista previa de portada" />
                </div>
                <input
                  type="url"
                  value={draft.coverImage?.startsWith('data:') ? '' : draft.coverImage || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!draft.coverImage?.trim() && val.trim() && !checkCanAddPhoto(1)) return;
                    setDraft({ ...draft, coverImage: val });
                  }}
                  placeholder={
                    draft.coverImage?.startsWith('data:')
                      ? 'Portada local cargada (Base64)'
                      : 'O pega URL de portada (https://...)'
                  }
                  className="w-full rounded-lg bg-[#09090B] border border-white/10 px-2.5 py-1.5 text-[11px] text-white"
                />
              </div>

              {/* Logo circular */}
              <div className="rounded-xl bg-[#18181D] border border-white/12 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#F3E5AB]">Logo del Estudio</span>
                  <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#09090B] border border-[#D4AF37]/40 hover:border-[#D4AF37] text-[11px] font-bold text-[#F3E5AB]">
                    <Upload className="w-3 h-3" />
                    <span>Subir Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        void handleBrandImageUpload('logoImage', e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <div className="flex justify-center py-1">
                  <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#D4AF37] bg-[#09090B] shadow-gold-sm">
                    <SmartImage src={draft.logoImage} alt="Vista previa del logo" />
                  </div>
                </div>
                <input
                  type="url"
                  value={draft.logoImage?.startsWith('data:') ? '' : draft.logoImage || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!draft.logoImage?.trim() && val.trim() && !checkCanAddPhoto(1)) return;
                    setDraft({ ...draft, logoImage: val });
                  }}
                  placeholder={
                    draft.logoImage?.startsWith('data:')
                      ? 'Logo local cargado (Base64)'
                      : 'O pega URL del logo (https://...)'
                  }
                  className="w-full rounded-lg bg-[#09090B] border border-white/10 px-2.5 py-1.5 text-[11px] text-white"
                />
              </div>
            </div>
            </div>
          )}
        </div>

        {/* 3 y 4: Equipo de Barberos y Servicios con Galería (solo en Panel Admin para edición) */}
        {mode === 'edit' && (
          <>
        {/* 3. Gestión Universal de Equipo y Fotos de Perfil */}
        <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
                3. Barberos del Estudio, Fotos de Perfil y Horarios ({draft.barbers.length})
              </p>
              <p className="text-[11px] text-[#A1A1AA]">
                Sube foto local o pega URL para el retrato vertical de cada barbero.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddBarber}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-imperial text-[#09090B] text-xs font-extrabold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar Barbero</span>
            </button>
          </div>

          <div className="space-y-3">
            {draft.barbers.map((member, idx) => (
              <div
                key={member.id}
                className="rounded-xl bg-[#18181D] border border-white/[0.12] p-3.5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row gap-3">
                  {/* Preview retrato + botón subir archivo */}
                  <div className="flex sm:flex-col items-center gap-2 shrink-0">
                    <div className="w-16 h-20 rounded-xl overflow-hidden border border-[#D4AF37]/40 bg-[#09090B]">
                      <SmartImage
                        src={member.photoUrl}
                        alt={member.name || `Barbero ${idx + 1}`}
                        fallbackLabel="FOTO"
                      />
                    </div>
                    <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#09090B] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-[10px] font-bold text-[#F3E5AB]">
                      <Upload className="w-3 h-3" />
                      <span>Subir foto</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          void handleBarberPhotoUpload(idx, file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {/* Campos del barbero */}
                  <div className="flex-1 space-y-2">
                    <div className="grid sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={member.name}
                          onChange={(e) => updateBarber(idx, { name: e.target.value })}
                          placeholder="Nombre *"
                          className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2.5 py-2 text-xs text-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={member.handle}
                          onChange={(e) => updateBarber(idx, { handle: e.target.value })}
                          placeholder="@usuario"
                          className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2.5 py-2 text-xs text-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <select
                          value={member.role}
                          onChange={(e) =>
                            updateBarber(idx, {
                              role: e.target.value as BarberMember['role'],
                            })
                          }
                          className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2 py-2 text-xs text-white"
                        >
                          <option value="Jefe / Master Barber">Master Barber</option>
                          <option value="Barbero">Barbero</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateBarber(idx, { active: !member.active })}
                          className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border ${
                            member.active
                              ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37]'
                              : 'bg-[#09090B] text-[#A1A1AA] border-white/15'
                          }`}
                        >
                          {member.active ? 'Activo' : 'Pausa'}
                        </button>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveBarber(idx)}
                            aria-label="Eliminar barbero"
                            className="p-1.5 rounded-lg bg-[#09090B] border border-white/15 text-[#A1A1AA] hover:text-white"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-6">
                        <input
                          type="text"
                          value={member.specialty}
                          onChange={(e) => updateBarber(idx, { specialty: e.target.value })}
                          placeholder="Especialidad"
                          className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div className="sm:col-span-6">
                        <input
                          type="url"
                          value={member.photoUrl?.startsWith('data:') ? '' : member.photoUrl || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            const hadPhoto = Boolean(member.photoUrl?.trim());
                            if (!hadPhoto && val.trim() && !checkCanAddPhoto(1)) return;
                            updateBarber(idx, { photoUrl: val });
                          }}
                          placeholder={
                            member.photoUrl?.startsWith('data:')
                              ? 'Foto local cargada (Base64)'
                              : 'O pega URL de retrato (https://...)'
                          }
                          className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2.5 py-1.5 text-xs text-[#E4E4E7]"
                        />
                      </div>
                    </div>

                    {/* Acceso SaaS /login por barbero (Teléfono 10 dígitos + PIN 4 dígitos) */}
                    <div className="grid sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-6">
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={12}
                          value={formatPhone10((member.phone || '').replace(/\D/g, '').slice(0, 10))}
                          onChange={(e) =>
                            updateBarber(idx, {
                              phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                            })
                          }
                          placeholder="Tel acceso /login (10 dígitos)"
                          className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2.5 py-1.5 text-xs text-white font-mono"
                        />
                      </div>
                      <div className="sm:col-span-6">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          value={member.pin || ''}
                          onChange={(e) =>
                            updateBarber(idx, {
                              pin: e.target.value.replace(/\D/g, '').slice(0, 4),
                            })
                          }
                          placeholder="PIN barbero (4 dígitos)"
                          className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2.5 py-1.5 text-xs text-white font-mono"
                        />
                      </div>
                    </div>

                    {/* Horario individual */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#A1A1AA]">
                      <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Horario individual:</span>
                      <select
                        value={member.openHour ?? 10}
                        onChange={(e) => updateBarber(idx, { openHour: Number(e.target.value) })}
                        className="rounded-lg bg-[#09090B] border border-white/15 px-2 py-1 text-xs text-white"
                      >
                        {[8, 9, 10, 11, 12, 13, 14].map((h) => (
                          <option key={h} value={h}>
                            Abre {h}:00
                          </option>
                        ))}
                      </select>
                      <span>a</span>
                      <select
                        value={member.closeHour ?? 20}
                        onChange={(e) => updateBarber(idx, { closeHour: Number(e.target.value) })}
                        className="rounded-lg bg-[#09090B] border border-white/15 px-2 py-1 text-xs text-white"
                      >
                        {[16, 17, 18, 19, 20, 21].map((h) => (
                          <option key={h} value={h}>
                            Cierra {h}:00
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Servicios Propios y Galería (Máx. 3 fotos por servicio) */}
        <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB] flex items-center gap-2">
                <Scissors className="w-4 h-4 text-[#D4AF37]" />
                <span>4. Servicios, Precios y Galería ({draft.services.length})</span>
              </p>
              <p className="text-[11px] text-[#A1A1AA]">
                Hasta 3 fotos por servicio (máximo {maxPhotos} fotos totales en tu barbería).
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddService}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-imperial text-[#09090B] text-xs font-extrabold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar Servicio</span>
            </button>
          </div>

          <div className="space-y-3">
            {draft.services.map((svc) => {
              const svcPhotos = svc.photos || [];
              return (
                <div
                  key={svc.id}
                  className="rounded-xl bg-[#18181D] border border-white/[0.1] p-3.5 space-y-2.5"
                >
                  <div className="grid sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={svc.name}
                        onChange={(e) =>
                          updateService(svc.id, {
                            name: e.target.value,
                            shortName: e.target.value.slice(0, 24),
                          })
                        }
                        placeholder="Nombre del servicio"
                        className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2.5 py-1.5 text-xs text-white font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-1">
                      <span className="text-xs text-[#D4AF37]">$</span>
                      <input
                        type="number"
                        min={0}
                        step={10}
                        value={svc.price}
                        onChange={(e) =>
                          updateService(svc.id, { price: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-1">
                      <input
                        type="number"
                        min={15}
                        max={180}
                        step={5}
                        value={svc.durationMinutes}
                        onChange={(e) =>
                          updateService(svc.id, {
                            durationMinutes: Math.max(15, Number(e.target.value) || 45),
                          })
                        }
                        className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2 py-1.5 text-xs text-white"
                      />
                      <span className="text-[11px] text-[#A1A1AA]">min</span>
                    </div>
                    <div className="sm:col-span-2">
                      <select
                        value={svc.badge || ''}
                        onChange={(e) =>
                          updateService(svc.id, { badge: e.target.value || undefined })
                        }
                        className="w-full rounded-lg bg-[#09090B] border border-white/15 px-2 py-1.5 text-xs text-[#F3E5AB]"
                      >
                        {BADGE_PRESETS.map((b) => (
                          <option key={b || 'none'} value={b}>
                            {b ? `Badge: ${b}` : 'Sin badge'}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleDeleteService(svc.id)}
                        aria-label={`Eliminar servicio ${svc.name}`}
                        className="p-1.5 rounded-lg bg-[#09090B] border border-white/15 text-[#A1A1AA] hover:text-white"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-9">
                      <input
                        type="text"
                        value={svc.description}
                        onChange={(e) => updateService(svc.id, { description: e.target.value })}
                        placeholder="Descripción corta del servicio"
                        className="w-full rounded-lg bg-[#09090B] border border-white/10 px-2.5 py-1.5 text-[11px] text-[#E4E4E7]"
                      />
                    </div>
                    <label className="sm:col-span-3 inline-flex items-center gap-1.5 text-[11px] text-[#A1A1AA] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(svc.requiresAddress)}
                        onChange={(e) =>
                          updateService(svc.id, { requiresAddress: e.target.checked })
                        }
                        className="rounded border-white/30 bg-[#09090B]"
                      />
                      <span>Pide domicilio</span>
                    </label>
                  </div>

                  {/* Galería del servicio (máx. 3 fotos) */}
                  <div className="pt-2 border-t border-white/[0.06] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#F3E5AB]">
                        Galería del servicio ({svcPhotos.length}/
                        {GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE})
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#09090B] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-[11px] font-bold text-[#F3E5AB]">
                          <Upload className="w-3 h-3" />
                          <span>Subir Foto</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              void handleAddServicePhotoFile(svc.id, file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Miniaturas actuales */}
                    {svcPhotos.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {svcPhotos.map((photo, pIdx) => (
                          <div
                            key={`${svc.id}-photo-${pIdx}`}
                            className="relative w-20 h-14 rounded-lg overflow-hidden border border-[#D4AF37]/35 bg-[#09090B] group"
                          >
                            <SmartImage src={photo} alt={`${svc.name} ${pIdx + 1}`} />
                            <button
                              type="button"
                              onClick={() => handleRemoveServicePhoto(svc.id, pIdx)}
                              aria-label="Quitar foto"
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center opacity-90 hover:opacity-100"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Agregar por URL */}
                    {svcPhotos.length < GALLERY_LIMITS.MAX_PHOTOS_PER_SERVICE && (
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={servicePhotoUrlInputs[svc.id] || ''}
                          onChange={(e) =>
                            setServicePhotoUrlInputs((prev) => ({
                              ...prev,
                              [svc.id]: e.target.value,
                            }))
                          }
                          placeholder="O pega URL de foto (https://...)"
                          className="flex-1 rounded-lg bg-[#09090B] border border-white/10 px-2.5 py-1 text-[11px] text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddServicePhotoUrl(svc.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-[#D4AF37]/35 text-[11px] font-bold text-[#F3E5AB] hover:border-[#D4AF37]"
                        >
                          Añadir URL
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
          </>
        )}

        {error && (
          <p role="alert" className="text-xs font-semibold text-[#F3E5AB]">
            {error}
          </p>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isSaving || Boolean(uploadingTarget)}
            className="gold-shimmer w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm shadow-gold transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving || uploadingTarget ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin relative z-10" />
                <span className="relative z-10">
                  {uploadingTarget ? 'Subiendo foto...' : 'Guardando en la nube...'}
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 relative z-10" />
                <span className="relative z-10">
                  {mode === 'create'
                    ? 'Crear Barbería e Ir al Panel Admin'
                    : 'Guardar Cambios de la Barbería'}
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </>
  );
};

interface StudioRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSlugHint?: string;
  onCreated: (created: BarbershopProfile) => void;
  onEnterAdminForCreatedShop: (created: BarbershopProfile) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}

export const StudioRegistrationModal: React.FC<StudioRegistrationModalProps> = ({
  isOpen,
  onClose,
  initialSlugHint,
  onCreated,
  onEnterAdminForCreatedShop,
  onNotify,
}) => {
  const modalBodyRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && modalBodyRef.current) {
      modalBodyRef.current.scrollTo({
        top: 0,
        left: 0,
        behavior: 'instant' as ScrollBehavior,
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Registra tu Barbería o Perfil"
    >
      <div className="w-full max-w-3xl max-h-[92vh] rounded-2xl bg-[#121216] border border-[#D4AF37]/35 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-[#09090B] border-b border-[#D4AF37]/25 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg sm:text-xl font-bold uppercase text-[#F5EFE0] tracking-wider leading-none">
              {STUDIO_CONFIG.brandPlatformName} // ALTA EXPRESS
            </h3>
            <p className="text-[11px] text-[#A1A1AA] mt-0.5">
              Abre tu sucursal en 1 paso • Configura logo, equipo y precios adentro
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar registro"
            className="p-2 rounded-lg bg-[#18181D] border border-white/15 text-[#A1A1AA] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div ref={modalBodyRef} className="p-5 sm:p-6 overflow-y-auto flex-1">
          <StudioSetupForm
            mode="create"
            initialSlugHint={initialSlugHint}
            onSaved={(created) => {
              onCreated(created);
              onClose();
              onEnterAdminForCreatedShop(created);
            }}
            onNotify={onNotify}
          />
        </div>
      </div>
    </div>
  );
};
