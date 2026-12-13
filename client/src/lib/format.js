export function timeAgo(iso) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24); if (d < 31) return `${d} day${d > 1 ? 's' : ''} ago`;
  const mo = Math.round(d / 30); if (mo < 12) return `${mo} month${mo > 1 ? 's' : ''} ago`;
  return `${Math.round(mo / 12)} y ago`;
}

export const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtUZS = (n) => `${new Intl.NumberFormat('en-US').format(n).replace(/,/g, ' ')} UZS`;

export const TYPE_LABEL = { resort: 'Resort', hostel: 'Hostel', guesthouse: 'Guesthouse', camp: 'Camp', activity: 'Activity' };
export const SOURCE_LABEL = { google_maps: 'Google Maps', telegram: 'Telegram group', yandex_maps: 'Yandex Maps', '1true': '1True' };

import { Ban, Car, Construction, Droplets, Route, Snowflake, Sun, Users } from 'lucide-react';

export const CROWD = {
  quiet: { label: 'Quiet', icon: Users, dot: 'bg-emerald-500', cls: 'bg-emerald-50 text-emerald-800' },
  moderate: { label: 'Moderate', icon: Users, dot: 'bg-amber-500', cls: 'bg-amber-50 text-amber-800' },
  busy: { label: 'Busy', icon: Users, dot: 'bg-rose-500', cls: 'bg-rose-50 text-rose-800' },
};
export const WATER = {
  clean: { label: 'Water clean', icon: Droplets }, warm: { label: 'Water warm', icon: Sun }, cold: { label: 'Water cold', icon: Snowflake },
  closed: { label: 'Pool or beach closed', icon: Ban }, none: null,
};
export const ROAD = {
  good: { label: 'Road good', icon: Route }, bumpy: { label: 'Road bumpy', icon: Construction }, traffic: { label: 'Traffic', icon: Car }, closed: { label: 'Road closed', icon: Ban },
};

export function mmss(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
