import React, { useState } from 'react';
import { BookOpen, ChevronRight, Clock, Sparkles, X } from 'lucide-react';
import { CULTURE_ARTICLES } from '../data/cultureData';
import type { CultureArticle } from '../types';

export const CultureWall: React.FC = () => {
  const [selectedArticle, setSelectedArticle] = useState<CultureArticle | null>(null);

  return (
    <section
      id="cultura-barber"
      className="py-14 sm:py-20 bg-[#0D0D11] border-b border-[#D4AF37]/20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37] mb-2">
              <BookOpen className="w-4 h-4" />
              <span>Editorial BARBER STUDIO</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-[#F5EFE0] tracking-[0.06em]">
              MURO DE CULTURA <span className="text-gold-gradient">BARBER &amp; TIPS</span>
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA] mt-1.5 max-w-2xl">
              Guías rápidas de cuidado capilar, barba, productos mate para calor extremo y cultura
              de barbería real.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {CULTURE_ARTICLES.map((article) => (
            <article
              key={article.id}
              className="rounded-2xl bg-[#121216] border border-white/[0.12] hover:border-[#D4AF37]/50 p-5 sm:p-6 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs mb-3">
                  <span className="px-2.5 py-1 rounded-full bg-[#09090B] border border-[#D4AF37]/30 text-[#F3E5AB] font-bold uppercase tracking-wider">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
                    <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Lectura {article.readTime}
                  </span>
                </div>

                <h3 className="font-heading text-xl sm:text-2xl uppercase text-[#F5EFE0] tracking-wide leading-snug">
                  {article.title}
                </h3>
                <p className="text-sm text-[#A1A1AA] mt-2.5 leading-relaxed">{article.summary}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.1] flex items-center justify-between gap-3">
                <span className="text-xs text-[#A1A1AA]">
                  Por <strong className="text-[#F3E5AB]">{article.authorHandle}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(article)}
                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#D4AF37] hover:text-[#F3E5AB] transition-colors"
                >
                  <span>Leer guía completa</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[#121216] border border-[#D4AF37]/35 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-[#D4AF37]/20 flex items-center justify-between gap-3 bg-[#09090B]">
              <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
                {selectedArticle.category}
              </span>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                aria-label="Cerrar artículo"
                className="p-1.5 rounded-lg bg-[#18181D] border border-white/10 text-[#A1A1AA] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <h3
                id="article-modal-title"
                className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#F5EFE0] tracking-wide leading-tight"
              >
                {selectedArticle.title}
              </h3>

              <div className="space-y-3 text-sm sm:text-base text-[#E4E4E7] leading-relaxed">
                {selectedArticle.content.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>

              <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/25 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#F3E5AB] flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Recomendados en tu rutina
                </p>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#A1A1AA]">
                  {selectedArticle.products.map((product) => (
                    <li key={product} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                      <span>{product}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#D4AF37]/20 bg-[#09090B] flex items-center justify-between">
              <span className="text-xs text-[#A1A1AA]">
                Escrito por {selectedArticle.authorHandle}
              </span>
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="px-4 py-2 rounded-lg bg-gold-imperial text-[#09090B] text-xs font-extrabold"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
