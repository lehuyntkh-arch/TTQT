import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function fmtVnd(n: number | null | undefined | string): string {
  if (n === null || n === undefined || n === '') return '';
  const num = Number(n);
  if (!Number.isFinite(num)) return '';
  return num.toLocaleString('vi-VN');
}

export function fmtTy(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${(n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tỷ`;
  if (abs >= 1e6) return `${(n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr`;
  return fmtVnd(n);
}

export function fmtGio(t: number): string {
  const d = new Date(t);
  return `${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ${d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })}`;
}

export function fmtNgay(d: string | null | undefined): string {
  if (!d) return '';
  const parts = d.split('-');
  if (parts.length !== 3) return d;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function homNay(): string {
  return new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
}

export function khongDau(t: string | null | undefined): string {
  return String(t ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

export function parseVndDigits(s: string): number {
  return Number(String(s).replace(/\./g, ''));
}

export function trimStr(v: unknown): string {
  return String(v ?? '').trim();
}

export function vietHoaDau(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

export function taiVe(blob: Blob, tenFile: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = tenFile;
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10000);
}

export const VAI_LABEL: Record<'quan_tri' | 'chuyen_vien' | 'chi_xem', string> = {
  quan_tri: 'Quản trị',
  chuyen_vien: 'Chuyên viên, được quyết',
  chi_xem: 'Chỉ xem',
};

export function tinhMauPhu(hex: string): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#0b4a58';
  const r = Math.min(255, Math.round(parseInt(clean.slice(1, 3), 16) * 1.18 + 10));
  const g = Math.min(255, Math.round(parseInt(clean.slice(3, 5), 16) * 1.18 + 10));
  const b = Math.min(255, Math.round(parseInt(clean.slice(5, 7), 16) * 1.18 + 10));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}
