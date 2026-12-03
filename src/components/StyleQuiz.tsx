import React, { useMemo, useState } from 'react';
import { CalendarCheck, Check, ClipboardList, RotateCcw, Sparkles } from 'lucide-react';
import { HAIR_STYLES_CATALOG, formatChairSpecNote } from '../data/cultureData';
import type { FaceShape, HairStyleItem, HairTexture, MaintenanceLevel } from '../types';
import { HaircutArtwork } from './HaircutArtwork';

interface StyleQuizProps {
  onSelectStyleToBook: (style: HairStyleItem, autoFillChairNotes?: string) => void;
}

const FACE_OPTIONS: { value: FaceShape; label: string; hint: string }[] = [
  { value: 'Ovalado', label: 'Ovalado', hint: 'Proporciones equilibradas' },
  { value: 'Cuadrado', label: 'Cuadrado', hint: 'Mandíbula y frente marcadas' },
  { value: 'Redondo', label: 'Redondo', hint: 'Pómulos amplios y suaves' },
  { value: 'Diamante', label: 'Diamante / Alargado', hint: 'Pómulos altos o mentón fino' },
];

const TEXTURE_OPTIONS: { value: HairTexture; label: string; hint: string }[] = [
  { value: 'Lacio', label: 'Lacio', hint: 'Caída recta y natural' },
  { value: 'Ondulado', label: 'Ondulado', hint: 'Movimiento en S suave' },
  { value: 'Rizado', label: 'Rizado / Afro', hint: 'Rizo definido y volumen' },
  { value: 'Grueso', label: 'Grueso / Rebelde', hint: 'Alta densidad capilar' },
];

const MAINTENANCE_OPTIONS: { value: MaintenanceLevel; label: string; hint: string }[] = [
  { value: 'Bajo', label: 'Bajo', hint: 'Despertar, sacudir y listo' },
  { value: 'Medio', label: 'Medio', hint: '2 min con polvo o arcilla mate' },
  { value: 'Alto', label: 'Alto', hint: 'Styling diario + retoque cada 10-14 días' },
];

