import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgePercent, Info, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { fmtDate, fmtUZS, TYPE_LABEL } from '../lib/format';
import { ErrorBox, Spinner, TrustScore } from '../components/ui';
import Cover from '../components/Cover';

function PassCard({ pass, onFreeze }) {
  const pct = pass.daysLeft / pass.daysTotal;
  const [a, b] = pass.colors;
  const [days, setDays] = useState(7);
  const [err, setErr] = useState(null);
  async function freeze() {
    setErr(null);
    try { await api('/pass/freeze', { method: 'POST', body: { days } }); onFreeze(); } catch (e) { setErr(e.message); }
  }
  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl p-7 text-[#08121a] shadow-[0_30px_60px_-30px_rgba(61,214,230,0.6)]" style={{ background: `linear-gradient(135deg, ${a} 0%, ${b} 100%)` }}>
        <svg viewBox="0 0 400 200" className="pointer-events-none absolute -right-10 -top-6 h-56 opacity-25" aria-hidden>
          <path d="M0 160 L80 70 L140 120 L220 30 L300 110 L360 60 L420 120 V200 H0Z" fill="#08121a" />
        </svg>
        <div className="relative flex items-start justify-between">
          <div>
            <div className="font-display text-sm font-bold opacity-75">My 1True Pass</div>
            <div className="mt-1 font-display text-6xl font-extrabold leading-none tracking-tight">{pass.daysLeft}<span className="ml-2 text-2xl">days left</span></div>
          </div>
          <span className="rounded-full bg-[#08121a] px-3 py-1 text-xs font-bold text-white">{pass.planTitle}</span>
        </div>
        <div className="relative mt-8 h-2 overflow-hidden rounded-full bg-[#08121a]/20"><div className="h-full rounded-full bg-[#08121a]" style={{ width: `${pct * 100}%` }} /></div>
        <div className="relative mt-3 flex justify-between text-sm font-semibold opacity-75"><span>Since {fmtDate(pass.startedAt)}</span><span>Until {fmtDate(pass.expiresAt)}</span></div>
      </div>
      <div className="card p-5">
        <div className="flex items-center justify-between">
          <div><div className="font-semibold">Freeze days</div><div className="text-sm text-muted">{pass.freezeTotal ? `${pass.freezeLeft} of ${pass.freezeTotal} left. Pause the Pass if you’re ill or away; the end date moves later.` : 'This plan has no freeze days.'}</div></div>
          {pass.freezeLeft > 0 && (
            <div className="flex items-center gap-2">
              <input type="number" min="1" max={pass.freezeLeft} value={days} onChange={(e) => setDays(e.target.value)} className="input !w-20" aria-label="Days to freeze" />
              <button onClick={freeze} className="btn-ghost">Freeze</button>
            </div>
          )}
        </div>
        <ErrorBox>{err}</ErrorBox>
      </div>
    </div>
  );
}

export default function Pass() {
  const { data, error, reload } = useApi('/pass');
  const [plan, setPlan] = useState('season');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  if (error) return <div className="mx-auto max-w-3xl px-6 py-16"><ErrorBox>{error}</ErrorBox></div>;
  if (!data) return <Spinner />;

  async function activate() {
    setBusy(true); setErr(null);
    try { await api('/pass/activate', { method: 'POST', body: { plan } }); reload(); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  async function cancel() { await api('/pass/cancel', { method: 'POST' }); reload(); }
  const best = Math.max(...data.partners.map((p) => p.passPercent || 0));

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="grid grid-cols-[1fr_1fr] items-start gap-10">
        <div>
          <h1 className="text-5xl font-extrabold tracking-tight">One pass for every weekend</h1>
          <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink-soft">
            Member prices at {data.partners.length} verified places around Charvak and Chimgan, up to {best}% off. 1True stays free; the Pass is an extra for families who go out often.
          </p>
          <ul className="mt-6 space-y-3 text-ink-soft">
            <li className="flex gap-3"><BadgePercent size={20} className="shrink-0 text-brand" /> Member discount at every partner place, shown at reception with your profile</li>
            <li className="flex gap-3"><Sparkles size={20} className="shrink-0 text-brand" /> Double points for “Today on site” reports</li>
            <li className="flex gap-3"><ShieldCheck size={20} className="shrink-0 text-brand" /> Never touches reviews: the same rules and the same trust score for everyone</li>
          </ul>
        </div>

        {data.pass ? (
          <div className="space-y-4">
            <PassCard pass={data.pass} onFreeze={reload} />
            <div className="card flex items-center justify-between p-5 text-sm">
              <span className="text-ink-soft">Paid {fmtUZS(data.pass.price)} for {data.pass.planTitle}</span>
              <button onClick={cancel} className="font-semibold text-flag cursor-pointer">Cancel Pass</button>
            </div>
          </div>
        ) : (
          <div className="card p-6">
            <div className="font-display text-2xl font-bold">Choose your Pass</div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {data.plans.map((p) => {
                const on = plan === p.id;
                return (
                  <button key={p.id} onClick={() => setPlan(p.id)} aria-pressed={on}
                    className={`relative overflow-hidden rounded-2xl p-4 text-left text-[#08121a] transition-transform cursor-pointer ${on ? 'scale-[1.02] ring-4 ring-white/80' : 'opacity-85 hover:opacity-100'}`}
                    style={{ background: `linear-gradient(140deg, ${p.colors[0]} 0%, ${p.colors[1]} 100%)` }}>
                    {p.note && <span className="absolute right-3 top-3 rounded-full bg-[#08121a] px-2 py-0.5 text-[11px] font-bold text-white">{p.note}</span>}
                    <div className="font-display text-5xl font-extrabold leading-none">{p.days}</div>
                    <div className="font-display text-lg font-bold">days</div>
                    <div className="mt-3 text-xs font-semibold opacity-75">{p.freeze ? `${p.freeze} freeze days` : 'No freeze days'}</div>
                    <div className="mt-1 font-display text-lg font-bold">{fmtUZS(p.price)}</div>
                  </button>
                );
              })}
            </div>
            <ErrorBox>{err}</ErrorBox>
            <button onClick={activate} disabled={busy} className="btn-primary mt-5 w-full !py-3 !text-base">Activate {data.plans.find((p) => p.id === plan)?.title} Pass</button>
            {data.demo && <p className="mt-3 flex items-center gap-2 text-xs text-muted"><Info size={13} /> Demo: no payment is taken. In the product this opens Payme or Click.</p>}
          </div>
        )}
      </div>

      <section className="mt-16">
        <h2 className="text-2xl font-bold">Partner places</h2>
        <div className="mt-5 grid grid-cols-3 gap-4">
          {data.partners.map((p) => (
            <Link key={p.slug} to={`/place/${p.slug}`} className="card group overflow-hidden transition-colors hover:border-brand/50">
              <div className="relative">
                <Cover hue={p.cover} type={p.type} className="h-28" />
                <span className="absolute left-3 top-3 rounded-full bg-night/85 px-2.5 py-1 font-display text-sm font-bold text-[#FFA24C]">−{p.passPercent}% with Pass</span>
              </div>
              <div className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0"><div className="truncate font-semibold">{p.name}</div><div className="flex items-center gap-1 text-xs text-muted"><MapPin size={12} /> {p.area}, {TYPE_LABEL[p.type].toLowerCase()}</div></div>
                <TrustScore score={p.trustScore} />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
