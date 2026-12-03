import React, { useMemo, useState } from 'react';
import { CalendarClock, Clock, Flame, Scissors, ShieldCheck } from 'lucide-react';
import { HAIR_STYLES_CATALOG, formatChairSpecNote } from '../data/cultureData';
import type { HairStyleItem, StyleCategory } from '../types';
import { HaircutArtwork } from './HaircutArtwork';

interface StyleCatalogProps {
  onSelectStyleToBook: (style: HairStyleItem, autoFillChairNotes?: string) => void;
}

const CATEGORIES: StyleCategory[] = [
  'Todos',
  'Low Fade',
  'Mid Fade',
  'Taper',
  'Mullet',
  'Crop',
  'Barba & Ritual',
];

export const StyleCatalog: React.FC<StyleCatalogProps> = ({ onSelectStyleToBook }) => {
  const [activeCategory, setActiveCategory] = useState<StyleCategory>('Todos');

  const filteredStyles = useMemo(() => {
    if (activeCategory === 'Todos') return HAIR_STYLES_CATALOG;
    return HAIR_STYLES_CATALOG.filter((style) => style.category === activeCategory);
  }, [activeCategory]);

  return (
    <section
      id="catalogo-estilos"
      className="py-14 sm:py-20 bg-[#09090B] border-b border-[#D4AF37]/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37] mb-2">
              <Scissors className="w-4 h-4" />
              <span>Lookbook Oficial</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-[#F5EFE0] tracking-[0.06em]">
              CATÁLOGO DE <span className="text-gold-gradient">ESTILOS</span> Y FADES
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA] mt-1.5 max-w-2xl">
              Filtra por técnica, revisa el mantenimiento real y elige tu próximo corte para llevarlo
              directo a la silla con especificaciones incluidas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6">
          {CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all border ${
                  isActive
                    ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37] shadow-gold-sm'
                    : 'bg-[#121216] text-[#E4E4E7] border-[#D4AF37]/25 hover:border-[#D4AF37]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredStyles.map((style) => (
            <article
              key={style.id}
              className="group rounded-2xl bg-[#121216] border border-white/[0.12] hover:border-[#D4AF37]/60 transition-all flex flex-col overflow-hidden"
            >
              <div className="p-3.5 pb-0 relative">
                <HaircutArtwork variant={style.illustration} className="h-44" />
                {style.popular && (
                  <span className="absolute top-6 right-6 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold-imperial text-[#09090B] text-[10px] font-extrabold uppercase tracking-wider shadow-lg">
                    <Flame className="w-3 h-3" />
                    Top Pedido
                  </span>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 text-xs text-[#A1A1AA] mb-2">
                  <span className="font-bold uppercase tracking-widest text-[#D4AF37]">
                    {style.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {style.estimatedMinutes} min
                  </span>
                </div>

                <h3 className="font-heading text-xl uppercase text-[#F5EFE0] tracking-wide leading-snug">
                  {style.name}
                </h3>
                <p className="text-xs text-[#F3E5AB] font-medium mt-0.5">{style.tagline}</p>

                <p className="text-sm text-[#A1A1AA] mt-3 leading-relaxed flex-1">
                  {style.description}
                </p>

                <div className="mt-4 pt-3 border-t border-white/[0.1] space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#A1A1AA]">Mantenimiento:</span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold border ${
                        style.maintenance === 'Bajo'
                          ? 'bg-white/5 text-[#E4E4E7] border-white/15'
                          : style.maintenance === 'Medio'
                          ? 'bg-[#D4AF37]/15 text-[#F3E5AB] border-[#D4AF37]/40'
                          : 'bg-gold-imperial text-[#09090B] border-[#D4AF37]'
                      }`}
                    >
                      {style.maintenance}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#A1A1AA] inline-flex items-center gap-1">
                      <CalendarClock className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Retoque sugerido:
                    </span>
                    <span className="text-[#F3E5AB] font-semibold">{style.retouchLabel}</span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[#A1A1AA] shrink-0">Rostro ideal:</span>
                    <span className="text-[#E4E4E7] text-right font-medium">
                      {style.idealFaces.join(', ')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectStyleToBook(style, formatChairSpecNote(style))}
                  className="mt-5 w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#09090B] hover:bg-gold-imperial text-[#F3E5AB] hover:text-[#09090B] border border-[#D4AF37]/45 hover:border-[#D4AF37] font-extrabold text-sm transition-all"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Pedir este corte</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
