import React, { useState } from 'react';
import {
  CalendarCheck,
  Check,
  Copy,
  Crown,
  Home,
  Lock,
  Menu,
  Scissors,
  Store,
  Users,
  X,
} from 'lucide-react';
import { STUDIO_CONFIG } from '../config/services';
import { useTheme } from '../context/ThemeProvider';
import { buildBarbershopShareUrl, getHeadBarber } from '../services/bookingService';
import type { BarbershopProfile, SaasSession, ToastMessage } from '../types';
import { SmartImage } from './SmartImage';

interface NavbarProps {
  routeType: 'home' | 'shop' | 'client' | 'login' | 'register' | 'panel';
  stampsCount: number;
  studioProfile?: BarbershopProfile;
  saasSession?: SaasSession | null;
  onNavigate: (path: string) => void;
  onJumpToBooking?: () => void;
  onOpenRegister?: () => void;
  onNotify?: (toast: Omit<ToastMessage, 'id'>) => void;
}

const SHOP_NAV_LINKS = [
  { href: '#barberos-disponibles', label: 'Barberos' },
  { href: '#servicios-estudio', label: 'Servicios' },
  { href: '#encuentra-tu-flow', label: 'Asesor IA' },
  { href: '#pase-vip', label: 'Pase VIP' },
  { href: '#agenda-soberanos', label: 'Reservar' },
];

