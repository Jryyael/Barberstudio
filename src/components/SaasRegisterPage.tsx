import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Phone,
  Scissors,
  Sparkles,
  Store,
  User,
  Users,
} from 'lucide-react';
import { DEFAULT_PLACEHOLDER_IMAGES, slugifyBarbershopName } from '../config/services';
import { DEFAULT_THEME_CONFIG } from '../config/themes';
import { authService } from '../services/authService';
import { bookingService } from '../services/bookingService';
import type { BarbershopProfile, SaasSession, ToastMessage } from '../types';
import { formatPhone10 } from '../utils/dateUtils';
import { DEFAULT_CENTER_COORDS } from '../utils/geoUtils';
import { LocationSelectorField, type LocationSelectionValue } from './LocationPickerModal';

interface SaasRegisterPageProps {
  initialSlugHint?: string;
  onRegisteredAndLoggedIn: (profile: BarbershopProfile, session: SaasSession) => void;
  onNavigate: (path: string) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}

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

export const SaasRegisterPage: React.FC<SaasRegisterPageProps> = ({
  initialSlugHint,
  onRegisteredAndLoggedIn,
  onNavigate,
  onNotify,
}) => {
  const cleanHint = initialSlugHint ? slugifyBarbershopName(initialSlugHint) : '';
  const [isSolo, setIsSolo] = useState<boolean>(false);
  const [businessName, setBusinessName] = useState<string>(
    cleanHint ? cleanHint.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : ''
  );
  const [slug, setSlug] = useState<string>(cleanHint);
  const [isSlugTouched, setIsSlugTouched] = useState<boolean>(Boolean(cleanHint));
  const [ownerName, setOwnerName] = useState<string>('');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [pinInput, setPinInput] = useState<string>('');
  const [locationValue, setLocationValue] = useState<LocationSelectionValue>({
    address: '',
    sede: 'Tehuantepec, Oaxaca',
    neighborhood: 'Col. Centro',
    coordinates: DEFAULT_CENTER_COORDS,
  });
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const cleanPhone = phoneInput.replace(/\D/g, '').slice(0, 10);

  const handleBusinessNameChange = (value: string) => {
    setBusinessName(value);
    if (!isSlugTouched) {
      setSlug(slugifyBarbershopName(value));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setError('');

    const cleanSlug = slug.replace(/^-+|-+$/g, '');
    if (businessName.trim().length < 3) {
      setError('Ingresa el nombre de tu barbería o marca personal (mínimo 3 caracteres).');
      return;
    }
    if (cleanSlug.length < 2) {
      setError('Ingresa una URL personalizada válida (ej. soberanos o juan-barber).');
      return;
    }
    if (ownerName.trim().length < 2) {
      setError('Ingresa el nombre del titular o dueño.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setError('Ingresa tu número de teléfono / WhatsApp de exactamente 10 dígitos.');
      return;
    }
    const cleanPin = pinInput.replace(/\D/g, '');
    if (cleanPin.length !== 4) {
      setError('El PIN de acceso debe tener exactamente 4 dígitos numéricos.');
      return;
    }

    setIsSaving(true);
    try {
      const formattedPhone = formatPhone10(cleanPhone);
      const ownerBarberId = `barber-${cleanSlug}-owner`;
      const finalAddress =
        locationValue.address.trim().length >= 4
          ? locationValue.address.trim()
          : `${locationValue.neighborhood || 'Centro'}, ${locationValue.sede || 'México'}`;

      const { profile, syncedToCloud } = await bookingService.createBarbershop({
        slug: cleanSlug,
        mode: isSolo ? 'individual' : 'barbershop',
        isSolo,
        active: true,
        businessName: businessName.trim(),
        sede: locationValue.sede?.trim() || 'México',
        neighborhood: locationValue.neighborhood?.trim() || undefined,
        address: finalAddress,
        googleMapsUrl: locationValue.googleMapsUrl,
        coordinates: locationValue.coordinates || DEFAULT_CENTER_COORDS,
        coverImage: DEFAULT_PLACEHOLDER_IMAGES.coverImage,
        logoImage: DEFAULT_PLACEHOLDER_IMAGES.logoImage,
        themeConfig: {
          ...DEFAULT_THEME_CONFIG,
          heroTitle: businessName.trim(),
          heroSubtitle: isSolo
            ? `Agenda directa con ${ownerName.trim()} en segundos.`
            : 'Agenda tu cita en segundos con nuestros barberos expertos.',
          logoUrl: DEFAULT_PLACEHOLDER_IMAGES.logoImage,
          heroImageUrl: DEFAULT_PLACEHOLDER_IMAGES.coverImage,
        },
        phoneDisplay: formattedPhone,
        studioInstagram: '',
        adminPin: cleanPin,
        barbers: [
          {
            id: ownerBarberId,
            name: ownerName.trim(),
            handle: `@${cleanSlug.replace(/-/g, '_')}`,
            phone: cleanPhone,
            pin: cleanPin,
            role: 'Jefe / Master Barber',
            accessRole: 'owner',
            specialty: isSolo
              ? 'Barbero Independiente • Fade & Barba'
              : 'Dueño / Master Barber',
            photoUrl: DEFAULT_PLACEHOLDER_IMAGES.barberPortrait,
            active: true,
            openHour: 10,
            closeHour: 20,
            closedWeekdays: [0],
          },
        ],
        services: [],
      });

      const ownerBarber = profile.barbers[0];
      const session: SaasSession = {
        barberId: ownerBarber.id,
        barberName: ownerBarber.name,
        barberPhone: cleanPhone,
        role: 'owner',
        barbershopId: profile.id,
        barbershopSlug: profile.slug,
        barbershopName: profile.businessName,
        isSolo: Boolean(profile.isSolo),
        loggedInAt: new Date().toISOString(),
      };
      authService.saveSession(session);

      onNotify({
        type: 'success',
        title: syncedToCloud
          ? `✓ ${profile.businessName} creada en la nube`
          : `✓ ${profile.businessName} lista para usar`,
        description: `Sesión iniciada en /${profile.slug}/panel`,
      });
      onRegisteredAndLoggedIn(profile, session);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo completar el registro.';
      setError(msg);
      onNotify({ type: 'error', title: 'Revisa los datos', description: msg });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="min-h-[85vh] py-10 sm:py-14 px-4 sm:px-6 bg-roman-relief">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-[#F3E5AB]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al inicio</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="text-xs font-bold text-[#F3E5AB] hover:underline"
          >
            ¿Ya tienes cuenta? Inicia sesión
          </button>
        </div>

        <div className="rounded-3xl bg-[#121216] border border-[#D4AF37]/35 gold-filigree-border p-5 sm:p-8 shadow-2xl space-y-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#D4AF37]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Alta Multi-Tenant SaaS</span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold uppercase text-[#F5EFE0]">
              Crea tu Sistema de Reservas
            </h1>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">
              En menos de 1 minuto tendrás tu página pública <span className="font-mono text-[#F3E5AB]">/tu-url</span> y tu panel privado de administración.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Selector de Modalidad */}
            <div className="space-y-2.5">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
                1. ¿Cómo trabajas?
              </label>
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsSolo(false)}
                  className={`text-left rounded-2xl p-4 border transition-all flex items-start gap-3 ${
                    !isSolo
                      ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37] shadow-gold'
                      : 'bg-[#09090B] text-[#E4E4E7] border-white/[0.14] hover:border-[#D4AF37]/50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      !isSolo ? 'bg-[#09090B] text-[#D4AF37]' : 'bg-[#18181D] text-[#D4AF37]'
                    }`}
                  >
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-heading text-base uppercase tracking-wider leading-snug">
                      Tengo una Barbería
                    </p>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        !isSolo ? 'text-[#09090B]/80' : 'text-[#A1A1AA]'
                      }`}
                    >
                      Varios barberos con sus propios accesos, citas y horarios.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setIsSolo(true)}
                  className={`text-left rounded-2xl p-4 border transition-all flex items-start gap-3 ${
                    isSolo
                      ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37] shadow-gold'
                      : 'bg-[#09090B] text-[#E4E4E7] border-white/[0.14] hover:border-[#D4AF37]/50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isSolo ? 'bg-[#09090B] text-[#D4AF37]' : 'bg-[#18181D] text-[#D4AF37]'
                    }`}
                  >
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-heading text-base uppercase tracking-wider leading-snug">
                      Soy Barbero Independiente
                    </p>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        isSolo ? 'text-[#09090B]/80' : 'text-[#A1A1AA]'
                      }`}
                    >
                      Trabajo solo. Citas directas sin elegir barbero.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Datos esenciales */}
            <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/25 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
                <Store className="w-4 h-4 text-[#D4AF37]" />
                <span>2. Datos de Tu Cuenta</span>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
                    {isSolo ? 'Tu Marca Personal / Estudio *' : 'Nombre de la Barbería *'}
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => handleBusinessNameChange(e.target.value)}
                    placeholder={isSolo ? 'Ej. Juan Barber Studio' : 'Ej. Imperio Fade Barbería'}
                    className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
                    URL Personalizada (/{slug || 'tu-url'}) *
                  </label>
                  <div className="flex items-center rounded-xl bg-[#18181D] border border-white/15 focus-within:border-[#D4AF37] px-3 py-2.5">
                    <span className="text-xs text-[#D4AF37] font-mono mr-1">/</span>
                    <input
                      type="text"
                      value={slug}
                      onFocus={() => setIsSlugTouched(true)}
                      onChange={(e) => {
                        setIsSlugTouched(true);
                        setSlug(sanitizeSlugWhileTyping(e.target.value));
                      }}
                      placeholder="juan-barber"
                      className="w-full bg-transparent text-sm text-white font-mono placeholder:text-zinc-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
                    Nombre del Titular / Dueño *
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Ej. Juan Carlos López"
                    className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#D4AF37]" />
                    <span>Teléfono / WhatsApp (10 dígitos) *</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={12}
                    value={formatPhone10(cleanPhone)}
                    onChange={(e) =>
                      setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="971-149-2300"
                    className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white font-mono placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1 flex items-center gap-1">
                    <KeyRound className="w-3 h-3 text-[#D4AF37]" />
                    <span>PIN de Acceso (4 dígitos) *</span>
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="2026"
                    className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white font-mono placeholder:text-zinc-600 focus:outline-none"
                  />
                </div>
              </div>

              <LocationSelectorField
                address={locationValue.address}
                neighborhood={locationValue.neighborhood}
                sede={locationValue.sede}
                coordinates={locationValue.coordinates}
                googleMapsUrl={locationValue.googleMapsUrl}
                onNotify={onNotify}
                onChange={(patch) => setLocationValue((prev) => ({ ...prev, ...patch }))}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-semibold text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSaving}
              className="gold-shimmer w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm shadow-gold disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin relative z-10" />
                  <span className="relative z-10">Creando tu barbería...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">
                    <Scissors className="w-4 h-4 inline mr-1.5" />
                    Crear Cuenta y Entrar a mi Panel
                  </span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
