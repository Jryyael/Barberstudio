import React from 'react';
import {
  Calendar,
  MapPin,
  MessageCircle,
  Sparkles,
  Scissors,
  Instagram,
  Phone,
  Users,
  Clock,
} from 'lucide-react';
import { STUDIO_CONFIG } from '../config/services';
import {
  buildGoogleMapsUrl,
  buildInstagramUrl,
  buildProfileWhatsAppDirectUrl,
  formatInstagramHandle,
  getActiveBarbers,
  getHeadBarber,
} from '../services/bookingService';
import type { StudioProfile } from '../types';
import { GreekSculptureEmblem } from './GreekSculptureEmblem';
import { SmartImage } from './SmartImage';

interface HeroSectionProps {
  studioProfile: StudioProfile;
  onJumpToBooking: () => void;
  onJumpToQuiz: () => void;
  onJumpToCatalog?: () => void;
}

function getStudioOpenStatus(
  now: Date,
  openHour: number,
  closeHour: number,
  closedWeekdays: number[]
): { isOpen: boolean; label: string } {
  const day = now.getDay();
  const minutesNow = now.getHours() * 60 + now.getMinutes();

  if (closedWeekdays.includes(day)) {
    return {
      isOpen: false,
      label: `Cerrado hoy • Próxima apertura ${String(openHour).padStart(2, '0')}:00`,
    };
  }

  const openMinutes = openHour * 60;
  const closeMinutes = closeHour * 60;
  if (minutesNow >= openMinutes && minutesNow < closeMinutes) {
    return {
      isOpen: true,
      label: `Abierto hoy hasta las ${String(closeHour).padStart(2, '0')}:00`,
    };
  }

  return {
    isOpen: false,
    label: `Cerrado ahora • Horario ${String(openHour).padStart(2, '0')}:00–${String(closeHour).padStart(2, '0')}:00`,
  };
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'BS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  studioProfile,
  onJumpToBooking,
  onJumpToQuiz,
  onJumpToCatalog,
}) => {
  const headBarber = getHeadBarber(studioProfile);
  const activeBarbers = getActiveBarbers(studioProfile);
  const openStatus = getStudioOpenStatus(
    new Date(),
    headBarber.openHour ?? STUDIO_CONFIG.schedule.openHour,
    headBarber.closeHour ?? STUDIO_CONFIG.schedule.closeHour,
    headBarber.closedWeekdays ?? STUDIO_CONFIG.schedule.closedWeekdays
  );
  const isTeam = studioProfile.mode === 'barbershop' && activeBarbers.length > 1;
  const studioInitials = getInitials(studioProfile.businessName);
  const mapsUrl = buildGoogleMapsUrl(studioProfile);
  const whatsappUrl = buildProfileWhatsAppDirectUrl(studioProfile);
  const instagramUrl = buildInstagramUrl(studioProfile.studioInstagram);
  const instagramHandle = formatInstagramHandle(studioProfile.studioInstagram);

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-[#09090B] bg-roman-relief pt-16 sm:pt-20 pb-10 sm:pb-14 border-b border-[#D4AF37]/25"
    >
      {/* Fondo ambiental grecorromano sutil */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.12)_0%,rgba(9,9,11,0.92)_60%,#09090B_100%)]" />
      <div className="pointer-events-none hidden sm:block absolute -right-14 top-20 opacity-15 animate-sculpture">
        <GreekSculptureEmblem className="w-72 h-72" />
      </div>

      {/* Portada Panorámica Mobile-First */}
      <div className="relative w-full h-44 sm:h-56 md:h-64 overflow-hidden border-b border-[#D4AF37]/30 bg-[#121216]">
        <SmartImage
          src={studioProfile.coverImage}
          alt={`Portada de ${studioProfile.businessName}`}
          fallbackLabel={studioProfile.businessName}
          className="w-full h-full object-cover object-center scale-[1.01]"
        />
        {/* Degradado oscuro inferior para fusión perfecta con el mármol */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/45 to-black/25" />

        {/* Badge discreto de modalidad arriba en escritorio/móvil */}
        <div className="absolute top-3 left-3 right-3 max-w-5xl mx-auto flex items-center justify-between gap-2 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-[#D4AF37]/40 text-[10px] font-bold uppercase tracking-[0.2em] text-[#F3E5AB]">
            <Sparkles className="w-3 h-3 text-[#D4AF37]" />
            Barber Studio
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E4E4E7]">
            <Users className="w-3 h-3 text-[#D4AF37]" />
            {isTeam ? `${activeBarbers.length} Barberos` : headBarber.name}
          </span>
        </div>
      </div>

      {/* Contenido Principal Superpuesto (Mobile-First) */}
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          {/* Logo Circular con Borde Dorado superpuesto sobre el borde inferior de la portada */}
          <div className="-mt-12 sm:-mt-14 mb-4 relative z-10">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-gradient-to-br from-[#F3E5AB] via-[#D4AF37] to-[#AA7C11] shadow-[0_10px_35px_rgba(212,175,55,0.35)]">
              <div className="w-full h-full rounded-full overflow-hidden bg-[#121216] border-2 border-[#09090B]">
                <SmartImage
                  src={studioProfile.logoImage}
                  alt={`Logo de ${studioProfile.businessName}`}
                  fallbackLabel={studioInitials}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Estado En Vivo */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#121216]/95 border border-[#D4AF37]/35 mb-3 shadow-sm">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                openStatus.isOpen
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                  : 'bg-[#D4AF37]'
              }`}
            />
            <Clock className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span className="text-[11px] font-semibold tracking-wider text-[#F3E5AB]">
              {openStatus.label}
            </span>
          </div>

          {/* Nombre del Estudio en Tipografía Display */}
          <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-[1.06] max-w-3xl break-words">
            <span className="text-gold-gradient">{studioProfile.businessName}</span>
          </h1>

          {/* Sede y Dirección */}
          <p className="mt-2.5 text-sm sm:text-base text-[#D4D4D8] font-medium flex items-center justify-center gap-1.5 flex-wrap">
            <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>{studioProfile.sede}</span>
            {studioProfile.neighborhood && (
              <span className="text-[#A1A1AA]">• {studioProfile.neighborhood}</span>
            )}
          </p>
          <p className="mt-1 text-xs sm:text-sm text-[#A1A1AA] max-w-xl leading-relaxed break-words">
            {studioProfile.address}
          </p>

          {/* Meta de Contacto Rápida */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
              {studioProfile.phoneDisplay}
            </span>
            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#F3E5AB] hover:text-white transition-colors"
              >
                <Instagram className="w-3.5 h-3.5 text-[#D4AF37]" />
                {instagramHandle}
              </a>
            )}
          </div>

          {/* Botones Táctiles de Acción Rápida (min-h-[48px] para pulgar en móvil) */}
          <div className="mt-6 w-full max-w-2xl grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={onJumpToBooking}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-gold-imperial gold-shimmer text-[#09090B] font-extrabold text-xs sm:text-sm uppercase tracking-[0.12em] flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(212,175,55,0.28)] active:scale-[0.98] transition-transform cursor-pointer"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>AGENDAR TU CITA</span>
            </button>

            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#121216] border border-[#D4AF37]/45 text-[#F3E5AB] hover:border-[#D4AF37] hover:text-white font-bold text-xs sm:text-sm uppercase tracking-[0.12em] flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>CÓMO LLEGAR</span>
            </a>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#121216] border border-emerald-500/40 text-emerald-300 hover:border-emerald-400 hover:text-emerald-200 font-bold text-xs sm:text-sm uppercase tracking-[0.12em] flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
            >
              <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>WHATSAPP DIRECTO</span>
            </a>
          </div>

          {/* Accesos Secundarios Compactos: Catálogo y Asesor de Estilo */}
          <div className="mt-3 w-full max-w-md grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (onJumpToCatalog) {
                  onJumpToCatalog();
                } else {
                  document.getElementById('catalogo-estilos')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                }
              }}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#141418]/90 border border-white/10 hover:border-[#D4AF37]/40 text-xs font-semibold uppercase tracking-[0.12em] text-[#E4E4E7] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Scissors className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span>Catálogo</span>
            </button>
            <button
              type="button"
              onClick={onJumpToQuiz}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#141418]/90 border border-white/10 hover:border-[#D4AF37]/40 text-xs font-semibold uppercase tracking-[0.12em] text-[#E4E4E7] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span>Asesor IA</span>
            </button>
          </div>
        </div>
      </div>

      {/* Greca helénica inferior */}
      <div className="mt-8 sm:mt-10 gold-meander opacity-70" />
    </section>
  );
};
