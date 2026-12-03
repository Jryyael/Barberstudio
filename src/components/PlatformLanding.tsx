import React from 'react';
import { ArrowRight, Sparkles, Store, Users } from 'lucide-react';
import type { BarbershopProfile, ToastMessage } from '../types';
import { GreekSculptureEmblem } from './GreekSculptureEmblem';
import { NearbyShopsFinder } from './NearbyShopsFinder';

interface PlatformLandingProps {
  barbershops: BarbershopProfile[];
  onOpenRegister: () => void;
  onNavigate: (path: string) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}

export const PlatformLanding: React.FC<PlatformLandingProps> = ({
  barbershops,
  onOpenRegister,
  onNavigate,
  onNotify,
}) => {
  return (
    <div className="bg-[#09090B]">
      {/* Hero Imperial Grecorromano */}
      <section className="relative overflow-hidden bg-roman-relief border-b border-[#D4AF37]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 relative">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#121216] border border-[#D4AF37]/40 text-xs font-bold uppercase tracking-[0.18em] text-[#F3E5AB]">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Plataforma Grecorromana • Multi-Barbería</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-[0.06em] text-[#F5EFE0] leading-[1.03]">
                TU BARBERÍA, TU <span className="text-gold-gradient">URL PROPIA</span> Y AGENDA
                IMPERIAL
              </h1>

              <p className="text-base sm:text-lg text-[#A1A1AA] max-w-2xl leading-relaxed">
                <strong className="text-[#F5EFE0]">BARBER STUDIO</strong> une barberos maestros,
                estudios con equipo y clientes en una experiencia de lujo clásico. Crea tu página
                autónoma en 1 minuto o localiza tu barbería más cercana.
              </p>

              {/* Dos Acciones Principales */}
              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="gold-shimmer group text-left rounded-2xl bg-gold-imperial text-[#09090B] p-5 transition-all shadow-gold active:scale-[0.98] flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-between relative z-10">
                    <div className="w-11 h-11 rounded-xl bg-[#09090B] text-[#D4AF37] flex items-center justify-center">
                      <Store className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                  </div>
                  <div className="relative z-10">
                    <p className="font-display text-lg font-bold uppercase tracking-wide leading-snug">
                      Registra tu Barbería o Perfil de Barbero
                    </p>
                    <p className="text-xs text-[#09090B]/80 font-semibold mt-1.5">
                      Individual o equipo • Servicios, precios y QR propio al instante
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/cliente')}
                  className="group text-left rounded-2xl bg-[#121216] hover:bg-[#18181D] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-[#F5EFE0] p-5 transition-all active:scale-[0.98] flex flex-col justify-between gap-4 gold-filigree-border"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-[#09090B] border border-[#D4AF37]/35 text-[#D4AF37] flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#D4AF37] transition-transform group-hover:translate-x-1" />
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold uppercase tracking-wide leading-snug">
                      Soy Cliente / Explorar Barberías
                    </p>
                    <p className="text-xs text-[#A1A1AA] mt-1.5">
                      Busca por GPS las más cercanas, agenda y suma sellos VIP
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Emblema escultórico grecorromano */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-[#121216]/95 border border-[#D4AF37]/35 gold-filigree-border p-6 flex flex-col items-center text-center relative overflow-hidden">
                <div className="w-52 h-56 animate-sculpture">
                  <GreekSculptureEmblem className="w-full h-full" />
                </div>
                <div className="mt-2 pt-4 border-t border-[#D4AF37]/20 w-full grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/20 p-2.5">
                    <p className="font-heading text-lg text-[#F3E5AB] leading-none">
                      {barbershops.length}
                    </p>
                    <p className="text-[10px] text-[#A1A1AA] mt-1 uppercase">Estudios</p>
                  </div>
                  <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/20 p-2.5">
                    <p className="font-heading text-lg text-[#F3E5AB] leading-none">GPS</p>
                    <p className="text-[10px] text-[#A1A1AA] mt-1 uppercase">Cercanía</p>
                  </div>
                  <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/20 p-2.5">
                    <p className="font-heading text-lg text-[#F3E5AB] leading-none">QR</p>
                    <p className="text-[10px] text-[#A1A1AA] mt-1 uppercase">Imprimible</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="w-full gold-meander" />
      </section>

      {/* Directorio + Geolocalización en Portada */}
      <section id="barberias-activas" className="py-14 sm:py-20 bg-[#09090B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <NearbyShopsFinder
            barbershops={barbershops}
            onNavigate={onNavigate}
            onNotify={onNotify}
            title="BARBERÍAS ACTIVAS EN LA PLATAFORMA"
            subtitle="Activa tu ubicación GPS o ingresa tu colonia para encontrar la silla más cercana."
            ctaLabelPrefix="Entrar"
          />
        </div>
      </section>
    </div>
  );
};
