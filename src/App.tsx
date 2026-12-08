import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Store } from 'lucide-react';
import { BarberAdminPanel } from './components/BarberAdminPanel';
import { BarberLoginPage } from './components/BarberLoginPage';
import { BarbersShowcaseSection } from './components/BarbersShowcaseSection';
import { ClientPortal } from './components/ClientPortal';
import { CultureWall } from './components/CultureWall';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { LoyaltyPass } from './components/LoyaltyPass';
import { Navbar } from './components/Navbar';
import { PlatformLanding } from './components/PlatformLanding';
import { SaasRegisterPage } from './components/SaasRegisterPage';
import { ServicesShowcaseSection } from './components/ServicesShowcaseSection';
import { SoberanosBooking } from './components/SoberanosBooking';
import { StudioRegistrationModal } from './components/StudioSetupForm';
import { StyleCatalog } from './components/StyleCatalog';
import { StyleQuiz } from './components/StyleQuiz';
import { ToastContainer } from './components/ToastContainer';
import { ThemeProvider } from './context/ThemeProvider';
import { authService } from './services/authService';
import { bookingService, getHeadBarber, type StyleRetouchMemory } from './services/bookingService';
import type {
  Appointment,
  BarberMember,
  BarberService,
  BarbershopProfile,
  BlockedSlot,
  HairStyleItem,
  LoyaltyState,
  SaasSession,
  ToastMessage,
} from './types';

function scrollToSection(id: string): void {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

type ParsedRoute =
  | { kind: 'home' }
  | { kind: 'client' }
  | { kind: 'login' }
  | { kind: 'register' }
  | { kind: 'shop'; slug: string }
  | { kind: 'panel'; slug: string };

const RESERVED_ROOT_SEGMENTS = new Set(['login', 'acceso', 'registro', 'cliente', 'b']);

function parseRoute(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '') return { kind: 'home' };
  if (clean === '/cliente') return { kind: 'client' };
  if (clean === '/login' || clean === '/acceso') return { kind: 'login' };
  if (clean === '/registro') return { kind: 'register' };

  const panelLegacy = clean.match(/^\/b\/([^/]+)\/panel$/i);
  if (panelLegacy?.[1]) {
    return { kind: 'panel', slug: decodeURIComponent(panelLegacy[1]).toLowerCase() };
  }

  const shopLegacy = clean.match(/^\/b\/([^/]+)$/i);
  if (shopLegacy?.[1]) {
    return { kind: 'shop', slug: decodeURIComponent(shopLegacy[1]).toLowerCase() };
  }

  const panelDirect = clean.match(/^\/([^/]+)\/panel$/i);
  if (panelDirect?.[1]) {
    const slug = decodeURIComponent(panelDirect[1]).toLowerCase();
    if (!RESERVED_ROOT_SEGMENTS.has(slug)) {
      return { kind: 'panel', slug };
    }
  }

  const shopDirect = clean.match(/^\/([^/]+)$/i);
  if (shopDirect?.[1]) {
    const slug = decodeURIComponent(shopDirect[1]).toLowerCase();
    if (!RESERVED_ROOT_SEGMENTS.has(slug)) {
      return { kind: 'shop', slug };
    }
  }

  return { kind: 'home' };
}

