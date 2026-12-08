import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Palette,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Scissors,
  Search,
  Shield,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { GALLERY_LIMITS, STUDIO_CONFIG, countBarbershopPhotos } from '../config/services';
import {
  bookingService,
  buildBarbershopShareUrl,
  getActiveBarbers,
  getHeadBarber,
} from '../services/bookingService';
import type {
  Appointment,
  AppointmentStatus,
  BarberMember,
  BarbershopProfile,
  BlockedSlot,
  SaasSession,
  ToastMessage,
} from '../types';
import {
  addDaysISO,
  formatCurrencyMXN,
  formatPhone10,
  formatTime12h,
  getLocalTodayISO,
} from '../utils/dateUtils';
import { QrCodeSvg } from './QrCodeSvg';
import { ShareLinkCard } from './ShareLinkCard';
import { StudioSetupForm } from './StudioSetupForm';
import { ThemeCustomizerTab } from './ThemeCustomizerTab';

interface BarberAdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  studioProfile: BarbershopProfile;
  onProfileUpdated: (profile: BarbershopProfile) => void;
  appointments: Appointment[];
  blockedSlots: BlockedSlot[];
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
  variant?: 'modal' | 'page';
  activeSession?: SaasSession | null;
  onLogout?: () => void;
  onNavigatePublic?: (slug: string) => void;
  initialUnlocked?: boolean;
  showWelcomeBanner?: boolean;
  onDismissWelcomeBanner?: () => void;
}

type AdminTab = 'agenda' | 'studio' | 'theme' | 'share';
type DateScope = 'hoy' | 'semana' | 'todas' | 'fecha';
type StatusFilter = 'todas' | AppointmentStatus;

const STATUS_BADGE_MAP: Record<AppointmentStatus, string> = {
  pendiente: 'bg-[#18181D] text-[#F3E5AB] border-[#D4AF37]/45',
  confirmada: 'bg-gold-imperial text-[#09090B] border-[#D4AF37]',
  completada: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  cancelada: 'bg-[#09090B] text-zinc-500 border-zinc-800 line-through',
};

