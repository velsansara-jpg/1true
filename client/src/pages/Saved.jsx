import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, CalendarDays, Columns3, Heart, MapPin, Plus, Trash2, X } from 'lucide-react';
import { api, useApi } from '../lib/api';
import { CROWD, fmtUZS, TYPE_LABEL } from '../lib/format';
import { ErrorBox, Spinner, TrustScore } from '../components/ui';
import Cover from '../components/Cover';

function TripCard({ trip, favorites, onChange }) {
  const [adding, setAdding] = useState('');
  const day = trip.date ? new Date(trip.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : 'No date yet';
  const move = async (i, d) => {
    const slugs = trip.places.map((p) => p.slug); const j = i + d;
    [slugs[i], slugs[j]] = [slugs[j], slugs[i]];
    await api(`/trips/${trip.id}/move`, { method: 'POST', body: { slugs } }); onChange();
  };
  const remove = async (slug) => { await api(`/trips/${trip.id}/places/${slug}`, { method: 'DELETE' }); onChange(); };
  const add = async (slug) => { if (!slug) return; await api(`/trips/${trip.id}/places`, { method: 'POST', body: { slug } }); setAdding(''); onChange(); };
  const del = async () => { await api(`/trips/${trip.id}`, { method: 'DELETE' }); onChange(); };
  const options = favorites.filter((f) => !trip.places.some((p) => p.slug === f.slug));
  return (
    <div className="card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold">{trip.name}</h3>
          <div className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft"><CalendarDays size={15} className="text-brand" /> {day}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted">Budget from</div>
          <div className="font-display text-xl font-bold">{fmtUZS(trip.budgetFrom)}</div>
        </div>
      </div>
      <ol className="mt-5 space-y-2">
        {trip.places.map((p, i) => (
          <li key={p.slug} className="flex items-center gap-3 rounded-xl bg-surface-2 p-2 pr-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand font-display text-sm font-bold text-on-brand">{i + 1}</span>
            <Link to={`/place/${p.slug}`} className="min-w-0 flex-1">
              <div className="truncate font-semibold hover:text-brand">{p.name}</div>
              <div className="text-xs text-muted">{p.area}, from {fmtUZS(p.priceFrom)}{p.passPercent ? `, −${p.passPercent}% with Pass` : ''}</div>
            </Link>
            {p.live24h.latest && <span className={`hidden sm:inline-flex chip ${CROWD[p.live24h.latest.crowd].cls}`}><span className={`h-2 w-2 rounded-full ${CROWD[p.live24h.latest.crowd].dot}`} />{CROWD[p.live24h.latest.crowd].label} today</span>}
            <button disabled={i === 0} onClick={() => move(i, -1)} className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-ink disabled:opacity-30 cursor-pointer" aria-label="Move up"><ArrowUp size={15} /></button>
            <button disabled={i === trip.places.length - 1} onClick={() => move(i, 1)} className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-ink disabled:opacity-30 cursor-pointer" aria-label="Move down"><ArrowDown size={15} /></button>
            <button onClick={() => remove(p.slug)} className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-flag cursor-pointer" aria-label="Remove from trip"><X size={15} /></button>
          </li>
        ))}
        {!trip.places.length && <li className="rounded-xl border border-dashed border-line p-5 text-center text-sm text-muted">No places yet. Add one from your saved places.</li>}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <select className="input sm:!w-72" value={adding} onChange={(e) => add(e.target.value)}>
          <option value="">Add a saved place…</option>
          {options.map((f) => <option key={f.slug} value={f.slug}>{f.name}</option>)}
        </select>
        <button onClick={del} className="ml-auto inline-flex items-center gap-1.5 text-sm text-muted hover:text-flag cursor-pointer"><Trash2 size={14} /> Delete trip</button>
      </div>
    </div>
  );
}

export default function Saved() {
  const favs = useApi('/favorites');
  const trips = useApi('/trips');
  const [pick, setPick] = useState([]);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [err, setErr] = useState(null);
  const nav = useNavigate();
  if (favs.error) return <div className="mx-auto max-w-3xl px-6 py-16"><ErrorBox>{favs.error}</ErrorBox></div>;
  const toggle = (slug) => setPick(pick.includes(slug) ? pick.filter((s) => s !== slug) : pick.length < 3 ? [...pick, slug] : pick);
  const unfav = async (slug) => { await api(`/favorites/${slug}`, { method: 'DELETE' }); setPick(pick.filter((s) => s !== slug)); favs.reload(); };
  async function createTrip(e) {
    e.preventDefault(); setErr(null);
    try { await api('/trips', { method: 'POST', body: { name, date } }); setName(''); setDate(''); trips.reload(); } catch (e2) { setErr(e2.message); }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Saved places and trips</h1>
          <p className="mt-1 text-ink-soft">Save places, compare two or three side by side, and plan the weekend.</p>
        </div>
        <button disabled={pick.length < 2} onClick={() => nav(`/compare?slugs=${pick.join(',')}`)} className="btn-primary"><Columns3 size={16} /> Compare {pick.length ? `(${pick.length})` : ''}</button>
      </div>

      <section className="mt-8">
        {!favs.data ? <Spinner /> : favs.data.length ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {favs.data.map((p) => {
              const on = pick.includes(p.slug);
              return (
                <div key={p.slug} className={`card overflow-hidden transition-colors ${on ? 'border-brand ring-4 ring-brand/15' : ''}`}>
                  <div className="relative">
                    <Link to={`/place/${p.slug}`}><Cover hue={p.cover} type={p.type} className="h-28" /></Link>
                    <button onClick={() => unfav(p.slug)} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-night/80 text-flag cursor-pointer" aria-label="Remove from saved"><Heart size={15} className="fill-current" /></button>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2"><Link to={`/place/${p.slug}`} className="font-semibold leading-tight hover:text-brand">{p.name}</Link><TrustScore score={p.trustScore} /></div>
                    <div className="mt-1 flex items-center gap-1 text-xs text-muted"><MapPin size={12} /> {p.area}, {TYPE_LABEL[p.type].toLowerCase()}</div>
                    <label className="mt-3 flex items-center gap-2 text-sm text-ink-soft cursor-pointer">
                      <input type="checkbox" checked={on} onChange={() => toggle(p.slug)} disabled={!on && pick.length >= 3} className="h-4 w-4 accent-[var(--color-brand)]" /> Compare
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        ) : <div className="card p-10 text-center text-muted">Tap the heart on any place to save it here.</div>}
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold">Trip plans</h2>
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-[1fr_340px] items-start gap-6">
          <div className="space-y-4">
            {(trips.data || []).map((t) => <TripCard key={t.id} trip={t} favorites={favs.data || []} onChange={trips.reload} />)}
            {trips.data && !trips.data.length && <div className="card p-10 text-center text-muted">No trips yet. Create one on the right.</div>}
          </div>
          <form onSubmit={createTrip} className="card space-y-3 p-5">
            <div className="font-semibold">New trip</div>
            <input className="input" placeholder="e.g. Chimgan with grandparents" value={name} onChange={(e) => setName(e.target.value)} />
            <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            <ErrorBox>{err}</ErrorBox>
            <button className="btn-primary w-full"><Plus size={16} /> Create trip</button>
          </form>
        </div>
      </section>
    </div>
  );
}
