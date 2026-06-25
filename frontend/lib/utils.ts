import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// SQLite CURRENT_TIMESTAMP stores UTC as "YYYY-MM-DD HH:MM:SS" (no 'Z').
// Append 'Z' so JS parses it as UTC, then display in Bangkok time (GMT+7).
export function formatDateTime(sqliteStr: string): string {
  if (!sqliteStr) return '';
  const utc = sqliteStr.includes('T') ? sqliteStr : sqliteStr.replace(' ', 'T') + 'Z';
  return new Date(utc).toLocaleString(undefined, { timeZone: 'Asia/Bangkok' });
}

export function formatDate(sqliteStr: string): string {
  if (!sqliteStr) return '';
  const utc = sqliteStr.includes('T') ? sqliteStr : sqliteStr.replace(' ', 'T') + 'Z';
  return new Date(utc).toLocaleDateString(undefined, { timeZone: 'Asia/Bangkok' });
}
