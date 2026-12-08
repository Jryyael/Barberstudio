import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Phone,
  Scissors,
  ShieldCheck,
  Store,
  User,
} from 'lucide-react';
import { authService } from '../services/authService';
import type { SaasSession, ToastMessage } from '../types';
import { formatPhone10 } from '../utils/dateUtils';

interface BarberLoginPageProps {
  existingSession: SaasSession | null;
  onAuthenticated: (session: SaasSession) => void;
  onLogout: () => void;
  onNavigate: (path: string) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}

export const BarberLoginPage: React.FC<BarberLoginPageProps> = ({
  existingSession,
  onAuthenticated,
  onLogout,
  onNavigate,
  onNotify,
}) => {
  const [phoneInput, setPhoneInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [branchMatches, setBranchMatches] = useState<SaasSession[] | null>(null);

  const cleanDigits = phoneInput.replace(/\D/g, '').slice(0, 10);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError('');

    if (cleanDigits.length !== 10) {
      setError('Ingresa tu teléfono de 10 dígitos.');
      return;
    }
    if (pinInput.replace(/\D/g, '').length !== 4) {
      setError('Ingresa tu PIN numérico de 4 dígitos.');
      return;
    }

    setIsLoading(true);
    try {
      const { matches } = await authService.authenticateByPhoneAndPin(cleanDigits, pinInput);
      if (matches.length === 1) {
        const chosen = matches[0];
        onNotify({
          type: 'success',
          title: `Bienvenido, ${chosen.barberName}`,
          description: `Entrando al panel de ${chosen.barbershopName}.`,
        });
        onAuthenticated(chosen);
      } else {
        setBranchMatches(matches);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Teléfono o PIN incorrecto.';
      setError(msg);
      onNotify({ type: 'error', title: 'Acceso denegado', description: msg });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectBranch = (session: SaasSession) => {
    authService.saveSession(session);
    onNotify({
      type: 'success',
      title: `Sucursal ${session.barbershopName} seleccionada`,
      description: `Sesión iniciada como ${session.barberName}.`,
    });
    onAuthenticated(session);
  };

  return (
    <section className="min-h-[82vh] py-12 sm:py-16 px-4 sm:px-6 bg-roman-relief flex items-center justify-center">
      <div className="w-full max-w-md space-y-5">
        {/* Sesión activa guardada */}
        {existingSession && !branchMatches && (
          <div className="rounded-2xl bg-[#121216] border border-[#D4AF37]/45 p-4 space-y-3 shadow-gold-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gold-imperial text-[#09090B] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#D4AF37]">
                    Sesión Activa Guardada
                  </p>
                  <p className="text-sm font-bold text-[#F5EFE0]">
                    {existingSession.barberName} • {existingSession.barbershopName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#09090B] border border-white/15 text-[11px] font-semibold text-[#A1A1AA] hover:text-white"
              >
                <LogOut className="w-3 h-3" />
                <span>Salir</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(`/${existingSession.barbershopSlug}/panel`)}
              className="gold-shimmer w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-xs uppercase tracking-wider"
            >
              <span className="relative z-10">
                Entrar a /{existingSession.barbershopSlug}/panel
              </span>
              <ArrowRight className="w-4 h-4 relative z-10" />
            </button>
          </div>
        )}

        <div className="rounded-3xl bg-[#121216] border border-[#D4AF37]/35 gold-filigree-border p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-[#09090B] border border-[#D4AF37]/45 flex items-center justify-center mx-auto text-[#D4AF37] shadow-gold-sm">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#D4AF37]">
              Acceso Único SaaS
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#F5EFE0]">
              {branchMatches ? 'Elige tu Sucursal' : 'Acceso Barberos'}
            </h1>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">
              {branchMatches
                ? 'Tu teléfono está vinculado a varias sucursales. Selecciona a cuál entrar.'
                : 'Ingresa tu teléfono (10 dígitos) y PIN de 4 dígitos para entrar a tu panel.'}
            </p>
          </div>

          {branchMatches ? (
            <div className="space-y-3">
              {branchMatches.map((match) => (
                <button
                  key={`${match.barbershopSlug}-${match.barberId}`}
                  type="button"
                  onClick={() => handleSelectBranch(match)}
                  className="w-full text-left rounded-2xl bg-[#09090B] border border-[#D4AF37]/35 hover:border-[#D4AF37] p-4 transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#18181D] border border-[#D4AF37]/30 text-[#D4AF37] flex items-center justify-center shrink-0">
                      {match.isSolo ? <User className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#F5EFE0] truncate">
                        {match.barbershopName}
                      </p>
                      <p className="text-xs text-[#A1A1AA] truncate">
                        {match.barberName} •{' '}
                        <span className="text-[#D4AF37] font-semibold uppercase">
                          {match.role === 'owner' ? 'Dueño / Admin' : 'Barbero'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#D4AF37] shrink-0 group-hover:translate-x-1 transition-transform" />
                </button>
              ))}

              <button
                type="button"
                onClick={() => setBranchMatches(null)}
                className="w-full py-2.5 text-xs font-semibold text-[#A1A1AA] hover:text-white"
              >
                Usar otro teléfono o PIN
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Teléfono (10 dígitos)</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={12}
                  value={formatPhone10(cleanDigits)}
                  onChange={(e) =>
                    setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="971-149-2300"
                  autoFocus
                  className="w-full rounded-xl bg-[#09090B] border border-white/15 focus:border-[#D4AF37] px-4 py-3 text-base text-white font-mono placeholder:text-zinc-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-[#A1A1AA] mb-1.5 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>PIN de Acceso (4 dígitos)</span>
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="w-full rounded-xl bg-[#09090B] border border-white/15 focus:border-[#D4AF37] px-4 py-3 text-center tracking-[0.5em] text-lg font-bold text-white font-mono placeholder:text-zinc-600 focus:outline-none"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="gold-shimmer w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gold-imperial text-[#09090B] font-extrabold text-sm shadow-gold disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin relative z-10" />
                    <span className="relative z-10">Validando acceso...</span>
                  </>
                ) : (
                  <>
                    <Scissors className="w-4 h-4 relative z-10" />
                    <span className="relative z-10">Entrar a mi Panel</span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-[#A1A1AA] pt-1">
                Demo Soberanos: Tel <span className="font-mono text-[#F3E5AB]">971-149-2300</span> •
                PIN <span className="font-mono text-[#F3E5AB]">2026</span>
              </p>
            </form>
          )}

          <div className="pt-4 border-t border-white/[0.1] flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('/registro')}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#09090B] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-xs font-bold text-[#F3E5AB] transition-colors"
            >
              <Store className="w-4 h-4 text-[#D4AF37]" />
              <span>¿Nuevo aquí? Registrar Barbería o Barbero</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center justify-center gap-1.5 text-xs text-[#A1A1AA] hover:text-white py-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al inicio</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
