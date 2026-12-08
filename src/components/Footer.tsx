import React from 'react';
import {
  CalendarCheck,
  Instagram,
  Lock,
  MapPin,
  MessageCircle,
  Scissors,
  Store,
} from 'lucide-react';
import { DEFAULT_BARBERSHOP_PROFILE, STUDIO_CONFIG } from '../config/services';
import {
  buildInstagramUrl,
  formatInstagramHandle,
  getHeadBarber,
} from '../services/bookingService';
import type { BarbershopProfile } from '../types';

interface FooterProps {
  routeType: 'home' | 'shop' | 'client' | 'login' | 'register' | 'panel';
  studioProfile?: BarbershopProfile;
  onOpenBarberAdmin?: () => void;
  onOpenBarberLogin?: () => void;
  onOpenStudioRegistration?: () => void;
  onJumpToBooking?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  routeType,
  studioProfile,
  onOpenBarberAdmin,
  onOpenBarberLogin,
  onOpenStudioRegistration,
  onJumpToBooking,
}) => {
  const activeProfile = studioProfile || DEFAULT_BARBERSHOP_PROFILE;
  const headBarber = getHeadBarber(activeProfile);
  const isClientPortal = routeType === 'client';

  return (
    <>
      <footer className="bg-[#09090B] border-t border-[#D4AF37]/25 pb-24 sm:pb-12 pt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-3 gap-8 pb-8 border-b border-white/[0.1]">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Scissors className="w-5 h-5 text-[#D4AF37]" />
                <span className="font-display text-xl font-bold uppercase text-[#F5EFE0] tracking-[0.14em]">
                  BARBER <span className="text-gold-gradient">STUDIO</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
                {routeType === 'shop' ? (
                  <>
                    Agenda inteligente y visagismo de{' '}
                    <strong className="text-[#F3E5AB]">{activeProfile.businessName}</strong> con{' '}
                    {headBarber.name} ({headBarber.handle}).
                  </>
                ) : (
                  <>
                    Plataforma grecorromana multi-barbería con geolocalización real, URL propia y
                    código QR imprimible.
                  </>
                )}
              </p>
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              <p className="font-bold uppercase tracking-wider text-[#F3E5AB]">
                {routeType === 'shop' ? activeProfile.sede : 'Sede Principal'}
              </p>
              <p className="text-[#A1A1AA] flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>{activeProfile.address}</span>
              </p>
              <p className="text-[#E4E4E7] flex items-center gap-2 font-semibold">
                <MessageCircle className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>
                  {activeProfile.phoneDisplay} — {STUDIO_CONFIG.whatsappOnlyNotice}
                </span>
              </p>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <p className="font-bold uppercase tracking-wider text-[#F3E5AB]">Redes Oficiales</p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={buildInstagramUrl(headBarber.handle)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121216] border border-[#D4AF37]/25 hover:border-[#D4AF37] text-[#E4E4E7] hover:text-[#F3E5AB] transition-colors"
                >
                  <Instagram className="w-4 h-4 text-[#D4AF37]" />
                  <span>{headBarber.handle}</span>
                </a>
                {buildInstagramUrl(activeProfile.studioInstagram) && (
                  <a
                    href={buildInstagramUrl(activeProfile.studioInstagram)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121216] border border-[#D4AF37]/25 hover:border-[#D4AF37] text-[#E4E4E7] hover:text-[#F3E5AB] transition-colors"
                  >
                    <Instagram className="w-4 h-4 text-[#D4AF37]" />
                    <span>{formatInstagramHandle(activeProfile.studioInstagram)}</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
            <p>
              © {new Date().getFullYear()} BARBER STUDIO •{' '}
              {routeType === 'shop' ? activeProfile.businessName : 'Plataforma Multi-Barbería'}
            </p>

            {!isClientPortal && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                {onOpenStudioRegistration && (
                  <button
                    type="button"
                    onClick={onOpenStudioRegistration}
                    className="inline-flex items-center gap-1.5 text-[#E4E4E7] hover:text-[#F3E5AB] transition-colors py-1 px-2.5 rounded-lg border border-[#D4AF37]/25 hover:border-[#D4AF37]"
                  >
                    <Store className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Registrar mi Barbería / Perfil</span>
                  </button>
                )}

                {(onOpenBarberLogin || (routeType === 'shop' && onOpenBarberAdmin)) && (
                  <button
                    type="button"
                    onClick={onOpenBarberLogin || onOpenBarberAdmin}
                    className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-[#F3E5AB] transition-colors py-1 px-2 rounded"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Acceso Barberos</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Sello de autoría grecorromano dorado inamovible (hardcodeado, imposible de editar) */}
          <div className="mt-7 pt-6 border-t border-[#D4AF37]/25 flex flex-col items-center text-center gap-2.5 select-none">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-[#121216] border border-[#D4AF37]/45 shadow-gold-sm">
              {/* Medallón helénico SVG */}
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 shrink-0"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  fill="#09090B"
                  stroke="#D4AF37"
                  strokeWidth="1.5"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="7"
                  fill="none"
                  stroke="#F3E5AB"
                  strokeOpacity="0.6"
                  strokeWidth="0.8"
                  strokeDasharray="2 2"
                />
                <path
                  d="M8 15 L12 7 L16 15 M9.5 13 H14.5"
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-display text-[11px] sm:text-xs font-bold tracking-[0.18em] uppercase text-[#F3E5AB]">
                🏛️ POWERED BY <span className="text-gold-gradient">JRYYNDUSTYES</span> • DIGITAL
                ARCHITECTURE
              </span>
            </div>
            <p className="text-[11px] tracking-[0.14em] uppercase text-[#A1A1AA]">
              Plataforma Multi-Barbería • Todos los derechos reservados
            </p>
          </div>
        </div>
      </footer>

      {routeType === 'shop' && onJumpToBooking && (
        <button
          type="button"
          onClick={onJumpToBooking}
          className="gold-shimmer fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-gold-imperial text-[#09090B] font-extrabold text-sm shadow-gold transition-transform active:scale-95"
        >
          <CalendarCheck className="w-4 h-4 relative z-10" />
          <span className="relative z-10">Agendar Cita</span>
        </button>
      )}
    </>
  );
};
