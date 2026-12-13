// 3D-looking medal badges drawn in SVG (our own artwork, no image files).
import { Camera, Compass, Flag, Mountain, Quote, Scale, ShieldCheck, Sun, Sunrise, Waves, Lock } from 'lucide-react';

const ICONS = { flag: Flag, compass: Compass, quote: Quote, scale: Scale, camera: Camera, wave: Waves, peak: Mountain, sun: Sun, sunrise: Sunrise, shield: ShieldCheck };
const TIERS = {
  bronze: ['#FFD2B0', '#D07A44', '#7A3B17', '#4A220C'],
  silver: ['#FFFFFF', '#B9C8D3', '#6C7E8B', '#3B4A55'],
  gold: ['#FFF1BF', '#F4B73A', '#A4600B', '#5C3304'],
  turquoise: ['#D4FBFF', '#3DD6E6', '#0D7381', '#063B43'],
};

export default function Medal({ medal, size = 96 }) {
  const [hi, mid, low, edge] = TIERS[medal.tier] || TIERS.silver;
  const Icon = ICONS[medal.icon] || Flag;
  const id = `m-${medal.id}-${size}`;
  const locked = !medal.earned;
  const pct = medal.target ? medal.progress / medal.target : 0;
  return (
    <div className="relative inline-flex shrink-0" style={{ width: size, height: size * 1.18 }} title={`${medal.title}: ${medal.desc}`}>
      <svg viewBox="0 0 100 118" className="absolute inset-0 h-full w-full" aria-hidden style={locked ? { filter: 'grayscale(1) brightness(0.55)' } : undefined}>
        <defs>
          <radialGradient id={`${id}-face`} cx="35%" cy="28%" r="80%">
            <stop offset="0" stopColor={hi} /><stop offset="0.45" stopColor={mid} /><stop offset="1" stopColor={low} />
          </radialGradient>
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={hi} /><stop offset="0.5" stopColor={low} /><stop offset="1" stopColor={edge} />
          </linearGradient>
          <linearGradient id={`${id}-rib`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3DD6E6" /><stop offset="1" stopColor="#167C8A" />
          </linearGradient>
        </defs>
        <path d="M30 2 L46 2 L56 40 L40 46 Z" fill={`url(#${id}-rib)`} />
        <path d="M70 2 L54 2 L44 40 L60 46 Z" fill="#9B8CFF" />
        <ellipse cx="50" cy="104" rx="30" ry="5" fill="#000" opacity=".35" />
        <circle cx="50" cy="68" r="34" fill={`url(#${id}-rim)`} />
        <circle cx="50" cy="68" r="28" fill={`url(#${id}-face)`} />
        <path d="M27 58 A26 26 0 0 1 66 44" stroke="#fff" strokeOpacity=".55" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
      <div className="absolute left-1/2 flex -translate-x-1/2 items-center justify-center rounded-full" style={{ top: size * 0.4, width: size * 0.5, height: size * 0.5, color: locked ? '#9fb2bb' : edge }}>
        {locked ? <Lock size={size * 0.24} strokeWidth={2.4} /> : <Icon size={size * 0.28} strokeWidth={2.4} />}
      </div>
      {locked && medal.target > 1 && (
        <div className="absolute bottom-0 left-1/2 w-3/4 -translate-x-1/2 overflow-hidden rounded-full bg-night/80" style={{ height: Math.max(4, size * 0.05) }}>
          <div className="h-full rounded-full bg-brand" style={{ width: `${pct * 100}%` }} />
        </div>
      )}
    </div>
  );
}
