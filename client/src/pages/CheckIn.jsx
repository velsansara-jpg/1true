import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Crosshair, KeyRound, Loader2, MapPin, QrCode, Timer } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { mmss } from '../lib/format';
import { ErrorBox } from '../components/ui';

function CodeInput({ value, onChange }) {
  const ref = useRef(null);
  return (
    <div className="relative cursor-text" onClick={() => ref.current?.focus()}>
      <input ref={ref} value={value} inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="absolute inset-0 opacity-0" aria-label="6-digit code" />
      <div className="flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={`flex h-14 w-11 items-center justify-center rounded-xl border-2 bg-surface font-display text-2xl font-bold sm:h-16 sm:w-14 sm:text-3xl ${i === value.length ? 'border-brand' : 'border-line'} ${i === 2 ? 'mr-2 sm:mr-3' : ''}`}>
            {value[i] || ''}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CheckIn() {
  const [params] = useSearchParams();
  const places = useApi('/places?verifiedOnly=1');
  const config = useApi('/config');
  const [slug, setSlug] = useState(params.get('place') || '');
  const [code, setCode] = useState(params.get('code') || '');
  const [loc, setLoc] = useState(null);
  const [locState, setLocState] = useState('idle');
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  function locate() {
    if (!navigator.geolocation) { setLocState('error'); return; }
    setLocState('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc: Math.round(pos.coords.accuracy) }); setLocState('ok'); },
      () => setLocState('error'), { enableHighAccuracy: true, timeout: 10000 });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const r = await api('/visits/check-in', { method: 'POST', body: { slug, code, lat: loc?.lat, lng: loc?.lng, demoLocation: demo } });
      setDone(r);
    } catch (err) { setError(err.message); setCode(''); } finally { setBusy(false); }
  }

  async function skip() {
    const r = await api(`/visits/${done.visit.id}/skip-wait`, { method: 'POST' });
    setDone({ ...done, visit: r.visit });
  }

  if (done) {
    const left = new Date(done.visit.unlockAt).getTime() - now;
    return (
      <div className="mx-auto max-w-xl px-6 py-16 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand text-on-brand animate-pop"><CheckCircle2 size={40} /></div>
        <h1 className="mt-6 text-3xl font-bold">Visit verified!</h1>
        <p className="mt-2 text-ink-soft">Welcome to <b>{done.place.name}</b>. <span className="font-semibold text-points">+{done.pointsAdded} points</span> for checking in.</p>
        {done.passUsed && (
          <div className="mx-auto mt-4 w-fit rounded-2xl bg-points-soft px-4 py-2.5 text-sm text-points">
            <b>1True Pass:</b> 1 visit used, −{done.passUsed.percent}% here. {done.passUsed.visitsLeft} of {done.passUsed.visitsTotal} visits left.
          </div>
        )}
        <div className="card mt-8 p-6">
          {left > 0 ? (
            <>
              <div className="label">Review and “Today on site” unlock in</div>
              <div className="mt-2 font-display text-5xl font-bold tabular-nums">{mmss(left)}</div>
              <p className="mt-2 text-sm text-ink-soft">Enjoy your time — we’ll keep your visit. You need 20 minutes on site before reviewing.</p>
              {config.data?.demoMode && <button onClick={skip} className="btn-ghost mt-4"><Timer size={16} /> Skip wait (demo only)</button>}
            </>
          ) : (
            <>
              <div className="font-semibold">You can now write a review and share today’s status.</div>
              <Link to={`/place/${done.place.slug}`} className="btn-primary mt-4">Go to {done.place.name}</Link>
            </>
          )}
        </div>
      </div>
    );
  }

  const canSubmit = slug && code.length === 6 && (demo || loc) && !busy;
  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[1fr_340px]">
      <form onSubmit={submit} className="card p-5 sm:p-8">
        <h1 className="text-2xl font-bold">Check in at a place</h1>
        <p className="mt-1 text-ink-soft">Enter the 6-digit code from the screen at reception. It changes every 5 seconds.</p>

        <div className="mt-8 space-y-7">
          <div>
            <div className="label mb-2">1 · Place</div>
            <select className="input" value={slug} onChange={(e) => setSlug(e.target.value)}>
              <option value="">Choose the place you are at…</option>
              {(places.data?.places || []).map((p) => <option key={p.slug} value={p.slug}>{p.name} — {p.area}</option>)}
            </select>
          </div>
          <div>
            <div className="label mb-2 flex items-center gap-1.5"><KeyRound size={13} /> 2 · Code from the reception screen</div>
            <CodeInput value={code} onChange={setCode} />
          </div>
          <div>
            <div className="label mb-2 flex items-center gap-1.5"><MapPin size={13} /> 3 · Your location</div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={locate} disabled={demo} className="btn-ghost">
                {locState === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <Crosshair size={16} />} Use my location
              </button>
              {locState === 'ok' && <span className="text-sm text-brand">Location found (±{loc.acc} m)</span>}
              {locState === 'error' && <span className="text-sm text-flag">Couldn’t get your location. Allow location access in the browser.</span>}
            </div>
            {config.data?.demoMode && (
              <label className="mt-3 flex items-center gap-2.5 rounded-xl border border-amber-400/30 bg-amber-400/12 px-3.5 py-2.5 text-sm text-amber-300 cursor-pointer">
                <input type="checkbox" className="h-4 w-4 accent-amber-400" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
                <span><b>Demo:</b> pretend I’m at this place (for the presentation — we are in Tashkent, not in Charvak)</span>
              </label>
            )}
          </div>
        </div>
        <div className="mt-6"><ErrorBox>{error}</ErrorBox></div>
        <button disabled={!canSubmit} className="btn-primary mt-6 w-full !py-3 !text-base">{busy ? <Loader2 size={18} className="animate-spin" /> : <QrCode size={18} />} Verify my visit</button>
      </form>

      <aside className="space-y-4 text-sm">
        <div className="card p-5">
          <div className="font-semibold">Why do we ask for this?</div>
          <ul className="mt-3 space-y-2.5 text-ink-soft">
            <li>• The code proves you are in front of the reception right now — a screenshot expires in seconds.</li>
            <li>• Location proves your phone is within 500 m of the place.</li>
            <li>• After 20 minutes on site you can review and share today’s status.</li>
          </ul>
        </div>
        <div className="card p-5">
          <div className="font-semibold">On a phone?</div>
          <p className="mt-2 text-ink-soft">Just scan the QR on the kiosk — the code is filled in for you.</p>
        </div>
      </aside>
    </div>
  );
}