export const BarberAdminPanel: React.FC<BarberAdminPanelProps> = ({
  isOpen,
  onClose,
  studioProfile,
  onProfileUpdated,
  appointments,
  blockedSlots,
  onNotify,
  variant = 'modal',
  activeSession = null,
  onLogout,
  onNavigatePublic,
  initialUnlocked = false,
  showWelcomeBanner = false,
  onDismissWelcomeBanner,
}) => {
  const sessionMatchesShop = Boolean(
    activeSession && activeSession.barbershopSlug === studioProfile.slug
  );
  const [unlocked, setUnlocked] = useState(Boolean(initialUnlocked || sessionMatchesShop));
  const [pinAuthRole, setPinAuthRole] = useState<'owner' | 'barber'>('owner');
  const [pinAuthBarber, setPinAuthBarber] = useState<BarberMember | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>(showWelcomeBanner ? 'studio' : 'agenda');
  const [copiedLink, setCopiedLink] = useState(false);
  const adminBodyRef = useRef<HTMLDivElement>(null);

  const effectiveRole: 'owner' | 'barber' = sessionMatchesShop
    ? activeSession!.role
    : pinAuthRole;
  const isOwner = effectiveRole === 'owner';
  const scopedBarberId =
    effectiveRole === 'barber'
      ? sessionMatchesShop
        ? activeSession!.barberId
        : pinAuthBarber?.id || null
      : null;
  const currentActorName = sessionMatchesShop
    ? activeSession!.barberName
    : pinAuthBarber?.name || getHeadBarber(studioProfile).name;

  useEffect(() => {
    if (initialUnlocked || sessionMatchesShop) {
      setUnlocked(true);
    }
  }, [initialUnlocked, sessionMatchesShop]);

  useEffect(() => {
    if (showWelcomeBanner && isOwner) {
      setActiveTab('studio');
    }
  }, [showWelcomeBanner, isOwner]);

  useEffect(() => {
    if (!isOwner && (activeTab === 'studio' || activeTab === 'theme')) {
      setActiveTab('agenda');
    }
  }, [isOwner, activeTab]);

  useEffect(() => {
    if (isOpen && adminBodyRef.current) {
      adminBodyRef.current.scrollTo({
        top: 0,
        left: 0,
        behavior: 'instant' as ScrollBehavior,
      });
    }
  }, [isOpen, activeTab, unlocked]);

  const todayISO = getLocalTodayISO();
  const weekEndISO = addDaysISO(todayISO, 6);

  const [dateScope, setDateScope] = useState<DateScope>('semana');
  const [filterDate, setFilterDate] = useState<string>(todayISO);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todas');
  const [barberFilter, setBarberFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [blockDate, setBlockDate] = useState(todayISO);
  const [blockTime, setBlockTime] = useState<string>('ALL_DAY');
  const [blockBarberId, setBlockBarberId] = useState<string>(scopedBarberId || 'ALL');
  const [blockReason, setBlockReason] = useState('');
  const [isBlocking, setIsBlocking] = useState<boolean>(false);
  const [removingBlockId, setRemovingBlockId] = useState<string | null>(null);
  const [busyApptId, setBusyApptId] = useState<string | null>(null);
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [reschedDate, setReschedDate] = useState<string>(todayISO);
  const [reschedTime, setReschedTime] = useState<string>('10:00');

  useEffect(() => {
    if (scopedBarberId) {
      setBlockBarberId(scopedBarberId);
    }
  }, [scopedBarberId]);

  const headBarber = getHeadBarber(studioProfile);
  const activeBarbers = getActiveBarbers(studioProfile);

  const scopedAppointments = useMemo(() => {
    if (!scopedBarberId) return appointments;
    return appointments.filter((a) => a.barberId === scopedBarberId);
  }, [appointments, scopedBarberId]);

  const metrics = useMemo(() => {
    const active = scopedAppointments.filter((a) => a.status !== 'cancelada');
    const todayActive = active.filter((a) => a.date === todayISO);
    const confirmedCount = scopedAppointments.filter((a) => a.status === 'confirmada').length;
    const todayEstimatedRevenue = todayActive.reduce((sum, appt) => sum + appt.price, 0);

    const countsByService: Record<string, number> = {};
    for (const appt of active) {
      countsByService[appt.serviceName] = (countsByService[appt.serviceName] || 0) + 1;
    }

    let topService = 'Sin datos aún';
    let topCount = 0;
    for (const [name, count] of Object.entries(countsByService)) {
      if (count > topCount) {
        topCount = count;
        topService = name;
      }
    }

    return {
      todayCount: todayActive.length,
      confirmedCount,
      todayEstimatedRevenue,
      topService,
    };
  }, [scopedAppointments, todayISO]);

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedAppointments.filter((appt) => {
      if (dateScope === 'hoy' && appt.date !== todayISO) return false;
      if (dateScope === 'semana' && (appt.date < todayISO || appt.date > weekEndISO)) return false;
      if (dateScope === 'fecha' && appt.date !== filterDate) return false;
      if (statusFilter !== 'todas' && appt.status !== statusFilter) return false;
      if (isOwner && barberFilter !== 'ALL' && appt.barberId !== barberFilter) return false;
      if (q) {
        const matchesName = appt.clientName.toLowerCase().includes(q);
        const matchesFolio = appt.folio.toLowerCase().includes(q);
        const matchesPhone = appt.clientWhatsapp.includes(q);
        const matchesBarber = (appt.barberName || '').toLowerCase().includes(q);
        if (!matchesName && !matchesFolio && !matchesPhone && !matchesBarber) return false;
      }
      return true;
    });
  }, [
    scopedAppointments,
    dateScope,
    filterDate,
    statusFilter,
    isOwner,
    barberFilter,
    searchQuery,
    todayISO,
    weekEndISO,
  ]);

  if (!isOpen) return null;

  const expectedPin = studioProfile.adminPin || STUDIO_CONFIG.barberAdminPin;
  const shareUrl = buildBarbershopShareUrl(studioProfile.slug);

  const handleCopyShopLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      onNotify({
        type: 'success',
        title: 'Link único copiado',
        description: shareUrl,
      });
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      onNotify({ type: 'info', title: shareUrl });
    }
  };

  const handleDownloadQrSvg = () => {
    const svg = document.getElementById('barberstudio-qr-svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-${studioProfile.slug}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify({
      type: 'success',
      title: `QR descargado (qr-${studioProfile.slug}.svg)`,
    });
  };

  const handlePrintQrPoster = () => {
    const svg = document.getElementById('barberstudio-qr-svg');
    if (!svg) return;
    const win = window.open('', '_blank', 'width=520,height=680');
    if (!win) {
      window.print();
      return;
    }
    const svgMarkup = new XMLSerializer().serializeToString(svg);
    win.document.write(`<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>QR Oficial — ${studioProfile.businessName}</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #fff; color: #09090B; text-align: center; padding: 36px; }
      .card { border: 3px solid #D4AF37; border-radius: 20px; padding: 32px; max-width: 380px; margin: 0 auto; }
      h1 { font-size: 26px; margin: 0 0 6px; letter-spacing: 2px; text-transform: uppercase; }
      p { color: #52525B; font-size: 13px; margin: 6px 0; }
      .qr { margin: 24px auto; display: flex; justify-content: center; }
      .url { font-family: monospace; font-size: 12px; background: #F4F4F5; padding: 8px 12px; border-radius: 8px; word-break: break-all; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${studioProfile.businessName}</h1>
      <p>Escanea para agendar tu cita sin filas</p>
      <div class="qr">${svgMarkup}</div>
      <p class="url">${shareUrl}</p>
      <p><strong>${studioProfile.sede}</strong> • WhatsApp: ${studioProfile.phoneDisplay}</p>
    </div>
    <script>window.onload = () => { window.print(); };</script>
  </body>
</html>`);
    win.document.close();
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const enteredPin = pinInput.trim();
    if (enteredPin === expectedPin) {
      setPinAuthRole('owner');
      setPinAuthBarber(headBarber);
      setUnlocked(true);
      setPinError('');
      setPinInput('');
      onNotify({
        type: 'success',
        title: `Bienvenido, ${headBarber.name}`,
        description: `Panel de control de ${studioProfile.businessName} activo.`,
      });
      return;
    }

    const matchedMember = studioProfile.barbers.find(
      (b) => b.active && b.pin && b.pin === enteredPin
    );
    if (matchedMember) {
      const role =
        matchedMember.accessRole === 'owner' ||
        matchedMember.role === 'Jefe / Master Barber'
          ? 'owner'
          : 'barber';
      setPinAuthRole(role);
      setPinAuthBarber(matchedMember);
      setUnlocked(true);
      setPinError('');
      setPinInput('');
      onNotify({
        type: 'success',
        title: `Bienvenido, ${matchedMember.name}`,
        description:
          role === 'owner'
            ? `Acceso de dueño en ${studioProfile.businessName}.`
            : 'Viendo únicamente tus citas asignadas.',
      });
      return;
    }

    setPinError('PIN incorrecto para esta barbería.');
  };

  const handleConfirmAdminReschedule = async (apptId: string) => {
    if (busyApptId) return;
    setBusyApptId(apptId);
    try {
      const { appointment: updated, syncedToCloud } = await bookingService.rescheduleAppointment(
        apptId,
        reschedDate,
        reschedTime
      );
      setReschedulingId(null);
      onNotify({
        type: 'success',
        title: syncedToCloud
          ? `✓ Cita ${updated.folio} reprogramada en la nube`
          : `Cita ${updated.folio} reprogramada`,
        description: `Nuevo turno: ${updated.date} a las ${formatTime12h(updated.time)}`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'No se pudo reprogramar',
        description: err instanceof Error ? err.message : 'Elige otro horario disponible.',
      });
    } finally {
      setBusyApptId(null);
    }
  };

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    if (busyApptId) return;
    setBusyApptId(id);
    try {
      const { syncedToCloud } = await bookingService.updateAppointmentStatus(id, status);
      onNotify({
        type: 'success',
        title: syncedToCloud ? `✓ Cita actualizada en la nube (${status})` : `Cita actualizada a ${status}`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Error actualizando cita',
        description: err instanceof Error ? err.message : 'Intenta de nuevo.',
      });
    } finally {
      setBusyApptId(null);
    }
  };

  const handleDeleteAppointment = async (id: string, folio: string) => {
    if (busyApptId) return;
    setBusyApptId(id);
    try {
      await bookingService.deleteAppointment(id);
      onNotify({
        type: 'info',
        title: `Cita ${folio} eliminada`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'No se pudo eliminar',
        description: err instanceof Error ? err.message : 'Intenta de nuevo.',
      });
    } finally {
      setBusyApptId(null);
    }
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBlocking) return;
    setIsBlocking(true);
    try {
      const { syncedToCloud } = await bookingService.addBlockedSlot(
        studioProfile.slug,
        blockDate,
        blockTime,
        blockReason || 'Salida / Bloqueo manual',
        blockBarberId
      );
      setBlockReason('');
      onNotify({
        type: 'success',
        title: syncedToCloud ? '✓ Bloqueo guardado en la nube' : 'Bloqueo guardado',
        description:
          blockTime === 'ALL_DAY'
            ? `Se bloqueó todo el día ${blockDate}.`
            : `Se bloqueó el bloque ${formatTime12h(blockTime)} del ${blockDate}.`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'No se pudo bloquear',
        description: err instanceof Error ? err.message : 'Intenta de nuevo.',
      });
    } finally {
      setIsBlocking(false);
    }
  };

  const handleRemoveBlock = async (id: string) => {
    if (removingBlockId) return;
    setRemovingBlockId(id);
    try {
      await bookingService.removeBlockedSlot(id);
      onNotify({
        type: 'info',
        title: 'Bloqueo eliminado',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Error eliminando bloqueo',
        description: err instanceof Error ? err.message : 'Intenta de nuevo.',
      });
    } finally {
      setRemovingBlockId(null);
    }
  };

  return (
    <div
      className={
        variant === 'page'
          ? 'min-h-[84vh] bg-[#09090B] py-6 sm:py-10 px-3 sm:px-6'
          : 'fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5'
      }
      role={variant === 'page' ? undefined : 'dialog'}
      aria-modal={variant === 'page' ? undefined : true}
      aria-label="Panel de Control del Barbero"
    >
      <div
        className={
          variant === 'page'
            ? 'w-full max-w-6xl mx-auto rounded-2xl bg-[#121216] border border-[#D4AF37]/35 shadow-2xl flex flex-col overflow-hidden'
            : 'w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#121216] border border-[#D4AF37]/35 shadow-2xl flex flex-col overflow-hidden'
        }
      >
        {/* Header Modal / Página */}
        <div className="px-5 py-4 bg-[#09090B] border-b border-[#D4AF37]/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Shield className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-lg sm:text-2xl font-bold uppercase text-[#F5EFE0] tracking-wider leading-none truncate">
                {studioProfile.businessName} // {currentActorName}
              </h3>
              <p className="text-[11px] text-[#A1A1AA] mt-0.5 truncate">
                Ruta: /{studioProfile.slug} •{' '}
                {studioProfile.isSolo || studioProfile.mode === 'individual'
                  ? 'Barbero Independiente'
                  : 'Barbería con Equipo'}{' '}
                •{' '}
                <span className="text-[#D4AF37] font-semibold">
                  {isOwner ? 'Owner / Admin' : 'Barbero (Mis citas)'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {unlocked && (
              <>
                {onNavigatePublic && (
                  <button
                    type="button"
                    onClick={() => onNavigatePublic(studioProfile.slug)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181D] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-xs font-semibold text-[#F3E5AB]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Ver Página Pública</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopyShopLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-imperial text-[#09090B] text-xs font-extrabold"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {copiedLink ? 'Copiado' : 'Copiar Link'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onLogout) {
                      onLogout();
                    } else {
                      setUnlocked(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#18181D] border border-white/15 text-xs font-semibold text-[#E4E4E7] hover:text-white"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{onLogout ? 'Cerrar Sesión' : 'Bloquear'}</span>
                </button>
              </>
            )}
            {variant !== 'page' && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar panel"
                className="p-2 rounded-lg bg-[#18181D] border border-white/15 text-[#A1A1AA] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Tabs cuando está desbloqueado */}
        {unlocked && (
          <div className="px-5 py-2.5 bg-[#09090B] border-b border-white/[0.1] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('agenda')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider transition-colors ${
                  activeTab === 'agenda'
                    ? 'bg-gold-imperial text-[#09090B]'
                    : 'bg-[#18181D] text-[#A1A1AA] hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{isOwner ? 'Agenda y Calendarios' : 'Mis Citas y Bloqueos'}</span>
              </button>

              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab('studio')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider transition-colors ${
                      activeTab === 'studio'
                        ? 'bg-gold-imperial text-[#09090B]'
                        : 'bg-[#18181D] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>
                      Equipo, Servicios y Galería ({countBarbershopPhotos(studioProfile)}/
                      {GALLERY_LIMITS.MAX_PHOTOS_PER_BARBERSHOP})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('theme')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider transition-colors ${
                      activeTab === 'theme'
                        ? 'bg-gold-imperial text-[#09090B]'
                        : 'bg-[#18181D] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Apariencia y Marca</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('share')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider transition-colors ${
                  activeTab === 'share'
                    ? 'bg-gold-imperial text-[#09090B]'
                    : 'bg-[#18181D] text-[#A1A1AA] hover:text-white'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Link Único &amp; QR</span>
              </button>
            </div>
          </div>
        )}

        {/* Contenido */}
        <div ref={adminBodyRef} className="p-5 sm:p-6 overflow-y-auto flex-1">
          {unlocked && showWelcomeBanner && (
            <div className="mb-5 rounded-2xl bg-gradient-to-br from-[#18181D] via-[#121216] to-[#09090B] border border-[#D4AF37]/55 p-4 sm:p-5 space-y-3 shadow-gold-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gold-imperial text-[#09090B] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-display text-sm sm:text-base font-bold uppercase text-[#F3E5AB] tracking-wide">
                      ¡Tu sucursal ya está en línea!
                    </p>
                    <p className="text-xs sm:text-sm text-[#E4E4E7] mt-0.5 leading-relaxed">
                      Ahora puedes subir tu logo/portada, agregar a tus barberos y personalizar tus
                      servicios y precios cuando gustes.
                    </p>
                  </div>
                </div>
                {onDismissWelcomeBanner && (
                  <button
                    type="button"
                    onClick={onDismissWelcomeBanner}
                    aria-label="Ocultar bienvenida"
                    className="p-1.5 rounded-lg bg-[#09090B] border border-white/15 text-[#A1A1AA] hover:text-white shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-[#D4AF37]/30 text-[11px] font-semibold text-[#F3E5AB]">
                  ✓ URL /b/{studioProfile.slug} activa
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-white/10 text-[11px] text-[#E4E4E7]">
                  1. Sube Logo y Portada
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-white/10 text-[11px] text-[#E4E4E7]">
                  2. Agrega tus Barberos
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#09090B] border border-white/10 text-[11px] text-[#E4E4E7]">
                  3. Personaliza Servicios
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('theme')}
                  className="px-3 py-1 rounded-lg bg-[#18181D] border border-[#D4AF37]/40 text-[11px] font-bold text-[#F3E5AB] hover:border-[#D4AF37]"
                >
                  Personalizar Apariencia
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('share')}
                  className="px-3 py-1 rounded-lg bg-[#18181D] border border-[#D4AF37]/40 text-[11px] font-bold text-[#F3E5AB] hover:border-[#D4AF37]"
                >
                  Ver QR y Link
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1 rounded-lg bg-gold-imperial text-[#09090B] text-[11px] font-extrabold"
                >
                  Ver mi Página Pública
                </button>
              </div>
            </div>
          )}

          {!unlocked ? (
            <form onSubmit={handleUnlock} className="max-w-sm mx-auto py-8 space-y-4 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#09090B] border border-[#D4AF37]/45 flex items-center justify-center mx-auto text-[#D4AF37]">
                <Lock className="w-7 h-7" />
              </div>
              <div>
                <h4 className="font-heading text-xl text-[#F5EFE0] uppercase tracking-wider">
                  Acceso Protegido
                </h4>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Ingresa el PIN de{' '}
                  <strong className="text-[#F3E5AB]">{studioProfile.businessName}</strong> para
                  gestionar citas, precios, horarios y código QR
                  {studioProfile.slug === STUDIO_CONFIG.defaultSlug
                    ? ` (PIN demo: ${STUDIO_CONFIG.barberAdminPin})`
                    : ''}
                  .
                </p>
              </div>

              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="PIN numérico"
                autoFocus
                className="w-full text-center tracking-[0.4em] font-bold text-lg rounded-xl bg-[#09090B] border border-[#D4AF37]/35 focus:border-[#D4AF37] px-4 py-3 text-white focus:outline-none"
              />

              {pinError && <p className="text-xs text-[#F3E5AB] font-semibold">{pinError}</p>}

              <button
                type="submit"
                className="gold-shimmer w-full py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm transition-all shadow-gold"
              >
                <span className="relative z-10">Entrar al Panel</span>
              </button>
            </form>
          ) : activeTab === 'theme' ? (
            <ThemeCustomizerTab
              studioProfile={studioProfile}
              onProfileUpdated={onProfileUpdated}
              onNotify={onNotify}
            />
          ) : activeTab === 'studio' ? (
            <StudioSetupForm
              mode="edit"
              profile={studioProfile}
              onSaved={(updated) => {
                onProfileUpdated(updated);
                setActiveTab('agenda');
                adminBodyRef.current?.scrollTo({
                  top: 0,
                  left: 0,
                  behavior: 'instant' as ScrollBehavior,
                });
              }}
              onNotify={onNotify}
            />
          ) : activeTab === 'share' ? (
            <div className="max-w-xl mx-auto py-4 text-center space-y-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#D4AF37]">
                  Identidad Digital de {studioProfile.businessName}
                </p>
                <h4 className="font-display text-3xl font-bold uppercase text-[#F5EFE0] mt-1">
                  TU ENLACE ÚNICO &amp; CÓDIGO QR
                </h4>
                <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
                  Imprime este QR para tu espejo o recepción, o pega el link en tu biografía de
                  Instagram y TikTok.
                </p>
              </div>

              <div className="flex justify-center">
                <QrCodeSvg value={shareUrl} size={200} />
              </div>

              <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/30 p-4 space-y-3">
                <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F3E5AB]">
                  <Link2 className="w-4 h-4 text-[#D4AF37]" />
                  <span>Link Directo de Reservas</span>
                </div>
                <p className="font-mono text-xs sm:text-sm text-white break-all bg-[#18181D] border border-white/15 rounded-xl px-3 py-2.5">
                  {shareUrl}
                </p>

                <div className="grid sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyShopLink}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gold-imperial text-[#09090B] text-xs font-extrabold"
                  >
                    {copiedLink ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedLink ? '¡Copiado!' : 'Copiar Link'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintQrPoster}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#18181D] border border-[#D4AF37]/40 hover:border-[#D4AF37] text-[#F3E5AB] text-xs font-bold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Imprimir QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadQrSvg}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#18181D] border border-white/20 hover:border-white text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar SVG</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Tarjeta destacada siempre visible en la parte superior del panel */}
              <ShareLinkCard barbershop={studioProfile} onNotify={onNotify} compact />

              {/* Métricas rápidas */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/25 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    Citas de Hoy
                  </p>
                  <p className="font-heading text-3xl text-[#F5EFE0] mt-1">{metrics.todayCount}</p>
                  <p className="text-[11px] text-[#D4AF37]">Activas para hoy</p>
                </div>

                <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/25 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    Citas Confirmadas
                  </p>
                  <p className="font-heading text-3xl text-[#F5EFE0] mt-1">
                    {metrics.confirmedCount}
                  </p>
                  <p className="text-[11px] text-[#A1A1AA]">Listas en agenda</p>
                </div>

                <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/25 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    Total Estimado Hoy
                  </p>
                  <p className="font-heading text-3xl text-[#F3E5AB] mt-1">
                    {formatCurrencyMXN(metrics.todayEstimatedRevenue)}
                  </p>
                  <p className="text-[11px] text-[#A1A1AA]">Pend. + Confirm. + Comp.</p>
                </div>

                <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/25 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-[#D4AF37]" />
                    <span>Servicio Más Pedido</span>
                  </p>
                  <p className="text-xs font-bold text-[#F5EFE0] mt-1.5 line-clamp-2">
                    {metrics.topService}
                  </p>
                </div>
              </div>

              {/* Bloqueo manual en calendario individual por barbero */}
              <div className="rounded-2xl bg-[#09090B] border border-[#D4AF37]/25 p-4 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F3E5AB]">
                  <Ban className="w-4 h-4 text-[#D4AF37]" />
                  <span>Bloquear Horario o Día en Calendario Individual</span>
                </div>

                <form
                  onSubmit={handleAddBlock}
                  className={`grid gap-2.5 ${
                    isOwner && activeBarbers.length > 1 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'
                  }`}
                >
                  <input
                    type="date"
                    value={blockDate}
                    min={todayISO}
                    onChange={(e) => setBlockDate(e.target.value)}
                    className="rounded-xl bg-[#18181D] border border-white/15 px-3 py-2.5 text-xs text-white"
                  />
                  <select
                    value={blockTime}
                    onChange={(e) => setBlockTime(e.target.value)}
                    className="rounded-xl bg-[#18181D] border border-white/15 px-3 py-2.5 text-xs text-white"
                  >
                    <option value="ALL_DAY">Todo el día</option>
                    {STUDIO_CONFIG.schedule.timeSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {formatTime12h(slot)}
                      </option>
                    ))}
                  </select>
                  {isOwner && activeBarbers.length > 1 && (
                    <select
                      value={blockBarberId}
                      onChange={(e) => setBlockBarberId(e.target.value)}
                      className="rounded-xl bg-[#18181D] border border-white/15 px-3 py-2.5 text-xs text-white"
                    >
                      <option value="ALL">Todo el equipo</option>
                      {activeBarbers.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Motivo (ej. Comida / Domicilio)"
                    className="rounded-xl bg-[#18181D] border border-white/15 px-3 py-2.5 text-xs text-white placeholder:text-zinc-500"
                  />
                  <button
                    type="submit"
                    disabled={isBlocking}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-xs px-4 py-2.5 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isBlocking ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>{isBlocking ? 'Bloqueando...' : 'Bloquear'}</span>
                  </button>
                </form>

                {blockedSlots.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {blockedSlots.map((b) => {
                      const bName =
                        b.barberId && b.barberId !== 'ALL'
                          ? studioProfile.barbers.find((m) => m.id === b.barberId)?.name
                          : 'Estudio';
                      return (
                        <span
                          key={b.id}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#18181D] border border-[#D4AF37]/30 text-xs text-[#E4E4E7]"
                        >
                          <span>
                            <strong className="text-[#F3E5AB]">{b.date}</strong> •{' '}
                            {b.time === 'ALL_DAY' ? 'Todo el día' : formatTime12h(b.time)} (
                            {bName}: {b.reason})
                          </span>
                          <button
                            type="button"
                            disabled={removingBlockId === b.id}
                            onClick={() => void handleRemoveBlock(b.id)}
                            aria-label="Eliminar bloqueo"
                            className="text-[#A1A1AA] hover:text-white disabled:opacity-50"
                          >
                            {removingBlockId === b.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <X className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Buscador + Filtros de Agenda */}
              <div className="space-y-3">
                <div className="grid sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6 relative">
                    <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar por cliente, barbero, folio (BS-...) o WhatsApp"
                      className="w-full rounded-xl bg-[#09090B] border border-white/15 focus:border-[#D4AF37] pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-6 flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'hoy', label: 'Hoy' },
                        { id: 'semana', label: '7 días' },
                        { id: 'todas', label: 'Todas' },
                        { id: 'fecha', label: 'Por fecha' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDateScope(tab.id)}
                        className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
                          dateScope === tab.id
                            ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37]'
                            : 'bg-[#09090B] text-[#E4E4E7] border-white/15'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                    {dateScope === 'fecha' && (
                      <input
                        type="date"
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                        className="rounded-lg bg-[#09090B] border border-[#D4AF37]/35 px-2.5 py-1.5 text-xs text-white"
                      />
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      ['todas', 'pendiente', 'confirmada', 'completada', 'cancelada'] as const
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border transition-colors ${
                          statusFilter === st
                            ? 'bg-gold-imperial text-[#09090B] border-[#D4AF37]'
                            : 'bg-[#09090B] text-[#A1A1AA] border-white/15'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  {isOwner && studioProfile.mode === 'barbershop' && activeBarbers.length > 1 && (
                    <select
                      aria-label="Filtrar por barbero"
                      value={barberFilter}
                      onChange={(e) => setBarberFilter(e.target.value)}
                      className="rounded-lg bg-[#09090B] border border-[#D4AF37]/35 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="ALL">Todos los barberos</option>
                      {activeBarbers.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Lista de citas */}
              {filteredAppointments.length === 0 ? (
                <div className="rounded-2xl bg-[#09090B] border border-white/[0.12] p-8 text-center text-sm text-[#A1A1AA]">
                  No hay citas que coincidan con tu búsqueda o filtro.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredAppointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="rounded-2xl bg-[#09090B] border border-white/[0.12] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#18181D] text-[#F3E5AB] border border-[#D4AF37]/35">
                            {appt.folio}
                          </span>
                          <span
                            className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded border ${STATUS_BADGE_MAP[appt.status]}`}
                          >
                            {appt.status}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-[#E4E4E7] font-semibold">
                            <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                            {appt.date} • {formatTime12h(appt.time)} ({appt.durationMinutes} min)
                          </span>
                          {appt.barberName && (
                            <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-[#18181D] border border-white/15 text-[#E4E4E7]">
                              <User className="w-3 h-3 text-[#D4AF37]" />
                              {appt.barberName}
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-bold text-white">
                          {appt.clientName}{' '}
                          <span className="text-[#A1A1AA] font-normal">
                            • WA: {formatPhone10(appt.clientWhatsapp)}
                          </span>
                        </p>

                        <p className="text-xs text-[#E4E4E7] flex items-center gap-1.5">
                          <Scissors className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                          <span>
                            {appt.serviceName} ({formatCurrencyMXN(appt.price)})
                            {appt.extras.length > 0
                              ? ` • Extras: ${appt.extras.map((e) => e.name).join(', ')}`
                              : ''}
                            {appt.styleRequested ? ` • Estilo: ${appt.styleRequested}` : ''}
                          </span>
                        </p>

                        {appt.address && (
                          <p className="text-xs text-[#F3E5AB]">
                            Domicilio: {appt.address}
                            {appt.accessNote ? ` (${appt.accessNote})` : ''}
                          </p>
                        )}
                        {appt.notes && (
                          <p className="text-xs text-[#A1A1AA] whitespace-pre-line">
                            Nota: {appt.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label={`Estado de cita ${appt.folio}`}
                            disabled={busyApptId === appt.id}
                            value={appt.status}
                            onChange={(e) =>
                              void handleStatusChange(appt.id, e.target.value as AppointmentStatus)
                            }
                            className="rounded-lg bg-[#18181D] border border-white/15 px-2.5 py-2 text-xs font-semibold text-white disabled:opacity-60"
                          >
                            <option value="pendiente">Pendiente</option>
                            <option value="confirmada">Confirmada</option>
                            <option value="completada">Completada</option>
                            <option value="cancelada">Cancelada</option>
                          </select>

                          {appt.status !== 'cancelada' && appt.status !== 'completada' && (
                            <button
                              type="button"
                              onClick={() => {
                                if (reschedulingId === appt.id) {
                                  setReschedulingId(null);
                                } else {
                                  setReschedulingId(appt.id);
                                  setReschedDate(appt.date);
                                  setReschedTime(appt.time);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#18181D] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-[#F3E5AB] text-xs font-bold"
                              title="Reprogramar fecha/hora"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Reprogramar</span>
                            </button>
                          )}

                          {appt.status !== 'completada' && (
                            <button
                              type="button"
                              disabled={busyApptId === appt.id}
                              onClick={() => void handleStatusChange(appt.id, 'completada')}
                              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-gold-imperial text-[#09090B] text-xs font-extrabold disabled:opacity-60"
                              title="Marcar como completada"
                            >
                              {busyApptId === appt.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>Listo</span>
                            </button>
                          )}

                          {isOwner && (
                            <button
                              type="button"
                              disabled={busyApptId === appt.id}
                              onClick={() => void handleDeleteAppointment(appt.id, appt.folio)}
                              className="p-2 rounded-lg bg-[#18181D] hover:bg-white hover:text-[#09090B] text-[#A1A1AA] border border-white/15 transition-colors disabled:opacity-60"
                              title="Eliminar registro"
                              aria-label={`Eliminar cita ${appt.folio}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {reschedulingId === appt.id && (
                          <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-[#18181D] border border-[#D4AF37]/40">
                            <input
                              type="date"
                              min={todayISO}
                              value={reschedDate}
                              onChange={(e) => setReschedDate(e.target.value)}
                              className="rounded-lg bg-[#09090B] border border-white/15 px-2 py-1 text-xs text-white"
                            />
                            <select
                              value={reschedTime}
                              onChange={(e) => setReschedTime(e.target.value)}
                              className="rounded-lg bg-[#09090B] border border-white/15 px-2 py-1 text-xs text-white"
                            >
                              {STUDIO_CONFIG.schedule.timeSlots.map((slot) => (
                                <option key={slot} value={slot}>
                                  {formatTime12h(slot)}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={busyApptId === appt.id}
                              onClick={() => void handleConfirmAdminReschedule(appt.id)}
                              className="px-2.5 py-1 rounded-lg bg-gold-imperial text-[#09090B] text-xs font-extrabold disabled:opacity-60"
                            >
                              {busyApptId === appt.id ? 'Guardando...' : 'Guardar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setReschedulingId(null)}
                              className="px-2 py-1 rounded-lg bg-[#09090B] border border-white/15 text-[11px] text-[#A1A1AA]"
                            >
                              Cancelar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