export const StyleQuiz: React.FC<StyleQuizProps> = ({ onSelectStyleToBook }) => {
  const [face, setFace] = useState<FaceShape | null>(null);
  const [texture, setTexture] = useState<HairTexture | null>(null);
  const [maintenance, setMaintenance] = useState<MaintenanceLevel | null>(null);

  const step = !face ? 1 : !texture ? 2 : !maintenance ? 3 : 4;

  const recommendation = useMemo(() => {
    if (!face || !texture || !maintenance) return null;

    let bestStyle = HAIR_STYLES_CATALOG[0];
    let bestScore = -1;

    for (const style of HAIR_STYLES_CATALOG) {
      let score = 0;
      if (style.idealFaces.includes(face)) score += 3;
      if (style.idealTextures.includes(texture)) score += 3;
      if (style.maintenance === maintenance) score += 2;
      if (style.popular) score += 0.5;
      if (score > bestScore) {
        bestScore = score;
        bestStyle = style;
      }
    }

    return bestStyle;
  }, [face, texture, maintenance]);

  const handleReset = () => {
    setFace(null);
    setTexture(null);
    setMaintenance(null);
  };

  return (
    <section
      id="encuentra-tu-flow"
      className="py-14 sm:py-20 bg-[#0D0D11] border-b border-[#D4AF37]/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37] mb-2">
              <Sparkles className="w-4 h-4" />
              <span>Simulador de Estilo &amp; Visagismo</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-[#F5EFE0] tracking-[0.06em]">
              ENCUENTRA TU <span className="text-gold-gradient">FLOW</span> EN 3 CLICS
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA] mt-1.5 max-w-2xl">
              Dinos tu tipo de rostro, textura y tiempo para peinarte. Generamos tu ficha exacta de{' '}
              <strong className="text-[#F3E5AB]">“Qué pedir en la silla”</strong> lista para enviar
              a tu cita.
            </p>
          </div>

          {step > 1 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 self-start md:self-auto px-3.5 py-2 rounded-lg bg-[#121216] border border-[#D4AF37]/30 hover:border-[#D4AF37] text-xs font-semibold text-[#F3E5AB] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar Quiz</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 mb-6">
          {[
            { num: 1, label: '1. Rostro', active: step >= 1, done: !!face },
            { num: 2, label: '2. Cabello', active: step >= 2, done: !!texture },
            { num: 3, label: '3. Mantenimiento', active: step >= 3, done: !!maintenance },
          ].map((item) => (
            <div
              key={item.num}
              className={`rounded-xl px-3 py-2.5 border text-xs font-bold flex items-center justify-between transition-all ${
                item.done
                  ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37]'
                  : item.active
                  ? 'bg-[#121216] border-[#D4AF37]/60 text-[#F3E5AB]'
                  : 'bg-[#121216]/50 border-white/[0.08] text-zinc-500'
              }`}
            >
              <span className="truncate">{item.label}</span>
              {item.done && <Check className="w-3.5 h-3.5 shrink-0" />}
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-[#121216] border border-[#D4AF37]/25 gold-filigree-border p-5 sm:p-8">
          {step === 1 && (
            <div>
              <h3 className="font-heading text-xl sm:text-2xl text-[#F5EFE0] uppercase tracking-wider mb-4">
                Paso 1: ¿Cuál es la forma predominante de tu rostro?
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {FACE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFace(option.value)}
                    className="text-left p-4 rounded-xl bg-[#09090B] border border-white/[0.12] hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 transition-all group"
                  >
                    <p className="font-bold text-[#F5EFE0] group-hover:text-[#F3E5AB] transition-colors">
                      {option.label}
                    </p>
                    <p className="text-xs text-[#A1A1AA] mt-1">{option.hint}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h3 className="font-heading text-xl sm:text-2xl text-[#F5EFE0] uppercase tracking-wider mb-4">
                Paso 2: ¿Cómo es la textura de tu cabello?
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {TEXTURE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setTexture(option.value)}
                    className="text-left p-4 rounded-xl bg-[#09090B] border border-white/[0.12] hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 transition-all group"
                  >
                    <p className="font-bold text-[#F5EFE0] group-hover:text-[#F3E5AB] transition-colors">
                      {option.label}
                    </p>
                    <p className="text-xs text-[#A1A1AA] mt-1">{option.hint}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h3 className="font-heading text-xl sm:text-2xl text-[#F5EFE0] uppercase tracking-wider mb-4">
                Paso 3: ¿Cuánto tiempo le dedicas al styling?
              </h3>
              <div className="grid sm:grid-cols-3 gap-3">
                {MAINTENANCE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setMaintenance(option.value)}
                    className="text-left p-4 rounded-xl bg-[#09090B] border border-white/[0.12] hover:border-[#D4AF37] hover:bg-[#D4AF37]/5 transition-all group"
                  >
                    <p className="font-bold text-[#F5EFE0] group-hover:text-[#F3E5AB] transition-colors">
                      Mantenimiento {option.label}
                    </p>
                    <p className="text-xs text-[#A1A1AA] mt-1">{option.hint}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && recommendation && (
            <div className="space-y-6">
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 space-y-4">
                  <HaircutArtwork variant={recommendation.illustration} className="h-56 sm:h-64" />
                  <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/25 p-3.5">
                    <p className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
                      Tip Pro del Estudio
                    </p>
                    <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                      {recommendation.proTip}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-gold-imperial text-[#09090B] text-xs font-extrabold uppercase tracking-wider">
                      Match Ideal
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#09090B] border border-[#D4AF37]/30 text-[#F3E5AB] text-xs">
                      Rostro {face} • {texture} • Retoque{' '}
                      {recommendation.retouchLabel.toLowerCase()}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-2xl sm:text-4xl font-bold uppercase text-[#F5EFE0] tracking-wide">
                      {recommendation.name}
                    </h3>
                    <p className="text-sm text-[#D4AF37] font-semibold mt-0.5">
                      {recommendation.tagline}
                    </p>
                  </div>

                  <p className="text-sm text-[#A1A1AA] leading-relaxed">
                    {recommendation.description}
                  </p>

                  <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/35 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 border-b border-white/[0.1] pb-2.5">
                      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#F3E5AB]">
                        <ClipboardList className="w-4 h-4 text-[#D4AF37]" />
                        <span>Qué pedir en la silla</span>
                      </div>
                      <span className="text-[11px] text-[#A1A1AA]">
                        Se copia directo a tu cita
                      </span>
                    </div>

                    <dl className="grid sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-lg bg-[#18181D] border border-white/[0.08] p-2.5">
                        <dt className="text-[#D4AF37] uppercase font-bold text-[10px] tracking-wider">
                          Desvanecido
                        </dt>
                        <dd className="text-white font-medium mt-0.5">
                          {recommendation.chairSpec.fadeType}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#18181D] border border-white/[0.08] p-2.5">
                        <dt className="text-[#D4AF37] uppercase font-bold text-[10px] tracking-wider">
                          Altura
                        </dt>
                        <dd className="text-white font-medium mt-0.5">
                          {recommendation.chairSpec.height}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#18181D] border border-white/[0.08] p-2.5">
                        <dt className="text-[#D4AF37] uppercase font-bold text-[10px] tracking-wider">
                          Largo arriba
                        </dt>
                        <dd className="text-white font-medium mt-0.5">
                          {recommendation.chairSpec.topLength}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#18181D] border border-white/[0.08] p-2.5">
                        <dt className="text-[#D4AF37] uppercase font-bold text-[10px] tracking-wider">
                          Contorno / Cerquillo
                        </dt>
                        <dd className="text-white font-medium mt-0.5">
                          {recommendation.chairSpec.contour}
                        </dd>
                      </div>
                      <div className="sm:col-span-2 rounded-lg bg-[#18181D] border border-white/[0.08] p-2.5">
                        <dt className="text-[#D4AF37] uppercase font-bold text-[10px] tracking-wider">
                          Cuidado de barba
                        </dt>
                        <dd className="text-white font-medium mt-0.5">
                          {recommendation.chairSpec.beardCare}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onSelectStyleToBook(recommendation, formatChairSpecNote(recommendation))
                      }
                      className="gold-shimmer inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm transition-all shadow-gold"
                    >
                      <CalendarCheck className="w-4 h-4 relative z-10" />
                      <span className="relative z-10">Usar esta configuración en mi cita</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#09090B] border border-[#D4AF37]/30 hover:border-[#D4AF37] text-[#F3E5AB] text-sm font-semibold transition-colors"
                    >
                      Probar otra combinación
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
