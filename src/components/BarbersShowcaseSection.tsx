import React from 'react';
import { CalendarCheck, Clock, Crown, Scissors, Users } from 'lucide-react';
import { getActiveBarbers } from '../services/bookingService';
import type { BarberMember, BarbershopProfile } from '../types';
import { SmartImage } from './SmartImage';

interface BarbersShowcaseSectionProps {
  studioProfile: BarbershopProfile;
  onSelectBarberToBook: (barber: BarberMember) => void;
}

export const BarbersShowcaseSection: React.FC<BarbersShowcaseSectionProps> = ({
  studioProfile,
  onSelectBarberToBook,
}) => {
  const activeBarbers = getActiveBarbers(studioProfile);

  return (
    <section
      id="barberos-disponibles"
      className="py-14 sm:py-20 bg-[#09090B] border-b border-[#D4AF37]/25"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37] mb-2">
              <Users className="w-4 h-4" />
              <span>Talento de {studioProfile.businessName}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-[#F5EFE0] tracking-[0.06em]">
              BARBEROS <span className="text-gold-gradient">DISPONIBLES</span>
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA] mt-1.5 max-w-2xl">
              Elige a tu barbero de confianza en {studioProfile.sede}. Cada especialista cuenta con
              su propio calendario y horario de atención.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeBarbers.map((barber, idx) => {
            const isMaster = barber.role === 'Jefe / Master Barber';
            const openH = barber.openHour ?? 10;
            const closeH = barber.closeHour ?? 20;
            const firstName = barber.name.split(' ')[0] || barber.name;

            return (
              <article
                key={barber.id}
                style={{ animationDelay: `${idx * 70}ms` }}
                className="animate-card-entry group rounded-3xl bg-[#121216] border border-[#D4AF37]/30 hover:border-[#D4AF37] gold-filigree-border overflow-hidden flex flex-col transition-all"
              >
                {/* Retrato vertical grande aspect-[4/5] */}
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#09090B]">
                  <SmartImage
                    src={barber.photoUrl}
                    alt={`Retrato de ${barber.name}`}
                    fallbackLabel={barber.name}
                    className="transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Gradiente oscuro editorial inferior */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/35 to-transparent"
                  />

                  {/* Badge de rol */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest ${
                        isMaster
                          ? 'bg-gold-imperial text-[#09090B] shadow-gold-sm'
                          : 'bg-[#09090B]/85 border border-[#D4AF37]/45 text-[#F3E5AB] backdrop-blur-sm'
                      }`}
                    >
                      {isMaster ? <Crown className="w-3 h-3" /> : <Scissors className="w-3 h-3" />}
                      <span>{isMaster ? 'Master Barber' : 'Barbero'}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#09090B]/80 border border-white/15 text-[10px] font-semibold text-[#E4E4E7] backdrop-blur-sm">
                      <Clock className="w-3 h-3 text-[#D4AF37]" />
                      {openH}:00 – {closeH}:00
                    </span>
                  </div>

                  {/* Nombre grande en tipografía display sobre la foto */}
                  <div className="absolute bottom-4 left-5 right-5">
                    <p className="text-[11px] font-semibold tracking-wider text-[#D4AF37]">
                      {barber.handle}
                    </p>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#F5EFE0] tracking-wide leading-tight mt-0.5">
                      {barber.name}
                    </h3>
                  </div>
                </div>

                {/* Especialidad y CTA */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-widest font-bold text-[#A1A1AA]">
                      Especialidad
                    </p>
                    <p className="text-sm text-[#E4E4E7] font-medium mt-1 leading-relaxed">
                      {barber.specialty}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectBarberToBook(barber)}
                    className="gold-shimmer w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm shadow-gold-sm transition-transform active:scale-[0.98]"
                  >
                    <CalendarCheck className="w-4 h-4 relative z-10" />
                    <span className="relative z-10">Agendar con {firstName}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
