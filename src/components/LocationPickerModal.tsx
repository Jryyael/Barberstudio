import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import type { ToastMessage } from '../types';
import {
  DEFAULT_CENTER_COORDS,
  buildLatLngGoogleMapsUrl,
  extractCoordsFromGoogleMapsUrl,
  isValidGoogleMapsLink,
  reverseGeocodeNominatim,
  type GeoCoordinates,
} from '../utils/geoUtils';

export interface LocationSelectionValue {
  address: string;
  sede?: string;
  neighborhood?: string;
  coordinates?: GeoCoordinates;
  googleMapsUrl?: string;
}

interface LocationPickerModalProps {
  isOpen: boolean;
  initialCoords?: GeoCoordinates;
  initialAddress?: string;
  onClose: () => void;
  onConfirm: (result: {
    coordinates: GeoCoordinates;
    address: string;
    city: string;
    neighborhood: string;
    googleMapsUrl: string;
  }) => void;
  onNotify?: (toast: Omit<ToastMessage, 'id'>) => void;
}

const GOLD_PIN_HTML = `
  <div style="
    width: 34px;
    height: 34px;
    border-radius: 9999px 9999px 9999px 0;
    transform: rotate(-45deg);
    background: linear-gradient(135deg, #F3E5AB 0%, #D4AF37 55%, #AA7C11 100%);
    border: 2.5px solid #09090B;
    box-shadow: 0 8px 20px rgba(0,0,0,0.65);
    display: flex;
    align-items: center;
    justify-content: center;
  ">
    <div style="
      width: 10px;
      height: 10px;
      border-radius: 9999px;
      background: #09090B;
      transform: rotate(45deg);
    "></div>
  </div>
`;

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  isOpen,
  initialCoords,
  initialAddress,
  onClose,
  onConfirm,
  onNotify,
}) => {
  const mapHostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [pinCoords, setPinCoords] = useState<GeoCoordinates>(
    initialCoords || DEFAULT_CENTER_COORDS
  );
  const [resolvedAddress, setResolvedAddress] = useState<string>(initialAddress || '');
  const [resolvedCity, setResolvedCity] = useState<string>('');
  const [resolvedNeighborhood, setResolvedNeighborhood] = useState<string>('');
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);

  const lookupCoords = async (coords: GeoCoordinates) => {
    setPinCoords(coords);
    setIsGeocoding(true);
    try {
      const geo = await reverseGeocodeNominatim(coords.lat, coords.lng);
      setResolvedAddress(geo.address);
      setResolvedCity(geo.city);
      setResolvedNeighborhood(geo.neighborhood);
    } finally {
      setIsGeocoding(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const startCoords = initialCoords || DEFAULT_CENTER_COORDS;
    setPinCoords(startCoords);
    if (!initialAddress) {
      void lookupCoords(startCoords);
    } else {
      setResolvedAddress(initialAddress);
    }
  }, [isOpen, initialCoords, initialAddress]);

  useEffect(() => {
    if (!isOpen || !mapHostRef.current) return;

    const start = initialCoords || DEFAULT_CENTER_COORDS;
    const map = L.map(mapHostRef.current, {
      center: [start.lat, start.lng],
      zoom: 16,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const goldIcon = L.divIcon({
      className: 'barber-gold-pin',
      html: GOLD_PIN_HTML,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
    });

    const marker = L.marker([start.lat, start.lng], {
      draggable: true,
      icon: goldIcon,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      void lookupCoords({ lat: pos.lat, lng: pos.lng });
    });

    map.on('click', (evt: L.LeafletMouseEvent) => {
      const next = { lat: evt.latlng.lat, lng: evt.latlng.lng };
      marker.setLatLng([next.lat, next.lng]);
      void lookupCoords(next);
    });

    mapRef.current = map;
    markerRef.current = marker;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [isOpen]);

  const handleMoveToCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify?.({
        type: 'warning',
        title: 'GPS no disponible',
        description: 'Tu navegador no soporta geolocalización. Arrastra el pin manualmente.',
      });
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (mapRef.current && markerRef.current) {
          mapRef.current.setView([next.lat, next.lng], 17, { animate: true });
          markerRef.current.setLatLng([next.lat, next.lng]);
        }
        void lookupCoords(next);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        onNotify?.({
          type: 'warning',
          title: 'Permiso de ubicación denegado',
          description: 'Puedes tocar cualquier punto del mapa para mover el pin.',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  if (!isOpen) return null;

  const verifyMapsUrl = buildLatLngGoogleMapsUrl(pinCoords.lat, pinCoords.lng);

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Seleccionar ubicación exacta en mapa"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#121216] border border-[#D4AF37]/45 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#09090B] border-b border-[#D4AF37]/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <MapIcon className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <div className="min-w-0">
              <h4 className="font-display text-base sm:text-lg font-bold uppercase text-[#F5EFE0] truncate">
                Ajustar Ubicación Exacta
              </h4>
              <p className="text-[11px] text-[#A1A1AA] truncate">
                Toca el mapa o arrastra el pin dorado hasta la puerta de tu local
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar mapa"
            className="p-2 rounded-lg bg-[#18181D] border border-white/15 text-[#A1A1AA] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mapa Interactivo */}
        <div className="relative w-full h-64 sm:h-80 bg-[#09090B]">
          <div ref={mapHostRef} className="w-full h-full z-10" />
          <button
            type="button"
            onClick={handleMoveToCurrentGps}
            disabled={isLocating}
            className="absolute top-3 right-3 z-[450] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#09090B]/95 border border-[#D4AF37]/60 text-xs font-bold text-[#F3E5AB] shadow-lg hover:border-[#D4AF37] disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D4AF37]" />
            ) : (
              <Navigation className="w-3.5 h-3.5 text-[#D4AF37]" />
            )}
            <span>{isLocating ? 'Localizando...' : 'Ir a mi GPS'}</span>
          </button>
        </div>

        {/* Vista previa dirección + Google Maps verification */}
        <div className="p-4 sm:p-5 space-y-3.5 bg-[#121216]">
          <div className="rounded-xl bg-[#09090B] border border-white/10 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#D4AF37]">
                Dirección detectada
              </span>
              <span className="font-mono text-[10px] text-[#A1A1AA]">
                {pinCoords.lat.toFixed(5)}, {pinCoords.lng.toFixed(5)}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#F5EFE0] leading-snug flex items-center gap-2">
              {isGeocoding && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D4AF37] shrink-0" />}
              <span>
                {resolvedAddress ||
                  `${pinCoords.lat.toFixed(5)}, ${pinCoords.lng.toFixed(5)}`}
              </span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={verifyMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#09090B] border border-[#D4AF37]/40 hover:border-[#D4AF37] text-xs font-bold text-[#F3E5AB] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Abrir Google Maps para verificar</span>
            </a>

            <button
              type="button"
              onClick={() => {
                onConfirm({
                  coordinates: pinCoords,
                  address:
                    resolvedAddress ||
                    `Ubicación GPS (${pinCoords.lat.toFixed(5)}, ${pinCoords.lng.toFixed(5)})`,
                  city: resolvedCity,
                  neighborhood: resolvedNeighborhood,
                  googleMapsUrl: verifyMapsUrl,
                });
                onClose();
              }}
              className="gold-shimmer flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm shadow-gold"
            >
              <CheckCircle2 className="w-4 h-4 relative z-10" />
              <span className="relative z-10">Confirmar ubicación</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface LocationSelectorFieldProps {
  address: string;
  neighborhood?: string;
  sede?: string;
  coordinates?: GeoCoordinates;
  googleMapsUrl?: string;
  onChange: (patch: LocationSelectionValue) => void;
  onNotify?: (toast: Omit<ToastMessage, 'id'>) => void;
}

export const LocationSelectorField: React.FC<LocationSelectorFieldProps> = ({
  address,
  neighborhood,
  sede,
  coordinates,
  googleMapsUrl,
  onChange,
  onNotify,
}) => {
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);

  const handleUseCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify?.({
        type: 'warning',
        title: 'GPS no soportado',
        description: 'Usa "Seleccionar en Mapa" o pega tu enlace de Google Maps.',
      });
      return;
    }

    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const mapsLink = buildLatLngGoogleMapsUrl(lat, lng);
        const geo = await reverseGeocodeNominatim(lat, lng);

        onChange({
          coordinates: { lat, lng },
          googleMapsUrl: mapsLink,
          address: geo.address || address,
          neighborhood: geo.neighborhood || neighborhood,
          sede: geo.city || sede,
        });
        setIsLocatingGps(false);
        onNotify?.({
          type: 'success',
          title: 'Ubicación GPS capturada',
          description: geo.address,
        });
      },
      () => {
        setIsLocatingGps(false);
        onNotify?.({
          type: 'warning',
          title: 'No se pudo acceder al GPS',
          description: 'Autoriza la ubicación o selecciona tu local en el mapa interactivo.',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleMapsUrlChange = (rawUrl: string) => {
    const extracted = extractCoordsFromGoogleMapsUrl(rawUrl);
    onChange({
      address,
      googleMapsUrl: rawUrl,
      ...(extracted ? { coordinates: extracted } : {}),
    });
  };

  const hasVerifiedMapPin = Boolean(
    (coordinates && Number.isFinite(coordinates.lat)) ||
      (googleMapsUrl && isValidGoogleMapsLink(googleMapsUrl))
  );

  return (
    <div className="space-y-3 rounded-2xl bg-[#09090B] border border-[#D4AF37]/30 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D4AF37] flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" />
          <span>Ubicación &amp; Google Maps *</span>
        </span>
        {hasVerifiedMapPin && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-bold text-emerald-300">
            <CheckCircle2 className="w-3 h-3" />
            <span>Pin Maps listo</span>
          </span>
        )}
      </div>

      {/* Opciones rápidas a) GPS y b) Mapa Interactivo */}
      <div className="grid sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleUseCurrentGps}
          disabled={isLocatingGps}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-xs shadow-gold-sm transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {isLocatingGps ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Navigation className="w-4 h-4" />
          )}
          <span>{isLocatingGps ? 'Obteniendo GPS...' : 'Usar mi ubicación actual (GPS)'}</span>
        </button>

        <button
          type="button"
          onClick={() => setIsMapOpen(true)}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#18181D] border border-[#D4AF37]/45 hover:border-[#D4AF37] text-[#F3E5AB] font-bold text-xs transition-colors"
        >
          <MapIcon className="w-4 h-4 text-[#D4AF37]" />
          <span>Seleccionar en Mapa</span>
        </button>
      </div>

      {/* Referencia corta o dirección detectada */}
      <div>
        <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1">
          Dirección o referencia corta *
        </label>
        <input
          type="text"
          value={address}
          onChange={(e) => onChange({ address: e.target.value })}
          placeholder="Ej. Junto al Hotel Donaji, Barrio Laborio"
          className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none"
        />
      </div>

      {/* Opción c) Pegar link de Google Maps */}
      <div>
        <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1 flex items-center gap-1">
          <Link2 className="w-3 h-3 text-[#D4AF37]" />
          <span>Link de Google Maps (opcional — si ya lo copiaste)</span>
        </label>
        <input
          type="url"
          value={googleMapsUrl || ''}
          onChange={(e) => handleMapsUrlChange(e.target.value)}
          placeholder="https://maps.app.goo.gl/... o https://google.com/maps/..."
          className="w-full rounded-xl bg-[#18181D] border border-white/15 focus:border-[#D4AF37] px-3 py-2 text-xs text-white placeholder:text-zinc-600 focus:outline-none"
        />
      </div>

      <LocationPickerModal
        isOpen={isMapOpen}
        initialCoords={coordinates}
        initialAddress={address}
        onClose={() => setIsMapOpen(false)}
        onConfirm={(res) => {
          onChange({
            coordinates: res.coordinates,
            address: res.address,
            neighborhood: res.neighborhood || neighborhood,
            sede: res.city || sede,
            googleMapsUrl: res.googleMapsUrl,
          });
          onNotify?.({
            type: 'success',
            title: 'Ubicación confirmada en el mapa',
            description: res.address,
          });
        }}
        onNotify={onNotify}
      />
    </div>
  );
};
