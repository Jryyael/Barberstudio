import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Instagram,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Plus,
  RefreshCw,
  Scissors,
  Sparkles,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import {
  SERVICES,
  SERVICE_EXTRAS,
  STUDIO_CONFIG,
  getServiceById,
} from '../config/services';
import {
  bookingService,
  buildGoogleMapsUrl,
  buildInstagramUrl,
  buildProfileWhatsAppDirectUrl,
  getActiveBarbers,
  getHeadBarber,
} from '../services/bookingService';
import type { Appointment, StudioProfile, ToastMessage } from '../types';
import {
  addDaysISO,
  formatCurrencyMXN,
  formatDateChip,
  formatDateHuman,
  formatPhone10,
  formatTime12h,
  getLocalTodayISO,
  isPastDate,
  isWeekdayClosed,
} from '../utils/dateUtils';

interface SoberanosBookingProps {
  studioProfile: StudioProfile;
  preselectedServiceId?: string | null;
  preselectedBarberId?: string | null;
  preselectedStyle?: string | null;
  preselectedNotes?: string | null;
  preselectedDate?: string | null;
  selectionTick: number;
  activeClientAppointment: Appointment | null;
  onClearPreselection: () => void;
  onBookingSuccess: (appointment: Appointment) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
  syncTick: number;
}

type BookingStep = 1 | 2 | 3 | 4;

