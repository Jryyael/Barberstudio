import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { STUDIO_CONFIG } from '../config/services';
import { bookingService, getActiveBarbers, getHeadBarber } from '../services/bookingService';
import type { BarbershopProfile, ToastMessage } from '../types';
import { formatCurrencyMXN } from '../utils/dateUtils';
import {
  DEFAULT_CENTER_COORDS,
  TEHUANTEPEC_ZONES,
  formatDistanceLabel,
  haversineDistanceKm,
  resolveCoordinatesFromQuery,
  type GeoCoordinates,
} from '../utils/geoUtils';

interface NearbyShopsFinderProps {
  barbershops: BarbershopProfile[];
  onNavigate: (path: string) => void;
  onNotify?: (toast: Omit<ToastMessage, 'id'>) => void;
  title?: string;
  subtitle?: string;
  ctaLabelPrefix?: string;
  targetHash?: string;
}

interface EnrichedShop {
  shop: BarbershopProfile;
  distanceKm: number | null;
  hasSlotToday: boolean;
}

export const NearbyShopsFinder: React.FC<NearbyShopsFinderProps> = ({
  barbershops,
  onNavigate,
  onNotify,
  title = 'BARBERÍAS RECOMENDADAS',
  subtitle = 'Activa tu ubicación para ordenar por cercanía real o filtra por colonia en Tehuantepec.',
  ctaLabelPrefix = 'Entrar y Agendar',
  targetHash = '',
}) => {
  const [userCoords, setUserCoords] = useState<GeoCoordinates | null>(null);
  const [locationLabel, setLocationLabel] = useState<string>('');
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'active' | 'denied'>('idle');
  const [manualQuery, setManualQuery] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);

  const handleRequestGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('denied');
      setShowManualInput(true);
      onNotify?.({
        type: 'warning',
        title: 'Geolocalización no disponible',
        description: 'Ingresa tu calle o colonia manualmente para calcular distancia.',
      });
      return;
    }

    setGeoStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: GeoCoordinates = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserCoords(coords);
        setLocationLabel('Tu ubicación GPS actual');
        setGeoStatus('active');
        onNotify?.({
          type: 'success',
          title: 'Ubicación detectada',
          description: 'Ordenamos las barberías de la más cercana a la más lejana.',
        });
      },
      () => {
        setGeoStatus('denied');
        setShowManualInput(true);
        onNotify?.({
          type: 'info',
          title: 'Permiso de ubicación no otorgado',
          description: 'Mostramos el listado por popularidad. También puedes ingresar tu colonia.',
        });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleManualZoneApply = (queryText: string) => {
    const clean = queryText.trim();
    if (!clean) return;
    const resolved = resolveCoordinatesFromQuery(clean);
    setUserCoords(resolved.coords);
    setLocationLabel(`Zona: ${resolved.matchedLabel}`);
    setGeoStatus('active');
    onNotify?.({
      type: 'success',
      title: `Calculando distancia desde ${resolved.matchedLabel}`,
    });
  };

  const now = new Date();
  const isOpenTodayNow =
    !STUDIO_CONFIG.schedule.closedWeekdays.includes(now.getDay()) &&
    now.getHours() < STUDIO_CONFIG.schedule.closeHour;

  const enrichedShops: EnrichedShop[] = useMemo(() => {
    const q = manualQuery.trim().toLowerCase();

    const mapped = barbershops
      .filter((shop) => {
        if (!q || geoStatus === 'active') return true;
        const head = getHeadBarber(shop);
        return (
          shop.businessName.toLowerCase().includes(q) ||
          shop.address.toLowerCase().includes(q) ||
          (shop.neighborhood || '').toLowerCase().includes(q) ||
          head.name.toLowerCase().includes(q)
        );
      })
      .map((shop) => {
        const shopCoords = shop.coordinates || DEFAULT_CENTER_COORDS;
        const distanceKm = userCoords ? haversineDistanceKm(userCoords, shopCoords) : null;
        return {
          shop,
          distanceKm,
          hasSlotToday: bookingService.hasAvailableSlotToday(shop.slug),
        };
      });

    return mapped.sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      const popA = a.shop.popularityScore || 80;
      const popB = b.shop.popularityScore || 80;
      return popB - popA;
    });
  }, [barbershops, userCoords, manualQuery, geoStatus]);

  return (
    <div className="space-y-6">
      {/* Banner Táctil de Geolocalización Grecorromano */}
      <div className="rounded-2xl bg-[#121216] border border-[#D4AF37]/35 gold-filigree-border p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.18em] text-[#D4AF37]">
              <Compass className="w-4 h-4" />
              <span>Radar de Cercanía Haversine</span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-[#F5EFE0] tracking-wide">
              {title}
            </h3>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">{subtitle}</p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={handleRequestGps}
              disabled={geoStatus === 'loading'}
              className="gold-shimmer min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-xs sm:text-sm shadow-gold transition-transform active:scale-[0.98]"
            >
              {geoStatus === 'loading' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin relative z-10" />
                  <span className="relative z-10">Detectando GPS...</span>
                </>
              ) : (
                <>
                  <Navigation className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">📍 Buscar Barberías Cercanas</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowManualInput((prev) => !prev)}
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[#09090B] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-[#F3E5AB] text-xs font-bold transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Ingresar calle/colonia</span>
            </button>
          </div>
        </div>

        {/* Estado activo de GPS o input manual */}
        {geoStatus === 'active' && locationLabel && (
          <div className="rounded-xl bg-[#09090B] border border-[#D4AF37]/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#F3E5AB] font-semibold flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              Ordenado por distancia real desde: <strong className="text-white">{locationLabel}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setUserCoords(null);
                setGeoStatus('idle');
                setLocationLabel('');
              }}
              className="text-[#A1A1AA] hover:text-white underline"
            >
              Restablecer orden
            </button>
          </div>
        )}

        {(showManualInput || geoStatus === 'denied') && (
          <div className="pt-2 border-t border-white/[0.08] space-y-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleManualZoneApply(manualQuery);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="Escribe tu calle o colonia (ej. Barrio Laborio, Col. Centro, Santa Cruz)"
                  className="w-full rounded-xl bg-[#09090B] border border-[#D4AF37]/30 focus:border-[#D4AF37] pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#18181D] border border-[#D4AF37]/50 hover:bg-[#D4AF37] hover:text-[#09090B] text-[#F3E5AB] text-xs font-extrabold transition-colors"
              >
                Calcular Cercanía
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {TEHUANTEPEC_ZONES.slice(0, 5).map((z) => (
                <button
                  key={z.label}
                  type="button"
                  onClick={() => {
                    setManualQuery(z.label);
                    handleManualZoneApply(z.label);
                  }}
                  className="px-2.5 py-1 rounded-full bg-[#09090B] border border-white/15 hover:border-[#D4AF37] text-[11px] text-[#E4E4E7] hover:text-[#F3E5AB] transition-colors"
                >
                  {z.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Grid de Barberías Ordenadas */}
      {enrichedShops.length === 0 ? (
        <div className="rounded-2xl bg-[#18181D] border border-white/[0.12] p-8 text-center text-sm text-[#A1A1AA]">
          No encontramos barberías con esa referencia. Prueba con otra colonia o restablece el filtro.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {enrichedShops.map(({ shop, distanceKm, hasSlotToday }, idx) => {
            const head = getHeadBarber(shop);
            const activeTeam = getActiveBarbers(shop);
            const isTopRecommended = idx === 0;
            const distanceText = distanceKm !== null ? formatDistanceLabel(distanceKm) : null;
            const isNearby = distanceKm !== null && distanceKm < 2;
            const minPrice = Math.min(...shop.services.map((s) => s.price));

            return (
              <article
                key={shop.slug}
                style={{ animationDelay: `${idx * 65}ms` }}
                className={`animate-card-entry rounded-2xl bg-[#18181D] border transition-all p-5 sm:p-6 flex flex-col justify-between gap-4 relative overflow-hidden ${
                  isTopRecommended
                    ? 'border-[#D4AF37]/65 shadow-gold-sm'
                    : 'border-white/[0.12] hover:border-[#D4AF37]/50'
                }`}
              >
                <div className="space-y-3">
                  {/* Badges superiores */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {distanceText ? (
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          isTopRecommended
                            ? 'bg-gold-imperial text-[#09090B]'
                            : isNearby
                            ? 'bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#F3E5AB]'
                            : 'bg-[#09090B] border border-white/20 text-[#E4E4E7]'
                        }`}
                      >
                        {isTopRecommended
                          ? `Top Recomendado • ${distanceText}`
                          : isNearby
                          ? `Cercana a ti • ${distanceText}`
                          : distanceText}
                      </span>
                    ) : (
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          isTopRecommended
                            ? 'bg-gold-imperial text-[#09090B]'
                            : 'bg-[#09090B] border border-[#D4AF37]/35 text-[#F3E5AB]'
                        }`}
                      >
                        {isTopRecommended ? 'Top Popularidad' : shop.neighborhood || 'Tehuantepec'}
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#E4E4E7]">
                      {shop.mode === 'barbershop' ? (
                        <>
                          <Users className="w-3 h-3 text-[#D4AF37]" />
                          <span>Equipo ({activeTeam.length})</span>
                        </>
                      ) : (
                        <>
                          <User className="w-3 h-3 text-[#D4AF37]" />
                          <span>Individual</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-display text-2xl font-bold uppercase text-[#F5EFE0] tracking-wide">
                      {shop.businessName}
                    </h4>
                    <p className="text-xs text-[#D4AF37] font-semibold mt-0.5">
                      {head.name} ({head.handle}) • Desde {formatCurrencyMXN(minPrice)}
                    </p>
                  </div>

                  <p className="text-xs text-[#A1A1AA] flex items-start gap-2 leading-relaxed">
                    <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>{shop.address}</span>
                  </p>

                  {/* Estado en vivo de disponibilidad */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#09090B] border border-white/[0.08] text-[11px]">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isOpenTodayNow && hasSlotToday ? 'bg-emerald-400' : 'bg-[#D4AF37]'
                      }`}
                    />
                    <span className="text-[#E4E4E7] font-medium">
                      {isOpenTodayNow && hasSlotToday
                        ? 'Abierto hoy • Silla disponible'
                        : 'Agenda abierta próximos días'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(`/b/${shop.slug}${targetHash}`)}
                  className="gold-shimmer w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gold-imperial text-[#09090B] text-xs sm:text-sm font-extrabold transition-transform active:scale-[0.98]"
                >
                  <CalendarCheck className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">
                    {ctaLabelPrefix} en {shop.businessName}
                  </span>
                  <ArrowRight className="w-4 h-4 relative z-10" />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
