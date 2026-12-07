import type { Currency, Receipt } from '@/features/receipts/types/receipt';

const DAY = 86_400_000;

export function startOfDay(d: Date): Date {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

export function addDays(d: Date, days: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + days);
  return c;
}

export function addMonths(d: Date, months: number): Date {
  const c = new Date(d);
  c.setMonth(c.getMonth() + months);
  return c;
}

/** The return window closes at the end of the deadline day. */
export function computeReturnDeadline(purchaseDate: string, returnDays: number): string | null {
  if (returnDays <= 0) return null;
  const end = addDays(startOfDay(new Date(purchaseDate)), returnDays);
  end.setHours(23, 59, 0, 0);
  return end.toISOString();
}

export function computeWarrantyExpiration(purchaseDate: string, warrantyMonths: number): string | null {
  if (warrantyMonths <= 0) return null;
  return addMonths(startOfDay(new Date(purchaseDate)), warrantyMonths).toISOString();
}

/** Whole calendar days from today to the date (0 = today, negative = past). */
export function daysUntil(iso: string, now = new Date()): number {
  return Math.round((startOfDay(new Date(iso)).getTime() - startOfDay(now).getTime()) / DAY);
}

export function isReturnOpen(r: Receipt, now = new Date()): boolean {
  return !!r.returnDeadline && new Date(r.returnDeadline).getTime() > now.getTime();
}

/** Fraction of the return window already used, 0..1. */
export function returnProgress(r: Receipt, now = new Date()): number {
  if (!r.returnDeadline) return 1;
  const start = new Date(r.purchaseDate).getTime();
  const end = new Date(r.returnDeadline).getTime();
  return Math.min(1, Math.max(0, (now.getTime() - start) / (end - start)));
}

export function warrantyProgress(r: Receipt, now = new Date()): number {
  if (!r.warrantyExpiration) return 1;
  const start = new Date(r.purchaseDate).getTime();
  const end = new Date(r.warrantyExpiration).getTime();
  return Math.min(1, Math.max(0, (now.getTime() - start) / (end - start)));
}

export type Urgency = 'safe' | 'soon' | 'critical';

export function returnUrgency(days: number): Urgency {
  if (days <= 2) return 'critical';
  if (days <= 7) return 'soon';
  return 'safe';
}

export function formatDaysLeft(days: number): string {
  if (days <= 0) return 'Today';
  if (days === 1) return '1 day';
  return `${days} days`;
}

export function formatWarrantyLeft(iso: string, now = new Date()): string {
  const days = daysUntil(iso, now);
  if (days < 0) return 'Expired';
  if (days < 60) return days === 1 ? '1 day left' : `${days} days left`;
  const end = new Date(iso);
  let months = (end.getFullYear() - now.getFullYear()) * 12 + (end.getMonth() - now.getMonth());
  if (end.getDate() < now.getDate()) months -= 1;
  if (months >= 24 && months % 12 === 0) return `${months / 12} years left`;
  return `${months} months left`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

const SYMBOLS: Record<Currency, string> = { EUR: '€', USD: '$', GBP: '£' };

export function formatMoney(amount: number, currency: Currency): string {
  return `${SYMBOLS[currency]}${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
