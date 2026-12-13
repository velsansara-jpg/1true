import { useEffect } from 'react';
import { CROWD, ROAD, WATER } from '../lib/format';
import { BadgeCheck, CircleSlash, Loader2, ShieldCheck, Star, X } from 'lucide-react';

export function Stars({ value, size = 14, onChange }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size}
          onClick={onChange ? () => onChange(i) : undefined}
          className={`${i <= value ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-slate-600'} ${onChange ? 'cursor-pointer hover:scale-110 transition-transform' : ''}`} />
      ))}
    </span>
  );
}

export function Avatar({ name, color, size = 36 }) {
  const initials = name.split(' ').map((w) => w[0]).filter((c) => /[A-Za-zА-Яа-я]/.test(c)).slice(0, 2).join('');
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: color || '#3DD6E6', fontSize: size * 0.38 }}>{initials}</span>
  );
}

export function TrustScore({ score, size = 'md' }) {
  if (score == null) {
    return <span className="chip bg-surface-2 text-ink-soft"><CircleSlash size={12} /> Not verified</span>;
  }
  const tone = score >= 8.5 ? 'bg-brand text-on-brand' : score >= 7 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-amber-400/15 text-amber-300';
  if (size === 'lg') {
    return (
      <div className={`inline-flex flex-col items-center justify-center rounded-2xl px-4 py-2.5 ${tone}`}>
        <span className="font-display text-4xl font-bold leading-none tabular-nums">{score.toFixed(1)}</span>
        <span className="mt-1 text-xs font-medium opacity-80">Trust score</span>
      </div>
    );
  }
  return <span className={`chip ${tone} tabular-nums`}><ShieldCheck size={12} /> {score.toFixed(1)}</span>;
}

export function QrVerified() {
  return <span className="chip bg-brand-soft text-brand"><BadgeCheck size={12} /> QR verified</span>;
}

export function Spinner({ label = 'Loading…' }) {
  return <div className="flex items-center justify-center gap-2 py-16 text-muted"><Loader2 className="animate-spin" size={18} /> {label}</div>;
}

export function ErrorBox({ children }) {
  if (!children) return null;
  return <div className="rounded-xl border border-rose-400/30 bg-flag-soft px-4 py-3 text-sm text-flag">{children}</div>;
}

export function Modal({ open, onClose, title, children, width = 520 }) {
  useEffect(() => {
    if (!open) return;
    const f = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-night/70 p-6 backdrop-blur-sm" onMouseDown={onClose}>
      <div className="card animate-pop max-h-[90vh] w-full overflow-y-auto p-6 shadow-2xl" style={{ maxWidth: width }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-paper cursor-pointer" aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${value === o.value ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-surface text-ink-soft hover:bg-paper'}`}>
          {o.icon && <o.icon size={15} className="mr-1.5 inline -mt-0.5" />}{o.dot && <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${o.dot}`} />}{o.label}
        </button>
      ))}
    </div>
  );
}

export function StatusChips({ crowd, water, road }) {
  const c = CROWD[crowd], w = WATER[water], r = ROAD[road];
  return (
    <div className="flex flex-wrap gap-1.5">
      {c && <span className={`chip ${c.cls}`}><span className={`h-2 w-2 rounded-full ${c.dot}`} />{c.label}</span>}
      {w && <span className="chip bg-sky-400/12 text-sky-300"><w.icon size={12} />{w.label}</span>}
      {r && <span className="chip bg-surface-2 text-ink-soft"><r.icon size={12} />{r.label}</span>}
    </div>
  );
}

// Signature element: the proof behind every verified review, shaped like a ticket stub.
export function ProofStamp({ proof, size = 'sm' }) {
  if (!proof) return null;
  const t = new Date(proof.checkedInAt);
  const when = t.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const big = size === 'lg';
  const items = [
    ['Checked in with live code', when],
    ['Distance from reception', proof.locationMode === 'demo' ? 'demo location' : `${proof.distanceM} m`],
    ['Time on site before writing', `${proof.minutesOnSite} min`],
  ];
  return (
    <div className={`ticket relative grid grid-cols-3 items-center gap-x-4 gap-y-1 sm:grid-cols-[auto_1fr_1fr_1fr] sm:gap-x-5 rounded-xl bg-brand-soft text-brand ${big ? 'px-6 py-4' : 'px-4 py-2.5'}`}>
      <svg viewBox="0 0 24 24" className={`hidden sm:block ${big ? 'h-8 w-8' : 'h-5 w-5'}`} aria-hidden>
        <circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.2 2.2" />
        <path d="M7.5 12.4l3 3 6-6.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <div className={`${big ? 'text-xs' : 'text-[11px]'} text-brand/70`}>{k}</div>
          <div className={`${big ? 'text-base' : 'text-[13px]'} truncate font-semibold tabular-nums`}>{v}</div>
        </div>
      ))}
    </div>
  );
}
