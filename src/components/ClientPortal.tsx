import React, { useMemo, useState } from 'react';
import { MessageCircle, Scissors, XCircle } from 'lucide-react';
import { bookingService } from '../services/bookingService';
import type { Appointment, BarbershopProfile, LoyaltyState, ToastMessage } from '../types';
import { formatDateHuman, formatTime12h } from '../utils/dateUtils';
import { LoyaltyPass } from './LoyaltyPass';
import { NearbyShopsFinder } from './NearbyShopsFinder';

interface ClientPortalProps {
  barbershops: BarbershopProfile[];
  loyalty: LoyaltyState;
  clientAppointments: Appointment[];
  onNavigate: (path: string) => void;
  onRedeemLoyalty: () => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}

export const ClientPortal: React.FC<ClientPortalProps> = ({
  barbershops,
  loyalty,
  clientAppointments,
  onNavigate,
  onRedeemLoyalty,
  onNotify,
}) => {
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const activeAppointments = useMemo(
    () =>
      clientAppointments.filter((a) => a.status === 'pendiente' || a.status === 'confirmada'),
    [clientAppointments]
  );

  const handleCancelFromPortal = (appt: Appointment) => {
    try {
      bookingService.cancelClientAppointment(appt.id);
      setConfirmCancelId(null);
      onNotify({
        type: 'info',
        title: `Cita ${appt.folio} cancelada`,
        description: 'El horario fue liberado nuevamente.',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'No se pudo cancelar',
        description: err instanceof Error ? err.message : 'Intenta de nuevo.',
      });
    }
  };

  return (
    <div className="bg-[#09090B]">
      {/* Portal Exclusivo de Clientes con Geolocalización Real */}
      <section className="py-12 sm:py-16 bg-roman-relief border-b border-[#D4AF37]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37] mb-2">
              Portal Exclusivo de Clientes
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase text-[#F5EFE0] tracking-[0.06em]">
              ENCUENTRA TU <span className="text-gold-gradient">BARBERÍA CERCANA</span>
            </h1>
            <p className="text-sm sm:text-base text-[#A1A1AA] mt-1.5 max-w-2xl">
              Usa tu GPS o ingresa tu colonia para descubrir la distancia exacta, verificar sillas
              disponibles hoy y agendar en segundos.
            </p>
          </div>

          <NearbyShopsFinder
            barbershops={barbershops}
            onNavigate={onNavigate}
            onNotify={onNotify}
            title="EXPLORADOR POR PROXIMIDAD"
            subtitle="Calculamos la distancia real con fórmula Haversine respecto a tu ubicación."
            ctaLabelPrefix="Agendar"
          />

          {/* Tus citas activas en este dispositivo */}
          <div className="rounded-2xl bg-[#121216] border border-[#D4AF37]/30 gold-filigree-border p-5 sm:p-6 space-y-4">
            <h2 className="font-heading text-xl uppercase tracking-wider text-[#F5EFE0] flex items-center gap-2">
              <Scissors className="w-4 h-4 text-[#D4AF37]" />
              <span>Tus Citas Activas en este Dispositivo ({activeAppointments.length})</span>
            </h2>

            {activeAppointments.length === 0 ? (
              <p className="text-sm text-[#A1A1AA]">
                Aún no tienes citas activas guardadas en este navegador. Elige una barbería arriba
                para apartar tu lugar.
              </p>
            ) : (
              <div className="grid md:grid-cols-2 gap-3">
                {activeAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="rounded-xl bg-[#09090B] border border-[#D4AF37]/25 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#F3E5AB]">
                          {appt.folio}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[10px] font-bold uppercase text-[#F3E5AB]">
                          {appt.status}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-white">
                        {appt.barbershopName || appt.barbershopSlug} — {appt.serviceName}
                      </p>
                      <p className="text-xs text-[#E4E4E7]">
                        {formatDateHuman(appt.date)} • {formatTime12h(appt.time)} •{' '}
                        {appt.barberName}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.08]">
                      <a
                        href={bookingService.buildWhatsAppBookingUrl(appt)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-imperial text-[#09090B] text-xs font-extrabold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => onNavigate(`/b/${appt.barbershopSlug}#agenda-soberanos`)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181D] border border-[#D4AF37]/35 text-[#F3E5AB] text-xs font-bold"
                      >
                        <span>Ver en Barbería</span>
                      </button>

                      {confirmCancelId === appt.id ? (
                        <button
                          type="button"
                          onClick={() => handleCancelFromPortal(appt)}
                          className="px-3 py-1.5 rounded-lg bg-white text-[#09090B] text-xs font-extrabold"
                        >
                          Confirmar cancelación
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(appt.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#18181D] border border-white/15 text-[#A1A1AA] hover:text-white text-xs"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancelar</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Tarjeta de sellos / recompensas del cliente */}
      <LoyaltyPass
        studioProfile={barbershops[0]}
        loyalty={loyalty}
        clientAppointments={clientAppointments}
        styleMemory={bookingService.getLastStyleMemory()}
        onRedeem={onRedeemLoyalty}
        onJumpToBooking={() => {
          const targetShop = barbershops[0];
          if (targetShop) onNavigate(`/b/${targetShop.slug}#agenda-soberanos`);
        }}
        onScheduleRetouch={(targetDateIso, styleName, serviceId) => {
          const targetShop = barbershops[0];
          if (targetShop) {
            bookingService.saveStyleMemory({
              styleName,
              retouchDays: 14,
              retouchLabel: 'Cada 2 semanas',
              serviceId,
              savedAt: new Date().toISOString(),
            });
            onNotify({
              type: 'info',
              title: `Retoque sugerido: ${formatDateHuman(targetDateIso)}`,
              description: `Abriendo ${targetShop.businessName} para agendar tu retoque.`,
            });
            onNavigate(`/b/${targetShop.slug}#agenda-soberanos`);
          }
        }}
      />
    </div>
  );
};
