import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { SaasSession } from '../types';
import { bookingService } from './bookingService';

export const SAAS_SESSION_KEY = 'barber_saas_session';
export const SAAS_SESSION_EVENT = 'barberstudio:saas-session';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

interface JoinedShopRow {
  id?: string | null;
  slug: string;
  name?: string | null;
  business_name?: string | null;
  is_solo?: boolean | null;
  mode?: string | null;
  active?: boolean | null;
}

interface JoinedBarberRow {
  id: string;
  name: string;
  phone?: string | null;
  pin?: string | null;
  role: string;
  active: boolean;
  barbershop_id?: string | null;
  barbershop_slug: string;
  barbershops?: JoinedShopRow | JoinedShopRow[] | null;
}

export const authService = {
  getSession(): SaasSession | null {
    if (!isBrowser()) return null;
    try {
      const raw = window.localStorage.getItem(SAAS_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SaasSession>;
      if (!parsed.barberId || !parsed.barbershopSlug || !parsed.role) return null;
      return {
        barberId: parsed.barberId,
        barberName: parsed.barberName || 'Barbero',
        barberPhone: parsed.barberPhone || '',
        role: parsed.role === 'owner' ? 'owner' : 'barber',
        barbershopId: parsed.barbershopId,
        barbershopSlug: parsed.barbershopSlug,
        barbershopName: parsed.barbershopName || parsed.barbershopSlug,
        isSolo: Boolean(parsed.isSolo),
        loggedInAt: parsed.loggedInAt || new Date().toISOString(),
      };
    } catch {
      return null;
    }
  },

  saveSession(session: SaasSession): void {
    if (!isBrowser()) return;
    try {
      window.localStorage.setItem(SAAS_SESSION_KEY, JSON.stringify(session));
      window.dispatchEvent(new CustomEvent(SAAS_SESSION_EVENT, { detail: session }));
    } catch (err) {
      console.error('Error guardando sesión SaaS:', err);
    }
  },

  clearSession(): void {
    if (!isBrowser()) return;
    window.localStorage.removeItem(SAAS_SESSION_KEY);
    window.dispatchEvent(new CustomEvent(SAAS_SESSION_EVENT, { detail: null }));
  },

  subscribe(listener: (session: SaasSession | null) => void): () => void {
    if (!isBrowser()) return () => {};
    const handleStorage = (e: StorageEvent) => {
      if (e.key === SAAS_SESSION_KEY) {
        listener(this.getSession());
      }
    };
    const handleCustom = () => listener(this.getSession());
    window.addEventListener('storage', handleStorage);
    window.addEventListener(SAAS_SESSION_EVENT, handleCustom);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(SAAS_SESSION_EVENT, handleCustom);
    };
  },

  /**
   * Valida Teléfono (10 dígitos) + PIN (4 dígitos) contra public.barbers + barbershops en Supabase
   * (con respaldo en caché localStorage). Si coincide en más de una sucursal, retorna todas
   * para mostrar selector rápido de negocio antes de entrar.
   */
  async authenticateByPhoneAndPin(
    phoneInput: string,
    pinInput: string
  ): Promise<{ matches: SaasSession[] }> {
    const cleanPhone = phoneInput.replace(/\D/g, '');
    const cleanPin = pinInput.replace(/\D/g, '');

    if (cleanPhone.length !== 10) {
      throw new Error('Ingresa un número de teléfono válido de 10 dígitos.');
    }
    if (cleanPin.length !== 4) {
      throw new Error('Ingresa tu PIN numérico de 4 dígitos.');
    }

    const matchesMap = new Map<string, SaasSession>();
    const nowIso = new Date().toISOString();

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('barbers')
          .select(
            'id, name, phone, pin, role, active, barbershop_id, barbershop_slug, barbershops!inner(id, slug, name, business_name, is_solo, mode, active)'
          )
          .eq('phone', cleanPhone)
          .eq('pin', cleanPin)
          .eq('active', true);

        if (!error && Array.isArray(data)) {
          for (const row of data as unknown as JoinedBarberRow[]) {
            const shopObj = Array.isArray(row.barbershops)
              ? row.barbershops[0]
              : row.barbershops;
            const shopActive = shopObj?.active !== false;
            if (!shopObj || !shopActive) continue;

            const isOwner = row.role === 'owner' || row.role === 'Jefe / Master Barber';
            const isSolo = Boolean(shopObj.is_solo ?? shopObj.mode === 'individual');

            matchesMap.set(`${shopObj.slug}:${row.id}`, {
              barberId: row.id,
              barberName: row.name,
              barberPhone: row.phone || cleanPhone,
              role: isOwner ? 'owner' : 'barber',
              barbershopId: row.barbershop_id || shopObj.id || undefined,
              barbershopSlug: shopObj.slug,
              barbershopName: shopObj.name || shopObj.business_name || shopObj.slug,
              isSolo,
              loggedInAt: nowIso,
            });
          }
        }
      } catch {
        // Fallback hacia hidratación y lectura local
      }

      if (matchesMap.size === 0) {
        await bookingService.hydrateFromSupabase();
      }
    }

    // Respaldo y sincronización con perfiles cacheados / semillas iniciales (ej. Soberanos)
    if (matchesMap.size === 0) {
      const shops = bookingService.getBarbershops();
      for (const shop of shops) {
        if (shop.active === false) continue;
        const shopPhone = shop.phoneDisplay.replace(/\D/g, '').slice(0, 10);
        const shopPin = (shop.adminPin || '').replace(/\D/g, '').slice(0, 4);

        for (const barber of shop.barbers) {
          if (!barber.active) continue;
          const bPhone = (barber.phone || '').replace(/\D/g, '').slice(0, 10);
          const bPin = (barber.pin || '').replace(/\D/g, '').slice(0, 4);
          const isOwner =
            barber.accessRole === 'owner' || barber.role === 'Jefe / Master Barber';

          const directMatch = bPhone === cleanPhone && bPin === cleanPin;
          const ownerStudioFallback =
            isOwner && shopPhone === cleanPhone && shopPin === cleanPin;

          if (directMatch || ownerStudioFallback) {
            matchesMap.set(`${shop.slug}:${barber.id}`, {
              barberId: barber.id,
              barberName: barber.name,
              barberPhone: bPhone || cleanPhone,
              role: isOwner ? 'owner' : 'barber',
              barbershopId: shop.id,
              barbershopSlug: shop.slug,
              barbershopName: shop.businessName,
              isSolo: Boolean(shop.isSolo ?? shop.mode === 'individual'),
              loggedInAt: nowIso,
            });
          }
        }
      }
    }

    const matches = Array.from(matchesMap.values());
    if (matches.length === 0) {
      throw new Error('Teléfono o PIN incorrecto. Verifica tus 10 dígitos y tu PIN de 4 dígitos.');
    }

    if (matches.length === 1) {
      this.saveSession(matches[0]);
    }

    return { matches };
  },
};
