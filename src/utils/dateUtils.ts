/**
 * Utilidades de fecha y hora en zona local (sin desfases UTC).
 */

export function getLocalTodayISO(): string {
  const now = new Date();
  return toLocalISODate(now);
}

export function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalISODate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDaysISO(isoDate: string, days: number): string {
  const d = parseLocalISODate(isoDate);
  d.setDate(d.getDate() + days);
  return toLocalISODate(d);
}

export function isPastDate(isoDate: string): boolean {
  return isoDate < getLocalTodayISO();
}

export function isWeekdayClosed(isoDate: string, closedWeekdays: number[]): boolean {
  const day = parseLocalISODate(isoDate).getDay();
  return closedWeekdays.includes(day);
}

export function timeToMinutes(time24: string): number {
  const [hours, minutes] = time24.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function isPastTimeToday(isoDate: string, time24: string, bufferMinutes = 20): boolean {
  const today = getLocalTodayISO();
  if (isoDate < today) return true;
  if (isoDate > today) return false;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return timeToMinutes(time24) <= currentMinutes + bufferMinutes;
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${suffix}`;
}

const WEEKDAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const WEEKDAYS_FULL_ES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];
const MONTHS_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];
const MONTHS_FULL_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function formatDateChip(isoDate: string): {
  weekday: string;
  dayNumber: string;
  month: string;
  isToday: boolean;
} {
  const d = parseLocalISODate(isoDate);
  const today = getLocalTodayISO();
  return {
    weekday: WEEKDAYS_ES[d.getDay()],
    dayNumber: String(d.getDate()).padStart(2, '0'),
    month: MONTHS_SHORT_ES[d.getMonth()],
    isToday: isoDate === today,
  };
}

export function formatDateHuman(isoDate: string): string {
  const d = parseLocalISODate(isoDate);
  const weekday = WEEKDAYS_FULL_ES[d.getDay()];
  const day = d.getDate();
  const month = MONTHS_FULL_ES[d.getMonth()];
  return `${weekday} ${day} de ${month}, ${d.getFullYear()}`;
}

export function formatCurrencyMXN(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPhone10(digits: string): string {
  const clean = digits.replace(/\D/g, '').slice(0, 10);
  if (clean.length <= 3) return clean;
  if (clean.length <= 6) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  return `${clean.slice(0, 3)}-${clean.slice(3, 6)}-${clean.slice(6)}`;
}
