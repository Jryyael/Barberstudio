import React from 'react';
import { Award, CalendarClock, Check, Crown, Gift, History, Sparkles } from 'lucide-react';
import { STUDIO_CONFIG } from '../config/services';
import type { StyleRetouchMemory } from '../services/bookingService';
import { getHeadBarber, getNextOpenDate } from '../services/bookingService';
import type { Appointment, LoyaltyState, StudioProfile } from '../types';
import {
  addDaysISO,
  formatDateHuman,
  formatTime12h,
  getLocalTodayISO,
} from '../utils/dateUtils';

interface LoyaltyPassProps {
  studioProfile: StudioProfile;
  loyalty: LoyaltyState;
  clientAppointments: Appointment[];
  styleMemory: StyleRetouchMemory | null;
  onRedeem: () => void;
  onJumpToBooking: () => void;
  onScheduleRetouch: (targetDateIso: string, styleName: string, serviceId: string) => void;
}

export const LoyaltyPass: React.FC<LoyaltyPassProps> = ({
  studioProfile,
  loyalty,
  clientAppointments,
  styleMemory,
  onRedeem,
  onJumpToBooking,
  onScheduleRetouch,
}) => {
  const headBarber = getHeadBarber(studioProfile);
  const target = STUDIO_CONFIG.loyalty.targetStamps;
  const progressPct = Math.min(100, Math.round((loyalty.stamps / target) * 100));
  const isRewardReady = loyalty.stamps >= target;

  const activeStyleName = styleMemory?.styleName || 'Mid Skin Fade Navaja';
  const retouchDays = styleMemory?.retouchDays || 14;
  const retouchLabel = styleMemory?.retouchLabel || 'Cada 2 semanas (14 días)';
  const retouchServiceId = styleMemory?.serviceId || 'corte-clasico-fade';

  const latestCompletedOrActive = clientAppointments.find((a) => a.status !== 'cancelada');
  const baseDate = latestCompletedOrActive?.date || getLocalTodayISO();
  const idealRetouchIso = getNextOpenDate(addDaysISO(baseDate, retouchDays));
  const maxDateAllowed = addDaysISO(
    getLocalTodayISO(),
    STUDIO_CONFIG.schedule.maxBookingDaysAhead - 1
  );
  const clampedRetouchIso =
    idealRetouchIso > maxDateAllowed ? getNextOpenDate(maxDateAllowed) : idealRetouchIso;

  const completedInBrowser = clientAppointments.filter((a) => a.status === 'completada');

  return (
    <section
      id="pase-vip"
      className="py-14 sm:py-20 bg-[#09090B] border-b border-[#D4AF37]/20 relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              <Crown className="w-4 h-4" />
              <span>Tarjeta de Cliente Frecuente</span>
            </div>

            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-[#F5EFE0] tracking-[0.06em] leading-none">
              BARBER STUDIO <span className="text-gold-gradient">VIP PASS</span>
            </h2>

            <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
              Cada cita que confirmas desde esta app suma automáticamente{' '}
              <strong className="text-[#F5EFE0]">+1 sello virtual</strong> guardado en tu
              navegador. Al juntar {target} sellos desbloqueas:
            </p>

            <div className="rounded-xl bg-[#121216] border border-[#D4AF37]/30 p-4 flex items-start gap-3">
              <Gift className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[#F5EFE0] text-sm">
                  {STUDIO_CONFIG.loyalty.rewardTitle}
                </p>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Válido en tu 5ta visita en {studioProfile.businessName}
                </p>
              </div>
            </div>

            {/* Recordatorio de mantenimiento */}
            <div className="rounded-2xl bg-[#121216] border border-[#D4AF37]/25 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
                  <CalendarClock className="w-4 h-4 text-[#D4AF37]" />
                  <span>Recordatorio de Retoque</span>
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#09090B] border border-[#D4AF37]/30 text-[#F3E5AB]">
                  {retouchLabel}
                </span>
              </div>

              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Para mantener limpio tu <strong className="text-white">{activeStyleName}</strong>{' '}
                (2 semanas en skin fade; 3–4 semanas en taper o textura), tu próximo retoque ideal
                cae el <strong className="text-[#F3E5AB]">{formatDateHuman(clampedRetouchIso)}</strong>.
              </p>

              <button
                type="button"
                onClick={() =>
                  onScheduleRetouch(clampedRetouchIso, activeStyleName, retouchServiceId)
                }
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#09090B] hover:bg-gold-imperial text-[#F3E5AB] hover:text-[#09090B] border border-[#D4AF37]/45 hover:border-[#D4AF37] text-xs font-extrabold transition-all"
              >
                <CalendarClock className="w-4 h-4" />
                <span>Preseleccionar fecha de retoque</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              {isRewardReady ? (
                <button
                  type="button"
                  onClick={onRedeem}
                  className="gold-shimmer inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm transition-all shadow-gold"
                >
                  <Award className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">Marcar Premio como Canjeado</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onJumpToBooking}
                  className="gold-shimmer inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm transition-all shadow-gold"
                >
                  <Sparkles className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">Sumar mi siguiente sello</span>
                </button>
              )}
            </div>
          </div>

          {/* Tarjeta visual interactiva */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-gradient-to-br from-[#1C1B18] via-[#121216] to-[#09090B] border border-[#D4AF37]/45 gold-filigree-border p-6 sm:p-8 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-[#D4AF37]/10 blur-3xl"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
                    {studioProfile.businessName} • {studioProfile.sede}
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#F5EFE0] tracking-wider mt-0.5">
                    MEMBER PASS // {headBarber.handle}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <div className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-[#D4AF37]/30 text-right">
                    <p className="text-[10px] uppercase tracking-wider text-[#A1A1AA]">Sellos</p>
                    <p className="font-heading text-xl text-[#F3E5AB] leading-none mt-0.5">
                      {loyalty.stamps}/{target}
                    </p>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-[#09090B] border border-[#D4AF37]/30 text-right">
                    <p className="text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                      Completadas
                    </p>
                    <p className="font-heading text-xl text-[#F3E5AB] leading-none mt-0.5">
                      {completedInBrowser.length}
                    </p>
                  </div>
                </div>
              </div>

              {/* 5 Sellos */}
              <div className="grid grid-cols-5 gap-2.5 sm:gap-4 mb-6">
                {Array.from({ length: target }).map((_, idx) => {
                  const filled = idx < loyalty.stamps;
                  const isFinal = idx === target - 1;
                  return (
                    <div
                      key={idx}
                      className={`aspect-square rounded-2xl border flex flex-col items-center justify-center p-2 transition-all ${
                        filled
                          ? 'bg-gold-imperial border-[#F3E5AB] text-[#09090B] shadow-gold-sm'
                          : isFinal
                          ? 'bg-[#09090B] border-dashed border-[#D4AF37]/60 text-[#D4AF37]'
                          : 'bg-[#09090B] border-white/[0.12] text-zinc-600'
                      }`}
                    >
                      {filled ? (
                        <Check className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.6]" />
                      ) : isFinal ? (
                        <Gift className="w-5 h-5 sm:w-6 sm:h-6" />
                      ) : (
                        <span className="font-display text-xl sm:text-2xl font-bold">{idx + 1}</span>
                      )}
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase mt-1 tracking-wider">
                        {isFinal ? 'VIP' : `Sello ${idx + 1}`}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#A1A1AA]">
                    Progreso actual:{' '}
                    <strong className="text-[#F3E5AB]">
                      {loyalty.stamps} de {target} sellos
                    </strong>
                  </span>
                  <span className="text-[#D4AF37]">{progressPct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#09090B] border border-[#D4AF37]/25 overflow-hidden">
                  <div
                    className="h-full bg-gold-imperial transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {isRewardReady && loyalty.lastRewardCode && (
                <div className="mt-5 p-3.5 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/50 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#F3E5AB]">
                      ¡Recompensa Desbloqueada!
                    </p>
                    <p className="text-xs text-[#E4E4E7] mt-0.5">
                      Muestra este código a {headBarber.handle} en tu próxima cita:
                    </p>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#D4AF37] font-mono text-sm font-bold text-[#F3E5AB]">
                    {loyalty.lastRewardCode}
                  </span>
                </div>
              )}

              {(clientAppointments.length > 0 || loyalty.history.length > 0) && (
                <div className="mt-5 pt-4 border-t border-white/[0.1] space-y-3">
                  {clientAppointments.length > 0 && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wider font-bold text-[#F3E5AB] flex items-center gap-1.5 mb-2">
                        <History className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>Tus citas guardadas en este navegador</span>
                      </p>
                      <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                        {clientAppointments.slice(0, 4).map((appt) => (
                          <div
                            key={appt.id}
                            className="flex items-center justify-between gap-2 text-xs rounded-lg bg-[#09090B] border border-white/[0.08] px-3 py-2"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-bold text-[#F3E5AB] mr-2">
                                {appt.folio}
                              </span>
                              <span className="text-[#E4E4E7] truncate">
                                {appt.serviceName.split('(')[0].trim()}
                              </span>
                            </div>
                            <div className="shrink-0 flex items-center gap-2">
                              <span className="text-[#A1A1AA]">
                                {appt.date} • {formatTime12h(appt.time)}
                              </span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border border-[#D4AF37]/30 text-[#F3E5AB]">
                                {appt.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {loyalty.history.length > 0 && (
                    <div>
                      <p className="text-[11px] uppercase tracking-wider font-bold text-[#A1A1AA] mb-1.5">
                        Movimientos de sellos
                      </p>
                      <div className="space-y-1 max-h-20 overflow-y-auto pr-1">
                        {loyalty.history.slice(0, 3).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 text-xs text-[#E4E4E7]"
                          >
                            <span className="truncate">{item.label}</span>
                            <span className="text-[#A1A1AA] shrink-0">{item.date}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
