import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Округление до 1 знака после запятой */
export function pct(value: number, digits = 1): string {
  if (!isFinite(value)) return "0";
  return value.toFixed(digits);
}

/** Доля части от целого в процентах */
export function ratio(part: number, total: number): number {
  if (!total) return 0;
  return (part / total) * 100;
}

export function formatDuration(sec: number): string {
  if (!sec || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("ru-RU").format(n);
}