export function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  const [barbershops, setBarbershops] = useState<BarbershopProfile[]>(() =>
    bookingService.getBarbershops()
  );
  const [allAppointments, setAllAppointments] = useState<Appointment[]>(() =>
    bookingService.getAppointments()
  );
  const [allClientAppointments, setAllClientAppointments] = useState<Appointment[]>(() =>
    bookingService.getClientAppointments()
  );
  const [allBlockedSlots, setAllBlockedSlots] = useState<BlockedSlot[]>(() =>
    bookingService.getBlockedSlots()
  );
  const [loyalty, setLoyalty] = useState<LoyaltyState>(() => bookingService.getLoyaltyState());
  const [styleMemory, setStyleMemory] = useState<StyleRetouchMemory | null>(() =>
    bookingService.getLastStyleMemory()
  );
  const [syncTick, setSyncTick] = useState<number>(0);

  const [preselectedServiceId, setPreselectedServiceId] = useState<string | null>(null);
  const [preselectedBarberId, setPreselectedBarberId] = useState<string | null>(null);
  const [preselectedStyle, setPreselectedStyle] = useState<string | null>(null);
  const [preselectedNotes, setPreselectedNotes] = useState<string | null>(null);
  const [preselectedDate, setPreselectedDate] = useState<string | null>(null);
  const [selectionTick, setSelectionTick] = useState<number>(0);

  const [saasSession, setSaasSession] = useState<SaasSession | null>(() => authService.getSession());
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [autoUnlockedSlug, setAutoUnlockedSlug] = useState<string | null>(null);
  const [welcomeChecklistSlug, setWelcomeChecklistSlug] = useState<string | null>(null);
  const [isSetupModalOpen, setIsSetupModalOpen] = useState<boolean>(false);
  const [setupSlugHint, setSetupSlugHint] = useState<string | undefined>(undefined);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const route = useMemo(() => parseRoute(pathname), [pathname]);

  const activeShop = useMemo(() => {
    if (route.kind !== 'shop' && route.kind !== 'panel') return undefined;
    return barbershops.find((b) => b.slug === route.slug);
  }, [route, barbershops]);

  const scrollToTopInstant = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, []);

  // Evitar restauración automática de scroll al recargar (F5) y forzar top: 0 al montar
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      scrollToTopInstant();
    }
  }, [scrollToTopInstant]);

  // Forzar scroll al inicio en cada cambio de pathname y consultar Supabase en tiempo real
  useEffect(() => {
    scrollToTopInstant();
    const rafId = window.requestAnimationFrame(() => scrollToTopInstant());

    const shopSlug =
      route.kind === 'shop' || route.kind === 'panel' ? route.slug : undefined;
    void bookingService.hydrateFromSupabase(shopSlug);

    return () => window.cancelAnimationFrame(rafId);
  }, [pathname, route, scrollToTopInstant]);

  const navigate = useCallback(
    (target: string) => {
      const [pathPart, hashPart] = target.split('#');
      const cleanPath = pathPart || '/';
      if (typeof window !== 'undefined') {
        const isSamePath = cleanPath === pathname;
        window.history.pushState({}, '', isSamePath && hashPart ? target : cleanPath);
        setPathname(cleanPath);
        setIsAdminOpen(false);
        setIsSetupModalOpen(false);
        if (isSamePath && hashPart) {
          window.setTimeout(() => scrollToSection(hashPart), 80);
        } else {
          scrollToTopInstant();
        }
      }
    },
    [pathname, scrollToTopInstant]
  );

  useEffect(() => {
    const handlePop = () => {
      setPathname(window.location.pathname);
      setIsAdminOpen(false);
      setIsSetupModalOpen(false);
      scrollToTopInstant();
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, [scrollToTopInstant]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  // Sincronización en tiempo real entre pestañas, módulos y Supabase
  useEffect(() => {
    const syncAll = () => {
      setBarbershops(bookingService.getBarbershops());
      setAllAppointments(bookingService.getAppointments());
      setAllClientAppointments(bookingService.getClientAppointments());
      setAllBlockedSlots(bookingService.getBlockedSlots());
      setLoyalty(bookingService.getLoyaltyState());
      setStyleMemory(bookingService.getLastStyleMemory());
      setSyncTick((t) => t + 1);
    };

    const unsubscribeLocal = bookingService.subscribe(syncAll);
    const unsubscribeSession = authService.subscribe(setSaasSession);
    const unsubscribeCloud = bookingService.subscribeRealtime(() => {
      const shopSlug =
        route.kind === 'shop' || route.kind === 'panel' ? route.slug : undefined;
      void bookingService.hydrateFromSupabase(shopSlug);
    });

    return () => {
      unsubscribeLocal();
      unsubscribeSession();
      unsubscribeCloud();
    };
  }, [route]);

  const shopAppointments = useMemo(() => {
    if (!activeShop) return [];
    return allAppointments.filter((a) => a.barbershopSlug === activeShop.slug);
  }, [allAppointments, activeShop]);

  const shopClientAppointments = useMemo(() => {
    if (!activeShop) return [];
    return allClientAppointments.filter((a) => a.barbershopSlug === activeShop.slug);
  }, [allClientAppointments, activeShop]);

  const shopActiveClientAppointment = useMemo(() => {
    if (!activeShop) return null;
    return bookingService.getActiveClientAppointment(activeShop.slug);
  }, [activeShop, syncTick, allAppointments]);

  const shopBlockedSlots = useMemo(() => {
    if (!activeShop) return [];
    return allBlockedSlots.filter((b) => b.barbershopSlug === activeShop.slug);
  }, [allBlockedSlots, activeShop]);

  const handleSelectBarberToBook = (barber: BarberMember) => {
    setPreselectedBarberId(barber.id);
    setPreselectedServiceId(null);
    setPreselectedDate(null);
    setSelectionTick((t) => t + 1);
    addToast({
      type: 'info',
      title: `Barbero ${barber.name} seleccionado`,
      description: 'Elige fecha y horario disponible en su calendario.',
    });
    scrollToSection('agenda-soberanos');
  };

  const handleSelectServiceToBook = (service: BarberService) => {
    setPreselectedServiceId(service.id);
    setPreselectedBarberId(null);
    setPreselectedDate(null);
    setSelectionTick((t) => t + 1);
    addToast({
      type: 'info',
      title: `Servicio "${service.shortName}" seleccionado`,
      description: 'Continúa para elegir horario.',
    });
    scrollToSection('agenda-soberanos');
  };

  const handleSelectStyleToBook = (style: HairStyleItem, autoFillChairNotes?: string) => {
    setPreselectedServiceId(style.recommendedServiceId);
    setPreselectedBarberId(null);
    setPreselectedStyle(style.name);
    setPreselectedNotes(autoFillChairNotes || null);
    setPreselectedDate(null);
    setSelectionTick((t) => t + 1);

    bookingService.saveStyleMemory({
      styleName: style.name,
      retouchDays: style.retouchDays,
      retouchLabel: style.retouchLabel,
      serviceId: style.recommendedServiceId,
      savedAt: new Date().toISOString(),
    });

    addToast({
      type: 'info',
      title: `Configuración "${style.name}" cargada`,
      description: 'Las notas de qué pedir en la silla ya se llenaron en tu reserva.',
    });
    scrollToSection('agenda-soberanos');
  };

  const handleScheduleRetouch = (targetDateIso: string, styleName: string, serviceId: string) => {
    setPreselectedServiceId(serviceId);
    setPreselectedBarberId(null);
    setPreselectedStyle(styleName);
    setPreselectedDate(targetDateIso);
    setPreselectedNotes(`[Retoque programado: ${styleName}]`);
    setSelectionTick((t) => t + 1);

    addToast({
      type: 'info',
      title: 'Fecha de retoque preseleccionada',
      description: `Elige la hora ideal para mantener fresco tu ${styleName}.`,
    });
    scrollToSection('agenda-soberanos');
  };

  const handleBookingSuccess = (appointment: Appointment) => {
    const targetShop = activeShop || barbershops[0];
    const head = targetShop ? getHeadBarber(targetShop) : null;
    addToast({
      type: 'success',
      title: `Cita ${appointment.folio} confirmada`,
      description: `+1 sello sumado a tu VIP Pass.${head ? ` Envía tu WhatsApp a ${head.handle}.` : ''}`,
    });
  };

  const handleRedeemLoyalty = () => {
    try {
      bookingService.redeemLoyaltyReward();
      addToast({
        type: 'success',
        title: 'Premio VIP canjeado',
        description: 'Tu tarjeta volvió a 0 sellos lista para tu siguiente ronda.',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'No se pudo canjear',
        description: err instanceof Error ? err.message : 'Intenta de nuevo.',
      });
    }
  };

  const handleLogout = useCallback(() => {
    authService.clearSession();
    setSaasSession(null);
    setIsAdminOpen(false);
    setAutoUnlockedSlug(null);
    addToast({ type: 'info', title: 'Sesión cerrada' });
    navigate('/login');
  }, [addToast, navigate]);

  const isShopThemed = (route.kind === 'shop' || route.kind === 'panel') && Boolean(activeShop);
  const isSoloActiveShop = Boolean(
    activeShop && (activeShop.isSolo || activeShop.mode === 'individual')
  );

  return (
    <ThemeProvider activeShop={isShopThemed ? activeShop : undefined}>
      <div
        data-themed-shop={isShopThemed ? 'true' : undefined}
        className="min-h-screen bg-[#09090B] text-[#E4E4E7] flex flex-col overflow-x-hidden"
      >
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Navbar
        routeType={route.kind}
        stampsCount={loyalty.stamps}
        studioProfile={activeShop}
        saasSession={saasSession}
        onNavigate={navigate}
        onJumpToBooking={() => scrollToSection('agenda-soberanos')}
        onOpenRegister={() => navigate('/registro')}
        onNotify={addToast}
      />

      <main className="flex-1">
        {route.kind === 'home' && (
          <PlatformLanding
            barbershops={barbershops}
            onOpenRegister={() => navigate('/registro')}
            onNavigate={navigate}
            onNotify={addToast}
          />
        )}

        {route.kind === 'login' && (
          <BarberLoginPage
            existingSession={saasSession}
            onAuthenticated={(session) => {
              setSaasSession(session);
              navigate(`/${session.barbershopSlug}/panel`);
            }}
            onLogout={handleLogout}
            onNavigate={navigate}
            onNotify={addToast}
          />
        )}

        {route.kind === 'register' && (
          <SaasRegisterPage
            initialSlugHint={setupSlugHint}
            onRegisteredAndLoggedIn={(profile, session) => {
              setBarbershops(bookingService.getBarbershops());
              setSaasSession(session);
              setWelcomeChecklistSlug(profile.slug);
              setAutoUnlockedSlug(profile.slug);
              setSetupSlugHint(undefined);
              navigate(`/${profile.slug}/panel`);
            }}
            onNavigate={navigate}
            onNotify={addToast}
          />
        )}

        {route.kind === 'client' && (
          <ClientPortal
            barbershops={barbershops}
            loyalty={loyalty}
            clientAppointments={allClientAppointments}
            onNavigate={navigate}
            onRedeemLoyalty={handleRedeemLoyalty}
            onNotify={addToast}
          />
        )}

        {(route.kind === 'shop' || route.kind === 'panel') && !activeShop && (
          <section className="py-20 px-4 sm:px-6 bg-roman-relief">
            <div className="max-w-lg mx-auto rounded-3xl bg-[#121216] border border-[#D4AF37]/35 gold-filigree-border p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-[#09090B] border border-[#D4AF37]/45 flex items-center justify-center mx-auto text-[#D4AF37]">
                <Store className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <p className="font-mono text-xs text-[#D4AF37]">/{route.slug}</p>
                <h1 className="font-display text-3xl font-bold uppercase text-[#F5EFE0]">
                  Barbería no encontrada
                </h1>
                <p className="text-sm text-[#A1A1AA]">
                  Esta URL aún no está registrada. Puedes volver al inicio o reclamar este enlace
                  ahora mismo.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSetupSlugHint(route.slug);
                    navigate('/registro');
                  }}
                  className="gold-shimmer flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm"
                >
                  <Store className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">Registrar /{route.slug}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#09090B] border border-[#D4AF37]/35 text-[#F3E5AB] text-sm font-semibold"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Volver al inicio</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Panel Multi-Tenant (/:slug/panel) */}
        {route.kind === 'panel' && activeShop && (
          saasSession && saasSession.barbershopSlug === activeShop.slug ? (
            <BarberAdminPanel
              key={`panel-${activeShop.slug}-${saasSession.barberId}`}
              variant="page"
              isOpen={true}
              onClose={() => navigate(`/${activeShop.slug}`)}
              studioProfile={activeShop}
              activeSession={saasSession}
              onLogout={handleLogout}
              onNavigatePublic={(slug) => navigate(`/${slug}`)}
              initialUnlocked={true}
              showWelcomeBanner={welcomeChecklistSlug === activeShop.slug}
              onDismissWelcomeBanner={() => setWelcomeChecklistSlug(null)}
              onProfileUpdated={() => {
                setBarbershops(bookingService.getBarbershops());
                scrollToTopInstant();
              }}
              appointments={shopAppointments}
              blockedSlots={shopBlockedSlots}
              onNotify={addToast}
            />
          ) : (
            <BarberLoginPage
              existingSession={saasSession}
              onAuthenticated={(session) => {
                setSaasSession(session);
                navigate(`/${session.barbershopSlug}/panel`);
              }}
              onLogout={handleLogout}
              onNavigate={navigate}
              onNotify={addToast}
            />
          )
        )}

        {/* Plantilla Universal Pública para TODAS las barberías (/:slug y /b/:slug) */}
        {route.kind === 'shop' && activeShop && (
          <>
            {/* 1. Header / Hero del Estudio */}
            <HeroSection
              studioProfile={activeShop}
              onJumpToBooking={() => scrollToSection('agenda-soberanos')}
              onJumpToQuiz={() => scrollToSection('encuentra-tu-flow')}
              onJumpToCatalog={() => scrollToSection('catalogo-estilos')}
            />

            {/* 2. Sección "Barberos Disponibles" solo cuando NO es Barbero Independiente (is_solo === false) */}
            {!isSoloActiveShop && (
              <BarbersShowcaseSection
                studioProfile={activeShop}
                onSelectBarberToBook={handleSelectBarberToBook}
              />
            )}

            {/* 3. Catálogo de Servicios y Combos con Galería (Máx. 3 fotos/servicio) */}
            <ServicesShowcaseSection
              studioProfile={activeShop}
              onSelectServiceToBook={handleSelectServiceToBook}
            />

            {/* 4. Agenda en Vivo + Asesor IA + Pase VIP */}
            <SoberanosBooking
              key={activeShop.slug}
              studioProfile={activeShop}
              preselectedServiceId={preselectedServiceId}
              preselectedBarberId={preselectedBarberId}
              preselectedStyle={preselectedStyle}
              preselectedNotes={preselectedNotes}
              preselectedDate={preselectedDate}
              selectionTick={selectionTick}
              activeClientAppointment={shopActiveClientAppointment}
              onClearPreselection={() => {
                setPreselectedServiceId(null);
                setPreselectedBarberId(null);
                setPreselectedStyle(null);
                setPreselectedNotes(null);
                setPreselectedDate(null);
              }}
              onBookingSuccess={handleBookingSuccess}
              onNotify={addToast}
              syncTick={syncTick}
            />

            <StyleQuiz onSelectStyleToBook={handleSelectStyleToBook} />

            <StyleCatalog onSelectStyleToBook={handleSelectStyleToBook} />

            <CultureWall />

            <LoyaltyPass
              studioProfile={activeShop}
              loyalty={loyalty}
              clientAppointments={shopClientAppointments}
              styleMemory={styleMemory}
              onRedeem={handleRedeemLoyalty}
              onJumpToBooking={() => scrollToSection('agenda-soberanos')}
              onScheduleRetouch={handleScheduleRetouch}
            />
          </>
        )}
      </main>

      <Footer
        routeType={route.kind}
        studioProfile={activeShop}
        onOpenBarberAdmin={() => setIsAdminOpen(true)}
        onOpenBarberLogin={() => {
          if (saasSession && activeShop && saasSession.barbershopSlug === activeShop.slug) {
            navigate(`/${activeShop.slug}/panel`);
          } else {
            navigate('/login');
          }
        }}
        onOpenStudioRegistration={() => navigate('/registro')}
        onJumpToBooking={() => scrollToSection('agenda-soberanos')}
      />

      {route.kind === 'shop' && activeShop && (
        <BarberAdminPanel
          key={`admin-${activeShop.slug}`}
          isOpen={isAdminOpen}
          onClose={() => setIsAdminOpen(false)}
          studioProfile={activeShop}
          activeSession={saasSession}
          onLogout={handleLogout}
          onNavigatePublic={(slug) => {
            setIsAdminOpen(false);
            navigate(`/${slug}`);
          }}
          initialUnlocked={autoUnlockedSlug === activeShop.slug}
          showWelcomeBanner={welcomeChecklistSlug === activeShop.slug}
          onDismissWelcomeBanner={() => setWelcomeChecklistSlug(null)}
          onProfileUpdated={() => {
            setBarbershops(bookingService.getBarbershops());
            scrollToTopInstant();
          }}
          appointments={shopAppointments}
          blockedSlots={shopBlockedSlots}
          onNotify={addToast}
        />
      )}

      <StudioRegistrationModal
        isOpen={isSetupModalOpen}
        onClose={() => setIsSetupModalOpen(false)}
        initialSlugHint={setupSlugHint}
        onCreated={() => {
          setBarbershops(bookingService.getBarbershops());
          scrollToTopInstant();
        }}
        onEnterAdminForCreatedShop={(created) => {
          setBarbershops(bookingService.getBarbershops());
          setAutoUnlockedSlug(created.slug);
          setWelcomeChecklistSlug(created.slug);
          navigate(`/${created.slug}/panel`);
        }}
        onNotify={addToast}
      />
      </div>
    </ThemeProvider>
  );
}

export default App;