export const SoberanosBooking: React.FC<SoberanosBookingProps> = ({
  studioProfile,
  preselectedServiceId,
  preselectedBarberId,
  preselectedStyle,
  preselectedNotes,
  preselectedDate,
  selectionTick,
  activeClientAppointment,
  onClearPreselection,
  onBookingSuccess,
  onNotify,
  syncTick,
}) => {
  const todayISO = getLocalTodayISO();
  const headBarber = getHeadBarber(studioProfile);
  const activeBarbers = getActiveBarbers(studioProfile);
  const isSoloShop = Boolean(studioProfile.isSolo || studioProfile.mode === 'individual');
  const hasTeamSelector = !isSoloShop && activeBarbers.length > 1;

  const availableDates = useMemo(() => {
    const dates: string[] = [];
    for (let i = 0; i < STUDIO_CONFIG.schedule.maxBookingDaysAhead; i++) {
      dates.push(addDaysISO(todayISO, i));
    }
    return dates;
  }, [todayISO]);

  const firstOpenDate = useMemo(() => {
    return (
      availableDates.find((d) => !isWeekdayClosed(d, STUDIO_CONFIG.schedule.closedWeekdays)) ||
      todayISO
    );
  }, [availableDates, todayISO]);

  const [step, setStep] = useState<BookingStep>(1);
  const shopServices = studioProfile.services.length > 0 ? studioProfile.services : SERVICES;
  const [selectedServiceId, setSelectedServiceId] = useState<string>(shopServices[0].id);
  const [selectedExtraIds, setSelectedExtraIds] = useState<string[]>([]);
  const [selectedBarberId, setSelectedBarberId] = useState<string>('ANY');
  const [selectedDate, setSelectedDate] = useState<string>(firstOpenDate);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [clientName, setClientName] = useState<string>('');
  const [clientWhatsapp, setClientWhatsapp] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [accessNote, setAccessNote] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [confirmedAppointment, setConfirmedAppointment] = useState<Appointment | null>(null);
  const [reschedulingAppointment, setReschedulingAppointment] = useState<Appointment | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [copiedAddress, setCopiedAddress] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');

  // Si cambia a modo individual o el barbero elegido ya no está activo, ajustar selección
  useEffect(() => {
    if (!hasTeamSelector) {
      setSelectedBarberId(headBarber.id);
      return;
    }
    if (
      selectedBarberId !== 'ANY' &&
      !activeBarbers.some((b) => b.id === selectedBarberId)
    ) {
      setSelectedBarberId('ANY');
    }
  }, [hasTeamSelector, headBarber.id, activeBarbers, selectedBarberId]);

  useEffect(() => {
    if (selectionTick === 0) return;

    setReschedulingAppointment(null);
    setConfirmedAppointment(null);
    setSelectedTime('');

    if (preselectedServiceId && getServiceById(preselectedServiceId, shopServices)) {
      setSelectedServiceId(preselectedServiceId);
      const svc = getServiceById(preselectedServiceId, shopServices);
      if (svc?.excludedExtraIds?.length) {
        setSelectedExtraIds((prev) =>
          prev.filter((id) => !svc.excludedExtraIds?.includes(id))
        );
      }
    }
    if (preselectedBarberId) {
      setSelectedBarberId(preselectedBarberId);
    }
    if (preselectedNotes) {
      setNotes(preselectedNotes);
    }
    if (preselectedDate && !isPastDate(preselectedDate)) {
      setSelectedDate(preselectedDate);
      setStep(2);
    } else if (preselectedBarberId && !preselectedServiceId) {
      setStep(2);
    } else {
      setStep(1);
    }
  }, [
    selectionTick,
    preselectedServiceId,
    preselectedBarberId,
    preselectedNotes,
    preselectedDate,
    shopServices,
  ]);

  const selectedService = useMemo(
    () => getServiceById(selectedServiceId, shopServices) || shopServices[0],
    [selectedServiceId, shopServices]
  );

  const activeExtras = useMemo(
    () => bookingService.resolveExtras(studioProfile.slug, selectedService.id, selectedExtraIds),
    [studioProfile.slug, selectedService.id, selectedExtraIds]
  );

  const totalEstimatedPrice = useMemo(() => {
    if (reschedulingAppointment) return reschedulingAppointment.price;
    return selectedService.price + activeExtras.reduce((acc, ex) => acc + ex.price, 0);
  }, [reschedulingAppointment, selectedService.price, activeExtras]);

  const totalEstimatedMinutes = useMemo(() => {
    if (reschedulingAppointment) return reschedulingAppointment.durationMinutes;
    return (
      selectedService.durationMinutes +
      activeExtras.reduce((acc, ex) => acc + ex.durationMinutes, 0)
    );
  }, [reschedulingAppointment, selectedService.durationMinutes, activeExtras]);

  const effectiveBarberQueryId = hasTeamSelector ? selectedBarberId : headBarber.id;

  const slots = useMemo(() => {
    void syncTick;
    return bookingService.getAvailableSlotsForDate(
      studioProfile.slug,
      selectedDate,
      totalEstimatedMinutes,
      reschedulingAppointment?.id,
      reschedulingAppointment?.barberId || effectiveBarberQueryId
    );
  }, [
    studioProfile.slug,
    selectedDate,
    totalEstimatedMinutes,
    reschedulingAppointment?.id,
    reschedulingAppointment?.barberId,
    effectiveBarberQueryId,
    syncTick,
  ]);

  useEffect(() => {
    if (!selectedTime) return;
    const match = slots.find((s) => s.time === selectedTime);
    if (!match || !match.available) {
      setSelectedTime('');
    }
  }, [slots, selectedTime]);

  const selectedBarberDisplay = useMemo(() => {
    if (!hasTeamSelector) return headBarber.name;
    if (selectedBarberId === 'ANY') return 'Cualquier disponible';
    return activeBarbers.find((b) => b.id === selectedBarberId)?.name || headBarber.name;
  }, [hasTeamSelector, selectedBarberId, activeBarbers, headBarber.name]);

  const cleanPhoneDigits = clientWhatsapp.replace(/\D/g, '');
  const isPhoneValid = cleanPhoneDigits.length === 10;

  const toggleExtra = (extraId: string) => {
    setSelectedExtraIds((prev) =>
      prev.includes(extraId) ? prev.filter((id) => id !== extraId) : [...prev, extraId]
    );
    setSelectedTime('');
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(studioProfile.address);
      setCopiedAddress(true);
      onNotify({
        type: 'success',
        title: 'Dirección copiada',
        description: `Lista para pegar en Google Maps (${studioProfile.sede}).`,
      });
      window.setTimeout(() => setCopiedAddress(false), 2500);
    } catch {
      onNotify({
        type: 'info',
        title: studioProfile.businessName,
        description: studioProfile.address,
      });
    }
  };

  const handleDateInputChange = (value: string) => {
    if (!value) return;
    if (isPastDate(value)) {
      onNotify({
        type: 'warning',
        title: 'Fecha no válida',
        description: 'No es posible agendar en días pasados.',
      });
      return;
    }
    if (isWeekdayClosed(value, STUDIO_CONFIG.schedule.closedWeekdays)) {
      onNotify({
        type: 'info',
        title: 'Domingo cerrado',
        description: `${studioProfile.businessName} atiende de lunes a sábado.`,
      });
    }
    setSelectedDate(value);
    setSelectedTime('');
  };

  const handleStartReschedule = (appointment: Appointment) => {
    setReschedulingAppointment(appointment);
    setSelectedServiceId(appointment.serviceId);
    setSelectedExtraIds(appointment.extras.map((e) => e.id));
    if (appointment.barberId) {
      setSelectedBarberId(appointment.barberId);
    }
    setSelectedDate(isPastDate(appointment.date) ? firstOpenDate : appointment.date);
    setSelectedTime('');
    setConfirmCancelId(null);
    setStep(2);
    onNotify({
      type: 'info',
      title: `Reagendando folio ${appointment.folio}`,
      description: 'Elige tu nueva fecha y horario disponible.',
    });
  };

  const handleConfirmReschedule = async () => {
    if (!reschedulingAppointment || !selectedTime || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const { appointment: updated, syncedToCloud } = await bookingService.rescheduleAppointment(
        reschedulingAppointment.id,
        selectedDate,
        selectedTime
      );
      setConfirmedAppointment(updated);
      setReschedulingAppointment(null);
      setStep(4);
      onNotify({
        type: 'success',
        title: syncedToCloud
          ? `✓ Cita ${updated.folio} reagendada en la nube`
          : `Cita ${updated.folio} reagendada`,
        description: `Nuevo turno: ${formatDateHuman(updated.date)} a las ${formatTime12h(
          updated.time
        )}.`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'No se pudo reagendar',
        description: err instanceof Error ? err.message : 'Intenta con otro horario.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelAppointment = async (appointment: Appointment) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await bookingService.cancelClientAppointment(appointment.id);
      if (confirmedAppointment?.id === appointment.id) {
        setConfirmedAppointment(null);
        setStep(1);
      }
      if (reschedulingAppointment?.id === appointment.id) {
        setReschedulingAppointment(null);
        setStep(1);
      }
      setConfirmCancelId(null);
      onNotify({
        type: 'info',
        title: `Turno ${appointment.folio} cancelado`,
        description: 'El horario ha quedado libre nuevamente en la agenda.',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'No se pudo cancelar',
        description: err instanceof Error ? err.message : 'Intenta de nuevo.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError('');

    if (clientName.trim().length < 3) {
      setFormError('Escribe tu nombre completo (mínimo 3 caracteres).');
      return;
    }
    if (!isPhoneValid) {
      setFormError('Tu número de WhatsApp debe tener exactamente 10 dígitos.');
      return;
    }
    if (selectedService.requiresAddress) {
      if (address.trim().length < 8) {
        setFormError('Ingresa colonia, calle y referencias para el servicio a domicilio.');
        return;
      }
      if (accessNote.trim().length < 4) {
        setFormError('Ingresa una nota de acceso (color de fachada, portón o timbre).');
        return;
      }
    }
    if (!selectedTime) {
      setFormError('Selecciona un horario disponible antes de continuar.');
      setStep(2);
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await bookingService.createAppointment({
        barbershopSlug: studioProfile.slug,
        serviceId: selectedService.id,
        barberId: effectiveBarberQueryId,
        extraIds: activeExtras.map((ex) => ex.id),
        styleRequested: preselectedStyle || undefined,
        date: selectedDate,
        time: selectedTime,
        clientName,
        clientWhatsapp: cleanPhoneDigits,
        address: selectedService.requiresAddress ? address : undefined,
        accessNote: selectedService.requiresAddress ? accessNote : undefined,
        notes: notes || undefined,
      });

      setConfirmedAppointment(result.appointment);
      setStep(4);
      onBookingSuccess(result.appointment);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No pudimos completar tu reserva. Intenta de nuevo.';
      setFormError(message);
      onNotify({
        type: 'error',
        title: 'No se pudo agendar',
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetNewBooking = () => {
    setConfirmedAppointment(null);
    setReschedulingAppointment(null);
    setSelectedTime('');
    setSelectedExtraIds([]);
    setNotes('');
    setAddress('');
    setAccessNote('');
    setFormError('');
    setStep(1);
    onClearPreselection();
  };

  const handleCopyFolio = async (folio: string) => {
    try {
      await navigator.clipboard.writeText(folio);
      onNotify({
        type: 'success',
        title: `Folio ${folio} copiado`,
        description: `Compártelo si escribes directamente a ${headBarber.handle}.`,
      });
    } catch {
      onNotify({
        type: 'info',
        title: `Tu folio es ${folio}`,
      });
    }
  };

  const receiptToShow =
    confirmedAppointment || (step !== 4 && !reschedulingAppointment ? activeClientAppointment : null);

  return (
    <section
      id="agenda-soberanos"
      className="py-14 sm:py-20 bg-roman-relief border-b border-[#D4AF37]/25 relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Cabecera + Ficha del Estudio */}
        <div className="mb-8 sm:mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-imperial text-[#09090B] text-xs font-extrabold uppercase tracking-[0.18em] mb-3 shadow-gold-sm">
              <Crown className="w-3.5 h-3.5" />
              <span>Agenda Inteligente BARBER STUDIO</span>
            </div>
            <h2 className="font-display text-3xl sm:text-5xl font-bold uppercase text-[#F5EFE0] tracking-[0.06em] leading-[1.02]">
              {studioProfile.businessName.toUpperCase()}
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA] mt-2 max-w-2xl">
              {hasTeamSelector ? (
                <>
                  Equipo activo dirigido por{' '}
                  <strong className="text-white">{headBarber.name}</strong> ({headBarber.handle}).
                  Elige a tu barbero favorito o agenda con el primero disponible.
                </>
              ) : (
                <>
                  Agenda directo en la silla de{' '}
                  <strong className="text-white">{headBarber.name}</strong> (
                  <span className="text-white font-semibold">{headBarber.handle}</span>). Bloqueo
                  consecutivo automático según duración de tu servicio y extras.
                </>
              )}
            </p>
          </div>

          {/* Ficha oficial del Estudio */}
          <div className="rounded-2xl bg-[#121216] border border-[#D4AF37]/35 gold-filigree-border p-4 sm:p-5 lg:max-w-md w-full space-y-3">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
              <div className="text-xs text-[#A1A1AA] leading-relaxed flex-1">
                <span className="font-bold text-[#F3E5AB] block">
                  {studioProfile.businessName} • {studioProfile.sede}
                </span>
                {studioProfile.address}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={buildGoogleMapsUrl(studioProfile.address)}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gold-imperial text-[#09090B] text-xs font-extrabold transition-colors shadow-gold-sm"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Abrir en Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#09090B] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-xs font-bold text-[#F3E5AB] transition-colors"
              >
                {copiedAddress ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedAddress ? '¡Copiada!' : 'Copiar dirección'}</span>
              </button>
            </div>

            <a
              href={buildProfileWhatsAppDirectUrl(studioProfile)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded-xl bg-[#09090B] border border-[#D4AF37]/25 hover:border-[#D4AF37] px-3.5 py-2.5 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <MessageCircle className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-white">
                    WhatsApp: {studioProfile.phoneDisplay}
                  </p>
                  <p className="text-[11px] font-semibold text-[#F3E5AB] truncate">
                    {STUDIO_CONFIG.whatsappOnlyNotice}
                  </p>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            </a>
          </div>
        </div>

        {/* Comprobante rápido de cita activa en el navegador */}
        {receiptToShow && step !== 4 && (
          <div className="mb-6 rounded-2xl bg-[#16161A] border border-white/30 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-monolith">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-white text-[#09090B] text-[10px] font-extrabold uppercase tracking-wider">
                  Tu Cita Activa
                </span>
                <span className="font-mono text-xs font-bold text-white">
                  {receiptToShow.folio}
                </span>
                <span className="text-xs text-[#A1A1AA] uppercase font-semibold">
                  • {receiptToShow.status}
                </span>
              </div>
              <p className="text-sm font-bold text-white">
                {receiptToShow.serviceName} ({formatCurrencyMXN(receiptToShow.price)})
              </p>
              <p className="text-xs text-[#E4E4E7]">
                {formatDateHuman(receiptToShow.date)} • {formatTime12h(receiptToShow.time)} (
                {receiptToShow.durationMinutes} min) • Barbero:{' '}
                <strong className="text-white">
                  {receiptToShow.barberName || headBarber.name}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={bookingService.buildWhatsAppBookingUrl(receiptToShow)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#E4E4E7] text-[#09090B] text-xs font-extrabold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => handleStartReschedule(receiptToShow)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#09090B] border border-white/25 hover:border-white text-white text-xs font-bold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reagendar</span>
              </button>

              {confirmCancelId === receiptToShow.id ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleCancelAppointment(receiptToShow)}
                    className="px-3 py-2 rounded-xl bg-white text-[#09090B] text-xs font-extrabold disabled:opacity-60"
                  >
                    {isSubmitting ? 'Cancelando...' : 'Confirmar cancelación'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCancelId(null)}
                    className="px-2.5 py-2 rounded-xl bg-[#09090B] border border-white/20 text-[#A1A1AA] text-xs"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmCancelId(receiptToShow.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#09090B] border border-white/15 hover:border-white/50 text-[#A1A1AA] hover:text-white text-xs font-semibold"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancelar</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Stepper del Wizard */}
        <div className="grid grid-cols-4 gap-2 mb-6">
          {[
            { num: 1, label: 'Arma tu Cita' },
            { num: 2, label: 'Fecha y Hora' },
            { num: 3, label: 'Tus Datos' },
            { num: 4, label: 'Comprobante' },
          ].map((item) => {
            const isCurrent = step === item.num;
            const isDone = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                disabled={
                  item.num === 4 ||
                  (item.num > step && step < 4) ||
                  (Boolean(reschedulingAppointment) && item.num !== 2)
                }
                onClick={() => {
                  if (item.num < step && step < 4 && !reschedulingAppointment) {
                    setStep(item.num as BookingStep);
                  }
                }}
                className={`rounded-xl px-2 sm:px-4 py-2.5 border text-left transition-all flex items-center gap-2 ${
                  isCurrent
                    ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37] shadow-gold-sm'
                    : isDone
                    ? 'bg-[#121216] border-[#D4AF37]/45 text-[#F3E5AB] cursor-pointer'
                    : 'bg-[#121216]/60 border-white/[0.08] text-zinc-500 cursor-default'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
                    isCurrent
                      ? 'bg-[#09090B] text-[#D4AF37]'
                      : isDone
                      ? 'bg-gold-imperial text-[#09090B]'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {isDone ? <Check className="w-3 h-3 stroke-[3]" /> : item.num}
                </span>
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider truncate">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Contenedor principal del Wizard */}
        <div className="rounded-3xl bg-[#121216] border border-[#D4AF37]/30 gold-filigree-border p-4 sm:p-8">
          {reschedulingAppointment && (
            <div className="mb-6 rounded-xl bg-[#09090B] border border-white/35 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-white">
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>
                  Reagendando cita <strong>{reschedulingAppointment.folio}</strong> (
                  {reschedulingAppointment.barberName || headBarber.name} •{' '}
                  {reschedulingAppointment.durationMinutes} min). Al confirmar se liberará tu turno
                  anterior.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReschedulingAppointment(null);
                  setStep(1);
                }}
                className="text-xs font-semibold text-[#A1A1AA] hover:text-white underline"
              >
                Salir de reagendo
              </button>
            </div>
          )}

          {preselectedStyle && step < 4 && !reschedulingAppointment && (
            <div className="mb-6 rounded-xl bg-[#09090B] border border-white/25 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-[#E4E4E7]">
                <Sparkles className="w-4 h-4 text-white shrink-0" />
                <span>
                  Estilo preseleccionado:{' '}
                  <strong className="text-white">{preselectedStyle}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={onClearPreselection}
                className="text-xs font-semibold text-[#A1A1AA] hover:text-white underline"
              >
                Quitar estilo
              </button>
            </div>
          )}

          {/* PASO 1: ARMA TU CITA */}
          {step === 1 && (
            <div className="space-y-7">
              <div>
                <h3 className="font-heading text-2xl text-white uppercase tracking-wider">
                  1. Elige tu servicio base
                </h3>
                <p className="text-xs sm:text-sm text-[#A1A1AA]">
                  Cada servicio incluye su duración real para bloquear bloques consecutivos sin
                  empalmes.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {shopServices.map((service) => {
                  const active = service.id === selectedServiceId;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => {
                        setSelectedServiceId(service.id);
                        if (service.excludedExtraIds?.length) {
                          setSelectedExtraIds((prev) =>
                            prev.filter((id) => !service.excludedExtraIds?.includes(id))
                          );
                        }
                        setSelectedTime('');
                      }}
                      className={`text-left rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between gap-4 ${
                        active
                          ? 'bg-[#09090B] border-[#D4AF37] shadow-gold-sm'
                          : 'bg-[#09090B]/70 border-white/[0.12] hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            {service.badge && (
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                                  active
                                    ? 'bg-gold-imperial text-[#09090B]'
                                    : 'bg-zinc-800 text-[#F3E5AB]'
                                }`}
                              >
                                {service.badge}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA]">
                              <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                              {service.durationMinutes} min
                            </span>
                          </div>

                          <span className="font-heading text-2xl sm:text-3xl text-[#F3E5AB] leading-none shrink-0">
                            {formatCurrencyMXN(service.price)}
                          </span>
                        </div>

                        <h4 className="font-heading text-lg sm:text-xl uppercase text-white mt-3 leading-snug">
                          {service.name}
                        </h4>
                        <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1.5 leading-relaxed">
                          {service.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/[0.1]">
                        {service.includes.map((inc) => (
                          <span
                            key={inc}
                            className="text-[11px] px-2 py-0.5 rounded bg-[#16161A] text-[#E4E4E7] border border-white/[0.1]"
                          >
                            • {inc}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Calculadora rápida de extras */}
              <div className="rounded-2xl bg-[#09090B] border border-white/[0.14] p-4 sm:p-5 space-y-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-white flex items-center gap-1.5">
                    <Plus className="w-4 h-4" />
                    <span>Calculadora Rápida: Agrega Extras a tu Sesión</span>
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Suma rituales o diseño y calcula tiempo y total antes de elegir horario.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {SERVICE_EXTRAS.map((extra) => {
                    const alreadyIncluded = selectedService.excludedExtraIds?.includes(extra.id);
                    const checked = !alreadyIncluded && selectedExtraIds.includes(extra.id);
                    return (
                      <button
                        key={extra.id}
                        type="button"
                        disabled={alreadyIncluded}
                        onClick={() => toggleExtra(extra.id)}
                        className={`text-left rounded-xl p-3.5 border transition-all flex flex-col justify-between gap-2 ${
                          alreadyIncluded
                            ? 'bg-[#16161A]/40 border-white/[0.06] text-zinc-600 cursor-not-allowed'
                            : checked
                            ? 'bg-white text-[#09090B] border-white shadow-marble'
                            : 'bg-[#16161A] text-[#E4E4E7] border-white/[0.12] hover:border-white/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-extrabold leading-snug">{extra.name}</span>
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                              alreadyIncluded
                                ? 'border-zinc-700'
                                : checked
                                ? 'bg-[#09090B] border-[#09090B] text-white'
                                : 'border-white/30'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                        </div>

                        <p
                          className={`text-[11px] leading-relaxed ${
                            alreadyIncluded
                              ? 'text-zinc-600'
                              : checked
                              ? 'text-[#09090B]/75'
                              : 'text-[#A1A1AA]'
                          }`}
                        >
                          {alreadyIncluded ? 'Ya incluido en este combo' : extra.description}
                        </p>

                        <div className="flex items-center justify-between text-xs font-bold pt-1">
                          <span>+{extra.durationMinutes} min</span>
                          <span>+{formatCurrencyMXN(extra.price)}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-white/[0.1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                    <span className="text-[#A1A1AA]">
                      Tiempo total estimado:{' '}
                      <strong className="text-white">{totalEstimatedMinutes} min</strong>
                    </span>
                    <span className="text-[#A1A1AA]">
                      Total aproximado:{' '}
                      <strong className="text-white text-base">
                        {formatCurrencyMXN(totalEstimatedPrice)}
                      </strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="gold-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm transition-all shadow-gold"
                  >
                    <span className="relative z-10">Elegir Fecha y Horario</span>
                    <ChevronRight className="w-4 h-4 relative z-10" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PASO 2: BARBERO (SI ES EQUIPO) + FECHA Y HORARIO DINÁMICO */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading text-2xl text-white uppercase tracking-wider">
                    2. {hasTeamSelector ? 'Elige Barbero, Día y Horario' : 'Selecciona Día y Horario'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A1A1AA]">
                    Sesión: <strong className="text-white">{selectedService.shortName}</strong>
                    {activeExtras.length > 0 && !reschedulingAppointment
                      ? ` + ${activeExtras.length} extra(s)`
                      : ''}{' '}
                    •{' '}
                    <strong className="text-white">
                      {totalEstimatedMinutes} min ({formatCurrencyMXN(totalEstimatedPrice)})
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="booking-date-picker" className="text-xs text-[#A1A1AA]">
                    Ir a fecha:
                  </label>
                  <input
                    id="booking-date-picker"
                    type="date"
                    min={todayISO}
                    max={availableDates[availableDates.length - 1]}
                    value={selectedDate}
                    onChange={(e) => handleDateInputChange(e.target.value)}
                    className="rounded-lg bg-[#09090B] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-white"
                  />
                </div>
              </div>

              {/* Selector táctil de Barbero cuando mode === 'barbershop' y hay > 1 barbero activo */}
              {hasTeamSelector && !reschedulingAppointment && (
                <div className="rounded-2xl bg-[#09090B] border border-white/[0.14] p-4 space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    <span>¿Con quién deseas agendar?</span>
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBarberId('ANY');
                        setSelectedTime('');
                      }}
                      className={`text-left rounded-xl p-3 border transition-all ${
                        selectedBarberId === 'ANY'
                          ? 'bg-white text-[#09090B] border-white shadow-marble'
                          : 'bg-[#16161A] text-[#E4E4E7] border-white/[0.12] hover:border-white/50'
                      }`}
                    >
                      <p className="text-xs font-extrabold uppercase tracking-wide">
                        Cualquier disponible
                      </p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          selectedBarberId === 'ANY' ? 'text-[#09090B]/75' : 'text-[#A1A1AA]'
                        }`}
                      >
                        Más horarios libres al instante
                      </p>
                    </button>

                    {activeBarbers.map((barber) => {
                      const active = selectedBarberId === barber.id;
                      const isMaster = barber.role === 'Jefe / Master Barber';
                      return (
                        <button
                          key={barber.id}
                          type="button"
                          onClick={() => {
                            setSelectedBarberId(barber.id);
                            setSelectedTime('');
                          }}
                          className={`text-left rounded-xl p-3 border transition-all ${
                            active
                              ? 'bg-white text-[#09090B] border-white shadow-marble'
                              : 'bg-[#16161A] text-[#E4E4E7] border-white/[0.12] hover:border-white/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs font-extrabold truncate">{barber.name}</p>
                            {isMaster && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                                  active
                                    ? 'bg-[#09090B] text-white'
                                    : 'bg-white/15 text-white'
                                }`}
                              >
                                Jefe
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[11px] mt-0.5 truncate ${
                              active ? 'text-[#09090B]/75' : 'text-[#A1A1AA]'
                            }`}
                          >
                            {barber.specialty}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tira de días */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA] mb-2.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-white" />
                  <span>Próximos días disponibles (Domingos cerrado)</span>
                </p>

                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                  {availableDates.map((iso) => {
                    const chip = formatDateChip(iso);
                    const closed = isWeekdayClosed(iso, STUDIO_CONFIG.schedule.closedWeekdays);
                    const active = iso === selectedDate;
                    return (
                      <button
                        key={iso}
                        type="button"
                        disabled={closed}
                        onClick={() => {
                          setSelectedDate(iso);
                          setSelectedTime('');
                        }}
                        className={`shrink-0 w-16 rounded-xl py-2.5 px-2 border text-center transition-all ${
                          closed
                            ? 'bg-[#09090B]/40 border-white/[0.06] text-zinc-600 cursor-not-allowed'
                            : active
                            ? 'bg-white border-white text-[#09090B] shadow-marble'
                            : 'bg-[#09090B] border-white/[0.12] text-[#E4E4E7] hover:border-white/60'
                        }`}
                      >
                        <span className="block text-[10px] font-bold uppercase">
                          {chip.isToday ? 'Hoy' : chip.weekday}
                        </span>
                        <span className="block font-heading text-2xl leading-none my-0.5">
                          {chip.dayNumber}
                        </span>
                        <span className="block text-[10px] uppercase opacity-80">
                          {closed ? 'Cerr.' : chip.month}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cuadrícula de horarios */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
                    Horarios para {formatDateHuman(selectedDate)}
                    {hasTeamSelector ? ` • ${selectedBarberDisplay}` : ''}
                  </p>
                  <div className="flex items-center gap-3 text-[11px] text-[#A1A1AA]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-white" /> Disponible
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-zinc-700" /> Ocupado / Bloqueado
                    </span>
                  </div>
                </div>

                {isWeekdayClosed(selectedDate, STUDIO_CONFIG.schedule.closedWeekdays) ? (
                  <div className="rounded-2xl bg-[#09090B] border border-white/[0.12] p-6 text-center text-sm text-[#A1A1AA]">
                    Los domingos {studioProfile.businessName} permanece cerrado. Selecciona otro día
                    de lunes a sábado.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                    {slots.map((slot) => {
                      const isSelected = selectedTime === slot.time;
                      const label = formatTime12h(slot.time);
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedTime(slot.time)}
                          className={`rounded-xl px-3 py-3 border text-left transition-all ${
                            !slot.available
                              ? 'bg-[#09090B]/50 border-white/[0.06] text-zinc-600 cursor-not-allowed'
                              : isSelected
                              ? 'bg-white border-white text-[#09090B] shadow-marble'
                              : 'bg-[#09090B] border-white/[0.12] text-white hover:border-white/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-sm">{label}</span>
                            {!slot.available && <Lock className="w-3.5 h-3.5 opacity-60" />}
                          </div>
                          <span
                            className={`block text-[10px] font-semibold uppercase mt-0.5 truncate ${
                              isSelected
                                ? 'text-[#09090B]/75'
                                : slot.available
                                ? 'text-[#E4E4E7]'
                                : 'text-zinc-600'
                            }`}
                          >
                            {slot.available
                              ? `Libre (${totalEstimatedMinutes}m)`
                              : slot.reason === 'ocupado'
                              ? 'Ocupado'
                              : slot.reason === 'bloqueado'
                              ? 'Bloqueado'
                              : slot.reason === 'sin_tiempo'
                              ? 'Cierre'
                              : 'No disp.'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-2">
                {!reschedulingAppointment ? (
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-[#09090B] border border-white/[0.14] hover:border-white text-[#E4E4E7] text-sm font-semibold"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Cambiar Servicio</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setReschedulingAppointment(null);
                      setStep(1);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-[#09090B] border border-white/[0.14] hover:border-white text-[#E4E4E7] text-sm font-semibold"
                  >
                    Cancelar reagendo
                  </button>
                )}

                {reschedulingAppointment ? (
                  <button
                    type="button"
                    disabled={!selectedTime || isSubmitting}
                    onClick={handleConfirmReschedule}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#E4E4E7] disabled:bg-zinc-800 disabled:text-zinc-500 text-[#09090B] font-extrabold text-sm transition-all shadow-marble"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Actualizando turno...</span>
                      </>
                    ) : (
                      <>
                        <CalendarClock className="w-4 h-4" />
                        <span>Confirmar Nuevo Horario</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!selectedTime}
                    onClick={() => setStep(3)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#E4E4E7] disabled:bg-zinc-800 disabled:text-zinc-500 text-[#09090B] font-extrabold text-sm transition-all"
                  >
                    <span>Continuar a tus datos</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* PASO 3: DATOS DEL CLIENTE */}
          {step === 3 && (
            <form onSubmit={handleConfirmBooking} className="space-y-6" noValidate>
              <div>
                <h3 className="font-heading text-2xl text-white uppercase tracking-wider">
                  3. Tus datos para apartar la silla
                </h3>
                <p className="text-xs sm:text-sm text-[#A1A1AA]">
                  {selectedService.shortName}
                  {activeExtras.length > 0 ? ` + ${activeExtras.length} extra(s)` : ''} •{' '}
                  {formatDateHuman(selectedDate)} a las{' '}
                  <strong className="text-white">{formatTime12h(selectedTime)}</strong> (
                  {totalEstimatedMinutes} min) • Barbero:{' '}
                  <strong className="text-white">{selectedBarberDisplay}</strong>
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl bg-white/10 border border-white/40 px-4 py-3 flex items-start gap-2.5 text-sm text-white"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="client-name"
                    className="block text-xs font-bold uppercase tracking-wider text-[#E4E4E7] mb-1.5"
                  >
                    Nombre Completo *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="client-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Ej. Carlos Mendoza"
                      className="w-full rounded-xl bg-[#09090B] border border-white/[0.14] focus:border-white pl-10 pr-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="client-whatsapp"
                    className="block text-xs font-bold uppercase tracking-wider text-[#E4E4E7] mb-1.5"
                  >
                    Tu WhatsApp (10 dígitos) *
                  </label>
                  <div className="relative">
                    <MessageCircle className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="client-whatsapp"
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={cleanPhoneDigits}
                      onChange={(e) =>
                        setClientWhatsapp(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder="9711234567"
                      className={`w-full rounded-xl bg-[#09090B] border pl-10 pr-20 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none ${
                        cleanPhoneDigits.length > 0 && !isPhoneValid
                          ? 'border-white/50 focus:border-white'
                          : 'border-white/[0.14] focus:border-white'
                      }`}
                    />
                    <span
                      className={`absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold ${
                        isPhoneValid ? 'text-white' : 'text-zinc-500'
                      }`}
                    >
                      {cleanPhoneDigits.length}/10
                    </span>
                  </div>
                  {cleanPhoneDigits.length > 0 && (
                    <p className="text-[11px] text-[#A1A1AA] mt-1">
                      Formato: {formatPhone10(cleanPhoneDigits)}
                    </p>
                  )}
                </div>
              </div>

              {selectedService.requiresAddress && (
                <div className="rounded-2xl bg-[#09090B] border border-white/25 p-4 space-y-4">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-white">
                    Datos Obligatorios — Servicio a Domicilio ({studioProfile.sede})
                  </p>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="client-address"
                        className="block text-xs font-bold uppercase tracking-wider text-[#E4E4E7] mb-1.5"
                      >
                        Colonia / Calle y Referencia *
                      </label>
                      <input
                        id="client-address"
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Ej. Barrio Laborio, calle Hidalgo #24"
                        className="w-full rounded-xl bg-[#16161A] border border-white/25 focus:border-white px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="client-access-note"
                        className="block text-xs font-bold uppercase tracking-wider text-[#E4E4E7] mb-1.5"
                      >
                        Nota de acceso *
                      </label>
                      <input
                        id="client-access-note"
                        type="text"
                        required
                        value={accessNote}
                        onChange={(e) => setAccessNote(e.target.value)}
                        placeholder="Ej. Portón negro, casa de dos pisos, tocar timbre"
                        className="w-full rounded-xl bg-[#16161A] border border-white/25 focus:border-white px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="client-notes"
                  className="block text-xs font-bold uppercase tracking-wider text-[#E4E4E7] mb-1.5"
                >
                  Especificaciones en silla / Notas para {selectedBarberDisplay} (Opcional)
                </label>
                <textarea
                  id="client-notes"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ej. Dejar largo arriba, cerquillo natural, piel sensible..."
                  className="w-full rounded-xl bg-[#09090B] border border-white/[0.14] focus:border-white px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none resize-y"
                />
              </div>

              <div className="rounded-2xl bg-[#09090B] border border-white/[0.12] p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-xs text-[#A1A1AA]">
                    Resumen de tu cita ({totalEstimatedMinutes} min • {selectedBarberDisplay})
                  </p>
                  <p className="text-sm font-bold text-white">
                    {selectedService.name}
                    {activeExtras.length > 0
                      ? ` + ${activeExtras.map((e) => e.name).join(', ')}`
                      : ''}
                  </p>
                  <p className="text-xs text-[#E4E4E7]">
                    {formatDateHuman(selectedDate)} • {formatTime12h(selectedTime)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#A1A1AA]">Total estimado</p>
                  <p className="font-heading text-3xl text-white leading-none">
                    {formatCurrencyMXN(totalEstimatedPrice)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-[#09090B] border border-white/[0.14] hover:border-white text-[#E4E4E7] text-sm font-semibold"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Cambiar Hora</span>
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="gold-shimmer inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gold-imperial disabled:opacity-60 text-[#09090B] font-extrabold text-sm transition-all shadow-gold"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin relative z-10" />
                      <span className="relative z-10">Validando y apartando...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 relative z-10" />
                      <span className="relative z-10">Confirmar Reserva + Sumar Sello VIP</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* PASO 4: COMPROBANTE DIGITAL */}
          {step === 4 && confirmedAppointment && (
            <div className="space-y-6">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <div className="w-14 h-14 rounded-2xl bg-white text-[#09090B] flex items-center justify-center mx-auto shadow-marble">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#E4E4E7]">
                  Cita Registrada • +1 Sello VIP en tu Navegador
                </p>
                <h3 className="font-display text-3xl sm:text-5xl font-bold uppercase text-white tracking-wide">
                  COMPROBANTE DIGITAL
                </h3>
                <p className="text-sm text-[#A1A1AA]">
                  Tu horario quedó bloqueado automáticamente. Envía tu comprobante por WhatsApp a{' '}
                  <strong className="text-white">{headBarber.handle}</strong> o gestiona tu turno
                  aquí mismo.
                </p>
              </div>

              <div className="max-w-xl mx-auto rounded-2xl bg-[#09090B] border border-white/30 overflow-hidden shadow-monolith">
                <div className="px-5 py-4 bg-white/[0.06] border-b border-white/[0.12] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#A1A1AA]">
                      Folio de Cita
                    </p>
                    <p className="font-heading text-3xl text-white tracking-wider leading-none">
                      {confirmedAppointment.folio}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyFolio(confirmedAppointment.folio)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#16161A] border border-white/20 hover:border-white text-xs font-semibold text-white"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar folio</span>
                  </button>
                </div>

                <div className="p-5 space-y-3 text-sm">
                  <div className="flex justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                    <span className="text-[#A1A1AA]">Estudio</span>
                    <span className="text-white font-semibold text-right">
                      {studioProfile.businessName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                    <span className="text-[#A1A1AA]">Barbero asignado</span>
                    <span className="text-white font-semibold text-right">
                      {confirmedAppointment.barberName || headBarber.name}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                    <span className="text-[#A1A1AA]">Cliente</span>
                    <span className="text-white font-semibold text-right">
                      {confirmedAppointment.clientName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                    <span className="text-[#A1A1AA]">Servicio base</span>
                    <span className="text-white font-semibold text-right">
                      {confirmedAppointment.serviceName}
                    </span>
                  </div>
                  {confirmedAppointment.extras.length > 0 && (
                    <div className="flex justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                      <span className="text-[#A1A1AA]">Extras</span>
                      <span className="text-[#E4E4E7] text-right">
                        {confirmedAppointment.extras.map((e) => e.name).join(', ')}
                      </span>
                    </div>
                  )}
                  {confirmedAppointment.styleRequested && (
                    <div className="flex justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                      <span className="text-[#A1A1AA]">Estilo elegido</span>
                      <span className="text-[#E4E4E7] font-semibold text-right">
                        {confirmedAppointment.styleRequested}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                    <span className="text-[#A1A1AA]">Fecha y Hora</span>
                    <span className="text-white font-bold text-right">
                      {formatDateHuman(confirmedAppointment.date)} •{' '}
                      {formatTime12h(confirmedAppointment.time)} (
                      {confirmedAppointment.durationMinutes} min)
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                    <span className="text-[#A1A1AA]">Modalidad</span>
                    <span className="text-white font-semibold text-right">
                      {confirmedAppointment.modality === 'domicilio'
                        ? 'Servicio a Domicilio'
                        : `En estudio (${studioProfile.sede})`}
                    </span>
                  </div>
                  {confirmedAppointment.address && (
                    <div className="flex justify-between gap-4 border-b border-white/[0.08] pb-2.5">
                      <span className="text-[#A1A1AA]">Dirección / Acceso</span>
                      <span className="text-[#E4E4E7] text-right">
                        {confirmedAppointment.address}
                        {confirmedAppointment.accessNote
                          ? ` (${confirmedAppointment.accessNote})`
                          : ''}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 pt-1">
                    <span className="text-[#A1A1AA]">Total estimado</span>
                    <span className="font-heading text-2xl text-white">
                      {formatCurrencyMXN(confirmedAppointment.price)}
                    </span>
                  </div>
                </div>

                <div className="px-5 py-3 bg-[#16161A] border-t border-white/[0.12] text-center text-xs text-[#E4E4E7] font-semibold">
                  WhatsApp Oficial: {studioProfile.phoneDisplay} — {STUDIO_CONFIG.whatsappOnlyNotice}
                </div>
              </div>

              <div className="max-w-xl mx-auto flex flex-col gap-3">
                <a
                  href={bookingService.buildWhatsAppBookingUrl(confirmedAppointment)}
                  target="_blank"
                  rel="noreferrer"
                  className="gold-shimmer w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm sm:text-base transition-all shadow-gold"
                >
                  <MessageCircle className="w-5 h-5 relative z-10" />
                  <span className="relative z-10">
                    Confirmar por WhatsApp con {headBarber.handle}
                  </span>
                  <ExternalLink className="w-4 h-4 relative z-10" />
                </a>

                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleStartReschedule(confirmedAppointment)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#09090B] border border-white/25 hover:border-white text-white text-sm font-bold"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Reagendar turno</span>
                  </button>

                  {confirmCancelId === confirmedAppointment.id ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => void handleCancelAppointment(confirmedAppointment)}
                        className="flex-1 px-3 py-3 rounded-xl bg-white text-[#09090B] text-xs font-extrabold disabled:opacity-60"
                      >
                        {isSubmitting ? 'Cancelando...' : 'Confirmar cancelación'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(null)}
                        className="px-3 py-3 rounded-xl bg-[#09090B] border border-white/20 text-[#A1A1AA] text-xs"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmCancelId(confirmedAppointment.id)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#09090B] border border-white/[0.14] hover:border-white/50 text-[#A1A1AA] hover:text-white text-sm font-semibold"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Cancelar y liberar horario</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleResetNewBooking}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#09090B] border border-white/[0.14] hover:border-white text-[#E4E4E7] text-sm font-semibold"
                  >
                    <Scissors className="w-4 h-4" />
                    <span>Agendar otra cita</span>
                  </button>
                  <a
                    href={buildInstagramUrl(headBarber.handle)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#09090B] border border-white/[0.14] hover:border-white text-[#E4E4E7] text-sm font-semibold"
                  >
                    <Instagram className="w-4 h-4 text-white" />
                    <span>Seguir a {headBarber.handle}</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