export const Navbar: React.FC<NavbarProps> = ({
  routeType,
  stampsCount,
  studioProfile,
  saasSession,
  onNavigate,
  onJumpToBooking,
  onOpenRegister,
  onNotify,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const { effectiveTheme } = useTheme();

  const headBarber = studioProfile ? getHeadBarber(studioProfile) : null;
  const shopLogoSrc =
    routeType === 'shop' ? effectiveTheme.logoUrl || studioProfile?.logoImage : undefined;

  const handleCopyShopLink = async () => {
    if (!studioProfile) return;
    const url = buildBarbershopShareUrl(studioProfile.slug);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      onNotify?.({
        type: 'success',
        title: 'Link único copiado',
        description: url,
      });
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      onNotify?.({ type: 'info', title: url });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/25 bg-[#09090B]/92 backdrop-blur-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Marca */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            setMobileOpen(false);
            onNavigate('/');
          }}
          className="flex items-center gap-2.5 group min-w-0"
        >
          <div className="w-9 h-9 rounded-lg bg-[#121216] border border-[#D4AF37]/45 flex items-center justify-center group-hover:bg-gold-imperial transition-all shrink-0 shadow-gold-sm overflow-hidden">
            {shopLogoSrc ? (
              <SmartImage
                src={shopLogoSrc}
                alt={studioProfile?.businessName || 'Logo'}
                fallbackLabel="BS"
                className="w-full h-full object-cover"
              />
            ) : (
              <Scissors className="w-4 h-4 text-[#D4AF37] group-hover:text-[#09090B] transition-colors" />
            )}
          </div>
          <div className="min-w-0">
            <span className="font-display text-lg sm:text-xl font-bold tracking-[0.14em] text-[#F5EFE0] block leading-none truncate uppercase">
              {routeType === 'shop' && studioProfile ? (
                <span className="text-gold-gradient">{studioProfile.businessName}</span>
              ) : (
                <>
                  BARBER <span className="text-gold-gradient">STUDIO</span>
                </>
              )}
            </span>
            <span className="text-[10px] uppercase tracking-[0.15em] text-[#A1A1AA] block truncate mt-0.5">
              {(routeType === 'shop' || routeType === 'panel') && studioProfile && headBarber
                ? `${effectiveTheme.slogan || studioProfile.sede} • ${headBarber.handle}`
                : routeType === 'client'
                ? 'Portal de Clientes'
                : routeType === 'login'
                ? 'Acceso Barberos'
                : routeType === 'register'
                ? 'Alta Multi-Tenant'
                : 'Plataforma Imperial'}
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        {routeType === 'shop' && (
          <nav className="hidden lg:flex items-center gap-5" aria-label="Navegación de barbería">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-[#F3E5AB] transition-colors"
            >
              <Home className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Inicio</span>
            </button>
            {SHOP_NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-[#F3E5AB] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        {routeType === 'home' && (
          <nav className="hidden lg:flex items-center gap-6" aria-label="Navegación de plataforma">
            <a
              href="#barberias-activas"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-[#F3E5AB] transition-colors"
            >
              Barberías Activas
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/cliente')}
              className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-[#F3E5AB] transition-colors"
            >
              Portal Clientes
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate(saasSession ? `/${saasSession.barbershopSlug}/panel` : '/login')
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F3E5AB] hover:text-white transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{saasSession ? 'Mi Panel' : 'Acceso Barberos'}</span>
            </button>
          </nav>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {routeType === 'shop' && studioProfile && (
            <>
              <button
                type="button"
                onClick={handleCopyShopLink}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#121216] border border-[#D4AF37]/30 hover:border-[#D4AF37] text-xs font-semibold text-[#F3E5AB] transition-colors"
                title="Copiar link único de esta barbería"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copiado' : 'Copiar Link'}</span>
              </button>

              <a
                href="#pase-vip"
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#121216] border border-[#D4AF37]/25 hover:border-[#D4AF37] text-xs font-semibold text-[#E4E4E7] transition-colors"
                title="Tu tarjeta de cliente frecuente"
              >
                <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>
                  {stampsCount}/{STUDIO_CONFIG.loyalty.targetStamps}
                </span>
              </a>

              {onJumpToBooking && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onJumpToBooking();
                  }}
                  className="gold-shimmer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gold-imperial text-[#09090B] font-extrabold text-xs sm:text-sm tracking-wide transition-all shadow-gold active:scale-[0.98]"
                >
                  <CalendarCheck className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">Agendar Cita</span>
                </button>
              )}
            </>
          )}

          {routeType === 'home' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate('/cliente');
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#121216] border border-[#D4AF37]/30 hover:border-[#D4AF37] text-xs font-bold text-[#F3E5AB]"
              >
                <Users className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Soy Cliente</span>
              </button>
              {onOpenRegister && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenRegister();
                  }}
                  className="gold-shimmer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gold-imperial text-[#09090B] font-extrabold text-xs sm:text-sm tracking-wide transition-all shadow-gold"
                >
                  <Store className="w-4 h-4 relative z-10" />
                  <span className="relative z-10">Registrar Barbería</span>
                </button>
              )}
            </>
          )}

          {(routeType === 'client' ||
            routeType === 'login' ||
            routeType === 'register' ||
            routeType === 'panel') && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('/');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#121216] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-xs font-bold text-[#F3E5AB] transition-colors"
            >
              <Home className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Inicio</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            className="lg:hidden inline-flex p-2 rounded-lg bg-[#121216] border border-[#D4AF37]/30 text-[#F3E5AB]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#D4AF37]/20 bg-[#09090B] px-4 py-4 space-y-1.5">
          {routeType === 'shop' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate('/');
                }}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider text-[#F3E5AB] hover:bg-[#121216]"
              >
                Inicio (Plataforma)
              </button>
              {studioProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    handleCopyShopLink();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider text-[#E4E4E7] hover:bg-[#121216]"
                >
                  Copiar Link de esta Barbería
                </button>
              )}
              {SHOP_NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider text-[#E4E4E7] hover:bg-[#121216] hover:text-[#F3E5AB] transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </>
          )}

          {routeType === 'home' && (
            <>
              <a
                href="#barberias-activas"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider text-[#E4E4E7] hover:bg-[#121216]"
              >
                Barberías Activas
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate('/cliente');
                }}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider text-[#F3E5AB] hover:bg-[#121216]"
              >
                Soy Cliente / Explorar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate(saasSession ? `/${saasSession.barbershopSlug}/panel` : '/login');
                }}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider text-[#E4E4E7] hover:bg-[#121216]"
              >
                {saasSession ? 'Ir a Mi Panel' : 'Acceso Barberos (/login)'}
              </button>
            </>
          )}

          {(routeType === 'client' ||
            routeType === 'login' ||
            routeType === 'register' ||
            routeType === 'panel') && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('/');
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold uppercase tracking-wider text-[#F3E5AB] hover:bg-[#121216]"
            >
              Inicio
            </button>
          )}
        </div>
      )}
    </header>
  );
};
