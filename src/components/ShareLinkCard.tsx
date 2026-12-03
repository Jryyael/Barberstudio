import React, { useState } from 'react';
import { Check, Copy, MessageCircle } from 'lucide-react';
import { buildBarbershopShareUrl } from '../services/bookingService';
import type { BarbershopProfile, ToastMessage } from '../types';

interface ShareLinkCardProps {
  barbershop: BarbershopProfile;
  onNotify?: (toast: Omit<ToastMessage, 'id'>) => void;
  compact?: boolean;
}

export const ShareLinkCard: React.FC<ShareLinkCardProps> = ({
  barbershop,
  onNotify,
  compact = false,
}) => {
  const [copied, setCopied] = useState(false);
  const shareUrl = buildBarbershopShareUrl(barbershop.slug);

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(
    `¡Reserva tu cita en *${barbershop.businessName}* sin filas! Mira nuestros barberos, fotos y horarios aquí: ${shareUrl}`
  )}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onNotify?.({
        type: 'success',
        title: '✓ ¡Link Copiado!',
        description: 'Listo para pegar en Instagram, TikTok o WhatsApp.',
      });
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      onNotify?.({ type: 'info', title: shareUrl });
    }
  };

  return (
    <div
      className={`rounded-2xl bg-[#09090B] border-2 border-[#D4AF37]/65 shadow-gold-sm ${
        compact ? 'p-4' : 'p-5'
      } space-y-3 text-left`}
    >
      <div className="space-y-1">
        <p className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-[#F3E5AB]">
          🔗 LINK PARA COMPARTIR CON TUS CLIENTES
        </p>
        <p className="text-xs text-[#A1A1AA] leading-relaxed">
          Pega este enlace en tu biografía de Instagram, TikTok o mándalo por WhatsApp para que tus
          clientes vean tus fotos y agenden solos.
        </p>
      </div>

      <div className="rounded-xl bg-[#18181D] border border-[#D4AF37]/30 px-3 py-2.5">
        <p className="font-mono text-xs sm:text-sm text-white break-all select-all">{shareUrl}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleCopy}
          className="gold-shimmer min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-xs sm:text-sm shadow-gold-sm transition-transform active:scale-[0.98]"
        >
          {copied ? (
            <Check className="w-4 h-4 relative z-10" />
          ) : (
            <Copy className="w-4 h-4 relative z-10" />
          )}
          <span className="relative z-10">{copied ? '✓ ¡Link Copiado!' : 'Copiar Link'}</span>
        </button>

        <a
          href={whatsappShareHref}
          target="_blank"
          rel="noreferrer"
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#18181D] hover:bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 font-bold text-xs sm:text-sm transition-colors active:scale-[0.98]"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Compartir por WhatsApp</span>
        </a>
      </div>
    </div>
  );
};
