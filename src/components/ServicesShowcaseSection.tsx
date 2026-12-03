import React, { useState } from 'react';
import { CalendarCheck, Check, ChevronLeft, ChevronRight, Clock, Scissors } from 'lucide-react';
import type { BarberService, BarbershopProfile } from '../types';
import { formatCurrencyMXN } from '../utils/dateUtils';
import { SmartImage } from './SmartImage';

interface ServicesShowcaseSectionProps {
  studioProfile: BarbershopProfile;
  onSelectServiceToBook: (service: BarberService) => void;
}

interface ServiceGalleryCardProps {
  service: BarberService;
  onBook: (service: BarberService) => void;
}

const ServiceGalleryCard: React.FC<ServiceGalleryCardProps> = ({ service, onBook }) => {
  const photos = service.photos && service.photos.length > 0 ? service.photos.slice(0, 3) : [];
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const safeIdx = photos.length > 0 ? activePhotoIdx % photos.length : 0;
  const activeSrc = photos[safeIdx];

  const handlePrev = () => {
    if (photos.length <= 1) return;
    setActivePhotoIdx((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const handleNext = () => {
    if (photos.length <= 1) return;
    setActivePhotoIdx((prev) => (prev + 1) % photos.length);
  };

  return (
    <article className="rounded-3xl bg-[#121216] border border-[#D4AF37]/25 hover:border-[#D4AF37]/65 gold-filigree-border overflow-hidden flex flex-col transition-all">
      {/* Galería interactiva (hasta 3 fotos por servicio) */}
      <div className="relative aspect-[16/10] w-full bg-[#09090B] overflow-hidden">
        <SmartImage
          src={activeSrc}
          alt={`${service.name} — foto ${safeIdx + 1}`}
          fallbackLabel={service.shortName}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-[#09090B]/30"
        />

        {/* Badge & duración */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          {service.badge ? (
            <span className="px-3 py-1 rounded-full bg-gold-imperial text-[#09090B] text-[10px] font-extrabold uppercase tracking-widest shadow-gold-sm">
              {service.badge}
            </span>
          ) : (
            <span />
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#09090B]/85 border border-[#D4AF37]/35 text-[11px] font-bold text-[#F3E5AB] backdrop-blur-sm">
            <Clock className="w-3 h-3 text-[#D4AF37]" />
            {service.durationMinutes} min
          </span>
        </div>

        {/* Controles de carrusel si hay 2-3 fotos */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Foto anterior"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#09090B]/80 border border-[#D4AF37]/40 text-[#F3E5AB] flex items-center justify-center hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Siguiente foto"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#09090B]/80 border border-[#D4AF37]/40 text-[#F3E5AB] flex items-center justify-center hover:bg-[#D4AF37] hover:text-[#09090B] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Miniaturas interactivas al pie de la galería */}
        {photos.length > 1 && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {photos.map((thumb, idx) => (
                <button
                  key={`${service.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIdx(idx)}
                  aria-label={`Ver foto ${idx + 1}`}
                  className={`w-10 h-7 rounded-md overflow-hidden border transition-all ${
                    idx === safeIdx
                      ? 'border-[#D4AF37] scale-105 shadow-gold-sm'
                      : 'border-white/25 opacity-65 hover:opacity-100'
                  }`}
                >
                  <SmartImage src={thumb} alt={`Miniatura ${idx + 1}`} fallbackLabel="IMG" />
                </button>
              ))}
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#09090B]/80 text-[#F3E5AB] border border-white/15">
              {safeIdx + 1}/{photos.length}
            </span>
          </div>
        )}
      </div>

      {/* Contenido del servicio */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-heading text-xl uppercase text-[#F5EFE0] tracking-wide leading-snug">
              {service.name}
            </h3>
            <span className="font-heading text-2xl sm:text-3xl text-[#F3E5AB] leading-none shrink-0">
              {formatCurrencyMXN(service.price)}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
            {service.description}
          </p>

          {service.includes.length > 0 && (
            <ul className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] text-[#E4E4E7]">
              {service.includes.slice(0, 4).map((inc) => (
                <li key={inc} className="flex items-center gap-1.5 truncate">
                  <Check className="w-3 h-3 text-[#D4AF37] shrink-0" />
                  <span className="truncate">{inc}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={() => onBook(service)}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#09090B] hover:bg-gold-imperial text-[#F3E5AB] hover:text-[#09090B] border border-[#D4AF37]/45 hover:border-[#D4AF37] font-extrabold text-sm transition-all"
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Agendar este servicio</span>
        </button>
      </div>
    </article>
  );
};

export const ServicesShowcaseSection: React.FC<ServicesShowcaseSectionProps> = ({
  studioProfile,
  onSelectServiceToBook,
}) => {
  return (
    <section
      id="servicios-estudio"
      className="py-14 sm:py-20 bg-[#0D0D11] border-b border-[#D4AF37]/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37] mb-2">
              <Scissors className="w-4 h-4" />
              <span>Menú Exclusivo de {studioProfile.businessName}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-[#F5EFE0] tracking-[0.06em]">
              SERVICIOS Y <span className="text-gold-gradient">COMBOS</span>
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA] mt-1.5 max-w-2xl">
              Explora la galería de resultados reales de cada servicio, verifica el tiempo estimado
              y reserva directo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {studioProfile.services.map((service) => (
            <ServiceGalleryCard
              key={service.id}
              service={service}
              onBook={onSelectServiceToBook}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
